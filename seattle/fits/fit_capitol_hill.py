"""Cameras of Capitol Hill and the lake below it: JK Columbia School, JL and JM the landing at Leschi, JO and JP the shore
of Madison Park, JQ Lake View Avenue over Lake Union, JR Franklin Street and the Seattle Laundry on Lake Union.

    python3 -m seattle.fits.fit_capitol_hill            solve and report
    python3 -m seattle.fits.fit_capitol_hill --write    also put them into data/later/photographs.json

The corners are those of the Sanborn map of 1893 (sheets of the traced buildings). JK stands alone. JL and JM share the
heights of the saloon C and the place, size and heights of two sheds that the map does not have yet: G with the lettered
roof and H, the open boat house. So these two are measured here from two cameras. All heights hang on the plank walk,
which has the level of the wharf in data/later/ground/waterfront.json. JO and JP share the bandstand. JO sees the one
beside the Canoe Club, JP the next one to the north, and both are taken to be built alike. JQ rests on the shore of Lake Union in data/grades.json and on the
plank walk of Lake View Avenue, which climbs evenly between the two heights printed on it in 1893. JR rests on the same
shore and on four houses. Two that are not on the map of 1893 have their corners from sheet 329 of 1905.
"""

import sys

import numpy as np
from scipy.spatial import cKDTree

from seattle.builders import lakes
from seattle.fits.capitol_hill_solver import Fit
from seattle.free_camera import entry, project
from seattle.grades import TIDE
from seattle.tools import later_photographs

UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SCANS = dict(JK=(629, 481), JL=(866, 500), JM=(682, 510), JO=(879, 500), JP=(620, 355), JQ=(768, 616), JR=(768, 541))
SOURCE = dict(JK=UW + 'imlsmohai/id/1828', JL=UW + 'laroche/id/182', JM=UW + 'boydBraas/id/44', JO=UW + 'laroche/id/13', JP=UW + 'warner/id/14', JQ=UW + 'seattle/id/713', JR=UW + 'seattle/id/142')
FIRST = dict(JK=-21001, JL=-21101, JM=-21201, JO=-21301, JP=-21401, JQ=-21501, JR=-21801)
WORDS = dict(
    JK=dict(
        title='Capitol Hill · Columbia School from the south-east',
        dated='about 1903',
        library='Webster & Stevens, Museum of History & Industry, PEMCO collection, 1983.10.6725',
        notes='The school that is Lowell School today, from Mercer Street. The upper floor hangs over a little and is half timbered over shingles, the lower one has clapboards. The fan in the gable of the porch and the pairs of gables on both sides are plain to see. A low house with a glass front stands to the right.',
    ),
    JL=dict(
        title='Leschi · the landing with the steamer Kirkland',
        dated='about 1894',
        library='Frank La Roche 146, University of Washington Libraries, Special Collections, LAR013',
        notes='The end of the Yesler cable line. The saloon with the billiard hall stands left on its wharf, a shed with a lettered roof beside it, and an open boat house on posts in front. The big hipped shed is behind them. The dark cone at the right edge is the roof of the bandstand.',
    ),
    JM=dict(
        title='Leschi Park · walks, pond and landing',
        dated='about 1894',
        library='Boyd & Braas 70, University of Washington Libraries, Special Collections, BAB13',
        notes='The park between the hill and the landing. The trestle of the inclined tramway comes down from the left and ends at the saloon. A stair goes from it to the plank walk along the lake.',
    ),
    JO=dict(
        title='Madison Park · the shore with the Canoe Club',
        dated='about 1892',
        library='Frank La Roche, University of Washington Libraries, Special Collections, LAR002',
        notes='From the south, near the bath house of Laurel Shade. The Seattle Canoe Club stands left behind a tree, with galleries toward the lake. The bandstands on the water follow behind it, and the boat house with its two galleries lies off the shore. The boat works that the map of 1893 has south of the club are not there yet.',
    ),
    JP=dict(
        title='Madison Park · bandstand on the plank walk',
        dated='about 1891',
        library='Arthur Warner 515, University of Washington Libraries, Special Collections, WAR0199',
        notes='The middle one of three bandstands, with a gable on every side, a lantern and a pointed roof. Stairs go up the bank to Laurel Shade Avenue. The boat house of the map of 1893 is not there yet.',
    ),
    JQ=dict(
        title='Lake View Avenue · Lake Union from the slope of Capitol Hill',
        dated='about 1895',
        library='University of Washington Libraries, Special Collections, SEA0607',
        notes='A plank walk with a railing runs north along the avenue. The house with two gables below it is 821 Lake View on the map of 1893, and the cottage with a porch in its corner stands on the bank above. Queen Anne Hill is at the left edge, Fremont and Latona lie across the lake.',
    ),
    JR=dict(
        title='Lake View Avenue · over Franklin Street to Fremont',
        dated='about 1894',
        library='University of Washington Libraries, Special Collections, SEA0664',
        notes='From the high bank of Lake View Avenue. The square house with a hipped roof and the narrow one with a bay stand on the north side of Franklin Street. The big house at the right is probably 1122 East Park Drive. The chimney by the lake belongs to the Seattle Laundry, and the car barn is at the left edge. Fremont lies across the lake. A second print is by C. L. Andrews.',
    ),
)


