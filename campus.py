"""Ground of the baked campus west of the university fence, and the script that moved it.

The campus was modelled before the photographs and the map of 1888 were read for
heights. Third and the Horton lot stood 2 to 5 m too low in it. grades.json gives
the heights they should have, under horton_lot. The difference from the old ground
is a field of lifts. It is zero along x = -71, where the university lot begins.

    python3 campus.py OLD.bin [NEW.bin]

moves the ground, walls, steps, plants and house of an unmoved grounds.bin and
writes public/grounds.bin. The lifts go into its header, where src/terrain.js
reads them. town.py calls ground() for the same surface. To change the heights,
edit grades.json and run this again on the unmoved file, which git keeps:

    git show e292801:public/grounds.bin > OLD.bin
"""
import gzip
import json
import sys
from pathlib import Path

import numpy as np

from grades import grades

lot = grades['horton_lot']
WEST, EAST, SOUTH, NORTH = -147, -71, -92, 58
terrace = lot['terrace']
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
    """Within the walls of the Horton terrace, west of the university."""
    a, b = terrace['y']
    return (x > terrace['x'][0]) & (y > a) & (y < b)


class Ground:
    """The old surface, the lifts, and their sum. Same rules as src/terrain.js."""
    def __init__(self, edge, lifts=None):
        self.edge = edge
        table = lot['heights']
        self.xs, self.ys = np.array(table['x'], float), np.array(table['y'], float)
        if lifts is None:
            x, y = np.meshgrid(self.xs, self.ys)
            lifts = np.where(x < EAST, np.array(table['rows'])-self.old(x, y, False), 0).round(3)
        self.lifts = np.array(lifts)

    def old(self, x, y, within=None):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        within = inside(x, y) & (x >= -101) if within is None else within
        street = -19.81-.031*(y+22)
        top = np.interp(y, -111+np.arange(252)*226/251, self.edge)
        outer = street+(top-street)*clamp((x+101)/30)
        yard = -18.33+.84*clamp((x+101)/5)
        yard = yard+(top-yard)*clamp((x+77)/6)
        return np.where(within, yard, outer)

    def lift(self, x, y, within=None):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        within = inside(x, y) if within is None else within

        def table(x):
            i = np.clip(np.searchsorted(self.xs, x)-1, 0, len(self.xs)-2)
            j = np.clip(np.searchsorted(self.ys, y)-1, 0, len(self.ys)-2)
            a = clamp((x-self.xs[i])/(self.xs[i+1]-self.xs[i]))
            b = clamp((y-self.ys[j])/(self.ys[j+1]-self.ys[j]))
            q = self.lifts
            return (q[j, i]*(1-a)+q[j, i+1]*a)*(1-b)+(q[j+1, i]*(1-a)+q[j+1, i+1]*a)*b
        # The terrace moves as one piece, so nothing on it is bent, but for the bank behind.
        w, first, last, e = terrace['x']
        rise = terrace['lift']*clamp((e-x)/(e-last))
        a, b = terrace['bank']['y']
        rise = rise+np.interp(x, *np.array(terrace['bank']['x']).T)*clamp((y-a)/(b-a))
        foot = table(np.full(x.shape, float(w)))
        yard = np.where(x < first, foot+(rise-foot)*clamp((x-w)/(first-w)), rise)
        return np.where(x >= EAST, 0, np.where(within, yard, table(x)))

    def __call__(self, x, y):
        return self.old(x, y)+self.lift(x, y)


def load(path='public/grounds.bin'):
    meta, parts = read(path)
    made = Ground(edge_of(parts[-1][0], parts[-1][1][:, 0]))
    lifts = meta['lift']['rows'] if 'lift' in meta else np.inf
    assert np.allclose(lifts, made.lifts, atol=.004), 'grounds.bin is older than grades.json: see campus.py'
    return Ground(made.edge, lifts)


