"""The camera of EK, before Newell's mill in South Seattle, and the heights of the mill.

    python3 -m seattle.fits.fit_newell                    prints the camera, the heights and how far each mark is off, 3 s
    python3 -m seattle.fits.fit_newell --write 1487.jpg   the same, and puts EK into the walk from the scan of the library

EK is UW curtis/1487, 768 by 512 pixels with its white border. Sheet 83 of the Sanborn map of 1904 gives
the plan. What the sheet cannot say is free: heights, the place of the camera, how far eaves stand out,
the pitch of the windows, and a few lengths, for the planing mill was longer by 1904. The camera stood
level with its lens lowered, so its tilt is held near zero and the middle of the plate is free.

The plan is read in pixels of the sheet at 13.9 to the metre, see `on_sheet`. x runs east along the mill and y
north, both from the south west corner of its walls, and z up from Seventh Avenue. The corners of the
four blocks at Seventh and Bradford tie the sheet to the map of 1893, which the walk is built on.
"""
import sys

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, spread, through, tied
from seattle.paths import PUBLIC
from seattle.tools import later_photographs

SIZE = (768, 512)
SOURCE = 'https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1487'
WORDS = dict(
    title='Newell’s mill · sashes, doors and mouldings', dated='about 1902', library='University of Washington Libraries, CUR236',
    notes='The mill at Seventh and Bradford in South Seattle, by Asahel Curtis, looking north-west over its lumber yard. The sign on the gable says sash, doors and mouldings. '
          'It is the saw mill of 1889, with barrels of water on the ridge against sparks. The white building at the right is its planing mill, shorter than on the map of 1904. '
          'Two men handle long boards at the lower left. The library says about 1907, but the plate is number 2788, and 1771 of the same series is of 1901.')
# The south west corner of the mill in the walk, the way of its long side, and the height of Seventh.
FOOT, EAST, STREET = np.array([-1726.17, -4022.29]), np.radians(-31.578), -53.2


def on_sheet(x, y):
    return (x-328)/13.9, (1085-y)/13.9


def in_walk(p):
    c, s = np.cos(EAST), np.sin(EAST)
    return np.array([FOOT[0]+c*p[0]-s*p[1], FOOT[1]+s*p[0]+c*p[1], STREET+p[2]])


LONG, DEEP = on_sheet(990, 930)
PLANING = dict(west=on_sheet(812, 588)[0], east=on_sheet(1074, 588)[0], south=on_sheet(812, 588)[1], north=on_sheet(812, 75)[1])
# Name: first guess and how far it may lie from it, in metres.
K = dict(
    eave=(8, 3), ridge=(11, 3), eave_out=(.5, .3), east_out=(.5, .4), west_out=(.5, .4), west=(0, 12), window=(44, 3), pitch=(4.5, 1),
    planing_eave=(4.5, 2), planing_ridge=(8, 3), planing_out=(.4, .3), planing_north=(PLANING['north'], 12), platform=(1.8, 1), platform_east=(56.8, 3), platform_south=(.4, 1.5),
    south_stack=(25, 6), north_stack=(27, 8), store_east=(6, 6), store_south=(-7.55, 5), store_high=(6, 2), store_low=(5, 2))
# Pixels of the upper windows from east to west. The fourth is the door for boards.
WINDOWS = (421, 384, 347.5, 317, 284, 255, 228, 202.5, 179, 156.5)


