"""The houses of the hillside between Pike and Stewart, read from photograph DD.

    python3 -m seattle.fits.fit_waterfront_cabins_houses            the sizes it gives
    python3 -m seattle.fits.fit_waterfront_cabins_houses --write    the same, and the files

Each house is a list of parts. A part is read as pixels of the scan of 10,000 by 3,960, and the camera of
fit_waterfront_cabins.py turns them into metres. The picture says where a thing lies across and up. How far
from the water it stands comes from the map of 1893, or from the part it is fixed to. What lies behind a
front, and all sides away from the bay, are not in the picture and are named as guesses in the records.

--write makes src/later/landmarks/waterfront-cabins-sizes.js, which the model "hillside" draws, and puts the
place, size, floor, wall and rise of each house into its record in data/later/records."""
import json
import re
import sys
from pathlib import Path
import numpy as np
from . import fit_waterfront_cabins as W

ROOT = Path(__file__).resolve().parents[2]
SIZES = ROOT/'src/later/landmarks/waterfront-cabins-sizes.js'
RECORDS = ROOT/'data/later/records'
CAM = W.solve()
HOUSES = {}


def ends(v):
    return v if isinstance(v, (tuple, list)) else (v, v)


DECK = -53.12  # Railroad Avenue in waterfront.json