def school():
    """JK. Places are pixels of the map drawn at 21.43 to the metre from (1985, 965)."""
    at = lambda x, y: np.array((1985 + x / 21.43, 965 - y / 21.43))
    sw, se, ne = at(360, 815), at(848, 1133), at(1077, 778)
    long = np.hypot(*(se - sw))
    u = (se - sw) / long
    v = np.array((-u[1], u[0]))
    deep = (ne - se) @ v
    west, east = (at(453, 935) - sw) @ u, (at(700, 1095) - sw) @ u
    mid, half = (west + east) / 2, (east - west) / 4

    def corner(a, b, z, out=(0, 0), jetty=0, hang=0, bay=0):
        def place(s):
            far = jetty * s['jetty'] + hang * s['overhang']
            return *(sw + (a + out[0] * far) * u + (b + out[1] * far - bay * s['bay']) * v), s[z]

        return place

    rows = [
        ('belt, south-east corner', corner(long, 0, 'belt', (1, -1), 1), (417, 244), 0),
        ('belt, north-east corner', corner(long, deep, 'belt', (1, 1), 1), (498, 264), 0),
        ('belt, south-west corner', corner(0, 0, 'belt', (-1, -1), 1), (52, 266), 0),
        ('belt of the bay, east corner', corner(east, 0, 'belt', (1, -1), 1, 0, 1), (281, 242.5), 0),
        ('belt of the bay, west corner', corner(west, 0, 'belt', (-1, -1), 1, 0, 1), (81, 256), 0),
        ('belt, inner corner', corner(east, 0, 'belt', (1, -1), 1), (316, 248.5), 1),
        ('window sill, south-east corner', corner(long, 0, 'sill'), (412.5, 306), 0),
        ('window sill, north-east corner', corner(long, deep, 'sill'), (493.5, 311), 0),
        ('lower wall, south-west corner', corner(0, 0, 'sill'), (60, None), 1),
        ('lower wall of the bay, east corner', corner(east, 0, 'sill', bay=1), (278, None), 1),
        ('east gables, southern peak', corner(long, deep / 4, 'ridge', (1, 0), 1, 1), (452.5, 112), 0),
        ('east gables, northern peak', corner(long, 3 * deep / 4, 'ridge', (1, 0), 1, 1), (490.5, 143), 0),
        ('east gables, southern foot', corner(long, 0, 'eave', (1, -1), 1, 1), (426, 175), 0),
        ('east gables, northern foot', corner(long, deep, 'eave', (1, 1), 1, 1), (509.5, 216), 1),
        ('east gables, valley', corner(long, deep / 2, 'eave', (1, 0), 1, 1), (474, 198), 0),
        ('south gables, western peak', corner(mid - half, 0, 'bay ridge', (0, -1), 1, 1, 1), (119.5, 140), 0),
        ('south gables, eastern peak', corner(mid + half, 0, 'bay ridge', (0, -1), 1, 1, 1), (219, 126.5), 0),
        ('south gables, valley', corner(mid, 0, 'bay eave', (0, -1), 1, 1, 1), (167, 198), 0),
        ('south gables, eastern foot', corner(east, 0, 'bay eave', (1, -1), 1, 1, 1), (282, 187), 0),
        ('south gables, western foot', corner(west, 0, 'bay eave', (-1, -1), 1, 1, 1), (68, 208), 1),
    ]
    sizes = {'belt': (61.95, 0.1), 'sill': (58.3, 2), 'ridge': (70.9, 3), 'eave': (65.9, 2), 'bay ridge': (69, 3), 'bay eave': (65, 2), 'jetty': (0.45, 0.15), 'overhang': (0.6, 0.2), 'bay': (2.25, 0.7)}
    middle = sw + long / 2 * u
    start = (middle[0] + 9, middle[1] - 34, 58, np.radians(105), 0.05, 0, 650)
    return Fit(dict(JK=start), sizes, [('JK', 'school', *row) for row in rows], SCANS)