def places(s):
    """Points of the mill with their pixels and how well those are read, and upright edges with a pixel on each."""
    o, p = s['eave_out'], s['planing_out']
    middle = (PLANING['west']+PLANING['east'])/2
    points = {
        'eave, south east': ((LONG+s['east_out'], -o, s['eave']), (445, 189.5, 1.5)), 'eave, north east': ((LONG+s['east_out'], DEEP+o, s['eave']), (526, 189, 1.5)),
        'east peak': ((LONG+s['east_out'], DEEP/2, s['ridge']), (488, 148.5, 1.5)), 'west peak': ((s['west']-s['west_out'], DEEP/2, s['ridge']), (189, 168, 2)),
        'eave, south west': ((s['west']-s['west_out'], -o, s['eave']), (141, 198, 1.5)),
        'planing mill, south peak': ((middle, PLANING['south']-p, s['planing_ridge']), (601, 190, 2)), 'planing mill, eave': ((PLANING['east']+p, PLANING['south']-p, s['planing_eave']), (697, 236, 2)),
        'planing mill, north peak': ((middle, s['planing_north']+p, s['planing_ridge']), (687, 189, 3)),
        'platform, south east': ((s['platform_east'], s['platform_south'], s['platform']), (541, 275, 4)), 'platform, north east': ((s['platform_east'], DEEP, s['platform']), (604, 266.5, 3)),
        'south stack': ((*on_sheet(505, 690), s['south_stack']), (353.5, 109, 2)), 'north stack': ((*on_sheet(507, 619), s['north_stack']), (375.7, 85, 2)),
        'storage, south east': ((s['store_east'], s['store_south'], s['store_high']), (60, 210, 3)), 'storage, south west': ((s['store_east']-6, s['store_south'], s['store_low']), (27, 226, 3)),
        'storage, north east': ((s['store_east'], 0, s['store_high']), (128, 208, 5))}
    upright = [('corner, south east', (LONG, 0), (445.5, 200)), ('corner, south east', (LONG, 0), (445, 250)), ('corner, north east', (LONG, DEEP), (519, 195)), ('corner, north east', (LONG, DEEP), (518.5, 212)),
               ('corner, south west', (s['west'], 0), (146, 215)), ('planing mill, corner', (PLANING['east'], PLANING['south']), (695, 240)),
               *((f'window {i+1}', (s['window']-s['pitch']*i, 0), (u, 200)) for i, u in enumerate(WINDOWS))]
    return points, upright


class Fit:
    def see(self, q, at):
        return through(axes(q), q[6], SIZE, np.array(at, float)-q[:3], (.5, q[7]))

    def errors(self, q):
        """Mark by mark: its name, how far it is off in pixels, and the pixels that count as one."""
        points, upright = places(dict(zip(K, q[8:])))
        for name, (at, (u, v, sure)) in points.items():
            for e in self.see(q, [at])[0]-(u, v):
                yield name, e, sure
        for name, at, (u, v) in upright:
            a, b = self.see(q, [(*at, 1), (*at, 5)])
            yield name, a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1])-u, 1.5

    def misses(self, q):
        return np.array([e/sure for _, e, sure in self.errors(q)]+tied(q[8:], K)[1]+[(q[7]-.49)/.3, q[4]/.012, q[5]/.02])

    def solve(self):
        x, y = LONG+30, -45
        self.found = least_squares(self.misses, [x, y, 9, np.arctan2(5-y, 38-x), 0, 0, 800, .45, *(k[0] for k in K.values())], x_scale='jac', loss='soft_l1', f_scale=2, max_nfev=500)
        return self


def main(write, scan=None):
    fit = Fit().solve()
    q, dev = fit.found.x, spread(fit.found)
    print('camera', q[:3].round(2), '±', dev[:3].round(2), 'yaw tilt roll', q[3:6].round(4), 'lens', round(np.degrees(2*np.arctan(SIZE[0]/2/q[6])), 1), 'middle of the plate at', round(q[7], 3))
    for k, v, d in zip(K, q[8:], dev[8:]):
        print(f'  {k:16}{v:8.2f} ± {d:.2f}')
    off = [(abs(e), name) for name, e, _ in fit.errors(q)]
    print(len(off), f'readings, middle {np.median([e for e, _ in off]):.1f} px, worst {max(off)[0]:.1f} px at {max(off)[1]}')
    p = np.array([*in_walk(q[:3]), q[3]+EAST, *q[4:7]])
    row = entry('EK', p, {k: (in_walk(at), seen[:2]) for k, (at, seen) in places(dict(zip(K, q[8:])))[0].items()}, SIZE, SOURCE, -2501, centre=(.5, float(q[7])), **WORDS)
    print('EK', p[:3].round(2), row['rms'], 'px at 900 wide')
    if write:
        with Image.open(scan) as im:
            assert im.size == SIZE, im.size
            im = im.convert('RGB')
            im.save(PUBLIC/'survey/later/EK.jpg', quality=90, optimize=True)
            im.thumbnail((248, 170))
            im.save(PUBLIC/'survey/thumb/EK.jpg', quality=78)
        later_photographs.write([k for k in later_photographs.stored() if k['letter'] != 'EK']+[row | dict(size=list(SIZE))])
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv, next((a for a in sys.argv[1:] if a != '--write'), None))
