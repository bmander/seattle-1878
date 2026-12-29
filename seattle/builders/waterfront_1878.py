"""The look of single houses of 1878, as T, S, AS, AL, AT and AC show it.

A record in data/houses/ says it under "looks", beside its place and its size:

    "looks": {
      "boards": ["front", "right", "wing 1 front"],   walls of upright boards, unpainted. true: all of them
      "tone": [14, 24],       darkest and lightest board, 6 is black and 31 nearly white
      "wide": 0.35,           width of a board in metres
      "roof": [20, 30],       a roof in courses, with the same scale of tones. New shingles were pale.
      "roof wing 1": [..],    another for a wing
      "coat": {"back": 2},    one wall in a paint of its own, where the rest is bare or dark
      "eaves": 16,            the paint of eaves, corners and openings, in place of white
      "drop": ["porch"],      pieces of the plain house that the picture does not have
      "set": {"door": {"x": [1, 2]}},     fields of a piece to change
      "add": {"stovepipe": {"kind": "spar", "a": [2, 3, 4], "b": [2, 3, 6], "thick": 0.1}}
    }                         more pieces of kit.py or of this file

What "add" and "set" say of heights counts from the floor of the house. Lengths are
in the frame of its front, as in kit.py: x to the right, y into the house.
Boards and courses hang on the wall and the roof that houses.py makes, so they
follow a house that is fitted anew. They are one piece for each wall, and one
for each course, and say nothing of the single board.
"""
from copy import deepcopy
from math import ceil, hypot
from random import Random

from seattle.kit import kinds, more_kinds

PLANK = 48   # weathered wood with its grain, in the tone of each face
SLOPES = {      # the ends of the eave and of the ridge, from the left, on each slope of a roof
    'lean': [('left front', 'right front', 'right back', 'left back')],
    'gable': [('left eave front', 'left eave back', 'ridge back', 'ridge front'), ('right eave back', 'right eave front', 'ridge front', 'ridge back')],
    'hip': [('left eave front', 'right eave front', 'ridge front', 'ridge front'), ('right eave front', 'right eave back', 'ridge back', 'ridge front'),
            ('right eave back', 'left eave back', 'ridge back', 'ridge back'), ('left eave back', 'left eave front', 'ridge front', 'ridge back')],
    'hip across': [('left eave front', 'right eave front', 'ridge back', 'ridge front'), ('right eave front', 'right eave back', 'ridge back', 'ridge back'),
                   ('right eave back', 'left eave back', 'ridge front', 'ridge back'), ('left eave back', 'left eave front', 'ridge front', 'ridge front')]}
HEIGHTS = ('z', 'eave', 'ridge', 'top', 'foot', 'sill', 'front', 'back', 'base')


class Plain:
    """A piece that nobody picks in a photograph."""
    def points(self, p):
        return {}

    def edges(self, p):
        return []


class Boards(Plain):
    """Upright boards on a wall. Fields: x limits, foot, line (the top of the wall as
    points [x, z] from left to right), wide, tone, out."""
    def draw(self, f, p):
        (l, r), foot, line, y = p['x'], p['foot'], p['line'], -p.get('out', .05)
        lo, hi = p['tone']
        rand = Random(p.get('seed', 7))
        n = max(1, round((r-l)/p.get('wide', .35)))
        marks = sorted({round(l+(r-l)*i/n, 4) for i in range(n+1)} | {round(x, 4) for x, _ in line[1:-1]})

        def top(x):
            for (a, h), (b, k) in zip(line, line[1:]):
                if a <= x <= b:
                    return h+(k-h)*(x-a)/max(1e-9, b-a)
            return line[0][1] if x < line[0][0] else line[-1][1]
        f.start()
        long = max(z for _, z in line)-foot
        for a, b in zip(marks, marks[1:]):
            ink, s = round(lo+(hi-lo)*rand.random()**1.3), rand.random()*.5
            at = lambda x, z, u: (x, y, z, round(255*u), round(255*(s+.5*(z-foot)/long)), ink)
            f.face(p.get('paint', PLANK), at(a, foot, 0), at(b, foot, 1), at(b, top(b), 1), at(a, top(a), 0))


