"""The bill of lumber for a house, worked out from its frame.

    python3 -m seattle.orders          write data/orders/miller.json
    python3 -m seattle.orders check    the bill in words, and whether the file is up to date

The frame comes first: every stick of the house with the place where it goes. The bill
follows from it, by cutting the sticks from the lengths that the mill can saw. So each
piece on the pile knows what it is for, and none is counted that has no place.

Only HOUSE is known, from the Daily Intelligencer of June 4, 1878. The rest is a stud
frame after the common practice of the time, and nobody has seen this house.

The building order follows too: which stick goes up after which, and in between the work of
others, such as shingles, bricks, windows and doors.

Feet everywhere. u runs from the front gable to the back, v across from the left wall to
the right as one looks from the street, z up from the top of the foundation.
"""
from collections import Counter, defaultdict
from math import ceil, hypot
import json
import sys

from seattle.paths import DATA

OUT = DATA/'orders/miller.json'
IN = 1/12
HOUSE = {'long': 30, 'wide': 24, 'ell': 13}

# --- Supposed ---
ELL = 4, 20                      # the ell stands behind the house, from v to v, one storey high
PITCH = 8/12                     # rise of all roofs
EAVE = 1                         # how far they reach out
STUDS, RAFTERS = 16*IN, 2        # from middle to middle
SILL = 8*IN                      # height of the sills, on which joists and studs stand
FLOOR = SILL+8*IN+1*IN           # what one walks on
RIBBON = FLOOR+9                 # the joists of the second floor lie on it
UPPER = RIBBON+8*IN+1*IN
PLATE = SILL+18+4*IN             # top of the plates, over studs of 18 feet
ELL_PLATE = SILL+9.5+4*IN
SPARE = .05                      # boards that split, or are cut wrong

# What the parts are called, when they go up, their thickness and width in inches, the way
# their width runs (n: square to the slope of the roof) and whether they went through the planer.
PARTS = {
    'sill': ('sills', 6, 8, 'z', False),
    'girder': ('sills', 6, 8, 'z', False),
    'joist': ('joists', 2, 8, 'z', False),
    'corner post': ('studs', 4, 4, 'u', False),
    'stud': ('studs', 2, 4, 'wall', False),
    'plate': ('studs', 2, 4, 'wall', False),
    'header': ('studs', 2, 4, 'z', False),
    'ribbon': ('studs', 1, 6, 'z', False),
    'ceiling joist': ('rafters', 2, 6, 'z', False),
    'rafter': ('rafters', 2, 6, 'n', False),
    'ell rafter': ('rafters', 2, 4, 'n', False),
    'ridge board': ('rafters', 1, 8, 'z', False),
    'wall board': ('boards', 1, 12, 'z', False),
    'roof board': ('boards', 1, 6, 'slope', False),
    'floor board': ('finish', 1, 6, 'flat', True),
    'siding': ('finish', 1, 6, 'z', True),
    'eave board': ('finish', 1, 6, 'z', True),
    'corner board': ('finish', 1, 4, 'wall', True),
    'casing': ('finish', 1, 4, 'wall', True),
}
# The house goes up in these stages. The steps above only sort the bill.
STAGES = ['sills', 'lower joists', 'outer walls', 'lower rooms', 'upper joists', 'upper rooms', 'ceiling joists', 'rafters', 'chimney',
          'roof boards', 'shingles', 'wall boards', 'trim', 'siding', 'floors', 'windows and doors']
SHINGLE = 5*IN                   # what the weather sees of one
CHIMNEY = 9.083, 13.2            # between two joists and two rafters
# Which lot on Fourth Street was Miller's is not known. This one is free in 1878 and has a
# house of about this size on the Sanborn maps from 1884 on. Miller's stands three metres
# nearer to the street than that one, clear of the house behind it.
SITE = {'record': 'FH0012', 'at': [-30.5, -279.7], 'turn': 3.1124}
STEPS = ['sills', 'joists', 'studs', 'rafters', 'boards', 'finish']
# The lengths in which each section is bought. Few lengths make a short bill.
STOCK = {
    (6, 8, False): (14, 16, 24), (4, 4, False): (10, 18), (2, 8, False): (12, 14), (2, 6, False): (12, 16),
    (2, 4, False): (10, 12, 18), (1, 12, False): (16,), (1, 8, False): (16,), (1, 6, False): (16,),
    (1, 6, True): (16,), (1, 4, True): (12, 20),
}
LONGEST = 16                     # of a course of boards before the next one butts against it
SAW = .25*IN                     # what the carpenter's saw takes between two sticks of one piece


