"""Bake the ground of Alki Point, public/distance/alki.gz, in the form of shore.gz.

    python3 -m seattle.tools.alki

The relief of farfield.py has a line only every 200 m there. This has one every 10 m, from the
same tiles at a larger scale. The point, the flat and the bluff still have the form that the
survey of 1894 drew. The shore of data/alki.json is that of the survey, without the fill and the
sea wall of the avenue. At its edges the ground runs into the relief around it, after
src/alki/shoals.js has taken the false shoals from that. Run it again when shore.gz changes.
"""

from concurrent.futures import ThreadPoolExecutor
from math import asinh, cos, pi, radians, sin, tan
import gzip
import json
import subprocess

import numpy as np
from PIL import Image
from scipy.interpolate import RegularGridInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates
import shapely

from seattle.paths import PUBLIC, ROOT

CACHE, ZOOM = ROOT / "far-cache", 14
LAT, LON = 47.60791294304874, -122.33430300313955
C, S = cos(radians(32.5)), sin(radians(32.5))
BEND = 14700000
# The tiles count from a mark 1.7 m below the high tide of the town, as in farfield.py.
TIDE = 1.7
PLACE = json.loads((ROOT / "data/alki.json").read_text())
WEST, EAST, SOUTH, NORTH = PLACE["bounds"]
STEP = 0.01


def ease(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def pixels(x, y):
    east, north = C * x - S * y, S * x + C * y
    lat, lon = LAT + north / 111182, LON + east / 75191
    n = 2**ZOOM
    return (lon + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(lat))) / pi) / 2 * n


def tiles(u, v):
    """The heights of all tiles that hold these places, and the corner of the first."""
    i0, i1, j0, j1 = int(u.min()), int(u.max()), int(v.min()), int(v.max())
    CACHE.mkdir(exist_ok=True)

    def get(at):
        path = CACHE / f"{ZOOM}_{at[0]}_{at[1]}.png"
        if not path.exists():
            url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{at[0]}/{at[1]}.png"
            subprocess.run(["curl", "--max-time", "35", "--retry", "2", "-fsSL", url, "-o", str(path)], check=True)
        r, g, b = np.asarray(Image.open(path).convert("RGB"), float).transpose(2, 0, 1)
        return r * 256 + g + b / 256 - 32768

    where = [(i, j) for j in range(j0, j1 + 1) for i in range(i0, i1 + 1)]
    with ThreadPoolExecutor(4) as pool:
        found = list(pool.map(get, where))
    out = np.zeros(((j1 - j0 + 1) * 256, (i1 - i0 + 1) * 256))
    for (i, j), tile in zip(where, found):
        out[(j - j0) * 256 : (j - j0 + 1) * 256, (i - i0) * 256 : (i - i0 + 1) * 256] = tile
    return out, i0, j0


def around(x, y, off):
    """The relief that the patch has to meet, without the false shoals, and with its bend."""
    data = gzip.decompress((PUBLIC / "distance/shore.gz").read_bytes())
    end = data.index(b"\n")
    head = json.loads(data[:end])
    xs, ys = np.array(head["x"], float), np.array(head["y"], float)
    n = len(xs) * len(ys)
    h = np.frombuffer(data[end + 1 :], "u1").reshape(2, n).T.copy().view("<i2").reshape(len(ys), len(xs)) * head["step"]
    a, b = np.meshgrid(xs, ys)
    sunk = off(a, b)
    h = np.where(sunk > 0, np.minimum(h, np.maximum(-7, -0.055 * sunk)), h)
    assert {WEST, EAST} <= set(xs) and {SOUTH, NORTH} <= set(ys), "The patch has to end on lines of the relief"
    return RegularGridInterpolator((ys, xs), np.maximum(-8, h) - (a * a + b * b) / BEND)((y, x))


def ground(x, y):
    line, sea = shapely.LineString(PLACE["shore"]), shapely.Polygon(PLACE["shore"] + PLACE["deep"])
    points = shapely.points(x, y)
    away = shapely.distance(line, points)
    wet = shapely.contains(sea, points)
    d = np.where(wet, -away, away)

    # On a grid of its own, evenly spaced, so that the smoothing knows its metres.
    cell = 6
    ax, ay = np.arange(WEST - 120, EAST + 121, cell), np.arange(SOUTH - 120, NORTH + 121, cell)
    u, v = pixels(*np.meshgrid(ax, ay))
    tile, i0, j0 = tiles(u, v)
    raw = map_coordinates(tile, [(v - j0) * 256 - 0.5, (u - i0) * 256 - 0.5], order=1) - TIDE
    # Houses and streets of today show as steps of a metre or less. The bluff keeps its gullies.
    fine, plain = gaussian_filter(raw, 9 / cell), gaussian_filter(raw, 26 / cell)
    at = lambda g: RegularGridInterpolator((ay, ax), g)((y, x))
    fine, plain = at(fine), at(plain)
    knoll = ease(150, 70, np.hypot(x + 7205, y - 380))
    h = mix(mix(plain, fine, ease(7, 13, fine)), fine, knoll)

    # The beach goes up to a low crest that the storms throw up, with the flat behind it.
    beach = np.minimum(0.075 * d, 2.1)
    # By the Coast Survey of 1854 the flat behind the point was wide enough for two rows of houses.
    town = ease(-7340, -7300, x) * ease(-7060, -7110, x)
    foot = np.minimum(beach, 1.9) + 0.012 * town * np.maximum(0, d - 26) + 0.6 * np.maximum(0, d - 34 - 36 * town)
    land = np.minimum(np.maximum(h, beach), foot)
    marsh = shapely.Polygon(PLACE["marsh"])
    inner = np.where(shapely.contains(marsh, points), shapely.distance(marsh.exterior, points), 0)
    land = mix(land, 1.35, ease(0, 26, inner))
    creek = shapely.distance(shapely.LineString(PLACE["creek"]), points)
    land = np.where(d > 0, np.minimum(land, np.maximum(0.55 + 0.012 * d, 0.12 * (creek - 5) + 0.75)), land)
    # Below the tide the point runs out gently and then falls into the deep water of the Sound.
    out = -d
    bed = np.maximum(-0.05 * np.minimum(out, 70) - 0.11 * np.maximum(0, out - 70), -7.8)
    h = np.where(d > 0, np.maximum(land, 0.02), bed)

    def off(a, b):
        p = shapely.points(a, b)
        return np.where(shapely.contains(sea, p), shapely.distance(line, p), 0)

    edge = np.min([x - WEST, EAST - x, y - SOUTH, NORTH - y], axis=0)
    return mix(around(x, y, off), h, ease(0, 110, edge))


def lines():
    xs = np.unique(np.r_[np.arange(WEST, -7440, 40), np.arange(-7440, -5389, 10), EAST])
    ys = np.unique(np.r_[np.arange(SOUTH, 193, 16), np.arange(192, 529, 8), np.arange(528, NORTH + 1, 16)])
    return xs.astype(float), ys.astype(float)


def bake():
    xs, ys = lines()
    h = ground(*np.meshgrid(xs, ys))
    data = np.rint(h / STEP).astype("<i2")
    header = json.dumps(dict(x=xs.tolist(), y=ys.tolist(), step=STEP), separators=(",", ":")).encode()
    path = PUBLIC / "distance/alki.gz"
    path.write_bytes(gzip.compress(header + b"\n" + data.view("u1").reshape(-1, 2).T.tobytes(), 9, mtime=0))
    print("alki", h.shape, f"{h.min():.1f} to {h.max():.1f} m,", path.stat().st_size, "bytes")
    return xs, ys, h


if __name__ == "__main__":
    bake()