class Courses(Plain):
    """Shingles or boards in rows on a slope. Fields: slope (left and right end of the eave,
    right and left end of the ridge), high (of a row), tone, long (of a patch of one tone)."""
    def draw(self, f, p):
        a, b, c, d = p['slope']
        lo, hi = p['tone']
        rand = Random(p.get('seed', 7))
        steep = hypot(*(d[i]-a[i] for i in range(3)))
        n, m = max(2, round(steep/p.get('high', .42))), max(1, round(hypot(*(b[i]-a[i] for i in range(3)))/p.get('long', 1.6)))

        def at(s, t, lift):
            return [(a[i]+(b[i]-a[i])*s)*(1-t)+(d[i]+(c[i]-d[i])*s)*t for i in range(2)]+[(a[2]+(b[2]-a[2])*s)*(1-t)+(d[2]+(c[2]-d[2])*s)*t+lift]
        f.start()
        for j in range(n):
            row = rand.random()
            for i in range(m):
                ink = round(lo+(hi-lo)*(.45*row+.55*rand.random()))
                u, v = rand.randrange(60, 190), rand.randrange(0, 120)
                f.face(p.get('paint', PLANK), (*at(i/m, j/n, .075), u, v, ink), (*at((i+1)/m, j/n, .075), u, v+90, ink),
                       (*at((i+1)/m, (j+1)/n, .05), u+16, v+90, ink), (*at(i/m, (j+1)/n, .05), u+16, v, ink))


class Spar(Plain):
    """A round pole, a pile or a pipe. Fields: a and b (points), thick, thin (at b), paint."""
    def draw(self, f, p):
        f.start()
        f.line(p.get('paint', 39), p['a'], p['b'], p['thick']/2, p.get('thin', p['thick'])/2, p.get('sides', 6))


class Plank(Plain):
    """A squared timber or a board of any slope. Fields: a and b (middle of its ends), wide, high, paint."""
    def draw(self, f, p):
        a, b, w, h = p['a'], p['b'], p.get('wide', .2)/2, p.get('high', .1)
        n = hypot(b[0]-a[0], b[1]-a[1])
        u, v = (-(b[1]-a[1])/n*w, (b[0]-a[0])/n*w) if n > 1e-6 else (w, 0)
        low, up = [[(q[0]+s*u, q[1]+s*v, q[2]+g) for q, s in ((a, -1), (b, -1), (b, 1), (a, 1))] for g in (0, h)]
        f.start()
        for i in range(4):
            f.face(p.get('paint', 16), low[i-1], low[i], up[i], up[i-1])
        f.face(p.get('paint', 16), *up)
        f.face(p.get('paint', 16), *low[::-1])


class Sheet(Plain):
    """Any flat shape of three or four corners, seen from both sides. Fields: at, paint, tone."""
    def draw(self, f, p):
        f.start()
        f.face(p.get('paint', PLANK), *[(*q, *uv, p.get('tone', 22)) for q, uv in zip(p['at'], ((40, 0), (200, 0), (200, 255), (40, 255)))])


class Panel(Plain):
    """A pale or dark sheet of boards on a wall. Fields: x limits, z limits, tone, paint, out."""
    def draw(self, f, p):
        (l, r), (lo, hi), out = p['x'], p['z'], p.get('out', .06)
        f.start()
        f.b(p.get('paint', PLANK), (l+r)/2, .02-out, lo, r-l, .04+out, hi-lo, p.get('tone', 27))


