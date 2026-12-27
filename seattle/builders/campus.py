"""Ground of the baked campus west of the university fence, and the script that changed it.

The campus was modelled before the photographs and the map of 1888 were read for
heights. Third and the Horton lot stood 2 to 5 m too low in it. grades.json gives
the heights they should have, under horton_lot. The difference from the old ground
is a field of lifts. It is zero along x = -71, where the university lot begins. The
yard inside the Horton walls has heights of its own.

    python3 -m seattle.builders.campus OLD.bin [NEW.bin]

moves the ground and the plants of an unmoved grounds.bin, raises the lower edge of the
university lot, draws the Horton house and its yard with horton.py in place of the older
ones, and writes public/grounds.bin. The lifts and the yard go into its header, where
src/terrain.js reads them. ground.py takes the same surface from load(). To change the
heights or the house, edit grades.json or horton.py and run this again on the unmoved
file, which git keeps:

    git show e292801:public/grounds.bin > OLD.bin
"""
import gzip
import json
import sys

import numpy as np

from seattle.paths import PUBLIC
from seattle.builders import horton
from seattle.grades import grades
from seattle.pen import Pen

lot = grades['horton_lot']
WEST, EAST, SOUTH, NORTH = -147, -71, -92, 58
yard, behind = lot['yard'], lot['behind']
# Two blocks of the older model that the town no longer uses: x, y, width, depth.
# S372 is built from X in measured.py, and S374 is later than 1878.
RETIRED = [(49.8, 50, 8.25, 13.85), (-50.8754, 87.07241, 9.32, 12)]


def read(path):
    """The header, and for each part its points, other attributes and triangles."""
    parts = []
    with gzip.open(path) as f:
        meta = json.loads(f.readline())
        for part in meta['parts']:
            n = part['count']
            v = np.frombuffer(f.read(10*n), 'u1').reshape(10, n)
            points = (v[:6:2]+v[1:6:2]*256.).T*part['step']+part['origin']
            steps = np.frombuffer(f.read(4*part['indices']), 'u1').reshape(4, -1).T.copy().view('<i4').ravel()
            parts.append([points, v[6:].T, np.cumsum(steps).reshape(-1, 3)])
    return meta, parts


def edge_of(points, ink):
    """Heights of the university lot along x = -71, every .9 m north from y = -111."""
    a = points[ink == 25]
    return a[np.lexsort((a[:, 0], a[:, 1]))].reshape(252, 201, 3)[:, 0, 2]


def clamp(t):
    return np.clip(t, 0, 1)


def inside(x, y):
    """Within the walls of the Horton yard, west of the university."""
    return (x > yard['x'][0]) & (x < yard['x'][-1]) & (y > yard['y'][0]) & (y < yard['y'][-1])


def table(xs, ys, rows, x, y):
    i = np.clip(np.searchsorted(xs, x)-1, 0, len(xs)-2)
    j = np.clip(np.searchsorted(ys, y)-1, 0, len(ys)-2)
    a = clamp((x-xs[i])/(xs[i+1]-xs[i]))
    b = clamp((y-ys[j])/(ys[j+1]-ys[j]))
    return (rows[j, i]*(1-a)+rows[j, i+1]*a)*(1-b)+(rows[j+1, i]*(1-a)+rows[j+1, i+1]*a)*b


def older(edge, x, y, within=False):
    """The surface before any change. `within` puts the older terrace into it."""
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
    street = -19.81-.031*(y+22)
    top = np.interp(y, -111+np.arange(252)*226/251, edge)
    outer = street+(top-street)*clamp((x+101)/30)
    if not within:
        return outer
    terrace = -18.33+.84*clamp((x+101)/5)
    terrace = terrace+(top-terrace)*clamp((x+77)/6)
    return np.where((x >= -101) & (y > -34.5) & (y < 7), terrace, outer)


