"""The lakes behind the town and Salmon Bay, from "lakes" and "salmon_bay" in grades.json.

farfield.py shapes the ground to them and foliage.py keeps its plants out of them.
src/lakes.js draws the water of the lakes. The bay is part of the Sound and has its sheet.
"""
import numpy as np
from seattle.grades import grades

WATERS = grades['outskirts']['lakes']['waters']
BAY = grades['outskirts']['salmon_bay']
BEND = 14700000  # as in src/outland.js


def distance(ring, x, y):
    """Metres from the shore, negative over the water."""
    a = np.array(ring, float)
    b = np.roll(a, -1, axis=0)
    p = np.stack([np.ravel(x), np.ravel(y)], -1).astype(float)
    near, odd = np.full(len(p), np.inf), np.zeros(len(p), bool)
    for (ax, ay), (bx, by) in zip(a, b):
        way = np.array([bx-ax, by-ay])
        t = np.clip(((p-(ax, ay))@way)/max(way@way, 1e-9), 0, 1)
        near = np.minimum(near, np.hypot(*(p-(ax, ay)-t[:, None]*way).T))
        if ay != by:
            odd ^= ((ay > p[:, 1]) != (by > p[:, 1])) & (p[:, 0] < (bx-ax)*(p[:, 1]-ay)/(by-ay)+ax)
    return np.where(odd, -near, near).reshape(np.shape(x))


def wet(x, y):
    """Whether a place lies in a lake."""
    for water in [*WATERS, BAY]:
        (l, b), (r, t) = np.min(water['shore'], 0), np.max(water['shore'], 0)
        if l <= x <= r and b <= y <= t and distance(water['shore'], np.array([x]), np.array([y]))[0] < 0:
            return True
    return False


def shape(x, y, h):
    """The relief h, in metres above the tide, with a bed under each lake and a bank round it."""
    h = h.copy()
    for water in WATERS:
        (l, b), (r, t) = np.min(water['shore'], 0), np.max(water['shore'], 0)
        near = (x > l-160) & (x < r+160) & (y > b-160) & (y < t+160)
        d, level, was = distance(water['shore'], x[near], y[near]), water['level'], h[near]
        # The town end of Lake Union is filled today. It was low and marshy, with a gentle bank.
        # Capitol Hill comes down to its east side, where the sheet of 1893 prints 56 to 115 feet near the shore.
        # Under Franklin Street it is steeper still: two houses stand 31 m over the lake and 85 m from it in photograph JR.
        most = .3+.12*np.clip((x[near]-1500)/100, 0, 1)*np.clip((1950-y[near])/150, 0, 1)
        steep = np.clip(.05+np.maximum((y[near]-1900)/2000, (x[near]-1300)/800), .05, most) if water['name'] == 'Lake Union' else .3
        bank = np.clip(was, level+.15+.012*np.minimum(d, 60), level+.3+steep*d)
        h[near] = np.where(d < 0, level-.3-.07*np.minimum(-d, 70), np.where(d < 150, bank, was))
    return tidal(x, y, h)


def tidal(x, y, h):
    """Salmon Bay as it was before the locks of 1916 raised it, which now lies dry in the modern relief."""
    (l, b), (r, t) = np.min(BAY['shore'], 0), np.max(BAY['shore'], 0)
    near = (x > l-900) & (x < r+900) & (y > b-900) & (y < t+900)
    e, n, was = x[near], y[near], h[near]
    d = distance(BAY['shore'], e, n)
    # The survey's contours of two feet lie about 7 m apart behind the mills. Under the bluffs they crowd.
    low = np.clip((e+n-6700)/300, 0, 1)
    bank = np.clip(was, .35+.012*np.minimum(d, 60), .5+(.3-.2*low)*d)
    # The open Sound beyond the mouth stays as it was.
    here = np.where(d < 0, np.minimum(was, -.4-.05*np.minimum(-d, 60)), np.where((d < 150) & (was > -.5), bank, was))
    # The page bends the relief with the earth but not the sheet of the sea. That would drown four metres
    # of this shore. The land round the bay is lifted by as much, and less and less behind it.
    fade = np.clip((d-250)/600, 0, 1)
    h[near] = here+(e*e+n*n)/BEND*(1-fade*fade*(3-2*fade))
    return h
