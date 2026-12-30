"""Trees where the photographs of the hillside show them, and nowhere else.

F (June 1878), S and AY (summer of 1878) look up the slope from the wharves,
V and W (1877-79) look south from Denny Hill. trees.json outlines the dark masses of
foliage in them. A planted tree that would stand before a wall, a roof or the
sky in any of these pictures is lowered, or left out. So is one whose crown
would grow into a house, see clear().

    python3 -m seattle.trees     trace every planted tree and refresh trees.json

Run it after town.py when houses or plants have moved, then run town.py again.
"""
from functools import lru_cache
from math import cos, floor, hypot, pi, sin
import json
from seattle.paths import BUILD, DATA, PUBLIC

path = DATA/'trees.json'
planted = []


@lru_cache(1)
def cuts():
    rows = json.loads(path.read_text())['cuts'] if path.exists() else []
    return {(x, y): scale for x, y, scale in rows}


@lru_cache(1)
def lots():
    """Every footprint of the model by the 40 m squares around it."""
    from seattle.maps.glover import standing
    cells = {}
    for site in standing().values():
        for x, y, w, d, *turn in site['parts']:
            reach = hypot(w, d)/2+12
            row = x, y, w/2, d/2, cos(turn[0]) if turn else 1, sin(turn[0]) if turn else 0
            for i in range(floor((x-reach)/40), floor((x+reach)/40)+1):
                for j in range(floor((y-reach)/40), floor((y+reach)/40)+1):
                    cells.setdefault((i, j), []).append(row)
    return cells


def room(x, y):
    """Metres from a trunk to the nearest wall, at most 12. 0 inside a house."""
    best = 12
    for a, b, w, d, c, s in lots().get((floor(x/40), floor(y/40)), ()):
        u, v = c*(x-a)+s*(y-b), c*(y-b)-s*(x-a)
        best = min(best, hypot(max(0, abs(u)-w), max(0, abs(v)-d)))
    return best


@lru_cache(1)
def tracks():
    """The wagon roads by the 40 m squares around them: two ends and half the width."""
    from seattle.maps import glover
    streets = json.loads((PUBLIC/'survey/streets.json').read_text())['roads']
    lines = [(p, q, r['width']/2) for r in glover.outskirts()['roads'] for p, q in zip(r['points'], r['points'][1:])]
    lines += [(p, q, 4) for r in streets for p, q in zip(r.get('axis') or r['points'], (r.get('axis') or r['points'])[1:])]
    cells = {}
    for (a, b), (c, d), w in lines:
        for i in range(floor((min(a, c)-9)/40), floor((max(a, c)+9)/40)+1):
            for j in range(floor((min(b, d)-9)/40), floor((max(b, d)+9)/40)+1):
                cells.setdefault((i, j), []).append((a, b, c-a, d-b, w))
    return cells


def travelled(x, y, room=.4):
    """Is this in the way of a wagon? room is what it keeps beside a street, which counts as 8 m wide,
    or beside a wagon road. Whatever is strewn by chance asks this first.
    tracks() looks 9 m around, so room is 5 at the most."""
    for a, b, u, v, w in tracks().get((floor(x/40), floor(y/40)), ()):
        t = min(1, max(0, ((x-a)*u+(y-b)*v)/(u*u+v*v or 1)))
        if hypot(x-a-t*u, y-b-t*v) < w+room:
            return True
    return False


def clear(x, y, h, wide):
    """The height at which a crown stays out of every house. It narrows with the
    tree. A tree that would keep less than a quarter of its height is left out."""
    if not h:
        return 0
    k = max(0, room(x, y)-.1)/wide
    return h if k >= 1 else h*k if k > .25 else 0


# The calendars of src/season.js, in its order.
KINDS = 'maple', 'fruit', 'alder', 'brush'


def sort(x, y, h):
    """What a hand-planted hardwood is, by its height. The pictures do not tell."""
    return 'brush' if h < 2.7 else 'fruit' if h < 7.5 else 'alder' if (x*.37+y*.11) % 1 < .4 else 'maple'


def own(x, y, steps):
    """The time that a plant keeps among those of its kind, in steps."""
    return int(abs(x*3.71+y*1.93) % 1*steps)


def look(crown, kind, x, y, many=False):
    """The ao of a card of leaves: one of the eight crowns of the atlas, its calendar and its
    own time. many is for trees of a hundred small cards, most of which go in winter."""
    return crown % 8+8*KINDS.index(kind)+32*own(x, y, 4)+128*many


