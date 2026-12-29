"""The cameras of EU, EV, EY, EZ, FB and GI on Beacon Hill, and the houses between them and the gas cove.

    python3 -m seattle.fits.fit_gas_cove                    prints the cameras, the houses and the errors
    python3 -m seattle.fits.fit_gas_cove --write [FOLDER]   puts the cameras into data/later/photographs.json too,
                                                            and with GI.jpg in FOLDER its scan

It goes on from fit_grant_street and fit_beacon_frames, whose marks it takes over. Those lie on the flats, on
the far shore and in the town. The houses near the camera were not among them, and there EU was up to 4 m off
the map. Here they are in the fit, each as a box with a roof. The box has its place and its sides from the
Sanborn map of 1893, with an error of their own, and its heights are free.

GI is a sharper copy of the middle of FB, from the same plate. It shares the place of the row of Wilse.
EX and FA help, for they share a tripod with EU and with the row, but their cameras are left as they are stored.

A corner is named by how the camera has it: L, N, R and F are the left, the near, the right and the far corner of
the box. e is the eave there and f the foot of the wall. rN and rF are the ends of the ridge. The marks in CHECK never enter the fit.
See docs/research/gas-cove.md.
"""
import json
import sys
from math import atan2
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares
from scipy.optimize._numdiff import approx_derivative, group_columns
from scipy.sparse import csr_matrix

from seattle.fits import fit_beacon_frames as frames
from seattle.fits.gas_cove_marks import ANCHORS, CHECK, HOUSES
from seattle.free_camera import axes, entry, project, spread
from seattle.paths import DATA, PUBLIC
from seattle.tools import later_photographs
from seattle.tools.photo_desk import ground

SIZE = frames.SIZE | dict(GI=(1300, 975))
# GI is 1/0.3108 of FB, and FB's middle lies at this place of it.
CENTRE = frames.CENTRE | dict(GI=(1054.44/1300, 409.22/975))
CUT = 1/.3108
VIEWS = ['EU', 'EX', 'EV', 'EY', 'EZ', 'FA', 'FB', 'GI']
PLACES = (('EU', 'EX'), ('EY', 'FA', 'FB', 'GI', 'EV'))
# Pixels a mark is good for. The marks of GI were read at three times the size of those of FB.
SURE = dict(EU=1., EX=1, EV=1, EY=1, EZ=1, FA=1, FB=1, GI=2.5)
MAP, SIDES = 1., .35
SEA = -54.65
WRITE = ['EU', 'EV', 'EY', 'EZ', 'FB', 'GI']
CORNER = dict(L='left', N='near', R='right', F='far')
GI = dict(title='Beacon Hill · the foundry and the gas cove, Wilse 645', dated='about 1898', library='Anders Wilse 645, a print of Paul Dorpat',
          notes='A sharper copy of the middle of FB. The Washington Iron Works stand in front with three lanterns on the ridge, and the trestles cross the bay behind them. The two stacks belong to the plant of the Union Electric Company. Cabins on piles follow the track of the railroad along the old beach.')
GI_SOURCE, GI_FIRST = 'https://pauldorpat.com/archivepage/seattle-now-then-piners-point-and-plummers-bay/', -5901


def records():
    return {r['id']: r for f in (DATA/'later/records').glob('*.json') for r in json.loads(f.read_text())}


def corners(q, eye):
    """The corners and ridge ends of a box by how an eye sees them: (along, into) of each."""
    a = np.radians(q['turn'])
    u, v = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
    at, (w, d) = np.array(q['at']), q['size']
    rows = [(i, j) for i in (-1, 1) for j in (-1, 1)]
    spots = np.array([at+i*w/2*u+j*d/2*v for i, j in rows])
    away = spots-eye[:2]
    far = np.hypot(*away.T)
    ahead = at-eye[:2]
    side = (away@[ahead[1], -ahead[0]])/far
    order = np.argsort(far)
    n, f = order[0], order[-1]
    l, r = sorted(order[1:3], key=lambda i: side[i])
    ridge = q['ridge']
    ends = [(-1, 0), (1, 0)] if ridge == 'across' else [(0, -1), (0, 1)]
    ends.sort(key=lambda e: np.hypot(*(at+e[0]*w/2*u+e[1]*d/2*v-eye[:2])))
    return dict(L=rows[l], N=rows[n], R=rows[r], F=rows[f]), dict(N=ends[0], F=ends[1])


