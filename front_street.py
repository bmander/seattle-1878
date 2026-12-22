"""Front Street from James to Seneca, as the photographs along it show it.

A looks south from an upper window at Seneca, G north from one at Cherry, C and
E stand in the street at James and Columbia, and H looks up it from Mill. F and
S give the same fronts from the water. A dimension without a letter beside it
is an estimate.

This file has the plank walk and its fences between Madison and Columbia, the
stepped front near Madison and the shops of the west side south of Columbia.
The other houses of the street keep their own files.
"""
from math import ceil, cos, pi, sin
from random import Random
from block28 import canopy, display
from kit import kinds
from middle_distance import tree
from residences import Front, shell, E, N, W

# Plank walk of the east side: y, west edge, east edge, top. A and G agree on
# the edges within half a metre, and S gives the height from Marion south.
WALK = [(-230, -306.4, -303.1, -46.35), (-255, -306.4, -303.4, -46.45), (-265, -306.4, -303.55, -46.5),
        (-300, -307.3, -304.0, -46.7), (-336, -307.8, -304.2, -47.15), (-358, -308.0, -304.4, -47.55),
        (-371, -308.2, -304.45, -47.8), (-401.2, -308.8, -304.6, -48.08)]

# Shops of the west side, from the south. y limits, x of the front, top of the
# front, depth, paint and upper windows. C, E and H give the limits. The points
# 163, 87, 194, 174, 195 and 196 are corners of the tops.
WEST = {
    'S080': dict(y=(-549.7, -540.4), x=-329.25, top=-39.2, deep=11, paint=24, at=(-2.6, 0, 2.6), wide=1.05, high=2.3, brackets=5, hood=True, eave=1.6, staff=7.9),
    'S1901': dict(y=(-535.4, -526.9), x=-329.4, top=-39.2, deep=7, paint=2, at=(-2.1, 2.0), wide=.8, high=2.1, hood=True, eave=1.9),
    'S079': dict(y=(-526.3, -516.9), x=-329.4, top=-38.6, deep=7.8, paint=1, at=(-2.2, 2.4), wide=.85, high=2.2, hood=True, slot=.2, eave=2.1),
    'S1069': dict(y=(-514.9, -508.3), x=-328.6, top=-38.6, deep=8, paint=2, at=(-1.6, 1.6), wide=.7, high=1.8, eave=1.8),
    'S078': dict(y=(-508.0, -500.6), x=-328.3, top=-38.1, deep=8, paint=2, at=(-1.7, 1.7), wide=.85, high=2.0, eave=2.0),
    'S1900': dict(y=(-500.3, -492.4), x=-328.0, top=-42.75, deep=8, paint=1, at=(), wide=1, high=1, eave=.9),
    'S081': dict(y=(-492.1, -481.3), x=-327.85, top=-36.9, deep=18.5, paint=1, at=(-2.8, 0, 2.8), wide=.75, high=2.3, eave=3.4),
    'S076': dict(y=(-476.4, -465.9), x=-327.5, top=-38.7, deep=9, paint=2, at=(-2.7, 0, 2.7), wide=.85, high=2.0, brackets=5, eave=2.2),
    'S077': dict(y=(-463.8, -455.4), x=-327.3, top=-40.9, deep=13.4, paint=2, at=(-1.9, 1.9), wide=.75, high=1.3, brackets=4, eave=2.7, trim=1),
}


def between(y, k):
    """Column k of WALK at a station."""
    for a, b in zip(WALK, WALK[1:]):
        if b[0] <= y <= a[0]:
            return a[k]+(b[k]-a[k])*(y-a[0])/(b[0]-a[0])
    return WALK[0 if y > WALK[0][0] else -1][k]


def pieces(f, *rows):
    for p in rows:
        x, y, turn = p.get('on', (0, 0, 0))
        kinds[p['kind']].draw(f.offset(x, y, turn), p)


def top_of(t, y):
    """The boards clear the ground where the fill of the model is higher."""
    a, b = between(y, 1), between(y, 2)
    return max(between(y, 3), *(t.land(a+(b-a)*k/4, y)+.09 for k in range(5)))


