"""S698. The coal wharf at the foot of Pike, Seattle Coal and Transportation Company.

B, a Peterson view of about 1876, shows a low deck on piles, a trestle for the
coal cars standing on it, a long bunker under the outer end of the track and
the incline up the bluff. BB shows the bare piles about 1881. `fit_pike.py wharf`
places the line, the bays and the heights by both. Glover's print of 1878 gives
only the crossing of Front and the arm at the outer end. Later accounts differ
on whether it fell in 1877 or was given up in 1878. The print draws it whole,
so it stands here.
"""
from math import atan2, hypot

DECK, TRACK = -48.45, -41.2
# The foot of the incline and the outer end of the bunker.
SHORE, END = (-439, 281.6), (-611.5, 290.6)
# Distances from the foot: the low deck begins at the last piles, then the bunker.
QUAY, BUNKER = 28, 127.4
BAY = 6.73
# The print leads the track over Front north of S803. B shows the incline up to its right
# edge, where it is as high as Front. The deck begins at the edge of the road, level with it,
# since the ground falls 1.4 m beside the fill. The fall to the bend is a guess.
HEAD_OF_DECK = (-315, 322, -21.8)
INCLINE = [HEAD_OF_DECK, (-325.6, 324.5, -22.6), (-401.4, 295.8, -23.1), (*SHORE, TRACK)]
RAIL = 1.1

PART = [round((SHORE[0]+END[0])/2, 3), round((SHORE[1]+END[1])/2, 3),
        round(hypot(END[0]-SHORE[0], END[1]-SHORE[1]), 3), 17,
        round(atan2(END[1]-SHORE[1], END[0]-SHORE[0])+3.14159265, 5)]
# The print ends the wharf in an arm to the north. In B the bunker would hide it.
# BB cuts off its place at the left edge. The 36 m are an estimate.
ARM = 36

_n = PART[2]
_d = (END[0]-SHORE[0])/_n, (END[1]-SHORE[1])/_n
_s, _l = _n-5, -8.5-ARM/2
HEAD = [round(SHORE[0]+_d[0]*_s-_d[1]*_l, 3), round(SHORE[1]+_d[1]*_s+_d[0]*_l, 3), 10, ARM, PART[4]]


def walks():
    """Where one can walk: [x, y, z, x, y, z, right, left]. The track lies over the deck."""
    at = lambda s, l=0: (SHORE[0]+_d[0]*s-_d[1]*l, SHORE[1]+_d[1]*s+_d[0]*l)
    runs = [(*p, *q, -1.6, 1.6) for p, q in zip(INCLINE, INCLINE[1:])]
    runs.append((*SHORE, TRACK, *END, TRACK, -1.6, 1.6))
    head = [(*at(_n-5, -1.6), TRACK, *at(_n-5, -8.5-ARM), TRACK, -1.6, 1.6),
            (*at(_n-5, -8.5), DECK, *at(_n-5, -8.5-ARM), DECK, -5, 5)]
    return [[round(k, 3) for k in run] for run in
            (*runs, *head, (*at(QUAY), DECK, *at(BUNKER), DECK, -4.5, 4.5), (*at(BUNKER), DECK, *END, DECK, -8.5, 8.5))]


