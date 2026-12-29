"""The cameras of the four views of Fremont of the 1890s, solved anew, and its houses.

    python3 -m seattle.fits.fit_fremont_latona            the cameras, and how far the marks are off
    python3 -m seattle.fits.fit_fremont_latona ground     the bank below the camera, as it was before it was graded
    python3 -m seattle.fits.fit_fremont_latona houses     the houses of DH, into the records of the north shore
    python3 -m seattle.fits.fit_fremont_latona SCAN       the same, and the entries DH, DI, DJ and DK of the walk

fit_fremont.py tied DH to the tannery, to the mill and to the stores beyond them. It took the west end of
the tannery on the Sanborn sheet of 1893 for the west end of its three storeys. The sheet has a boiler room of
one storey there, and DH shows it. The stores and houses west of Lake Avenue were in none of the marks and
stood 10 to 45 pixels to the right of where DH has them. They are in this fit.

DH is a scan of 1300 pixels now, from Paul Dorpat, laid into the wider one of the library at twice its size.
SCAN is that picture of 1536 x 968 pixels, and all numbers for DH are pixels of it.

The marks put the camera of DH some 15 m above the ground of the scene. A rule that draws both cameras on the
hill down to their ground sinks the foot of the tannery below the lake. The hill was higher then: `ground` puts
back the bank that DH and DJ show, which was graded for the streets of the bridge and the canal. `houses` takes over from
the commands of fit_fremont.py, whose pixels are those of the smaller scan."""
import json
import sys
from math import atan2, hypot

import numpy as np
from scipy.optimize import least_squares

from seattle import later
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


# The near ground. A place on the sheet of 1893 or on the bank, and the row of pixels of DH in which its foot stands.
FEET = [((1356.9, 4406.2), 672), ((1340.6, 4416.3), 675), ((1322.5, 4382.6), 690), ((1380.6, 4387.7), 677), ((1388.3, 4382.4), 686), ((1396.9, 4490.9), 634),
        ((1351.3, 4460.5), 655), ((1340.4, 4445.7), 668), ((1360.6, 4311.6), 747), ((1313, 4393), 672)]
# On the bank nothing tells the distance but the size of the houses: two storeys, a privy and windows.
BANK = [((1308, 4112), -39), ((1324, 4141), -41.5), ((1313, 4218), -30.8), ((1300, 4226), -29.5), ((1297, 4229), -29), ((1323, 4257), -37), ((1322, 4200), -35.5), ((1328, 4186), -40.5), ((1321, 4326), -44),
        ((1336, 4330), -47), ((1345, 4345), -48.5), ((1287.5, 3871), 11), ((1292.3, 3929), 2.2), ((1299, 3985), -10.5), ((1303, 4028), -20), ((1307, 4070), -30), ((1322, 3929), -2.5), ((1330, 3985), -21), ((1335, 4040), -34), ((1338, 4085), -43)]
# The bank and the lots west of Lake Avenue. The old ground, or the road, is met at the edge.
EDGE = [1200, 3800, 1290, 3790, 1380, 3850, 1440, 3885, 1480, 3880, 1506, 3886, 1495.9, 3937.3, 1492.1, 3946.9, 1487.2, 3955.8, 1479.3, 3968.1, 1472.8, 3978.1, 1466.3, 3987.8, 1458.8, 3998.9, 1452.2, 4008.5, 1445.3, 4017.9, 1417.5, 4056.3, 1411.1, 4066.0, 1404.6, 4075.1, 1380, 4103, 1361, 4119, 1348, 4142, 1364, 4160, 1363.5, 4230, 1369, 4249, 1366, 4262, 1340.1, 4281.1, 1444.3, 4442.5,
        1409, 4461, 1426, 4488, 1384, 4524, 1330, 4500, 1290, 4440, 1250, 4395, 1205, 4330, 1190, 4200, 1190, 4000]
# The road by the shore and the water's edge, on the levels of the plank road and the lake.
ROAD = [((x+dx, y), -50.9) for x, y in ((1351, 4172), (1351.5, 4201), (1353.5, 4224), (1357, 4250)) for dx in (-4, 4)]
# What DJ of 1893 shows west of the trestle: a path along the shore, the cut bank right behind it, and low ground with
# brush between the path and the planks. The path is set at the height at which it runs beside them.
PATH = [(1462, 3962), (1455, 3975), (1447, 3994), (1438.5, 4022), (1431, 4035)]
CUT = [((1446, 3966), -40), ((1438, 3986), -39), ((1427, 4015), -40.5), ((1412, 4037), -42), ((1392, 4063), -43), ((1373, 4085), -44.5), ((1436, 3962), -35.5), ((1428, 3983), -34), ((1417, 4008), -36), ((1403, 4030), -37.5),
       ((1384, 4055), -39.5), ((1364, 4000), -25), ((1400, 3990), -30.5), ((1355, 4050), -36), ((1313, 3925), -1), ((1467, 3950), -47.5), ((1450.5, 3985), -48), ((1442, 4006), -48), ((1420, 4037), -47.5), ((1402, 4060), -47.5), ((1384, 4084), -48)]