class House:
    """A house whose front to the bay goes through x, y. turn is that of the front: 270 looks due west."""

    auto = False      # when true, openings go on the nearest wall that they fall on

    def __init__(self, id, x, y, turn=270, on='boards', paint='weathered', trim='weathered', **record):
        self.id, self.at, self.turn, self.on, self.paint, self.trim, self.record = id, (x, y), turn, on, paint, trim, record
        a = np.radians(turn)
        self.axes = np.array([[np.cos(a), np.sin(a), 0], [-np.sin(a), np.cos(a), 0], [0, 0, 1]])
        self.parts, self.boxes, self.v, self.u = [], [], 0., None
        HOUSES[id] = self

    def face(self, u, v):
        """The depth of the nearest wall that a pixel falls on, or else that of the last body."""
        found = []
        for _, (a, d, b, _), low, high, rise, *_ in self.boxes if self.auto else ():
            x, z = self.front(u, v, d)
            if a <= x <= b and low <= z <= high+rise:
                found.append(d)
        return min(found) if found and self.v >= min(found) else self.v

    # ---- places
    def ray(self, u, v):
        a, b = W.meet(CAM, self.at[0], u, v), np.array(CAM[:3])
        o = np.array([*self.at, 0.])
        return self.axes@(b-o), self.axes@(np.array(a)-b)

    def front(self, u, v, deep=None):
        """u and z where a pixel meets the upright plane at that depth."""
        o, d = self.ray(u, v)
        p = o+d*((self.v if deep is None else deep)-o[1])/d[1]
        return p[0], p[2]

    def end(self, u, v, at):
        """v and z where a pixel meets the end wall at u = at."""
        o, d = self.ray(u, v)
        p = o+d*(at-o[0])/d[0]
        return p[1], p[2]

    def world(self, u, v):
        return self.axes[:2, :2].T@np.array([u, v])+self.at

    def back(self, x, y):
        return self.axes[:2, :2]@(np.array([x, y])-self.at)

    def rect(self, u0, v0, u1, v1, deep=None):
        (a, _), (b, _) = self.front(u0, (ends(v0)[0]+ends(v1)[0])/2, deep), self.front(u1, (ends(v0)[1]+ends(v1)[1])/2, deep)
        top = np.mean([self.front(u0, ends(v0)[0], deep)[1], self.front(u1, ends(v0)[1], deep)[1]])
        low = np.mean([self.front(u0, ends(v1)[0], deep)[1], self.front(u1, ends(v1)[1], deep)[1]])
        return a, b, low, top

    def add(self, k, **part):
        self.parts.append(dict(k=k, **part))
        return self

    # ---- parts
    def box(self, u0, v0, u1, v1, deep, at=None, floor=None, wide=None, top=None, roof='none', ridge=None, rise=None, along='u', up='back', on=None, paint=None, trim=None, main=True, **more):
        """A body whose front wall is seen from u0, v0 to u1, v1. ridge is a pixel on the top of the roof."""
        if at is not None:
            self.v = at
        a, b, low, high = self.rect(u0, v0, u1, v1)
        if wide:
            a, b = wide
        low, high = low if floor is None else floor, high if top is None else top
        if ridge:
            where = self.v+(deep if roof == 'lean' and up == 'back' else 0 if along == 'v' or roof == 'lean' else deep/2)
            rise = self.front(*ridge, where)[1]-high
        r = [a, self.v, b, self.v+deep]
        # What stands on the planks of the wharf ends there, and does not go on to the ground under the water.
        if 'foot' not in more and low > -53.7 and float(self.world((a+b)/2, self.v)[0]) < -485:
            more['foot'] = min(DECK-0.2, low-0.05) if low < -52.6 else low
        part = dict(r=r, z=[low, high], on=on or self.on, paint=paint or self.paint, trim=trim or self.trim, **more)
        if roof != 'none':
            part.update(roof=roof)
        if rise:
            part.update(rise=rise, along=along) if roof == 'gable' else part.update(rise=rise, up=up) if roof == 'lean' else part.update(rise=rise)
        self.add('box', **part)
        self.u = (a, b)
        self.boxes.append((main, r, low, high, rise or 0, roof, along))
        return self

    def hole(self, u0, v0, u1, v1, on=None, **more):
        on = self.face((u0+u1)/2, (np.mean(v0)+np.mean(v1))/2) if on is None else on
        a, b, low, high = self.rect(u0, v0, u1, v1, on)
        return self.add('hole', on=self.v if on is None else on, t=[a, b], z=[low, high], **more)

    def holes(self, places, **more):
        for p in places:
            self.hole(*p, **more)
        return self

    def grid(self, us, wide, top, low, **more):
        """A row of like windows: their middles, their width, and the rows at the first and at the last."""
        for u in us:
            t = (u-us[0])/(us[-1]-us[0])
            a, b = ends(top), ends(low)
            self.hole(u-wide/2, a[0]+(a[1]-a[0])*t, u+wide/2, b[0]+(b[1]-b[0])*t, **more)
        return self

    def bay(self, u0, v0, u1, v1, peak, out=0.9, back=2.5, **more):
        """A bay with a gable of its own, fixed to the wall at the depth v and running back into its roof."""
        wall = self.v
        self.box(u0, v0, u1, v1, out+back, at=wall-out, roof='gable' if peak else 'none', along='v', ridge=peak, main=None, **more)
        return self

    def dark(self, *p, **more):
        return self.hole(*p, **{'open': True, 'ring': 0, **more})

    def door(self, u0, v0, u1, v1, on=None, **more):
        on = self.face((u0+u1)/2, (v0+v1)/2) if on is None else on
        a, b, low, high = self.rect(u0, v0, u1, v1, on)
        return self.add('door', on=self.v if on is None else on, t=[a, b], z=[low, high], **more)

    def patch(self, u0, v0, u1, v1, skin, on=None, **more):
        on = self.face((u0+u1)/2, (np.mean(v0)+np.mean(v1))/2) if on is None else on
        a, b, low, high = self.rect(u0, v0, u1, v1, on)
        return self.add('patch', on=self.v if on is None else on, t=[a, b], z=[low, high], skin=skin, **more)

    def sign(self, u0, v0, u1, v1, text, on=None, **more):
        a, b, low, high = self.rect(u0, v0, u1, v1, on)
        more.setdefault('board', self.paint)
        return self.add('sign', on=self.v if on is None else on, t=[a, b], z=[low, high], text=text, **more)

    def word(self, text, us, v0, v1, wide, on=None, **more):
        """Letters at the columns us. v0 and v1 are the rows of their heads and feet, one for all, or one for each."""
        on, out = self.v if on is None else on, []
        for i, (c, u) in enumerate(zip(text, us)):
            w = wide*{'I': .45, ',': .4, '.': .4, '1': .75, '&': 1.1}.get(c, 1)
            a, b, low, high = self.rect(u-w/2, v0[i] if isinstance(v0, list) else v0, u+w/2, v1[i] if isinstance(v1, list) else v1, on)
            out.append([a, b, low, high-low, c])
        return self.add('painted', on=on, list=out, **more)

    def stroke(self, points, on=None, **more):
        on = self.v if on is None else on
        return self.add('stroke', on=on, path=[self.front(u, v, on) for u, v in points], **more)

    def left(self, u0, v0, u1, v1, kind='hole', at=None, **more):
        """An opening of the north wall."""
        at = self.u[0] if at is None else at
        (a, z1), (b, z0) = self.end(u0, v0, at), self.end(u1, v1, at)
        return self.add(kind, side='left', on=at, t=[min(a, b), max(a, b)], z=[z0, z1], **more)

    def deck(self, u0, v, u1, out, back=0., high=0.9, rail=None, **more):
        """A floor whose front edge is seen from u0 to u1 on row v, `out` metres before the wall."""
        face = self.v-out
        (a, z0), (b, z1) = self.front(u0, ends(v)[0], face), self.front(u1, ends(v)[1], face)
        if rail:
            more['rail'] = dict(high=high, skin=rail)
        self.add('deck', r=[a, face, b, self.v+back], z=(z0+z1)/2, **more)
        return self

    def roof(self, u0, v0, u1, v1, out, skin='roof/shingle', trim=None, thick=0.12):
        """A sloping roof before the wall: v0 is its row on the wall, v1 that of its lower edge."""
        (a, z1), (b, z2) = self.front(u0, ends(v0)[0]), self.front(u1, ends(v0)[1])
        (c, z3), (d, z4) = self.front(u0, ends(v1)[0], self.v-out), self.front(u1, ends(v1)[1], self.v-out)
        return self.add('awning', u=[(a+c)/2, (b+d)/2], v=[self.v-out, self.v], z=[(z3+z4)/2, (z1+z2)/2], skin=skin, trim=trim or self.trim, thick=thick)

    def line(self, u0, v0, u1, v1, wide=0.1, high=None, on=None, on2=None, skin='weathered', what='beam', **more):
        """A beam, or a flight of steps, between two pixels at the depths on and on2."""
        on = self.v if on is None else on
        on2 = on if on2 is None else on2
        (a, z0), (b, z1) = self.front(u0, v0, on), self.front(u1, v1, on2)
        if what == 'beam':
            more['high'] = high or wide
        return self.add(what, p=[a, on, z0], q=[b, on2, z1], wide=wide, skin=skin, **more)

    def stair(self, *p, **more):
        return self.line(*p, **{'what': 'stair', 'wide': 1., **more})

    def pole(self, u, v0, v1, on=None, thick=0.14, skin='weathered'):
        on = self.v if on is None else on
        (a, z1), (_, z0) = self.front(u, v0, on), self.front(u, v1, on)
        return self.add('post', at=[a, on], z=[z0, z1], thick=thick, skin=skin)

    def chimney(self, u0, v0, u1, v1, on, **more):
        a, b, low, high = self.rect(u0, v0, u1, v1, on)
        if more.get('skin') != 'pipe':
            more['wide'] = b-a
        return self.add('chimney', at=[(a+b)/2, on], z=[low, high], **more)

    def wash(self, u0, v0, u1, v1, pieces, on, **more):
        """Washing between two pixels. A piece is u0, u1, v of its lower edge, and a skin."""
        (a, z0), (b, z1) = self.front(u0, v0, on), self.front(u1, v1, on)
        out = []
        for l, r, low, *tone in pieces:
            (x, _), (y, _) = self.front(l, low, on), self.front(r, low, on)
            t = (x-a)/(b-a)
            out.append([x-a, y-x, z0+(z1-z0)*t-self.front(l, low, on)[1], *tone])
        return self.add('wash', p=[a, on, z0], q=[b, on, z1], pieces=out, **more)

    # ---- the record
    def fields(self, turn):
        """at, size, floor, wall, rise and wings in the frame of a record with that turn."""
        main = [b for b in self.boxes if b[0]]
        r = np.array([b[1] for b in main])
        u0, v0, u1, v1 = *r[:, :2].min(0), *r[:, 2:].max(0)
        mid = self.world((u0+u1)/2, (v0+v1)/2)
        quarter = round((turn-self.turn)/90) % 4
        turn = (self.turn+90*quarter) % 360
        size = [u1-u0, v1-v0][::-1 if quarter % 2 else 1]
        first = max(main, key=lambda b: (b[1][2]-b[1][0])*(b[1][3]-b[1][1]))
        out = dict(at=[round(float(c), 1) for c in mid], size=[max(.6, round(float(c), 1)) for c in size], turn=turn, floor=round(float(first[2]), 2), wall=round(float(first[3]-first[2]), 1), roof=first[5] if first[5] != 'none' else 'flat')
        if first[4]:
            out['rise'] = round(float(first[4]), 1)
        if out['roof'] == 'gable':
            out['ridge'] = 'across' if (first[6] == 'u') == (quarter % 2 == 0) else 'in'
        a = np.radians(-90*quarter)
        way = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
        wings = []
        for is_main, r, low, high, rise, roof, along in self.boxes:
            if is_main is False:
                c, s = way@[(r[0]+r[2]-u0-u1)/2, (r[1]+r[3]-v0-v1)/2], [r[2]-r[0], r[3]-r[1]][::-1 if quarter % 2 else 1]
                wings.append([*(round(float(t), 1)+0. for t in (*c, *s)), 1, roof if roof != 'none' else 'flat'])
        out['wings'] = wings
        return out


