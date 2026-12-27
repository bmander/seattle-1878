"""The flats at the mouth of the Duwamish, traced from the first map of the Geological Survey.

    python3 -m seattle.tools.tideflats trace   reads the map and writes data/tideflats.json
    python3 -m seattle.tools.tideflats shore   takes the fill of later years out of shore.gz

Then run town.py and node src/flats/bake.mjs. The map is the Seattle sheet at 1:62,500, surveyed in
1894 and printed in 1895. It hatches what falls dry at low water, leaves the channels between
white, and draws the river and the marsh behind them. trace needs rasterio, pyproj and
scikit-image besides what the other tools need. See docs/research/tides.md.
"""
import gzip
import json
import sys
from math import cos, radians, sin
from urllib.request import urlretrieve

import numpy as np

from seattle.paths import PUBLIC, ROOT

FILE = ROOT/"data/tideflats.json"
SHEET = "https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/WA/WA_Seattle_%s_1894_62500_geo.tif"
# Two prints of the same plate. Where one has a spot the other may be clean.
PRINTS = 243633, 243637
# The picture for the trace: its north-west corner in the axes of the town, metres a pixel, and its size.
WEST, NORTH, CELL, WIDE, HIGH = -4800, -400, 4, 1200, 2150
# The hatched part, by hand in pixels of that picture, along its shores and its outer edge.
FLATS = [(200, 70), (180, 170), (155, 260), (118, 350), (85, 405), (80, 470), (97, 500), (112, 497), (160, 492), (240, 495), (272, 530), (283, 600), (274, 680),
         (265, 725), (290, 735), (318, 768), (345, 768), (372, 742), (410, 742), (440, 715), (500, 697), (526, 692), (530, 655), (543, 632), (562, 680), (582, 740),
         (612, 775), (665, 812), (690, 850), (715, 850), (745, 822), (768, 800), (783, 772), (797, 830), (805, 872), (838, 876), (872, 840), (900, 810), (1000, 720),
         (1060, 640), (1110, 540), (1135, 440), (1140, 330), (1130, 220), (1080, 150), (1000, 110), (900, 150), (830, 195), (760, 235), (590, 215), (430, 140), (330, 115), (230, 70)]
ISLET = [(366, 745), (384, 688), (404, 725)]
# Shoals and islands off West Seattle that the relief has from the harbor works of later years.
WORKS = [(-3880, -790), (-3880, 700), (-3840, 1000), (-4060, 1130), (-3400, 1300), (-3400, -790)]


def place(q):
    return [round(WEST+CELL*(q[0]+.5)), round(NORTH-CELL*(q[1]+.5))]