class Skiff(Plain):
    """An open boat on land or on a deck. Fields: a (bow), b (stern), both at the keel, beam, high, paint."""
    def draw(self, f, p):
        a, b, wide, high = p['a'], p['b'], p.get('beam', 1.4), p.get('high', .5)
        n = hypot(b[0]-a[0], b[1]-a[1])
        u, v = -(b[1]-a[1])/n, (b[0]-a[0])/n

        def rib(k, side, up):
            w = wide/2*min(1, (k/.42)**.6)*(1-.22*max(0, k-.6)/.4)*(.55+.45*up)
            z = a[2]+(b[2]-a[2])*k+high*up*(1+.35*(2*k-1.1)**2)
            return a[0]+(b[0]-a[0])*k+u*w*side, a[1]+(b[1]-a[1])*k+v*w*side, z
        f.start()
        for i in range(8):
            k, m = i/8, (i+1)/8
            for s in (-1, 1):
                f.face(p.get('paint', 22), rib(k, s, 0), rib(m, s, 0), rib(m, s, 1), rib(k, s, 1))
                f.line(p.get('rim', 2), rib(k, s, 1), rib(m, s, 1), .04)
            f.face(16, rib(k, -1, .2), rib(k, 1, .2), rib(m, 1, .2), rib(m, -1, .2))
        f.face(p.get('paint', 22), rib(1, -1, 0), rib(1, 1, 0), rib(1, 1, 1), rib(1, -1, 1))


more_kinds(panel=Panel(), skiff=Skiff(), uprights=Boards(), courses=Courses(), spar=Spar(), plank=Plank(), sheet=Sheet())


def raised(piece, floor):
    """A piece of a record, whose heights count from the floor, at its elevation."""
    p = deepcopy(piece)
    for k in HEIGHTS:
        if isinstance(p.get(k), list):
            p[k] = [z+floor for z in p[k]]
        elif isinstance(p.get(k), (int, float)):
            p[k] += floor
    for k in ('a', 'b'):
        if isinstance(p.get(k), list) and len(p[k]) == 3:
            p[k][2] += floor
    for k in ('at', 'slope') if p['kind'] in ('sheet', 'courses') else ('line',) if p['kind'] == 'uprights' else ():
        if k in p:
            p[k] = [[*q[:-1], q[-1]+floor] for q in p[k]]
    return p


def walls(made, name, foot):
    """Side, frame, length and top of each wall of a block."""
    body, roof = made[name+'body'], made.get(name+'roof', {})
    (l, r), (a, b), (_, eave) = body['x'], body['y'], body['z']
    w, d = r-l, b-a
    flat = lambda n: [[0, eave], [n, eave]]
    line = dict(front=flat(w), right=flat(d), back=flat(w), left=flat(d))
    peak = lambda n: [[0, eave], [n/2, roof['ridge']-.06], [n, eave]]
    if roof.get('kind') == 'gable':
        for side, n in ((('right', d), ('left', d)) if 'on' in roof else (('front', w), ('back', w))):
            line[side] = peak(n)
    elif roof.get('kind') == 'lean':
        lo, hi = roof['front']-.05, roof['back']-.05
        line = dict(front=[[0, lo], [w, lo]], right=[[0, lo], [d, hi]], back=[[0, hi], [w, hi]], left=[[0, hi], [d, lo]])
    on = dict(front=[l, a, 0], right=[r, a, 90], back=[r, b, 180], left=[l, b, -90])
    return {side: (on[side], w if side in ('front', 'back') else d, line[side]) for side in on}


def dressed(row, made, floor):
    """The pieces of a house with what its record says of its looks."""
    q = row['looks']
    blocks = ['']+[f'wing {i+1} ' for i in range(len(row.get('wings', [])))]
    eaves = q.get('eaves', 16 if q.get('boards') else None)
    if eaves is not None:
        for name, p in made.items():
            if 'trim' in p:
                p['trim'] = eaves
    for name in q.get('drop', []):
        del made[name]
    for name, more in q.get('set', {}).items():
        made[name] |= raised({'kind': made[name]['kind']} | more, floor)
    seed = round(abs(row['at'][0]*7+row['at'][1]*13))
    for name in blocks:
        if name+'body' not in made:
            continue
        for side, (on, long, line) in walls(made, name, floor).items():
            if q.get('boards') is True or name+side in (q.get('boards') or []):
                made[f'{name}boards {side}'] = dict(kind='uprights', on=on, x=[0, long], foot=made[name+'body']['z'][0]-q.get('skirt', .12), line=line,
                                                    wide=q.get('wide', .35), tone=q.get('tone '+name.strip() if name else 'tone', q.get('tone', [13, 23])), seed=seed+len(made))
            elif name+side in q.get('coat', {}):
                made[f'{name}coat {side}'] = dict(kind='uprights', on=on, x=[0, long], foot=made[name+'body']['z'][0], line=line,
                                                  wide=long, tone=[26, 26], paint=q['coat'][name+side])
        roof = made.get(name+'roof', {})
        tone = q.get(('roof '+name).strip(), q.get('roof'))
        if tone and roof.get('kind') in SLOPES:
            p = kinds[roof['kind']].points(roof)
            slopes = SLOPES[roof['kind']]
            if roof['kind'] == 'hip' and p['ridge front'][0] != p['ridge back'][0]:
                slopes = SLOPES['hip across']
            for i, names in enumerate(slopes):
                made[f'{name}courses {i+1}'] = dict(kind='courses', on=roof.get('on', [0, 0, 0]), slope=[list(p[k]) for k in names], tone=tone, high=q.get('course', .42), seed=seed+i)
    for name, piece in q.get('add', {}).items():
        made[name] = raised(piece, floor)
    return made


