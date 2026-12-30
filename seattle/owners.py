"""Whom each piece of the town belongs to, so that it can come and go with its owner.

town.py calls this at the end of the bake. Every vertex gets the number of its
owner in the list `owners` of index.gz. Number 0 is the ground, which always stays.
A building owns whatever lies on its footprint or close around it. What lies
farther off is a thing of its own: a fence, a walk, a wharf, a ship, a tree.

    with t.owners.of('S123'):               everything drawn here belongs to that site
    with t.owners.of('fence', each=True):   a new fence
    with t.owners.of('wharf:yesler', loose=True):   what no building claims by its place

chronology.py gives the things their dates. One with buildings beside it (`by`)
shares theirs. Changing a date takes no new bake.
"""
from bisect import bisect_right
from collections import defaultdict
from contextlib import contextmanager
from functools import wraps
from math import cos, hypot, sin

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from seattle.paths import PUBLIC

# Materials of the ground and of what grows flat on it. See shaders.js.
GROUND = {25, 26, 27, 41, 45, 46, 49, 62}
GREEN = {37, 38, 39, 40, 52, 53}
REACH = 1.5    # how far a building stands out from its footprint
AROUND = 13    # a fence or a woodpile this close to a house goes with it


def is_site(label):
    """Buildings of the register are S274 or R267, all else has a name."""
    return label[1:].isdigit()


class Owners:
    def __init__(self, t):
        self.t, self.now, self.marks, self.count, self.kept = t, None, [], 0, []
        self.lists = defaultdict(list)
        self.boards = {}

    def _mark(self, label):
        t = self.t
        self.now = label
        self.marks.append((label, {k: len(d[0]) for k, d in t.bins.items()}, len(getattr(t, 'obstacles', ()))))

    def start(self, label, each=False, loose=False):
        if each:
            self.count += 1
            label = f'{label}~{self.count}'
        self.kept.append(self.now)
        # Within a building nothing starts a life of its own.
        if not (self.now and is_site(self.now[0])):
            self._mark((label, loose))

    def stop(self):
        before = self.kept.pop()
        if before != self.now:
            self._mark(before)

    def note(self, name):
        """Remember whose the next row is of a list that goes into the index."""
        self.lists[name].append(self.now[0] if self.now else None)

    def hang(self, tile, n):
        """Remember the lettering of a board with a life of its own, by its place in the tile."""
        if self.now and not is_site(self.now[0]):
            self.boards[tile, n] = self.now[0]

    @contextmanager
    def of(self, *label, **options):
        self.start(*label, **options)
        yield
        self.stop()

    @contextmanager
    def within(self, name):
        """A part of a building that comes or goes before the rest, as a spire does."""
        before = self.now
        self._mark((name, False))
        yield
        self._mark(before)

    def runs(self, tile):
        """Where each label starts among the vertices of a tile, or the obstacles without one."""
        out = [(0, None)]
        for label, tiles, obstacles in self.marks:
            at = obstacles if tile is None else tiles.get(tile, 0)
            if out[-1][0] == at:
                out.pop()
            if not out or out[-1][1] != label:
                out.append((at, label))
        return out


class Plots:
    """The footprints of all sites, to ask whose ground a point is."""

    def __init__(self, sites):
        from scipy.spatial import cKDTree
        rows = [(s['id'], *p[:5], p[5] if len(p) > 5 else 0) for s in sites for p in s.get('parts') or ()]
        self.ids = [r[0] for r in rows]
        self.of = np.array([r[1:] for r in rows], float)
        self.tree = cKDTree(self.of[:, :2])
        self.reach = np.hypot(self.of[:, 2], self.of[:, 3]).max()/2

    def nearest(self, points, k=14):
        """The row of the closest footprint for each point and the distance to it."""
        rows, gap = self.gaps(points, k)
        best = gap.argmin(1)
        i = np.arange(len(rows))
        return rows[i, best], gap[i, best]

    def gaps(self, points, k=14):
        points = np.asarray(points, float)[:, :2]
        rows = self.tree.query(points, k=min(k, len(self.ids)))[1]
        d = points[:, None]-self.of[rows][:, :, :2]
        w, h, a, shear = np.moveaxis(self.of[rows][:, :, 2:], 2, 0)
        u = d[..., 0]*np.cos(a)+d[..., 1]*np.sin(a)
        v = d[..., 1]*np.cos(a)-d[..., 0]*np.sin(a)-u*shear
        return rows, np.hypot(np.maximum(0, abs(u)-w/2), np.maximum(0, abs(v)-h/2))

    def around(self, x, y, reach):
        """Ids of the sites within reach of a place, the closest first."""
        near = []
        for row in self.tree.query_ball_point((x, y), reach+self.reach):
            a, b, w, h, turn, shear = self.of[row]
            u, v = (x-a)*cos(turn)+(y-b)*sin(turn), (y-b)*cos(turn)-(x-a)*sin(turn)
            gap = hypot(max(0, abs(u)-w/2), max(0, abs(v-u*shear)-h/2))
            if gap <= reach:
                near.append((gap, self.ids[row]))
        return list(dict.fromkeys(i for _, i in sorted(near)))