FLAT = [((1470, 3950), -49.2), ((1467, 3967), -49.2), ((1477, 3946), -51.2), ((1475, 3962), -51.2), ((1459, 3981), -49.2), ((1467, 3980), -51), ((1449, 4000), -49.2), ((1456, 4000), -50.7), ((1443, 4018), -50), ((1427, 4041), -50.2), ((1412, 4061), -50.4), ((1401, 4077), -50.4),
        ((1484, 3950), -54.2), ((1490, 3947), -56.5), ((1486, 3954), -56), ((1478.5, 3966), -54), ((1497, 3930), -56.5), ((1488, 3939), -55.8), ((1485, 3930), -54), ((1477, 3932), -50.8), ((1499, 3912), -56), ((1489, 3914), -54.3), ((1480, 3906), -50.8), ((1503, 3892), -55.5), ((1493, 3892), -51.5)]
SHORE = [((x, y), -52.6) for x, y in ((1360, 4176), (1360, 4204), (1361, 4231))]


def ground(cams):
    """The bank below the camera of DH and the lots west of Lake Avenue as they were."""
    p, old_ground = cams['DH'], old.relief()
    spots = []
    for (x, y), v in FEET:
        u = project(p, (x, y, -48), SIZE['DH'])[0][0]
        way = ray(p, (u, v), SIZE['DH'])
        spots.append([x, y, round(float(p[2]+way[2]*hypot(x-p[0], y-p[1])/hypot(*way[:2])), 1)])
    spots += [[x, y, z] for (x, y), z in [*BANK, *ROAD, *SHORE, *CUT, *FLAT, *((q, -48) for q in PATH)]]
    ring = np.array(EDGE).reshape(-1, 2)
    for a, b in zip(ring, np.roll(ring, -1, 0)):
        n = max(1, round(hypot(*(b-a))/28))
        for k in range(n):
            x, y = (a+(b-a)*k/n).tolist()
            spots.append([round(x, 1), round(y, 1), round(float(old_ground(x, y).item()), 1)])
    row = dict(id='Y-fremont-bank', name='The bank and the lots south-west of the outlet', kind='yard', outline=EDGE, fade=3, step=4, spots=spots, built=[None, 1888.27], start=1885, gone=[1893.5, None],
               why='The ground of the scene is that of today, graded for the bridge and the canal. Photograph DH of about 1891 looks down a bank that stood 10 to 15 m higher, and DJ of 1893 shows it cut off steeply behind a path, with brush from there to the trestle. '
               'The lots west of Lake Avenue stand 2 to 4 m over the street. Their heights are the feet of houses whose places are on the map of 1893.',
               guessed='the heights of the bank, from the size of the houses on it, good to about 4 m, and all of its west side',
               sources=['UW Digital Collections seattle/1422', 'UW Digital Collections seattle/696', 'UW Digital Collections seattle/912', 'Sanborn 1893'])
    path = DATA/'later/ground/yards-fremont-latona.json'
    rows = [row]+[r for r in json.loads(path.read_text() if path.exists() else '[]') if r['id'] != row['id']]
    path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')
    for r in spots[:len(FEET)+len(BANK+ROAD+SHORE+CUT+FLAT)]:
        print(r, 'was', old_ground(*r[:2]).round(1).tolist())


