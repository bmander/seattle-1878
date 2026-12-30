"""What was read from the scan of photograph DD, house by house. See fit_waterfront_cabins_houses.py.

Rows and columns are pixels of the scan. at= is how far behind the front of the house a wall stands, in metres."""
import numpy as np
from .fit_waterfront_cabins_houses import House

# Front Street climbs from Pike to Pine. y and height of the walk, from the levels the map of 1893 prints.
FRONT = [315, 420], [-21.7, -14.3]


def street(y):
    return float(np.interp(y, *FRONT))


# ---------------------------------------------------------------- Front Street, the west side

# The Hotel York, on the map of 1893 the Ripley.
h = House('PK0418', -343.25, 333.4, on='brick', paint='brick', trim='sandstone', start=1890.3, name='Hotel York, formerly the Ripley')
h.box(5566, (258, 303), 6590, (1500, 1540), 24.9, floor=street(333.4), roof='flat', high=0.9, cut=2.48)
h.add('york', r=h.boxes[0][1], z=[h.boxes[0][2], h.boxes[0][3]], cut=2.48)    # the two street fronts, see waterfront-cabins-york.js
bays = [5652, 5782, 5900, 6022, 6146, 6268, 6392, 6516]
for (a, b), (c, d), some in [((345, 385), (485, 518), [0, 1, 3, 4, 7]), ((604, 640), (736, 768), []), ((806, 838), (944, 976), []), ((1012, 1046), (1146, 1174), [0, 4, 6])]:
    for i, u in enumerate(bays):
        t = (u-bays[0])/(bays[-1]-bays[0])
        top, low = a+(b-a)*t, c+(d-c)*t
        h.hole(u-26, top, u+26, low, head='segment', trim='brick', ring=0.13, sash='brown', lit=0)
        if i in some:
            h.dark(u-24, low-(low-top)*0.36, u+24, low-6, out=0.02)
h.hole(5628, 1236, 5690, 1390, head='segment', trim='brick', sash='brown').hole(6300, 1262, 6350, 1400, head='segment', trim='brick', sash='brown').hole(6452, 1266, 6508, 1402, head='segment', trim='brick', sash='brown')
h.door(6326, 1402, 6382, 1540, paint='brown', trim='brick')
h.patch(5570, (1186, 1186), 6590, (1200, 1212), 'brown', out=0.14)
h.patch(5566, (262, 304), 6590, (276, 318), 'brick', out=0.16)
h.patch(5574, (488, 520), 6584, (596, 634), 'white', out=0.04).patch(5582, (496, 528), 6576, (588, 626), 'black', out=0.06)
us = [5644, 5742, 5852, 5944, 6040, 6156, 6256, 6364, 6464, 6526]
h.word('HOTELYORK.', us, [503+(u-5644)*.034 for u in us], [585+(u-5644)*.034 for u in us], 92, out=0.09, feet=True, thick=.21)
for u, low in [(5836, 1190), (6218, 1190), (6456, 1200)]:
    h.pole(u, 280 if u != 6218 else 200, low, on=-0.1, thick=0.16, skin='iron')
for u0, u1, rows in [(5742, 5838, [(490, 500), (735, 768), (940, 972), (1150, 1182)]), (6352, 6456, [(476, 508), (735, 775), (950, 985), (1158, 1195)])]:
    for top, low in rows:
        h.deck(u0, low, u1, 0.9, skin='iron', thick=0.06, high=0.85, rail='iron')
    for (_, a), (b, _) in zip(rows, rows[1:]):
        h.line(u0+20, a, u1-24, b+30, wide=0.35, high=0.06, on=-0.45, skin='iron')
for u0, u1, v in [(5545, 5620, 246), (5832, 5870, 248), (5938, 5980, 252), (6056, 6100, 255), (6182, 6228, 266), (6322, 6346, 275), (6424, 6462, 268)]:
    h.chimney(u0, v, u1, v+60, 0.35, deep=0.6, skin='brick/brick')
for u, v in [(5965, 200), (6070, 200), (6086, 200), (6430, 215)]:
    h.chimney(u, v, u, 262, 0.4, skin='pipe')

# Miles House: two floors of open galleries between the end walls, over a basement.
h = House('PK0198', -335.3, 407.1, on='clapboard', paint='tan', trim='brown', paint_=None)
del h.record['paint_']
h.box(1287, (566, 598), 2392, (1240, 1240), 15.6, at=1.8, floor=street(407), roof='flat', high=0.25, sides=dict(back=dict(bays=7, storeys=2, first=4.2, ground='shop', window='sash', trim='white'), left=dict(bays=0)))
h.box(1287, (568, 570), 1363, (1240, 1240), 1.9, at=0, main=True)
h.box(2294, (596, 600), 2374, (1240, 1240), 1.9, at=0, main=True)
h.v = 0
h.add('awning', u=[h.front(1284, 580)[0], h.front(2380, 600)[0]], v=[-0.35, 1.85], z=[h.front(1800, 604, -0.35)[1], h.front(1800, 578, 1.8)[1]], skin='tarroof/tar', trim='brown', thick=0.4)
h.v = 1.8
# The ceiling of each gallery and the wall right below it lie in deep shade.
h.patch(1370, (588, 590), 2294, (616, 640), 'brown', out=0.02).patch(1370, (772, 775), 2294, (840, 866), 'black', out=0.02).patch(1920, (1086, 1090), 2360, (1146, 1150), 'black', out=0.02)
for u0, v0, u1, v1 in [(1386, 626, 1424, 714), (1436, 626, 1476, 716), (1634, 640, 1678, 724), (1768, 652, 1808, 716), (1984, 656, 2028, 738), (2194, 660, 2234, 746), (2244, 662, 2284, 748)]:
    h.hole(u0, v0, u1, v1, trim='white', sash='white')
for u0, v0, u1, v1 in [(1532, 652, 1578, 768), (1856, 668, 1902, 772), (2098, 678, 2138, 790)]:
    h.dark(u0, v0, u1, v1, ring=0.1, trim='brown')
for u0, v0, u1, v1 in [(1394, 862, 1456, 930), (1812, 902, 1864, 1016), (2204, 934, 2264, 1032)]:
    h.hole(u0, v0, u1, v1, trim='brown', sash='white')
for u0, v0, u1, v1, p in [(1488, 872, 1540, 972, 'white'), (1572, 874, 1624, 972, 'brown'), (1704, 898, 1752, 984, 'tan'), (2048, 928, 2092, 1064, 'white'), (2128, 936, 2180, 1076, 'black')]:
    h.door(u0, v0, u1, v1, paint=p, trim='brown')
h.v = 0
h.deck(1363, (768, 768+30), 2296, 0, back=1.8, skin='brown', rail='brown', thick=0.22)
h.deck(1363, (1040, 1085), 2296, 0, back=1.8, skin='brown', rail='brown', thick=0.22)
for u in [1490, 1632, 1766, 1902, 2040, 2168]:
    s = (u-1363)*0.032
    h.pole(u, 585+s, 1250, on=0.06, thick=0.13, skin='brown')
h.stair(1786, 1052, 2080, 798, on=-0.55, skin='brown')
h.wash(1896, 962, 2118, 976, [(1902, 1960, 1020), (1962, 2036, 1006), (2064, 2118, 1026)], 0.05)
h.chimney(2348, 562, 2392, 610, 1.2)
h.chimney(1668, 530, 1694, 580, 9)

# The house below its north end, 1527½ Front, with open galleries on two floors.
h = House('PK0140', -350.8, 409.6, on='boards', paint='weathered', trim='brown')
h.box(1300, (1112, 1140), 1915, (1412, 1440), 5.2, at=1.7, roof='lean', up='back', ridge=(1600, 975), roofing='roof/shingle', over=0.1)
h.v = 0
h.add('awning', u=[h.front(1300, 1110)[0], h.front(1920, 1130)[0]], v=[-0.2, 1.75], z=[h.front(1600, 1126, -0.2)[1], h.front(1600, 1112, 1.7)[1]], skin='roof/shingle', trim='brown', thick=0.14)
h.v = 1.7
h.hole(1492, 1146, 1536, 1216, trim='brown', sash='white', lit=0).hole(1656, 1160, 1698, 1238, trim='brown', sash='white')
h.dark(1362, 1168, 1384, 1212)
h.deck(1300, (1240, 1270), 1915, 1.7, high=0.35, rail='weathered', skin='brown', thick=0.25)
h.deck(1300, (1412, 1445), 1915, 1.7, skin='weathered', thick=0.2)
h.v = 0
for u in [1306, 1456, 1610, 1758, 1905]:
    h.pole(u, 1112+(u-1306)*0.047, 1480, on=0.08, thick=0.15, skin='brown')

# ---------------------------------------------------------------- Front Street, the east side

three = dict(storeys=3, first=4.0, window='sash', bays=5)
# The Oxford: shops below, two floors of lodgings with two gabled bays above.
h = House('PK0211', -292.95, 388.3, on='clapboard', paint='tan', trim='brown')
h.box(2454, (738, 762), 3447, (1180, 1210), 18.8, floor=street(388.3), roof='gable', ridge=(2950, 652), along='u', roofing='roof/shingle', sides=dict(front=dict(storeys=3, first=3.9, ground='shop', trim='brown'), back=dict(three, bays=6), left=dict(three), right=dict(three)))
h.patch(2456, (738, 764), 3444, (752, 778), 'cream', out=0.12)
h.patch(2456, (886, 912), 3444, (892, 918), 'brown', out=0.1).patch(2456, (926, 950), 3444, (932, 956), 'brown', out=0.1).patch(2456, (892, 918), 3444, (926, 950), 'buff', out=0.05)
for u0, v0, u1, v1 in [(2736, 764, 2780, 868), (2852, 772, 2892, 876), (3240, 786, 3286, 884), (3344, 790, 3392, 890), (2736, 926, 2780, 1040), (2852, 938, 2892, 1046), (3344, 960, 3392, 1050)]:
    h.hole(u0, v0, u1, v1, trim='brown')
h.bay(2492, 722, 2640, 1070, (2566, 648), paint='tan')
h.v = -0.9
h.holes([(2516, 762, 2554, 870), (2570, 762, 2612, 870), (2516, 922, 2554, 1030), (2570, 922, 2612, 1030)], trim='brown').patch(2492, 738, 2640, 752, 'cream', out=0.08)
h.v = 0
h.bay(2982, 738, 3134, 1090, (3058, 660), paint='tan')
h.v = -0.9
h.holes([(3008, 774, 3052, 876), (3068, 776, 3112, 876), (3008, 942, 3052, 1052), (3068, 942, 3112, 1052)], trim='brown').patch(2982, 752, 3134, 766, 'cream', out=0.08).patch(2982, 902, 3134, 930, 'buff', out=0.06)
h.v = 0
h.add('awning', u=[h.u[0], h.u[1]], v=[-1.6, 0], z=[h.front(2950, 1112)[1], h.front(2950, 1088)[1]], skin='roof/shingle', trim='brown', thick=0.15)
for u, v in [(2480, 606), (2799, 616), (3158, 625)]:
    h.chimney(u-13, v, u+13, v+80, 9.4)

