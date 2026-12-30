"""The hour and the season of a photograph, by its shadows.

    python3 -m seattle.tools.sun town                 writes the town of every photograph to build/shades/, first and after a bake
    python3 -m seattle.tools.sun search CI BE         throws the shadows of the model for every sun and looks which agree with the scan
    python3 -m seattle.tools.sun measure CI            the sun by the points marked in data/chronology/shadows.json
    python3 -m seattle.tools.sun draw CI out.png 15.2 12.5
                                                      the scan, and the model in the sun of an hour and a declination

Two ways lead to the sun, and neither knows of the other.

Measure. A point, its shadow and the sun lie on one line. So in the picture the line from a point to
its shadow leads to one and the same place for all such pairs, the one opposite to the sun. Only the
lens and the turn of the camera count, and not where anything stands. What stands upright on level
ground tells more: its foot, its top and the end of its shadow give the sun by themselves.

Search. The model has walls that look to all sides. For each sun, that is for each hour and each
declination, it says which of them are lit and where shadows fall. The scan has to be brighter there
than on the same house in the shade. The score is the share of the differences within the walls and
the roofs of single houses that a sun explains. The ground is left out, whose tone has other reasons.
A low score is a hint for the eye and no more.

A height and a bearing of the sun give the hour and the declination, and the declination two days in
the year, one before midsummer and one after it. Hours are those of the scene: by the sun, noon when it
stands highest. The clocks of Seattle went by it until November 1883, but for the quarter of an hour by which
the sun itself is early or late. Since then they are nine minutes ahead of its mean.
"""
from functools import cached_property, lru_cache
import json
import subprocess
import sys

import cv2
import numpy as np

from seattle.paths import BUILD, DATA, PUBLIC, ROOT

LAT, TILT, YEAR = np.radians(47.608), 23.44, 365.2425
GRID = np.radians(90-32.5)  # the bearing of the x axis, as in src/coords.js
FOLDER = BUILD/'shades'


# --- The sun, as src/sun.js has it ---

def standing(dec, hour):
    """Height and bearing in degrees."""
    d, h = np.radians(dec), np.radians((np.asarray(hour, float)-12)*15)
    up = np.sin(LAT)*np.sin(d)+np.cos(LAT)*np.cos(d)*np.cos(h)
    north, east = np.cos(LAT)*np.sin(d)-np.sin(LAT)*np.cos(d)*np.cos(h), -np.cos(d)*np.sin(h)
    return np.degrees(np.arcsin(np.clip(up, -1, 1))), np.degrees(np.arctan2(east, north)) % 360


def way(alt, az):
    """The direction to the sun in the axes of the town."""
    a, b = np.radians(alt), np.radians(az)
    east, north = np.cos(a)*np.sin(b), np.cos(a)*np.cos(b)
    return np.stack([east*np.sin(GRID)+north*np.cos(GRID), north*np.sin(GRID)-east*np.cos(GRID), np.sin(a)], -1)


def hour_of(s):
    """Hour and declination of a direction. The declination can lie beyond the 23.4 degrees of the sun."""
    x, y, up = np.moveaxis(np.asarray(s, float), -1, 0)
    east, north = x*np.sin(GRID)-y*np.cos(GRID), x*np.cos(GRID)+y*np.sin(GRID)
    dec = np.arcsin(np.clip(np.sin(LAT)*up+np.cos(LAT)*north, -1, 1))
    return 12+np.degrees(np.arctan2(-east, np.cos(LAT)*up-np.sin(LAT)*north))/15, np.degrees(dec)


def days_of(dec):
    """The two days of the year with a declination, counted from 0 for the first of January."""
    a = np.degrees(np.arcsin(np.clip(np.asarray(dec, float)/TILT, -1, 1)))*YEAR/360
    return 80.5+a, 80.5+YEAR/2-a


def date(day):
    return str(np.datetime64('1885-01-01')+np.timedelta64(int(float(day) % 365), 'D'))[5:]


# --- The photographs and the town ---

@lru_cache(None)
def book():
    if not (FOLDER/'photographs.json').exists():
        sys.exit('First: python3 -m seattle.tools.sun town')
    return json.loads((FOLDER/'photographs.json').read_text())


