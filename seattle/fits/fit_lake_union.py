"""The cameras of photographs about Lake Union. From Queen Anne Hill: JC, JD and JE by A. J. McDonald, JF by C. L. Andrews.
From Westlake Avenue: JG, the Western Mill by Frank La Roche, and JH, the avenue at Thomas Street in 1902.

    python3 -m seattle.fits.fit_lake_union            the solutions and their checks
    python3 -m seattle.fits.fit_lake_union JD --write the same for one letter or more, and their entries of the walk
    python3 -m seattle.fits.fit_lake_union FOLDER     all of them, with the pictures

FOLDER holds the scans of pauldorpat.com under the names in SCAN.

A mark is the corner of a house on the Sanborn sheets of 1893, at the ground of the walk. Its name is the record
and the corner, by the compass of the sheets. Where a bush or a fence hides the foot of a wall, only its place across
the picture counts. The marks with HELD are not in the fit. Their errors say how good it is.

A lens that is fitted to near houses alone is loose. JD had such a fit, and its skyline was up to 80 pixels off.
So it also has marks on Denny Hill, on First Hill and beyond the swale.

The searches that found the houses are in docs/research/lake-union.md.
"""
import json
import sys
from math import atan, degrees
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread
from seattle.paths import DATA, PUBLIC

UPLOADS = 'https://pauldorpat.com/wp-content/uploads/'
SCAN = dict(JC='2015/07/mcdonald-capitol-hill-fm-q-a-hill-web.jpg', JD='2016/07/dennys-swale-then-mr.jpg',
            JE='2010/10/x-bagley-roof-over-it-web1.jpg', JF='2011/06/seat-fm-q-a-1896-then1.jpg',
            JG='2011/06/western-mill-laroch-profweb1.jpg', JH='2012/06/westlake-at-thomas-1902-then1.jpg')
SIZE = dict(JC=(1400, 816), JD=(1972, 1200), JE=(1600, 922), JF=(1400, 875), JG=(1500, 1054), JH=(2000, 1031))
# x, y, z, yaw, tilt, roll and focal length to start from.
START = dict(JC=(341, 2536, 24, -.986, -.11, 0, 1690), JD=(0, 2673, 40.6, -1.77, -.126, 0, 2750),
             JE=(-26, 2724, 48, -.99, -.12, 0, 2245), JF=(44, 2583, 17.5, -1.65, -.084, 0, 2226),
             JG=(771.8, 1835.2, -45, 5.393, .089, .004, 1335), JH=(535, 1420, -38.6, -2.31, 0, 0, 2648))