def tidy(o):
    if isinstance(o, np.ndarray):
        o = o.tolist()
    if isinstance(o, dict):
        return '{'+','.join(f'{k}:{tidy(v)}' for k, v in o.items() if v is not None)+'}'
    if isinstance(o, (list, tuple)):
        return '['+','.join(tidy(v) for v in o)+']'
    if isinstance(o, bool):
        return 'true' if o else 'false'
    if isinstance(o, (int, float, np.floating)):
        return f'{round(float(o), 2)+0.:g}' if abs(o) < 1e4 else str(o)
    return json.dumps(o, ensure_ascii=False)


def write():
    lines = [f'  {json.dumps(i)}: {{at:{tidy(h.at)},turn:{h.turn},{"floats:true," if getattr(h, "floats", False) else ""}parts:[\n    '+',\n    '.join(tidy(p) for p in h.parts)+',\n  ]},' for i, h in sorted(HOUSES.items())]
    SIZES.write_text('// Written by seattle/fits/fit_waterfront_cabins_houses.py from the pixels of photograph DD. Do not edit it here.\n'
                     'export const SIZES = {\n'+'\n'.join(lines)+'\n};\n')
    left = dict(HOUSES)
    for path in sorted(RECORDS.glob('*.json')):
        text = path.read_text()
        if not any(f'"{i}"' in text for i in left):
            continue
        rows = text.split('\n')
        for n, row in enumerate(rows):
            m = re.match(r'\s*\{"id": ?"([A-Z0-9]+)"', row)
            if not m or m[1] not in left:
                continue
            h, comma = left.pop(m[1]), row.rstrip().endswith(',')
            old = json.loads(row.rstrip().rstrip(','))
            new = {**old, **h.fields(old.get('turn', 270)), 'model': 'hillside', 'porches': [], **h.record}
            new['evidence'] = dict(place='map' if new.get('maps') else 'photograph', size='photograph', shape='photograph')
            new['sources'] = list(dict.fromkeys([*new.get('sources', []), 'photograph DD']))
            for k in [k for k, v in new.items() if v is None or v == [] and k not in old]:
                del new[k]
            tight = '": ' not in row
            rows[n] = json.dumps(new, ensure_ascii=False, separators=(',', ':') if tight else (', ', ': '))+(',' if comma else '')
        path.write_text('\n'.join(rows))
    if left:
        print('No record for', *left)


def main():
    from . import waterfront_cabins_read  # noqa: F401  the houses themselves
    for i, h in sorted(HOUSES.items()):
        print(i, h.fields(270), len(h.parts), 'parts')
    if '--write' in sys.argv:
        write()


if __name__ == '__main__':
    # The readings take their House from this module by its name.
    from .fit_waterfront_cabins_houses import main as run
    run()
