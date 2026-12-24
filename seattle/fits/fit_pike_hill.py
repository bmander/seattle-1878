"""The hillside of cabins between Pike and Pine Street, out of one photograph and one map.

    python3 -m seattle.fits.fit_pike_hill            the camera and the heights it gives
    python3 -m seattle.fits.fit_pike_hill --write    the same, and the spots of data/later/ground/pike-hill.json

The photograph is the panorama from the water that Ron Edge numbered for Paul Dorpat's
article on Princess Angeline's home (MOHAI, later 1890s, 10000 x 3960 pixels):
https://pauldorpat.com/2017/10/22/seattle-now-and-then-princess-angeline-at-home/
Places along and across the slope come from the Sanborn map of 1893. The picture then gives
heights, which the map does not have except at three crossings."""
import json
import sys

import numpy as np
from scipy.optimize import least_squares
from seattle.paths import DATA

SIZE = 10000, 3960
# Upright edges of buildings that the map of 1893 has too: x, y, pixel across, weight.
UPRIGHTS = [
    (-343.25, 342.7, 5575, 1), (-343.25, 324.1, 6600, 1), (-318.35, 342.7, 5490, 1),  # Hotel York, The Ripley on the map
    (-454.05, 306.4, 8690, 1), (-454.05, 288.0, 9875, 1),                             # London House
    (-336.6, 416.35, 1290, .5), (-336.6, 397.85, 2360, .5),                           # Miles House
    (-434.1, 368.0, 4300, 1), (-434.1, 363.8, 4580, 1),                               # cabin 24
]
# The west edge of the planks of West Street, whose heights at Pike, Pine and Stewart are printed.
DECK = [(1030, 2125), (2100, 2195), (3050, 2270), (3500, 2292), (4000, 2325), (5870, 2500), (6600, 2525)]
STREET = [265, 312, 440, 477], [-46.2, -41.59, -33.97, -31.86]
RAILROAD = -470, 340, -52., 3400

# Where the ground can be seen: x on the map of 1893, then the pixel.
GROUND = {
    'below cabin 25': (-424, 4950, 2600), 
    'below cabin 28': (-437, 5750, 2700), 'cabin 29': (-440, 6300, 2815), 'porch of 29': (-444, 6350, 2990),
    'cabin 30': (-430, 6600, 2735), 'cabin 34': (-428, 6850, 2745), 'below cabin 32': (-425, 7250, 2950),
    'carpenter shop': (-452, 7000, 3200), 'foot of its stairs': (-458, 6650, 3190),
    'cabin 11, whitewashed': (-459, 1650, 2690), 'cabin 10': (-454, 1100, 2535), 'cabin 13': (-454, 2240, 2675),
    'cabin 16': (-450, 2900, 2550), 'cabin 23': (-425, 3500, 2520), 'cabin 14': (-461, 2700, 2920),
    'stones below the row': (-465, 1700, 2870), 'foot of the row': (-468, 1700, 2930), 'whitewashed lean-to': (-456, 700, 2580),
    'under the trestle': (-420, 1100, 2215),
    'house above Pike': (-395, 6700, 2440), 'foot of the Pike stairs': (-396, 7070, 2560), 'head of the Pike stairs': (-376, 7050, 1910),
    'cabin 6': (-383, 3700, 2060), 'terrace of cabin 6': (-382, 4000, 2015), 'cabin 7': (-380, 3000, 1915), 'cabin 31': (-396, 1600, 2050),
    'cabin 32 uphill': (-378, 1700, 1805), 'bare bank': (-380, 4700, 1980), 'path': (-393, 4100, 2180),
    'foot of the ladder stairs': (-396, 2660, 2160), 'their head': (-388, 2660, 2000), 'shrubs': (-396, 3400, 2200),
    'head of the board fence': (-358, 3440, 1500), 'foot of the board fence': (-372, 2540, 1610), 'scar in the bank': (-370, 3500, 1600),
    'tall house, foot': (-372, 4950, 1900), 'terrace of cabin 10': (-383, 700, 1850), 'bank by the street': (-392, 200, 1900),
    'Miles House': (-343, 1500, 1440), 'below the boarding house': (-350, 4000, 1500),
}
# What the picture does not show. The roof of the packing house hides the feet of cabins 24 and 27,
# so its ground is no higher than -41.7. Lines of the hill as the map of 1893 draws them, at heights
# of their neighbours above, and the old ground where the new must meet it.
GUESSED = [
    # From the portraits of Kikisoblu by La Roche and Haynes, see fit_kikisoblu.py: where La Roche stood,
    # the foot of the stump, the shed, the older cabin, and the ground on the way to Haynes's camera.
    [-435.3, 357.4, -43.2], [-431.1, 361.9, -43.0], [-427.9, 361.6, -42.5], [-430.8, 356.6, -42.95], [-428.0, 353.3, -42.95], [-424.5, 350.4, -42.95], [-420.8, 347.4, -42.95], [-426, 344, -42.9],
    [-478, 436, -46.0], [-473, 411, -47.0], [-458, 379, -46.0], [-456, 366, -46.6], [-452, 352, -46.6], [-441, 330, -47.6],   # upper line of the bank
    [-486, 437, -52.4], [-484, 413, -52.6], [-476, 392, -52.6], [-469, 379, -52.6], [-465, 366, -52.6], [-460, 352, -52.6], [-455, 340, -52.4],  # its lower line
    [-435, 365, -42.4], [-446, 366, -44.0], [-446, 380, -42.2], [-440, 400, -40.9], [-430, 405, -39.4], [-440, 425, -40.4], [-440, 440, -40.0], [-460, 440, -43.0],
    [-424, 440, -37.0], [-436, 318, -49.6], [-446, 318, -51.0], [-424, 311, -46.6],
    [-360, 345, -28.0], [-352, 330, -26.8], [-360, 318, -28.6], [-350, 350, -24.8], [-360, 405, -25.6], [-362, 426, -26.0], [-352, 435, -21.5], [-352, 392, -22.6],
    [-368, 441, -25.8], [-382, 445, -29.8], [-392, 455, -30.9], [-356, 370, -24.6], [-392, 345, -37.6],
]
OLD = [  # the ground of 1878 along the rim
    [-474, 488, -49.4], [-460, 488, -44.7], [-445, 488, -41.2], [-430, 488, -38.9], [-415, 488, -36.7], [-400, 488, -33.7], [-385, 488, -28.4], [-370, 488, -22.6], [-355, 488, -17.9], [-342, 488, -15.2],
    [-341, 470, -15.9], [-341, 455, -16.4], [-341, 440, -16.7], [-341, 425, -17.2], [-341, 385, -19.2], [-341, 370, -21.8], [-341, 355, -23.4], [-341, 340, -24.5], [-341, 325, -26.0], [-341, 306, -27.2],
    [-355, 302, -29.8], [-370, 302, -32.6], [-385, 302, -35.7], [-391, 285, -38.3], [-391, 268, -41.4],
]
OUTLINE = [-488, 488, -488, 398, -474, 372, -466, 330, -446, 307, -417, 307, -417, 262, -389, 262, -389, 300, -339, 300, -339, 488]


