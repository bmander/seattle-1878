"""Place the camera of two adjoining Watkins plates of 1882, taken from one spot on Denny Hill.

Neither is in our set. "left" looks east over Pike and Union to the woods, in
the Prosch albums (University of Washington, prosch_washington 230):
pauldorpat.com/2016/11/26/seattle-now-then-a-room-with-a-view-atop-the-wac-roof.
"right" is Watkins 5223 and looks southeast to the university (University of
Washington, curtis 1087). "half" is the left half of a stereo card of 5223,
which is sharper and shows more at the foot.

The picks are pixels of the left and right copies at 1600 wide, and of the
half card at twice its size. The one place, the three directions and lenses and
the centres of the two cropped copies are solved together from points that
other photographs fixed, and from points that left and right share.

    python3 -m seattle.fits.fit_hill          solve, then test with points left out and with false pairs
    python3 -m seattle.fits.fit_hill north    the plate that adjoins "left" on the north, Watkins 5219

5219 looks along Denny Hill to the woods beyond Sixth. It shares only a narrow
strip with "left". Its picks are pixels of the left half, columns 98 to 740, of
the stereo card in the 1500 x 762 copy in Paul Dorpat's
article "A Room with a View atop the WAC Roof". The same details are given in
"left" at 1200 wide.
"""
import numpy as np
from scipy.optimize import least_squares

SIZE = {'right': (1600, 848), 'half': (1296, 1352), 'left': (1600, 965)}
# Name, place, pixel in right, pixel in half.
KNOWN = [
    ('university cupola', (0, 0, 20.46), (897, 167), (130.7, 198)),
    ('west cottage, peak', (-57.75, 204, -8.58), (898, 329), (124, 482)),
    ('east cottage, peak', (-47.08, 205.64, -7.74), (834, 326), (20, 474)),
    ('Providence, north tower', (92.73, -170.08, 24.17), (786.6, 142.5), None),
    ('house by Spring', (-49.01, -199.02, 1.34), (1159, 202), (585, 273)),
    ('schoolhouse, west peak', (-98.39, -171.41, -.16), (1290, 210), (793.6, 288.4)),
    ('schoolhouse, east peak', (-83.28, -172.12, -.16), (1247, 210), (723, 288.4)),
    ('cottage below Third', (-125.93, 113.89, -10.65), (1298, 305), (809, 451.4)),
    ('dormer below Third', (-139.17, 298.37, -9.83), (1275, 413), (772.8, 643)),
    ('ell on Third', (-98.31, 162.5, -8.09), (1133, 314), (540.6, 461.6)),
    ('S284 ridge', (-128.69, 213.81, -10.94), (1245, 357), (737.6, 522)),
    ('S285 ridge', (-133.41, 224.01, -13.98), (1278, 373), (774.8, 570)),
    ('S285 wing', (-143.12, 216.47, -15.83), (1338, 386), (879, 593)),
    ('S848 ridge', (-136.19, 137.16, -14.89), (1341, 334.7), (875.4, 500.6)),
    ('S874 ridge, west', (-99.66, 36.94, -7.26), (1217.5, 265), (687.5, 386.7)),
    ('S874 ridge, east', (-89.59, 36.94, -7.26), (1182, 265), (618.4, 386.7)),
    ('S1790 ridge, west', (-77.81, 1.99, -4.44), (1159, 250), (577.6, 350)),
    ('S1790 ridge, east', (-68.24, 1.99, -4.44), (1125, 250), (517.8, 350))]
# The same roof corner, window or post in left and in right.
SHARED = np.array([
    (1456, 581.4, 309, 451.5), (1460.5, 630, 313.5, 502.5), (1497.4, 561.6, 348, 430.5), (1543, 580.5, 392.1, 444.9),
    (1417.9, 500.4, 264, 375), (1396.9, 462, 240, 337.5), (1379.5, 402, 219, 277.5), (1342, 538.5, 186, 420),
    (1478.5, 497.4, 326.1, 368.4), (1255.6, 351, 82.5, 231), (1279, 328.5, 105.6, 206.4), (1225, 503.1, 56.1, 399.6),
    (1298.5, 609, 144.9, 502.5), (1390, 597, 240.9, 478.5), (1550.5, 436.5, 393.9, 303), (1532.5, 352.5, 370.5, 220.5),
    (1565.5, 327, 402, 192)])
