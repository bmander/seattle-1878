"""What the photographs show on the walls and roofs of the Pike valley.

houses.py draws a house from its place, its size and its roof, and gives every
wall the same rows of sash. The photographs W and V stand so near that the real
windows, doors, boards and chimneys can be measured, so the sites of this file
get those instead. Only the walls that a photograph shows are changed. The
others keep the guesses of houses.py.

The numbers are read from the scans straightened onto each wall:

    python3 -m seattle.fits.fit_pike_valley wall S279 front W out=/tmp/x.png

They are metres on the wall, from its left end for someone who faces it, and
above the floor. docs/research/pike-valley-1878.md says what is measured.

The pieces are records for kit.py, with some kinds of their own that are
registered there: boards, planks, casement, slab, sticks, ladder, tub, flue.
"""
from math import hypot
from random import Random

from seattle import kit
from seattle.kit import DARK, SHADOW, box

# Weathered boards: material and light. The light of a face runs from 0 to 31.
GREY = [(19, 31), (19, 24), (16, 31), (19, 28), (16, 24), (1, 1)]
PALE = [(1, 6), (1, 9), (1, 4), (1, 12), (1, 1), (1, 7)]
NEW = [(1, 22), (1, 26), (1, 19), (1, 24)]
DULL = [(19, 26), (16, 28), (19, 31), (19, 20), (16, 20)]
BATTENS = [(1, 0), (19, 31), (1, 3), (19, 31)]


class Plain:
    """A piece without points of its own for a fit."""
    def points(self, p):
        return {}

    def edges(self, p):
        return []


def height(top, x):
    """The height of a line of points [x, z] at x."""
    if not isinstance(top, list):
        return top
    for (a, z), (b, w) in zip(top, top[1:]):
        if x <= b:
            return z+(w-z)*max(0, x-a)/max(1e-6, b-a)
    return top[-1][1]


class Boards(Plain):
    """Upright boards on a wall. Fields: x limits, foot, top (a height, or points
    [x, z] of a gable), wide, paints, battens (their width, over every joint),
    out from the wall, ragged (how uneven the lower ends are), holes (rectangles
    [left, right, bottom, top] without boards)."""
    def draw(self, f, p):
        (l, r), foot, top = p['x'], p['foot'], p['top']
        rng, wide, out = Random(p.get('seed', 1)), p.get('wide', .27), p.get('out', .03)
        paints, joints = p.get('paints', GREY), [l]
        while joints[-1] < r-.6*wide:
            joints.append(min(r, joints[-1]+wide*rng.uniform(.8, 1.2)))
        joints[-1] = r
        f.start(1)

        def board(a, b, y, m, ao):
            low = foot-p.get('ragged', 0)*rng.random()
            spans = [(low, None)]
            for u, v, lo, hi in p.get('holes', ()):
                if u < (a+b)/2 < v:
                    spans = [(low, lo), (hi, None)]
            for lo, hi in spans:
                za, zb = [height(top, x) if hi is None else hi for x in (a, b)]
                if min(za, zb) > lo+.02:
                    f.face(m, (a, -y, lo), (b, -y, lo), (b, -y, zb), (a, -y, za), ao=ao)
        for a, b in zip(joints, joints[1:]):
            m, ao = rng.choice(paints)
            board(a+.008, b-.008, out, m, ao)
        if p.get('battens'):
            h = p['battens']/2
            for x in joints:
                m, ao = rng.choice(p.get('lines', BATTENS))
                board(max(l, x-h), min(r, x+h), out+.03, m, ao)