@lru_cache(None)
def town():
    return np.memmap(FOLDER/'corners.f32', np.float32, 'r').reshape(-1, 3, 3), np.fromfile(FOLDER/'owners.u32', np.uint32)


class View:
    """A photograph with its scan, `wide` pixels across."""
    def __init__(self, letter, wide=700):
        self.q = q = next(p for p in book()['photographs'] if p['letter'] == letter)
        self.letter, scan = letter, cv2.imread(str(PUBLIC/f"survey/{q['j']}.jpg"), cv2.IMREAD_GRAYSCALE)
        self.full = scan.shape[1], scan.shape[0]
        wide = int(min(wide, scan.shape[1], wide*q['aspect']))
        self.size = wide, round(wide/q['aspect'])
        self.scan = cv2.resize(scan, self.size, interpolation=cv2.INTER_AREA).astype(float)
        self.cam, self.axes = np.array(q['cam'], float), np.array(q['axes'], float)

    def rays(self, u, v):
        """Directions through places in shares of the width and the height."""
        q, half = self.q, np.tan(np.radians(self.q['fov']/2))
        a, b = 2*half*(np.asarray(u, float)-q['centre'][0]), 2*half/q['aspect']*(q['centre'][1]-np.asarray(v, float))
        d = np.stack([a, b, np.ones_like(a)], -1) @ self.axes
        return d/np.linalg.norm(d, axis=-1, keepdims=True)

    def place(self, d):
        """Where a direction is in the picture, in shares."""
        x, y, z = self.axes @ np.asarray(d, float)
        f = .5/np.tan(np.radians(self.q['fov']/2))
        return self.q['centre'][0]+f*x/z, self.q['centre'][1]-f*self.q['aspect']*y/z

    @cached_property
    def scene(self):
        """What the camera sees of the town: triangle, place and side of each pixel, and the ray tracer."""
        from embreex.mesh_construction import TriangleMesh
        from embreex.rtcore_scene import EmbreeScene
        q, (corners, owners) = self.q, town()
        keep = np.zeros(len(owners), bool)
        for a, b in q['sheets']:
            keep[a:b] = True
        keep &= ~np.isin(owners, q['away'])
        keep[q['trenched']] = False
        faces = np.flatnonzero(keep)
        mesh = np.array(corners[faces])
        # What stands far behind the camera throws no shadow into the picture.
        out = (mesh.mean(1)-self.cam) @ self.axes[2]
        near = out > -400
        faces, mesh = faces[near], mesh[near]
        # A small origin keeps the single precision of the tracer.
        self.shift = self.cam*[1, 1, 0]
        mesh = (mesh-self.shift).astype(np.float32)
        tracer = EmbreeScene()
        TriangleMesh(tracer, mesh)
        w, h = self.size
        u, v = np.meshgrid((np.arange(w)+.5)/w, (np.arange(h)+.5)/h)
        d = self.rays(u.ravel(), v.ravel())
        start = self.cam-self.shift+d*(q['near']/(d @ self.axes[2]))[:, None]
        hit = tracer.run(start.astype(np.float32), d.astype(np.float32), query='INTERSECT', output=True)
        prim, far = hit['primID'], hit['tfar']
        seen = prim >= 0
        far = np.where(seen, far, 0)
        side = np.cross(mesh[:, 1]-mesh[:, 0], mesh[:, 2]-mesh[:, 0])
        side /= np.maximum(np.linalg.norm(side, axis=1), 1e-9)[:, None]
        n = side[prim]
        n[(n*d).sum(1) > 0] *= -1
        at = start+d*far[:, None]
        l, t, r, b = q['print']
        seen &= (u.ravel() > l) & (u.ravel() < r) & (v.ravel() > t) & (v.ravel() < b)
        return dict(tracer=tracer, seen=seen, far=far, at=at, side=n, owner=np.where(seen, owners[faces][prim], 0))

    def lit(self, s, which=slice(None)):
        """How much of the sun from s every chosen pixel gets: the cosine, or 0 in a shadow."""
        q = self.scene
        cos = q['side'][which] @ s
        out, up = np.zeros(len(cos)), np.flatnonzero(cos > .02)
        if len(up):
            lift = .03+.0008*q['far'][which][up]
            start = q['at'][which][up]+q['side'][which][up]*lift[:, None]+s*.02
            free = q['tracer'].run(start.astype(np.float32), np.broadcast_to(s, start.shape).astype(np.float32), query='OCCLUDED') < 0
            out[up] = cos[up]*free
        return out


