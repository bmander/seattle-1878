"""The cameras of EL, EM, EN and FC round the Bay View Brewery, and the places and heights of its buildings.

    python3 -m seattle.fits.fit_bay_view             prints cameras, sizes and how far each mark is off, 10 s
    python3 -m seattle.fits.fit_bay_view --write     the same, and puts the four cameras into the walk

EL is UW curtis/137 from the hill in the south, EM curtis/167 from beside the elevator to the north, EN MOHAI
SHS12871 from the bridge in the north, and FC UW seattle/956 from the hill farther south. A fifth picture is a
witness only: W is MOHAI 1983.10.10091, by Webster & Stevens of about 1915, from the north. It is later than the
walk and has no letter, but the brewery had not changed, and it shows the north and the west side best of all.

The five share the buildings, so one solution holds them. Sheet 76 of the Sanborn map of 1904 gives the plan, read
in pixels at 11.12 to the metre. Each building may move by about half a metre and turn by a degree. Heights are
free. The sheet prints heights that were not used, and they agree to about a metre if the brewery stands 5 to 7 m
above the planks of the road: elevator 50 feet, chimney 100, malt kiln 57, its box 68, that of the malt house 52.

Marks with HELD take no part and only test the result. The tower of the Court House of 1891 on First Hill turns EM
and FC. The far shore gives EL, EM and FC their horizon, the plank road that of EN, and the rail along the west side of the
road lies level in EL and EM.

x runs east from the middle of the road, y north, z up from its planks. The road lies at 967.5 m east of the
college in the walk. North and south rest on Baist's map of 1908, whose two plates here differ by 24 m. The
eastern one is taken, on which the brewery stands.
"""

import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, through
from seattle.tools import later_photographs
from seattle.tools.later_photographs import GRID

SIZE = dict(EL=(768, 713), EM=(768, 627), EN=(700, 468), FC=(768, 665), W=(700, 571))
MIDDLE = dict(EL=(0.4, 0.2), EM=(0.4, 0.2), EN=(0.7, 0.03), FC=(0.45, 0.2), W=(0.5, 0.1))  # of the plate, as a share of the height of the scan
ROAD = np.array([967.5, -3574, 55 - 51.5])  # east, north and height above the sea of the point 0, 0, 0
HELD = True
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SOURCE = dict(EL=UW + 'curtis/id/137', EM=UW + 'curtis/id/167', EN=UW + 'imlsmohai/id/6962', FC=UW + 'seattle/id/956')
WORDS = dict(
    EL=dict(
        title='Bay View Brewery and the trestle of the South Canal',
        dated='1901',
        library='University of Washington Libraries, UW26754',
        notes='From Beacon Hill to the north-west, by Asahel Curtis. At the right are the malt house of the brewery and the great cellars, before them the grain elevator beside Grant Street, '
        'and across the street a saloon on piles. The long trestle belongs to Eugene Semple’s South Canal, which was to run through Beacon Hill to Lake Washington. '
        'A flume comes down the hill over the street to it, for the earth that was washed out of the hill to fill the tide flats. The library puts the brewery at Holgate Street, but it stood at Hanford.',
    ),
    EM=dict(
        title='Tide flats north of the Bay View Brewery',
        dated='1901–1902',
        library='University of Washington Libraries, CUR208',
        notes='From above Grant Street beside the brewery, by Asahel Curtis, looking north to the town. At the left is the trestle of the South Canal, at the lower right the saloon and boarding house on Grant Street '
        'with a cottage on piles behind it. The plank road runs along the flats to the packing house of Frye and Bruhn. The tower on First Hill is the County Court House.',
    ),
    EN=dict(
        title='A beer wagon at the Bay View Brewery',
        dated='about 1900',
        library='Museum of History & Industry, SHS12871',
        notes='From the plank road on Grant Street to the south, over a side bridge on which a wagon and its men have halted. A streetcar comes along the road at the right. Behind the wagon are the cellars, the chimney of the boiler house, '
        'the brew house, the malt kiln with its ventilator and the malt house, and at the right the grain elevator. The Rainier Brewing Company later made a postcard of it.',
    ),
    FC=dict(
        title='Bay View Brewery and the flats from the hill',
        dated='about 1902',
        library='Mrs. Frederick Swanstrom Collection, University of Washington Libraries, PH Coll 1177',
        notes='The second part of a panorama from Beacon Hill, looking north. The brewery stands at the right, with its malt house in white boards and the high cellars behind the long ones. The trestle of the South Canal '
        'shows between the trees. The earth that was washed out of the hill has made land of the flats before it. The photographer is not known, and the library has 1901. The place of the camera is good to some 35 metres, along the line of sight.',
    ),
)


