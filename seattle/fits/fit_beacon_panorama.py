"""The cameras of CG, CH and BX on Beacon Hill, and the houses in front of them.

    python3 -m seattle.fits.fit_beacon_panorama             prints the cameras, the houses and the errors
    python3 -m seattle.fits.fit_beacon_panorama --write     puts the cameras into the captions too

CG and CH are two halves of one panorama. 1279 features that both show lie on one homography
to 1.4 px, so they were taken from one spot, and here they share it. BX was taken from another
place nearer the cove and has a camera of its own.

Everything is solved at once: the three cameras, and for each house a box with a gable. A house
has a place, two sides, the height of its floor, its eave and its ridge, and the overhang of
its roof. All houses stand square to the plat of the hill, whose axes are SE and NE. What is
known beforehand goes in with its own error: the place and the sides from the Sanborn maps of
1888 and 1893, and the floor from the heights printed at the street corners.

CG is a trimmed print. Its lens points some 170 px left of the middle of the scan, so the place of
that point is solved too. The place of the panorama is held where the hill was baked to it. Left
free it moves 2.7 m, less than its error.

The marks in CHECK never enter the fit. They show what it is worth.
See docs/research/beacon-panorama.md.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.paths import DATA
from seattle.tools import later_photographs

SE, NE = np.array([.8433, -.5374]), np.array([.5374, .8433])
VIEWS = dict(CG=(1400, 825), CH=(1280, 739), BX=(1517, 692))

# name: east and north of the middle, side along SE, side along NE, way of the ridge, floor,
# wall and rise expected. Then the errors allowed where they are not the usual ones.
USUAL = dict(xy=2., side=.8, floor=1., wall=2., rise=1.5)
HOUSES = dict(
    H1=(115, -1995.3, 6.2, 11.8, 'NE', 8.6, 5.5, 3, {}),
    R1=(92, -2028.9, 7.2, 9.7, 'NE', 4.5, 3.5, 2.8, {}),
    R2=(56.6, -2004.5, 8.1, 8.8, 'NE', -5.7, 3.2, 2.5, dict(xy=5)),
    K1=(42.3, -1926.8, 6.5, 7.5, 'NE', -18.0, 4, 2.2, dict(xy=3, side=1.5)),
    K2=(46, -1917.6, 4.5, 10, 'NE', -16.5, 2.5, 1, dict(xy=6, side=3)),
    K3=(28, -1896, 7, 5, 'SE', -21.6, 3, 2, dict(xy=8, side=3)),
    K5=(37, -1886, 7, 5, 'SE', -20.3, 3, 2, dict(xy=6, side=3)),
    K6=(46, -1893, 5, 6, 'NE', -19.7, 2.5, .8, dict(xy=6, side=3)),
    K7=(48, -1872, 5, 7, 'NE', -20.0, 2.5, .8, dict(xy=8, side=3)),
    K8=(32.7, -1853, 8, 6, 'SE', -22.7, 3.5, 2, dict(xy=6, side=3)),
    D=(70.4, -1877.8, 6, 11.5, 'NE', -12.6, 4.5, 2.5, dict(side=2)),
    DW=(63, -1888, 4, 6, 'NE', -12.8, 3, 2, dict(xy=6, side=2)),
    DS=(61, -1895, 4, 6, 'NE', -13.2, 2.2, .8, dict(xy=5, side=2)),
    F=(47.2, -1823, 6.5, 6.5, 'SE', -20.3, 4, 1.8, dict(xy=5, side=3)),
    J=(4.8, -1889, 7, 7, 'SE', -27.5, 5, 3, dict(xy=5, side=3)),
    N1=(-70.7, -1727.1, 5.5, 8, 'NE', -48.7, 3.7, 2.2, {}),
    N2=(-62.1, -1732.4, 5.5, 8, 'NE', -47.1, 3.7, 2.2, {}),
    W=(-98.4, -1639.3, 8, 6, 'SE', -49.5, 5, 2, dict(side=3)),
    WW=(-96, -1643, 4, 6, 'NE', -49.4, 3.5, 1.8, dict(xy=5, side=3)),
    E=(92.8, -1808.5, 10, 7, 'SE', -12.5, 6, 2, dict(xy=6, side=4)),
    b2=(133.8, -1773.8, 10.9, 6.9, 'SE', -11.0, 4.1, 2.5, dict(xy=6, side=3)),
    b0=(164.9, -1832.2, 9.1, 4.8, 'SE', 2.2, 3.4, 1.7, dict(xy=5, side=2)),
    X4=(105.3, -1416.9, 6.5, 11.5, 'NE', -20.2, 3.5, 2.5, dict(xy=4, side=4)),
    P1=(-76.1, -1895.4, 4.5, 6, 'NE', -42.1, 3, 2, dict(xy=6, side=3)),
    P2=(-60, -1862, 5, 12, 'NE', -40.6, 2.6, 2, dict(xy=9, side=4)),
    C1=(-114, -1504.5, 10, 7.6, 'SE', -51.1, 4, 2, dict(side=1.6)),
    C2=(-109.5, -1495.5, 10, 6.8, 'SE', -50.9, 4, 2, dict(side=1.6)),
    C3=(-104.5, -1487.4, 10, 7.1, 'SE', -50.7, 4, 2, dict(side=1.6)),
    C4=(-99, -1479, 10, 7.3, 'SE', -49.7, 4, 2, dict(side=1.6)),
    M1=(21, -1579.4, 5.9, 10, 'NE', -36.4, 5, 2, dict(side=1)),
    D1=(2.8, -1572.4, 6.7, 9.5, 'NE', -38.6, 4, 2, dict(side=1.5)),
    L1=(37, -1566, 4.5, 7.6, 'NE', -35.0, 4.5, 1.5, dict(side=1.3)),
    T1=(-7, -1525.6, 7.7, 5.7, 'SE', -38.0, 5, 2, dict(side=1.5)),
    GA=(-60.1, -1537.5, 11, 5.8, 'SE', -42.8, 5.5, 2, dict(side=2)),
    GB=(-56.1, -1531.1, 11, 5.5, 'SE', -42.6, 5.5, 2, dict(side=2)),
    B1=(37, -1526, 6.5, 7, 'SE', -33.5, 3, 1.5, dict(xy=6, side=2)),
    G1=(14.3, -1560.8, 6.7, 4.1, 'SE', -37.6, 3.8, 2.2, dict(xy=6, side=2)),
    G2=(21.2, -1562.7, 6.8, 4.5, 'SE', -37.0, 3.4, 2.3, dict(xy=6, side=2)),
)
# Corners picked on the scans at six to eight times their size, in pixels. S, E, N and W are the
# corners of the house: Sf at the foot of the wall, So the corner of the roof at the eave.
# r1 and r2 are the ends of the ridge, r1 to the SW or the NW.
PICKS = {
    'H1 CG': dict(r1=(1067, 580), r2=(1165, 553), So=(1114, 643), Eo=(1209, 610), Wo=(1018, 624), Wf=(1013, 704), Sf=(1111, 722)),
    'R1 CG': dict(r1=(607, 770), r2=(755, 725), Eo=(820, 801)),
    'R1 CH': dict(r1=(1063.1, 708), r2=(1205.4, 671.7), Eo=(1267.3, 746.1), Wo=(1004, 740.9), So=(1123, 783.5)),
    'R2 CH': dict(r1=(583.2, 737.6), r2=(688.6, 714.6), Wo=(561.2, 755.6)),
    'K1 CG': dict(r1=(284, 667), So=(299.5, 687), Sf=(300.5, 717), Eo=(361, 673.5)),
    'K2 CG': dict(r1=(385.5, 669.5), r2=(426, 660.5), So=(403, 678.5), Eo=(445, 669)),
    'K3 CG': dict(r1=(335.5, 616), r2=(376.5, 627), Wo=(320, 634), So=(362, 645)),
    'K5 CG': dict(r1=(399, 606), r2=(440, 616), Wo=(382.5, 622), So=(424.5, 632)),
    'K6 CG': dict(r1=(413, 634), r2=(452, 628), So=(433, 645), Eo=(472, 638.5)),
    'K7 CG': dict(r1=(442, 612), r2=(484, 607), So=(466, 628), Eo=(501, 620.5)),
    'K8 CG': dict(r1=(429.5, 580), r2=(466, 587), Wo=(415, 602), So=(452.5, 610), Eo=(478, 603)),
    'D CG': dict(r1=(669, 562), r2=(713, 554), So=(687.5, 595), Eo=(729, 585), Sf=(686, 620)),
    'DW CG': dict(r1=(640.5, 583.5), So=(652, 602.5), Wo=(630, 602), Wf=(631, 621), Sf=(651.5, 623)),
    'DS CG': dict(r1=(586, 623), r2=(607, 619), So=(601.5, 632), Eo=(622.5, 628)),
    'F CG': dict(Wo=(574, 578), So=(601, 586.5), r2=(613, 562), Sf=(600.5, 601)),
    'J CG': dict(r1=(128, 616), r2=(165, 627), Wo=(103, 654), So=(142, 666)),
    'N1 CG': dict(r1=(89, 559), r2=(128, 553.5), So=(95.5, 576.5), Eo=(135.5, 571), Sf=(96, 600)),
    'N2 CG': dict(r1=(139.5, 567), r2=(180, 561), So=(148, 584.5), Eo=(187.5, 579), Sf=(149, 601), Ef=(186, 598)),
    'W CG': dict(r1=(147, 500.5), r2=(180, 505.5), Wo=(139.5, 509), Wf=(140, 524.5)),
    'WW CG': dict(r1=(157.5, 512), So=(166.5, 524), Eo=(182, 520), Sf=(166, 538), Wf=(151, 537)),
    'E CG': dict(r1=(868, 480), r2=(912, 485), Wo=(848, 497), So=(890.5, 504), Eo=(931, 497), Sf=(890, 543)),
    'b2 CG': dict(r1=(1052, 444), r2=(1099, 448), Wo=(1043, 461), So=(1090, 466), Wf=(1045, 482), Sf=(1090, 482)),
    'b0 CG': dict(r1=(1278, 430), r2=(1352, 437), Wo=(1272, 443), So=(1345, 450), Sf=(1338, 472)),
    'X4 CG': dict(r1=(920.5, 368.5), r2=(936, 368), So=(928, 378), Eo=(943, 377.5), Wo=(911.5, 375), Wf=(912, 389.5), Sf=(927, 390), Ef=(941, 388.5)),
    'P1 CH': dict(r1=(174, 622), r2=(254, 612), So=(181, 648), Eo=(262, 637), Sf=(181, 671), Ef=(257, 661)),
    'P2 CH': dict(r2=(446, 600), Eo=(458.5, 621), So=(380, 632), Ef=(455, 632)),
    'C1 CG': dict(Wo=(265, 461), r1=(273, 452), r2=(288, 454), So=(281, 463)),
    'C1 CH': dict(Wo=(747, 415), r1=(754, 409), r2=(767, 411), So=(760, 418)),
    'C1 BX': dict(Wo=(449, 513), r1=(473, 497), r2=(484, 505), So=(463, 522), Eo=(503, 520), Wf=(452, 541), Sf=(468, 550)),
    'C2 CG': dict(Wo=(290, 457), r1=(297, 448), r2=(311, 451), So=(303, 459)),
    'C2 CH': dict(Wo=(769, 412), r1=(776, 405), r2=(788, 408), So=(781, 414)),
    'C2 BX': dict(Wo=(516, 503), r1=(540, 486), r2=(551, 495), So=(531, 513), Eo=(574, 510), Sf=(536, 546)),
    'C3 CG': dict(Wo=(312, 453), r1=(319, 445), r2=(331, 447), So=(324, 455)),
    'C3 CH': dict(Wo=(789, 408), r1=(797, 402), r2=(808, 404), So=(800, 411)),
    'C3 BX': dict(Wo=(580, 497), r1=(604, 481), r2=(615, 488), So=(597, 505), Eo=(638, 505), Sf=(601, 530)),
    'C4 CG': dict(Wo=(332, 449), r1=(340, 441), r2=(352, 444), So=(345, 451)),
    'C4 CH': dict(Wo=(808, 405), r1=(814, 400), r2=(827, 402), So=(820, 409)),
    'C4 BX': dict(Wo=(640, 489), r1=(664, 472), r2=(676, 480), So=(656, 497), Sf=(662, 520)),
    'M1 CG': dict(r1=(627, 449), So=(637, 459), Eo=(656, 457)),
    'M1 CH': dict(r1=(1083, 408), So=(1092, 418), Eo=(1113, 416)),
    'M1 BX': dict(r1=(817, 556), r2=(904, 548), So=(829, 584), Eo=(912, 578), Wo=(808, 571), Sf=(830, 636), Ef=(911, 628)),
    'D1 CG': dict(r1=(571, 449), So=(580, 459), Eo=(600, 456)),
    'D1 CH': dict(r1=(1030, 409), So=(1039, 418), Eo=(1056, 416)),
    'D1 BX': dict(r1=(731, 545), r2=(804, 540), So=(740, 573), Eo=(810, 568)),
    'L1 CG': dict(r1=(700, 445), r2=(719, 443), So=(706, 452), Eo=(724, 450)),
    'L1 CH': dict(r1=(1153, 404), r2=(1168, 402), So=(1160, 411), Eo=(1175, 409)),
    'L1 BX': dict(r1=(1049, 552), r2=(1126, 544), So=(1061, 570), Eo=(1132, 564)),
    'T1 CG': dict(Wo=(558, 438), r1=(564, 429), r2=(583, 430), So=(582, 440)),
    'T1 CH': dict(Wo=(1018, 398), r1=(1023, 390), r2=(1041, 390), So=(1040, 400)),
    'T1 BX': dict(Wo=(935, 494), r1=(960, 473), r2=(982, 482), So=(958, 502), Eo=(1001, 500), Sf=(957, 540), Wf=(938, 527)),
    'GA CG': dict(r1=(404, 436), r2=(422, 437), So=(415, 446), Wo=(395, 444), Eo=(431, 447), Sf=(414, 464)),
    'GA CH': dict(r1=(872, 395), r2=(890, 395), So=(883, 404), Wo=(865, 402), Eo=(898, 405), Sf=(882, 421)),
    'GB CG': dict(r2=(440, 437), So=(431, 447), Eo=(450, 448)),
    'GB CH': dict(r2=(907, 395), So=(898, 405), Eo=(914, 404)),
    'B1 BX': dict(r1=(1283, 485), r2=(1315, 494.5), So=(1296, 509.5), Eo=(1334, 509)),
    'G1 BX': dict(r1=(917, 530), r2=(939, 543), Wo=(902.5, 552), So=(926, 563)),
    'G2 BX': dict(r1=(947, 534), r2=(975, 549), Wo=(932, 560), So=(960, 573)),
}
# These never enter the fit.
CHECK = {('H1 CG', 'Wo'), ('R1 CH', 'So'), ('C1 BX', 'Eo'), ('C2 CG', 'So'), ('C3 CH', 'r1'), ('C4 BX', 'So'), ('M1 BX', 'Eo'), ('D1 CH', 'So'),
         ('L1 BX', 'r2'), ('T1 CG', 'So'), ('GA CH', 'So'), ('N2 CG', 'Eo'), ('D CG', 'Eo'), ('K8 CG', 'So'), ('E CG', 'Eo'), ('C1 CH', 'r2'), ('L1 CG', 'So')}
# Points of Viewfinder far off, which hold the directions: number and the error allowed in px.
FAR = {49, 306, 107, 68, 332, 67, 43}
# The four peaks of the sheds of the Oregon Improvement Company are solved with the rest.
SHEDS = {23: (-652.0, -547.4, -39.0), 24: (-677.9, -592.9, -39.0), 25: (-672.3, -633.8, -42.3), 26: (-695.4, -695.8, -42.3)}
# Features that CG and CH both show, one to a square of 65 px, matched by their surroundings:
# x and y in CG, x and y in CH.
SAME = np.array([
    (43.7, 626.7, 550.3, 561.9), (56.5, 518.6, 561.9, 467.1), (56.7, 545.3, 562.1, 490.2), (87.8, 535.2, 589.0, 481.8), (101.2, 595.9, 600.4, 535.0),
    (104.6, 747.3, 603.0, 669.5), (113.9, 328.6, 611.6, 299.1), (125.0, 671.7, 621.5, 601.2), (127.0, 504.7, 623.8, 454.0), (144.9, 569.7, 639.3, 512.1),
    (148.7, 614.7, 642.7, 552.3), (162.1, 679.4, 654.1, 609.6), (162.4, 314.9, 653.9, 286.7), (171.3, 722.9, 662.0, 648.6), (177.5, 338.1, 667.6, 307.0),
    (188.4, 498.7, 678.3, 450.4), (216.6, 438.0, 703.3, 396.3), (225.7, 534.0, 711.5, 481.9), (227.0, 293.7, 711.1, 266.9), (238.8, 489.5, 723.2, 442.5),
    (244.4, 329.6, 727.1, 299.2), (245.4, 734.0, 729.2, 660.9), (254.1, 785.6, 735.2, 707.9), (256.5, 708.5, 739.0, 638.8), (257.5, 604.1, 741.7, 544.6),
    (260.8, 527.4, 743.2, 476.6), (263.1, 796.9, 743.2, 718.4), (264.8, 437.1, 746.5, 395.6), (279.5, 754.8, 758.4, 681.1), (282.7, 301.1, 761.2, 273.2),
    (289.2, 335.7, 768.0, 304.3), (300.5, 587.4, 778.2, 530.8), (300.6, 651.7, 778.6, 589.1), (324.2, 462.1, 800.5, 418.4), (334.6, 617.4, 810.5, 559.5),
    (345.5, 459.2, 819.9, 416.0), (349.0, 663.9, 822.9, 601.4), (360.4, 569.1, 833.7, 515.7), (361.8, 305.9, 833.6, 276.6), (363.5, 450.7, 835.8, 408.1),
    (369.4, 329.0, 841.6, 297.1), (384.1, 775.7, 854.3, 704.5), (386.1, 798.3, 855.0, 724.9), (395.0, 516.7, 865.2, 468.1), (402.3, 780.5, 871.0, 710.1),
    (409.7, 720.9, 878.6, 654.7), (426.4, 684.0, 894.8, 621.8), (434.8, 646.5, 902.3, 588.4), (436.8, 574.0, 903.7, 521.4), (439.4, 286.4, 905.5, 257.8),
    (446.6, 376.4, 912.0, 340.4), (448.5, 258.8, 913.5, 232.9), (454.3, 445.6, 919.7, 404.2), (459.4, 248.5, 923.5, 222.6), (461.6, 562.7, 927.1, 512.1),
    (463.5, 411.5, 928.5, 372.4), (464.4, 388.8, 929.6, 350.6), (464.8, 636.6, 929.4, 579.2), (466.1, 514.5, 930.7, 467.5), (469.6, 787.8, 933.0, 719.9),
    (484.9, 692.9, 948.8, 631.9), (497.6, 767.3, 959.5, 702.0), (517.6, 306.0, 978.6, 276.4), (520.8, 274.3, 981.5, 245.7), (523.1, 690.3, 984.3, 631.2),
    (534.7, 559.5, 995.3, 510.0), (537.5, 766.0, 997.3, 703.0), (543.4, 790.9, 1003.0, 726.9), (544.6, 366.1, 1005.2, 330.9), (566.1, 460.9, 1025.2, 418.8),
    (568.8, 612.7, 1027.7, 559.9), (575.3, 254.6, 1032.4, 227.1), (578.7, 406.7, 1036.6, 368.8), (585.7, 748.0, 1042.9, 687.8), (587.9, 255.0, 1045.2, 227.3),
    (596.2, 594.5, 1054.1, 544.3), (600.6, 450.1, 1058.3, 409.6), (600.7, 572.9, 1060.1, 524.0), (602.0, 662.7, 1060.0, 608.4), (628.0, 341.3, 1083.3, 307.3),
    (630.4, 469.3, 1086.2, 428.1), (637.1, 273.9, 1091.3, 243.9), (652.7, 562.9, 1107.6, 516.0), (656.8, 716.9, 1111.0, 662.0), (670.4, 198.5, 1121.5, 173.7),
    (682.5, 332.2, 1135.2, 298.4), (689.3, 596.4, 1142.8, 549.0), (699.8, 476.2, 1152.7, 435.1), (700.4, 677.6, 1154.5, 626.3), (710.1, 454.4, 1163.0, 414.3),
    (710.3, 273.2, 1161.7, 241.7), (715.4, 248.8, 1166.5, 219.1), (722.2, 564.2, 1175.1, 519.3), (722.6, 663.2, 1175.1, 614.5), (729.0, 363.1, 1180.1, 327.4),
    (737.7, 515.9, 1190.1, 473.1), (757.3, 438.9, 1207.3, 399.4), (758.5, 630.1, 1210.9, 583.2), (762.2, 720.7, 1214.7, 670.7), (777.0, 271.8, 1226.9, 239.9),
    (795.3, 394.9, 1245.9, 358.2), (797.0, 257.4, 1246.2, 226.4), (798.6, 363.0, 1249.1, 326.3), (799.8, 512.8, 1250.8, 471.2), (801.6, 583.7, 1253.2, 539.5),
    (807.9, 285.3, 1256.7, 253.0), (813.5, 640.5, 1264.5, 595.2),
])
# Where the cameras stood when the ground of the hill was baked.
STOOD = dict(CG=(99.363, -2123.395, 37.882), BX=(234.802, -1842.91, 31.256))
# What stands far beyond the houses, from the Sanborn maps alone: east, north, height, and where
# it is on the scans. In the fit with an error of 4 px, for the lens of CG. The academy is on the map of 1888, its height is that
# of the ground. The two sheds on the docks are on the maps of 1884 and 1888, Ocean Dock and
# City Dock, and their height is the one solved here.
MAPPED = [
    ('academy, west corner', 145.3, -1315, -12, dict(CG=(1028, 349))),
    ('academy, south corner of the wing', 173, -1321.8, -12, dict(CG=(1095, 351))),
    ('academy, east corner', 178.8, -1312.7, -12, dict(CG=(1109, 350))),
    ('Ocean Dock, north peak', -643.7, -536.1, -37.8, dict(CG=(72, 287), CH=(573, 265), BX=(1160, 112))),
    ('Ocean Dock, south peak', -674.9, -585.1, -38.2, dict(CG=(12, 288), CH=(524, 267), BX=(1042, 116))),
    ('City Dock, north peak', -671, -627.8, -42.7, dict(CH=(508, 273), BX=(995, 129))),
    ('City Dock, south peak', -704, -679.4, -42.8, dict(CH=(451, 275), BX=(863, 136))),
]
NAMES = list(HOUSES)
CORNERS = dict(S=(1, -1), E=(1, 1), N=(-1, 1), W=(-1, -1))


def axes(turn, tilt, roll):
    right = np.array([np.cos(turn), np.sin(turn), 0])
    ahead = np.array([-np.sin(turn)*np.cos(tilt), np.cos(turn)*np.cos(tilt), np.sin(tilt)])
    up = np.cross(right, ahead)
    return np.array([right*np.cos(roll)+up*np.sin(roll), up*np.cos(roll)-right*np.sin(roll), ahead])


def project(camera, points):
    at, look, lens, middle = camera
    a = (np.atleast_2d(points)-at)@look.T
    return np.c_[middle[0]+lens*a[:, 0]/a[:, 2], middle[1]-lens*a[:, 1]/a[:, 2]]


def cameras(p):
    """p: the place of the panorama, then turn, tilt, roll and lens of CG and CH, then BX. The last
    two are how far the lens of CG points from the middle of the scan, in 100 px."""
    def one(name, at, q, off=0):
        return at, axes(*q[:3]), 1000*np.exp(q[3]), np.array(VIEWS[name])/2+100*off
    return dict(CG=one('CG', p[:3], p[3:7], p[-2:]), CH=one('CH', p[:3], p[7:11]), BX=one('BX', p[11:14], p[14:18]))


class Marks:
    """The picks as arrays, so that all corners of all houses are found in one step."""
    def __init__(self, checks):
        rows = [(NAMES.index(key.split()[0]), key.split()[1], k, at) for key, picks in PICKS.items() for k, at in picks.items()
                if ((key, k) in CHECK) == checks]
        self.house = np.array([r[0] for r in rows])
        self.view = np.array([r[1] for r in rows])
        self.at = np.array([r[3] for r in rows], float)
        self.names = [f'{NAMES[r[0]]} {r[1]} {r[2]}' for r in rows]
        along = np.array([HOUSES[NAMES[r[0]]][4] == 'NE' for r in rows])
        self.kind = np.array(['ridge' if r[2][0] == 'r' else r[2][1] for r in rows])
        turn = []
        for (_, _, k, _), ne in zip(rows, along):
            end = -1 if k == 'r1' else 1
            turn.append(((0, end) if ne else (end, 0)) if k[0] == 'r' else CORNERS[k[0]])
        self.sign, self.ne = np.array(turn, float), along

    def points(self, h):
        x, y, w, d, floor, wall, rise, over = h[self.house].T
        slope = rise/(np.where(self.ne, w, d)/2)
        out = np.where(self.kind == 'f', 0, over)
        a, b = self.sign[:, 0]*(w/2+out), self.sign[:, 1]*(d/2+out)
        z = np.select([self.kind == 'f', self.kind == 'o'], [floor, floor+wall-over*slope], floor+wall+rise)
        return np.c_[x+a*SE[0]+b*NE[0], y+a*SE[1]+b*NE[1], z]

    def errors(self, eyes, h):
        out, p = np.empty_like(self.at), self.points(h)
        for name in eyes:
            k = self.view == name
            if k.any():
                out[k] = project(eyes[name], p[k])-self.at[k]
        return out


def start():
    """The first values of the houses and the errors allowed."""
    first, free = [], []
    for x, y, w, d, _, floor, wall, rise, more in HOUSES.values():
        e = {**USUAL, **more}
        first.append([x, y, w, d, floor, wall, rise, .3])
        free.append([e['xy'], e['xy'], e['side'], e['side'], e['floor'], e['wall'], e['rise'], .12])
    return np.array(first), np.array(free)


def far(letter):
    marks = next(q for q in later_photographs.stored() if q['letter'] == letter)['marks']
    return [(m['i'], m['name'], np.array(m['xyz']), np.array(m['obs'])*VIEWS[letter]) for m in marks]


def solve():
    marks, (first, free) = Marks(False), start()
    known = {k: [m for m in far(k) if m[0] in FAR] for k in VIEWS}
    sheds = {k: [m for m in far(k) if m[0] in SHEDS] for k in VIEWS}
    place = list(SHEDS)
    peaks = np.array(list(SHEDS.values()))
    n = 18+first.size

    def errors(p):
        eyes, h, s = cameras(p), p[18:n].reshape(-1, 8), p[n:-2].reshape(-1, 3)
        out = [marks.errors(eyes, h).ravel()/1.2]
        for k in VIEWS:
            if known[k]:
                out.append((project(eyes[k], [m[2] for m in known[k]])-[m[3] for m in known[k]]).ravel()/3)
            if sheds[k]:
                out.append((project(eyes[k], [s[place.index(m[0])] for m in sheds[k]])-[m[3] for m in sheds[k]]).ravel()/3)
        for _, *at, seen in MAPPED:
            out += [(project(eyes[k], at)[0]-q)/4 for k, q in seen.items()]
        out.append(same(eyes).ravel()*.3)
        out += [(p[:3]-STOOD['CG'])*100, (p[11:14]-STOOD['BX'])*100, p[-2:]/5]
        out.append(((h-first)/free).ravel())
        out.append(((s-peaks)/12).ravel())
        return np.concatenate(out)

    p0 = np.r_[99.1, -2121.7, 38.9, .1121, -.1018, .0318, .6412, .401, -.1047, .003, .553,
               234.1, -1841.3, 31.9, .714, -.1132, -.0212, 1.2033, first.ravel(), peaks.ravel(), -2, 0]
    scale = np.r_[1, 1, 1, [.01]*8, 1, 1, 1, [.01]*4, np.ones(first.size+peaks.size+2)]
    found = least_squares(errors, p0, x_scale=scale, loss='soft_l1', f_scale=1)
    spread = np.sqrt(np.diag(np.linalg.pinv(found.jac.T@found.jac)))
    return found.x, spread, n


def same(eyes):
    """How far the features of CG fall from the same ones in CH."""
    (_, a, f, (x, y)), (_, b, g, (u, v)) = eyes['CG'], eyes['CH']
    r = np.c_[(SAME[:, 0]-x)/f, (y-SAME[:, 1])/f, np.ones(len(SAME))]@a@b.T
    return np.c_[u+g*r[:, 0]/r[:, 2], v-g*r[:, 1]/r[:, 2]]-SAME[:, 2:]


def main(write):
    p, spread, n = solve()
    eyes, h = cameras(p), p[18:n].reshape(-1, 8)
    print('CG and CH stand at', p[:3].round(2), '±', spread[:3].round(2))
    print('CG points at', eyes['CG'][3].round(), '±', (100*spread[-2:]).round())
    print('BX stands at', p[11:14].round(2), '±', spread[11:14].round(2))
    for k, i in dict(CG=3, CH=7, BX=14).items():
        fov = 2*np.degrees(np.arctan(VIEWS[k][0]/2/eyes[k][2]))
        print(k, 'turn, tilt, roll', p[i:i+3].round(4), '±', spread[i:i+3].round(4), 'lens', fov.round(2), '±', (fov*spread[i+3]).round(2))
    for title, m in ('fitted', Marks(False)), ('held back', Marks(True)):
        miss = m.errors(eyes, h)
        off = np.hypot(*miss.T)
        for k in VIEWS:
            q = off[m.view == k]
            if len(q):
                print(f'{title:10}{k}: {len(q):4} marks, half within {np.median(q):.1f} px, rms {np.sqrt((q**2).mean()):.1f}, worst {q.max():.1f}')
        for name, e, o in zip(m.names, miss, off):
            if o > (3.5 if title == 'fitted' else 0):
                print(f'    {title} {name:10}', e.round(1))
    print('features of CG in CH: half within', np.median(np.hypot(*same(eyes).T)).round(1), 'px')
    peaks = p[n:-2].reshape(-1, 3)
    for i, s, e in zip(SHEDS, peaks, spread[n:-2].reshape(-1, 3)):
        print('shed', i, 'solved', s.round(1), '±', e.round(1), 'was', SHEDS[i])
    for name, x, y, z, at in MAPPED:
        print(f'    map  {name:34}', *(f'{k} {(project(eyes[k], (x, y, z))[0]-at[k]).round(1)}' for k in at))
    for k in VIEWS:
        for i, name, xyz, at in far(k):
            print(f'    {k} {i:4} {name:30}', (project(eyes[k], xyz)[0]-at).round(1), '' if i in FAR else 'not used')
    print('house      east    north     SE    NE  floor   wall   rise   over   error')
    for name, r, e in zip(NAMES, h, spread[18:n].reshape(-1, 8)):
        print(f'{name:5}', *(f'{v:7.2f}' for v in r), '  ±', *(f'{v:.1f}' for v in e[:7]), ' from the map', *(r[:2]-HOUSES[name][:2]).round(1))
    if write:
        # The captions count the turn from true north, 32.5 degrees from the grid of the scene.
        file = DATA/'later/captions.json'
        captions = json.loads(file.read_text())
        for k, i in dict(CG=3, CH=7, BX=14).items():
            at, turn = eyes[k][0], p[i:i+3]
            captions[k]['pose'] = dict(cam=np.round(at, 3).tolist(), az=round(turn[0]+np.radians(32.5), 6), tilt=round(turn[1], 6), roll=round(turn[2], 6),
                                       fov=round(float(2*np.degrees(np.arctan(VIEWS[k][0]/2/eyes[k][2]))), 4),
                                       **({'centre': np.round(eyes[k][3]/VIEWS[k], 5).tolist()} if k == 'CG' else {}))
        file.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        later_photographs.recaption()
    return eyes, h


if __name__ == '__main__':
    main('--write' in sys.argv)
