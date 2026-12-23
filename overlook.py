"""The camera of Glover's print, for the opening of the walk.

    python3 overlook.py          public/overlook/camera.json, and print.webp from the scan

The opening shows the print, and the model takes its place from the same point of
view. Glover drew no true perspective, so no camera meets all of his street corners.
This fits the nearest one to the corners of glover/ties*.json, then stores how far
each part of the print lies from it. The viewer bends the first picture of the model
by that much, and lets go of it on the way down to the street.
"""
import gzip
import json
import math

import numpy as np
from scipy.interpolate import RegularGridInterpolator
from scipy.optimize import least_squares

import glover

here = glover.here
out = here/'public/overlook'
# Points besides the street corners: print pixel, and place x, y, z in the town.
EXTRA = json.loads((here/'overlook.json').read_text())
WIDE, HIGH = EXTRA['scan']
SPREAD = 1100          # reach of one corner in the correction, in print pixels
STIFF = 3
COLUMNS, ROWS = 64, 48
LINE = np.array(EXTRA['horizon'], float)


def ground():
    """Corners on the ground of the model, and where the print has them."""
    city = json.loads(gzip.open(here/'public/coast/index.gz').read())
    xs, ys, grid = [np.array(city[k], float) for k in ('xs', 'ys', 'grid')]
    level = RegularGridInterpolator((ys, xs), grid)
    tie = glover.tie()
    x, y = tie.town.T
    z = level(np.c_[np.clip(y, ys[0], ys[-1]), np.clip(x, xs[0], xs[-1])])
    z = np.where(x < xs[0], np.minimum(z, -51.5), z)
    return np.c_[x, y, z], tie.print


def axes(yaw, pitch, roll):
    forward = np.array([math.cos(yaw)*math.cos(pitch), math.sin(yaw)*math.cos(pitch), math.sin(pitch)])
    right = np.array([math.sin(yaw), -math.cos(yaw), 0])
    up = np.cross(right, forward)
    c, s = math.cos(roll), math.sin(roll)
    return np.array([c*right+s*up, c*up-s*right, forward])


def project(p, points):
    a, b, depth = axes(*p[3:6])@(points-p[:3]).T
    return np.c_[WIDE/2+p[6]*a/depth, HIGH/2-p[6]*b/depth]


def skyline(p, across):
    """Height of the level horizon in the picture at these columns."""
    right, up, forward = axes(*p[3:6])
    a = (np.asarray(across, float)-WIDE/2)/p[6]
    return HIGH/2+p[6]*(a*right[2]+forward[2])/up[2]


def solve(points, marks, weight):
    scale = np.array([100, 100, 100, .1, .1, .1, 1000])
    def gaps(v):
        p = v*scale
        level = (skyline(p, LINE[:, 0])-LINE[:, 1])/40*EXTRA['horizon_weight']
        return np.r_[((project(p, points)-marks)*weight[:, None]/40).ravel(), level]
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
    for lift in (0, 550, 1100, 1650, 2200):
        level = skyline(camera, LINE[:, 0])-LINE[:, 1]
        marks = np.vstack([marks, LINE-[0, lift]])
        gaps = np.vstack([gaps, np.c_[0*level, level]])
    def kernel(p, q):
        return np.exp(-(np.linalg.norm(p[:, None]-q[None], axis=2)/SPREAD)**2/2)
    w = np.linalg.solve(kernel(marks, marks)+STIFF*np.eye(len(marks)), gaps)
    left = np.linalg.norm(kernel(marks, marks)@w-gaps, axis=1)
    x, y = np.meshgrid(np.linspace(0, WIDE, COLUMNS), np.linspace(0, HIGH, ROWS))
    grid = kernel(np.c_[x.ravel(), y.ravel()], marks)@w/[WIDE, HIGH]
    # Nothing to bend toward past the edges of the picture.
    side = np.clip((np.minimum(x/WIDE-.0265, .9735-x/WIDE)/.09).ravel(), 0, 1)
    grid[:, 0] *= side*side*(3-2*side)
    return grid, np.linalg.norm(gaps, axis=1), left


def main():
    points, marks = ground()
    weight = np.ones(len(points))
    if EXTRA['marks']:
        points = np.vstack([points, [m['place'] for m in EXTRA['marks']]])
        weight = np.r_[weight, [m.get('weight', 1) for m in EXTRA['marks']]]
        marks = np.vstack([marks, [m['at'] for m in EXTRA['marks']]])
    camera = solve(points, marks, weight)
    print('horizon', skyline(camera, LINE[:, 0]).round(), 'drawn at', LINE[:, 1])
    grid, before, after = bend(points, marks, camera)
    print('eye', camera[:3].round(), 'median gap', round(np.median(before)), 'px, bent', round(np.median(after)),
          'px, worst', round(after.max()), 'px of', WIDE)
    out.mkdir(exist_ok=True)
    (out/'camera.json').write_text(json.dumps(dict(
        cam=camera[:3].round(2).tolist(), axes=axes(*camera[3:6]).round(6).tolist(),
        fov=round(math.degrees(2*math.atan(WIDE/2/camera[6])), 4), aspect=WIDE/HIGH,
        columns=COLUMNS, rows=ROWS, bend=grid.round(5).ravel().tolist()), separators=(',', ':'))+'\n')
    if (glover.cache/'full.jpg').exists():
        import cv2
        scan = glover.scan()
        assert scan.shape[:2] == (HIGH, WIDE), scan.shape
        small = cv2.resize(scan, (3600, round(3600*HIGH/WIDE)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(out/'print.webp'), small, [cv2.IMWRITE_WEBP_QUALITY, 62])


if __name__ == '__main__':
    main()
