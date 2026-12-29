"""The cameras that saw the court house of 1882 as City Hall, and the sizes of the building.

    python3 -m seattle.fits.fit_city_hall                  prints cameras, sizes and misses, 10 s
    python3 -m seattle.fits.fit_city_hall --write          the same, and brings the cameras of the walk up to date
    python3 -m seattle.fits.fit_city_hall --write FOLDER   the same, with the scans in FOLDER, named EO.jpg to ET.jpg

Six photographs are solved together. EO is of 1882, EP of about 1895, EQ of 4 July 1899, ER of 1900,
ES of about 1900, and ET of about 1902. The maps of 1888 and 1893 give the width, the depth and the place,
each with an error of its own. Heights are free. The tower of the new court house in EP and EQ and the
Yesler mansion in ER, all measured elsewhere, tie the hall to the town. ET is tied to First Hill, 400 to
650 m away. The hall alone leaves its lens open by 8 degrees.

The frame of the building: u along the front from its north corner, v into the building from the
wall of the front, z up from the board that runs round the hall at its main floor. Lenses may
have been raised or lowered, so the middle of the plate is free up and down.
See docs/research/city-hall.md.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, ray, spread, tied
from seattle.paths import PUBLIC
from seattle.tools import later_photographs

SIZES = dict(EO=(768, 481), EP=(1200, 757), EQ=(1280, 862), ER=(1200, 837), ES=(1300, 847), ET=(700, 539))
# Metres, and how far each may lie from the first guess.
GUESS = dict(
    north=(-703.6, .8), front=(-113, .8), turn=(-1.7, .5), floor=(-31, 2),
    wide=(12.9, .3), deep=(30.4, .5), deep82=(20.5, .6), over=(.85, .4), eave=(8.6, 1.5),
    tower=(4.4, .8), tower_wide=(2.9, .5), tower_out=(1.8, .6), tower_over=(.75, .4), tower_eave=(12, 2), tower_back=(2.9, .8),
    porch=(3.3, 1), porch_wide=(4.6, 1), porch_out=(3.6, 1), porch_over=(.4, .3), porch_roof=(4, 1), porch_rail=(.95, .3),
    passage=(20, 1.5), cornice=(4.7, 1), stable=(27.9, .7), stable_front=(0, .3), old_cornice=(1, 1.5),
    lunette=(22.5, 2), lunette_foot=(-1, 1), new_lunette=(22.5, 2), new_lunette_foot=(-1, 1),
    gallery=(19.5, 2), gallery_old=(16.5, 2), gallery_out=(1.4, .6),
    box=(17.5, 2), box_top=(8, 1.5), box_south=(21, 2), box_back=(15.8, 1.5))
# First guess of each camera: place, yaw, focal length, and the middle of the plate from above.
START = dict(
    EO=(-131, -692, -34, -.6, 700, .5), EP=(-290, -655, -22, -.35, 1300, .5), EQ=(-195, -742, -39, .2, 1250, .5),
    ER=(-146, -709, -28, .15, 1000, .5), ES=(-138, -690, -35, -.62, 1050, .5), ET=(-154, -770, -19, .7, 930, .5))


def on_front(u, z, v=0.):
    return lambda s: (u(s) if callable(u) else s[u], v(s) if callable(v) else v, z(s) if callable(z) else s[z] if isinstance(z, str) else z)


LEFT, RIGHT = (lambda s: 0), 'wide'
EAVE = dict(
    left=on_front(lambda s: -s['over'], 'eave', lambda s: -s['over']), right=on_front(lambda s: s['wide']+s['over'], 'eave', lambda s: -s['over']),
    back=on_front(lambda s: -s['over'], 'eave', lambda s: s['deep']+s['over']), back82=on_front(lambda s: -s['over'], 'eave', lambda s: s['deep82']+s['over']))


def tower(side, back=False, top=True):
    """A corner of the tower: of its eave, or the upright edge below it."""
    def at(s, z=0):
        o = s['tower_over'] if top else 0
        u = s['tower']-o if side == 'left' else s['tower']+s['tower_wide']+o
        v = -s['tower_out']+s['tower_back']+o if back else -s['tower_out']-o
        return u, v, s['tower_eave'] if top else z
    return at


def porch(side, z, over=True):
    def at(s):
        o = s['porch_over'] if over else 0
        return (s['porch']-o if side == 'left' else s['porch']+s['porch_wide']+o), -s['porch_out']-o, s[z] if isinstance(z, str) else z
    return at


SPOT = lambda u, z, v='stable_front': on_front(u, z, lambda s: s[v] if isinstance(v, str) else v)
# Photograph, name, place on the building, pixels across and down, and pixels that count as one.
PICKS = [
    ('EO', 'eave, north west', EAVE['left'], 235, 88, 2), ('EO', 'eave, north east', EAVE['back82'], 137, 262, 3), ('EO', 'eave, south west', EAVE['right'], 648, 165, 2),
    ('EO', 'eave of the tower, south west', tower('right'), 552, 38, 2), ('EO', 'eave of the tower, back', tower('left', True), 360, 70, 3),
    ('EP', 'eave, north west', EAVE['left'], 240, 367, 2), ('EP', 'eave, south west', EAVE['right'], 392.5, 367, 2),
    ('EP', 'eave of the tower, north west', tower('left'), 296, 337, 2), ('EP', 'eave of the tower, south west', tower('right'), 342.5, 338, 2),
    ('EP', 'main floor, north', on_front(LEFT, 0), 251.5, 466.7, 2), ('EP', 'main floor, south', on_front(RIGHT, 0), 381, 466, 2),
    ('EP', 'roof of the porch, north', porch('left', 'porch_roof'), 287.5, 423, 2.5), ('EP', 'roof of the porch, south', porch('right', 'porch_roof'), 347, 424, 2.5),
    ('EP', 'cornice of the passage, south', SPOT('passage', 'cornice'), 457, 421, 2), ('EP', 'cornice of the stable, south', SPOT('stable', 'old_cornice'), 538.7, 453, 2),
    ('EP', 'lunette', SPOT('lunette', 'lunette_foot'), 481, 468.7, 2),
    ('EQ', 'eave, south west', EAVE['right'], 437, 134, 2.5), ('EQ', 'eave of the tower, north west', tower('left'), 145, 29, 2.5), ('EQ', 'eave of the tower, south west', tower('right'), 290, 36, 2.5),
    ('EQ', 'cornice of the passage, south', SPOT('passage', 'cornice'), 655, 296, 3), ('EQ', 'cornice of the stable, south', SPOT('stable', 'old_cornice'), 899, 391, 4),
    ('EQ', 'lunette', SPOT('lunette', 'lunette_foot'), 721, 444, 2), ('EQ', 'gallery, south', lambda s: (s['gallery_old'], -s['gallery_out'], 0), 553.5, 432, 4),
    ('ER', 'eave, north west', EAVE['left'], 616, 214, 2), ('ER', 'eave, south west', EAVE['right'], 1032, 146, 2),
    ('ER', 'eave of the tower, north west', tower('left'), 702.5, 84, 2), ('ER', 'eave of the tower, south west', tower('right'), 836, 54, 2), ('ER', 'eave of the tower, south east', tower('right', True), 932, 91, 2),
    ('ER', 'roof of the porch, north', porch('left', 'porch_roof'), 666, 374, 3), ('ER', 'roof of the porch, south', porch('right', 'porch_roof'), 824.8, 365, 3),
    ('ER', 'rail of the porch, north', porch('left', 'porch_rail', False), 685, 511, 3), ('ER', 'rail of the porch, south', porch('right', 'porch_rail', False), 822, 510, 3),
    ('ER', 'main floor, south', lambda s: (s['wide'], -s['gallery_out'], 0), 1013, 543, 6),
    ('ES', 'eave, north west', EAVE['left'], 520, 124, 2), ('ES', 'eave, north east', EAVE['back'], 129.5, 400, 2.5), ('ES', 'eave, south west', EAVE['right'], 931.7, 238.5, 2),
    ('ES', 'eave of the tower, near corner', tower('left'), 720, 37, 2), ('ES', 'eave of the tower, south west', tower('right'), 849.3, 87.5, 2), ('ES', 'eave of the tower, back', tower('left', True), 615, 102, 2),
    ('ES', 'main floor, north west', on_front(LEFT, 0), 539, 537.5, 2), ('ES', 'main floor, north east', on_front(LEFT, 0, lambda s: s['deep']), 150, 614, 3),
    ('ES', 'rail of the porch, north', porch('left', 'porch_rail', False), 747.5, 502.5, 3), ('ES', 'rail of the porch, south', porch('right', 'porch_rail', False), 875.5, 512, 3),
    ('ES', 'roof of the porch, north', porch('left', 'porch_roof'), 742, 372, 4), ('ES', 'roof of the porch, south', porch('right', 'porch_roof'), 888, 399, 4),
    ('ES', 'cornice, north', SPOT('wide', 'cornice'), 897, 411, 2.5), ('ES', 'cornice, south', SPOT('stable', 'cornice'), 1194.5, 456, 2.5),
    ('ES', 'gallery, south', lambda s: (s['gallery'], -s['gallery_out'], 0), 1104, 568, 4), ('ES', 'lunette', SPOT('new_lunette', 'new_lunette_foot'), 1099, 586, 5),
    ('ET', 'eave of the tower, south east', tower('right', True), 131, 221, 2), ('ET', 'eave, south west', EAVE['right'], 142, 259, 3),
    ('ET', 'box over the passage', SPOT('box', 'box_top'), 184, 268, 2.5), ('ET', 'box over the stable, north', SPOT('box_south', 'box_top'), 217, 268, 2.5),
    ('ET', 'box over the stable, south', SPOT('stable', 'box_top'), 288, 273, 2.5), ('ET', 'box over the stable, back', lambda s: (s['stable'], s['stable_front']+s['box_back'], s['box_top']), 442, 262, 3),
    ('ET', 'cornice, south', SPOT('stable', 'cornice'), 288, 350, 3), ('ET', 'lunette', SPOT('new_lunette', 'new_lunette_foot'), 230, 418, 3), ('ET', 'gallery, south', lambda s: (s['gallery'], -s['gallery_out'], 0), 204, 414, 4)]
# Upright edges: photograph, name, u, v, heights of the edge, and pixels on it.
EDGES = [
    ('EO', 'north corner', LEFT, 0, (0, 8), [(247, 125), (245, 430)]), ('EO', 'south corner', RIGHT, 0, (0, 8), [(612, 187), (617, 440)]), ('EO', 'back', LEFT, 'deep82', (0, 8), [(150, 270), (147, 440)]),
    ('EO', 'tower', 'tower', '-tower_out', (4, 11), [(427, 60), (424, 285)]), ('EO', 'tower, south', '+tower', '-tower_out', (4, 11), [(517, 70), (514, 295)]),
    ('EP', 'north corner', LEFT, 0, (0, 8), [(251.3, 385)]), ('EP', 'south corner', RIGHT, 0, (0, 8), [(381.2, 385)]), ('EP', 'tower', 'tower', '-tower_out', (4, 11), [(302.5, 400)]), ('EP', 'tower, south', '+tower', '-tower_out', (4, 11), [(333.7, 400)]),
    ('EQ', 'south corner', RIGHT, 0, (0, 8), [(416, 240)]), ('EQ', 'tower', 'tower', '-tower_out', (4, 11), [(168.5, 90)]), ('EQ', 'tower, south', '+tower', '-tower_out', (4, 11), [(270, 90)]),
    ('ER', 'north corner', LEFT, 0, (0, 8), [(651, 240), (650, 520)]), ('ER', 'south corner', RIGHT, 0, (0, 8), [(1022, 195), (1019.5, 330)]), ('ER', 'tower', 'tower', '-tower_out', (4, 11), [(743.5, 110), (743.5, 350)]), ('ER', 'tower, south', '+tower', '-tower_out', (4, 11), [(832, 105), (829.5, 360)]),
    ('ES', 'north corner', LEFT, 0, (0, 8), [(535, 185), (537.5, 440)]), ('ES', 'south corner', RIGHT, 0, (0, 8), [(896, 262), (895.5, 400)]), ('ES', 'back', LEFT, 'deep', (0, 8), [(149, 430), (149.5, 590)]), ('ES', 'tower', 'tower', '-tower_out', (4, 11), [(727, 90), (726, 340)]), ('ES', 'tower, south', '+tower', '-tower_out', (4, 11), [(813, 115), (814, 360)]), ('ES', 'stable, south', 'stable', 'stable_front', (-4, 4), [(1190.5, 520), (1191, 700)]),
    ('ET', 'tower, north', 'tower', '-tower_out', (4, 11), [(64, 300)]), ('ET', 'tower, south', '+tower', '-tower_out', (4, 11), [(90, 300)]), ('ET', 'stable, south', 'stable', 'stable_front', (-4, 7), [(288, 290), (292, 480)])]
# What is measured elsewhere: photograph, name, place in the scene, pixels, and pixels that count as one.
TOWN = [
    ('EP', 'tip of the court house', (316.4, -840, 79.6), 575.5, 78, 3), ('EP', 'peak of its portico', (298.5, -839.8, 50.8), 580, 143, 4),
    ('EQ', 'tip of the court house', (316.4, -840, 79.6), 786.5, 218, 3), ('EQ', 'peak of its portico', (298.5, -839.8, 50.8), 804, 318, 4),
    ('ER', 'peak of the tower of the mansion', (-81.4, -646.8, -6.9), 316.5, 148, 3),
    # The towers of the school are points of the survey. The gable and the hose tower have their places from the map of 1893.
    ('ET', 'north tower of the Central School', (221.939, -257.162, 52.655), 124, 103, 2), ('ET', 'south tower of the Central School', (221.327, -296.482, 49.035), 162, 104.5, 2),
    ('ET', 'south gable of the Rainier Hotel', (115.7, -391.8, 28.9), 110, 114, 3), ('ET', 'eave of the hose tower, Fire Department', (225.8, -441.2, 27.2), 339, 126, 3)]
# Seen in ET and left out of the fit, to test it: the west end of the ridge of Trinity Church and the corner tower of 704 Ninth. Pixels across.
TEST = [('Trinity Church', (330.5, -581, 39.3), 672), ('704 Ninth', (480.5, -503, 45), 646)]


def frame(s):
    r = np.radians(s['turn'])
    return np.array([[np.sin(r), np.cos(r), 0], [-np.cos(r), np.sin(r), 0], [0, 0, 1]]), np.array([s['front'], s['north'], s['floor']])


def corner(s, u, v):
    u = u(s) if callable(u) else s['tower']+s['tower_wide'] if u == '+tower' else s[u]
    v = (-s[v[1:]] if v.startswith('-') else s[v]) if isinstance(v, str) else v
    return u, v


class Fit:
    def __init__(self):
        self.k = list(SIZES)

    def split(self, q):
        n = 8*len(self.k)
        s, off = tied(q[n:], GUESS)
        return {k: q[8*i:8*i+8] for i, k in enumerate(self.k)}, s, off

    def rows(self, q):
        cams, s, _ = self.split(q)
        turn, foot = frame(s)
        see = lambda k, at: project(cams[k][:7], np.atleast_2d(at), SIZES[k], (.5, cams[k][7]))
        for k, name, place, u, v, sure in PICKS:
            a = see(k, foot+turn@np.array(place(s), float))[0]
            yield k, name, (a[0]-u, a[1]-v), sure
        for k, name, u, v, (z0, z1), seen in EDGES:
            at = [foot+turn@np.array([*corner(s, u, v), z]) for z in (z0, z1)]
            a, b = see(k, at)
            for x, y in seen:
                yield k, name+' edge', (a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])-x,), 1.5
        for k, name, at, u, v, sure in TOWN:
            a = see(k, at)[0]
            yield k, name, (a[0]-u, a[1]-v), sure

    def misses(self, q):
        cams, s, off = self.split(q)
        out = [e*900/SIZES[k][0]/sure for k, _, err, sure in self.rows(q) for e in err]
        for k, c in cams.items():
            out += [c[4]/.12, c[5]/.03, (c[7]-.5)/.2, np.log(max(c[6], 50)/START[k][4])/.5]
        # CC, taken from the bay, has the eave at -22.7 and that of the tower at -19.1.
        return np.array(out+off+[(s['floor']+s['eave']+22.7)/.6, (s['floor']+s['tower_eave']+19.1)/.6])

    def solve(self):
        q = [x for k in self.k for x in (*START[k][:4], 0, 0, *START[k][4:])]+[a for a, _ in GUESS.values()]
        self.found = least_squares(self.misses, q, x_scale='jac', loss='soft_l1', f_scale=2, max_nfev=400)
        return self


def read(fit, k, pixels, plane):
    """Where pixels of a photograph lie on a plane of the building: ('v', at) gives u and z, ('u', at) v and z, ('z', at) u and v."""
    cams, s, _ = fit.split(fit.found.x)
    turn, foot = frame(s)
    c, (axis, at), out = cams[k], plane, []
    size = np.array(SIZES[k], float)
    for u, v in pixels:
        eye, way = (c[:3]-foot)@turn, ray(c[:7], (u, v+(.5-c[7])*size[1]), size)@turn
        i = 'uvz'.index(axis)
        p = eye+way*(at-eye[i])/way[i]
        out.append([round(float(x), 2) for j, x in enumerate(p) if j != i])
    return out


UW, MUSEUM, DORPAT = 'University of Washington Libraries', 'Museum of History & Industry, Seattle', 'Copy by Paul Dorpat, Seattle Now & Then'
PRINT = 'https://digitalcollections.lib.washington.edu/digital/collection/'
# Letter: title, date, collection, source, notes.
ABOUT = dict(
    EO=('King County Court House, new', 'about 1882', UW+', CUR322', PRINT+'curtis/id/324',
        'The court house of 1882 at Third and Jefferson, a few months old, looking south-east. The plate is by J. C. Haines and Asahel Curtis copied it. The house has five windows on this side, '
        'half of what it had later, and open stairs to the porch. In 1890 the city moved in.'),
    EP=('City Hall and the police station, from Yesler and Occidental', 'about 1895', DORPAT, 'https://pauldorpat.com/2017/04/22/seattle-now-then-independence-day-at-3rd-and-yesler/',
        'City Hall at the left with bunting on its porch, the stable of the police patrol with a sunburst over the door, and the police station with a round hood over its steps. '
        'Yesler Avenue climbs at the right with the cable cars. The new court house stands on the hill.'),
    EQ=('Fourth of July at City Hall, the police in line', '4 July 1899', MUSEUM+', copy by Paul Dorpat', 'https://pauldorpat.com/2017/04/22/seattle-now-then-independence-day-at-3rd-and-yesler/',
        'By W. T. Milholland. The police of Seattle in line on Yesler Avenue before their stable, looking at the float of the electrical workers, whose boiler blows off steam. The stable still has one floor. '
        'The City Hall is at the left and the tower of the court house stands on the hill.'),
    ER=('City Hall and the Yesler mansion, across Third', 'about 1899', DORPAT, 'https://pauldorpat.com/2011/05/01/seattle-now-then-the-public-safety-building/',
        'The Yesler mansion and City Hall on both sides of Jefferson Street. The mansion was the public library then, and burned on 1 January 1901. The gallery on the hall still has its short length.'),
    ES=('City Hall, the Katzenjammer Castle', 'about 1900', DORPAT, 'https://pauldorpat.com/2011/05/01/seattle-now-then-the-public-safety-building/',
        'City Hall from the corner of Third and Jefferson, by Anders Wilse, plate 1268. The hall with its ten upper windows, a porch on Jefferson, and the offices above the stable under a long awning.'),
    ET=('City Hall and the police station, from above', 'about 1902', MUSEUM, PRINT+'imlsmohai/id/9512',
        'City Hall has a third floor above the stable by now, with striped awnings. At the right is the police station with its arched porch, broad steps, and a room on its roof.'))


def write(row, scan, letter, size):
    if scan:
        with Image.open(scan) as im:
            assert im.size == size, (letter, im.size)
            im = im.convert('RGB')
            im.save(PUBLIC/f'survey/later/{letter}.jpg', quality=90, optimize=True)
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{letter}.jpg', quality=78)
    later_photographs.write([k for k in later_photographs.stored() if k['letter'] != letter]+[row | dict(size=list(size))])


def main(folder=None, keep=False):
    fit = Fit().solve()
    q, dev = fit.found.x, spread(fit.found)
    cams, s, _ = fit.split(q)
    print(f'cost {fit.found.cost:.0f}, {fit.found.nfev} steps')
    for i, (k, c) in enumerate(cams.items()):
        d = dev[8*i:8*i+8]
        print(k, 'at', c[:3].round(1), '±', d[:3].round(1), 'yaw tilt roll', np.degrees(c[3:6]).round(1), 'lens', round(np.degrees(2*np.arctan(SIZES[k][0]/2/c[6])), 1), 'middle', round(c[7], 2))
    for (name, v), d in zip(s.items(), dev[8*len(cams):]):
        print(f'  {name:18}{v:9.2f} ± {d:.2f}')
    for k in cams:
        rows = [(name, err) for kk, name, err, _ in fit.rows(q) if kk == k]
        off = [np.hypot(*(e if len(e) > 1 else (e[0], 0)))*900/SIZES[k][0] for _, e in rows]
        print(k, f'{len(rows)} readings, middle {np.median(off):.1f} px at 900 wide, the worst:', ', '.join(f'{rows[i][0]} {off[i]:.1f}' for i in np.argsort(off)[::-1][:4]))
    for name, at, u in TEST:
        print(f"ET, not in the fit: {name} {project(cams['ET'][:7], at, SIZES['ET'], (.5, cams['ET'][7]))[0][0]-u:.1f} px across")
    turn, foot = frame(s)
    for i, (k, c) in enumerate(cams.items()):
        picks = {name: (foot+turn@np.array(place(s), float), (u, v)) for kk, name, place, u, v, _ in PICKS if kk == k}
        picks |= {name: (np.array(at), (u, v)) for kk, name, at, u, v, _ in TOWN if kk == k}
        title, dated, library, source, notes = ABOUT[k]
        row = entry(k, c[:7], picks, SIZES[k], source, -2901-100*i, centre=(.5, float(c[7])), title=title, dated=dated, library=library, notes=notes)
        print(k, len(row['marks']), 'marks', row['rms'], 'px at 900 wide')
        # The cameras of EP and ER in the walk have the town round the hall in them as well, see fit_yesler_city_hall.py.
        if keep and k not in ('EP', 'ER'):
            write(row, folder and Path(folder)/f'{k}.jpg', k, SIZES[k])
    if keep:
        later_photographs.recaption()
    return fit


if __name__ == '__main__':
    main(*sys.argv[2:3], keep='--write' in sys.argv)
