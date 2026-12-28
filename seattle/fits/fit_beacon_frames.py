"""The cameras of Wilse's row of pictures from Beacon Hill, EO, EP, EQ and ER beside EL, and of EN, the right half of EK.

    python3 -m seattle.fits.fit_beacon_frames                    prints the cameras, the points and the errors
    python3 -m seattle.fits.fit_beacon_frames --write [FOLDER]   puts them into data/later/photographs.json too,
                                                                 and with EN.jpg to ER.jpg in FOLDER their scans

Run it after fit_grant_street, which gives EK and EL and the cottages of Grant Street. This one keeps the
cottages and solves both cameras again, for here they are tied to the far shore and to the town as well.

EK and EN are the two halves of one panorama in a file of Paul Dorpat, so they share the place and the lens.
Wilse numbered his negatives 641 to 646. All but 643 agree on one place, and so they share it.
A point has its place from an earlier fit, or from the corner of a house on the maps of 1888 and 1893 with a
height left nearly free, or it is solved from the pictures alone. The marks in CHECK never enter the fit.
See docs/research/beacon-frames.md.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, project, spread
from seattle.paths import DATA, PUBLIC
from seattle.tools import later_photographs

SIZE = dict(EK=(1300, 857), EN=(754, 371), EL=(700, 545), EO=(768, 565), EP=(640, 540), EQ=(640, 522), ER=(700, 538))
# EN is cut from the panorama, like EK. Its lens looked at the row of the strip where that of EK did.
CENTRE = dict(EN=(.5, (857/2-156.9)/1.7337/371))
# The strip shows EK at this share of its scan: 1543 points of both, half of them within 0.4 px.
STRIP = 1.7328
PLACES = (('EK', 'EN'), ('EO', 'EQ', 'ER', 'EL'))
# Places from earlier fits, and what they are good for in metres.
KNOWN = {
    'Hotel Denny, front tower': ((-114.455, 598.863, 52.933), 1.5),
    'Providence Hospital, central tower': ((92.667, -182.258, 34.404), 1.5),
    'Rainier Hotel, peak of the turret': ((116.11, -346.81, 31.658), 1.5),
    'Central School, north tower': ((221.939, -257.162, 52.655), 1.5),
    'Court house, tip of the dome': ((316.583, -840.042, 77.184), 1.5),
    'Pioneer Building, tip of the pyramid': ((-304.128, -570.249, -8.231), 1.5),
    'Duwamish Head': ((-4075.664, 865.64, -55), 15),
    'Bluffs at Magnolia': ((-2700.925, 5021.185, -55), 25),
}
# Corners of mapped buildings: the record, the side along its front and into its depth, a guess of the height,
# and what the place is good for. The height is all but free.
MAPPED = {
    'Foundry, ridge, south end': ('LW0046', 0, 1, -40, 1.2),
    'Foundry, eave, south east': ('LW0046', -1, 1, -45, 1),
    'Foundry, eave, north east': ('LW0046', -1, -1, -45, 1),
    'Foundry, eave, south west': ('LW0046', 1, 1, -45, 1),
    'Freight depot, ridge, south end': ('LW0027', 0, -1, -42, 1.5),
    'Freight depot, eave, south east': ('LW0027', 1, -1, -46, 1.5),
    'Transfer barn, ridge, south end': ('TF0896', 0, -1, -41, 1.2),
    'Transfer barn, eave, south east': ('TF0896', 1, -1, -45, 1.2),
    'Transfer barn, eave, south west': ('TF0896', -1, -1, -45, 1.2),
    'Transfer barn, eave, north east': ('TF0896', 1, 1, -45, 1.2),
    'First cottage, foot, south east': ('BE0314', -1, -1, -15.5, .8),
    'First cottage, foot, south west': ('BE0314', -1, 1, -15.5, 1.2),
    'Second cottage, eave, south east': ('BE0313', -1.1, -1.06, -11.8, 1),
    'Fourth cottage, eave, south east': ('BE0326', -1.1, -1.06, -11.8, 1),
    'Fifth cottage, eave, north east': ('BE0325', 1, -1, -9, 1.5),
    'BE0324, eave, north east': ('BE0324', 1, -1, -9, 1.2),
    'JA0570, eave, south west': ('JA0570', -1, -1, -11, 1),
    'JA0570, eave, south east': ('JA0570', 1, -1, -11, 1),
    'JA0591, foot, south west': ('JA0591', -1, -1, -6.6, 1),
    'JA0591, foot, south east': ('JA0591', 1, -1, -6.6, 1),
    'JA0600, foot, south west': ('JA0600', -1, -1, -4, 1),
    'JA0600, foot, north east': ('JA0600', 1, 1, -4, 1),
    'Academy, west end of the roof': ('JA0373', 1, -1, 8.3, 1.5),
    'Academy, east end of the roof': ('JA0373', 1, 1, 8.3, 1.5),
}
# Points without a map, a rough place and how free it is.
LOOSE = {
    'Plant B, tall stack': ((-144, -1630, -24), (6, 6, 10)),
    'Plant B, second stack': ((-152, -1634, -26), (6, 6, 10)),
    'Academy, tip of the spire': ((152.9, -1303.8, 28), (1.5, 1.5, 10)),
}
# What the marks say, in pixels of the scans. A mark without a height binds the direction only.
PICKS = dict(
    EK={'Duwamish Head': (120, 262.7), 'Bluffs at Magnolia': (1150, 252.5), 'Foundry, ridge, south end': (736, 607), 'Foundry, eave, south east': (755, 642), 'Foundry, eave, south west': (717, 621),
        'Transfer barn, eave, south west': (892, 451), 'Transfer barn, ridge, south end': (932, 441), 'Transfer barn, eave, south east': (965, 455), 'Transfer barn, eave, north east': (996, 421),
        'Freight depot, ridge, south end': (1015, 364), 'Freight depot, eave, south east': (1037, 373)},
    EN={'Academy, tip of the spire': (440.3, 42), 'Academy, west end of the roof': (433.6, 69), 'JA0591, foot, south west': (510.7, 93),
        'JA0591, foot, south east': (522, 93.2), 'JA0600, foot, south west': (565, 97), 'JA0600, foot, north east': (577.7, 97), 'BE0324, eave, north east': (191, 281),
        'Fifth cottage, eave, north east': (143.4, 291.7)},
    EO={'Court house, tip of the dome': (608, 148.3), 'Central School, north tower': (522.2, 166.4), 'Foundry, eave, north east': (263.3, 293.3), 'Foundry, west lantern': (225.6, 285),
        'Foundry, middle lantern': (241.1, 282.2), 'Foundry, east lantern': (255, 280.3), 'Plant B, tall stack': (315.8, 217), 'Plant B, second stack': (303.3, 226.7),
        'Freight depot, ridge, south end': (181.1, 216.1), 'Freight depot, eave, south east': (191.7, 219.2), 'Bluffs at Magnolia': (168, 174.4), 'First cottage, eave, south west': (468.6, 282.2),
        'First cottage, eave, south east': (500, 282.5), 'First cottage, foot, south east': (499.4, 295), 'First cottage, foot, south west': (473.3, 291.4)},
    EP={'Duwamish Head': (205.5, 221), 'Bluffs at Magnolia': (488, 215), 'Foundry, ridge, south end': (421, 311.5), 'Foundry, eave, south east': (427, 320.4), 'Foundry, eave, north east': (467.6, 318.2),
        'Foundry, west lantern': (437.8, 309.5), 'Foundry, middle lantern': (450, 308.2), 'Foundry, east lantern': (461.3, 306.9), 'Plant B, tall stack': (544.5, 254.5), 'Plant B, second stack': (533.6, 259),
        'Freight depot, ridge, south end': (465.5, 248.7), 'Freight depot, eave, south east': (473, 251.5), 'First cottage, eave, south west': (585.5, 340), 'First cottage, eave, south east': (617.6, 346.7),
        'First cottage, foot, south east': (617.3, 357.6), 'First cottage, foot, south west': (589.1, 349.1), 'First cottage, hip, west end': (596.4, 333.6), 'First cottage, hip, east end': (614.5, 334.9),
        'S4, ridge, west end': (174.5, 321.6), 'S3, ridge, west end': (184.8, 319.5), 'S1, ridge, west end': (205, 317.5), 'TF0563, ridge, west end': (241, 310.6), 'TF0536, ridge, west end': (257, 308.3),
        'TF0533, ridge, west end': (265.5, 306.7)},
    EQ={'Court house, tip of the dome': (263.6, 193.6), 'Central School, north tower': (116.4, 214.8), 'Providence Hospital, central tower': (29.1, 225), 'Rainier Hotel, peak of the turret': (53.4, 228.4),
        'First cottage, eave, south west': (18.2, 430.7), 'First cottage, eave, south east': (76.1, 431.1), 'First cottage, foot, south east': (74.5, 450.5), 'First cottage, foot, south west': (24.5, 447.7),
        'First cottage, hip, west end': (37.5, 410), 'First cottage, hip, east end': (67, 413.6), 'Second cottage, eave, south east': (96.3, 425.6), 'Fourth cottage, eave, south east': (131.3, 418.4),
        'JA0570, eave, south west': (188.2, None), 'JA0570, eave, south east': (204.8, None), 'Academy, west end of the roof': (197.3, None), 'Academy, east end of the roof': (218, None)},
    ER={'Hotel Denny, front tower': (492, 152), 'Providence Hospital, central tower': (625.2, 163), 'Rainier Hotel, peak of the turret': (651.6, 166), 'Pioneer Building, tip of the pyramid': (312, 191.7),
        'Bluffs at Magnolia': (18.5, 161.3), 'Foundry, ridge, south end': (87.5, 397), 'Foundry, eave, south east': (109.5, 416), 'Foundry, eave, north east': (199, 402), 'Foundry, eave, south west': (69, 407),
        'Foundry, west lantern': (121.4, 383.1), 'Foundry, middle lantern': (151, 379.3), 'Foundry, east lantern': (179.3, 375.4), 'Plant B, tall stack': (300.4, 252), 'Plant B, second stack': (274, 267.4),
        'Freight depot, ridge, south end': (42.7, 244), 'Freight depot, eave, south east': (61.3, 253), 'First cottage, eave, south west': (606.7, 392.7), 'First cottage, eave, south east': (672.7, 397.6),
        'First cottage, foot, south east': (672.4, 419.5), 'First cottage, foot, south west': (616, 410.2), 'First cottage, hip, west end': (636.4, 374.9), 'First cottage, hip, east end': (663.3, 378.2)},
)
CHECK = {('EK', 'Transfer barn, eave, north east'), ('EK', 'Freight depot, eave, south east'), ('EN', 'JA0600, foot, north east'), ('EO', 'First cottage, foot, south west'),
         ('EO', 'Plant B, second stack'), ('EO', 'Foundry, middle lantern'), ('EP', 'TF0533, ridge, west end'), ('ER', 'First cottage, eave, south west'), ('EQ', 'Rainier Hotel, peak of the turret'),
         ('EQ', 'Academy, east end of the roof'), ('ER', 'Pioneer Building, tip of the pyramid'), ('ER', 'Foundry, eave, north east'), ('ER', 'First cottage, foot, south west')}
# Far or blurred things count for less.
BLUR = {'Central School, north tower': 2, 'Hotel Denny, front tower': 1.5, 'Bluffs at Magnolia': 4, 'Duwamish Head': 3, 'Pioneer Building, tip of the pyramid': 1.5}
GUESS = dict(EK=(41, -2166, 38, 2.22, -.116, 0, 1798), EN=(41, -2166, 38, 1.5, -.116, 0, 1037), EL=(-40, -2268, 31, 2.36, -.084, -.02, 1225), EO=(-40, -2268, 31, 1.63, -.16, .01, 700),
             EP=(18, -2208, 38, 2.27, -.117, -.015, 491), EQ=(-40, -2268, 31, 1.28, -.02, .034, 1260), ER=(-40, -2268, 31, 1.7, -.077, .027, 1410))
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SOURCE = dict(EN='https://pauldorpat.com/archivepage/seattle-now-then-piners-point-and-plummers-bay/', EO=UW+'seattle/id/2677', EP=UW+'imlsmohai/id/1585', EQ=UW+'imlsmohai/id/2776', ER=UW+'imlsmohai/id/9523')
FIRST = dict(EN=-2801, EO=-2901, EP=-3001, EQ=-3101, ER=-3201)
WORDS = dict(
    EN=dict(title='Beacon Hill · Twelfth Avenue and the south slope of the town', dated='about 1890', library='from Paul Dorpat',
            notes='The right half of a panorama. EK is its left half, from the same tripod. In front stands the row of cottages under hipped roofs on Twelfth Avenue South, each with a bay window and a '
                  'porch. The Academy of the Holy Names rises behind with its spire. No court house stands on First Hill yet, so the picture is not later than 1890. The photographer is not known.'),
    EO=dict(title='Beacon Hill · the town and the tide flats, Wilse 641', dated='about 1898', library='Anders Wilse 641, University of Washington Libraries, PH Coll 285.83',
            notes='Anders Wilse set up his tripod on the brow of the hill and turned it from the town to the flats. This is the widest of the pictures, from the water to the court house on First Hill. The '
                  'foundry stands beside the bay in front, with three lanterns on its ridge. The two stacks of the electric plant smoke behind it.'),
    EP=dict(title='Beacon Hill · the south end and Grant Street, Wilse 643', dated='about 1898', library='Anders Wilse 643, MOHAI 1983.10.6049.4',
            notes='Wilse went about eighty metres along the hill for this one. The whole of the bay is in it, with Grant Street, the rows of cottages on piles, the ruin of the sawmill on the spit and '
                  'the shed of the foundry. The two plank walks below are Eleventh and Twelfth avenues.'),
    EQ=dict(title='Beacon Hill · First Hill and Jackson Street, Wilse 644', dated='about 1898', library='Anders Wilse 644, MOHAI SHS1789',
            notes='The court house stands on First Hill, and the Academy of the Holy Names below it. In front, at the left, is the row of cottages under hipped roofs that EN shows some eight years earlier. '
                  'Half of the slope is still open ground.'),
    ER=dict(title='Beacon Hill · the gas cove and downtown, Wilse 645', dated='about 1898', library='Anders Wilse 645, MOHAI SHS462',
            notes='Downtown stands behind the cove of the gas works, with the Hotel Denny on its hill. The foundry is in front, and the cabins of the beach follow the track behind it. The great barn of the '
                  'transfer company, which EK has beside the track, is gone. The marks were read on a sharper copy of the middle of this picture that Paul Dorpat shows.'),
)


def corner(record, along, into, z):
    a = np.radians(record['turn'])
    w, d = record['size']
    return [*(np.array(record['at'])+along*w/2*np.array([np.cos(a), np.sin(a)])+into*d/2*np.array([-np.sin(a), np.cos(a)])), z]


def points():
    """Every point by name: a first place, and how far it may go."""
    records = {r['id']: r for f in (DATA/'later/records').glob('*.json') for r in json.loads(f.read_text())}
    out = {k: (at, (s,)*3) for k, (at, s) in KNOWN.items()}
    out |= {k: (corner(records[i], x, y, z), (s, s, 2 if 'JA0' in i else 5)) for k, (i, x, y, z, s) in MAPPED.items()} | LOOSE
    picks = {k: dict(v) for k, v in PICKS.items()}
    # The cottages of Grant Street, as fit_grant_street has them.
    cottages = {q['letter']: q for q in later_photographs.stored() if q['letter'] in ('EK', 'EL', 'EM')}
    for k, q in cottages.items():
        for m in q['marks']:
            if m['name'] not in PICKS['EK']:
                out[m['name']] = (m['xyz'], (.4,)*3)
                if k != 'EM':
                    picks.setdefault(k, {})[m['name']] = tuple(np.multiply(m['obs'], SIZE[k]))
    if 'S3, ridge, west end' not in out:
        shift = np.subtract(out['S1, ridge, west end'][0], out['S1, ridge, east end'][0])
        out |= {f'{k}, ridge, west end': ((np.array(out[f'{k}, ridge, east end'][0])+shift).tolist(), (.6,)*3) for k in ('S3', 'S4')}
    return out, picks


def seen(view, p, at):
    return project(p, np.atleast_2d(at), SIZE[view], CENTRE.get(view, (.5, .5)))


def solve():
    first, picks = points()
    views = list(GUESS)
    rows = [(v, k, at) for v in views for k, at in picks[v].items()]
    kept = [r for r in rows if r[:2] not in CHECK]
    names = sorted({r[1] for r in kept})
    # Points on no map start where the rays of the first cameras meet.
    for k in names:
        if k not in first:
            a, b = np.eye(3)*1e-6, np.array([0, -1700, -40])*1e-6
            for v, _, at in (r for r in kept if r[1] == k):
                p, c = np.array(GUESS[v]), CENTRE.get(v, (.5, .5))
                way = np.array([(at[0]-SIZE[v][0]*c[0])/p[6], (SIZE[v][1]*c[1]-at[1])/p[6], 1])@axes(p)
                m = np.eye(3)-np.outer(way, way)/(way@way)
                a, b = a+m, b+m@p[:3]
            first[k] = (np.linalg.solve(a, b), (1e4,)*3)
    start, free = np.array([first[k][0] for k in names], float), np.array([first[k][1] for k in names], float)
    lead = [views.index(next((g[0] for g in PLACES if v in g), v)) for v in views]
    in_view = {v: [(names.index(k), at) for w, k, at in kept if w == v] for v in views}

    def split(q):
        eyes = q[:7*len(views)].reshape(-1, 7).copy()
        eyes[:, :3] = eyes[lead, :3]
        return dict(zip(views, eyes)), q[7*len(views):].reshape(-1, 3)

    def misses(q):
        eyes, at = split(q)
        out = [((at-start)/free).ravel(), [p[5]/.02 for p in eyes.values()], [(eyes['EN'][6]*STRIP-eyes['EK'][6])/3]]
        for v, marks in in_view.items():
            place = seen(v, eyes[v], at[[i for i, _ in marks]])
            out += [np.array([(u-a)/BLUR.get(names[i], 1), 0 if b is None else (w-b)/BLUR.get(names[i], 1)]) for (u, w), (i, (a, b)) in zip(place, marks)]
        return np.concatenate(out)

    scale = np.r_[np.tile([10, 10, 5, .03, .03, .01, 50], len(views)), np.full(start.size, 3.)]
    found = least_squares(misses, np.r_[np.array([GUESS[v] for v in views]).ravel(), start.ravel()], x_scale=scale, loss='soft_l1', max_nfev=300)
    eyes, at = split(found.x)
    places = {k: first[k][0] for k in first} | dict(zip(names, at))
    return eyes, places, rows, spread(found)[:7*len(views)].reshape(-1, 7), first


def main(write, folder=None):
    eyes, places, rows, dev, first = solve()
    for (v, p), d in zip(eyes.items(), dev):
        d = dev[list(eyes).index(next((g[0] for g in PLACES if v in g), v))][:3].tolist()+d[3:].tolist()
        print(v, 'x y z', p[:3].round(1), '±', np.round(d[:3], 1), 'yaw tilt roll', p[3:6].round(4), '±', np.round(d[3:6], 4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[v][0]/2/p[6]))), 1))
        for title, held in (('fitted', False), ('held back', True)):
            miss = {k: seen(v, p, places[k])[0]-[at[0], at[1] or np.nan] for w, k, at in rows if w == v and ((w, k) in CHECK) == held}
            off = np.array([np.sqrt(np.nansum(e**2)) for e in miss.values()])
            if len(off):
                print(f'   {title}: {len(off)} marks, half within {np.median(off):.1f} px, worst {off.max():.1f}', {k: e.round(1).tolist() for k, e in miss.items() if held or np.sqrt(np.nansum(e**2)) > 2.5})
    for k, at in places.items():
        if k in MAPPED or k in LOOSE or k not in first or first[k][1][0] > 999:
            print(f'{k:36}', np.round(at, 1), 'from the map' if k in MAPPED else '', np.round(np.subtract(at, first[k][0])[:2], 1) if k in MAPPED else '')
    if write:
        stored = {q['letter']: q for q in later_photographs.stored()}
        for v, p in eyes.items():
            picks = {k: (places[k], at) for w, k, at in rows if w == v and at[1] is not None}
            old = stored.get(v, {})
            row = entry(v, p, picks, SIZE[v], SOURCE.get(v) or old['source'], FIRST.get(v) or old['marks'][0]['i'], CENTRE.get(v), **(WORDS.get(v) or {k: old[k] for k in ('title', 'dated', 'library', 'notes')}))
            print(v, row['rms'], 'px at 900 wide')
            stored[v] = row | dict(size=list(SIZE[v]))
            if folder and v in WORDS:
                with Image.open(Path(folder)/f'{v}.jpg') as im:
                    assert im.size == SIZE[v], im.size
                    im = im.convert('RGB')
                    im.save(PUBLIC/f'survey/later/{v}.jpg', quality=90, optimize=True)
                    im.thumbnail((248, 170))
                    im.save(PUBLIC/f'survey/thumb/{v}.jpg', quality=78)
        later_photographs.write(list(stored.values()))
        later_photographs.recaption()
    return eyes, places


if __name__ == '__main__':
    main('--write' in sys.argv, next((a for a in sys.argv[1:] if a != '--write'), None))