def box(q):
    """A record, or a house on no map, as the fit takes it. The ridge runs along the longer side unless told."""
    w, d = q['size']
    return q | dict(ridge=q.get('ridge') or ('across' if w > d else 'in'))


class House:
    """A box with a roof against fixed cameras: moved in x and y, wider, deeper, floor, wall, rise, eaves, and how much longer the ridge is."""
    FREE = 9

    def __init__(self, name, q, marks, eyes):
        self.name, self.q, self.marks = name, q, marks
        self.view = np.array([m[0] for m in marks])
        self.rows = []
        for v, _, c, *_ in marks:
            four, two = corners(q, eyes[v])
            self.rows.append((two if c[0] == 'r' else four)[c[1]])
        self.rows = np.array(self.rows, float)
        self.kind = np.array([m[2][0] for m in marks])
        self.seen = np.array([[np.nan if x is None else x for x in m[3]] for m in marks], float)
        self.live = np.array([(m[0], name, m[2]) not in CHECK for m in marks])
        self.sure = np.array([SURE[v] for v in self.view])
        tall = 3 if (q.get('storeys') or 1) < 2 else 5.5
        self.begin = np.array([0, 0, 0, 0, q.get('floor', -45), q.get('wall_', tall), q.get('rise_', 2), .3, 0.])
        s, k = q.get('stray', MAP), q.get('sides', SIDES)
        self.loose = np.array([s, s, k, k, q.get('floor_', 30), 1.5, 1.2, .15, 1 if q.get('roof') in ('hip', 'pyramid') else .01])

    def spots(self, h):
        dx, dy, dw, dd, floor, wall, rise, over, longer = h
        q, t = self.q, np.radians(self.q['turn'])
        w, d = q['size'][0]+dw, q['size'][1]+dd
        along = q['ridge'] == 'in'
        across, long = (w, d) if along else (d, w)
        hip = q.get('roof') in ('hip', 'pyramid')
        ridge, eave = self.kind == 'r', self.kind == 'e'
        reach = max(long-across, 0)/2+longer if hip else long/2+over
        out = np.where(eave, over, 0)
        fall = 0 if q.get('roof') == 'flat' else over*rise/(across/2)
        x = np.where(ridge, self.rows[:, 0]*reach, self.rows[:, 0]*(w/2+out))
        y = np.where(ridge, self.rows[:, 1]*reach, self.rows[:, 1]*(d/2+out))
        z = floor+np.where(ridge, wall+rise, np.where(eave, wall-fall, 0))
        return np.c_[q['at'][0]+dx+x*np.cos(t)-y*np.sin(t), q['at'][1]+dy+x*np.sin(t)+y*np.cos(t), z]

    def off(self, h, eyes):
        spots, e = self.spots(h), np.empty_like(self.seen)
        for v in set(self.view):
            m = self.view == v
            e[m] = project(eyes[v], spots[m], SIZE[v], CENTRE.get(v, (.5, .5)))-self.seen[m]
        return np.nan_to_num(e)

    def misses(self, h, eyes):
        return np.r_[(h-self.begin)/self.loose, (self.off(h, eyes)/self.sure[:, None])[self.live].ravel()]

    def solve(self, eyes):
        best = None
        for floor in ([self.begin[4]] if 'floor' in self.q else (-48, -38, -28, -15)):
            t = least_squares(self.misses, np.r_[self.begin[:4], floor, self.begin[5:]], args=(eyes,), loss='soft_l1', x_scale=[1, 1, .5, .5, 3, 1, 1, .2, 1])
            best = t if best is None or t.cost < best.cost else best
        self.h, self.dev = best.x, spread(best)
        return self