# The four sheds that stand north of S1060 in the row below Front Street, in F and S.
# The register has them from peterson.py. Here is what the two pictures show of each.
# Fronts and sizes come from S with the front at the station of F, 2 to 5 m off the water's edge.
RIDGE = 2.4+1.496
SHORE = {
    'S478': dict(at=[-346.6, -383.727], size=[2.65, 3.8], floor=-54.45, wall=1.5, rise=1.002, piles=.35, looks=dict(
        boards=True, tone=[15, 29], drop=['door'], add={
            'gable': dict(kind='uprights', x=[0, 2.65], foot=1.5, line=[[0, 1.5], [1.32, 2.55], [2.65, 1.5]], tone=[14, 24]),
            'left slope': dict(kind='courses', slope=[[-.25, -.3, 1.38], [-.25, 4, 2.1], [1.32, 4, 3.3], [1.32, -.3, 2.6]], tone=[10, 18], high=2.4, long=.4),
            'right slope': dict(kind='courses', slope=[[2.9, 4, 2.1], [2.9, -.3, 1.38], [1.32, -.3, 2.6], [1.32, 4, 3.3]], tone=[22, 31], high=2.4, long=.4),
            'float': dict(kind='plank', a=[1.3, -.7, -.35], b=[1.3, 4.6, -.35], wide=4.4, high=.3, paint=16)})),
    'S479': dict(at=[-346.8, -390.431], size=[3.7, 5.65], floor=-53.45, wall=2.85, rise=2.099, piles=2, looks=dict(
        boards=True, tone=[12, 22], roof=[8, 13], eaves=22, drop=['door'], add={
            'loft': dict(kind='panel', x=[1.5, 2.45], z=[3.05, 4.4], tone=30),
            'patch': dict(kind='panel', x=[1.55, 2.3], z=[.5, 1.95], tone=26),
            'door': dict(kind='panel', x=[2.88, 3.62], z=[0, 1.58], tone=30),
            'low patch': dict(kind='panel', x=[.35, 1.0], z=[.55, 1.75], tone=24),
            'sill': dict(kind='plank', a=[-.6, -.55, -.06], b=[4.6, -.55, -.06], wide=.25, high=.16, paint=22),
            **{f'post {i}': dict(kind='spar', a=[x, -.5, -1.9], b=[x, -.5, .04], thick=.24) for i, x in enumerate((-.4, 1.1, 3.4), 1)}})),
    'S480': dict(at=[-343.6, -395.45], size=[3.5, 4.1], floor=-53.5, wall=2.4, rise=1.496, piles=1.6, ridge='across',
                 wings=[dict(at=[-1.3, -.5], size=[1.3, 2.6], roof='lean', wall=1.2, rise=1.5)], looks=dict(
        boards=True, tone=[12, 21], roof=[9, 14], eaves=22, drop=['door', 'wing 1 door'], set={'roof': dict(at=2.65, ends=1.1, lap=0.839)}, add={
            # Its near end is the point of the ridge that is measured in F.
            'ridge cap': dict(kind='gable', on=[3.5, 0, 90], x=[2.5, 2.8], y=[0, 3.5], at=2.65, eave=RIDGE-.06, ridge=RIDGE, over=0, lap=-2, ends=1.1, trim=22, gable=22),
            'dark 1': dict(kind='panel', x=[.3, .95], z=[.8, 1.85], paint=5, tone=12),
            'dark 2': dict(kind='panel', x=[1.35, 2.0], z=[.8, 1.85], paint=5, tone=12),
            'door': dict(kind='panel', x=[2.45, 3.35], z=[-.1, 2.0], tone=28),
            'cloth': dict(kind='sheet', at=[[.25, -.2, 2.42], [.9, -.2, 2.42], [.9, 1.3, 3.36], [.25, 1.3, 3.36]], tone=31),
            'rail': dict(kind='plank', a=[0, -.7, .85], b=[2.3, -.7, .85], wide=.08, high=.12, paint=22),
            'sill': dict(kind='plank', a=[-.6, -.7, -.12], b=[3.9, -.7, -.12], wide=.25, high=.16, paint=22),
            **{f'post {i}': dict(kind='spar', a=[x, -.7, -1.6], b=[x, -.7, h], thick=.16) for i, (x, h) in enumerate(((.05, 2.2), (1.15, 2.2), (2.3, .9)), 1)}})),
    'S481': dict(at=[-348.57, -400.964], size=[3.5, 4.15], floor=-54, wall=3.6, rise=1.653, piles=1.2,
                 wings=[dict(at=[3.5, 1.0], size=[1.4, 3.3], roof='lean', wall=2, rise=1.75)],
                 openings=[dict(side='front', at=1.76, wide=.7, sill=1.61, high=1.26)], looks=dict(
        boards=True, tone=[11, 23], roof=[8, 14], eaves=22, skirt=.2, drop=['door', 'wing 1 door'], add={
            'sill': dict(kind='plank', a=[-.1, -.35, -.26], b=[4, -.35, -.26], wide=.3, high=.24, paint=22)})),
}


