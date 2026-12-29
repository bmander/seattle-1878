"""What photograph FF shows on the flats at Spokane Avenue, about 1903.

    python3 -m seattle.fits.fit_south_seattle_flats          prints the lines of GS0253 and R-spokane-1, the record XB0118, and the heights
    python3 -m seattle.fits.fit_south_seattle_flats --write  makes data/later/ground/yards-south-seattle-mill.json
                                                             and data/south-seattle-flats.json for the models

The camera is that of fit_south_flats. Pixels are those of the scan of 700 by 548. A foot is cast on the water, or on
the deck that the thing stands on. A top is read above its foot. The three trestles behind the box works and the box
works itself are taken from Baist's map of 1908, moved by the same 20 m as in the fit, and only looked for in the picture.
"""
import json
import sys

import numpy as np

from seattle.fits.fit_south_flats import LINES, TRESTLE, WATER, avenue
from seattle.free_camera import project, ray
from seattle.paths import DATA

EYE = avenue()[0][:7]
SIZE = 700, 548
STREET = -51.55
# A pole line stands on the sea bed, which the model has at this height under Grant Street. It was read off the drawn poles.
# Further out the flats are bare in the model.
BED = -62.83
FF = 'https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6104'
BAIST = "Baist's map of Seattle, 1908"
# Single piles in the water: across the scan, top and foot.
PILES = {
    'near row': [(389, 270.5, 280), (423, 270.5, 280), (459, 270.5, 280), (496, 270.5, 280), (531, 270.5, 280), (570, 270.5, 280.5), (605, 271, 280.5), (644, 272, 280.5)],
    'far row': [(430, 245.5, 250), (452, 244.5, 250.5), (474, 244, 250), (497, 241.5, 250.5), (521, 245, 250), (545, 244, 250), (569, 245.5, 250), (595, 245.5, 250), (620.5, 241.5, 250.5), (644, 245.5, 250), (668, 245, 250), (576.5, 237, 247)],
    'left of the avenue': [(17, 278, 290), (45, 277.5, 287), (49.5, 280, 285.5), (67, 277.5, 288), (69, 278, 288), (31.5, 264, 276), (57, 267, 275), (59, 262, 275), (85, 264.5, 275), (87, 266, 275), (109, 263, 272), (112, 265.5, 275),
                           (121, 268, 276), (124, 267, 278), (141.5, 264, 275), (144.5, 265.5, 275), (155.5, 268.5, 279), (158, 260, 269), (176.5, 259, 267), (179, 257.5, 267), (187, 268.5, 279), (191.5, 256, 264), (194.5, 257.5, 266),
                           (205, 256.5, 262), (208, 255.5, 264), (217.5, 254, 260), (221.5, 253, 260), (220, 268, 277), (222.5, 269, 278), (217.5, 244, 249), (231.5, 250.5, 259), (236, 245, 249), (241, 250.5, 256), (243, 250, 256),
                           (251.5, 247.5, 255), (253.5, 248.5, 255), (262, 245.5, 250.5), (266, 249, 252.5), (258, 270, 278), (266, 266, 290)],
    'behind the narrow trestle': [(22, 243, 249), (62, 238, 249), (78, 244, 249), (85, 240, 246), (95, 243.5, 249), (107, 239, 247), (129, 240, 246), (152, 236.5, 247), (178, 238, 246), (207, 238, 243)],
    'on the near shore': [(386.5, 488, 503), (398, 478, 503)],
    'by the broken wharf': [(606.5, 287, 305), (617, 287, 306), (619.5, 291, 306)],
}
# Poles on the decks: the line that carries them, across the scan, the top, and the arms.
POLES = [('west side of Grant Street', 6.4, [(119, 299), (143.5, 299), (152.5, 315)], 3), ('west side of Grant Street', 6.4, [(276.5, 308), (296.5, 308)], 0)]
AVENUE_POLES = [(227.5, 288, BED), (287, 238, BED), (291, 258, BED), (307.5, 250, -54.12)]
# The pole on the near shore: its foot, its top, and the two ends of each of its two arms. Its foot is lost behind the brush.
NEAR_POLE = (312.5, 508), (312, 438), (((304.5, 449), (317.5, 439)), ((305, 469), (317, 459)))
# The middle of the avenue and of the track, laid over the scan by eye. Beyond the last points in the picture they follow the map.
AVENUE = [(-1441, -3867), (-1452, -3853.5), (-1466, -3843.5), (-1500, -3823.5), (-1512, -3818), (-1540, -3809), (-1562, -3802), (-1610, -3772.5), (-1689.8, -3721.5), (-1756.7, -3680), (-1845, -3621), (-1895, -3592)]
AVENUE_ON = [(-2220, -3401), (-2360, -3314), (-2725, -3088), (-3000, -2917), (-3310, -2720), (-3375.5, -2680)]
TRACK = [(-1386, -3779), (-1410, -3785), (-1450, -3794.5), (-1470, -3798), (-1490, -3800), (-1508, -3799.5), (-1525, -3795), (-1541, -3785.5), (-1563, -3769.5), (-1603, -3744), (-1680, -3695.5), (-1760, -3644), (-1800, -3618),
         (-1838, -3590), (-1868, -3560), (-1884, -3530), (-1892, -3495), (-1889, -3450), (-1880, -3405)]