FIRST = dict(JC=-6001, JD=-6101, JE=-6201, JF=-6301, JG=-6401, JH=-6501)
HELD = True
# How far in metres a corner of the map may be from its house, half a metre where nothing is said.
TRUST = dict(JD=1.)
# Record and corner, point in the walk, pixel of the scan.
SEEN = {
    'JC': [
        ('LU0021 NW', (417.5, 2482.8, 4.6), (42, None)),
        ('LU0021 SW', (413.2, 2476.0, 3.3), (217, None), HELD),
        ('LU0021 S wing SW', (411.8, 2471.0, 2.3), (299, None)),
        ('LU0022 NW', (408.6, 2463.3, .8), (441, None)),
        ('LU0022 NE', (414.5, 2459.6, .4), (401, None), HELD),
        ('LU0022 SW', (405.1, 2457.8, -.3), (534, None)),
        ('LU0075 NW', (430.1, 2294.8, -20.3), (1090, 527)),
        ('LU0075 SW', (424.6, 2284.8, -21.4), (1147, 521), HELD),
        ('LU0076 NE', (442.7, 2284.8, -20.8), (1041, 518)),
        ('LU0117 NW', (478.8, 2211.6, -25.5), (1009, 470)),
        ('LU0118 NW', (495.8, 2200.5, -25.7), (954, 457), HELD),
        ('LU0122 NW', (473.9, 2181.3, -27.9), (1083, 470)),
        ('LU0122 SW', (471.1, 2176, -28.3), (1109, 473)),
        ('LU0140 NW', (511.6, 2193.5, -25.8), (909, 446)),
        ('LU0140 SW', (508, 2187.1, -26.6), (930, 447), HELD),
        ('LU0115 NW', (410.3, 2251.3, -24.3), (1292, 537)),
        ('LU0115 middle', (406.7, 2244.7, -24.8), (1327, 533)),
        ('LU0115 NE', (416.7, 2247.9, -24.5), (1268, 528)),
        ('LU0080 NW', (519.7, 2348.2, -10.7), (400, None)),
        ('LU0080 NE', (529.3, 2342.4, -10.8), (384, None)),
        ('LU0084 NW', (531.5, 2290.1, -14.6), (570, 430)),
        ('LU0084 SW', (527.8, 2282.7, -15.4), (612, None), HELD),
        ('LU0082 NW', (600.2, 2323.8, -12.2), (185, None)),
        ('LU0082 SW', (595.9, 2318.3, -12.8), (222, None)),
        ('LU0072 NW', (392.4, 2318.5, -19.8), (1307, 587)),
        ('LU0072 NE', (398.1, 2315.3, -19.9), (1269, 570), HELD),
        ('LU0071 NW', (383.6, 2324.3, -19.6), (1374, 605)),
        ('LU0071 NE', (388.5, 2321.5, -19.7), (1333, None)),
        ('LU0160 NW', (505.5, 2066.8, -32.5), (1126, 434)),
        ('LU0176 NW', (511.6, 2076.1, -32.2), (1094, 434)),
        ('LU0158 NW', (458.7, 2067.8, -32), (1290, 443)),
        ('LU0162 NW', (454.4, 2060.8, -32.1), (1314, 441), HELD),
        ('LU0164 NW', (448.7, 2053.6, -32.3), (1337, 440)),
        ('LU0165 NW', (441.8, 2046.8, -32.5), (1370, 437)),
        ('LU0158 SW', (456, 2063.6, -32.1), (1305, 443), HELD),
        ('LU0162 SW', (451.2, 2055.7, -32.3), (1329, 441)),
        ('LU0164 SW', (446, 2049.3, -32.5), (1352, 440)),
    ],
    'JD': [
        ('QA0188 N block NW', (-7.5, 2527.0, 3.9), (550, None)),
        ('QA0188 N block NE', (-2.9, 2524.2, 3.9), (459, None), HELD),
        ('QA0188 W block SW', (-14.6, 2519.3, 3.9), (690, None)),
        ('QA0366 NW', (-91.7, 2302.6, -22.4), (1099, 704)),
        ('QA0366 SW', (-96.2, 2291.4, -22.8), (1120, 692)),
        ('QA0363 NW', (-41.6, 2311, -22.3), (755, 723)),
        ('QA0363 NE', (-29.8, 2303.4, -22.6), (672, 717)),
        ('QA0364 NW', (-21.4, 2309.8, -22.3), (617, 729)),
        ('QA0364 SW', (-29.3, 2297, -22.9), (657, None), HELD),
        ('QA0365 NW', (-13, 2304, -22.7), (550, None)),
        ('QA0367 SW', (-54.2, 2291.9, -23.1), (826, None)),
        ('QA0362 NW', (-8.8, 2351, -19.4), (527, 760)),
        ('QA0362 SW', (-13.3, 2342.3, -20.1), (566, 746), HELD),
        ('QA0357 NW', (-100.4, 2406.2, -15), (1425, 792)),
        ('QA0357 SW', (-107.4, 2392.4, -17.1), (1441, 786)),
        ('QA0358 NW', (-86.4, 2392.2, -16.1), (1254, 788)),
        ('QA0358 SW', (-90.6, 2384.3, -17.4), (1276, 780), HELD),
        ('QA0711 NW', (-174.4, 1922.4, -19.4), (1063.5, None)),
        ('QA0711 SW', (-179.0, 1915.3, -18.9), (1076.5, None), HELD),
        ('QA0569 NW', (-278.9, 2027.2, -18.4), (1564, None)),
        ('QA0677 NW', (-343.0, 1911.0, -11.6), (1611.5, None)),
        ('QA0675 NE', (-347.8, 1914.0, -11.7), (1632, None)),
        ('QA0675 NW', (-353.3, 1917.5, -11.9), (1653.5, None), HELD),
        ('QA0671 NE', (-358.7, 1920.3, -12.1), (1676, None), HELD),
        ('QA0671 NW', (-363.7, 1923.5, -12.3), (1697, None)),
        ('QA0559 NE', (-387.5, 1939.4, -13.2), (1800.5, None)),
        ('QA0559 NW', (-393.0, 1942.9, -13.4), (1822.5, None), HELD),
        ('QA0451 NE, the Sarah B. Yesler', (-255.5, 2219.0, -19.4), (1872.5, None)),
        ('Denny School, east wing NE', (-38.2, 1322.4, -3.8), (509.5, None)),
        ('Denny School, east wing NW', (-48.8, 1319.3, -4.0), (530, None), HELD),
        ('Denny School, west wing NE', (-103.1, 1303.6, -5.5), (640.5, None), HELD),
        ('Denny School, west wing NW', (-112.7, 1300.8, -6.1), (660.5, None)),
        ('Hull Building SE', (-498.9, 1134.7, -23.0), (1302, None)),
        ('Hull Building NE', (-503.8, 1152.1, -23.7), (1320.5, None), HELD),
        ('Hull Building NW', (-524.4, 1146.4, -25.9), (1351, None)),
        ('Hotel Denny, tip of the front tower', (-114.9, 598.85, 52.7), (581, 237)),
        ('Central School, tip of the north tower', (221.75, -257.15, 52.4), (202.5, 243), HELD),
        ('Court house, tip', (316.5, -840, 77.2), (161, 223.5)),
    ],
    # The corners of the mansion in the foreground (QA0189) are left out: they agree with each other and with
    # the marks below only when the house stands 9 m northeast of its place on the sheet of 1893.
    'JE': [
        ('LH0014 N wing NW', (163, 2404.6, -13.9), (902, 565)),
        ('LH0014 N wing SW', (159, 2398.6, -14.3), (954, None)),
        ('LH0014 W wing NW', (153.6, 2394, -14.7), (978, None), HELD),
        ('LH0014 W wing SW', (142, 2377, -15.5), (1084, None)),
        ('LH0014 NE', (184.4, 2391.6, -13.8), (831, None)),
        ('LU0160 NW', (505.5, 2066.8, -32.5), (571.5, 410)),
        ('LU0160 SW', (503.3, 2063.4, -32.6), (586.5, 410)),
        ('LU0176 NW', (511.6, 2076.1, -32.2), (543.5, 412)),
        ('LU0176 SW', (509.4, 2072.7, -32.3), (558, 412)),
        ('LU0158 NW', (458.7, 2067.8, -32.0), (668, None)),
        ('LU0162 NW', (454.4, 2060.8, -32.1), (685, None), HELD),
        ('LU0162 SW', (451.2, 2055.7, -32.3), (699, None)),
        ('LU0164 NW', (448.7, 2053.6, -32.3), (705, None)),
        ('LU0164 SW', (446.0, 2049.3, -32.5), (719, None)),
        ('LU0165 NW', (441.8, 2046.8, -32.5), (731, 408)),
        ('LU0154 NW', (422.8, 2128.6, -30.9), (643, 428), HELD),
        ('LU0004 NW', (142.3, 2489.2, -0.9), (719.5, 589)),
        ('LU0004 SW', (136.0, 2479.6, -3.9), (785.5, None), HELD),
        ('LU0004 NE', (146.4, 2486.4, -1.0), (701.5, None)),
        ('LU0050 NW', (233.1, 2369.9, -13.5), (680, 515)),
        ('LU0050 SW', (229.6, 2364.4, -14.0), (713, 516), HELD),
    ],
    'JF': [
        ('QA0275 NW', (45.3, 2448.2, -11.3), (498, 718)),
        ('QA0275 SW', (42.3, 2443.5, -11.8), (543, 710), HELD),
        ('QA0275 NE', (52.1, 2443.9, -11.9), (400, None)),
        ('QA0368 NW', (13.4, 2393.7, -15.8), (882, 650)),
        ('QA0368 SW', (9.9, 2388.2, -16.3), (902, 648)),
        ('QA0368 NE', (18.5, 2390.4, -16), (818, None)),
        ('QA0372 NW', (7, 2341.1, -19.9), (865, None)),
        ('QA0372 SW', (0.5, 2331, -20.8), (900, None), HELD),
        ('QA0363 NW', (-40.2, 2311.2, -22.2), (1200, None)),
        ('QA0363 NE', (-30, 2304.8, -22.5), (1108, None), HELD),
        ('QA0367 NW', (-49.3, 2297.5, -22.9), (1236, None)),
        ('QA0365 NW', (-15.4, 2302.4, -22.8), (985, None)),
        ('QA0272 NE', (21.9, 2476.5, -6.4), (980, 740)),
    ],
    # Corners and stacks off the drawing of the mill on the sheet of 1893, over the planks of its yard at -50.2.
    'JG': [
        ('Power house NW', (806.5, 1805.3, -50.2), (502, 802)),
        ('Power house SW', (796.5, 1790.1, -50.2), (994, 789)),
        ('Power house NE', (819.1, 1796.9, -50.2), (461, None)),
        ('First stack', (830.8, 1782.4, -45), (539, None)),
        ('Second stack', (824.8, 1774.1, -45), (686, None), HELD),
        ('Third stack', (818.2, 1765.5, -45), (878.5, None)),
        ('Tank', (792.5, 1765.3, -35), (1296, None)),
        ('Tank house NW', (792.0, 1771.1, -50.2), (1278, 757)),
        ('Tank house SW', (786.9, 1763.9, -50.2), (1441, 760)),
        ('Tank house NE', (798.8, 1766.5, -50.2), (1167, None)),
        ('Top of the first stack, 100 feet by the sheet', (830.8, 1782.4, -19.7), (None, 226), HELD),
        ('Smithy NW', (811.9, 1751.3, -50.2), (1060, None), HELD),
    ],
    # The west side is from the sheet of 1905, tied by the corners of its blocks to that of 1893.
    'JH': [
        ('235 Westlake NE', (497, 1379, -39.7), (1033, 572)),
        ('235 Westlake NW', (484.1, 1387.4, -39.4), (1716, None)),
        ('LU0804 NW', (504.1, 1353.2, -39.7), (168, None)),
        ('LU0804 SW', (499.9, 1346.6, -39.7), (213, None)),
        ('222 Westlake NW', (493.5, 1336.8, -39.7), (258, None)),
        ('222 Westlake SW', (489.5, 1330.6, -39.6), (296, None), HELD),
        ('LU0810 NE', (467.3, 1333.2, -38.9), (806, 527)),
        ('921 Thomas NE', (481.8, 1386.5, -39.3), (1735, None), HELD),
        ('Hotel Denny, tower', (-120.6, 617.6, 60), (853, None), HELD),
    ],
}