# The houses that only DH places. In pixels: the west end of the front, its east corner, the far end of the east side,
# the foot, the eave and the ridge. Then how the roof lies (gable to the south, side to it, hip) and the paint.
# The foot is set on the ground of the scene. On the bank the size of the house gives the distance, in metres.
HOUSES = """
    NS0786 145 172 181 489 474 466 hip white
    NS0782 108 124 - 480 468 462 side grey
    NS1040 165 187 - 515 503 497 gable white
    NS1048 123 143 - 580 563 550 gable white
    NS0787 281 293 300 493 486 481 gable white
    NS0785 303 327 - 487 481 476 side white
    NS1111 328 346 - 495 488 480 gable white
    NS1112 360 377 - 488 472 467 hip white
    NS1113 384 406 - 491 482 477 gable white
    NS1114 408 437 - 491 480 474 side white
    NS1115 448 463 - 485 476 470 side white
    NS1116 467 490 - 478 469 464 side white
    NS0781 498 514 - 471 459 454 gable white
    NS0794 517 535 - 486 470 461 side cream
    NS1117 538 556 - 480 463 456 hip white
    NS1118 556 571 - 478 466 462 side white
    NS0779 506 524 531 427 413 407 side white
    NS1042 428 445 - 512 505 502 side white
    NS1119 498 507 512 510 502 496 side white
    NS0795 520 555 561 506 500 496 side white
    NS1043 297 310 323 545 537 527 gable white
    NS0878 582 602 - 487 478 472 side white
    NS0863 620 637 - 482 466 460 hip white
    NS0880 623 639 - 506 495 489 hip white
    NS1044 602 621 - 514 503 499 side white
    NS0791 662 671 - 463 453 449 gable white
    NS0879 723 736 - 497 482 475 gable white
    NS0881 816 836 838 503 493 488 hip grey
    NS0883 846 866 - 511 497 487 hip grey
    NS0882 923 948 - 486 468 462 side white
    VX0001 950 977 - 492 480 471 side cream
    NS0885 948 972 - 512 494 488 hip white
    NS0884 911 919 - 497 484 478 side white
    NS0860 1014 1032 - 447 433 425 side cream
    NS0845 992 1000 - 415 407 404 gable white
    NS1121 1024 1046 - 528 517 515 side white
    NS0886 1067 1084 - 510 489 478 gable white
    NS0859 1086 1108 - 451 437 427 side white
    NS0861 1138 1151 - 448 441 434 side cream
    NS1122 1084 1105 - 533 517 512 side white
    NS0887 1128 1143 - 514 503 497 hip grey
    NS1123 1169 1190 - 516 504 497 side grey
    NS1124 1191 1212 - 510 492 482 gable white
    NS0888 1229 1258 1261 495 476 464 hip grey
    NS1125 1278 1300 - 514 492 477 gable white
    NS0858 1263 1286 - 443 427 418 side white
    VX0002 1298 1317 - 410 399 392 side grey
    VX0003 1281 1304 - 425 415 407 side grey
    NS0862 1174 1188 1191 436 425 418 gable grey
    NS0865 1372 1387 - 450 440 430 gable white
    NS1127 1419 1430 - 539 531 529 side white
    NS0889 1414 1424 - 476 467 464 side white
    NS0868 1432 1446 - 474 463 452 gable white
    NS0857 1384 1400 - 424 418 414 side white
    NS0834 1088 1104 - 362 352 348 side white
    NS0838 1031 1045 - 376 367 363 side white
    NS1120 707 728 - 566 540 529 gable white
    NS1128 55 238 300 1000 919 853 side white 185
    NS1129 365 410 - 955 893 873 side weathered 215
    NS1130 490 588 - 975 925 890 side weathered 224
    VX0004 110 183 204 718 666 647 side white 290
    VX0005 219 249 273 732 697 676 hip white 330
    VX0006 -60 15 42 712 662 632 side white 300
"""
# Houses that the atlas of 1908 draws on the line of sight: the middle of the footprint and its size.
ATLAS = dict(NS1043=((1390.7, 4783.4), (4.4, 8.6)), NS1114=((1463.6, 4998.1), (13.8, 9.8)))
# Houses so near that their eaves give the turn, the width and the depth, and the height of the eave.
NEAR = dict(NS1128=(322.5, 14.9, 8.5, -32.5), VX0004=(321.4, 9.5, 4.4, -25.0), VX0005=(332, 3.8, 7.5, -33.1), NS1129=(327.3, 4.0, 2.6, -36.8))
NORTH = 327.3  # turn of a front that looks south
# What else DH shows of them.
MORE = {
    'NS1048': dict(wings=[[5.4, 2.0, 5.2, 5.0, 1, 'gable']], why='A white gable with a lower wing on its east side, beside the road north of the outlet.'),
    'NS1120': dict(name='House with three gables behind the stores', wings=[[-5.8, 1.5, 5.4, 6.0, 2, 'hip'], [5.0, 3.0, 4.4, 6.0, 2, 'gable', 'across']], why='A tall white gable with two windows on each floor, a grey wing on posts at its west side and a second wing east of it.'),
    'NS0886': dict(porches=[[-1.8, -5.2, 4.0, 2.4, 1]], wings=[[4.3, 1.5, 3.4, 5.0, 1.5, 'gable', 'across']]),
    'NS1124': dict(porch='full', wings=[[4.0, 2.0, 3.0, 5.0, 1, 'lean']]),
    'NS1125': dict(porch='full', balcony=True, wings=[[5.0, 3.5, 4.4, 4.0, 1, 'gable', 'across']], why='A white gable with galleries on both floors and a low wing to the east.'),
    'NS1122': dict(porch='full'), 'NS1123': dict(porch='full'), 'NS0884': dict(kind='shed'), 'NS1127': dict(kind='shed'), 'NS0889': dict(kind='shed'), 'NS0845': dict(kind='shed'),
    'NS0858': dict(wings=[[-7.4, .2, 7.6, 4.6, 1, 'gable'], [-13.0, .6, 4.4, 6.0, 1, 'gable', 'in']], why='The largest of a row of roofs behind a long fence.'),
    'NS0868': dict(wings=[[-3.0, 2.0, 2.2, 3.4, 1, 'lean'], [3.6, 2.0, 3.2, 3.4, 1, 'lean']]),
    'NS0865': dict(wings=[[4.0, 1.5, 3.4, 5.0, 1, 'gable', 'across']]),
    'NS1128': dict(name='Long house above the shore road', wall=5.7, rise=4.2, model='fremont-bank-long-house', chimneys=2, floor=-38.2, why='White, with a higher roof behind the roof and two white chimneys, in the corner of the picture, which cuts off its foot.'),
    'NS1129': dict(kind='shed', name='Board shed above the shore road'), 'NS1130': dict(kind='shed', name='Building at the shore road'),
    'VX0002': dict(gone=[1891.95, 1901], why='The fire station of 1901 was built on its ground.'),
    'VX0004': dict(name='House with a porch on the bank', storeys=2, wall=5.7, rise=2.3, model='fremont-bank-porch-house', why='A long white wall with an open gallery at its west end and two pairs of windows, one over the other, on the east side.'),
    'VX0005': dict(name='Cottage on the bank', storeys=1.5, wall=4.4, rise=1.9, model='fremont-bank-cottage', why='A small house with a pale hipped roof and a door in its east side.'),
    'VX0006': dict(name='House on the bank', storeys=2, chimneys=1, why='Its dark east gable and the end of its roof stand at the left edge of the picture. How far it reaches west is a guess.'),
}
# Houses whose places are on the sheet of 1893. DH and DK give them heights and roofs.
SHEET_1893 = {
    'NS0449': dict(foot=565, eave=533, top=524, storeys=2, paint='white', most=6.6),
    'NS0457': dict(foot=552, eave=528, top=519, storeys=2, paint='white'),
    'NS0459': dict(foot=537, eave=522, top=510, storeys=1.5, paint='cream'),
    'NS0583': dict(foot=510, eave=497, top=487, storeys=1.5, paint='grey', roof='gable'),
    'NS0467': dict(foot=607, eave=590, top=577, storeys=1.5, paint='brown', roof='gable'),
    'NS0484': dict(foot=672, eave=645, top=632, storeys=1.5, paint='white', roof='gable', ridge='in'),
    'NS0483': dict(foot=675, eave=646, top=635, storeys=1.5, paint='grey', roof='gable', ridge='in'),
    'NS0481': dict(foot=676, eave=645, top=627, storeys=1.5, paint='brown', roof='hip'),
    'NS0423': dict(foot=655, eave=632, top=612, storeys=1.5, paint='white', roof='hip'),
    'NS0426': dict(foot=668, eave=645, top=632, storeys=1, paint='grey', roof='gable'),
    'NS0504': dict(foot=677, eave=648, top=636, storeys=1.5, paint='white', roof='gable'),
    'NS0505': dict(foot=686, eave=657, top=645, storeys=1, paint='white', roof='gable'),
    'NS0548': dict(foot=747, eave=706, top=690, storeys=2, paint='grey', roof='gable', ridge='in'),
}

