"""The camera of the only photograph of Yesler's cookhouse, and the sizes of what it shows.

    python3 -m seattle.fits.fit_cookhouse          the solution and its checks
    python3 -m seattle.fits.fit_cookhouse FOLDER   the same, and the entry DE of the walk

FOLDER holds the scan of Paul Dorpat's article under the name it has there:
https://pauldorpat.com/2011/11/19/seattle-now-then-new-land-north-of-the-columbia/

No map shows the building and no other photograph in the walk does. The scale comes from a newspaper
of 30 July 1866, which calls it "about twenty-five feet square". The camera, the height, the pitch and
the proportions come out of the photograph together. What runs along the street has one vanishing
point and what runs away from it another, also on the houses beside it.

The place comes from documents. Hanford put the cookhouse on the west side of Commercial Street, on the
second lot south of Mill, and Greg Lange confirmed it (see the article). The four lots of the block are
60 feet each: from the south line of Mill the maps of 1888 and 1893 have walls at 55 and 73 to 74 m.

Pixels are those of the scan, 1200 x 826. The print of the University of Washington (SEA1352) shows
more on both sides. `wide` turns a pixel of it into one of the scan, to 0.9 px. A third print, in an album of
Thomas Prosch (PSE051), shows still more. Its sky is painted over the upper floor of the house to the south.
"""
import json
import sys
from math import atan, atan2, degrees
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.builders.pioneer_place import world
from seattle.fits.fit_kikisoblu import entry, project, ray, spread, tied
from seattle.paths import DATA, PUBLIC

ARTICLE = 'https://pauldorpat.com/2011/11/19/seattle-now-then-new-land-north-of-the-columbia/'
SCAN, SIZE = '1-yeslers-cookhouse-main1.jpg', (1200, 826)
WIDE = np.array([[1.89636630, .000416931, -138.716889], [.0323116700, 1.90765327, -87.1596382], [.0000107855704, .0000610551853, 1]])

# The second lot in metres north of the middle of Mill, the west building line east of the middle of
# Commercial, and the ground of the walk before the wall, which is the street without its later plank
# walk. The north wall is put half a metre inside the lot. The ground rises to Mill, so that the camera,
# 2.0 m above the cookhouse, stands 1.3 m above its own ground, as on a tripod.
LOT, LINE, GROUND = (-27.4, -45.7), -11.3, -52.4
NORTH = LOT[0]-.5

# Guess and freedom of the sizes, in metres. A foot more or less for "about twenty-five feet".
SIZES = dict(wide=(7.62, .3), deep=(7.62, .3), eave=(3.3, 1), rise=(2.6, 1), front=(.3, .15), south=(.2, .15), north=(.1, .12))


def wide(x, y):
    a = WIDE@[x, y, 1]
    return tuple(a[:2]/a[2])


# In the frame of the building x runs north along its front from the south corner, y into it, z up.
STREET = [((480, 382), (880, 365)), ((480, 411), (900, 389)), ((480, 453), (900, 440)), ((480, 478), (900, 484)), ((570, 562), (750, 572)),
          ((480, 355.1), (910, 318)), ((720, 190.5), (1150, 137.2)),  # its eave and its ridge
          ((75, 206.5), (420, 166.5)), ((78, 219), (415, 187)), ((132, 367), (433, 344)), ((0, 646), (290, 672)), ((0, 444), (290, 441)),
          ((85, 397), (425, 378)),  # cornice, sills and porch of the house beside it
          ((1095, 233.7), (1198, 222.6))]  # the awning to the north
AWAY = [((1118, 240.9), (1183, 245.7)), ((1112, 317.1), (1186, 324.1)), ((960, 363.6), (1195, 370)), (wide(585, 217.7), wide(655, 218.4)),
        (wide(612, 193), wide(664, 196)), (wide(628, 169), wide(664, 172)), (wide(622, 177), wide(664, 180)), (wide(622, 201), wide(664, 203.5))]
UPRIGHT = [((473, 400), (473, 520)), ((197, 210), (197, 330)), (wide(589, 240), wide(589, 340)), ((1113, 250), (1109, 320)), ((466, 200), (466, 350))]
# The slope of the roof behind the ridge, of which only the top can be seen.
BEHIND = (wide(698, 107), wide(722, 127.5))


def seen(s):
    """Point, pixel and its error."""
    w, k = s['wide'], s['rise']/s['deep']*2
    top = s['eave']+s['front']*k+s['rise']
    return {
        'south end of the eave': ((-s['south'], -s['front'], s['eave']), (456, 357), 2), 'north end of the eave': ((w+s['north'], -s['front'], s['eave']), (922, 321), 2),
        'south end of the ridge': ((-s['south'], s['deep']/2, top), (668, 198), 2), 'north end of the ridge': ((w+s['north'], s['deep']/2, top), (1163, 139), 1.5),
        'foot of the north corner': ((w, 0, 0), (934, 695), 4)}


