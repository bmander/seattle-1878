"""The lakes behind the town, from "lakes" in grades.json.

farfield.py shapes the ground to them, foliage.py keeps its plants out of them
and src/lakes.js draws their water.
"""
import numpy as np
from seattle.grades import grades

WATERS = grades['outskirts']['lakes']['waters']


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
    for water in WATERS:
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
        steep = np.clip(.05+(y[near]-1900)/2000, .05, .3) if water['name'] == 'Lake Union' else .3
        bank = np.clip(was, level+.15+.012*np.minimum(d, 60), level+.3+steep*d)
        h[near] = np.where(d < 0, level-.3-.07*np.minimum(-d, 70), np.where(d < 150, bank, was))
    return h
