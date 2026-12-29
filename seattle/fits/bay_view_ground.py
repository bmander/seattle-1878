"""The ground of the Bay View Brewery, from the feet of its walls.

    python3 -m seattle.fits.bay_view_ground --write     puts the heights into yards-south-seattle.json

Heights are metres above the planks of Grant Street, in the frame of fit_bay_view: x east of the middle of the road,
y north. MEASURED are feet of walls read through the cameras of that fit: the malt house and the cellars to the south
in EL, the west side in the view of about 1915. The slope of the yard to the north is the one on which EN shows all of
the sand from the road to the boiler house. The rest is drawn between them and is a guess.

The hill to the south is gone. EL was taken 47 m above the road, FC 44 m and FF 31 m, where the ground is 10, 17 and 14 m high
now. HILL holds it up at these places and below the lines of sight to the feet of the walls, and lets it fall to the present
ground in the east. WASHED is the same after the water of the South Canal ran over it, for FC looks through where it stood
in EL. Between the two cameras both are a guess.
"""

import json
import sys

import numpy as np
from scipy.interpolate import LinearNDInterpolator

from seattle.fits.fit_bay_view import in_walk
from seattle.paths import DATA

FILE = DATA / 'later/ground/yards-south-seattle.json'
MEASURED = [
    (43.2, 30, 4.1), (42, 21, 4), (41, 11.5, 4.1), (40.6, 10.5, 4.3), (39.6, 3, 4.9), (38.6, -7, 5.6), (37.8, -15, 6),
    (42, -16, 7.2), (45, -16.5, 7.5), (48, -17, 7.7), (51.5, -17.5, 8.2), (52.6, -12, 9.2), (54, -5, 9.3), (55.2, 2, 9.1),
    (56.4, -17.4, 11.7), (59.5, -17.8, 11.7), (64, -18.4, 11),
    (46.2, 45.8, 4.1), (45, 36, 4.1),
]  # fmt: skip
# Rows from west to east.
ROWS = {
    -76: [(26, -0.3), (34, 0.2), (47, 0.5)],
    -45: [(24, -0.3), (29, 0.6), (37, 6.6), (44, 9.5), (54, 12), (66, 14)],
    -30: [(26, -0.3), (32, 0.8), (40, 4.6), (45, 6), (50, 8), (56, 10.5), (62, 11.5), (72, 13)],
    -17: [(27, -0.3), (32, 1), (36, 4.8), (73, 12.5), (80, 15)],
    -4: [(30, -0.3), (36.5, 4.6), (75, 13.8), (82, 16)],
    10: [(32, -0.3), (39, 3.7), (57, 8.4), (74, 13.5), (82, 16)],
    21: [(33, -0.3), (40, 3.6), (58.5, 4.8), (64, 5.4), (79, 9.5), (83, 12)],
    33: [(33, -0.3), (41, 3.6), (59.5, 4.5), (72, 5.4), (79, 8.6), (84, 11)],
    50: [(30, -0.3), (41, 3.6), (46, 4), (63, 4.2), (71, 5.6), (77, 9), (82, 11)],
    66: [(24, -0.3), (38, 2.5), (48, 3.2), (66, 3.5), (72, 5), (77, 6.6)],
    84: [(20, -0.3), (38, 1.5), (48, 2.1), (66, 2.4), (72, 3)],
    104: [(18, -0.3), (45, 0.8), (68, 1.1)],
    124: [(18, -0.3), (45, -0.2), (66, -0.2)],
}

