"""Bake the regional relief and cloud data for the Three.js walk.
Run after town.py from the project directory. Sources in public/distance/credits.txt.

    python3 -m seattle.tools.farfield        everything
    python3 -m seattle.tools.farfield shore  only the relief near the town, shore.gz. Then run town.py again.
"""

from concurrent.futures import ThreadPoolExecutor
from math import asinh, cos, hypot, pi, radians, sin, tan
import subprocess
import sys
from seattle.paths import PUBLIC, ROOT
from seattle.builders import gulch
from seattle.builders import hilltop
from seattle.builders import lakes
from seattle.tools import tideflats

C = ROOT/"far-cache"
C.mkdir(exist_ok=True)


def tile(lat, lon, z):
    n = 2**z
    return (lon + 180) / 360 * n, (1 - asinh(tan(radians(lat))) / pi) / 2 * n


tasks = []
for z, r in [(8, 185000), (10, 38000), (12, 9400)]:
    x, y = tile(47.607913, -122.334303, z)
    d = r / (40075016 * cos(radians(47.61)) / 2**z)
    for i in range(int(x - d), int(x + d) + 1):
        for j in range(int(y - d), int(y + d) + 1):
            if (
                hypot(max(0, abs(i + 0.5 - x) - 0.5), max(0, abs(j + 0.5 - y) - 0.5))
                < d
            ):
                tasks.append(
                    (
                        f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{i}/{j}.png",
                        C / f"{z}_{i}_{j}.png",
                    )
                )
for i, j in [(165, 360), (165, 361), (166, 360), (166, 361)]:
    tasks.append(
        (
            f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/{i}/{j}.png",
            C / f"10_{i}_{j}.png",
        )
    )


def get(pair):
    url, dest = pair
    if dest.exists() and dest.stat().st_size > 500:
        return
    r = subprocess.run(
        ["curl", "--max-time", "35", "--retry", "1", "-fsSL", url, "-o", str(dest)],
        capture_output=True,
    )
    if r.returncode:
        raise RuntimeError(f"Download failed for {dest}. {r.stderr.decode()}")


if __name__ == "__main__":
    print(len(tasks))
    with ThreadPoolExecutor(6) as pool:
        list(pool.map(get, tasks))

import numpy as np
import json, gzip
import shapely
from PIL import Image
from scipy.ndimage import map_coordinates
from scipy.interpolate import RBFInterpolator, RegularGridInterpolator, griddata
from scipy.spatial import cKDTree
from functools import lru_cache
from seattle.grades import TIDE, ZERO, grades, pike_beach

OUTSKIRTS = grades["outskirts"]
lat, lon = 47.60791294304874, -122.33430300313955
c, s = cos(radians(32.5)), sin(radians(32.5))


@lru_cache(None)
def mosaic(z):
    d = {
        tuple(map(int, p.stem.split("_")[1:])): p
        for u, p in tasks
        if p.name.startswith(str(z) + "_")
    }
    x0, y0 = np.min(list(d), axis=0)
    x1, y1 = np.max(list(d), axis=0)
    arr = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    for (i, j), p in d.items():
        a, b = (i - x0) * 256, (j - y0) * 256
        r, g, h = np.asarray(Image.open(p).convert("RGB"), np.float32).transpose(
            2, 0, 1
        )
        arr[b : b + 256, a : a + 256] = r * 256 + g + h / 256 - 32768
    return x0, y0, arr


def coords(x, y):
    # Azimuthal equidistant projection, true north at the college.
    east, north = c * x - s * y, s * x + c * y
    a = np.arctan2(east, north)
    r = np.hypot(east, north) / 6371000
    phi = radians(lat)
    f = np.arcsin(sin(phi) * np.cos(r) + cos(phi) * np.sin(r) * np.cos(a))
    l = radians(lon) + np.arctan2(
        np.sin(a) * np.sin(r) * cos(phi), np.cos(r) - sin(phi) * np.sin(f)
    )
    return np.degrees(f), np.degrees(l)


