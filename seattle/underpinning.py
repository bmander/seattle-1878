"""How the houses of data/houses/ meet the ground they stand on.

A record gives a level floor. The town is all slopes, so this works out what
the ground does along each wall and adds what a builder would have:

- the floor of a house whose height is only an estimate comes out of the bank
- dwellings carry their boards down to the ground (S), sheds and barns stand on
  posts (V shows a house on Third on posts too, with steps to its porch)
- steps lead to a high door or porch, planks to a wagon door
- a wall dug into the bank has its windows and its door above the ground

None of it is measured. The place, the size and the roof stay as recorded.
"""
from functools import lru_cache
from math import ceil, cos, hypot, pi, sin

import numpy as np
from seattle.paths import DATA

STEP, RUN, LEAST = .19, .27, .3
OPEN = ('barn', 'shed', 'tank')


def spot(piece, frame, x, y):
    """World position of a place in the frame of a piece."""
    l, m, turn = piece.get('on', (0, 0, 0))
    k, n = cos(turn*pi/180), sin(turn*pi/180)
    p, q = l+x*k-y*n, m+x*n+y*k
    u, v, a = frame
    return u+p*cos(a)-q*sin(a), v+p*sin(a)+q*cos(a)


def bank(x, y):
    """The ground at a wall, for the generators older than houses.py."""
    from seattle.houses import under
    return under(x, y)


def daylight(x, y, sill, head):
    """The sill and head of a window that the bank would cover. The sill comes
    out of the ground, and where too little is left there is no window."""
    g = bank(x, y)
    if g is None or g < sill-.1:
        return sill, head
    return (g+.16, head) if head-g-.16 > .65 else None


def doorway(x, y, sill, high, most):
    """The sill and height of a door that the bank would cover. It opens on the
    ground, and stays below the eave."""
    g = bank(x, y)
    if g is None or g < sill+.12:
        return sill, high
    return g+.06, min(high, most-g-.06)


def outline(body, others=(), out=.35):
    """Places just outside the walls of a block, without those inside another."""
    (l, r), (a, b) = body['x'], body['y']
    n, m = [max(2, ceil((q-o)/1.2)) for o, q in ((l, r), (a, b))]
    ring = [(l+(r-l)*i/n, y) for i in range(n+1) for y in (a-out, b+out)]+[(x, a+(b-a)*j/m) for j in range(m+1) for x in (l-out, r+out)]
    return [(x, y) for x, y in ring if not any(o['x'][0] < x < o['x'][1] and o['y'][0] < y < o['y'][1] for o in others)]


def levels(body, frame, ground, others=()):
    found = [ground(*spot({}, frame, x, y)) for x, y in outline(body, others)]
    return [z for z in found if z is not None and np.isfinite(z)]


def bodies(made):
    return [(name, p) for name, p in made.items() if name.endswith('body')]


def lift(made, frame, ground):
    """How far a floor of unknown height has to rise to leave the bank."""
    walls = [p for _, p in bodies(made)]
    high = [max(z)-p['z'][0]+.1 for p in walls if (z := levels(p, frame, ground, [o for o in walls if o is not p]))]
    return min(1.4, max(high, default=0))


def street(made, frame, ground):
    """The floor of a shop: a step above its street, though the back then stands
    in the bank, up to 1.6 m of it."""
    body = made['body']
    front = [z for k in (0, .25, .5, .75, 1) if (z := ground(*spot({}, frame, body['x'][0]+k*(body['x'][1]-body['x'][0]), -.5))) is not None]
    bank = levels(body, frame, ground, [])
    return max(max(front)+.2, max(bank)-1.6)


