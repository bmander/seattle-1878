"""Ground elevations from grades.json, and the two shapes the modules share.

grades.json explains its units, positions and notes. The town's surface is
assembled in profile() in town.py, which applies the pieces in order.
"""
import json
from pathlib import Path

grades = json.loads(Path(__file__).with_name('grades.json').read_text())
benches = grades['benches']
TIDE = grades['tide']
ZERO = grades['sanborn_zero']
FLAT = grades['lower_town']['level']


def plane(shape, x, y, base=0):
    """Elevation of a level with slopes, base metres above the record."""
    z = base+shape['level']
    for slope in shape.get('slopes', ()):
        at = x if slope['along'] == 'x' else y
        if 'above' in slope:
            run = max(0, at-slope['above'])
        elif 'below' in slope:
            run = min(0, at-slope['below'])
        else:
            run = at-slope['from']
        rise = slope['per_metre']*run
        limit = slope.get('at_most')
        z += rise if limit is None else max(-limit, min(limit, rise))
    return z


def pike_beach(x, y, h):
    """Height h above the tide, raised to the sand that two photographs show at the coal wharf."""
    import numpy as np
    shape, line = grades['north_shore']['pike'], np.array(grades['outskirts']['high_water']['points'], float)
    a, b, c, d = shape['along']

    def ease(t):
        t = np.clip(t, 0, 1)
        return t*t*(3-2*t)
    inland = x-np.interp(y, line[:, 1], line[:, 0])
    sand = np.interp(inland, *np.array(shape['profile'], float).T)
    return h+ease((y-a)/(b-a))*ease((d-y)/(d-c))*np.maximum(0, sand-h)


def bench(name, x, y, h, base=0, pivot=(0, 0)):
    """Ground h after one of the yards in grades.json.

    Pass x and y in the frame the record is written in. Slopes are measured
    from pivot. The elevation of the named feature or floor is base.
    """
    shape = benches[name]
    weight = 1
    for at, axis in (x, 'x'), (y, 'y'):
        lo, hi = shape[axis]
        first, last = shape['ease_'+axis]
        if lo is not None:
            weight = min(weight, (at-lo)/first)
        if hi is not None:
            weight = min(weight, (hi-at)/last)
        if weight <= 0:
            return h
    change = plane(shape, x-pivot[0], y-pivot[1], base)-h
    if shape['mode'] == 'fill':
        change = max(0, change)
    elif shape['mode'] == 'cut':
        change = min(0, change)
    if shape['ease'] == 'smooth':
        weight = weight*weight*(3-2*weight)
    return h+change*weight