def dem(x, y, z):
    i, j, m = mosaic(z)
    a, b = coords(x, y)
    u = ((b + 180) / 360 * 2**z - i) * 256 - 0.5
    v = ((1 - np.arcsinh(np.tan(np.radians(a))) / pi) / 2 * 2**z - j) * 256 - 0.5
    return map_coordinates(m, [v, u], order=1, mode="nearest")


# Decode radiance probes to a compact log-intensity texture for the sky shader.
def probe():
    name = "belfast_sunset_puresky_4k.hdr"
    path = C / name
    get(("https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/" + name, path))
    with path.open("rb") as f:
        while not f.readline().startswith(b"-Y"):
            pass
        out = np.empty((1024, 4, 4096), np.uint8)
        for row in out:
            assert f.read(4) == bytes([2, 2, 16, 0])
            for ch in row:
                i = 0
                while i < 4096:
                    n = f.read(1)[0]
                    if n > 128:
                        n -= 128
                        ch[i : i + n] = f.read(1)[0]
                    else:
                        ch[i : i + n] = np.frombuffer(f.read(n), np.uint8)
                    i += n
    r, g, b, e = out.transpose(1, 0, 2).astype(np.float32)
    intensity = np.log2(0.23 * r + 0.68 * g + 0.09 * b + 0.1) + e - 136
    print("probe", np.percentile(intensity, [0, 1, 5, 50, 95, 99, 100]))
    for y in [0, 500, 800, 950, 1000, 1023]:
        print(y, np.percentile(intensity[y], [0, 25, 50, 75, 99, 100]).round(2))
    return intensity


