"""The Yesler-Leary Building at Front and Mill, and the eleven photographs of it.

    python3 -m seattle.fits.fit_yesler_leary          the cameras, the building, and how far each point is off, 25 s
    python3 -m seattle.fits.fit_yesler_leary SCANS    the same, and the entries DU to EE but for DZ and EB

DZ and EB are solved here with the others, but this building alone does not hold them in place. Their entries come
from fit_first_street_car.py.

SCANS is a folder with the prints as they were published, named as in SCAN below.

One solution holds the eleven cameras and the sizes of the building. The map of 1888 gives the lines of the two
fronts and roughly where the bays stand, but no photograph gives a length by itself: the scale is that of the map,
good to about three parts in a hundred. The angle between the fronts comes out as on the map.

Most of these photographers raised the front of the camera in place of tilting it, so that the walls stay
upright on the plate. The lens then points well below the middle of the picture. An eighth number of each camera
is that distance. Without it the two streets would meet at 46 degrees, where the map has 60.
"""
import json
import sys
from math import cos, degrees, hypot, pi, radians, sin, tan
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, pixels, spread
from seattle.paths import DATA, PUBLIC

Image.MAX_IMAGE_PIXELS = None
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
MILL = 'https://pauldorpat.com/2018/04/07/seattle-now-then-mill-street-ca-1887/'
CLAPBOARDS = 'https://pauldorpat.com/2015/10/08/seattle-now-then-mill-street-near-pioneer-square/'
# File, and the part of it that is kept. The rest is mount, or a line of the library.
SCAN = dict(DU=('seattle-3065.jpg', None), DV=('warner-619.jpg', None), DW=('seattle-3040.jpg', None), DX=('warner-618.jpg', None),
            DY=('imlsmohai-7269.jpg', (10, 14, 693, 399)), DZ=('curtis-2034.jpg', (0, 0, 6336, 3944)), EA=('Mill-St.-THEN-CA-1887.jpeg', None),
            EB=('curtis-2035.jpg', (0, 0, 4000, 2608)), EC=('yesler-leary-bldg-1888-laroche-web.jpg', None),
            ED=('prosch_washington-235.jpg', (54, 13, 663, 384)), EE=('imlsmohai-7148.jpg', (18, 11, 682, 447)))
WIDE = 1800
SIZE = dict(DU=(2300, 3082), DV=(5649, 4467), DW=(3577, 2370), DX=(5000, 4050), EC=(800, 1115), DY=(700, 440), DZ=(6336, 3978), EA=(1280, 831), EB=(4000, 2645), ED=(768, 552), EE=(700, 493))
# Places and sizes in metres, guess and freedom. The two fronts would cross at px, py. `mill` and `front` are
# their bearings from there. m1, m2, f1, f2 are the middles of the bays along them, `half`, `base` and `out` their plan.
# ox, oy and r are the middle and the inner radius of the eight-sided corner bay, phi the way its edge 0 points.
# ek, eb and es are how far the main cornice, the belt and the sill reach out.
GUESS = dict(
    px=(-329.3, .4), py=(-588.6, .5), mill=(149.9, .7), front=(90, .7),
    m1=(12.6, 1), m2=(23.2, 1), f1=(14.4, 3), f2=(23.8, 5), end=(35.5, 8), half=(1.8, .5), base=(2.7, .5), halff=(1.8, .5), basef=(2.7, .5), out=(1.3, .3), stand=(.15, .15),
    hx=(0, 1), hy=(0, 1), gm=(4.5, .5), gf=(2.3, .5), head=(-46.6, .8), west=(26.8, 1), wall=(26.8, 1.5), depth=(30, 1),
    ox=(-331.5, 1), oy=(-586.5, 1), r=(2.2, .5), phi=(-60, 6), near=(45, 4), far=(90, 6),
    ek=(1, .4), eb=(.4, .3), es=(.4, .3),
    foot=(-51.5, .15), floor=(-50.2, .7), sill=(-45.2, 1.5), belt=(-40.7, 2), cornice=(-35.7, 2),
    eave=(-31.5, 3), re=(2.3, .6), ring=(-25, 4), rr=(.7, .4), cap=(-23.5, 4), rc=(.9, .4), ball=(-20, 5), star=(-18, 5))