def on_sheet(x, y):
    return np.array([(x - 574) / 11.12, (1000 - y) / 11.12])


def in_walk(p):
    return GRID @ (np.array(p, float) + ROAD - (0, 0, 55))


def from_walk(p):
    return GRID.T @ np.array(p, float) - ROAD + (0, 0, 55)


COURT_HOUSE = tuple(from_walk((316.583, -840.042, 77.184)))

# Corners on the sheet: south-west, south-east, north-east, north-west.
RECT = dict(
    engine=[(1042, 762), (1192, 783), (1207, 667), (1058, 650)],
    kiln=[(1030, 865), (1178, 887), (1190, 785), (1042, 760)],
    malt=[(990, 1155), (1137, 1175), (1175, 887), (1030, 865)],
    tower=[(1060, 920), (1132, 929), (1138, 882), (1067, 872)],
    box=[(1030, 1158), (1090, 1167), (1097, 1110), (1037, 1102)],
    cellar=[(1190, 1185), (1365, 1210), (1406, 960), (1226, 936)],
    high=[(1226, 938), (1406, 962), (1419, 873), (1240, 850)],
    brew=[(1287, 852), (1418, 872), (1432, 706), (1300, 690)],
    boiler=[(1077, 600), (1213, 620), (1228, 508), (1090, 490)],
    elev=[(703, 1117), (783, 1128), (817.4, 805), (737, 795)],
    shead=[(708, 1075), (788, 1085), (792.5, 1040), (712.5, 1030)],
    nhead=[(727, 895), (807, 905), (813, 847), (733, 837)],
    saloon=[(406, 794), (495, 794), (495, 598), (406, 600)],
    cottage=[(240, 680), (321, 680), (321, 633), (240, 633)],
    west=[(215, 676), (240, 676), (240, 638), (215, 638)],
    deck=[(214, 695), (406, 695), (406, 617), (214, 617)],
    shed=[(398, 346), (464, 346), (464, 232), (398, 232)],
)
# What moves together.
GROUP = dict(
    engine='malt',
    kiln='malt',
    malt='malt',
    tower='malt',
    box='malt',
    boiler='malt',
    cellar='cel',
    high='cel',
    brew='cel',
    elev='elev',
    shead='elev',
    nhead='elev',
    saloon='sal',
    cottage='sal',
    west='sal',
    deck='sal',
    shed='sal',
)
# How far eaves and cornices stand out, in metres.
OUT = dict(
    engine=0.3,
    kiln=0.35,
    malt=0.12,
    tower=0.5,
    box=0.5,
    cellar=0.15,
    high=0.1,
    brew=0.3,
    boiler=0.15,
    elev=0.15,
    shead=0.3,
    nhead=0.3,
    saloon=0.1,
    cottage=0.4,
    west=0.3,
    deck=0,
    shed=0.4,
)
# The point about which each group turns.
PIV = dict(malt=(48, 5), cel=(66, 5), elev=(17, 4), sal=(-12, 28))
# First guess and how far it may lie from it, in metres, or radians for `_t`. Heights bear the names of the parts.
K = dict(
    engine=(15.4, 3),
    kiln=(20.6, 3),
    malt=(14.8, 3),
    tower=(27.1, 3),
    box=(21.8, 3),
    cellar=(24.3, 3),
    high=(31.5, 4),
    brew=(18.4, 3),
    vent=(31.4, 4),
    chim=(34.2, 4),
    elev=(10, 2),
    shead=(14.5, 2),
    nhead=(14.5, 2),
    sal_s=(7.9, 2),
    sal_n=(8.2, 2),
    cot=(3.2, 2),
    cotr=(5.2, 2),
    west=(2.6, 2),
    deckz=(0.7, 1),
    shed=(4, 2),
    shedr=(6.4, 3),
    cx=(on_sheet(1172, 470)[0], 2),
    cy=(on_sheet(1172, 470)[1], 2),
    wrail=(-6.85, 1),
    malt_x=(0, 0.7),
    malt_y=(0, 0.7),
    malt_t=(0, 0.015),
    cel_x=(0, 0.7),
    cel_y=(0, 0.7),
    cel_t=(0, 0.015),
    elev_x=(0, 0.7),
    elev_y=(0, 0.7),
    elev_t=(0, 0.015),
    sal_x=(0, 0.7),
    sal_y=(0, 0.7),
    sal_t=(0, 0.015),
    shed_x=(0, 2),
    shed_y=(0, 2),
    brew_x=(0, 0.7),
    brew_y=(0, 0.7),
    elev_w=(0, 0.6),
    boilt=(11, 2),
    foot=(9.8, 2),
    footw=(2.5, 0.6),
    box_out=(0.5, 0.3),
    tower_out=(0.5, 0.3),
    hat=(1.75, 0.4),
)
I = dict(sw=0, se=1, ne=2, nw=3)