def walk(t):
    """Planks across on stringers and posts, open below. Returns level steps for the walker."""
    t.rotate()
    entries = {}
    end, step = WALK[-1][0], 2.4
    n = ceil((WALK[0][0]-end)/step)
    r = Random(187868)
    for j in range(n):
        y, v = (WALK[0][0]+(end-WALK[0][0])*k/n for k in (j, j+1))
        (a, b, z), (c, e, h) = [(between(q, 1), between(q, 2), top_of(t, q)) for q in (y, v)]
        t.chunk()
        t.face(48, (a, y, z), (b, y, z), (e, v, h), (c, v, h), ao=23)
        for x, u in ((a, c), (b, e)):
            t.face(16, (x, y, z), (u, v, h), (u, v, h-.24), (x, y, z-.24), ao=18)
            low, base = t.land(x, y), t.land(u, v)
            if z-low > .3:
                # Dark under the walk, a little behind its edge.
                s = .12 if x == a else -.12
                t.face(5, (x+s, y, z-.2), (u+s, v, h-.2), (u+s, v, base-.1), (x+s, y, low-.1), ao=12)
            t.box(16, x+(.08 if x == a else -.08), y, low-.3, .16, .16, z-low+.05)
        for k in range(9):
            q, w = (y+(v-y)*m/9 for m in (k, k+.95))
            f, g = k/9, (k+.95)/9
            lift, tint = r.uniform(.012, .03), r.choice((18, 20, 22, 24, 26))
            t.chunk((a+b)/2, q, 2)
            t.face(48, (a+(c-a)*f, q, z+(h-z)*f+lift), (b+(e-b)*f, q, z+(h-z)*f+lift),
                   (b+(e-b)*g, w, z+(h-z)*g+lift), (a+(c-a)*g, w, z+(h-z)*g+lift), ao=tint, uv=True)
        site = entries.setdefault(f'walk {j//7}', dict(origin=[(a+b)/2, y-8], axis=[1, 0], treads=[]))
        x, o = site['origin']
        site['treads'].append([round(q, 3) for q in (max(a, c)-x, min(b, e)-x, (y+v)/2-o, (z+h)/2+.01, (y-v)/2+.01)])
    # A planked slope down to Marion, which lies below the walk. G shows the edge
    # of the walk and lower ground behind it here. The slope itself is inferred.
    y, half, n = -317.7, 1.7, 14
    x, z = between(y, 2)+.05, top_of(t, y)-.03
    far = -298.6
    low = t.land(far, y)+.06
    at = lambda k: (x+(far-x)*k/n, z+(low-z)*k/n)
    treads = []
    for k in range(n):
        (a, h), (b, g) = at(k), at(k+1)
        t.chunk()
        t.face(48, (a, y-half, h), (b, y-half, g), (b, y+half, g), (a, y+half, h), ao=21)
        for s in (-half, half):
            t.face(16, (a, y+s, h), (b, y+s, g), (b, y+s, g-.25), (a, y+s, h-.25), ao=16)
        if k % 4 == 0 and h-t.land(a, y) > .4:
            for s in (-half+.1, half-.1):
                t.box(16, a+.1, y+s, t.land(a, y)-.3, .15, .15, h-t.land(a, y)+.1)
        treads.append([round(q, 3) for q in (a-x, b-x, 0, (h+g)/2, half)])
    treads[0][0] = -.35     # Meets the last plank of the walk.
    entries['Marion'] = dict(origin=[x, y], axis=[1, 0], treads=treads)
    t.chunk()
    return entries


def edges(t):
    """Rail, boards and pickets along the lot side of the walk, on its boards."""
    s, line = t.street, lambda y: between(y, 2)-.12

    def run(y, v, paint, style, height):
        for a, b in zip(marks := [y, *(q[0] for q in WALK if v < q[0] < y), v], marks[1:]):
            s.panel(line(a), a, line(b), b, paint, style, height, lambda x, q: top_of(t, q), True)
    kept, s.rng = s.rng, Random(187869)
    run(-231, -244.6, 1, 'rail', 1.05)          # A
    run(-291.5, -299, 16, 'picket', 1.1)        # G, before the stepped front
    for a, b in ((-365.6, -373), (-374.6, -388)):
        run(a, b, 1, 'boards', 1.5)             # G and S
    run(-389.6, -396.5, 16, 'picket', 1.1)
    run(-396.5, -401, 16, 'picket', 1.1)
    s.rng = kept
    # G has laths crossed over the south part of the boards.
    for k in range(18):
        y = -380+.444*-k
        x, z = line(y), top_of(t, y)+1.5
        t.chunk(x, y, 1)
        for p, q in ((0, .42), (.42, 0)):
            t.pole(1, (x, y, z+p), (x, y-.444, z+q), .024, None, 4)
        if k % 9 == 0:
            t.chunk()
            t.box(1, x, y, z-.1, .1, .1, .62)
    t.chunk()
    t.face(54, (line(-380), -380, top_of(t, -380)+1.86), (line(-388), -388, top_of(t, -388)+1.86),
           (line(-388), -388, top_of(t, -388)+1.95), (line(-380), -380, top_of(t, -380)+1.95), ao=1)


