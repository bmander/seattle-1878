"""The cameras of EL, EM and EN round the Bay View Brewery, and the heights of its buildings.

    python3 -m seattle.fits.fit_bay_view                                     prints cameras, heights and how far each mark is off, 5 s
    python3 -m seattle.fits.fit_bay_view --write 137.jpg 167.jpg 6962.jpg    the same, and puts the three into the walk from the scans

EL is UW curtis/137 from the hill in the south, EM curtis/167 from beside the elevator to the north, and
EN MOHAI SHS12871 from the bridge in the north. They share the elevator, the malt house with its kiln, and
the saloon on the other side of the road, so one solution holds all three. Sheet 76 of the Sanborn map of
1904 gives the plan, read in pixels at 11.12 to the metre. Heights are free. The malt house, the cellars and the
east side of the elevator may each move by about half a metre.

The sheet prints heights that were not used: elevator 50 feet, chimney 100, malt kiln 57 to its eave, box on the
malt house 68. The tower of the Court House of 1891 on First Hill turns EM to the north. The far shore gives EL and EM
their horizon, the plank road that of EN.

x runs east from the middle of the road, y north, z up from its planks. The road lies at 967.5 m east of the
college in the walk. North and south rest on Baist's map of 1908, whose two plates here differ by 24 m. The
eastern one is taken, on which the brewery stands.
"""
import sys

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, spread, through, tied
from seattle.paths import PUBLIC
from seattle.tools import later_photographs
from seattle.tools.later_photographs import GRID

SIZE = dict(EL=(768, 713), EM=(768, 627), EN=(700, 468))
MIDDLE = dict(EL=(.4, .2), EM=(.4, .2), EN=(.70, .03))      # of the plate, as a share of the height of the scan
ROAD = np.array([967.5, -3574, 55-51.5])                    # east, north and height above the sea of the point 0, 0, 0
PRINT = 2.5                                                 # how well a mark is read, in pixels
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SOURCE = dict(EL=UW+'curtis/id/137', EM=UW+'curtis/id/167', EN=UW+'imlsmohai/id/6962')
WORDS = dict(
    EL=dict(title='Bay View Brewery and the trestle of the South Canal', dated='1901', library='University of Washington Libraries, UW26754',
            notes='From Beacon Hill to the north-west, by Asahel Curtis. At the right are the malt house of the brewery and the great cellars, before them the grain elevator beside Grant Street, '
                  'and across the street a saloon on piles. The long trestle belongs to Eugene Semple’s South Canal, which was to run through Beacon Hill to Lake Washington. '
                  'A flume comes down the hill over the street to it, for the earth that was washed out of the hill to fill the tide flats. The library puts the brewery at Holgate Street, but it stood at Hanford.'),
    EM=dict(title='Tide flats north of the Bay View Brewery', dated='1901–1902', library='University of Washington Libraries, CUR208',
            notes='From above Grant Street beside the brewery, by Asahel Curtis, looking north to the town. At the left is the trestle of the South Canal, at the lower right the saloon and boarding house on Grant Street '
                  'with a cottage on piles behind it. The plank road runs along the flats to the packing house of Frye and Bruhn. The tower on First Hill is the County Court House.'),
    EN=dict(title='A beer wagon at the Bay View Brewery', dated='about 1900', library='Museum of History & Industry, SHS12871',
            notes='From the plank road on Grant Street to the south, over a side bridge on which a wagon and its men have halted. A streetcar comes along the road at the right. Behind the wagon are the cellars, the chimney of the boiler house, '
                  'the brew house, the malt kiln with its ventilator and the malt house, and at the right the grain elevator. The Rainier Brewing Company later made a postcard of it.'))


def on_sheet(x, y):
    return (x-574)/11.12, (1000-y)/11.12


def in_walk(p):
    return GRID@(np.array(p)+ROAD-(0, 0, 55))


# Name: first guess and how far it may lie from it, in metres. `malt_turn` in radians.
K = dict(
    elevator_eave=(11, 3), elevator_lean=(13, 3), elevator_top=(17, 3), malt_top=(14, 4), box_top=(18, 5), cellar_top=(20, 5), saloon_south=(7, 3), saloon_north=(8, 3),
    rooms_eave=(3.5, 2), rooms_floor=(1, 1.5), shed_eave=(3, 2), shed_peak=(6, 3), kiln_top=(21, 5), ventilator=(30, 6), tower_top=(24, 6), chimney=(33, 8), engine_top=(12, 5), high_cellar_top=(28, 6),
    chimney_x=(on_sheet(1137, 473)[0], 2), chimney_y=(on_sheet(1137, 473)[1], 2), malt_x=(0, .7), malt_y=(0, .7), malt_turn=(0, .02), cellar_x=(0, 1), cellar_y=(0, 1), elevator_east=(0, .8))