NARROW = [(15, 262), (60, 257), (100, 250), (140, 247), (180, 243), (220, 240.5), (260, 238), (290, 235), (303, 234)]


def baist(points):
    """Points read off a print of the map with a metre to the pixel, from -3100, -2700, with its error of 20 m taken out."""
    return [(-3110.5+x, -2717-y) for x, y in points]


NORTHERN = baist([(1440, 190), (1290, 430), (1275, 540), (1240, 600), (1165, 700), (1120, 750), (1050, 870), (950, 1010), (910, 1110), (830, 1220)])
FIRST = baist([(1330, 60), (1240, 220), (1160, 370), (1060, 540), (990, 640), (940, 700), (850, 850), (770, 970), (690, 1080)])
COLUMBIA = baist([(1160, 0), (1050, 130), (1030, 220), (940, 340), (870, 450), (820, 540), (660, 740), (520, 940), (490, 1040), (490, 1220)])


def cast(u, v, z):
    way = ray(EYE, (u, v), SIZE)
    return EYE[:3]+way*(z-EYE[2])/way[2]


def height(u, v, at):
    """How high a pixel is over a place on the map."""
    way = ray(EYE, (u, v), SIZE)
    return EYE[2]+way[2]*np.hypot(*(np.asarray(at)[:2]-EYE[:2]))/np.hypot(*way[:2])


def curve(points, n=4):
    p = np.array(points, float)
    p = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]])
    out = [.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) for a, b, c, d in zip(p, p[1:], p[2:], p[3:]) for t in np.arange(n)/n]
    return np.round([*out, p[-2]], 1).tolist()


def across(line, u, side=0, z=STREET):
    """Where a line crosses a column of the scan, so many metres to its left."""
    p = np.array(line, float)
    way = np.diff(p, axis=0)
    way /= np.hypot(*way.T)[:, None]
    dense = np.concatenate([a+np.outer(np.arange(0, np.hypot(*(b-a)), .25), w)+side*np.array([-w[1], w[0]]) for a, b, w in zip(p, p[1:], way)])
    return dense[np.abs(project(EYE, np.c_[dense, np.full(len(dense), z)], SIZE)[:, 0]-u).argmin()]


def piles():
    rows = {}
    for name, row in PILES.items():
        rows[name] = [[*np.round(foot[:2], 2).tolist(), round(float(height(u, top, foot)), 2)] for u, top, low in row for foot in [cast(u, low, WATER)]]
    return rows