# Our Home, painted white, with the same two bays.
h = House('PK0216', -292.95, 370.1, on='clapboard', paint='white', trim='white')
h.box(3447, (832, 862), 4424, (1180, 1215), 18.4, floor=street(370.1), roof='gable', ridge=(3930, 756), along='u', sides=dict(front=dict(storeys=3, first=3.9, ground='shop', trim='white'), back=dict(three, bays=6), left=dict(three), right=dict(three)), roofing='roof/weathered')
for u0, v0, u1, v1 in [(3514, 864, 3552, 966), (3598, 868, 3638, 968), (4010, 886, 4050, 984), (4094, 888, 4136, 988), (4168, 1004, 4192, 1080), (4010, 1048, 4050, 1140), (4094, 1050, 4136, 1140), (3514, 1026, 3552, 1130)]:
    h.hole(u0, v0, u1, v1, trim='grey', sash='grey')
h.bay(3780, 830, 3925, 1140, (3852, 762), paint='white')
h.v = -0.9
h.holes([(3802, 874, 3844, 980), (3862, 876, 3904, 982), (3800, 1040, 3842, 1140), (3856, 1040, 3900, 1140)], trim='grey', sash='grey')
h.v = 0
h.bay(4234, 852, 4376, 1160, (4304, 784), paint='white')
h.v = -0.9
h.holes([(4256, 892, 4298, 994), (4312, 894, 4354, 996), (4256, 1056, 4298, 1150), (4312, 1056, 4354, 1150)], trim='grey', sash='grey')
h.v = 0
h.add('awning', u=[h.u[0], h.u[1]], v=[-1.6, 0], z=[h.front(3950, 1165)[1], h.front(3950, 1145)[1]], skin='roof/shingle', trim='white', thick=0.15)
for u, v in [(3746, 704), (4088, 734), (4398, 744)]:
    h.chimney(u-13, v, u+13, v+80, 9.2)

# Bradford House.
h = House('PK0401', -292.95, 351.0, on='clapboard', paint='buff', trim='brown')
h.box(4428, (928, 972), 5380, (1290, 1330), 18.8, floor=street(351), roof='gable', ridge=(4900, 852), along='u', sides=dict(front=dict(storeys=3, first=3.9, ground='shop', trim='brown'), back=dict(three, bays=6), left=dict(three), right=dict(three)))
h.patch(4430, (934, 976), 5378, (946, 988), 'cream', out=0.12)
h.patch(4430, (1068, 1112), 5378, (1074, 1118), 'brown', out=0.1).patch(4430, (1074, 1118), 5378, (1104, 1148), 'cream', out=0.05).patch(4430, (1104, 1148), 5378, (1110, 1154), 'brown', out=0.1)
h.holes([(4456, 1086, 4488, 1170), (5096, 1000, 5138, 1096), (4520, 960, 4560, 1060)], trim='brown')
h.bay(5174, 946, 5320, 1300, (5254, 888), paint='buff')
h.v = -0.9
h.holes([(5204, 996, 5246, 1096), (5262, 1000, 5304, 1098), (5204, 1156, 5246, 1262), (5262, 1158, 5304, 1264)], trim='brown').patch(5174, 956, 5320, 976, 'cream', out=0.08)
h.v = 0
h.bay(4724, 916, 4870, 1250, (4806, 868), paint='buff')
h.v = -0.9
h.holes([(4752, 976, 4794, 1076), (4810, 978, 4852, 1078)], trim='brown')
h.v = 0
for u, v in [(4640, 790), (4870, 830), (5124, 802)]:
    h.chimney(u-16, v, u+16, v+90, 9.4)

# The boarding house at 1509 Front: a hip roof over two bodies and a side bay, and a porch below.
h = House('PK0398', -349.0, 355.9, on='clapboard', paint='buff', trim='brown')
h.box(4535, (980, 990), 4792, (1330, 1330), 23.5, floor=street(356)-0.6, roof='hip', rise=1.5, over=0.7, roofing='roof/shingle', sides=dict(back=dict(bays=3, storeys=2, window='sash'), left=dict(bays=5, storeys=2, window='sash')))
h.hole(4632, 1010, 4690, 1114, trim='brown')
h.dark(4644, 1076, 4688, 1112, out=0.03)
h.dark(4592, 1200, 4732, 1244, ring=0.12, trim='brown', open=None).dark(4600, 1244, 4732, 1262)
# The front falls back twice to the south. One roof with its ridge along the front covers both parts.
h.box(4700, (1008, 1012), 5064, (1330, 1330), 8.4, at=1.9, floor=street(356)-0.6, roof='hip', rise=1.3, over=0.7, sides=dict(back=dict(bays=0)))
h.v = 1.9
h.hole(4822, 1040, 4872, 1142, trim='brown').hole(4988, 1068, 5030, 1164, trim='brown')
h.box(4800, (1012, 1024), 4972, (1330, 1330), 20, at=2.6, floor=street(356)-0.6, roof='flat')
h.v = 1.6
h.roof(4792, (1200, 1216), 5136, (1216, 1236), 1.7, trim='brown')
for u in [4800, 4878, 4932, 5054, 5120]:
    h.pole(u, 1228, 1340, on=0.1, skin='brown')
h.patch(4976, 1236, 5060, 1340, 'brown', on=1.55)
h.chimney(4626, 812, 4660, 900, 6, skin='brick/brick')
h.chimney(4660, 790, 4694, 900, 6.6, skin='brick/brick')
h.chimney(4850, 828, 4890, 930, 7, skin='brick/brick')

# Palmer House: three floors of galleries on the side to the bay.
h = House('PK0451', -331.2, 278.1, on='clapboard', paint='cream', trim='brown')
h.box(8452, (1206, 1246), 9492, (1590, 1640), 15.2, at=2.2, floor=street(284), roof="flat", high=0.3, sides=dict(back=dict(storeys=2, first=4.0, ground='shop', window='sash', bays=7), left=dict(bays=0, paint='grey')))
h.box(9430, (1290, 1294), 9492, (1760, 1764), 2.3, at=0, main=True)
h.v = 0
h.add('awning', u=[h.front(8446, 1240)[0], h.front(9498, 1290)[0]], v=[-0.35, 2.25], z=[h.front(8900, 1262, -0.35)[1], h.front(8900, 1226, 2.2)[1]], skin='tarroof/tar', trim='brown', thick=0.3)
h.v = 2.2
h.holes([(8528, 1284, 8560, 1358), (8648, 1298, 8682, 1366), (8782, 1290, 8816, 1372), (8996, 1310, 9028, 1382), (9166, 1306, 9200, 1394), (9360, 1316, 9394, 1402)], trim='grey', sash='white')
h.dark(8882, 1296, 8918, 1410, ring=0.08, trim='brown').dark(9288, 1300, 9320, 1430, ring=0.08, trim='brown')
h.holes([(8574, 1444, 8604, 1490), (8716, 1450, 8748, 1496), (8976, 1462, 9010, 1500), (9162, 1470, 9194, 1550), (9348, 1490, 9372, 1560)], trim='grey', sash='white')
h.door(8566, 1490, 8606, 1566, paint='brown').door(8706, 1496, 8748, 1570, paint='brown').door(9282, 1490, 9320, 1594, paint='black')
h.v = 0
h.deck(8456, (1392, 1440), 9434, 0, back=2.2, rail='weathered', skin='brown', thick=0.2)
h.deck(8456, (1566, 1604), 9434, 0, back=2.2, rail='weathered', skin='brown', thick=0.2)
for u in [8464, 8622, 8792, 8952, 9108, 9270]:
    h.pole(u, 1244+(u-8464)*0.045, 1790, on=0.06, thick=0.12, skin='weathered')
h.sign(8732, (1590, 1602), 9046, (1636, 1650), 'WINSOR & CO.', on=-0.1, ink='black', board='cream')
h.box(8456, (1625, 1625), 9410, (1800, 1800), 1.4, at=0.9, paint='cream', main=None)
h.hole(8580, 1650, 8632, 1762, trim='brown', ring=0).hole(8826, 1690, 8876, 1732, trim='brown').hole(9322, 1690, 9376, 1742, trim='brown')
h.stair(8906, 1790, 8980, 1735, on=-1.2, skin='weathered').stair(9000, 1720, 9106, 1630, on=-0.6, skin='brown')
h.wash(8796, 1472, 9112, 1488, [(8800, 8850, 1510), (8852, 8880, 1530), (8884, 8940, 1545), (8958, 9010, 1522), (9014, 9106, 1530)], 0.02)
h.chimney(8690, 1204, 8712, 1240, 3).chimney(8740, 1200, 8762, 1240, 6).chimney(9198, 1226, 9222, 1260, 4).chimney(8444, 1190, 8462, 1225, 3)

# ---------------------------------------------------------------- Railroad Avenue and West Street

# The London House.
h = House('PK0357', -454.05, 297.2, on='clapboard', paint='cream', trim='brown')
h.box(8680, (1930, 1990), 9862, (3400, 3440), 38.4, roof='flat', high=0.6, sides=dict(left=dict(bays=0), back=dict(bays=5, storeys=3, window='sash'), right=dict(bays=9, storeys=4, window='sash')))
h.v = 0
W1, W2 = h.u
z = h.front(9260, 1908, -0.6)[1]
top = h.front(9260, 1858, 1.2)[1]
# A roof of shingles leans back from the cornice all round, with a flat deck behind it.
h.box(8640, (1888, 1888), 9880, (1896, 1896), 39.6, at=-0.6, floor=z-0.18, top=z, wide=(W1-0.6, W2+0.6), paint='brown', on='plain', foot=z-0.18, main=None)
h.v = 0
h.add('skirt', r=[W1-0.6, -0.6, W2+0.6, 39.0], z=[z, top], inset=1.8, skin='roof/shingle')
h.patch(8682, (1912, 1972), 9860, (1916, 1976), 'brown', out=0.2).patch(8682, (1958, 1990), 9860, (1964, 1996), 'brown', out=0.12)
for u in range(8820, 9860, 41):
    t = (u-8680)/1180
    h.patch(u-3, 1922+48*t, u+4, 1958+34*t, 'brown', out=0.45)
for (a, b), (c, d) in [((2106, 2132), (2114, 2140)), ((2200, 2224), (2208, 2232)), ((2346, 2370), (2354, 2378)), ((2410, 2430), (2418, 2438))]:
    h.patch(8680, (a, b), 9862, (c, d), 'brown', out=0.12)
h.patch(8680, (2688, 2706), 9862, (3400, 3440), 'clapboard/buff', out=0.02)
for (u0, v0, u1, v1), dark in [((8896, 1980, 8944, 2092), 0), ((8982, 1980, 9034, 2100), 1), ((9216, 1990, 9270, 2106), 1), ((9306, 1990, 9356, 2100), 0), ((9530, 1994, 9588, 2112), 1), ((9682, 1998, 9740, 2116), 1), ((9750, 1998, 9806, 2116), 1),
                               ((8888, 2204, 8942, 2330), 0), ((8974, 2208, 9028, 2336), 1), ((9212, 2216, 9268, 2348), 1), ((9298, 2218, 9352, 2348), 1), ((9680, 2228, 9732, 2358), 1), ((9742, 2230, 9800, 2350), 0),
                               ((8896, 2484, 8960, 2634), 0), ((9016, 2488, 9074, 2636), 1), ((9166, 2490, 9222, 2640), 1), ((9234, 2492, 9290, 2640), 0), ((9362, 2496, 9422, 2640), 1), ((9530, 2500, 9588, 2650), 1), ((9672, 2502, 9732, 2652), 1), ((9742, 2504, 9796, 2654), 0)]:
    h.hole(u0, v0, u1, v1, trim='brown', sash='grey', ring=0.13)
    if dark:
        h.dark(u0+3, v1-(v1-v0)*0.38, u1-3, v1-3, out=0.02)