COURT_HOUSE = (-246.8, 3037.5, 122)


def marks(s):
    """Name, place and pixel of every mark, photograph by photograph."""
    def malt(x, y, z):
        a, b = on_sheet(x, y)
        return a+s['malt_x']-s['malt_turn']*(b-5), b+s['malt_y'], s[z]

    def cellar(x, y, z):
        a, b = on_sheet(x, y)
        return a+s['cellar_x'], b+s['cellar_y'], s[z]

    def elevator(x, y, z, east=False):
        a, b = on_sheet(x, y)
        return a+s['elevator_east']*east, b, s[z]

    def at(x, y, z):
        return *on_sheet(x, y), s[z]
    return dict(
        EL=[('elevator, south-west eave', elevator(703, 1117, 'elevator_eave'), (445, 470)), ('elevator, south-east eave', elevator(783, 1128, 'elevator_eave', True), (482, 476)),
            ('elevator, lean-to at the east', elevator(790, 1082, 'elevator_lean', True), (500, 459)), ('elevator, lean-to at the west', elevator(708, 1072, 'elevator_lean'), (460, 455)),
            ('elevator, top at the south-east', elevator(790, 1080, 'elevator_top', True), (500, 440)),
            ('malt house, south-west', malt(990, 1155, 'malt_top'), (582, 460)), ('malt house, south-east', malt(1137, 1175, 'malt_top'), (664, 473)),
            ('box on the malt house, south-west', malt(1030, 1160, 'box_top'), (607, 417)), ('box on the malt house, south-east', malt(1090, 1167, 'box_top'), (639.5, 421)),
            ('box on the malt house, north-east', malt(1097, 1110, 'box_top'), (655, 415)), ('cellars, south-west', cellar(1190, 1185, 'cellar_top'), (703, 408)),
            ('tower, south-west', malt(1060, 920, 'tower_top'), (666, 366)), ('tower, south-east', malt(1132, 929, 'tower_top'), (710, 369)), ('tower, north-east', malt(1138, 882, 'tower_top'), (722.5, 365)),
            ('ventilator of the kiln', malt(1089, 818, 'ventilator'), (702, 326)),
            ('saloon, south-west', at(406, 792, 'saloon_south'), (405, 434)), ('saloon, south-east', at(495, 792, 'saloon_south'), (436, 435)), ('saloon, north-east', at(495, 600, 'saloon_north'), (477, 419))],
        EM=[('saloon, south-west', at(406, 792, 'saloon_south'), (619, 442)), ('cottage, south-west eave', at(240, 680, 'rooms_eave'), (415, 490)), ('cottage, south-east eave', at(321, 680, 'rooms_eave'), (518, 500)),
            ('cottage, west end', at(215, 678, 'rooms_eave'), (384, 495)), ('cottage, corner of its deck', at(214, 695, 'rooms_floor'), (376, 528)),
            ('shed, west eave', at(400, 345, 'shed_eave'), (632, 393)), ('shed, east eave', at(465, 345, 'shed_eave'), (702, 386)), ('shed, peak', at(432, 345, 'shed_peak'), (669, 363)),
            ('Court House, tower', COURT_HOUSE, (582, 217))],
        EN=[('road, where it vanishes', (0, -6000, 0), (636, 330)),
            ('elevator, north-west eave', elevator(737, 795, 'elevator_eave'), (597, 256)), ('elevator, north-east eave', elevator(820, 805, 'elevator_eave', True), (542, 257)),
            ('elevator, top at the north-west', elevator(732, 835, 'elevator_top'), (601, 222)), ('elevator, top at the north-east', elevator(815, 845, 'elevator_top', True), (548, 225)),
            ('malt kiln, north-west', malt(1042, 760, 'kiln_top'), (361, 176)), ('malt kiln, south-west', malt(1030, 865, 'kiln_top'), (384, 184)), ('ventilator of the kiln', malt(1089, 818, 'ventilator'), (339, 97)),
            ('chimney', (s['chimney_x'], s['chimney_y'], s['chimney']), (220, 24)), ('tower, north-west', malt(1067, 872, 'tower_top'), (364, 137)), ('tower, south-west', malt(1060, 920, 'tower_top'), (378, 141)),
            ('box on the malt house, north-east', malt(1097, 1110, 'box_top'), (387, 191)), ('box on the malt house, north-west', malt(1037, 1102, 'box_top'), (407, 191)), ('box on the malt house, south-west', malt(1030, 1158, 'box_top'), (417, 194)),
            ('malt house, south-west', malt(990, 1155, 'malt_top'), (442, 241)), ('engine house, north-west', malt(1058, 650, 'engine_top'), (332, 211)),
            ('high cellars, north-west', cellar(1240, 850, 'high_cellar_top'), (250, 106)), ('high cellars, north-east', cellar(1418, 872, 'high_cellar_top'), (148, 113))])