class Frame:
    def __init__(self):
        self.sticks = []
        self.across = []         # the axis along which the width runs, where the part does not tell
        self.stage = []          # the stage in which each goes up
        self.now = 'sills'
        self.openings = [] # width, height, and whether it is in an outer wall
        self.shingles = []       # by courses: from u to u, then v and z of the lower and the upper edge
        self.fittings = []       # what goes into them: middle of the foot, the axis of the wall, the weather side, width, height

    def add(self, part, a, b, across=None):
        assert part in PARTS and hypot(*(q-p for p, q in zip(a, b))) > .1, (part, a, b)
        self.sticks.append((part, tuple(round(v, 3) for v in a), tuple(round(v, 3) for v in b)))
        self.across.append(across)
        self.stage.append(self.now)

    def run(self, part, a, b, across=None):
        """A course from a to b, in lengths that butt."""
        long = hypot(*(q-p for p, q in zip(a, b)))
        at = 0
        while at < long-.1:
            to = long if long-at <= LONGEST+1e-6 else at+LONGEST
            self.add(part, *([p+(q-p)*t/long for p, q in zip(a, b)] for t in (at, to)), across)
            at = to


def spread(a, b, by):
    """Places from a to b, at most `by` apart as measured from a, with one at each end."""
    n = int((b-a)/by-1e-6)
    return [a+i*by for i in range(n+1)]+[b]


def between(a, b, holes):
    """What is left of a stretch from a to b without the holes."""
    for lo, hi in sorted(holes):
        if lo > a+.05:
            yield a, min(lo, b)
        a = max(a, hi)
    if b > a+.05:
        yield a, b


