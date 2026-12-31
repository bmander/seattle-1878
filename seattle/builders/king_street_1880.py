"""King Street and the railroad yard as Peiser saw them in the summer of 1880 (AS, AT)
and about 1881 (AL). peninsula.py calls this for the buildings of its schedule that
have a row here, and once at its end for what stands between them.

A row of ROWS has the fields of a record in data/houses/, see houses.py, and is drawn
by the same code. Its place is in metres east of Commercial and north of Mill. Sizes and
places come from the roof and wall corners of the photographs, cameras fixed.
What is loose in the yard on that day goes with the thing yard:1880 in things.json.
"""
from math import ceil, cos, hypot, pi, sin
from random import Random

DECK = -51.16
WEST = -90        # a front that faces west, in degrees from one that faces south
YARD_1880 = 'yard:1880'
STREET_1881 = 'wharf:king-street'
MILL = 'mill:king'
LOGS = 'logs:1880'

PALE, GREY = [21, 31], [14, 24]


def eave_blocks(wide, wall, rise, over, lap, n):
    """Small brackets under the rake of a gable, one row on each side of the ridge."""
    out = {}
    for side in (-1, 1):
        for i in range(n):
            s = (i+.5)/n
            x, z = wide/2+side*(wide/2+over)*s, wall+rise*(1-s)-.33
            out[f'bracket {side} {i}'] = dict(kind='plank', a=[x, -lap+.02, z], b=[x, -.02, z], wide=.12, high=.2, paint=16)
    return out


def depot():
    wide, wall, rise = 7.34, 7.73, 1.89
    over = dict(high=.24, side=.17, out=.17)
    frame = dict(trim=16, hood=over, panes=(2, 2))
    looks = dict(
        roof=[25, 31],
        set={'roof': dict(over=.55, lap=.5, ends=.5), **{f'opening {i}': frame for i in range(1, 5)}},
        # The lower half of both windows beside the door is white in AS.
        add=eave_blocks(wide, wall, rise, .55, .5, 8) | {
            'stack 1': dict(kind='chimney', x=wide/2, y=8.4, z=[wall+rise-.5, wall+rise+1.6], wide=.5),
            'stack 2': dict(kind='chimney', x=wide/2, y=20.5, z=[wall+rise-.5, wall+rise+1.6], wide=.5),
            'blind 3': dict(kind='sheet', at=[[1.82, -.13, 1.16], [2.62, -.13, 1.16], [2.62, -.13, 2.1], [1.82, -.13, 2.1]], paint=2),
            'blind 4': dict(kind='sheet', at=[[4.71, -.13, 1.2], [5.51, -.13, 1.2], [5.51, -.13, 2.1], [4.71, -.13, 2.1]], paint=2),
            'transom': dict(kind='windows', at=[.68], sill=2.55, high=.6, wide=.78, trim=16, panes=(1, 1)),
            'door': dict(kind='opening', x=[.28, 1.08], z=[.05, 2.45], door=True, trim=16)})
    side = [dict(side=s, at=round(23.65*(j+.5)/7, 2), wide=.85, sill=4.98, high=1.75) for s in ('left', 'right') for j in range(7)]
    side += [dict(side=s, at=round(23.65*(j+.5)/7, 2), wide=.85, sill=1.1, high=1.75) for s in ('left', 'right') for j in (0, 2, 3, 4, 6)]
    side += [dict(side=s, at=round(23.65*(j+.5)/7, 2), wide=2.32, sill=0, high=2.69, hatch=True) for s in ('left', 'right') for j in (1, 5)]
    front = [dict(side='front', at=2.16, wide=.86, sill=4.98, high=2.13), dict(side='front', at=5.12, wide=.86, sill=4.98, high=2.13),
             dict(side='front', at=2.22, wide=.8, sill=1.13, high=2.05), dict(side='front', at=5.11, wide=.8, sill=1.17, high=2.03)]
    return dict(at=[105.85, -365.09], size=[wide, 23.65], turn=-88.71, wall=wall, rise=rise, floor=DECK, front='house', storeys=2, paint=2, trim=2,
                piles=4.2, blank=['front', 'left', 'right'], openings=front+side, looks=looks)