# The far shore: photograph, a pixel on it, how far off it is in metres, and how well it is read.
SHORE = (('EL', 600, 266, 3000, 6), ('EM', 500, 263.5, 2800, 3))


class Fit:
    def split(self, q):
        """Camera and height of the middle of the plate for each photograph, and the sizes."""
        return {k: (q[8*i:8*i+7], q[8*i+7]) for i, k in enumerate(SIZE)}, dict(zip(K, q[24:]))

    def see(self, k, cam, at):
        return through(axes(cam[0]), cam[0][6], SIZE[k], np.array(at, float)-cam[0][:3], (.5, cam[1]))

    def errors(self, q):
        """Mark by mark: the picture, the mark, how far it is off in pixels, and the pixels that count as one."""
        cams, s = self.split(q)
        for k, rows in marks(s).items():
            for name, at, seen in rows:
                for e in self.see(k, cams[k], [at])[0]-seen:
                    yield k, name, e, PRINT
        for k, u, v, far, sure in SHORE:
            p = cams[k][0]
            way = p[3]-np.arctan((u-SIZE[k][0]/2)/p[6])
            yield k, 'far shore', self.see(k, cams[k], [(p[0]+far*np.cos(way), p[1]+far*np.sin(way), -3)])[0][1]-v, sure

    def misses(self, q):
        cams, _ = self.split(q)
        # Level cameras, and in EN an eye 1.4 m above the planks.
        held = [e for k, (p, middle) in cams.items() for e in ((middle-MIDDLE[k][0])/MIDDLE[k][1], p[4]/.02, p[5]/.02)]
        return np.array([e/sure for *_, e, sure in self.errors(q)]+held+[(cams['EN'][0][2]-1.4)/.5]+tied(q[24:], K)[1])

    def solve(self):
        def camera(x, y, z, to_x, to_y, focal, middle):
            return x, y, z, np.arctan2(to_y-y, to_x-x), 0, 0, focal, middle
        guess = [*camera(90, -110, 40, 0, 0, 700, .4), *camera(18, -20, 20, -20, 60, 650, .4), *camera(-10, 130, 3, 40, 0, 700, .4), *(k[0] for k in K.values())]
        self.found = least_squares(self.misses, guess, x_scale='jac', loss='soft_l1', f_scale=2, max_nfev=1000)
        return self


def main(write, scans=()):
    fit = Fit().solve()
    q, dev = fit.found.x, spread(fit.found)
    cams, sizes = fit.split(q)
    for i, (k, (p, middle)) in enumerate(cams.items()):
        d = dev[8*i:8*i+8]
        print(k, 'x y z', p[:3].round(2), '±', d[:3].round(2), 'yaw tilt roll', p[3:6].round(4), 'lens', round(np.degrees(2*np.arctan(SIZE[k][0]/2/p[6])), 1), 'middle of the plate at', round(middle, 3))
    for (k, v), d in zip(sizes.items(), dev[24:]):
        print(f'  {k:16}{v:8.2f} ± {d:.2f}')
    rows = list(fit.errors(q))
    for k in SIZE:
        mine = [(abs(e), name) for c, name, e, _ in rows if c == k]
        print(k, len(mine), f'readings, middle {np.median([e for e, _ in mine]):.1f} px, worst {max(mine)[0]:.1f} px at {max(mine)[1]}')
    new, places = [], marks(sizes)
    for i, (k, (p, middle)) in enumerate(cams.items()):
        there = np.array([*in_walk(p[:3]), p[3]-np.radians(32.5), *p[4:7]])
        new.append(entry(k, there, {name: (in_walk(at), seen) for name, at, seen in places[k] if not name.startswith('road')}, SIZE[k], SOURCE[k], -2601-100*i, centre=(.5, float(middle)), **WORDS[k]) | dict(size=list(SIZE[k])))
        print(k, there[:3].round(2), new[-1]['rms'], 'px at 900 wide')
    if write:
        for k, scan in zip(SIZE, scans):
            with Image.open(scan) as im:
                assert im.size == SIZE[k], im.size
                im = im.convert('RGB')
                im.save(PUBLIC/f'survey/later/{k}.jpg', quality=90, optimize=True)
                im.thumbnail((248, 170))
                im.save(PUBLIC/f'survey/thumb/{k}.jpg', quality=78)
        later_photographs.write([p for p in later_photographs.stored() if p['letter'] not in SIZE]+new)
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv, [a for a in sys.argv[1:] if a != '--write'])