# Stores and halls on the sheet. Heights in metres, read in the same way.
STORES = {
    'NS0432': dict(start=1890.7, wall=3.9, rise=3.5, floor=-49.4, roof='gable', ridge='in', paint='grey', model='fremont-opera-house'),
    'NS0507': dict(floor=-49.5, at=[1396.8, 4379.1], size=[5.7, 12.8], turn=58.1, wall=8.8, rise=3.3, ridge='in', paint='white', model='fremont-lodge-hall', wings=None, porches=[[0, -7.4, 5.7, 2, 1]]),
    'NS0506': dict(wall=8.4, paint='white'), 'NS0503': dict(start=1890.7, wall=7.9, roof='flat', paint='brown'), 'NS0501': dict(start=1890.7, wall=7.9, roof='flat', paint='brown'),
    'NS0499': dict(start=1890.7, wall=8.5, roof='flat', paint='white'), 'NS0498': dict(start=1890.7, wall=8.5, roof='flat', paint='white'),
    'NS0410': dict(wall=8.0, roof='flat'), 'NS0414': dict(wall=7.4), 'NS0580': dict(wall=8.0), 'NS0419': dict(wall=8.0), 'NS0420': dict(wall=6.7, rise=3.0),
    'NS0458': dict(wall=7.0), 'NS0461': dict(storeys=2, wall=6.8, rise=3.2, ridge='in', paint='white'), 'NS0462': dict(wall=7.6, roof='flat'),
    'NS0472': dict(wall=8.6, rise=1.0, roof='hip', paint='brown', porch='full', balcony=True), 'NS0582': dict(kind='dwelling', shop=None, wall=6.6, rise=1.2), 'NS0465': dict(roof='gable', ridge='in', wall=3.8, rise=2.3, paint='slate'), 'NS0433': dict(wall=6.4, rise=1.2),
    'NS0548': dict(floor=-48.4), 'NS0505': dict(kind='dwelling', ridge='in', porch='door'),
    'NS0504': dict(at=[1379.5, 4391.6], size=[4.2, 5.5], ridge='in', porches=[[3.9, -1.2, 3.4, 2.6, 1]], wings=[[4.2, 1.6, 4.2, 2.6, 1, 'lean']]),
    'NS0510': dict(kind='shed', at=[1466.9, 4363.2], size=[8, 12.5], wall=4.5, rise=3.6, ridge='in', paint='white'), 'NS0508': dict(paint='weathered', roof='lean', storeys=1),
    'NS0502': dict(start=1892), 'NS0470': dict(start=1892), 'NS0585': dict(start=1892.8), 'NS0516': dict(start=1892.8), 'NS0511': dict(start=1892.8),
}
# DJ alone shows it, over the roof of the long shed.
HALL = dict(name='Large building on the shore road', kind='warehouse', at=[1344, 4177.5], size=[35, 14], turn=73, storeys=2, wall=9.5, rise=7.5, roof='gable', ridge='across', paint='weathered', floor=-48.5, built=[1891.95, 1893.5], start=1892.6,
            gone=[1893.5, None], guessed='start, its use, its lower floors and its west side', evidence=dict(place='photograph', size='photograph', shape='photograph'), read=1, sources=[old.UW+'912'],
            why='A long light roof over dark walls at the left edge of photograph DJ of 1893, behind the long shed. DH of about 1891 has only a small building there. The slant of its ridge and its eave gives the way it lies and the distance, good to about 30 m.')