# --- The search ---

SKY = .45  # the light of the open sky beside that of the sun, for a plate that sees blue best


def samples(view, most=60000):
    """Pixels to compare: on the walls or the roof of a house, away from all edges."""
    q, (w, h) = view.scene, view.size
    up = q['side'][:, 2]
    kind = np.where(up > .93, 2, np.where(up > .25, 1, 0))
    group = q['owner'].astype(np.int64)*4+kind
    # A pixel at the edge of a face may show the next one, since the cameras are off by a pixel or two.
    face = np.round(q['side']*8).astype(int) @ [1, 40, 1600]+group*7
    face = np.where(q['seen'], face, -10**12).reshape(h, w)
    inner = np.ones((h, w), bool)
    for dy, dx in ((0, 1), (1, 0), (0, 2), (2, 0)):
        same = np.zeros((h, w), bool)
        same[:h-dy or None, :w-dx or None] = face[:h-dy or None, :w-dx or None] == face[dy:, dx:]
        inner &= same
        back = np.zeros((h, w), bool)
        back[dy:, dx:] = same[:h-dy or None, :w-dx or None]
        inner &= back
    keep = np.flatnonzero(inner.ravel() & q['seen'] & (q['owner'] > 0) & (q['far'] < 900))
    if len(keep) > most:
        keep = np.sort(np.random.default_rng(1).choice(keep, most, False))
    _, group = np.unique(group[keep], return_inverse=True)
    big = np.bincount(group)[group] >= 25
    keep = keep[big]
    _, group = np.unique(group[big], return_inverse=True)
    return keep, group


def tones(view, keep, group):
    """The tone of each pixel beside the middle of its group, with a weight."""
    soft = cv2.GaussianBlur(view.scan, (0, 0), .8).ravel()[keep]
    tone = np.log(12+soft)
    count = np.bincount(group)
    tone -= (np.bincount(group, tone)/count)[group]
    # A large wall must not outvote the rest of the town, and haze takes the contrast from what is far.
    weight = np.minimum(1, 250/count)[group]/(1+view.scene['far'][keep]/350)
    return np.clip(tone, -1.2, 1.2), weight


def explain(tone, weight, group, light):
    """The share of the differences that a light explains, and what it adds up from in each group."""
    n = group.max()+1
    x = np.log(SKY+light)
    x = x-(np.bincount(group, x*weight, n)/np.bincount(group, weight, n))[group]
    xy, xx = np.bincount(group, x*tone*weight, n), np.bincount(group, x*x*weight, n)
    return xy, xx


GRID_OF = [(dec, hour) for dec in np.linspace(-23.4, 23.4, 11) for hour in np.arange(4, 20.01, 1/3)]


def search(letter, wide=900):
    """The score of every sun: rows of declination, hour, height, bearing and score."""
    view = View(letter, wide)
    keep, group = samples(view)
    if len(keep) < 800:
        return view, None, len(keep)
    tone, weight = tones(view, keep, group)
    total, rows, parts = (weight*tone**2).sum(), [], []

    def score(dec, hour):
        alt, az = standing(dec, hour)
        if alt < 2:
            return
        xy, xx = explain(tone, weight, group, view.lit(way(alt, az), keep))
        parts.append((xy, xx))
        rows.append((dec, hour, float(alt), float(az), np.sign(xy.sum())*xy.sum()**2/max(xx.sum(), 1e-9)/total))
    for dec, hour in GRID_OF:
        score(dec, hour)
    # A finer grid about the best.
    dec, hour = max(rows, key=lambda r: r[4])[:2]
    for a in np.arange(-3.6, 3.61, 1.2):
        for b in np.arange(-1/3, .34, 1/12):
            if abs(dec+a) <= 23.45:
                score(dec+a, hour+b)
    rows = np.array(rows)
    # How far the answer moves when other houses are asked: the groups are drawn again and again.
    xy, xx = (np.array([p[k] for p in parts]) for k in (0, 1))
    rng, best = np.random.default_rng(2), []
    for _ in range(200):
        draw = rng.multinomial(xy.shape[1], np.full(xy.shape[1], 1/xy.shape[1]))
        a, b = xy @ draw, xx @ draw
        best.append(np.argmax(np.sign(a)*a*a/np.maximum(b, 1e-9)))
    return view, dict(rows=rows, again=rows[best], groups=int(xy.shape[1]), pixels=len(keep)), len(keep)