def stepped(t):
    # S460. F shows one front in three steps, highest in the middle, and the
    # clapboards of its north wall. A looks along that wall and gives the plane.
    f = Front(t, -303.15, -250.7, W)
    z, w, deep = -46.45, 9.4, 9
    middle, half = -.65, 2.45
    a, b, c, d = shell(f, w-.3, deep, z, -43.8, -42.45, 1, 1, falsefront=True)
    f.start()
    for lo, hi, top in ((-w/2, middle-half, -43.65), (middle-half, middle+half, -41.95), (middle+half, w/2, -43.6)):
        f.b(1, (lo+hi)/2, .05, z+2.2, hi-lo, .2, top-z-2.2)
        f.b(2, (lo+hi)/2, -.1, top-.05, hi-lo+.06, .26, .1)
    f.door(middle, z, 2)
    for u in (-1.75, 1.75):
        f.window(middle+u, z+.75, .85, 1.75, u > 0, 2, 16, 2, 4, False)
    d.window(0, z+.8, .8, 1.5, False, 2, 16, 2, 4, False)
    b.window(-1, z+.8, .8, 1.5, False, 2, 16, 2, 4, False)
    c.window(0, z+.8, .8, 1.3, False, 2, 16, 2, 4, False)


def veranda(t):
    # S069. The gable reaches over a deep porch that turns along the south
    # wall, in G and S. The ends of the porch in the lot are estimates.
    x, y, peak = t.CP[327]
    z, low, wide = -47.4, -43.75, 7.7
    wall = -298.98
    f = Front(t, x, y, W)
    deep = wall-x
    f.start()
    drop = .72
    half = wide/2
    f.face(1, (-half, .05, peak-drop*half), (half, .05, peak-drop*half), (0, .05, peak-.08))
    f.b(1, 0, .06, low-.1, wide, .16, peak-drop*half-low+.12)
    for s in (-1, 1):
        f.face(15, (0, -.25, peak), (0, deep+.2, peak), (s*(half+.35), deep+.2, peak-drop*(half+.35)), (s*(half+.35), -.25, peak-drop*(half+.35)))
        f.line(1, (0, -.26, peak-.08), (s*(half+.35), -.26, peak-drop*(half+.35)-.08), .09, None, 4)
    f.b(22, 0, deep/2, z-.2, wide, deep, .2)
    f.b(5, 0, .14, z-1.6, wide-.2, .08, 1.4)
    for u in (-half+.1, -1.3, 1.3, half-.1):
        f.b(1, u, .1, z, .15, .15, low-z)
        f.b(16, u, .1, z-1.9, .16, .16, 1.7)
    f.window(0, peak-2.05, .7, 1.2, False, 4, 16, 2, 4, False)
    side = f.offset(half, 0)
    side.start()
    side.face(15, (0, 0, low+.35), (0, 9, low+.35), (1.9, 9, low), (1.9, 0, low))
    side.b(22, .95, 4.5, z-.2, 1.9, 9, .2)
    side.b(1, 1.85, 4.5, low-.18, .1, 9, .18)
    for v in (.1, 3, 6, 8.9):
        side.b(1, 1.82, v, z, .13, .13, low-z)
        side.b(16, 1.82, v, z-1.9, .15, .15, 1.7)
    # Planks cross from the walk.
    f.b(22, 0, -1.55, z-.16, 1.6, 3.1, .16)
    f.start(1)
    for s in (-.8, .8):
        for v in (-.1, -1.5, -3):
            f.b(1, s, v, z-.2, .1, .1, 1.15)
        f.line(1, (s, 0, z+.9), (s, -3, z+.9), .05, None, 4)
    return dict(origin=[x, y], axis=[1, 0], treads=[[-3.1, 0, 0, z, .8], [0, deep, 0, z, half]])