def move(g, s, p):
    a, b = PIV[g]
    t = s[g + '_t']
    x, y = p[0] - a, p[1] - b
    return np.array([a + x - t * y + s[g + '_x'], b + t * x + y + s[g + '_y']])


def at(s, part, c, out=None):
    R = np.array([on_sheet(*p) for p in RECT[part]])
    i = I[c]
    q = R[i]
    p, r = R[i - 1], R[(i + 1) % 4]
    out = s.get(part + '_out', OUT[part]) if out is None else out
    u, v = (q - p) / np.hypot(*(q - p)), (q - r) / np.hypot(*(q - r))
    q = move(GROUP[part], s, q + (u + v) * out)
    if part == 'brew':
        q = q + [s['brew_x'], s['brew_y']]
    if GROUP[part] == 'elev' and c in ('se', 'ne'):
        q = q + [s['elev_w'], 0]
    if part == 'shed':
        q = q + [s['shed_x'], s['shed_y']]
    return q


def mid(a, b):
    return (np.array(a) + b) / 2


def marks(s):
    c = lambda part, k, z=None, out=None: (*at(s, part, k, out), s[z or part])
    v = move('malt', s, on_sheet(1089, 818))
    m = lambda z, dx=0, dy=0: (v[0] + dx, v[1] + dy, s[z])
    ch = (s['cx'], s['cy'], s['chim'])
    r = lambda y, z=1.0: (s['wrail'], y, z)
    return dict(
        EL=[
            ('kiln, south-west', c('tower', 'sw'), (666, 365)),
            ('tower se', c('tower', 'se'), (710, 370)),
            ('tower ne', c('tower', 'ne'), (725, 363.6)),
            ('vent', m('vent'), (701.5, 331)),
            ('box sw', c('box', 'sw'), (607, 418)),
            ('box se', c('box', 'se'), (639, 421.4)),
            ('box ne', c('box', 'ne'), (658, 416)),
            ('malt sw', c('malt', 'sw'), (580, 459)),
            ('malt se', c('malt', 'se'), (664, 470)),
            ('cellar sw', c('cellar', 'sw'), (704.4, 408)),
            ('elev sw', c('elev', 'sw'), (445.6, 470)),
            ('elev se', c('elev', 'se'), (482.4, 476)),
            ('shead sw', c('shead', 'sw'), (460, 435.6)),
            ('shead se', c('shead', 'se'), (499, 440.4)),
            ('shead ne', c('shead', 'ne'), (514, 435), HELD),
            ('nhead sw', c('nhead', 'sw'), (506, 423)),
            ('nhead se', c('nhead', 'se'), (546, 427)),
            ('nhead ne', c('nhead', 'ne'), (560, 421), HELD),
            ('saloon sw', c('saloon', 'sw', 'sal_s'), (405.5, 434)),
            ('saloon se', c('saloon', 'se', 'sal_s'), (436, 435)),
            ('saloon ne', c('saloon', 'ne', 'sal_n'), (477, 419)),
            ('rail 1', r(s.get('r1', 0)), (322.5, 533)),
            ('rail 2', r(s.get('r2', 0)), (576, 424)),
            ('rail 3', r(s.get('r3', 0)), (662, 384.4)),
        ],
        EM=[
            ('saloon sw', c('saloon', 'sw', 'sal_s'), (620, 441.5)),
            ('cottage sw', c('cottage', 'sw', 'cot'), (410, 485)),
            ('cottage se', c('cottage', 'se', 'cot'), (522, 494)),
            ('cottage ridge w', (*mid(at(s, 'cottage', 'sw'), at(s, 'cottage', 'nw')), s['cotr']), (416, 450)),
            ('cottage ridge e', (*mid(at(s, 'cottage', 'se'), at(s, 'cottage', 'ne')), s['cotr']), (528, 458.5)),
            ('west sw', c('west', 'sw', 'west'), (379.5, 487)),
            ('deck sw', c('deck', 'sw', 'deckz'), (374.5, 528)),
            ('shed sw', c('shed', 'sw', 'shed'), (632.5, 398)),
            ('shed ne', c('shed', 'ne', 'shed'), (703.7, 387.5)),
            ('shed peak', (*mid(at(s, 'shed', 'sw'), at(s, 'shed', 'se')), s['shedr']), (668, 373)),
            ('shed far peak', (*mid(at(s, 'shed', 'nw'), at(s, 'shed', 'ne')), s['shedr']), (670, 362), HELD),
            ('court', COURT_HOUSE, (582, 217)),
            ('rail 1', r(s.get('m1', 0)), (689.2, 308.3)),
            ('rail 2', r(s.get('m2', 0)), (727.5, 385)),
        ],
        EN=[
            ('vanish', (0, -6000, 0), (636, 330)),
            ('elev nw', c('elev', 'nw'), (597, 256)),
            ('elev ne', c('elev', 'ne'), (542, 257)),
            ('nhead nw', c('nhead', 'nw'), (604, 223)),
            ('nhead ne', c('nhead', 'ne'), (548, 224.5)),
            ('kiln nw', c('kiln', 'nw'), (362.5, 175.5)),
            ('kiln sw', c('kiln', 'sw'), (387.8, 183.7)),
            ('hat left', m('vent', 0, 0), (339, 98.7)),
            ('chimney', ch, (219.8, 22.5)),
            ('tower nw', c('tower', 'nw'), (365.8, 137)),
            ('tower sw', c('tower', 'sw'), (379.2, 141.7), HELD),
            ('tower ne', c('tower', 'ne'), (312.5, 140.8)),
            ('box nw', c('box', 'nw'), (407, 190.5)),
            ('box sw', c('box', 'sw'), (417.5, 194.3), HELD),
            ('malt sw x', c('malt', 'sw'), (443.3, None)),
            ('engine nw', c('engine', 'nw'), (332, 211)),
            ('high nw', c('high', 'nw'), (249.7, 106.3)),
            ('high ne', c('high', 'ne'), (148.3, 113.8)),
            ('high sw x', c('high', 'sw'), (270.8, None), HELD),
            ('brew nw', c('brew', 'nw'), (165.8, 192.5)),
            ('boiler nw', c('boiler', 'nw', 'boilt'), (267.5, 239)),
            ('boiler sw', c('boiler', 'sw', 'boilt'), (302.5, 244)),
            ('foot nw', (ch[0] - s['footw'], ch[1] + s['footw'], s['foot']), (224.5, 251.2)),
            ('foot sw', (ch[0] - s['footw'], ch[1] - s['footw'], s['foot']), (240.8, 251.7), HELD),
        ],
        FC=[
            ('tower sw', c('tower', 'sw'), (618.8, 326.3)),
            ('tower se', c('tower', 'se'), (645.6, 328.1)),
            ('tower ne', c('tower', 'ne'), (652.5, 326.3)),
            ('box sw', c('box', 'sw'), (592.8, 348.8)),
            ('box se', c('box', 'se'), (611.9, 349.8)),
            ('box ne', c('box', 'ne'), (618.8, 348.1), HELD),
            ('cellar sw', c('cellar', 'sw'), (648.1, 343.1)),
            ('cellar se', c('cellar', 'se'), (715, 348.8)),
            ('high sw', c('high', 'sw'), (679.4, 315)),
            ('high se', c('high', 'se'), (740.6, 315.6)),
            ('high ne', c('high', 'ne'), (746.9, 315.6), HELD),
            ('chimney', ch, (676.3, 297), HELD),
            ('court', COURT_HOUSE, (741.5, 236)),
        ],
        W=[
            ('chimney', ch, (371.2, 101)),
            ('kiln nw', c('kiln', 'nw'), (545, 243)),
            ('kiln sw', c('kiln', 'sw'), (579.2, 247.3)),
            ('vent', m('vent'), (528.1, 172.5)),
            ('box ne', c('box', 'ne'), (580, 255)),
            ('box nw', c('box', 'nw'), (609.4, 251.9)),
            ('box sw', c('box', 'sw'), (622.5, 253.8)),
            ('tower nw', c('tower', 'nw'), (555.6, 206.9)),
            ('tower sw', c('tower', 'sw'), (571.9, 211.3)),
            ('tower ne', c('tower', 'ne'), (509.4, 214.8), HELD),
            ('engine nw', c('engine', 'nw'), (505.4, 276.9)),
            ('malt sw x', c('malt', 'sw'), (645.4, None)),
            ('malt nw', c('malt', 'nw'), (577.8, 283.1), HELD),
            ('high nw', c('high', 'nw'), (455, 192.3)),
            ('high ne', c('high', 'ne'), (387.7, 206.9)),
            ('high sw', c('high', 'sw'), (480, 196.9), HELD),
            ('boiler nw', c('boiler', 'nw', 'boilt'), (421, 312)),
            ('boiler sw', c('boiler', 'sw', 'boilt'), (472.3, 315.4)),
            ('foot nw', (ch[0] - s['footw'], ch[1] + s['footw'], s['foot']), (373, 323.8)),
            ('foot sw', (ch[0] - s['footw'], ch[1] - s['footw'], s['foot']), (394.2, 326), HELD),
        ],
    )


