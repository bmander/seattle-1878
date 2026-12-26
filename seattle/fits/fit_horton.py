"""The cameras of BQ and EF, before the home of Dexter Horton at Third and Seneca, and the house itself.

    python3 -m seattle.fits.fit_horton                     prints the cameras, the house and how far each mark is off
    python3 -m seattle.fits.fit_horton --write             puts the camera of BQ into the captions, and EF into the walk
    python3 -m seattle.fits.fit_horton --write 929.jpg     the same, and makes the pictures of EF from the scan of the library

BQ stands 30 m from the house. The marks of Viewfinder are few and give the roof only, so its
camera needed a lift of 2.6 m. Here the corners, eaves and rails of the house are free, and are
solved together with BQ and with EF, UW seattle/929, which looks at the same corner some years
earlier. The west peak and the back chimney tie the house to U, V, Y, CI and CP, whose cameras stay
as they are, and the cupola, a column and the cornice of the University tie BQ to the hill. The lines
of the clapboards, read as slopes, say how far BQ is tilted and turned. The Sanborn map of 1893
gives the sizes of the blocks to about half a metre. It never gives their place, for the map lies
1.7 m too far north here.

seattle/builders/horton.py builds the house with these numbers. `K` lists what they mean.
"""
import json
import sys
from math import atan2, cos, sin

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.fits.fit_denny_east_1892 import turned
from seattle.free_camera import axes, entry, spread, through
from seattle.paths import DATA, PUBLIC
from seattle.tools import later_photographs
from seattle.tools.photo_desk import Desk

SIZE = dict(BQ=(1800, 1448), EF=(768, 455))
LINE = dict(BQ=2.4, EF=1.8)     # how well an edge is read, in pixels
# Name: first guess and how far it may lie from it.
K = dict(
    front_x=(-95.6, 4), front_south=(-19.8, 4), front_north=(-13.6, 4), main_x=(-90, 4), main_south=(-21.7, 4), rear_east=(-77.9, 4),
    kitchen_east=(-72.3, 4), kitchen_south=(-20.3, 4), porch_x=(-97.2, 4), porch_south=(-21.8, 4), column_in=(.35, .2), eave_out=(.8, .3),
    cornice_out=(.45, .25), floor=(-12.2, 1), cornice=(-8.6, 1), porch_rail=(-7.6, 1), eave=(-5, 1), peak=(-3.8, 1.5), deck_rail=(-3, 1),
    deck_in=(1.6, .8), west_peak_y=(-16.8, 2), peak_out=(1, .5), south_peak_x=(-85, 2), chimney_x=(-92, 2), chimney_y=(-16.8, 2),
    chimney_top=(-1.5, 1.5), back_chimney_x=(-87.4, 2), back_chimney_y=(-18.95, 2), back_chimney_top=(-1.97, 1.5), main_deck_x=(-88.4, 1.5),
    main_deck_y=(-20, 1.5), corner_x=(-103.8, 2.5), corner_y=(-30.2, 2.5), corner_foot=(-16.5, 1), kitchen_eave=(-9.2, 1), rear_eave=(-5.6, 1),
    hydrant_x=(-105.2, 3), hydrant_y=(-34, 4), turn=(0, .02))
PIVOT = np.array([-87, -17.])
# The University, from its own fit.
HILL = {'cupola': (0, 0, 20.463), 'cornice': (-11.09, -5.97, 9.6), 'foot of a column': (-9.816, -2.267, .605)}
# Mark: pixel of the scan and how well it is read.
POINTS = dict(
    BQ={'cupola': (1198.3, 410.7, 1.5), 'cornice': (1226, 516, 4), 'foot of a column': (1185.5, 653.4, 1.5),
        'eave, south west': (732, 411, 2), 'eave, north west': (440.5, 464, 2), 'west peak': (575, 377, 2), 'veranda rail, corner': (744, 576, 2),
        'veranda cornice, corner': (752, 604, 2.5), 'deck rail, south west': (700, 355, 2), 'deck rail, north west': (596, 379, 3),
        'main deck rail, south west': (906, 400, 3), 'south peak': (1013, 428, 2), 'rear eave, south east': (1129, 570, 2.5), 'chimney': (673, 318, 3),
        'back chimney': (806, 369, 3), 'veranda floor, corner': (748, 806, 2), 'kitchen eave, south east': (1157, 703, 3), 'wall at the corner, foot': (1052, 967, 2),
        'hydrant, foot': (1221, 962, 4)},
    EF={'eave, south west': (379.5, 87, 1.5), 'west peak': (299, 80, 2), 'rear eave, south east': (554, 181, 2), 'veranda rail, corner': (391, 170, 1.5),
        'veranda cornice, corner': (395, 185, 1.5), 'main eave, south west': (488, 116, 1.5), 'south peak': (512, 110, 2.5),
        'wall at the corner, foot': (679, 411, 2.5), 'veranda floor, corner': (394, 294, 2)})