class Wall:
    """An upright wall along u or v. `out` points to the weather, 0 for a partition. Openings
    are (from, width, bottom, height)."""
    def __init__(self, frame, along, at, ends, low, high, out=0, openings=()):
        self.f, self.along, self.at, self.ends, self.low, self.high, self.out = frame, along, at, ends, low, high, out
        self.holes = openings
        frame.openings += [(w, h, bool(out)) for _, w, _, h in openings]
        frame.fittings += [['door' if h == 7 else 'window', *(round(q, 3) for q in self.point(s+w/2, z)), 'uv'.index(along), out, w, h] for s, w, z, h in openings]

    def point(self, s, z, off=0):
        c = self.at+off*self.out
        return (s, c, z) if self.along == 'u' else (c, s, z)

    def across(self, part, level):
        """Studs and plates lie across the wall, casings flat on it."""
        mine = 'uv'.index(self.along)
        return 1-mine if part in ('stud', 'plate') else None if part != 'casing' else 2 if level else mine

    def stick(self, part, s0, z0, s1, z1, off=0):
        self.f.add(part, self.point(s0, z0, off), self.point(s1, z1, off), self.across(part, z0 == z1))

    def studs(self, corners=False):
        """Studs and plates. The wall ends at self.high with its plates. Between corner
        posts it has no end studs of its own."""
        (a, b), foot, head = self.ends, self.low+(0 if self.out else 2*IN), self.high-(4 if self.out else 2)*IN
        places = spread(a+1*IN, b-1*IN, STUDS)
        if corners:
            places = [s for s in places if a+3*IN < s < b-3*IN]
        jambs = [s for s0, w, *_ in self.holes for s in (s0-1*IN, s0+w+1*IN)]
        if not self.out:
            for lo, hi in between(a, b, [(s, s+w) for s, w, z, _ in self.holes if z < self.low+.2]):
                self.f.run('plate', self.point(lo, self.low+1*IN), self.point(hi, self.low+1*IN), self.across('plate', True))
        short = []  # over the openings, on the headers
        for s in sorted([s for s in places if all(abs(s-j) > 2.5*IN for j in jambs)]+jambs):
            holes = [(z-2*IN if z > self.low+1.2 else 0, z+h+4*IN) for s0, w, z, h in self.holes if s0 < s < s0+w]
            for lo, hi in between(foot, head, holes):
                if hi-lo > .3 and lo > foot:
                    short.append((s, lo, hi))
                elif hi-lo > .3:
                    self.stick('stud', s, lo, s, hi)
        for s0, w, z, h in self.holes:
            for off in (-1, 1):
                self.stick('header', s0, z+h+2*IN, s0+w, z+h+2*IN, off*IN)
            if z > self.low+1.2:
                self.stick('plate', s0, z-1*IN, s0+w, z-1*IN)
        for s, lo, hi in short:
            self.stick('stud', s, lo, s, hi)
        for z in ((self.high-1*IN, self.high-3*IN) if self.out else (self.high-1*IN,)):
            self.f.run('plate', self.point(a, z), self.point(b, z), self.across('plate', True))

    def cover(self, part, show, off, peak=None):
        """Courses of boards from the bottom up, around the openings. With a peak the wall
        goes on as a gable under a roof that falls from there to both ends."""
        (a, b), z, middle = self.ends, 0, sum(self.ends)/2
        top = self.high if peak is None else peak
        while z < top-.1:
            half = (b-a)/2 if z < self.high else (top-z)/PITCH
            holes = [(s-1*IN, s+w+1*IN) for s, w, lo, h in self.holes if z+show > lo+.05 and z < lo+h-.05]
            for lo, hi in between(max(a, middle-half), min(b, middle+half), holes):
                if hi-lo > .3:
                    self.f.run(part, self.point(lo, z+show/2, off), self.point(hi, z+show/2, off))
            z += show

    def casings(self, off):
        for s, w, z, h in self.holes:
            for e in (s-2*IN, s+w+2*IN):
                self.stick('casing', e, z, e, z+h, off)
            self.stick('casing', s-4*IN, z+h+2*IN, s+w+4*IN, z+h+2*IN, off)


def roof(f, u0, u1, v0, v1, plate, rafter, gables):
    """Rafters, ridge and the open boards that carry the shingles. The roof reaches over the
    end walls that are named in gables, 0 for u0 and 1 for u1."""
    mid, run, rise = (v0+v1)/2, (v1-v0)/2, (v1-v0)/2*PITCH
    a, b = u0-EAVE*(0 in gables), u1+EAVE*(1 in gables)
    up = 3*IN                    # the middle of a rafter over the edge of the plate
    slope = hypot(1, PITCH)
    for u in spread(u0+1*IN, u1-1*IN, RAFTERS):
        for e in (-1, 1):
            f.add(rafter, (u, mid+e*(run+EAVE), plate+up-EAVE*PITCH), (u, mid+e*.5*IN, plate+up+rise))
    f.run('ridge board', (a, mid, plate+up+rise), (b, mid, plate+up+rise))
    # Boards of six inches with two between them.
    f.now = 'roof boards'
    n = int((run+EAVE)*slope/(8*IN))
    for i in range(n):
        d = (i*8+3)*IN/slope
        for e in (-1, 1):
            z = plate+up-EAVE*PITCH+d*PITCH+3.5*IN
            f.run('roof board', (a, mid+e*(run+EAVE-d), z), (b, mid+e*(run+EAVE-d), z))
    f.now = 'trim'
    for e in (-1, 1):
        edge = mid+e*(run+EAVE+1*IN)
        f.run('eave board', (a, edge, plate+up-EAVE*PITCH), (b, edge, plate+up-EAVE*PITCH))
        for g in gables:
            u = (a, b)[g]
            f.add('eave board', (u, edge, plate+up-EAVE*PITCH), (u, mid, plate+up+rise))
    f.now = 'rafters'
    # Shingles from the eaves up. The lower roof begins at the wall behind it.
    from_u, rows = (a if 0 in gables else u0+4*IN), ceil((run+EAVE)*slope/SHINGLE)
    for i in range(rows):
        for e in (-1, 1):
            d0, d1 = (i*SHINGLE/slope, min((i+1)*SHINGLE/slope, run+EAVE))
            f.shingles.append(['shingles', round(from_u, 3), round(b, 3), *(round(q, 3) for d in (d0, d1) for q in (mid+e*(run+EAVE-d), plate+up-EAVE*PITCH+d*PITCH))])
    return plate+up+rise