def tell(letter, found, few):
    if found is None:
        return f'{letter:<3} too little of the model in the picture ({few} pixels)'
    rows, again = found['rows'], found['again']
    dec, hour, alt, az, best = rows[np.argmax(rows[:, 4])]
    spread = lambda v: np.percentile(v, [10, 90])
    # The best sun at least two hours away from it tells whether the answer stands alone.
    other = rows[abs(rows[:, 1]-hour) > 2]
    second = other[np.argmax(other[:, 4])]
    a, b = days_of(float(dec))
    h, d = spread(again[:, 1]), spread(again[:, 0])
    return (f'{letter:<3} score {best:.3f} (then {second[4]:.3f} at {second[1]:.1f} h)  {hour:5.2f} h [{h[0]:.1f}..{h[1]:.1f}]  dec {dec:5.1f} [{d[0]:.0f}..{d[1]:.0f}]'
            f'  sun {alt:.0f} high at {az:.0f}  {date(a)} or {date(b)}  {found["groups"]} groups')


# --- Pairs of a point and its shadow ---

SHADOWS = DATA/'chronology/shadows.json'


def bearing(s):
    """Height and bearing in degrees of a direction."""
    x, y, up = np.moveaxis(np.asarray(s, float), -1, 0)
    return np.degrees(np.arcsin(np.clip(up, -1, 1))), np.degrees(np.arctan2(x*np.sin(GRID)-y*np.cos(GRID), x*np.cos(GRID)+y*np.sin(GRID))) % 360


def misses(view, s, pairs=(), posts=(), trails=(), eaves=(), slope=(0, 0)):
    """How far the scan is from the shadows of a sun, in its pixels.

    A pair is [point, shadow] and misses by the distance of the shadow from the line that it should lie
    on. A post is [top, foot, end of the shadow] of something upright on even ground, and misses by
    both coordinates of the end. A trail is [foot, any point of the shadow] of such a thing, whose end is
    out of sight or in doubt, and misses by its distance from the line of the shadow. The
    ground climbs by `slope`, metres in a metre along x and y. An eave that runs into a wall square to it
    is [where it meets that wall, any point of its shadow on it, the bearing that the front looks to], and
    misses by the distance from the line of the shadow."""
    size, out = np.array(view.full, float), []
    away = np.array(view.place(-s))*size
    ahead = view.axes[2] @ -s > 0
    for point, shadow in pairs:
        a, b = np.array(point, float), np.array(shadow, float)
        line = (away-a)*(1 if ahead else -1)
        length = np.linalg.norm(line)
        across, along = (line[0]*(b-a)[1]-line[1]*(b-a)[0])/length, line @ (b-a)/length
        # A shadow on the wrong side of its point is wrong by all of its length.
        out.append(across if along > 0 else np.hypot(across, along)*np.sign(across or 1))
    slope = np.array(slope, float)

    def shade(f, high):
        """Where the shadow of a point falls that is so high over f, on the slope."""
        far = high/max(s[2]+slope @ s[:2], .01)
        return f+np.array([0, 0, high])-s*far

    ray = lambda p: view.rays(*(np.array(p, float)/size))
    for top, foot, end in posts:
        f = ray(foot)
        f = f/abs(f[2])
        t = ray(top)
        # The top is on the upright over the foot, where the ray passes it.
        t = t*(f[:2] @ t[:2])/(t[:2] @ t[:2])
        high = t[2]-f[2]
        out += list(np.array(view.place(shade(f, high)))*size-end)
    lines = []
    for at, end, facing in eaves:
        a = np.radians(facing)-GRID
        out_of = np.array([np.cos(a), -np.sin(a), 0])
        p = ray(at)
        lines.append((at, end, p-.01*((s @ out_of)*out_of+np.array([0, 0, s[2]]))))
    for foot, end in trails:
        f = ray(foot)
        f = f/abs(f[2])
        lines.append((foot, end, shade(f, .02)))
    for foot, end, tip in lines:
        tip = np.array(view.place(tip))*size
        line = (tip-foot)/np.linalg.norm(tip-foot)
        d = np.array(end, float)-foot
        across, along = line[0]*d[1]-line[1]*d[0], line @ d
        out.append(across if along > 0 else np.hypot(across, along)*np.sign(across or 1))
    return np.array(out)