def landing():
    """JL and JM."""
    saloon = {'south-west': (2766.6, -2594.9), 'south-east': (2773.0, -2598.8), 'north-west': (2775.7, -2580.0)}
    marks = [
        (letter, 'saloon', f'{what}, {corner} corner', lambda s, at=saloon[corner], z=z: (*at, s[z]), pixel, held)
        for letter, what, corner, z, pixel, held in [
            ('JL', 'cornice', 'south-west', 'cornice', (173, 262), 0),
            ('JL', 'cornice', 'south-east', 'cornice', (253, 261.5), 0),
            ('JL', 'cornice', 'north-west', 'cornice', (122, 258), 0),
            ('JL', 'upper floor', 'south-east', 'floor', (251, 309), 0),
            ('JL', 'upper floor', 'south-west', 'floor', (172, 311), 1),
            ('JM', 'cornice', 'south-west', 'cornice', (329, 207), 0),
            ('JM', 'cornice', 'south-east', 'cornice', (361, 205.5), 0),
            ('JM', 'cornice', 'north-west', 'cornice', (284, 206.5), 0),
            ('JM', 'upper floor', 'south-east', 'floor', (359, 229), 1),
        ]
    ]

    def shed(name, letter, title, seen, held):
        def corner(z, a, b, inner=0):
            def place(s):
                turn = np.radians(s[name + ' turn'])
                n, r = np.array((np.cos(turn), np.sin(turn))), np.array((-np.sin(turn), np.cos(turn)))
                return *(np.array((s[name + ' x'], s[name + ' y'])) + n * a * (s[name + ' long'] / 2 - inner) + r * b * (s[name + ' wide'] / 2 - inner)), s[z if z == 'walk' else f'{name} {z}']

            return place

        spots = {'ridge, far end': ('ridge', -1, 0), 'ridge, near end': ('ridge', 1, 0), 'eave, near left': ('eave', 1, -1), 'eave, near right': ('eave', 1, 1), 'eave, far left': ('eave', -1, -1), 'foot, near left': ('walk', 1, -1, 0.8)}
        return [(letter, title, k, corner(*spot), pixel, k in held) for (k, spot), pixel in zip(spots.items(), seen)]

    lettered, boats = 'shed with the lettered roof', 'open boat house'
    marks += shed('G', 'JL', lettered, [(285, 291), (388, 304), (343, 334), (431, 328), (239, 316)], ['eave, far left'])
    marks += shed('G', 'JM', lettered, [(386, 224.5), (479, 229.5), (461, 242), (492, 239), (371, 233)], ['eave, near right'])
    marks += shed('H', 'JL', boats, [(276, 340), (470, 370), (402, 428), (539, 416), (216, 380), (416, 462)], ['eave, near right'])
    marks += shed('H', 'JM', boats, [(446, 243), (589, 257), (577, 282), (607, 275), (428, 266), (575, 300)], ['ridge, far end'])
    marks += [
        ('JL', 'bandstand', 'peak of the roof', lambda s: (2709.6, -2668.6, s['stand']), (820, 428), 0),
        ('JL', 'far shore', 'water line', lambda s: (6000, -2000, -49), (None, 218), 0),
        ('JM', 'far shore', 'water line', lambda s: (6000, -2000, -49), (None, 157), 0),
    ]
    sizes = {'walk': (-47.5, 0.15), 'cornice': (-39.5, 3), 'floor': (-44, 2), 'stand': (-42, 2)}
    for name, x, y, long, wide, ridge, eave in ('G', 2765, -2615, 22, 8, -42.5, -44.5), ('H', 2745, -2635, 24, 10, -44, -46.5):
        sizes |= {f'{name} x': (x, 30), f'{name} y': (y, 30), f'{name} turn': (239, 4), f'{name} long': (long, 8), f'{name} wide': (wide, 3), f'{name} ridge': (ridge, 2), f'{name} eave': (eave, 2)}
    start = dict(JL=(2674, -2678, -36, 0.53, -0.03, 0, 1300), JM=(2630, -2646, -29, 0.35, -0.1, 0, 750))
    stray = {lettered: 0.01, boats: 0.01, 'far shore': 0.01}
    return Fit(start, sizes, marks, SCANS, stray=stray, lens=dict(JL=(1000, 400), JM=(900, 400)))