def project(p, at, size):
    """As free_camera, with an eighth number: how far the lens was raised, as a part of the width. Its axis then meets the plate that far below the middle."""
    return pixels(axes(p), p[6], (size[0]/2, size[1]/2+p[7]*size[0]), np.atleast_2d(at)-p[:3])


def unit(a):
    return np.array([cos(radians(a)), sin(radians(a))])


def on(s, front, along, out, z):
    d = unit(s.front if front else s.mill)
    n = np.array([d[1], -d[0]]) if front else np.array([-d[1], d[0]])
    return np.array([*(np.array([s.px, s.py])+along*d+out*n), z])


def eight(s, i, apothem, z):
    """A corner of the eight-sided bay. 0 points at the crossing, 1 is the next one towards Mill Street, -1 towards Front."""
    a = unit(s.phi-np.sign(i)*(0, s.near, s.far, 135)[abs(i)])*apothem/cos(pi/8)
    return np.array([s.ox+a[0], s.oy+a[1], z])


def oriel(s, name, corner, over, z):
    front, near = name[0] == 'f', corner[0] == 'f'
    half, base = (s.halff, s.basef) if front else (s.half, s.base)
    along = (half if near else base)+over*tan(np.arctan2(s.out, base-half)/2)
    if over == 0 and not near:
        # The little column of the back corner stands clear of the wall.
        return on(s, front, getattr(s, name)+(1 if corner[1] == 'l' else -1)*(-1 if front else 1)*(base-s.stand*(base-half)/s.out), s.stand, z)
    # Seen from the street, left is towards the crossing on Front and away from it on Mill.
    way = (1 if corner[1] == 'l' else -1)*(-1 if front else 1)
    return on(s, front, getattr(s, name)+way*along, over+(s.out if near else 0), z)


LEVEL = dict(k=('ek', 'cornice'), b=('eb', 'belt'), s=('es', 'sill'))


SAID = dict(k='main cornice', b='belt', s='sill', a3='third floor', a2='second floor', m1='bay on Mill nearest the corner', m2='west bay on Mill', f1='bay on Front nearest the corner',
            f2='north bay on Front', oct='corner bay', end='north end', eave='eave of the tower', ring='ring at the neck of the spire', cap='cap of the spire', gm='pilaster at the corner, on Mill',
            gf='pilaster at the corner, on Front', wall='party wall', west='west end', bl='back left', br='back right', fl='front left', fr='front right')


def said(name):
    return ', '.join(SAID.get(k, k if k.isalpha() else 'edge '+k) for k in name.split())


def place(s, name):
    what, *rest = name.split()
    if what in ('star', 'ball'):
        return np.array([s.ox, s.oy, getattr(s, what)])
    if what in ('gm', 'gf'):
        return on(s, what == 'gf', getattr(s, what), 0, getattr(s, rest[0]))
    if what in ('west', 'wall'):
        return on(s, False, getattr(s, what), s.eb if rest[0] == 'belt' else 0, getattr(s, rest[0]))
    if what == 'hotel':
        return np.array([-304.2+s.hx, -608.6+s.hy, -45])
    if what == 'rear':
        return on(s, False, s.wall, 0, s.belt)+[*(s.depth*np.array([.53, .85])), 0]
    if what in ('eave', 'ring', 'cap'):
        return eight(s, int(rest[0]), dict(eave=s.re, ring=s.rr, cap=s.rc)[what], getattr(s, what))
    level, corner = rest
    if level in LEVEL:
        e, z = (getattr(s, k) for k in LEVEL[level])
    else:
        e, z = 0, (s.belt+(s.cornice if level == 'a3' else s.sill))/2
    if what == 'end':
        return on(s, True, s.end+e, e, z)
    return eight(s, int(corner), s.r+e, z) if what == 'oct' else oriel(s, what, corner, e, z)


