"""The camera of Glover's print, for the opening of the walk.

    python3 -m seattle.tools.overlook          public/overlook/camera.json, and print.webp from the scan

The opening shows the print, and the model takes its place from the same point of
view. Glover drew no true perspective, so no camera meets all of his street corners.
This fits the nearest one to the corners of data/glover/ties*.json, then stores how far
each part of the print lies from it. The viewer bends the first picture of the model
by that much, and lets go of it on the way down to the street.
"""
import json
import math

import numpy as np
from scipy.optimize import least_squares

from seattle.paths import PUBLIC
from seattle.fits import fit_south
from seattle.maps import glover
from seattle import houses

out = PUBLIC/'overlook'
WIDE, HIGH = 9536, 5936
# The picture on the sheet without its margins, and where the eye should rest when
# the screen does not take in all of it, as fractions of the scan.
SHEET = dict(left=.0265, right=.9735, top=.04, bottom=.8385, x=.6, y=.56)
SPREAD = 1100          # reach of one corner in the correction, in print pixels
STIFF = 3
COLUMNS, ROWS = 64, 48
# The horizon as drawn, and its weight against the corners.
LINE = np.array([[x, 2290] for x in (400, 1900, 3400, 4900, 6400, 7900, 9300)], float)
LEVEL = 3


def ground():
    """Corners on the ground of the model, and where the print has them."""
    tie = glover.tie()
    # Without a height of their own: the wharves and the made ground at the tide.
    z = [-51.5 if (h := houses.ground(*p)) is None else h for p in tie.town]
    return np.c_[tie.town, z], tie.print


def axes(yaw, pitch, roll):
    return np.array(fit_south.axes(yaw, pitch, roll))


def project(p, points):
    a, b, depth = axes(*p[3:6])@(points-p[:3]).T
    return np.c_[WIDE/2+p[6]*a/depth, HIGH/2-p[6]*b/depth]


def skyline(p, across):
    """Height of the level horizon in the picture at these columns."""
    right, up, forward = axes(*p[3:6])
    a = (np.asarray(across, float)-WIDE/2)/p[6]
    return HIGH/2+p[6]*(a*right[2]+forward[2])/up[2]


def solve(points, marks):
    scale = np.array([100, 100, 100, .1, .1, .1, 1000])
    def gaps(v):
        p = v*scale
        level = (skyline(p, LINE[:, 0])-LINE[:, 1])/40*LEVEL
        return np.r_[((project(p, points)-marks)/40).ravel(), level]
    best = None
    for yaw in (.2, .6):
        for far in (1200, 2200):
            at = np.array([-100, -350])-far*np.array([math.cos(yaw), math.sin(yaw)])
            start = np.array([*at, .4*far, yaw, -.35, 0, 9000])
            fit = least_squares(gaps, start/scale, loss='soft_l1', max_nfev=600)
            if best is None or fit.cost < best.cost:
                best = fit
    return best.x*scale


def bend(points, marks, camera):
    """Smooth gaps from the print to the camera on a grid over the scan, as fractions of it."""
    gaps = project(camera, points)-marks
    # The sky moves up and down with the horizon.
    level = skyline(camera, LINE[:, 0])-LINE[:, 1]
    for lift in (0, 550, 1100, 1650, 2200):
        marks = np.vstack([marks, LINE-[0, lift]])
        gaps = np.vstack([gaps, np.c_[0*level, level]])
    def kernel(p, q):
        return np.exp(-(np.linalg.norm(p[:, None]-q[None], axis=2)/SPREAD)**2/2)
    near = kernel(marks, marks)
    w = np.linalg.solve(near+STIFF*np.eye(len(marks)), gaps)
    left = np.linalg.norm(near@w-gaps, axis=1)
    x, y = np.meshgrid(np.linspace(0, WIDE, COLUMNS), np.linspace(0, HIGH, ROWS))
    grid = kernel(np.c_[x.ravel(), y.ravel()], marks)@w/[WIDE, HIGH]
    # Nothing to bend toward past the edges of the picture.
    side = np.clip((np.minimum(x/WIDE-SHEET['left'], SHEET['right']-x/WIDE)/.09).ravel(), 0, 1)
    grid[:, 0] *= side*side*(3-2*side)
    return grid, np.linalg.norm(gaps, axis=1), left


def main():
    points, marks = ground()
    camera = solve(points, marks)
    print('horizon', skyline(camera, LINE[:, 0]).round(), 'drawn at', LINE[:, 1])
    grid, before, after = bend(points, marks, camera)
    print('eye', camera[:3].round(), 'median gap', round(np.median(before)), 'px, bent', round(np.median(after)),
          'px, worst', round(after.max()), 'px of', WIDE)
    out.mkdir(exist_ok=True)
    (out/'camera.json').write_text(json.dumps(dict(
        cam=camera[:3].round(2).tolist(), axes=axes(*camera[3:6]).round(6).tolist(),
        fov=round(math.degrees(2*math.atan(WIDE/2/camera[6])), 4), aspect=WIDE/HIGH, sheet=SHEET,
        columns=COLUMNS, rows=ROWS, bend=grid.round(5).ravel().tolist()), separators=(',', ':'))+'\n')
    if (glover.cache/'full.jpg').exists():
        import cv2
        scan = glover.scan()
        assert scan.shape[:2] == (HIGH, WIDE), scan.shape
        small = cv2.resize(scan, (3600, round(3600*HIGH/WIDE)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(out/'print.webp'), small, [cv2.IMWRITE_WEBP_QUALITY, 62])


if __name__ == '__main__':
    main()
