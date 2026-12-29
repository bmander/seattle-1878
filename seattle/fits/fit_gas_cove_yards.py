"""The trees, poles, fences and walks round the gas cove, from the marks in the pictures.

    node test/photo-desk.mjs &                         first, for the ground
    python3 -m seattle.fits.fit_gas_cove_yards         writes data/later/ground/yards-gas-cove.json

A plant is [x of its foot, y of its foot, y of its top, its width], in pixels. The foot lies on
the ground of the walk, and the height follows from the distance. The same goes for a pole.
A line is a list of pixels on the ground. With one picture and a steep view from the hill,
a metre in the height of the ground moves a foot by some 3 to 5 m along the line of sight."""
import json

import numpy as np

from seattle.fits import fit_gas_cove as fit
from seattle.fits.gas_cove_yard_marks import LINES, PLANTS, POLES
from seattle.free_camera import axes
from seattle.paths import DATA

YEARS = {'EU': dict(built=[1878.42, 1890.95], start=1888, gone=[1889.43, 1893.5], end=1892.5),
         'EU+': dict(built=[1878.42, 1890.95], start=1888, gone=[1893.5, None]),
         'GI': dict(built=[1893.5, 1898.2], start=1892.6, gone=[1898.2, None])}


class Sight:
    """The rays of a camera down to the ground."""
    def __init__(self, p, letter):
        self.p, self.size, self.centre = p, fit.SIZE[letter], fit.CENTRE.get(letter, (.5, .5))

    def ray(self, u, v):
        d = np.array([(u-self.size[0]*self.centre[0])/self.p[6], (self.size[1]*self.centre[1]-v)/self.p[6], 1]) @ axes(self.p)
        return self.p[:3], d

    def depth(self, point):
        return axes(self.p)[2] @ (np.asarray(point)-self.p[:3])


def feet(sights, wanted):
    """The ground under each (letter, u, v, height), found with the terrain of the walk where no height is given."""
    from seattle.tools.photo_desk import ground
    far = np.arange(25, 760, 1.)
    points = []
    for letter, u, v, _ in wanted:
        o, d = sights[letter].ray(u, v)
        points.append(o+far[:, None]*d/np.hypot(*d[:2]))
    flat = np.concatenate(points)
    z = sum((ground(flat[i:i+4000, :2]) for i in range(0, len(flat), 4000)), [])
    z = np.array([np.nan if a is None else a for a in z]).reshape(len(points), -1)
    found = []
    for p, h, w in zip(points, z, wanted):
        if w[3] is not None:
            h = np.full(len(p), w[3])
        under = np.flatnonzero(p[:, 2] <= h)
        if not len(under):
            raise SystemExit(f'{w} meets no ground')
        k = under[0]
        if k and np.isfinite(h[k-1]):
            a, b = p[k-1, 2]-h[k-1], h[k]-p[k, 2]
            found.append(p[k-1]+(p[k]-p[k-1])*a/(a+b))
        else:
            found.append(p[k])
    return found


# The plank walk on South Twelfth, whose far end in FB is at the row of cottages, and the height
# that the feet of the cottages and of BE0360 give it. FB, EZ and EY put the same line on this level.
WALK, LEVEL = [(445, 497), (520, 473), (590, 450), (650, 433), (690, 423)], -14.2
SOUTH = [(180, 421.5), (216, 418), (300, 408.5), (400, 395), (500, 380), (560, 372), (636, 361.5)]
# The old ground 42 m from the cameras of FB and EZ, along the rays to the ends and the points of the walk.
BROW = dict(FB=[15.3, 15.8, 16.6, 17.4, 18.1, 18.5, 19.0], EZ=[15.8, 16.0, 16.9, 18.4, 20.4, 21.0, 22.8])
# A second walk runs on the other side of the street, 20 m from the first. Its points are in EZ, and in FB or EY,
# which stood 85 m apart. The first two are the ends of the cross walks, where the rays pass within half a metre.
SECOND = [((393, 420), 'EY', (403, 357)), ((447, 414), 'EY', (440, 343)), ((450, 414), 'FB', (548, 514)), ((478, 410), 'FB', (585, 505.5)), ((505, 406), 'FB', (607, 498))]
# The upper ends of the cross walks in EZ, on the first walk.
ACROSS = [(368, 399), (430, 396)]