START = np.array([-166, 574, 28])
# Name, pixel in 5219, pixel in left at 1200 wide.
NORTH = [('far corner of the fence', 738.5, 159.5, 28, 203), ('fence at the tree', 716.5, 185, 9.5, 223.5),
         ('door', 720.5, 247, 16, 276), ('foot of the house corner', 738.5, 256.5, 33, 285.5),
         ('post, top', 736, 291, 31.8, 312), ('post, foot', 736, 303.5, 31.8, 323.5), ('bend of the path', 720, 304.5, 20, 325),
         ('ridge, west', 701, 368, 4.7, 378), ('ridge, east', 736.3, 368, 35.5, 377.3), ('chimney', 716.7, 364, 18, 373.7),
         ('end of the porch', 733.5, 378, 32, 386.7), ('pale spot', 716.5, 395, 19.5, 400.3), ('second spot', 722.5, 388.5, 23.5, 394.5)]
NORTH_CENTRE = np.array([423.5, 350])


def basis(azimuth, tilt, roll):
    ahead = np.array([np.cos(tilt)*np.cos(azimuth), np.cos(tilt)*np.sin(azimuth), np.sin(tilt)])
    right = np.array([np.sin(azimuth), -np.cos(azimuth), 0])
    up = np.cross(right, ahead)
    return right*np.cos(roll)+up*np.sin(roll), up*np.cos(roll)-right*np.sin(roll), ahead


def view(p, name):
    """Azimuth, tilt, roll, log of the focal length, and the shift of the centre."""
    i = ('right', 'half', 'left').index(name)
    shift = {'right': p[15:17], 'left': p[17:19]}.get(name, np.zeros(2))
    return p[3+4*i:7+4*i], np.array(SIZE[name])/2+shift


def project(p, name, points):
    q, centre = view(p, name)
    right, up, ahead = basis(*q[:3])
    d = np.asarray(points, float)-p[:3]
    return centre+np.exp(q[3])*np.c_[d@right, -(d@up)]/(d@ahead)[:, None]


def rays(p, name, pixels):
    q, centre = view(p, name)
    right, up, ahead = basis(*q[:3])
    u, v = ((np.asarray(pixels, float)-centre)/np.exp(q[3])).T
    d = ahead+u[:, None]*right-v[:, None]*up
    return d/np.linalg.norm(d, axis=1)[:, None]


def misses(p, known):
    """Pixels between where each point falls and where it was picked: right, half."""
    out = []
    for name, i in (('right', 2), ('half', 3)):
        rows = [k for k in known if k[i]]
        out.append(project(p, name, [k[1] for k in rows])-[k[i] for k in rows])
    return out


def between(p):
    return project(p, 'left', p[:3]+500*rays(p, 'right', SHARED[:, 2:]))-SHARED[:, :2]


def solve(known=KNOWN, loose=(15, 15, 8)):
    def residual(p):
        a, b = misses(p, known)
        return np.r_[a.ravel()/2, b.ravel()/3, between(p).ravel()/2, (p[:3]-START)/loose,
                     p[[5, 9, 13]]/.02, p[15:]/[30, 200, 30, 200]]
    scale = [1, 1, 1]+[.01, .01, .01, .1]*3+[10]*4
    first = [np.r_[START, np.radians(-72), -.11, 0, np.log(f), np.radians(-82), -.15, 0, np.log(1.7*f),
                   np.radians(-39), 0, 0, np.log(f), 0, 0, 0, -200] for f in (1700, 2100)]
    return min((least_squares(residual, x, x_scale=scale, loss='soft_l1', max_nfev=400) for x in first), key=lambda s: s.cost)


def rms(e):
    return np.sqrt(np.mean(np.square(e)))


def size(p, known):
    """Lengths of the misses, all at the scale of right."""
    a, b = misses(p, known)
    return np.r_[np.hypot(*a.T), np.hypot(*b.T)*np.exp(p[6]-p[10])]