N = None
SEEN = dict(
    DU={'oct k 0': (1277, 1217), 'oct k 1': (1091, 1242), 'oct k 2': (1010, 1321), 'oct k -1': (1453, 1269),
        'oct b 0': (1268, 1725), 'oct b 1': (1116, 1739), 'oct b 2': (1059, 1782), 'oct b -1': (1401, 1739), 'oct b -2': (1430, 1777),
        'oct s 0': (1262, 2176), 'oct s 1': (1105, 2181), 'oct s 2': (1053, 2206), 'oct s -1': (1396, 2186), 'oct s -2': (1428, 2203),
        'oct a3 0': (1266, N), 'oct a3 1': (1139, N), 'oct a3 -1': (1386, N), 'oct a2 0': (1258, N), 'oct a2 1': (1129, N), 'oct a2 -1': (1379, N),
        'eave 0': (1270, 980), 'eave 1': (1140, 992), 'eave -1': (1396, 1000), 'eave 2': (1063, 1055), 'eave -2': (1457, 1072),
        'f1 k bl': (1669, 1574), 'f1 k fl': (1789, 1593), 'f1 k fr': (1816, 1660), 'f1 b bl': (1629, 1967), 'f1 b fl': (1742, 1975), 'f1 s bl': (1647, 2312), 'f1 s fl': (1753, 2326),
        'f1 s fr': (1781, 2350), 'f1 a3 bl': (1647, N), 'f1 a3 fl': (1730, N), 'f2 k bl': (1813, 1872),
        'm1 k fl': (508, 1586), 'm1 k fr': (605, 1511), 'm1 k br': (760, 1511), 'm1 b fl': (529, 1959), 'm1 b fr': (637, 1913), 'm1 b br': (775, 1913),
        'm1 s fl': (513, 2309), 'm1 s fr': (600, 2276), 'm1 s br': (743, 2276), 'm1 a3 fr': (655, N), 'm1 a3 br': (757, N), 'm1 a2 fr': (637, N), 'm1 a2 br': (740, N),
        'm2 k fl': (203, 1761), 'm2 k fr': (275, 1716), 'm2 k br': (403, 1710), 'm2 b fl': (218, 2081), 'm2 b fr': (282, 2056), 'm2 b br': (406, 2052),
        'm2 s fr': (273, 2356), 'm2 s br': (390, 2347), 'm2 a3 fr': (314, N), 'm2 a3 br': (394, N),
        'ball': (1270, 294), 'cap 2': (1210, 525), 'cap -2': (1322, 535), 'ring 2': (1221, 627), 'ring -2': (1307, 635), 'ring 0': (1267, 603)},
    DV={'oct k 0': (1444, 1839), 'oct k 1': (1206, 1865), 'oct k 2': (1127, 1928), 'oct k -1': (1681, 1881),
        'oct b 0': (1449, 2502), 'oct b 1': (1256, 2523), 'oct b 2': (1184, 2574), 'oct b -1': (1637, 2517), 'oct b -2': (1696, 2549),
        'oct s 0': (1447, 3112), 'oct s 1': (1265, 3114), 'oct s 2': (1197, 3148), 'oct s -1': (1642, 3115), 'oct s -2': (1694, 3144),
        'oct a3 0': (1444, N), 'oct a3 1': (1283, N), 'oct a3 -1': (1612, N),
        'm1 k fl': (470, 2200), 'm1 k fr': (600, 2142), 'm1 k br': (828, 2138), 'm1 b fl': (525, 2750), 'm1 b fr': (648, 2702), 'm1 b br': (865, 2703),
        'm1 s fr': (655, 3222), 'm1 s br': (835, 3218), 'm1 a3 fr': (686, N), 'm1 a3 br': (836, N), 'm1 a2 fr': (672, N), 'm1 a2 br': (823, N),
        'm2 k fl': (40, 2392), 'm2 k fr': (160, 2345), 'm2 k br': (345, 2340), 'm2 b fl': (85, 2893), 'm2 b fr': (185, 2865), 'm2 b br': (370, 2857),
        'm2 a3 fr': (211, N), 'm2 a3 br': (350, N), 'm2 a2 fr': (200, N), 'm2 a2 br': (333, N),
        'f1 k bl': (2110, 2183), 'f1 k fl': (2276, 2213), 'f1 k fr': (2365, 2296), 'f1 b bl': (2067, 2732), 'f1 b fl': (2229, 2746), 'f1 b fr': (2291, 2795),
        'f1 s bl': (2076, 3217), 'f1 s fl': (2234, 3225), 'f1 s fr': (2294, 3257), 'f1 a3 bl': (2084, N), 'f1 a3 fl': (2206, N), 'f1 a2 bl': (2085, N), 'f1 a2 fl': (2206, N),
        'f2 k bl': (2467, 2528), 'end k 0': (2655, 2690), 'end s 0': (2633, 3385), 'f2 b bl': (2413, 2953), 'f2 b fl': (2535, 2967), 'f2 b fr': (2566, 2987), 'f2 s bl': (2427, 3335), 'f2 s fl': (2540, 3344),
        'f2 s fr': (2574, 3353), 'star': (1458, 255), 'ball': (1455, 478), 'cap 2': (1375, 817), 'cap -2': (1536, 830), 'ring 0': (1452, 940), 'ring 2': (1395, 965), 'ring -2': (1515, 970),
        'eave 0': (1442, 1495), 'eave 1': (1248, 1507), 'eave -1': (1640, 1520), 'eave 2': (1185, 1555), 'eave -2': (1722, 1577)},
    DW={'oct k 0': (501, 578), 'oct k 1': (301, 578), 'oct k 2': (218, 623), 'oct k -1': (662, 618),
        'oct b 0': (502, 1096), 'oct b 1': (350, 1093), 'oct b 2': (303, 1100), 'oct b -1': (647, 1106), 'oct b -2': (688, 1112),
        'oct s 0': (515, 1513), 'oct s 1': (372, 1509), 'oct s -1': (660, 1522), 'oct s 2': (317, 1509),
        'oct a3 0': (502, N), 'oct a3 1': (375, N), 'oct a3 -1': (627, N), 'oct a2 0': (517, N), 'oct a2 1': (392, N), 'oct a2 -1': (640, N),
        'eave 0': (479, 298), 'eave 1': (326, 300), 'eave -1': (633, 339), 'eave 2': (265, 336), 'eave -2': (684, 380),
        'f1 k bl': (930, 838), 'f1 k fl': (1047, 847), 'f1 k fr': (1091, 889), 'f1 b bl': (898, 1208), 'f1 b fl': (1021, 1222), 'f1 b fr': (1053, 1245), 'f1 s bl': (904, 1546),
        'f1 a3 bl': (915, N), 'f1 a3 fl': (998, N), 'f1 a2 bl': (919, N), 'f1 a2 fl': (1003, N),
        'f2 k bl': (1106, 1029), 'f2 k fl': (1197, 1040), 'f2 k fr': (1216, 1054), 'end k 0': (1213, 1113), 'end b 0': (1187, 1362), 'f2 b bl': (1073, 1318), 'f2 b fl': (1172, 1322), 'f2 b fr': (1184, 1333), 'f2 s bl': (1080, 1560), 'f2 s fl': (1183, 1570)},
    DX={'m2 k fr': (985, 330), 'm2 b fl': (555, 950), 'm2 b fr': (878, 1115), 'm2 s fl': (540, 1768), 'm2 s fr': (865, 1860), 'm2 a3 bl': (277, N), 'm2 a3 fl': (540, N), 'm2 a3 fr': (833, N),
        'm2 a2 bl': (250, N), 'm2 a2 fl': (518, N), 'm2 a2 fr': (820, N),
        'm1 k fl': (1604, 840), 'm1 k fr': (1799, 998), 'm1 b bl': (1316, 1481), 'm1 b fl': (1543, 1520), 'm1 b fr': (1724, 1592), 'm1 s bl': (1330, 2085), 'm1 s fl': (1524, 2105),
        'm1 a3 bl': (1364, N), 'm1 a3 fl': (1534, N), 'm1 a3 fr': (1698, N), 'm1 a2 bl': (1354, N), 'm1 a2 fl': (1528, N), 'm1 a2 fr': (1696, N),
        'oct k 1': (2224, 1343), 'oct b 1': (2178, 1855), 'oct b 2': (2084, 1839), 'oct s 1': (2174, 2301), 'oct s 2': (2077, 2286), 'oct a3 2': (2068, N), 'oct a3 1': (2153, N),
        'oct a2 2': (2067, N), 'oct a2 1': (2149, N), 'eave 1': (2183, 1082), 'eave 2': (2088, 1027), 'star': (2008, 10), 'ball': (2009, 190)},
    EC={'f1 k bl': (479, 520), 'f1 k fl': (514, 521), 'f1 k fr': (533, 536), 'f2 k bl': (565, 570), 'f2 k fl': (597, 570), 'f2 k fr': (612, 582), 'end k 0': (630, 600),
        'f1 b bl': (474, 625), 'f1 b fl': (502, 626), 'f1 b fr': (524, 634), 'f2 b bl': (562, 656), 'f2 b fl': (588, 657), 'f2 b fr': (602, 663), 'end b 0': (624, 675),
        'f1 s bl': (476, 713), 'f1 s fl': (505, 714), 'f1 s fr': (524, 720), 'f2 s bl': (562, 728), 'f2 s fl': (589, 730), 'f2 s fr': (605, 735), 'end s 0': (628, 738),
        'm1 k fr': (232, 530), 'm1 k fl': (218, 543), 'm2 k br': (206, 565), 'm2 k fr': (172, 571), 'm2 k fl': (165, 580),
        'm1 b br': (277, 629), 'm1 b fr': (240, 634), 'm1 b fl': (224, 645), 'm2 b br': (205, 657), 'm1 s br': (278, 717), 'm1 s fr': (238, 722),
        'oct a3 0': (344, N), 'oct a3 -1': (379, N), 'oct a2 0': (346, N), 'oct a2 -1': (377, N),
        'star': (349, 184), 'ball': (349, 229), 'cap 2': (338, 290), 'cap -1': (362, 290), 'ring 2': (341, 314), 'ring -1': (358, 314)},
    DY={'oct a3 0': (237, N), 'oct a3 -1': (254, N), 'oct a3 1': (218, N), 'oct a2 0': (238, N), 'oct a2 -1': (255, N), 'oct a2 1': (219, N),
        'f1 a3 bl': (329, N), 'f1 a3 fl': (346, N), 'f1 a2 bl': (330, N), 'f1 a2 fl': (347, N), 'f2 a3 bl': (393, N), 'f2 a3 fl': (409, N), 'f2 a2 bl': (394, N), 'f2 a2 fl': (410, N),
        'f1 k bl': (325, 166), 'f1 k fl': (351, 166), 'f2 k bl': (390, 186), 'f2 k fl': (418, 187), 'end k 0': (443, 199), 'f1 b bl': (323, 231), 'f1 b fl': (349, 232),
        'f2 b bl': (394, 240), 'f2 b fl': (414, 243), 'f1 s fl': (350, 289), 'end s 0': (438, 289), 'm1 a3 fr': (174, N), 'm2 a3 fr': (133, N),
        'cap 2': (227, 23), 'cap -2': (245, 23), 'ring 2': (232, 40), 'ring -2': (243, 40), 'eave 2': (210, 111), 'eave -2': (270, 111)},
    DZ={'oct a3 0': (3652, N), 'oct a3 -1': (3790, N), 'oct a3 1': (3562, N), 'oct a2 0': (3645, N), 'oct a2 -1': (3788, N), 'oct a2 1': (3554, N),
        'm1 k fl': (3222, 1335), 'm1 k fr': (3285, 1307), 'm1 k br': (3415, 1303), 'm2 k fl': (3055, 1403), 'm2 k fr': (3105, 1385), 'm2 k br': (3225, 1370),
        'm1 a3 fr': (3333, N), 'm1 a3 br': (3432, N), 'm2 a3 fr': (3150, N), 'm2 a3 br': (3240, N), 'm1 a2 fr': (3325, N), 'm1 a2 br': (3423, N), 'm2 a2 fr': (3143, N), 'm2 a2 br': (3232, N),
        'eave 2': (3540, 925), 'eave -2': (3925, 920), 'cap 2': (3677, 290), 'cap -2': (3788, 290), 'ring 2': (3693, 410), 'ring -2': (3767, 410)},
    EA={'star': (602, 114), 'ball': (602, 153), 'cap 3': (590, 212), 'cap 0': (613, 212), 'ring 3': (595, 234), 'ring 0': (608, 234),
        'm2 k bl': (526, 323), 'm2 k fl': (564, 328), 'm2 k fr': (577, 338), 'm1 k bl': (577, 357), 'm1 k fl': (609, 360), 'm1 k fr': (620, 369), 'oct k 2': (634, 387), 'oct k 1': (650, 392),
        'm2 b fl': (553, 450), 'm2 b fr': (566, 457), 'm1 b fl': (599, 469), 'm1 b fr': (610, 477), 'oct b 2': (628, 485), 'oct b 1': (640, 489), 'm2 s fr': (567, 562), 'm1 s fr': (615, 572), 'oct s 1': (640, 579),
        'm2 a3 bl': (520, N), 'm2 a3 fl': (547, N), 'm2 a3 fr': (560, N), 'm1 a3 bl': (571, N), 'm1 a3 fl': (594, N), 'm1 a3 fr': (607, N), 'oct a3 1': (634, N), 'oct a3 2': (622, N), 'west belt': (511, N)},
    EB={'cap 2': (953, 274), 'cap -2': (1001, 274), 'ring 2': (960, 324), 'ring -2': (995, 324), 'eave 2': (895, 543), 'eave -2': (1071, 545), 'oct a3 0': (965, N), 'oct a3 -1': (1018, N), 'oct a3 1': (905, N),
        'oct k 1': (880, 669), 'oct k 0': (955, 666), 'oct b 1': (905, 893), 'oct b 0': (965, 889), 'f1 k bl': (1288, 718), 'f1 k fl': (1378, 722), 'f1 a3 bl': (1290, N), 'f1 a3 fl': (1344, N),
        'f2 a3 bl': (1568, N), 'f2 a3 fl': (1612, N), 'hotel': (1655, N), 'f1 b bl': (1278, 921), 'f1 b fl': (1365, 925)},
    ED={'oct a3 1': (224, N), 'oct a3 2': (206, N), 'oct a2 1': (223, N), 'oct a2 2': (205, N), 'oct k 1': (236, 48), 'oct b 1': (228, 128), 'oct s 1': (225, 199), 'm1 a3 br': (117, N), 'm1 a2 br': (116, N), 'hotel': (372, N)},
    EE={'gm head': (320, 251), 'gf head': (425, 248), 'gm floor': (320, 344), 'gf floor': (425, 344), 'wall belt': (160, 187), 'wall sill': (165, 253), 'rear': (481, N)})
