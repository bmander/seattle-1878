"""The cameras of the four views of Fremont of the 1890s, solved anew, and its houses.

    python3 -m seattle.fits.fit_fremont_latona            the cameras, and how far the marks are off
    python3 -m seattle.fits.fit_fremont_latona SCAN       the same, and the entries DH, DI, DJ and DK of the walk

fit_fremont.py tied DH to the tannery, to the mill and to the stores beyond them. It took the west end of
the tannery on the Sanborn sheet of 1893 for the west end of its three storeys. The sheet has a boiler room of
one storey there, and DH shows it. The stores and houses west of Lake Avenue were in none of the marks and
stood 10 to 45 pixels to the right of where DH has them. They are in this fit.

DH is a scan of 1300 pixels now, from Paul Dorpat, laid into the wider one of the library at twice its size.
SCAN is that picture of 1536 x 968 pixels, and all numbers for DH are pixels of it.

The marks put the camera of DH some 15 m above the ground of the scene. A rule that draws both cameras on the
hill down to their ground sinks the foot of the tannery below the lake, so it is weak here. The ground of the
walk is too low there, or the camera stood on something, or farther up the slope."""
import json
import sys
from math import atan2, hypot

import numpy as np
from scipy.optimize import least_squares

from seattle.fits import fit_fremont as old
from seattle.fits.fit_fremont import DEPOT, LAKE, PLANE, SAW, half
from seattle.free_camera import axes, entry, project, ray, spread
from seattle.paths import DATA, PUBLIC

SIZE = dict(old.SIZE, DH=(1536, 968))
# The three storeys of the tannery and the shed on its lake side, off the sheet of 1893.
TAN = [(1407.4, 4275.2), (1440.4, 4254.4), (1430.6, 4239.2), (1397.9, 4258.9)]

GUESS = dict(tan_eave=(-42.5, 3), tan_ridge=(-36, 3), tan_foot=(-51.3, .4), saw_eave=(-45.5, 3), saw_ridge=(-40, 3), plane_eave=(-46, 3), plane_ridge=(-42, 3), stack=(-32, 6),
             depot_eave=(-46, 2), depot_ridge=(-43.5, 2), front492=(-43, 2), shorey=(-49.3, .4),
             feet410=(-48.0, .5), feet414=(-49.2, .5), feet580=(-49.5, .5), feet462=(-48.8, .5), feet467=(-49.0, .5), feet472=(-46.2, .5), front470=(-43, 2), eave470=(-43.3, 2),
             hall_floor=(-50.6, .5))

