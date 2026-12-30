"""Ordinary buildings of the town, each a short record in data/houses/*.json.

    python3 -m seattle.houses check                     problems in all records: overlaps, streets, evidence
    python3 -m seattle.houses compare S600 N O          scan, model outline and model in build/compare/
    python3 -m seattle.houses fit S600 [--write]        fit place and size to its picks, cameras fixed
    python3 -m seattle.houses points S600               names and places of the points a photograph can show
    python3 -m seattle.houses views X Y [LETTERS]       the place in every photograph that covers it, build/compare/views_X_Y.jpg
    python3 -m seattle.houses see LETTER                a whole photograph with the footprints of the model, build/compare/see_N.jpg
    python3 -m seattle.houses ground X Y                heights of whatever the baked town has at a place

Authority. Sources that disagree are taken in this order: a photograph, a
document of the time, the 1884 map, Glover's bird's-eye print of 1878.
"evidence" states which one decided the place, the size and the shape:

    "evidence": {"place": "map", "size": "map", "shape": "photograph"}

The print sets the scope of the town. It is the last word on a building only
where nothing better survives. "guess" is allowed for size and shape.

A record. Only the first group is required. Metres, in the frame of town.py.

    "S600": {
     "name": "House at Pine and Second", "about": "What is known, and from what.",
     "at": [x, y],                centre of the main block
     "size": [wide, deep],        along the front, and into the building
     "facing": "west",            side of the front, with "turn" degrees counterclockwise for other grids
     "storeys": 1.5,              a half has its rooms in the roof
     "evidence": {...},
     "district": "Denny Hill",    as in the register
     "guessed": ["Depth", ...],   what no source settles

     "print": [px, py],           place on the print of 1878, native pixels
     "lot": [x, y],               a place inside its lot on the 1884 map
     "photos": ["N"],             photographs that show it
     "until": 1879,               stands in the walk, hidden in the photographs of 1880 and later
     "since": 1880,               no view of 1878 or before has it, so only those photographs show it
     "links": ["https://…"],      documents
     "images": {"https://…": "Peiser, 1884, Seattle Public Library"},
                                  photographs outside our set, by the page of their collection
     "roof": "gable",             or hip, flat, lean
     "ridge": "in",               gable end on the front; "across" runs along the front
     "wall": 3.2, "rise": 2,      metres from floor to eave, eave to ridge
     "floor": -30.2,              elevation, otherwise .5 m above the ground at the middle
     "front": "house",            or shop (false front and shop windows), barn, shed, tank (no openings),
                                  church (double door between two tall windows, three more on each side)
     "piles": 4,                  stands on a deck with piles of this length instead of a footing
     "porch": "full",             or door, none. "balcony": true adds an upper gallery
     "blank": ["right", "back"],  walls without doors or windows: front, right, back, left
                                  Also "wing 1 front", and "attic near" or "attic far" for the windows
                                  in the gable at the front (or right) and at the back (or left)
     "openings": [{"side": "right", "at": 5.2, "wide": .7, "sill": 2, "high": .6}],
                                  windows seen in a source, by their middle from the left end of the wall
                                  as one faces it. With "door": true a doorway, with "hatch": true a shutter.
                                  "side" may be "wing 1 front" too
     "chimneys": 1, "paint": 2, "trim": 4, "columns": 2,
     "steps": "front",            the way down from a high porch leads forward and not to its nearer side,
                                  and a shed has steps and no ramp. Both keep a sidewalk open.
                                  "right" or "left", as one faces the house: they lead to that side
                                  A number: the platform of a shop is that deep and meets the
                                  boards of the street without steps
     "title": "GROCERIES",        lettering read in a source
     "hipped": 2,                 the left end of a gable that runs across slopes, over this length
     "lantern": [x, y, wide, high],  a square lantern on the roof with a hip of its own,
     "stack": [x, y, wide, top],     and a square stack. Centre from the left front corner, top above the floor
     "sides": 8,                  eight equal walls inside the size, under a pointed roof
     "wings": [{"at": [x, y], "size": [w, d], "storeys": 1, "roof": …}],
                                  left front corner, from that of the main block, looking at the front
     "picks": {"N": {"roof ridge front": [512, 300], "body left bottom to body left top": [[..], [..]]}},
     "fit": ["N"], "free": ["x", "y"],  sizes the picks may move, all by default
     "looks": {"boards": true},   upright boards, a pale roof and pieces of its own, see builders/waterfront_1878.py
     "controls": [{"i": 1, "id": "…", "feature": "west peak"}]   survey points on it, as in register.json
    }
Picks work as in data/buildings/. A building with a file there needs no record here.
"""
from functools import lru_cache
from math import cos, floor as whole, hypot, pi, radians, sin
from pathlib import Path
from random import Random

from seattle.paths import BUILD, DATA, PUBLIC
from seattle import pike_valley, underpinning
from seattle.builders.waterfront_1878 import dressed
from seattle.eras import GONE, LATER, YARD, mark
from seattle.kit import ring
import gzip
import json
import sys

import numpy as np

folder = DATA/'houses'
ORDER = ('photograph', 'document', 'map', 'print')
# Expected error in metres of a place and of a size, by the source it came from.
LOOSE = {'photograph': (2, 1.5), 'document': (6, 2), 'map': (1.5, .8), 'print': (12, 2.5), 'guess': (12, 3)}
TIDE = -54.65
# Materials that shaders.js draws as window glass, lit or dark.
GLASS = {6, 7, 8, 9, 10, 11, 46, 47}
FIELDS = {'name', 'about', 'at', 'size', 'facing', 'turn', 'storeys', 'evidence', 'district', 'guessed', 'print', 'lot', 'photos', 'links', 'images',
          'roof', 'ridge', 'wall', 'rise', 'floor', 'front', 'piles', 'porch', 'balcony', 'chimneys', 'paint', 'trim', 'columns', 'title', 'wings',
           'picks', 'fit', 'free', 'crown', 'hipped', 'lantern', 'stack', 'steps', 'until', 'since', 'controls', 'blank', 'openings', 'sides', 'looks', 'dress'}


