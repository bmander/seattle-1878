"""Buildings described by data: fit them to photographs and check the result.

    python3 -m seattle.building draft S399         start a file from the building's row in commercial.py
                                           and its lot on the 1884 map (sanborn.py)
    python3 -m seattle.building fit                solve every building and camera, report the errors and
                                           every other photograph that shows them (witness.py)
    python3 -m seattle.building fit --write        also store them and update the register
    python3 -m seattle.building check              predict picks from fits that never saw them
    python3 -m seattle.building snap S398 --write  move the picked lines onto the edges in the scans
    python3 -m seattle.building elevation S398 N   the scan straightened onto the front wall
    python3 -m seattle.building compare S398       photograph, outline and model side by side

A file in data/buildings/ lists sizes, the pieces built from them (kit.py), and
picks: where a named point of a piece appears in a scan, in native pixels.
"points" names the surveyed points that are part of the building and follow it.
A piece with "walk": false is a board that hung there in other years.
"plan" gives sizes read off the 1884 insurance map, each with its tolerance.
Only sizes with a prior or a plan are solved, all buildings together (block.py).
Pictures land in build/compare/.
"""
from functools import lru_cache
from math import cos, pi, sin
import json
import sys

import numpy as np

from seattle.paths import BUILD, DATA
from seattle.builders import pioneer_place as place
from seattle.kit import kinds
from seattle.builders.residences import Front

folder = DATA/'buildings'
# The functions an expression may use, of angles in degrees.
ANGLES = {'__builtins__': {}, 'sin': lambda a: sin(a*pi/180), 'cos': lambda a: cos(a*pi/180)}
FACING = {'south': 0, 'east': pi/2, 'north': pi, 'west': -pi/2}


@lru_cache(None)
def expression(text):
    return compile(text, text, 'eval')


class Structure(Front):
    """The front of a building, with the lettering of the town generator."""
    def text(self, words, x, y, z, w, h):
        t = self.t
        self.start(1)
        if hasattr(t, 'transform'):
            t.owners.hang(t.tile, len(t.bins[t.tile][2]))
            t.bins[t.tile][2].append([words, *t.transform(self.x+x, self.y+y), z, 'S', w, h, t.angle])