h.hole(8822, 2796, 8882, 2942, trim='brown').hole(8888, 2796, 8948, 2942, trim='brown').hole(9672, 2814, 9726, 2954, trim='brown').hole(9736, 2814, 9790, 2960, trim='brown')
h.sign(8940, (2368, 2376), 9560, (2404, 2416), 'THE LONDON HOUSE', ink='white', board='cream', out=0.09)
h.patch(8966, (2688, 2704), 9660, (3230, 3250), 'white', out=0.05).patch(8976, (2698, 2714), 9650, (3222, 3242), 'brown', out=0.07)
# Only these letters of the board are free of the tower before it. The words are not known.
h.sign(9044, 2718, 9098, 2800, 'P', board='brown', ink='white', out=0.09).sign(9400, 2730, 9560, 2812, 'ED', board='brown', ink='white', out=0.09).sign(8986, 2830, 9042, 2920, 'S', board='brown', ink='white', out=0.09)
# The bay at the north west corner, a round front of three sides under a cone.
u0, u1 = h.front(8648, 2100, -0.9)[0], h.front(8808, 2100, -0.4)[0]
z0, z1 = h.front(8730, 2388, -0.9)[1], h.front(8730, 1920, -0.9)[1]
path = [[u0, 1.9], [u0-0.0, 0.1], [u0+0.75, -0.9], [u0+2.3, -0.9], [u1, 0.0]]
h.add('prism', path=path, z=[z0, z1], on='clapboard', paint='cream')
h.v = -0.9
h.holes([(8726, 1990, 8776, 2086), (8728, 2206, 8782, 2324)], trim='brown', sash='white')
h.patch(8708, 2104, 8792, 2112, 'brown', out=0.08).patch(8708, 2196, 8792, 2204, 'brown', out=0.08).patch(8708, 2344, 8792, 2354, 'brown', out=0.08).patch(8708, 1912, 8792, 1924, 'brown', out=0.2)
a = h.front(8745, 1690, 0.4)
h.add('cone', at=[a[0], 0.6], r=2.1, z=[z, a[1]], sides=8)
h.v = 0
# The north side lies in the shade. Its windows can be counted, not measured: two rows of narrow ones.
for v, high in [((2006, 1975), 108), ((2232, 2205), 100)]:
    for i in range(11):
        x, t = 1.8+i*3.35, i/10
        for dx in (0, 1.05):
            zt = h.end(8640-i*32, v[1]+(v[0]-v[1])*t, W1)[1]
            h.add('hole', side='left', on=W1, t=[x+dx, x+dx+0.8], z=[zt-2.1, zt-0.1], trim='brown', sash='grey', ring=0.1)
for i in range(6):
    zt = h.front(8690, 2492)[1]
    h.add('hole', side='left', on=W1, t=[4+i*5.6, 4.9+i*5.6], z=[zt-2.6, zt-0.3], trim='brown', sash='grey', ring=0.1)
h.wash(9362, 2660, 9738, 2392, [(9366, 9410, 2700), (9412, 9470, 2690), (9472, 9500, 2660), (9504, 9540, 2640, 'canvas/grey'), (9550, 9590, 2590), (9600, 9660, 2520), (9664, 9738, 2430)], -1.0)

# The Puget Sound Cider and Vinegar Company, on the map of 1893 the packers Hunt and Campbell.
h = House('PK0349', -493.5, 301.6, on='boards', paint='brown', trim='brown')
h.box(9326, (3112, 3130), 9990, (3425, 3440), 22, roof='gable', along='v', ridge=(9640, 2930), roofing='roof/shingle', over=0.35)
us = [9530, 9550, 9571, 9590, 9608, 9638, 9660, 9681, 9702, 9722]
h.word('PUGETSOUND', us, [2990-26*(1-((u-9626)/100)**2) for u in us], [3014-26*(1-((u-9626)/100)**2) for u in us], 21)
us = [9418, 9443, 9464, 9489, 9516, 9560, 9601, 9622, 9645, 9671, 9697, 9723, 9750, 9793, 9824, 9846]
rows = [3118, 3104, 3090, 3076, 3064, 3050, 3047, 3047, 3047, 3051, 3060, 3070, 3082, 3098, 3114, 3124]
h.word('CIDER&VINEGARCO.', us, [v-44 for v in rows], rows, 30)
h.sign(9506, (3080, 3084), 9756, (3122, 3126), 'PACKERS.', ink='white').sign(9436, 3148, 9514, 3178, 'FISH', ink='white').sign(9738, 3152, 9876, 3184, 'PICKLES', ink='white')
h.dark(9530, 3210, 9640, 3436, ring=0.1, trim='brown').patch(9530, 3140, 9716, 3194, 'boards/weathered', out=0.08)
h.hole(9358, 3246, 9402, 3336, trim='weathered').patch(9458, 3282, 9508, 3370, 'grey', out=0.05)
h.line(9576, 2950, 9640, 2880, on=-0.3, wide=0.12).line(9640, 2880, 9714, 2960, on=-0.3, wide=0.12)
for u0, v0, u1, v1, d in [(9790, 3245, 9860, 3290, 0.7), (9796, 3290, 9880, 3345, 0.8), (9750, 3330, 9800, 3380, 0.6), (9810, 3345, 9860, 3385, 0.8), (9858, 3340, 9920, 3380, 0.8), (9804, 3382, 9900, 3402, 0.9), (9750, 3380, 9800, 3435, 0.7), (9836, 3402, 9880, 3436, 0.8), (9910, 3380, 9964, 3436, 0.8), (9900, 3180, 9966, 3240, 0.7), (9906, 3240, 9960, 3380, 0.7)]:
    a, b, low, hi = h.rect(u0, v0, u1, v1, -1.6)
    h.add('crate', r=[a, -1.6-d/2, b, -1.6+d/2], z=[low, hi], skin='boards/tan')

# ---------------------------------------------------------------- the wharf
# Louch, Augustine and Company. The map of 1893 draws its front askew to the street. The photograph
# shows it some metres longer toward the north.
h = House('PK0161', -517.9, 370.65, turn=288.4, on='boards', paint='brown', trim='brown', name='Louch, Augustine and Company, warehouse')
# Its north end wall does not show, though the front stands at an angle. So the first metres are drawn thin.
h.box(3350, (2673, 2700), 4960, (3347, 3440), 14, floor=-53.0, roof='gable', ridge=(3700, 2592), along='u', over=0.4)
h.box(2985, (2666, 2672), 3352, (3330, 3347), 0.8, floor=-53.0, roof='flat', high=0.1, main=True)
# Behind its front the house lies square to the streets, as the map has it.
h.box(3560, 2700, 4955, 3440, 32, at=0, floor=-53.0, top=h.front(4000, 2690, 0)[1]-0.6, roof='gable', rise=2.2, along='v', main=None, wide=(-9., 9.), spin=[*h.back(-506., 370.), -18.4])
h.v = 0
h.box(3822, (2592, 2600), 4566, (2760, 2760), 1.6, at=-0.12, roof='none', main=None)
h.v = -0.12
h.word('1888', [4038, 4126, 4226, 4324], 2622, 2734, 76, feet=True, thick=.22)
h.stroke([(4046, 2612), (4356, 2616), (4400, 2636), (4420, 2682), (4398, 2728), (4352, 2748), (4044, 2742), (4000, 2722), (3982, 2676), (4002, 2632), (4046, 2612)], wide=0.09)
us = [3482, 3555, 3637, 3718, 3794, 3856, 3925, 3988, 4060, 4136, 4222, 4302, 4360, 4422, 4496, 4606, 4726, 4804, 4872]
feet = [2980, 2985, 2986, 2988, 2990, 2990, 2945, 2902, 2874, 2860, 2862, 2872, 2892, 2930, 2972, 3014, 3020, 3022, 3022]
h.word('LOUCH,AUGUSTINE&CO.', us, [v-106 for v in feet], feet, 68)
h.hole(3330, 2686, 3396, 2738, trim='weathered', sash='white').hole(3328, 2810, 3396, 2868, trim='weathered', sash='white').hole(4588, 3098, 4640, 3168, trim='weathered', open=True)
h.dark(4206, 3110, 4326, 3350, ring=0.12, trim='brown').dark(3916, 3082, 3990, 3206)
h.patch(2990, (2982, 2990), 4200, (2992, 3006), 'brown', out=0.25)

# The fish market of S. Mutch and Sons. It is as wide as on the map of 1893, and stands 2 m further north.
h = House('PK0324', -496.0, 354.0, on='boards', paint='brown', trim='brown', name='Fish market of S. Mutch and Sons')
h.box(4926, (3008, 3012), 5857, (3400, 3420), 22, roof='gable', along='v', ridge=(5392, 2706), over=0.4)
h.box(5216, 2655, 5392, 2780, 3.0, at=1.2, roof='gable', along='v', ridge=(5310, 2598), over=0.35, main=None)
h.v = 0
h.word('FISH', [5236, 5312, 5386, 5486], [2882, 2868, 2862, 2882], [2952, 2950, 2952, 2950], 66)
h.sign(5156, (2972, 2976), 5616, (3012, 3018), 'S. MUTCH & SONS.', ink='white', font=1)
h.sign(5024, (3046, 3052), 5712, (3090, 3100), 'PRODUCE & FISH MARKET.', ink='white', font=1)
h.patch(5250, 3112, 5730, 3132, 'grey', out=0.08)
h.dark(5290, 3134, 5452, 3360, ring=0.1, trim='brown').dark(5160, 3204, 5240, 3300).patch(5152, 3186, 5248, 3204, 'grey', out=0.3)

# Bogart and Easty, contractors. The map of 1893 calls it a carpenter shop and draws it 3 m further north.
h = House('PK0336', -451.6, 332.5, on='clapboard', paint='white', trim='white', name='Bogart and Easty, wharf and bridge builders', kind='factory')
h.box(6782, (2932, 2940), 7170, (3085, 3095), 9.5, roof='gable', along='v', ridge=(6980, 2796), over=0.35, foot=h.front(6980, 3180, 0)[1], sides=dict(left=dict(on='boards', paint='brown')))
for u in (6800, 6900, 7060, 7170):
    h.pole(u, 3170, 3290, on=0.4, thick=0.3)