# Name, place on the sheet, height, and pixel with its error in each picture. A fourth number is the error
# up and down, where it is not that across, and None if the height of the thing is not known.
MARKS = [
    ('tannery, south-west eave', TAN[3], 'tan_eave', dict(DH=(825, 740, 2), DI=(268.5, 339.4, 1.5), DJ=(271, 255.1, 1.5))),
    ('tannery, south-east eave', TAN[2], 'tan_eave', dict(DH=(1103, 746, 2), DI=(363.8, 340.9, 1), DJ=(337.1, 249.5, 1))),
    ('tannery, north-east eave', TAN[1], 'tan_eave', dict(DJ=(364.6, 247.2, 1))),
    ('tannery, west end of the ridge', half(TAN[0], TAN[3]), 'tan_ridge', dict(DH=(839.5, 681, 2), DI=(273.5, 322.9, 1), DJ=(282.9, 238.4, 1.5))),
    ('tannery, east end of the ridge', half(TAN[1], TAN[2]), 'tan_ridge', dict(DH=(1110.5, 686, 2), DI=(361.8, 323.5, 1), DJ=(349.3, 232.6, 1))),
    ('tannery, foot of the south-west corner', TAN[3], 'tan_foot', dict(DH=(826.5, 811, 2))),
    ('tannery, foot of the south-east corner', TAN[2], 'tan_foot', dict(DH=(1102.5, 816, 2), DJ=(340, 272, 1.5))),
    ('saw mill, south gable', half(SAW[2], SAW[3]), 'saw_ridge', dict(DH=(1190.5, 650, 2), DI=(397.1, 310.3, 1.5), DJ=(478.9, 234.8, 1))),
    ('saw mill, south-west eave', SAW[3], 'saw_eave', dict(DH=(1157, 681, 3), DI=(385.9, 321.2, 2), DJ=(465.6, 247, 1.5))),
    ('saw mill, south-east eave', SAW[2], 'saw_eave', dict(DH=(1220.5, 678, 3), DI=(407.4, 317.6, 2), DJ=(491.7, 243.3, 1))),
    ('saw mill, north end of the ridge', half(SAW[0], SAW[1]), 'saw_ridge', dict(DK=(93.8, 195.5, 1))),
    ('saw mill, north-east eave', SAW[1], 'saw_eave', dict(DK=(110.8, 216.3, 1))),
    ('saw mill, foot of the south gable', SAW[2], LAKE, dict(DJ=(489.4, 259.2, 1.5))),
    ('planing mill, south end of the ridge', half(PLANE[2], PLANE[3]), 'plane_ridge', dict(DH=(969, 621, 3), DK=(219.5, 205.8, 1))),
    ('planing mill, north end of the ridge', half(PLANE[0], PLANE[1]), 'plane_ridge', dict(DK=(290, 207, 1))),
    ('planing mill, south-west eave', PLANE[3], 'plane_eave', dict(DH=(942, 649, 3), DK=(206, 222, 2))),
    ('planing mill, north-east eave', PLANE[1], 'plane_eave', dict(DK=(303.8, 220.5, 2))),
    ('planing mill, top of the stack', (1468.3, 4430.5), 'stack', dict(DK=(236.3, 165.5, 1))),
    ('depot, ridge', half(DEPOT[0], DEPOT[2]), 'depot_ridge', dict(DK=(505, 211.5, 1))),
    ('store NS0492, south end of the front', (1437.3, 4431.3), 'front492', dict(DH=(741, 0, 5, None), DK=(176.8, 206.5, 1.5))),
    ('store NS0492, north end of the front', (1442.4, 4439.3), 'front492', dict(DK=(207.5, 206.5, 1.5))),
    ('Shorey House, corner of the porch', (1524.2, 4531.1), 'shorey', dict(DH=(970, 598.6, 2), DI=(335, 289.4, 1), DJ=(537.6, 242.3, 1))),
    ('Shorey House, east end of the porch', (1537.0, 4518.3), 'shorey', dict(DH=(1039, 599.6, 2), DI=(358.2, 290, 1), DJ=(555.2, 241.9, 1))),
    ('stores NS0410, foot of the west corner', (1407.5, 4642.8), 'feet410', dict(DH=(431, 586, 2, 3), DI=(144.1, 283.5, 1.5))),
    ('incubator factory, foot of the west corner', (1454.3, 4601.2), 'feet414', dict(DH=(626.5, 590, 2), DI=(213.8, 287.6, 1))),
    ('incubator factory, foot of the east corner', (1458.3, 4597.2), 'feet414', dict(DH=(645, 591.6, 2), DI=(221.2, 288.2, 1))),
    ('printing office, foot of the west corner', (1471.3, 4585.0), 'feet580', dict(DH=(707.6, 600, 2))),
    ('store NS0419, foot of the west corner', (1477.1, 4579.2), 'feet580', dict(DH=(737.6, 598, 2), DI=(255, 287.1, 1.5))),
    ('store NS0420, foot of the east corner', (1490.4, 4566.2), 'feet580', dict(DH=(797, 599, 2), DI=(275.3, 287.4, 1.5))),
    ('store NS0462, foot of the east corner', (1562.0, 4495.2), 'feet462', dict(DH=(1170, 605, 4), DJ=(595, 240.1, 1.5))),
    ('store NS0582, foot of the east corner', (1570.5, 4484.6), 'feet462', dict(DH=(1224, 609, 4), DJ=(612, 239.4, 2))),
    ('house NS0467, foot of the east corner', (1576.9, 4482.9), 'feet467', dict(DH=(1261, 606, 4))),
    ('house NS0472, foot of the west corner', (1616.3, 4463.8), 'feet472', dict(DH=(1453, 594, 4))),
    ('store NS0470, top at the west corner', (1584.5, 4472.0), 'front470', dict(DK=(709.5, 171, 1.5))),
    ('store NS0470, top at the south corner', (1587.9, 4467.8), 'front470', dict(DK=(719, 171, 1.5))),
    ('store NS0470, eave at the east corner', (1593.7, 4473.3), 'eave470', dict(DK=(756.5, 172, 1.5))),
    # West of Lake Avenue
    ('store with the lodge hall, floor at the south-east corner', (1402.2, 4372.8), 'hall_floor', dict(DH=(640, 697, 2, 3))),
    ('store with the lodge hall, south-west corner', (1390.9, 4379.5), 'hall_floor', dict(DH=(574, 693, 2, 4), DI=(190.5, 319, 1.5))),
    ('house NS0505, middle of the front', (1386.5, 4383.6), 'hall_floor', dict(DH=(547, 0, 3, None))),
    ('store NS0503, south end of the front', (1412.1, 4392.6), 'hall_floor', dict(DH=(674, 0, 2, None))),
    ('store NS0501, north end of the front', (1419.3, 4404.8), 'hall_floor', dict(DH=(694, 0, 2, None))),
    ('store NS0499, south end of the front', (1422.9, 4409.2), 'hall_floor', dict(DH=(703, 0, 2, None))),
    ('store NS0498, north end of the front', (1429.6, 4420.3), 'hall_floor', dict(DH=(722, 0, 2, None))),
    ('house NS0548, south-east corner', (1362.1, 4311.2), 'hall_floor', dict(DH=(493, 0, 2, None))),
    ('opera house, south-east corner', (1395.4, 4488.4), 'hall_floor', dict(DH=(490, 0, 3, None))),
    ('opera house, south-west corner', (1384.6, 4495.2), 'hall_floor', dict(DH=(438, 0, 3, None))),
]
SHEET = .8  # metres that a corner may be off on the sheet
# Kept out of the fit, to see how far it can be believed.
CHECK = [
    ('tannery, west end of the platform on the lake side', (1406.8, 4251.0), None, dict(DH=(913, 0, 2, None))),
    ('tannery, east end of the platform there', (1417.0, 4244.6), None, dict(DH=(1013, 0, 2, None))),
    ('house NS0484, middle of the front', (1356.7, 4411.1), None, dict(DH=(353, 0, 6, None))),
    ('house NS0504, middle of the front', (1377.9, 4391.7), None, dict(DH=(481, 0, 6, None))),
    ('house NS0422, south-west front, west corner', (1527.6, 4607.4), None, dict(DH=(877, 0, 3, None))),
    ('house NS0422, south-west front, east corner', (1533.0, 4602.2), None, dict(DH=(903, 0, 3, None))),
]
FIRST = {n: (p, look, f*2 if n == 'DH' else f, z) for n, (p, look, f, z) in old.FIRST.items()}
FIRST['DH'] = ((1288, 3916), (1450, 4460), 2700, (8, 8))
FIRST['DI'] = ((1257, 3800), (1520, 4450), 1100, (14, 8))