def groups(faces):
    """A number for each face, the same for those that share a corner."""
    n = int(faces.max())+1
    pairs = np.r_[faces[:, [0, 1]], faces[:, [0, 2]]]
    return connected_components(coo_matrix((np.ones(len(pairs), 'i1'), pairs.T), shape=(n, n)), directed=False)[1][faces[:, 0]]


def ends(values, lab, n):
    lo, hi = np.full((n, 3), np.inf), np.full((n, 3), -np.inf)
    for j in range(3):
        np.minimum.at(lo[:, j], lab, values[:, j])
        np.maximum.at(hi[:, j], lab, values[:, j])
    return lo, hi


class Town:
    """Gives every triangle its owner, over all tiles, since one thing may lie in several."""

    def __init__(self, sites, early):
        self.plots, self.early = Plots(sites), Plots(early)
        self.ids = [None]+[s['id'] for s in [*sites, *early] if s.get('parts')]
        self.number = {k: i for i, k in enumerate(self.ids)}
        self.things = {}
        self.stray = []      # pieces that nothing claims yet: where, kind, and the faces to number
        self.made = {}

    def thing(self, key, x=None, y=None):
        if key not in self.number:
            self.number[key] = len(self.ids)
            self.ids.append(key)
            self.things[key] = []
        if x is not None:
            self.things[key].append((x, y))
        return self.number[key]

    def tile(self, name, vertices, indices, runs):
        """Owner of every vertex of a tile. The strays are filled in by settle()."""
        v = np.array(vertices, float)
        f = np.array(indices, int).reshape(-1, 3)
        kind = v[f[:, 0], 3].astype(int) % 64
        # Streets and the glass of kit.py share a number. Glass stands upright.
        across = np.cross(v[f[:, 1], :3]-v[f[:, 0], :3], v[f[:, 2], :3]-v[f[:, 0], :3])
        kind[(kind == 46) & (np.abs(across[:, 2]) < .5*np.linalg.norm(across, axis=1))] = 6
        start = [r[0] for r in runs]
        owner = np.zeros(len(f), int)
        plots = self.early if name.endswith('_3') else self.plots
        label = np.array([bisect_right(start, i)-1 for i in f[:, 0]]) if len(runs) > 1 else np.zeros(len(f), int)
        middle = v[f].mean(1)[:, :3]
        free = np.zeros(len(f), bool)
        for i in np.unique(label):
            mine, tag = label == i, runs[i][1]
            if tag and tag[0] == 'ground':
                continue
            if tag and not tag[1]:
                # Whatever a labelled piece draws is its own, but for the earth it lies on.
                hold = mine & ~np.isin(kind, [k for k in GROUND if not is_site(tag[0]) or k in (41, 45)])
                if hold.any():
                    x, y, _ = middle[hold].mean(0)
                    owner[hold] = self.number[tag[0]] if tag[0] in self.number and is_site(tag[0]) else self.thing(tag[0], x, y)
            else:
                free |= mine & ~np.isin(kind, list(GROUND))
        left = np.flatnonzero(free)
        if len(left):
            # Pieces that meet in a corner hang together.
            _, weld = np.unique(np.round(v[:, :3]*500).astype(int), axis=0, return_inverse=True)
            lab = np.unique(groups(weld.ravel()[f[left]]), return_inverse=True)[1]
            row, gap = plots.nearest(middle[left])
            # A row of shops can share its corners. Then every wall goes by its own place.
            sole = groups(f[left])
            n = lab.max()+1
            low, high = np.full(n, 1 << 30), np.full(n, -1)
            held = gap <= REACH
            site = np.array([self.number[k] for k in plots.ids])[row]
            np.minimum.at(low, lab[held], site[held])
            np.maximum.at(high, lab[held], site[held])
            lab = np.unique(np.where((low < high)[lab], n+sole, lab), return_inverse=True)[1]
            n = lab.max()+1
            count = np.bincount(lab)
            centre = np.stack([np.bincount(lab, middle[left, j])/count for j in range(3)], 1)
            mean = np.bincount(lab, gap)/count
            row, gap = plots.nearest(centre)
            # Decks and plants stand beside houses without being part of them.
            sort = np.zeros(n, int)
            sort[lab] = kind[left]
            deck, green = np.isin(sort, [43, 63]), np.isin(sort, [52, 53, 37, 38, 40])
            mine = (gap <= REACH) & (mean <= REACH+.5) & ~green & ~(deck & (gap > .3))
            site = np.array([self.number[k] for k in plots.ids])[row]
            lo, hi = ends(v[f[left]].reshape(-1, v.shape[1])[:, :3], np.repeat(lab, 3), n)
            # A window high in a side wall hangs over the roof next door. It goes with the
            # house that reaches as high.
            top = np.full(len(self.ids), -1e9)
            wide = mine & (np.ptp([lo, hi], 0)[:, :2].max(1) > 2.5)
            np.maximum.at(top, site[wide], np.where(gap[wide] == 0, hi[wide, 2], -1e9))
            high = np.flatnonzero(mine & (lo[:, 2] > top[site]+.15))
            if len(high):
                rows, gaps = plots.gaps(centre[high])
                other = np.array([self.number[k] for k in plots.ids])[rows]
                fits = (gaps <= REACH) & (top[other] > lo[high, 2][:, None]+.15)
                gaps = np.where(fits, gaps, 1e9)
                best = gaps.argmin(1)
                i = np.arange(len(high))
                site[high] = np.where(gaps[i, best] < 1e9, other[i, best], site[high])
            owner[left] = np.where(mine, site, 0)[lab]
            order = np.argsort(lab, kind='stable')
            cut = np.r_[0, np.cumsum(count)]
            tags = label[left]
            for i in np.flatnonzero(~mine):
                faces = left[order[cut[i]:cut[i+1]]]
                tag = runs[tags[order[cut[i]]]][1]
                if tag:
                    owner[faces] = self.thing(tag[0], *centre[i][:2])
                else:
                    self.stray.append((name, faces, 'tree' if green[i] else 'yard', lo[i], hi[i]))
        self.made[name] = (owner, f, len(v))

    def settle(self):
        """Strays that lie together make one thing. Then number the vertices."""
        cells, parent = {}, list(range(len(self.stray)))

        def find(i):
            while parent[i] != i:
                parent[i] = i = parent[parent[i]]
            return i
        for i, (_, _, sort, lo, hi) in enumerate(self.stray):
            size = 2.5 if sort == 'tree' else 1.5
            a, b = np.floor((lo[:2]-.3)/size).astype(int), np.floor((hi[:2]+.3)/size).astype(int)
            if np.ptp([a, b], 0).max() > 60:
                continue
            for x in range(a[0], b[0]+1):
                for y in range(a[1], b[1]+1):
                    j = cells.setdefault((sort, x, y), i)
                    parent[find(i)] = find(j)
        lots = defaultdict(list)
        for i in range(len(parent)):
            lots[find(i)].append(i)
        taken = defaultdict(int)
        for members in sorted(lots.values(), key=lambda m: m[0]):
            rows = [self.stray[i] for i in members]
            x, y = np.mean([(r[3]+r[4])[:2]/2 for r in rows], 0)
            key = f'{rows[0][2]}@{x:.0f},{y:.0f}'
            taken[key] += 1
            key += '' if taken[key] == 1 else f'.{taken[key]}'
            for name, faces, *_ in rows:
                self.made[name][0][faces] = self.thing(key, x, y)
        # A numbered thing takes its place for a name, which outlives the next bake.
        for i, key in enumerate(self.ids):
            if key and '~' in key:
                spots = np.array(self.things.pop(key))
                x, y = spots.mean(0)
                name = f'{key.split("~")[0]}@{x:.0f},{y:.0f}'
                taken[name] += 1
                name += '' if taken[name] == 1 else f'.{taken[name]}'
                self.ids[i] = name
                self.things[name] = spots
                self.number[name] = i
        self.vertices = {}
        for name, (owner, f, n) in self.made.items():
            out = np.full(n, -1)
            out[f[::-1].ravel()] = np.repeat(owner[::-1], 3)
            clash = (out[f] != owner[:, None]).any(1)
            assert not clash.any(), (name, int(clash.sum()), {(self.ids[a], self.ids[b]) for a, b in zip(owner[clash][:9], out[f[clash]].max(1)[:9])})
            self.vertices[name] = np.maximum(out, 0).astype('<u2')
        assert len(self.ids) < 65536
        return self.vertices

    def table(self):
        """Where each thing is and which buildings stand beside it."""
        out = {}
        for key in self.ids:
            if key not in self.things:
                continue
            spots = np.array(self.things[key])
            x, y = spots.mean(0)
            row = dict(at=[round(float(x), 1), round(float(y), 1)])
            sort = key.split('@')[0]
            if sort in ('fence', 'yard') and '@' in key:
                near = list(dict.fromkeys(i for p in spots[:40] for i in self.plots.around(*p, AROUND)[:2]))
                near = near or self.plots.around(x, y, 4*AROUND)[:1]
                if near:
                    row['by'] = near[:4]
            out[key] = row
        return out

    def place(self, x, y, reach):
        """The building that a sign hangs on."""
        row, gap = self.plots.nearest([(x, y)])
        return self.number[self.plots.ids[row[0]]] if gap[0] <= reach else 0