class Building:
    def __init__(self, key):
        self.path = folder/(key+'.json')
        self.data = json.loads(self.path.read_text())
        self.key = key
        self.sizes = dict(self.data['sizes'])
        self.priors = self.data['priors'] | self.data.get('plan', {})

    def number(self, value, sizes):
        """Evaluate expressions of the sizes anywhere inside a value."""
        if isinstance(value, str):
            return eval(expression(value), dict(ANGLES), sizes)
        if isinstance(value, list):
            return [self.number(v, sizes) for v in value]
        if isinstance(value, dict) and 'first' in value:
            first, step = self.number(value['first'], sizes), self.number(value['step'], sizes)
            return [first+step*i for i in range(value['count'])]
        if isinstance(value, dict):
            return {k: self.number(v, sizes) for k, v in value.items()}
        return value

    def pieces(self, sizes=None):
        sizes = sizes or self.sizes
        for name, record in self.data['pieces'].items():
            words = {k: record[k] for k in ('kind', 'text', 'note', 'thing') if k in record}
            yield name, words | {k: self.number(v, sizes) for k, v in record.items() if k not in words}

    def built(self):
        """The pieces that stand in the walk."""
        return [(name, piece) for name, piece in self.pieces() if piece.get('walk', True)]

    def boards(self):
        """The lettered boards, each with the photographs that show it."""
        seen = {name: [q for q in self.data['picks'] if any(self.piece(k) == name for k in self.data['picks'][q])] for name in self.data['pieces']}
        return [(p['text'], seen[name], p.get('walk', True)) for name, p in self.pieces() if p.get('text')]

    def frame(self, sizes=None):
        """World position of the left end of the front, and its direction."""
        u, v = self.number(self.data['at'], sizes or self.sizes)
        turn = self.number(self.data.get('turn', 0), sizes or self.sizes)
        return *place.world(u, v), place.angle+FACING[self.data['facing']]+turn*pi/180

    def points(self, sizes=None):
        """World positions of every named point."""
        x, y, a = self.frame(sizes)
        c, s = cos(a), sin(a)
        result = {}
        for name, piece in self.pieces(sizes):
            l, m, turn = piece.get('on', (0, 0, 0))
            k, n = cos(turn*pi/180), sin(turn*pi/180)
            for label, (p, q, z) in kinds[piece['kind']].points(piece).items():
                p, q = l+p*k-q*n, m+p*n+q*k
                result[f'{name} {label}'] = (x+p*c-q*s, y+p*s+q*c, z)
        return result

    def edges(self):
        """Pairs of named points with a clear line between them, for the boards of the walk only."""
        return [(f'{name} {a}', f'{name} {b}') for name, piece in self.built() for a, b in kinds[piece['kind']].edges(piece)]

    def picks(self, letter):
        """The picks in one photograph, with the surveyed points it marks on this building."""
        from seattle.cameras import Camera
        camera = Camera(letter)
        marked = {name: camera.sighted(int(i)) for i, name in self.data.get('points', {}).items()}
        return {k: v.tolist() for k, v in marked.items() if v is not None} | self.data['picks'].get(letter, {})

    def surveyed(self):
        """Places of the surveyed points on this building, by number."""
        where = self.points()
        return {int(i): where[name] for i, name in self.data.get('points', {}).items()}

    def footprints(self):
        """Rows [x, y, width, depth, angle] of the pieces that stand on the ground."""
        x, y, a = self.frame()
        rows = []
        for name, piece in self.pieces():
            if name in self.data['footprint']:
                (l, r), (n, m) = piece['x'], piece['y']
                across, back, turn = piece.get('on', (0, 0, 0))
                b = a+turn*pi/180
                p, q = (l+r)/2, (n+m)/2
                row = (x+across*cos(a)-back*sin(a)+p*cos(b)-q*sin(b),
                       y+across*sin(a)+back*cos(a)+p*sin(b)+q*cos(b), r-l, m-n, b)
                rows.append([round(v, 5) for v in row])
        return rows

    def draw(self, t, dated=True):
        """Draw the pieces, or those that share the life of the building."""
        self.put(t, [p for _, p in self.built() if dated or 'thing' not in p])

    def put(self, t, pieces):
        front = Structure(t, *self.frame())
        for piece in pieces:
            l, m, turn = piece.get('on', (0, 0, 0))
            wall = Structure(t, *front.xy(l, m), front.a+turn*pi/180)
            kinds[piece['kind']].draw(wall, piece)
        t.rotate()
        t.chunk()

    def place(self, t, register, barrier):
        """Draw into the town. Register the footprints and posts with its collisions and city plan."""
        for x, y, w, d, a in self.footprints():
            t.rotate(x, y, a)
            register(x, y, w, d, self.data['about'][0])
        front = Front(t, *self.frame())
        for _, piece in self.built():
            if piece['kind'] == 'awning':
                l, m, turn = piece.get('on', (0, 0, 0))
                for x, y in kinds['awning'].posts(piece):
                    wall = front.offset(l, m, turn*pi/180)
                    spot = wall.xy(x, y)
                    t.rotate(*spot, wall.a)
                    barrier(*spot, .14, .14)
        # Two buildings can share a corner. What one of them draws there comes and goes with it.
        with t.owners.of(self.key):
            self.draw(t, dated=False)
        for _, piece in self.built():
            if 'thing' in piece:
                with t.owners.of(piece['thing']):
                    self.put(t, [piece])

    def piece(self, pick):
        """The piece a pick belongs to. Names of pieces may have spaces."""
        return max((n for n in self.data['pieces'] if pick.startswith(n+' ')), key=len)

    def store(self):
        """Store the sizes without reflowing the rest of the file."""
        import re
        text = self.path.read_text()
        for name, value in self.sizes.items():
            text, n = re.subn(r'("sizes": \{[^}]*?"%s": )[-\d.]+' % name, lambda m: m[1]+repr(value), text)
            assert n == 1, name
        self.path.write_text(text)

    def enter(self):
        """Bring the record in register.json up to date."""
        from seattle.inventory import save_sites
        rows = json.loads((DATA/'register.json').read_text())
        row = next(r for r in rows if r['id'] == self.key)
        name, story = self.data['about']
        notes = story+' Guessed: '+'. '.join(self.data['guessed'])+'.'
        save_sites([row | dict(name=name, notes=notes, parts=self.footprints())])