def build(t):
    t.rotate()
    t.footprints.append(PART)
    t.footprints.append(HEAD)
    t.home = 'outer'  # far outside the coordinates of the town's mesh
    t.chunk()
    span = hypot(END[0]-SHORE[0], END[1]-SHORE[1])
    dx, dy = (END[0]-SHORE[0])/span, (END[1]-SHORE[1])/span

    def at(s, l, z):
        return SHORE[0]+dx*s-dy*l, SHORE[1]+dy*s+dx*l, z

    def beam(m, a, b, wide, deep):
        """A squared timber from a to b, top along the line."""
        n = hypot(b[0]-a[0], b[1]-a[1]) or 1
        u, v = -(b[1]-a[1])/n*wide/2, (b[0]-a[0])/n*wide/2
        low = [(p[0]+k*u, p[1]+k*v, p[2]-deep) for p in (a, b) for k in (-1, 1)]
        top = [(p[0]+k*u, p[1]+k*v, p[2]) for p in (a, b) for k in (-1, 1)]
        t.face(m, top[0], top[2], top[3], top[1])
        t.face(m, low[0], low[1], low[3], low[2])
        t.face(m, low[0], low[2], top[2], top[0])
        t.face(m, low[3], low[1], top[1], top[3])

    def handrail(p, q):
        """Posts and two rails on both sides of the track from p to q."""
        n = hypot(q[0]-p[0], q[1]-p[1])
        u, v = -(q[1]-p[1])/n, (q[0]-p[0])/n
        posts = max(1, round(n/(BAY/2)))
        for l in (-1.55, 1.55):
            a, b = ((k[0]+l*u, k[1]+l*v, k[2]) for k in (p, q))
            for up in (RAIL, RAIL*.55):
                beam(39, (*a[:2], a[2]+up), (*b[:2], b[2]+up), .07, .1)
            for i in range(posts+1):
                x, y, z = (a[j]+(b[j]-a[j])*i/posts for j in range(3))
                t.pole(39, (x, y, z-.2), (x, y, z+RAIL-.05), .06, .06, 4)

    from seattle import houses
    from seattle.builders import union_shore

    def ground(x, y):
        """The town, the fine beach below Front or the relief beyond them."""
        if x >= -325:
            return t.land(x, y)
        fine = t.strand
        l, r, b, a = fine['bounds']
        if l <= x < r and b <= y < a:
            return union_shore.surface(fine['xs'], fine['ys'], fine['grid'], x, y)
        return houses.distant(x, y)

    # The deck and its piles, wider at the outer end where the ships lay.
    for a, b, wide in ((QUAY, BUNKER, 9), (BUNKER, span, 17)):
        beam(22, at(a, 0, DECK), at(b, 0, DECK), wide, .3)
        bents = round((b-a)/(BAY/2))
        for i in range(bents+1):
            s = a+(b-a)*i/bents
            beam(39, at(s, -wide/2, DECK-.3), at(s, wide/2, DECK-.3), .3, .32)
            for j in range(4 if wide > 10 else 3):
                l = -wide/2+.4+(wide-.8)*j/(3 if wide > 10 else 2)
                t.pole(39, at(s, l*1.04, -58), at(s, l, DECK-.3), .2, .17, 5)
    # The trestle of the coal track.
    bents = round(span/BAY)
    for i in range(bents+1):
        s = span*i/bents
        for l in (-1.5, 1.5):
            foot = at(s, l*1.5, DECK)
            if s < QUAY-.1:  # ashore the posts go down to the ground
                foot = (*foot[:2], ground(*foot[:2])-.4)
            t.pole(39, foot, at(s, l, TRACK-.6), .14, .14, 4)
        beam(39, at(s, -2.1, TRACK-.4), at(s, 2.1, TRACK-.4), .28, .3)
        if i:
            for l in (-1.8, 1.8):
                t.pole(39, at(s-span/bents, l, DECK+3.6), at(s-1.4, l*.9, TRACK-.7), .08, .08, 3)
                t.pole(39, at(s, l, DECK+3.6), at(s-span/bents+1.4, l*.9, TRACK-.7), .08, .08, 3)
    for l in (-1.2, 1.2):
        beam(39, at(0, l, TRACK-.1), at(span, l, TRACK-.1), .3, .3)
    # The planks begin a little early, to close the bend at the foot of the incline.
    beam(22, at(-.7, 0, TRACK), at(span, 0, TRACK), 3.2, .1)
    handrail(at(-.7, 0, TRACK), at(BUNKER, 0, TRACK))
    for l in (-.46, .46):
        beam(5, at(0, l, TRACK+.1), at(span, l, TRACK+.1), .07, .1)
    # Bunker below the outer end of the track.
    a, b = BUNKER, span-.6
    for l in (-4.6, 4.6):
        for k in range(17):
            z = DECK+1.6+.32*(k+1)
            beam(22 if k % 5 else 39, at(a, l, z), at(b, l, z), .16, .31)
    for s in (a, b):
        beam(22, at(s, -4.6, TRACK-.3), at(s, 4.6, TRACK-.3), .16, 5.4)
    beam(39, at(a, 0, DECK+1.7), at(b, 0, DECK+1.7), 9.2, .2)
    for i in range(12):
        s = a+(b-a)*i/11
        for l in (-4.75, 4.75):
            t.pole(39, at(s, l, DECK), at(s, l, TRACK), .16, .16, 4)
        if i:
            beam(5, at(s-1.9, -4.72, DECK+2.1), at(s-3.4, -4.72, DECK+2.1), .1, 1)
    # The arm at the outer end, a high trestle on the same deck.
    for l in range(0, ARM, 6):
        a, b = -8.5-l, -14.5-l
        s = span-5
        t.face(22, at(s-5, a, DECK), at(s+5, a, DECK), at(s+5, b, DECK), at(s-5, b, DECK))
        for q in (s-5, s+5):
            beam(39, at(q, a, DECK), at(q, b, DECK), .2, .3)
            t.pole(39, at(q, b+.4, -58), at(q, b+.4, DECK-.1), .2, .17, 5)
        beam(39, at(s-5, b+.4, DECK-.1), at(s+5, b+.4, DECK-.1), .3, .32)
        for q in (s-1.5, s+1.5):
            t.pole(39, at(q+(q-s)*.5, b+.4, DECK), at(q, b+.4, TRACK-.6), .14, .14, 4)
        beam(39, at(s-2.1, b+.4, TRACK-.4), at(s+2.1, b+.4, TRACK-.4), .28, .3)
    beam(22, at(span-5, -1.6, TRACK), at(span-5, -8.5-ARM, TRACK), 3.2, .1)
    for l in (-1.2, 1.2):
        beam(39, at(span-5+l, -1.6, TRACK-.1), at(span-5+l, -8.5-ARM, TRACK-.1), .3, .3)
    for l in (-.46, .46):
        beam(5, at(span-5+l, -1.6, TRACK+.1), at(span-5+l, -8.5-ARM, TRACK+.1), .07, .1)
    # The incline up the bluff, on bents that shorten toward Front.
    for p, q in zip(INCLINE, INCLINE[1:]):
        beam(22, p, q, 3.2, .12)
        handrail(p, q)
        n = hypot(q[0]-p[0], q[1]-p[1])
        u, v = -(q[1]-p[1])/n, (q[0]-p[0])/n
        for l in (-1.2, 1.2):
            beam(39, (p[0]+l*u, p[1]+l*v, p[2]-.12), (q[0]+l*u, q[1]+l*v, q[2]-.12), .3, .34)
        for l in (-.46, .46):
            beam(5, (p[0]+l*u, p[1]+l*v, p[2]+.1), (q[0]+l*u, q[1]+l*v, q[2]+.1), .07, .1)
        for i in range(1, round(n/BAY)+1):
            k = i*BAY/n
            if k > 1:
                break
            x, y, z = (p[j]+(q[j]-p[j])*k for j in range(3))
            foot = ground(x, y)
            if z-foot > .8:
                for l in (-1.4, 1.4):
                    t.pole(39, (x+l*1.3*u, y+l*1.3*v, max(foot, -58)-.4), (x+l*u, y+l*v, z-.46), .15, .14, 4)
                beam(39, (x-1.9*u, y-1.9*v, z-.42), (x+1.9*u, y+1.9*v, z-.42), .28, .28)
                if z-foot > 6:  # tall bents are braced across
                    for l in (-1, 1):
                        t.pole(39, (x+1.8*l*u, y+1.8*l*v, z-6), (x-1.4*l*u, y-1.4*l*v, z-.7), .08, .08, 3)
    t.home = 'base'
    t.chunk()