# What DK of 1892 shows from the lake: a plain gable, the store as tall as its neighbours, and slabs before the mill.
LAKE = {
    'NS0440': dict(kind='shed', wall=2.4, rise=2.7, paint='brown', why='A plain dark gable beside the depot in photograph DK of 1892, with nothing on its ridge. The photograph gives its height.'),
    'NS0470': dict(storeys=2, wall=8.2, roof='hip', rise=1.7, paint='cream', why='DH of about 1891 shows its ground without it. In photograph DK of 1892 it stands above the lumber with two storeys, a cornice in front and a low roof, 10 m high. The map of 1893 has a storey and a half.'),
}
HEAP = dict(name='Heap of slabs before the mill', kind='shed', model='fremont-slab-heap', at=[1509, 4401], size=[36, 11], turn=51, storeys=1, floor=-52.65, built=[1891.95, 1892.97], start=1892.2, end=1892.8, gone=[1892.5, 1893.5],
            guessed='start, end, its back and which slab lies where', evidence=dict(place='photograph', size='photograph', shape='photograph'), read=1, sources=[old.UW+'961'],
            why='A grey heap with pale slabs on it hides the lower half of the planing mill in photograph DK of 1892. DH of about 1891 and the map of 1893 have none. Its height fits a place on the shore, good to about 15 m.')
# DJ of 1893 shows them over the roofs of the stores, on a slope that is bare in DH. The line of sight to their feet meets the ground there.
BEHIND = {i: dict(q, turn=327.3, roof='gable', storeys=1, built=[1890.95, 1893.5], start=1892.5, gone=[1893.5, 1898], end=1897, read=1, sources=[old.UW+'912', old.UW+'1422'], evidence=dict(place='photograph', size='photograph', shape='photograph'),
                  guessed='start, end, how deep it is and its use') for i, q in {
    'VX0013': dict(name='White house behind the stores', kind='dwelling', at=[1544.4, 4678.1], size=[9.1, 9], floor=-38.4, wall=3, rise=2.3, ridge='in', paint='white',
                   why='A white front over the Shorey House in photograph DJ of 1893. DH of about 1891 shows the slope bare. It is on the line of sight, and its distance is the nearest one that lies clear of Fremont Avenue. FR0044 of the atlas of 1908 stands on its ground.'),
    'VX0014': dict(name='Long building behind the stores', kind='warehouse', at=[1563, 4668.1], size=[27.6, 11], floor=-37.3, wall=3.9, rise=3.2, ridge='across', paint='weathered',
                   why='A dark wall some 27 m long under a light roof, above the row of stores in photograph DJ of 1893. DH of about 1891 shows the slope bare. It is on the line of sight, and its distance is the nearest one that lies clear of Fremont Avenue. FR0042 of the atlas of 1908 stands on its ground.')}.items()}