def shed(n):
    """One of them as a building like those of houses.py."""
    from seattle.houses import house
    return house(f'S{n}', dict(name='Shed', about='', facing='west', storeys=1, evidence=dict(place='photograph', size='photograph', shape='photograph'),
                               front='shed', porch='none', paint=22, chimneys=0) | SHORE[f'S{n}'])


def lot(n):
    """Its place for the register: middle, depth, width and turn."""
    q = SHORE[f'S{n}']
    return [*q['at'], q['size'][1], q['size'][0], 0]


def lots(n):
    """Its place with its lean-to in it, as one lot. The lots of the row do not touch."""
    q = SHORE[f'S{n}']
    (x, y), (w, d) = q['at'], q['size']
    blocks = [((0, 0), (w, d))]+[(k['at'], k['size']) for k in q.get('wings', [])]
    west, east = min(b for (_, b), _ in blocks), max(b+l for (_, b), (_, l) in blocks)
    left, right = min(a for (a, _), _ in blocks), max(a+k for (a, _), (k, _) in blocks)
    return [[round(x-d/2+(west+east)/2, 3), round(y+w/2-(left+right)/2, 3), round(east-west, 3), round(right-left, 3), 0]]


def strand(t):
    """The beach under the row, south of the one of foreshore.py. S has it dry to about 2 m before the sheds."""
    vertices, indices, _ = t.bins['base']
    rows, lines = 13, ((-324, -53.0), (-332, -53.5), (-340, -53.95), (-347, -54.35), (-353, -54.66), (-360, -55.3))
    for j in range(rows):
        y = -387.4-j*2.3
        for i, (x, z) in enumerate(lines):
            v = len(vertices)
            vertices.append((round(x+.8*((j*7+i*3) % 5)/5, 2), round(y, 2), round(z+.05*((j*5+i*2) % 3), 3), 62, 120 if i < 4 else 60, 0, 26))
            if i and j:
                b = v-len(lines)
                # Order as in foreshore.py, where y grows from row to row. Here it falls.
                indices.extend((b-1, b, v, b-1, v, v-1))