class Ground:
    """The older street, the lifts, and the yard. Same rules as src/terrain.js."""
    def __init__(self, edge, lifts=None):
        self.edge = edge
        rows = lot['heights']
        self.xs, self.ys = np.array(rows['x'], float), np.array(rows['y'], float)
        if lifts is None:
            x, y = np.meshgrid(self.xs, self.ys)
            lifts = np.where(x < EAST, np.array(rows['rows'])-older(edge, x, y), 0).round(3)
        self.lifts = np.array(lifts)
        self.yard = [np.array(yard[k], float) for k in ('x', 'y', 'rows')]

    def outer(self, x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        return older(self.edge, x, y)+np.where(x >= EAST, 0, table(self.xs, self.ys, self.lifts, x, y))

    def inner(self, x, y):
        return table(*self.yard, *np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)))

    def __call__(self, x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        return np.where(inside(x, y), self.inner(x, y), self.outer(x, y))


def raised(points, hill):
    """How much the university lot rises at each point. hill has its older heights on a grid of 252 by 201."""
    x, y = points[:, 0], points[:, 1]
    now = table(EAST+np.arange(201)*.9, -111+np.arange(252)*226/251, hill, x, y)
    to = np.where(y > behind['line'], np.interp(x, behind['x'], behind['yard']), np.interp(x, behind['x'], behind['seneca']))
    a, b, c, d = behind['fade']
    share = clamp((y-a)/(b-a))*clamp((d-y)/(d-c))*clamp((behind['x'][-1]-x)/3)
    return np.where(x > EAST-.01, np.maximum(0, to-now)*share, 0)


def load(path=PUBLIC/'grounds.bin'):
    meta, parts = read(path)
    made = Ground(edge_of(parts[-1][0], parts[-1][1][:, 0]))
    lifts = meta['lift']['rows'] if 'lift' in meta else np.inf
    assert np.allclose(lifts, made.lifts, atol=.004), 'grounds.bin is older than grades.json: see campus.py'
    return Ground(made.edge, lifts)


def meadow(points, ink):
    """The grid of the university lot, south to north and west to east."""
    a = points[ink == 25]
    return a[np.lexsort((a[:, 0], a[:, 1]))].reshape(252, 201, 3)[:, :, 2]


def quads(xs, ys, height, ink, first, keep=None):
    """A piece of ground on a grid: its points, its other attributes and its triangles."""
    X, Y = np.meshgrid(xs, ys)
    points = np.array([X.ravel(), Y.ravel(), height(X, Y).ravel()]).T
    k = np.arange(X.size).reshape(X.shape)+first
    use = np.ones((len(ys)-1, len(xs)-1), bool)
    if keep is not None:
        use = keep((X[:-1, :-1]+X[1:, 1:])/2, (Y[:-1, :-1]+Y[1:, 1:])/2)
    p, q, r, s = k[:-1, :-1][use], k[:-1, 1:][use], k[1:, 1:][use], k[1:, :-1][use]
    return points, np.tile(np.array([ink, 0, 0, 25], 'u1'), (X.size, 1)), np.concatenate([np.stack([p, q, r], 1), np.stack([p, r, s], 1)])


def move_land(ground, was, points, rest, triangles):
    """The land, its paths and its plants. The street gets a finer mesh, as its old strips were 32 m wide."""
    ink = rest[:, 0]
    corner = points[triangles]
    street = (ink[triangles] == 26).all(1) & (corner[:, :, 0] < -100.9).all(1)
    # The older terrace goes, and the strip of street that the new yard takes in.
    plants = np.isin(ink[triangles], [36, 37, 38, 39, 40]).any(1)
    terrace = ~plants & ((corner[:, :, 0] > -105) & (corner[:, :, 0] < EAST+.01) & (corner[:, :, 1] > -34.6) & (corner[:, :, 1] < 7.1)).all(1)
    # A pavement of stone along Third and Seneca, which no photograph shows. horton.py lays planks there.
    paved = (ink[triangles] == 0).all(1)
    rest = rest.copy()
    rest[triangles[paved & (corner[:, :, 0] >= -101.01).all(1)].ravel(), 0] = 26
    triangles = triangles[~street & ~terrace & ~(paved & (corner[:, :, 0] < -100.9).all(1))]
    x, y = points[:, 0].copy(), points[:, 1].copy()
    # The file rounds, and the older terrace ended just at these lines.
    for line in (-34.5, 7.):
        y[abs(y-line) < .02] = line
    west = x < EAST-.01
    # The nine tall bare trees around the house are left out. V and AY show its walls without them.
    triangles = triangles[~(ink[triangles] == 36).any(1)]
    # Each shrub moves with the ground at its foot. Those where the house or a walk now stands go.
    plant = np.isin(ink, [37, 38, 39, 40]) & west
    taken = np.zeros(len(points), bool)
    for a, b, c, d in horton.CLEAR:
        taken |= plant & (x > a) & (y > b) & (x < c) & (y < d)
    triangles = triangles[~taken[triangles].any(1)]
    lift = np.where(west, ground(x, y)-was(x, y), raised(points, was.hill))
    points[:, 2] += lift
    xs = np.unique(np.concatenate([ground.xs[ground.xs <= -101], np.arange(-147, -105, 4), [yard['x'][0]]]))
    ys = np.unique(np.concatenate([np.arange(SOUTH, NORTH+1.), [yard['y'][0], yard['y'][-1]]]))
    grids = [(xs, ys, ground.outer, 26, lambda x, y: ~inside(x, y)),
             (np.r_[np.arange(-101, EAST, 2.), EAST], np.array([-34.5, yard['y'][0]]), ground.outer, 27),
             (np.r_[np.arange(-101, EAST, 2.), EAST], np.array([yard['y'][-1], 7]), ground.outer, 27),
             (np.unique(np.r_[yard['x'], np.arange(-104, -72)]), np.unique(np.r_[yard['y'], np.arange(-32, 7.)]), ground.inner, 27),
             (np.array([yard['x'][-1], EAST]), np.arange(yard['y'][0], 7), lambda x, y: np.where(x < EAST, ground.inner(x, y), ground.outer(EAST, y)), 27)]
    for xs, ys, height, kind, *keep in grids:
        more = quads(xs, ys, height, kind, len(points), *keep)
        points, rest, triangles = [np.concatenate(k) for k in zip((points, rest, triangles), more)]
    used = np.zeros(len(points), bool)
    used[triangles] = True
    return points[used], rest[used], (np.cumsum(used)-1)[triangles]


def house(ground):
    """The Horton house and its yard, in the form of a part of the file."""
    pen = Pen()
    horton.build(pen, lambda x, y: float(ground.outer(x, y)))
    rows, corners, _ = pen.bins['base']
    rows = np.array(rows, float)
    return [rows[:, :3], rows[:, 3:].round().astype('u1'), np.array(corners).reshape(-1, 3)]


def without(part, raw, points, triangles, up):
    """The bytes of a part without the retired blocks, moved up by `up`. The rest keeps its exact numbers."""
    corners = points[triangles]
    gone = np.zeros(len(triangles), bool)
    for x, y, w, d in RETIRED:
        gone |= ((abs(corners[..., 0]-x) < w/2+1.5) & (abs(corners[..., 1]-y) < d/2+1.5)).all(1)
    assert gone.any()
    kept = triangles[~gone].ravel()
    used = np.unique(kept)
    vertices = np.frombuffer(raw[:10*len(points)], 'u1').reshape(10, -1)[:, used].copy()
    z = vertices[4]+256*vertices[5].astype(int)+(up[used]/part['step'][2]).round().astype(int)
    assert z.max() < 65536
    vertices[4], vertices[5] = z % 256, z//256
    steps = np.diff(np.searchsorted(used, kept), prepend=0).astype('<i4').view('u1').reshape(-1, 4).T
    part.update(count=len(used), indices=len(kept))
    return vertices.tobytes()+steps.tobytes()


def main(source, target=PUBLIC/'grounds.bin'):
    meta, parts = read(source)
    assert 'lift' not in meta, 'Start from the unmoved file'
    hill = meadow(parts[-1][0], parts[-1][1][:, 0])

    def was(x, y):
        return older(hill[:, 0], x, y, True)
    was.hill = hill
    grid = np.stack(np.meshgrid(EAST+np.arange(201)*.9, -111+np.arange(252)*226/251), -1).reshape(-1, 2)
    now = hill+raised(grid, hill).reshape(hill.shape)
    ground = Ground(now[:, 0])
    parts[0] = house(ground)
    parts[2] = list(move_land(ground, was, *parts[2]))
    up = raised(parts[1][0], hill)
    # Two evergreens stood before the veranda in every year. UW seattle/929 has none there, and
    # those of BQ are in data/later/ground/yards-horton.json.
    meta['trees'] = [k for k in meta['trees'] if not (-99 < k[1] < -96.5 and -22 < k[2] < -12)]
    for tree in meta['trees']:
        at = np.array([tree[1:3]], float)
        tree[3] += float(raised(at, hill)[0] if tree[1] >= EAST else ground(*at[0])-was(*at[0]))
    meta['lift'] = dict(x=ground.xs.tolist(), y=ground.ys.tolist(), rows=ground.lifts.tolist(), yard={k: yard[k] for k in ('x', 'y', 'rows', 'flights')})
    with gzip.open(source) as f:
        f.readline()
        raw = f.read()
    blocks, at = [], 0
    for part, (points, rest, triangles) in zip(meta['parts'], parts):
        length = 10*part['count']+4*part['indices']
        if part['name'] == 'college':
            blocks.append(without(part, raw[at:at+length], points, triangles, up))
        else:
            low = points.min(0)
            step = np.maximum(np.ptp(points, axis=0), 1e-6)/65535
            part.update(origin=low.tolist(), step=step.tolist(), count=len(points), indices=triangles.size)
            blocks += [np.ascontiguousarray(np.rint((points-low)/step), '<u2').view('u1').reshape(-1, 6).T.tobytes(), rest.T.tobytes(),
                       np.diff(triangles.ravel(), prepend=0).astype('<i4').view('u1').reshape(-1, 4).T.tobytes()]
        at += length
    with gzip.GzipFile(target, 'wb', compresslevel=8, mtime=0) as f:
        f.write(json.dumps(meta, separators=(',', ':')).encode()+b'\n')
        for block in blocks:
            f.write(block)


if __name__ == '__main__':
    main(*sys.argv[1:])