# Upright edges and level ones: pixels along them.
UPRIGHT = dict(
    BQ={'front, north west': [(489, 520), (488, 800)], 'front, south west': [(720, 520), (726, 790)], 'main, south west': [(939, 600), (945, 805)],
        'rear, south east': [(1104, 620), (1108, 800)], 'kitchen, south east': [(1137, 730), (1144, 815)], 'column at the corner': [(743, 700), (746, 770)],
        'university column 2': [(1144.5, 575)], 'university column 3': [(1183, 575)], 'university column 4': [(1222, 575)]},
    EF={'front, south west': [(379, 150), (381, 240)], 'main, south west': [(484, 225), (485, 285)], 'front meets main': [(437.5, 150), (438.5, 185)],
        'column at the corner': [(391.5, 250)]})
LEVEL = dict(
    BQ={'veranda floor, west': [(590, 814), (660, 811)], 'veranda cornice, west': [(440, 641), (600, 624)], 'veranda cornice, south': [(840, 625)],
        'rear eave, south': [(1080, 547)], 'veranda rail, south': [(800, 586), (860, 602)], 'veranda rail, west': [(500, 602), (640, 588)],
        'deck rail, south': [(760, 382), (800, 401)]},
    EF={'veranda cornice, west': [(300, 202)], 'veranda cornice, south': [(440, 201)], 'rear eave, south': [(530, 161)], 'veranda rail, south': [(440, 188)],
        'veranda rail, west': [(320, 186)]})
# Slopes of the boards and of upright edges in BQ, dv/du or du/dv, at a pixel: on walls that face Third, walls that face Seneca, and upright.
BOARDS = [([0, 1, 0], .008, [(602, 520, -.1555), (602, 562, -.1371), (516, 555, -.1416), (600, 485, -.1684), (592, 750, -.0727), (592, 785, -.0666), (699, 740, -.0767), (699, 780, -.0773)]),
          ([1, 0, 0], .012, [(1062, 710, .1827), (1062, 770, .0957), (956, 700, .1552), (1123, 747, .1326), (1124, 791, .0878), (757, 725, .0957), (835, 727, .112), (837, 780, .0698)]),
          ([0, 0, 1], .01, [(551, 552, .0004), (945, 740, .0269), (1083, 645, .0463), (996, 737, .0341), (1181, 600, .0296), (1216, 600, .0245), (723, 650, .018), (1140, 775, .05)])]
# Sizes on the Sanborn map of 1893, in metres: what, how long and how sure.
MAP = [('front_north', 'front_south', 6, .5), ('rear_east', 'main_x', 11.6, .8), ('main_x', 'front_x', 5.6, .5), ('front_south', 'main_south', 1.7, .5),
       ('kitchen_east', 'rear_east', 6.2, .8), ('front_x', 'porch_x', 1.85, .4), ('front_south', 'porch_south', 1.85, .4), ('kitchen_south', 'main_south', 1.2, .6)]
FAR = 'U V Y CI CP'.split()
FIXED = ('cupola', 'cornice', 'foot of a column', 'wall at the corner, foot', 'hydrant, foot', 'university column 2', 'university column 3', 'university column 4')


SOURCE = 'https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/929'
WORDS = dict(
    title='Third Avenue · a family on the veranda of the Horton home', dated='about 1885', library='University of Washington Libraries, UW13782',
    notes='The home of Dexter Horton at the north-east corner of Third and Seneca, two or three years before the other view of it, by Theodore Peiser. A man, a woman and two girls '
          'stand on the veranda, and a boy and a dog on the walk. No list of names is known. Horton’s daughter Caroline was born here in 1878. The library says probably 1875, '
          'but Peiser came to Seattle in 1883. The three street trees are young. By 1888 the middle one was gone and a sapling stood in its place, with a guard of boards. '
          'Beyond the picket fence are fruit trees, and no 1220 Third yet.')