CAPS = dict(name='Caps and leaning poles of the trestle', kind='shed', model='fremont-trestle-caps', at=[1486, 3950], size=[1.5, 1.5], turn=0, floor=-52.46, storeys=1, roof='flat', built=[1890.78, 1893.5], start=1891, gone=[1893.5, None],
            guessed='start, the feet of two of the leaning poles and how deep the piles go', evidence=dict(place='photograph', size='photograph', shape='photograph'), read=1, sources=[old.UW+'912'],
            why='The caps of the bents stand out some 3 m west of the planks in photograph DJ of 1893, one every 4.9 m. Poles that lean on them hold up the telegraph poles.')
HUT = dict(name='Small white shed behind the mill', kind='shed', at=[1532.7, 4460.3], size=[2, 2], turn=290, storeys=1, wall=3.1, rise=0.8, roof='gable', ridge='across', paint='white', built=[1888.3, 1890.95], start=1890.5, gone=[1893.5, None],
           guessed='start and its use', evidence=dict(place='photograph', size='photograph', shape='photograph'), read=1, sources=[old.UW+'1422'],
           why='Narrow and tall, white with a light roof, on the open ground between the mill and the row of stores in photograph DH of about 1891. Fremont was platted in May 1888. Good to about 5 m.')
BOATS = dict(name='Boathouse in the bay', kind='shed', at=[1417, 4153], size=[10, 6], turn=20, storeys=1, wall=2.4, rise=2.2, roof='gable', ridge='across', paint='weathered', floor=-51.6, built=[1891.95, 1893.5], start=1892.6, gone=[1893.5, None],
             guessed='start, its use, how far off it stands and its walls', evidence=dict(place='photograph', size='photograph', shape='photograph'), read=1, sources=[old.UW+'912'],
             why='A pale roof over the water behind the trestle, left of the tannery, in photograph DJ of 1893. DH of about 1891 shows open water there.')
BEFORE = 'DH of about 1891 shows its ground without it. '
EARLIER = 'The view DI of about 1890 has its ground still open. '
BESIDE = 'DH of about 1891 and DK of 1892 show the mill without it. '
# Houses off the print of Koch that DH has no trace of, on slopes that it shows in the open.
KOCH = 'NS0773 NS0774 NS0775 NS0776 NS0777 NS0778 NS0780 NS0783 NS0784 NS1041 NS1045'.split()