def shore():
    """JO and JP. Places are pixels of the map drawn at 7.5 to the metre from (5150, 330)."""
    at = lambda x, y: np.array((5150 + x / 7.5, 330 - y / 7.5))
    club = {'south-west': at(622, 1155), 'south-east': at(735, 1230), 'north-east': at(780, 1168)}
    boats = {'west': at(1297, 652), 'south': at(1407, 728), 'north': at(1425, 455)}
    turn = np.radians(326.7)
    lake, north = np.array((np.cos(turn), np.sin(turn))), np.array((-np.sin(turn), np.cos(turn)))
    fixed = lambda p, z: lambda s: (*p, s.get(z, z) if isinstance(z, str) else z)
    beyond = lambda p, z: lambda s: (*(p + lake * s['gallery']), s[z])
    name, float_ = 'Canoe Club', 'boat house'
    marks = [
        ('JO', name, 'eave, south-west corner', fixed(club['south-west'], 'club eave'), (48, 290.5), 0),
        ('JO', name, 'eave, south-east corner', fixed(club['south-east'], 'club eave'), (228, 289), 0),
        ('JO', name, 'floor, south-east corner', fixed(club['south-east'], 'club floor'), (228, 356), 0),
        ('JO', name, 'ridge over the gallery', beyond((club['south-east'] + club['north-east']) / 2, 'club ridge'), (258, 251), 0),
        ('JO', float_, 'eave, south corner', fixed(boats['south'], 'boats eave'), (502, 308), 0),
        ('JO', float_, 'eave, west corner', fixed(boats['west'], 'boats eave'), (438, 309), 0),
        ('JO', float_, 'upper floor, south corner', fixed(boats['south'], 'boats upper'), (502, 323), 0),
        ('JO', float_, 'deck, south corner', fixed(boats['south'], 'boats deck'), (502, 336), 0),
        ('JO', float_, 'deck, west corner', fixed(boats['west'], 'boats deck'), (438, 336), 1),
        ('JO', 'far shore', 'water line', lambda s: (9000, 2000, -49), (None, 304), 0),
        ('JP', 'far shore', 'water line', lambda s: (9000, 2000, -49), (None, 261), 0),
        ('JP', 'stairs', 'to the avenue, southern', fixed(at(781, 833), -46), (71, None), 1),
        ('JP', 'stairs', 'to the avenue, northern', fixed(at(1035, 445), -46), (211, None), 0),
        ('JP', 'northern bandstand', 'middle', fixed(at(1289, 435), 'lantern'), (388, None), 0),
    ]

    def stand(letter, title, place, seen, held):
        def corner(z, a, b, size='roof', part=0):
            return lambda s: (*(place + lake * (a * s[size] + part * s['gable']) + north * b * s[size]), s[z])

        spots = {
            'peak': corner('peak', 0, 0), 'foot of the lantern': corner('lantern', 0, 0), 'south gable, peak': corner('gables', 0, -1, 'posts'),
            'south gable, left foot': corner('eave', 0, -1, part=-1), 'south gable, right foot': corner('eave', 0, -1, part=1),
            'west gable, peak': corner('gables', -1, 0), 'east gable, peak': corner('gables', 1, 0), 'eave, south-west corner': corner('eave', -1, -1), 'eave, south-east corner': corner('eave', 1, -1),
            'rail, south-west post': corner('rail', -1, -1, 'posts'), 'rail, south-east post': corner('rail', 1, -1, 'posts'), 'foot, south-west post': corner('walk', -1, -1, 'posts'), 'foot, south-east post': corner('walk', 1, -1, 'posts'),
        }
        return [(letter, title, k, spots[k], pixel, k in held) for k, pixel in seen.items()]

    marks += stand('JO', 'southern bandstand', np.array((5260.9, 178.6)), {'peak': (299.5, 216), 'foot of the lantern': (299.5, 258), 'south gable, peak': (297, 279), 'south gable, left foot': (278, 319), 'south gable, right foot': (317, 319)}, [])
    marks += stand('JP', 'middle bandstand', at(1064, 787), {
        'peak': (445, 110), 'foot of the lantern': (447, 161), 'south gable, peak': (456, 194), 'south gable, left foot': (432, 237), 'south gable, right foot': (483, 237), 'west gable, peak': (391, 194), 'east gable, peak': (503, 192),
        'eave, south-west corner': (392, 241), 'eave, south-east corner': (509, 238), 'rail, south-west post': (408, 274), 'rail, south-east post': (499, 273), 'foot, south-west post': (408, 286), 'foot, south-east post': (499, 286),
    }, ['eave, south-east corner', 'rail, south-west post'])
    sizes = {'walk': (-47.5, 0.15), 'club eave': (-41, 3), 'club ridge': (-37, 3), 'club floor': (-46, 2), 'gallery': (2, 1), 'boats eave': (-42, 3), 'boats upper': (-45, 2), 'boats deck': (-48, 1)}
    sizes |= {'peak': (-33, 4), 'lantern': (-37, 4), 'gables': (-39, 3), 'eave': (-43, 3), 'roof': (4.6, 0.6), 'posts': (3.65, 0.2), 'gable': (1.9, 0.6), 'rail': (-46.5, 0.6)}
    start = dict(JO=(5227, 98, -43, np.radians(55), 0.09, 0, 700), JP=(5253, 183, -45.6, np.radians(59), 0.1, 0, 750))
    # JP stands on the plank walk. The edges of the walk run together at pixel 345 of the water line. From there the
    # left one falls away by 0.99 and the right one by 3.06 across for each pixel down. So the walk, 7.4 m wide on
    # the map, is 4.05 times as wide as the eye is high over it. The map has no planks south of `edge`.
    edge, along = np.array((5249.4, 181.0)), np.array((54.2, 81.0)) / np.hypot(54.2, 81.0)

    def on_the_walk(cams, sizes):
        x, y, z = cams['JP'][:3]
        across = (x - edge[0]) * along[1] - (y - edge[1]) * along[0]
        return [(z - sizes['walk'] - 7.4 / 4.05) / 0.15, (across - 0.99 * 7.4 / 4.05) / 0.4, max(0, 1 - (np.array((x, y)) - edge) @ along) / 0.5]

    return Fit(start, sizes, marks, SCANS, stray={'far shore': 0.01, 'stairs': 0.3}, lens=dict(JO=(850, 300), JP=(650, 200)), also=on_the_walk)