def cut(q):
    """The four cameras and the heights in one row of unknowns."""
    cams = {n: q[7*i:7*i+7] for i, n in enumerate(FIRST)}
    return cams, dict(zip(GUESS, q[28:]))


def misses(cams, high, marks=MARKS):
    """Each mark: how far off, over its error. None where a height is not known."""
    for name, place, z, seen in marks:
        for n, (a, b, *e) in seen.items():
            at = (*place, high.get(z, z) if z is not None else -48)
            d = project(cams[n], at, SIZE[n])[0]-(a, b)
            up = e[1] if len(e) > 1 else e[0]
            (x, y), _, f, _ = FIRST[n]
            yield name, n, at, (a, b), d if up else np.array([d[0], 0.]), np.array([hypot(e[0], SHEET*f/hypot(place[0]-x, place[1]-y)), up or 1])


def solve(marks=MARKS):
    ground = old.relief()

    def off(q):
        cams, high = cut(q)
        held = [(high[k]-a)/b for k, (a, b) in GUESS.items()]
        for n, (_, _, _, (z, free)) in FIRST.items():
            if n in ('DH', 'DI'):
                z, free = ground(*cams[n][:2]).item()+4, 7
            held += [(cams[n][2]-z)/free, cams[n][5]/.02]
        return np.r_[np.concatenate([d/e for *_, d, e in misses(cams, high, marks)]), held]

    q = []
    for (x, y), (a, b), f, (z, _) in FIRST.values():
        q += [x, y, z, atan2(b-y, a-x), 0, 0, f]
    best = least_squares(off, [*q, *(a for a, _ in GUESS.values())], loss='soft_l1', x_scale=np.r_[[20, 20, 3, .1, .05, .02, 100]*4, [b for _, b in GUESS.values()]], max_nfev=400)
    return *cut(best.x), spread(best), best.cost