def pieces(points, triangles):
    """Number the separate solids of a mesh."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    same = np.unique((points*200).round().astype(int), axis=0, return_inverse=True)[1].ravel()
    ends = same[np.concatenate([triangles[:, :2], triangles[:, 1:]])]
    n = same.max()+1
    return connected_components(coo_matrix((np.ones(len(ends)), ends.T), shape=(n, n)))[1][same]


def move_house(ground, points, triangles):
    """The roof nearly keeps its place and the floor rises: the walls were too tall."""
    x, y, z = points.T
    label = pieces(points, triangles)
    n = label.max()+1
    size = np.bincount(label, minlength=n)
    low, high = np.full((n, 3), 1e9), np.full((n, 3), -1e9)
    np.minimum.at(low, label, points)
    np.maximum.at(high, label, points)
    centre = np.stack([np.bincount(label, points[:, k], n) for k in range(3)], 1)/size[:, None]
    shape = lot['house']
    w, s, e, north = shape['walls']
    mine = ((centre[:, 0] > w) & (centre[:, 0] < e) & (centre[:, 1] > s) & (centre[:, 1] < north))[label]
    # The veranda and the kitchen lean-to end below the upper windows.
    porch = ((low[:, 0] < -96) | (low[:, 1] < -22.15) & (centre[:, 0] < -88.4) | (low[:, 0] > -79.3)) & (high[:, 2] < -9.5)
    main, side = [np.interp(z, *np.array(shape[k]).T) for k in ('main', 'low')]
    lift = np.where(mine, np.where(porch[label], side, main), ground.lift(x, y))
    points[:, 2] += lift


def move_land(ground, points, rest, triangles):
    """The land, its paths and its plants. The street gets a finer mesh, as its old strips were 32 m wide."""
    ink = rest[:, 0]
    street = (ink[triangles] == 26).all(1) & (points[triangles][:, :, 0] < -100.9).all(1)
    triangles = triangles[~street]
    x, y = points[:, 0].copy(), points[:, 1].copy()
    west = x < EAST-.01
    # Each tree and shrub moves with the ground at its foot.
    plant = np.isin(ink, [36, 37, 38, 39, 40]) & west
    label = ink == 36
    trunks = np.array(lot['trees'], float)
    d = np.hypot(x[label & west, None]-trunks[:, 0], y[label & west, None]-trunks[:, 1])
    weight = 1/(d**6+1e-6)
    by = ground.lift(*trunks.T)
    lift = np.zeros(len(points))
    ground_only = west & ~plant
    # A mesh row on a terrace wall belongs to the ground outside it.
    a, b = terrace['y']
    within = (x > terrace['x'][0]) & (y > a+.02) & (y < b-.02)
    lift[ground_only] = ground.lift(x, y, within)[ground_only]
    lift[plant] = ground.lift(x, y, within)[plant]
    lift[label & west] = (weight*by).sum(1)/weight.sum(1)
    points[:, 2] += lift
    xs = np.unique(np.concatenate([ground.xs[ground.xs <= -101], np.arange(-147, -103, 4)]))
    ys = np.arange(SOUTH, NORTH+1.)
    X, Y = np.meshgrid(xs, ys)
    street = np.array([X.ravel(), Y.ravel(), (ground.old(X, Y, False)+ground.lift(X, Y)).ravel()]).T
    k = np.arange(X.size).reshape(X.shape)+len(points)
    p, q, r, s = k[:-1, :-1].ravel(), k[:-1, 1:].ravel(), k[1:, 1:].ravel(), k[1:, :-1].ravel()
    triangles = np.concatenate([triangles, np.stack([p, q, r], 1), np.stack([p, r, s], 1)])
    points = np.concatenate([points, street])
    rest = np.concatenate([rest, np.tile(np.array([26, 0, 0, 25], 'u1'), (len(street), 1))])
    used = np.zeros(len(points), bool)
    used[triangles] = True
    return points[used], rest[used], (np.cumsum(used)-1)[triangles]


def without(part, raw, points, triangles):
    """The bytes of a part without the retired blocks. The rest keeps its exact numbers."""
    corners = points[triangles]
    gone = np.zeros(len(triangles), bool)
    for x, y, w, d in RETIRED:
        gone |= ((abs(corners[..., 0]-x) < w/2+1.5) & (abs(corners[..., 1]-y) < d/2+1.5)).all(1)
    assert gone.any()
    kept = triangles[~gone].ravel()
    used = np.unique(kept)
    vertices = np.frombuffer(raw[:10*len(points)], 'u1').reshape(10, -1)[:, used]
    steps = np.diff(np.searchsorted(used, kept), prepend=0).astype('<i4').view('u1').reshape(-1, 4).T
    part.update(count=len(used), indices=len(kept))
    return vertices.tobytes()+steps.tobytes()


def main(source, target='public/grounds.bin'):
    meta, parts = read(source)
    assert 'lift' not in meta, 'Start from the unmoved file'
    ground = Ground(edge_of(parts[-1][0], parts[-1][1][:, 0]))
    move_house(ground, parts[0][0], parts[0][2])
    parts[2] = list(move_land(ground, *parts[2]))
    for tree in meta['trees']:
        if tree[1] < EAST:
            tree[3] += float(ground.lift(tree[1], tree[2]))
    meta['lift'] = dict(x=ground.xs.tolist(), y=ground.ys.tolist(), rows=ground.lifts.tolist(), terrace=terrace)
    with gzip.open(source) as f:
        f.readline()
        raw = f.read()
    blocks, at = [], 0
    for part, (points, rest, triangles) in zip(meta['parts'], parts):
        length = 10*part['count']+4*part['indices']
        if part['name'] == 'college':
            blocks.append(without(part, raw[at:at+length], points, triangles))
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
