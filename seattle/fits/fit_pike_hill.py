"""The hillside of cabins between Pike and Pine Street, out of one photograph and one map.

    python3 -m seattle.fits.fit_pike_hill            the heights it gives
    python3 -m seattle.fits.fit_pike_hill --write    the same, and the spots of data/later/ground/pike-hill.json

The photograph is the panorama from the water that Ron Edge numbered for Paul Dorpat's
article on Princess Angeline's home (MOHAI, later 1890s, 10000 x 3960 pixels):
https://pauldorpat.com/2017/10/22/seattle-now-and-then-princess-angeline-at-home/
Its camera is that of fit_waterfront_cabins.py. Places along and across the slope come from the
Sanborn map of 1893. The picture then gives
heights, which the map does not have except at three crossings."""
import json
import sys

import numpy as np
from seattle.fits.fit_waterfront_cabins import STREET, meet, solve
from seattle.paths import DATA

# Where the ground can be seen: x on the map of 1893, then the pixel.
GROUND = {
    'below cabin 25': (-424, 4950, 2600), 
    'below the whitewashed boards': (-440, 5750, 2885), 'below cabin 28': (-439, 6310, 2895), 'porch of 29': (-444, 6350, 2990),
    'cabin 30': (-430, 6600, 2735), 'cabin 34': (-428, 6850, 2745), 'below cabin 32': (-425, 7250, 2950),
    'carpenter shop': (-450, 7000, 3290), 'south of it': (-450, 7300, 3290), 'foot of its stairs': (-458, 6650, 3190),
    'cabin 11, whitewashed': (-459, 1650, 2690), 'cabin 10': (-454, 1100, 2535), 'cabin 13': (-454, 2240, 2675),
    'below cabin 12': (-466, 2150, 2860), 'cabin 16': (-450, 2900, 2550), 'cabin 23': (-425, 3500, 2520), 'cabin 14': (-461, 2700, 2920),
    'stones below the row': (-465, 1700, 2870), 'foot of the row': (-468, 1700, 2930), 'whitewashed lean-to': (-456, 700, 2580),
    'under the trestle': (-420, 1100, 2215),
    'house above Pike': (-395, 6760, 2462), 'north end of it': (-395, 6470, 2458), 'foot of the Pike stairs': (-396, 7070, 2560), 'head of the Pike stairs': (-376, 7050, 1910),
    'cabin 6': (-383, 3700, 2060), 'terrace of cabin 6': (-382, 4000, 2015), 'cabin 7': (-380, 3000, 1915), 'below its deck': (-383, 3320, 1925), 'cabin 31': (-396, 1600, 2050),
    'cabin 32 uphill': (-378, 1700, 1805), 'bare bank': (-380, 4700, 1980), 'path': (-393, 4100, 2180),
    'foot of the ladder stairs': (-393.4, 2660, 2160), 'their head': (-388, 2660, 2000), 'shrubs': (-393.2, 3400, 2200),
    'head of the board fence': (-358, 3440, 1500), 'foot of the board fence': (-372, 2540, 1610), 'scar in the bank': (-370, 3500, 1600),
    'tall house, foot': (-372, 4950, 1900), 'terrace of cabin 10': (-383, 700, 1850), 'bank by the street': (-392, 200, 1900),
    'foot of Pike Street, north': (-377, 7130, 1885), 'foot of Pike Street': (-377, 7430, 1895), 'foot of Pike Street, south': (-376, 7760, 1900),
    'Miles House': (-343, 1500, 1440), 'below the boarding house': (-350, 4000, 1500),
}
# What the picture does not show. The roof of the packing house hides the feet of cabins 24 and 27.
# Lines of the hill as the map of 1893 draws them, at heights
# of their neighbours above, and the old ground where the new must meet it.
GUESSED = [
    # From the portraits of Kikisoblu by La Roche and Haynes, see fit_kikisoblu.py: where La Roche stood,
    # the foot of the stump, the shed, the older cabin, and the ground on the way to Haynes's camera.
    [-435.3, 357.4, -44.75], [-431.1, 361.9, -44.55], [-427.9, 361.6, -44.05], [-430.8, 356.6, -44.5], [-428.0, 353.3, -44.5], [-424.5, 350.4, -44.5], [-420.8, 347.4, -44.5], [-426, 344, -44.45],
    [-478, 436, -47.38], [-473, 411, -48.36], [-458, 379, -47.27], [-456, 366, -47.86], [-452, 352, -47.76], [-441, 330, -48.43],   # upper line of the bank
    [-486, 437, -52.4], [-484, 413, -52.6], [-476, 392, -52.6], [-469, 379, -52.6], [-465, 366, -52.6], [-460, 352, -52.6], [-455, 340, -52.4],  # its lower line
    [-435, 365, -43.07], [-446, 366, -44.98], [-446, 380, -43.18], [-440, 400, -41.7], [-430, 405, -39.95], [-440, 425, -41.2], [-440, 440, -40.8], [-460, 440, -44.28],
    [-424, 440, -37.4], [-436, 318, -50.3], [-446, 318, -51.98], [-424, 311, -47.0],
    [-360, 345, -25.99], [-352, 330, -24.58], [-360, 318, -26.59], [-350, 350, -22.54], [-360, 405, -23.59], [-364, 428, -26.3], [-364, 434, -26.6], [-355.5, 424, -23.5], [-350.5, 424, -22.6], [-352, 437, -21.0], [-352, 392, -20.38],
    [-368, 441, -24.13], [-382, 445, -28.75], [-392, 455, -30.18], [-356, 370, -22.46], [-392, 345, -36.88],
]
OLD = [  # the ground of 1878 along the rim
    [-474, 488, -49.4], [-460, 488, -44.7], [-445, 488, -41.2], [-430, 488, -38.9], [-415, 488, -36.7], [-400, 488, -33.7], [-385, 488, -28.4], [-370, 488, -22.6], [-355, 488, -17.9], [-342, 488, -15.2],
    [-341, 470, -15.9], [-341, 455, -16.4], [-341, 440, -16.7], [-341, 425, -17.2], [-341, 385, -19.2], [-341, 370, -21.8], [-341, 355, -23.4], [-341, 340, -24.5], [-341, 325, -26.0], [-341, 306, -27.2],
    [-355, 302, -29.8], [-370, 302, -32.6], [-385, 302, -35.7], [-391, 285, -38.3], [-391, 268, -41.4],
]
OUTLINE = [-488, 488, -488, 398, -474, 372, -466, 330, -446, 307, -417, 307, -417, 262, -389, 262, -389, 300, -339, 300, -339, 488]


def main():
    p = solve()
    seen = []
    for name, (x, u, v) in GROUND.items():
        _, y, z = meet(p, x, u, v)
        seen.append([x, round(float(y), 1), round(float(z), 1)])
        print(f'{name:28s}', *seen[-1])
    # Land beside and under West Street, below its planks. They stand on posts, and only ground that is
    # more than 0.7 m lower is drawn under them. The plan asks for that in the middle of each strip of the
    # street, so the strips of the roadway and the upper walk have a spot there.
    street = [[x, y, round(float(np.interp(y, *STREET))-d, 1)] for y in (270, 290, 312, 345, 370, 395, 420, 440, 465, 480)
              for x, d in ((-396, .9 if y > 300 else .3), (-405, 1.7 if y > 300 else .3), (-414, 3.2 if 335 < y < 360 else 1.9 if y > 300 else .3))]
    street = [[x, y, round(float(np.interp(y, *STREET))-d, 1)] for x, y, d in ((-396, 405, 1.1), (-405, 383, 1.7))]+street
    spots = []
    for s in street[:2]+seen+street[2:]+GUESSED+OLD:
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