def described(district=None):
    """Every building with a file, or those of one district."""
    everything = [Building(p.stem) for p in sorted(folder.glob('*.json'))]
    return [b for b in everything if district in (None, b.data['district'])]


class Sketch:
    """Collects a building's triangles in place of the town generator."""
    def __init__(self):
        self.triangles, self.inks = [], []
        self.place = dict(boxes=[])
        self.rotate()

    def rotate(self, x=0, y=0, a=0):
        self.pivot = x, y, cos(a), sin(a)

    def chunk(self, *_): pass
    def block(self, *_): pass

    def face(self, m, *points, ao=0, uv=False):
        x, y, c, s = self.pivot
        q = [(x+c*(a-x)-s*(b-y), y+s*(a-x)+c*(b-y), z) for a, b, z, *_ in points]
        for i in range(2, len(q)):
            self.triangles.append((q[0], q[i-1], q[i]))
            self.inks.append(m)

    def box(self, m, x, y, z, w, d, h, ao=0):
        a, b = x-w/2, y-d/2
        low = [(a, b, z), (a+w, b, z), (a+w, b+d, z), (a, b+d, z)]
        top = [(u, v, z+h) for u, v, _ in low]
        for i in range(4):
            self.face(m, low[i-1], low[i], top[i], top[i-1])
        self.face(m, *top)
        self.face(m, *low[::-1])

    def pole(self, m, a, b, r, r2=None, n=5):
        a, b = np.array(a), np.array(b)
        v = (b-a)/np.linalg.norm(b-a)
        p = np.cross(v, [1, 0, 0] if abs(v[0]) < .8 else [0, 1, 0])
        p /= np.linalg.norm(p)
        q = np.cross(v, p)
        ring = [p*cos(2*pi*i/n)+q*sin(2*pi*i/n) for i in range(n)]
        r2 = r if r2 is None else r2
        for i in range(n):
            self.face(m, a+r*ring[i-1], a+r*ring[i], b+r2*ring[i], b+r2*ring[i-1])


def preview(buildings):
    """The baked town with some buildings swapped for their current files."""
    from seattle.sightlines import Model, inside, register, town
    base = town(2)
    centre = base.triangles.mean(axis=1)
    keep = np.ones(len(centre), bool)
    sketch, spans = Sketch(), {}
    old = {s['id']: s for s in register()}
    for b in buildings:
        floor = min(z for _, _, z in b.points().values())
        for part in old.get(b.key, {}).get("parts", [])+b.footprints():
            keep &= ~(inside(centre, part, .45) & (centre[:, 2] > floor+.12))
            keep &= ~(inside(centre, part, -.05) & (centre[:, 2] > floor-3.2))
        start = len(sketch.triangles)
        b.draw(sketch)
        spans[b.key] = start, len(sketch.triangles)
    model = Model(np.concatenate([base.triangles[keep], sketch.triangles]),
                  np.concatenate([base.ink[keep], sketch.inks]))
    # Which triangles are whose.
    model.spans = {k: np.add(span, int(keep.sum())) for k, span in spans.items()}
    return model


