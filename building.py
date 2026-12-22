"""Buildings described by data: fit them to photographs and check the result.

    python3 building.py fit S398           solve the sizes and report the errors
    python3 building.py fit S398 --write   also store them and update the register
    python3 building.py check S398         predict every group of picks from the rest
    python3 building.py elevation S398 N   the scan straightened onto the front wall
    python3 building.py compare S398       photograph, outline and model side by side

A file in buildings/ lists sizes, the pieces built from them (kit.py), and
picks: where a named point of a piece appears in a scan, in native pixels.
Only sizes with a prior are solved. Pictures land in build/compare/.
"""
from math import cos, pi, sin
from pathlib import Path
import json
import sys

import pioneer_place as place
from kit import kinds
from residences import Front

folder = Path(__file__).resolve().parent/'buildings'
FACING = {'south': 0, 'east': pi/2, 'north': pi, 'west': -pi/2}


class Structure(Front):
    """The front of a building, with the lettering of the town generator."""
    def text(self, words, x, y, z, w, h):
        t = self.t
        self.start(1)
        if hasattr(t, 'transform'):
            t.bins[t.tile][2].append([words, *t.transform(self.x+x, self.y+y), z, 'S', w, h, t.angle])


class Building:
    def __init__(self, key):
        self.path = folder/(key+'.json')
        self.data = json.loads(self.path.read_text())
        self.key = key
        self.sizes = dict(self.data['sizes'])

    def number(self, value, sizes):
        """Evaluate expressions of the sizes anywhere inside a value."""
        if isinstance(value, str):
            return eval(value, {'__builtins__': {}}, sizes)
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
            words = {k: record[k] for k in ('kind', 'text', 'note') if k in record}
            yield name, words | {k: self.number(v, sizes) for k, v in record.items() if k not in words}

    def frame(self, sizes=None):
        """World position of the left end of the front, and its direction."""
        u, v = self.number(self.data['at'], sizes or self.sizes)
        return *place.world(u, v), place.angle+FACING[self.data['facing']]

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

    def footprints(self):
        """Rows [x, y, width, depth, angle] of the pieces that stand on the ground."""
        x, y, a = self.frame()
        rows = []
        for name, piece in self.pieces():
            if name in self.data['footprint']:
                (l, r), (n, m) = piece['x'], piece['y']
                p, q = (l+r)/2, (n+m)/2
                row = x+p*cos(a)-q*sin(a), y+p*sin(a)+q*cos(a), r-l, m-n, a
                rows.append([round(v, 5) for v in row])
        return rows

    def draw(self, t):
        front = Structure(t, *self.frame())
        for _, piece in self.pieces():
            l, m, turn = piece.get('on', (0, 0, 0))
            wall = Structure(t, *front.xy(l, m), front.a+turn*pi/180)
            kinds[piece['kind']].draw(wall, piece)
        t.rotate()
        t.chunk()

    def place(self, t, register):
        """Draw into the town. Register the footprints with its collisions and city plan."""
        for x, y, w, d, a in self.footprints():
            t.rotate(x, y, a)
            register(x, y, w, d, self.data['about'][0])
        self.draw(t)

    def held(self):
        """Predict the picks of each piece in each photograph from all the others.

        Yields the photograph, piece, number of picks and RMS error in pixels.
        """
        whole = self.data['picks']
        for letter in self.data['fit']:
            for piece in self.data['pieces']:
                group = {k: v for k, v in whole[letter].items() if k.startswith(piece+' ')}
                if not group:
                    continue
                other = Building(self.key)
                other.data['picks'] = whole | {letter: {k: v for k, v in whole[letter].items() if k not in group}}
                slip = other.fit()['photos'][letter]['slip']
                yield letter, piece, len(group), rms(other.errors(letter, group, other.sizes)+slip)

    def errors(self, letter, marks, sizes):
        """Model minus pick, in pixels of a scan 900 wide, nan where a pick gives no coordinate."""
        import numpy as np
        from viewfinder import project, sizes as scans
        where = self.points(sizes)
        missing = [k for k in marks if k not in where]
        assert not missing, f'{self.key} has no {missing}'
        seen = project(letter, [where[k] for k in marks])
        mark = np.array([[np.nan if c is None else c for c in m] for m in marks.values()], float)
        return (seen-mark)*900/scans[letter][0]

    def fit(self):
        """Solve the sizes that have a prior from the photographs named in 'fit'.

        Each scan may slip a few pixels as a whole, since the shared camera
        solution leaves such errors. The photographs in 'check' take no part.
        """
        import numpy as np
        from scipy.optimize import least_squares
        priors, picks, used = self.data['priors'], self.data['picks'], self.data['fit']
        names = list(priors)
        expected, loose = np.array(list(priors.values()), float).T

        def unpack(values):
            return self.sizes | dict(zip(names, values)), values[len(names):].reshape(-1, 2)

        def residual(values):
            sizes, slips = unpack(values)
            parts = [(self.errors(letter, picks[letter], sizes)+slip).ravel()/PICK for letter, slip in zip(used, slips)]
            parts += [(values[:len(names)]-expected)/loose, slips.ravel()/SLIP]
            row = np.concatenate(parts)
            return row[np.isfinite(row)]

        start = np.concatenate([[self.sizes[n] for n in names], np.zeros(2*len(used))])
        solved = least_squares(residual, start, x_scale=np.r_[loose, np.full(2*len(used), SLIP)])
        assert solved.success, self.key
        spread = np.sqrt(np.diag(np.linalg.inv(solved.jac.T@solved.jac)))
        sizes, slips = unpack(solved.x)
        report = dict(sizes={n: (float(v), float(s), bool(s > .7*p)) for n, v, s, p in
                             zip(names, solved.x, spread, loose)}, photos={})
        for letter in picks:
            raw = self.errors(letter, picks[letter], sizes)
            slip = slips[used.index(letter)] if letter in used else -np.nanmean(raw, axis=0)
            gap = np.sqrt(np.nansum((raw+slip)**2, axis=1))
            report['photos'][letter] = dict(used=letter in used, count=len(raw), slip=slip.round(1).tolist(),
                raw=rms(raw), rms=rms(raw+slip), worst=sorted(zip(gap.round(1).tolist(), picks[letter]), reverse=True)[:4])
        self.sizes = {k: round(float(v), 3) for k, v in sizes.items()}
        return report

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
        from inventory import save_sites
        rows = json.loads((folder.parent/'register.json').read_text())
        row = next(r for r in rows if r['id'] == self.key)
        name, story = self.data['about']
        notes = story+' Guessed: '+'. '.join(self.data['guessed'])+'.'
        save_sites([row | dict(name=name, notes=notes, parts=self.footprints())])