def frame():
    f = Frame()
    long, wide, back = HOUSE['long'], HOUSE['wide'], HOUSE['long']+HOUSE['ell']
    e0, e1 = ELL
    mid = wide/2
    # Sills on the foundation and a girder under the middle.
    for v in (3*IN, wide-3*IN):
        f.run('sill', (0, v, 4*IN), (long, v, 4*IN))
    for u in (3*IN, long-3*IN):
        f.add('sill', (u, 0, 4*IN), (u, wide, 4*IN))
    for u in (0, long/2):
        f.add('girder', (u, mid, 4*IN), (u+long/2, mid, 4*IN))
    for v in (e0+3*IN, e1-3*IN):
        f.add('sill', (long, v, 4*IN), (back, v, 4*IN))
    f.add('sill', (back-3*IN, e0, 4*IN), (back-3*IN, e1, 4*IN))
    # Joists from the walls to the middle, where they pass each other.
    for z, part, f.now in ((SILL+4*IN, 'joist', 'lower joists'), (RIBBON+4*IN, 'joist', 'upper joists'), (PLATE+3*IN, 'ceiling joist', 'ceiling joists')):
        for u in spread(5*IN, long-5*IN, STUDS):
            f.add(part, (u-1*IN, .1, z), (u-1*IN, mid, z))
            f.add(part, (u+1*IN, mid, z), (u+1*IN, wide-.1, z))
    f.now = 'lower joists'
    for v in spread(e0+5*IN, e1-5*IN, STUDS):
        f.add('joist', (long, v, SILL+4*IN), (back-.1, v, SILL+4*IN))
    f.now = 'ceiling joists'
    for u in spread(long+5*IN, back-5*IN, RAFTERS):
        f.add('ceiling joist', (u, e0, ELL_PLATE+3*IN), (u, e1, ELL_PLATE+3*IN))

    # The walls. Windows are 2 ft 8 in wide.
    f.now = 'outer walls'
    def window(s, upper=False, h=None):
        return (s, 32*IN, UPPER+1.8, h or 5.3) if upper else (s, 32*IN, FLOOR+2, h or 6)

    def door(s, floor=FLOOR):
        return s, 3, floor, 7
    side = [window(s, k) for s in (4.5, 13.5, 22.5) for k in (False, True)]
    c = 2*IN
    walls = [
        Wall(f, 'v', c, (0, wide), SILL, PLATE, -1, [door(3), window(10), window(18), *(window(s, True) for s in (3.2, 10.7, 18))]),
        Wall(f, 'v', long-c, (0, wide), SILL, PLATE, 1, [door(10.5), window(.9, True), window(20.4, True)]),
        Wall(f, 'u', c, (0, long), SILL, PLATE, -1, side),
        Wall(f, 'u', wide-c, (0, long), SILL, PLATE, 1, side),
    ]
    ell = [
        Wall(f, 'u', e0+c, (long, back), SILL, ELL_PLATE, -1, [window(35)]),
        Wall(f, 'u', e1-c, (long, back), SILL, ELL_PLATE, 1, [window(35)]),
        Wall(f, 'v', back-c, (e0, e1), SILL, ELL_PLATE, 1, [door(6.5), window(13.5)]),
    ]
    for w in walls+ell:
        w.studs(corners=True)
    for u in (c, long-c):
        for v in (c, wide-c):
            f.add('corner post', (u, v, SILL), (u, v, PLATE-4*IN))
    for v in (e0+c, e1-c):
        f.add('corner post', (back-c, v, SILL), (back-c, v, ELL_PLATE-4*IN))
        f.add('stud', (long+1*IN, v, SILL), (long+1*IN, v, ELL_PLATE-4*IN), 1)
    for v in (4.5*IN, wide-4.5*IN):
        f.run('ribbon', (0, v, RIBBON-3*IN), (long, v, RIBBON-3*IN))
    # Partitions: one along the girder on each floor, which carries the joists, and the cross walls.
    for low, high, cross, f.now in ((FLOOR, RIBBON, (12,), 'lower rooms'), (UPPER, PLATE, (10, 20), 'upper rooms')):
        Wall(f, 'u', mid, (4*IN, long-4*IN), low, high, 0, [door(3, low), door(15 if low == FLOOR else 13, low)]).studs()
        for u in cross:
            for a, b in ((4*IN, mid-2*IN), (mid+2*IN, wide-4*IN)):
                Wall(f, 'v', u, (a, b), low, high, 0, [door(a+7, low)]).studs()
    # Gable studs, then the roofs.
    f.now = 'rafters'
    for u in (c, long-c):
        for v in spread(1*IN, wide-1*IN, STUDS):
            h = (mid-abs(v-mid))*PITCH
            if h > .6:
                f.add('stud', (u, v, PLATE), (u, v, PLATE+h), 0)
    for v in spread(e0+1*IN, e1-1*IN, STUDS):
        h = ((e1-e0)/2-abs(v-mid))*PITCH
        if h > .6:
            f.add('stud', (back-c, v, ELL_PLATE), (back-c, v, ELL_PLATE+h), 0)
    peak = roof(f, 0, long, 0, wide, PLATE, 'rafter', (0, 1))
    low = roof(f, long, back, e0, e1, ELL_PLATE, 'ell rafter', (1,))

    for part, show, off, f.now in (('wall board', 1, 2.5*IN, 'wall boards'), ('siding', 5*IN, 3.5*IN, 'siding')):
        for w in walls+ell:
            w.cover(part, show, off, None if w.along == 'u' else low if w in ell else peak)
    f.now = 'trim'
    for w in walls+ell:
        w.casings(4.5*IN)
    corners = [(u, v, PLATE) for u in (0, long) for v in (0, wide)]+[(back, v, ELL_PLATE) for v in ELL]
    for u, v, top in corners:
        o, p = (-1 if u == 0 else 1), (-1 if v in (0, e0) else 1)
        f.add('corner board', (u+o*2.5*IN, v-p*2*IN, 0), (u+o*2.5*IN, v-p*2*IN, top), 1)
        f.add('corner board', (u-o*2*IN, v+p*2.5*IN, 0), (u-o*2*IN, v+p*2.5*IN, top), 0)
    show, f.now = 5.25*IN, 'floors'
    for z, u0, u1, v0, v1 in ((FLOOR, .3, long-.3, .3, wide-.3), (UPPER, .3, long-.3, .3, wide-.3)):
        for i in range(ceil((v1-v0)/show)):
            v = min(v0+(i+.5)*show, v1)
            f.run('floor board', (u0, v, z-.5*IN), (u1, v, z-.5*IN))
    for i in range(ceil((HOUSE['ell']-.3)/show)):
        u = min(long+(i+.5)*show, back-.3)
        f.run('floor board', (u, e0+.3, FLOOR-.5*IN), (u, e1-.3, FLOOR-.5*IN))
    return f