def houses(cams):
    """The houses of DH, into the records of the north shore."""
    p, high = cams['DH'], old.relief()
    with open(DATA/'later/ground/yards-fremont-latona.json') as f:
        bank = json.load(f)[0]
    size, a = SIZE['DH'], np.radians(NORTH)
    along, back = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
    away = np.arange(250, 2300, .5)
    rows = later.read('north-shore')
    index = {r['id']: r for r in rows}
    source = [old.UW+'1422', old.UW+'912']

    def way(u, v):
        d = ray(p, (u, v), size)
        return d/hypot(*d[:2])

    def cross(at, axis, u):
        """How far from a point along a wall the line of sight through a column of pixels meets it."""
        return np.linalg.solve(np.array([axis, -way(u, 484)[:2]]).T, p[:2]-at)[0]

    moved = []
    for line in HOUSES.strip().splitlines():
        i, *numbers, lies, paint, last = (line+' -').split() if len(line.split()) == 9 else line.split()
        west, east, far, foot, eave, top, r = [None if v == '-' else float(v) for v in [*numbers, last]]
        fixed = r
        if r is None:
            on = p[:3]+away[:, None]*way(east, foot)
            r = away[np.argmax(on[:, 2] < high(on[:, 0], on[:, 1]))]
        corner = (p[:3]+r*way(east, foot))[:2]
        w = -cross(corner, along, west)
        d = cross(corner, back, far) if far else 0
        if not .6*w < d < 1.8*w:
            d = w*dict(gable=1.35, side=.75, hip=1)[lies]
        w, d = round(max(2.4, w), 1), round(max(2.4, d), 1)
        at = corner-along*w/2+back*d/2
        turn = NORTH
        if i in NEAR:
            turn, w, d, level = NEAR[i]
            t = np.radians(turn)
            at = corner-np.array([np.cos(t), np.sin(t)])*w/2+np.array([-np.sin(t), np.cos(t)])*d/2
        if i in ATLAS:
            at, (w, d) = np.array(ATLAS[i][0]), ATLAS[i][1]
        wall = (foot-eave)*r/p[6]
        deep = d/2 if lies != 'gable' else 0
        rise = (eave-top)*r/p[6]+deep*way(east, top)[2]
        wall, rise = round(float(np.clip(wall, 2.3, 6.8)), 1), round(float(np.clip(rise, .5, 4.2)), 1)
        row = index.get(i)
        if row is None:
            row = dict(id=i, name='Dwelling, Fremont', kind='dwelling', built=[1888.3, 1891.95], start=1890.5, guessed='start')
            rows.append(row)
        else:
            moved.append(hypot(*np.subtract(row['at'], at)))
        for k in 'wings porches porch bays chimneys ridge floor x'.split():
            row.pop(k, None)
        row.update(at=[round(float(v), 1) for v in at], size=[w, d], turn=turn, storeys=1 if wall < 3.7 else 1.5 if wall < 4.9 else 2, wall=wall, rise=rise,
                   roof='hip' if lies == 'hip' else 'gable', paint=paint, read=1, gone=row.get('gone') or [1893.5, None],
                   evidence=dict(place='map' if i in ATLAS else 'photograph', size='photograph', shape='photograph'), sources=source+(['Baist 1908'] if i in ATLAS else []))
        if i in NEAR:
            row['floor'] = round(level-row['wall'], 1)
        if lies != 'hip':
            row['ridge'] = 'in' if lies == 'gable' else 'across'
        more = dict(MORE.get(i, {}))
        first = more.pop('why', 'Seen in photograph DH of about 1891.')
        row.update(more)
        row['why'] = first+(' ' if first.startswith('Seen') else ' In photograph DH of about 1891. ')+(
            'The footprint is that of the atlas of 1908 on the same line of sight.' if i in ATLAS else
            f'Its distance is a guess from the height of its walls, good to about {round(r/8, -1):.0f} m.' if fixed else
            'Its foot is set on the ground of the scene along the line of sight, good to about 15 m.')+' The width and the heights are measured in the picture.'
    for i, q in SHEET_1893.items():
        q, row = dict(q), index[i]
        r = hypot(*np.subtract(row['at'], p[:2]))
        foot, eave, top, most = q.pop('foot'), q.pop('eave'), q.pop('top'), q.pop('most', 6.5)
        row['start'] = 1890.4 if i == 'NS0548' else min(row.get('start') or 1890.9, 1890.9)
        row.update(q, wall=round(min(most, (foot-eave)*r/p[6]), 1), rise=round((eave-top)*r/p[6], 1))
        row['evidence'] = dict(row['evidence'], shape='photograph')
        row['sources'] = list(dict.fromkeys([*row.get('sources', []), old.UW+'1422']))
        if not row.get('why', '').startswith('Its place is that'):
            row['why'] = 'Its place is that of the map of 1893, the walls and the roof are from photograph DH of about 1891. '+row.get('why', '').replace('Taken as the earliest date.', 'That is taken as the earliest date.')
    for i, q in STORES.items():
        row = index[i]
        first, since = {1890.7: (EARLIER, 1888.6), 1892.8: (BESIDE, 1892.5)}.get(q.get('start'), (BEFORE, 1891))
        if 'start' in q and first not in row.get('why', ''):
            row['why'] = first+row.get('why', '').replace(BEFORE, '').replace(' Taken as the earliest date.', '')
            row['built'] = [since, max(1890.95 if since == 1888.6 else 1893.5, row['built'][1])]
        row.update(q)
        for k in [k for k, v in q.items() if v is None]:
            row.pop(k, None)
        row['sources'] = list(dict.fromkeys([*row.get('sources', []), old.UW+'1422']))
        if 'wall' in q:
            row['evidence'] = dict(row['evidence'], shape='photograph')
            if 'The heights are' not in row.get('why', ''):
                row['why'] = (row.get('why', '')+' The heights are measured in photograph DH.').strip()
    for i in KOCH:
        index[i]['x'] = 'drawn by Koch in 1891, but photograph DH of about 1891 shows open ground or firs at its place'
    index['NS1130'].update(end=1892.5)
    for i, q in LAKE.items():
        index[i].update(q)
        index[i]['evidence'] = dict(index[i]['evidence'], shape='photograph')
    if 'VX0011' not in index:
        index['VX0011'] = dict(id='VX0011')
        rows.append(index['VX0011'])
    index['VX0011'].update(HEAP)
    for i, q in BEHIND.items():
        if i not in index:
            index[i] = dict(id=i)
            rows.append(index[i])
        index[i].update(q)
    if 'VX0012' not in index:
        index['VX0012'] = dict(id='VX0012')
        rows.append(index['VX0012'])
    index['VX0012'].update(CAPS)
    if 'VX0008' not in index:
        index['VX0008'] = dict(id='VX0008')
        rows.append(index['VX0008'])
    index['VX0008'].update(HALL)
    if 'VX0010' not in index:
        index['VX0010'] = dict(id='VX0010')
        rows.append(index['VX0010'])
    index['VX0010'].update(HUT)
    if not index['NS0582'].get('shop'):
        index['NS0582'].pop('shop', None)
    if 'VX0009' not in index:
        index['VX0009'] = dict(id='VX0009')
        rows.append(index['VX0009'])
    index['VX0009'].update(BOATS)
    index['NS1131'].update(model='fremont-trestle-works')
    index['NS1126']['x'] = 'the house NS0583 of the map of 1893, seen in photograph DH'
    index['NS0579']['x'] = 'the east wing of NS1120 in photograph DH'
    later.save('north-shore', rows)
    print(len(HOUSES.strip().splitlines()), f'houses, moved {np.median(moved):.0f} m in the middle, {max(moved):.0f} m at most;', bank['id'])