@lru_cache(None)
def records():
    """Every record by its site number, in order."""
    rows = {}
    for path in sorted(folder.glob('*.json')):
        for key, row in json.loads(path.read_text()).items():
            assert key not in rows, f'{key} is in two files'
            rows[key] = row | {'file': path.stem} | ({'dress': key} if key in pike_valley.SITES else {})
    return dict(sorted(rows.items(), key=lambda r: int(r[0][1:])))


@lru_cache(None)
def index():
    """What the last bake left in public/coast/."""
    return json.loads(gzip.decompress((PUBLIC/'coast/index.gz').read_bytes()))


# The ground of a bake that is under way. The first houses are drawn before the beach
# and the ground south of Washington, so town.py works out all of it at the start.
underway = None


def stand_on(ground):
    global underway
    underway = ground


def baked():
    return underway or index()


@lru_cache(None)
def shore():
    raw = gzip.decompress((PUBLIC/'distance/shore.gz').read_bytes())
    end = raw.index(b'\n')
    head = json.loads(raw[:end])
    x, y = np.array(head['x']), np.array(head['y'])
    n = len(x)*len(y)
    v = np.frombuffer(raw, 'u1', offset=end+1).reshape(2, n)
    h = (v[0].astype('u2')+(v[1].astype('u2') << 8)).astype('i2').astype(float)
    h[h == -32768] = np.nan
    return x, y, h.reshape(len(y), len(x))*head['step']


def skyline(x, y, z, clearance=1, end=535):
    """The cap that horizon.js puts on the far slope, a metre under the skyline of F."""
    profile = baked()['peterson']
    if x < -110 or x > end or y < -490 or y > (530 if clearance else 1100):
        return z
    (a, b, c), rim = profile['eye'], profile['rim']
    k = (x-a)/(rim[0][0]-a)
    north = b+(y-b)/k
    if north > rim[0][1]+80 or north < rim[-1][1]-95:
        return z
    for j in range(1, len(rim)):
        (_, u, p), (_, v, q) = rim[j-1], rim[j]
        if north < v and j < len(rim)-1:
            continue
        t = min(1, max(0, (north-v)/(u-v)))
        ceiling = c+(q+t*(p-q)-c)*k-clearance
        weight = max(0, min(1, (end-x)/120, 1-(north-u)/80, 1-(v-north)/95))
        return z+weight*min(0, ceiling-z)
    return z


@lru_cache(None)
def south():
    """The slope of Beacon Hill, from the ground that beacon.py last wrote."""
    from scipy.interpolate import LinearNDInterpolator
    raw = gzip.decompress((PUBLIC/'distance/beacon.gz').read_bytes())
    head, raw = raw.split(b'\n', 1)
    m = json.loads(head)
    n, faces = m['verts'], m['faces']
    points = np.frombuffer(raw[:8*n], 'u1').reshape(8, n).T.copy().view('<i2')*m['scale']+m['origin']
    index = np.frombuffer(raw[8*n:8*n+12*faces], 'u1').reshape(12, faces).T.copy().view('<u4')
    x, z, y = points[np.unique(index[:m['marks']['ground']]), :3].T
    return m['bounds'], LinearNDInterpolator(np.c_[x, -y], z)


def distant(x, y):
    """Ground of the far landscape, on the same triangles as the viewer."""
    from seattle.builders import gasworks as gas
    if gas.L <= x <= gas.R and gas.B <= y <= gas.T:
        return float(gas.grade(x, y))
    (l, r, b, t), slope = south()
    if l < x <= r and b < y <= t and np.isfinite(z := float(slope(x, y))):
        return z
    xs, ys, h = shore()
    i, j = np.searchsorted(xs, x)-1, np.searchsorted(ys, y)-1
    def corner(a, b):
        z = h[b, a]
        if np.isnan(z):  # the walkable town starts here
            z = land(xs[a], ys[b])-TIDE
        elif 155 < xs[a] < 535 and z > 0:
            z = skyline(xs[a], ys[b], z+TIDE)-TIDE
        return z
    r, s = (x-xs[i])/(xs[i+1]-xs[i]), (y-ys[j])/(ys[j+1]-ys[j])
    t, u, v, z = corner(i, j), corner(i+1, j), corner(i, j+1), corner(i+1, j+1)
    # Cells split from the south-west to the north-east corner.
    h = t+r*(u-t)+s*(z-u) if r > s else t+s*(v-t)+r*(z-v)
    return max(-8, h)+TIDE-(x*x+y*y)/14700000


def land(x, y):
    """Ground of the walkable town, as in town.py."""
    m = baked()
    xs, ys, grid = m['xs'], m['ys'], m['grid']
    i = max(0, min(len(xs)-2, int(np.searchsorted(xs, x))-1))
    j = max(0, min(len(ys)-2, int(np.searchsorted(ys, y))-1))
    a, b = (x-xs[i])/(xs[i+1]-xs[i]), (y-ys[j])/(ys[j+1]-ys[j])
    a, b = [min(1, max(0, q)) for q in (a, b)]
    return grid[j][i]*(1-max(a, b))+grid[j+1][i+1]*min(a, b)+grid[j][i+1]*max(0, a-b)+grid[j+1][i]*max(0, b-a)