def project(p, at):
    cx, cy, cz, yaw, tilt, roll, f = p
    at = np.atleast_2d(at)-[cx, cy, cz]
    ahead = np.array([np.cos(yaw)*np.cos(tilt), np.sin(yaw)*np.cos(tilt), np.sin(tilt)])
    right = np.array([np.sin(yaw), -np.cos(yaw), 0])
    up = np.cross(right, ahead)
    right, up = right*np.cos(roll)+up*np.sin(roll), up*np.cos(roll)-right*np.sin(roll)
    far = at@ahead
    return np.c_[SIZE[0]/2+f*(at@right)/far, SIZE[1]/2-f*(at@up)/far]


def meet(p, x, u, v):
    """The place on the upright plane at x that a pixel shows."""
    cx, cy, cz, yaw, tilt, roll, f = p
    ahead = np.array([np.cos(yaw)*np.cos(tilt), np.sin(yaw)*np.cos(tilt), np.sin(tilt)])
    right = np.array([np.sin(yaw), -np.cos(yaw), 0])
    up = np.cross(right, ahead)
    right, up = right*np.cos(roll)+up*np.sin(roll), up*np.cos(roll)-right*np.sin(roll)
    ray = ahead+right*(u-SIZE[0]/2)/f-up*(v-SIZE[1]/2)/f
    return np.array([cx, cy, cz])+ray*(x-cx)/ray[0]


def misses(p):
    out = [(project(p, [x, y, -40])[0, 0]-u)/10*w for x, y, u, w in UPRIGHTS]
    along = np.linspace(300, 500, 60)
    edge = project(p, np.c_[np.full(60, -414.6), along, np.interp(along, *STREET)])
    order = np.argsort(edge[:, 0])
    out += [(np.interp(u, edge[order, 0], edge[order, 1])-v)/12 for u, v in DECK]
    x, y, z, v = RAILROAD
    # The horizon is level to about a degree.
    return out+[(project(p, [x, y, z])[0, 1]-v)/40, p[5]/.02]


def solve():
    tries = [least_squares(misses, [x, y, -40, 0, 0, 0, 38000], x_scale=[100, 20, 10, .05, .05, .02, 5000], loss='soft_l1')
             for x in (-900, -1000, -1100) for y in (360, 400)]
    return min(tries, key=lambda t: t.cost).x


def main():
    p = solve()
    print('camera', np.round(p[:3], 1), 'field of view', round(float(np.degrees(2*np.arctan(SIZE[0]/2/p[6]))), 1))
    print('pixels off, across:', np.round(np.array(misses(p)[:len(UPRIGHTS)])*10/[w for *_, w in UPRIGHTS]).astype(int),
          'deck, up:', np.round(np.array(misses(p)[len(UPRIGHTS):-2])*12).astype(int))
    seen = []
    for name, (x, u, v) in GROUND.items():
        _, y, z = meet(p, x, u, v)
        seen.append([x, round(float(y), 1), round(float(z), 1)])
        print(f'{name:28s}', *seen[-1])
    # Land beside and under West Street, just below its planks.
    street = [[x, y, round(float(np.interp(y, *STREET))-d, 1)] for y in (270, 290, 312, 345, 370, 395, 420, 440, 465, 480)
              for x, d in ((-396, .3), (-405, .7 if y > 330 else .3), (-414, 3.2 if 335 < y < 360 else 1.5 if y > 330 else .3))]
    spots = []
    for s in seen+street+GUESSED+OLD:
        # Two readings of one place would make a crease.
        if all(np.hypot(s[0]-t[0], s[1]-t[1]) > 3.5 for t in spots):
            spots.append(s)
    print(len(spots), 'spots')
    if '--write' in sys.argv:
        path = DATA/'later/ground/pike-hill.json'
        rows = json.loads(path.read_text())
        hill = next(r for r in rows if r['id'] == 'Y-pike-hill')
        hill['outline'], hill['spots'] = OUTLINE, spots
        path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')


if __name__ == '__main__':
    main()
