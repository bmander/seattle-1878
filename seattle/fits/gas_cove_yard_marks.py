"""What grew and stood between the houses of the gas cove: marks in EU and GI, in pixels.
See fit_gas_cove_yards.py."""

PLANTS = [
    dict(view='EU', name='Fir beside the house on the trestle', sort='fir', years='EU+', at=[(454, 723, 651, 36), (12, 800, 715, 44)]),
    dict(view='EU', name='Trees on the shore', sort='tree', years='EU', at=[(483, 716, 664, 30), (612, 752, 628, 68), (709, 662, 622, 42), (676, 664, 641, 24), (648, 666, 646, 26)]),
    dict(view='EU', name='Tall firs above the cove', sort='fir', years='EU', at=[(1122, 654, 535, 30), (1163, 658, 548, 28), (1065, 671, 610, 32)]),
    dict(view='EU', name='Alders between the foundry and the houses', sort='tree', years='EU', at=[(1082, 673, 563, 42), (1026, 667, 611, 56), (953, 660, 615, 36), (987, 679, 642, 38), (810, 686, 619, 42), (852, 690, 629, 38), (891, 686, 617, 42), (914, 683, 629, 34), (926, 710, 656, 42), (872, 706, 660, 38), (829, 706, 663, 38), (968, 706, 667, 38), (1007, 694, 656, 42), (783, 694, 644, 34)]),
    dict(view='EU', name='Wood on the shore of the cove', sort='fir', years='EU', at=[(1190, 650, 565, 40), (1210, 655, 555, 44), (1235, 648, 550, 44), (1262, 650, 545, 46), (1288, 652, 545, 46), (1180, 625, 560, 36), (1205, 620, 545, 40), (1230, 615, 540, 40), (1258, 612, 530, 40), (1285, 610, 525, 40), (1200, 598, 536, 36)]),
    dict(view='EU', name='Alders before the tannery', sort='tree', years='EU', at=[(222, 848, 757, 40), (180, 848, 782, 40), (30, 852, 800, 46), (62, 852, 812, 34)]),
    dict(view='EU', name='Brush under the hill', sort='shrub', years='EU', at=[(272, 838, 806, 34), (300, 832, 790, 36), (332, 832, 788, 36), (362, 830, 786, 34), (392, 822, 784, 34), (420, 812, 776, 34), (446, 800, 764, 32), (474, 798, 760, 36), (505, 806, 766, 36), (350, 852, 826, 36), (420, 850, 834, 26), (615, 822, 796, 22), (585, 826, 806, 20)]),
    dict(view='GI', name='Firs below the plank walk', sort='fir', at=[(972, 878, 757, 46), (1038, 812, 746, 30), (1078, 815, 716, 44), (1102, 806, 728, 30), (1126, 796, 664, 34), (1152, 784, 655, 38), (1184, 776, 650, 44), (1216, 768, 645, 46), (1252, 762, 650, 42)]),
    dict(view='GI', name='Brush on the slope', sort='shrub', at=[(1060, 842, 818, 34), (1096, 842, 816, 32), (1078, 878, 852, 26), (1130, 868, 850, 40), (905, 872, 846, 34), (930, 896, 872, 34)]),
    dict(view='GI', name='Tree beside the cabins', sort='tree', at=[(842, 965, 888, 46)]),
]

# (x of the foot, y of the foot, y of the top)
POLES = [
    dict(view='GI', name='Poles among the houses', arms=0, at=[(477, 926, 854), (504, 922, 864), (653, 912, 800), (697, 978, 862)]),
    dict(view='GI', name='Poles along the railroad', arms=0, at=[(749, 868, 790), (788, 872, 784), (905, 790, 716), (972, 762, 658)]),
    dict(view='GI', name='Poles along the plank walk', plane=-34.1, arms=0, at=[(884, 898, 836), (1009, 872, 742), (1031, 956, 820), (1172, 918, 814)]),
]

LINES = [
    dict(view='EU', kind='fence', style='low boards', name='Whitewashed boards beside Tenth Avenue', years='EU', line=[(664, 758), (698, 755)]),
    dict(view='GI', kind='fence', style='rails', name='Rail before the white house', plane=-34.1, line=[(1040, 932), (1100, 922), (1150, 911), (1182, 905)]),
    dict(view='GI', kind='fence', style='boards', name='Fence behind the white house', line=[(1046, 895), (1090, 884), (1143, 875)]),
]