h.box(6795, 3190, 7000, 3262, 5, at=1.5, paint='brown', main=None)
h.v = 0
h.holes([(6872, 2958, 6912, 3066), (6958, 2958, 6998, 3068)], trim='grey', sash='white', bars=[2, 4])
h.door(7068, 2998, 7114, 3086, paint='black', trim='grey')
h.box(7170, (2985, 2990), 7300, (3085, 3095), 5, roof='lean', up='left', rise=0.7, main=False, paint='weathered')
h.hole(7180, 2985, 7232, 3085, open=True, ring=0).patch(7260, 2998, 7296, 3085, 'white')
h.v = -0.5
h.deck(6786, 3092, 7304, 0, back=0.5, skin='weathered')
h.patch(6790, (3084, 3098), 7304, (3158, 3176), 'white', out=0.05).patch(6800, (3094, 3108), 7294, (3150, 3166), 'black', out=0.08)
h.sign(6808, (3096, 3110), 7288, (3122, 3136), 'BOGART & EASTY CONTRACTORS', board='black', ink='white', font=1, out=0.11).sign(6802, (3124, 3138), 7230, (3150, 3164), 'WHARF - BRIDGE BUILDERS', board='black', ink='white', font=1, out=0.11)

# The tower with its hoist behind the packers. The map of 1893 does not have it.
h = House('VD0001', -470.0, 301.6, on='boards', paint='weathered', trim='brown')
h.box(9106, (2832, 2844), 9448, (3340, 3350), 6.5, roof='gable', along='v', ridge=(9270, 2660), over=0.4)
h.box(9176, (2644, 2650), 9322, (2830, 2835), 3.4, at=0.4, roof='gable', along='v', ridge=(9262, 2584), over=0.5, main=None)
h.v = -0.6
h.box(9240, 2714, 9364, 2832, 1.2, at=-0.6, roof='none', main=None)
h.dark(9242, 2716, 9348, 2828)
h.v = 0
h.dark(9222, 2840, 9336, 2872).line(9216, 2836, 9350, 2838, on=-0.7, wide=0.12).line(9216, 2952, 9276, 2952, on=-0.2, wide=0.1)

# ---------------------------------------------------------------- behind and between the houses of Front Street
House.auto = True

# The gabled house between Miles House and the corner of the Oxford. The map of 1893 has only sheds here.
h = House('VD0002', -336.5, 393.0, on='clapboard', paint='tan', trim='brown')
h.box(2432, (926, 940), 2822, (1170, 1180), 16, floor=street(393), roof='gable', along='v', ridge=(2627, 778), over=0.35, sides=dict(back=dict(bays=3, storeys=2, first=3.8, ground='shop', window='sash'), right=dict(bays=0)))
h.hole(2612, 806, 2652, 904, trim='tan', sash='brown').hole(2480, 918, 2512, 984, trim='tan').dark(2730, 910, 2752, 976).dark(2752, 968, 2780, 998)
h.box(2456, (1036, 1056), 2792, (1150, 1160), 3.4, at=-3.4, roof='gable', along='v', ridge=(2624, 908), over=0.3, paint='white', main=False)
h.hole(2598, 948, 2650, 984, trim='white', sash='grey', bars=[2, 1])
h.box(2446, (1078, 1096), 2800, (1185, 1190), 2.4, at=-5.8, roof='lean', up='back', ridge=(2600, 1046), over=0.2, on='boards', paint='weathered', main=False)
h.dark(2546, 1120, 2600, 1140)

# The Griffith House above Second, seen over the roofs.
h = House('PK0194', -236.0, 421.5, on='clapboard', paint='tan', trim='brown')
h.box(642, (446, 508), 2105, (1000, 1060), 15.8, floor=-13.5, roof='hip', rise=0.7, over=0.7, roofing='roof/tin', sides=dict(back=dict(bays=9, storeys=3, window='sash'), left=dict(bays=5, storeys=3, window='sash'), right=dict(bays=5, storeys=3, window='sash')))
h.patch(646, (446, 508), 2104, (456, 520), 'brown', out=0.55).patch(646, (470, 528), 2104, (478, 540), 'brown', out=0.15).patch(646, (610, 660), 900, (618, 668), 'brown', out=0.15)
for u in [690, 786, 930, 1118, 1262, 1450, 1600, 1782, 1960]:
    v = 456+(u-690)*0.042
    h.patch(u-16, v, u+16, v+38, 'brown', out=0.5)
h.holes([(668, 496, 696, 588), (812, 484, 852, 560), (860, 490, 898, 562), (668, 660, 696, 752), (806, 656, 844, 740), (856, 656, 894, 740), (1406, 512, 1452, 580), (1476, 514, 1510, 580), (1540, 516, 1572, 580)], trim='brown', sash='white')
for u, v in [(748, 380), (1084, 376), (1606, 398), (2010, 440)]:
    h.chimney(u-14, v, u+14, v+60, 5)

# The white house at the corner of Second, half behind Miles House.
h = House('PK0192', -252.9, 423.4, on='clapboard', paint='white', trim='white')
h.box(922, (672, 680), 1530, (872, 900), 6.6, roof='gable', ridge=(1080, 512), along='u', over=0.4, sides=dict(back=dict(bays=4, storeys=2, window='sash')))
h.hole(1150, 722, 1256, 814, trim='grey', sash='grey', bars=[2, 2])
h.box(834, (712, 712), 922, (850, 850), 3, at=1.5, roof='lean', up='right', rise=1.1, on='boards', paint='weathered', main=False)
h.dark(842, 730, 912, 800)

# ---------------------------------------------------------------- the bluff below Front Street, Pike to Pine

h = House('PK0218', -339.7, 369.1, turn=270, paint='brown', trim='brown')
h.box(3706, (1086, 1090), 4110, (1230, 1235), 23.7, floor=street(369)-1.0, roof='flat', high=0.2, sides=dict(back=dict(bays=2, storeys=1, ground='shop')))
h = House('PK0221', -333.0, 364.2, paint='brown', trim='brown')
h.box(4100, (1140, 1146), 4486, (1380, 1385), 19.9, floor=street(364)-1.0, roof='gable', along='v', ridge=(4275, 1036), over=0.4, sides=dict(back=dict(bays=2, storeys=1, ground='shop', on='clapboard')))
h.patch(4306, 1100, 4318, 1200, 'grey', out=0.03).patch(4380, 1110, 4394, 1260, 'grey', out=0.03)
h = House('PK0165', -344.0, 368.2, paint='weathered', trim='brown')
h.box(4160, (1210, 1216), 4400, (1390, 1395), 3.5, roof='gable', along='v', ridge=(4244, 1150), over=0.3)

# The striped front: boards that were painted before they came here.
h = House('PK0162', -365.6, 370.3, paint='weathered', trim='weathered')
h.box(3894, (1184, 1188), 4190, (1370, 1372), 8.6, roof='gable', along='v', ridge=(4032, 1096), over=0.25)
for v0, v1, skin in [(1172, 1186, 'grey'), (1188, 1200, 'brown'), (1210, 1232, 'cream'), (1252, 1270, 'brown'), (1290, 1302, 'cream'), (1304, 1324, 'brown'), (1332, 1362, 'cream')]:
    w = 0 if v0 > 1186 else 40
    for a, b in [(3896+w, 4006), (4066, 4188-w)]:
        h.patch(a if v0 < 1330 else a+50 if a < 3950 else 4006, v0, b, v1, 'boards/'+skin, out=0.03)
h.hole(4014, 1218, 4058, 1318, trim='grey', sash='grey')
h.box(4190, (1226, 1230), 4262, (1500, 1500), 4, at=1.0, roof='lean', up='left', rise=0.6, main=False)
h.dark(4192, 1230, 4240, 1300).dark(4192, 1378, 4240, 1492)

# Cabin 4, on posts at the edge of the bluff, with a gabled front of upright boards.
h = House('PK0322', -361.8, 356.4, paint='weathered', trim='weathered')
h.box(4524, (1338, 1346), 5060, (1454, 1462), 3.6, at=0.8, roof='gable', ridge=(4950, 1274), along='u', over=0.25, foot=None)
h.box(4644, (1346, 1350), 4840, (1586, 1590), 2.6, at=0, roof='gable', along='v', ridge=(4738, 1278), over=0.1, main=None, foot=h.front(4740, 1588, 0)[1])
h.v = 0
h.hole(4714, 1312, 4766, 1408, trim='cream', sash='cream').dark(4726, 1372, 4758, 1402, out=0.03)
h.v = 0.8
h.hole(4600, 1348, 4642, 1408, trim='weathered', sash='white').hole(4846, 1346, 4890, 1406, trim='grey', sash='white')
h.v = 0
for u, w in [(4640, 4700), (4700, 4640), (4760, 4830), (4838, 4770)]:
    h.line(u, 1592, w, 1700, on=0.1, wide=0.14)
for u in (4530, 4646, 4756, 4834):
    h.pole(u, 1455 if u < 4600 else 1590, 1720, on=0.15, thick=0.16)
h.line(4530, 1590, 4640, 1470, on=0.9, wide=0.1).line(4460, 1460, 4530, 1540, on=0.9, wide=0.1)
h.deck(4186, (1440, 1446), 4530, 0, back=1.4, posts=3, brace=True)
h.patch(4200, 1460, 4640, 1570, 'black', on=2.2).patch(4650, 1592, 4836, 1660, 'black', on=1.8)
h.line(4190, 1450, 4330, 1446, on=0, wide=0.12).pole(4394, 1446, 1530, on=0.1, thick=0.16)

# Cabin 2, two floors with a gallery on each, and washing.
h = House('PK0328', -372.6, 351.7, paint='weathered', trim='weathered')
h.box(4912, (1558, 1566), 5560, (1862, 1870), 4.6, at=1.6, roof='gable', ridge=(5300, 1456), along='u', over=0.3)
h.box(4912, (1566, 1560), 5130, (1862, 1866), 1.6, at=0, roof='lean', up='back', rise=0.6, over=0.12, main=True)
h.v = 0
h.hole(4970, 1582, 5002, 1628, trim='cream', open=True).dark(4984, 1708, 5012, 1754).dark(4964, 1824, 4982, 1858)
h.v = 1.6
h.dark(5142, 1580, 5250, 1640).hole(5352, 1580, 5400, 1645, trim='grey', open=True).door(5150, 1705, 5200, 1840, paint='brown').dark(5300, 1710, 5420, 1800)
# Both galleries lie in shade, and the lower floor stands free over the bank.
h.patch(5206, 1702, 5540, 1752, 'black', out=0.02).patch(5140, 1868, 5540, 1910, 'black', on=1.7)
h.box(4776, (1700, 1690), 4912, (1800, 1800), 2.4, at=0.6, roof='lean', up='right', rise=0.7, over=0.2, main=False)
h.dark(4800, 1706, 4906, 1770, on=0.6)
h.v = 0
h.roof(5130, (1545, 1552), 5560, (1560, 1572), 0.2, trim='brown')
h.v = 1.6
h.deck(5130, (1692, 1700), 5545, 1.6, high=0.8, rail='weathered', posts=4, skin='weathered')
h.deck(5130, (1856, 1864), 5545, 1.6, high=0.7, rail='weathered', posts=4, skin='weathered')
h.v = 0
for u in (5134, 5250, 5345, 5480, 5545):
    h.pole(u, 1570, 1692, on=0.06, thick=0.1)
# The lower gallery runs on to the south as a walk on posts, with a rail, and a gangway comes up to its other end.
h.box(5560, (1852, 1848), 5792, (1858, 1854), 1.6, roof='none', main=None)
h.line(5545, 1785, 5790, 1783, on=0, wide=0.12).line(5545, 1805, 5790, 1803, on=0, wide=0.1)
for u in (5585, 5718, 5790):
    h.pole(u, 1783, 1900, on=0, thick=0.16)
