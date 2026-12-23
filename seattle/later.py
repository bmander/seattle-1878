"""The town after 1878, as records in data/later/records/. ERAS.md describes a record.

    python3 -m seattle.later draft                       first records from the maps of 1884, 1888 and 1893, by district
    python3 -m seattle.later look X0 Y0 X1 Y1 [1888]     map with traced buildings and ids beside Koch's view of the same ground
    python3 -m seattle.later squares DISTRICT            the pieces of a district to look at, one after the other
    python3 -m seattle.later patch DISTRICT FILE         apply short corrections, see below
    python3 -m seattle.later list DISTRICT [X0 Y0 X1 Y1] records in short
    python3 -m seattle.later check [DISTRICT]            mistakes
    python3 -m seattle.later status                      how many are drafted, read and checked

A draft knows a place, a size and between which maps a building came and went. What the
lettering of the map and Koch's drawing say has to be read by eye. A line of a patch is an
id and what is to change, and marks the record as read:

    HL0123 s=2 k=dwelling r=hip p=full koch=7312,4410
    HL0124 s=1.5 bay=front:.25:1,right:.5:2 koch=7330,4402 n="Dwelling, 512 Terrace"
    HL0125 k=shed koch=no                        not drawn by Koch: built after him if the map has it
    HL0126 x="hatching of a cliff"               no building
    HL0130 join=131,132 n="Boston Block"         one outline around all of them, the others go
    HL0133 t=90 outline=[x,y,x,y,...]            an outline in the scene, t says where the front looks
    new box=-304.6,-455.4,-270.9,-421.6 t=270    left, bottom, right, top on the map. Also resets a traced one
    HL0127 into=HL0126                           a part of another building: becomes a wing of it
    HL0128 ok                                    the draft is right
    new at=-312.5,40 size=12,20 turn=270 s=3 k=block w=brick built=1888.27,1890.95 gone=1893.5, koch=…

s storeys, k kind, w walls, r roof, ridge, p porch, t turn, n name, bay, tower=u:v:wide:sides:high:roof:rise,
shop=front,left  party=left,right  style, sign, paint, trim, chimneys, wall, rise, model, legend, basement=1, balcony=1,
piles=1, stack=u:v:wide:high:brick, about, why, src (adds a source), guessed. Dates: built=a,b gone=a,b start= end=.
Any other key of the schema can be given as JSON: wings=[[...]].
"""
from collections import defaultdict
from functools import lru_cache
from math import atan2, cos, degrees, hypot, pi, radians, sin
from multiprocessing import Pool
from pathlib import Path
import json
import shlex
import sys

import cv2
import numpy as np
from shapely import STRtree
from shapely.geometry import Polygon
from shapely.ops import unary_union

from seattle.paths import BUILD, DATA
from seattle.maps import footprints

folder = DATA/'later/records'
FIRE, KOCH = 1889.43, 1890.95
MAPS = {1884: 1884.6, 1888: 1888.27, 1893: 1893.5}
END = 1893.5
KINDS = 'dwelling tenement boarding hotel store block warehouse shed stable barn mill factory church school public hospital depot power carbarn tank boathouse outhouse'.split()
ROOFS = 'gable hip flat mansard lean cross pyramid monitor sawtooth barrel cone'.split()
WALLS = {'f': 'frame', 'b': 'brick', 's': 'stone', 'i': 'iron'}
# Squares that a reader looks at one after the other, in metres.
WIDE, HIGH = 170, 120
CELL = 1.0


def area(p):
    x, y = np.asarray(p, float).T
    return abs(np.dot(x, np.roll(y, -1))-np.dot(y, np.roll(x, -1)))/2


def solid(p):
    p = p if hasattr(p, 'geom_type') else Polygon(p)
    return p if p.is_valid and p.geom_type == 'Polygon' else max(getattr(p.buffer(0), 'geoms', [p.buffer(0)]), key=lambda q: q.area)


def framed(p):
    """The smallest rectangle around a shape: its sides, short one first."""
    q = np.array(p.minimum_rotated_rectangle.exterior.coords)[:3]
    return sorted((hypot(*(q[1]-q[0])), hypot(*(q[2]-q[1]))))