def shop(t, q):
    """Frame shop on the west side with a square front, a roof behind it and a canopy on posts."""
    lo, hi = q['y']
    w, z = hi-lo, t.land(q['x'], (lo+hi)/2)+.35
    f = Front(t, q['x'], (lo+hi)/2, E)
    paint, trim, top = q['paint'], q.get('trim', 4), q['top']
    eave = top-q['eave']
    _, south, back, north = shell(f, w-.1, q['deep'], z, eave, min(top-.25, eave+.24*w), paint, trim, falsefront=True)
    f.start()
    f.b(paint, 0, .06, eave-.2, w, .22, top-eave+.1)
    f.start(1)
    for k in range(int((top-eave)/.2)):
        f.b(paint, 0, -.06, eave+k*.2, w, .02, .016, 14)
    pieces(f, dict(kind='cornice', x=[-w/2, w/2], top=top, out=.42, high=.34, brackets=q.get('brackets', 0), drop=.55, end=.1, trim=trim))
    display(f, w, z, trim, False)
    cover = z+3.42
    sill = min(cover+.95, eave-q['high']-.05) if q['high'] < 1.5 else cover+.8
    for k, u in enumerate(q['at']):
        f.window(u, sill, q['wide'], q['high'], k == 1, trim, 16, 2, 4, q.get('hood', False))
    if 'staff' in q:
        # E: a tall staff behind the cornice, with a brace down to the roof.
        f.start()
        f.line(22, (0, .45, eave-.1), (0, .45, top+q['staff']), .055, n=6)
        f.line(22, (0, .45, top+2.2), (0, 4.2, min(top-.25, eave+.24*w)), .035, n=4)
    if 'slot' in q:
        f.start()
        f.b(5, q['slot'], -.05, sill+.9, .3, .06, .9)
    for side in (south, north):
        for u in (-q['deep']/4, q['deep']/4):
            side.window(u, cover+.7, .8, 1.5)
    back.window(0, z+1, .9, 1.6)
    canopy(f, w, cover, max(2, round(w/2.9)), 16, 2.5)
    return f, z


def low_shops(t):
    # H looks over these from Mill: a shop with a bracketed front one storey
    # high, then a gabled one with narrow windows.
    f = Front(t, -327.5, -577.6, E)
    z = t.land(f.x, f.y)+.3
    _, south, back, north = shell(f, 7.1, 9, z, z+2.75, z+3.35, 2, 4, falsefront=True)
    f.start()
    f.b(2, 0, .06, z+2.6, 7.2, .22, 1.05)
    pieces(f, dict(kind='cornice', x=[-3.6, 3.6], top=z+3.75, out=.4, high=.3, brackets=5, drop=.45, end=.1))
    display(f, 7.2, z, 4, False)
    canopy(f, 7.2, z+2.75, 3, 16, 3.2)
    back.window(0, z+1, .9, 1.4)
    g = Front(t, -327.5, -569.85, E)
    z = t.land(g.x, g.y)+.3
    a, south, back, north = shell(g, 8, 9.6, z, z+3.6, z+5.45, 22, 4)
    for u in (-2.6, -.95, .95, 2.6):
        a.window(u, z+.8, .6, 1.9, False, 4, 16, 2, 4, False)
    a.door(0, z, 4)
    for u in (-2.5, 2.5):
        south.window(u, z+.9, .8, 1.5)
    back.window(0, z+1, .9, 1.4)


def market(t):
    # S2024. H looks at the south side of this low shop with a hipped roof, next
    # to the bracketed one. Its eave and its hip meet the line of the street front
    # there. A board roof on posts goes round it, as far as the open roof that the
    # map of 1884 draws at the same corner. H gives both boards and their words.
    f = Front(t, -328.2, -583.4, E)
    z = t.land(f.x, f.y)+.2
    _, south, back, north = shell(f, 4.5, 8, z, -48.3, -46.65, 22, 4, hip=True)
    south.start()
    south.b(5, -1.6, -.04, z+.5, 3.6, .1, 1.7)
    south.b(16, -1.6, -.2, z+.45, 3.8, .4, .08)
    f.start()
    f.b(5, .2, -.04, z+.3, 1.9, .1, 1.9)
    x, far, y, end = -325.6, -336, -581.8, -592.7
    wall, low, high = -585.65, -48.95, -48.5
    t.rotate()
    t.chunk()
    t.face(16, (x, y, low), (f.x, y, high), (f.x, wall, high), (x, end, low))
    t.face(16, (x, end, low), (f.x, wall, high), (far, wall, high), (far, end, low))
    t.box(16, x, (y+end)/2, low-.2, .1, y-end, .19)
    t.box(16, (x+far)/2, end, low-.2, x-far, .1, .19)
    posts = [(x, y-.1), (x, -585.3), (x, -589), (x, end), (-327.8, end), (-330.3, end), (-332.8, end), (far, end)]
    for a, b in posts:
        h = t.land(a, b)
        t.box(16, a, b, h-.2, .16, .16, low-h)
        t.block(a, b, .2, .2)
    for (a, b), (c, d) in zip(posts[3:], posts[4:]):
        t.box(1, (a+c)/2, b, t.land(a, b)+1, abs(c-a), .06, .14)
    for word, a, w, v, top, high in (('UNION MARKET', -329.0, 1.9, -592.9, -46.1, .42), ('UNION MARKET', -328.9, 2.1, -591.2, -49.2, .42)):
        t.box(1 if top > -48 else 22, a, v, top-high-.05, w+.12, .07, high+.1)
        t.bins[t.tile][2].append([word, a, v-.05, top, 'S', w, high, 0])
    for a, top, lean in ((-327.85, -45.1, 0), (-327.2, -45.9, .25)):
        h = t.land(a, -593)
        t.pole(39, (a, -593, h-.3), (a+lean, -593, top), .13, .1)
        t.block(a, -593, .28, .28)
    t.chunk()