def engine_house():
    # Windows in the west wall: the first eight from AS, those farther south from AQ and AT.
    row = [1.4, 3.3, 7.0, 9.85, 13.15, 15.1, 16.3, 18.0, 20.1, 21.9, 23.6, 27.1, 28.9, 30.5, 32]
    sash = [dict(side='right', at=x, wide=.75, sill=1.9, high=1.3) for x in row]
    sash += [dict(side='left', at=round(33-x, 2), wide=.75, sill=1.9, high=1.3) for x in row]
    doors = [dict(side='front', at=x, wide=3.2, sill=0, high=3.4, hatch=True, trim=16) for x in (3.1, 9.3)]
    looks = dict(boards=True, tone=[8, 15], roof=[12, 18], eaves=16,
                 set={f'opening {i+1}': dict(trim=16, panes=(3, 4)) for i in range(len(sash))},
                 add={'monitor': dict(kind='walls', x=[5.5, 6.9], y=[14.6, 17.3], z=[6.0, 6.72], paint=22, trim=16, footing=False),
                      'monitor roof': dict(kind='plank', a=[6.2, 14.25, 6.72], b=[6.2, 17.65, 6.72], wide=2.0, high=.14, paint=16)})
    return dict(at=[142, -397.51], size=[12.4, 33], turn=180, wall=3.95, rise=2.25, floor=DECK, piles=4.2,
                blank=['front'], openings=sash+doors, looks=looks)


def shop():
    wide, deep = 7.39, 11.59
    looks = dict(boards=True, tone=[10, 16], wide=.3, roof=PALE, course=.17, eaves=16,
                 set={'roof': dict(over=.28, lap=.21, ends=.21), 'opening 1': dict(panes=(3, 4), trim=16), 'opening 2': dict(panes=(3, 4), trim=16)},
                 add={'pipe': dict(kind='spar', a=[2.24, 2.68, 4.2], b=[2.24, 2.68, 6.85], thick=.29, paint=36, sides=9),
                      # Two narrow troughs of boards lie down the south slope.
                      **{f'trough {n} {k}': dict(kind='plank', a=[x0, y0+dy, z0], b=[x1, y1+dy, z1], wide=.1, high=.13, paint=16)
                         for n, (x0, y0, z0, x1, y1, z1) in enumerate(((2.82, 7.6, 4.88, 1.46, 7.45, 3.99), (2.7, 4.1, 4.8, 1.4, 4.1, 3.95)), 1)
                         for k, dy in enumerate((-.17, .17))},
                      # A sawhorse leans at the second window.
                      'trestle 1': dict(kind='plank', a=[-1.3, 5.2, 0], b=[-.12, 3.6, 1.75], wide=.12, high=.12, paint=22),
                      'trestle 2': dict(kind='plank', a=[-1.3, 2.7, 0], b=[-.12, 3.6, 1.75], wide=.12, high=.12, paint=22)})
    return dict(at=[3.31, -349.03], size=[wide, deep], turn=87.14, wall=2.8, rise=2.58, floor=DECK, piles=4.4, blank=['front'],
                openings=[dict(side='left', at=3.65, wide=.93, sill=.4, high=1.95), dict(side='left', at=7.83, wide=.95, sill=.55, high=1.88)], looks=looks)


