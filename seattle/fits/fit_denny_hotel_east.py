"""The houses east of the Denny Hotel, read off CT, BF, BG and BD: where they stand, their heights, windows and doors.

    python3 -m seattle.fits.fit_denny_hotel_east bf                 solves the houses of one picture and prints how well they fit
    python3 -m seattle.fits.fit_denny_hotel_east bf --write [DE0762 ...]
                                                                    puts the shapes into the records of those houses, or of all
                                                                    in the file, and the openings into data/later/denny-hotel-east/bf.json
    python3 -m seattle.fits.fit_denny_hotel_east draw BF out.png 560 330 890 520 [DE0762 ...]
                                                                    walls, roofs and picks drawn over a piece of the scan. A name with
                                                                    a slash, bf/DE0762, draws the solved house and not the record

The cameras are those of fit_denny_swale_1892, fit_pike_terry_1892 and fit_denny_east_1892, and stay as they are.
What was read in the scans is in data/later/denny-hotel-east/<part>.picks.json, for each house:

    "photo"   the letter of the picture
    "shape"   places in pixels, null for a coordinate that cannot be read. FL, FR, BR and BL are the corners of the
              main block. FL0 is its foot at the floor, FLe the top of the wall, FLo the tip of the eave outside of it.
              r1 and r2 are the ends of the ridge, the front or left one first, R1 and R2 with the overhang of a gable.
              "1:FLe" is the same of the first wing. "0" to "9" is the order of the wings in the record
    "free"    more that may change: "turn"
    "sides"   for a side of a block, "front" or "front:1", rectangles [left, top, right, bottom, kind] in pixels
    "record"  what the picture says beside that and goes into the record: porches, paint, why, or wings that the map lacks
    "smoke"   chimneys, [left, top, right, bottom, u or null, v]: v is where in the house it stands, in metres, the rest is read

<part>.before.json keeps the place and heights that a record had at first, so that every run begins from the same.

A house is moved, and its sides are stretched, no more than the pixels ask. Each of them has a cost: MOVE metres
for the place, SIZE for the plan and HIGH for a height. The ray through each opening is brought to the plane of its wall.
src/later/landmarks/denny-hotel-east-<part>.js builds the houses from the records and the openings.
"""
import json
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares

from seattle.paths import DATA
from seattle.tools.photo_desk import Desk, ground

FOLDER = DATA/'later/denny-hotel-east'
MOVE, SIZE, HIGH, OVER = 1.5, .35, 1.5, .4


def picks(part):
    return json.loads((FOLDER/f'{part}.picks.json').read_text())


def records():
    found = {}
    for f in sorted((DATA/'later/records').glob('*.json')):
        d = json.loads(f.read_text())
        for r in d if isinstance(d, list) else d.get('buildings', []):
            found[r['id']] = r
    return found


def grounded(r):
    """The record, with the floor of a house that has none half a metre over the ground of the walk."""
    if 'floor' not in r:
        g = ground([r['at']])[0]
        r = r | {'floor': round((g or 0)+.5, 2)}
    return r


def blocks(r):
    """[left, front, right, back, eave, rise, roof, ridge, up] of the main block and its wings."""
    w, d = r['size']
    rows = [[0, 0, w, d, r.get('storeys', 1), r.get('roof', 'gable'), r.get('ridge'), r.get('wall', 3*r.get('storeys', 1)), r.get('rise', 0)]]
    rows += [list(q)+[None]*(9-len(q)) for q in r.get('wings', [])]
    out = []
    for u, v, a, b, n, roof, ridge, wall, rise in rows:
        gaps = dict(back=-d/2-(v+b/2), front=v-b/2-d/2, right=-w/2-(u+a/2), left=u-a/2-w/2)
        out.append([u-a/2, v-b/2, u+a/2, v+b/2, wall if wall is not None else 3*(n or 1), rise or 0, roof or 'gable', ridge or ('in' if b >= a else 'across'), min(gaps, key=lambda k: abs(gaps[k]))])
    return out