def described(district=None):
    """Every building with a file, or those of one district."""
    everything = [Building(p.stem) for p in sorted(folder.glob('*.json'))]
    return [b for b in everything if district in (None, b.data['district'])]


PICK, SLIP = 1.5, 3  # expected errors of a pick and of a whole scan, at 900 px


def rms(rows):
    import numpy as np
    return round(float(np.sqrt(np.nanmean(np.nansum(rows**2, axis=1)))), 2)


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
        import numpy as np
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
    import numpy as np
    from sightlines import Model, inside, register, town
    base = town(2)
    centre = base.triangles.mean(axis=1)
    keep = np.ones(len(centre), bool)
    sketch = Sketch()
    old = {s['id']: s for s in register()}
    for b in buildings:
        floor = min(z for _, _, z in b.points().values())
        for part in old[b.key]['parts']+b.footprints():
            keep &= ~(inside(centre, part, .45) & (centre[:, 2] > floor+.12))
            keep &= ~(inside(centre, part, -.05) & (centre[:, 2] > floor-3.2))
        b.draw(sketch)
    return Model(np.concatenate([base.triangles[keep], sketch.triangles]),
                 np.concatenate([base.ink[keep], sketch.inks]))


def compare(b, model, letters=None, wide=700):
    """One row per photograph: scan, scan with model outline and picks, model."""
    import cv2
    import numpy as np
    from viewfinder import photos, project, sizes, survey
    rows = []
    where = b.points()
    for letter in letters or b.data['picks']:
        w, h = sizes[letter]
        marks = b.data['picks'].get(letter, {})
        seen = project(letter, list(where.values()))
        shown = np.array([m for m in marks.values() if None not in m]+list(seen))
        lo = np.maximum(np.nanmin(shown, axis=0)-.03*w, 0).astype(int)
        hi = np.minimum(np.nanmax(shown, axis=0)+.03*w, (w, h)).astype(int)
        scale = min(2.5, wide/(hi[0]-lo[0]))
        scan = cv2.imread(str(survey/f"{photos[letter]['j']}.jpg"), 0)[lo[1]:hi[1], lo[0]:hi[0]]
        shade = model.view(letter, (*lo, *hi), scale).shade()
        scan = cv2.resize(scan, shade.shape[::-1], interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
        scan, shade = [cv2.cvtColor(i, cv2.COLOR_GRAY2BGR) for i in (scan, shade)]
        over = scan.copy()
        over[cv2.Canny(shade, 30, 90) > 0] = (40, 80, 255)
        for name, mark in marks.items():
            at = project(letter, where[name])
            goal = [a if m is None else m for a, m in zip(at, mark)]
            at, goal = [tuple(int(v) for v in (np.array(q)-lo)*scale) for q in (at, goal)]
            cv2.line(over, at, goal, (0, 255, 255), 1)
            cv2.drawMarker(over, goal, (0, 230, 0), cv2.MARKER_CROSS, 9, 1)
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
    import numpy as np
    from viewfinder import photos, project, survey
    x, y, a = b.frame()
    left, right, low, high = [f(q[i] for _, p in b.pieces() if p['kind'] == 'walls' for q in [p[k]])
                              for k, f, i in (('x', min, 0), ('x', max, 1), ('z', min, 0), ('z', max, 1))]
    left, right, low, high = [round(v) for v in (left-2, right+2, low-1, high+2)]
    p, z = np.meshgrid(left+np.arange((right-left)*scale)/scale, high-np.arange((high-low)*scale)/scale)
    at = project(letter, np.stack([x+p*cos(a), y+p*sin(a), z], -1).reshape(-1, 3)).reshape(*p.shape, 2)
    scan = cv2.imread(str(survey/f"{photos[letter]['j']}.jpg"), 0)
    flat = cv2.remap(scan, *(at.astype('f4').transpose(2, 0, 1)-.5), cv2.INTER_CUBIC)
    flat = cv2.cvtColor(flat, cv2.COLOR_GRAY2BGR)
    for i in range(left, right):
        cv2.line(flat, ((i-left)*scale, 0), ((i-left)*scale, len(flat)), (0, 200, 255), 1)
        cv2.putText(flat, str(i), ((i-left)*scale+2, 12), 0, .42, (0, 0, 255), 1)
    for i in range(low+1, high):
        cv2.line(flat, (0, (high-i)*scale), (flat.shape[1], (high-i)*scale), (0, 200, 255), 1)
        cv2.putText(flat, str(i), (2, (high-i)*scale-2), 0, .42, (0, 0, 255), 1)
    return flat


def tell(b, report):
    print(b.key, b.data['about'][0])
    for name, (value, spread, guess) in report['sizes'].items():
        print(f'  {name:14} {value:9.2f} ± {spread:.2f} m'+('   mostly the prior' if guess else ''))
    for letter, q in report['photos'].items():
        role = 'fitted' if q['used'] else 'check '
        print(f"  {letter:3}{role} {q['count']:3} picks  {q['rms']:.2f} px RMS at 900 px, {q['raw']:.2f} before a slip of {q['slip']}")
        print('     worst', ', '.join(f'{name} {gap}' for gap, name in q['worst']))


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or ['fit']
    keys = [k for k in rest if k.startswith('S')] or [b.key for b in described()]
    chosen = [Building(k) for k in keys]
    if command == 'fit':
        for one in chosen:
            tell(one, one.fit())
            if '--write' in rest:
                one.store()
                one.enter()
    elif command == 'check':
        for one in chosen:
            for letter, piece, count, error in one.held():
                print(f'{one.key}  {letter:3}{piece:14}{count:3} picks  {error:5.2f} px')
    elif command in ('compare', 'elevation'):
        import cv2
        from sightlines import town
        out = folder.parent/'build/compare'
        out.mkdir(parents=True, exist_ok=True)
        letters = [k for k in rest if k.isalpha() and k.isupper()]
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
