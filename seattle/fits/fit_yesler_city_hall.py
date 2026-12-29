"""The camera of EP, City Hall and Yesler Way from the Seattle National Bank, and what it measures.

    python3 -m seattle.fits.fit_yesler_city_hall            prints the camera and how far each corner is off
    python3 -m seattle.fits.fit_yesler_city_hall --write    puts it into the photographs too

fit_city_hall.py solved EP from the hall alone, 150 m away. That left its place open by 16 m along the
line of sight, and the stores in the foreground stood 30 to 45 pixels beside their place. Here 27
corners of buildings on the Sanborn map of 1893 are added, from the saloon in front, 65 m off, to
the houses below the court house, 480 m off. The map has no heights, so for these only the place
across the picture counts, except for the roof of the saloon, whose west and east edge have one
height each that the fit may choose.

The place falls on the east wall of the Seattle National Bank Building over the alley, at its top
floor. The picture was surely taken from there, and the wall holds the camera to half a metre.

The sheet with the block south of Yesler and the one with the block east of City Hall lie a little
beside the others, so each may move as a whole. Turner Hall was 3 m off in ET as well, see
docs/research/yesler-city-hall.md.

The scan is a better copy of the same print, 1400 pixels wide. All pixels here are of that one.
"""
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, project, spread
from seattle.paths import PUBLIC
from seattle.tools import later_photographs

SIZE = np.array([1400, 883])
# What fit_city_hall.py reads in EP on the hall and on the new court house: place, pixels.
HALL = [
    ('eave, north west', (-113.434, -703.142, -22.17), 280, 428.2), ('eave, south west', (-113.935, -717.003, -22.17), 457.9, 428.2),
    ('eave of the tower, north west', (-114.746, -707.838, -19.465), 345.3, 393.2), ('eave of the tower, south west', (-114.907, -712.301, -19.465), 399.6, 394.3),
    ('main floor, north', (-112.732, -703.897, -31.591), 293.4, 544.5), ('main floor, south', (-113.18, -716.298, -31.591), 444.5, 543.7),
    ('roof of the porch, north', (-116.015, -707.462, -27.459), 335.4, 493.5), ('roof of the porch, south', (-116.202, -712.622, -27.459), 404.8, 494.7),
    ('cornice of the passage, south', (-113.34, -723.79, -27.109), 533.2, 491.2), ('cornice of the stable, south', (-113.622, -731.586, -30.23), 628.5, 528.5),
    ('tip of the court house', (316.4, -840, 79.6), 671.4, 91), ('peak of its portico', (298.5, -839.8, 50.8), 676.7, 166.8)]
# Name, sheet, east and north on the map, height or name of a level line, pixels across and down, pixels and metres that count as one.
TOWN = [
    ('Tyee Saloon, roof, north west', 0, -189.3, -708.2, 'front', 441, 767, 2, .6), ('Tyee Saloon, roof, south west', 0, -200.2, -723.6, 'front', 893, 795, 2, .6),
    ('Tyee Saloon, roof, south east', 0, -171.8, -741.4, 'back', 1015, 677, 2, .6), ('Tyee Saloon, roof, north east', 0, -161.7, -725.1, 'back', 702, 664, 2, .6),
    ('Tyee Saloon, iron column', 0, -188.8, -708.8, -38., 453, None, 3, .5), ('Tyee Saloon, wall, south west', 0, -199.8, -723.8, -38., 892, None, 2, .5),
    ('hardware store, north west', 0, -157.8, -728.6, -37., 726, None, 2, .5), ('hardware store, south west', 0, -167.6, -743.4, -37., 1036, None, 2, 1.2),
    ('party wall, 315 Yesler', 0, -144.3, -737.3, -34., 805, None, 3, .5), ('meat market, back', 0, -152.2, -754.8, -36., 1071, None, 3, .6),
    ('dwelling on the alley, north', 0, -172.2, -751.2, -38., 1160, None, 2, .6), ('dwelling on the alley, west', 0, -175, -755.8, -38., 1264, None, 2, .6),
    ('410 Yesler, south west', 1, -73.7, -758.7, -22., 772, None, 3, .6), ('dwelling behind it, north west', 1, -46.1, -743.2, -22., 593, None, 2, .6),
    ('Turner Hall, south west', 1, -54.5, -741.9, -15., 588, None, 2, .7),
    ('tenements, 400 Fourth, north west', 2, -16.5, -759.5, -8., 676, None, 2, .6), ('tenements, 400 Fourth, south west', 2, -16.5, -776.6, -8., 790, None, 2, .6),
    ('Lutz House, north west', 2, 81.2, -770.8, 0., 604, None, 2, .6), ('Lutz House, south west', 2, 81, -779.9, 0., 652, None, 2, .6), ('Lutz House, north east', 2, 97.2, -771, 0., 590, None, 2, .8),
    ('The Clifton, south west', 2, -47.3, -843.1, -20., 1318, None, 2.5, .7), ('The Clifton, kitchen, north west', 2, -39, -831.4, -20., 1213, None, 2.5, .7),
    ('523 Terrace, north west', 2, 139.2, -804, 10., 694, None, 4, 1.), ('611 Terrace, south west', 2, 204.8, -814.1, 20., 676, None, 2.5, .8), ('611 Terrace, north west', 2, 204.8, -803.7, 20., 633, None, 2.5, .8),
    ('house on Sixth, north west', 2, 147.6, -771.6, 3., 549, None, 2.5, .8), ('house on Sixth, south west', 2, 147.6, -781, 3., 590, None, 2.5, .8)]