def leaf(kind, x, y, rank):
    """The same for a leaf without the atlas, as the leaf of face(). rank from 0 to 1 says
    which leaves come first and fall last. The kind 'grass' is dry in summer, and 'twig'
    shows when a maple is bare. See inLeaf() in src/season.js."""
    code = {'grass': 5, 'twig': 6}.get(kind) or 1+KINDS.index(kind)
    return code+16*own(x, y, 16), int(rank % 1*255)


def blade(t, m, x, y, z, tip):
    """One blade of long grass, from its foot at z to its tip. m is one of the inks 37 to 40. The mark
    of the grass gives it the colour and the light of the ground it grows from, see src/shaders.js.
    Its breadth, turn and shade are guesses."""
    turn = own(x, y, 12)*pi/12
    a, b = .024*cos(turn), .024*sin(turn)
    t.face(m, (x-a, y-b, z), (x+a, y+b, z), tip, ao=19+own(y, x, 13), leaf=leaf('grass', x, y, 0))


def fit(x, y, h, wide, foot):
    """The height that a tree may have here, 0 for none. wide is half the crown's width."""
    planted.append([round(float(v), 2) for v in (x, y, h, wide, foot)])
    return 0 if travelled(x, y) else clear(x, y, h*cuts().get((round(float(x), 1), round(float(y), 1)), 1), wide)


def campus():
    """The trees kept from the older model of the campus: x, y, height, half width, foot."""
    import gzip
    raw = gzip.decompress((PUBLIC/'grounds.bin').read_bytes())
    trees = json.loads(raw[:raw.index(b'\n')])['trees']
    size = lambda k: (20, 3.2) if k == 'Evergreen' or k.startswith('Fir') else (10, 3.1)
    return [[x, y, size(k)[0]*s, size(k)[1]*s, z] for k, x, y, z, s, *_ in trees if k not in ('Brush', 'Fir skyline')]


def study():
    import numpy as np
    from seattle import sightlines
    from seattle.cameras import Camera
    book = json.loads(path.read_text())
    town = sightlines.town(1)
    # The ground and the houses without anything that grows.
    bare = ~np.isin(town.ink, [37, 38, 39, 40, 52, 53])
    model = sightlines.Model(town.triangles[bare], town.ink[bare])
    rows = json.loads((BUILD/'planted.json').read_text())+campus()
    masks = {}
    for letter, boxes in book['masses'].items():
        w, h = Camera(letter).size
        mask = np.zeros((int(h), int(w)), bool)
        for a, b, c, d in boxes:
            mask[max(0, b):d, max(0, a):c] = True
        masks[letter] = Camera(letter), mask, model.view(letter).depth
    result, dropped = [], 0
    for x, y, h, wide, z in {tuple(r[:2]): r for r in rows}.values():
        best = 1
        for scale in (1, .8, .6, .45, .3, 0):
            best = scale
            if not scale:
                break
            fine = True
            for camera, mask, depth in masks.values():
                way = np.array([x, y])-camera.position[:2]
                across = np.array([-way[1], way[0]])/np.hypot(*way)
                a, b = np.meshgrid(np.linspace(-.8, .8, 7), np.linspace(.2, .97, 12))
                a = a*(1-.75*b)*wide*scale if h > 9 else a*np.sqrt(np.maximum(0, 1-(2*b-1.1)**2))*wide*scale
                points = np.stack([x+a*across[0], y+a*across[1], z+b*h*scale], -1).reshape(-1, 3)
                uv = camera.project(points)
                ok = np.isfinite(uv).all(1)
                ok[ok] &= (uv[ok] >= 0).all(1) & (uv[ok, 0] < mask.shape[1]-1) & (uv[ok, 1] < mask.shape[0]-1)
                if ok.sum() < 20:
                    continue
                i, j = uv[ok].astype(int)[:, ::-1].T
                scan = depth.shape[0]/mask.shape[0]
                near = depth[(i*scan).astype(int), (j*scan).astype(int)] > np.linalg.norm(points[ok]-camera.position, axis=1)-1
                if near.sum() >= 6 and mask[i, j][near].mean() < .62:
                    fine = False
            if fine:
                break
        if best < 1:
            result.append([round(x, 1), round(y, 1), best])
            dropped += best == 0
    rows_of = lambda q: ',\n  '.join(map(json.dumps, q))
    masses = ',\n  '.join(f'"{k}": {json.dumps(v)}' for k, v in book['masses'].items())
    path.write_text(f'{{\n "about": {json.dumps(book["about"])},\n "masses": {{\n  {masses}\n }},\n'
                    f' "cuts": [\n  {rows_of(sorted(result))}\n ]\n}}\n')
    print(len(rows), 'trees,', len(result)-dropped, 'lowered,', dropped, 'left out')


if __name__ == '__main__':
    study()