def lake_view():
    """JQ. Places are pixels of the map drawn at 9.375 to the metre from (1430, 1550)."""
    at = lambda x, y: np.array((1430 + x / 9.375, 1550 - y / 9.375))
    cottage, house = 'cottage on the bank', '821 Lake View'
    fixed = lambda p, z: lambda s: (*p, s[z])
    marks = [
        ('JQ', cottage, 'eave, west corner of the gable', fixed(at(978, 652), 'cottage eave'), (510, 381), 0),
        ('JQ', cottage, 'eave, south corner', fixed(at(1038, 700), 'cottage eave'), (572, 381), 0),
        ('JQ', cottage, 'eave, corner of the gable by the porch', fixed(at(997, 686), 'cottage eave'), (539, 381), 1),
        ('JQ', cottage, 'foot, corner of the gable by the porch', fixed(at(997, 686), 'cottage foot'), (539, 412), 0),
        ('JQ', cottage, 'eave, north-west end', fixed(at(967, 627), 'cottage eave'), (491, 379), 1),
        ('JQ', house, 'eave, west corner', fixed(at(485, 306), 'low eave'), (60, 477), 0),
        ('JQ', house, 'eave, corner of the side gable', fixed(at(526, 364), 'house eave'), (96, 471), 0),
        ('JQ', house, 'eave, south corner', fixed(at(557, 380), 'house eave'), (120.5, 472), 0),
        ('JQ', house, 'inner corner by the side gable', fixed(at(534, 356), 'house eave'), (101.5, None), 1),
        ('JQ', house, 'middle of the front gable', fixed(at(579, 359), 'house eave'), (138.5, None), 1),
        ('JQ', house, 'post of the porch', fixed(at(574, 380), 'house eave'), (129.5, None), 1),
        ('JQ', 'shed behind the cottage', 'middle', fixed(at(1118, 610), 'cottage eave'), (600, None), 1),
        ('JQ', 'house behind 806 Waterton', 'middle', fixed((1519.8, 1595.8), 'low eave'), (231, None), 1),
    ]
    sizes = {'cottage eave': (11, 5), 'cottage foot': (8, 5), 'house eave': (-1, 5), 'low eave': (-2, 5), 'walk': (-6.3, 0.8), 'climb': (0.042, 0.008)}
    union = next(w for w in lakes.WATERS if w['name'] == 'Lake Union')
    ring = np.array([*union['shore'], union['shore'][0]], float)
    shore = np.concatenate([a + (b - a) * np.arange(0, 1, 4 / max(4, np.hypot(*(b - a))))[:, None] for a, b in zip(ring, ring[1:])])
    shore = np.c_[shore, union['level'] + TIDE - (shore**2).sum(1) / lakes.BEND]
    line = [(0, 358), (40, 354), (80, 349), (110, 344), (140, 339), (180, 333), (260, 332), (340, 333), (420, 334), (480, 331), (508, 345), (520, 355), (560, 357), (600, 358)]
    # The west edge of the avenue. The sheet prints 153 feet at its south end and 190 where it bends, 51 m before the
    # first corner here and 216 m after it.
    start, end = np.array((1489.5, 1507.0)), np.array((1522.5, 1538.5))
    along = (end - start) / np.hypot(*(end - start))
    planks = [(20, 535), (60, 523), (100, 512), (140, 502), (180, 490), (240, 472), (300, 455), (360, 436), (410, 420), (445, 408)]
    steps = np.linspace(-40, 130, 120)

    def lines(cams, sizes):
        p, size = cams['JQ'], SCANS['JQ']
        out = shore[(shore[:, :2] - p[:2]) @ (np.cos(p[3]), np.sin(p[3])) > 60]
        near = cKDTree(np.array(project(p, out, size)).reshape(-1, 2)).query(line)[0]
        walk = np.c_[start + steps[:, None] * along, sizes['walk'] + sizes['climb'] * steps]
        walk = walk[(walk[:, :2] - p[:2]) @ (np.cos(p[3]), np.sin(p[3])) > 5]
        u, v = np.array(project(p, walk, size)).reshape(-1, 2).T
        order = np.argsort(u)
        return near, np.array([np.interp(a, u[order], v[order]) - b for a, b in planks])

    def also(cams, sizes):
        near, off = lines(cams, sizes)
        return [*(np.minimum(near, 60) / 1.5), *(off / 2), (sizes['walk'] + 216 * sizes['climb'] - 2.9) / 1.5]

    fit = Fit(dict(JQ=(1492.7, 1391, 22, 1.26, 0, -0.013, 810)), sizes, marks, SCANS, also=also)
    fit.lines = lines
    return fit