class House:
    def __init__(self, r):
        self.r, self.floor, self.blocks = r, r.get('floor', 0), blocks(r)
        t = np.radians(r.get('turn', 0))
        self.c, self.s = np.cos(t), np.sin(t)
        self.x, self.y = r['at']

    def out(self, u, v, z):
        return [self.x+u*self.c-v*self.s, self.y+u*self.s+v*self.c, self.floor+z]

    def edge(self, side):
        side, _, k = side.partition(':')
        l, f, r, b = self.blocks[int(k or 0)][:4]
        return dict(front=((l, f), (r, f)), right=((r, f), (r, b)), back=((r, b), (l, b)), left=((l, b), (l, f)))[side]

    def on(self, desk, side, u, v):
        """Metres along a wall and above the floor, for a pixel."""
        a, b = (np.array(p) for p in self.edge(side))
        return self.upon(desk, a, b, u, v)

    def upon(self, desk, a, b, u, v):
        way = (b-a)/np.linalg.norm(b-a)
        p, q = (np.array(self.out(*k, 0)) for k in (a, b))
        n = np.array([(q-p)[1], -(q-p)[0], 0])
        ray = desk.axes.T @ [(u-desk.middle[0])/desk.f, (desk.middle[1]-v)/desk.f, 1]
        at = desk.cam+ray*(n@(p-desk.cam))/(n@ray)
        d = at-[self.x, self.y, self.floor]
        local = np.array([d[0]*self.c+d[1]*self.s, d[1]*self.c-d[0]*self.s])
        return float((local-a)@way), float(d[2])

    def openings(self, desk, side, boxes):
        rows = []
        for l, t, r, b, *kind in boxes:
            m, n = (l+r)/2, (t+b)/2
            x0, x1, y0, y1 = self.on(desk, side, l, n)[0], self.on(desk, side, r, n)[0], self.on(desk, side, m, b)[1], self.on(desk, side, m, t)[1]
            rows.append([round((x0+x1)/2, 2), round(y0, 2), round(abs(x1-x0), 2), round(y1-y0, 2), *kind])
        return rows


def lines(h):
    """The edges of the walls and roofs, as pairs of points of the house."""
    out = []
    for l, f, r, b, e, rise, roof, ridge, up in h.blocks:
        p = [(l, f), (r, f), (r, b), (l, b)]
        for i in range(4):
            j = (i+1) % 4
            out += [((*p[i], 0), (*p[j], 0)), ((*p[i], e), (*p[j], e)), ((*p[i], 0), (*p[i], e))]
        m, n, half = (l+r)/2, (f+b)/2, min(r-l, b-f)/2
        if roof == 'gable':
            ends = [(m, f), (m, b)] if ridge == 'in' else [(l, n), (r, n)]
            foot = [[p[0], p[1]], [p[2], p[3]]] if ridge == 'in' else [[p[0], p[3]], [p[1], p[2]]]
        elif roof in ('hip', 'pyramid'):
            ends = [(m, f+half), (m, b-half)] if b-f >= r-l else [(l+half, n), (r-half, n)]
            foot = [[p[0], p[1]], [p[2], p[3]]] if b-f >= r-l else [[p[0], p[3]], [p[1], p[2]]]
        elif roof == 'lean':
            i = dict(front=(0, 1), right=(1, 2), back=(2, 3), left=(3, 0))[up]
            ends, foot = [p[k] for k in i], []
            o = [k for k in range(4) if k not in i]
            for k in i:
                q = next(j for j in o if (j-k) % 4 in (1, 3))
                out += [((*p[k], e+rise), (*p[q], e))]
        else:
            continue
        out.append(((*ends[0], e+rise), (*ends[1], e+rise)))
        out += [((*ends[k], e+rise), (*q, e)) for k, two in enumerate(foot) for q in two]
    return out


def spot(h, name):
    """A named place of a house, see "shape" above."""
    k, _, what = name.rpartition(':')
    l, f, r, b, e, rise, roof, ridge, up = h.blocks[int(k or 0)]
    over = OVER
    if what[0] in 'rR':
        m, n, half, out = (l+r)/2, (f+b)/2, min(r-l, b-f)/2, over if what[0] == 'R' else 0
        inset = half if roof in ('hip', 'pyramid') else -out
        first = what[1] == '1'
        long = b-f >= r-l if roof in ('hip', 'pyramid') else ridge == 'in'
        return (m, f+inset if first else b-inset, e+rise) if long else (l+inset if first else r-inset, n, e+rise)
    u, v = l if what[1] == 'L' else r, f if what[0] == 'F' else b
    if what[2] == '0':
        return u, v, 0
    side = dict(front=what[0] == 'F', back=what[0] == 'B', left=what[1] == 'L', right=what[1] == 'R')
    z = e+(rise if roof == 'lean' and side[up] else 0)
    if what[2] == 'e':
        return u, v, z
    half = min(r-l, b-f)/2
    fall = {'hip': over*rise/half, 'gable': over*rise/((r-l if ridge == 'in' else b-f)/2)}.get(roof, 0)
    return u+(-over if side['left'] else over), v+(-over if side['front'] else over), z-fall