h.patch(5560, 1858, 5790, 1886, 'black', on=1.5)
h.line(4996, 1916, 5130, 1862, on=-0.4, wide=0.9, high=0.14)
h.wash(5130, 1572, 5550, 1580, [(5176, 5196, 1625, 'plain/cream'), (5256, 5340, 1645, 'plain/white'), (5404, 5476, 1660, 'plain/white'), (5494, 5530, 1650, 'plain/white')], 0.0)

# Cabin 1, above and behind it.
h = House('PK0330', -362.0, 346.9, paint='weathered', trim='weathered')
h.box(5480, (1458, 1466), 5800, (1600, 1605), 6.5, roof='gable', ridge=(5600, 1356), along='u', over=0.25)
h.hole(5496, 1478, 5538, 1558, trim='weathered', sash='white')
h.box(5170, (1448, 1452), 5380, (1540, 1545), 7.0, at=0.4, roof='gable', along='v', ridge=(5260, 1360), over=0.25, main=True)
h.box(5655, 1420, 5800, 1500, 1.6, at=-0.5, roof='lean', up='right', rise=0.35, paint='grey', main=None)
h.dark(5738, 1440, 5782, 1484)

# The house with a white side below the Hotel York.
h = House('PK0335', -351.7, 335.4, on='clapboard', paint='cream', trim='brown')
h.box(5822, (1336, 1352), 6318, (1640, 1650), 5.6, roof='gable', ridge=(6000, 1202), along='u', over=0.4)
h.hole(5940, 1406, 5996, 1524, trim='cream', sash='grey')

# The small cabin with white corner boards.
h = House('PK0337', -367.0, 333.0, on='clapboard', paint='grey', trim='white')
h.box(6034, (1594, 1600), 6226, (1708, 1714), 6.6, roof='gable', along='v', ridge=(6112, 1494), over=0.25)
h.box(5820, (1624, 1624), 6034, (1712, 1712), 6.0, at=0.02, roof='lean', up='right', ridge=None, rise=h.front(6034, 1552, 0)[1]-h.front(5822, 1624, 0)[1], over=0.2)
h.dark(5908, 1636, 5950, 1672, ring=0.08, trim='grey').patch(5910, 1674, 5952, 1700, 'cream', out=0.05)
h.hole(6090, 1626, 6140, 1692, trim='white', sash='white')
h.patch(5956, 1606, 5972, 1690, 'white').patch(6074, 1610, 6086, 1680, 'white').patch(6208, 1612, 6226, 1712, 'white').patch(5822, 1640, 5832, 1712, 'white')
h.patch(5824, 1720, 6048, 1748, 'cream', out=0.12)
h.door(6230, 1646, 6264, 1720, paint='brown', trim='white', on=1.0)

h = House('PK0334', -373.6, 334.0, paint='weathered', trim='brown')
h.box(6050, (1776, 1778), 6360, (1838, 1842), 5, roof='lean', up='back', ridge=(6200, 1724), over=0.2)
h.dark(6080, 1784, 6222, 1836)

# ---------------------------------------------------------------- the bluff toward Pine Street

h = House('PK0133', -354.7, 424.3, paint='weathered', trim='weathered')
h.box(528, (1406, 1414), 944, (1500, 1504), 4.6, roof='gable', ridge=(740, 1290), along='u', over=0.2)
h.dark(606, 1420, 640, 1456)
h = House('PK0130', -363.6, 430.2, paint='weathered', trim='weathered')
h.box(20, (1468, 1472), 232, (1580, 1584), 6, roof='gable', along='v', ridge=(116, 1416), over=0.2)
h.hole(88, 1436, 132, 1500, trim='weathered', sash='grey').patch(18, 1512, 88, 1530, 'white', on=-0.5).dark(74, 1572, 168, 1676, on=-0.05)
h.box(232, (1530, 1538), 520, (1640, 1645), 5, at=0.8, roof='gable', ridge=(400, 1418), along='u', over=0.2, main=True)
h.box(178, 1514, 246, 1576, 1.4, at=-1.4, roof='lean', up='back', rise=0.4, main=None, paint='grey')
h.dark(344, 1546, 400, 1612, on=0.8)
h = House('PK0134', -372.8, 424.1, paint='weathered', trim='weathered')
h.box(462, (1552, 1558), 832, (1720, 1725), 6.6, roof='gable', ridge=(640, 1472), along='u', over=0.25)
h.patch(505, 1552, 826, 1574, 'grey', out=0.3)
h = House('PK0136', -380.0, 421.7, paint='weathered', trim='weathered')
h.box(505, (1622, 1624), 860, (1794, 1798), 4.4, roof='lean', up='back', ridge=(680, 1580), over=0.3)
h.dark(516, 1626, 552, 1670).patch(560, 1630, 622, 1720, 'grey').dark(706, 1632, 754, 1692).patch(630, 1624, 690, 1790, 'boards/tan', out=0.03).patch(704, 1700, 760, 1790, 'boards/tan', out=0.03)
h.box(860, (1624, 1630), 1050, (1756, 1758), 4.0, roof='lean', up='back', ridge=(960, 1562), over=0.3, main=True)
h.hole(904, 1636, 930, 1680, trim='cream', open=True).patch(938, 1636, 1022, 1712, 'cream').dark(948, 1684, 1018, 1712, out=0.06)
h.v = 0
h.dark(522, 1744, 624, 1786).patch(562, 1716, 626, 1738, 'cream', out=0.03)
# The yard of the cabin has a fence of old boards and a line of washing.
h.box(74, (1672, 1676), 470, (1790, 1790), 0.1, at=-1.2, roof='none', main=None, paint='weathered')
h.wash(166, 1628, 416, 1616, [(178, 240, 1664, 'plain/cream'), (266, 304, 1656, 'plain/white'), (318, 404, 1658, 'plain/white')], -0.8)
h = House('VD0003', -378.0, 418.0, paint='weathered', trim='weathered')
h.box(1112, (1644, 1650), 1266, (1772, 1778), 4, roof='lean', up='back', ridge=(1190, 1566), over=0.25)
# A plank way comes down the bank beside it.
h.line(1214, 1470, 1326, 1690, on=2.5, on2=-1, wide=0.5, high=0.08)

# Cabin 9, a gable with a long slope to the north and a wing to the south.
h = House('PK0144', -382.6, 404.2, paint='weathered', trim='weathered')
h.box(1850, (1652, 1660), 2094, (1790, 1796), 7, roof='gable', along='v', ridge=(1975, 1576), over=0.25)
h.box(1652, (1692, 1692), 1850, (1790, 1790), 5.5, at=0.02, roof='lean', up='right', rise=h.front(1850, 1656, 0)[1]-h.front(1652, 1692, 0)[1], over=0.2)
h.hole(1722, 1722, 1768, 1776, trim='weathered', sash='white').hole(1904, 1684, 1938, 1786, trim='weathered', sash='grey').hole(2002, 1682, 2042, 1786, trim='weathered', sash='grey')
h.box(2094, (1680, 1684), 2306, (1808, 1812), 4.5, at=1.4, roof='gable', ridge=(2200, 1590), along='u', over=0.3, main=True)
h.hole(2208, 1712, 2248, 1808, trim='weathered', sash='white').dark(2100, 1690, 2170, 1806)
h.line(2094, 1764, 2166, 1690, on=0.4, wide=0.1)
# A long low shed of upright boards runs on to the north.
h.box(1330, (1664, 1668), 1664, (1812, 1816), 3, at=0.6, roof='lean', up='back', rise=0.4, over=0.15, main=False)
h.patch(1410, 1652, 1664, 1660, 'grey', on=0.5).hole(1594, 1712, 1632, 1738, trim='weathered', sash='white', on=0.6)
h.dark(1590, 1744, 1660, 1780, on=0.6)

# Cabin 31, the whitewashed one above West Street, with a porch to the south.
h = House('PK0147', -395.6, 400.1, paint='white', trim='white')
h.box(1556, (1858, 1880), 2010, (2060, 2066), 4.6, roof='gable', ridge=(1800, 1786), along='u', over=0.25)
h.box(2010, (1884, 1912), 2196, (2010, 2014), 4.4, at=0.05, roof='lean', up='left', rise=0.7, over=0.2, main=True)
h.hole(1672, 1878, 1736, 1936, trim='white', sash='grey', bars=[2, 2]).hole(1896, 1900, 1950, 1960, trim='white', sash='grey').patch(1900, 1904, 1946, 1956, 'grey', out=0.075).hole(2042, 1906, 2100, 1962, trim='white', sash='grey').patch(2046, 1910, 2096, 1958, 'grey', out=0.075).patch(2136, 1916, 2164, 1964, 'grey')
h.deck(1838, (2010, 2016), 2196, 1.3, skin='weathered', posts=4)
h.patch(1838, (1964, 1968), 2196, (2006, 2012), 'boards/cream', on=-1.24).patch(1838, 2042, 1920, 2072, 'white', on=-1.0)
h.pole(1656, 1850, 2100, on=-0.9)
h.patch(1845, 2016, 2196, 2050, 'black', on=-0.2).patch(1930, 2050, 2196, 2112, 'boards/weathered', on=-0.24)

# Cabin 7, the long one with a white door.
h = House('PK0155', -378.9, 390.5, paint='weathered', trim='weathered')
h.box(2740, (1684, 1698), 3306, (1812, 1818), 4.2, roof='gable', ridge=(3000, 1632), along='u', over=0.25)
h.box(2592, (1716, 1728), 2742, (1890, 1900), 4.0, at=0.3, roof='lean', up='right', rise=1.0, over=0.2, main=True)
h.door(3012, 1700, 3066, 1814, paint='white', trim='white').hole(3164, 1712, 3218, 1792, trim='white', sash='grey').dark(2820, 1714, 2866, 1736)
h.hole(2690, 1740, 2712, 1780, trim='white', open=True)
h.patch(2744, (1812, 1812), 2970, (1930, 1932), 'boards/weathered', out=0.1)
h.deck(2970, (1824, 1830), 3306, 1.4, posts=3)
h.patch(2990, 1828, 3316, 1850, 'black', on=-0.02).patch(3006, 1850, 3310, 1894, 'boards/tan', on=-0.03)
# Steps down the bank to West Street.
h.stair(2672, 2004, 2672, 2160, on=-10.3, on2=-15.7, wide=1.0, skin='grey', rail=False)