class Cameras:
    """All cameras at once, with the points of the older fits and the houses of ANCHORS."""

    def __init__(self):
        first, picks = frames.points()
        for p in picks.values():
            for name in [k for k in p if k.startswith('First cottage') or k.startswith('Foundry, ridge') or k.startswith('Foundry, eave')]:
                del p[name]
        cams = {q['letter']: q for q in later_photographs.stored()}
        ids = {k for k in HOUSES}
        for p in picks.values():
            for name in [k for k in p if k[:6] in ids]:
                del p[name]
        self.rows = [(v, k, at) for v in VIEWS for k, at in picks.get(v, {}).items()]
        self.kept = [r for r in self.rows if r[:2] not in frames.CHECK]
        self.names = sorted({r[1] for r in self.kept})
        self.guess = {v: self.row(cams[v]) for v in VIEWS if v in cams}
        self.guess.setdefault('GI', np.r_[self.guess['FB'][:6], self.guess['FB'][6]*CUT])
        for k in self.names:
            if k not in first:
                a, b = np.eye(3)*1e-6, np.array([0, -1700, -40])*1e-6
                for v, _, at in (r for r in self.kept if r[1] == k):
                    p, c = self.guess[v], CENTRE.get(v, (.5, .5))
                    way = np.array([(at[0]-SIZE[v][0]*c[0])/p[6], (SIZE[v][1]*c[1]-at[1])/p[6], 1])@axes(p)
                    m = np.eye(3)-np.outer(way, way)/(way@way)
                    a, b = a+m, b+m@p[:3]
                first[k] = (np.linalg.solve(a, b), (1e4,)*3)
        self.start, self.free = np.array([first[k][0] for k in self.names], float), np.array([first[k][1] for k in self.names], float)
        # The cottages of Grant Street rest on the map too, not on the old cameras alone.
        self.free = np.where(self.free == .4, .7, self.free)
        self.lead = [VIEWS.index(next((g[0] for g in PLACES if v in g), v)) for v in VIEWS]
        self.houses = [h.solve(self.guess) for h in houses(self.guess) if h.name in ANCHORS]
        self.solve()

    @staticmethod
    def row(q):
        turn = np.array(q['axes'])
        yaw, tilt = atan2(turn[2][1], turn[2][0]), np.arcsin(turn[2][2])
        level = np.array([np.sin(yaw), -np.cos(yaw), 0])
        up = np.cross(level, turn[2])
        return np.r_[q['cam'], yaw, tilt, atan2(turn[0]@up, turn[0]@level), q['size'][0]/2/np.tan(np.radians(q['fov']/2))]

    def split(self, q):
        n, F = 7*len(VIEWS), House.FREE
        eyes = q[:n].reshape(-1, 7).copy()
        eyes[:, :3] = eyes[self.lead, :3]
        m = n+self.start.size
        return dict(zip(VIEWS, eyes)), q[n:m].reshape(-1, 3), q[m:].reshape(-1, F)

    def solve(self):
        n, F = 7*len(VIEWS), House.FREE
        m = n+self.start.size
        groups = {v: [(self.names.index(k), at) for w, k, at in self.kept if w == v] for v in VIEWS}
        blur = {v: np.array([[1/frames.BLUR.get(self.names[i], 1), 0 if at[1] is None else 1/frames.BLUR.get(self.names[i], 1)] for i, at in g]) for v, g in groups.items()}
        aim = {v: np.array([[at[0], at[1] or 0] for _, at in g], float) for v, g in groups.items()}
        row = {v: [i for i, _ in g] for v, g in groups.items()}

        def misses(q):
            eyes, at, h = self.split(q)
            out = [((at-self.start)/self.free).ravel(), [p[5]/.02 for p in eyes.values()],
                   [(eyes['EX'][6]*frames.STRIP-eyes['EU'][6])/3, (eyes['GI'][6]/CUT-eyes['FB'][6])/4]]
            out += [((project(eyes[v], at[row[v]], SIZE[v], CENTRE.get(v, (.5, .5)))-aim[v])*blur[v]).ravel() for v in VIEWS if row[v]]
            return np.concatenate(out+[a.misses(b, eyes) for a, b in zip(self.houses, h)])

        # Which number touches which miss.
        size = m+F*len(self.houses)
        parts = [np.zeros((self.start.size, size), bool), np.zeros((len(VIEWS), size), bool), np.zeros((2, size), bool)]
        parts[0][range(self.start.size), range(n, m)] = True
        for i in range(len(VIEWS)):
            parts[1][i, 7*i+5] = True
        parts[2][:, [7*i+6 for i in range(len(VIEWS))]] = True

        def eye(block, v):
            i = VIEWS.index(v)
            block[..., 7*i+3:7*i+7] = True
            block[..., 7*self.lead[i]:7*self.lead[i]+3] = True
        for v in VIEWS:
            if row[v]:
                block = np.zeros((2*len(row[v]), size), bool)
                eye(block, v)
                for j, i in enumerate(row[v]):
                    block[2*j:2*j+2, n+3*i:n+3*i+3] = True
                parts.append(block)
        for i, a in enumerate(self.houses):
            block = np.zeros((F+2*a.live.sum(), size), bool)
            block[:, m+F*i:m+F*i+F] = True
            for j, v in enumerate(a.view[a.live]):
                eye(block[F+2*j:F+2*j+2], v)
            parts.append(block)
        q = np.r_[np.array([self.guess[v] for v in VIEWS]).ravel(), self.start.ravel(), np.array([a.h for a in self.houses]).ravel()]
        scale = np.r_[np.tile([10, 10, 5, .03, .03, .01, 50], len(VIEWS)), np.full(self.start.size, 3.), np.tile([1, 1, .5, .5, 3, 1, 1, .2, 1], len(self.houses))]
        columns = group_columns(csr_matrix(np.vstack(parts)))
        pattern = csr_matrix(np.vstack(parts))

        def slope(q):
            return approx_derivative(misses, q, method='2-point', sparsity=(pattern, columns)).toarray()
        self.found = least_squares(misses, q, jac=slope, x_scale=scale, loss='soft_l1', max_nfev=100)
        self.eyes, at, h = self.split(self.found.x)
        self.dev = np.sqrt(np.abs(np.diag(np.linalg.pinv(self.found.jac.T@self.found.jac))))[:n].reshape(-1, 7)
        for a, b in zip(self.houses, h):
            a.h = b
        self.places = dict(zip(self.names, at))