def drawn(kind):
    """For a method that draws one such thing into the town of its object."""
    def wrap(fn):
        @wraps(fn)
        def run(self, *args, **options):
            with self.t.owners.of(kind, each=True):
                return fn(self, *args, **options)
        return run
    return wrap


def packed(numbers):
    """Runs of the same number, as number, length, number, length."""
    numbers = np.asarray(numbers)
    if not len(numbers):
        return []
    at = np.r_[0, np.flatnonzero(np.diff(numbers))+1]
    return np.stack([numbers[at], np.diff(np.r_[at, len(numbers)])], 1).ravel().tolist()


# Fences in the ground of the campus that later photographs contradict: thing, inks, and the box that holds it
RAILS = [('fence:campus:seneca', (20, 23), (-12.3, -45.3, 99.3, -44.7)), ('fence:campus:paddock', (4,), (33.7, -41.3, 77.3, -12.7))]


def campus(town):
    """Owners of the meshes of the University in grounds.bin, which town.py does not bake.

    For a building the name of its tile, for the ground a number for each vertex."""
    import gzip
    import json
    raw = gzip.decompress((PUBLIC/'grounds.bin').read_bytes())
    end = raw.index(b'\n')+1
    out = {}
    for part in json.loads(raw[:end])['parts']:
        n, k = part['count'], part['indices']
        v = np.frombuffer(raw, 'u1', 10*n, end).reshape(10, n).astype(float)
        d = np.frombuffer(raw, 'u1', 4*k, end+10*n).reshape(4, k).T.copy().view('<i4').ravel()
        end += 10*n+4*k
        xyz = (v[:6:2]+v[1:6:2]*256).T*part['step']+part['origin']
        if part['name'] == 'land':
            own = np.zeros(n, int)
            for key, ink, (x0, y0, x1, y1) in RAILS:
                x, y, _ = xyz.T
                rail = np.isin(v[6], ink) & (x > x0) & (x < x1) & (y > y0) & (y < y1)
                own[rail] = town.thing(key, *xyz[rail].mean(0)[:2])
            out['land'] = own
            continue
        name = 'campus '+part['name']
        town.tile(name, np.c_[xyz, v[6:].T], np.cumsum(d), [(0, None)])
        out[part['name']] = name
    return out