def north(p):
    """The direction and lens of 5219 from the strip it shares with left, and two tests."""
    from seattle import houses
    seen = np.array([n[1:3] for n in NORTH])
    points = []
    for ray in rays(p, 'left', np.array([n[3:] for n in NORTH])*SIZE['left'][0]/1200):
        for far in range(20, 900):
            q = p[:3]+ray*far
            ground = houses.ground(*q[:2])
            if ground is not None and q[2] < ground:
                break
        points.append(q)
    points = np.array(points)

    def place(q, spots):
        right, up, ahead = basis(*q[3:6])
        d = spots-q[:3]
        return NORTH_CENTRE+np.exp(q[6])*np.c_[d@right, -(d@up)]/(d@ahead)[:, None]

    def camera(rows, picks, loose):
        def residual(q):
            return np.r_[((place(q, points[rows])-picks[rows])/.7).ravel(), (q[:3]-p[:3])/loose, q[5]/.02]
        return min((least_squares(residual, np.r_[p[:3], np.radians(a), -.1, 0, np.log(1800)], x_scale=[1, 1, 1, .01, .01, .01, .1],
                                  max_nfev=300) for a in (-15, -7, 2)), key=lambda s: s.cost).x

    every = np.arange(len(NORTH))
    for name, loose in (('at the camera of left', 1e-4), ('free to move', 3)):
        q = camera(every, seen, loose)
        out = [np.hypot(*(place(camera(np.delete(every, i), seen, loose), points)-seen)[i]) for i in every]
        rng, false = np.random.default_rng(5), []
        for _ in range(20):
            o = rng.permutation(len(every))
            false.append(rms(np.hypot(*(place(camera(every, seen[o], loose), points)-seen[o]).T)))
        print('5219,', name, q[:3].round(1), 'azimuth %.1f tilt %.1f roll %.1f' % tuple(np.degrees(q[3:6])), 'focal length %.0f px of 1500' % np.exp(q[6]),
              'rms %.1f, left out %.1f, shuffled %.0f to %.0f px' % (rms(np.hypot(*(place(q, points)-seen).T)), rms(out), min(false), max(false)))
        if name.startswith('at'):
            q0 = q
    right, up, ahead = basis(*q0[3:6])
    count = 0
    for i, r in houses.records().items():
        spot = np.array([[*r['at'], houses.ground(*r['at']) or 0]])
        if (spot[0]-q0[:3])@ahead > 5 and 98 < place(q0, spot)[0][0] < 740:
            count += 1
            print('in the field:', i, r['name'])
    print(count, 'modelled houses in the field')


if __name__ == '__main__':
    fit = solve()
    p = fit.x
    import sys
    if sys.argv[1:] == ['north']:
        north(p)
        sys.exit()
    error = np.sqrt(np.diag(np.linalg.inv(fit.jac.T@fit.jac)))
    print('camera', p[:3].round(1), '+-', error[:3].round(1))
    for name in SIZE:
        q, centre = view(p, name)
        print(name, 'azimuth %.1f tilt %.1f roll %.1f' % tuple(np.degrees(q[:3])), 'focal length %.0f px' % np.exp(q[3]), 'centre', centre.round())
    e = size(p, KNOWN)
    print('known points: rms %.1f median %.1f px' % (rms(e), np.median(e)))
    print('shared points: rms %.1f px' % rms(np.hypot(*between(p).T)))
    rng, wide = np.random.default_rng(1882), (60, 60, 30)

    def left_out(known):
        """Misses of 6 points that the solution did not use, 8 times over, and the cameras."""
        out, spots = [], []
        for _ in range(8):
            order = rng.permutation(len(known))
            q = solve([known[i] for i in order[6:]], wide).x
            out.extend(size(q, [known[i] for i in order[:6]]))
            spots.append(q[:3])
        return 'left out: rms %.1f median %.1f px, camera' % (rms(out), np.median(out)), np.mean(spots, 0).round(1), '+-', np.std(spots, 0).round(1)

    print('true,', *left_out(KNOWN))
    # The slope is nearly a plane, and a plane mirrored looks the same from below.
    # So the mirrored town has a near-solution with the camera under the ground.
    # The cupola and the tower, which stand clear of the slope, break it.
    false = [(k[0], (-300-k[1][0], *k[1][1:]), *k[2:]) for k in KNOWN]
    q = solve(false, wide).x
    print('mirrored, all points: rms %.1f median %.1f px, camera' % (rms(size(q, false)), np.median(size(q, false))), q[:3].round())
    print('mirrored,', *left_out(false))
    for _ in range(6):
        order = rng.permutation(len(KNOWN))
        false = [(k[0], k[1], *KNOWN[i][2:]) for k, i in zip(KNOWN, order)]
        e = size(solve(false, wide).x, false)
        print('shuffled, all points: rms %.0f median %.0f px' % (rms(e), np.median(e)))