SEEN['DU'] |= {'gm head': (1037, 2402), 'gf head': (1482, 2399)}
SEEN['DV'] |= {'gm head': (1192, 3400), 'gf head': (1767, 3383)}
SEEN['DW'] |= {'gm head': (333, 1690), 'gf head': (762, 1688), 'gf floor': (762, 2008)}
# Where to look for each camera first: how far from the corner bay, metres, and in which direction, degrees.
ROUGH = dict(DU=(35, -60), DV=(40, -58), DW=(35, -45), DX=(45, -165), EC=(55, -70), DY=(45, -55), DZ=(70, -40), EA=(75, 165), EB=(85, -45), ED=(35, -155), EE=(35, -70))


def camera(n, s, w=1):
    """The camera of one photograph for given sizes of the building."""
    pts = np.array([place(s, k) for k in SEEN[n]])
    pix = [SEEN[n][k] for k in SEEN[n]]
    size = SIZE[n]
    scale = size[0]/900

    def errors(p):
        a = project(p, pts, size)
        return np.array([e for (u, v), q in zip(a, pix) for e in ((u-q[0])/scale, 0 if q[1] is None else (v-q[1])/scale)]+[p[7]/.05, p[5]/.03])
    best = None
    d, a = ROUGH[n]
    for dist in (d*.7, d, d*1.4):
        for turn in (-15, 0, 15):
            for f in (.8, 1.3, 2):
                at = np.array([s.ox, s.oy])+dist*unit(a+turn)
                p = [*at, -47, radians(a+turn+180), .1, 0, f*size[0], 0]
                # Turn the lens so that the middle of the picks lies right.
                for _ in range(3):
                    m = project(p, pts, size)
                    if not np.isfinite(m).all():
                        break
                    p[3] -= float(np.clip((np.mean([q[0] for q in pix])-m[:, 0].mean())/p[6], -.6, .6))
                t = least_squares(errors, p, x_scale=[3, 3, 1, .05, .05, .02, size[0]/8, .03], loss='soft_l1', f_scale=2, max_nfev=80)
                if best is None or t.cost < best.cost:
                    best = t
    return best.x


