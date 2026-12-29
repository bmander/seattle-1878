"""What fit_twelfth_avenue_south.py reads in its photographs, in pixels of the scans.

S, E, N and W are the corners of a house: Sf the foot of the wall, Sw its top, So the corner of the
roof at the eave. r1 and r2 are the ends of the ridge, r1 toward the north west or the south west.
A third number says how many times less a blurred or hidden mark counts. None leaves out a side.
"""
SIZE = dict(EX=(754, 371), FA=(640, 522), GA=(1400, 735))
CENTRE = dict(EX=(.5, .42226), FA=(.5, .5), GA=(.5, .5))
# Where the tripod may stand, and how sure that is, from the other pictures of the same places.
# Its own marks leave GA free along its line of sight. The tripod of CG stands at (99, -2123, 38), and
# from behind it the crest would hide the houses. In front of it the slope has the height of GA here.
STAND = dict(EX=((37.2, -2163.1, 36.8), (30, 8, 3)), GA=((92, -2110, 31.8), (3, 2, 1)),
             FA=((-36.9, -2269.7, 31.9), (6, 12, 3)))
# EU, the left half of the panorama, has 72 marks of its own. They leave the tripod free along one line:
# how x and the lens go with y, and what each is good for.
ALONG = dict(EX=(-2163.1, (37.2, -.61, .8), (1028, -2.85, 9)))
GUESS = dict(EX=(37.2, -2163.1, 36.8, 1.4945, -.1192, 0.02, 1029), GA=(105, -2173, 35, 1.884, -.077, -.024, 3940),
             FA=(-36.9, -2269.7, 31.9, 1.2833, -.0204, .0389, 1270))
