"""Solve the school of the Holy Names on Second, "Yesler's College", and the Pavilion south of Seneca.

    python3 -m seattle.fits.fit_yesler_college     both buildings, the errors, and the corner of Second and Seneca

CO, CU, CP, CI, CK, Z and CF see the school from all sides but the south. Each view may shift by a few
pixels, because the cameras rest on points elsewhere. The largest shift is 5 px in CU. The maps hold the
size and the bearing loosely. The Pavilion is then solved with the shifts of the school.

The last part takes a photograph without a camera, the house of John Suffern from the crossing of Second
and Seneca (pauldorpat.com, 1 July 2012). Eight upright lines of the house (S262) give its standpoint, and
that gives the fence and the two maples. Pixels are those of the print at 2000 wide.

The records are PK0837 and CO0016, the models src/later/landmarks/yesler-college.js and pavilion.js.
"""
import numpy as np
from scipy.optimize import least_squares

from seattle.tools.photo_desk import Desk

LETTERS = ['CO', 'CU', 'CP', 'CI', 'CK', 'Z', 'CF']
# In pixels of the scans. None leaves one coordinate out.
SCHOOL = {
    'CO': {'wall ne': (407.5, 522.5), 'wall nw': (501.3, 518.5), 'eave nw': (501.5, 515.5), 'eave ne': (383, 520),
           'ridge w': (471, 502.5), 'ridge e': (431, 504), 'belfry': (449, 473)},
    'CU': {'wall ne': (510.5, 606), 'wall nw': (591.5, 605.5)},
    'CP': {'wall ne': (667, 317.5), 'wall nw': (708, 317), 'eave ne': (656.5, 316), 'belfry': (686, 295.5),
           'ridge e': (678.5, 309.8), 'ridge w': (691.5, 309.5)},
    'CI': {'wall ne': (1030, 295), 'belfry': (1058, None)},
    'CK': {'wall ne': (407.8, 535.3), 'wall nw': (448.7, 535), 'belfry': (428, None)},
    'Z': {'wall ne': (248.5, 522), 'wall nw': (303.5, 520), 'gallery': (239, None)},
    'CF': {'eave sw': (17, None), 'ridge w': (30, 247), 'belfry': (35.7, 230)}}
FIELDS = ['x', 'y', 'long', 'wide', 'turn', 'eave', 'rise', 'gallery', 'over', 'belfry', 'ridge west', 'ridge east', 'belfry east']
# From the maps of 1884 and 1888: size, bearing, depth of the gallery, and a usual eave.
PRIOR = {'long': (15.3, .4), 'wide': (11.2, .4), 'turn': (-.0175, .003), 'gallery': (2.2, .4), 'over': (.5, .2)}
HALL = {
    'CO': {'ridge w': (510, 467.5), 'ridge': (None, 472), 'wall nw': (515.5, 497.3), 'foot nw': (515.5, 525.5), 'foot': (None, 532)},
    'CP': {'ridge w': (712.5, 296), 'wall nw': (716, 308.3), 'foot nw': (715.5, 320)},
    'CU': {'wall nw': (645, 601)},
    'CK': {'ridge w': (467.5, 517.7), 'wall nw': (468.7, 529.4), 'foot nw': (468.7, 543.2)}}
# Upright lines of the Suffern house: x, y and the pixel.
HOUSE = [(-229.2, -28, 592), (-229.2, -20.2, 1188), (-238.5, -28, 370), (-244.1, -26.45, 312),
         (-227.52, -20.35, 1235), (-227.52, -22.85, 1058), (-227.52, -25.35, 875), (-227.52, -27.85, 678)]


def frame(x, y, turn):
    c, s = np.cos(turn), np.sin(turn)
    return lambda u, v, z: (x+u*c-v*s, y+u*s+v*c, z)


def school(q):
    at, a, b = frame(q['x'], q['y'], q['turn']), q['long']/2, q['wide']/2
    west, east, side, top = -a-q['over'], a+q['gallery']+q['over'], b+q['over'], q['eave']+q['rise']
    return {'wall ne': at(a, b, q['eave']), 'wall nw': at(-a, b, q['eave']), 'eave nw': at(west, side, q['eave']), 'eave ne': at(east, side, q['eave']),
            'eave sw': at(west, -side, q['eave']), 'gallery': at(a+q['gallery'], b, q['eave']), 'ridge w': at(q['ridge west'], 0, top),
            'ridge e': at(q['ridge east'], 0, top), 'belfry': at(q['belfry east'], 0, q['belfry'])}