# The feet of VE0030, by EZ and EY, and of VE0032, by EY.
SHED = [[-50.3, -2144.5, -11.0], [-59.3, -2138.8, -11.6], [-60.5, -2203.9, 7.0], [-55.0, -2195.4, 6.8], [-57.7, -2199.6, 7.0]]
# The foot of the privy VE0031 in EZ, and a point below the ray that goes there.
PRIVY = [[-30.6, -2117.6, -8.3], [-21.7, -2133.3, -1.6]]
# The flat round the electric plant and the Standard Oil. At -53.4 the feet of the walls in GI fall on
# their lines in the map, and the map prints 6 feet, -53.2, beside them. Between the grades of the streets it was 2 to 3 m higher.
FLAT = [[-174.5, -1628.4, -54], [-166.1, -1633.9, -54], [-176.6, -1615.2, -54], [-157.2, -1638.5, -53.7], [-143.4, -1654, -53.6], [-126.8, -1628.4, -53], [-157.3, -1611, -53.4],
        [-116.6, -1677.7, -53.5], [-104, -1685.8, -53.4], [-92.2, -1693.4, -53.2], [-102.8, -1658, -53], [-79.2, -1673.1, -52]]
# The box of these two is not sure enough to hold the ground.
LOOSE = ['TF0575', 'TF0576']
# The walk along the west side of South Eleventh. The map prints 70 and 69 feet at its crossings, which is
# -33.7 and -34.0, and at that height the rays of FB, GI and EZ to the walk meet 11 m west of the middle of the street.
ELEVENTH, SIDE, HIGH = np.array([[10.9, -1824.7], [-89, -1979.9]]), 11, -33.9


def crossing(one, two):
    """The point nearest to two rays."""
    (o, d), (p, e) = one, two
    s, t = np.linalg.lstsq(np.c_[d, -e], p-o, rcond=None)[0]
    return (o+s*d+p+t*e)/2


def houses():
    """The feet of the houses that EU measures, a little below their floors."""
    rows = [r for name in ('tideflats', 'landmarks-gas-cove') for r in json.loads((DATA/f'later/records/{name}.json').read_text())]
    return [[*r['at'], round(r['floor']-.3, 2)] for r in rows if r.get('model') == 'cove-house' and 'photograph EU' in r.get('sources', [])
            and r['id'] not in LOOSE and r['at'][1] < -1840 and r['id'] != 'VE0010']


def slope(sights):
    """The hill between the cameras and the walk. The model had it up to 11 m too high, so that it hid
    the walk and the house behind. It meets the old ground 42 m before each camera. The second walk gives
    its height 30 m above the first, and the hollow form between is the one that passes there. EU looks
    over the open ground in the east. The heights are among beacon_hill.house_feet in data/grades.json,
    for the hill of 1878 is the same."""
    second = [crossing(sights['EZ'].ray(*a), sights[k].ray(*b)) for a, k, b in SECOND]
    walk, spots = {}, []
    for letter, marks in dict(FB=[(400, 511), *WALK, (740, 411)], EZ=SOUTH).items():
        walk[letter] = []
        for (u, v), top in zip(marks, BROW[letter]):
            o, d = sights[letter].ray(u, v)
            far, way = (LEVEL-o[2])/d[2]*np.hypot(*d[:2]), d[:2]/np.hypot(*d[:2])
            walk[letter].append(o[:2]+way*far)
            for k in np.arange(42, far-6, 14):
                spots.append([*(o[:2]+way*k), LEVEL+(top-LEVEL)*((1-k/far)/(1-42/far))**1.38])
            for more in (0, 9, 17):
                spots.append([*(o[:2]+way*(far+more)), LEVEL-.02*more])
    found = list(spots)
    for u in (1000, 1075, 1150, 1225, 1300):
        o, d = sights['EU'].ray(u, 855)
        far = (LEVEL-o[2])/d[2]*np.hypot(*d[:2])
        for k in np.arange(34, far-8, 16):
            p = o[:2]+d[:2]/np.hypot(*d[:2])*k
            if not any(np.hypot(*(p-q[:2])) < 18 for q in found):
                spots.append([*p, o[2]+(LEVEL-o[2])*k/far-max(.5, 4*(1-k/far))])
    way = np.subtract(*ELEVENTH[::-1])/np.hypot(*np.subtract(*ELEVENTH[::-1]))
    west = [ELEVENTH[0]+way*k+SIDE*np.array([way[1], -way[0]]) for k in range(55, 276, 20)]
    # Where two views look over the same ground, the lower height holds, and the second walk before both.
    near = lambda p, q, reach: np.hypot(p[0]-q[0], p[1]-q[1]) < reach
    spots = [p for p in spots if not any(near(p, q, 9) for q in [*second, *SHED, *PRIVY]) and not any(near(p, q, 9) and q[2] < p[2]-.3 for q in spots)]
    return walk, second, west, [[round(float(c), 2) for c in p] for p in [*spots, *second, *SHED, *PRIVY, *FLAT, *houses(), *[[*p, HIGH-.25] for p in west]]]