HILL = {
    -58: [(26, -0.3), (31, 0.8), (37, 6), (44, 10), (54, 12.5), (66, 14.5), (90, 18), (130, 26), (175, 37)],
    -84: [(27, -0.3), (33, 2.5), (40, 9.5), (48, 13.4), (58, 17.5), (72, 23), (90, 28), (110, 32), (130, 34), (150, 35), (180, 36)],
    -110: [(28, -0.3), (36, 5), (48, 15), (62, 23), (76, 31.5), (91, 37.5), (110, 42), (130, 43), (160, 39), (190, 33)],
    -141: [(28, -0.3), (38, 7), (50, 17), (62, 26), (76, 36), (91.5, 45.5), (110, 48), (130, 47), (160, 41), (200, 29)],
    # From here to the south both states are the same: no picture shows a change.
    -172: [(28, -0.3), (38, 6.5), (50, 14), (62, 20), (80, 25), (95, 27.4), (110, 29.4), (130, 34.3), (153, 36.5), (194, 28.6)],
    -200: [(28, -0.3), (38, 7), (50, 15), (62, 21), (80, 27), (95, 30), (110, 32), (130, 37), (155, 38), (200, 28)],
    -250: [(22, -0.3), (34, 6), (50, 16), (70, 26), (91, 34), (110, 36), (130, 40), (160, 39), (208, 29)],
    -311: [(-14, -0.3), (10, 4), (40, 16), (70, 30), (91, 37), (109.5, 42.4), (130, 44), (160, 39), (205, 30)],
    -360: [(-20, 0), (0, 6), (20, 15), (40, 24), (60, 29), (80, 31), (110, 37), (140, 37), (185, 29)],
    # FF was taken from (44, -383), 31.5 m up.
    -383: [(-16, 2), (0, 8), (20, 18), (34, 25.5), (44, 29.8), (60, 32), (80, 33), (110, 37), (140, 37), (180, 36)],
    -408: [(-16, 2), (0, 7), (20, 14), (40, 20), (60, 25), (80, 28), (110, 33), (140, 35), (180, 38)],
    -430: [(-16, 2), (0, 5), (20, 9), (40, 13), (60, 14.5), (80, 15), (110, 17), (140, 24), (175, 34)],
}
WASHED = {
    -58: [(26, -0.3), (31, 0.8), (37, 6), (44, 11.5), (52, 15.5), (60, 16.5), (67, 13), (76, 10.5), (90, 12), (130, 19), (175, 35)],
    -100: [(28, -0.3), (36, 5), (46, 15), (56, 20.5), (66, 21), (74, 17), (84, 14), (95, 14.5), (110, 17), (130, 23), (150, 30), (185, 34)],
    -150: [(28, -0.3), (38, 6), (50, 13), (62, 19), (80, 23), (95, 25), (110, 27), (130, 32), (150, 35), (190, 29)],
    -172: [(28, -0.3), (38, 6.5), (50, 14), (62, 20), (80, 25), (95, 27.4), (110, 29.4), (130, 34.3), (153, 36.5), (194, 28.6)],
    -200: [(28, -0.3), (38, 7), (50, 15), (62, 21), (80, 27), (95, 30), (110, 32), (130, 37), (155, 38), (200, 28)],
    -250: [(22, -0.3), (34, 6), (50, 16), (70, 26), (91, 34), (110, 36), (130, 40), (160, 39), (208, 29)],
    -311: HILL[-311],
    **{y: HILL[y] for y in (-360, -383, -408, -430)},
}


def slope(rows, step=9):
    """The hill of `rows` as heights a few metres apart."""
    p = np.array([(x, y, z) for y, row in rows.items() for x, z in row], float)
    high = LinearNDInterpolator(p[:, :2] * (1, 0.5), p[:, 2])
    grid = np.array([(x, y) for y in np.arange(-430, -57, step) for x in np.arange(-18, 209, step)])
    z = np.nanmean([high((grid + d) * (1, 0.5)) for d in ((0, 0), (3, 0), (-3, 0), (0, 6), (0, -6))], axis=0)
    keep = np.isfinite(high(grid * (1, 0.5)))
    return np.vstack([p, np.c_[grid, z][keep & np.array([np.hypot(*(p[:, :2] - g).T).min() > 5 for g in grid])]])


def controls():
    out = list(MEASURED)
    for y, row in ROWS.items():
        out += [(8, y, -0.3), (3.2, y, -2.6)] + [(x, y, z) for x, z in row]
    out += [(x, 128, -2.4) for x in (3.2, 24, 45, 66)]
    return np.array(out, float)


def spots(step=4.2):
    p = controls()
    high = LinearNDInterpolator(p[:, :2], p[:, 2])
    xs, ys = np.arange(8, 86, step), np.arange(-76, 125, step)
    grid = np.array([(x, y) for y in ys for x in xs])
    z = high(grid)
    # The mean of five neighbours takes the edges off the triangles, but not at the road.
    near = np.mean([high(grid + d) for d in ((0, 0), (1.4, 0), (-1.4, 0), (0, 1.4), (0, -1.4))], axis=0)
    z = np.where((grid[:, 0] > 12) & np.isfinite(near), near, z)
    keep = np.isfinite(z)
    # Not too close to a measured foot, which goes in as it is.
    keep &= np.array([np.hypot(*(p[: len(MEASURED), :2] - g).T).min() > 2 for g in grid])
    edge = [(3.2, y, -2.6) for y in ys] + [(x, 128, -2.4) for x in np.arange(3.2, 68, step)]
    return np.vstack([MEASURED, np.c_[grid[keep], z[keep]], edge])


def main():
    heights = {'Y-bay-view': spots(), 'Y-bay-view-hill': slope(HILL), 'Y-bay-view-washed': slope(WASHED)}
    heights = {k: [[round(float(v), 2 if i == 2 else 1) for i, v in enumerate(in_walk(p))] for p in h] for k, h in heights.items()}
    print({k: len(h) for k, h in heights.items()})
    if '--write' in sys.argv:
        lines = FILE.read_text().split('\n')
        for i, line in enumerate(lines):
            if line.startswith('{"id": "Y-bay-view'):
                q = json.loads(line.rstrip(','))
                q['spots'] = heights[q['id']]
                lines[i] = json.dumps(q, ensure_ascii=False) + (',' if line.endswith(',') else '')
        FILE.write_text('\n'.join(lines))


if __name__ == '__main__':
    main()