# `map` is the place and the size of a house on the map of 1893 or in CG, before this fit.
# Houses that CG and CH already measured.
TIED = dict(xy=1.2, side=.4, foot=.9, eave=.9, ridge=.9)
HOUSES = dict(
    BE0326=dict(map=((0.7, -1983.9), (7.5, 12.5)), ridge='SE', hip=1, foot=-13.8, wall=3.7, rise=2.6, over=.4),
    BE0311=dict(map=((-4.1, -1992.0), (7.0, 13.0)), ridge='SE', hip=1, foot=-13.3, wall=3.7, rise=2.6, over=.4),
    BE0313=dict(map=((-8.8, -1999.8), (7.0, 13.0)), ridge='SE', hip=1, foot=-12.9, wall=3.7, rise=2.6, over=.4),
    BE0314=dict(map=((-14.2, -2006.8), (7.5, 11.0)), ridge='SE', hip=1, back=1, foot=-13.2, wall=3.7, rise=2.6, over=.4),
    BE0324=dict(map=((11.9, -1968.9), (7.0, 10.0)), ridge='SE', foot=-15, wall=3.2, rise=2.6),
    BE0320=dict(ridge='NE', at=(42.5, -1927.5), size=(5.5, 11), foot=-16.2, wall=3.6, rise=1.5, free=dict(xy=2.5, side=1.5)),
    BE0266=dict(map=((71.4, -1878.2), (5.9, 8.6)), ridge='NE', foot=-13.8, wall=3.7, rise=3.5, free=TIED),
    TF0467=dict(map=((-78.4, -1632.0), (6.0, 6.5)), ridge='SE', foot=-48.0, wall=3.8, rise=2.4),
    TF0461=dict(map=((-72.7, -1623.5), (6.0, 6.0)), ridge='SE', foot=-47.1, wall=3.8, rise=2.4),
    TF0456=dict(map=((-93.5, -1587.8), (8.0, 13.0)), ridge='SE', foot=-47.7, wall=6, rise=2.4),
    TF0440=dict(map=((-57.8, -1536.6), (8.4, 6.4)), ridge='SE', foot=-42.9, wall=6, rise=2.4),
    TF0433=dict(map=((-112.6, -1504.2), (8.2, 6.2)), ridge='SE', foot=-51.1, wall=4.3, rise=2.1),
    TF0430=dict(map=((-107.2, -1495.5), (7.3, 5.8)), ridge='SE', foot=-50.8, wall=4.3, rise=2.1),
    TF0426=dict(map=((-102.5, -1486.8), (6.8, 5.6)), ridge='SE', foot=-50.6, wall=4.3, rise=2.1),
    TF0425=dict(map=((-97.2, -1479.4), (6.9, 6.0)), ridge='SE', foot=-49.6, wall=4.3, rise=2.1),
    BE0066=dict(ridge='SE', foot=-43.3, wall=3.6, rise=2.4, at=(-51.5, -1589), size=(7, 5.5), free=dict(side=1.5, xy=2)),
    BE0079=dict(map=((-38.4, -1648.1), (5.5, 7.5)), ridge='SE', foot=-44.9, wall=3.8, rise=2.4),
    BE0083=dict(map=((-40.5, -1656.5), (9.5, 8.0)), ridge='SE', foot=-46.0, wall=3.8, rise=2.4),
    BE0069=dict(map=((-22.6, -1593.7), (3.0, 6.0)), ridge='NE', foot=-40.6, wall=2.2, rise=1.),
    BE0097=dict(map=((3.2, -1574.1), (6.0, 7.6)), ridge='NE', foot=-38.7, wall=5.7, rise=2.3),
    BE0100=dict(map=((20.8, -1579.9), (6.3, 8.7)), ridge='NE', foot=-36.4, wall=5.6, rise=2.2),
    BE0175=dict(ridge='SE', hip=1, foot=-39.0, wall=6, rise=2, size=(8, 6), at=(3.5, -1684), free=dict(xy=2, side=1.5)),
    BE0258=dict(ridge='SE', foot=-26, wall=4.5, rise=2.2, size=(9, 6), at=(10.8, -1856.8), free=dict(xy=2, side=1.5, foot=3)),
    BE0245=dict(ridge='SE', foot=-37, wall=3.4, rise=2, size=(7.5, 7), at=(-29.5, -1863.5), free=dict(xy=2, side=1.5, foot=3)),
    BE0328=dict(map=((50.3, -2007.6), (5.8, 8.9)), ridge='NE', foot=-5.3, wall=2.0, rise=2.1, free=dict(xy=2.5, side=1, foot=2)),
    BE0201=dict(ridge='NE', foot=-27, wall=6.0, rise=1.6, size=(7.5, 7), at=(34.9, -1758.9), free=dict(xy=2, side=.5, foot=3)),
    BE0253=dict(ridge='SE', hip=1, foot=-23, wall=3.2, rise=1.8, size=(13, 8.5), at=(46.5, -1824), free=dict(xy=1.5, side=.5)),
    BE0366=dict(ridge='NE', foot=-10, wall=6, rise=2.6, size=(7.5, 10.5), at=(7.6, -2046.3), free=dict(side=1.5, foot=6, eave=6, ridge=6)),
    # The right edge of EX. BE0254 is the whole row of the map, 22.5 m long, and BE0332 its front.
    BE0254=dict(map=((163.3, -1828.7), (9.0, 22.5)), ridge='SE', foot=0, wall=3.2, rise=2.2, free=dict(foot=3)),
    # The map has these four, like BE0254, 2 to 4 m too far west for EX.
    BE0187=dict(ridge='SE', foot=-31, wall=4.2, rise=3, size=(6.2, 6.5), at=(34.9, -1720.9), free=dict(xy=8, side=.8)),
    BE0203=dict(map=((126.6, -1765.5), (9.5, 6.5)), ridge='SE', foot=-10.4, wall=3.1, rise=3, free=dict(xy=3, foot=3, eave=4, ridge=4, side=1)),
    BE0180=dict(map=((125.6, -1693.1), (7.0, 10.5)), ridge='SE', foot=-15.5, wall=3.2, rise=2.5, free=dict(xy=3, foot=3, eave=4, ridge=4, side=1)),
    BE0200=dict(map=((155.9, -1742.1), (9.0, 5.0)), ridge='NE', foot=-5, wall=3.1, rise=2, free=dict(xy=3, foot=3, eave=4, ridge=4, side=1)),
    BE0250=dict(map=((111.5, -1812.3), (4.5, 6.5)), ridge='SE', foot=-10.5, wall=5, rise=2, free=dict(xy=3, foot=3, eave=4, ridge=4, side=1)),
    # The front part of BE0199 alone, as the map has it.
    BE0199=dict(at=(95.4, -1741.9), size=(11.5, 3.5), ridge='SE', foot=-15, wall=3.1, rise=3, free=dict(xy=3, foot=3, eave=4, ridge=4, side=1)),
    BE0332=dict(map=((88.6, -2029.7), (7.5, 10.8)), ridge='NE', foot=2, wall=3.6, rise=2, free=dict(foot=3, side=1.5)),
    BE0169=dict(map=((-4.8, -1732.5), (12.0, 5.5)), ridge='SE', foot=-38, wall=5, rise=2, free=dict(side=1.5, foot=4)),
    BE0186=dict(map=((56.3, -1701.9), (4.5, 9.5)), ridge='SE', foot=-24, wall=3.2, rise=2, free=dict(foot=3)),
    BE0189=dict(map=((63.6, -1712.2), (4.5, 8.5)), ridge='SE', foot=-22, wall=3, rise=2, free=dict(foot=3)),
    # Sheds without a map, east of the avenue.
    VC0001=dict(ridge='NE', foot=-9, wall=2.6, rise=1.6, size=(4, 8), at=(20, -2026), free=dict(xy=8, side=2, foot=6, eave=6, ridge=6)),
    VC0002=dict(ridge='NE', foot=-17, wall=2.6, rise=1.2, size=(4, 6), at=(27, -1941), free=dict(xy=8, side=2, foot=2, eave=4, ridge=4)),
)
PICKS = dict(
    EX=dict(
        BE0187=dict(Wo=(294, 175.6), So=(306, 176.4)),
        BE0326=dict(r1=(93.5, 275), r2=(107, 277, 2), Eo=(143.5, 291.5), So=(116, 304)),
        BE0311=dict(r1=(54, 286), Eo=(107, 303), So=(75.5, 316)),
        BE0313=dict(Eo=(67, 312.5), So=(33, 325)),
        BE0324=dict(r1=(160.5, 258), r2=(204, 263), Wo=(148, 274), So=(191, 281), Sf=(191, 297.5), Wf=(150.5, 293, 2)),
        BE0320=dict(r1=(331, 226), Sf=(341, 249), Ef=(365.5, 239.5), So=(340.5, 231)),
        BE0266=dict(r1=(438.5, 180.5), Ef=(458.5, 200), Eo=(459, 189.5), Sf=(449, 203.5)),
        BE0100=dict(r1=(272.5, 148), Eo=(285, 151), Ef=(285, 158.5)),
        BE0097=dict(r1=(240.5, 147.5, 2)),
        TF0440=dict(Ww=(140, 153), Sw=(150, 153), Sf=(150, 160), r2=(153.5, 149)),
        TF0456=dict(Sw=(71.5, 170), Sf=(71.5, 180)),
        TF0467=dict(Wo=(72, 185, 2), So=(84, 186, 2), r2=(88, 179, 2)),
        BE0175=dict(Ww=(228, 184, 2), Sw=(235.5, 184), Sf=(235.5, 196)),
        BE0258=dict(r1=(214, 205), r2=(238, 207.5), Wo=(208.5, 213.5), So=(232, 216), Sf=(235, 235, 2)),
        BE0245=dict(r1=(85, 248), r2=(106, 250), Wo=(78, 259.5), So=(98.5, 262), Wf=(76, 270, 3)),
        BE0328=dict(r1=(426, 260.5), So=(440, 275), Wo=(412, 273, 2), Sf=(438, 290), Wf=(414, 290)),
        BE0201=dict(Ww=(294, 183), Sw=(309, 184)),
        BE0253=dict(Wf=(329, 206), Sf=(353, 206, 2)),
        VC0001=dict(r1=(190.5, 333), r2=(228.5, 318), So=(205, 347), Wo=(178.5, 341.5), Eo=(242, 330.5), Sf=(203, 368), Wf=(180, 366)),
        VC0002=dict(r1=(258.5, 246), r2=(279.5, 240.5), So=(267.5, 258), Eo=(288, 251), Sf=(268, 270), Wf=(250.5, 270)),
        BE0254=dict(Wf=(662, 128, 2), Ww=(662, 118.5), Sf=(734, 131, 3), Sw=(734, 119.5, 2), r1=(663, 111, 2), r2=(733, 112, 2)),
        BE0203=dict(r1=(534.5, 127.5), r2=(559, 128.5), Eo=(561, 138, 2), Sw=(555, 138, 2)),
        BE0180=dict(Ww=(493, 134.5), Wf=(493, 142.5), r1=(494, 132, 3), r2=(517, 134, 3)),
        BE0200=dict(Ww=(592, 126.5), Wf=(592, 133.5), Sw=(609, 127), Sf=(609, 134.5, 2)),
        BE0250=dict(Wo=(527.5, 142.5), So=(549.5, 144), r1=(530.5, 137.5), r2=(551, 139), Sf=(548, 157.5, 2), Wf=(530, 158)),
        BE0199=dict(Ww=(433, 148.5), Wf=(433, 155), Sf=(458.5, 157, 2), Sw=(458.5, 149.5), r2=(461, 141)),
        BE0332=dict(Wf=(691, 256.5), Ww=(691, 231.5), Sf=(750, 262, 2), Sw=(750, 237, 2)),
        BE0169=dict(Wo=(197.5, 202), So=(219.5, 203.5), r1=(202, 196), r2=(223, 197.5)),
        BE0186=dict(Wo=(338, 157), So=(354.5, 158), r1=(341, 151.3), r2=(355.5, 152), Sf=(354.5, 166, 1.5), Wf=(338, 165.5, 2)),
        BE0189=dict(Wo=(360.5, 157), So=(376, 158.5), r1=(364, 152), r2=(378.5, 153)),
        points={'Academy, tip of the spire': (440.3, 42), 'Academy, west end of the roof': (433.6, 69, 2)}),
    FA=dict(
        BE0187=dict(Wo=(106, 361), So=(120.4, 361)),
        BE0314=dict(Ww=(25.5, 429, 1.5), Sw=(75, 432), Sf=(75, 450), Wf=(25.5, 446, 1.5), So=(76.5, 431.5, 1.5), r2=(66.5, 414), r1=(31, 409.5, 2)),
        BE0313=dict(r2=(86.5, 407.5), So=(96, 425)),
        BE0311=dict(r2=(104, 406), So=(111, 418)),
        BE0326=dict(r2=(123.5, 402.5), So=(131.5, 417.5)),
        BE0320=dict(r1=(242, 380.5), Eo=(258, 381), So=(250, 385)),
        BE0324=dict(So=(163, 410, 3), Sf=(168.5, 422, 2)),
        BE0366=dict(Ww=(190.5, 440), Wf=(191, 470.5), Sw=(226, 440, 2), Sf=(226, 471, 2), r1=(208.5, 422.5)),
        points={'Court House, tip of the dome': (263.6, 193.6), 'Central School, north tower': (116.4, 214.8), 'Providence Hospital, central tower': (29.1, 225, 2)}),
    GA=dict(
        BE0187=dict(Wo=(1317.5, 591), So=(1364, 595.3)),
        TF0467=dict(r2=(658, 594), So=(640, 616), Wo=(603, 611), Sf=(641, 651)),
        TF0461=dict(r1=(675, 577), r2=(711, 580), So=(696, 600), Wo=(660, 594.5)),
        TF0456=dict(Ww=(598, 551, 2), Sw=(637, 555)),
        TF0440=dict(Ww=(922, 488, 1.5), Sw=(957.5, 491), Wf=(922.5, 520), Sf=(958, 522), r2=(968, 473, 2)),
        TF0433=dict(r1=(676, 516), r2=(704, 518), Wo=(664, 533, 1.5)),
        TF0430=dict(r1=(722, 506), r2=(755, 508)),
        TF0426=dict(r1=(765, 497), r2=(792.5, 500)),
        TF0425=dict(r1=(804, 490), r2=(833, 492)),
        BE0066=dict(r1=(884, 516), r2=(922, 521), So=(908, 540), Wo=(874, 539), Sf=(909, 568), Wf=(875, 566)),
        BE0079=dict(r1=(858, 585), r2=(898, 589.5), Wo=(841, 604.5), So=(881, 610.5), Sf=(882, 637, 2), Ef=(920, 638, 3)),
        BE0083=dict(r1=(808, 612, 2), r2=(856, 617, 2), Wo=(798, 630, 2), So=(844, 636, 2)),
        BE0069=dict(r1=(1084, 542), Wf=(1077, 564), Sf=(1092, 566)),
        BE0097=dict(r1=(1266, 481), r2=(1302, 474), So=(1282, 496, 2), Sf=(1282, 523, 2), Eo=(1316, 488, 2)),
        BE0100=dict(r1=(1374, 474), So=(1392, 490, 2), Sf=(1390, 523, 2)),
        BE0201=dict(Sw=(1304, 632), r1=(1287, 614)),
        BE0175=dict(Ww=(1100, 617), Sw=(1142, 619), Wo=(1095, 615, 2)),
        points={'Our Lady of Good Help, tip of the spire': (1257, 197, 2), 'Opera house, dome': (1108, 170, 3), 'Bluffs at Magnolia': (460, 113, 3)}),
)
POINTS = {'Academy, tip of the spire': ((152.9, -1303.8, 31.2), (1.5, 1.5, 1.5)), 'Academy, west end of the roof': ((145.6, -1314.9, 8.3), (1.5, 1.5, 1.5)),
    'Our Lady of Good Help, tip of the spire': ((-132.6, -805.7, -17.3), (4, 4, 6)), 'Opera house, dome': ((-299.1, -291.4, -18.6), (6, 6, 6)), 'Bluffs at Magnolia': ((-2700.9, 5021.2, -55), (60, 60, 6)),
    'Court House, tip of the dome': ((314.8, -839.8, 77.2), (2, 2, 2)), 'Central School, north tower': ((221.7, -257.1, 52.1), (2, 2, 2)), 'Providence Hospital, central tower': ((92.2, -182.2, 34.3), (2, 2, 2))}