def length(stick):
    return hypot(*(q-p for p, q in zip(*stick[1:])))


def cut(sticks):
    """Take all sticks from as few pieces as a careful carpenter needs: the longest first, each
    from the shortest rest that will do."""
    bins = defaultdict(list)
    for i, s in sorted(enumerate(sticks), key=lambda q: (-round(length(q[1]), 2), q[0])):
        _, thick, wide, _, dressed = PARTS[s[0]]
        key, need = (thick, wide, dressed), length(s)
        rest = [b for b in bins[key] if b[1] >= need-.005]
        if rest:
            b = min(rest, key=lambda b: b[1])
        else:
            b = [next(v for v in STOCK[key] if v >= need-.005), 0, []]
            b[1] = b[0]
            bins[key].append(b)
        b[1] -= need+SAW
        b[2].append(i)
    return bins


def sequence(f):
    """The work of the carpenters from first to last: numbers of sticks, and from their end on
    the numbers of what others bring. Within a stage the sticks go up as they were framed."""
    u, v = CHIMNEY
    lifts = [[round(z, 3), round(z+4, 3)] for z in (i*4-1 for i in range(8))]
    extras = {
        'chimney': [['bricks', u, v, *q] for q in lifts],
        'shingles': f.shingles,
        'windows and doors': [q for q in f.fittings if q[5]]+[q for q in f.fittings if not q[5]]+[['steps', *q[1:]] for q in f.fittings if q[0] == 'door' and q[5] and abs(q[1]-HOUSE['long']) > 1],
    }
    count = [q for name in STAGES for q in extras.get(name, [])]

    def key(i):
        part, a, b = f.sticks[i]
        rank = 0
        if f.stage[i] == 'outer walls':
            rank = part != 'corner post'
        if f.stage[i] == 'rafters':
            # The ridge comes when a few rafters stand to hold it. The studs of the gables wait for both.
            house = 0 if part == 'rafter' or part == 'ridge board' and a[2] > PLATE+4 else 1
            rank = (2, 0) if part == 'stud' else (house, 3 if part == 'ridge board' else a[0]-(30*house))
        if f.stage[i] == 'trim':
            rank = ('eave board', 'corner board', 'casing').index(part)
        return rank, i
    order, stages, n = [], [], len(f.sticks)
    for name in STAGES:
        order += sorted((i for i, q in enumerate(f.stage) if q == name), key=key)
        order += [n+count.index(q) for q in extras.get(name, [])]
        stages.append({'name': name, 'to': len(order)})
    return order, stages, count