@lru_cache(None)
def maps(year):
    """Buildings of a map. The tracing parts a porch or a shed from its house, where the map has
    a line, and cuts a stable along the cross that marks it. Here they come together again."""
    if year == 1884:
        from seattle.maps.sanborn import lots
        rows = [dict(kind=q['kind'][0], open=q.get('open', False), outline=np.array(q['outline'])) for q in lots()]
    else:
        rows = footprints.lots(year)
    for i, q in enumerate(rows):
        q['n'], q['shape'] = i, solid(q['outline'])
        q['area'] = q['shape'].area
    # The blue rim of a wharf is no building.
    rows = [q for q in rows if 3 < q['area'] < 9000 and (q['kind'] in 'fb' or q['area'] < 2500 and q['area'] > .5*np.prod(framed(q['shape'])))]
    for i, q in enumerate(rows):
        q['spot'] = i
    tree = STRtree([q['shape'] for q in rows])
    beside = [[] for _ in rows]
    for i, q in enumerate(rows):
        for j in tree.query(q['shape'].buffer(.9)):
            if j != i and q['shape'].distance(rows[j]['shape']) < .9:
                beside[i].append(int(j))
    taken, result = set(), []
    # Triangles that make a rectangle together are a stable.
    thin = [q['area'] < .66*np.prod(framed(q['shape'])) for q in rows]
    for i in sorted(range(len(rows)), key=lambda i: -rows[i]['area']):
        if not thin[i] or i in taken:
            continue
        group = [i]
        for g in group:
            group += [j for j in beside[g] if thin[j] and j not in taken and j not in group and rows[j]['area'] > .2*rows[i]['area']]
        if 2 <= len(group) <= 6:
            whole = unary_union([rows[g]['shape'].buffer(.7, join_style=2) for g in group]).buffer(-.7, join_style=2)
            if whole.geom_type == 'Polygon' and whole.area > .78*np.prod(framed(whole)):
                taken |= set(group)
                result.append(dict(rows[i], shape=whole, area=whole.area, stable=True, parts=group, porches=[], wings=[]))
    # The rest from the largest down. What leans on a building and is much smaller belongs to it.
    for i in sorted(range(len(rows)), key=lambda i: -rows[i]['area']):
        q = rows[i]
        if i in taken or q['open'] and q['area'] < 40 or q['area'] < 6:
            continue
        taken.add(i)
        mine = dict(q, stable=False, parts=[i], porches=[], wings=[])
        for j in beside[i]:
            r = rows[j]
            if j in taken or r['area'] > 45 or r['area'] > .4*q['area'] or r['kind'] == 'b' != q['kind']:
                continue
            if any(k not in taken and k != i and rows[k]['area'] > q['area']*1.5 and r['shape'].distance(rows[k]['shape']) < .5 for k in beside[j]):
                continue
            taken.add(j)
            mine['parts'].append(j)
            mine['porches' if framed(r['shape'])[0] < 2.9 else 'wings'].append(r['shape'])
        result.append(mine)
    for n, q in enumerate(result):
        q['row'], q['n'], q['year'] = q['n'], n, year
        q['outline'] = np.array(q['shape'].exterior.coords)[:-1]
        q['low'], q['high'] = q['outline'].min(0), q['outline'].max(0)
        q['mid'] = (q['low']+q['high'])/2
        q['alone'] = not [j for j in beside[q['spot']] if j not in q['parts']]
    return result