LEVELS = ['front', 'back']
# The east wall of the Seattle National Bank Building: a corner, and the way out of it.
WALL = np.array([-244.8, -672.8]), np.array([.842, -.54])


def parts(q):
    """Camera, middle of the plate from above, the two heights, the shift of each sheet, the shift of each corner."""
    return q[:7], q[7], dict(zip(LEVELS, q[8:10])), np.r_[q[10:14], 0, 0].reshape(3, 2), q[14:].reshape(-1, 2)


def rows(q):
    """Name, how far off across and down, and how many pixels count as one."""
    cam, middle, levels, sheets, moved = parts(q)
    see = lambda at: project(cam, at, SIZE, (.5, middle))[0]
    for name, at, u, v in HALL:
        yield name, see(at)-(u, v), 2.5, at, (u, v)
    for (name, sheet, x, y, z, u, v, sure, _), step in zip(TOWN, moved):
        at = np.r_[np.array([x, y])+sheets[sheet]+step, levels.get(z, z)]
        a = see(at)
        yield name, np.array([a[0]-u, a[1]-v if v else 0]), sure, at, (u, v or a[1])


def misses(q):
    cam, middle, _, sheets, moved = parts(q)
    out = [e/sure for _, err, sure, *_ in rows(q) for e in err]
    out += list((moved/np.array([t[-1] for t in TOWN])[:, None]).ravel())+list(sheets[:2].ravel()/1.5)
    return np.array(out+[(middle-.5)/.1, cam[5]/.02, ((cam[:2]-WALL[0])@WALL[1]-.3)/.5])


def solve():
    q = np.r_[-261, -698.6, -18.5, -.26, 0, 0, 1790, .5, -34, -34.6, np.zeros(4+2*len(TOWN))]
    return least_squares(misses, q, x_scale='jac', loss='soft_l1', max_nfev=500)


def main(write):
    found = solve()
    cam, middle, levels, sheets, moved = parts(found.x)
    print('camera', cam[:3].round(2), '+-', spread(found)[:3].round(2), 'yaw, tilt, roll', np.degrees(cam[3:6]).round(2), 'lens', np.degrees(2*np.arctan(SIZE[0]/2/cam[6])).round(2), 'middle', round(middle, 3))
    print('roof of the saloon', {k: round(float(z), 2) for k, z in levels.items()}, 'sheets moved', sheets[:2].round(2).tolist())
    picks, off = {}, []
    for (name, err, _, at, pixel), step in zip(rows(found.x), [None]*len(HALL)+list(moved)):
        print(f'  {name:36}{err[0]:7.1f}{err[1]:7.1f}', '' if step is None else f'   {step.round(2)} m beside the map')
        picks[name] = at, pixel
        off.append(np.hypot(*err))
    print(f'middle {np.median(off):.1f} px of 1400, rms {np.sqrt(np.mean(np.square(off))):.1f}')
    if not write:
        return
    old = next(q for q in later_photographs.stored() if q['letter'] == 'EP')
    row = entry('EP', cam, picks, SIZE, old['source'], -3001, centre=(.5, float(middle)), **{k: old[k] for k in ('title', 'dated', 'library', 'notes')})
    print('EP', len(row['marks']), 'marks', row['rms'], 'px at 900 wide')
    from PIL import Image
    with Image.open(PUBLIC/'survey/later/EP.jpg') as im:
        assert im.size == tuple(SIZE), im.size
        im.thumbnail((248, 170))
        im.convert('RGB').save(PUBLIC/'survey/thumb/EP.jpg', quality=78)
    later_photographs.write([row | dict(size=SIZE.tolist()) if q['letter'] == 'EP' else q for q in later_photographs.stored()])


if __name__ == '__main__':
    main('--write' in sys.argv)