# Bare trunks and firs on the hill in DH: a column of pixels, the foot and the top.
SNAGS = [(756, 448, 424), (749, 424, 386), (830, 422, 400), (835, 414, 370), (847, 440, 402), (906, 434, 380), (914, 456, 394), (920, 444, 396), (671, 404, 376), (814, 412, 384), (951, 426, 385), (1041, 411, 385)]
FIRS = [(828, 392, 325), (846, 402, 350), (906, 392, 354), (965, 415, 384), (951, 455, 435),
        (110, 480, 446), (122, 480, 443), (137, 480, 441), (150, 474, 440), (158, 474, 430), (175, 472, 443), (186, 476, 444), (195, 462, 448), (264, 494, 480), (273, 494, 480), (295, 456, 428), (220, 480, 466), (204, 478, 467), (208, 425, 405), (262, 422, 395), (238, 460, 430), (264, 460, 432)]


# The part of the lumber wharf east of the mill, with the dry kiln on it.
WHARF = dict(id='D-fremont-kiln', kind='deck', name='Fremont Milling Company, wharf of the dry kiln', outline=[1495, 4346, 1496, 4336, 1530, 4340, 1521.3, 4454, 1504, 4453, 1500, 4461, 1497, 4440],
             level=-51.2, piles=True, built=[1892.5, 1893.5], start=1892.8, gone=[1893.5, None], guessed=['start', 'level'],
             why='On the map of 1893. Photographs DH of about 1891 and DK of 1892 have logs and open water here.', sources=['Sanborn 1893', 'UW Digital Collections seattle/1422', 'UW Digital Collections seattle/961'])


def trunks(cams):
    """The trunks of the yards of Fremont, set down anew, and the firs among them."""
    p, high = cams['DH'], old.relief()
    away = np.arange(600, 2300, .5)

    def stand(u, foot, top):
        d = ray(p, (u, foot), SIZE['DH'])
        on = p[:3]+away[:, None]*d/hypot(*d[:2])
        k = np.argmax(on[:, 2] < high(on[:, 0], on[:, 1]))
        return [round(float(v), 1) for v in [*on[k][:2], (foot-top)*away[k]/p[6]]]

    path = DATA/'later/ground/yards-fremont.json'
    lines = path.read_text().split('\n')
    k = next(k for k, line in enumerate(lines) if '"G-fremont-snags"' in line)
    row = json.loads(lines[k].rstrip(','))
    row['at'] = [stand(*q) for q in SNAGS]
    lines[k] = json.dumps(row, ensure_ascii=False)+(',' if lines[k].endswith(',') else '')
    path.write_text('\n'.join(lines))
    path = DATA/'later/ground/yards-fremont-latona.json'
    rows = [r for r in json.loads(path.read_text()) if r['id'] not in ('G-fremont-firs', WHARF['id'])]+[WHARF]
    rows.append(dict(id='G-fremont-firs', name='Firs left on the hill north of Fremont', kind='plants', sort='fir', at=[stand(*q) for q in FIRS], gone=[1891.95, 1902.2], end=1897,
                     why='Dark firs that stand alone on the cleared hillside in photograph DH of about 1891. Each stands where its foot meets the ground of the scene, good to about 15 m.', guessed='the last year', sources=['UW Digital Collections seattle/1422']))
    path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')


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
    if sys.argv[1:] == ['ground']:
        ground(found[0])
    elif sys.argv[1:] == ['houses']:
        houses(found[0])
        trunks(found[0])
    elif sys.argv[1:]:
        write(*found, sys.argv[1])