def ease(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def bend(x, y, h):
    """The relief h, passing through the levels printed at the crossings and those read in photographs."""
    levels = OUTSKIRTS["levels"]
    a, b, feet = np.array(levels["points"] + levels["photographs"], float).T[:3]
    sea = np.array(OUTSKIRTS["high_water"]["points"], float)
    sea = sea[(sea[:, 1] > 280) & (sea[:, 1] < 1550)]
    here = np.r_[np.c_[a, b], sea]
    level = np.r_[feet * 0.3048 + ZERO - TIDE, np.zeros(len(sea))]
    gone = level - np.maximum(dem(*here.T, 12) - 1.7, 0)
    grid = np.stack([x, y], -1).reshape(-1, 2)
    apart = cKDTree(here).query(grid)[0]
    near = apart < 330
    change = np.zeros(len(grid))
    change[near] = RBFInterpolator(here, gone, neighbors=40, smoothing=20)(grid[near])
    bent = np.where(h > -1, h + (change * ease(330, 110, apart)).reshape(h.shape), h)
    # Interstate 5 is cut into the modern hill between Sixth and Eighth.
    # There the ground runs straight between the printed levels.
    w = ease(120, 150, x) * ease(390, 330, x) * ease(-960, -900, y) * ease(520, 440, y)
    road = w.ravel() > 0
    plain = bent.copy().ravel()
    plain[road] = RBFInterpolator(here, level, neighbors=30, kernel="linear")(grid[road])
    out = mix(bent, plain.reshape(h.shape), w)
    # Single points of the grid that must lie below a later street or lot, and move nothing around them.
    for p, q, feet, _ in levels["under"]["points"]:
        out = np.where((x == p) & (y == q), np.minimum(out, feet * 0.3048 + ZERO - TIDE), out)
    return meet(x, y, out, np.array(levels["near"]["points"], float), np.c_[a, b])


def meet(x, y, h, feet, printed):
    """The relief h, led through the feet of a few houses. The printed levels between them stay where they are."""
    a, b, z = feet[:, 0], feet[:, 1], feet[:, 2] * 0.3048 + ZERO - TIDE
    if a.min() < x.min() or a.max() > x.max() or b.min() < y.min() or b.max() > y.max():
        return h
    grid = np.stack([x, y], -1).reshape(-1, 2)
    apart = cKDTree(feet[:, :2]).query(grid)[0]
    near = apart < 90
    around = apart < 200
    still = printed[cKDTree(feet[:, :2]).query(printed)[0] < 200]
    spots, out = np.r_[feet[:, :2], still], h.copy().ravel()
    # A foot lies between the points of the grid, so it takes a few rounds until the ground there meets it.
    for _ in range(12):
        gone = np.r_[z - griddata(grid[around], out[around], feet[:, :2]), np.zeros(len(still))]
        out[near] += RBFInterpolator(spots, gone, kernel="linear")(grid[near]) * ease(90, 40, apart[near])
    return out.reshape(h.shape)


# The mouth of Elliott Bay, well clear of its shores, from Duwamish Head round to Smith Cove.
MOUTH = [
    (-3300, 1250), (-4300, 1500), (-5400, 1450), (-6300, 1450), (-7000, 1500), (-7700, 1300),
    (-7700, 3000), (-6500, 5300), (-4200, 6900), (-3750, 6600), (-3500, 5800), (-3500, 5000),
    (-3000, 4350), (-2200, 3650), (-1800, 3300), (-1700, 2600),
]


def bay(x, y, h):
    """The relief h without the shoals and islands that the tiles have in the mouth of the bay.

    The tiles know no depths there and fill the gap with a smooth sheet just below the tide, which
    rises above it in four places. No island ever stood in this deep water. The bed falls from the outline as it
    does off the shore of the town."""
    mouth = shapely.Polygon(MOUTH)
    points = shapely.points(x, y)
    off = np.where(shapely.contains(mouth, points), shapely.distance(mouth.exterior, points), 0)
    return np.where(off > 0, np.minimum(h, np.maximum(-7, -0.055 * off)), h)


def coast(x, y, r):
    h = dem(x, y, 12)
    h = mix(h, dem(x, y, 10), ease(7600, 9200, r))
    # Replace modern piers, Harbor Island, port fill and industrial flats.
    # Keep the west and east bluffs, with a low tidal margin below Beacon Hill.
    south = (y < -740) & (y > -6000) & (x > -4040) & (x < 535) & (h < 11)
    h = np.where(south, np.minimum(h, (h - 8) * 2), h)
    h = np.clip(h - 1.7, -7, None)
    h = bend(x, y, h)
    h = np.where(h > 0, np.maximum(h + hilltop.lift(x, y), .3), h)
    h = lakes.shape(x, y, h)
    sea = np.array(OUTSKIRTS["high_water"]["points"])
    # South of Seneca the town's own surfaces hide this line.
    sh = np.interp(
        y,
        np.r_[-1100, -910, -870, -680, -345, -220, sea[:, 1]],
        np.r_[-40, -285, -325, -325, -325, -339, sea[:, 0]],
    )
    # A narrow beach below a bluff no steeper than the bank in AY.
    d = x - sh
    north = (y > -150) & (y < 2700) & (x > -2500)
    h = np.where(north & (d > 0), np.minimum(h, np.maximum(0.09 * d, 0.62 * (d - 14))), h)
    h = np.where(north & (d > 0) & (d < 60), np.maximum(h, 0.05 * d), h)
    inside = (x >= -325) & (x <= 155) & (y >= -870) & (y <= 700)
    t = json.load(gzip.open(PUBLIC/"coast/index.gz"))
    edge = RegularGridInterpolator((t["ys"], t["xs"]), t["grid"])
    ax = np.clip(x, -325, 155)
    # East of the town its grid reaches a little farther south.
    ay = np.clip(y, np.where(x >= 155, -944, -870), 700)
    z = edge((ay, ax)) - TIDE
    # Meet the edge of the walkable town within a block.
    # On the east the printed heights at Fifth and Sixth already set both sides.
    # North of Stewart the knoll at Lenora begins 40 m beyond that edge.
    wide = np.where(x > 155, 40, 90 - 45 * ease(0, 30, y - 700) * ease(-450, -400, x))
    h = mix(z, h, ease(0, wide, np.hypot(x - ax, y - ay)))
    # The upper creek, below First Hill.
    hill = (x > 155) & (x < 420) & (y > -640) & (y < -200)
    h[hill] = gulch.grade(x[hill], y[hill], h[hill] + TIDE) - TIDE
    # The bank below Front, under the beach that union_shore.py lays on it.
    ramp = mix(-1, z, np.clip(d / np.maximum(-325 - sh, 1), 0, 1) ** 0.74)
    west = (x < -325) & (x > -2500) & (y >= -870)
    h = np.where(west, mix(ramp, h, ease(300, 420, y)), h)
    h = np.where((d < 0) & (x > -3500) & (y < 2700) & (y >= -1150), np.minimum(h, np.maximum(-7, 0.055 * d - 0.3)), h)
    h = bay(x, y, h)
    h = tideflats.lay(x, y, h)
    h = np.where((x < -325) & (x > -700) & (y < 700), pike_beach(x, y, h), h)
    h = np.where(
        (y < -870) & (y > -1190) & (x >= -325) & (x <= 155),
        # From 120 m inland on, the hill has the printed heights.
        mix(h, np.minimum(h, (x - sh) * 0.22 + np.maximum(0, x - sh - 120) * 0.4), ease(-870, -919, y)),
        h,
    )
    # The far edge stays under every bend of the near one. A hem in the page
    # hides the slit between them.
    near = np.arange(-16, 17, 2)
    low = np.min(
        [
            edge((np.clip(ay + v, -944, 700), np.clip(ax + u, -325, 155)))
            for u, v in [*((n, 0) for n in near), *((0, n) for n in near)]
        ],
        axis=0,
    )
    h = np.where(inside | ((x == 155) & (y > -960) & (y < 0)), low - TIDE - 0.05, h)
    return np.where(inside & (x > -325) & (x < 155) & (y > -870) & (y < 700), np.nan, h)


def mountains(x, y, r):
    h = dem(x, y, 8)
    local = r < 38000
    h[local] = mix(h[local], dem(x[local], y[local], 10), ease(37000, 32000, r[local]))
    rain = np.hypot(x + 7550, y + 95350)
    use = rain < 7800
    h[use] = mix(h[use], dem(x[use], y[use], 10), ease(7800, 6300, rain[use]))
    return np.maximum(h - 1.7, -6)


def bake(only=None):
    root = PUBLIC/"distance"
    root.mkdir(parents=True, exist_ok=True)
    # Map scene-referred log sky luminance to a small single-channel texture.
    if not only:
        sky = probe()
        Image.fromarray(np.rint(np.clip((sky + 3) * 31, 0, 255)).astype("u1")).save(
            root / "clouds.jpg", quality=92
        )
    from scipy.ndimage import maximum_filter, minimum_filter1d

    # All coordinates are in metres. The inner grid follows the downtown edges.
    half = np.r_[
        np.arange(0, 1200, 16),
        np.arange(1200, 2600, 32),
        np.arange(2640, 5500, 56),
        np.arange(5600, 10001, 200),
    ]
    axis = np.r_[-half[:0:-1], half]
    # Closer lines across the upper creek, which is no wider than one of the others.
    # Beyond the creek they lie on the surface that the other lines have there.
    # Closer lines across Salmon Bay, and closer still where the mills of Ballard stand on its shore.
    east, north = np.r_[axis, -325, 155], np.r_[axis, -870, 700, np.arange(5840, 9201, 40), np.arange(6740, 7741, 10)]
    # And closer lines at Fremont, for the shore of the lake and its narrow outlet.
    fine = np.r_[np.arange(1262, 1500, 6), np.arange(1500, 1790, 10)], np.r_[np.arange(4230, 4470, 10), np.arange(4470, 4675, 6)]
    fremont = [np.setdiff1d(new, old) for new, old in zip(fine, (east, north))]
    xs = np.unique(np.r_[east, np.arange(160, 385, 8), fremont[0]])
    ys = np.unique(np.r_[north, np.arange(-600, -240, 8), fremont[1]])
    def flat(h):
        # On the coarse rows between them the fine lines of Fremont take the ground of the coarse ones.
        for axis, old, own, other, reach in [(1, east, fremont[0], ys, (4170, 4720)), (0, north, fremont[1], xs, (1230, 1830))]:
            here, g = (xs, h) if axis else (ys, h.T)
            plain = np.isin(here, old)
            for k in np.flatnonzero((other < reach[0]) | (other > reach[1])):
                new = np.isin(here, own)
                g[k, new] = np.interp(here[new], here[plain], g[k, plain])
        for j in np.flatnonzero(((ys < -640) | (ys > -200)) & ((ys < 6740) | (ys > 7740))):
            for i in np.flatnonzero(~np.isin(xs, np.r_[east, fremont[0]])):
                h[j, i] = (h[j, i - 1] + h[j, i + 1]) / 2
        for j in np.flatnonzero(~np.isin(ys, np.r_[north, fremont[1]])):
            away = (xs < -341) | (xs > 400)
            h[j, away] = (h[j - 1, away] + h[j + 1, away]) / 2
        return h
    # Equal steps on adjacent boundaries keep the rings watertight.
    half = np.r_[
        np.arange(0, 10000, 200),
        np.arange(10000, 32000, 350),
        np.arange(32000, 56000, 700),
        np.arange(56000, 107000, 420),
        np.arange(107000, 181000, 840),
    ]
    outer = np.r_[-half[:0:-1], half]
    # Keep the finer summit profile including the saddle and eastern flank.
    outer = np.unique(np.r_[outer, np.arange(-14300, -3500, 200)])
    for a, b, local in [(xs, ys, True), (outer, outer, False)][: 1 if only else 2]:
        if not local:
            b = np.unique(np.r_[b, np.arange(-100000, -89300, 200)])
        x, y = np.meshgrid(a, b)
        r = np.hypot(x, y)
        if local:
            h = flat(coast(x, y, r))
        else:
            h = mountains(x, y, r)
            # Cull submerged and deeply occluded samples beyond the first ridges.
            # Conservative bins allow for a moving eye anywhere on the walk.
            ang = np.arctan2(y, x)
            bins = 1440
            i = np.floor((ang / pi + 1) * bins * 0.5).astype(int) % bins
            slope = (h - 10 - r * r / 14700000) / np.maximum(1, r)
            keep = r < 26000
            line = np.full(bins, -0.5)
            for lo in range(19000, 181000, 4500):
                p = (r >= lo) & (r < lo + 4500)
                floor = minimum_filter1d(line, 2 * int(240000 / lo) + 5, mode="wrap")
                keep[p] |= slope[p] > floor[i[p]] - 0.0032
                np.maximum.at(line, i[p], slope[p])
            keep = maximum_filter(keep & (r <= 178000) & (slope > -0.004), size=5)
            h[~keep | ((np.abs(x) < 10000) & (np.abs(y) < 10000))] = np.nan
        # The two resolutions overlap along their shared rim. Interpolate
        # hairline differences at the boundary to avoid cracks in a low view.
        if local:
            for edge, a0 in [(h[0], a), (h[-1], a), (h[:, 0], b), (h[:, -1], b)]:
                ref = np.arange(-10000, 10001, 200)
                edge[:] = np.interp(a0, ref, np.interp(ref, a0, edge))
        # Signed decimetres on the coast and quarter metres beyond.
        scale = 0.1 if local else 0.25
        data = np.where(np.isnan(h), -32768, np.rint(h / scale)).astype("<i2")
        name = "shore" if local else "ranges"
        print(name, h.shape, np.isfinite(h).sum(), np.nanmax(h), flush=True)
        header = json.dumps(
            dict(x=a.tolist(), y=b.tolist(), step=scale), separators=(",", ":")
        ).encode()
        # Byte planes keep long rows of masked cells highly compressible.
        raw = header + b"\n" + data.view("u1").reshape(-1, 2).T.tobytes()
        (root / (name + ".gz")).write_bytes(gzip.compress(raw, 6, mtime=0))


if __name__ == "__main__":
    # "python3 -m seattle.tools.farfield shore" bakes the near relief alone, after a change of the
    # town's eastern edge. It needs neither the sky nor the far ranges.
    bake("shore" if "shore" in sys.argv[1:] else None)