def soft(e):
    """An error in the picture, so that one bad pick does not pull the rest."""
    return np.sign(e)*np.sqrt(2*(np.sqrt(1+e*e)-1))


def solve(cams, s, names):
    keys = list(GUESS)
    n = len(names)

    def split(q):
        return dict(zip(names, q[:8*n].reshape(n, 8))), SimpleNamespace(**dict(zip(keys, q[8*n:])))

    def errors(q):
        c, g = split(q)
        r = []
        for k, p in c.items():
            size, scale = SIZE[k], SIZE[k][0]/900
            a = project(p, np.array([place(g, x) for x in SEEN[k]]), size)
            for (u, v), (x, y) in zip(a, SEEN[k].values()):
                r += [soft((u-x)/scale/1.5), 0 if y is None else soft((v-y)/scale/1.5)]
            r += [p[5]/.03, p[7]/.08]
        return np.array([*r, *((getattr(g, k)-a)/b for k, (a, b) in GUESS.items())])
    start = np.r_[np.concatenate([cams[k] for k in names]), [getattr(s, k) for k in keys]]
    scale = np.r_[np.concatenate([[3, 3, 1, .05, .05, .02, SIZE[k][0]/8, .03] for k in names]), [b for _, b in GUESS.values()]]
    t = least_squares(errors, start, x_scale=scale, max_nfev=200)
    return (*split(t.x), t)


