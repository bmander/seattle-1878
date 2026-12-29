"""The houses uphill of Front Street as S, F and G show them in the summer of 1878.

Older builders own these sites and call this module from their place in the bake:
former_lots.py for S069, columbia.py for S070, S071, S477 and S484, twin_gables.py
for S009 and S010. The ordinary records of data/houses/ say the same things in
their "looks".

Every house is a book of the pieces of kit.py and waterfront_1878.py in the frame of
its front: x to the right of someone who faces it, y into the house, heights as
elevations. The numbers are lines of sight through the scan of S (1920 x 1483) on
the plane of the wall, checked in F. G, along the street, has what stands out from
the walls: the eaves by .4 m, the porches by 1.2 and 1.5 m, and shingles in courses.
"""
from seattle.builders import waterfront_1878
from seattle.builders.residences import Front, W
from seattle.kit import kinds

# Tones of roofs in S, see waterfront_1878.py. A dark roof keeps the plain shingles.
PALE, MIDDLE, GREY = [15, 23], [11, 18], [8, 14]


def draw(f, made):
    for p in made.values():
        x, y, turn = p.get('on', (0, 0, 0))
        kinds[p['kind']].draw(f.offset(x, y, turn), p)


def shingles(roof, tone, seed):
    """Courses on both slopes of a gable of kit.py."""
    q = kinds['gable'].points(roof)
    return {f'courses {i}': dict(kind='courses', on=roof.get('on', [0, 0, 0]), slope=[q[k] for k in names], tone=tone, seed=seed+i)
            for i, names in enumerate((('left eave front', 'left eave back', 'ridge back', 'ridge front'),
                                       ('right eave back', 'right eave front', 'ridge front', 'ridge back')))}


def verges(roof, high=.18):
    """White boards along the front edge of a gable, as S shows them on the whole row."""
    q, made = kinds['gable'].points(roof), {}
    for side in ('left', 'right'):
        (a, y, h), (b, _, k) = q[side+' eave front'], q['ridge front']
        made['verge '+side] = dict(kind='sheet', on=roof.get('on', [0, 0, 0]), paint=2, tone=30,
                                   at=[(b, y-.03, k-high), (a, y-.03, h-high), (a, y-.03, h+.03), (b, y-.03, k+.03)])
    return made


def slope(t, a, b, c, d, tone, seed=7):
    """The same on a slope of an older builder, by its corners in the town: the ends of the
    eave, then those of the ridge, counterclockwise from above."""
    x, y, _ = a
    kinds['courses'].draw(Front(t, x, y), dict(slope=[(p[0]-x, p[1]-y, p[2]) for p in (a, b, c, d)], tone=tone, seed=seed))
    t.rotate()
    t.chunk()


def chimney(x, y, z, wide=.6, caps=1, tone=26):
    """A pale stack. Red brick is dark on a wet plate, and these are as light as the walls."""
    made = {'stack': dict(kind='walls', x=[x-wide/2, x+wide/2], y=[y-wide/2, y+wide/2], z=z, paint=24, trim=24, footing=False)}
    for i in range(caps):
        g, top = wide/2+.08, z[1]-.02-.34*i
        made[f'cap {i}'] = dict(kind='walls', x=[x-g, x+g], y=[y-g, y+g], z=[top-.14, top], paint=24, trim=24, footing=False)
    return made


def post(x, y, z, wide=.12, paint=2):
    return slab([x-wide/2, x+wide/2], [y-wide/2, y+wide/2], z, paint)


def entry(f, floors):
    """The boards for the walker, in the town's axes. All these fronts face west."""
    return dict(origin=[f.x, f.y], axis=[1, 0], treads=[[a, b, -(l+r)/2, h, (r-l)/2] for l, r, a, b, h in floors])


def slab(x, y, z, paint=2):
    return dict(kind='walls', x=x, y=y, z=z, paint=paint, trim=paint, footing=False)


def body(wide, deep, floor, eave, ridge, over=.35, lap=.38, paint=2, trim=2, foot=None):
    x = [-wide/2, wide/2]
    return {'body': dict(kind='walls', x=x, y=[0, deep], z=[floor, eave+.1], paint=paint, trim=trim, **({'foot': foot} if foot else {})),
            'roof': dict(kind='gable', x=x, y=[0, deep], eave=eave, ridge=ridge, over=over, lap=lap, gable=paint, trim=trim)}


