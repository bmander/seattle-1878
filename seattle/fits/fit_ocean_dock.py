"""The cameras of BW and CQ, solved together with the Ocean Dock and the City Dock.

    python3 -m seattle.fits.fit_ocean_dock             cameras, the two warehouses and the errors
    python3 -m seattle.fits.fit_ocean_dock --write     puts the pose of BW into the captions too

BW was taken from the gallery of the water tower at King Street, whose place and height
fit_king_street_tank.py gives. CQ keeps the pose it has: the fit moves it by less than its error. Viewfinder had seven marks in it, four of them the ridges of the two
warehouses, which only CQ and CO see as well and which it had put 6 px off. Here the warehouses are bodies:
the maps of 1884 and 1888 give their lengths and widths, the wharf sheet may slide and turn as a
whole, and eaves and ridges are free. CQ looks at the west side of the Ocean Dock, BW at the
south and east sides of both. The far shore of the Sound gives the level and the roll of BW.

Pixels are those of the scans here, BW 1800 x 1080 and CQ 1200 x 526. HELD points never enter the fit.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import project
from seattle.paths import DATA
from seattle.tools import later_photographs

DECK, SEA = -51.6, -54.65
SIZES = {'BW': np.array([1800, 1080.]), 'CQ': np.array([1200, 526.])}
# The gallery of the tower: its middle, and an eye 1.7 m over its floor.
TOWER, NEAR = (-615.0, -882.6, -38.1), (1.7, 1.7, .4)

# x and y of the south-west corner, the direction of the west wall, then sizes and heights in metres.
OCEAN = dict(x=(-688.1, 8), y=(-576.4, 8), turn=(56.9, 2.5), long=(53.3, 1), wide=(30.5, .6), eave=(-46.6, 3), ridge=(-40, 4), gables=(.6, .3), eaves=(.6, .3))
CITY = dict(x=(-711.4, 8), y=(-674.5, 8), turn=(57.8, 2.5), long=(61., 1), wide=(18., .8), eave=(-46.6, 3), ridge=(-42, 4), gables=(.6, .3), eaves=(.6, .3),
            south=(48.3, 1), south_wide=(11.8, .6), north=(49.4, 1), north_wide=(12.2, .6), ell_eave=(-47, 2), ell_ridge=(-44, 2))
BODIES = {'ocean': OCEAN, 'city': CITY}
# Body, place, pixel across, pixel down. None is not read.
PICKS = {
    'BW': [
        ('ocean', 'ridge s', 819, 557), ('ocean', 'ridge n', 1066, 557.5), ('ocean', 'tip ne', 1142.5, 607.8), ('ocean', 'wall ne', 1137, None), ('ocean', 'foot ne', 1137.5, 634.3),
        ('city', 'tip sw', 295.5, 640), ('city', 'ridge s', 351, 599), ('city', 'valley s', 410, 650), ('city', 'wall sw', 307, None),
        ('city', 'south tip s', 614, 660), ('city', 'south ridge', 675, 621), ('city', 'south wall s', 614.7, None),
        ('city', 'north tip s', 969, 645), ('city', 'north ridge', 1013, 613.3), ('city', 'north wall s', 969.8, None), ('city', 'north wall n', 1042, None)],
    'CQ': [
        ('ocean', 'tip nw', 933, 334.5), ('ocean', 'ridge n', 1027, 276.3), ('ocean', 'wall nw', 935, None)]}
# Lines: a point seen, and the edge of the body that it lies on.
EDGES = {
    'BW': [('ocean', 'ridge s', 'tip se', 893, 607.6), ('ocean', 'ridge s', 'tip se', 860, 584.5), ('ocean', 'ridge s', 'tip sw', 764, 592), ('ocean', 'tip se', 'tip ne', 1020, 608.8),
           ('ocean', 'ridge s', 'ridge n', 940, 556.5), ('city', 'eave e s', 'eave e n', 703, 636), ('city', 'eave e s', 'eave e n', 757, 634.3), ('city', 'ridge s', 'ridge n', 720, 593.6), ('city', 'ridge s', 'ridge n', 560, 596)],
    'CQ': [('ocean', 'tip nw', 'tip sw', 1060, 353), ('ocean', 'tip nw', 'tip sw', 1196, 372.5), ('ocean', 'ridge n', 'ridge s', 1190, 280), ('ocean', 'tip nw', 'ridge n', 980, 304)]}
HELD = {('BW', 'city', 'wall sw'), ('BW', 'ocean', 'wall ne'), ('BW', 'city', 'north wall n'), ('CQ', 'ocean', 'wall nw')}
# Where the water meets a far shore: pixel across, pixel down and the distance in metres.
SHORE = [(80, 556.8, 13000), (320, 557, 13000), (560, 556.3, 5600), (700, 559, 4600)]


# Edges of the decks on the map of 1888, and pixels along them in BW. That of King Street is on another
# sheet of the map, which may slide by itself. That of the City Dock goes with its warehouse.
KING = np.array([(-674.4, -760.7), (-593.8, -850.8)])
CURVE = np.array([(-656.2, -717), (-645, -722.5), (-631, -733), (-617, -752), (-605, -781.5), (-597, -797), (-585, -835)])
ALONG = {'king': [(300, 790), (447, 836), (552, 870), (647, 899), (768, 938), (900, 981), (1080, 1033)], 'curve': [(1000, 752), (1180, 772), (1380, 802), (1560, 838), (1700, 872)]}


def spot(name, p, where):
    q = dict(zip(BODIES[name], p))
    t = np.radians(q['turn'])
    n, e, at = np.array([np.cos(t), np.sin(t)]), np.array([np.sin(t), -np.cos(t)]), np.array([q['x'], q['y']])
    L, W, g, o = q['long'], q['wide'], q['gables'], q['eaves']
    tip = q['eave']-o*(q['ridge']-q['eave'])/(W/2)
    place = lambda a, b, z: np.array([*(at+a*n+b*e), z])
    if name == 'city':
        ls, ws, ln, wn = q['south'], q['south_wide'], q['north'], q['north_wide']
        drop = lambda w: q['ell_eave']-o*(q['ell_ridge']-q['ell_eave'])/(w/2)
        more = {'valley s': (-g, W, q['eave']), 'south tip s': (-o, ls+g, drop(ws)), 'south ridge': (ws/2, ls+g, q['ell_ridge']), 'south wall s': (0, ls, q['ell_eave']),
                'north tip s': (L-wn-o, ln+g, drop(wn)), 'north ridge': (L-wn/2, ln+g, q['ell_ridge']), 'north wall s': (L-wn, ln, q['ell_eave']), 'north wall n': (L, ln, q['ell_eave']),
                'eave e s': (ws, W+o, tip), 'eave e n': (L-wn, W+o, tip)}
        if where in more:
            return place(*more[where])
    kind, side = where.split()
    if kind == 'ridge':
        return place(-g if side == 's' else L+g, W/2, q['ridge'])
    out = kind == 'tip'
    return place((-g if side[0] == 's' else L+g) if out else (0 if side[0] == 's' else L), (-o if side[1] == 'w' else W+o) if out else (0 if side[1] == 'w' else W),
                 {'tip': tip, 'wall': q['eave'], 'foot': DECK}[kind])


def photo(letter):
    return next(q for q in later_photographs.stored() if q['letter'] == letter)


def start(letter):
    q = photo(letter)
    turn = np.array(q['axes'])
    ahead = turn[2]
    level = np.array([ahead[1], -ahead[0], 0])/np.hypot(*ahead[:2])
    roll = np.arcsin(np.dot(turn[0], np.cross(level, ahead)))
    return np.array([*q['cam'], np.arctan2(ahead[1], ahead[0]), np.arcsin(ahead[2]), roll, q['size'][0]/2/np.tan(np.radians(q['fov']/2))])


# The ridges of the warehouses are measured here as bodies, and the crane may have been any derrick of the
# dock. The white house that Viewfinder took for that of Bell is another: with everything near the tower in
# place it is 80 to 120 px off.
OUT = 'oregon', 'crane', "bell's"
MARKS = {k: [m for m in photo(k)['marks'] if not any(o in m['name'] for o in OUT)] for k in SIZES}
FROM = {k: start(k) for k in SIZES}
MEAN = np.concatenate([[v[0] for v in b.values()] for b in BODIES.values()])
FREE = np.concatenate([[v[1] for v in b.values()] for b in BODIES.values()])
CUT = len(OCEAN)


def unpack(x):
    return {'BW': x[:7], 'CQ': x[7:14]}, {'ocean': x[14:14+CUT], 'city': x[14+CUT:-2]}


def misses(x):
    """Rows of (photograph, what, miss across, miss down) in pixels of the scan."""
    cams, bodies = unpack(x)
    rows = []
    for k, cam in cams.items():
        see = lambda at: project(cam, np.array([at]), SIZES[k])[0]
        for name, where, u, v in PICKS[k]:
            at = see(spot(name, bodies[name], where))
            rows.append((k, name, where, at[0]-u, 0. if v is None else at[1]-v))
        for name, a, b, u, v in EDGES[k]:
            p, q = see(spot(name, bodies[name], a)), see(spot(name, bodies[name], b))
            t = (q-p)/np.hypot(*(q-p))
            rows.append((k, name, f'{a} - {b}', float((np.array([u, v])-p)@[-t[1], t[0]]), 0.))
        for m in MARKS[k]:
            rows.append((k, 'hill', m['name'], *(see(m['xyz'])-np.array(m['obs'])*SIZES[k])))
    c, d = np.cos(np.radians(bodies['city'][2]-CITY['turn'][0])), np.sin(np.radians(bodies['city'][2]-CITY['turn'][0]))
    foot = np.array([CITY['x'][0], CITY['y'][0]])
    curve = (CURVE-foot)@np.array([[c, d], [-d, c]])+bodies['city'][:2]
    for name, line in (('king', KING+x[-2:]), ('curve', curve)):
        fine = np.concatenate([np.linspace(a, b, 40) for a, b in zip(line, line[1:])])
        at = project(cams['BW'], np.c_[fine, np.full(len(fine), DECK)], SIZES['BW'])
        at = at[np.argsort(at[:, 0])]
        for u, v in ALONG[name]:
            rows.append(('BW', 'deck', f'{name} at {u}', 0., float(np.interp(u, *at.T))-v))
    x0, y0, z0, *_ = cams['BW']
    yaw = cams['BW'][3]
    for u, v, far in SHORE:
        a = yaw-np.arctan((u-900)/cams['BW'][6])
        # The sea bends away: a waterline lies far²/2R lower, less a seventh for the bending of the light.
        rows.append(('BW', 'shore', f'{far} m', 0., project(cams['BW'], np.array([[x0+far*np.cos(a), y0+far*np.sin(a), SEA-far**2/2/6371000*6/7]]), SIZES['BW'])[0, 1]-v))
    return rows


BLUR = {'ocean': 1., 'city': 1., 'hill': 4., 'shore': 1.5, 'deck': 4.}


def residuals(x):
    out = []
    for k, name, where, a, b in misses(x):
        if (k, name, where) in HELD:
            continue
        blur = BLUR[name]*(1 if k == 'BW' else .8)*(2.5 if where == 'bluffs at magnolia park' else 1)
        e = np.array([a, b])/blur
        n = np.hypot(*e)+1e-9
        out += list(e*np.sqrt(2*(np.sqrt(1+n**2)-1))/n)
    out += list((x[:3]-TOWER)/NEAR)+[x[5]/.02, x[12]/.02]
    out += list((x[7:10]-FROM['CQ'][:3])/[3, 3, 1])
    out += list((x[14:-2]-MEAN)/FREE)+list(x[-2:]/5)
    # Both stand on one sheet of the map: what it is off by must be nearly the same for both.
    one, two = x[14:17]-MEAN[:3], x[14+CUT:17+CUT]-MEAN[CUT:CUT+3]
    out += list((one-two)/[3, 3, 1])
    return np.array(out)


def solve():
    x = np.concatenate([FROM['BW'], FROM['CQ'], MEAN, [0, 0]])
    scale = np.concatenate([[1, 1, .3, .01, .01, .01, 30]*2, FREE, [1, 1]])
    found = least_squares(residuals, x, x_scale=scale, max_nfev=400)
    return found, np.sqrt(np.diag(np.linalg.pinv(found.jac.T@found.jac)))


if __name__ == '__main__':
    found, sure = solve()
    cams, bodies = unpack(found.x)
    for i, (k, p) in enumerate(cams.items()):
        s = sure[7*i:7*i+7]
        print(k, 'east, north, up', p[:3].round(2), '±', s[:3].round(2), 'turn, tilt, roll', np.degrees(p[3:6]).round(3), '±', np.degrees(s[3:6]).round(3), 'lens', round(float(np.degrees(2*np.arctan(SIZES[k][0]/2/p[6]))), 2), '±', round(float(s[6]/p[6]*100), 2), '%')
    at = 14
    for name, b in BODIES.items():
        print(name, ', '.join(f'{f} {v:.2f}±{s:.2f}' for f, v, s in zip(b, found.x[at:], sure[at:at+len(b)])))
        at += len(b)
    rows = misses(found.x)
    for k, name, where, a, b in rows:
        print('*' if (k, name, where) in HELD else ' ', k, f'{name:6} {where:42}{a:7.1f}{b:7.1f}')
    for k in SIZES:
        for what, group in (('docks', ('ocean', 'city')), ('hill', ('hill',)), ('shore', ('shore',)), ('decks', ('deck',))):
            for held in (False, True):
                e = [np.hypot(a, b)*900/SIZES[k][0] for j, n, w, a, b in rows if j == k and n in group and ((j, n, w) in HELD) == held]
                if e:
                    print(f'{k} {what}{", held back" if held else ""}: {len(e)}, middle {np.median(e):.2f}, rms {np.sqrt(np.mean(np.square(e))):.2f}, worst {max(e):.2f} px at 900')
    if '--write' in sys.argv:
        x, y, z, yaw, tilt, roll, focal = cams['BW']
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        # The bearing counts from true north and the yaw from the campus grid.
        captions['BW']['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(yaw-np.pi/2+np.radians(32.5), 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(np.degrees(2*np.arctan(900/focal)), 4))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()
