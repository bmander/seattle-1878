"""The camera of GY, Jefferson Street from Third, and where the fronts beside the City Hall stand.

    python3 -m seattle.fits.fit_jefferson_street                  prints the camera, the fronts and how far each mark is off
    python3 -m seattle.fits.fit_jefferson_street --write SCAN     puts it into the photographs, SCAN is turner-hall-jef-st-web21.jpg

The courses of clapboard on the north wall of the hall run to a point 1700 pixels left of the middle
of the picture, and those on the side of the German House, at a right angle to them, run level.
So the copy is the right part of a wider plate, and `centre` lies off its left edge.

The hall gives the scale: the near windows of its north side, 0.95 by 2.65 metres, its corner and its
eave. The slopes of the clapboards, read by comparing columns of pixels, give the direction. Behind
the hall the plan of the map counts to half a metre, how far the walls lie east, and two heights that
EP and ET have both. The camera comes out 6 metres behind the front that the stores at 501
and 503 Third have on the map of 1893. The map of 1905 has that lot empty. Held to the walk before it, the camera
puts Turner Hall 59 pixels too low, not 32. How far the fronts stand back from the street is an answer here, held to a metre
by the map and by the north end of Turner Hall in EP.
"""
import json
import sys
from math import cos, radians, sin

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, project, spread
from seattle.paths import DATA, PUBLIC

SIZE = np.array([1000, 800])
AT, TURN, FLOOR = np.array([-97.48, -710.53]), radians(268.11), -31.6


def hall(u, v, z):
    """A place in the frame of the City Hall: u along its front from the north corner, v into the building, z over its floor."""
    a, b = u-6.2, v-15.555
    return np.array([AT[0]+a*cos(TURN)-b*sin(TURN), AT[1]+a*sin(TURN)+b*cos(TURN), FLOOR+z])


# Middle across, height and slope of the clapboards: north wall of the hall, 317 Jefferson, Turner Hall.
EAST = [(963, 155, -.3967), (963, 205, -.362), (963, 255, -.33), (963, 305, -.2918), (963, 355, -.2586), (963, 405, -.2311), (963, 455, -.201), (963, 505, -.1725),
        (963, 555, -.1418), (963, 605, -.1104), (963, 650, -.0883), (480, 235, -.4671), (480, 275, -.4406), (480, 345, -.3824), (480, 385, -.3483), (363, 320, -.4258), (363, 380, -.3739)]
# The west side of the German House.
SOUTH = [(795, y+35, s) for y, s in ((215, .0176), (260, .0154), (305, .0132), (350, .0162), (395, .0169), (440, .0147), (485, .0132), (530, .0125), (575, .0118))]
FREE = ('Turner Hall stands back', '317 stands back', '315 stands back', 'window, east', 'window, up', 'inner bay of Turner Hall', 'outer bay')


def marks(s):
    """Name, place, pixels, how many pixels count as one."""
    turner, lodging, german, dv, dz, a, b = s
    out = [(f'{name} window of the north side, {w}', hall(0, v+dv, z+dz), p, (2, 2)) for name, up, low, px in (
        ('upper', 7.85, 5.2, ((894.5, 196), (921, 186.5), (889.5, 358), (918, 350.5))), ('lower', 3.13, .88, ((889, 478), (916, 472), (884, 620), (912, 616))))
        for (w, v, z), p in zip((('top east', 30.075, up), ('top west', 29.125, up), ('foot east', 30.075, low), ('foot west', 29.125, low)), px)]
    return out+[
        ('City Hall, north east corner, high', hall(0, 31.11, 8.7), (853, 140), (2, None)), ('City Hall, north east corner, low', hall(0, 31.11, 0), (843, 650), (2, None)),
        ('City Hall, eave, north east', hall(-.73, 31.84, 9.45), (804, 98), (6, 3)),
        ('Turner Hall, east corner', hall(turner, 79.7, 6), (234, 330), (6, None)), ('Turner Hall, west corner', hall(turner, 60.9, 11.5), (449, 185), (7, None)),
        ('Turner Hall, top of the front', hall(turner, 70.3, 16.5), (341, 72), (6, 11)),
        ('Turner Hall, outer window, east', hall(turner, 70.3+b, 6), (256, 360), (2, None)), ('Turner Hall, inner window, east', hall(turner, 70.3+a, 6), (281.5, 355), (2, None)),
        ('Turner Hall, door', hall(turner, 70.3, 3), (326.5, 460), (3, None)), ('Turner Hall, inner window, west', hall(turner, 70.3-a, 6), (381, 320), (2, None)),
        ('317 Jefferson, ridge', hall(lodging, 53.6, 11.4), (470, 164), (7, 13)),
        ('317 Jefferson, east corner', hall(lodging, 58.1, 8), (403, 280), (7, None)), ('317 Jefferson, west corner', hall(lodging, 49.1, 8), (541, 280), (7, None)),
        ('German House, west corner', hall(german, 36.9, 5), (732, 330), (8, None))]