def corner_shop_house(t, x, y, peak):
    """S069. The porch goes round the south corner under a flat roof with a rail."""
    f = Front(t, x+.38, y-.1, W)
    z, eave, wide, deep = -47.4, -43.47, 7.3, 8.35
    # The lot that former_lots.py put into the list for the planting.
    lot = next(p for p in t.footprints if abs(p[0]-x-7.82) < .01 and abs(p[1]-y) < .01)
    lot[:4] = [f.x+deep/2, f.y, deep, wide]
    t.rotate()
    t.block(*lot[:4])
    made = body(wide, deep, z, eave, peak)
    made |= shingles(made['roof'], PALE, 69) | verges(made['roof'])
    sash = dict(kind='windows', trim=2, panes=(2, 4))
    made |= {
        'attic': sash | dict(at=[.05], sill=-43.62, high=1.88, wide=.78),
        # Two tall windows down to the porch. The door is not to be seen.
        'long windows': sash | dict(at=[-1.78, 1.84], sill=z+.3, high=2.36, wide=.92),
        # The front part of the porch. A deep white board hangs from its edge.
        'deck': slab([-3.5, 5.0], [-1.55, 0], [z-.2, z-.03], 22),
        'porch roof': slab([-3.45, 4.9], [-1.47, 0], [-43.98, -43.9], 15),
        'porch board': slab([-3.5, 5.0], [-1.6, -1.48], [-44.42, -43.47]),
        # Round the corner. S and F have its end 7.6 m from the ridge.
        'side deck': slab([3.65, 7.5], [.5, 6.5], [z-.2, z-.03], 22),
        'side roof': slab([3.65, 7.38], [.55, 6.5], [-43.98, -43.9], 15),
        'side board': slab([3.65, 7.5], [.42, .54], [-44.4, -43.9]),
        'side board south': slab([7.4, 7.5], [.5, 6.5], [-44.4, -43.9]),
        'side rail': slab([5.0, 7.5], [.44, .5], [-43.55, -43.47]),
        'side rail south': slab([7.44, 7.5], [.5, 6.5], [-43.55, -43.47]),
        'side bar': slab([5.0, 7.5], [.44, .5], [-46.6, -46.52]),
    }
    for i, u in enumerate((-3.45, .8, 4.95)):
        made[f'post {i}'] = post(u, -1.5, [z-.1, -44.3])
    for i, (u, v) in enumerate(((5.6, .5), (7.42, .5), (7.42, 3.5), (7.42, 6.4))):
        made[f'side post {i}'] = post(u, v, [z-.1, -44.3])
        made[f'side leg {i}'] = post(u, v, [z-2.2, z-.1], .16, 16)
    for i in range(10):
        made[f'baluster {i}'] = post(5.1+.24*i, .47, [-43.9, -43.5], .05)
    for i in range(24):
        made[f'south baluster {i}'] = post(7.47, .6+.25*i, [-43.9, -43.5], .05)
    made |= chimney(1.0, 4.25, [-41.6, -39.2], .72, 2)
    draw(f, made)
    for u in (-3.45, .8, 4.95):
        f.start().block(u, -1.5, .15, .15)
    for u, v in ((5.6, .5), (7.42, .5), (7.42, 3.5), (7.42, 6.4)):
        f.start().block(u, v, .15, .15)
    # Boards from the walk to the porch, over the low ground.
    f.start()
    f.b(22, -1.8, -2.5, z-.17, 1.6, 1.95, .14)
    t.rotate()
    return entry(f, [[-3.5, 5.0, -1.55, 0, z-.03], [3.65, 7.5, 0, 6.5, z-.03], [-2.6, -1.0, -3.45, -1.55, z-.03]])