# Marks on the rail of the road, how far north they are.
ALONG = dict(r1=-60.0, r2=60.0, r3=150.0, m1=230.0, m2=60.0)
NAMES = [*K, *ALONG]
VIEWS = list(SIZE)


def see(cam, k, p):
    return through(axes(cam), cam[6], SIZE[k], np.array(p, float) - cam[:3], (0.5, cam[7]))


# The far shore: photograph, a pixel on it, how far off it is in metres, and how well it is read.
SHORE = (('EL', 600, 266, 3000, 5), ('EM', 500, 263.5, 2800, 3), ('FC', 80, 283, 3000, 5), ('FC', 400, 281, 3000, 5))
START = dict(
    EL=(92.5, -151.3, 47.1, 2.18, 0, 0, 950, 0.4),
    EM=(-12, -49.6, 19.6, 1.83, 0, 0, 1137, 0.4),
    EN=(10.3, 183.2, 1.1, -1.34, 0, 0, 1310, 0.7),
    FC=(110, -340, 43, 1.98, 0, 0, 1300, 0.42),
    W=(17.9, 97.9, 10, -0.907, 0, 0, 557, 0.55),
)


class Fit:
    def split(self, q):
        """Camera with the height of the middle of the plate for each photograph, and the sizes."""
        n = 8 * len(VIEWS)
        return {k: q[8 * i : 8 * i + 8] for i, k in enumerate(VIEWS)}, dict(zip(NAMES, q[n:]))

    def errors(self, q):
        """Mark by mark: the picture, the mark, whether it is held back, and how far it is off in pixels."""
        cams, s = self.split(q)
        for k, rows in marks(s).items():
            for (name, _, seen, *held), e in zip(rows, see(cams[k], k, [r[1] for r in rows])):
                yield k, name, bool(held), np.array([e[0] - seen[0], 0 if seen[1] is None else e[1] - seen[1]])

    def misses(self, q):
        cams, s = self.split(q)
        out = [v for k, _, held, e in self.errors(q) if not held for v in e / (1.5 if k == 'EN' else 1.2)]
        for k, u, v, far, sure in SHORE:
            p = cams[k]
            way = p[3] - np.arctan((u - SIZE[k][0] / 2) / p[6])
            out.append((see(p, k, [(p[0] + far * np.cos(way), p[1] + far * np.sin(way), -3)])[0][1] - v) / sure)
        # Level cameras, and in EN an eye 1.4 m above the planks.
        for k, p in cams.items():
            out += [(p[7] - MIDDLE[k][0]) / MIDDLE[k][1], p[4] / 0.03, p[5] / 0.02]
        return np.array(out + [(s[k] - a) / b for k, (a, b) in K.items()] + [(cams['EN'][2] - 1.4) / 0.5])

    def solve(self):
        guess = np.r_[np.ravel([START[k] for k in VIEWS]), [a for a, _ in K.values()], list(ALONG.values())]
        self.found = least_squares(self.misses, guess, x_scale='jac', loss='soft_l1', f_scale=2, max_nfev=300)
        self.cams, self.sizes = self.split(self.found.x)
        return self