def corner(t):
    # S1902. C, H and R meet within half a metre on the south-west corner of this
    # white shop at Front and Cherry. R looks at its south wall in January 1880.
    # The front has its own cornice, and the entrance is an open bay behind it.
    f = Front(t, -307.35, -492.1, W)
    z = t.land(f.x, f.y)+.4
    top, eave, ridge = -41.75, -43.65, -41.85
    _, south, back, north = shell(f, 6.2, 5.4, z, eave, ridge, 1, 4, falsefront=True)
    f.start()
    f.b(1, 0, .06, eave-.4, 6.3, .5, top-eave+.4)
    pieces(f, dict(kind='cornice', x=[-3.15, 3.15], top=top, out=.42, high=.3, end=.35))
    f.start()
    f.b(4, 0, -.2, top-1.05, 5.3, .06, .5)
    f.b(2, 0, -.22, top-.95, 5.1, .06, .35)
    f.window(.3, z+3.6, .6, 1.5, False, 4, 16, 2, 4, False)
    display(f, 6.2, z, 4, False)
    # R: a tall sash near the street, a boarded opening, and a lower white wall
    # that carries on along Cherry.
    south.window(-.65, z+.75, .85, 1.55)
    south.start()
    south.b(2, 1.6, -.03, z+.75, .85, .06, .8)
    low = f.offset(3.1, 7.5, E)
    low.start()
    low.b(1, 0, .06, t.land(low.x, low.y)-.4, 4.2, .12, -44.55-t.land(low.x, low.y)+.4)
    low.b(4, 0, .06, -44.55, 4.3, .2, .08)
    low.block(0, .06, 4.2, .12)


def strip(t):
    # S1903. C shows a strip of boarded front with a panel between the hardware
    # shop and the corner. How far it runs behind the corner shop is not known.
    f = Front(t, -306.5, -485.2, W)
    z = t.land(f.x, f.y)+.4
    shell(f, 7.1, 7, z, -42.6, -41.9, 1, 4, falsefront=True)
    f.start()
    f.b(1, 0, .06, -43.3, 7.1, .16, 2.1)
    f.b(4, 0, -.03, -41.24, 7.1, .2, .1)
    f.b(4, 2.2, -.04, -42.75, 2.2, .06, .95)
    f.b(2, 2.2, -.06, -42.65, 2, .06, .75)
    display(f, 7.1, z, 4, False)