@lru_cache(None)
def sheets(year):
    """What a map covers, as rings around its sheets, from the squares it is made of."""
    from seattle.maps import sanborn
    footprints.use(year)
    done = set()
    for file in sorted((BUILD/f'sanborn/{year}').glob('16_*.png')):
        _, i, j = file.stem.split('_')
        image = cv2.imread(str(file)) if file.stat().st_size else None
        if image is None:
            continue
        image = cv2.resize(image, (512, 512), interpolation=cv2.INTER_AREA).max(2) > 60
        for a in range(32):
            for b in range(32):
                if image[b*16:b*16+16, a*16:a*16+16].mean() > .3:
                    x, y = sanborn.scene((int(i)+a/32+1/64)*8*512, (int(j)+b/32+1/64)*8*512)
                    done.add((int(x//15), int(y//15)))
    return done


def covered(year, x, y):
    if near(maps(year), (x, y), 1):
        return True
    if year == 1884:
        return False
    cells = sheets(year)
    return any((int(x//15)+i, int(y//15)+j) in cells for i in (-1, 0, 1) for j in (-1, 0, 1))


def shared(one, two):
    """Shares of the first and of the second outline that both cover."""
    if (np.minimum(one.max(0), two.max(0)) <= np.maximum(one.min(0), two.min(0))).any():
        return 0, 0
    p, q = solid(one), solid(two)
    both = p.intersection(q).area
    return both/max(p.area, 1), both/max(q.area, 1)


def near(rows, spot, reach):
    """Rows by place, through a grid kept beside the list."""
    grid = GRIDS.get(id(rows))
    if grid is None:
        grid = GRIDS[id(rows)] = defaultdict(list)
        for q in rows:
            for i in range(int(q['low'][0]//40), int(q['high'][0]//40)+1):
                for j in range(int(q['low'][1]//40), int(q['high'][1]//40)+1):
                    grid[i, j].append(q)
    found = {}
    for i in range(int((spot[0]-reach)//40), int((spot[0]+reach)//40)+1):
        for j in range(int((spot[1]-reach)//40), int((spot[1]+reach)//40)+1):
            for q in grid[i, j]:
                found[q['n']] = q
    return found.values()


GRIDS = {}


def blocks(outline):
    """An outline as a main rectangle and wings: angle, then rows of u0, v0, u1, v1 in its frame."""
    p = np.asarray(outline, 'f4')
    # The direction of its longest straight runs, to a quarter turn.
    d = np.roll(p, -1, 0)-p
    long = np.hypot(*d.T)
    turn = np.angle((long**2*np.exp(4j*np.arctan2(d[:, 1], d[:, 0]))).sum())/4
    axes = np.array([[cos(turn), -sin(turn)], [sin(turn), cos(turn)]])
    q = p@axes
    low = q.min(0)-.5
    k = 2
    size = np.ceil((q.max(0)-low+.5)*k).astype(int)+1
    mask = np.zeros(size[::-1], 'u1')
    cv2.fillPoly(mask, [((q-low)*k*16).round().astype('i4')], 1, shift=4)
    rows, whole = [], mask.sum()
    while mask.sum() > max(20, .05*whole) and len(rows) < 6:
        best = largest(mask)
        if best is None:
            break
        i, j, m, n = best
        if min(m-i, n-j) < 1.4*k or (m-i)*(n-j) < 5*k*k:
            break
        rows.append([i/k+low[0], j/k+low[1], m/k+low[0], n/k+low[1]])
        mask[j:n, i:m] = 0
    return turn, rows


def largest(mask):
    """Largest rectangle of ones: left, top, right, bottom in cells."""
    best, spot = 0, None
    high = np.zeros(mask.shape[1], int)
    for j, row in enumerate(mask):
        high = np.where(row, high+1, 0)
        stack = []
        for i, h in enumerate([*high.tolist(), 0]):
            start = i
            while stack and stack[-1][1] >= h:
                start, tall = stack.pop()
                if (a := tall*(i-start)) > best:
                    best, spot = a, (start, j+1-tall, i, j+1)
            stack.append((start, h))
    return spot


@lru_cache(None)
def streets():
    path = DATA/'koch/streets.json'
    if not path.exists():
        return np.empty((0, 2, 2))
    rows = json.loads(path.read_text())
    rows = rows['streets'] if isinstance(rows, dict) and 'streets' in rows else rows
    lines = []
    for r in rows if isinstance(rows, list) else rows.values():
        for line in r.get('lines') or [r.get('line') or r.get('points')]:
            line = np.array(line, float)
            lines += [(a, b) for a, b in zip(line, line[1:])]
    return np.array(lines)


def toward(x, y):
    """Direction and distance of the nearest street."""
    s = streets()
    if not len(s):
        return None, 1e9
    a, d = s[:, 0], s[:, 1]-s[:, 0]
    t = np.clip(((np.array([x, y])-a)*d).sum(1)/np.maximum((d*d).sum(1), 1e-6), 0, 1)
    gap = a+t[:, None]*d-(x, y)
    far = np.hypot(*gap.T)
    i = int(far.argmin())
    return gap[i], float(far[i])


def shaped(outline):
    """at, size, turn and wings of an outline that faces the nearest street."""
    turn, rows = blocks(outline)
    if not rows:
        return None
    main = rows[0]
    c, s = cos(turn), sin(turn)
    place = lambda u, v: (u*c-v*s, u*s+v*c)
    u, v = (main[0]+main[2])/2, (main[1]+main[3])/2
    x, y = map(float, place(u, v))
    way, far = toward(x, y)
    quarter = 0
    if way is not None and far < 90:
        # Quarter turn whose front, at -v, looks to the street.
        looks = [(-(way[0]*-sin(turn+q*pi/2)+way[1]*cos(turn+q*pi/2)), q) for q in range(4)]
        quarter = max(looks)[1]
    elif main[2]-main[0] > main[3]-main[1]:
        quarter = 1
    a = quarter*pi/2
    wide, deep = main[2]-main[0], main[3]-main[1]
    if quarter % 2:
        wide, deep = deep, wide
    wings = []
    for l, b, r, t in rows[1:]:
        p, q = (l+r)/2-u, (b+t)/2-v
        w, d = (r-l, t-b) if quarter % 2 == 0 else (t-b, r-l)
        wings.append([round(p*cos(a)+q*sin(a), 1), round(q*cos(a)-p*sin(a), 1), round(w, 1), round(d, 1)])
    return dict(at=[round(x, 1), round(y, 1)], size=[round(wide, 1), round(deep, 1)], turn=round(float(degrees(turn+a)) % 360, 1), wings=wings)


@lru_cache(None)
def fire():
    path = DATA/'later/fire.json'
    if not path.exists():
        return None
    ring = json.loads(path.read_text())['outline']
    return np.array(ring, 'f4').reshape(-1, 2)


def burnt(x, y):
    return fire() is not None and cv2.pointPolygonTest(fire(), (float(x), float(y)), False) > 0


@lru_cache(None)
def old():
    """Footprints of the 1878 model."""
    from seattle.maps.glover import standing
    from seattle.houses import corners
    rows = []
    for key, site in standing().items():
        for part in site['parts']:
            p = np.array(corners(part))
            rows.append(dict(n=len(rows), id=key, outline=p, low=p.min(0), high=p.max(0), area=area(p)))
    return rows


def same(a, rows, least=.45):
    """The lot of another map that is the same building."""
    best = (0, None)
    for b in near(rows, a['mid'], 25):
        p, q = shared(a['outline'], b['outline'])
        if min(p, q) > max(least, best[0]):
            best = min(p, q), b
    return best[1]


def chains():
    """Buildings through the three maps. Each is a dict from year to lot."""
    result = {}
    link = {}
    for year in (1893, 1888, 1884):
        for lot in maps(year):
            key = link.get((year, lot['n']))
            if key is None:
                key = (year, lot['n'])
                result[key] = {}
            result[key][year] = lot
            for older in (1888, 1884):
                if older < year and older not in result[key]:
                    if older == 1884 and year == 1893 and covered(1888, *lot['mid']):
                        continue  # It would be on the map of 1888.
                    # Nothing on the burnt ground outlived the fire.
                    twin = None if year == 1893 and burnt(*lot['mid']) else same(lot, maps(older))
                    if twin is not None and lot['kind'] != twin['kind']:
                        twin = None
                    if twin is not None and (older, twin['n']) not in link:
                        link[older, twin['n']] = key
                        break
    return list(result.values())


def life(chain, x, y):
    """Bounds from the maps that show a building and those that do not."""
    seen = sorted(MAPS[k] for k in chain)
    built, gone = [None, seen[0]], [seen[-1], None]
    for year, date in MAPS.items():
        if year not in chain and covered(year, x, y):
            if date < seen[0]:
                built[0] = date
            elif date > seen[-1] and gone[1] is None:
                gone[1] = date
    if built[0] is None:
        built[0] = 1878.42
    if burnt(x, y):
        if seen[0] < FIRE < seen[-1]:
            pass  # On a map before and after: the edge of the fire, or a twin on the same lot.
        elif seen[-1] < FIRE:
            gone = [FIRE, FIRE] if gone[1] is None or gone[1] > FIRE else gone
        else:
            built[0] = max(built[0], FIRE)
    return built, gone


def drafts():
    rows = []
    links = chains()
    with Pool() as pool:
        shapes = pool.map(shaped, [q[max(q)]['outline'] for q in links], 100)
    for chain, shape in zip(links, shapes):
        year = max(chain)
        lot = chain[year]
        if shape is None:
            continue
        x, y = shape['at']
        # Buildings of the 1878 model keep their model.
        twin = max(((min(shared(lot['outline'], b['outline'])), b['id']) for b in near(old(), lot['mid'], 25)), default=(0, None))
        built, gone = life(chain, x, y)
        if twin[0] > .45 and min(chain) == 1884:
            rows.append(dict(old=twin[1], years=sorted(chain), at=shape['at']))
            continue
        walls = WALLS[lot['kind']]
        size = lot['area']
        stable = any(q['stable'] for q in chain.values())
        kind = 'stable' if stable else 'block' if walls == 'brick' and size > 40 else 'shed' if size < 32 else 'dwelling' if size < 260 else 'tenement'
        flat = kind == 'block'
        storeys = 1 if size < 45 else 1.5 if size < 80 or stable else 2
        roof = 'flat' if flat else 'lean' if size < 16 else 'gable'
        row = dict(id=None, name='', kind=kind, at=shape['at'], size=shape['size'], turn=shape['turn'], storeys=storeys, roof=roof)
        if walls != 'frame':
            row['walls'] = walls
        if flat and len(lot['outline']) != 4:
            row['outline'] = fronted(np.array(solid(solid(lot['outline']).buffer(.7, join_style=2).buffer(-.7, join_style=2).simplify(.8)).exterior.coords)[:-1], shape['turn'])
        wings = [w+[storeys, 'flat' if flat else roof] for w in shape['wings']]
        a, spot = radians(shape['turn']), np.array(shape['at'])
        def local(p):
            q = (np.array(p.exterior.coords)[:-1]-spot)@np.array([[cos(a), -sin(a)], [sin(a), cos(a)]])
            low, high = q.min(0), q.max(0)
            return [round(float(v), 1) for v in [*(low+high)/2, *(high-low)]]
        wings += [local(p)+[1, 'flat' if flat else 'lean'] for p in lot['wings']]
        if wings:
            row['wings'] = wings
        if lot['porches']:
            row['porches'] = [local(p)+[1] for p in lot['porches']]
        row |= dict(built=built, gone=gone, trace=[year, lot['row']], evidence=dict(place='map', size='map', shape='guess'), maps=sorted(chain))
        if twin[1] and twin[0] > .2:
            row['was'] = [twin[1]]
        rows.append(row)
    return settled(rows)


def settled(rows):
    """Two maps that draw one place differently leave two buildings there in the same years.
    The older one makes way for the newer, and one that a longer life spans was the same."""
    made = [dict(n=i, row=r, outline=p, low=p.min(0), high=p.max(0), mid=(p.min(0)+p.max(0))/2, area=area(p)) for i, (r, p) in enumerate((r, rings(r)[0]) for r in rows if 'old' not in r)]
    dropped = set()
    for a in made:
        for b in near(made, a['mid'], 40):
            p, q = a['row'], b['row']
            if a['n'] >= b['n'] or {a['n'], b['n']} & dropped or max(shared(a['outline'], b['outline'])) < .25:
                continue
            if max(p['maps']) > max(q['maps']) or p['maps'] == q['maps'] and a['area'] > b['area']:
                a_, b_, p, q = b, a, q, p
            else:
                a_, b_ = a, b
            # p is the older now, or the smaller.
            if max(p['maps']) < min(q['maps']):
                last, first = MAPS[max(p['maps'])], MAPS[min(q['maps'])]
                q['built'][0] = max(q['built'][0], last)
                p['gone'][1] = min(p['gone'][1] or END, first)
            elif len(p['maps']) == 1 and max(shared(a_['outline'], b_['outline'])) > .4 or p['maps'] != q['maps']:
                dropped.add(a_['n'])
    gone = {id(made[n]['row']) for n in dropped}
    return [r for r in rows if id(r) not in gone]


def fronted(outline, turn):
    """A flat outline, counterclockwise, that begins with the edge that looks where turn says."""
    p = np.array(outline, float).reshape(-1, 2)
    if np.dot(p[:, 0], np.roll(p[:, 1], -1))-np.dot(p[:, 1], np.roll(p[:, 0], -1)) < 0:
        p = p[::-1]
    d = np.roll(p, -1, 0)-p
    a = radians(turn)
    # The front looks along (sin a, -cos a), the outside of an edge is on its right.
    i = int((d[:, 1]*sin(a)+d[:, 0]*cos(a)).argmax())
    return np.round(np.roll(p, -i, 0), 1).ravel().tolist()


def boxed(outline, turn):
    """at and size of an outline in the frame of turn."""
    p, a = np.array(outline, float).reshape(-1, 2), radians(turn)
    m = np.array([[cos(a), -sin(a)], [sin(a), cos(a)]])
    q = p@m
    low, high = q.min(0), q.max(0)
    return np.round(m@((low+high)/2), 1).tolist(), np.round(high-low, 1).tolist()


def districts():
    """Rings by name, from data/later/districts.json."""
    return json.loads((DATA/'later/districts.json').read_text())


def read(name):
    path = folder/f'{name}.json'
    return json.loads(path.read_text()) if path.exists() else []


def everything():
    rows = [r | {'district': p.stem} for p in sorted(folder.glob('*.json')) for r in json.loads(p.read_text())]
    # A modelled landmark takes the place of the records of its district.
    taken = {i: r['id'] for r in rows for i in r.get('replaces', [])}
    return [r | {'x': 'modelled as '+taken[r['id']]} if r['id'] in taken else r for r in rows]


def save(name, rows):
    folder.mkdir(parents=True, exist_ok=True)
    (folder/f'{name}.json').write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows)+'\n]\n')


def rings(row):
    """Outlines of a record in the scene: the main block, then its wings."""
    if 'outline' in row and 'size' not in row:
        return [np.array(row['outline'], float).reshape(-1, 2)]
    a = radians(row.get('turn', 0))
    (x, y), (w, d) = row['at'], row['size']
    result = []
    for u, v, w, d in [[0, 0, w, d], *[q[:4] for q in row.get('wings', [])]]:
        result.append(np.array([(x+p*cos(a)-q*sin(a), y+p*sin(a)+q*cos(a)) for p, q in
                                ((u-w/2, v-d/2), (u+w/2, v-d/2), (u+w/2, v+d/2), (u-w/2, v+d/2))]))
    if 'outline' in row:
        result[0] = np.array(row['outline'], float).reshape(-1, 2)
    return result


def squares(name):
    """Squares of a district in reading order, with the number of unread records in each."""
    count = defaultdict(lambda: [0, 0])
    for r in read(name):
        if r.get('x'):
            continue
        q = count[int(r['at'][0]//WIDE), int(r['at'][1]//HIGH)]
        q[0] += 1
        q[1] += not r.get('read')
    return [(i*WIDE, j*HIGH, (i+1)*WIDE, (j+1)*HIGH, *n) for (i, j), n in sorted(count.items(), key=lambda q: (-q[0][1], q[0][0]))]


def label(image, text, spot, colour, size=.42):
    spot = tuple(int(v) for v in spot)
    cv2.putText(image, text, spot, 0, size, (255, 255, 255), 3, cv2.LINE_AA)
    cv2.putText(image, text, spot, 0, size, colour, 1, cv2.LINE_AA)


def look(x0, y0, x1, y1, year=1893, wide=1500):
    """The map with our records on it, and below it the same ground on Koch's view."""
    pad = 12
    x0, y0, x1, y1 = x0-pad, y0-pad, x1+pad, y1+pad
    image, k = footprints.flat(year, x0, y0, x1, y1, wide)
    rows = [r for r in everything() if x0 < r['at'][0] < x1 and y0 < r['at'][1] < y1 and not r.get('x')]
    def ink(r):
        return (0, 120, 0) if r.get('read') else (200, 0, 160)
    for r in rows:
        if r.get('maps') and year not in r['maps'] and 'trace' in r:
            continue
        for i, p in enumerate(rings(r)):
            cv2.polylines(image, [((p-(x0, y1))*(k, -k)).round().astype('i4')], True, ink(r), 2 if not i else 1, cv2.LINE_AA)
        if 'size' in r:
            a = radians(r['turn'])
            p = np.array(r['at'])+np.array([sin(a), -cos(a)])*r['size'][1]/2
            cv2.circle(image, tuple(((p-(x0, y1))*(k, -k)).round().astype(int).tolist()), 3, (0, 0, 255), -1)
        label(image, r['id'][2:].lstrip('0') or '0', ((r['at'][0]-x0)*k-12, (y1-r['at'][1])*k+4), ink(r), .5)
    for s in old():
        if (s['high'] > (x0, y0)).all() and (s['low'] < (x1, y1)).all():
            cv2.polylines(image, [((s['outline']-(x0, y1))*(k, -k)).round().astype('i4')], True, (230, 120, 0), 1, cv2.LINE_AA)
            label(image, s['id'], ((s['low'][0]-x0)*k, (y1-s['low'][1])*k), (230, 120, 0), .36)
    for v in range(int(-(-x0//20)*20), int(x1), 20):
        label(image, str(v), ((v-x0)*k, 11), (0, 0, 0), .36)
    for v in range(int(-(-y0//20)*20), int(y1), 20):
        label(image, str(v), (1, (y1-v)*k), (0, 0, 0), .36)
    pictures = [image]
    try:
        from seattle.maps import koch
        tie = koch.tie()
        frame = np.array([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], float)
        p = tie.pixel(frame)
        l, t = np.floor(p.min(0)-(20, 70)).astype(int)
        r_, b = np.ceil(p.max(0)+(20, 20)).astype(int)
        l, t, r_, b = max(l, 0), max(t, 0), min(r_, koch.WIDE), min(b, koch.HIGH)
        if r_-l < 40 or b-t < 40:
            return pictures
        z = min(3.2, wide/(r_-l))
        view = cv2.resize(koch.scan(l, t, r_, b), None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC if z > 1 else cv2.INTER_AREA)
        for r in rows:
            q = tie.pixel(np.array([r['at']], float))[0]
            cv2.circle(view, tuple(((q-(l, t))*z).round().astype(int).tolist()), 2, ink(r), -1)
            label(view, r['id'][2:].lstrip('0') or '0', (q-(l, t))*z+(3, 3), ink(r), .36)
        step = 50 if r_-l < 900 else 100
        for v in range(-(-l//step)*step, r_, step):
            label(view, str(v), ((v-l)*z, 11), (0, 0, 0), .36)
        for v in range(-(-t//step)*step, b, step):
            label(view, str(v), (1, (v-t)*z), (0, 0, 0), .36)
        pictures.append(view)
    except (ImportError, AttributeError, ValueError, cv2.error):
        pass  # no tool, or ground that lies off the sheet of the view
    return pictures


SHORT = dict(s='storeys', k='kind', w='walls', r='roof', p='porch', t='turn', n='name')


def value(key, text):
    number = lambda t: float(t) if t and not float(t).is_integer() else int(float(t)) if t else None
    if key in ('at', 'size', 'koch', 'built', 'gone'):
        return [number(q) for q in text.split(',')]
    if key in ('storeys', 'turn', 'wall', 'rise', 'floor', 'start', 'end', 'legend', 'chimneys') and not text.startswith('['):
        return number(text)
    if key in ('basement', 'balcony', 'piles'):
        return text not in ('0', 'no', 'false')
    if key in ('shop', 'party', 'guessed', 'was') and not text.startswith('['):
        return text.split(',')
    if key == 'bays' and not text.startswith('['):
        return [[a, float(b), float(c)] for a, b, c in (q.split(':') for q in text.split(','))]
    if key == 'towers' and not text.startswith('['):
        return [dict(at=[float(u), float(v)], wide=float(w), sides=int(n), high=float(h), roof=r, rise=float(z)) for u, v, w, n, h, r, z in (q.split(':') for q in text.split(';'))]
    if key == 'stack' and not text.startswith('['):
        return [[*map(float, q.split(':')[:4]), q.split(':')[4]] for q in text.split(';')]
    return json.loads(text) if text[:1] in '[{' else text


def quarter(row, q):
    """Give a record the front q quarter turns further. The building itself stays as it is."""
    a = -q*pi/2
    if q % 2:
        row['size'] = row['size'][::-1]
    for part in ('wings', 'porches'):
        for w in row.get(part, []):
            u, v = w[:2]
            w[0], w[1] = round(u*cos(a)-v*sin(a), 1), round(u*sin(a)+v*cos(a), 1)
            if q % 2:
                w[2], w[3] = w[3], w[2]
                if part == 'wings' and len(w) > 6:
                    w[6] = 'across' if w[6] == 'in' else 'in'


def patch(name, lines):
    rows = read(name)
    index = {r['id']: r for r in rows}
    prefix = districts()[name]['prefix']
    top = max([int(r['id'][2:]) for r in rows], default=0)
    done = 0
    for n, line in enumerate(lines, 1):
        if not line.strip() or line.startswith('#'):
            continue
        key, *words = shlex.split(line)
        if key == 'new':
            top += 1
            row = dict(id=f'{prefix}{top:04d}', name='', kind='dwelling', at=None, size=None, turn=0, storeys=2, roof='gable', built=[None, KOCH], gone=[KOCH, None], evidence=dict(place='print', size='guess', shape='print'))
            rows.append(row)
            index[row['id']] = row
        else:
            key = key if key[:2].isalpha() else f'{prefix}{int(key):04d}'
            if key not in index:
                print(f'line {n}: no {key} in {name}')
                continue
            row = index[key]
        row['read'] = 1
        for word in words:
            k, _, text = word.partition('=')
            k = {'bay': 'bays', 'tower': 'towers', 'src': 'sources'}.get(k, SHORT.get(k, k))
            if k == 'ok':
                continue
            if k == 'koch' and text == 'no':
                row['koch'] = None
                if row['built'][1] is None or row['built'][1] > KOCH:
                    row['built'][0] = max(row['built'][0] or 0, KOCH)
                elif row['gone'][0] is not None and row['gone'][0] < KOCH and (row['gone'][1] is None or row['gone'][1] > KOCH):
                    row['gone'][1] = KOCH
                continue
            if k == 'sources':
                row.setdefault('sources', []).append(text)
                continue
            if k == 'x':
                row['x'] = text or 'no building'
                continue
            if k == 'into':
                target = index.get(text if text[:2].isalpha() else f'{prefix}{int(text):04d}')
                if target is None or 'size' not in target:
                    print(f'line {n}: cannot join {text}')
                    continue
                a, b = radians(target['turn']), radians(row['turn']-target['turn'])
                dx, dy = np.subtract(row['at'], target['at'])
                w, d = row['size'] if abs(cos(b)) > .7 else row['size'][::-1]
                target.setdefault('wings', []).append([round(dx*cos(a)+dy*sin(a), 1), round(dy*cos(a)-dx*sin(a), 1), w, d, row['storeys'], row['roof']]+([row['ridge']] if 'ridge' in row else []))
                row['x'] = 'part of '+target['id']
                continue
            if k == 'box':
                l, b, r, t = value('at', text)
                row['at'] = [round((l+r)/2, 1), round((b+t)/2, 1)]
                row['size'] = [round(q, 1) for q in ((r-l, t-b) if round(row['turn']/90) % 2 == 0 else (t-b, r-l))]
                row.pop('outline', None)
                row.pop('wings', None)
                row.pop('porches', None)
                row['turn'] = round(row['turn']/90)*90 % 360
                continue
            if k == 'join':
                others = [index.get(t if t[:2].isalpha() else f'{prefix}{int(t):04d}') for t in text.split(',')]
                if None in others:
                    print(f'line {n}: cannot join {text}')
                    continue
                whole = unary_union([solid(p).buffer(.9, join_style=2) for r in [row, *others] for p in rings(r)]).buffer(1.2, join_style=2).buffer(-2.1, join_style=2)
                if whole.geom_type != 'Polygon':
                    print(f'line {n}: the parts of {row["id"]} do not touch, the largest is kept')
                    whole = max(whole.geoms, key=lambda g: g.area)
                row['outline'] = fronted(np.array(Polygon(whole.exterior).simplify(1).exterior.coords)[:-1], row['turn'])
                row['at'], row['size'] = boxed(row['outline'], row['turn'])
                row.pop('wings', None)
                for r in others:
                    r['x'], r['read'] = 'part of '+row['id'], 1
                continue
            # The size of a new one is given for its turn, whatever the order of the two.
            if k == 'turn' and row.get('size') and (key != 'new' or any(w.startswith('box=') for w in words)):
                # 90 for a house at 88.4, or at 57 in a street that runs askew, only says which
                # side is the front: it keeps its angle.
                q = round((value(k, text)-row['turn'])/90) % 4
                if abs((value(k, text)-row['turn']-90*q+180) % 360-180) < (45 if value(k, text) % 90 == 0 and 'trace' in row else 20):
                    text = str(round((row['turn']+90*q) % 360, 1))
                    if q and 'outline' not in row:
                        quarter(row, q)
            row[k] = value(k, text)
            if k == 'outline':
                row['outline'] = fronted(row['outline'], row['turn'])
                row['at'], row['size'] = boxed(row['outline'], row['turn'])
            if k == 'turn' and 'outline' in row:
                row['outline'] = fronted(row['outline'], row['turn'])
                row['at'], row['size'] = boxed(row['outline'], row['turn'])
            if k == 'koch':
                if row['built'][1] is None or row['built'][1] > KOCH:
                    row['built'][1] = KOCH
                if row['gone'][0] is None or row['gone'][0] < KOCH:
                    row['gone'][0] = KOCH
                    if row['gone'][1] is not None and row['gone'][1] < KOCH:
                        print(f'line {n}: {row["id"]} was gone by {row["gone"][1]}, yet Koch draws it: the record is another building, use "new"')
                row['evidence']['shape'] = 'print'
        done += 1
    save(name, rows)
    print(done, 'changed.', sum(not r.get('read') for r in rows), 'of', len(rows), 'still unread')


def span(row):
    def best(pair, given, default):
        if given is not None:
            return given
        a, b = pair or [None, None]
        return (a+b)/2 if a is not None and b is not None else b if a is None and b is not None else a if a is not None else default
    return best(row.get('built'), row.get('start'), -1e9), 1e9 if (row.get('gone') or [0, None])[1] is None and row.get('end') is None else best(row['gone'], row.get('end'), 1e9)


def check(only=None):
    rows = [r for r in everything() if not r.get('x')]
    said = 0
    def say(r, text):
        nonlocal said
        if only in (None, r['district']):
            said += 1
            print(f"{r['district']} {r['id']} {r.get('name', '')}: {text}")
    ids = defaultdict(int)
    for r in rows:
        ids[r['id']] += 1
        if ids[r['id']] > 1:
            say(r, 'its id is used twice')
        if r['kind'] not in KINDS:
            say(r, f'unknown kind {r["kind"]}')
        for roof in [r.get('roof', 'gable'), *[w[5] for w in r.get('wings', []) if len(w) > 5]]:
            if roof not in ROOFS:
                say(r, f'unknown roof {roof}')
        if 'outline' not in r and not (r.get('at') and r.get('size')):
            say(r, 'has no place or size')
            continue
        if 'size' in r and not (1 < min(r['size']) and max(r['size']) < 260):
            say(r, f'size {r["size"]}')
        a, b = span(r)
        if a >= b:
            say(r, f'is gone before it is built: {r["built"]} {r["gone"]}')
        for pair in (r['built'], r['gone']):
            if len(pair) != 2 or None not in pair and pair[0] > pair[1]:
                say(r, f'bounds {pair}')
    made = [dict(n=i, r=r, id=r['id'], life=span(r), outline=p, low=p.min(0), high=p.max(0), mid=(p.min(0)+p.max(0))/2) for i, (r, p) in enumerate((r, p) for r in rows if r.get('outline') or r.get('at') and r.get('size') for p in rings(r))]
    seen = set()
    for a in made:
        if only not in (None, a['r']['district']):
            continue
        for b in near(made, a['mid'], 40):
            pair = tuple(sorted((a['id'], b['id'])))
            if a['id'] == b['id'] or pair in seen or min(a['life'][1], b['life'][1])-max(a['life'][0], b['life'][0]) < .05:
                continue
            both = max(shared(a['outline'], b['outline']))
            if both > .25:
                seen.add(pair)
                say(a['r'], f'covers {both:.0%} of or with {b["id"]} in the same years')
    print(len(rows), 'records,', said, 'remarks')
    return said


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or sys.exit(__doc__)
    if command == 'draft':
        rings_ = {k: np.array(v['ring'], 'f4') for k, v in districts().items()}
        found, twins = defaultdict(list), []
        for row in drafts():
            if 'old' in row:
                twins.append(row)
                continue
            home = next((k for k, p in rings_.items() if cv2.pointPolygonTest(p, tuple(map(float, row['at'])), False) >= 0), None)
            assert home, row['at']
            found[home].append(row)
        for name, rows in found.items():
            assert not any(r.get('read') for r in read(name)), f'{name} has been read. Drafting again would lose that.'
            rows.sort(key=lambda r: (-int(r['at'][1]//HIGH), int(r['at'][0]//WIDE), -r['at'][1]))
            for i, r in enumerate(rows, 1):
                r['id'] = f"{districts()[name]['prefix']}{i:04d}"
            save(name, rows)
        (DATA/'later/twins.json').write_text('[\n'+',\n'.join(json.dumps(t) for t in twins)+'\n]\n')
        print({k: len(v) for k, v in found.items()}, len(twins), 'of the 1878 model')
    elif command == 'look':
        numbers = [float(v) for v in rest]
        (BUILD/'compare').mkdir(parents=True, exist_ok=True)
        year = int(numbers[4]) if len(numbers) > 4 else 1893
        for part, picture in zip(('map', 'koch'), look(*numbers[:4], year)):
            path = BUILD/f'compare/{part}_{numbers[0]:.0f}_{numbers[1]:.0f}{"" if year == 1893 else "_"+str(year)}.jpg'
            cv2.imwrite(str(path), picture, [cv2.IMWRITE_JPEG_QUALITY, 88])
            print(path)
    elif command == 'squares':
        for q in squares(rest[0]):
            print('look', *q[:4], f'  {q[4]} records, {q[5]} unread')
    elif command == 'patch':
        patch(rest[0], Path(rest[1]).read_text().splitlines())
    elif command == 'list':
        box = list(map(float, rest[1:5])) or [-1e9, -1e9, 1e9, 1e9]
        for r in read(rest[0]):
            if box[0] <= r['at'][0] < box[2] and box[1] <= r['at'][1] < box[3] and not r.get('x'):
                print(r['id'], r['kind'], r.get('walls', ''), f"{r.get('storeys')}st", r.get('roof'), r['size'] if 'size' in r else 'outline', f"t{r.get('turn')}", len(r.get('wings', [])), 'wings', r['built'], r['gone'], r.get('maps', ''), r.get('was', ''), r.get('name', ''), 'READ' if r.get('read') else '')
    elif command == 'check':
        sys.exit(1 if check(*rest[:1]) else 0)
    elif command == 'status':
        for name in districts():
            rows = [r for r in read(name) if not r.get('x')]
            print(f'{name:22} {len(rows):5} records, {sum(bool(r.get("read")) for r in rows):5} read')
    else:
        sys.exit(__doc__)