# Cabin 6, with a lean-to at either end over a whitewashed base.
h = House('PK0158', -383.0, 374.4, paint='weathered', trim='weathered')
h.box(3765, (1788, 1806), 4160, (1946, 1962), 6.5, roof='gable', ridge=(3950, 1698), along='u', over=0.3)
h.box(3630, (1826, 1826), 3766, (1950, 1952), 6, at=0.05, roof='lean', up='right', rise=0.55, over=0.15, main=True)
h.box(4158, (1862, 1884), 4288, (1980, 1985), 5.6, at=0.05, roof='lean', up='left', rise=1.0, over=0.15, main=True)
h.hole(3698, 1852, 3744, 1888, trim='weathered', sash='white').hole(3806, 1810, 3842, 1888, trim='weathered', sash='white').dark(3896, 1814, 3946, 1938, ring=0.08, trim='brown').hole(4026, 1812, 4066, 1898, trim='weathered', sash='white').hole(4182, 1890, 4212, 1956, trim='weathered', sash='white')
h.v = 0
h.deck(3800, (1948, 1952), 4020, 1.2, posts=2)
h.box(3552, 1960, 3792, 2046, 3.6, at=-1.0, paint='white', main=None)
h.dark(3650, 1954, 3696, 2030)
# A porch on posts stands north of it, and the space below the floor is dark.
h.v = 0
h.box(3462, (1852, 1836), 3632, (1960, 1960), 3, at=-0.6, roof='lean', up='right', rise=0.4, over=0.15, main=False, paint='weathered')
h.dark(3498, 1864, 3556, 1952, on=-0.6).dark(3570, 1858, 3628, 1900, on=-0.6).patch(3482, 1862, 3496, 1954, 'cream', on=-0.62)
h.patch(3800, 1960, 4020, 2010, 'black', on=-0.02)
h.wash(3890, 1992, 4000, 1992, [(3910, 3984, 2030, 'plain/white')], -0.7)
h.v = -0.4
h.stair(4130, 2060, 4200, 1972, wide=0.8)

# ---------------------------------------------------------------- along West Street and below it

h = House('PK0343', -394.0, 327.9, paint='weathered', trim='weathered')
h.box(6518, (2198, 2204), 6846, (2380, 2388), 5.2, roof='gable', ridge=(6680, 2112), along='u', over=0.3, foot=h.front(6680, 2388, 0)[1]-0.1)
h.hole(6574, 2220, 6628, 2326, trim='weathered', sash='white').hole(6748, 2232, 6796, 2328, trim='weathered', sash='white').dark(6652, 2242, 6686, 2300).dark(6702, 2242, 6730, 2340)
for u in (6430, 6524, 6640, 6694, 6726, 6840):
    h.pole(u, 2384, 2470, on=0.1, thick=0.14)
h.deck(6430, (2380, 2388), 6846, 1.2, posts=4)
h.patch(6436, 2388, 6846, 2446, 'black', on=-0.02).dark(6450, 2284, 6514, 2362, on=0.4, ring=0)
# A paper on the rail of West Street below it.
h.patch(6314, 2455, 6362, 2530, 'cream', on=-5.5)

h = House('PK0168', -423.2, 362.3, paint='weathered', trim='weathered')
h.box(4706, (2322, 2330), 5036, (2460, 2462), 4.5, roof='lean', up='back', rise=0.5, over=0.2, foot=h.front(4900, 2462, 0)[1])
for u in (4712, 4830, 5020):
    h.pole(u, 2460, 2580, on=0.1, thick=0.16)
h.patch(4706, 2462, 4830, 2570, 'boards/weathered', out=0.04).patch(4832, 2466, 5016, 2540, 'black', on=0.6)

# Cabin 26, two floors, and the lower roof before it.
h = House('PK0327', -419.8, 352.6, paint='weathered', trim='weathered')
h.box(5036, (2118, 2122), 5442, (2500, 2505), 4.4, roof='lean', up='back', rise=0.4, over=0.15)
h.dark(5240, 2136, 5258, 2178)
h.box(5036, (2340, 2342), 5442, (2560, 2564), 3.4, at=-3.4, roof='lean', up='back', ridge=(5300, 2246), over=0.25, main=True)
h.hole(5216, 2374, 5270, 2454, trim='weathered', sash='white')
# Cabin 27, the south part of the same roof, with the window in a white frame.
h = House('PK0329', -427.0, 349.0, paint='weathered', trim='weathered')
h.box(5442, (2338, 2342), 5772, (2560, 2566), 3.4, at=0, roof='lean', up='back', ridge=(5600, 2246), over=0.25, main=True)
h.hole(5664, 2366, 5716, 2454, trim='cream', sash='grey')
h.box(5772, (2490, 2490), 5884, (2560, 2560), 3, at=0.2, roof='lean', up='left', rise=0.4, main=False)
h.v = 0
h.deck(5442, 2564, 5884, 1.0, posts=4)
h.patch(5670, 2556, 5750, 2584, 'grey', on=-0.95)

h = House('PK0157', -427.9, 384.2, paint='weathered', trim='weathered')
h.box(3410, (2396, 2398), 3684, (2506, 2510), 5, roof='gable', ridge=(3500, 2314), along='u', over=0.25)
h.hole(3446, 2404, 3480, 2452, trim='weathered', open=True).patch(3576, 2400, 3594, 2490, 'grey').patch(3664, 2402, 3680, 2495, 'grey')
h.box(3250, (2380, 2394), 3410, (2540, 2540), 4, at=0.3, roof='lean', up='right', rise=0.6, main=True)

h = House('PK0156', -452.1, 388.5, paint='weathered', trim='weathered')
h.box(2790, (2298, 2302), 3002, (2536, 2540), 2.8, roof='gable', along='v', ridge=(2892, 2212), over=0.2)
h.dark(2872, 2330, 2920, 2380).patch(2864, 2460, 2890, 2540, 'grey').patch(2904, 2460, 2928, 2540, 'grey')
h.add('awning', u=[h.front(2716, 2310)[0], h.front(2790, 2310)[0]], v=[0.0, 2.6], z=[h.front(2750, 2330)[1], h.front(2750, 2270)[1]], skin='roof/shingle', trim='weathered', thick=0.1)

h = House('PK0149', -456.7, 398.8, paint='weathered', trim='weathered')
h.box(2090, (2446, 2448), 2370, (2662, 2666), 4.6, roof='lean', up='back', rise=0.3, over=0.12)
h.dark(2228, 2552, 2270, 2584).patch(2084, 2454, 2098, 2524, 'grey')
h.box(1880, (2506, 2506), 2090, (2664, 2664), 4.4, at=0.05, roof='lean', up='right', rise=0.6, over=0.12, main=True)

h = House('PK0148', -468.1, 399.7, paint='weathered', trim='weathered')
h.box(2000, (2700, 2704), 2270, (2820, 2824), 6, roof='gable', along='v', ridge=(2130, 2560), over=0.3)
h.box(1890, (2612, 2612), 2050, (2790, 2790), 4.5, at=2.5, roof='gable', along='v', ridge=(1998, 2502), over=0.25, main=True)
h.v = 0
h.door(2176, 2676, 2206, 2800, paint='brown', trim='weathered').patch(2208, 2676, 2224, 2806, 'grey')
h.patch(1994, 2556, 2024, 2598, 'grey', on=2.45)

h = House('PK0152', -462.8, 393.0, paint='weathered', trim='weathered')
h.box(2500, (2686, 2690), 2826, (2836, 2842), 3.4, roof='lean', up='back', ridge=(2650, 2604), over=0.3, foot=h.front(2660, 2842, 0)[1])
h.dark(2664, 2694, 2706, 2756).patch(2712, 2694, 2754, 2840, 'boards/grey', out=0.04)
h.box(2826, (2632, 2636), 2966, (2756, 2760), 3.2, at=0.4, roof='lean', up='back', rise=0.5, main=True)
h.hole(2862, 2640, 2896, 2684, trim='weathered', open=True)
h.v = 0
for u in (2530, 2558, 2678, 2740):
    h.pole(u, 2842, 2950, on=0.15, thick=0.17)
h = House('PK0154', -457.5, 390.8, paint='weathered', trim='weathered')
h.box(2630, (2548, 2552), 2890, (2650, 2650), 4.6, roof='gable', along='v', ridge=(2764, 2474), over=0.25)
h.dark(2706, 2574, 2744, 2606)

# Cabin 11: a white gable over a porch, on posts.
h = House('PK0143', -463.3, 405.1, paint='white', trim='weathered')
h.box(1528, (2500, 2502), 1806, (2612, 2616), 4.6, at=0.4, roof='none', foot=h.front(1660, 2616, 0.4)[1])
h.box(1516, (2458, 2460), 1748, (2500, 2500), 5, at=0.3, roof='gable', along='v', ridge=(1636, 2338), over=0.25, main=None, foot=h.front(1660, 2500, 0.3)[1])
h.v = 0.4
h.roof(1500, 2464, 1812, 2498, 1.0, trim='brown')
h.dark(1562, 2432, 1582, 2452, on=0.3).dark(1594, 2506, 1614, 2534).door(1650, 2500, 1702, 2612, paint='brown', trim='weathered').dark(1732, 2516, 1752, 2544)
h.deck(1500, (2616, 2618), 1812, 1.1, high=0.75, rail='grey')
for u, w in [(1604, 1612), (1626, 1618), (1866, 1890), (1512, 1500)]:
    h.line(u, 2620, w, 2790, on=0.2, wide=0.2, skin='grey' if w == 1618 else 'weathered')

h = House('PK0142', -457.8, 405.3, paint='weathered', trim='weathered')
h.box(1590, (2262, 2264), 1850, (2470, 2475), 4.6, roof='lean', up='back', rise=0.3, over=0.25)
h.hole(1660, 2272, 1720, 2328, trim='cream', sash='grey')

h = House('PK0138', -455.7, 416.2, paint='white', trim='white')
h.box(712, (2360, 2430), 904, (2552, 2556), 4.2, roof='none', high=0)
h.parts[-1]['z'][1] = h.front(904, 2434)[1]
h.parts[-1].update(roof='lean', up='left', rise=h.front(712, 2360)[1]-h.front(904, 2434)[1], over=0.12)
h.box(636, (2384, 2384), 712, (2560, 2560), 4.0, at=0.05, roof='lean', up='right', rise=0.35, over=0.1)
h.hole(736, 2422, 804, 2486, trim='white', open=None, sash='grey').patch(734, 2422, 804, 2486, 'grey', out=0.075).dark(860, 2494, 890, 2508)
h.v = 0
h.stair(784, 2600, 778, 2556, on=-0.8, on2=-0.1, wide=0.8, rail=False)

h = House('PK0139', -429.8, 412.8, paint='cream', trim='weathered')
h.box(984, (2412, 2420), 1310, (2516, 2522), 4.4, roof='gable', ridge=(1100, 2346), along='u', over=0.25)
h.hole(1180, 2436, 1222, 2494, trim='weathered', sash='grey')

h = House('PK0137', -460.0, 419.1, paint='weathered', trim='weathered')
h.box(424, (2488, 2490), 706, (2614, 2616), 3.4, roof='lean', up='back', ridge=(560, 2442), over=0.2, foot=h.front(560, 2616, 0)[1])
h.patch(566, 2496, 618, 2546, 'grey').patch(546, 2556, 562, 2602, 'grey').patch(430, 2496, 496, 2600, 'boards/grey', out=0.03)
for u in (430, 560, 700):
    h.pole(u, 2614, 2690, on=0.15)