def porch_cottage(t, x, y, peak):
    """S070. Two windows and a door at the right, behind a light porch on three posts."""
    f = Front(t, x+.38, y-.12, W)
    z = -47.62
    made = body(5.55, 5.6, z, -44.22, peak, over=.42)
    made |= shingles(made['roof'], MIDDLE, 70) | verges(made['roof'])
    sash = dict(kind='windows', trim=2, panes=(2, 4))
    made |= {
        'attic': sash | dict(at=[-.03], sill=-43.28, high=1.4, wide=.7),
        'front': sash | dict(at=[-1.65, .25], sill=-46.55, high=1.72, wide=.76),
        # A pale door under a dark light.
        'door light': dict(kind='opening', x=[1.42, 2.18], z=[-45.2, -44.93], trim=2),
        'door': slab([1.46, 2.14], [-.06, 0], [z, -45.24], 1),
        'side': sash | dict(on=[2.775, 0, 90], at=[4.85], sill=-46.7, high=1.95, wide=.8),
        'deck': slab([-2.85, 2.8], [-1.6, 0], [z-.2, z-.02], 22),
        'porch': dict(kind='awning', x=[-2.85, 2.7], top=-44.42, out=1.55, rise=.03, foot=z-.05, posts=3, trim=2),
    }
    made |= chimney(.2, 4.1, [-41.2, -39.95], .4)
    draw(f, made)
    for i in range(3):
        f.start().block(-2.73+2.655*i, -1.45, .15, .15)
    # A level gangway crosses the low ground from the walk.
    f.start()
    f.b(22, 0, -2.75, z-.2, 1.4, 2.3, .16)
    t.rotate()
    return entry(f, [[-2.85, 2.8, -1.6, 0, z-.02], [-.7, .7, -3.9, -1.6, z-.04]])


def two_part_cottage(t, x, y, peak):
    """S071. A plain gable with two windows, and a lower part to the south behind a porch."""
    f = Front(t, x+.32, y, W)
    z = -47.75
    made = body(5.25, 9.7, z, -44.0, peak, over=.3, lap=.32)
    # The part to the south has its ridge across. Its front stands back.
    a, b, r = 4.52, 10.12, 5.75
    made |= {
        'wing': dict(kind='walls', x=[2.62, r], y=[a, b], z=[z, -43.9], paint=2, trim=2),
        'wing roof': dict(kind='gable', on=[r, a, 90], x=[0, b-a], y=[0, r], eave=-43.98, ridge=-41.28, over=.25, ends=0, lap=.3, gable=2, trim=2),
    }
    made |= shingles(made['roof'], MIDDLE, 71) | verges(made['roof'])
    made |= {'wing '+k: v for k, v in shingles(made['wing roof'], PALE, 74).items()}
    sash, corner = dict(kind='windows', trim=2, panes=(2, 4)), [2.62, a, 0]
    made |= {
        'front': sash | dict(at=[-1.34, 1.05], sill=-46.55, high=1.72, wide=.7),
        'wing window': sash | dict(on=corner, at=[.3], sill=-46.42, high=1.15, wide=.5),
        'wing door': dict(kind='opening', on=corner, x=[1.62, 2.32], z=[z, -44.8], trim=2, door=True),
        'porch floor': slab([2.62, r], [a-1.7, a], [z-.2, z-.02], 22),
        'porch': dict(kind='awning', on=corner, x=[0, r-2.62], top=-44.47, out=1.7, rise=.04, foot=z-.05, posts=[1.18, r-2.62-.1], trim=2),
    }
    made |= chimney(3.4, 7.32, [-42.0, -40.3], .55)
    draw(f, made)
    f.start().block(3.8, a-1.6, .15, .15)
    t.rotate()
    return entry(f, [[2.62, r, a-1.7, a, z-.02]])


def low_front(t, x, y, floor):
    """The lower part across the front of S011, white under a dark lean-to roof."""
    f = Front(t, x, y, W)
    made = {
        'low body': dict(kind='walls', x=[-3.4, 2.75], y=[-2, 0], z=[floor, -34.5], paint=2, trim=2),
        'low roof': dict(kind='lean', x=[-3.4, 2.75], y=[-2, 0], front=-34.45, back=-33.35, base=-34.5, gable=2, over=.2),
        'low edge': slab([-3.6, 2.95], [-2.22, -2.14], [-34.62, -34.48]),
        'low window': dict(kind='windows', y=-2, at=[-1.22], sill=-36.02, high=1.08, wide=.62, trim=2),
    }
    draw(f, made)
    t.rotate()
    t.chunk()


