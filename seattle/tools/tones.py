"""How light or dark the walls of the houses were, from all photographs together.

A photograph gives the grey of a wall, but the plate, the print and the scan have changed it, and
sun and haze with them. The cameras are solved, so the same wall can be found in every picture that
shows it. This fits what each photograph did to the greys together with one tone for each house.
docs/tones.md says how, and how far to trust it.

    python3 -m seattle.tools.tones draw       draws the town through every camera, in build/tones/
    python3 -m seattle.tools.tones measure    measures the walls in the scans
    python3 -m seattle.tools.tones write      fits, and writes data/tones.json
    python3 -m seattle.tools.tones check      tests the fit on what it has not seen

The drawings need the baked town and Node.js. The fit knows nothing of the paints in the records.
They serve `check` alone.
"""
import json
import subprocess
import sys
from collections import defaultdict
from functools import partial
from multiprocessing import Pool
from zlib import crc32

import cv2
import numpy as np
from scipy.stats import norm, rankdata

from seattle.paths import BUILD, DATA, PUBLIC, ROOT

FOLDER = BUILD/'tones'
PATCHES = FOLDER/'patches.json'
OUT = DATA/'tones.json'
LEAST = 5                 # photographs of a house that data/tones.json gives
WALLS = 20                # walls a photograph must show to be used
LIGHTER = 75              # percentile of the greys of a wall that stands for it
AREA = 30                 # pixels of a wall, on a drawing 1200 wide, less its edges
TRIPOD = 5, 1             # metres and years within which two photographs are of one tripod
MEMORY = 8                # years in which most of a tone is forgotten, chosen on greys left out
PALE = norm.ppf(2/3)      # the lightest third of all walls is pale
SURE = .8                 # probability from which a house was looked at

# What somebody saw who looked at every house with a probability of SURE or more, in the pictures
# that show it best: a pale wall, or something else that the outline takes in, such as a sign over
# an open shop, or too little to tell. Look again at what a new `write` lists as not looked at.
CONFIRMED = '''BE0100 BE0314 CO0016 FH0280 FH0496 LE0004 LE0005 LH0007 LH0507 PK0071 PK0176 PK0402 PK0627 PK0837
    S000 S009 S010 S1005 S1016 S121 S123 S141 S246 S258 S259 S260 S261 S263 S264 S370 S371 S377 S378 S475
    S482 S493 S808 S827 S828 S892 UN0474'''.split()
DOUBTFUL = 'CO0306 LH0006 LK0003 LK0013 LW0030 PK0421 S091 S092 S202 S384 S394 TF0336 YT0596'.split()