def hall(p):
    x, y, long, wide, turn, eave, rise, foot = p
    at = frame(x, y, turn)
    return {'ridge w': at(-long/2, 0, eave+rise), 'ridge': at(0, 0, eave+rise), 'wall nw': at(-long/2, wide/2, eave), 'foot nw': at(-long/2, wide/2, foot), 'foot': at(8, wide/2, foot)}


def errors(desks, picks, points, shift):
    out = []
    for letter, marks in picks.items():
        for name, seen in marks.items():
            drawn = desks[letter].px([points[name]])[0]+shift[letter]
            out += [(letter, name, axis, a-b) for axis, a, b in zip('uv', drawn, seen) if b is not None]
    return out


def solve(desks):
    n = len(FIELDS)
    shifts = lambda q: {l: q[n+2*i:n+2*i+2] for i, l in enumerate(LETTERS)}

    def residual(q):
        fit = dict(zip(FIELDS, q))
        return np.r_[[e[3] for e in errors(desks, SCHOOL, school(fit), shifts(q))], q[n:]/1.5, [(fit[k]-a)/b for k, (a, b) in PRIOR.items()]]
    start = [-237.2, -1.7, 15.3, 11.2, -.01, -21.4, 2, 2.2, .5, -15.2, -3, 3, 0]
    q = least_squares(residual, np.r_[start, np.zeros(2*len(LETTERS))], loss='soft_l1', f_scale=1.5).x
    fit, shift = dict(zip(FIELDS, q)), shifts(q)

    def rest(p):
        return np.r_[[e[3] for e in errors(desks, HALL, hall(p), shift)], (p[2]-36.8)/.3, (p[3]-18.4)/.3, (p[4]+.017)/.004, (p[1]+94.6)/.5, p[0]+242.6]
    p = least_squares(rest, [-243, -94.6, 36.8, 18.4, -.017, -19, 5, -25], loss='soft_l1', f_scale=1.5).x
    return fit, shift, p


def corner(lens=2600):
    """The standpoint of the photograph of the Suffern house, and a line through a pixel on a line of x."""
    seen = lambda q, x, y: 1000+lens*np.tan(q[2]-np.arctan2(y-q[1], x-q[0]))
    q = min((least_squares(lambda q: [seen(q, x, y)-u for x, y, u in HOUSE], [x, y, a]) for x in (-215, -190) for y in (-38, -48) for a in (2.35, 2.6)), key=lambda s: s.cost).x
    return q, lambda u, x: q[1]+(x-q[0])*np.tan(q[2]-np.arctan((u-1000)/lens))


def main():
    desks = {letter: Desk(letter) for letter in LETTERS}
    fit, shift, p = solve(desks)
    print('School  ', ', '.join(f'{k} {v:.2f}' if k != 'turn' else f'turn {np.degrees(v):.2f}°' for k, v in fit.items()))
    print('Pavilion', ', '.join(f'{k} {v:.2f}' for k, v in zip(['x', 'y', 'long', 'wide', 'turn', 'eave', 'rise', 'foot'], [*p[:4], np.degrees(p[4]), *p[5:]])))
    for name, rows in (('School', errors(desks, SCHOOL, school(fit), shift)), ('Pavilion', errors(desks, HALL, hall(p), shift))):
        for letter in LETTERS:
            if part := [e for e in rows if e[0] == letter]:
                worst = max(part, key=lambda e: abs(e[3]))
                print(f'  {name:<8} {letter:<3} shifted {shift[letter].round(1)}  rms {np.sqrt(np.mean([e[3]**2 for e in part])):.1f} px, worst {worst[3]:+.1f} at {worst[1]}')
    for lens in (1800, 2600, 3500):
        q, on = corner(lens)
        print(f'Corner of Seneca, lens {lens}: camera {q[:2].round(1)}, fence corner y {on(650, -225):.1f}, gate {on(1222, -225):.1f}, maples {on(735, -221.8):.1f} and {on(1942, -221.8):.1f}')


if __name__ == '__main__':
    main()