def millwork(openings):
    """What the sash works make for the house, counted from the openings in the walls."""
    count = Counter()
    for w, h, out in openings:
        count[('Outer door' if out else 'Inner door') if h == 7 else 'Window with two sashes', round(w/IN), round(h/IN)] += 1
    order = ('Window with two sashes', 'Outer door', 'Inner door')
    items = [{'what': what, 'wide': w, 'high': h, 'want': n} for (what, w, h), n in sorted(count.items(), key=lambda q: (order.index(q[0][0]), -q[0][2]))]
    return items+[{'what': 'Flight of stairs', 'want': 1}]


def bill():
    f = frame()
    sticks = f.sticks
    order, stages, extras = sequence(f)
    until = json.loads((DATA/'later/years.json').read_text())[SITE['record']][0]
    names = list(PARTS)
    step = {p: STEPS.index(PARTS[p][0]) for p in names}
    lines, pieces = [], []
    for (thick, wide, dressed), bins in cut(sticks).items():
        for long in sorted({b[0] for b in bins}, reverse=True):
            mine = [b[2] for b in bins if b[0] == long]
            feet = Counter()
            for b in mine:
                for i in b:
                    feet[sticks[i][0]] += length(sticks[i])
            uses = [p for p, _ in feet.most_common()]
            spare = ceil(len(mine)*SPARE) if thick == 1 else 0
            lines.append({'thick': thick, 'wide': wide, 'long': long, 'dressed': dressed, 'want': len(mine)+spare, 'spare': spare,
                          'for': uses, 'cuts': mine, 'first': min(step[p] for p in uses)})
    # In the order in which the carpenters ask for it, and the heavy timber first.
    lines.sort(key=lambda q: (q['first'], -q['thick']*q['wide'], -q['long']))
    for n, line in enumerate(lines):
        pieces += [[n, *b] for b in line.pop('cuts')]
        line.pop('first')
    return {
        'id': 'miller',
        'name': 'A. S. Miller’s house',
        'text': 'A house on Fourth Street',
        'sign': ['A. S. MILLER', '4th STREET'],
        'about': [
            'Written by python3 -m seattle.orders. Change that file, not this one.',
            'Known are the owner, the street, two storeys, 24 by 30 feet and an ell of 13 feet. Everything else is supposed.',
            'Feet. u from the front gable to the back, v across, z up from the top of the foundation.',
            'sticks: part, then the middle line from u, v, z to u, v, z, and where the part does not tell, the axis along which the width runs. pieces: the line of the bill, then the sticks that are cut from the piece.',
            'order: the sticks as they go up, and from their number on the extras, which others bring. stages: up to which place in it.',
            'extras: shingles with u, u, v, z, v, z of a course. bricks with u, v, z, z. window, door and steps with the middle of the foot, the axis of the wall, the weather side, width and height.',
            'Spare boards are counted in the lines and have no piece.',
        ],
        'sources': [{'what': 'Improvements, Daily Intelligencer, June 4, 1878, p. 3', 'url': 'https://www.loc.gov/resource/sn83045610/1878-06-04/ed-1/?sp=3',
                     'words': 'Work is in progress on A. S. Miller’s new residence building on Fourth Street. The foundations are set, and framing commenced. '
                              'The building is a two story box, 24x30 feet on the main floor, with an ell of 13 feet.'}],
        # Both supposed. The lumber has to lie at the house before June 4, when the framing had begun.
        'ordered': '1878-05-27', 'sawn': '1878-05-29',
        # Asked of others. Shingles are split from cedar.
        'elsewhere': ['Cedar shingles', 'Brick, lath and nails'],
        # The day is supposed: the frame has to stand before anybody can hang a door.
        'works': {
            'name': 'Stetson & Post', 'site': 'S423', 'ready': '1878-06-14',
            'source': {'what': 'Stetson & Post, Seattle Planing Mills, Daily Intelligencer, June 4, 1878, p. 3', 'url': 'https://www.loc.gov/resource/sn83045610/1878-06-04/ed-1/?sp=3',
                       'words': 'Sash, doors, blinds, frames, shutters, and wood finish of every description'},
            'items': millwork(f.openings),
        },
        'house': HOUSE,
        # The days are supposed, except that the framing had begun by June 4.
        'site': {**SITE, 'until': until, 'haul': '1878-05-30', 'frame': '1878-06-03', 'done': '1878-06-29'},
        'stages': stages,
        'steps': STEPS,
        'parts': [{'name': p, 'step': step[p], 'thick': PARTS[p][1], 'wide': PARTS[p][2], 'way': PARTS[p][3], 'dressed': PARTS[p][4]} for p in names],
        'lines': lines,
        'pieces': pieces,
        'sticks': [[names.index(p), *a, *b]+([] if w is None else [w]) for (p, a, b), w in zip(sticks, f.across)],
        'extras': extras,
        'order': order,
    }


