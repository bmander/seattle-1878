"""A free camera, for photographs that the Viewfinder has not solved.

The fits in seattle/fits/ solve for it. It is a row of seven numbers: x, y, z, yaw,
tilt, roll and the focal length in pixels. Yaw counts from the first axis towards
the second. The surveyed photographs are in viewfinder.py and cameras.py.

`project` and `pixels` draw the same picture. One multiplies with all three axes at
once, the other with one after the other, and that can change the last bit of a
result. A fit keeps to the one it was made with.
"""
from math import asin, atan, atan2, cos, degrees, sin

import numpy as np

from seattle.tools.later_photographs import GRID, LAT, LNG


def rolled(right, ahead, roll):
    up = np.cross(right, ahead)
    return right*cos(roll)+up*sin(roll), up*cos(roll)-right*sin(roll), ahead


def basis(yaw, tilt, roll):
    """Right, up and forward."""
    return rolled(np.array([sin(yaw), -cos(yaw), 0]), np.array([cos(yaw)*cos(tilt), sin(yaw)*cos(tilt), sin(tilt)]), roll)


def bearing(az, tilt, roll):
    """The same for an azimuth that counts from the second axis, away from the first."""
    return rolled(np.array([cos(az), sin(az), 0]), np.array([-sin(az)*cos(tilt), cos(az)*cos(tilt), sin(tilt)]), roll)


def axes(p):
    """Right, up and forward of a camera x, y, z, yaw, tilt, roll, focal length."""
    return np.array(basis(*p[3:6]))


def through(turn, focal, size, away, centre=(.5, .5)):
    """Pixels of points `away` from the eye. The rows of `turn` are right, up and forward."""
    a, b, far = turn@away.T
    return np.c_[size[0]*centre[0]+focal*a/far, size[1]*centre[1]-focal*b/far]


def project(p, at, size, centre=(.5, .5)):
    """`centre` is where the lens points on the scan, in shares of its width and height."""
    return through(axes(p), p[6], size, np.atleast_2d(at)-p[:3], centre)


def ray(p, pixel, size):
    return np.array([(pixel[0]-size[0]/2)/p[6], (size[1]/2-pixel[1])/p[6], 1])@axes(p)


def pixels(turn, focal, centre, away, depth=None):
    """Pixels of points `away` from the eye, one axis after the other. `depth` replaces their distance along the lens."""
    right, up, ahead = turn
    depth = away@ahead if depth is None else depth
    return np.c_[centre[0]+focal*(away@right)/depth, centre[1]-focal*(away@up)/depth]


def rays(turn, focal, centre, seen):
    """Directions of pixels."""
    right, up, ahead = turn
    u, v = ((np.asarray(seen, float)-centre)/focal).T
    return ahead+u[:, None]*right-v[:, None]*up


def tied(q, guess):
    """Sizes by name from a row of unknowns, and how far each strays from its guess in units of its freedom."""
    s = dict(zip(guess, q))
    return s, [(s[k]-a)/b for k, (a, b) in guess.items()]


def spread(t):
    """Expected errors of the unknowns of a fit."""
    return np.sqrt(np.diag(np.linalg.pinv(t.jac.T@t.jac)))


def entry(letter, p, picks, size, source, first, centre=None, **words):
    """One line of data/later/photographs.json. Marks are numbered down from `first`."""
    turn = axes(p)
    east, north, up = GRID.T@p[:3]
    ahead, right = GRID.T@turn[2], GRID.T@turn[0]
    az, tilt = atan2(-ahead[0], ahead[1]), asin(ahead[2])
    level = np.array([cos(az), sin(az), 0])
    marks = []
    for name, (at, pixel) in picks.items():
        if not (0 < pixel[0] < size[0] and 0 < pixel[1] < size[1]):
            continue
        fit = project(p, at, size, centre or (.5, .5))[0]
        marks.append(dict(i=first-len(marks), id=f'{letter}-{len(marks)+1}'.lower(), name=name, xyz=np.round(at, 3).tolist(), obs=np.round(np.divide(pixel, size), 5).tolist(),
                          fit=np.round(fit/size, 5).tolist(), err=round(float(np.hypot(*(fit-pixel))*900/size[0]), 2), modeled=False))
    return dict(letter=letter, j='later/'+letter, **words, station=None, photo=None, window=dict(captured_at_lower=None, captured_at_upper=None), localFit=True,
                lat=LAT+north/111182, lng=LNG+east/75191, alt=up+55, az=az, tilt=tilt, roll=atan2(right@np.cross(level, ahead), right@level),
                fov=degrees(2*atan(size[0]/2/p[6])), aspect=size[0]/size[1], **({'centre': np.round(centre, 5).tolist()} if centre else {}), cam=np.round(p[:3], 3).tolist(), axes=np.round(turn, 7).tolist(), marks=marks,
                rms=round(float(np.sqrt(np.mean([m['err']**2 for m in marks]))), 2), source=source)