WORDS = dict(
    DU=dict(title='The Yesler-Leary Building', dated='about 1884', library='UW Libraries, UW6229', source=UW+'seattle/id/3065',
            notes='The corner of Front Street, at the right, and Mill Street, when the building was new. The First National Bank is behind the corner door. Two boys sit on the walk, over '
                  'the sign of F. C. Young & Co. at 816 Front, who sold shirts, neckwear and underwear. The walk is a storey of stone above the street. The building was measured from this '
                  'picture and the next ten, so it fits by itself.'),
    DV=dict(title='The Yesler-Leary Building with its weather vane', dated='1884 to 1887', library='Arthur Churchill Warner, UW Libraries, Warner 303', source=UW+'warner/id/619',
            notes='The most detailed of these pictures. The vane is an arrow with a star over it, and four letters give the winds. The same sign as in DU is on the wall of the walk. Front '
                  'Street goes north at the right.'),
    DW=dict(title='Front Street north from Mill', dated='about 1887', library='Moore, UW Libraries, UW12511', source=UW+'seattle/id/3040',
            notes='From some four metres above the street, so probably from an upper window. The awnings of Front Street are out, and wagons wait in the crossing. The tip of the spire is cut off.'),
    DX=dict(title='Mill Street east, along the Yesler-Leary Building', dated='1886 or 1887', library='Arthur Churchill Warner, UW Libraries, Warner 302', source=UW+'warner/id/618',
            notes='From the walk in front of the store of Z. C. Miles. Charles Naher, watchmaker and jeweler, has the awning and the shop under the bays. The Occidental Hotel is behind.'),
    DY=dict(title='The Yesler-Leary Building and Front Street', dated='about 1886', library='MOHAI, SHS5559', source=UW+'imlsmohai/id/7269',
            notes='The whole front on Front Street, with both of its bays and the iron cresting. The Miles store is at the left end. The print cuts the vane off.'),
    DZ=dict(title='Mill Street west, the day before the fire', dated='June 5, 1889', library='UW Libraries, UW2250', source=UW+'curtis/id/2034',
            notes='The title of the library gives the day. On the next afternoon everything here burnt. The Occidental Hotel is at the right, the Korn Block at the left. The negative is among those of '
                  'Asahel Curtis, but an unknown person took it.'),
    EA=dict(title='Mill Street east from the railroad', dated='about 1887', library='W. F. Boyd, from Paul Dorpat', source=MILL,
            notes='The Post Building with its round gable, the brick store of Z. C. Miles, and the Yesler-Leary Building with its tower. The Occidental Hotel is being carried on to '
                  'Second Street, with scaffolds on it. The back of the print says that it was taken the day before the fire. Dorpat shows that this cannot be.'),
    EB=dict(title='The first street car', dated='autumn of 1884', library='Theodore Peiser, UW Libraries, A. Curtis 16377', source=UW+'curtis/id/2035',
            notes='A horse car of the Seattle Street Railway stands on Mill Street with Mayor Leary and men of the city. The Occidental Hotel is at the right, the building of the mayor behind.'),
    EC=dict(title='The turntable of the cable cars', dated='spring of 1889', library='Frank La Roche, from Paul Dorpat', source=CLAPBOARDS,
            notes='1888 is lettered on the print, but the cable cars of Front Street ran only from March 1889. Three months later the building was gone. The dark trim of its walls '
                  'stands out here.'),
    ED=dict(title='Mill Street in deep snow', dated='winter of 1884 to 1885', library='Prosch album, UW Libraries, UW5856', source=UW+'prosch_washington/id/235',
            notes='The new building is at the left, the Occidental Hotel in the middle. The album has the winter of 1884 to 1885 and twenty inches of snow. The library has February 1884.'),
    EE=dict(title='The ruins of the Yesler-Leary Building', dated='June 1889', library='MOHAI, SHS2340', source=UW+'imlsmohai/id/7148',
            notes='After the fire of June 6. The iron front of the ground floor stands at the corner, with the door of the bank. Behind it is the brick wall towards the store of Z. C. Miles.'))