h = House('PK0132', -457.1, 425.6, paint='weathered', trim='weathered')
h.box(232, (2438, 2442), 396, (2606, 2610), 5, roof='lean', up='back', ridge=(300, 2346), over=0.25)
h = House('PK0131', -466.0, 427.2, paint='weathered', trim='weathered')
h.box(-330, (2385, 2388), 196, (2600, 2606), 6.4, roof='gable', ridge=(0, 2310), along='u', over=0.3)
h.hole(118, 2426, 156, 2494, trim='weathered', sash='grey').patch(-200, 2452, 66, 2670, 'boards/tan', out=0.05)
h = House('PK0135', -473.9, 422.5, paint='weathered', trim='weathered')
h.box(116, (2772, 2752), 384, (2900, 2905), 5, roof='lean', up='back', rise=0.7, over=0.3)
h.patch(200, 2708, 334, 2714, 'cream', on=1.5)

# Cabins 28 to 34, between Pike Street and the contractors.
h = House('PK0332', -437.6, 341.4, paint='weathered', trim='weathered')
h.box(6206, (2646, 2650), 6430, (2856, 2862), 6, roof='gable', along='v', ridge=(6312, 2566), over=0.3)
h.hole(6246, 2670, 6296, 2748, trim='weathered', sash='white', bars=[2, 3])
h.box(6028, (2690, 2690), 6150, (2820, 2820), 4.5, at=1.0, roof='lean', up='right', rise=0.7, over=0.2, main=True)
h.dark(6058, 2682, 6090, 2730)
# Whitewashed boards before the yard to its north.
h.patch(5567, (2738, 2749), 5913, (2868, 2880), 'boards/white', on=-1.5, out=0.1)
h.add('awning', u=[h.front(5936, 2680)[0], h.front(6206, 2680)[0]], v=[0.2, 3.0], z=[h.front(6060, 2690, 0.2)[1], h.front(6060, 2640, 3.0)[1]], skin='roof/shingle', trim='weathered', thick=0.12)
h = House('VD0004', -432.0, 335.5, paint='weathered', trim='weathered')
h.box(6466, (2618, 2622), 6686, (2724, 2728), 4.6, roof='gable', along='v', ridge=(6572, 2566), over=0.3)
h.hole(6484, 2634, 6534, 2708, trim='weathered', sash='white').dark(6596, 2638, 6624, 2662)
h.box(6380, (2624, 2624), 6466, (2740, 2740), 4, at=0.6, roof='lean', up='right', rise=0.5, main=False)
h = House('PK0341', -419.3, 329.5, paint='weathered', trim='weathered')
h.box(6690, (2508, 2514), 7014, (2732, 2738), 3.8, roof='gable', ridge=(6850, 2458), along='u', over=0.2)
h.patch(6722, 2630, 6742, 2728, 'grey').patch(6798, 2630, 6820, 2728, 'grey').patch(6870, 2540, 6900, 2700, 'boards/grey', out=0.03)
h = House('PK0333', -442.7, 335.4, paint='weathered', trim='weathered')
h.box(6460, (2808, 2812), 6600, (2952, 2956), 5, roof='gable', ridge=(6600, 2724), along='u', over=0.3, wide=(h.front(6460, 2810)[0], h.front(6780, 2810)[0]))
h.patch(6502, 2812, 6556, 2950, 'white').door(6462, 2816, 6500, 2950, paint='brown').patch(6560, 2820, 6600, 2920, 'grey')
h.add('awning', u=[h.front(6282, 2820)[0], h.front(6460, 2820)[0]], v=[-0.4, 2.6], z=[h.front(6370, 2830, -0.4)[1], h.front(6370, 2790, 2.6)[1]], skin='roof/grey', trim='weathered', thick=0.12)
h.deck(6290, 2982, 6470, 0.4, back=2.4, rail='grey', posts=2)
h.v = -0.8
h.stair(6500, 2975, 6655, 3205, on=-0.6, on2=-4.6, wide=1.2)
h.patch(6536, 2918, 6650, 2968, 'boards/grey', on=-0.7)
h = House('PK0340', -440.0, 330.5, paint='white', trim='weathered')
h.box(6800, (2836, 2844), 7192, (2960, 2965), 5.6, roof='gable', ridge=(7000, 2740), along='u', over=0.25)
h = House('PK0344', -426.8, 323.7, paint='weathered', trim='weathered')
h.box(7110, (2700, 2704), 7352, (2964, 2970), 5, roof='gable', ridge=(7200, 2590), along='u', over=0.25)
h.patch(7170, 2706, 7200, 2830, 'grey').patch(7340, 2690, 7358, 2830, 'cream')
h.wash(7352, 2706, 7580, 2720, [(7360, 7420, 2770), (7422, 7480, 2788), (7482, 7540, 2794), (7544, 7580, 2780)], 0.2)
h = House('PK0345', -419.4, 321.0, paint='grey', trim='weathered')
h.box(7186, (2492, 2500), 7382, (2590, 2594), 3.6, roof='lean', up='back', ridge=(7280, 2412), over=0.2)
h.hole(7250, 2506, 7292, 2542, trim='grey', open=True)
h.box(7382, (2476, 2480), 7512, (2590, 2594), 3.2, at=0.3, roof='lean', up='back', rise=0.5, main=True, paint='weathered')
h.v = 0
h.deck(7362, (2606, 2612), 7640, 0.9, back=2, posts=3)

# By the tracks: none of these is on the map of 1893.
h = House('VD0005', -466.0, 343.0, paint='weathered', trim='weathered')
h.box(5756, (3004, 3006), 6176, (3150, 3152), 5.2, at=1.2, roof='gable', ridge=(5950, 2892), along='u', over=0.3)
h.patch(5860, 3010, 5918, 3080, 'white').dark(5920, 3012, 5978, 3080).patch(5982, 3010, 6022, 3140, 'white').patch(6024, 3018, 6082, 3080, 'grey').patch(6084, 3014, 6128, 3140, 'white').patch(6144, 3018, 6172, 3080, 'white')
h.deck(5756, 3150, 6190, 1.2, posts=4, skin='weathered')
h.v = 0
h.line(5860, 3088, 6176, 3092, on=0.06, wide=0.08, skin='grey')
h = House('VD0006', -484.0, 334.0, paint='white', trim='white')
h.box(6452, (3196, 3200), 6614, (3385, 3388), 3.2, roof='lean', up='back', rise=0.4, over=0.15)
h.hole(6500, 3222, 6538, 3270, trim='white', sash='grey', bars=[2, 2]).dark(6480, 3312, 6512, 3370)
h.add('awning', u=[h.front(6320, 3300)[0], h.front(6452, 3300)[0]], v=[-0.2, 2.8], z=[h.front(6390, 3384, -0.2)[1], h.front(6430, 3200, 2.8)[1]], skin='roof/shingle', trim='weathered', thick=0.12)
h = House('VD0007', -490.0, 331.0, paint='weathered', trim='weathered')
h.box(6540, (3366, 3370), 6850, (3400, 3402), 3.8, roof='gable', ridge=(6680, 3286), along='u', over=0.3)
h = House('VD0008', -488.0, 326.5, paint='tan', trim='weathered')
h.box(6880, (3340, 3342), 7160, (3400, 3402), 4, roof='hip', rise=1.1, over=0.35)
h.dark(6900, 3346, 6980, 3396).patch(6986, 3346, 7010, 3398, 'cream').patch(7086, 3346, 7120, 3398, 'cream')

# ---------------------------------------------------------------- the front of Railroad Avenue

# The posts, the beams and the slip of the wharf. They stand along the edge of the planks in waterfront.json,
# which runs slantwise to the picture, so each one gets its own depth.
h = House('VD0010', -560.0, 372.0, paint='weathered', trim='weathered')
EDGE = [(291.0, -524.2), (359.0, -544.8), (359.7, -550.9), (370.2, -554.1), (434.9, -573.0)]


def edge(u, out=0.2):
    """How far behind the front plane the edge of the wharf is, where column u meets it."""
    on = 0.
    for _ in range(12):
        on = float(np.interp(h.at[1]-h.front(u, 3390, on)[0], *zip(*EDGE)))-h.at[0]-out
    return on


h.box(1600, 3380, 1660, 3420, 0.6, at=edge(1630), roof='none')
h.v = 0
for u0, u1, v, thick, skin in [(225, 1570, 3335, 0.34, 'grey'), (225, 1570, 3409, 0.26, 'grey'), (1720, 3250, 3397, 0.3, 'weathered'), (1720, 3250, 3476, 0.24, 'grey'), (3420, 4700, 3400, 0.16, 'weathered'), (3965, 4700, 3464, 0.2, 'weathered'),
                               (5750, 7600, 3463, 0.24, 'grey'), (7600, 9980, 3490, 0.24, 'grey'), (7961, 9325, 3414, 0.24, 'grey')]:
    h.line(u0, v, u1, v, on=edge(u0), on2=edge(u1), wide=0.3, high=thick, skin=skin)
for u, v, thick, skin in [(218, 3345, 0.34, 'grey'), (275, 3420, 0.24, 'weathered'), (590, 3420, 0.3, 'weathered'), (935, 3420, 0.3, 'grey'), (1245, 3420, 0.32, 'grey'), (1610, 3300, 0.42, 'weathered'), (1722, 3300, 0.62, 'grey'), (2245, 3480, 0.42, 'grey'), (2408, 3355, 0.55, 'grey'), (2650, 3480, 0.32, 'weathered'), (2866, 3480, 0.4, 'grey'),
                          (3277, 3380, 0.62, 'grey'), (3369, 3390, 0.42, 'grey'), (3706, 3500, 0.3, 'grey'), (3965, 3470, 0.36, 'weathered'), (4504, 3470, 0.42, 'grey'),
                          (5929, 3470, 0.4, 'weathered'), (6396, 3470, 0.36, 'grey'), (6743, 3470, 0.36, 'grey'), (7055, 3470, 0.55, 'grey'), (7462, 3470, 0.32, 'weathered'), (7826, 3110, 0.22, 'grey'),
                          (8112, 3425, 0.42, 'grey'), (8208, 3490, 0.3, 'grey'), (8533, 3355, 0.34, 'grey'), (9230, 2780, 0.2, 'weathered'), (9663, 3480, 0.3, 'weathered'), (9773, 3430, 0.4, 'grey')]:
    h.pole(u, v, 3900 if u != 9230 else 3420, on=edge(u, 0.45) if u != 9230 else edge(u)+4.4, thick=thick, skin=skin)
h.line(3503, 3510, 3560, 3760, on=edge(3503), wide=0.3, high=0.3, skin='grey')
# The slip, an apron that slopes to the water, and the hoist behind it.
a, b = edge(4770), edge(5170)
h.line(4920, 3405, 5010, 3486, on=a+0.6, on2=a-3.4, wide=4.6, high=0.16)
h.line(4804, 3618, 5244, 3490, on=a-3.6, on2=b-2.6, wide=0.3, high=0.4, skin='grey')
h.pole(4904, 3600, 3900, on=a-3.5, thick=0.42, skin='grey').pole(5132, 3535, 3900, on=b-2.7, thick=0.36, skin='grey').pole(5244, 3340, 3900, on=b-2.9, thick=0.42, skin='grey')
h.pole(4768, 3025, 3400, on=a+1, thick=0.34, skin='grey').pole(5112, 3090, 3400, on=b+1, thick=0.34, skin='grey')
h.line(4668, 3218, 5132, 3074, on=a+0.8, on2=b+0.8, wide=0.08, skin='black')
h.line(4668, 3218, 4748, 3180, on=a+0.7, wide=0.3, high=0.34, skin='grey')
h.line(4772, 3234, 5092, 3402, on=a+0.7, on2=b+0.7, wide=0.24, skin='grey').line(4876, 3290, 5092, 3098, on=a+0.6, on2=b+0.6, wide=0.24, skin='grey')
# A pile driver stands before the fish market: two leads with rungs between them, and stays to both sides.
# How far back it stands is a guess. It is put between the two outer tracks, as are the heap and the lamp pole.
on = edge(5500)+4.85
for u in (5481, 5550):
    h.pole(u, 2146, 3392, on=on, thick=0.2, skin='black')