def log_wall(t, y, length):
    """A stretch of the wall of logs below Front Street, by its middle and length. S and F show round logs of
    uneven length and tone, some peeled nearly white, and between them the dark ends of the ties. The course
    of a log, its length and its tone are not those of the picture one by one."""
    rand = Random(round(abs(y)*10))
    south, north = y-length/2, y+length/2
    at = lambda v, j: (-325.1, v, t.blend(-54.52, t.land(-325, v)-.14, j/15))
    for j in range(16):
        v = south-rand.uniform(0, 5)
        while v < north:
            w = v+rand.uniform(6, 14)
            a, b = max(south, v), min(north, w)
            if b-a > .6:
                t.chunk(-325, (a+b)/2, 1)
                r, out = rand.uniform(.17, .235), rand.uniform(-.09, .06)
                p, q = at(a+.04, j), at(b-.04, j)
                t.pole(rand.choice((39, 39, 39, 22, 22, 24, 16)), (p[0]+out, *p[1:]), (q[0]+out, *q[1:]), r, r*rand.uniform(.84, 1), 7)
            v = w
        # Ties run back into the bank and show their ends, on every third course at uneven steps.
        if j % 3 == 1:
            v = south+rand.uniform(.5, 3)
            while v < north-.3:
                x, _, z = at(v, j+.5)
                t.chunk(-325, v, 1)
                t.pole(rand.choice((5, 39, 39)), (x+.3, v, z), (x-rand.uniform(.24, .5), v+rand.uniform(-.06, .06), z), .17, .16, 7)
                v += rand.uniform(2.2, 4.6)


def landing(t):
    """The edge of the wharf before the boat shed and the white shed, and two sailing boats tied up there, in S."""
    from seattle.builders import foreshore
    x = -365.5
    t.chunk()
    t.box(24, x, -433, -53.95, .3, 26, .3)
    t.box(22, x-.02, -433, -53.63, .36, 26, .3)
    # Piles by their places in the picture, some past the edge of the deck.
    for y, top in ((-420.8, -53.9), (-422.85, -53.9), (-424.06, -53.9), (-425.3, -53.9), (-426.77, -53.9), (-427.3, -53.9), (-430, -53.2), (-433.3, -53.9), (-433.9, -53.9),
                   (-435.9, -53.9), (-441.3, -53.9), (-443, -53.9), (-444.66, -53.9)):
        t.chunk(x, y, 1)
        t.pole(39 if y < -427 else 22, (x-.05, y, -56.6), (x, y, top), .19, .17, 7)
    for y in (-431.4, -442.4):
        # Ladders down to the boats.
        t.chunk(x, y, 1)
        for s in (-.2, .2):
            t.pole(22, (x-.35, y+s, -55.6), (x-.2, y+s, -53.4), .04, .04, 4)
        for k in range(7):
            z = -55.3+k*.3
            t.pole(22, (x-.33+.02*k, y-.2, z), (x-.33+.02*k, y+.2, z), .025, .025, 4)
    for bow, stern, mast in (((-377.6, -428.9), (-372.6, -429.3), -47.9), ((-376.9, -432.2), (-373.8, -435.4), -47.4)):
        a, b, n = foreshore.hull(t, bow, stern, 1.75, .5, .25, paint=2)
        z = foreshore.WATER
        t.pole(22, (a+n*.18, b, z), (a+n*.18, b, mast), .06, .035, 6)
        # The sail is furled along the boom.
        t.pole(22, (a+n*.17, b, z+1.1), (a-n*.42, b, z+1.2), .045, .04, 5)
        t.pole(2, (a+n*.12, b, z+1.24), (a-n*.36, b, z+1.33), .11, .07, 6)
        for s in (-.8, .8):
            t.pole(5, (a+n*.18, b, mast+.4), (a+n*.05, b+s, z+.55), .012, .012, 4)
        t.rotate()
        t.chunk()


def shore(t, n):
    """Draw one of the four sheds, and with the first what lies before the row."""
    if n == 478:
        strand(t)
        landing(t)
    x, y, d, w, _ = lot(n)
    t.footprints.extend(lots(n))
    t.block(x, y, d, w)
    shed(n).draw(t)