# The first street car and the day before the fire, by fit_first_street_car.py.
ELSEWHERE = 'DZ', 'EB'
FIRST = {n: -1651-50*i for i, n in enumerate(sorted(SCAN))}


def write(folder, cams, s):
    rows = []
    cams = {n: p for n, p in cams.items() if n not in ELSEWHERE}
    for n, p in cams.items():
        file, cut = SCAN[n]
        with Image.open(folder/file) as im:
            assert im.size == SIZE[n], (n, im.size)
            cut = cut or (0, 0, *im.size)
            im = im.convert('RGB').crop(cut)
        middle = (SIZE[n][0]/2-cut[0])/im.width, (SIZE[n][1]/2+p[7]*SIZE[n][0]-cut[1])/im.height
        k = min(1, WIDE/im.width)
        if k < 1:
            im = im.resize((WIDE, round(im.height*k)), Image.LANCZOS)
        im.save(PUBLIC/f'survey/later/{n}.jpg', quality=84 if k < 1 else 92, optimize=True)
        size = list(im.size)
        im.thumbnail((248, 170))
        im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=80)
        picks = {said(name): (place(s, name), ((u-cut[0])*k, (v-cut[1])*k)) for name, (u, v) in SEEN[n].items() if v is not None}
        words = dict(WORDS[n])
        rows.append({**entry(n, [*p[:6], p[6]*k], picks, size=size, first=FIRST[n], centre=middle, source=words.pop('source'), **words), 'size': size})
        print(n, 'error at 900 wide', rows[-1]['rms'], 'middle', np.round(middle, 3))
    path = DATA/'later/photographs.json'
    old = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in cams]
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in [*old, *rows])+'\n]}\n')