def walls(file):
    """The walls in one photograph: house, bearing, pixels, grey, distance."""
    m = json.loads(file.read_text())
    w, h, letter = m['wide'], m['high'], m['letter']
    seen = np.fromfile(file.with_suffix('.seen'), np.uint32).reshape(h, w)
    near = np.fromfile(file.with_suffix('.depth'), np.float32).reshape(h, w).astype(float)
    grey = cv2.resize(cv2.imread(str(PUBLIC/'survey'/f"{m['j']}.jpg"), cv2.IMREAD_GRAYSCALE), (w, h), interpolation=cv2.INTER_AREA)
    # One over the distance is linear across a plane, so its slope gives the normal.
    f = .5*w/np.tan(np.radians(m['fov'])/2)
    a = (np.arange(w)+.5-m['centre'][0]*w)/f
    b = -(np.arange(h)+.5-m['centre'][1]*h)[:, None]/f
    du, dv = np.zeros_like(near), np.zeros_like(near)
    du[:, 1:-1] = (near[:, 2:]-near[:, :-2])/2
    dv[1:-1] = (near[2:]-near[:-2])/2
    n = np.stack([f*du, -f*dv, near-f*du*a+f*dv*b], -1)
    normal = -n@np.array(m['axes'])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)+1e-12
    bearing = np.degrees(np.arctan2(normal[..., 1], normal[..., 0])) % 360
    upright = np.abs(normal[..., 2]) < .15
    # Two pixels away from any other building, and off the mount and margins of the print.
    for s, t in (1, 0), (0, 1), (2, 0), (0, 2):
        same = seen[s:, t:] == seen[:h-s, :w-t]
        upright[s:, t:] &= same
        upright[:h-s, :w-t] &= same
    l, t, r, u = json.loads((DATA/'prints.json').read_text()).get(letter, [0, 0, 1, 1])
    inside = np.zeros_like(upright)
    inside[int(t*h)+3:int(u*h)-3, int(l*w)+3:int(r*w)-3] = True
    upright &= inside

    rows, order = [], np.argsort(seen, axis=None, kind='stable')
    numbers = seen.ravel()[order]
    for number, house in m['names'].items():
        i, j = np.searchsorted(numbers, [int(number), int(number)+1])
        if j-i < 60:
            continue
        y, x = np.divmod(order[i:j], w)
        box = np.s_[y.min():y.max()+1, x.min():x.max()+1]
        mine, turn = (seen[box] == int(number)) & upright[box], bearing[box]
        count = np.bincount((turn[mine]//5).astype(int) % 72, minlength=72)
        while True:
            wide = count+np.roll(count, 1)+np.roll(count, -1)
            k = int(wide.argmax())
            if wide[k] < 40:
                break
            off = (turn-(5*k+2.5)+180) % 360-180
            face = cv2.erode(np.pad((mine & (np.abs(off) < 8)).astype(np.uint8), 1), np.ones((3, 3), np.uint8))[1:-1, 1:-1] > 0
            count[[(k+s) % 72 for s in range(-2, 3)]] = 0
            # Leaves, windows and shade before a wall are darker than it as a rule, so its lighter part counts.
            if face.sum() >= AREA:
                rows.append([house, round((5*k+2.5+float(np.median(off[face]))) % 360, 1), int(face.sum()), float(np.percentile(grey[box][face], LIGHTER)), round(float(1/np.median(near[box][face])), 1)])
    return letter, {'year': m['year'], 'cam': m['cam'], 'walls': rows}


def entries():
    """One row for each house in each photograph, and the photographs."""
    photos = {k: v for k, v in json.loads(PATCHES.read_text()).items() if len(v['walls']) >= WALLS}
    tripods, rows = [], []
    for p, (letter, q) in enumerate(photos.items()):
        for t, other in enumerate(tripods):
            if np.hypot(*np.subtract(q['cam'][:2], other['cam'][:2])) < TRIPOD[0] and abs(q['year']-other['year']) < TRIPOD[1]:
                break
        else:
            t = len(tripods)
            tripods.append(q)
        house, bearing, area, grey, far = zip(*q['walls'])
        # The rank of a grey among those of its picture is the same whatever curve the plate has.
        y = norm.ppf(rankdata(grey)/(len(grey)+1))
        a = np.radians(bearing)
        X = np.column_stack([np.cos(a), np.sin(a), np.cos(2*a), np.sin(2*a), np.log(far)])
        spread = X.std(0)
        X = (X-X.mean(0))/np.where(spread < 1e-3, 1e9, spread)
        faces = defaultdict(list)
        for i, name in enumerate(house):
            faces[name].append(i)
        for name, i in faces.items():
            weight = np.sqrt(np.array(area, float)[i])
            rows.append((p, t, name, np.average(y[i], weights=weight), np.average(X[i], axis=0, weights=weight), q['year']))
    p, t, name, y, X, year = zip(*rows)
    return dict(photo=np.array(p), tripod=np.array(t), house=np.array(name), y=np.array(y), X=np.array(X), year=np.array(year), letters=list(photos))


class Fit:
    """y = level + light + gain × tone + noise, with a level, a light, a gain and a noise for each
    photograph, and for each house a tone that is spread evenly about 0 with variance 1. A tone
    may change with the years: what two views share falls off with `memory`."""

    def __init__(self, d, use=None, memory=None, rounds=25):
        self.d, self.memory = d, memory or MEMORY
        use = np.ones(len(d['y']), bool) if use is None else use
        self.of = defaultdict(list)
        for i in np.flatnonzero(use):
            self.of[d['house'][i]].append(i)
        self.of = {h: np.array(i) for h, i in self.of.items()}
        n = len(d['letters'])
        self.beta, self.gain, self.noise = np.zeros((n, 6)), np.full(n, .6), np.full(n, .7)
        by = [np.flatnonzero(use & (d['photo'] == p)) for p in range(n)]
        mean, var = np.zeros(len(use)), np.ones(len(use))
        D = np.column_stack([np.ones(len(use)), d['X']])
        for _ in range(rounds):
            for h, i in self.of.items():
                mean[i], v = self.tone(h, d['year'][i])
                var[i] = np.diag(v)
            usual, common = np.average(self.gain, weights=[len(i) for i in by]), np.average(self.noise, weights=[len(i) for i in by])
            for p, i in enumerate(by):
                if not len(i):
                    continue
                A = np.column_stack([D[i], mean[i]])
                M, r = A.T@A, A.T@d['y'][i]
                M[6, 6] += var[i].sum()
                hold = np.array([0, 3, 3, 3, 3, 3, self.noise[p]/.15**2])
                r[6] += hold[6]*usual
                c = np.linalg.solve(M+np.diag(hold)+1e-9*np.eye(7), r)
                self.beta[p], self.gain[p] = c[:6], c[6]
                left = ((d['y'][i]-A@c)**2).sum()+c[6]**2*var[i].sum()
                self.noise[p] = (left+8*common)/(len(i)+8)
        self.light = (D*self.beta[d['photo']]).sum(1)

    def tone(self, h, years):
        """The tone of a house in some years, and how unsure it is."""
        i, d = self.of.get(h, np.array([], int)), self.d
        like = lambda a, b: np.exp(-np.abs(np.subtract.outer(a, b))/self.memory)
        if not len(i):
            return np.zeros(len(years)), like(years, years)
        p, t = d['photo'][i], d['tripod'][i]
        light = self.beta[p, 0]+(d['X'][i]*self.beta[p, 1:]).sum(1)
        g = self.gain[p]
        # Photographs of one tripod have the same sun and the same mistakes, and count as one.
        S = like(d['year'][i], d['year'][i])*np.outer(g, g)+np.diag(self.noise[p]*(t[:, None] == t).sum(1))
        K = like(years, d['year'][i])*g
        W = np.linalg.solve(S, K.T).T
        return W@(d['y'][i]-light), like(years, years)-W@K.T


def best(fit, h):
    """The tone in the year in which the photographs tell most."""
    years = np.unique(fit.d['year'][fit.of[h]])
    m, v = fit.tone(h, years)
    k = int(np.argmin(np.diag(v)))
    return float(m[k]), float(np.sqrt(v[k, k])), float(years[k])


def pale(m, s):
    return 1-norm.cdf((PALE-m)/s)


def write():
    d = entries()
    fit, found, new = Fit(d), {}, []
    for h in sorted(fit.of):
        i = fit.of[h]
        if len(i) < LEAST:
            continue
        m, s, year = best(fit, h)
        years, chance = d['year'][i], round(float(pale(m, s)), 2)
        found[h] = {'year': round(year, 1), 'tone': round(m, 2), 'error': round(s, 2), 'pale': chance}
        if chance >= SURE:
            if h in CONFIRMED or h in DOUBTFUL:
                found[h]['confirmed'] = h in CONFIRMED
            else:
                new.append(h)
        found[h] |= {'tripods': len(set(d['tripod'][i])), 'years': [round(float(years.min()), 1), round(float(years.max()), 1)], 'photos': [d['letters'][k] for k in d['photo'][i]]}
    about = ('How light the walls of a house were, from every photograph that shows them, by python3 -m seattle.tools.tones write. year: when the tone '
             'holds, for houses were painted again. tone: 0 is the middle of all walls measured, and 1 one standard deviation lighter. error: its standard '
             'error. pale: the probability that it is among the lightest third. confirmed: whether somebody who looked at the pictures saw a pale wall too. '
             'tripods: photographs from one place and time count once. A low tone does NOT say that a wall was dark. It is as often a pale one behind trees or '
             'in shade. Nor is any of this a colour. See docs/tones.md.')
    lines = ',\n'.join(f'  {json.dumps(h)}: {json.dumps(r)}' for h, r in found.items())
    OUT.write_text(f'{{\n "about": {json.dumps(about)},\n "houses": {{\n{lines}\n }}\n}}\n')
    sure = [r for r in found.values() if r['pale'] >= SURE]
    print(len(found), 'houses in', LEAST, 'photographs or more,', len(sure), f'pale at {SURE:.0%} or more,', sum(r.get('confirmed', False) for r in sure), 'of them confirmed. Not looked at:', new)


def held_out(memory, d=None, folds=5):
    """Leaves a house out of a tripod, and foretells its grey there from the others."""
    d = d or entries()
    fold = np.array([crc32(f'{h}/{t}'.encode()) % folds for h, t in zip(d['house'], d['tripod'])])
    rows = []
    for k in range(folds):
        fit = Fit(d, fold != k, memory)
        for i in np.flatnonzero(fold == k):
            h, p = d['house'][i], d['photo'][i]
            if h in fit.of:
                m, v = fit.tone(h, d['year'][i:i+1])
                rows.append((p, d['y'][i]-fit.light[i], fit.gain[p]*m[0], fit.gain[p]**2*v[0, 0]+fit.noise[p], len(set(d['tripod'][fit.of[h]]))))
    return np.array(rows)


def halves(seed, d=None, memory=None):
    """The tones from one half of the tripods against those from the other."""
    d = d or entries()
    side = np.random.default_rng(seed).integers(0, 2, d['tripod'].max()+1)[d['tripod']] == 1
    a, b = Fit(d, side, memory), Fit(d, ~side, memory)
    rows = []
    for h in a.of.keys() & b.of.keys():
        i = np.concatenate([a.of[h], b.of[h]])
        if len(i) >= LEAST:
            at = np.array([np.median(d['year'][i])])
            (m, v), (n, u) = a.tone(h, at), b.tone(h, at)
            rows.append((m[0], n[0], v[0, 0], u[0, 0]))
    return np.array(rows)


def painted():
    """Paints that people read from photographs, as pale or dark."""
    def records(x):
        if isinstance(x, dict):
            if 'id' in x and 'at' in x:
                yield x
            else:
                for y in x.values():
                    yield from records(y)
        elif isinstance(x, list):
            for y in x:
                yield from records(y)
    side = {'white': 1, 'cream': 1, 'weathered': 0, 'brown': 0, 'barn': 0}
    found = {}
    for file in sorted((DATA/'later/records').glob('*.json')):
        for r in records(json.loads(file.read_text())):
            guessed = json.dumps(r.get('guessed', '')).lower()
            if r.get('paint') in side and 'photo' in str((r.get('evidence') or {}).get('shape')) and not any(w in guessed for w in ('paint', 'colo')):
                found[r['id']] = side[r['paint']]
    return found


def check():
    d = entries()
    print(len(d['letters']), 'photographs of', d['tripod'].max()+1, 'tripods,', len(set(d['house'])), 'houses,', len(d['y']), 'views')
    memories = 3, MEMORY, 20, 1e9
    with Pool() as pool:
        tried = pool.map(partial(held_out, d=d), memories)
        split = pool.map(partial(halves, d=d), range(6))
    for memory, r in zip(memories, tried):
        score = norm.logpdf(r[:, 1], r[:, 2], np.sqrt(r[:, 3])).mean()
        print(f'  memory {f'{memory} years' if memory < 1e9 else 'for ever'}: held-out score {score:.4f}, r {np.corrcoef(r[:, 1], r[:, 2])[0, 1]:.3f}')
    r = tried[memories.index(MEMORY)]
    z = (r[:, 1]-r[:, 2])/np.sqrt(r[:, 3])
    print(f'Held-out greys lie within 1 error {np.mean(np.abs(z) < 1):.0%} (68 % expected) and within 2 {np.mean(np.abs(z) < 2):.0%} (95 %)')
    for low, high in (1, 1), (2, 2), (3, 4), (5, 99):
        q = r[(r[:, 4] >= low) & (r[:, 4] <= high)]
        print(f'  from {low} to {high} other tripods: {len(q)} greys, r {np.corrcoef(q[:, 1], q[:, 2])[0, 1]:.2f}')
    rs = [np.corrcoef(s[:, 0], s[:, 1])[0, 1] for s in split]
    # Each half draws its tones toward 0 by itself, so they differ by less than their two errors.
    due = np.mean([np.mean(1-s[:, 2]+1-s[:, 3]-2*(1-s[:, 2])*(1-s[:, 3])) for s in split])
    off = np.mean([np.mean((s[:, 0]-s[:, 1])**2) for s in split])
    half = float(np.mean(rs))
    print(f'Halves of the tripods, about {np.mean([len(s) for s in split]):.0f} houses: r {half:.2f} ({min(rs):.2f} to {max(rs):.2f}), so {2*half/(1+half):.2f} for both together. They differ by {np.sqrt(off):.2f}, and by the errors it should be {np.sqrt(due):.2f}')
    fit, known = Fit(d), painted()
    rows = np.array([(known[h], *best(fit, h)[:2], len(fit.of[h])) for h in fit.of if h in known])
    raw = defaultdict(list)
    for h, y in zip(d['house'], d['y']):
        raw[h].append(y)
    one = np.array([(known[h], raw[h][0]) for h in fit.of if h in known])
    above = lambda q: np.mean(np.sign(q[q[:, 0] == 1, 1][:, None]-q[q[:, 0] == 0, 1])/2+.5)
    for name, q in ('all', rows), ('in 1 or 2 photographs', rows[rows[:, 3] < 3]), ('in 3 or 4', rows[(rows[:, 3] >= 3) & (rows[:, 3] < LEAST)]), (f'in {LEAST} or more', rows[rows[:, 3] >= LEAST]):
        print(f'Paint read by eye, {name}: {int(q[:, 0].sum())} pale and {int((1-q[:, 0]).sum())} dark, the pale one is lighter in {above(q):.0%} of pairs')
    print(f'  by the grey of one photograph alone {above(one):.0%}')
    sure = pale(rows[:, 1], rows[:, 2]) >= SURE
    print(f'  of {sure.sum()} that the fit calls pale at {SURE:.0%} or more, {rows[sure, 0].mean():.0%} are pale by eye, against {rows[:, 0].mean():.0%} of all')


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) == 2 else ''
    if what == 'draw':
        subprocess.run(['node', 'src/survey/drawings.mjs', str(FOLDER)], cwd=ROOT, check=True)
    elif what == 'measure':
        with Pool() as pool:
            PATCHES.write_text(json.dumps(dict(pool.map(walls, sorted(f.with_suffix('.json') for f in FOLDER.glob('*.seen')), chunksize=4))))
    elif what in ('write', 'check'):
        globals()[what]()
    else:
        sys.exit(__doc__)