def franklin():
    """JR. Places are pixels of the map drawn at 25 to the metre from (1650, 1745), and of sheet 329 of 1905 at half size."""
    at = lambda x, y: np.array((1650 + x / 25, 1745 - y / 25))
    late = lambda x, y: np.array((1790.76 + 0.08275 * x - 0.05641 * y, 2068.27 - 0.05641 * x - 0.08275 * y))
    square, narrow, cottage, works, big, barn = '1117 Franklin', '1123 Franklin', 'cottage 1152 Eastlake', 'Seattle Laundry', '1122 East Park Drive', 'car barn'
    fixed = lambda p, z: lambda s: (*p, s[z])
    middle = lambda *p: np.mean(p, 0)

    def tip(p, z, *beside):
        """The end of the eaves, which stand out over both walls that meet at p."""
        out = sum((p - q) / np.hypot(*(p - q)) for q in beside)
        return lambda s: (*(p + out * s['overhang']), s[z])

    ss, se, sw, sn = at(165, 570), at(330, 500), at(98, 410), at(258, 327)
    ns, ne, nw, nn = at(633, 383), at(752, 340), at(548, 190), at(666, 137)
    south, north = late(262, 2860), late(300, 2800)
    ws, we, wn = at(1098, 1763), at(1235, 1700), at(1210, 1605)
    marks = [
        ('JR', square, 'eave, west corner', tip(sw, 'square eave', ss, sn), (341, 493), 0),
        ('JR', square, 'eave, south corner', tip(ss, 'square eave', sw, se), (366.5, 503), 0),
        ('JR', square, 'eave, east corner', tip(se, 'square eave', ss, sn), (412, 495.5), 0),
        ('JR', square, 'foot, south corner', fixed(ss, 'square foot'), (366.9, 533), 0),
        ('JR', square, 'peak of the roof', fixed(middle(ss, sn), 'square peak'), (375.5, 482), 0),
        ('JR', narrow, 'eave, south corner', tip(ns, 'narrow eave', nw, ne), (472.5, 489), 0),
        ('JR', narrow, 'eave, east corner', tip(ne, 'narrow eave', ns, nn), (503, 485), 0),
        ('JR', narrow, 'eave, west corner', tip(nw, 'narrow eave', ns, nn), (443, 480), 1),
        ('JR', narrow, 'foot, south corner', fixed(ns, 'narrow foot'), (473.5, 514), 0),
        ('JR', narrow, 'front peak', fixed(middle(ns, ne), 'narrow peak'), (487.5, 472), 0),
        ('JR', narrow, 'back peak', fixed(middle(nw, nn), 'narrow peak'), (456, 465), 0),
        ('JR', cottage, 'top of the wall, west corner', fixed(late(843, 2605), 'cottage eave'), (551.5, 496.5), 0),
        ('JR', cottage, 'top of the wall, south corner', fixed(late(902, 2648), 'cottage eave'), (569, 500.5), 0),
        ('JR', cottage, 'top of the wall, east corner', fixed(late(957, 2578), 'cottage eave'), (594.5, 497), 0),
        ('JR', cottage, 'foot, south corner', fixed(late(902, 2648), 'cottage foot'), (569, 511.5), 0),
        ('JR', cottage, 'rear wing, south corner', fixed(late(998, 2617), 'cottage foot'), (603.5, None), 1),
        ('JR', big, 'top of the wall, west corner', fixed(at(988, 1462), 'big eave'), (667, 469), 0),
        ('JR', big, 'foot, west corner', fixed(at(988, 1462), 'big foot'), (667, 512), 0),
        ('JR', big, 'top of the wall, bay', fixed(at(1002, 1572), 'big eave'), (685.5, 473.5), 1),
        ('JR', big, 'top of the wall, south corner', fixed(at(1045, 1670), 'big eave'), (713, 480), 0),
        ('JR', big, 'top of the wall, east corner', fixed(at(1237, 1595), 'big eave'), (760, 473.5), 0),
        ('JR', big, 'low wing, south corner', fixed(ws, 'wing eave'), (743.5, 512), 0),
        ('JR', big, 'ridge of the low wing, far end', fixed(middle(at(1055, 1665), wn), 'wing ridge'), (734, 482), 1),
        ('JR', big, 'ridge of the low wing, near end', fixed(middle(ws, we), 'wing ridge'), (761, 487), 0),
        ('JR', works, 'gable to the street, south corner', fixed(south, 'works eave'), (301.3, 524.2), 0),
        ('JR', works, 'gable to the street, north corner', fixed(north, 'works eave'), (327.3, 522), 0),
        ('JR', works, 'gable to the street, peak', fixed(middle(south, north), 'works peak'), (316, 509), 0),
        ('JR', barn, 'south-east corner', fixed((1602.1, 1808.4), 'works eave'), (101.9, None), 0),
        ('JR', barn, 'middle of the south-east gable', fixed((1594.6, 1813.1), 'works eave'), (72.4, None), 0),
    ]
    sizes = {'square eave': (-14, 5), 'square foot': (-19, 5), 'square peak': (-12, 5), 'narrow eave': (-14.5, 5), 'narrow foot': (-19, 5), 'narrow peak': (-12, 5), 'cottage eave': (-34, 5), 'cottage foot': (-37, 5)}
    sizes |= {'big eave': (-6, 5), 'big foot': (-13, 5), 'wing eave': (-9, 5), 'wing ridge': (-6, 5), 'works eave': (-41.8, 2), 'works peak': (-38, 2), 'overhang': (0.4, 0.15)}
    union = next(w for w in lakes.WATERS if w['name'] == 'Lake Union')
    ring = np.array([*union['shore'], union['shore'][0]], float)
    shore = np.concatenate([a + (b - a) * np.arange(0, 1, 4 / max(4, np.hypot(*(b - a))))[:, None] for a, b in zip(ring, ring[1:])])
    shore = np.c_[shore, union['level'] + TIDE - (shore**2).sum(1) / lakes.BEND]
    line = [(5.3, 359.4), (37.1, 356.5), (76.7, 352.4), (116.4, 347.4), (155.9, 342.3), (195.5, 337.2), (197.3, 328.4), (260.7, 327.5), (324.1, 327.6), (387.4, 328.7), (450.8, 331.7), (514.0, 333.7), (577.1, 331.9), (640.1, 328.1), (703.0, 325.3), (667.5, 365.2), (691.1, 366.5), (714.8, 366.8), (738.4, 368.0)]

    def lines(cams, sizes):
        p = cams['JR']
        out = shore[(shore[:, :2] - p[:2]) @ (np.cos(p[3]), np.sin(p[3])) > 500]
        return (cKDTree(np.array(project(p, out, SCANS['JR'])).reshape(-1, 2)).query(line)[0],) if len(out) else (np.full(len(line), 60.0),)

    def also(cams, sizes):
        # The sheet of 1893 prints 115 feet in the middle of Franklin Street, before both houses.
        return [*(np.minimum(lines(cams, sizes)[0], 40) / 1.5), (sizes['square foot'] + 19.9) / 1.5, (sizes['narrow foot'] + 19.9) / 1.5]

    fit = Fit(dict(JR=(1637, 1590, 17, 1.413, 0, 0, 848)), sizes, marks, SCANS, stray={cottage: 1.5, works: 1.5, barn: 1.5}, also=also)
    fit.lines = lines
    return fit


def main(write):
    rows = []
    for fit in school(), landing(), shore(), lake_view(), franklin():
        fit.solve().report()
        if hasattr(fit, 'lines'):
            for name, off in zip(('shore of the lake', 'plank walk'), fit.lines(fit.cams, fit.sizes)):
                print(f'   {name}: middle {np.median(np.abs(off)):.1f}, worst {np.abs(off).max():.1f} px of the scan')
        for k in fit.letters:
            picks = {f'{m[1]}, {m[2]}': (fit.place(m, fit.sizes, fit.moves), m[4]) for m in fit.marks if m[0] == k and None not in m[4]}
            rows.append(entry(k, fit.cams[k], picks, SCANS[k], SOURCE[k], FIRST[k], **WORDS[k]) | dict(size=list(SCANS[k])))
    if write:
        new = {q['letter']: q for q in rows}
        later_photographs.write([new.pop(q['letter'], q) for q in later_photographs.stored()] + list(new.values()))


if __name__ == '__main__':
    main('--write' in sys.argv)