def split(letter):
    rows = SEEN[letter]
    held = np.array([len(r) > 3 for r in rows])
    return [r[0] for r in rows], np.array([r[1] for r in rows], float), np.array([[np.nan if a is None else a for a in r[2]] for r in rows], float), held


def solve(letter):
    _, at, seen, held = split(letter)
    size = SIZE[letter]
    scale = size[0]/1400

    def misses(p):
        # A corner of the map is good to TRUST, which is many pixels near the camera.
        near = np.hypot(1.5, TRUST.get(letter, .5)*p[6]/scale/np.hypot(*(at[~held, :2]-p[:2]).T))/2.5
        e = (project(p, at[~held], size)-seen[~held])/scale/near[:, None]
        return np.r_[e[:, 0], np.nan_to_num(e[:, 1])*.6, p[5]/.02]

    return least_squares(misses, START[letter], x_scale=[10, 10, 3, .01, .01, .01, 100], loss='soft_l1', f_scale=3)


WORDS = dict(
    JC=dict(title='Queen Anne Hill · the south end of Lake Union', dated='about 1893', library='Pacific Northwest scans of Paul Dorpat and Ron Edge',
            notes='A. J. McDonald stood by a plank walk on the slope above Aloha Street. The Western Mill with its tank and two stacks is behind the trestle of Westlake Avenue, '
                  'and the Lake Shore mill is to its left. High Street, today Aloha, comes down across the picture. Forty houses here stand where the insurance map of 1893 has them.'),
    JD=dict(title='Second Avenue North and Aloha Street · Denny’s swale', dated='about 1892', library='Museum of History & Industry, imlsmohai 3182, scan of Paul Dorpat',
            notes='A cable car of the Front Street line turns from Aloha Street into Second Avenue North. Behind the houses lies the swale of David and Louisa Denny, later the ground '
                  'of the world’s fair. The Denny School and the Denny Hotel stand on Denny Hill, and at the right edge is the Sarah B. Yesler, a home for working women.'),
    JE=dict(title='The Bagley mansion and Mercer School', dated='about 1895', library='Museum of History & Industry, scan of Paul Dorpat',
            notes='A. J. McDonald looked over the roofs of Alice and Clarence Bagley’s house at Second Avenue North and Aloha Street. Bagley, who wrote the history of the city, loved the tower. '
                  'Behind the house is Mercer School, and Lake Union shows at the left.'),
    JF=dict(title='From the Bagley mansion, 1896', dated='1896', library='C. L. Andrews, scan of Paul Dorpat',
            notes='Andrews wrote “Seattle. When the Klondike was struck – 1896” on the plate. The camera comes out within ten metres of the Bagley mansion, some four metres above the ground, '
                  'so Andrews may have stood at a window of it. The dark roof at the right was close to the camera.'),
    JG=dict(title='Westlake Avenue · the Western Mill', dated='about 1891', library='Frank La Roche, scan of Paul Dorpat',
            notes='An electric car of the line to Fremont passes the Western Mill. The house of corrugated iron made the current for the cars, and the stacks of the boilers behind it are a hundred feet high. '
                  'La Roche stood five metres above the planks, probably on a pile of lumber across the street.'),
    JH=dict(title='Westlake Avenue at Thomas Street, 1902', dated='1902', library='Ron Edge, by Paul Dorpat',
            notes='The camera stood in the avenue at the height of the eyes, over planks covered with mud. At the right is the grocery of W. D. Graves, whose family lived above it, and at the left a drug store. '
                  'The Hotel Denny stands on its hill behind the poles.'))