def written(b):
    """One line for each entry of the long lists."""
    def value(v):
        return json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    rows = []
    for k, v in b.items():
        if isinstance(v, list) and v and not isinstance(v[0], str):
            if isinstance(v[0], list):
                chunks = [v[i:i+8] for i in range(0, len(v), 8)]
                text = ',\n'.join('  '+value(c)[1:-1] for c in chunks)
            elif isinstance(v[0], int):
                text = ',\n'.join('  '+value(v[i:i+24])[1:-1] for i in range(0, len(v), 24))
            else:
                text = ',\n'.join('  '+value(c) for c in v)
            rows.append(f' "{k}": [\n{text}\n ]')
        else:
            rows.append(f' "{k}": {value(v)}')
    return '{\n'+',\n'.join(rows)+'\n}\n'


def main():
    b = bill()
    text = written(b)
    feet = 0
    for q in b['lines']:
        f = q['thick']*q['wide']*q['long']/12*q['want']
        feet += f
        print(f"{q['want']:4d}  {q['thick']} x {q['wide']:2d}  {q['long']} ft {'dressed' if q['dressed'] else '       '} {f:6.0f} feet  {', '.join(q['for'])}")
    print(f"{sum(q['want'] for q in b['lines'])} pieces, {feet:.0f} board feet, {len(b['sticks'])} sticks")
    if 'check' in sys.argv[1:]:
        if not OUT.exists() or OUT.read_text() != text:
            sys.exit('data/orders/miller.json is not what this file makes. Run python3 -m seattle.orders.')
        return
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(text)


if __name__ == '__main__':
    main()