PARTS = dict(
    tower='box on the kiln',
    box='box on the malt house',
    malt='malt house',
    cellar='fermenting cellars',
    high='high cellars',
    brew='brew house',
    engine='engine house',
    boiler='boiler house',
    foot='foot of the chimney',
    elev='elevator',
    shead='south head of the elevator',
    nhead='north head of the elevator',
    kiln='malt kiln',
    west='west room of the cottage',
    deck='deck of the cottage',
    vent='ventilator of the kiln',
    hat='ventilator of the kiln',
    court='Court House, tip of the dome',
)
SIDES = dict(sw='south-west', se='south-east', ne='north-east', nw='north-west')


def title(name):
    part, *rest = name.replace('kiln, south-west', 'tower sw').replace('hat left', 'vent').split()
    rest = [SIDES.get(w, w) for w in rest if w != 'x']
    return ', '.join([PARTS.get(part, part), ' '.join(rest)] if rest else [PARTS.get(part, part)])


def main(write):
    fit = Fit().solve()
    q, j = fit.found.x, fit.found.jac
    dev = np.sqrt(np.abs(np.diag(np.linalg.pinv(j.T @ j))))
    rows = list(fit.errors(q))
    for i, (k, p) in enumerate(fit.cams.items()):
        d = dev[8 * i : 8 * i + 8]
        print(
            k,
            'x y z',
            p[:3].round(2),
            '±',
            d[:3].round(2),
            'yaw tilt roll',
            p[3:6].round(4),
            'lens',
            round(float(np.degrees(2 * np.arctan(SIZE[k][0] / 2 / p[6]))), 1),
            'middle of the plate at',
            round(float(p[7]), 3),
        )
        size = lambda held: [(float(np.hypot(*e)), name) for c, name, h, e in rows if c == k and h == held]
        used, kept = size(False), size(True)
        print(
            f'   {len(used)} marks, middle {np.median([e for e, _ in used]):.1f} px, worst {max(used)[0]:.1f} px at {max(used)[1]}. Held back:',
            ', '.join(f'{name} {e:.1f}' for e, name in kept),
        )
    for i, (k, v) in enumerate(fit.sizes.items()):
        print(f'  {k:10}{v:8.2f} ± {dev[8*len(VIEWS)+i]:.2f}')
    new, places = [], marks(fit.sizes)
    for k in SOURCE:
        p = fit.cams[k]
        there = np.array([*in_walk(p[:3]), p[3] - np.radians(32.5), *p[4:7]])
        first = dict(EL=-2601, EM=-2701, EN=-2801, FC=-4301)[k]
        new.append(
            entry(
                k,
                there,
                {title(name): (in_walk(at), seen) for name, at, seen, *_ in places[k] if seen[1] is not None and name != 'vanish'},
                SIZE[k],
                SOURCE[k],
                first,
                centre=(0.5, float(p[7])),
                **WORDS[k],
            )
            | dict(size=list(SIZE[k]))
        )
        print(k, there[:3].round(2), new[-1]['rms'], 'px at 900 wide')
    if write:
        stored = later_photographs.stored()
        new = {q['letter']: q for q in new}
        later_photographs.write([new.get(p['letter'], p) for p in stored])
        later_photographs.recaption()


if __name__ == '__main__':
    main('--write' in sys.argv)
