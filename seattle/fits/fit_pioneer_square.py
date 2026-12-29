"""The cameras of photographs in the streets of the brick district, solved against the map of 1893.

    python3 -m seattle.fits.fit_pioneer_square                    prints the cameras, their errors and the marks held back
    python3 -m seattle.fits.fit_pioneer_square --write [FOLDER]   puts them into data/later/photographs.json too,
                                                                  and with KA.jpg and so on in FOLDER their scans
    python3 -m seattle.fits.fit_pioneer_square flat KA FOLDER     draws the fronts of FRONTS flat, 60 pixels to the metre

The photographers of these views stood in the middle of a street with a level camera and raised the lens. So the
verticals are upright on the plate and the lens points below its middle. Two kinds of marks tell the camera.
A corner of a building on the map gives a column of the plate. A cornice or a row of window heads gives points of one
height on one wall, and the height is free. FOOT is the one height that is given: the walk or the street at a wall.

The marks in CHECK never enter the fit. See docs/research/pioneer-square.md.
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

HESTER = 'https://digitalcollections.lib.washington.edu/digital/collection/hester/id/'
CURTIS = 'https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/'

# wall: the record and the two of its corners between which the wall runs, as `corners` counts them. A place on the map
# that is no corner of a record stands as x and y.
VIEWS = dict(
    KA=dict(
        size=(5000, 4052), start=(-460, -748, -46, 1., 0, 0, 5000), first=-11001, source=CURTIS+'2042', foot=-49.75,
        words=dict(title='First Avenue South from Main Street', dated='1902', library='University of Washington Libraries, Asahel Curtis',
                   notes='The street of 1889 and 1890, with the Squire-Latimer Building at the right, the Terry Block beyond Washington Street and the Pioneer Building at the end. The street has its new paving of brick.'),
        corners=[
            ('Terry Block, southwest corner', 'PS0146', 1, 2890), ('Terry Block, northwest corner', 'PS0146', 0, 2715),
            ('204 First Avenue South, northwest corner', 'PS0174', 0, 3230), ('204 First Avenue South, southwest corner', 'PS0174', 1, 3385),
            ('Squire-Latimer Building, northwest corner', 'LP0020', 0, 3596), ('Marshall Building, northeast corner', 'PS0149', 1, 1352),
            ('Skagit Building, northeast corner', 'PS0154', 1, 1197), ('209 First Avenue South, northeast corner', 'PS0163', 1, 1090),
            ('209 First Avenue South, southeast corner', 'PS0163', 0, 948), ('The Weaver, southeast corner', 'PS0165', 0, 738),
            ('Maynard Building, southeast corner', 'LP0010', 0, 1445)],
        levels=[
            ('204 First Avenue South, heads of the third floor', 'PS0174', 0, 1, [(3240, 1793), (3385, 1700)]),
            ('204 First Avenue South, sills of the third floor', 'PS0174', 0, 1, [(3240, 2080), (3385, 2013)]),
            ('Terry Block, cornice', 'PS0146', 0, 1, [(2720, 1882), (2880, 1752)]),
            ('Terry Block, heads of the second floor', 'PS0146', 0, 1, [(2718, 2208), (2882, 2115)]),
            ('Squire-Latimer Building, course', 'LP0020', 0, 1, [(3840, 1375), (3990, 1285), (4050, 1250), (4270, 1095)]),
            ('foot', 'LP0020', 0, 1, [(4707, 3166)]),
            ('The Weaver, cornice of the shop', 'PS0165', 0, 1, [(740, 2312), (945, 2368)]),
            ('209 First Avenue South, heads of the third floor', 'PS0163', 0, 1, [(963, 1573), (1027, 1651)]),
            ('209 First Avenue South, heads of the second floor', 'PS0163', 0, 1, [(962, 2050), (1027, 2094)])]),
    KB=dict(
        size=(3959, 3504), start=(-450, -734, -48.2, 3.28, 0, 0, 5200), first=-11101, read=-39.3, eye=(-48.2, .3), centre=(.5, .831), rise=.01, source=CURTIS+'2094',
        words=dict(title='The Winehill Block at First Avenue South and Main Street', dated='1901', library='University of Washington Libraries, Asahel Curtis',
                   notes='The hotel of 1889 on the southwest corner, with the name of Vaughan on the bay of its cut corner. A front of white brick stands beside it on First Avenue South.'),
        corners=[
            ('Winehill Block, southeast corner', 'PS0389', 3, 730), ('Winehill Block, cut corner, south edge', 'PS0389', 4, 1640),
            ('Winehill Block, cut corner, west edge', 'PS0389', 0, 1986), ('Winehill Block, northwest corner', 'PS0389', 1, 3865)],
        levels=[
            ('Winehill Block, sills of the third floor on First Avenue South', 'PS0389', 3, 4, [(805, 1890), (895, 1868), (1090, 1828), (1200, 1807), (1445, 1760), (1565, 1733)]),
            ('Winehill Block, sills of the third floor on Main Street', 'PS0389', 0, 1, [(2055, 1757), (2215, 1788), (2975, 2003), (3120, 2037), (3605, 2165), (3830, 2222)])]),
    KC=dict(
        size=(722, 540), start=(-128, -515, -28, .75, 0, 0, 600), first=-11201, read=-20, about=-20, tilt=.03, roll=.03, foot=-30.6, centre=(.5, .8), source=HESTER+'100',
        words=dict(title='The Seattle Theatre and the Rainier Club, Third Avenue and Cherry Street', dated='1893 to 1903', library='University of Washington Libraries, Wilhelm Hester',
                   notes='The front building with the rooms of the club on Third Avenue, the door of the theatre at the corner, and the hall with the stage behind it up Cherry Street.'),
        corners=[
            ('Seattle Theatre, southwest corner', 'FH0232', 1, 454), ('Seattle Theatre, southeast corner', 'FH0233', 1, 643),
            ('Rainier Club, northwest corner', 'FH0232', 0, 75), ('Seattle Theatre, west wall of the hall', 'FH0233', 0, 547)],
        levels=[
            ('Rainier Club, line under the cornice', 'FH0232', 0, 1, [(112, 292), (220, 264), (310, 240), (420, 206), (453, 195)]),
            ('Rainier Club, course over the first floor', 'FH0232', 0, 1, [(100, 393.7), (207, 383.7), (285, 371), (420, 356), (453, 349.5)]),
            ('Rainier Club, rough stone of the first floor', 'FH0232', 0, 1, [(130, 441), (267, 437.5)]),
            ('Seattle Theatre, line under the cornice on Cherry Street', 'FH0232', 1, 2, [(455, 195), (532, 256)]),
            ('Seattle Theatre, course on Cherry Street', 'FH0232', 1, 2, [(455, 349.5), (495, 364), (544, 384)]),
            ('Seattle Theatre, course of the hall', 'FH0233', 0, 1, [(545, 340), (642, 391)]),
            ('Seattle Theatre, eaves of the hall', 'FH0233', 0, 1, [(547, 122), (643, 242)]),
            ('foot', 'FH0232', 0, 1, [(440, 487)])]),
    KD=dict(
        size=(2400, 1713), start=(-203, -690, -42, 3.14, 0, 0, 1900), first=-11301, read=-38, about=-38, tilt=.03, roll=.02, eye=(-39.1, .3), foot=-44.9, centre=(.5, .6), source='https://pauldorpat.com/2026/02/05/seattle-now-then-the-metropole-building-1900/',
        words=dict(title='The H. K. Owens Building, Second Avenue South and Yesler Way', dated='About 1900', library='Collection of Paul Dorpat',
                   notes='The stone front on Second Avenue South with the drug store of G. O. Guy at the corner. The Seattle National Bank Building stands behind it on Yesler Way.'),
        corners=[
            ('Owens Building, south corner', 'PS0263', 0, 240), ('Owens Building, corner of Yesler Way', 'PS0263', 1, 2143), ('Owens Building, corner at the alley', 'PS0263', 2, 2255),
            ('Seattle National Bank, corner at the alley', 'PS0236', 0, 2315), ('Seattle National Bank, back corner', 'PS0236', 4, 979)],
        levels=[
            ('Owens Building, line under the cornice', 'PS0263', 0, 1, [(245, 641), (800, 626.7), (1250, 608), (1700, 592), (2120, 580)]),
            ('Owens Building, sills of the third floor', 'PS0263', 0, 1, [(245, 838), (800, 829), (1250, 817), (1700, 802), (2120, 793)]),
            ('Owens Building, course over the shops', 'PS0263', 0, 1, [(695, 1046), (1010, 1040), (1550, 1033), (2135, 1025)]),
            ('foot', 'PS0263', 0, 1, [(1925, 1373)])]),
    KE=dict(
        size=(4439, 3510), start=(-330, -628, -46.5, -.5, 0, 0, 4400), first=-11401, read=-35, about=-35, tilt=.03, roll=.02, foot=-48.25, centre=(.5, .6), source='https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3120',
        words=dict(title='Seattle National Bank Building, Occidental Avenue and Yesler Way', dated='1897 to 1900', library='University of Washington Libraries, Anders Wilse',
                   notes='Both fronts of the bank with the door at the round corner. To the right the Queen City Hotel on Occidental Avenue, to the left the sign of G. O. Guy on the Owens Building.'),
        corners=[
            ('Seattle National Bank, corner at the alley', 'LP0009', 0, 1590), ('Seattle National Bank, corner on Occidental Avenue', 'LP0009', 2, 3819),
            ('Seattle National Bank, the round corner on Yesler Way', (-271.72, -656.96), 0, 2100), ('Seattle National Bank, the round corner on Occidental Avenue', (-276.03, -658.04), 0, 2408),
            ('Queen City Hotel, south corner', 'PS0283', 1, 4231)],
        levels=[
            ('Seattle National Bank, course over the great arches', 'LP0009', 1, 2, [(2412, 1680), (2898, 1764), (3197, 1811), (3487, 1862), (3802, 1907)]),
            ('Seattle National Bank, course over the small arches', 'LP0009', 1, 2, [(2412, 1370), (2898, 1483), (3197, 1549), (3487, 1614), (3817, 1694)]),
            ('Seattle National Bank, course under the attic', 'LP0009', 1, 2, [(2412, 781), (2898, 940), (3197, 1041), (3487, 1145), (3833, 1276)]),
            ('Seattle National Bank, course over the great arches on Yesler Way', 'LP0009', 0, 1, [(1592, 1998), (1846, 1861)]),
            ('Seattle National Bank, course over the small arches on Yesler Way', 'LP0009', 0, 1, [(1631, 1792), (1846, 1611), (1992, 1492)]),
            ('foot', 'LP0009', 1, 2, [(2500, 2540)])]),
    KF=dict(
        size=(2000, 1350), start=(-258, -769, -43, .0, 0, 0, 1800), first=-11501, read=-37, about=-37, tilt=.05, roll=.03, foot=-47.5, centre=(.5, .5), source='https://pauldorpat.com/2017/02/11/seattle-now-then-seattles-first-chinatown/',
        words=dict(title='Phoenix Hotel and Chin Gee Hee Building, South Second and Washington Streets', dated='about 1900', library='Museum of History and Industry, by way of pauldorpat.com',
                   notes='From an upper window across the crossing. The Phoenix Hotel at the corner, the Chin Gee Hee Building behind it on Washington Street, part of the C. C. H. Block at the left and the Catholic church at the right.'),
        corners=[
            ('Phoenix Hotel, north corner', 'PS0501', 0, 158), ('Phoenix Hotel, corner on Washington Street', 'PS0501', 1, 1035), ('Phoenix Hotel, east corner', 'PS0501', 2, 1443), ('Chin Gee Hee Building, west corner', 'PS0509', 0, 1463),
            ('Chin Gee Hee Building, east corner', 'PS0509', 1, 1636)],
        levels=[
            ('Phoenix Hotel, course over the second floor', 'PS0501', 0, 1, [(200, 500), (300, 499), (400, 496), (900, 479), (960, 478)]),
            ('Phoenix Hotel, course over the second floor on Washington Street', 'PS0501', 1, 2, [(1060, 485), (1140, 495), (1200, 503)]),
            ('Phoenix Hotel, under the corbels', 'PS0501', 0, 1, [(200, 283), (300, 277), (400, 266), (920, 222), (1000, 216)]),
            ('Phoenix Hotel, under the corbels on Washington Street', 'PS0501', 1, 2, [(1080, 232), (1160, 256), (1210, 276)]),
            ('foot', 'PS0501', 0, 1, [(1000, 1088)])]),
    KG=dict(
        size=(1200, 922), start=(-223, -692, -43.5, -1.65, 0, 0, 1000), first=-11601, read=-38, about=-38, tilt=.05, roll=.03, eye=(-41.25, .3), centre=(.5, .5), source='https://pauldorpat.com/2017/02/11/seattle-now-then-seattles-first-chinatown/',
        words=dict(title='South Second Street from Yesler Way', dated='about 1903', library='pauldorpat.com',
                   notes='South from the small park on Yesler Way. At the left the St. James Hotel and the Phoenix Hotel, at the right the winery at 112 and the Metropole, with a car to South Park.'),
        corners=[
            ('St. James Hotel, north corner', 'PS0477', 0, 189), ('St. James Hotel, south corner', 'PS0477', 1, 299), ('Phoenix Hotel, corner on Washington Street', 'PS0501', 1, 372),
            ('109 Second Avenue South, south corner', 'PS0287', 3, 1120), ('112 Second Avenue South, south corner', 'PS0292', 3, 936)],
        levels=[
            ('St. James Hotel, course under the fourth floor', 'PS0477', 0, 1, [(200, 316), (240, 339), (290, 368)]),
            ('St. James Hotel, course under the third floor', 'PS0477', 0, 1, [(195, 427), (225, 438), (275, 455), (292, 462)]),
            ('Phoenix Hotel, course over the second floor', 'PS0501', 0, 1, [(305, 516), (325, 520), (350, 524), (366, 527)]),
            ('Phoenix Hotel, edge of the cornice', 'PS0501', 0, 1, [(304, 404), (328, 419), (350, 430)]),
            ('112 Second Avenue South, foot of the parapet', 'PS0292', 0, 3, [(940, 338), (1000, 325), (1095, 304)]),
            ('112 Second Avenue South, over the shop', 'PS0292', 0, 3, [(950, 562), (1090, 555)])]),
)
CHECK = {('KA', 'Skagit Building, northeast corner'), ('KA', '204 First Avenue South, southwest corner'), ('KA', 'The Weaver, southeast corner'),
         ('KA', 'Terry Block, heads of the second floor'), ('KA', '209 First Avenue South, heads of the second floor'),
         ('KB', 'Winehill Block, cut corner, west edge'), ('KC', 'Seattle Theatre, west wall of the hall'),
         ('KD', 'Seattle National Bank, corner at the alley'), ('KD', 'Seattle National Bank, back corner'),
         ('KE', 'Queen City Hotel, south corner'), ('KE', 'Seattle National Bank, course over the small arches on Yesler Way'),
         ('KF', 'Chin Gee Hee Building, east corner'), ('KF', 'Chin Gee Hee Building, west corner'), ('KF', 'Phoenix Hotel, under the corbels on Washington Street'),
         ('KG', 'Phoenix Hotel, corner on Washington Street')}
# name: photograph, record, first and last corner, lowest and highest height
FRONTS = {
    'terry-west': ('KA', 'PS0146', 0, 1, -51, -26), 'terry-south': ('KA', 'PS0146', 1, 2, -51, -26), 'kenyon': ('KA', 'PS0174', 0, 1, -51, -32),
    'waco': ('KA', 'PS0176', 0, 1, -51, -31), 'weaver': ('KA', 'PS0165', 0, 1, -51, -31), '209': ('KA', 'PS0163', 0, 1, -51, -31),
    'skagit': ('KA', 'PS0154', 0, 1, -51, -31), 'marshall': ('KA', 'PS0149', 0, 1, -51, -36),
    'owens-second': ('KD', 'PS0263', 0, 1, -46, -29), 'owens-yesler': ('KD', 'PS0263', 1, 2, -46, -29),
    'winehill-first': ('KB', 'PS0389', 3, 4, -51, -31), 'winehill-main': ('KB', 'PS0389', 0, 1, -51, -31), 'winehill-cut': ('KB', 'PS0389', 4, 0, -51, -27),
}
# How far the lens may be turned from the level (radians) and moved off the middle of the plate (shares), pixels of a mark, metres of a foot.
TILT, ROLL, SIDEWAYS, SURE, FOOT = .003, .01, 1e-6, 4, .05


def records():
    return {r['id']: r for f in (DATA/'later/records').glob('*.json') for r in json.loads(f.read_text())}


def corners(q):
    """The corners of a record from the left of its front on, as the street sees it, or those of its outline."""
    if 'outline' in q:
        return np.array(q['outline'], float).reshape(-1, 2)
    t = np.radians(q['turn'])
    u, v = np.array([np.cos(t), np.sin(t)]), np.array([-np.sin(t), np.cos(t)])
    w, d = np.array(q['size'])/2
    return np.array([-u*w-v*d, u*w-v*d, u*w+v*d, -u*w+v*d])+q['at']


class Camera:
    """One street camera: x, y, z, yaw, tilt, roll, focal length, the place of the lens on the plate and the free heights."""

    def __init__(self, letter, known, held=True):
        self.letter, self.q = letter, VIEWS[letter]
        self.size = self.q['size']
        self.corners = [(n, np.array(i, float) if isinstance(i, tuple) else corners(known[i])[k], u) for n, i, k, u in self.q['corners']]
        self.levels = [(n, corners(known[i])[a], corners(known[i])[b], seen) for n, i, a, b, seen in self.q['levels']]
        self.held = held
        start = np.r_[self.q['start'], self.q.get('centre', (.5, .6)), [self.q['foot'] if n == 'foot' else self.q.get('about', -42) for n, *_ in self.levels]]
        scale = np.r_[5, 5, 2, .05, .01, .01, 500, .01, .05, np.full(len(self.levels), 5)]
        self.found = least_squares(self.misses, start, x_scale=scale, loss='soft_l1', max_nfev=400)
        self.p, self.centre, self.z = self.found.x[:7], tuple(self.found.x[7:9].tolist()), self.found.x[9:]
        self.dev = spread(self.found)
        # A level that was held back gets its height from its own marks, so only its run is tested.
        for i, (n, *_) in enumerate(self.levels):
            if (letter, n) in CHECK and held:
                self.z[i] = least_squares(lambda z: [a[1] for a in self.level(self.found.x, i, z[0])], [self.q.get('about', -42.)]).x[0]

    def level(self, x, i, z=None):
        """Points of a line on a wall where the plate has them sideways, and how far they lie off its row."""
        _, a, b, seen = self.levels[i]
        p, centre, z = x[:7], x[7:9], x[9+i] if z is None else z
        turn, d, out = axes(p), b-a, []
        for u, v in seen:
            # What lies in one column of the plate is a plane through the lens.
            side = turn[0]-(u-self.size[0]*centre[0])/p[6]*turn[2]
            t = -side@[*(a-p[:2]), z-p[2]]/(side[:2]@d)
            at = np.array([*(a+t*d), z])
            out.append((at, (project(p, at, self.size, centre)[0]-[u, v])[1]))
        return [o[0] for o in out] if z is None else [(0, o[1], o[0]) for o in out]

    def column(self, x, at, u):
        return float(project(x[:7], [*at, self.q.get('read', x[2])], self.size, x[7:9])[0, 0]-u)

    def misses(self, x):
        use = lambda n: not self.held or (self.letter, n) not in CHECK
        out = [self.column(x, at, u) for n, at, u in self.corners if use(n)]
        out += [m[1] for i, (n, *_) in enumerate(self.levels) if use(n) for m in self.level(x, i, x[9+i])]
        rest = [(x[7]-.5)/SIDEWAYS, (x[8]-self.q.get('centre', (0, .6))[1])/self.q.get('rise', .2), x[4]/self.q.get('tilt', TILT), x[5]/self.q.get('roll', ROLL)]
        rest += [(x[9+i]-self.q['foot'])/FOOT for i, (n, *_) in enumerate(self.levels) if n == 'foot']
        rest += [(x[9+i]+42)/50 for i in range(len(self.levels))]
        if 'eye' in self.q:
            rest.append((x[2]-self.q['eye'][0])/self.q['eye'][1])
        return np.r_[np.array(out)/SURE, rest]

    def report(self):
        p, s = self.p, 900/self.size[0]
        print(self.letter, 'x y z', p[:3].round(2), '±', self.dev[:3].round(2), 'yaw tilt roll', p[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(self.size[0]/2/p[6]))), 2), 'at', np.round(self.centre, 4))
        for title, held in (('fitted', False), ('held back', True)):
            miss = {n: [self.column(self.found.x, at, u)] for n, at, u in self.corners if ((self.letter, n) in CHECK) == held}
            miss |= {f'{n} {self.z[i]:.2f}': [m[1] for m in self.level(self.found.x, i, self.z[i])] for i, (n, *_) in enumerate(self.levels) if ((self.letter, n) in CHECK) == held}
            every = np.abs([e for m in miss.values() for e in m])
            if len(every):
                print(f'   {title}: half within {np.median(every):.1f} px of the scan, worst {every.max():.1f}, that is {every.max()*s:.1f} px at 900 wide')
                for n, m in miss.items():
                    print('      ', n, np.round(m, 1).tolist())

    def picks(self):
        """Marks for the photograph. Only the column of a corner was read, so its mark has a height of our choice."""
        out = {}
        for n, at, u in self.corners:
            spot = np.array([*at, self.q.get('read', self.p[2])])
            out[n] = (spot, (u, project(self.p, spot, self.size, self.centre)[0, 1]))
        for i, (n, _, _, seen) in enumerate(self.levels):
            for k, (m, at) in enumerate(zip(self.level(self.found.x, i, self.z[i]), seen)):
                out['walk at the wall' if n == 'foot' else f'{n}, mark {k+1}'] = (m[2], at)
        return out


def flat(scan, cam, a, b, low, high, scale=60):
    """A wall as an elevation: a stretch of the photograph drawn square."""
    ends = np.array([[*a, high], [*b, high], [*b, low], [*a, low]])
    px = project(cam.p, ends, scan.size, cam.centre)
    w, h = round(float(np.hypot(*(b-a)))*scale), round((high-low)*scale)
    rows, right = [], []
    for (x, y), (u, v) in zip([(0, 0), (w, 0), (w, h), (0, h)], px):
        rows += [[x, y, 1, 0, 0, 0, -u*x, -u*y], [0, 0, 0, x, y, 1, -v*x, -v*y]]
        right += [u, v]
    return scan.transform((w, h), Image.Transform.PERSPECTIVE, np.linalg.solve(rows, right).tolist(), Image.Resampling.BICUBIC)


def write(cams, folder=None):
    stored = {q['letter']: q for q in later_photographs.stored()}
    for v, cam in cams.items():
        row = entry(v, cam.p, cam.picks(), cam.size, cam.q['source'], cam.q['first'], cam.centre, **cam.q['words'])
        print(v, row['rms'], 'px at 900 wide,', len(row['marks']), 'marks')
        stored[v] = row | dict(size=list(cam.size))
        if folder:
            with Image.open(Path(folder)/f'{v}.jpg') as im:
                assert im.size == cam.size, im.size
                im = im.convert('RGB')
                im.thumbnail((1800, 1800))
                im.save(PUBLIC/f'survey/later/{v}.jpg', quality=90, optimize=True)
                im.thumbnail((248, 170))
                im.save(PUBLIC/f'survey/thumb/{v}.jpg', quality=78)
    later_photographs.write(list(stored.values()))
    later_photographs.recaption()


if __name__ == '__main__':
    known = records()
    if sys.argv[1:2] == ['flat']:
        letter, folder = sys.argv[2], Path(sys.argv[3])
        cam = Camera(letter, known)
        with Image.open(folder/f'{letter}.jpg') as im:
            scan = im.convert('RGB')
        for name, (v, i, a, b, low, high) in FRONTS.items():
            if v == letter:
                q = corners(known[i])
                flat(scan, cam, q[a], q[b], low, high).save(folder/f'flat-{name}.jpg', quality=92)
    else:
        cams = {v: Camera(v, known) for v in VIEWS}
        for cam in cams.values():
            cam.report()
        if '--write' in sys.argv:
            write(cams, next((a for a in sys.argv[1:] if a != '--write'), None))