class Planks(Plain):
    """A roof of loose boards that run down the slope. Fields: at (the corners low
    left, low right, high right, high left), wide, gap, paints, or "mix": a list of
    [up to this part of the width, paints], lift over the roof below, ragged ends."""
    def draw(self, f, p):
        a, b, c, d = p['at']
        rng, lift = Random(p.get('seed', 2)), p.get('lift', .05)
        n = max(2, round(hypot(b[0]-a[0], b[1]-a[1])/p.get('wide', .25)))
        gap, ragged = p.get('gap', .16), p.get('ragged', .08)
        long = hypot(*(d[i]-a[i] for i in range(3)))
        cuts = [0]+sorted((i+rng.uniform(-.16, .16))/n for i in range(1, n))+[1]
        at = lambda u, v, z=lift: tuple((a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v+(z if i == 2 else 0) for i in range(3))
        f.start(1)
        for u, w in zip(cuts, cuts[1:]):
            paints = next((q for end, q in p['mix'] if (u+w)/2 <= end), PALE) if 'mix' in p else p.get('paints', PALE)
            m, ao = rng.choice(paints)
            w -= gap/n*rng.uniform(.5, 1.4)
            lo, hi, z = -ragged*rng.random()/long, 1+ragged*rng.random()/long, lift+rng.choice((0, .012, .025))
            f.face(m, at(u, lo, z), at(w, lo, z), at(w, hi, z), at(u, hi, z), ao=ao)
            # The end of the board shows below the eave.
            f.face(16, at(u, lo, z-.03), at(w, lo, z-.03), at(w, lo, z), at(u, lo, z), ao=22)


class Casement(Plain):
    """One window as measured. Fields: x and z limits of the casing outside, case (its
    width), panes (columns, rows of each sash), trim, sash, y of the wall, curtain
    (how much of the height), single (one sash only), lit."""
    def points(self, p):
        return {f'{side} {end}': (x, -.06, z) for side, x in zip(('left', 'right'), p['x']) for end, z in zip(('bottom', 'top'), p['z'])}

    def edges(self, p):
        return kit.RECTANGLE

    def draw(self, f, p):
        (l, r), (lo, hi), c = p['x'], p['z'], p.get('case', .13)
        trim, sash = p.get('trim', 3), p.get('sash', 4)
        g = f.offset(0, p['y']) if p.get('y') else f
        cols, rows = p.get('panes', (2, 2))
        a, b, s, t = l+c, r-c, lo+min(c, .1), hi-c
        g.start()
        glass = 47 if p.get('lit') else 46
        seed = int(abs(l*57+lo*131+r*19)) % 251
        q = lambda x, z, u, v: (x, -.045, z, u, v, seed)
        g.face(glass, q(a, s, 0, 0), q(b, s, 255, 0), q(b, t, 255, 255), q(a, t, 0, 255))
        if c > .02:
            for u, v in ((l, a), (b, r)):
                box(g, trim, (u, v), (-.075, .02), (lo, hi), 29)
            box(g, trim, (l, r), (-.085, .02), (t, hi), 29)
            box(g, trim, (l-.03, r+.03), (-.12, .02), (lo, s), 27)
        g.start(1)
        if p.get('curtain'):
            box(g, 4, (a+.03, b-.03), (-.052, -.046), (t-(t-s)*p['curtain'], t), 13)
        m = (s+t)/2
        for u, v in ((a, a+.045), (b-.045, b)):
            box(g, sash, (u, v), (-.065, -.04), (s, t), 24)
        for z in ((s, t-.05) if p.get('single') else (s, m-.025, t-.05)):
            box(g, sash, (a, b), (-.068, -.04), (z, z+.05), 24)
        for i in range(1, cols):
            x = a+(b-a)*i/cols
            box(g, sash, (x-.012, x+.012), (-.062, -.04), (s, t), 24)
        halves = ((s, t),) if p.get('single') else ((s, m), (m, t))
        for u, v in halves:
            for i in range(1, rows):
                z = u+(v-u)*i/rows
                box(g, sash, (a, b), (-.062, -.04), (z-.012, z+.012), 24)


class Slab(Plain):
    """A flat thing: a door of boards, a hatch, a patch, a mat. Fields: x, y and z
    limits, or "at" (four corners) with "thick" downward, paint, light."""
    def draw(self, f, p):
        f.start(p.get('level', 0))
        m, ao = p.get('paint', 16), p.get('light', 25)
        if 'at' not in p:
            return box(f, m, p['x'], p.get('y', [-.05, .02]), p['z'], ao)
        top, h = [tuple(q) for q in p['at']], p.get('thick', .05)
        low = [(x, y, z-h) for x, y, z in top]
        f.face(m, *top, ao=ao)
        f.face(m, *low[::-1], ao=max(0, ao-14))
        for i in range(len(top)):
            f.face(m, low[i-1], low[i], top[i], top[i-1], ao=max(0, ao-6))


class Sticks(Plain):
    """Loose timber: poles, braces, leaning boards. Fields: runs (pairs of points),
    thick, wide (a flat board of that width along x), paint, light."""
    def draw(self, f, p):
        h, w, m = p.get('thick', .05)/2, p.get('wide'), p.get('paint', 19)
        f.start(p.get('level', 1))
        for i, (a, b) in enumerate(p['runs']):
            if not w:
                f.line(m, a, b, h, None, 5)
                continue
            u, ao = w/2, max(0, p.get('light', 27)-i*5 % 9)
            f.face(m, (a[0]-u, a[1], a[2]), (a[0]+u, a[1], a[2]), (b[0]+u, b[1], b[2]), (b[0]-u, b[1], b[2]), ao=ao)
            for s in (-1, 1):
                f.face(m, (a[0]+s*u, a[1], a[2]), (a[0]+s*u, a[1]+2*h, a[2]), (b[0]+s*u, b[1]+2*h, b[2]), (b[0]+s*u, b[1], b[2]), ao=ao//2)


class Ladder(Plain):
    """Fields: at (the foot and the top of its middle), wide, rungs, paint."""
    def draw(self, f, p):
        (a, b, c), (u, v, w) = p['at']
        h, n, m = p.get('wide', .42)/2, p.get('rungs', 9), p.get('paint', 1)
        f.start(1)
        for s in (-h, h):
            f.line(m, (a+s, b, c), (u+s, v, w), .03, None, 4)
        for i in range(1, n+1):
            k = (i-.4)/n
            x, y, z = a+(u-a)*k, b+(v-b)*k, c+(w-c)*k
            f.b(m, x, y-.02, z-.025, 2*h, .03, .05, 20)


class Tub(Plain):
    """A barrel or a wash tub. Fields: x, y, z limits, r at the foot, rim (the radius above), paint."""
    def draw(self, f, p):
        x, y, (lo, hi), r = p['x'], p['y'], p['z'], p['r']
        f.start(1)
        f.line(p.get('paint', 1), (x, y, lo), (x, y, hi), r, p.get('rim', r), 9)
        f.line(SHADOW, (x, y, hi-.02), (x, y, hi+.006), .86*p.get('rim', r), None, 9)
        for k in (.2, .75):
            z = lo+(hi-lo)*k
            q = r+(p.get('rim', r)-r)*k+.012
            f.line(16, (x, y, z), (x, y, z+.035), q, None, 9)


class Flue(Plain):
    """A chimney as measured. Fields: x, y, z limits, wide, paint, cap (its material),
    capped (how high the cap is), over (how far it stands out)."""
    def points(self, p):
        return {'top': (p['x'], p['y'], p['z'][1])}

    def draw(self, f, p):
        (lo, hi), w, h, o = p['z'], p.get('wide', .45), p.get('capped', .3), p.get('over', .05)
        paint, cap = p.get('paint', 17), p.get('cap', p.get('paint', 17))
        f.start()
        f.b(paint, p['x'], p['y'], lo, w, w, hi-h-lo, p.get('light', 25))
        f.b(cap, p['x'], p['y'], hi-h, w+2*o, w+2*o, h, p.get('light', 25)-3)
        f.b(DARK, p['x'], p['y'], hi, w-.14, w-.14, .012, 4)


class Stilts(kit.Walls):
    """A house left on its posts, open below, where houses.py would close the foot with boards."""
    def draw(self, f, p):
        super().draw(f, p | dict(under='posts'))


kit.kinds |= dict(stilts=Stilts(), boards=Boards(), planks=Planks(), casement=Casement(), slab=Slab(), sticks=Sticks(), ladder=Ladder(), tub=Tub(), flue=Flue())


class Site:
    """The pieces of one house under way, with its walls by name."""
    def __init__(self, made, row, floor):
        self.made, self.row, self.floor = made, row, floor
        (w, d), self.n = row['size'], 0
        blocks = [('', 0, 0, w, d)]+[(f'wing {i} ', *q['at'], *q['size']) for i, q in enumerate(row.get('wings', []), 1)]
        self.walls, self.long = {}, {}
        for name, l, a, p, q in blocks:
            self.walls |= {name+'front': [l, a, 0], name+'right': [l+p, a, 90], name+'back': [l+p, a+q, 180], name+'left': [l, a+q, -90]}
            self.long |= {name+'front': p, name+'right': q, name+'back': p, name+'left': q}

    def drop(self, *words):
        """Take out the pieces whose names hold one of these."""
        for name in [n for n in self.made if any(w in n for w in words)]:
            del self.made[name]

    def add(self, kind, wall=None, z=None, name=None, **p):
        self.n += 1
        if z is not None:
            p['z'] = [self.floor+v for v in z]
        if wall:
            p['on'] = self.walls[wall]
        self.made[name or f'seen {self.n}'] = dict(kind=kind, **p)

    def up(self, *points):
        """Points with their heights above the floor."""
        return [[x, y, z+self.floor] for x, y, z in points]

    def window(self, wall, x, z, **p):
        self.add('casement', wall, z, x=list(x), **p)

    def door(self, wall, x, z, paint=12, trim=3, case=.1, dark=False, **p):
        """A plain door. The measured limits are those of its casing. "dark" stands open."""
        (l, r), (lo, hi) = x, z
        self.add('slab', wall, z, x=[l+case, r-case], y=[-.03, .02], paint=DARK if dark else paint, light=6 if dark else 25)
        for u, v in ((l, l+case), (r-case, r)):
            self.add('slab', wall, z, x=[u, v], y=[-.07, .02], paint=trim, light=28)
        self.add('slab', wall, [hi-case, hi], x=[l, r], y=[-.08, .02], paint=trim, light=28)

    def boards(self, wall, top=None, foot=-.25, x=None, **p):
        """Boards over a whole wall, up to its eave or its gable."""
        long = self.long[wall]
        name = wall[:wall.rindex(' ')+1] if ' ' in wall else ''
        body, roof = self.made[name+'body'], self.made.get(name+'roof', {})
        eave = body['z'][1]
        if top is None:
            side = wall.endswith(('left', 'right'))
            across = 'on' in roof
            if roof.get('kind') == 'gable' and side == across and not (roof.get('hip') and wall.endswith('left')):
                top = [[0, eave], [long/2, roof['ridge']-.08], [long, eave]]
            elif roof.get('kind') == 'lean' and side:
                ends = [roof['front']-.06, roof['back']-.06]
                top = [[0, ends[0]], [long, ends[1]]] if wall.endswith('right') else [[0, ends[1]], [long, ends[0]]]
            else:
                top = roof['back']-.06 if roof.get('kind') == 'lean' and wall.endswith('back') else eave-.02
        else:
            top = [[a, b+self.floor] for a, b in top] if isinstance(top, list) else top+self.floor
        self.n += 1
        holes = [[a, b, lo+self.floor, hi+self.floor] for a, b, lo, hi in p.pop('holes', ())]
        self.made[f'seen {self.n}'] = dict(kind='boards', on=self.walls[wall], x=x or [0, long], foot=self.floor+foot, top=top, holes=holes, seed=self.n, **p)

    def clad(self, walls=('front', 'right', 'back', 'left'), wing='', **p):
        """Upright boards all round, without corner boards."""
        body = self.made[wing+'body']
        body['paint'] = body['trim'] = 16
        for w in walls:
            self.boards(wing+w, **p)

    def shed_roof(self, wing='', **p):
        """The single slope of a shed as loose boards over a dark one."""
        roof = self.made[wing+'roof']
        q = kit.kinds['lean'].points(roof)
        roof['paint'] = roof['gable'] = 5
        self.add('planks', at=[q[k] for k in ('left front', 'right front', 'right back', 'left back')], seed=self.n+5, **p)


# ---- The board shops on Front below Pike

def north_shop(s):
    """S825. Boards and battens, weathered dark. W shows the north wall and the east gable."""
    s.drop('opening', 'back sash', 'right sash', 'chimney', 'attic')
    s.clad(('right', 'back', 'left'), wide=.3, battens=.09, holes=())
    s.made['roof'] |= dict(paint=19, trim=16)
    s.window('left', (1.1, 2.2), (.2, 1.95), case=.17, curtain=.55, panes=(1, 1))
    s.door('left', (6.98, 7.86), (0, 1.75), dark=True, trim=19, case=.09)
    s.add('slab', 'left', [0, .85], x=[5.55, 6.65], y=[-.62, .02], paint=1, light=9)
    s.add('boards', 'left', x=[5.6, 6.75], foot=s.floor+.9, top=s.floor+2.2, wide=.38, out=.07, paints=[(1, 4), (19, 31)], seed=3)
    s.add('slab', 'back', [2.35, 2.5], x=[2.0, 2.75], y=[-.1, .02], paint=1, light=8)
    s.add('flue', x=3.45, y=8.4, z=[3.6, 6.35], wide=.42, paint=5, light=31, cap=5)


def south_shop(s):
    """S826. The same boards, a pale chimney on the ridge, and a false front with its sign held by a pole."""
    s.drop('opening', 'back sash', 'right sash', 'chimney', 'attic')
    s.clad(('right', 'back', 'left'), wide=.3, battens=.09)
    s.made['roof'] |= dict(paint=19, trim=16)
    ridge, w, d = s.made['roof']['ridge']-s.floor, *s.row['size']
    s.add('flue', x=w/2, y=d-2.8, z=[ridge-.4, ridge+.85], wide=.4, paint=1, light=9, cap=1, over=.03)
    s.add('slab', 'back', [2.6, 2.75], x=[1.3, 2.1], y=[-.12, .02], paint=1, light=8)
    # The pole from the roof to the back of the false front.
    s.add('sticks', runs=[s.up((w/2, 4.1, ridge+.03), (w/2, .1, ridge+1.05))], thick=.1, paint=1)
    s.add('sticks', runs=[s.up((w/2-.02, 4.1, ridge+.06), (w/2-1.5, 3.4, ridge-.72))], thick=.06, paint=16)


# ---- The cottages in the hollow

def weathered_cottage(s):
    """S279, seen from the hill to its north in W: a cottage of unpainted clapboards with a
    lean-to, and all that stands about its door."""
    s.drop('front sash', 'door', 'chimney', 'right sash')
    for part in ('body', 'wing 1 body'):
        s.made[part]['trim'] = 22
    for part in ('roof', 'wing 1 roof'):
        s.made[part] |= dict(paint=19, trim=16)
    s.add('flue', x=2.62, y=2.0, z=[3.2, 5.05], wide=.36, paint=17, cap=5, capped=.36, over=.04, light=19)
    # The doorway in the corner, dark, under a panel of shingles laid from roof to roof.
    s.door('front', (3.72, 4.62), (-.05, 2.0), dark=True, trim=22)
    s.add('slab', at=s.up((3.92, -1.5, 1.78), (5.42, -1.5, 1.74), (5.3, .15, 2.98), (4.0, .15, 3.04)), thick=.06, paint=1, light=9)
    for k in range(1, 6):
        s.add('sticks', runs=[s.up((3.96, -1.5+.27*k, 1.8+.205*k), (5.36, -1.5+.27*k, 1.77+.205*k))], thick=.025, paint=5)
    # A mat hung up to dry, and the post it hangs from.
    s.add('slab', at=s.up((3.02, -.9, 1.0), (3.66, -.9, .92), (3.66, -.9, 2.2), (3.02, -.9, 2.24)), thick=.01, paint=24, light=6)
    s.add('sticks', runs=[s.up((3.02, -.95, -.6), (3.02, -.95, 2.3)), s.up((3.02, -.93, 2.27), (4.0, -.93, 2.27))], thick=.09, paint=3)
    s.add('sticks', runs=[s.up((3.0, -.95, 2.2), (1.6, -.05, 1.1))], thick=.06, paint=19)
    s.add('tub', x=3.52, y=-1.35, z=[-.62, .06], r=.29, rim=.33, paint=1)
    s.add('slab', z=[-.72, -.6], x=[2.2, 4.0], y=[-1.9, -.8], paint=1, light=12)
    # The sash of the lean-to, six panes over a dark opening.
    s.window('wing 1 front', (.62, 1.62), (.55, 2.1), case=.1, panes=(3, 2), trim=1)
    s.add('boards', 'wing 1 front', x=[1.85, 4.0], foot=s.floor-.2, top=s.floor+2.1, wide=.27, paints=DULL, seed=8)
    # Boards and a ladder lean on the wall at its west end.
    s.add('sticks', 'wing 1 front', runs=[s.up((x+.05*i, -.75, -.35), (x-.12, -.1, 2.05+.05*(i % 3))) for i, x in enumerate((1.98, 2.3, 2.78, 3.62, 3.95))], wide=.17, thick=.03, paint=1, light=9)
    s.add('ladder', 'wing 1 front', at=s.up((3.32, -.85, -.1), (3.22, -.12, 2.1)), wide=.42, rungs=9)
    s.add('sticks', 'wing 1 front', runs=[s.up((2.2, -.9, .7), (2.62, -.3, 1.95)), s.up((2.3, -1.0, .75), (2.85, -1.0, .8))], wide=.16, thick=.03, paint=3)
    # Planks to walk on, and a trough of boards.
    s.add('slab', at=s.up((4.4, -1.2, -.5), (4.75, -1.2, -.5), (6.1, -4.4, -.92), (5.75, -4.45, -.92)), thick=.05, paint=1, light=9)
    s.add('slab', at=s.up((1.0, -1.7, -.5), (2.3, -1.4, -.5), (2.3, -.9, -.45), (.4, -1.2, -.45)), thick=.06, paint=1, light=11)
    s.add('sticks', runs=[s.up((4.35, -.2, 1.5), (6.4, -4.2, -.55))], thick=.03, paint=1)


def front_cottage(s):
    """S278, the dark cottage at Front and Pike with its white casings. W shows the north
    side and the east gable, which is in shadow."""
    s.drop('wing 1 left sash', 'wing 1 back sash', 'back sash', 'attic', 'chimney', 'left sash')
    for part in ('roof', 'wing 1 roof'):
        s.made[part] |= dict(paint=21, trim=3)
    s.made['wing 1 body']['trim'] = 22
    for x in ((.38, 1.55), (2.98, 4.13)):
        s.window('wing 1 left', x, (.82, 2.5), case=.18, panes=(2, 2))
    s.add('slab', 'wing 1 left', [.42, 2.42], x=[4.5, 5.5], y=[-.07, .02], paint=3, light=29)
    s.add('boards', 'wing 1 left', x=[4.62, 5.38], foot=s.floor+.45, top=s.floor+2.3, wide=.19, out=.075, paints=[(3, 26), (3, 23)], seed=4)
    # Chimney of pale brick on the north slope.
    s.add('flue', x=.75, y=3.0, z=[3.2, 5.1], wide=.36, paint=1, light=12, cap=1, over=.04, capped=.42)
    # The open lean-to on the east gable, all dark inside.
    w, d = s.row['size']
    eave = s.up((-.6, d+2.7, 2.0), (w+.2, d+2.7, 1.7), (w+.2, d+.05, 2.85), (-.6, d+.05, 2.95))
    s.add('slab', at=eave, thick=.08, paint=5, light=27)
    s.add('sticks', runs=[s.up((x, d+2.55, -.9), (x, d+2.55, 1.9)) for x in (-.45, 1.4, 3.1, w+.05)], thick=.11, paint=16)
    s.add('boards', on=[w+.1, d+.05, 90], x=[0, 2.6], foot=s.floor-.6, top=[[0, s.floor+2.75], [2.6, s.floor+1.7]], wide=.24, paints=[(16, 14), (16, 8), (19, 9)], seed=5)
    # What lies about in the yard: a tub on its stand, a box, planks.
    s.add('tub', x=-3.6, y=d+3.4, z=[-.75, .0], r=.22, rim=.62, paint=3)
    s.add('slab', at=s.up((-3.9, d+.4, -.45), (-3.65, d+.2, -.45), (-3.9, d+7.4, -.75), (-4.2, d+7.4, -.75)), thick=.07, paint=1, light=22)
    s.add('slab', 'wing 1 left', [.18, .72], x=[2.1, 2.55], y=[-.75, -.35], paint=3, light=27)


def box_shed(s):
    """S2143, one pitch of pale boards beside the cottage."""
    s.drop('door')
    s.clad(wide=.24, paints=GREY)
    s.shed_roof(wide=.5, gap=.03, paints=NEW, ragged=.03)


def little_shed(s):
    s.drop('door')
    s.clad(wide=.22, paints=DULL)
    s.shed_roof(wide=.25, gap=.08, paints=PALE)


def hen_house(s, mix=None, hatch=None, **p):
    """The low sheds of loose boards along the north line. No door faces the camera."""
    s.drop('door')
    s.clad(wide=.2, paints=[(16, 20), (16, 13), (19, 18), (16, 26)], ragged=.05)
    s.shed_roof(**(dict(mix=mix) if mix else {}), **p)
    if hatch:
        s.add('slab', 'front', hatch[1], x=hatch[0], y=[-.06, .02], paint=1, light=9)


# ---- The white houses

def white_pair(s, first, second, trim=1):
    """S807: narrow sash without much of a casing in the north wall."""
    s.drop('right sash')
    s.made['roof'] |= dict(paint=19)
    for x, z in (first, second):
        s.window('right', x, z, case=.06, panes=(2, 2), sash=19)


def white_shed(s):
    """S828. A white gable with a small shuttered hole, over a roof of pale shingles across the front."""
    s.drop('front sash', 'door', 'attic', 'landing', 'chimney')
    s.made['wing 1 roof'] |= dict(paint=19)
    s.add('slab', 'front', [3.95, 4.35], x=[2.32, 2.85], paint=19, light=26)


def valley_cottage(s):
    """S285 in V: the north side of its rear wing, the west gable of that, and posts below."""
    s.drop('wing 1 right sash', 'wing 1 back sash', 'right sash', 'attic')
    s.made['wing 1 roof'] |= dict(paint=19)
    s.made['roof'] |= dict(paint=19)
    s.window('wing 1 right', (1.85, 2.65), (.78, 1.6), case=.07, single=True, panes=(2, 2))
    s.window('wing 1 back', (-.0, .72), (.45, 2.12), case=.07, panes=(2, 2))
    s.window('wing 1 back', (1.45, 2.22), (.5, 2.05), case=.07, panes=(2, 2))
    s.drop('back sash', 'deck', 'porch')
    s.window('back', (2.2, 3.0), (.95, 2.6), case=.07, panes=(2, 2), curtain=.85)
    for part in ('body', 'wing 1 body', 'wing 2 body'):
        s.made[part]['kind'] = 'stilts'
    # A porch along the front, seen from its north end: a dark screen in a white frame.
    w = s.row['size'][0]
    s.add('awning', name='porch', x=[.05, w], top=s.floor+2.75, out=1.25, rise=.3, foot=s.floor-.02, posts=5, trim=3, paint=19)
    s.made['deck'] = dict(kind='walls', x=[.05, w], y=[-1.25, 0], z=[s.floor-.2, s.floor-.02], paint=16, trim=16)
    s.add('slab', 'right', [.3, 2.62], x=[-1.2, -.06], y=[-.03, .02], paint=5, light=20)
    for x in ((-1.27, -1.15), (-.1, .0)):
        s.add('slab', 'right', [0, 2.75], x=list(x), y=[-.06, .02], paint=3, light=28)
    s.add('slab', 'right', [.18, .32], x=[-1.2, 0], y=[-.06, .02], paint=3, light=28)
    # A door of boards laid as a ramp against the back, by the corner of the wing.
    s.add('slab', 'back', at=s.up((3.3, -2.0, -1.55), (4.2, -2.0, -1.55), (4.2, -.1, -.1), (3.3, -.1, -.1)), thick=.07, paint=1, light=20)


def tall_valley_house(s):
    """S284: the gable toward the camera has two sash upstairs, one of them half behind S285."""
    s.drop('left sash')
    for part in ('roof', 'wing 1 roof'):
        s.made[part] |= dict(paint=19)
    for x in ((1.5, 2.2), (3.5, 4.25)):
        s.window('left', x, (4.15, 5.5), case=.08, panes=(2, 2))


def hipped_house(s):
    """S845: the west wall of its rear wing, with a whitewashed chimney behind the eave."""
    s.drop('wing 1 back sash', 'chimney')
    for part in ('roof', 'wing 1 roof'):
        s.made[part] |= dict(paint=19)
    s.door('wing 1 back', (3.25, 3.9), (.05, 1.6), dark=True, case=.07)
    s.window('wing 1 back', (5.5, 6.1), (.45, 1.75), case=.07, panes=(2, 2), curtain=.6)
    l, a, turn = s.walls['wing 1 back']
    s.add('flue', x=l-4.85, y=a-.8, z=[1.7, 3.35], wide=.42, paint=3, cap=17, capped=.2, light=27)


def second_street_house(s):
    """S846: a tall narrow opening near the back of the north wall. Trees hide the west half."""
    s.drop('left sash')
    s.made['roof'] |= dict(paint=19)
    s.window('left', (2.1, 2.8), (.95, 2.7), case=.07, panes=(2, 2))


def second_street_ell(s):
    """S847: a door with a light in the north wall of its rear."""
    s.drop('wing 2 left sash')
    s.made['wing 2 roof'] |= dict(paint=19)
    s.door('wing 2 left', (3.75, 4.55), (0, 1.85), dark=True, case=.07)


def university_house(s):
    """S851: two sash in the north wall, close behind each other at the back, one farther west."""
    s.drop('left sash')
    s.made['roof'] |= dict(paint=19)
    for x, z in (((2.0, 2.62), (.8, 2.6)), ((2.72, 3.36), (.8, 2.62)), ((6.6, 7.36), (.78, 2.65))):
        s.window('left', x, z, case=.07, panes=(2, 2))


def third_street_house(s):
    """S287: a porch across its west gable, two sash behind it."""
    grey_roof(s)


def board_shed(s, paints=GREY):
    """A shed or a barn of upright boards under weathered shingles. Its photograph shows
    no paint and no white trim. The door is still the guess of houses.py."""
    s.clad(wide=.3, out=.02, paints=paints)
    for name, p in s.made.items():
        if name.endswith('roof'):
            p |= dict(paint=19, trim=16)
        if p['kind'] in ('opening', 'windows'):
            p['trim'] = 19


def small_shed(s):
    board_shed(s)
    s.shed_roof(wide=.2, gap=.1, paints=PALE)


def grey_roof(s):
    """V, AY and BB show the roof as pale as the ground about it: old shingles, not dark new ones."""
    for name, p in s.made.items():
        if name.endswith('roof'):
            p['paint'] = 19


# ---- Along the shore and Front in Peterson's view of 1878, AY

def lantern_building(s):
    """S834. Pale upright boards, four windows of two sash and a wide doorway with its leaf open."""
    s.drop('front sash', 'door', 'landing')
    s.made['body'] |= dict(paint=16, trim=16)
    s.made['roof'] |= dict(paint=19)
    for wall in ('front', 'right', 'back', 'left'):
        s.boards(wall, wide=.34, out=.02, paints=[(1, 14), (1, 18), (1, 9), (1, 20), (1, 16)])
    for x in (1.8, 4.5, 10.55, 13.7):
        s.window('front', (x-.52, x+.52), (1.25, 2.95), case=.09, panes=(2, 2), trim=1, y=-.03)
    s.add('slab', 'front', [0, 2.5], x=[7.95, 9.35], y=[-.05, .02], paint=5, light=6, name='way')
    s.add('slab', 'front', [.05, 2.35], x=[7.2, 7.9], y=[-.1, -.04], paint=1, light=26)


SUN = [(1, 10), (1, 14), (1, 6), (1, 16), (19, 31), (1, 12)]


def north_barn(s):
    """S819. A gable of boards. A wide door is shut, a small doorway beside it stands open."""
    s.drop('door')
    board_shed(s, SUN)
    s.made['roof']['paint'] = 1
    s.add('slab', 'front', [2.45, 2.7], x=[3.5, 6.35], y=[-.12, .02], paint=16, light=12)
    s.add('boards', 'front', x=[3.6, 6.3], foot=s.floor+.05, top=s.floor+2.45, wide=.3, out=.06, paints=[(1, 4), (1, 1), (19, 31)], seed=19)
    s.add('slab', 'front', [.4, 2.2], x=[6.85, 7.7], y=[-.05, .02], paint=5, light=6)


def south_barn(s):
    """S820. The west side in the sun, with two pale boards at its north end, and a tall shut door in the gable."""
    s.drop('door')
    board_shed(s, SUN)
    s.made['roof']['paint'] = 1
    s.add('slab', 'left', [1.5, 4.6], x=[.0, .42], y=[-.05, .02], paint=1, light=27)
    s.add('slab', 'front', [3.6, 3.8], x=[3.1, 6.2], y=[-.12, .02], paint=16, light=12)
    s.add('boards', 'front', x=[3.2, 6.1], foot=s.floor+.05, top=s.floor+3.6, wide=.32, out=.05, paints=DULL, seed=20)


def white_roofed_barn(s):
    """S817. A roof as white as paper, whose low west end stands open on the left."""
    s.drop('door')
    s.made['roof']['paint'] = 2
    s.add('slab', 'front', [0, 2.05], x=[.3, 4.0], y=[-.05, .02], paint=5, light=8)


def pale_barn(s):
    """S815. Wall and roof of one pale tone."""
    board_shed(s, SUN)
    s.made['roof']['paint'] = 1


def steep_gable(s):
    """S014. In the west gable a dark recess upstairs and a wider one below, with a white band between."""
    s.drop('front sash', 'door', 'attic near', 'deck', 'porch')
    grey_roof(s)
    s.door('front', (3.1, 4.95), (3.2, 4.95), dark=True, case=.12)
    s.door('front', (3.4, 5.5), (0, 2.5), dark=True, case=.12)
    s.add('slab', 'front', [2.7, 3.05], x=[1.8, 6.0], y=[-.14, .02], paint=3, light=28)


# The other houses of these photographs whose roofs show, all of old shingles.
ROOFS = """S328 S330 S656 S659 S661 S663 S664 S665 S666 S668 S669 S670 S671 S673 S674 S675 S677 S679 S681 S683 S800 S802 S804
S805 S806 S808 S809 S818 S827 S829 S830 S831 S835 S837 S839 S848 S852 S853 S854 S855 S857 S858 S859 S862 S875 S878 S880
S1270 S1786 S1787 S1788 S1791""".split()

# ---- The sheds of the yards below Third in V, and by the lane in W

def closed_shed(s, paints=PALE):
    """S1795, S1796, S1805: boards without an opening on the walls that a photograph shows."""
    s.drop('door')
    board_shed(s, paints)


def window_shed(s):
    """S1794. Three small dark openings of unlike size under the eave of a low front."""
    closed_shed(s)
    for x, z in (((.05, .5), (.2, .8)), ((1.2, 1.85), (.48, 1.08)), ((3.05, 3.38), (.45, .9))):
        s.door('front', x, z, dark=True, case=.07)


def slot_shed(s):
    """S844. A long dark gap under the eave of its north side."""
    closed_shed(s)
    s.add('slab', 'left', [1.08, 1.7], x=[.1, 2.35], y=[-.05, .02], paint=5, light=8)
    for x in (.62, 1.62):
        s.add('slab', 'left', [1.08, 1.7], x=[x, x+.09], y=[-.08, .02], paint=1, light=4)


def outhouse(s):
    """S1793. Its door stands open, dark from the sill to the lintel."""
    s.drop('door')
    small_shed(s)
    s.door('front', (.32, .8), (.0, 1.75), dark=True, case=.06)


def yard_gable(s):
    """S1792. A low dark opening beside the corner of its gable."""
    closed_shed(s)
    s.door('front', (.95, 1.4), (.02, .65), dark=True, case=.05)


def lane_shed(s):
    """S281. Grey boards, with a wide white door in the wall toward the camera."""
    closed_shed(s)
    s.made['roof']['paint'] = 1
    s.door('front', (.85, 1.95), (.02, 1.45), paint=3, case=.06)


def railway_shed(s):
    """S801. BB: grey boards under a pale roof, a white door and a white shutter near the east end of the south side."""
    closed_shed(s, GREY)
    s.boards('front', wide=.3, out=.04, paints=PALE)
    s.door('right', (5.35, 6.85), (0, 2.25), paint=3, case=.08)
    s.door('right', (8.05, 9.35), (.85, 2.2), paint=3, trim=19, case=.08)


def beach_box(s):
    """S1718. A plain box of pale boards, in AY and in BB."""
    s.drop('door')
    board_shed(s, [(1, 20), (24, 24), (1, 14), (19, 28)])


def beach_house(s):
    """S809. BB and AY: a wide dark porch let into the south side, with a post, and white walls beside it."""
    s.drop('door', 'front sash', 'landing', 'porch', 'deck')
    grey_roof(s)
    s.add('slab', 'front', [.35, 4.2], x=[.12, 6.3], y=[-.14, .02], paint=5, light=5)
    for a, b in ((.02, .14), (4.05, 4.75), (6.2, 6.34)):
        s.add('slab', 'front', [0, 4.25], x=[a, b], y=[-.3, .02], paint=1, light=28)
    s.add('slab', 'front', [3.45, 4.2], x=[4.75, 6.2], y=[-.26, .02], paint=1, light=24)
    s.add('slab', 'front', [0, .55], x=[.02, 6.34], y=[-.34, .02], paint=1, light=22)


SITES = dict.fromkeys(('S386', 'S811', 'S833', 'S844', 'S893', 'S1717', 'S1792', 'S1794', 'S1795', 'S1796', 'S1805'), board_shed)
SITES |= dict.fromkeys(('S1793', 'S1806'), small_shed)
SITES |= {'S1792': yard_gable, 'S1793': outhouse, 'S1794': window_shed, 'S844': slot_shed, 'S281': lane_shed}
SITES |= dict.fromkeys(('S1795', 'S1796', 'S1805'), closed_shed)
SITES |= dict.fromkeys(ROOFS, grey_roof)
SITES |= {
    'S278': front_cottage, 'S279': weathered_cottage, 'S825': north_shop, 'S826': south_shop,
    'S834': lantern_building, 'S819': north_barn, 'S820': south_barn, 'S817': white_roofed_barn, 'S815': pale_barn, 'S014': steep_gable,
    'S2143': box_shed, 'S2144': little_shed,
    'S1801': lambda s: hen_house(s, wide=.28),
    'S1802': lambda s: hen_house(s, wide=.27, gap=.07, paints=PALE),
    'S1803': lambda s: hen_house(s, wide=.2, gap=.3, paints=PALE+[(19, 26)]),
    'S1804': lambda s: hen_house(s, mix=[(.52, DULL+[(1, 4)]), (1, NEW)], wide=.22, gap=.12, hatch=((1.18, 1.46), (1.12, 1.6))),
    'S807': lambda s: white_pair(s, ((1.8, 2.62), (1.6, 3.1)), ((6.75, 7.55), (1.6, 3.1))),
    'S828': white_shed, 'S801': railway_shed, 'S1718': beach_box, 'S809': beach_house, 'S285': valley_cottage, 'S284': tall_valley_house, 'S845': hipped_house,
    'S846': second_street_house, 'S847': second_street_ell, 'S851': university_house, 'S287': third_street_house,
}


def dress(key, made, row, floor):
    """Give the walls and roofs of a site what the photographs show."""
    if key in SITES:
        SITES[key](Site(made, row, floor))


# ---- Things that other builders draw here

# Rows [x, y, x, y] of streetscape.py that W contradicts: open ground, a path, or a fence elsewhere.
NO_FENCE = {(-256, 326, -256, 361), (-269, 325, -269, 354), (-270, 354, -300, 354)}
# Boxes [west, east, south, north] where W and V show grass between the trees that
# data/glover/ground_yards.json lists one by one.
OPEN = [(-291, -221, 194, 372), (-203, -145, 197, 300),
        # BB sees these two houses from the water with only brush before them.
        (-425, -401, 254, 272), (-405, -384, 156, 171)]


def bare(x, y):
    """Whether a photograph shows that no tree or stump of a random planting stood here."""
    return any(a < x < b and c < y < d for a, b, c, d in OPEN)


def barn(t):
    """S317 in V: the roof of long pale boards and the gable of level ones, over the block that
    denny_hill.py draws. The trees of the orchard hide the walls but for one dark gap."""
    from math import pi
    from seattle.building import Structure
    x, y, top, wide, deep, floor, rise = -223.95, 340, -12.58, 4.7, 7.1, -18.4, 2.17
    f = Structure(t, x, y, pi+.03)
    eave, u = top-rise, wide/2+.31
    for s in (-1, 1):
        low = [(s*u, v, eave-.1) for v in (-.26, deep+.26)]
        high = [(0, v, top) for v in (deep+.05, -.2)]
        Planks().draw(f, dict(at=low+high, wide=.42, gap=.05, paints=[(1, 14), (1, 18), (1, 11), (1, 16)], ragged=.05, seed=317+s))
    rng = Random(317)
    f.start(1)
    n = 9
    for i in range(n):
        a, b = eave-1.1+(rise+1.0)*i/n, eave-1.1+(rise+1.0)*(i+.93)/n
        w, v = [(wide/2)*min(1, max(.02, (top-.06-z)/rise)) for z in (a, b)]
        f.face(1, (-w, -.09, a), (w, -.09, a), (v, -.09, b), (-v, -.09, b), ao=rng.choice((8, 11, 9, 13)))
    f.b(DARK, .95, -.1, floor+2.0, 1.5, .05, .62, 6)
    t.rotate()
    t.chunk()
