"""The houses in front of Judkins's panorama of 1884, from corners read in U, CO, CP, CI, CK and CJ.

    python3 -m seattle.fits.fit_judkins_1884                 solves every house and lists how far each corner is off
    python3 -m seattle.fits.fit_judkins_1884 PK0499          the same for some of them
    python3 -m seattle.fits.fit_judkins_1884 --write         puts places, sizes and heights into the records, and the
                                                             windows into src/later/landmarks/judkins-1884-walls.js

The cameras stay as they are. U and CO are two plates from one tripod, so together they give the direction
of a corner and not its distance. That comes from the plan of 1884: a house may stand SHIFT metres beside its place
there, and each wall EDGE metres beside its own. CI and CK look from other places, and hold the distance where they see a house.

A house is a list of blocks, the main one first. Its picks are in data/judkins-1884.json, see there.
Corners are called by the compass of the plat: y counts to the north, x to the east. A point is
"<block><level>:<corner>", with these levels:

    f  the wall at the floor             w  the wall at the eave
    e  the edge of the roof at the eave  p  the peak of a gable on the wall
    r  the end of the ridge, with the overhang

A corner is NW, NE, SE or SW, the end of a ridge N, E, S or W. A coordinate that the scan does not give is null. Two points
joined by " to " are an edge, whose picks count only across it.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.paths import DATA, ROOT
from seattle.tools.photo_desk import Desk

SHIFT, EDGE, FLOOR, WALL, RISE = 1., .3, .6, 1.2, 1.
# Pixels at 1800 wide that a corner may be off, for every photograph, and its own error in metres.
READ, BUILT = 1.3, .06
FILE = DATA/'judkins-1884.json'
TURN = {'S': 0, 'E': 90, 'N': 180, 'W': 270}
desks = {}


def desk(letter):
    if letter not in desks:
        desks[letter] = Desk(letter)
    return desks[letter]


def points(b, box, z, high, rise):
    """The points of a block by name. `z` is the elevation of the floor."""
    x0, y0, x1, y1 = box
    over, end = b.get('over', .36), b.get('end', .32)
    roof, along = b.get('roof', 'gable'), b.get('ridge', 'NS')
    corner = {'NW': (x0, y1), 'NE': (x1, y1), 'SE': (x1, y0), 'SW': (x0, y0)}
    out = {}
    mx, my, eave = (x0+x1)/2, (y0+y1)/2, z+high
    half = {'hip': min(x1-x0, y1-y0)/2, 'gable': (x1-x0 if along == 'NS' else y1-y0)/2}.get(roof, 1)
    for k, (x, y) in corner.items():
        out['f:'+k], out['w:'+k] = (x, y, z), (x, y, eave)
        ox, oy = (1 if 'E' in k else -1), (1 if 'N' in k else -1)
        if roof == 'gable':
            a, c = (over, end) if along == 'NS' else (end, over)
            out['e:'+k] = (x+ox*a, y+oy*c, eave-rise*over/half)
        elif roof == 'lean':
            up = b['up']
            here = eave+(rise if up in k else 0)
            slope = rise/(y1-y0 if up in 'NS' else x1-x0)
            out['w:'+k] = (x, y, here)
            low = up not in k
            out['e:'+k] = (x+ox*(over if low and up in 'EW' else 0 if up in 'EW' else end), y+oy*(over if low and up in 'NS' else 0 if up in 'NS' else end), here-(slope*over if low else 0))
        else:
            out['e:'+k] = (x+ox*over, y+oy*over, eave-(rise*over/half if roof == 'hip' else 0))
    top = eave+rise
    if roof == 'gable':
        ends = {'N': (mx, y1), 'S': (mx, y0)} if along == 'NS' else {'E': (x1, my), 'W': (x0, my)}
        for k, (x, y) in ends.items():
            out['p:'+k] = (x, y, top)
            out['r:'+k] = (x+end*{'E': 1, 'W': -1}.get(k, 0), y+end*{'N': 1, 'S': -1}.get(k, 0), top)
    elif roof == 'hip':
        s = 1-b.get('deck', 0)
        if s < 1:
            for k, (x, y) in corner.items():
                out['d:'+k] = (x-(1 if 'E' in k else -1)*half*s, y-(1 if 'N' in k else -1)*half*s, eave+rise*s)
        dy, dx = max(0, (y1-y0)/2-half), max(0, (x1-x0)/2-half)
        out['r:N'], out['r:S'] = (mx, my+dy, top), (mx, my-dy, top)
        out['r:E'], out['r:W'] = (mx+dx, my, top), (mx-dx, my, top)
    return out


class House:
    def __init__(self, key, q):
        self.key, self.q, self.blocks = key, q, q['blocks']
        n = len(self.blocks)
        self.twist = np.radians(q.get('twist', 0))
        self.guess = np.array([0, 0, q['floor'], *[k for b in self.blocks for k in (0, 0, 0, 0, b['wall'], b.get('rise', 0))]], float)
        loose = [q.get('shift', SHIFT)]*2+[q.get('loose', FLOOR)]
        for b in self.blocks:
            e = b.get('edge', EDGE)
            loose += [*(e if isinstance(e, list) else [e]*4), b.get('high', WALL), b.get('steep', RISE)]
        self.loose = np.array(loose)
        self.middle = np.array([(self.blocks[0]['box'][0]+self.blocks[0]['box'][2])/2, (self.blocks[0]['box'][1]+self.blocks[0]['box'][3])/2])
        self.rows = []
        for letter, picks in q['picks'].items():
            d = desk(letter)
            for name, seen in picks.items():
                if ' to ' in name:
                    self.rows += [(d, letter, name, *name.split(' to '), s) for s in seen]
                else:
                    self.rows.append((d, letter, name, name, None, seen))
        self.solve()

    def turned(self, p):
        c, s = np.cos(self.twist), np.sin(self.twist)
        a = np.array(p, float)
        d = a[:2]-self.middle
        return np.array([self.middle[0]+c*d[0]-s*d[1], self.middle[1]+s*d[0]+c*d[1], a[2]])

    def shaped(self, p):
        out, boxes = {}, []
        for i, b in enumerate(self.blocks):
            e = p[3+6*i:9+6*i]
            box = np.array(b['box'])+e[:4]+[p[0], p[1], p[0], p[1]]
            boxes.append((box, e[4], e[5]))
            for k, v in points(b, box, p[2], e[4], e[5]).items():
                out[f'{i}{k}'] = v
        return out, boxes

    def errors(self, p):
        at, _ = self.shaped(p)
        out = []
        for d, _, name, one, two, seen in self.rows:
            a = self.turned(at[one])
            q = d.px(a)[0]
            per = 1/np.hypot(READ*d.wide/1800, BUILT*d.f/np.linalg.norm(a-d.cam))
            if two:
                r = d.px(self.turned(at[two]))[0]-q
                r /= np.hypot(*r)
                away = np.array(seen)-q
                out += [(away[0]*r[1]-away[1]*r[0])*per, 0]
            else:
                out += [0 if s is None else (k-s)*per for k, s in zip(q, seen)]
        return np.array(out)

    def solve(self):
        free = self.loose > 0
        def misses(k):
            p = self.guess.copy()
            p[free] += k
            return np.concatenate([self.errors(p), k/self.loose[free]])
        found = least_squares(misses, np.zeros(free.sum()), loss='soft_l1', x_scale='jac', max_nfev=60)
        self.p = self.guess.copy()
        self.p[free] += found.x
        self.dev = np.zeros(len(self.p))
        self.dev[free] = np.sqrt(np.diag(np.linalg.pinv(found.jac.T@found.jac)))
        self.at, self.boxes = self.shaped(self.p)

    def report(self):
        p, floor = self.p, self.p[2]
        size = [f'{b[2]-b[0]:.2f}x{b[3]-b[1]:.2f} wall {h:.2f} rise {r:.2f}' for b, h, r in self.boxes]
        print(f"{self.key} {self.q.get('name', '')}  moved {p[0]:+.2f} {p[1]:+.2f} ±{self.dev[0]:.2f}  floor {floor:.2f} (guess {self.guess[2]:.2f}) ±{self.dev[2]:.2f}")
        for i, s in enumerate(size):
            e = p[3+6*i:7+6*i]
            print(f"   block {i}: {s}   edges {e.round(2).tolist()}")
        for (d, letter, name, one, two, seen), k in zip(self.rows, range(len(self.rows))):
            q = d.px(self.turned(self.at[one]))[0]
            if two:
                r = d.px(self.turned(self.at[two]))[0]-q
                r /= np.hypot(*r)
                off = [float((seen[0]-q[0])*r[1]-(seen[1]-q[1])*r[0])]
            else:
                off = [None if s is None else float(a-s) for a, s in zip(q, seen)]
            flag = ' <--' if max(abs(o) for o in off if o is not None) > 4*d.wide/1800 else ''
            print(f"      {letter:2} {name:14} {str(seen):18} off {[None if o is None else round(o, 1) for o in off]}{flag}")

    # ---- the record
    def frame(self):
        face = self.q['face']
        a = np.radians(TURN[face])+self.twist
        b = self.boxes[0][0]
        return a, np.array([(b[0]+b[2])/2, (b[1]+b[3])/2])

    def local(self, box):
        """[u, v, w, d] of a rectangle of the plat in the frame of the front."""
        a, m = np.radians(TURN[self.q['face']]), self.frame()[1]
        c, s = round(np.cos(a)), round(np.sin(a))
        x, y = (box[0]+box[2])/2-m[0], (box[1]+box[3])/2-m[1]
        w, d = box[2]-box[0], box[3]-box[1]
        return [x*c+y*s, y*c-x*s, *((w, d) if c else (d, w))]

    def side(self, k):
        """The side of the front frame that looks to a point of the compass."""
        order = 'SENW'
        return ['front', 'right', 'back', 'left'][(order.index(k)-order.index(self.q['face'])) % 4]

    def ridge(self, b):
        along = b.get('ridge', 'NS')
        return 'in' if (along == 'NS') == (self.q['face'] in 'NS') else 'across'

    def record(self):
        a, m = self.frame()
        r = lambda v, n=2: round(float(v), n)+0.
        (box, high, rise), b = self.boxes[0], self.blocks[0]
        u, v, w, d = self.local(box)
        out = dict(at=[r(m[0]), r(m[1])], size=[r(w), r(d)], turn=r(np.degrees(a) % 360, 1), storeys=b['storeys'], roof=b.get('roof', 'gable'),
                   floor=r(self.p[2]), wall=r(high))
        if out['roof'] != 'flat':
            out['rise'] = r(rise)
        if out['roof'] == 'gable':
            out['ridge'] = self.ridge(b)
        wings = []
        for (box, high, rise), b in zip(self.boxes[1:], self.blocks[1:]):
            if b.get('porch'):
                continue
            u, v, w, d = self.local(box)
            roof = b.get('roof', 'gable')
            wings.append([r(u), r(v), r(w), r(d), b['storeys'], roof, self.ridge(b) if roof == 'gable' else None, r(high), r(rise)])
        if wings:
            out['wings'] = wings
        return out

    def openings(self):
        """Windows and doors: block, side, metres along the wall from its left end as one faces it, sill above the floor, width, height, words."""
        rows = []
        for q in self.q.get('openings', []):
            letter, i, k, u0, v0, u1, v1, *words = q
            d, box = desk(letter), self.boxes[i][0]
            axis, at = {'N': (1, box[3]), 'S': (1, box[1]), 'E': (0, box[2]), 'W': (0, box[0])}[k]
            um, vm = (u0+u1)/2, (v0+v1)/2
            back = lambda u, v: self.unturned(self.onto(d, u, v, axis, at))
            l, r, low, high = back(u0, vm), back(u1, vm), back(um, v1), back(um, v0)
            j = 1-axis
            along = {'N': lambda p: box[2]-p[0], 'S': lambda p: p[0]-box[0], 'E': lambda p: p[1]-box[1], 'W': lambda p: box[3]-p[1]}[k]
            x = sorted([along(l), along(r)])
            rows.append([i, self.side(k), round(float(sum(x)/2), 2), round(float(low[2]-self.p[2]), 2), round(float(x[1]-x[0]), 2), round(float(high[2]-low[2]), 2), *words])
        return rows

    def unturned(self, p):
        c, s = np.cos(-self.twist), np.sin(-self.twist)
        d = p[:2]-self.middle
        return np.array([self.middle[0]+c*d[0]-s*d[1], self.middle[1]+s*d[0]+c*d[1], p[2]])

    def onto(self, d, u, v, axis, at):
        """The point of a sight line on a wall of this house."""
        ray = d.axes.T@[(u-d.middle[0])/d.f, (d.middle[1]-v)/d.f, 1]
        c, s = np.cos(self.twist), np.sin(self.twist)
        n = np.array([-s, c]) if axis else np.array([c, s])
        spot = self.middle.copy()
        spot[axis] = at
        spot = self.turned([*spot, 0])[:2]
        t = ((spot-d.cam[:2])@n)/(ray[:2]@n)
        return d.cam+t*ray


def houses(only=()):
    rows = json.loads(FILE.read_text())
    return [House(k, q) for k, q in rows.items() if not only or k in only]


def later(h, row):
    """The fields of a later record that the corners settle."""
    q, new = h.q, h.record()
    row.pop('ridge', None), row.pop('wings', None), row.pop('porches', None), row.pop('trace', None), row.pop('bays', None)
    row |= new | q.get('record', {})
    if 'model' not in q.get('record', {}):
        row['model'] = 'judkins-house'
    row['evidence'] = {'place': 'photograph', 'size': 'photograph', 'shape': 'photograph'}
    seen = [f'photograph {k}' for k in q['picks']]
    row['sources'] = row.get('sources', []) + [k for k in seen if k not in row.get('sources', [])]
    row['guessed'] = q.get('record', {}).get('guessed') or q.get('guessed', ['the sides that look away from Denny Hill', 'the colours'])
    row['why'] = q['why']
    return row


def early(h, row):
    """The same for a house of 1878, whose wings are given by their left front corner."""
    new, q = h.record(), h.q
    w, d = new['size']
    row |= dict(at=new['at'], size=new['size'], storeys=new['storeys'], floor=new['floor'], wall=new['wall'])
    row |= {k: new[k] for k in ('roof', 'rise', 'ridge') if k in new}
    row['evidence'] = {'place': 'photograph', 'size': 'photograph', 'shape': 'photograph'}
    wings = []
    for u, v, a, b, n, roof, ridge, wall, rise in new.get('wings', []):
        wings.append({'at': [round(u-a/2+w/2, 2)+0., round(v-b/2+d/2, 2)+0.], 'size': [a, b], 'storeys': n, 'roof': roof, **({'ridge': ridge} if ridge else {}), 'wall': wall, 'rise': rise})
    row.pop('wings', None)
    if wings:
        row['wings'] = wings
    row.pop('picks', None), row.pop('fit', None)
    name = lambda i, side: side if i == 0 else f'wing {i} {side}'
    row['openings'] = [{'side': name(i, side), 'at': x, 'wide': wide, 'sill': sill, 'high': high, **({'door': True} if 'door' in more else {})} for i, side, x, sill, wide, high, *more in h.openings()]
    row['blank'] = sorted({o['side'] for o in row['openings']} | set(q.get('blank', [])))
    row['blank'] += [f"attic {'far' if k == 'back' else 'near'}" for k in ('back', 'front') if k in row['blank'] and row['storeys'] % 1]
    row['photos'] = sorted(set(row.get('photos', [])) | {k for k in q['picks'] if len(k) == 1})
    return row | q.get('record', {})


def write(every):
    left = {h.key: h for h in every if h.q.get('write', True)}
    for path in sorted((DATA/'later/records').glob('*.json')):
        lines, changed = path.read_text().split('\n'), False
        for i, line in enumerate(lines):
            start = line[:16].replace(' ', '')
            if not start.startswith('{"id":"') or (key := start[7:].split('"')[0]) not in left:
                continue
            end = ',' if line.rstrip().endswith(',') else ''
            row = later(left.pop(key), json.loads(line.rstrip().rstrip(',')))
            tight = {'separators': (',', ':')} if '{"id":"' in line else {}
            lines[i], changed = json.dumps(row, ensure_ascii=False, **tight)+end, True
        if changed:
            path.write_text('\n'.join(lines))
    for path in sorted((DATA/'houses').glob('*.json')):
        lines, changed = path.read_text().split('\n'), False
        for i, line in enumerate(lines):
            key = line.strip()[1:].split('"')[0]
            if key not in left:
                continue
            end = ',' if line.rstrip().endswith(',') else ''
            head, body = line.split(':', 1)
            lines[i] = head+': '+json.dumps(early(left.pop(key), json.loads(body.rstrip().rstrip(','))), ensure_ascii=False)+end
            changed = True
        if changed:
            path.write_text('\n'.join(lines))
    print('no record of', ', '.join(left) or 'none')
    rows = {}
    for h in every:
        if h.key[0] == 'S' or not h.q.get('write', True):
            continue
        porches = []
        for (box, high, rise), b in zip(h.boxes, h.blocks):
            if b.get('porch'):
                u, v, w, d = h.local(box)
                porches.append([round(k, 2)+0. for k in (u-w/2, v-d/2, u+w/2, v+d/2, high, rise)])
        n = lambda i: i-sum(bool(b.get('porch')) for b in h.blocks[:i])
        opened = [[n(i), *o] for i, *o in h.openings()]
        seen = sorted({f'{i} {side}' for i, side, *_ in opened} | {f"{n(int(k[0]))} {h.side(k[1])}" for k in h.q.get('seen', [])})
        rows[h.key] = {'seen': seen, 'openings': opened, **({'porches': porches} if porches else {})}
    out = '// Written by seattle/fits/fit_judkins_1884.py from the corners in data/judkins-1884.json.\n'
    out += '// openings: block, side, metres from the left end of the wall to the middle, sill, width, height.\n'
    out += '// seen: the walls that a photograph shows. porches: left, front, right, back, eave, rise.\nexport default {\n'
    out += ''.join(f'  {k}: {json.dumps(v)},\n' for k, v in rows.items())+'};\n'
    (ROOT/'src/later/landmarks/judkins-1884-walls.js').write_text(out)


def main():
    only = [a for a in sys.argv[1:] if not a.startswith('--')]
    every = houses(only)
    for h in every:
        h.report()
        for o in h.openings():
            print('        ', o)
    if '--write' in sys.argv:
        write(houses())
    off = {}
    for h in every:
        e = h.errors(h.p).reshape(-1, 2)
        for (d, letter, *_), k in zip(h.rows, e):
            off.setdefault(letter, []).append(float(np.hypot(*k)))
    for k, v in off.items():
        print(f'{k}: {len(v)} picks, middle {np.median(v):.2f}, nine tenths under {np.quantile(v, .9):.2f} of what is expected')


if __name__ == '__main__':
    main()