def main():
    eyes = fit.Cameras().eyes
    sights = {k: Sight(eyes[k], k) for k in ('EU', 'GI', 'FB', 'EZ', 'EY')}
    wanted = [(r['view'], q[0], q[1], r.get('plane')) for r in PLANTS+POLES for q in r['at']]+[(r['view'], *q, r.get('plane')) for r in LINES for q in r['line']]
    found, rows = iter(feet(sights, wanted)), []

    def common(r, i):
        rest = {k: v for k, v in r.items() if k not in ('view', 'at', 'line', 'years', 'high', 'plane')}
        return dict(id=f'VE{i:04d}', **rest, **YEARS[r.get('years', r['view'])], sources=[f'photograph {r["view"]}'], evidence='photograph')
    for i, r in enumerate(PLANTS):
        at = []
        for u, v, top, wide in r['at']:
            p, eye = next(found), sights[r['view']]
            m = eye.depth(p)/eye.p[6]
            at.append([round(float(p[0]), 1), round(float(p[1]), 1), round(float((v-top)*m*1.04), 1), round(float(wide*m), 1)])
        rows.append(common(r, 101+i) | dict(kind='plants', at=at))
    for i, r in enumerate(POLES):
        line, high = [], []
        for u, v, top in r['at']:
            p, eye = next(found), sights[r['view']]
            line.append([round(float(c), 1) for c in p[:2]])
            high.append(round(float((v-top)*eye.depth(p)/eye.p[6]*1.04), 1))
        rows.append(common(r, 141+i) | dict(kind='pole line', line=line, high=high))
    for i, r in enumerate(LINES):
        rows.append(common(r, 161+i) | dict(line=[[round(float(c), 1) for c in next(found)[:2]] for _ in r['line']]))
    # The yard on posts west of TF0564, read in EU at the height of its floor.
    yard = [[-209.2, -1938.8], [-190.8, -1952.4], [-186.5, -1943.5], [-199.5, -1933.5]]
    rows.append(dict(id='VE0173', kind='deck', name='Yard on posts beside the house in the cove', outline=[c for p in yard for c in p], level=-53, piles=True, **YEARS['EU+'], why='EU shows a yard on posts between pickets, with washing on the line.', sources=['photograph EU']))
    rows.append(dict(id='VE0174', kind='fence', style='pickets', name='Pickets round the yard on posts', line=[yard[3], yard[0], yard[1], yard[2]], level=-53, **YEARS['EU+'], sources=['photograph EU']))
    walk, second, west, spots = slope(sights)
    rows.append(dict(id='VE0176', kind='deck', name='Plank walk on South Eleventh', line=[[round(float(c), 1) for c in p] for p in (west[0], west[-1])], width=2.2, level=HIGH, piles=True,
                     **YEARS['GI'], why='The broad walk before the white houses in GI, and in FB, EY and EZ. It lies level, as the heights printed at the two crossings do.', sources=['photograph GI', 'photograph FB', 'photograph EZ', 'Sanborn 1893']))
    print('slope', [[float(c) for c in p] for p in spots])
    rows.append(dict(id='VE0172', kind='deck', name='Plank walk on South Twelfth', line=[[round(float(c), 1) for c in p] for p in [*walk['EZ'][:4], *walk['FB'][1:]]], width=2.4, level=LEVEL+.45, piles=True,
                     **YEARS['GI'], why='The broad white walk in the front of FB, and in EZ. EU does not have it.', sources=['photograph FB', 'photograph EY', 'photograph EZ']))
    rows.append(dict(id='VE0175', kind='deck', name='Second walk above South Twelfth', line=[[round(float(c), 1) for c in p[:2]] for p in second], width=1.4, level=[round(float(p[2])+.2, 1) for p in second], piles=True,
                     **YEARS['GI'], why='A narrower walk that EZ, EY and FB show. Two of them at a time give its height.', sources=['photograph FB', 'photograph EY', 'photograph EZ']))
    for i, (mark, low) in enumerate(zip(ACROSS, second)):
        o, d = sights['EZ'].ray(*mark)
        high = o+d*(LEVEL+.45-o[2])/d[2]
        rows.append(dict(id=f'VE{177+i:04d}', kind='deck', name='Cross walk over South Twelfth', line=[[round(float(c), 1) for c in p[:2]] for p in (high, low)], width=1.3, level=[LEVEL+.45, round(float(low[2])+.2, 1)], piles=True,
                         **YEARS['GI'], why='EZ and EY both show it.', sources=['photograph EY', 'photograph EZ']))
    out = DATA/'later/ground/yards-gas-cove.json'
    out.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')
    for r in rows:
        print(r['id'], r['name'], len(r.get('spots') or []) or r.get('at') or [r.get('line'), r.get('high')])


if __name__ == '__main__':
    main()
