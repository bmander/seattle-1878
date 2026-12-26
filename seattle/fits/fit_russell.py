"""The Russell at Third and Cherry, later the St. Elmo Hotel, from Asahel Curtis's photograph of its front.

    python3 -m seattle.fits.fit_russell          the camera, the front, and how far each point is off, 2 s

The picture is number 1658 of the Curtis collection at the University of Washington, taken in 1901 from the
other side of Third, 768 by 542 pixels with its frame. One solution holds the camera and the sizes of the
front. The scale is that of the Sanborn map of 1893, where the front is 12.3 m long from the corner on Cherry.
The picture is cut off above the windows of the fourth floor. What is higher comes from number 3102 of the
Seattle collection, taken on 1 July 1889 from First and Cherry. There the front is seen nearly square, 200 m
off, so the heads and sills of the windows are a scale for the cornice and the rail.

u runs along the front from the corner on Cherry to the south, v into the house, z up from the walk. The bay stands
round the corner and is taken as even on both streets, so what the picture shows of it finds the corner itself,
which is cut off below the bay.
"""
from types import SimpleNamespace

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import pixels, spread, axes

SIZE = (768, 542)
WIDE = 12.3
N = None

# Lines that go straight up the front: pixels across at the heights of the floors 4, 3 and 2 and of the shops.
ROWS = dict(four=46, three=119, two=200, shop=300)
UP = dict(
    end=(569.5, 568.5, 567, 565.8), strip=(559, 557, 555.5, 553.7),
    w5r=(546, 544.5, 543, N), w5l=(530, 528, 527, N), w4r=(509, 508, 507, N), w4l=(493, 492, 491, N),
    p2r=(483, 482, 481, 479.7), p2l=(473, 472, 471, 470.4), m2r=(466, 464, 463, N), m2l=(456, 454.5, 453.5, N), m1r=(451, 450.5, 449, N), m1l=(441, 440.5, 439, N),
    p1r=(436, 435, 433.5, 432), p1l=(426, 425, 424.5, 422.6), w2r=(414.5, 413, 413, N), w2l=(398, 398, 397, N), w1r=(377.5, 377, 376.5, N), w1l=(361, 361, 360.5, N),
    wall=(349.5, 349.5, 349, 348.7), pier=(N, N, N, 335.5))
# The bay: corners of its face to Third, and of the window in it.
# `end` is the far edge of its face to the crossing.
BAY = dict(end=(282.5, 282, 281.5), bl=(293.5, 293, 292.5), br=(327, 327, 326.5), wl=(301, 301, 300), wr=(317.5, 317, 317))
# Heights on the wall at u = 5, where the picture shows them best.
FLAT = dict(walk=360, base=325.7, shelf=342, door=339, transom=270, head=252.5, sill2=226.5, bar2=184, head2=173, sill3=139.5, head3=99, hood3=90, peak3=80, sill4=66.5, head4=26.5, belt4=22, belt5=8.5)

# The same front in 3102, in its own pixels.
FAR = dict(head2=522, sill3=506.7, head3=486.2, sill4=471, head4=453.2, crown=431, rail=425.5, middle=417.3, post=414.5, lowest=602)


def solve():
    names, bay, flat = list(UP), [k for k in BAY if k != 'end'], list(FLAT)

    def read(q):
        n = len(names)
        return q[:7], dict(zip(names, q[7:7+n])), dict(zip(flat, q[7+n:7+n+len(flat)])), dict(zip([*bay, 'out'], q[7+n+len(flat):]))

    def look(p, at):
        # The plate was kept upright and its lens raised: p[4] is how far, as a part of the width.
        return pixels(axes([*p[:4], 0, p[5], p[6]]), p[6], (SIZE[0]/2, SIZE[1]/2+p[4]*SIZE[0]), np.atleast_2d(at)-np.array(p[:3]))

    def misses(q):
        p, u, z, b = read(q)
        heights = [(z['sill4']+z['head4'])/2, (z['sill3']+z['head3'])/2, (z['sill2']+z['head2'])/2, z['base']+1.0]
        e = []
        for k, row in UP.items():
            for x, h in zip(row, heights):
                if x is not None:
                    e.append(look(p, (u[k], 0, h))[0, 0]-x)
        for k, row in BAY.items():
            for x, h in zip(row, heights):
                at = (-b['out'], b['bl'], h) if k == 'end' else (b[k], -b['out'], h)
                e.append(look(p, at)[0, 0]-x)
        for k, y in FLAT.items():
            e.append(look(p, (5, 0, z[k]))[0, 1]-y)
        # The sills of the bay in front of those of the wall: their drop in the picture gives its depth.
        e += [look(p, (b['bl'], -b['out'], z['sill4']))[0, 1]-49.5, look(p, (b['br'], -b['out'], z['head4']))[0, 1]-6.5,
              look(p, (b['bl'], -b['out'], z['head2']))[0, 1]-163]
        # Walk and shelf at the south end are level with those at the corner.
        e += [look(p, (12, 0, z['walk']))[0, 1]-360, look(p, (12, 0, z['base']))[0, 1]-326, look(p, (11, 0, z['sill4']))[0, 1]-66.3, look(p, (11, 0, z['head4']))[0, 1]-24.5]
        # In 3102 the face to the crossing is 1.3 m wide where that to Third is 1.5.
        e += [20*(u['end']-WIDE), 50*z['walk'], (p[1]+17)/3, p[5]/.02, (p[2]-1.6)/.4, ((b['out']+b['bl'])*2**.5-1.3)/.05]
        return np.array(e, float)

    start = [6.0, -17.0, 1.7, np.pi/2, .1, 0, 17/.0452, *(((x[0] or x[3])-300)*.0452 for x in UP.values()), *((360-y)*.0452 for y in FLAT.values()), -.8, .8, -.4, .4, 1.0]
    t = least_squares(misses, start, x_scale=[2, 2, 1, .05, .1, .02, 40, *[.5]*(len(start)-7)], max_nfev=2000)
    return t, read(t.x)


def above(z):
    """Heights over the walk of what only 3102 shows, from the line through those that both show."""
    both = [k for k in FAR if k in z]
    line = np.polyfit([FAR[k] for k in both], [z[k] for k in both], 1)
    off = [round(float(np.polyval(line, FAR[k])-z[k]), 2) for k in both]
    return {k: float(np.polyval(line, y)) for k, y in FAR.items() if k not in z}, dict(zip(both, off))


def main():
    np.set_printoptions(suppress=True, linewidth=170, precision=3)
    t, (p, u, z, b) = solve()
    e = spread(t)[7:]
    print('camera', p, 'worst pixels', np.sort(np.abs(t.fun))[-6:], 'rms', np.sqrt(np.mean(t.fun**2)))
    for part in (u, z, b):
        for k, a in part.items():
            print(f'{k:8}{a:8.2f} ± {e[0]:.2f}')
            e = e[1:]
    high, off = above(z)
    print('3102:', {k: round(a, 2) for k, a in high.items()}, 'against Curtis', off)
    return SimpleNamespace(u=u, z=z, bay=b, high=high)


if __name__ == '__main__':
    main()