def hardware(t):
    # S086. C and H meet within 3 cm on the south end of its gallery roof and on
    # the board hung over the walk. The parapet is higher over the south part.
    mid, w = -476.4, 9.9
    f = Front(t, -306.3, mid, W)
    z = t.land(f.x, mid)+.4
    top = -39.9
    _, south, back, north = shell(f, w-.1, 9, z, top-1.7, top-.2, 24, 4, falsefront=True)
    f.start()
    f.b(24, 0, .06, top-1.9, w, .22, 1.9)
    f.b(4, 0, -.05, top-.08, w+.2, .4, .14)
    f.b(22, 1.3, .02, top, 7.1, .16, 2.2)    # Between C and H, which differ by 1 m
    display(f, w, z, 4, True)
    # A low roof on bent braces stands over a deck, with the upper windows between.
    floor, out, roof = -44.05, 2.5, -42.65
    for u in (-3.7, -1.25, 1.25, 3.7):
        f.window(u, floor+.15, 1, 1.05, u < -3, 4, 16, 2, 4, False)
    f.start()
    f.b(22, 0, -out/2, floor-.2, w, out, .2)
    f.b(4, 0, -out, floor-.3, w, .12, .3)
    f.face(15, (-w/2-.1, -out-.1, roof), (w/2+.1, -out-.1, roof), (w/2+.1, 0, roof+.3), (-w/2-.1, 0, roof+.3))
    f.b(4, 0, -out, roof-.18, w, .14, .18)
    n = 4
    for k in range(n+1):
        u = (w-.2)*(k/n-.5)
        f.b(4, u, -out+.05, z-.2, .15, .15, roof-z)
        for s in (-1, 1):
            if 0 <= k+s <= n:
                # The braces are bent, so each is two short pieces.
                f.line(4, (u, -out, roof-.95), (u+s*.3, -out, roof-.45), .05, None, 4)
                f.line(4, (u+s*.3, -out, roof-.45), (u+s*.95, -out, roof-.18), .05, None, 4)
    # C shows the arch at the south end from below.
    u = (w-.2)/2
    for p, s in ((-out, 1), (0, -1)):
        f.line(4, (u, p, roof-.95), (u, p+s*.35, roof-.4), .05, None, 4)
        f.line(4, (u, p+s*.35, roof-.4), (u, p+s*1.1, roof-.15), .05, None, 4)
    f.block(0, -.35, w, .7)
    back.window(0, z+1, .9, 1.6)


def upper(t):
    """The walk and poles that G shows on the hill north of Madison."""
    s = t.street
    kept, s.rng = s.rng, Random(187870)
    s.boards(-307.3, -108, -306.3, -45, 2.6)
    s.rng = kept
    for x, y in ((-315.7, -154.3), (-314.2, -188.4)):
        h = t.land(x, y)
        t.chunk()
        t.pole(39, (x, y, h-.4), (x, y, h+7.9), .15, .086)
        t.block(x, y, .28, .28)
    tree(t, -304.6, -172, 13.1, 2, .34)
    tree(t, -309.5, -158.5, 2.6, 5, .75)
    t.chunk()


def covered(t):
    # The covered walk of Cherry to James reaches the fronts of S202, which
    # stand farther back than the shops south of it.
    kept, t.street.rng = t.street.rng, Random(187871)
    t.street.boards(-307.3, -515.2, -307.3, -527.5, 2.4)
    t.street.rng = kept


def build(t):
    t.rotate()
    t.chunk()
    covered(t)
    porch = veranda(t)
    stepped(t)
    for key, q in WEST.items():
        shop(t, q)
    low_shops(t)
    market(t)
    corner(t)
    strip(t)
    hardware(t)
    # A cloth or board sign hangs over the west walk in C, and its words are clear.
    t.rotate()
    t.chunk()
    t.box(1, -325.45, -494, -44.67, 3.8, .1, .5)
    for sign, side in ((-1, 'S'), (1, 'N')):
        t.bins[t.tile][2].append(['BOOTS & SHOES', -325.45, -494+sign*.066, -44.42, side, 3.6, .42, 0])
    t.pole(16, (-323.6, -494, t.land(-323.6, -494)-.2), (-323.6, -494, -44.1), .07, None, 4)
    # H has a board for baths by the dark store.
    t.box(1, -327.45, -551.2, -47.2, 1.5, .08, .38)
    for sign, side in ((-1, 'S'), (1, 'N')):
        t.bins[t.tile][2].append(['BATHS', -327.45, -551.2+sign*.056, -47.01, side, 1.4, .32, 0])
    t.pole(16, (-327.45, -551.2, -46.82), (-327.45, -551.2, -46.4), .02, None, 4)
    # A barber's pole with a ball on top. The lines of sight of E and H meet within
    # 3 cm. E shows its dark stripe.
    x, y, top = -326.16, -538.44, -44.6
    z = t.land(x, y)
    t.chunk()
    t.pole(1, (x, y, z-.2), (x, y, top-.25), .13, .13, 12)
    t.pole(1, (x, y, top-.25), (x, y, top), .17, .09, 8)
    ring = lambda k, h: (x+.14*cos(k*pi/6), y+.14*sin(k*pi/6), h)
    for k in range(24):
        low, step = z+.5+k*.11, .11
        t.face(13, ring(k, low), ring(k+1, low+step), ring(k+1, low+step+.42), ring(k, low+.42))
    t.block(x, y, .3, .3)
    t.chunk()
    entries = walk(t)
    edges(t)
    upper(t)
    t.rotate()
    t.chunk()
    return dict(entries, S069=porch)