def compare(b, model, letters=None, wide=700):
    """One row per photograph: scan, scan with model outline and picks, model."""
    import cv2
    from seattle import picking
    from seattle.block import Sightings
    from seattle.cameras import Camera
    rows = []
    where = b.points()
    for letter in letters or b.data['picks']:
        camera = Camera(letter)
        w, h = camera.size.astype(int)
        marks = Sightings(b.picks(letter))
        seen = camera.project(list(where.values()))
        shown = np.concatenate([marks.low[(marks.low == marks.high).all(axis=1)], marks.on.reshape(-1, 2), seen])
        lo = np.maximum(np.nanmin(shown, axis=0)-.03*w, 0).astype(int)
        hi = np.minimum(np.nanmax(shown, axis=0)+.03*w, (w, h)).astype(int)
        scale = min(2.5, wide/(hi[0]-lo[0]))
        scan = picking.scan(letter)[lo[1]:hi[1], lo[0]:hi[0]]
        shade = model.view(letter, (*lo, *hi), scale).shade()
        scan = cv2.resize(scan, shade.shape[::-1], interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
        scan, shade = [cv2.cvtColor(i, cv2.COLOR_GRAY2BGR) for i in (scan, shade)]
        over = scan.copy()
        over[cv2.Canny(shade, 30, 90) > 0] = (40, 80, 255)

        def spot(q):
            return tuple(int(v) for v in (np.array(q)-lo)*scale)
        for name, low, high in zip(marks.dots, marks.low, marks.high):
            at = camera.project(where[name])
            goal = np.clip(at, low, high)
            cv2.line(over, spot(at), spot(goal), (0, 255, 255), 1)
            cv2.drawMarker(over, spot(goal), (0, 230, 0), cv2.MARKER_CROSS, 9, 1)
        for start, end in marks.on:
            cv2.line(over, spot(start), spot(end), (0, 230, 0), 1, cv2.LINE_AA)
        row = np.hstack([scan, over, shade])
        cv2.putText(row, f'{b.key}  photo {letter}', (8, 20), 0, .55, (0, 0, 255), 2)
        rows.append(row)
    width = max(r.shape[1] for r in rows)
    return np.vstack([cv2.copyMakeBorder(r, 0, 8, 0, width-r.shape[1], cv2.BORDER_CONSTANT) for r in rows])


def elevation(b, letter, scale=40):
    """The scan straightened onto the front wall, with a grid of metres.

    Lines run along the front from its left end and up from the datum.
    Anything proud of the wall is displaced.
    """
    import cv2
    from seattle import picking
    from seattle.cameras import Camera
    x, y, a = b.frame()
    left, right, low, high = [f(q[i] for _, p in b.pieces() if p['kind'] == 'walls' for q in [p[k]])
                              for k, f, i in (('x', min, 0), ('x', max, 1), ('z', min, 0), ('z', max, 1))]
    left, right, low, high = [round(v) for v in (left-2, right+2, low-1, high+2)]
    p, z = np.meshgrid(left+np.arange((right-left)*scale)/scale, high-np.arange((high-low)*scale)/scale)
    at = Camera(letter).project(np.stack([x+p*cos(a), y+p*sin(a), z], -1))
    flat = cv2.remap(picking.scan(letter), *(at.astype('f4').transpose(2, 0, 1)-.5), cv2.INTER_CUBIC)
    flat = cv2.cvtColor(flat, cv2.COLOR_GRAY2BGR)
    for i in range(left, right):
        cv2.line(flat, ((i-left)*scale, 0), ((i-left)*scale, len(flat)), (0, 200, 255), 1)
        cv2.putText(flat, str(i), ((i-left)*scale+2, 12), 0, .42, (0, 0, 255), 1)
    for i in range(low+1, high):
        cv2.line(flat, (0, (high-i)*scale), (flat.shape[1], (high-i)*scale), (0, 200, 255), 1)
        cv2.putText(flat, str(i), (2, (high-i)*scale-2), 0, .42, (0, 0, 255), 1)
    return flat


def point(i):
    """A surveyed point in the frame of the streets."""
    from seattle.viewfinder import photos
    x, y, z = next(m['xyz'] for q in photos.values() for m in q['marks'] if m['i'] == i)
    return *place.local(x, y), z


def draft(key):
    """Start a file from a row of commercial.py: a box with a shop front, not yet measured.

    A lot of the 1884 map under most of it gives the width, depth and storeys.
    """
    from seattle.builders import commercial
    from seattle.maps import sanborn
    row = next(r for r in commercial.lots if r[0] == key)
    _, side, _, _, _, deep, top, floors, bays, paint, name, views, _, story = row
    u, v, _, wide = commercial.front(row, point)
    end = 'north' if side == 'E' else 'south'
    floor = commercial.walk_z(side, sum(row[3:5])/2)
    site = next(s for s in json.loads((DATA/'register.json').read_text()) if s['id'] == key)
    lots = sanborn.under(site['parts'][0])
    plan, told = {}, []
    if lots and lots[0][0] > .5:
        lot = lots[0][1]
        us, vs = np.transpose([place.local(*p) for p in lot['outline']])
        plan = {end: [round(float(vs.max() if side == 'E' else vs.min()), 1), 1.5], 'wide': [round(float(np.ptp(vs)), 1), .6]}
        v, wide, deep, floors = plan[end][0], plan['wide'][0], round(float(np.ptp(us)), 1), lot.get('storeys', floors)
        told = [f'The lot on the 1884 map, {sanborn.named(lot)}, taken for this building']
    guess = dict(wall=(u, 1), **{end: (v, 2)}, wide=(wide, 2), floor=(floor, .1), crown=(top, 1), proud=(.6, .3), head=(floor+3.3, .7))
    pieces = dict(
        front=dict(kind='walls', x=[0, 'wide'], y=[0, deep], z=['floor', 'crown-.05'], paint=paint, trim=4),
        cornice=dict(kind='cornice', x=[0, 'wide'], top='crown', out='proud', high=.4, end=.1),
        shops=dict(kind='bays', piers=dict(first=.2, step=f'(wide-.4)/{bays}', count=bays+1), wide=.25, z=['floor', 'head'], transom=.4, panes=2, doors=[bays//2+1]))
    if floors > 1:
        pieces['upper'] = dict(kind='windows', at=dict(first=f'wide/{2*bays}', step=f'wide/{bays}', count=bays),
                               sill='head+1.2', high=1.8, wide=.9, panes=[2, 4])
    record = dict(about=[name, story], district='Commercial Street', at=['wall', end],
                  facing='west' if side == 'E' else 'east', sizes={k: round(x, 2) for k, (x, _) in guess.items()},
                  priors={k: [round(x, 2), t] for k, (x, t) in guess.items() if k not in plan}, **({'plan': plan} if plan else {}), pieces=pieces, footprint=['front'],
                  guessed=[f'Depth of {deep} m', *told, 'Everything not yet picked in a photograph'], fit=[], picks={})
    path = folder/(key+'.json')
    assert not path.exists(), f'{path} is there already'
    lines = []
    for field, value in record.items():
        if field == 'pieces':
            value = '{\n'+',\n'.join(f'  "{k}": {json.dumps(p)}' for k, p in value.items())+'\n }'
        else:
            value = json.dumps(value, ensure_ascii=False)
        lines.append(f' "{field}": {value}')
    path.write_text('{\n'+',\n'.join(lines)+'\n}\n')
    print(f'Wrote {path}. See it over the photographs with\n  python3 -m seattle.building compare {key} {views}\n'
          +''.join(f'{share:.0%} of it stood on: {sanborn.named(lot)}\n' for share, lot, *_ in lots)+
          'Add picks and name their photographs in "fit". The file replaces the row in commercial.py, which can go.')


def tell(block):
    from seattle.cameras import NONE, Camera, rms
    from seattle.viewfinder import dated
    for key, b in block.buildings.items():
        print(key, b.data['about'][0])
        for (k, name), spread in block.spread.items():
            if k == key:
                guess = spread > .7*b.priors[name][1]
                source = 'plan' if name in b.data.get('plan', {}) else 'prior'
                print(f'  {name:14} {block.sizes[key][name]:9.2f} ± {spread:.2f} m'+(f'   mostly the {source}' if guess else ''))
        for letter in b.data['picks']:
            if not b.picks(letter):
                continue
            gaps = block.misses(key, letter)
            worst = sorted(gaps, key=gaps.get, reverse=True)[:4]
            print(f"  {letter:3}{'fitted' if letter in b.data['fit'] else 'check '} {len(gaps):3} picks  {rms(gaps.values()):.2f} px RMS")
            print('     worst', ', '.join(f'{n} {gaps[n]:.1f}' for n in worst))
        for letter, marks in b.data.get('limits', {}).items():
            gaps = block.misses(key, letter, marks)
            print(f'  {letter:3}limits', ', '.join(f"{n} {'kept' if g < .05 else f'passed by {g:.1f} px'}" for n, g in gaps.items()))
        for text, seen, walk in b.boards():
            when = ', '.join(f'{q} ({dated(q)})' for q in seen) or 'no picks'
            print(f"  Board {text}: {when}. {'Hangs in the scene' if walk else 'Left out of the scene'}")
    for letter, spread in block.drift.items():
        camera = block.cameras[letter]
        before, after = Camera(letter, NONE).miss(), camera.miss()
        move = camera.correction[:3]
        print(f'Camera {letter} moved {np.round(move, 2)} ± {np.round(spread[:3], 2)} m and turned '
              f'{np.round(np.degrees(camera.correction[3:6]), 2)}°, lens x{np.exp(camera.correction[6]):.3f}. Surveyed points {before:.2f} px, now {after:.2f}')


def snapped(b, write):
    """Move the picked lines onto the edges beside them, where the print agrees."""
    from seattle.block import ends
    from seattle.picking import snap
    text = b.path.read_text()
    for letter, marks in b.data['picks'].items():
        for name, mark in marks.items():
            if len(ends(name)) == 2:
                start, end, agree, scatter = snap(letter, *mark)
                move = max(np.linalg.norm(start-mark[0]), np.linalg.norm(end-mark[1]))
                good = agree >= .9
                print(f"{b.key} {letter} {name:50} moved {move:4.1f} px, {agree:4.0%} agree within {scatter:.2f} px"+('' if good else '   left alone'))
                if good and write:
                    line = [start.round(1).tolist(), end.round(1).tolist()]
                    at = text.index(f'"{name}": {json.dumps(mark)}', text.index(f'  "{letter}": {{'))
                    text = text[:at]+text[at:].replace(json.dumps(mark), json.dumps(line), 1)
    if write:
        b.path.write_text(text)


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or ['fit']
    named = [k for k in rest if k[0] in 'SR' and k[1:].isdigit()]
    letters = [k for k in rest if k.isalpha() and k.isupper()]
    chosen = [] if command == 'draft' else [Building(k) for k in named] or described()
    # Everything is solved at once, so that a photograph has one camera for the whole town.
    if command == 'draft':
        for key in named:
            draft(key)
    elif command == 'fit':
        from seattle import witness
        from seattle.block import Block
        from seattle.cameras import store
        block = Block(described()).solve()
        tell(block)
        for key, one in block.buildings.items():
            one.sizes = {k: round(float(v), 3) for k, v in block.sizes[key].items()}
        print('\nAll photographs that show these buildings. A star marks one that agrees and was not used. One wrong place in twelve does too, so look.')
        witness.tell(list(block.buildings.values()), block.cameras)
        if '--write' in rest:
            points = {}
            for key, one in block.buildings.items():
                one.store()
                one.enter()
                points |= one.surveyed()
            store(block.cameras, block.drift, points)
    elif command == 'check':
        from concurrent.futures import ProcessPoolExecutor
        from seattle.block import predict
        from seattle.cameras import rms
        jobs = [(b.key, letter, piece) for b in chosen for letter, piece in [(None, None), *dict.fromkeys(
            (letter, b.piece(k)) for letter in b.data['fit'] for k in b.picks(letter))]]
        with ProcessPoolExecutor(4) as pool:
            for (key, _, piece), result in zip(jobs, pool.map(predict, [described()]*len(jobs), *zip(*jobs))):
                for letter, gaps in result.items():
                    what = f'{piece:14}' if piece else 'camera from its neighbours only'
                    print(f'{key}  {letter:3}{what} {len(gaps):3} picks  {rms(gaps.values()):5.2f} px')
    elif command == 'snap':
        for one in chosen:
            snapped(one, '--write' in rest)
    elif command in ('compare', 'elevation'):
        import cv2
        from seattle.sightlines import town
        out = BUILD/'compare'
        out.mkdir(parents=True, exist_ok=True)
        if command == 'compare':
            scene = town(2) if '--baked' in rest else preview(chosen)
            sheets = {one.key: compare(one, scene, letters) for one in chosen}
        else:
            sheets = {f'{one.key}_{k}': elevation(one, k) for one in chosen for k in letters or one.data['fit']}
        for name, sheet in sheets.items():
            path = out/(name+'.jpg')
            cv2.imwrite(str(path), sheet)
            print(path)
    else:
        sys.exit(__doc__)
