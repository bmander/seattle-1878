"""The look of single houses of 1878, as T, S, AS, AL, AT and AC show it.

A record in data/houses/ says it under "looks", beside its place and its size:

    "looks": {
      "boards": ["front", "right", "wing 1 front"],   walls of upright boards, unpainted. true: all of them
      "tone": [14, 24],       darkest and lightest board, 6 is black and 31 nearly white
      "wide": 0.35,           width of a board in metres
      "roof": [20, 30],       a roof in courses, with the same scale of tones. New shingles were pale.
      "roof wing 1": [..],    another for a wing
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

from seattle.kit import kinds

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
        (l, r), foot, line, y = p['x'], p['foot'], p['line'], -p.get('out', .025)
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
                f.face(p.get('paint', PLANK), (*at(i/m, j/n, .045), u, v, ink), (*at((i+1)/m, j/n, .045), u, v+90, ink),
                       (*at((i+1)/m, (j+1)/n, .02), u+16, v+90, ink), (*at(i/m, (j+1)/n, .02), u+16, v, ink))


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


kinds.update(boards=Boards(), courses=Courses(), spar=Spar(), plank=Plank(), sheet=Sheet())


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
    if p['kind'] == 'sheet':
        p['at'] = [[x, y, z+floor] for x, y, z in p['at']]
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
                made[f'{name}boards {side}'] = dict(kind='boards', on=on, x=[0, long], foot=made[name+'body']['z'][0]-q.get('skirt', .12), line=line,
                                                    wide=q.get('wide', .35), tone=q.get('tone '+name.strip() if name else 'tone', q.get('tone', [13, 23])), seed=seed+len(made))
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