for u0, u1 in [(5458, 5285), (5566, 5724)]:
    h.line(u0, 2154, u1, 3390, on=on+0.1, on2=on+0.52, wide=0.14, skin='weathered')
h.line(5400, 2382, 5610, 2382, on=on+0.3, wide=0.12).line(5462, 2150, 5570, 2150, on=on, wide=0.3, skin='black')
for v in range(2190, 3390, 40):
    h.line(5481, v, 5550, v, on=on, wide=0.05)
# A ladder down to the water.
for u0, u1, top, low, step, on in [(6436, 6475, 3475, 3860, 36, edge(6455, 0.7))]:
    for u in (u0, u1):
        h.pole(u, top, low, on=on, thick=0.09)
    for v in range(top+20, low, step):
        h.line(u0, v, u1, v, on=on, wide=0.05)
# What lies on the wharf before the London House and the packers: a heap under a cloth and cases.
for u0, u1, out in [(8262, 8371, 3.89), (8371, 8481, 4.24), (8481, 8590, 4.59)]:
    h.box(u0, 3340, u1, 3404, 0.85, at=edge(8400)+out, roof='hip', rise=1.0, over=0.05, paint='grey', main=None)
for u0, v0, u1 in [(9780, 3310, 9850), (9800, 3260, 9870), (9850, 3215, 9925), (9870, 3310, 9940), (9930, 3240, 9995)]:
    h.box(u0, v0, u1, 3432, 0.9, at=edge(9850)+3.75, roof='none', paint='cream', main=None)

# A house on a scow, tied up south of the slip. The water in DD is about 2.2 m under high tide, by the feet of the posts.
# The sea of the scene stands at high tide, so the scow is lifted by that much, 200 rows here.
h = House('VD0011', -556.0, 356.0, paint='weathered', trim='weathered')
h.floats = True
up = 200
h.box(5344, 3532-up, 5776, 3664-up, 4, at=0.6, roof='none', foot=h.front(5500, 3672-up, 0)[1])
h.v = 0
h.box(5270, 3672-up, 5865, 3780-up, 5.2, at=0, roof='none', main=None, paint='weathered', foot=h.front(5500, 3780-up, 0)[1]-0.3)
h.patch(5270, 3672-up, 5865, 3736-up, 'boards/cream', on=0)
h.box(5325, 3512-up, 5785, 3532-up, 4.8, at=0.2, roof='flat', main=None, paint='grey', foot=h.front(5500, 3532-up, 0)[1])
h.dark(5372, 3596-up, 5432, 3640-up, on=0.58).pole(5480, 3462-up, 3520-up, on=2, thick=0.35)

# ---------------------------------------------------------------- south of Pike Street

h = House('PK0350', -369.4, 301.4, paint='weathered', trim='weathered')
h.box(7902, (1696, 1712), 8216, (1994, 2010), 10, roof='gable', along='v', ridge=(8062, 1580), over=0.3)
h.dark(8036, 1628, 8078, 1700).dark(8034, 1806, 8068, 1912, ring=0.12, trim='cream').hole(8138, 1798, 8182, 1862, trim='cream', open=True).hole(7940, 1788, 7980, 1858, trim='weathered', sash='brown').dark(7978, 1932, 8010, 1960)
h.v = 0
h.deck(7776, (1906, 1912), 7902, 0.8, back=1.4, high=1.0, rail='weathered', posts=2)
h = House('PK0426', -324.0, 304.6, on='boards', paint='brown', trim='brown')
h.box(7546, (1566, 1570), 7850, (1840, 1850), 8.8, floor=street(304), roof='gable', along='v', ridge=(7716, 1454), over=0.35, sides=dict(back=dict(bays=1, storeys=1, ground='shop')))
h.dark(7556, 1622, 7680, 1780).patch(7566, 1648, 7618, 1694, 'cream', out=0.06).patch(7590, 1716, 7624, 1738, 'cream', out=0.06)
h.chimney(7698, 1396, 7718, 1480, 2)
h = House('PK0353', -346.8, 299.0, on='clapboard', paint='weathered', trim='brown')
h.box(7770, (1570, 1574), 8250, (1800, 1806), 7, roof='gable', ridge=(7900, 1520), along='u', over=0.3)
h.box(7980, (1560, 1564), 8160, (1600, 1600), 3, at=-0.4, roof='gable', along='v', ridge=(8072, 1508), over=0.2, paint='grey', main=None)
h.chimney(7932, 1436, 7950, 1540, 3).chimney(8058, 1448, 8086, 1530, 3)
h = House('PK0352', -353.3, 296.0, on='clapboard', paint='weathered', trim='weathered')
h.box(8216, (1716, 1724), 8330, (1900, 1905), 5.4, roof='lean', up='back', rise=0.6, over=0.2)
h = House('PK0360', -365.7, 292.6, on='clapboard', paint='weathered', trim='weathered')
h.box(8330, (1752, 1760), 8450, (1960, 1966), 5.6, roof='gable', ridge=(8390, 1710), along='u', over=0.25)
h = House('PK0430', -294.6, 296.0, on='clapboard', paint='grey', trim='brown')
h.box(7396, (1424, 1436), 8246, (1700, 1710), 12.4, floor=street(300), roof='flat', high=0.2, sides=dict(front=dict(bays=5, storeys=1, ground='shop', trim='brown')))
h = House('PK0443', -329.0, 290.3, on='clapboard', paint='brown', trim='brown')
h.box(8300, (1440, 1440), 8456, (1720, 1724), 13, floor=street(290), roof='gable', ridge=(8300, 1350), along='u', over=0.3, wide=(h.front(8246, 1440)[0], h.front(8456, 1440)[0]), sides=dict(back=dict(bays=2, storeys=1, ground='shop')))
h.patch(8310, 1396, 8344, 1490, 'white').chimney(8206, 1322, 8226, 1390, 6)
h = House('PK0380', -351.8, 270.2, on='clapboard', paint='buff', trim='brown')
h.box(9518, (1840, 1844), 9700, (2020, 2020), 9.2, roof='gable', along='v', ridge=(9606, 1794), over=0.3)
h = House('PK0377', -352.0, 274.5, on='clapboard', paint='buff', trim='brown')
h.box(9290, (1850, 1856), 9470, (2020, 2020), 9.6, roof='gable', along='v', ridge=(9360, 1796), over=0.3)

# ---------------------------------------------------------------- low and dark ones, seen only in part

# Cabin 22, under the planks of West Street.
h = House('PK0150', -424.6, 393.7, paint='brown', trim='brown')
h.box(2350, (2390, 2396), 2640, (2470, 2476), 3.6, roof='lean', up='back', rise=0.4, over=0.2)
h.patch(2424, 2400, 2480, 2462, 'grey')
# Cabin 25: a low platform of boards with rails over it, and a hut like a privy at its south end.
h = House('PK0169', -391.0, 362.0, paint='weathered', trim='weathered')
h.box(4380, (1842, 1846), 4670, (1925, 1930), 2.4, roof='none', wide=None)
h.v = 0
h.line(4366, 1840, 4680, 1846, on=-0.08, wide=0.14, skin='cream').line(4384, 1793, 4560, 1794, on=0, wide=0.1).line(4362, 1759, 4562, 1762, on=0, wide=0.16)
h.line(4350, 1748, 4378, 1925, on=-0.1, wide=0.3, skin='black')
for u, v in [(4386, 1759), (4456, 1793), (4562, 1766), (4620, 1840)]:
    h.pole(u, v, 1846 if u < 4600 else 1900, on=0, thick=0.16 if u != 4562 else 0.3)
h.box(4666, (1762, 1764), 4736, (1892, 1892), 1.3, at=0.3, roof='lean', up='back', rise=0.25, over=0.14, main=False)
h.patch(4682, 1772, 4700, 1880, 'cream', on=0.27)
# Planks and dark boards between the hut and cabin 2.
h.v = 0.4
h.line(4736, 1808, 4910, 1810, on=0.4, wide=0.12).patch(4756, 1826, 4862, 1892, 'boards/weathered', on=0.5)
h.pole(4870, 1830, 1925, on=0.3, thick=0.28).line(4870, 1862, 5010, 1860, on=0.4, wide=0.2, skin='cream').line(4740, 1902, 4870, 1896, on=0.4, wide=0.12)

# The fence with bills, on the east side of Front Street. The planks of the street hide its foot. The west
# walk of the street runs before it on posts, with two rails, 17 m nearer to the camera.
h = House('VD0009', -295.0, 426.1, on='boards', paint='white', trim='white')
h.box(420, (872, 955), 1290, (972, 1062), 0.16, roof='none', foot=h.front(850, 1014, 0)[1]-1.3, main=True)
h.parts.clear()
for k in range(10):
    a, b = 420+87*k, 507+87*k
    top, low = (float(np.interp((a+b)/2, [420, 700, 1000, 1290], q)) for q in ([872, 896, 923, 955], [1000, 1024, 1056, 1088]))
    h.patch(a, top, b, low, 'boards/weathered' if b < 660 else 'boards/white', on=0)
for u0, top, u1, low, skin in [(440, 900, 470, 980, 'white'), (836, 962, 880, 1016, 'grey'), (918, 966, 966, 1029, 'grey'), (1026, 975, 1080, 1042, 'black'), (1130, 985, 1175, 1045, 'black'), (886, 996, 912, 1016, 'cream'), (1218, 1012, 1262, 1036, 'grey')]:
    h.patch(u0, top, u1, low, skin, on=0, out=0.12)
# A square bill on a pole at its north end, and a small house beyond.
h.pole(424, 732, 1000, on=0.1, thick=0.2).patch(424, 740, 490, 832, 'white', on=0, out=0.1).patch(432, 768, 482, 806, 'black', on=0, out=0.16).patch(424, 838, 490, 866, 'cream', on=0, out=0.1)
h.box(284, 812, 346, 905, 2, at=1, roof='flat', on='boards', paint='weathered', main=None)
WALK = -17.6
h.line(380, 982, 1310, 1076, on=WALK, wide=0.3, high=0.22)
for up in (30, 57):
    h.line(380, 982-up, 1310, 1076-up, on=WALK, wide=0.07, high=0.09)
for u in range(400, 1310, 108):
    v = float(np.interp(u, [380, 1310], [982, 1076]))
    h.pole(u, v-58, v, on=WALK, thick=0.1)
for u in (703, 948, 1060, 1296):
    v = float(np.interp(u, [380, 1310], [982, 1076]))
    h.pole(u, v, v+90, on=WALK+0.3, thick=0.28)