def slopes(p, middle):
    turn = axes(p)
    for way, rows, sure in ((hall(0, 1, 0)-hall(0, 0, 0), EAST, .006), (hall(1, 0, 0)-hall(0, 0, 0), SOUTH, .003)):
        a, b, c = turn@way
        for x, y, s in rows:
            yield ((-p[6]*b+(SIZE[1]*middle[1]-y)*c)/(p[6]*a+(SIZE[0]*middle[0]-x)*c)-s)/sure


def off(q):
    p, middle, s = q[:7], q[7:9], q[9:]
    out = list(slopes(p, middle))
    for _, at, seen, sure in marks(s):
        e = project(p, at, SIZE, middle)[0]-seen
        out += [d/k for d, k in zip(e, sure) if k]
    return np.array(out+[(s[0]-.6)/1, (s[1]-.3)/.7, (s[2]-.3)/.7, s[3]/.4, s[4]/.15, p[5]/.03])


def solve():
    q = np.r_[hall(-26, -27, -2.8), radians(-1.9), .03, 0, 3500, -.6, 1.1, 1, .3, .3, 0, 0, 4.6, 7.3]
    return least_squares(off, q, x_scale='jac', loss='soft_l1', max_nfev=800)


SOURCE = 'https://pauldorpat.com/wp-content/uploads/2010/04/turner-hall-jef-st-web21.jpg'
WORDS = dict(title='Jefferson Street east from Third, with Turner Hall', dated='about 1900', library='Copy by Paul Dorpat, Seattle Now & Then',
             notes='The corner of the City Hall is at the right. Then come the German House with its two bay windows and a board that offers meals for 15 cents, a lodging house, and Turner Hall under a curved gable with balls. '
                   'The copy is the right part of a wider picture.')


def main():
    r = solve()
    q, sd = r.x, spread(r)
    print('camera', q[:7].round(3).tolist(), '+-', sd[:3].round(1).tolist(), 'centre', q[7:9].round(3).tolist())
    for name, value, e in zip(FREE, q[9:], sd[9:]):
        print(f'  {name:26s}{value:6.2f} +- {e:.2f}')
    picks = {}
    for name, at, seen, sure in marks(q[9:]):
        e = project(q[:7], at, SIZE, q[7:9])[0]-seen
        print(f'  {name:46s}{e[0]:6.1f}{e[1]:7.1f}' if sure[1] else f'  {name:46s}{e[0]:6.1f}')
        if sure[1] and sure[1] < 10:
            picks[name] = (at, seen)
    if '--write' not in sys.argv:
        return
    from PIL import Image
    row = entry('GY', q[:7], picks, size=SIZE, source=SOURCE, first=-7101, centre=tuple(q[7:9].tolist()), **WORDS)
    with Image.open(sys.argv[-1]) as im:
        im = im.convert('RGB')
        assert im.size == tuple(SIZE), im.size
        im.save(PUBLIC/'survey/later/GY.jpg', quality=90, optimize=True)
        row['size'] = im.size
        im.thumbnail((248, 170))
        im.save(PUBLIC/'survey/thumb/GY.jpg', quality=78)
    path = DATA/'later/photographs.json'
    photos = [p for p in json.loads(path.read_text())['photos'] if p['letter'] != 'GY']+[row]
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(p, ensure_ascii=False) for p in photos)+'\n]}\n')
    print('rms', row['rms'])


if __name__ == '__main__':
    main()