def ground():
    years = dict(built=[1902.66, 1903.2], start=1902.8, gone=[1903.9, None])
    seen = ['photograph FF', FF]
    a, b = (np.array(p, float) for p in LINES['grant2'][:2])
    # The left of the street going north is its west side.
    grant, out = [b, a-(b-a)/np.hypot(*(b-a))*40], []
    for i, (where, side, poles, arms) in enumerate(POLES):
        at = [across(grant, u, side) for u, _ in poles]
        high = [round(float(height(u, top, p)-BED), 1) for (u, top), p in zip(poles, at)]
        out.append(dict(id=f'XB01{11+i}', kind='pole line', name='Poles on Grant Street at Spokane Avenue', line=np.round(at, 1).tolist(), arms=arms, high=high, **years, why=f'FF shows them on the {where}, '+('with cross arms.' if arms else 'without an arm that can be read.'),
                        guessed='start'+(', three arms on each. The second has one and the third stands lower' if arms else ', the tops, which are hard to read before the dark water'), sources=seen))
    # Beyond the bend the avenue comes back over the same columns of the scan.
    at = [across(AVENUE if u < 260 else AVENUE[5:], u, 3.6) for u, *_ in AVENUE_POLES]
    out.append(dict(id='XB0113', kind='pole line', name='Poles on Spokane Avenue', line=np.round(at, 1).tolist(), arms=1, high=[round(float(height(u, top, p)-bed), 1) for (u, top, bed), p in zip(AVENUE_POLES, at)], **years,
                    why='FF shows them on the south side of the avenue, two with one arm.', guessed='start, an arm on the other two', sources=seen))
    flats = 'FF shows three long trestles across the flats behind the box works, one behind the other. '
    old = dict(built=[1893.5, 1903.2], start=1902, gone=[1908, None])
    out += [dict(id='XB0114', kind='rail', name='Northern Pacific Railway over the flats', line=np.round(NORTHERN, 1).tolist(), level=TRESTLE, gauge='standard', trestle=True, **old,
                 why=flats+'The nearest lies on the line of the Northern Pacific on the map of 1908, and its bents stand 4.7 m apart in the picture.', guessed='start, height, one track, and that the line of 1908 was that of 1903', sources=[*seen, BAIST]),
            dict(id='XB0115', kind='deck', name='First Avenue South over the flats', line=np.round(FIRST, 1).tolist(), width=7, level=STREET, piles=True, **old,
                 why=flats+'The second lies on the line of First Avenue South on the map of 1908.', guessed='start, height, width, that it was a road, and that the line of 1908 was that of 1903', sources=[*seen, BAIST]),
            dict(id='XB0116', kind='rail', name='Columbia & Puget Sound Railroad over the flats', line=np.round(COLUMBIA, 1).tolist(), level=TRESTLE, gauge='standard', trestle=True, **old,
                 why=flats+'The third lies near the line on Colorado Avenue on the map of 1908.', guessed='start, height, one track, the name of the railroad, and that the line of 1908 was that of 1903', sources=[*seen, BAIST]),
            dict(id='XB0117', kind='deck', name='Narrow trestle to the box works', line=[np.round(cast(u, v, -51)[:2], 1).tolist() for u, v in NARROW], width=2.4, level=-51, piles=True, **years,
                 why='FF shows it at the left, on low bents. It goes behind the box works. It is not on the map of 1908.', guessed='start, height, width and use', sources=seen),
            dict(id='XB0118', kind='street', name='Spokane Avenue, to the hill', line=[[-1430.5, -3869], [-1404, -3884.5], [-1388, -3893.5], [-1334, -3925]], width=6, surface='plank', walks=[0, 0], trestle=True, level=[STREET]*4, **years,
                 why='FF shows a plank road with a rail that comes to Grant Street from the lower left, across from the avenue.', guessed='start, height, width, and the 60 m next to the hill, which are out of the picture. The name is that of the street on the map of 1908', sources=seen)]
    # The road goes to streets.json by hand, the others make a file.
    return out[:-1], out[-1]


# The broken wharf at the right edge: the outer side of its deck, and the tops of the piles that stand over it.
WHARF, STUBS = [(625, 293), (645, 297), (662, 300), (680, 303)], [(637, 287), (640, 288.5), (642.5, 290), (650, 287), (652.5, 288.5), (655, 289), (657.5, 291), (662.5, 287), (665, 288.5), (668, 290), (670.5, 292), (675, 287.5), (677.5, 289), (680, 291)]


def wharf():
    edge = [np.round(cast(u, v, -50.4), 2).tolist() for u, v in WHARF]
    inland = np.array(edge[-1][:2])-edge[0][:2]
    back = np.array([inland[1], -inland[0]])/np.hypot(*inland)
    back = back if back@(np.array(edge[0][:2])-EYE[:2]) > 0 else -back
    stubs = []
    for i, (u, v) in enumerate(STUBS):
        foot = across([p[:2] for p in edge], u, 0, -50.4)+back*(1.5+2.2*(i % 3))
        stubs.append([*np.round(foot, 2).tolist(), round(float(height(u, v, foot)), 2)])
    corner = cast(624.5, 293, -50.4)
    return dict(edge=edge, back=np.round(back, 4).tolist(), stubs=stubs, corner=[*np.round(corner[:2], 2).tolist(), round(float(height(624.5, 283, corner)), 2)])


def pole():
    foot, top, arms = NEAR_POLE
    at = cast(*foot, WATER+.4)
    out = []
    for ends in arms:
        # The arm is level and as high as the pole is where the two cross.
        z = height(312.3, np.interp(312.3, *zip(*ends)), at)
        out.append([np.round(cast(*e, z), 2).tolist() for e in ends])
    return dict(foot=np.round(at, 2).tolist(), top=round(float(height(*top, at)), 2), arms=out)


def main(write):
    records, road = ground()
    made = dict(about='Made by seattle/fits/fit_south_seattle_flats.py from photograph FF. Metres in the scene.', water=WATER, piles=piles(), wharf=wharf(), pole=pole())
    print('GS0253', curve(TRACK, 3))
    print('R-spokane-1', [list(p) for p in AVENUE+AVENUE_ON])
    print(json.dumps(road))
    for name, row in made['piles'].items():
        print(f'{name:28}', 'tops over the water', [round(p[2]-WATER, 1) for p in row])
    print(json.dumps(made['wharf']), made['pole'])
    for r in records[:3]:
        print(r['id'], r['line'], r['high'])
    if write:
        (DATA/'later/ground/yards-south-seattle-mill.json').write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in records)+'\n]\n')
        (DATA/'south-seattle-flats.json').write_text(json.dumps(made)+'\n')


if __name__ == '__main__':
    main('--write' in sys.argv)
