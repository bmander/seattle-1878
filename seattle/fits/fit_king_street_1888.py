"""The cameras of CC and CA at the King Street wharf, solved with the houses in front of them.

    python3 -m seattle.fits.fit_king_street_1888             cameras, buildings and errors
    python3 -m seattle.fits.fit_king_street_1888 --write     puts the pose of CC into the captions too

Viewfinder solved CC from points on the hill and CA from points in the town. CA hardly moves here,
so it keeps its pose. Here the walls of
the houses at the foot of Main Street are added. They stand on the Sanborn maps of 1884 and 1888.
Each house is a box square to the plat, with its walls free by about half a metre from the map and
its heights free. The heights hang on the streets: the map of 1888 prints 10 feet above high tide
at West and Main and 12 at Commercial and Main. The front of New England House on Commercial
comes from N and O, by data/buildings/S398.json.

The pixels are those of the scans here: CC 1800 x 1033, CA 1300 x 846. HELD points never enter the
fit. a counts metres along Main toward Commercial, b along Commercial toward Mill.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import project, ray, spread
from seattle.paths import DATA
from seattle.tools import later_photographs

A, B = np.array([np.cos(np.radians(-32.5)), np.sin(np.radians(-32.5))]), np.array([np.sin(np.radians(32.5)), np.cos(np.radians(32.5))])
STREET = -51.6
# From the maps: a west, a east, b south, b north, in metres. Then the floor, and guesses for the
# eave, the ridge, and how far the roof stands out at the eaves and at the gables.
HOUSES = {
    'depot': dict(west=(-551.2, -674.0), south=(-544.5, -678.0), north=(-533.8, -647.3), floor=STREET, eave=-43.8, ridge=-41, eaves=1.0, gables=1.0),
    'elmo': dict(west=(-526.4, -689.2), south=(-514.3, -697.1), north=(-517.0, -674.1), floor=STREET, eave=-43.8, ridge=-43, eaves=.3, gables=.3),
    'shops': dict(west=(-550.8, -712.3), south=(-529.6, -725.8), north=(-544.2, -702.0), floor=STREET, eave=-47.5, ridge=-44, eaves=.4, gables=.4),
    'stable': dict(west=(-555.8, -721.5), south=(-534.8, -735.0), north=(-550.3, -712.9), floor=STREET, eave=-46.7, ridge=-41.5, eaves=.4, gables=.4),
    'hotel': dict(west=(-495.3, -709.8), south=(-467.3, -728.8), north=(-485.6, -694.5), floor=-51.0, eave=-38.5, ridge=-37.5, eaves=.5, gables=.5)}
KEYS = ['aw', 'ae', 'bs', 'bn', 'floor', 'eave', 'ridge', 'eaves', 'gables']
FREE = [.7, .7, .7, .7, .1, 4, 4, .3, .3]
# house, place, pixel across, pixel down. None is not read.
CC = [
    ('depot', 'wall nw', 337, None), ('depot', 'wall se', 682, None), ('depot', 'foot se', 682, 532),
    ('depot', 'eave nw', 322, 406), ('depot', 'eave se', 701, 408), ('depot', 'top s', 640, 379.5), ('depot', 'top n', 380, 380),
    ('elmo', 'wall nw', 768, None), ('elmo', 'wall sw', 927, None), ('elmo', 'wall se', 1081, None),
    ('shops', 'wall nw', 1049, None), ('shops', 'wall sw', 1187, None), ('shops', 'top w', 1113, 418), ('shops', 'eave nw', 1044, 470),
    ('stable', 'wall nw', 1203, None), ('stable', 'wall sw', 1345, None), ('stable', 'top w', 1267, 383), ('stable', 'top e', 1549, 389),
    ('stable', 'eave sw', 1342, 459), ('stable', 'eave se', 1620, 458),
    ('hotel', 'wall nw', 1130, None), ('hotel', 'wall sw', 1293, None), ('hotel', 'wall se', 1587, None), ('hotel', 'roof sw', 1297, 346), ('hotel', 'roof se', 1590, 353)]
HELD = {('depot', 'eave se'), ('stable', 'top e'), ('hotel', 'wall nw'), ('shops', 'wall sw'), ('elmo', 'wall sw')}
# Marks of Viewfinder that are left out. 22 and 143 are the derrick and an ornament, which only CC shows.
HILL_HELD = {'CC': {12, 121, 6}, 'CA': {121, 300, 266, 12, 19, 268}}
OUT = {'CC': {22, 143}, 'CA': set()}

# Point 243 was solved from nearly parallel views and falls in Fourth Street. The register has the
# house itself (S211) by the map of 1884, and the west gable stands there.
MOVED = {243: (-46.8, -484.2, -6.9)}
# Houses on the hill. First those measured in CM (docs/research/yesler-terrace-1888.md), with their
# heights: west gable tips, and eaves at the corners. Then houses that only the map of 1888 places.
# x, y, z, then the pixel. None is not read. All may shift together by HILL_SHIFT metres on the map.
HILLSIDE = {
    '622 Jefferson peak': (230.98, -682.36, 20.5, 1618.5, 220.8), '622 Jefferson nw': (230.98, -679.75, 18.4, 1611, 226), '622 Jefferson sw': (230.98, -684.97, 18.4, 1627.5, 226),
    '600 Jefferson peak': (186.49, -681.57, 10.6, 1607, 243.5), '600 Jefferson nw': (186.49, -678.88, 8.0, 1601, 251), '600 Jefferson sw': (186.49, -684.26, 8.0, 1618, 251),
    '511 Seventh peak': (238.76, -656.52, 23.0, 1539, 216), '511 Seventh nw': (238.76, -653.84, 20.5, 1532.5, None), '511 Seventh sw': (238.76, -659.20, 20.5, 1551, 224.5),
    '516 Sixth nw': (181.08, -643.13, 3.3, 1474.5, 266), '516 Sixth sw': (181.08, -650.32, 3.3, 1498, 266),
    '603 James nw': (183.12, -616.65, 7.1, 1388, 256), '603 James sw': (183.12, -632.29, 7.1, 1438.6, 255.5),
    '512 James peak': (108.51, -587.32, -2.1, 1250, 274), '512 James sw': (108.51, -590.01, -5.1, 1260, None),
    '617 Fifth ridge': (51.90, -542.85, 5.1, None, 240), '617 Fifth nw': (51.90, -537.6, None, 1036, None), '617 Fifth lean-to sw': (51.90, -548.1, None, 1068, None), '618 Fifth sw': (89.79, -545.18, 1.6, 1092, 258.5), '616 Fifth peak': (97.99, -551.25, -.8, 1115, 263),
    '514 Jefferson, lower house, nw': (100.6, -674.3, None, 1554, None), '514 Jefferson, lower house, sw': (100.4, -682.3, None, 1586, None),
    '621 Cherry nw': (247.2, -525.5, None, 1147, None), '621 Cherry sw': (247.2, -536.4, None, 1178, None),
    'Seventh south of Cherry nw': (247.5, -547.8, None, 1218, None), 'Seventh south of Cherry sw': (247.8, -556.8, None, 1243, None),
    '609 Seventh nw': (250.8, -558.5, None, 1247, None), 'Court house se': (-82, -716.5, None, 1680, None)}
HILLSIDE_HELD = {'600 Jefferson peak', '511 Seventh sw', '603 James nw', '616 Fifth peak', '621 Cherry sw', '622 Jefferson nw'}
HILL_SHIFT = 1.0


def box(name):
    h = HOUSES[name]
    on = {k: (np.dot(h[k], A), np.dot(h[k], B)) for k in ('west', 'south', 'north')}
    return [on['west'][0], on['south'][0], (on['west'][1]+on['south'][1])/2, on['north'][1], h['floor'], h['eave'], h['ridge'], h['eaves'], h['gables']]


def spot(p, place, across):
    """A point of a house. `across`: the ridge runs along a."""
    aw, ae, bs, bn, floor, eave, ridge, eaves, gables = p
    kind, side = place.split()
    out = dict(wall=(0, 0), foot=(0, 0), roof=(0, 0), eave=(eaves, gables), top=(0, gables))[kind]
    oa, ob = out[::-1] if across else out
    if kind == 'top':
        a, b = ((aw-gables if side == 'w' else ae+gables), (bs+bn)/2) if across else ((aw+ae)/2, bs-gables if side == 's' else bn+gables)
        return np.array([*(a*A+b*B), ridge])
    a, b = (aw-oa if side[1] == 'w' else ae+oa), (bs-ob if side[0] == 's' else bn+ob)
    half = (bn-bs if across else ae-aw)/2
    z = dict(wall=-46, foot=floor, roof=eave, eave=eave-eaves*(ridge-eave)/half)[kind]
    return np.array([*(a*A+b*B), z])


ACROSS = {'shops', 'stable', 'hotel'}
names = list(HOUSES)
mean, free = np.array([box(n) for n in names]), np.array(FREE)


class View:
    def __init__(self, letter):
        q = next(q for q in later_photographs.stored() if q['letter'] == letter)
        self.letter, self.size = letter, np.array(q['size'], float)
        self.marks = [m for m in q['marks'] if m['i'] not in OUT[letter]]
        self.at, self.seen = np.array([MOVED.get(m['i'], m['xyz']) for m in self.marks], float), np.array([m['obs'] for m in self.marks])*self.size
        # The marks are known to about 0.8 m, which is 2 to 4 pixels here, and are read to about one.
        far = np.hypot(*(self.at-q['cam'])[:, :2].T)
        self.sure = np.hypot(1, .8*self.size[0]/2/np.tan(np.radians(q['fov']/2))/far)[:, None]
        self.held = np.array([m['i'] in HILL_HELD[letter] for m in self.marks])
        turn = np.array(q['axes'])
        ahead = turn[2]
        level = np.array([ahead[1], -ahead[0], 0])/np.hypot(*ahead[:2])
        roll = np.arcsin(np.dot(turn[0], np.cross(level, ahead)))
        self.start = np.array([*q['cam'], np.arctan2(ahead[1], ahead[0]), np.arcsin(ahead[2]), roll, self.size[0]/2/np.tan(np.radians(q['fov']/2))])

    def hill(self, p):
        return project(p, self.at, self.size)-self.seen


def near(p, shapes):
    at = np.array([spot(shapes[names.index(n)], w, n in ACROSS) for n, w, *_ in CC])
    seen = np.array([[np.nan if k is None else k for k in q[2:]] for q in CC], float)
    return np.nan_to_num(project(p, at, (1800, 1033))-seen)


def hillside(p, shift):
    """Misses at the houses on the hill, in pixels, and how sure each is."""
    q = np.array([[np.nan if k is None else k for k in q] for q in HILLSIDE.values()], float)
    at = np.where(np.isnan(q[:, :3]), 0, q[:, :3])+[*shift, 0]
    far = np.hypot(*(at-p[:3])[:, :2].T)
    miss = project(p, at, (1800, 1033))-q[:, 3:]
    # Without a height only the pixel across counts. A wall is known to .4 m from CM, to .8 m from the map.
    sure = np.hypot(1, np.where(np.isnan(q[:, 2]), .8, .4)*p[6]/far)[:, None]
    return np.nan_to_num(miss), sure


def solve(views):
    keep = np.array([n not in HILLSIDE_HELD for n in HILLSIDE])
    use = np.array([(n, w) not in HELD for n, w, *_ in CC])

    def errors(q):
        cc, ca, shift, shapes = q[:7], q[7:14], q[14:16], mean+q[16:].reshape(mean.shape)*free
        miss, sure = hillside(cc, shift)
        return np.concatenate([(miss/sure)[keep].ravel(), shift/HILL_SHIFT, *[(v.hill(p)/v.sure)[~v.held].ravel() for v, p in zip(views, (cc, ca))], near(cc, shapes)[use].ravel(), q[16:]*1.0])
    x0 = np.concatenate([views[0].start, views[1].start, [0, 0], np.zeros(mean.size)])
    scale = np.concatenate([[1, 1, 1, .01, .01, .01, 20]*2, np.ones(2+mean.size)])
    found = least_squares(errors, x0, x_scale=scale, loss='soft_l1', f_scale=1.5)
    return found, spread(found)


def rms(e):
    return float(np.sqrt(np.mean(np.square(e).sum(-1)))) if len(e) else 0.


if __name__ == '__main__':
    views = View('CC'), View('CA')
    found, sure = solve(views)
    for k, v in enumerate(views):
        p, s = found.x[7*k:7*k+7], sure[7*k:7*k+7]
        e0, e = v.hill(v.start), v.hill(p)
        print(v.letter, 'east, north, up, yaw, tilt, roll, focal', p.round(4).tolist(), '±', s.round(4).tolist())
        print(f'  moved {(p[:3]-v.start[:3]).round(2).tolist()} m. Hill, fitted {rms(e0[~v.held]):.2f} -> {rms(e[~v.held]):.2f} px, held back {rms(e0[v.held]):.2f} -> {rms(e[v.held]):.2f} px, middle {np.median(np.hypot(*e.T)):.2f}')
        print('  over 3 px:', ', '.join(f"{m['name']} {x.round(1).tolist()}" for m, x in zip(v.marks, e) if np.hypot(*x) > 3))
    shapes = mean+found.x[16:].reshape(mean.shape)*free
    e, first = near(found.x[:7], shapes), near(views[0].start, mean)
    held = np.array([(n, w) in HELD for n, w, *_ in CC])
    print(f'Houses in CC, fitted {rms(e[~held]):.2f} px, held back {rms(e[held]):.2f} px. The old camera and the map as it is miss the walls by {np.median(np.abs(first[[q[3] is None for q in CC]][:, 0])):.1f} px')
    for q, x in zip(CC, e):
        print(f"  {q[0]:7}{q[1]:9}{x.round(1).tolist()}{' held back' if q[:2] in HELD else ''}")
    for n, p, s in zip(names, shapes, sure[16:].reshape(mean.shape)*free):
        print(n, ', '.join(f'{k} {v:.2f}±{w:.2f}' for k, v, w in zip(KEYS, p, s)), 'moved', (p-mean[names.index(n)])[:4].round(2).tolist())
    e, _ = hillside(found.x[:7], found.x[14:16])
    held = np.array([n in HILLSIDE_HELD for n in HILLSIDE])
    print(f'Houses on the hill in CC, shifted {found.x[14:16].round(2).tolist()} ± {sure[14:16].round(2).tolist()} m: fitted {rms(e[~held]):.2f} px, held back {rms(e[held]):.2f} px')
    for n, x in zip(HILLSIDE, e):
        print(f"  {n:32}{x.round(1).tolist()}{' held back' if n in HILLSIDE_HELD else ''}")
    # A check that is no part of the fit: car 11996 stands on its track between these two pixels.
    # The Northern Pacific's 34-foot cars were about 10.5 m long over the end sills.
    ends = [found.x[:3]+r*(-51.43-found.x[2])/r[2] for r in (ray(found.x[:7], q, (1800, 1033)) for q in ((850, 629), (1126, 625)))]
    print(f'Car 11996 is {np.hypot(*(ends[1]-ends[0])[:2]):.1f} m long')
    # Nor is this: the Marshall Block, on the map at Commercial and Washington, in both pictures.
    block = np.array([[*(a*A+b*B), -39.6] for a, b in ((-32.5, -791.7), (-32.5, -810), (-1.4, -810))])
    for v, p, seen in zip(views, (found.x[:7], found.x[7:14]), ((775, 893, np.nan), (1105.5, 1187.5, 1292))):
        print(f'Marshall Block in {v.letter}, misses of the corners across: {(project(p, block, v.size)[:, 0]-seen).round(1).tolist()} px')
    if '--write' in sys.argv:
        x, y, z, yaw, tilt, roll, focal = found.x[:7]
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        # The bearing counts from true north and the yaw from the campus grid.
        captions['CC']['pose'] = dict(cam=np.round([x, y, z], 3).tolist(), az=round(yaw-np.pi/2+np.radians(32.5), 6), tilt=round(tilt, 6), roll=round(roll, 6), fov=round(np.degrees(2*np.arctan(900/focal)), 4))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()