def main():
    np.set_printoptions(suppress=True, linewidth=160)
    s = SimpleNamespace(**{k: a for k, (a, _) in GUESS.items()})
    names = sorted(SEEN)
    cams = {n: camera(n, s) for n in names}
    for n, p in cams.items():
        print(n, p.round(2))
    cams, s, t = solve(cams, s, names)
    sd = spread(t)[8*len(names):]
    for n, p in cams.items():
        a = project(p, np.array([place(s, x) for x in SEEN[n]]), SIZE[n])
        k = 900/SIZE[n][0]
        e = {x: (round((u-q[0])*k, 1), None if q[1] is None else round((v-q[1])*k, 1)) for x, (u, v), q in zip(SEEN[n], a, SEEN[n].values())}
        size = {x: hypot(i, j or 0) for x, (i, j) in e.items()}
        print(n, p.round(3), 'median', round(float(np.median(list(size.values()))), 2), 'fov', round(degrees(2*np.arctan(SIZE[n][0]/2/p[6])), 1))
        print('   worst', [(x, *e[x]) for x in sorted(size, key=size.get)[-9:]])
    for (k, v), d in zip(vars(s).items(), sd):
        print(f'{k:8}{v:9.2f} ± {d:.2f}   from {GUESS[k][0]}')
    if len(sys.argv) > 1:
        write(Path(sys.argv[1]), cams, s)


if __name__ == '__main__':
    main()