def places(s):
    """Points, foots of upright edges and level lines of the house, in its own frame."""
    o, c = s['eave_out'], s['cornice_out']
    x, y, X, Y = s['front_x'], s['front_south'], s['porch_x'], s['porch_south']
    points = HILL | {
        'eave, south west': (x-o, y-o, s['eave']), 'eave, north west': (x-o, s['front_north']+o, s['eave']), 'west peak': (x-s['peak_out'], s['west_peak_y'], s['peak']),
        'veranda rail, corner': (X+s['column_in'], Y+s['column_in'], s['porch_rail']), 'veranda cornice, corner': (X-c, Y-c, s['cornice']),
        'deck rail, south west': (x+s['deck_in'], y+s['deck_in'], s['deck_rail']), 'deck rail, north west': (x+s['deck_in'], s['front_north']-s['deck_in'], s['deck_rail']),
        'main deck rail, south west': (s['main_deck_x'], s['main_deck_y'], s['deck_rail']), 'south peak': (s['south_peak_x'], s['main_south']-s['peak_out'], s['peak']),
        'rear eave, south east': (s['rear_east']+o, s['main_south']-o, s['rear_eave']), 'main eave, south west': (s['main_x']-o, s['main_south']-o, s['eave']),
        'chimney': (s['chimney_x'], s['chimney_y'], s['chimney_top']), 'back chimney': (s['back_chimney_x'], s['back_chimney_y'], s['back_chimney_top']),
        'veranda floor, corner': (X, Y, s['floor']), 'kitchen eave, south east': (s['kitchen_east']+.5, s['kitchen_south']-.5, s['kitchen_eave']),
        'wall at the corner, foot': (s['corner_x'], s['corner_y'], s['corner_foot']), 'hydrant, foot': (s['hydrant_x'], s['hydrant_y'], s['corner_foot'])}
    # The two middle columns of the University stand 3.26 m apart in the photograph.
    upright = {'front, north west': (x, s['front_north']), 'front, south west': (x, y), 'main, south west': (s['main_x'], s['main_south']), 'front meets main': (s['main_x'], y),
               'rear, south east': (s['rear_east'], s['main_south']), 'kitchen, south east': (s['kitchen_east'], s['kitchen_south']), 'column at the corner': (X+s['column_in'], Y+s['column_in']),
               'university column 2': (-9.82, 1.63), 'university column 3': (-9.82, -1.63), 'university column 4': (-9.82, -4.89)}
    west = lambda at, z: ((at, Y, z), (at, s['front_north'], z))
    south = lambda at, z, a=X, b=s['main_x']: ((a, at, z), (b, at, z))
    level = {'veranda floor, west': west(X, s['floor']), 'veranda cornice, west': west(X-c, s['cornice']), 'veranda rail, west': west(X+s['column_in'], s['porch_rail']),
             'veranda cornice, south': south(Y-c, s['cornice']), 'veranda rail, south': south(Y+s['column_in'], s['porch_rail']),
             'rear eave, south': south(s['main_south']-o, s['rear_eave'], s['main_x'], s['rear_east']+o), 'deck rail, south': south(y+s['deck_in'], s['deck_rail'], x+s['deck_in'], s['main_deck_x'])}
    return points, upright, level


class Fit:
    def __init__(self):
        photos = {p['letter']: p for f in (PUBLIC/'survey/controls.json', DATA/'later/photographs.json') for p in json.loads(f.read_text())['photos']}
        self.far = {c: (Desk(c), [({77: 'back chimney', 80: 'west peak'}[m['i']], np.array(m['obs'])) for m in photos[c]['marks'] if m['i'] in (77, 80)]) for c in FAR}

    def split(self, q):
        """The two cameras with the middle of their lenses, and the house. EF is a piece of a larger plate."""
        return dict(BQ=(q[:7], (.5, .5)), EF=(q[7:14], (.5, q[14]))), dict(zip(K, q[15:]))

    def errors(self, q):
        """Mark by mark: the picture, the mark, how far it is off in pixels, and the pixels that count as one."""
        cams, s = self.split(q)
        points, upright, level = places(s)
        c, d = cos(s['turn']), sin(s['turn'])

        def on(name, p):
            x, y = np.array(p[:2])-PIVOT
            return p if name in FIXED else (PIVOT[0]+c*x-d*y, PIVOT[1]+d*x+c*y, *p[2:])

        def see(k, at):
            p, centre = cams[k]
            return through(axes(p), p[6], SIZE[k], np.array(at, float)-p[:3], centre)
        for k in cams:
            for name, (u, v, sure) in POINTS[k].items():
                for e in see(k, [on(name, points[name])])[0]-(u, v):
                    yield k, name, e, sure
            for name, seen in UPRIGHT[k].items():
                x, y = on(name, upright[name])
                a, b = see(k, [(x, y, z) for z in ((1, 7) if name.startswith('univ') else (-12, -4))])
                for u, v in seen:
                    yield k, name, a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1])-u, LINE[k]
            for name, seen in LEVEL[k].items():
                a, b = see(k, [on(name, p) for p in level[name]])
                for u, v in seen:
                    yield k, name, a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])-v, LINE[k]
        for k, (desk, seen) in self.far.items():
            for name, o in seen:
                for e in desk.px([on(name, points[name])])[0]-o*[desk.wide, desk.high]:
                    yield k, name, e, 2.5*desk.wide/900
        turn, f = axes(cams['BQ'][0]), cams['BQ'][0][6]
        for way, sure, rows in BOARDS:
            a, b, e = turn@way
            for u, v, slope in rows:
                x, y = f*a-(u-900)*e, -f*b-(v-724)*e
                yield 'boards', str(way), (x/y if way[2] else y/x)-slope, sure

    def misses(self, q):
        _, s = self.split(q)
        return np.array([e/sure for *_, e, sure in self.errors(q)]+[(s[k]-a)/b for k, (a, b) in K.items()]
                        + [(s[a]-s[b]-long)/sure for a, b, long, sure in MAP]+[(q[14]-.5)/.3, q[4]/.06, q[11]/.06])

    def solve(self):
        guess = [k[0] for k in K.values()]
        found = [least_squares(self.misses, [x, y, -13, atan2(-17-y, -87-x)-.05, 0, 0, f, -118, -36, -14.5, atan2(17, 28), 0, 0, 700, .6, *guess],
                               x_scale='jac', loss='soft_l1', f_scale=2, max_nfev=300) for x, y, f in ((-136, -49, 1950), (-128, -44, 1800))]
        self.found = min(found, key=lambda r: r.cost)
        return self