def houses(eyes):
    known, out = records(), []
    boxes = {k: box(known.get(k, {}) | h.get('box', {})) for k, h in HOUSES.items()}
    level = ground([q['at'] for q in boxes.values()])
    for (k, h), z in zip(HOUSES.items(), level):
        # Without a foot in any picture the model's ground tells the floor.
        q = boxes[k] if any(c[0] == 'f' for v, m in h.items() if v != 'box' for c in m) else {'floor': SEA+3 if z is None else z+.4, 'floor_': 1.} | boxes[k]
        out.append(House(k, q, [(v, k, c, at) for v, m in h.items() if v != 'box' for c, at in m.items()], eyes))
    return out


def report(fit):
    solved = [h if h.name in ANCHORS else h.solve(fit.eyes) for h in houses(fit.eyes)]
    solved = [h.solve(fit.eyes) for h in solved]
    for i, (v, p) in enumerate(fit.eyes.items()):
        d = fit.dev[i]
        print(v, 'x y z', p[:3].round(1), '±', fit.dev[fit.lead[i]][:3].round(1), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[v][0]/2/p[6]))), 2), '±', round(float(np.degrees(2*np.arctan(SIZE[v][0]/2/p[6]))*d[6]/p[6]), 2))
        for title, held in (('fitted', False), ('held back', True)):
            miss = {k: project(p, fit.places[k], SIZE[v], CENTRE.get(v, (.5, .5)))[0]-[at[0], at[1] or np.nan] for w, k, at in fit.rows if w == v and ((w, k) in frames.CHECK) == held and k in fit.places}
            for h in fit.houses:
                miss |= {f'{h.name} {m[2]}': e for m, e, live in zip(h.marks, h.off(h.h, fit.eyes), h.live) if m[0] == v and live != held}
            size = np.array([np.sqrt(np.nansum(e**2)) for e in miss.values()])
            if len(size):
                print(f'   {title}: {len(size)} marks, half within {np.median(size):.1f} px, rms {np.sqrt((size**2).mean()):.1f}, worst {size.max():.1f}', {k: e.round(1).tolist() for k, e in miss.items() if held or np.sqrt(np.nansum(e**2)) > 3*SURE[v]})
    print('house       moved        sides       floor    eave   ridge   wall  rise  eaves    ±floor ±wall ±rise   px  marks')
    for h in solved:
        x, d = h.h, h.dev
        e = h.off(x, fit.eyes)
        size = np.hypot(*e.T)
        print(f'{h.name:8}', *(f'{a:5.1f}' for a in x[:4]), '  ', *(f'{a:7.2f}' for a in (x[4], x[4]+x[5], x[4]+x[5]+x[6])), ' ', *(f'{a:5.2f}' for a in x[5:8]), '  ', *(f'{a:5.2f}' for a in d[4:7]), f'  {size.mean():.1f}  {len(e)}  {"".join(sorted(set(h.view)))}',
              ' '.join(f'{m[0]} {m[2]} {k.round(1).tolist()}' for m, k in zip(h.marks, e) if np.hypot(*k) > 2.5*SURE[m[0]]))
    return solved