def solve(freedom=1.):
    """Camera x, y, z, yaw, tilt, roll, focal length, the sizes and the spread of all."""
    guess = {k: (a, b*(freedom if k in ('wide', 'deep') else 1)) for k, (a, b) in SIZES.items()}

    def misses(q):
        p, (s, held) = q[:7], tied(q[7:], guess)
        points, pixels, errors = zip(*seen(s).values())
        out = list((project(p, points, SIZE)-pixels).ravel()/np.repeat(errors, 2))
        k = s['rise']/s['deep']*2
        north, (a, b) = s['wide']+s['north'], np.array(BEHIND)
        way = (b-a)/np.hypot(*(b-a))
        off = project(p, (north, s['deep']/2+1.2, s['eave']+s['front']*k+s['rise']-1.2*k), SIZE)[0]-a
        out.append((off[0]*way[1]-off[1]*way[0])/2)
        out += [(project(p, (0, 0, 2), SIZE)[0, 0]-473)/2, (project(p, (s['wide'], 0, 2.6), SIZE)[0, 0]-925)/3]
        # How far a line is turned from its vanishing point, in degrees.
        for lines, i, w in ((STREET, 0, 1), (AWAY, 1, 1.2), (UPRIGHT, 2, 1.5)):
            for ends in lines:
                n = np.cross(*[ray(p, e, SIZE) for e in ends])
                out.append(degrees(n[i]/np.linalg.norm(n))/w)
        return np.r_[out, held, p[5]/.03, np.log(max(p[6], 99)/2000)/.6]

    best = min((least_squares(misses, np.r_[x, y, 2, atan2(2-y, 5-x), 0, 0, 2500, [a for a, _ in guess.values()]], loss='soft_l1', max_nfev=300,
                              x_scale=np.r_[2, 2, .5, .1, .05, .02, 300, [b for _, b in guess.values()]]) for x, y in ((14, -10), (24, -18))), key=lambda t: t.cost)
    return best.x[:7], tied(best.x[7:], guess)[0], spread(best)


def on(p, pixel, y=None, x=None):
    """The point behind a pixel on a wall along the street at y, or on one across it at x."""
    d = ray(p, pixel, SIZE)
    return p[:3]+d*((y-p[1])/d[1] if x is None else (x-p[0])/d[0])


def tall(p, foot, head):
    """How tall someone is who stands on the ground."""
    d, e = ray(p, foot, SIZE), ray(p, head, SIZE)
    return p[2]*(1-(e[2]/np.hypot(*e[:2]))/(d[2]/np.hypot(*d[:2])))


MEN = {'at the corner': ((915, 702), (915, 515)), 'second from the right': ((830, 712), (840, 510)), 'with the white shirt': ((517, 708), (517, 530)),
       'before the door': ((627, 717), (627, 533)), 'boy with the ball': ((308, 708), (308, 545))}


def scene(at, s):
    """From the frame of the building to that of the walk."""
    return np.array([*world(LINE-at[1], NORTH-s['wide']+at[0]), GROUND+at[2]])


WORDS = dict(
    title='Yesler’s cookhouse · Commercial Street', dated='about 1860', library='UW Libraries, SEA1352 · from Paul Dorpat',
    notes='Henry Yesler built the cookhouse of hewn logs in the winter of 1852–53, for the men of his steam mill. It was also a courthouse, a church, a hotel and a refuge. '
          'It came down in July 1866. This is its only known photograph. Paul Dorpat takes it for the work of E. A. Clark, who lived in the house beside it and died in April 1860. '
          'Thomas Prosch dates it 1860 in his album, and the library writes 1866 on this print. Most of the people here are Native, and perhaps worked for Yesler. None is named. '
          'The print has been retouched. The place follows Hanford and Greg Lange, the second lot south of Mill, good to a few metres. The model was measured from this picture, so it fits by itself.')


def main():
    p, s, sd = solve()
    print('camera', np.round(p[:3], 2), '±', np.round(sd[:3], 2), 'field', round(degrees(2*atan(600/p[6])), 1), 'focal length', round(p[6]), '±', round(sd[6]))
    print('sizes', {k: f'{v:.2f} ± {e:.2f}' for (k, v), e in zip(s.items(), sd[7:])})
    for name, (foot, head) in MEN.items():
        print('  ', name, round(tall(p, foot, head), 2), 'm')
    south, end = on(p, (121, 300), y=0), on(p, (466, 300), y=0)
    print('house to the south, front', np.round([south[0], end[0]], 2), 'post of its porch', np.round(on(p, (290, 672), x=-.3), 2))
    print('north store, corner', np.round(on(p, wide(763, 170), y=0), 2), 'end of its awning', np.round(on(p, (1091, 196), y=-2.6), 2))
    print('both houses take', round(s['wide']-south[0], 1), 'm of the lot of', round(LOT[0]-LOT[1], 1))
    q, t, _ = solve(10)
    print('with ten times the freedom:', {k: round(float(t[k]), 1) for k in ('wide', 'deep')}, 'camera', np.round(q[:3], 1))
    here = p.copy()
    here[:3] = scene(p[:3], s)
    # x of the building runs along the street, y away from it.
    along = scene((1, 0, 0), s)-scene((0, 0, 0), s)
    here[3] += atan2(along[1], along[0])
    row = entry('DE', here, {n: (scene(at, s), e) for n, (at, e, _) in seen(s).items()}, size=SIZE, source=ARTICLE, first=-501, **WORDS)
    print('in the walk', np.round(here[:3], 2), 'error at 900 wide', row['rms'])
    if len(sys.argv) < 2:
        return
    from PIL import Image
    with Image.open(Path(sys.argv[1])/SCAN) as im:
        assert im.size == SIZE, im.size
        im = im.convert('RGB')
        im.save(PUBLIC/'survey/later/DE.jpg', quality=88, optimize=True)
        row['size'] = im.size
        im.thumbnail((248, 170))
        im.save(PUBLIC/'survey/thumb/DE.jpg', quality=78)
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] != 'DE']+[row]
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')


if __name__ == '__main__':
    main()