def solve(r, desk, shape, free=()):
    """The record with the place, plan and heights that suit the pixels, and what is left over."""
    r = json.loads(json.dumps(r))
    r['wings'] = [list(w)+[None]*(9-len(w)) for w in r.get('wings', [])]
    base = blocks(r)
    for w, b in zip(r['wings'], base[1:]):
        w[5:9] = b[6], b[7], b[4], b[5]
    r.setdefault('wall', base[0][4]), r.setdefault('rise', base[0][5])
    used = sorted({int(n.rpartition(':')[0] or 0) for n in shape})

    def apply(p):
        q = json.loads(json.dumps(r))
        q['at'] = [r['at'][0]+p[0], r['at'][1]+p[1]]
        q['size'] = [r['size'][0]+p[2], r['size'][1]+p[3]]
        q['floor'], q['turn'] = r['floor']+p[4], r.get('turn', 0)+p[5]
        q['wall'], q['rise'] = r['wall']+p[6], r['rise']+p[7]
        for i, w in enumerate(q['wings']):
            d = p[8+6*i:14+6*i]
            for k, x in zip((0, 1, 2, 3, 7, 8), d):
                w[k] += x
            # A wing stays where it touches the block.
            w[0] += np.sign(w[0])*p[2]/2*(abs(w[0]) > r['size'][0]/2)
            w[1] += np.sign(w[1])*p[3]/2*(abs(w[1]) > r['size'][1]/2)
        return q

    cost = [MOVE, MOVE, SIZE, SIZE, HIGH, 4 if 'turn' in free else 1e-4, HIGH, HIGH]
    for i in range(len(r['wings'])):
        on = i+1 in used
        cost += [SIZE if on else 1e-4]*4+[HIGH if on else 1e-4]*2
    cost = np.array(cost)

    def misses(p):
        h = House(apply(p))
        seen = desk.px([h.out(*spot(h, n)) for n in shape])
        return np.array([[0 if w is None else s-w for s, w in zip(row, want)] for row, want in zip(seen, shape.values())])

    found = least_squares(lambda s: np.r_[misses(s*cost).ravel(), s], np.zeros(len(cost)), loss='soft_l1', f_scale=2)
    q = apply(found.x*cost)
    for k in ('at', 'size'):
        q[k] = [round(x, 2) for x in q[k]]
    for k in ('floor', 'turn', 'wall', 'rise'):
        q[k] = round(q[k], 2)
    q['wings'] = [[round(x, 2) if isinstance(x, float) else x for x in w] for w in q['wings']]
    return q, misses(found.x*cost), found.x*cost


SHAPE = 'at size turn floor wall rise wings'.split()


def before(part):
    f = FOLDER/f'{part}.before.json'
    return json.loads(f.read_text()) if f.exists() else {}


def solved(part, only=()):
    """id, the record as solved, its openings and what is left over, for every house of a part."""
    all_, desks, first = records(), {}, before(part)
    for i, p in picks(part).items():
        if only and i not in only:
            continue
        r = all_[i]
        if i in first:
            r = {k: v for k, v in r.items() if k not in SHAPE} | first[i]
        r = grounded(r | p.get('record', {}))
        if p['photo'] not in desks:
            desks[p['photo']] = Desk(p['photo'])
        desk, left, moved = desks[p['photo']], None, None
        if p.get('shape'):
            r, left, moved = solve(r, desk, p['shape'], p.get('free', ()))
        yield i, r, House(r), p, desk, left, moved


def draw(letter, out, box, ids):
    desk, all_ = Desk(letter), records()
    l, t, r, b = box
    s, im = 1400/(r-l), desk.piece(*box)
    line = lambda p, q, ink: cv2.line(im, *(tuple(int(k) for k in (z-[l, t])*s) for z in desk.px([p, q])), ink, 1, 16)
    houses = [(House(grounded(all_[i])), {}) for i in ids if '/' not in i]
    for part in {i.split('/')[0] for i in ids if '/' in i}:
        only = [i.split('/')[1] for i in ids if i.startswith(part+'/') and i[-1] != '/']
        houses += [(h, p) for i, r, h, p, d, *_ in solved(part, only) if p['photo'] == letter]
    for h, p in houses:
        for a, c in lines(h):
            line(h.out(*a), h.out(*c), (0, 220, 255))
        for boxes in p.get('sides', {}).values():
            for x0, y0, x1, y1, *_ in boxes:
                cv2.rectangle(im, (int((x0-l)*s), int((y0-t)*s)), (int((x1-l)*s), int((y1-t)*s)), (120, 255, 80), 1)
        for u, v in p.get('shape', {}).values():
            if u is not None and v is not None:
                cv2.circle(im, (int((u-l)*s), int((v-t)*s)), 4, (255, 120, 255), 1, 16)
        u, v = desk.px([h.out(0, 0, h.blocks[0][4])])[0]
        cv2.putText(im, h.r['id'], (int((u-l)*s)-20, int((v-t)*s)), 0, .45, (0, 0, 255), 1, 16)
    cv2.imwrite(out, im)