def trace():
    import rasterio
    from PIL import Image, ImageDraw
    from pyproj import Transformer
    from scipy import ndimage as nd
    from skimage import measure, morphology as mo

    cache = ROOT/"far-cache"
    cache.mkdir(exist_ok=True)
    X, Y = np.meshgrid(WEST+CELL*(np.arange(WIDE)+.5), NORTH-CELL*(np.arange(HIGH)+.5))
    c, s = cos(radians(32.5)), sin(radians(32.5))
    lon, lat = -122.33430300313955+(X*c-Y*s)/75191, 47.60791294304874+(X*s+Y*c)/111182
    shades = []
    for number in PRINTS:
        path = cache/f"seattle_{number}_1894.tif"
        if not path.exists():
            urlretrieve(SHEET % number, path)
        with rasterio.open(path) as sheet:
            east, north = Transformer.from_crs("EPSG:4326", sheet.crs, always_xy=True).transform(lon, lat)
            i, j = ~sheet.transform*(east, north)
            red, green, blue = sheet.read()[:, j.astype(int), i.astype(int)].astype(float)
        # The blue of the water darkens the red. Black print and brown contours do not count.
        black = nd.binary_dilation((red < 95) & (green < 95) & (blue < 95))
        plain = (~black & (red-green <= 45)).astype(float)
        shades.append(nd.gaussian_filter(red*plain, 2.2)/np.maximum(nd.gaussian_filter(plain, 2.2), 1e-3))
    shade = sum(shades)/2
    mask = Image.new("1", (WIDE, HIGH))
    ImageDraw.Draw(mask).polygon(FLATS, fill=1)
    ImageDraw.Draw(mask).polygon(ISLET, fill=0)
    mask = np.array(mask)
    inner = nd.binary_erosion(mask, iterations=6)
    # Railroads of the nineties cross the channels. What they cut is joined again.
    pale = mo.closing((shade > 219) & mask, mo.disk(3))
    label, _ = nd.label(pale)
    size, core = np.bincount(label.ravel()), np.bincount(label.ravel(), inner.ravel())
    channels = np.isin(label, [k for k in range(1, len(size)) if size[k] > 150 and core[k] > .6*size[k]])
    dark = mo.opening(nd.gaussian_filter(shade, 1.5) < 166, mo.disk(3)) & ~mask
    label, _ = nd.label(dark)
    river = label == label[940, 560]
    # Between the banks the engraver left light spots. Real islands are as pale as the land.
    label, n = nd.label(~river)
    for k in range(1, n+1):
        hole = label == k
        if hole.sum() < 4000 and np.percentile(shade[hole], 80) < 235:
            river |= hole

    def rings(m):
        out = []
        for ring in measure.find_contours(np.pad(nd.gaussian_filter(m.astype(float), 1), 1), .5):
            ring = measure.approximate_polygon(ring-1, .9)
            if len(ring) > 3:
                out.append([place((q[1], q[0])) for q in ring[:-1]])
        return out

    data = dict(
        about=["The flats at the mouth of the Duwamish, the channels in them and the river, as rings of [x, y] in the axes of the town. A place within two rings of one kind is out of it again.",
               "Traced by seattle/tools/tideflats.py from the Seattle sheet of the U.S. Geological Survey, 1:62,500, surveyed 1894, edition of 1895. Public domain."],
        source=SHEET % PRINTS[0], flats=[[place(q) for q in FLATS], [place(q) for q in ISLET]], works=WORKS, channels=rings(channels), river=rings(river))
    rows = [f'"{k}": ' + ("[\n"+",\n".join(" "+json.dumps(r, separators=(",", ":")) for r in v)+"\n]" if k in ("channels", "river", "flats") else json.dumps(v)) for k, v in data.items()]
    FILE.write_text("{\n"+",\n".join(rows)+"\n}\n")
    print(len(data["channels"]), "channels,", sum(map(len, data["channels"])), "points,", len(data["river"]), "rings of the river,", sum(map(len, data["river"])), "points")


def within(rings, x, y):
    import shapely
    odd, points = np.zeros(np.shape(x), bool), shapely.points(x, y)
    for ring in rings:
        odd ^= shapely.contains(shapely.Polygon(ring), points)
    return odd


def lay(x, y, h):
    """The relief h without the fill of later years: the bay runs over the flats, and the low land at the
    river leaves room for the ground of src/flats, which has its banks."""
    data = json.loads(FILE.read_text())
    flats = within(data["flats"], x, y)
    plain = (y < -2950) & (y > -8950) & (x > -4760) & (x < -1000) & (h < 6)
    return np.where((flats & (h < 12)) | plain | (within([data["works"]], x, y) & (h < 8)), -7, h)


def shore():
    path = PUBLIC/"distance/shore.gz"
    raw = gzip.decompress(path.read_bytes())
    head, body = raw.split(b"\n", 1)
    info = json.loads(head)
    xs, ys, step = np.array(info["x"], float), np.array(info["y"], float), info["step"]
    n = len(xs)*len(ys)
    data = np.frombuffer(body, "u1").reshape(2, n).T.copy().view("<i2").reshape(len(ys), len(xs))
    x, y = np.meshgrid(xs, ys)
    new = np.where(data == -32768, data, np.rint(lay(x, y, data*step)/step)).astype("<i2")
    print((new != data).sum(), "points of the relief lowered")
    path.write_bytes(gzip.compress(head+b"\n"+new.view("u1").reshape(-1, 2).T.tobytes(), 6, mtime=0))


if __name__ == "__main__":
    for job in sys.argv[1:]:
        dict(trace=trace, shore=shore)[job]()