@lru_cache(None)
def lots():
    """Every building, to keep steps out of the neighbours."""
    import json
    from seattle.houses import FACING_OF, records
    rows = [(s['id'], [*p[:4], (p[4] if len(p) > 4 else 0)]) for s in json.loads((DATA/'register.json').read_text()) for p in s.get('parts') or ()]
    for key, q in records().items():
        a = FACING_OF(q)
        rows.append((key, [*q['at'], *q['size'], a]))
        for w in q.get('wings', []):
            u, v = w['at'][0]+w['size'][0]/2-q['size'][0]/2, w['at'][1]+w['size'][1]/2-q['size'][1]/2
            rows.append((key, [q['at'][0]+u*cos(a)-v*sin(a), q['at'][1]+u*sin(a)+v*cos(a), *w['size'], a]))
    cells = {}
    for key, p in rows:
        r = hypot(p[2], p[3])/2+3
        for i in range(int((p[0]-r)//20), int((p[0]+r)//20)+1):
            for j in range(int((p[1]-r)//20), int((p[1]+r)//20)+1):
                cells.setdefault((i, j), []).append((key, p))
    return cells


def occupied(key, x, y, room=.4):
    """Is there another building, or another part of this one?"""
    for other, (a, b, w, d, t) in lots().get((int(x//20), int(y//20)), ()):
        u, v = (x-a)*cos(t)+(y-b)*sin(t), (y-b)*cos(t)-(x-a)*sin(t)
        edge = room if other != key else -.05
        if abs(u) < w/2+edge and abs(v) < d/2+edge:
            return True
    return False


def flight(on, x, y, top, frame, ground, free=lambda *_: True, most=22):
    """Steps from an edge down to the ground, or None if they would not fit."""
    base = {'on': on} if on else {}
    n, middle = 2, sum(x)/2
    for _ in range(6):
        g = ground(*spot(base, frame, middle, y-RUN*n-.1))
        if g is None:
            return None
        n = max(1, ceil((top-g)/STEP))
        if n > most:
            return None
    if not all(free(*spot(base, frame, u, y-RUN*n*k/4-.1)) for k in range(5) for u in x):
        return None
    if n == 1:
        return {}
    return dict(kind='stairs', x=list(x), y=y, z=[float(g), top], steps=n, run=RUN, **base)


def forward(row, made):
    """Bring a front door out of the wing that stands before it. Returns the y of
    the wall that then has the door."""
    door = made.get('door')
    if not door or row.get('front', 'house') != 'house' or row.get('porch') == 'full':
        return 0
    if not any(w in g.lower() for g in row.get('guessed', ()) for w in ('opening', 'front', 'door', 'window')):
        return 0
    at, x, name = 0, sum(door['x'])/2, None
    for n, body in sorted(bodies(made), key=lambda p: -p[1]['y'][0]):
        if n != 'body' and body['y'][0] < at-.3 and body['y'][1] > at-.3 and body['x'][0]-.1 < x < body['x'][1]+.1:
            at, name = body['y'][0], n
            wall = body
            x = min(max(x, body['x'][0]+.75), body['x'][1]-.75)
    if not name or wall['x'][1]-wall['x'][0] < 1.9 or wall['z'][1]-door['z'][0] < 2:
        return 0
    if 'deck' in made:
        made.pop('deck'), made.pop('porch')
    sash = made.get(name[:-4]+'front sash 1')
    if sash:
        # In the place of the window nearest to it.
        i = min(range(len(sash['at'])), key=lambda i: abs(sash['at'][i]-x))
        x = min(max(sash['at'][i], wall['x'][0]+.75), wall['x'][1]-.75)
        sash['heads'] = {j: None for j, u in enumerate(sash['at']) if j == i or abs(u-x) < 1.1}
    made['door'] = door | dict(on=[0, at, 0], x=[x-.5, x+.5], z=[door['z'][0], min(door['z'][1], wall['z'][1]-.14)])
    return at


def way_back(made, sill, frame, ground, free):
    """A house on piles whose front looks out over the water has a second door in
    the wall toward the shore, with a landing and steps down to the beach. Its
    floor is higher than the wharves, and nothing else leads up to it."""
    (l, r), (_, b) = made['body']['x'], made['body']['y']
    sash = made.get('back sash 1', {}).get('at', [])
    m = min(sash, key=lambda x: abs(x-(r-l)/2)) if sash else (r-l)/2
    on, edge = [r, b, 180], -1.6
    shore = lambda x, y: -54.8 if (z := ground(x, y)) is None else z
    steps = flight(on, [m-.65, m+.65], edge, sill-.02, frame, shore, free, 34)
    if not steps or steps['steps'] < 8 or ground(*spot(dict(on=on), frame, m, edge-RUN*steps['steps']-.1)) is None:
        return
    if sash:
        made['back sash 1'].setdefault('heads', {})[sash.index(m)] = None
    foot = min(shore(*spot(dict(on=on), frame, m, y)) for y in (edge, -.5))
    made['back door'] = dict(kind='opening', on=on, x=[m-.5, m+.5], z=[sill, sill+2.1], door=True)
    made['back landing'] = dict(kind='walls', on=on, x=[m-.75, m+.75], y=[edge, 0], z=[sill-.2, sill-.02], paint=16, trim=16, under='posts', foot=float(foot-.35))
    made['back stairs'] = steps
    if 'deck' in made:
        out = made['deck']
        out['under'], out['foot'] = 'posts', float(min(shore(*spot({}, frame, x, out['y'][0])) for x in out['x'])-.4)


def settle(key, row, made, frame, ground):
    """Fit the pieces of a house to its ground. Only drawing changes."""
    walls = bodies(made)
    front = row.get('front', 'house')
    free = lambda x, y: not occupied(key, x, y)
    for name, body in walls:
        found = levels(body, frame, ground, [p for _, p in walls if p is not body])
        if not found:
            continue
        low, floor = min(found), body['z'][0]
        body['foot'] = min(low, floor)-.4
        piles = made.get(name[:-4]+'piles')
        if piles:
            piles['foot'] = float(min(piles['foot'], max(low, -57)-.3))
        elif floor-low > .7:
            body['under'] = 'posts' if front in OPEN else 'boards'
        body['foot'] = float(body['foot'])
    eave = made['body']['z'][1]
    edge = -.5 if 'piles' in made else 0

    # The front door, with the porch before it.
    base = forward(row, made)
    if base:
        edge = base
    door, deck = made.get('door'), made.get('deck')
    if front == 'shop' and 'shops' in made:
        bays = made['shops']
        # A shop on a rising street: the door is where one can walk in, and the
        # sills of the other openings go up with the bank.
        middles = [(l+r)/2 for l, r in zip(bays['piers'], bays['piers'][1:])]
        banks = [ground(*spot({}, frame, x, -.6)) for x in middles]
        if all(z is not None for z in banks):
            low = bays['z'][0]
            if banks[bays['doors'][0]-1]-low > .3:
                bays['doors'] = [1+min(range(len(banks)), key=lambda i: abs(banks[i]-low))]
            ends = [z if (z := ground(*spot({}, frame, x, -.6))) is not None else -99 for x in bays['piers']]
            tops = [max(z) for z in zip(banks, ends, ends[1:])]
            lows = [float(z)+.15 if z+.05 > low+bays.get('sill', .5) else None for z in tops]
            if any(z is not None for i, z in enumerate(lows, 1) if i not in bays['doors']):
                bays['lows'] = lows
        k = bays['doors'][0]
        door = dict(x=bays['piers'][k-1:k+1], z=bays['z'])
        edge = min(edge, -.16)
    if door and front == 'shop' and 'steps' in row and ground(*spot({}, frame, sum(door['x'])/2, -.5)) is None:
        # Over the wharf there is no ground to fit. The boards lie on its deck.
        sill = door['z'][0]
        made['deck'] = dict(kind='walls', x=list(made['body']['x']), y=[-row['steps'], 0], z=[sill-.45, sill-.08], paint=16, trim=16, footing=False)
    if door and front not in OPEN:
        c, sill = sum(door['x'])/2, door['z'][0]
        here = ground(*spot({}, frame, c, base-.5))
        if here is not None:
            up = here-sill+.06
            if up > .2 and front != 'shop' and not base and sill+up+2.1 < eave:
                door['z'] = [sill+up, min(door['z'][1]+up, eave-.12)]
                sill += up
                if deck:
                    deck['z'] = [z+up for z in deck['z']]
                    porch = made['porch']
                    porch['foot'] += up
                    if porch['top'] < sill+2.1:
                        porch['top'] = max(porch['top'], min(eave-porch['rise']-.05, sill+2.4))
            if front == 'shop':
                porch = made.get('porch')
                out = porch['out'] if porch else 1.5
                boards = isinstance(row.get('steps'), (int, float))
                ahead = [z for x in made['body']['x']+[c] if (z := ground(*spot({}, frame, x, -out-.2))) is not None]
                if ahead and sill-min(ahead) > .35:
                    # A walk of planks before the shop, on posts where the ground falls.
                    deck = made['deck'] = dict(kind='walls', x=list(made['body']['x']), y=[-(row['steps'] if boards else out+.1), 0], z=[sill-.2, sill-.02], paint=16, trim=16)
            wide = 2.4 if front == 'shop' else 4.4 if front == 'church' else 1.3
            if front == 'church' and sill-here > .6:
                for i in (1, 2, 3):
                    made.pop(f'step {i}', None)
            if not deck and sill-here > (.35 if edge == base else 9):
                deck = made['landing'] = dict(kind='walls', x=[c-wide/2-.1, c+wide/2+.1], y=[base-1.15, base], z=[sill-.2, sill-.02], paint=16, trim=16)
            if deck:
                edge = deck['y'][0]
                found = [z for x, y in outline(deck, [p for _, p in walls], .1) if (z := ground(*spot({}, frame, x, y))) is not None]
                deck['foot'] = float(min(found, default=here)-.35)
                if sill-min(found, default=here) > .5:
                    deck['under'] = 'posts'
            before = ground(*spot({}, frame, c, edge-.4))
            if before is not None and sill-before > LEAST and not (front == 'shop' and boards):
                top = sill-.02
                l, r = deck['x'] if deck else (c-wide/2, c+wide/2)
                wide = min(wide, r-l)
                m = min(r-wide/2, max(l+wide/2, c))
                deep = min(1.1, base-edge)
                ways = [flight(None, [m-wide/2, m+wide/2], edge, top, frame, ground, free)]
                if deck and row.get('steps') != 'front' and not (ways[0] and ways[0]['steps'] < 9):
                    ways += [flight([r, base-deep, 90], [.05, deep], 0, top, frame, ground, free), flight([l, base, -90], [.05, deep], 0, top, frame, ground, free)]
                    if row.get('steps') in ('right', 'left'):
                        ways = [ways[-2 if row['steps'] == 'right' else -1]]
                ways = [w for w in ways if w is not None]
                if ways:
                    best = min(ways, key=lambda w: w.get('steps', 0))
                    if best:
                        made['stairs'] = best
                if deck and sill-min(ground(*spot({}, frame, x, edge-.2)) or sill for x in (l, r)) > 1.25:
                    # A rail round a high porch, open at the steps.
                    way, gap = made.get('stairs', {}).get('on'), [m-wide/2, m+wide/2]
                    runs = [[[l+.06, edge+.06], [r-.06, edge+.06]]] if way or 'stairs' not in made else [[[l+.06, edge+.06], [gap[0], edge+.06]], [[gap[1], edge+.06], [r-.06, edge+.06]]]
                    far = base-deep-.05
                    runs += [[[l+.06, edge+.06], [l+.06, far if way and way[2] < 0 else base-.05]], [[r-.06, edge+.06], [r-.06, far if way and way[2] > 0 else base-.05]]]
                    made['railing'] = dict(kind='railing', runs=[q for q in runs if hypot(q[0][0]-q[1][0], q[0][1]-q[1][1]) > .35], z=top)
    if door and front == 'house' and 'piles' in made and 'stairs' not in made and made['body']['z'][0] > -51 and (here is None or sill-here > 2.4):
        way_back(made, door['z'][0], frame, ground, free)
    porch = made.get('porch')
    if porch and not deck:
        from seattle.kit import kinds
        found = {i: ground(*spot({}, frame, *p)) for i, p in enumerate(kinds['awning'].posts(porch))}
        porch['feet'] = {i: float(z)-.1 for i, z in found.items() if z is not None and z < porch['foot']}

    # Wagon doors and the doors of sheds.
    for name in [n for n in made if n.endswith('door') and not made[n].get('door')]:
        door = made[name]
        body = made.get(name[:-4]+'body')
        if not body:
            continue
        (l, r), (a, b), wide = body['x'], body['y'], door['x'][1]-door['x'][0]
        at = lambda d, y=-.5: ground(*spot(d, frame, sum(d['x'])/2, y))
        here, floor = at(door), body['z'][0]
        if here is None:
            continue
        if here-floor > .3:
            # The bank covers this side. The door goes where the ground is nearest the floor.
            places = [door]+[dict(door, on=on, x=[span/2-w/2, span/2+w/2]) for on, span in (([r, a, 90], b-a), ([r, b, 180], r-l), ([l, b, -90], b-a))
                             for w in [min(wide, span*.6)]]
            open_ = [p for p in places if (g := at(p)) is not None and g-floor < .3 and free(*spot(p, frame, sum(p['x'])/2, -1))]
            if open_:
                door = made[name] = min(open_, key=lambda p: abs(at(p)-floor))
                here = at(door)
            else:
                door['z'] = [min(here+.05, body['z'][1]-1.5), max(door['z'][1], min(here+2.1, body['z'][1]-.1))]
                continue
        y = -.5 if 'piles' in made else 0
        drop = floor-(at(door, y-.4) or floor)
        if drop > .25:
            way = {k: door[k] for k in ('on',) if k in door}
            run = max(1.1, drop*2.4)
            for _ in range(4):
                g = at(door, y-run-.1)
                run = max(1.1, min(5.5, (floor-(floor-drop if g is None else g))*2.4))
            clear = all(free(*spot(door, frame, x, y-run*k/3-.1)) for x in door['x'] for k in range(4))
            if drop < 1.7 and clear and row.get('steps') != 'front':
                made[name[:-4]+'ramp'] = dict(kind='ramp', x=door['x'], y=y, z=[float(floor-drop if g is None else g), floor], run=run, **way)
            else:
                m = sum(door['x'])/2
                steps = flight(way.get('on'), [m-.6, m+.6], y, floor, frame, ground, free)
                if steps:
                    made[name[:-4]+'stairs'] = steps

    # A window ends below the roof, and none stands in a wagon door.
    for name, piece in made.items():
        if piece['kind'] != 'windows' or 'lantern' in name:
            continue
        # An opening of the record stands in the wall that it names.
        wall = row['openings'][int(name[8:])-1]['side'] if name.startswith('opening ') else name
        part = wall[:wall.index(' ', 5)+1] if wall.startswith('wing') else ''
        body, roof = made[part+'body'], made.get(part+'roof', {})
        across = row.get('ridge', 'in') == 'across' if not part else row['wings'][int(part.split()[1])-1].get('ridge', 'in') == 'across'
        w, d = [q[1]-q[0] for q in (body['x'], body['y'])]
        side = 'right' in wall or 'left' in wall or across and 'attic' in wall
        span, end = d if side else w, body['z'][1]
        gable = roof.get('kind') == 'gable' and (side == across) and not roof.get('hip')
        if front == 'shop' and 'front' in made and not part and 'front sash' in name:
            end, gable = made['front']['z'][1]-.35, False
        for i, x in enumerate(piece['at']):
            if piece.get('heads', {}).get(i, 0) is None:
                continue
            u = x-(body['x'][0] if not part and not piece.get('on') else 0 if piece.get('on') else body['x'][0])
            top = end-.22
            if gable:
                top += (roof['ridge']-end)*max(0, 1-(abs(u-span/2)+piece['wide']/2+.1)/(span/2))
            if piece['sill']+piece['high'] > top:
                piece.setdefault('heads', {})[i] = top if top-piece['sill'] > .75 else None
                if top-piece['sill'] <= .75 and name.endswith((' 2', ' 3')) and top-1.05 > piece['sill']+piece['high']-2.8:
                    # A low upper storey keeps its windows, set lower.
                    piece['heads'][i] = top
                    piece.setdefault('raised', {})[i] = max(top-1.4, piece['sill']+piece['high']-2.8)
        gate = made.get(part+'door')
        if gate and not gate.get('door') and gate.get('on', [0, 0, 0]) == piece.get('on', [0, 0, 0]):
            for i, x in enumerate(piece['at']):
                if gate['x'][0]-.5*piece['wide'] < x < gate['x'][1]+.5*piece['wide']:
                    piece.setdefault('heads', {})[i] = None

    # Windows that the bank would cover start higher, or are not there.
    for piece in made.values():
        if piece['kind'] != 'windows':
            continue
        for i, x in enumerate(piece['at']):
            g = max((z for dx in (-.4, 0, .4) if (z := ground(*spot(piece, frame, x+dx, piece.get('y', 0)-.35))) is not None), default=None)
            if g is None or g < piece['sill']-.12:
                continue
            head = piece.get('heads', {}).get(i, piece['sill']+piece['high'])
            if head is None:
                continue
            sill = float(g)+.16
            piece.setdefault('raised', {})[i] = sill if head-sill > .65 else None
    return made


def barriers(made):
    """What nobody walks through, in the frame of the front: x, y, width, depth.
    A deck two metres up leaves the ground under it open."""
    for name in ('deck', 'landing'):
        p = made.get(name)
        if p and p.get('under') == 'posts' and p['z'][0]-p['foot'] < 2.4:
            yield {}, sum(p['x'])/2, sum(p['y'])/2, p['x'][1]-p['x'][0], p['y'][1]-p['y'][0]
    for p in made.values():
        if p['kind'] == 'stairs' or p['kind'] == 'ramp' and p['z'][1]-p['z'][0] > .5:
            long = p['run']*p.get('steps', 1)
            yield p, sum(p['x'])/2, p['y']-long/2, p['x'][1]-p['x'][0], long