def store(changed):
    """Puts records back into their files, a record a line."""
    for f in sorted((DATA/'later/records').glob('*.json')):
        rows = f.read_text().split('\n')
        new = []
        for row in rows:
            i = row[7:].split('"')[0] if row.startswith('{"id":"') else row[8:].split('"')[0] if row.startswith('{"id": "') else None
            if i in changed:
                tight = row.startswith('{"id":"')
                row = json.dumps(changed[i], ensure_ascii=False, separators=(',', ':') if tight else (', ', ': '))+(',' if row.endswith(',') else '')
            new.append(row)
        if new != rows:
            f.write_text('\n'.join(new))


def main(part, write, only):
    out, changed, all_, first = {}, {}, records(), before(part)
    if (FOLDER/f'{part}.json').exists():
        out = json.loads((FOLDER/f'{part}.json').read_text())
    for i, r, h, p, desk, left, moved in solved(part, only):
        if left is not None:
            off = np.abs(left).max(1)
            print(f"{i}  moved {moved[0]:5.2f} {moved[1]:5.2f}  wider {moved[2]:5.2f} {moved[3]:5.2f}  floor {r['floor']}  wall {r['wall']}  rise {r['rise']}  middle {np.median(off):.1f} px, worst {off.max():.1f} at {list(p['shape'])[off.argmax()]}")
            first.setdefault(i, {k: all_[i][k] for k in SHAPE if k in all_[i]})
            keep = all_[i] | p.get('record', {}) | {'model': 'hotel-east-'+i.lower()}
            keep['evidence'] = keep['evidence'] | {'shape': 'photograph'}
            keep['sources'] = list(dict.fromkeys([*keep.get('sources', ['Sanborn 1893']), 'photograph '+p['photo'], 'docs/research/denny-hotel-east.md']))
            keep |= {k: r[k] for k in ('at', 'size', 'turn', 'floor', 'wall', 'rise') if k in keep or r[k]}
            if r['wings']:
                keep['wings'] = r['wings']
            changed[i] = keep
        sides = {}
        for side, boxes in p.get('sides', {}).items():
            a, b = h.edge(side)
            long, k = np.hypot(b[0]-a[0], b[1]-a[1]), h.blocks[int(side.partition(':')[2] or 0)]
            sides[side] = rows = h.openings(desk, side, boxes)
            for x, y, w, high, *kind in rows:
                wrong = [n for n, bad in (('left', x-w/2 < 0), ('right', x+w/2 > long), ('low', y < -.35), ('high', y+high > k[4]+k[5]*1.02), ('size', not .3 < w < 4 or not .3 < high < 4)) if bad]
                print(f"    {side:9} {x:6.2f} of {long:5.2f}  sill {y:5.2f}  {w:4.2f} x {high:4.2f}  {' '.join(map(str, kind)):3} {' '.join(wrong)}")
        smoke = []
        for l, t, r1, b, u, v in p.get('smoke', []):
            # The plane through the house that holds the chimney, square to the front or to the side.
            m, n = (l+r1)/2, (t+b)/2
            e, f = (np.array([-50., v]), np.array([50., v])) if u is None else (np.array([u, 50.]), np.array([u, -50.]))
            x, z = h.upon(desk, e, f, m, t)
            x0, x1 = h.upon(desk, e, f, l, n)[0], h.upon(desk, e, f, r1, n)[0]
            smoke.append([round(x-50, 2) if u is None else u, v if u is None else round(50-x, 2), round(z, 2), round(abs(x1-x0), 2)])
            print('    chimney at', smoke[-1])
        out[i] = dict(sides=sides) | (dict(smoke=smoke) if smoke else {})
    if write:
        store(changed)
        (FOLDER/f'{part}.before.json').write_text('{\n'+',\n'.join(f'{json.dumps(i)}: {json.dumps(s)}' for i, s in sorted(first.items()))+'\n}\n')
        (FOLDER/f'{part}.json').write_text('{\n'+',\n'.join(f'{json.dumps(i)}: {json.dumps(s)}' for i, s in sorted(out.items()))+'\n}\n')


if __name__ == '__main__':
    if sys.argv[1:2] == ['draw']:
        draw(sys.argv[2], sys.argv[3], [int(k) for k in sys.argv[4:8]], sys.argv[8:])
    else:
        main(sys.argv[1], '--write' in sys.argv, [a for a in sys.argv[2:] if a[0] != '-'])
