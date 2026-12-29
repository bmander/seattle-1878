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
h = House('PK0418', -343.25, 333.4, on='brick', paint='brick', trim='sandstone', start=1890.3)
shops = dict(ground='shop', storeys=5, first=4.4, window='brick', trim='sandstone')
h.box(5566, (258, 303), 6590, (1500, 1540), 24.9, floor=street(333.4), roof='flat', high=0.9, sides=dict(back=dict(bays=6, **shops), right=dict(bays=7, **shops)))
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
h.sign(5580, (492, 522), 6580, (592, 630), 'HOTEL YORK.', board='black', edge='white', font=0)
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
    h.hole(u0, v0, u1, v1, trim='white', sash='grey')
h.bay(3780, 830, 3925, 1140, (3852, 762), paint='white')
h.v = -0.9
h.holes([(3802, 874, 3844, 980), (3862, 876, 3904, 982), (3800, 1040, 3842, 1140), (3856, 1040, 3900, 1140)], sash='grey')
h.v = 0
h.bay(4234, 852, 4376, 1160, (4304, 784), paint='white')
h.v = -0.9
h.holes([(4256, 892, 4298, 994), (4312, 894, 4354, 996), (4256, 1056, 4298, 1150), (4312, 1056, 4354, 1150)], sash='grey')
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
h.box(4535, (980, 990), 4792, (1330, 1330), 23.5, floor=street(356)-0.6, roof='hip', rise=2.4, over=0.7, roofing='roof/shingle', sides=dict(back=dict(bays=3, storeys=2, window='sash'), left=dict(bays=5, storeys=2, window='sash')))
h.hole(4632, 1010, 4690, 1114, trim='brown')
h.dark(4644, 1076, 4688, 1112, out=0.03)
h.dark(4592, 1200, 4732, 1244, ring=0.12, trim='brown', open=None).dark(4600, 1244, 4732, 1262)
h.box(4800, (1012, 1024), 4972, (1330, 1330), 20, at=1.6, floor=street(356)-0.6, roof='hip', rise=1.9, over=0.7, sides=dict(back=dict(bays=2, storeys=2, window='sash')))
h.hole(4822, 1040, 4872, 1142, trim='brown')
h.box(4972, (1036, 1040), 5064, (1330, 1330), 6, at=2.4, floor=street(356)-0.6, roof='hip', rise=1.6, over=0.6)
h.hole(4988, 1068, 5030, 1164, trim='brown')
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
h.sign(9044, 2718, 9098, 2800, 'P', ink='white', out=0.09).sign(9400, 2730, 9560, 2812, 'ED', ink='white', out=0.09).sign(8986, 2830, 9042, 2920, 'S', ink='white', out=0.09)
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
h.sign(9524, (2972, 2980), 9740, (3006, 3014), 'PUGET SOUND', ink='white', out=0.05)
p, q = h.front(9420, 3110), h.front(9856, 3112)
h.add('arch', on=0, t=[p[0], q[0]], z=[p[1], h.front(9640, 3042)[1]], high=0.95, text='CIDER & VINEGAR CO.')
h.sign(9506, (3080, 3084), 9756, (3122, 3126), 'PACKERS.', ink='white').sign(9436, 3148, 9514, 3178, 'FISH', ink='white').sign(9738, 3152, 9876, 3184, 'PICKLES', ink='white')
h.dark(9530, 3210, 9640, 3436, ring=0.1, trim='brown').patch(9530, 3140, 9716, 3194, 'boards/weathered', out=0.08)
h.hole(9358, 3246, 9402, 3336, trim='weathered').patch(9458, 3282, 9508, 3370, 'grey', out=0.05)
h.line(9576, 2950, 9640, 2880, on=-0.3, wide=0.12).line(9640, 2880, 9714, 2960, on=-0.3, wide=0.12)
for u0, v0, u1, v1, d in [(9790, 3245, 9860, 3290, 0.7), (9796, 3290, 9880, 3345, 0.8), (9750, 3330, 9800, 3380, 0.6), (9810, 3345, 9860, 3385, 0.8), (9858, 3340, 9920, 3380, 0.8), (9804, 3382, 9900, 3402, 0.9), (9750, 3380, 9800, 3435, 0.7), (9836, 3402, 9880, 3436, 0.8), (9910, 3380, 9964, 3436, 0.8), (9900, 3180, 9966, 3240, 0.7), (9906, 3240, 9960, 3380, 0.7)]:
    a, b, low, hi = h.rect(u0, v0, u1, v1, -1.6)
    h.add('crate', r=[a, -1.6-d/2, b, -1.6+d/2], z=[low, hi], skin='boards/tan')

# The tower with its hoist behind the packers. The map of 1893 does not have it.
h = House('VD0001', -470.0, 301.6, on='boards', paint='weathered', trim='brown')
h.box(9106, (2832, 2844), 9448, (3340, 3350), 6.5, roof='gable', along='v', ridge=(9270, 2660), over=0.4)
h.box(9176, (2644, 2650), 9322, (2830, 2835), 3.4, at=0.4, roof='gable', along='v', ridge=(9262, 2584), over=0.5, main=None)
h.v = -0.6
h.box(9240, 2714, 9364, 2832, 1.2, at=-0.6, roof='none', main=None)
h.dark(9242, 2716, 9348, 2828)
h.v = 0
h.dark(9222, 2840, 9336, 2872).line(9216, 2836, 9350, 2838, on=-0.7, wide=0.12).line(9216, 2952, 9276, 2952, on=-0.2, wide=0.1)
