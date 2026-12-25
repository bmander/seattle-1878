"""The camera of BF, north from Terry Avenue above Pike, from the houses in front of it.

    python3 -m seattle.fits.fit_pike_terry_1892             prints the camera and how far each corner is off
    python3 -m seattle.fits.fit_pike_terry_1892 --write     puts it into the captions too

Viewfinder has eight points in this picture. Two of them are read at the wrong place: the
barn is the pavilion on Olive Street, whose gable stands over its nave and not over the
middle of the whole building, and "cascade house 1" is the corner of an eave that stands
a metre farther west. Here the corners of 24 buildings on the Sanborn map of 1893 are added. Eight
of them stand 450 to 740 m away. Without those the lens came out at 34.3 degrees, and the houses beyond
Howell stood up to 3 m left of the map in the west and 7 m right of it in the east.

Only the place across the picture is used for the corners, since the map has no heights.
Every building may stand a little beside its place on the map, by STRAY metres for a near one
and FAR for one beyond Olive Street, where the sheets do not join well. 1011 Pike is
narrower in the picture than on the map, so only its west side counts.

The heights rest on three streets on posts whose crossings have a printed height, Olive at
129 and 127 feet and Howell at 126 and 125, and on the water of Lake Union.

Corners in HELD do not enter the fit, nor do the houses in OTHERS, for which only the distance from
the map is printed. Photograph CT looks at the same houses from the
Hotel Denny, and four points of it are a second check: the last table has where the lines of
sight of BF and CT pass each other.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_columbia import pose, project
from seattle.free_camera import spread
from seattle.paths import DATA
from seattle.tools import later_photographs

# Building, corner, east and north in metres, about how high, pixels from the left of the scan.
CORNERS = [
    ('1504 Terry', 'south west', 588.1, 318, -1, 167.3),
    ('1504 Terry', 'south east', 596.6, 317.9, -1, 336.7),
    ('1504 Terry', 'shed, south east', 598.1, 319.3, 0, 357.3),
    ('1504 Terry', 'north west', 588.1, 329.7, 1, 131.5),
    ('1006 Pike', 'south west', 600.7, 317.8, 3, 421.5),
    ('1006 Pike', 'south east', 608.1, 317.6, 3, 571.8),
    ('1006 Pike', 'north west', 600.7, 322.2, 3, 395.8),
    ('1006 Pike', 'bay, south east', 604.7, 316.9, 3, 504.3),
    ('1012 Pike', 'south east', 622.4, 315.7, 5, 830.7),
    ('1012 Pike', 'north west', 614.4, 322.2, 5, 636.3),
    ('1011 Pike', 'south west', 612.5, 277.7, 10, 1042.5),
    ('1011 Pike', 'west side, north end', 612.5, 282.1, 10, 992.7),
    ('1011 Pike', 'wing, north west', 613.7, 290.8, 10, 911),
    ('1521 Boren', 'south west', 652, 377.2, 3, 831.5),
    ('1521 Boren', 'wing, south west', 653.4, 369.6, 3, 893.5),
    ('1526 Boren', 'south west', 705.2, 388.7, 12, 1309.9),
    ('1012 Pine', 'south east', 643, 445.2, 0, 484.5),
    ('1012 Pine', 'south west', 630.9, 444.9, 0, 368),
    ('1022 Pine', 'south west', 661.1, 443.5, 0, 642.7),
    ('1022 Pine', 'south east', 665.6, 443.5, 0, 688.5),
    ('Pavilion', 'south west', 631.7, 527.5, -14, 207.5),
    ('Pavilion', 'north west', 631.7, 552, -14, 174.7),
    ('1010 Howell', 'south west', 653.3, 661.2, -12, 185.9),
    ('1010 Howell', 'south east', 664.2, 664.4, -12, 246.7),
    ('1010 Howell', 'north west', 649.5, 673.9, -12, 151.5),
    ('1108 Howell', 'south west', 705.4, 678.1, -13, 437),
    ('1108 Howell', 'south east', 709.8, 677.8, -13, 457),
    ('1112 Howell', 'south west', 724.6, 683.7, -13, 525),
    ('1809 Minor', 'south west', 741.2, 708.3, -13, 568.5),
    ('1809 Minor', 'south east', 748.6, 710.4, -13, 600),
    ('1200 Howell', 'south west', 777.9, 697.6, -13, 747),
    ('1200 Howell', 'south east', 785.5, 699.9, -13, 775.7),
    ('1200 Howell', 'north west', 773.9, 711, -13, 704.6),
    ('German church', 'south west', 800.8, 840.8, -13, 595.5),
    ('German church', 'south east', 816, 842, -13, 645),
    ('Pontius mansion', 'turret', 818.5, 911, 0, 591),
    # The middle distance. West, front and east are the ends in the picture and the corner between.
    ('1819 Eleventh', 'west', 631.1, 719.4, -12, 22),
    ('1819 Eleventh', 'front', 632.9, 713.2, -12, 33),
    ('1819 Eleventh', 'east', 641.1, 715.6, -12, 75),
    ('White house on Howell', 'west', 678.8, 694.9, -12, 282),
    ('White house on Howell', 'front', 680.5, 688.6, -12, 298),
    ('White house on Howell', 'east', 690.6, 691.5, -12, 350),
    ('Gable behind it', 'west', 694.5, 782.9, -12, 263),
    ('Gable behind it', 'front', 697.7, 772.9, -12, 283),
    ('Gable behind it', 'east', 702.9, 774.5, -12, 305),
    ('Long hip on Twelfth', 'west', 724.5, 747.7, -12, 435),
    ('Long hip on Twelfth', 'front', 726.2, 741.5, -12, 455),
    ('Long hip on Twelfth', 'east', 738.7, 745.1, -12, 493),
    ('Dark house on Minor', 'west', 804.2, 716.4, -12, 818),
    ('Dark house on Minor', 'front', 806.3, 709.2, -12, 842),
    ('Dark house on Minor', 'east', 810.6, 710.4, -12, 853),
    ('Dwellings, Howard and Depot', 'west', 909.9, 853.9, -12, 953),
    ('1016 Howell', 'front', 637.5, 659.1, -12, 98),
    ('1016 Howell', 'east', 644.2, 661.0, -12, 135),
    ('White cottage east of Minor', 'west', 792.7, 654.6, -12, 890),
    ('White cottage east of Minor', 'front', 792.8, 650.1, -12, 895),
    ('White cottage east of Minor', 'east', 802.3, 650.2, -12, 940),
]
# Houses of the middle distance outside the fit.
OTHERS = [
    ('1825 Eleventh', 'east', 639.1, 744.3, -12, 51),
    ('Gable beside the white house', 'west', 677.7, 705.0, -12, 266),
    ('Second gable behind it', 'front', 707.1, 775.7, -12, 318),
    ('Second gable behind it', 'east', 711.4, 777.0, -12, 337),
    ('Dark house with two gables', 'west', 814.4, 722.4, -12, 860),
    ('Dark house with two gables', 'front', 817.8, 710.8, -12, 886),
    ('Dark house with two gables', 'east', 824.0, 712.6, -12, 904),
    ('1830 Thirteenth', 'west', 854.0, 804.0, -12, 850),
    ('1830 Thirteenth', 'front', 855.5, 798.8, -12, 866),
    ('1830 Thirteenth', 'east', 867.0, 802.2, -12, 892),
    ('Stores, 2108 Depot', 'west', 915.3, 829.0, -12, 1009),
    ('Stores, 2108 Depot', 'east', 933.3, 831.4, -12, 1062),
    ('1014 Howell', 'east', 633.4, 659.0, -12, 79),
]
HELD = {('1504 Terry', 'south east'), ('1006 Pike', 'bay, south east'), ('1012 Pike', 'north west'), ('1011 Pike', 'wing, north west'), ('1521 Boren', 'wing, south west'),
        ('1022 Pine', 'south east'), ('1012 Pine', 'south west'), ('Pavilion', 'north west'), ('1010 Howell', 'north west'), ('1200 Howell', 'north west'), ('German church', 'south east')}
FARTHER = {'Pavilion', '1010 Howell', '1108 Howell', '1112 Howell', '1809 Minor', '1200 Howell', 'German church', 'Pontius mansion',
           '1819 Eleventh', 'White house on Howell', 'Gable behind it', 'Long hip on Twelfth', 'Dark house on Minor', 'Dwellings, Howard and Depot', '1016 Howell', 'White cottage east of Minor'}
STRAY, FAR, ACROSS = .35, 2.2, .7
# The south edge of a deck: north, height at one east and at another, and where it is in the scan.
# The heights are those printed at the crossings.
DECKS = [
    ('Olive at 100', [(577, 552, -15.68), (676, 552, -16.29)], 100, 517.5),
    ('Olive at 40', [(577, 552, -15.68), (676, 552, -16.29)], 40, 519.5),
    ('Howell at 500', [(675, 643, -16.6), (767, 673, -16.9)], 500, 446.5),
    ('Howell at 580', [(675, 643, -16.6), (767, 673, -16.9)], 580, 441.5),
]
LEVEL = .5
LENS = 2480  # pixels, for the metres of OTHERS only
# Points of Viewfinder: how much each counts across and up, or None for one read at the wrong place.
SURVEY = {'SLU tenement': (.25, .4), 'crocket point': (.25, 1), 'cascade double house south': (0, .3), 'cascade hill bottom house': (0, .3), 'hillside house': (0, .3), 'cascade storefront': (0, .3)}
# The same points in CT.
SHARED = ['cascade double house south', 'cascade hill bottom house', 'hillside house']


def deck(now, size, ends, u):
    """Height in the scan of a level edge between two points, at a place across."""
    a, b = project(now, size, np.array(ends, float))
    return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])


def solve(q):
    size = np.array(q['size'], float)
    marks = {m['name']: m for m in q['marks']}
    names = list(SURVEY)
    at, seen = (np.array([marks[n][k] for n in names]) for k in ('xyz', 'obs'))
    houses = list(dict.fromkeys(c[0] for c in CORNERS))
    which = np.array([houses.index(c[0]) for c in CORNERS])
    flat, u = np.array([c[2:5] for c in CORNERS], float), np.array([c[5] for c in CORNERS], float)
    free = np.array([0 if c[:2] in HELD else ACROSS for c in CORNERS])
    stray = np.array([FAR if h in FARTHER else STRAY for h in houses])[:, None]

    def misses(p):
        now, moved = pose(p[:7]), flat.copy()
        moved[:, :2] += p[7:].reshape(-1, 2)[which]
        return (project(now, size, moved)[:, 0]-u, project(now, size, at)-seen*size,
                np.array([deck(now, size, e, c)-v for _, e, c, v in DECKS]))

    def errors(p):
        a, b, c = misses(p)
        return np.concatenate([a*free, (b*list(SURVEY.values())).ravel(), c*LEVEL, (p[7:].reshape(-1, 2)/stray).ravel()])

    found = least_squares(errors, np.r_[568, 201, 21.7, .159, -.0774, 0, 34, np.zeros(2*len(houses))],
                          x_scale=np.r_[1, 1, 1, .01, .01, .01, .5, np.ones(2*len(houses))], loss='soft_l1', f_scale=1)
    return found, misses(found.x), houses, names


def crossing(a, b):
    """The middle between two lines of sight, and how far they pass from each other."""
    (p, d), (q, e) = a, b
    s, t = np.linalg.lstsq(np.array([d, -e]).T, q-p, rcond=None)[0]
    return (p+s*d+q+t*e)/2, np.linalg.norm(p+s*d-q-t*e)


def sight(q, obs):
    half = np.tan(np.radians(q['fov']/2))
    d = np.array([(obs[0]-.5)*2*half, (.5-obs[1])*2*half*q['size'][1]/q['size'][0], 1])@np.array(q['axes'])
    return np.array(q['cam'], float), d/np.linalg.norm(d)


def main(write):
    photos = {q['letter']: q for q in later_photographs.stored()}
    q = photos['BF']
    found, (across, survey, decks), houses, names = solve(q)
    p = found.x[:7]
    print('east, north, up, turn, tilt, roll, lens', p.round(4), '±', spread(found)[:7].round(4))
    moves = dict(zip(houses, found.x[7:].reshape(-1, 2)))
    for c, miss in zip(CORNERS, across):
        print(f"{c[0]+', '+c[1]:36}{miss:7.1f} px{'  held back' if c[:2] in HELD else ''}")
    held = np.array([c[:2] in HELD for c in CORNERS])
    for name, some in ('fitted', across[~held]), ('held back', across[held]):
        print(f'{name}: middle {np.median(abs(some)):.1f}, rms {np.sqrt(np.mean(some**2)):.1f} px, worst {abs(some).max():.1f}')
    for h, d in moves.items():
        print(f'{h:20} {d[0]:5.1f} east {d[1]:5.1f} north of the map')
    far = {}
    for h, _, x, y, z, u in OTHERS:
        seen = project(pose(p), np.array(q['size'], float), np.array([[x, y, z]]))[0, 0]
        far.setdefault(h, []).append((u-seen)*np.hypot(x-p[0], y-p[1])/LENS)
    for h, d in far.items():
        print(f'{h:32}{np.median(d):5.1f} m right of the map, not in the fit')
    for (name, *_), miss in zip(DECKS, decks):
        print(f'{name:36}{miss:7.1f} px')
    now = pose(p)
    size = np.array(q['size'], float)
    for m in q['marks']:
        print(f"{m['name']:36}{(project(now, size, [m['xyz']])[0]-np.array(m['obs'])*size).round(1)}")
    ct = {m['name']: m for m in photos['CT']['marks']}
    seen = {m['name']: m['obs'] for m in q['marks']}
    other = photos['CT'] | {'cam': np.array(photos['CT']['cam'])-[0, 0, photos['CT'].get('lift', 0)]}
    for name in SHARED:
        at, gap = crossing(sight(now | {'size': q['size']}, seen[name]), sight(other, ct[name]['obs']))
        print(f'{name:36}{at.round(2)}, BF and CT pass {gap:.2f} m apart')
    if not write:
        return

    file = DATA/'later/captions.json'
    captions = json.loads(file.read_text())
    x, y, z, az, tilt, roll, fov = p.tolist()
    captions['BF']['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(fov, 4))
    file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
    later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
