"""The cameras of EX, FA and GA over Twelfth Avenue South, and the houses in front of them.

    python3 -m seattle.fits.fit_twelfth_avenue_south            prints the cameras, the houses and the errors
    python3 -m seattle.fits.fit_twelfth_avenue_south --write    puts the cameras into data/later/photographs.json too

Everything is solved at once: the three cameras, and for each house a box with a gable or a hip roof.
A house has a place, two sides, the heights of its foot, eave and ridge, the overhang of its roof
and how far the ridge of a hip stays behind the wall. With `back`
only the end toward the street has a hip and the other a gable. All houses stand square to the plat of the
hill, whose axes are SE and NE. The place and the sides come from the Sanborn map of 1893 and may
stray from it by the errors in USUAL. The foot starts from the ground of the scene.

The marks in CHECK never enter the fit. See docs/research/twelfth-avenue-south.md.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import entry, project
from seattle.paths import DATA
from seattle.tools import later_photographs
from seattle.fits.twelfth_avenue_marks import ALONG, CENTRE, CHECK, GUESS, HOUSES, PICKS, POINTS, SIZE, STAND, WORDS

SE, NE = np.array([.8434, -.5373]), np.array([.5373, .8434])
USUAL = dict(xy=1.2, side=.6, foot=1.2, eave=3., ridge=3., over=.15)
CORNERS = dict(S=(1, -1), E=(1, 1), N=(-1, 1), W=(-1, -1))
FIELDS = ('x', 'y', 'se', 'ne', 'foot', 'eave', 'ridge', 'over', 'inset')


def records():
    return {r['id']: r for f in (DATA/'later/records').glob('*.json') for r in json.loads(f.read_text())}


def first(name, known):
    """The first values of a house and the errors allowed, from its record or from its own numbers."""
    h = HOUSES[name]
    e = {**USUAL, **h.get('free', {})}
    if 'at' in h:
        (x, y), (se, ne) = h['at'], h['size']
    else:
        r = known[h.get('record', name)]
        (x, y), (w, d) = h.get('map', (r['at'], r['size']))
        along = abs(np.cos(np.radians(r['turn']-57.5))) > .7
        se, ne = (d, w) if along else (w, d)
    foot = h['foot']
    hip = min(se, ne)/2 if h.get('hip') else 0
    v = [x, y, se, ne, foot, foot+h.get('wall', 3.5), foot+h.get('wall', 3.5)+h.get('rise', 2.), h.get('over', .3), hip]
    return v, [e['xy'], e['xy'], e['side'], e['side'], e['foot'], e['eave'], e['ridge'], e['over'], .8 if hip else 1e-3]


class Marks:
    def __init__(self, view, names, held):
        rows = [(names.index(h), k, at) for h, marks in PICKS[view].items() for k, at in marks.items() if ((view, h, k) in CHECK) == held]
        self.names = [(names[i], k) for i, k, _ in rows]
        self.i = np.array([i for i, _, _ in rows], int)
        self.at = np.array([[np.nan if v is None else v for v in at[:2]] for _, _, at in rows], float).reshape(-1, 2)
        self.blur = np.array([at[2] if len(at) > 2 else 1 for _, _, at in rows], float)
        self.kinds = [k for _, k, _ in rows]
        self.ridge = [HOUSES[names[i]]['ridge'] for i in self.i]
        self.back = np.array([bool(HOUSES[names[i]].get('back')) for i in self.i], bool)
        self.across = np.array([way == 'NE' for way in self.ridge], bool)
        self.top, self.low, self.roof = (np.array([test(k) for k in self.kinds], bool) for test in (lambda k: k[0] == 'r', lambda k: k[1] == 'f', lambda k: k[0] != 'r' and k[1] == 'o'))
        a = []
        for k, way in zip(self.kinds, self.ridge):
            if k[0] == 'r':                     # r1 is the end toward the north west or the south west
                end = -1 if k[1] == '1' else 1
                a.append((0, end) if way == 'NE' else (end, 0))
            else:
                a.append(CORNERS[k[0]])
        self.sign = np.array(a, float).reshape(-1, 2)

    def places(self, h):
        """Xf foot of a corner, Xw top of its wall, Xo corner of the roof, r1 and r2 the ends of the ridge."""
        x, y, se, ne, foot, eave, ridge, over, inset = h[self.i].T
        a, b = self.sign.T
        drop = over*(ridge-eave)/(np.where(self.across, se, ne)/2)
        go = np.where((inset > .01) & ((a+b > 0) | ~self.back), -inset, over)
        go = np.where(self.top, go, np.where(self.roof, over, 0))
        p, q = a*(se/2+go), b*(ne/2+go)
        z = np.where(self.top, ridge, np.where(self.low, foot, np.where(self.roof, eave-drop, eave)))
        return np.c_[x+p*SE[0]+q*NE[0], y+p*SE[1]+q*NE[1], z]


def solve(views=None):
    views = list(views or GUESS)
    known = records()
    names = [h for h in HOUSES if any(h in PICKS[v] for v in views)]
    start, free = (np.array(q, float) for q in zip(*(first(n, known) for n in names)))
    points = [k for k in POINTS if any(k in PICKS[v].get('points', {}) for v in views)]
    p0, pf = np.array([POINTS[k][0] for k in points], float).reshape(-1, 3), np.array([POINTS[k][1] for k in points], float).reshape(-1, 3)
    sight = {v: PICKS[v].pop('points', {}) for v in views}
    marks, held = ({v: Marks(v, names, q) for v in views} for q in (False, True))
    for v in views:
        PICKS[v]['points'] = sight[v]
    n = 7*len(views)

    def split(q):
        return q[:n].reshape(-1, 7), q[n:n+start.size].reshape(start.shape), q[n+start.size:].reshape(-1, 3)

    def misses(q):
        eyes, h, pts = split(q)
        out = [((h-start)/free).ravel(), ((pts-p0)/pf).ravel()]
        for j, v in enumerate(views):
            at, e = STAND[v]
            out.append((eyes[j, :3]-at)/e)
            out.append([eyes[j, 5]/.03])
            if v in ALONG:
                y, (x0, dx, ex), (f0, df, ef) = ALONG[v]
                out.append([(eyes[j, 0]-x0-dx*(eyes[j, 1]-y))/ex, (eyes[j, 6]-f0-df*(eyes[j, 1]-y))/ef])
            m = marks[v]
            if len(m.i):
                out.append((np.nan_to_num(project(eyes[j], m.places(h), SIZE[v], CENTRE[v])-m.at)/m.blur[:, None]/UNIT[v]).ravel())
            for k, at in sight[v].items():
                if (v, 'points', k) not in CHECK:
                    e = project(eyes[j], pts[points.index(k)], SIZE[v], CENTRE[v])[0]-[at[0], np.nan if at[1] is None else at[1]]
                    out.append(np.nan_to_num(e)/(at[2] if len(at) > 2 else 1)/UNIT[v])
        return np.concatenate(out)

    scale = np.r_[np.tile([5, 5, 3, .02, .02, .01, 40], len(views)), np.tile([1, 1, 1, 1, 1, 1, 1, .2, .5], len(names)), np.full(p0.size, 2.)]
    found = least_squares(misses, np.r_[np.array([GUESS[v] for v in views]).ravel(), start.ravel(), p0.ravel()], x_scale=scale, loss='soft_l1', max_nfev=120)
    dev = np.sqrt(np.diag(np.linalg.pinv(found.jac.T@found.jac)))
    eyes, h, pts = split(found.x)
    return dict(views=views, eyes=dict(zip(views, eyes)), names=names, houses=dict(zip(names, h)), start=dict(zip(names, start)), points=dict(zip(points, pts)), dev=split(dev), marks=marks, held=held, sight=sight, h=h)


UNIT = {}
for _v, _s in SIZE.items():
    UNIT[_v] = max(.7, _s[0]/1400)          # what a careful mark is good for, in pixels of the scan


def report(s, every=2.5):
    for j, v in enumerate(s['views']):
        p, d = s['eyes'][v], s['dev'][0][j]
        print(v, 'x y z', p[:3].round(1), '±', d[:3].round(1), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[v][0]/2/p[6]))), 2), '±', round(float(np.degrees(d[6]/p[6]*np.tan(np.arctan(SIZE[v][0]/2/p[6]))*2)), 2))
        for title, marks, held in ('fitted', s['marks'][v], False), ('held back', s['held'][v], True):
            e = [project(p, marks.places(s['h']), SIZE[v], CENTRE[v])-marks.at] if len(marks.i) else []
            names = [' '.join(k) for k in marks.names]
            for k, at in s['sight'][v].items():
                if ((v, 'points', k) in CHECK) == held and k in s['points']:
                    e.append(project(p, s['points'][k], SIZE[v], CENTRE[v])-[[at[0], np.nan if at[1] is None else at[1]]])
                    names.append(k)
            if e:
                e = np.concatenate(e)
                off = np.sqrt(np.nansum(e**2, 1))
                print(f'   {title}: {len(off)} marks, half within {np.median(off):.1f} px, rms {np.sqrt((off**2).mean()):.1f}, worst {off.max():.1f}')
                for n, q, o in zip(names, e, off):
                    if o > every or held:
                        print('      ', n, q.round(1))
    print('house         x       y     SE    NE   foot   eave  ridge  over inset   moved   ±xy')
    for i, (k, h) in enumerate(s['houses'].items()):
        d = s['dev'][1][i]
        print(f'{k:9}', f'{h[0]:7.1f} {h[1]:8.1f}', *(f'{q:6.1f}' for q in h[2:]), (h[:2]-s['start'][k][:2]).round(1), d[:2].round(1), 'z', d[4:7].round(1))


def said(name, k):
    if k[0] == 'r':
        ends = ('south west', 'north east') if HOUSES[name]['ridge'] == 'NE' else ('north west', 'south east')
        return f'{name}, ridge, {ends[int(k[1])-1]} end'
    return f"{name}, {dict(f='foot', w='wall', o='eave')[k[1]]}, {dict(S='south', E='east', N='north', W='west')[k[0]]} corner"


def few(names, at, n=3):
    """Up to n marks of each house, far from each other. The page fetches the marks of all
    photographs before its first picture, so it gets these and the fit keeps the others."""
    keep = []
    for house in dict.fromkeys(name[0] for name in names):
        left = [i for i, name in enumerate(names) if name[0] == house and np.isfinite(at[i]).all()]
        taken = left[:1]
        while len(taken) < min(n, len(left)):
            taken.append(max(left, key=lambda i: min(np.linalg.norm(at[i]-at[j]) for j in taken)))
        keep += sorted(taken)
    return keep


def write(s):
    stored = {q['letter']: q for q in later_photographs.stored()}
    for v in s['views']:
        if v not in WORDS and v not in stored:
            continue
        m, p, old = s['marks'][v], s['eyes'][v], stored.get(v, {})
        at = m.places(s['h'])
        picks = {said(*m.names[i]): (at[i], m.at[i]) for i in few(m.names, m.at, 1 if v == 'EX' else 2)}
        for k, q in s['sight'][v].items():
            if k in s['points'] and q[1] is not None and (v, 'points', k) not in CHECK:
                picks[k] = (s['points'][k], q[:2])
        words = {**{k: old[k] for k in ('title', 'dated', 'library', 'notes') if k in old}, **WORDS.get(v, {})}
        first_i, source = words.pop('first', None) or old['marks'][0]['i'], words.pop('source', None) or old['source']
        row = entry(v, p, picks, SIZE[v], source, first_i, CENTRE[v] if tuple(CENTRE[v]) != (.5, .5) else None, **words)
        print(v, len(row['marks']), 'marks', row['rms'], 'px at 900 wide')
        stored[v] = row | dict(size=list(SIZE[v]))
    later_photographs.write(list(stored.values()))
    later_photographs.recaption()


if __name__ == '__main__':
    found = solve()
    report(found)
    if '--write' in sys.argv:
        write(found)