@lru_cache(None)
def beacon():
    """The slope of Beacon Hill, as beacon.js draws it: its triangles by squares of 16 m."""
    raw = gzip.decompress((PUBLIC/'distance/beacon.gz').read_bytes())
    end = raw.index(b'\n')+1
    head = json.loads(raw[:end])
    n, f = head['verts'], head['marks']['ground']
    pos = np.frombuffer(raw, 'u1', 8*n, end).reshape(8, n).T.copy().view('<i2').reshape(n, 4)[:, :3]*head['scale'][:3]+head['origin'][:3]
    faces = np.frombuffer(raw, 'u1', 12*head['faces'], end+8*n).reshape(12, head['faces']).T.copy().view('<u4')[:f]
    t = pos[faces][:, :, [0, 2, 1]]*(1, -1, 1)
    cells = {}
    low, high = (t[:, :, :2].min(1)//16).astype(int), (t[:, :, :2].max(1)//16).astype(int)
    for k in range(f):
        for i in range(low[k, 0], high[k, 0]+1):
            for j in range(low[k, 1], high[k, 1]+1):
                cells.setdefault((i, j), []).append(k)
    return head['bounds'], t, cells


def slope(x, y):
    """Height on Beacon Hill and the southern flats, or None elsewhere."""
    if y > -944:
        return None
    (l, r, s, n), t, cells = beacon()
    if not (l < x <= r and s < y <= n):
        return None
    t = t[cells.get((int(x//16), int(y//16)), [])]
    if not len(t):
        return None
    u, v, w = t[:, 1]-t[:, 0], t[:, 2]-t[:, 0], np.array([x, y])-t[:, 0, :2]
    area = u[:, 0]*v[:, 1]-u[:, 1]*v[:, 0]
    area[area == 0] = np.inf
    p, q = (w[:, 0]*v[:, 1]-w[:, 1]*v[:, 0])/area, (u[:, 0]*w[:, 1]-u[:, 1]*w[:, 0])/area
    hit = (p > -1e-6) & (q > -1e-6) & (p+q < 1+1e-6)
    return float((t[hit, 0, 2]+p[hit]*u[hit, 2]+q[hit]*v[hit, 2]).max()) if hit.any() else None


def hollow(x, y):
    """The hand-made ground south of Washington, as src/city.js walks on it. None elsewhere."""
    from seattle.builders.pioneer_place import local
    place = book()
    u, v = local(x, y)
    if v < -242 or v < -184 and u < -41 or u > 40 and v < -205:
        point = place['peninsula']
        top = [z+rise*along for a, b, dx, dy, long, r, z, rise in point['paths']
               if 0 <= (along := (u-a)*dx+(v-b)*dy) <= long and abs((v-b)*dx-(u-a)*dy) <= r]
        part = point if v < -242 else point['north']
        us, vs = part['us'], part['vs']
        if us[0] <= u <= us[-1] and vs[0] <= v <= vs[-1]:
            top.append(level(us, vs, part['grid'], u, v))
        return max(top, default=None)
    if 40 <= u <= 139 and -205 <= v <= -11:
        return place['lowerTown']['level']
    rows = [r[0] for r in place['grade']]
    if -41 <= u <= 40 and rows[0] <= v <= rows[-1]:
        return level(place['sectionU'], rows, place['sections'], u, v)
    return None


def book():
    """The hand-made ground of the last bake, or of this one while town.py runs."""
    return baked()['place']


@lru_cache(None)
def lawn():
    """The ground of the old campus model by its columns and rows, as src/terrain.js reads it."""
    from seattle.builders import campus
    _, parts = campus.read(PUBLIC/'grounds.bin')
    points, ink = parts[-1][0], parts[-1][1][:, 0]
    p = points[ink == 25]
    p = p[p[:, 0] >= -71.01]
    z = np.zeros((252, 201))
    z[np.rint((p[:, 1]+111)*251/226).astype(int), np.rint((p[:, 0]+71)/.9).astype(int)] = p[:, 2]
    return z, campus.load()


def level(us, vs, grid, x, y):
    """Height on a grid whose cells are split from south-west to north-east."""
    i = min(len(us)-2, max(0, int(np.searchsorted(us, x, 'right'))-1))
    j = min(len(vs)-2, max(0, int(np.searchsorted(vs, y, 'right'))-1))
    a, b = (x-us[i])/(us[i+1]-us[i]), (y-vs[j])/(vs[j+1]-vs[j])
    return float(grid[j][i]*(1-max(a, b))+grid[j+1][i+1]*min(a, b)+grid[j][i+1]*max(0, a-b)+grid[j+1][i]*max(0, b-a))


def under(x, y):
    """The ground at the foot of a wall as one walks on it, or None over the wharves.
    src/city.js and src/outland.js have the same rules."""
    if -71 <= x < 109 and -111 <= y < 115:
        z = lawn()[0]
        return level(np.arange(201)*.9-71, np.arange(252)*226/251-111, z, x, y)
    if -147 <= x < -71 and -92 <= y <= 58:
        return float(lawn()[1](x, y))
    town = baked()
    xs, ys = town['xs'], town['ys']
    if x > xs[-1] or y > ys[-1] or x < xs[0] and y > 304:
        # A strip joins the edge of the town to the first line of the relief.
        us, vs, _ = shore()
        for beside, edge, line, u, v in ((xs[-1] < x and ys[0] < y < ys[-1], xs[-1], us[us > xs[-1]][0], x, y), (y > ys[-1] and xs[0] < x < xs[-1], ys[-1], vs[vs > ys[-1]][0], y, x), (x < xs[0] and y < ys[-1], xs[0], us[us < xs[0]][-1], x, y)):
            if beside and abs(u-edge) < abs(line-edge):
                t = (u-edge)/(line-edge)
                place = (lambda w: (v, w)) if edge == ys[-1] else (lambda w: (w, v))
                return land(*place(edge))*(1-t)+distant(*place(line+(1e-6 if line > edge else -1e-6)))*t
        return ground(x, y) if x > xs[0] else distant(x, y)
    beach = town['strand']
    l, r, a, b = beach['bounds']
    if l <= x < r and a <= y <= b:
        for l, r, a, b, z, *more in beach['decks']:
            if l <= x <= r and a <= y <= b:
                return z+(x-l)*(more[0] if more else 0)
        z = level(beach['xs'], beach['ys'], beach['grid'], x, y)
        return z if z > -54.6 else None
    made = hollow(x, y)
    z = ground(x, y)
    if made is not None:
        return max(made, z) if x >= xs[0] and y >= ys[0] and z is not None else made
    return z


def FACING_OF(row):
    from seattle.building import FACING
    return FACING[row['facing']]+radians(row.get('turn', 0))


def ground(x, y):
    """Elevation of the ground, or None where a record has to give its floor:
    the wharves and the hand-made ground south of Washington."""
    xs, ys = baked()['xs'], baked()['ys']
    if (hill := slope(x, y)) is not None:
        return hill
    if xs[0] <= x <= xs[-1] and ys[0] <= y <= ys[-1]:
        return land(x, y)
    if y < ys[0] and x < 420 or x < xs[0] and y < 520:
        return None
    return distant(x, y)


def pieces(row, floor):
    """The parts of a house for kit.py, in the frame of its front."""
    made = {}
    front, paint, trim = row.get('front', 'house'), row.get('paint', 2), row.get('trim', 4)

    def block(name, l, a, w, d, r, main):
        storeys = r.get('storeys', 1)
        full = whole(storeys)
        half = storeys > full
        wall = r.get('wall', full*3.05+(.9 if half else .25) if front != 'shed' else 2.4)
        eave = floor+wall
        roof, along = r.get('roof', 'gable'), r.get('ridge', 'in') == 'across'
        span = d if along else w
        rise = r.get('rise', {'hip': min(w, d)*.27, 'lean': .9, 'flat': 0}.get(roof, span*(.42 if half else .32)))
        coat = r.get('paint', paint)
        x, y = [l, l+w], [a, a+d]
        if 'piles' in row:
            made[name+'piles'] = dict(kind='piles', x=[l-.5, l+w+.5], y=[a-.5, a+d+.5], top=floor-.03, foot=floor-row['piles'])
        made[name+'body'] = dict(kind='walls', x=x, y=y, z=[floor, eave], paint=coat, trim=trim, **({'footing': False} if 'piles' in row else {}))
        shop = main and front == 'shop'
        if main and row.get('sides') == 8:
            made['body']['kind'] = 'eight'
            made['roof'] = dict(kind='spire', x=x, y=y, eave=eave, ridge=eave+rise, trim=trim)
            q = ring(made['body'])
            for i, (u, v) in enumerate(q):
                for k in range(full):
                    if i == k == 0:
                        made['door'] = dict(kind='opening', x=[w/2-.55, w/2+.55], z=[floor, floor+2.5], door=True, trim=trim)
                    else:
                        half = hypot(q[(i+1) % 8][0]-u, q[(i+1) % 8][1]-v)/2
                        made[f'side {i+1} sash {k+1}'] = dict(kind='windows', on=[u, v, 45*i], at=[half], sill=floor+.75+k*3.05, high=1.75, wide=.85, trim=trim)
            return eave
        if roof == 'gable':
            side = dict(on=[l+w, a, 90], x=[0, d], y=[0, w]) if along else dict(x=x, y=y)
            made[name+'roof'] = dict(kind='gable', **side, eave=eave, ridge=eave+rise, gable=coat, trim=trim, **({'hip': r['hipped']} if along and 'hipped' in r else {}))
        elif roof == 'hip':
            made[name+'roof'] = dict(kind='hip', x=x, y=y, eave=eave, ridge=eave+rise, trim=trim)
        elif roof == 'lean':
            made[name+'roof'] = dict(kind='lean', x=x, y=y, front=eave, back=eave+rise, base=eave-.01, gable=coat)
        elif not shop:
            made[name+'cornice'] = dict(kind='cornice', x=x, y=a, top=eave+.05, out=.45, high=.35, end=.2, trim=trim)
        if shop:
            crown = floor+r.get('crown', wall+max(.5, .75*rise if roof == 'gable' and not along else .7))
            made['front'] = dict(kind='walls', x=x, y=[a-.16, a+.06], z=[floor, crown-.05], paint=coat, trim=trim, footing=False)
            made['cornice'] = dict(kind='cornice', x=x, y=a-.16, top=crown, out=.5, high=.38, end=.1, trim=trim)
            n = max(2, round(w/2.4))
            made['shops'] = dict(kind='bays', on=[l, a-.16, 0], piers=[.2+(w-.4)*i/n for i in range(n+1)], wide=.24,
                                 z=[floor, floor+3.05], transom=.45, panes=2, doors=[n//2+1], trim=trim)
            if row.get('title'):
                made['board'] = dict(kind='sign', text=row['title'], x=[l+w*.12, l+w*.88], z=[floor+3.25, floor+3.95], out=.3)
        if front == 'tank':
            return eave
        if front == 'shed' or front == 'barn' and main:
            made[name+'door'] = dict(kind='opening', x=[l+w*.5-min(1.4, w*.3), l+w*.5+min(1.4, w*.3)], z=[floor, floor+min(3, wall-.3)], trim=trim)
            if a:
                # A wing that does not reach the front has its door in its own wall.
                made[name+'door'] |= dict(on=[l, a, 0], x=[w*.5-min(1.4, w*.3), w*.5+min(1.4, w*.3)])
            if front == 'shed':
                return eave
        if front == 'church' and main:
            tall = dict(kind='windows', sill=floor+.85, high=2.25, wide=.85, arched=True, panes=(2, 4), trim=trim)
            made['door'] = dict(kind='opening', x=[w*.5-.65, w*.5+.65], z=[floor, floor+2.75], door=True, trim=trim)
            made['fanlight'] = tall | dict(at=[w*.5], sill=floor+2.8, high=.2, wide=1.3, panes=(2, 1))
            made['front sash 1'] = tall | dict(at=[w*.2, w*.8], y=a)
            for side, on in (('right', [l+w, a, 90]), ('left', [l, a+d, -90])):
                made[f'{side} sash 1'] = tall | dict(on=on, at=[d*c for c in (.22, .48, .755)])
            for i in range(3):
                made[f'step {i+1}'] = dict(kind='walls', x=[w*.5-2.2-.2*i, w*.5+2.2+.2*i], y=[-1.5-.32*i, 0], z=[floor-.7, floor-.03-.17*i], paint=16, trim=16, footing=False)
            made['chimney'] = dict(kind='chimney', x=w*.8, y=2.4, z=[eave, floor+7.9])
            return eave
        # Rows of sash on all sides. A wing keeps to its own front and outer walls.
        barn = front == 'barn'
        high, wide = (1.1, .9) if barn else (1.75, .85)
        n = r.get('columns', max(1, round(w/2.9)))
        cross = [(i+.5)/n for i in range(n)]
        m = max(1, round(d/3.6))
        deep = [(i+.5)/m for i in range(m)]
        for k in range(full):
            sill = floor+.75+k*3.05
            row_front = [l+w*c for c in cross]
            if k == 0 and main and not shop:
                gap = min(range(n), key=lambda i: abs(cross[i]-(.5 if n % 2 else .5+.5/n)))
                if not barn:
                    made['door'] = dict(kind='opening', x=[row_front[gap]-.55, row_front[gap]+.55], z=[floor, floor+2.5], door=True, trim=trim)
                row_front.pop(gap)
            if row_front and not (shop and k == 0):
                made[f'{name}front sash {k+1}'] = dict(kind='windows', at=row_front, y=a-.16 if shop else a, sill=sill, high=high, wide=wide, trim=trim)
            for side, on in (('right', [l+w, a, 90]), ('left', [l, a+d, -90])):
                made[f'{name}{side} sash {k+1}'] = dict(kind='windows', on=on, at=[d*c for c in deep], sill=sill, high=high, wide=wide, trim=trim)
            made[f'{name}back sash {k+1}'] = dict(kind='windows', on=[l+w, a+d, 180], at=[w*c for c in cross], sill=sill, high=high, wide=wide, trim=trim)
        if half and roof == 'gable':
            for end, on in (('near', [l+w, a, 90] if along else [l, a, 0]), ('far', [l, a+d, -90] if along else [l+w, a+d, 180])):
                if not (shop and end == 'near' and not along):
                    c = span/2
                    made[f'{name}attic {end}'] = dict(kind='windows', on=on, at=[c-1, c+1] if span > 6.5 else [c], sill=eave-.55, high=1.3, wide=.75, trim=trim)
        return eave

    w, d = row['size']
    eave = block('', 0, 0, w, d, row, True)
    for i, wing in enumerate(row.get('wings', []), 1):
        block(f'wing {i} ', *wing['at'], *wing['size'], wing, False)
    porch = row.get('porch', 'none' if front in ('barn', 'shed', 'tank', 'church') else 'full' if front == 'shop' else 'door')
    if porch != 'none':
        c = sum(made['door']['x'])/2 if 'door' in made else w/2
        x, out = ([.05, w-.05], 2) if porch == 'full' else ([max(0, c-1.1), min(w, c+1.1)], 1.3)
        top = floor+min(2.75, eave-floor-.3)
        if front == 'shop':
            out, top = 2.6, floor+3.05
        else:
            made['deck'] = dict(kind='walls', x=x, y=[-out, 0], z=[floor-.22, floor-.02], paint=16, trim=16)
        made['porch'] = dict(kind='awning', x=x, top=top, out=out, rise=.35, foot=floor-.02, posts=max(2, round((x[1]-x[0])/2.6)+1), trim=trim)
        if row.get('balcony'):
            made['gallery'] = dict(kind='awning', x=x, top=top+2.9, out=out, rise=.35, foot=top+.1, posts=made['porch']['posts'], trim=trim)
    walls = dict(front=[0, 0, 0], right=[w, 0, 90], back=[w, d, 180], left=[0, d, -90])
    for i, wing in enumerate(row.get('wings', []), 1):
        (l, a), (p, q) = wing['at'], wing['size']
        walls |= {f'wing {i} {k}': v for k, v in dict(front=[l, a, 0], right=[l+p, a, 90], back=[l+p, a+q, 180], left=[l, a+q, -90]).items()}
    blank = row.get('blank', [])
    for name in list(made):
        if name in blank or 'sash' in name and name.split(' sash')[0] in blank or name == 'door' and 'front' in blank:
            del made[name]
    for i, o in enumerate(row.get('openings', []), 1):
        low, on = floor+o.get('sill', 0), walls[o['side']]
        if o.get('door') or o.get('hatch'):
            made[f'opening {i}'] = dict(kind='opening', on=on, x=[o['at']-o['wide']/2, o['at']+o['wide']/2], z=[low, low+o['high']], trim=o.get('trim', trim))
        else:
            made[f'opening {i}'] = dict(kind='windows', on=on, at=[o['at']], sill=low, high=o['high'], wide=o['wide'], trim=trim)
    ridge = made['roof'].get('ridge', eave) if 'roof' in made else eave
    for i in range(row.get('chimneys', 0 if front in ('barn', 'shed', 'tank', 'church') else 1)):
        made[f'chimney {i+1}' if i else 'chimney'] = dict(kind='chimney', x=w*(.5 if i % 2 == 0 else .72), y=d*(.68 if i == 0 else .3), z=[eave-.3, ridge+.9])
    if 'lantern' in row:
        x, y, wide, high = row['lantern']
        a, b = [x-wide/2, x+wide/2], [y-wide/2, y+wide/2]
        made['lantern'] = dict(kind='walls', x=a, y=b, z=[eave+.2, ridge+high-.6], paint=paint, trim=trim, footing=False)
        made['lantern roof'] = dict(kind='hip', x=a, y=b, eave=ridge+high-.6, ridge=ridge+high, trim=trim)
        for name, on in (('front', [a[0], b[0], 0]), ('right', [a[1], b[0], 90]), ('back', [a[1], b[1], 180]), ('left', [a[0], b[1], -90])):
            made[f'lantern {name}'] = dict(kind='windows', on=on, at=[wide*.27, wide*.73], sill=ridge+.55, high=high-1.7, wide=wide*.32, trim=trim)
    if 'stack' in row:
        x, y, wide, top = row['stack']
        made['stack'] = dict(kind='walls', x=[x-wide/2, x+wide/2], y=[y-wide/2, y+wide/2], z=[eave-.3, floor+top], paint=5, trim=5, footing=False)
    if 'dress' in row:
        pike_valley.dress(row['dress'], made, row, floor)
    # Lamps in a few windows, always the same ones. The walk is at dusk.
    if front in ('house', 'shop'):
        rng = Random(str(row['at']))
        for part in made.values():
            if part['kind'] == 'windows':
                part['lit'] = [i for i in range(len(part['at'])) if rng.random() < .14]
    return dressed(row, made, floor) if 'looks' in row else made


def house(key, row=None):
    """A record as a building of building.py, with the same points, picks and drawing."""
    from seattle.building import Building, FACING

    class House(Building):
        def __init__(self):
            self.key, self.row = key, row or records()[key]
            q = self.row
            assert not set(q)-FIELDS-{'file'}, f'{key} has unknown fields {set(q)-FIELDS-{"file"}}'
            near, long = [LOOSE[q['evidence'][k]] for k in ('place', 'size')]
            z = q.get('floor')
            if z is None:
                z = ground(*q['at'])
                assert z is not None, f'{key} needs a "floor": try houses.py ground {q["at"][0]} {q["at"][1]}'
                z += .5
            frame = self.frame(dict(x=q['at'][0], y=q['at'][1], wide=q['size'][0], deep=q['size'][1], turn=q.get('turn', 0)))
            if 'floor' not in q and 'piles' not in q:
                # Out of the bank. Where a photograph shows the roof, the eaves stay.
                body = pieces(q, z)
                up = underpinning.lift(body, frame, under)
                if q.get('front') == 'shop' and q['evidence']['shape'] != 'photograph':
                    up = min(up, underpinning.street(body, frame, under)-z) if up > 0 else up
                elif q['evidence']['shape'] == 'photograph' and up > 0:
                    wall = body['body']['z'][1]-z
                    up = max(0, min(up, wall-2.55*max(1, whole(q['storeys']))))
                    q = self.row = q | dict(wall=round(wall-up, 3))
                z += up
            body = underpinning.settle(key, q, pieces(q, z), frame, under)
            wall = body['body']['z'][1]-z
            rise = body['roof']['ridge']-body['roof']['eave'] if 'ridge' in body.get('roof', {}) else 0
            self.sizes = dict(x=q['at'][0], y=q['at'][1], wide=q['size'][0], deep=q['size'][1], floor=z, wall=wall, rise=rise, turn=q.get('turn', 0))
            loose = dict(x=near[0], y=near[0], wide=long[1], deep=long[1], floor=.6, wall=1, rise=.8, turn=2)
            free = q.get('free', [k for k in loose if (k != 'rise' or rise) and k != 'turn'])
            self.priors = {k: [self.sizes[k], loose[k]] for k in free}
            self.data = dict(about=[q['name'], q['about']], sizes=self.sizes, priors=self.priors, picks=q.get('picks', {}), fit=q.get('fit', []),
                             pieces=body, footprint=['body', *[f'wing {i+1} body' for i in range(len(q.get('wings', [])))]],
                             guessed=q.get('guessed', []), district=q.get('district', 'Town'))

        def shaped(self, sizes):
            s = sizes or self.sizes
            q = self.row | dict(at=[s['x'], s['y']], size=[s['wide'], s['deep']], wall=s['wall'])
            made = pieces(q | (dict(rise=s['rise']) if s['rise'] else {}), s['floor'])
            return underpinning.settle(self.key, self.row, made, self.frame(s), under)

        def place(self, t, register, barrier):
            super().place(t, register, barrier)
            for piece, x, y, w, d in underpinning.barriers(self.data['pieces']):
                a = self.frame()[2]+radians(piece.get('on', (0, 0, 0))[2])
                at = underpinning.spot(piece, self.frame(), x, y)
                t.rotate(*at, a)
                barrier(*at, w, d)
            t.rotate()

        def pieces(self, sizes=None):
            yield from self.shaped(sizes).items()

        def frame(self, sizes=None):
            s = sizes or self.sizes
            a = FACING[self.row['facing']]+radians(s['turn'])
            l, m = -s['wide']/2, -s['deep']/2
            return s['x']+l*cos(a)-m*sin(a), s['y']+l*sin(a)+m*cos(a), a

    return House()


def houses():
    return [house(k) for k in records()]


def sites(rows=None):
    """Their records for the register."""
    result = []
    for key, q in (rows or records()).items():
        b = house(key, q)
        rank = ', '.join(f'{k} from {"a guess" if v == "guess" else "the "+{"map": "1884 map", "print": "1878 print"}.get(v, v)}' for k, v in q['evidence'].items())
        notes = q['about']+f' Evidence: {rank}.'+(' Guessed: '+'. '.join(q['guessed'])+'.' if q.get('guessed') else '')
        site = dict(id=key, stage='control' if q.get('controls') else 'estimate', controls=q.get('controls', []), name=q['name'], district=q.get('district', 'Town'), parts=b.footprints(), record=q['file'],
                    notes=notes, mesh='town', views=q.get('photos', []))
        picture = f'survey/print/{key}.jpg'
        if (PUBLIC/picture).is_file():
            site |= dict(source='https://www.loc.gov/item/75696660/', mapDetail=picture)
        # Pages to read, with a label.
        pages = {u: 'Document' for u in q.get('links', [])}|{u: f'Photograph · {v}' for u, v in q.get('images', {}).items()}
        if pages:
            site['links'] = pages
        result.append(site)
    return result


def build(t):
    """Draw all of them into the town."""
    # The ground as town.py has drawn it.
    global land, book
    land, book = t.land, lambda: t.place
    for b in houses():
        def register(x, y, w, d, _):
            t.footprints.append([x, y, w, d, t.angle])
            t.block(x, y, w, d)
        x, y = b.row['at']
        t.home = 'outer' if x > 480 or y > 680 else 'base'
        reach = max(b.row['size'])
        t.mask = mark(GONE, x, y, reach) if 'until' in b.row else mark(LATER, x, y, reach) if 'since' in b.row else 0
        with t.owners.of(b.key):
            b.place(t, register, lambda x, y, w, d: t.block(x, y, w, d))
    t.home, t.mask = 'base', 0


def corners(part, grow=0):
    x, y, w, d, a = part
    return np.array([(x+u*cos(a)-v*sin(a), y+u*sin(a)+v*cos(a)) for u, v in
                     ((-w/2-grow, -d/2-grow), (w/2+grow, -d/2-grow), (w/2+grow, d/2+grow), (-w/2-grow, d/2+grow))])


def depth(one, two):
    """How far two footprints run into each other, negative when apart."""
    p, q = corners(one), corners(two)
    best = np.inf
    for a in (one[4], one[4]+pi/2, two[4], two[4]+pi/2):
        n = np.array([cos(a), sin(a)])
        s, t = p@n, q@n
        best = min(best, s.max()-t.min(), t.max()-s.min())
    return best


def check(only=None):
    """Print every problem and return their number."""
    from seattle.viewfinder import photos
    problems = []
    # Districts with a study of their own. Its page speaks only of the buildings in it.
    closed = ('Below Front Street', 'Seneca wharves', 'Front & James', 'Peterson waterfront', 'Commercial Street', 'Gas Cove', 'Lava Beds', 'Mill & Commercial')
    fixed = {s['id']: s for s in json.loads((DATA/'register.json').read_text()) if s.get('parts')}
    roads = [(np.array(a), np.array(b), r['halfWidth'] if 'halfWidth' in r else r.get('width', 12)/2)
             for r in json.loads((PUBLIC/'survey/streets.json').read_text())['roads'] for a, b in zip(r['points'], r['points'][1:])]
    from seattle.builders.pioneer_place import world
    walks = np.concatenate([np.linspace(w[:2], w[2:4], max(2, round(hypot(w[2]-w[0], w[3]-w[1])))) for w in baked()['walks'] if hypot(w[2]-w[0], w[3]-w[1]) > 15])
    creek = [(*world(u, v), 1.6, 1.6, 0) for u, v, _ in baked()['place']['creek']['profile']]
    made = {}
    for key, q in records().items():
        def say(text):
            if not only or key in only:
                problems.append(f'{q["file"]} {key} {q.get("name", "")}: {text}')
        missing = {'name', 'about', 'at', 'size', 'facing', 'storeys', 'evidence', 'district', 'guessed'}-set(q)
        if missing or set(q)-FIELDS-{'file'}:
            say(f'missing {sorted(missing)}, unknown {sorted(set(q)-FIELDS-{"file"})}')
            continue
        if q['district'] in closed:
            say(f'cannot join {q["district"]}, which has its own study: name another district')
        if key in fixed:
            say('is in register.json already')
        if {p.get(k) for p in (q, *q.get('wings', [])) for k in ('paint', 'trim')} & GLASS:
            say('has walls or trim of window glass, which glows')
        if set(q['evidence']) != {'place', 'size', 'shape'} or not set(q['evidence'].values()) <= {*ORDER, 'guess'} or q['evidence']['place'] == 'guess':
            say('evidence needs a source for place, size and shape')
            continue
        used = set(q['evidence'].values())
        if 'photograph' in used and not (q.get('photos') or q.get('images')) or set(q.get('photos', []))-set(photos):
            say('names no photograph')
        if 'document' in used and not q.get('links'):
            say('names no document')
        if 'map' in used and 'lot' not in q:
            say('gives no place on the 1884 map')
        if 'print' in used and 'print' not in q:
            say('gives no place on the print')
        if not q.get('photos') and not (PUBLIC/f'survey/print/{key}.jpg').is_file():
            say('needs a picture of the print: run glover.py pictures')
        try:
            b = house(key, q)
            for letter, marks in b.data['picks'].items():
                known = b.points()
                lost = [n for m in marks for n in m.split(' to ') if n not in known]
                if lost:
                    say(f'has no {lost}')
        except AssertionError as error:
            say(str(error))
            continue
        made[key] = b.footprints()
        for part in made[key]:
            for a, z, half in roads:
                t = np.clip((part[:2]-a)@(z-a)/((z-a)@(z-a)), 0, 1)
                into = half-np.hypot(*(np.array(part[:2])-a-t*(z-a)))
                if into > 0:
                    say(f'stands in a street, {into:.1f} m in')
            near = walks[np.hypot(*(walks-part[:2]).T) < 25]
            if (into := max((depth(part, (*p, .7, .7, 0)) for p in near), default=-1)) > 0:
                say(f'stands {into:.1f} m over a sidewalk')
            if any(hypot(part[0]-c[0], part[1]-c[1]) < 30 and depth(part, c) > 0 for c in creek):
                say('stands in the creek')
        era = 'gone' if 'until' in q else 'later' if 'since' in q else ''
        for other, rows in [(k, s['parts']) for k, s in fixed.items()]+[(k, r) for k, r in made.items() if k != key]:
            mate = records().get(other, {})
            others = 'gone' if 'until' in mate else 'later' if 'since' in mate or other in {f'S{n}' for n in YARD} else ''
            if {era, others} == {'gone', 'later'}:
                # Never seen together.
                continue
            into = max((depth(p, r) for p in made[key] for r in rows if hypot(p[0]-r[0], p[1]-r[1]) < 60), default=-1)
            if into > .3:
                say(f'runs {into:.1f} m into {other}')
    print('\n'.join(problems) or 'No problems.')
    print(f'{len(records())} records, {len(problems)} problems')
    return len(problems)


def views(x, y, letters=()):
    """Crop every photograph around a place on the ground. A blue post 6 m high stands there."""
    import cv2
    from seattle import picking
    from seattle.cameras import Camera
    from seattle.sightlines import town
    from seattle.viewfinder import dated, photos
    from seattle.witness import shown
    z = ground(x, y)
    z = -51.65 if z is None else z
    post, tiles = np.array([[x, y, z], [x, y, z+6]]), []
    for letter in letters or photos:
        camera = Camera(letter)
        (u, v), top = camera.project(post)
        w, h = camera.size
        if not (np.isfinite([u, v]).all() and -.02*w < u < 1.02*w and -.1*h < v < 1.1*h):
            continue
        far = np.linalg.norm(camera.position-post[0])
        high = max(8, abs(v-top[1]))
        r = min(max(3.2*high, .035*w), .3*w)
        l, t = [int(max(0, q)) for q in (u-r, v-high/2-r*.75)]
        cut = picking.scan(letter)[t:int(v-high/2+r*.75), l:int(u+r)]
        if not cut.size:
            continue
        k = 460/cut.shape[1]
        cut = cv2.cvtColor(cv2.resize(cut, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), cv2.COLOR_GRAY2BGR)[:345]
        cv2.line(cut, (int((u-l)*k), int((v-t)*k)), (int((top[0]-l)*k), int((top[1]-t)*k)), (255, 90, 0), 1, cv2.LINE_AA)
        tile = cv2.copyMakeBorder(cut, 22, 345-cut.shape[0]+4, 0, 460-cut.shape[1]+4, cv2.BORDER_CONSTANT, value=(255, 255, 255))
        clear = shown(town(1), camera.position, post[1:]+(0, 0, 1)).all()
        text = f'{letter}  {dated(letter)}  {far:.0f} m  {"open" if clear else "behind something in the model"}  {u:.0f},{v:.0f}'
        cv2.putText(tile, text, (3, 15), 0, .42, (0, 0, 0), 1, cv2.LINE_AA)
        print(text)
        tiles.append((far, tile))
    tiles = [t for _, t in sorted(tiles, key=lambda q: q[0])]
    if not tiles:
        return None
    tiles += [np.full_like(tiles[0], 255)]*(-len(tiles) % 3)
    return np.vstack([np.hstack(tiles[i:i+3]) for i in range(0, len(tiles), 3)])


def see(letter, wide=1600):
    """A whole photograph with every footprint and site number of the model, at floor height."""
    import cv2
    from seattle import picking
    from seattle.cameras import Camera
    from seattle.maps.glover import label, standing
    camera = Camera(letter)
    k = wide/camera.size[0]
    image = cv2.cvtColor(cv2.resize(picking.scan(letter), None, fx=k, fy=k, interpolation=cv2.INTER_AREA), cv2.COLOR_GRAY2BGR)
    for key, site in standing().items():
        for part in site['parts']:
            z = ground(*part[:2])
            q = camera.project(np.c_[corners(part), [-51.65 if z is None else z]*4])*k
            if np.isfinite(q).all() and (q.max(0) > 0).all() and (q.min(0) < (wide, image.shape[0])).all() and np.ptp(q[:, 0]) < wide:
                cv2.polylines(image, [q.round().astype(int)], True, (220, 90, 0), 1, cv2.LINE_AA)
                label(image, key, q.mean(0), (190, 70, 0), .35)
    return image


def fit(key, write):
    from seattle.block import Block
    from seattle.cameras import Camera, rms
    b = house(key)
    cameras = {q: Camera(q) for q in b.data['picks']}
    assert b.data['fit'] and cameras, f'{key} has no picks in "fit"'
    block = Block([b], cameras=cameras).solve()
    for name, (was, loose) in b.priors.items():
        spread = block.spread.get((key, name), float('nan'))
        print(f'{name:6} {was:9.2f} -> {block.sizes[key][name]:9.2f} ± {spread:.2f}'+('   mostly the prior' if spread > .7*loose else ''))
    for letter in b.data['picks']:
        gaps = block.misses(key, letter)
        print(f"{letter:3}{'fitted' if letter in b.data['fit'] else 'check '} {len(gaps)} picks {rms(gaps.values()):.2f} px RMS, worst",
              ', '.join(f'{n} {gaps[n]:.1f}' for n in sorted(gaps, key=gaps.get, reverse=True)[:3]))
    if write:
        s = {k: round(float(v), 2) for k, v in block.sizes[key].items()}
        path = folder/(records()[key]['file']+'.json')
        rows = json.loads(path.read_text())
        rows[key] |= dict(at=[s['x'], s['y']], size=[s['wide'], s['deep']], wall=s['wall'], floor=s['floor'])
        rows[key] |= (dict(rise=s['rise']) if s['rise'] else {})|(dict(turn=s['turn']) if s['turn'] else {})
        save(path, rows)


def save(path, rows):
    """One line per record, so that changes read well."""
    Path(path).write_text('{\n'+',\n'.join(f' "{k}": {json.dumps(r, ensure_ascii=False)}' for k, r in rows.items())+'\n}\n')


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or ['check']
    keys = [k for k in rest if k[0] == 'S' and k[1:].isdigit()]
    if command == 'check':
        sys.exit(1 if check(keys) else 0)
    elif command == 'fit':
        for one in keys:
            fit(one, '--write' in rest)
    elif command == 'points':
        for one in keys:
            for name, spot in house(one).points().items():
                print(f'{name:28}', np.round(spot, 2))
    elif command == 'ground':
        from seattle.sightlines import town
        x, y = map(float, rest)
        z, scene = 200., town(0)
        print('ground() gives', ground(x, y))
        for _ in range(6):
            hit = scene.scene.run(np.array([[x, y, z]], 'f4'), np.array([[0, 0, -1]], 'f4'), query='INTERSECT', output=True)
            if hit['primID'][0] < 0:
                break
            z -= float(hit['tfar'][0])
            print(f'{z:8.2f}  material {scene.ink[hit["primID"][0]]}')
            z -= .02
    elif command in ('views', 'see'):
        import cv2
        (BUILD/'compare').mkdir(parents=True, exist_ok=True)
        picture = see(rest[0]) if command == 'see' else views(float(rest[0]), float(rest[1]), rest[2:])
        path = BUILD/f'compare/{command}_{"_".join(rest[:2])}.jpg'
        if picture is None:
            sys.exit('No photograph covers it.')
        cv2.imwrite(str(path), picture)
        print(path)
    elif command == 'compare':
        import cv2
        from seattle.building import compare, preview
        chosen = [house(k) for k in keys]
        model = preview(chosen)
        (BUILD/'compare').mkdir(parents=True, exist_ok=True)
        for one in chosen:
            letters = [k for k in rest if k.isupper() and k.isalpha()] or list(one.data['picks']) or one.row.get('photos', [])
            path = BUILD/f'compare/{one.key}.jpg'
            cv2.imwrite(str(path), compare(one, model, letters))
            print(path)
    else:
        sys.exit(__doc__)