# Marks that never enter the fit.
CHECK = {('EX', 'BE0097', 'r1'), ('EX', 'BE0100', 'Ef'), ('EX', 'TF0440', 'r2'), ('EX', 'TF0467', 'So'), ('EX', 'BE0311', 'r1'), ('EX', 'VC0001', 'Eo'), ('EX', 'BE0258', 'So'),
         ('FA', 'BE0313', 'So'), ('FA', 'BE0320', 'Eo'), ('GA', 'BE0066', 'Wf'), ('GA', 'BE0079', 'So'), ('GA', 'BE0097', 'r2'),
         ('GA', 'BE0175', 'Wo'), ('GA', 'TF0461', 'So')}
DORPAT = 'https://pauldorpat.com/archivepage/seattle-now-then-piners-point-and-plummers-bay/'
WORDS = dict(
    EX=dict(notes='The right half of a panorama. EU is its left half, with Grant Street and the flats. The long pale roofs in front are a row of cottages on Twelfth Avenue South. Behind them lie the houses of Eleventh, Tenth and Mikado Street among open lots, and the Academy of the Holy Names stands on the hill. First Hill has no court house yet.'),
    GA=dict(title='Beacon Hill · Mikado Street, the cove and the town', dated='about 1887', library='from Paul Dorpat', source=DORPAT, first=-6701,
            notes='The houses of Ninth, Tenth and Mikado Street stand round the end of the curved trestle, with their fences, sheds and porches. The gas works lie across the cove, and the piles in the water mark lots. The Church of Our Lady of Good Help, the Occidental Hotel and the opera house stand in the town, two years before the fire.'),
)