def assign(t, sites, early):
    """All of it: owners per vertex for each tile, and what index.gz keeps."""
    marks = t.owners
    assert not marks.kept, 'A label was started and never stopped'
    town = Town(sites, early)
    for name, (a, b, _) in t.bins.items():
        if a:
            town.tile(name, a, b, marks.runs(name))
    grounds = campus(town)
    vertices = town.settle()
    runs, spots = marks.runs(None), []
    start = [r[0] for r in runs]
    boxes = np.array([((o[0]+o[2])/2, (o[1]+o[3])/2) for o in t.obstacles])
    row, gap = town.plots.nearest(boxes)
    cells = defaultdict(list)
    for key, places in town.things.items():
        for x, y in places:
            cells[round(x/3), round(y/3)].append((x, y, town.number[key]))
    for i, (x, y) in enumerate(boxes):
        tag = runs[bisect_right(start, i)-1][1]
        if tag and not tag[1] and tag[0] != 'ground':
            spots.append(town.number.get(tag[0], 0))
        elif gap[i] <= REACH:
            spots.append(town.number[town.plots.ids[row[i]]])
        else:
            near = [(hypot(x-a, y-b), n) for p in (-1, 0, 1) for q in (-1, 0, 1) for a, b, n in cells.get((round(x/3)+p, round(y/3)+q), ())]
            spots.append(min(near)[1] if near and min(near)[0] < 3 else town.number.get(tag[0], 0) if tag else 0)
    signs = {name: [town.number.get(t.owners.boards.get((name, n))) or town.place(s[1], s[2], reach=8) for n, s in enumerate(d[2])] for name, d in t.bins.items() if d[2]}
    info = dict(owners=[k or '' for k in town.ids], things=town.table(), obstacleOwners=packed(spots),
                rowOwners={name: packed([town.number.get(k, 0) for k in rows]) for name, rows in marks.lists.items()},
                campusOwners={part: packed(vertices.pop(rows) if isinstance(rows, str) else rows) for part, rows in grounds.items()})
    print(len(town.ids)-1, 'owners,', len(town.things), 'of them things beside the buildings')
    return vertices, signs, info