def corner_house(t, x, y, peak):
    """S477. Brown with white boards at the edges. The right slope runs on over a side porch."""
    f = Front(t, x+.32, y, W)
    z, deep, wall, end = -47.85, 9.4, 3.3, 5.35
    made = {
        'body': dict(kind='walls', x=[-4.05, wall], y=[0, deep], z=[z, -43.95], paint=18, trim=2),
        'roof': dict(kind='gable', x=[-4.05, end], y=[0, deep], at=0, eave=-44.2, ridge=peak, over=.3, lap=.32, gable=18, trim=2),
    }
    made |= shingles(made['roof'], GREY, 77) | verges(made['roof'], .36)
    sash = dict(kind='windows', trim=2, panes=(2, 4))
    made |= {
        # The window and the door stand in one white frame.
        'north window': sash | dict(at=[-2.2], sill=-46.25, high=1.42, wide=.8),
        'door': dict(kind='opening', x=[-1.36, -.62], z=[z, -44.85], trim=2, door=True),
        'frame': slab([-2.78, -.5], [-.12, 0], [-44.72, -44.55]),
        'frame middle': slab([-1.68, -1.42], [-.1, 0], [-46.4, -44.7]),
        'south window': sash | dict(at=[1.58], sill=-46.25, high=1.38, wide=.88),
        'corner left': slab([-4.1, -3.84], [-.09, 0], [z, -44.15]),
        'corner right': slab([wall-.2, wall], [-.09, 0], [z, -44.35]),
        'porch floor': slab([wall, end], [0, deep], [z-.2, z-.02], 22),
        'porch beam': slab([wall, end], [-.06, .08], [-44.85, -44.15]),
        'porch sill': slab([wall, end], [-.06, .06], [-46.62, -46.5]),
        'side beam': slab([end-.1, end], [0, deep], [-44.5, -44.15]),
        'far end': slab([wall, end], [deep-.08, deep], [z, -44.15]),
        # Nothing shows in the shade of the porch.
        'shade': slab([wall, end-.15], [deep-.14, deep-.08], [z, -44.2], 5),
        'shade of the wall': slab([wall, wall+.03], [.1, deep-.1], [z, -44.2], 13),
        'side window': sash | dict(on=[wall+.03, 0, 90], at=[6.9], sill=z+.69, high=1.5, wide=.84),
        'side door': dict(kind='opening', on=[wall+.03, 0, 90], x=[1.2, 2.1], z=[z, z+2.4], trim=2, door=True),
    }
    for i, v in enumerate((.06, 3.1, 6.2, deep-.1)):
        made[f'side post {i}'] = post(end-.07, v, [z-.05, -44.4])
    draw(f, made)
    for v in (.06, 3.1, 6.2, deep-.1):
        f.start().block(end-.07, v, .15, .15)
    # The fence hides the foot of the door. The steps down to the lot are a guess.
    f.start()
    floors, drop = [[wall, end, 0, deep, z-.02]], z-t.land(*f.xy(-1, -1.2))
    n = max(0, min(8, round(drop/.19)-1))
    for i in range(n):
        h = z-drop*(i+1)/(n+1)
        f.b(22, -1, -.28*i-.2, h-.16, 1.2, .3, .16)
        floors.append([-1.6, -.4, -.28*i-.35, -.28*i-.05, h])
    t.rotate()
    return entry(f, floors)


# The sites that columbia.py hands over, with the tip of the gable as it has it.
houses = {70: porch_cottage, 71: two_part_cottage, 477: corner_house}


def terrace_fence(t, x, mid, foot=-34.7):
    """The tight white fence before S009 and S010, over the edge of the terrace.

    S and F show a rail along its top, a foot that falls to both sides, and in S a
    return uphill at the north end. They hide what holds the terrace: the weathered
    boards under the fence are a guess."""
    f = Front(t, x, mid, W)
    top, line = -31.88, [(-8.9, -33.0), (-1, -32.35), (9.1, -33.05)]
    made = {}
    for i, ((a, h), (b, k)) in enumerate(zip(line, line[1:])):
        made[f'boards {i}'] = dict(kind='sheet', at=[(a, 0, h), (b, 0, k), (b, 0, top), (a, 0, top)], paint=2, tone=28)
        made[f'back {i}'] = dict(kind='sheet', at=[(b, .05, k), (a, .05, h), (a, .05, top), (b, .05, top)], paint=2, tone=26)
        made[f'footing {i}'] = dict(kind='sheet', at=[(a, .06, foot), (b, .06, foot), (b, .06, k+.05), (a, .06, h+.05)], paint=22)
    made['rail'] = slab([line[0][0], line[-1][0]], [-.06, .1], [top, top+.07])
    made['return'] = dict(kind='sheet', at=[(-8.9, 0, -33.0), (-8.9, 0, top), (-7.2, 3.6, top+.95), (-7.2, 3.6, -31.6)], paint=2, tone=26)
    draw(f, made)
    t.rotate()
    t.chunk()
