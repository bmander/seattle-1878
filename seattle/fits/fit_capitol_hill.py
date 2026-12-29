"""Cameras of Capitol Hill and the lake below it: JK Columbia School, JL and JM the landing at Leschi, JO and JP the shore
of Madison Park.

    python3 -m seattle.fits.fit_capitol_hill            solve and report
    python3 -m seattle.fits.fit_capitol_hill --write    also put them into data/later/photographs.json

The corners are those of the Sanborn map of 1893 (sheets of the traced buildings). JK stands alone. JL and JM share the
heights of the saloon C and the place, size and heights of two sheds that the map does not have yet: G with the lettered
roof and H, the open boat house. So these two are measured here from two cameras. All heights hang on the plank walk,
which has the level of the wharf in data/later/ground/waterfront.json. JO and JP share the bandstand. JO sees the one
beside the Canoe Club, JP the next one to the north, and both are taken to be built alike.
"""

import sys

import numpy as np

from seattle.fits.capitol_hill_solver import Fit
from seattle.free_camera import entry
from seattle.tools import later_photographs

UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SCANS = dict(JK=(629, 481), JL=(866, 500), JM=(682, 510), JO=(879, 500), JP=(620, 355))
SOURCE = dict(JK=UW + 'imlsmohai/id/1828', JL=UW + 'laroche/id/182', JM=UW + 'boydBraas/id/44', JO=UW + 'laroche/id/13', JP=UW + 'warner/id/14')
FIRST = dict(JK=-21001, JL=-21101, JM=-21201, JO=-21301, JP=-21401)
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


def main(write):
    rows = []
    for fit in school(), landing(), shore():
        fit.solve().report()
        for k in fit.letters:
            picks = {f'{m[1]}, {m[2]}': (fit.place(m, fit.sizes, fit.moves), m[4]) for m in fit.marks if m[0] == k and None not in m[4]}
            rows.append(entry(k, fit.cams[k], picks, SCANS[k], SOURCE[k], FIRST[k], **WORDS[k]) | dict(size=list(SCANS[k])))
    if write:
        letters = {q['letter'] for q in rows}
        later_photographs.write([q for q in later_photographs.stored() if q['letter'] not in letters] + rows)


if __name__ == '__main__':
    main('--write' in sys.argv)