def main():
    folder = next((Path(a) for a in sys.argv[1:] if a not in SEEN and a != '--write'), None)
    rows = {}
    for letter in SEEN if folder else [a for a in sys.argv[1:] if a in SEEN] or SEEN:
        t = solve(letter)
        p, sd = t.x, spread(t)
        names, at, seen, held = split(letter)
        size = SIZE[letter]
        off = (project(p, at, size)-seen)*900/size[0]
        print(letter, np.round(p[:3], 1), '±', np.round(sd[:3], 1), 'yaw, tilt, roll', np.round(np.degrees(p[3:6]), 1), 'field', round(degrees(2*atan(size[0]/2/p[6])), 1))
        for n, e, h in zip(names, off, held):
            print('  ', 'held back' if h else '         ', n, np.round(e, 1))
        for word, k in (('fitted', ~held), ('held back', held)):
            e = off[k]
            print('  ', word, 'at 900 wide: across', round(float(np.sqrt(np.nanmean(e[:, 0]**2))), 1), 'up and down', round(float(np.sqrt(np.nanmean(e[:, 1]**2))), 1))
        whole = ~np.isnan(seen[:, 1])
        row = entry(letter, p, {n: (a, s) for n, a, s, w in zip(names, at, seen, whole) if w}, size=size, source=UPLOADS+SCAN[letter], first=FIRST[letter], **WORDS[letter])
        row['size'] = size
        rows[letter] = row
        if folder:
            with Image.open(folder/Path(SCAN[letter]).name) as im:
                assert im.size == size, im.size
                im = im.convert('RGB')
                im.save(PUBLIC/f'survey/later/{letter}.jpg', quality=92, optimize=True)
                im.thumbnail((248, 170))
                im.save(PUBLIC/f'survey/thumb/{letter}.jpg', quality=80)
    if folder or '--write' in sys.argv:
        path = DATA/'later/photographs.json'
        old = json.loads(path.read_text())['photos']
        new = [rows.pop(q['letter'], q) for q in old]
        path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in [*new, *rows.values()])+'\n]}\n')


if __name__ == '__main__':
    main()
