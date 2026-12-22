"""The top of Denny Hill, above the first model, for town.py and farfield.py.

G and AC show the outline of the hill from two places. grades.json lists what
must be added to the ground so that both outlines are met.
"""
from functools import lru_cache
from pathlib import Path
import json

import numpy as np
from scipy.interpolate import RectBivariateSpline


@lru_cache(1)
def table():
    top = json.loads((Path(__file__).resolve().parent/'grades.json').read_text())['denny_hill']['summit']
    x, y, add = (np.array(top[k], float) for k in ('x', 'y', 'add'))
    return x, y, RectBivariateSpline(y, x, add)


def lift(x, y):
    """Metres to add at x, y, which may be arrays."""
    xs, ys, fill = table()
    inside = (xs[0] < x) & (x < xs[-1]) & (ys[0] < y) & (y < ys[-1])
    return np.where(inside, fill.ev(y, x), 0)
