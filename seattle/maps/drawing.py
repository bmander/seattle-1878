"""What the drawings over Glover's and Koch's views and over the maps share.

cv2 is loaded only where something is drawn, because the bake needs the streets alone.
"""
from math import hypot

import numpy as np


def longer(line, reach):
    """A line continued straight past both its ends."""
    d, e = line[0]-line[1], line[-1]-line[-2]
    return np.vstack([line[0]+d/hypot(*d)*reach, line, line[-1]+e/hypot(*e)*reach])


def meet(one, two):
    """Where two lines cross first, or None."""
    for p, q in zip(one, one[1:]):
        for r, s in zip(two, two[1:]):
            m = np.array([q-p, r-s]).T
            if abs(np.linalg.det(m)) > 1e-6:
                t, u = np.linalg.solve(m, r-p)
                if 0 <= t <= 1 and 0 <= u <= 1:
                    return p+t*(q-p)


def dense(line, step):
    """A line with a point every `step` metres or so, since the views bend it."""
    line = np.array(line, float)
    return np.concatenate([a+(b-a)*np.linspace(0, 1, max(2, int(hypot(*(b-a))/step)))[:, None] for a, b in zip(line, line[1:])])


def label(image, text, spot, colour, size=.45):
    import cv2
    spot = tuple(int(v) for v in spot)
    cv2.putText(image, text, spot, 0, size, (255, 255, 255), 3, cv2.LINE_AA)
    cv2.putText(image, text, spot, 0, size, colour, 1, cv2.LINE_AA)


def name_street(image, name, q, at, x0, y0, x1, y1, size=.45):
    """The name of a street at the middle of what a crop shows of its pixels `q`."""
    inside = q[(q > (x0+20, y0+20)).all(1) & (q < (x1-90, y1-10)).all(1)]
    if len(inside):
        label(image, name, at(inside[len(inside)//2]), (0, 0, 220), size)


def ruler(image, x0, y0, x1, y1, k, step):
    """Pixels of the whole scan along the top and the left of a crop enlarged k times."""
    import cv2
    for v in range(-(-x0//step)*step, x1, step):
        cv2.line(image, (int((v-x0)*k), 0), (int((v-x0)*k), 7), (0, 0, 0), 1)
        label(image, str(v), ((v-x0)*k+2, 12), (0, 0, 0), .4)
    for v in range(-(-y0//step)*step, y1, step):
        cv2.line(image, (0, int((v-y0)*k)), (7, int((v-y0)*k)), (0, 0, 0), 1)
        label(image, str(v), (2, (v-y0)*k-2), (0, 0, 0), .4)