def main(write, scan=None):
    fit = Fit().solve()
    q, dev = fit.found.x, spread(fit.found)
    cams, house = fit.split(q)
    for k, i in (('BQ', 0), ('EF', 7)):
        p, d = cams[k][0], dev[i:i+7]
        print(k, 'x y z', p[:3].round(2), '±', d[:3].round(2), 'yaw tilt roll', p[3:6].round(4), '±', d[3:6].round(4), 'lens', round(np.degrees(2*np.arctan(SIZE[k][0]/2/p[6])), 2))
    for (k, v), d in zip(house.items(), dev[15:]):
        print(f'  {k:18}{v:9.2f} ± {d:.2f}')
    rows = list(fit.errors(q))
    for k in ('BQ', 'EF', *FAR):
        mine = [abs(e) for c, _, e, _ in rows if c == k]
        print(k, len(mine), f'readings, middle {np.median(mine):.1f}, worst {max(mine):.1f} px')
    for k, name, e, sure in rows:
        if k != 'boards' and abs(e) > 2*sure:
            print('  far off:', k, name, round(e, 1))
    if write:
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        captions['BQ'].pop('lift', None)
        p = cams['BQ'][0]
        captions['BQ']['pose'] = dict(cam=p[:3].round(3).tolist(), **{k: round(v, 6) for k, v in turned(p).items()}, fov=round(float(np.degrees(2*np.arctan(900/p[6]))), 4))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        stored = later_photographs.stored()
        points = places(house)[0]
        c, d = cos(house['turn']), sin(house['turn'])
        for photo in stored:
            for m in photo['marks'] if photo['letter'] == 'BQ' else ():
                if m['i'] in (77, 80):
                    x, y, z = points['back chimney' if m['i'] == 77 else 'west peak']
                    x, y = x-PIVOT[0], y-PIVOT[1]
                    m['xyz'] = [round(float(k), 3) for k in (PIVOT[0]+c*x-d*y, PIVOT[1]+d*x+c*y, z)]
        placed = {k: (PIVOT[0]+c*(x-PIVOT[0])-d*(y-PIVOT[1]), PIVOT[1]+d*(x-PIVOT[0])+c*(y-PIVOT[1]), z) if k not in FIXED else (x, y, z) for k, (x, y, z) in points.items()}
        camera, centre = cams['EF']
        row = entry('EF', camera, {k: (placed[k], seen[:2]) for k, seen in POINTS['EF'].items()}, SIZE['EF'], SOURCE, -2201, centre=[float(k) for k in centre], **WORDS)
        stored = [photo for photo in stored if photo['letter'] != 'EF']+[row | dict(size=list(SIZE['EF']))]
        print('EF', row['rms'], 'px at 900 wide')
        if scan:
            with Image.open(scan) as im:
                assert im.size == SIZE['EF'], im.size
                im = im.convert('RGB')
                im.save(PUBLIC/'survey/later/EF.jpg', quality=90, optimize=True)
                im.thumbnail((248, 170))
                im.save(PUBLIC/'survey/thumb/EF.jpg', quality=78)
        later_photographs.write(stored)
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv, next((a for a in sys.argv[1:] if a != '--write'), None))