def main():
    cams, high, sd, cost = solve()
    print(f'cost {cost:.1f}')
    for i, (n, p) in enumerate(cams.items()):
        for word, marks in (('fit', MARKS), ('held back', CHECK)):
            e = [hypot(*d)*900/SIZE[n][0] for _, m, _, _, d, _ in misses(cams, high, marks) if m == n]
            if e and word == 'fit':
                print(n, p.round(3).tolist(), '+-', sd[7*i:7*i+3].round(1).tolist())
            if e:
                print(f'   {word}: middle {np.median(e):.1f}, rms {np.sqrt(np.mean(np.square(e))):.1f}, worst {max(e):.1f} at 900 wide, {len(e)} marks')
    for word, marks in (('fit', MARKS), ('held back', CHECK)):
        for name, n, _, _, d, _ in misses(cams, high, marks):
            if hypot(*d)*900/SIZE[n][0] > (2.5 if word == 'fit' else 0):
                print('  ', word, n, name, d.round(1).tolist())
    print('  '.join(f'{k} {z:.2f}±{s:.1f}' for (k, z), s in zip(high.items(), sd[28:])))
    return cams, high


def write(cams, high, scan):
    """Entries of the walk. The pictures DI, DJ and DK stay."""
    from PIL import Image
    path = DATA/'later/photographs.json'
    photos = json.loads(path.read_text())['photos']
    for k, (n, words) in enumerate(old.WORDS.items()):
        picks = {name: ((*at, high.get(z, z)), seen[n][:2]) for name, at, z, seen in MARKS if n in seen and z and seen[n][-1]}
        r = entry(n, cams[n], picks, size=SIZE[n], source=old.UW+str(old.SCANS[n]), first=-701-100*k, **words)
        r['size'] = SIZE[n]
        photos[next(i for i, q in enumerate(photos) if q['letter'] == n)] = r
        print(n, r['rms'], 'error at 900 wide')
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')
    im = Image.open(scan).convert('RGB')
    assert im.size == SIZE['DH'], im.size
    im.save(PUBLIC/'survey/later/DH.jpg', quality=88, optimize=True)
    im.thumbnail((248, 170))
    im.save(PUBLIC/'survey/thumb/DH.jpg', quality=78)


if __name__ == '__main__':
    found = main()
    if sys.argv[1:]:
        write(*found, sys.argv[1])
