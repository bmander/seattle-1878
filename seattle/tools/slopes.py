"""A slope map of the town's ground, to find banks and bumps that no source has.

    python3 -m seattle.tools.slopes                      build/slopes.png and a table of the streets
    python3 -m seattle.tools.slopes --before OLD.gz      two maps, on the left the ground of a copy of
                                                         public/coast/index.gz made before the change
    python3 -m seattle.tools.slopes --area -140 155 -740 -380

The map is shaded by steepness, with contours every 2 m above the zero of the Sanborn
sheets. Pairs of figures at the crossings are the height printed there and, below it,
the model's. The table samples the middle of each surveyed street every 15 m. "bump" is
the largest change of grade from one stretch to the next. A graded street has a few in
100. Run it after town.py. It needs matplotlib.
"""
import argparse
import gzip
import json
from pathlib import Path

import numpy as np
from scipy.interpolate import RegularGridInterpolator

from seattle.paths import BUILD, PUBLIC, ROOT
from seattle.grades import ZERO, grades

BAKE = 'public/coast/index.gz'
STEP = 15
SURFACE, INK, MUTED = '#fcfcfb', '#0b0b0b', '#52514e'
# One hue from light to dark. Steeper than 50 in 100 is all one shade.
RAMP = ['#f4f8fd', '#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b']


def ground(raw):
    """Height above the Sanborn zero at (y, x)."""
    town = json.loads(gzip.decompress(raw))
    return RegularGridInterpolator((town['ys'], town['xs']), np.array(town['grid'])-ZERO, bounds_error=False)


def streets():
    return {r['name']: np.array(r['points']) for r in json.loads((PUBLIC/'survey/streets.json').read_text())['roads']}


def middle(height, line):
    """Heights and grades in 100 along a street, west to east or south to north."""
    line = line if np.ptp(line[:, 0]) > np.ptp(line[:, 1]) and line[0, 0] < line[-1, 0] or line[0, 1] < line[-1, 1] else line[::-1]
    at = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    s = np.arange(0, at[-1], STEP)
    z = height(np.c_[np.interp(s, at, line[:, 1]), np.interp(s, at, line[:, 0])])
    z = z[np.isfinite(z)]
    return z, np.diff(z)/STEP*100


def table(old, new):
    print(f'{"":12}{"steepest":>9}{"bump":>6}' + ('' if old is None else f'{"before":>12}'))
    for name, line in streets().items():
        row = [middle(f, line)[1] for f in (new, old) if f is not None]
        if len(row[0]) > 2:
            print(f'{name:12}'+'   '.join(f'{np.abs(g).max():9.0f}{np.abs(np.diff(g)).max():6.0f}' for g in row))


def draw(maps, area, path):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.colors import LinearSegmentedColormap
    w, e, s, n = area
    x, y = np.arange(w, e+1, 2.), np.arange(s, n+1, 2.)
    X, Y = np.meshgrid(x, y)
    high = 10
    fig, axes = plt.subplots(1, len(maps), figsize=(high*(e-w)/(n-s)*len(maps)+1.6, high+.9), squeeze=False,
                             facecolor=SURFACE, layout='constrained')
    ramp = LinearSegmentedColormap.from_list('steep', RAMP)
    for ax, (title, height) in zip(axes[0], maps):
        z = height((Y, X))
        dy, dx = np.gradient(z, 2)
        shade = ax.imshow(np.hypot(dx, dy)*100, cmap=ramp, vmin=0, vmax=50, origin='lower', extent=(w-1, x[-1]+1, s-1, y[-1]+1))
        lines = ax.contour(X, Y, z, levels=np.arange(0, 90, 2), colors=INK, linewidths=.45, alpha=.7)
        ax.clabel(lines, levels=np.arange(0, 90, 10), fontsize=7, fmt='%d m')
        for name, p in streets().items():
            ax.plot(*p.T, color='white', lw=2.6, alpha=.9)
            ax.plot(*p.T, color=MUTED, lw=.8)
            inside = p[(p[:, 0] > w+4) & (p[:, 0] < e-4) & (p[:, 1] > s+4) & (p[:, 1] < n-4)]
            if len(inside) > 1:
                a, b = inside[:2]
                side = abs(b[0]-a[0]) > abs(b[1]-a[1])
                ax.text(*(a+b)/2, name, fontsize=8, color=INK, ha='center', va='center', rotation=0 if side else 90,
                        bbox=dict(boxstyle='round,pad=.2', fc=SURFACE, ec='none', alpha=.85))
        for a, b, feet, _ in grades['outskirts']['levels']['points']:
            if w < a < e and s < b < n:
                ax.text(a, b, f'{feet*.3048:.1f}\n{float(height((b, a))):.1f}', fontsize=6.5, color=INK, ha='center', va='center',
                        bbox=dict(boxstyle='round,pad=.2', fc=SURFACE, ec=MUTED, lw=.4))
        ax.set_title(title, color=INK, fontsize=11, loc='left')
        ax.set(xlim=(w, e), ylim=(s, n), aspect='equal')
        ax.tick_params(labelsize=7, colors=MUTED, length=2)
        for edge in ax.spines.values():
            edge.set_visible(False)
    bar = fig.colorbar(shade, ax=axes, shrink=.45, pad=.01, extend='max')
    bar.set_label('Slope, metres in 100', color=MUTED, fontsize=8)
    bar.ax.tick_params(labelsize=7, colors=MUTED)
    bar.outline.set_visible(False)
    path.parent.mkdir(exist_ok=True)
    fig.savefig(path, dpi=170)
    print(path)


if __name__ == '__main__':
    say = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    say.add_argument('--before', type=Path, metavar='INDEX')
    say.add_argument('--area', nargs=4, type=float, default=[-325, 155, -870, -300], metavar=('WEST', 'EAST', 'SOUTH', 'NORTH'))
    say.add_argument('--out', type=Path, default=BUILD/'slopes.png')
    q = say.parse_args()
    new = ground((ROOT/BAKE).read_bytes())
    old = ground(q.before.read_bytes()) if q.before else None
    table(old, new)
    draw(([(f'Before ({q.before})', old)] if old else [])+[('Now' if old else 'Slope of the ground', new)], q.area, q.out)