ROWS = {
 # AQ sees the whole side and gives the heights. In AL the foot is outside the picture, and there the roof comes out .8 m lower.
 408: dict(at=[-46.05, -334.89], size=[4.48, 7.43], turn=0, wall=2.23, rise=1.25, floor=-51.45, blank=['front'],
           looks=dict(boards=True, tone=[8, 22], wide=.24, roof=[19, 31], course=.2, eaves=16, set={'roof': dict(over=.28, lap=.21, ends=.21)},
                      # One new board stands under the ridge in AL.
                      add={'new board': dict(kind='sheet', at=[[1.95, -.05, -.1], [2.4, -.05, -.1], [2.4, -.05, 3.12], [1.95, -.05, 3.12]], tone=25)})),
 409: dict(at=[-30.6, -325.62], size=[5.29, 5.06], turn=WEST, wall=2.19, rise=1.27, floor=-50.15, blank=['front'],
           looks=dict(boards=True, tone=[10, 14], wide=.24, roof=[13, 25], course=.2, eaves=16, set={'roof': dict(over=.28, lap=.21, ends=.21)},
                      add={'slit': dict(kind='windows', at=[2.1], sill=2.0, high=.5, wide=.28, trim=16, panes=(1, 1))})),
 411: dict(at=[12.89, -351.95], size=[2.45, 2.87], turn=0, wall=2.02, rise=1.68, floor=DECK, piles=4.4, blank=['front'],
           looks=dict(boards=True, tone=[10, 15], wide=.24, roof=[17, 27], course=.17, eaves=16, set={'roof': dict(over=.2, lap=.2, ends=.2)})),
 413: shop(),
 414: dict(at=[17.96, -354.27], size=[1.05, 1.82], turn=90, wall=1.48, rise=.65, floor=DECK, blank=['front'],
           looks=dict(boards=True, tone=[11, 16], wide=.2, roof=[29, 31], course=.3, eaves=16, set={'roof': dict(over=.14, lap=.14, ends=.14)})),
 417: dict(at=[-22.61, -257.7], size=[2.34, 4.8], turn=0, wall=1.65, rise=.82, floor=-50.2, roof='flat', front='tank',
           looks=dict(tone=[9, 21], wide=.24, drop=['cornice'], add={})),
 419: depot(),
 420: engine_house(),
 421: dict(at=[104.46, -384.65], size=[6.02, 8.01], turn=WEST, wall=2.83, rise=2.12, floor=DECK, piles=4.2, blank=['front'],
           openings=[dict(side='front', at=1.09, wide=1.03, sill=.06, high=1.03), dict(side='front', at=4.56, wide=.93, sill=.06, high=1.03)],
           looks=dict(boards=True, tone=[19, 22], wide=.24, roof=GREY, course=.2, eaves=16, set={
               'roof': dict(over=.28, lap=.21, ends=.21), 'opening 1': dict(trim=4, panes=(3, 2)), 'opening 2': dict(trim=4, panes=(3, 2))},
               # Both windows have a broad white frame.
               add={f'frame {i} {k}': dict(kind='plank', a=[x-w, -.06, z], b=[x+w, -.06, z], wide=.05, high=.2, paint=4)
                    for i, (x, w) in enumerate(((1.09, .72), (4.56, .72)), 1) for k, z in enumerate((-.14, 1.12))}
               | {f'jamb {i} {k}': dict(kind='walls', x=[x+s*.62-.1, x+s*.62+.1], y=[-.085, 0], z=[-.1, 1.2], paint=4, trim=4, footing=False)
                  for i, x in enumerate((1.09, 4.56), 1) for k, s in enumerate((-1, 1))})),
 422: dict(at=[110.68, -391.5], size=[4.26, 5.99], turn=WEST, wall=2.95, rise=1.25, floor=DECK, piles=4.2, blank=['front'], paint=2, trim=2,
           openings=[dict(side='front', at=2.75, wide=.62, sill=.1, high=.95)],
           looks=dict(roof=GREY, eaves=2, set={'opening 1': dict(trim=16, on=[0, -.14, 0])},
                      add={'false front': dict(kind='walls', x=[-.04, 4.3], y=[-.14, .02], z=[0, 3.52], paint=2, trim=2, footing=False),
                           'cap': dict(kind='plank', a=[-.22, -.1, 3.5], b=[4.48, -.1, 3.5], wide=.3, high=.12, paint=2)})),
}


def lean_shed(row):
    """The small shed of AL behind the Felker House: its roof falls west, so it is built of single pieces."""
    (w, d), low, high = row['size'], row['wall'], row['wall']+row['rise']
    boards = dict(kind='uprights', foot=-.3, wide=.24)
    at = lambda *q: [list(p) for p in q]
    row['looks']['add'] = {
        'west': boards | dict(on=[0, d, -90], x=[0, d], line=[[0, low], [d, low]], tone=[30, 31]),
        'south': boards | dict(x=[0, w], line=[[0, low], [w, high]], tone=[9, 20]),
        'east': boards | dict(on=[w, 0, 90], x=[0, d], line=[[0, high], [d, high]], tone=[9, 20]),
        'north': boards | dict(on=[w, d, 180], x=[0, w], line=[[0, high], [w, low]], tone=[9, 20]),
        'top': dict(kind='sheet', at=at((-.3, -.25, low-.06), (w+.15, -.25, high+.09), (w+.15, d+.2, high+.09), (-.3, d+.2, low-.06)), tone=27)}


