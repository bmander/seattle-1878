"""S698. The coal wharf at the foot of Pike, Seattle Coal and Transportation Company.

A Peterson view of about 1876 shows a low deck on piles, a trestle for the coal
cars standing on it, a long bunker under the outer end of the track and the
incline up the bluff. The place, the length and the bend come from Glover's
print of 1878. Heights are estimates from the proportions of the photograph.
Later accounts differ on whether it fell in 1877 or was given up in 1878. The
print draws it whole, so it stands here.
"""
from math import atan2, hypot

DECK, TRACK = -51.4, -44.6
SHORE, END = (-478, 330), (-733, 413)
# The print leads the track over Front north of S803. It starts level with the street.
INCLINE = [(-325.6, 324.5, -23.55), (-405, 327, -35.6), (-478, 330, TRACK)]


PART = [round((SHORE[0]+END[0])/2, 3), round((SHORE[1]+END[1])/2, 3),
        round(hypot(END[0]-SHORE[0], END[1]-SHORE[1]), 3), 17,
        round(atan2(END[1]-SHORE[1], END[0]-SHORE[0])+3.14159265, 5)]
# The print ends the wharf in an arm to the north. Its length there is not to
# scale, so 36 m is an estimate.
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
            (*runs, *head, (*SHORE, DECK, *at(175), DECK, -4.5, 4.5), (*at(175), DECK, *END, DECK, -8.5, 8.5))]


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

    # The deck and its piles, wider at the outer end where the ships lay.
    for a, b, wide in ((0, 175, 9), (175, span, 17)):
        beam(22, at(a, 0, DECK), at(b, 0, DECK), wide, .3)
        bents = round((b-a)/5)
        for i in range(bents+1):
            s = a+(b-a)*i/bents
            beam(39, at(s, -wide/2, DECK-.3), at(s, wide/2, DECK-.3), .3, .32)
            for j in range(4 if wide > 10 else 3):
                l = -wide/2+.4+(wide-.8)*j/(3 if wide > 10 else 2)
                t.pole(39, at(s, l*1.04, -58), at(s, l, DECK-.3), .2, .17, 5)
    # The trestle of the coal track.
    bents = round(span/6)
    for i in range(bents+1):
        s = span*i/bents
        for l in (-1.5, 1.5):
            t.pole(39, at(s, l*1.5, DECK), at(s, l, TRACK-.6), .14, .14, 4)
        beam(39, at(s, -2.1, TRACK-.4), at(s, 2.1, TRACK-.4), .28, .3)
        if i:
            for l in (-1.8, 1.8):
                t.pole(39, at(s-span/bents, l, DECK+3.6), at(s-1.4, l*.9, TRACK-.7), .08, .08, 3)
                t.pole(39, at(s, l, DECK+3.6), at(s-span/bents+1.4, l*.9, TRACK-.7), .08, .08, 3)
    for l in (-1.2, 1.2):
        beam(39, at(0, l, TRACK-.1), at(span, l, TRACK-.1), .3, .3)
    beam(22, at(0, 0, TRACK), at(span, 0, TRACK), 3.2, .1)
    for l in (-.46, .46):
        beam(5, at(0, l, TRACK+.1), at(span, l, TRACK+.1), .07, .1)
    # Bunker below the outer end of the track.
    a, b = 190, span-6
    for l in (-4.6, 4.6):
        for k in range(14):
            z = DECK+2.1+.32*(k+1)
            beam(22 if k % 5 else 39, at(a, l, z), at(b, l, z), .16, .31)
    for s in (a, b):
        beam(22, at(s, -4.6, TRACK-.3), at(s, 4.6, TRACK-.3), .16, 4.4)
    beam(39, at(a, 0, DECK+2.2), at(b, 0, DECK+2.2), 9.2, .2)
    for i in range(12):
        s = a+(b-a)*i/11
        for l in (-4.75, 4.75):
            t.pole(39, at(s, l, DECK), at(s, l, TRACK), .16, .16, 4)
        if i:
            beam(5, at(s-1.9, -4.72, DECK+2.6), at(s-3.4, -4.72, DECK+2.6), .1, 1)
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
    import houses
    for p, q in zip(INCLINE, INCLINE[1:]):
        beam(22, p, q, 3.2, .12)
        n = hypot(q[0]-p[0], q[1]-p[1])
        u, v = -(q[1]-p[1])/n, (q[0]-p[0])/n
        for l in (-1.2, 1.2):
            beam(39, (p[0]+l*u, p[1]+l*v, p[2]-.12), (q[0]+l*u, q[1]+l*v, q[2]-.12), .3, .34)
        for l in (-.46, .46):
            beam(5, (p[0]+l*u, p[1]+l*v, p[2]+.1), (q[0]+l*u, q[1]+l*v, q[2]+.1), .07, .1)
        for i in range(1, round(n/6)+1):
            k = i*6/n
            if k > 1:
                break
            x, y, z = (p[j]+(q[j]-p[j])*k for j in range(3))
            foot = houses.distant(x, y) if x < -325 else t.land(x, y)
            if z-foot > .8:
                for l in (-1.4, 1.4):
                    t.pole(39, (x+l*1.3*u, y+l*1.3*v, max(foot, -58)-.4), (x+l*u, y+l*v, z-.46), .15, .14, 4)
                beam(39, (x-1.9*u, y-1.9*v, z-.42), (x+1.9*u, y+1.9*v, z-.42), .28, .28)
    t.home = 'base'
    t.chunk()