def write(fit, folder=None):
    """The cameras with their marks. A corner of a house has the same name in every picture, so two pictures place it."""
    stored = {q['letter']: q for q in later_photographs.stored()}
    for v in WRITE:
        p, old = fit.eyes[v], stored.get(v)
        picks = {k: (fit.places[k], at) for w, k, at in fit.rows if w == v and at[1] is not None and k in fit.places}
        for h in fit.houses:
            for m, spot in zip(h.marks, h.spots(h.h)):
                if m[0] == v:
                    what = {'e': f'eave, {CORNER[m[2][1]]} corner', 'f': f'foot, {CORNER[m[2][1]]} corner', 'r': f'ridge, {CORNER[m[2][1]]} end'}[m[2][0]]
                    picks[f'{h.name}, {what}'] = (spot, m[3])
        row = entry(v, p, picks, SIZE[v], old['source'] if old else GI_SOURCE, old['marks'][0]['i'] if old else GI_FIRST, CENTRE.get(v), **({k: old[k] for k in ('title', 'dated', 'library', 'notes')} if old else GI))
        print(v, row['rms'], 'px at 900 wide,', len(row['marks']), 'marks')
        stored[v] = row | dict(size=list(SIZE[v]))
    if folder:
        with Image.open(Path(folder)/'GI.jpg') as im:
            assert im.size == SIZE['GI'], im.size
            im = im.convert('RGB')
            im.save(PUBLIC/'survey/later/GI.jpg', quality=90, optimize=True)
            im.thumbnail((248, 170))
            im.save(PUBLIC/'survey/thumb/GI.jpg', quality=78)
    later_photographs.write(list(stored.values()))
    later_photographs.recaption()


if __name__ == '__main__':
    cameras = Cameras()
    report(cameras)
    if '--write' in sys.argv:
        write(cameras, next((a for a in sys.argv[1:] if a != '--write'), None))