DECS, HOURS = np.sin(np.radians(np.linspace(-90, 90, 61)))*23.44, np.arange(3.5, 20.6, .1)


def measured(letter, row=None):
    """How likely each season and hour is by the marks of a photograph, and the best of them.

    The seasons are spaced as the days of the year are, so each day counts the same. The spread of a
    mark is `sigma` pixels, and one mark that is far off cannot carry the others with it."""
    row = row or json.loads(SHADOWS.read_text())[letter]
    view = View(letter)
    marks = [[q[:n] for q in row.get(k, ())] for k, n in (('pairs', 2), ('posts', 3), ('trails', 2), ('eaves', 3))]
    cost = np.full((len(DECS), len(HOURS)), np.inf)
    for i, dec in enumerate(DECS):
        for j, hour in enumerate(HOURS):
            alt, az = standing(dec, hour)
            if alt > 1:
                off = misses(view, way(alt, az), *marks, row.get('slope', (0, 0)))/row.get('sigma', 3)
                cost[i, j] = np.sum(np.log1p(off**2/4)*2.5)
    i, j = np.unravel_index(cost.argmin(), cost.shape)
    likely = np.exp(cost[i, j]-cost)
    if 'season' in row:  # The declinations that other evidence leaves.
        a, b = row['season']
        likely = likely*((DECS >= a) & (DECS <= b))[:, None]
        i, j = np.unravel_index(likely.argmax(), likely.shape)
    return view, DECS[i], HOURS[j], likely/likely.sum(), misses(view, way(*standing(DECS[i], HOURS[j])), *marks, row.get('slope', (0, 0)))


def span(at, share, part=.8):
    """The narrowest stretch that holds a part of the whole."""
    total = np.r_[0, np.cumsum(share)]
    ends = [(at[j-1]-at[i], at[i], at[j-1]) for i in range(len(at)) for j in [np.searchsorted(total, total[i]+part)] if j <= len(at)]
    return tuple(float(v) for v in min(ends)[1:])


def tell_measured(letter, row=None):
    _, dec, hour, likely, off = measured(letter, row)
    (alt, az), hours, decs = standing(dec, hour), span(HOURS, likely.sum(0)), span(DECS, likely.sum(1))
    a, b = days_of(float(dec))
    print(f'{letter:<3} {hour:5.1f} h [{hours[0]:.1f}..{hours[1]:.1f}]  dec {dec:5.1f} [{decs[0]:.0f}..{decs[1]:.0f}]  sun {alt:.0f} high at {az:.0f}  {date(a)} or {date(b)}  off by', np.round(off).astype(int).tolist(), 'px')


# --- Pictures ---

def draw(letter, out, hour, dec, wide=1000):
    """The scan above, the model in that sun below."""
    view = View(letter, wide)
    q, (w, h) = view.scene, view.size
    alt, az = standing(dec, hour)
    tone = 255*np.clip((SKY+view.lit(way(float(alt), float(az))))/(SKY+1), 0, 1)**.7
    tone[~q['seen']] = 235
    tone = np.where(q['seen'], tone*np.exp(-q['far']/2500)+200*(1-np.exp(-q['far']/2500)), tone)
    cv2.imwrite(out, np.vstack([view.scan, tone.reshape(h, w)]).astype(np.uint8))


if __name__ == '__main__':
    what, *rest = sys.argv[1:] or ['']
    if what == 'town':
        subprocess.run(['node', 'src/survey/shadesBake.mjs'], cwd=ROOT, check=True)
    elif what == 'search':
        for name in rest or [p['letter'] for p in book()['photographs']]:
            view, found, few = search(name)
            print(tell(name, found, few), flush=True)
            if found:
                np.save(FOLDER/f'{name}.npy', found['rows'])
    elif what == 'measure':
        for name in rest or json.loads(SHADOWS.read_text()):
            tell_measured(name)
    elif what == 'draw':
        draw(rest[0], rest[1], float(rest[2]), float(rest[3]))
    else:
        print(__doc__)