lean_shed(ROWS[417])


def house(sid, row=None):
    """The building of a row, as houses.py makes them."""
    from seattle import houses
    from seattle.builders.pioneer_place import world
    row = dict(name=f'S{sid}', about='', district='King Street', front='shed', roof='gable', porch='none', storeys=1, paint=22, trim=16, chimneys=0,
               facing='south', evidence=dict(place='photograph', size='photograph', shape='photograph')) | (row or ROWS[sid])
    x, y = world(*row['at'])
    row |= dict(at=[round(x, 3), round(y, 3)], turn=row['turn']-32.5)
    return houses.house(f'S{sid}', row)


def put(t, sid, title, register=None):
    """Draw one of them with its footprint. Without register it does not close the walk of 1878."""
    b = house(sid)
    for x, y, w, d, a in b.footprints():
        if register:
            t.rotate(x, y, a)
            register(x, y, w, d, title)
        else:
            t.footprints.append([x, y, w, d, a])
    b.draw(t)


def yard(t, frame, box, pole, lod, terrain):
    """What AS shows between the buildings, in metres of the district."""
    x, y = frame(0, 0)
    rand = Random(1880)
    F = t.face

    def beam(a, b, wide, high, paint=16, tone=None):
        """A squared timber between the middles of its lower ends."""
        n = hypot(b[0]-a[0], b[1]-a[1])
        u, v = -(b[1]-a[1])/n*wide/2, (b[0]-a[0])/n*wide/2
        low, top = [[(x+q[0]+s*u, y+q[1]+s*v, q[2]+g) for q, s in ((a, -1), (b, -1), (b, 1), (a, 1))] for g in (0, high)]
        k = rand.randrange(0, 100)
        skin = (lambda *q: [(*p, *uv, tone) for p, uv in zip(q, ((90, k), (90, k+90), (130, k+90), (130, k)))]) if tone else (lambda *q: q)
        m = 48 if tone else paint
        for i in range(4):
            F(m, *skin(low[i-1], low[i], top[i], top[i-1]))
        F(m, *skin(*top))

    def cuts(a, b, step):
        n = max(1, ceil(hypot(b[0]-a[0], b[1]-a[1])/step))
        return [tuple(p+(q-p)*i/n for p, q in zip(a, b)) for i in range(n+1)]
    t.mask = 64
    with t.owners.of(YARD_1880):
        # The street along King. AS shows its planks laid as far as the sheds and on a strip
        # along the fence, then bare stringers on caps, with timber lying across them.
        z = DECK
        for u in (8.6, 11.2, 15, 18.7, 22.8, 27, 30.9, 35, 39.3, 43.4, 48, 51):
            north = -357.3 if u < 30 else -351.2
            lod(u, -358, 1)
            beam((u, -362.6, z-.62), (u, north, z-.62), .34, .3, tone=23)
            for v in range(3 if u < 30 else 5):
                V = -361.8+v*2.4+rand.uniform(-.2, .2)
                pole(39, (u, V, -55.4), (u, V, z-.62), .17, None, 7)
        for v, u0, tone in ((-361.75, 8.2, 14), (-359.9, 8.8, 20), (-357.6, 9.8, 17), (-355.1, 31, 24), (-352.4, 34, 24)):
            line = cuts((u0, v, z-.32), (51.3, v+(-.35 if v < -361 else 0), z-.32), 6.2)
            for a, b in zip(line, line[1:]):
                lod(*a[:2], 1)
                beam(a, b, .26, .3, tone=min(31, tone+rand.randrange(4)))
        # Loose joists across the open part. The white ends are new wood.
        for i in range(34):
            u, v = 13+36*i/34+rand.uniform(-.5, .5), rand.choice((-361.4, -359.6, -357.4))
            if u < 30 and v > -358:
                continue
            lod(u, v, 1)
            beam((u, v, z-.05), (u+rand.uniform(-.25, .25), v+rand.uniform(1.7, 2.4), z-.05), .22, .1, tone=rand.choice((27, 25, 22, 18)))
        for i in range(30):
            u, v = rand.uniform(12, 40), rand.uniform(-360.9, -357.8)
            lod(u, v, 1)
            beam((u, v, z), (u+rand.uniform(2.5, 6), v+rand.uniform(-.5, .5), z+.06), .24, .06, tone=rand.randrange(15, 29))
        # The pile of round timber in the middle.
        lod(26, -357, 1)
        for i in range(14):
            v, h = -358.6+.3*(i % 6), z+.2+.24*(i//6)
            pole(39, (24.5+rand.uniform(-.4, .4), v, h), (27.8+rand.uniform(-.6, .6), v+rand.uniform(-.1, .1), h), .13, None, 7)
        # Squared timber beside the shop, as it lies in the picture.
        lod(0, -355, 1)
        for (a, b, c, d), wide, high, base in (((-3.1, -353.6, 7.2, -354.2), .42, .45, 0), ((-2.6, -353.9, 5.6, -354.4), .36, .34, .45), ((-3.2, -354.9, 5.5, -354.9), .36, .4, 0),
                                               ((-3.7, -355.5, 2.6, -356.1), .32, .32, 0), ((-3.6, -356.2, 1.4, -356.8), .3, .32, 0), ((-3.5, -356.9, -.6, -358.5), .3, .12, 0),
                                               ((-4.1, -357.7, -.8, -359.2), .3, .12, 0), ((-4.5, -360, 3.1, -359.6), .36, .26, 0), ((-4.8, -360.6, 3.8, -360.2), .34, .26, 0), ((-4.1, -361.2, 2.1, -360.9), .3, .22, 0)):
            beam((a, b, z+base), (c, d, z+base), wide, high, tone=rand.randrange(13, 22))
        for i in range(26):
            u, v, turn = rand.uniform(7.4, 11.5), rand.uniform(-356.4, -354.8), rand.uniform(0, pi)
            r = rand.uniform(.3, 1)
            beam((u, v, z+rand.uniform(0, .3)), (u+cos(turn)*r, v+sin(turn)*r, z+rand.uniform(0, .3)), .16, .05, tone=rand.randrange(18, 31))
        # A sawhorse on the laid planks, and a pole that stands beside it.
        lod(12, -357, 1)
        for a, b in (((11.2, -356.9, z), (11.9, -356.4, z+1)), ((12.4, -356.9, z), (11.9, -356.4, z+1)), ((10.7, -356.2, z+.95), (13, -356.8, z+.95))):
            pole(22, a, b, .06, None, 4)
        pole(23, (13.6, -359.4, z-.3), (13.6, -359.4, z+1.9), .04, None, 5)
        # Logs that float in the pool.
        for a, b in (((15.7, -363.4), (11.7, -369)), ((4.1, -363.5), (2.6, -366))):
            lod(*a, 1)
            pole(39, (*a, -54.55), (*b, -54.55), .16, .12, 7)
        # Round poles beside the ramp, and timber across the end of the crossing.
        lod(8, -372, 1)
        for i in range(17):
            v, h = -372.9+.16*(i % 7)+.08*(i//7 % 2), z+.08+.14*(i//7)
            pole(39, (3.7+rand.uniform(0, .5), v, h), (12.8+rand.uniform(-.8, .6), v, h), .075, .05, 5)
        lod(65, -359, 1)
        beam((57.5, -358.7, z), (78.9, -359.7, z), .5, .35, tone=15)
        beam((61, -358.9, z), (52.7, -365.6, z), .3, .1, tone=27)
        pole(36, (67, -363.4, z), (67, -363.4, z+1.35), .14, None, 8)
        # A post with two struts at the foot of the ramp.
        lod(-6, -372, 1)
        box(22, -6.9, -372.6, z, .17, .17, 2.9)
        box(22, -6.9, -372.6, z+2.75, .3, .3, .22)
        for v in (-373, -372.2):
            pole(22, (-6.9, v, z), (-6.9, -372.6, z+1), .06, None, 4)
        # Sawn lumber in low piles at the edge of the deck south of the tracks.
        for i in range(15):
            u = 77.5+rand.uniform(0, 20)
            v = -383+rand.uniform(-15, 0)
            lod(u, v, 1)
            for k in range(5):
                for j in range(4):
                    a = (u+.32*j+rand.uniform(-.1, .1), v+rand.uniform(-.7, .7), z+.07*k)
                    beam(a, (a[0]+rand.uniform(-.1, .1), a[1]-rand.uniform(4, 6.5), a[2]), .28, .05, tone=rand.randrange(20, 32))
        # Coal cars on the outer track. AS has the row go on over the trestle.
        for i in range(28):
            u, v = 119.8+4.8*i, -372.5+.112*i
            lod(u, v)
            box(16, u, v, z+.75, 4.3, 2.0, .16)
            box(22, u, v, z+.91, 4.2, 1.95, .95)
            box(5, u, v, z+1.8, 4, 1.75, .16)
            for s in (-1.2, 1.2):
                for k in (-.46, .46):
                    pole(5, (u+s, v+k-.07, z+.45), (u+s, v+k+.07, z+.45), .32, None, 10)
    t.mask = 0
    lod()
    t.mask = 64
    with t.owners.of('tree', each=True):
        crown(t, x, y, 91.7, -322.2, terrain(91.7, -322.2), -37.3, 4.9, 11)
        crown(t, x, y, 45, -340, terrain(45, -340), -44.4, 3.9, 12)
    t.mask = 0
    lod()


def mill(t, frame, pole, lod, terrain):
    """The open shed, its chimneys and the logs behind the board of the sash works in AT.
    One picture gives their direction and no distance. They stand 130 metres from the camera as a guess.
    The left chimney is also in AQ of 1882. The two lines of sight cross at 229 metres and agree on
    its top to .6 metres. The other two and the shed are behind the water tower there."""
    x, y = frame(0, 0)
    rand = Random(79)
    z = DECK

    def at(s, f, h):
        """s runs along the gable from its left eave, f away from the camera."""
        return 69.1-.325*s+.946*f, -425.2-.946*s-.325*f, h

    def bar(a, b, thick, paint=22):
        pole(paint, at(*a), at(*b), thick, None, 4)

    def sheet(paint, *q):
        t.face(paint, *[(x+u, y+v, h) for u, v, h in (at(*p) for p in q)])
    wide, deep, eave, ridge = 11, 12, -46.4, -43.9
    t.mask = 64
    with t.owners.of(MILL):
        lod(74, -432)
        sheet(22, (-1, -1, z), (wide+1, -1, z), (wide+1, deep+1, z), (-1, deep+1, z))
        for f in (0, 4, 8, 12):
            for s in (0, wide):
                bar((s, f, -55.4), (s, f, eave), .15)
            # A truss: tie, rafters, king post and two struts.
            bar((0, f, eave), (wide, f, eave), .13)
            for s in (0, wide):
                bar((s, f, eave), (wide/2, f, ridge), .12)
                bar((wide/2, f, eave+.1), ((s+wide/2)/2, f, (eave+ridge)/2), .08)
            bar((wide/2, f, eave), (wide/2, f, ridge), .1)
        for s, o in ((0, -.6), (wide, .6)):
            sheet(16, (s+o, -.7, eave-.27), (wide/2, -.7, ridge+.1), (wide/2, deep, ridge+.1), (s+o, deep, eave-.27))
        # The long dark roof behind it on the left.
        lod(82, -428)
        sheet(16, (-3.6, 17, -43.8), (6.5, 17, -43.8), (6.5, 13, -45.7), (-3.6, 13, -45.7))
        sheet(16, (-3.6, 17, -43.8), (6.5, 17, -43.8), (6.5, 21, -45.7), (-3.6, 21, -45.7))
        sheet(22, (-3.6, 13.3, z), (6.5, 13.3, z), (6.5, 13.3, -45.7), (-3.6, 13.3, -45.7))
        for s in (-3.6, 6.5):
            sheet(22, (s, 13.3, z), (s, 20.7, z), (s, 20.7, -45.7), (s, 17, -43.8), (s, 13.3, -45.7))
        for s in (-3.4, 1.4, 6.3):
            for f in (13.4, 20.6):
                bar((s, f, -55.4), (s, f, z), .15)
        # A thin chimney and a thick one, and the one that two pictures place.
        for s, f, top, thick in ((3.9, 1.5, -39.8, .2), (5.6, 1.2, -40.3, .52)):
            pole(36, at(s, f, z), at(s, f, top), thick, None, 10)
        lod(163.8, -455.3)
        pole(36, (163.8, -455.3, -55.4), (163.8, -455.3, -39.4), .45, None, 10)
    with t.owners.of(LOGS):
        # Logs afloat on both sides. Their number is a guess.
        for (u0, v0), (u1, v1), (u2, v2), (u3, v3), n in (((150, -468), (149, -500), (316, -590), (305, -528), 85), ((151, -433), (150, -462), (290, -505), (318, -439), 50)):
            for i in range(n):
                f, s = rand.random()**1.3, rand.random()
                u = (u0+(u1-u0)*s)*(1-f)+(u3+(u2-u3)*s)*f
                v = (v0+(v1-v0)*s)*(1-f)+(v3+(v2-v3)*s)*f
                a, half = 1.25+rand.uniform(-.25, .25), rand.uniform(3.5, 7)
                h = max(-54.5, terrain(u, v)+.15)
                lod(u, v)
                pole(39, (u-half*cos(a), v-half*sin(a), h), (u+half*cos(a), v+half*sin(a), h), rand.uniform(.22, .4), .2, 6)
    t.mask = 0
    lod()


def crown(t, x, y, u, v, foot, top, radius, look):
    """A dense dark crown that narrows to its top, from cards of leaves."""
    from seattle.trees import look as leaves
    rand = Random(look)
    t.pole(39, (x+u, y+v, foot-.4), (x+u, y+v, foot+(top-foot)*.8), .3, .07, 8)
    n = max(20, round(3.4*(top-foot)))
    for j in range(n):
        s = (j+.5)/n                      # from the lowest boughs to the tip
        h = foot+1.6+(top-foot-2)*s
        r = radius*min(1, 1.7*(1-s))**.7*min(1, .7+1.2*s)
        for i in range(9):
            a = i*.698+j*2.4
            q = r*rand.uniform(.55, 1)
            p = (x+u+cos(a)*q, y+v+sin(a)*q, h+rand.uniform(-.5, .5))
            w = rand.uniform(.8, 1.15)*(.55+.45*(1-s))
            dx, dy, tint = -sin(a)*w, cos(a)*w, leaves(i+j, 'maple', u, v, True)
            t.face(53, (p[0]-dx, p[1]-dy, p[2]-w, 0, 0, tint), (p[0]+dx, p[1]+dy, p[2]-w, 255, 0, tint),
                   (p[0]+dx, p[1]+dy, p[2]+w, 255, 255, tint), (p[0]-dx, p[1]-dy, p[2]+w, 0, 255, tint))


def car(box, face, pole, p, z):
    """The small boxcar of AS: a bowed roof and an open door in its west end."""
    l, r, v, half = 27.85, 33.85, -374.1, 1.09
    low, eave, ridge = z+.72, z+2.36, z+3.0
    m = (l+r)/2
    box(16, m, v, low-.24, r-l+.5, 2.2, .24)
    for s in (-1, 1):
        box(23, m, v+s*(half-.04), low, r-l, .08, eave-low)
        for j in range(1, 14):
            box(16, l+(r-l)*j/14, v+s*half, low, .03, .03, eave-low)
    n = 10
    arc = [(v-(half+.1)*cos(pi*i/n), eave-.02+(ridge-eave)*sin(pi*i/n)) for i in range(n+1)]
    # The ends, the west one with a doorway of .62 m.
    for u, gap in ((l, (v-.23, v+.39)), (r, None)):
        for a, b in ([(v-half, gap[0]), (gap[1], v+half)] if gap else [(v-half, v+half)]):
            face(4, p(u, a, low), p(u, b, low), p(u, b, eave), p(u, a, eave))
        face(4, *[p(u, *arc[i]) for i in (0, 3, 7, 10)])
        face(4, *[p(u, *arc[i]) for i in (3, 4, 6, 7)])
    face(5, p(l+.3, v-.23, low), p(l+.3, v+.39, low), p(l+.3, v+.39, eave), p(l+.3, v-.23, eave))
    box(16, l-.01, v+.08, low, .05, .62, .3)
    box(16, m, v, low, r-l-.1, 2*half-.12, .04)
    for (a, b), (c, d) in zip(arc, arc[1:]):
        face(15, p(l-.18, a, b+.05), p(r+.18, a, b+.05), p(r+.18, c, d+.05), p(l-.18, c, d+.05))
        face(16, p(l-.18, a, b-.04), p(l-.18, c, d-.04), p(l-.18, c, d+.05), p(l-.18, a, b+.05))
    for u in (l+.8, l+1.75, r-1.75, r-.8):
        for s in (-.46, .46):
            pole(5, (u, v+s-.07, z+.5), (u, v+s+.07, z+.5), .34, None, 14)
        pole(16, (u, v-.6, z+.5), (u, v+.6, z+.5), .06, None, 6)
    return m, v, r-l+.4, 2.3


class Hand:
    """What the pieces of waterfront_1878.py need of the town."""
    def __init__(self, t):
        self.face = t.face

    def start(self):
        pass


def shingles(t, a, b, c, d, tone, high=.3, seed=1):
    """A roof in rows. a and b are the ends of its eave, c and d the ends of its ridge above b and a."""
    from seattle.builders.waterfront_1878 import Courses
    Courses().draw(Hand(t), dict(slope=[a, b, c, d], tone=tone, high=high, long=1.1, seed=seed))


def boards(t, a, b, foot, left, right, tone, seed=1, wide=.24):
    """Upright boards from a to b, with the heights of their tops at both ends."""
    rand = Random(seed)
    n = max(1, round(hypot(b[0]-a[0], b[1]-a[1])/wide))
    for i in range(n):
        ink, k = round(tone[0]+(tone[1]-tone[0])*rand.random()**1.3), rand.randrange(0, 120)
        p, q = [(a[0]+(b[0]-a[0])*s, a[1]+(b[1]-a[1])*s, left+(right-left)*s) for s in (i/n, (i+1)/n)]
        t.face(48, (*p[:2], foot, 0, k, ink), (*q[:2], foot, 255, k, ink), (*q, 255, k+120, ink), (*p, 0, k+120, ink))


# The gas works as AS shows them behind their round house, on the level of the wharf.
# The places across the view are measured. The distances are guesses, and so is every depth.
GAS = -52.6
GAS_ROWS = {
 'low shed on the piles': dict(at=[423.5, -299.9], size=[9.0, 4.2], turn=WEST, wall=1.7, rise=2.7, floor=GAS+.36, roof='lean', blank=['front'],
    looks=dict(boards=True, tone=[24, 31], wide=.5, roof=[20, 27], course=.35)),
 'furnace house': dict(at=[456.5, -304.6], size=[8, 9], turn=WEST, wall=5.2, rise=2.0, floor=GAS, blank=['front'],
    openings=[dict(side='front', at=6.1, wide=1.3, sill=.9, high=2.1, hatch=True)],
    looks=dict(boards=True, tone=[7, 13], roof=[22, 31], course=.35, eaves=16,
               add={'stack': dict(kind='walls', x=[2.6, 3.9], y=[-1.4, -.1], z=[0, 10.4], paint=17, trim=17, footing=False)})),
 'long shed': dict(at=[462.2, -313.75], size=[9.1, 7.4], turn=WEST, ridge='across', wall=3.6, rise=3.5, floor=GAS, blank=['front'],
    looks=dict(boards=True, tone=[22, 28], wide=.8, roof=[14, 22], course=.35, eaves=16)),
 'lean-to of the long shed': dict(at=[461.3, -319.9], size=[3.0, 5.0], turn=WEST, wall=3.3, rise=0, floor=GAS, front='tank', roof='flat',
    looks=dict(drop=['cornice'], add={
        'west': dict(kind='uprights', x=[0, 3], foot=0, line=[[0, 4.3], [3, 3.3]], tone=[17, 27], wide=.3),
        'top': dict(kind='sheet', at=[[-.1, -.3, 4.4], [3.3, -.3, 3.3], [3.3, 5.2, 3.3], [-.1, 5.2, 4.4]], tone=29)})),
}


def gas_houses():
    return [house(450, row | dict(piles=.6)) for row in GAS_ROWS.values()]
