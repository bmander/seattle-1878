"""The cameras of the photographs JS, JT, JU, JV, JW and JX, all solved in one go.

JS looks south from the court house over the snow, JT south from a hillside by Seventh and
Washington, JU west down Jackson Street and JW at the Academy of the Holy Names across Jackson.
JX looks east along King Street from the spur of the coal wharf, with the academy on the horizon.
JV looks east from the tower of the King Street Station in about 1907, after the last year of the
scene, so it is solved to see which houses still stood and is not stored. It is
https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1482.
The academy stands in all six. Its corners come from the Sanborn map of 1893, and so do those of
the houses. Those of JX come from the map of 1888. Each house may slide a little as a whole, and every eave and belt has one height
for all pictures. Feet lie on the ground of the model. Two marks are far off: the top of Mount
Rainier in JS, half hidden by a cloud, and the shore of West Seattle in JU.

    npm run survey &                                    # the ground, on port 3111
    python3 -m seattle.fits.fit_south_of_jackson          # the numbers
    python3 -m seattle.fits.fit_south_of_jackson --write folder   # with JS.jpg to JX.jpg there

docs/research/south-of-jackson.md has the results.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle import later
from seattle.free_camera import entry, project
from seattle.tools import later_photographs
from seattle.tools.photo_desk import ground

SIZE = dict(JS=(1400, 833), JT=(768, 523), JU=(1400, 935), JV=(676, 542), JW=(850, 1392), JX=(1584, 785))
START = dict(JS=(313.7, -833.4, 56.7, -1.69, -.047, .02, 2521), JT=(207.2, -996.2, 11, -1.607, -.005, .08, 1278),
             JU=(354.7, -1334.3, 15.7, -3.419, -.07, .007, 2135), JV=(-290.3, -1067, 9, -.527, -.145, .008, 900), JW=(160.4, -1208.9, -5.2, -1.535, .014, .022, 1769),
             JX=(-736.5, -723.5, -43.8, -.683, -.038, .006, 2437))
# The plat of the town south of Mill Street is turned against the axes.
EAST, NORTH = np.array([.8434, -.5373]), np.array([.5373, .8434])
MIDDLE = np.array([159.8, -1308.2])


def plan(east, north):
    """A point of the academy, metres east and north of its middle."""
    return tuple(MIDDLE+east*EAST+north*NORTH)


# The outline of the sheet of 1893. The tower stands where the sheet of 1888 has it.
ACADEMY = dict(NW=plan(-5.18, 14.08), NE=plan(11.8, 14.27), closet=plan(14.2, 13.89), wing=plan(23.14, 5.07), recess=plan(-5.27, 5.89), pavilion=plan(-7.74, 5.73), tower=plan(-2.8, .45), SW=plan(-4.99, -15.26))
A, T = 'JA0373', 'tower of the academy'
SCHOOL = dict(east=(405.1, -1668.1), west=(361.9, -1679.1))
# The cabin by the track in JX, as the map has it. Its record has since taken its width from JX.
CABIN = dict(north=(-588.8, -845.9), south=(-592.0, -849.0))
# House, corner, level, pixel, and whether the mark is held back.
MARKS = dict(
    JS=[('JA0378', 'NE', 'eave', 951, 667, True), ('JA0378', 'NE', 'eave', None, 667), ('JA0202', 'NW', 'eave', 1172, 695), ('JA0202', 'SW', 'eave', 1196, None), ('JA0202', 'NW', 'foot', 1172, 754),
        (A, 'NW', 'cornice', 1197, 583), (A, 'wing', 'cornice', 1068, 573), (T, 'tower', 'tip', 1213, 447),
        ('JA0193', 'NW', 'eave', 765, 710), ('JA0193', 'NE', 'eave', 668, 705, True), ('JA0193', 'NW', 'foot', 765, 751), ('JA0194', 'NW', 'eave', 983, 726), ('JA0194', 'NE', 'eave', 870, 722),
        ('JA0199', 'NW', 'eave', 610, 648), ('JA0199', 'SW', 'eave', 637, None), ('JA0199', 'NW', 'foot', 610, 697),
        ('JA0576', 'left', 'eave', 673, None), ('JA0576', 'right', 'eave', 752, None), ('JA0576', 'NW', 'eave', None, 541), ('JA0576', 'NW', 'foot', None, 590),
        ('JA0589', 'NW', 'eave', 890, 562), ('JA0589', 'NW', 'foot', 890, 606), ('JA0389', 'left', 'eave', 465, None), ('JA0389', 'NW', 'eave', None, 584), ('JA0418', 'NW', 'eave', 493, 530),
        ('LH0010', 'east', 'eave', 116, 398), ('LH0010', 'west', 'eave', 251, 398)],
    JT=[('JA0378', 'NE', 'eave', 192, 295), ('JA0202', 'NW', 'eave', 370, 324), ('JA0202', 'SW', 'eave', 411, 322), ('JA0202', 'NW', 'foot', 365, 381), ('JA0377', 'NW', 'eave', 278, 304),
        (A, 'NW', 'cornice', 522.7, 295), (A, 'NW', 'foot', 522, 363), (A, 'wing', 'cornice', 434, 288), (T, 'tower', 'tip', 554.6, 188.6),
        ('JA0576', 'NW', 'eave', None, 247), ('JA0576', 'left', 'eave', 138, None), ('JA0576', 'right', 'eave', 207, None), ('JA0589', 'NW', 'eave', None, 286)],
    JU=[(A, 'wing', 'cornice', 328.5, 457), (A, 'wing', 'upper belt', 328, 541), (A, 'wing', 'lower belt', 328.5, 608), (A, 'closet', 'cornice', 469.5, 453), (A, 'closet', 'upper belt', 469.5, 533),
        (A, 'closet', 'lower belt', 469.5, 599), (A, 'NE', 'upper belt', 488, None), (A, 'NW', 'cornice', 558, 439), (A, 'NW', 'upper belt', 558, 512), (T, 'tower', 'tip', 393.5, 155),
        ('XF0008', 'SE', 'eave', 601.5, 524), ('XF0008', 'NE', 'eave', 656.5, 524), ('JA0576', 'NE', 'eave', 110, 466)],
    JV=[(A, 'SW', 'cornice', 330.8, 143), (A, 'NW', 'cornice', 277.5, 143), (A, 'SW', 'foot', 330.8, 171), (T, 'tower', 'tip', 304, 101), ('LH0010', 'west', 'eave', 548, 127), ('LH0010', 'east', 'eave', None, 127),
        ('JA0351', 'left', 'eave', 93.5, None), ('JA0351', 'right', 'eave', 145, None), ('JA0352', 'left', 'eave', 132, None), ('JA0352', 'right', 'eave', 163.5, None), ('JA0171', 'left', 'eave', 32, None),
        ('JA0180', 'NW', 'eave', 96, 205), ('JA0180', 'SW', 'eave', 118, 205), ('JA0180', 'SW', 'foot', 118, 231), ('JA0369', 'left', 'eave', 334, None), ('JA0570', 'left', 'eave', 502.5, None),
        ('JA0570', 'right', 'eave', 527, None), ('JA0568', 'left', 'eave', 500, None), ('JA0568', 'right', 'eave', 529, None), ('JA0822', 'left', 'eave', 605, None), ('JA0822', 'right', 'eave', 621, None),
        ('JA0333', 'left', 'eave', 421, None, True), ('JA0333', 'right', 'eave', 453, None, True)],
    JW=[(A, 'NW', 'cornice', 428, 519), (A, 'NW', 'upper belt', 428, 664), (A, 'NW', 'lower belt', 428, 774), (A, 'NW', 'foot', 428, 852), (A, 'NE', 'cornice', 164, 533), (A, 'NE', 'upper belt', 164, 664),
        (A, 'NE', 'lower belt', 164, 763), (A, 'closet', 'upper belt', 130, 665, True), (A, 'closet', 'lower belt', 130, 762, True), (A, 'recess', 'cornice', 523, 542), (A, 'recess', 'upper belt', 521, 671),
        (A, 'recess', 'lower belt', 518, 771), (A, 'pavilion', 'cornice', 566, 537), (A, 'pavilion', 'upper belt', 564, 672), (A, 'pavilion', 'lower belt', 560, 772), (T, 'tower', 'tip', 585, 85)],
    JX=[(T, 'tower', 'tip', 536.5, 130), ('PS0355', 'NW', 'eave', 106, 355), ('PS0355', 'NW', 'foot', 106, 411), ('PS0355', 'SW', 'eave', 284, 355), ('PS0356', 'SW', 'eave', 377, 345),
        ('PS0356', 'SW', 'foot', 377, 408, True), ('PS0648', 'SW', 'eave', 774.5, 328), ('PS0648', 'SW', 'foot', 774.5, 385), ('PS0647', 'north', 'eave', 805.5, 362), ('PS0647', 'north', 'foot', 805.5, 403),
        ('PS0647', 'south', 'eave', 853, 364, True), ('PS0664', 'NW', 'top', 830, 312), ('PS0664', 'SW', 'top', 905, 312, True), ('PS0672', 'NW', 'top', 956, 329), ('PS0672', 'NW', 'foot', 956, 374),
        ('PS0672', 'SW', 'top', 1015, 329, True), ('PS0672', 'SW', 'foot', 1015, 375, True), ('LW0071', 'left', 'foot', 1339, None), ('LW0071', 'right', 'foot', 1425, None)])
# Metres from the camera across the plat, height (from the camera or from the datum), pixel, trust in pixels.
# The mountain is 4392 m high and 94 km off. The bend of the earth takes 610 m of it away.
FAR = [('JS', 42900*EAST-83500*NORTH, True, 3578, (612, 183), (15, 6)), ('JU', -5200*EAST-450*NORTH, False, -52, (1005, 353), (60, 3))]
TIP = 31.2, 1      # from EX and FG, docs/research/beacon-frames.md
WORDS = {
    'JS': dict(title='First Hill · snow south of Jackson', dated='about 1892', library='Seattle Now & Then, Paul Dorpat', first=-61000, near=14, source='https://pauldorpat.com/2011/12/24/seattle-now-then-the-jackson-street-regrade/',
               notes='Snow on the houses between First Hill and Beacon Hill, taken from the new court house. In front are the hose tower of Engine House No. 3 and four houses in a row on Main Street. The Academy of the Holy Names is at the right with its spire, and the South School at the left. Mount Rainier is behind a cloud.'),
    'JT': dict(title='Washington Street · the academy', dated='about 1886', library='University of Washington Libraries, SEA0383', first=-61050, source='https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/383',
               notes='The Academy of the Holy Names from the slope north of Washington Street, with the foot of Beacon Hill behind it. The four houses in a row stand on Main Street. Forest still covers the hill.'),
    'JU': dict(title='Jackson Street · down to the bay', dated='about 1888', library='Seattle Now & Then, Paul Dorpat', first=-61080, source='https://pauldorpat.com/2011/12/24/seattle-now-then-the-jackson-street-regrade/',
               notes='West down Jackson Street to the wharves, from the slope above Eleventh. The Academy of the Holy Names shows its back, with the galleries in the corner of the wing and the steps on the north side. West Seattle is across the bay.'),
    'JW': dict(title='Jackson Street · Academy of the Holy Names', dated='about 1887', library='Seattle Now & Then, Paul Dorpat', first=-61100, source='https://pauldorpat.com/2011/12/24/seattle-now-then-the-jackson-street-regrade/',
               notes='The Academy of the Holy Names across Jackson Street, from the north. It opened in 1884 and was built of wood. The porch on Seventh is at the right, below the spire.'),
    'JX': dict(title='King Street wharf · the yard and the hill', dated='about 1886', library='Seattle Now & Then, Paul Dorpat', first=-61130, near=2, source='https://pauldorpat.com/2011/10/29/seattle-now-then-go-hing-on-king/',
               notes='East from the spur of the coal wharf. The long shed with skylights is a repair shop with the Brass and Bell Foundry, and the barn beside it belongs to the Standard Oil Company. At the right are the water tower of the sash and door works and the roofs of the furniture factory. The Academy of the Holy Names stands on the hill.')}
PUBLIC = Path(__file__).parents[2]/'public'


class Fit:
    def __init__(self):
        self.photos = list(MARKS)
        self.rows = [(v, *m[:5], len(m) > 5) for v in MARKS for m in MARKS[v]]
        records = {r['id']: r for r in later.everything()}
        self.places = np.array([self.spot(records, v, house, corner) for v, house, corner, *_ in self.rows])
        self.level = np.array(ground(self.places), float)
        self.houses, self.levels = sorted({r[1] for r in self.rows}), sorted({(r[1], r[3]) for r in self.rows})
        self.house = np.array([self.houses.index(r[1]) for r in self.rows])
        self.height = np.array([self.levels.index((r[1], r[3])) for r in self.rows])
        self.seen = np.array([[np.nan if a is None else a for a in r[4:6]] for r in self.rows], float)
        self.held = np.array([r[6] for r in self.rows])
        self.photo = np.array([self.photos.index(r[0]) for r in self.rows])
        guess = [TIP if k[1] == 'tip' else (self.level[self.height == i][0]+(0 if k[1] == 'foot' else 5), 1.2 if k[1] == 'foot' else 30) for i, k in enumerate(self.levels)]
        self.guess, self.free = np.array(guess).T
        self.start = np.array([START[v] for v in self.photos], float)
        self.found = least_squares(self.misses, np.r_[self.start.ravel(), np.zeros(2*len(self.houses)), self.guess], loss='soft_l1', x_scale='jac', max_nfev=500)
        self.eyes, self.moved, self.heights = self.split(self.found.x)
        self.dev = np.sqrt(np.abs(np.diag(np.linalg.pinv(self.found.jac.T@self.found.jac))))

    @staticmethod
    def spot(records, photo, house, corner):
        if house in (A, T):
            return ACADEMY[corner]
        if corner in SCHOOL | CABIN:
            return (SCHOOL | CABIN)[corner]
        rings = later.rings(records[house])
        if corner in ('left', 'right'):
            ring = np.concatenate(rings[:1+len(records[house].get('wings') or [])])-START[photo][:2]
            aim = np.arctan2(*ring.mean(0)[::-1])
            turn = (np.arctan2(ring[:, 1], ring[:, 0])-aim+np.pi) % (2*np.pi)-np.pi
            return ring[np.argmax(turn if corner == 'left' else -turn)]+START[photo][:2]
        return rings[0][np.argmax(rings[0]@(EAST*(1 if 'E' in corner else -1)+NORTH*(1 if 'N' in corner else -1)))]

    def split(self, q):
        n, m = 7*len(self.photos), 2*len(self.houses)
        return q[:n].reshape(-1, 7), q[n:n+m].reshape(-1, 2), q[n+m:]

    def points(self, moved, heights):
        return np.c_[self.places+moved[self.house], heights[self.height]]

    def off(self, eyes, moved, heights):
        at, out = self.points(moved, heights), np.zeros((len(self.rows), 2))
        for i, v in enumerate(self.photos):
            mine = self.photo == i
            out[mine] = project(eyes[i], at[mine], SIZE[v])-self.seen[mine]
        return out

    def distant(self, eyes):
        for v, way, own, z, pixel, trust in FAR:
            p = eyes[self.photos.index(v)]
            yield v, project(p, [*(p[:2]+way), z+own*p[2]], SIZE[v])[0]-pixel, trust

    def misses(self, q):
        eyes, moved, heights = self.split(q)
        off = np.nan_to_num(self.off(eyes, moved, heights))*~self.held[:, None]
        return np.r_[off.ravel()/1.2, moved.ravel()/.8, (heights-self.guess)/self.free, ((eyes-self.start)[:, :3]/[40, 40, 15]).ravel(), eyes[:, 5]/.05, *[d/t for _, d, t in self.distant(eyes)]]


def report(fit):
    off = fit.off(fit.eyes, fit.moved, fit.heights)
    for i, (v, p) in enumerate(zip(fit.photos, fit.eyes)):
        d = fit.dev[7*i:7*i+7]
        print(v, 'x y z', p[:3].round(1), '±', d[:3].round(1), 'yaw tilt roll', p[3:6].round(4), 'focal length', p[6].round(), '±', d[6].round(), 'lens', np.degrees(2*np.arctan(SIZE[v][0]/2/p[6])).round(1))
        for title, held in (('fitted', False), ('held back', True)):
            rows = [k for k in np.flatnonzero(fit.photo == i) if fit.held[k] == held]
            if rows:
                print(f'   {title}: {len(rows)} marks, rms {np.sqrt(np.nanmean(off[rows]**2)):.1f} px', {' '.join(fit.rows[k][1:4]): off[k].round(1).tolist() for k in rows if held or np.nanmax(np.abs(off[k])) > 3})
    print('far off', {v: d.round(1).tolist() for v, d, _ in fit.distant(fit.eyes)})
    print('moved', {k: d.round(1).tolist() for k, d in zip(fit.houses, fit.moved)})
    sure = fit.dev[-len(fit.levels):]
    print('heights', {' '.join(k): f'{z:.1f} ± {d:.1f}' for k, z, d in zip(fit.levels, fit.heights, sure)})


def write(fit, folder=None):
    stored, at = {q['letter']: q for q in later_photographs.stored()}, fit.points(fit.moved, fit.heights)
    for v, p in zip(fit.photos, fit.eyes):
        if v not in WORDS:  # JV, too late for the scene
            continue
        words = dict(WORDS[v])
        first, source = words.pop('first'), words.pop('source')
        picks = {f'{house}, {level}, {corner}'.replace(f'{A}, ', 'Academy, '): (at[k], fit.seen[k]) for k, (w, house, corner, level, *_) in enumerate(fit.rows) if w == v and not np.isnan(fit.seen[k]).any()}
        row = entry(v, p, picks, SIZE[v], source, first, **words)
        print(v, row['rms'], 'px at 900 wide,', len(row['marks']), 'marks')
        stored[v] = row | dict(size=list(SIZE[v]))
        if folder:
            with Image.open(Path(folder)/f'{v}.jpg') as im:
                assert im.size == SIZE[v], im.size
                im = im.convert('RGB')
                im.save(PUBLIC/f'survey/later/{v}.jpg', quality=90, optimize=True)
                im.thumbnail((248, 170))
                im.save(PUBLIC/f'survey/thumb/{v}.jpg', quality=78)
    later_photographs.write(list(stored.values()))
    later_photographs.recaption()


if __name__ == '__main__':
    solved = Fit()
    report(solved)
    if '--write' in sys.argv:
        write(solved, next((a for a in sys.argv[1:] if a != '--write'), None))
