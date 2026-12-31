"""DL and DM solved together, with Baist's atlas of 1908 for the houses, the bridge and the hotel beside it.

    python3 -m seattle.fits.fit_brooklyn_1908            both cameras and the bridge, and what was held back
    python3 -m seattle.fits.fit_brooklyn_1908 write      the same, and the entry of DM in the walk
    python3 -m seattle.fits.fit_brooklyn_1908 houses     the houses of DL, into the records of the north shore
    python3 -m seattle.fits.fit_brooklyn_1908 bridge     the bridge, its trusses and the hotel, into streets.json and the records
    python3 -m seattle.fits.fit_brooklyn_1908 yards      the fences, paths, poles and trees of DL, into data/later/ground/yards-brooklyn.json

It goes on from fit_brooklyn.py, which has the marks on the shores and the hills. The atlas is at
https://storage.googleapis.com/seatimemap/1908/{z}/{x}/{y}.png and is tied to the ground street by street: in
Brooklyn its avenues lean by 2.6 degrees against those of today, up to 10 m, and that was taken out with the
crossings of 38th to 43rd Street before a house was read off. Positions here are metres east and north of the
corner of the scene, E and N, since the streets of Brooklyn run by the compass.

The camera of DL in the walk is no longer the one solved here. The belfry was taken to stand 18 m too far to the north-east.
fit_denny_hall_uw.py has the right place, from the outline of the hall and its chimneys in the picture, and writes the entry. The
commands houses and yards read that. The bridge and DM are still those of this file.

Three houses of DL have a footprint of their shape, size and distance from each other in the atlas: the white farmhouse, the
Italianate house south of it and the large hipped house on Brooklyn Avenue. They move the camera
by 9 m, to where the hall stands on maps of today. Each of them left out in turn comes out within 8 pixels, but for the
hidden corner of the hipped house. No other house could be told with confidence.

The bridge has one line for both pictures. The atlas gives its direction and its north end, DL where its span stands, DM the rest.
The first solution of DM held the water under the span by two marks where bright streaks end. Those are taken here for the
ends of reflections: with them the deck stands 11 m over the lake, and DL has it 3 to 5 pixels lower. Without them both
pictures agree within 1.5 pixels and the deck stands 8.5 to 9 m over the lake. The marks are left out, not proved wrong.
The hill behind the bridge was tried as well and left out: as high as the walk has it, it misses DM by up to 27 pixels of 2000.
"""
import json
import re
import sys
from math import atan, cos, degrees, radians, sin

import numpy as np
import shapely
from scipy.optimize import least_squares

from seattle import later
from seattle.fits import fit_brooklyn as first
from seattle.fits.fit_brooklyn import FENCE, GUESS, LAKE, SIZE, bridge, relief, shores
from seattle.free_camera import entry, project, ray
from seattle.paths import DATA

TURN = radians(32.5)



WORDS = dict(
    DL=dict(title='Brooklyn and Portage Bay from Denny Hall', dated='about 1896', library='from Paul Dorpat',
            notes='The new university on its hill looks south-west over Brooklyn, now the University District, soon after Denny Hall was built. The Latona Bridge crosses the narrows about where the '
                  'Ship Canal Bridge is now. Lake Union and Queen Anne Hill lie behind it. The fence across the middle runs along Fifteenth Avenue. Three of the houses are also in Baist’s atlas of 1908 and hold the camera with the far shores. '
                  'The others were placed from this picture, so they fit by themselves. Those far from the camera are good to some 20 metres. The chimneys along the lower edge are those of the hall, and they tell how it stands.'),
    DM=dict(title='The Latona Bridge', dated='before July 1891', library='Ron Edge · from Paul Dorpat',
            notes='The bridge from Latona to the foot of Capitol Hill was dedicated on 1 July 1891. There is no wire for the electric cars on it yet. Ron Edge lent this print to Paul Dorpat. The large house is the hotel that an atlas of 1908 names, '
                  'and washing hangs beside it. The heights of the bridge and the size of the house were measured from this picture, so they fit by themselves. The camera stood above the present Northeast 40th Street, good to about 60 metres along its view.'),
)

BRIDGE_WHY = "A bridge of piles for wagons, later also for the electric cars, with one span of timber trusses over the deep water. It was nearly done in November 1890 and dedicated on 1 July 1891. Koch draws it in December 1890. Its direction and its north end are those of Baist’s atlas of 1908. The place of the span is measured in the view from Denny Hall of about 1896, the heights and the length of the span there and in the photograph that Ron Edge lent to Dorpat, which was taken before there was a wire on it. The south end, where it turns to the east in that photograph, is led up to the ground of the model."
HOTEL_WHY = 'Koch draws it beside the head of the bridge. The photograph that Ron Edge lent to Dorpat, from before July 1891, shows it from the north, and Baist’s atlas of 1908 draws a long house called Hotel on that line of sight, with a wing where the photograph has the sheds. The place is that of the atlas, the size and the heights are those of the photograph. Good to some 5 m.'
# What stands between the houses, by its foot in DL, and its top where it has one.
FENCE_LINE = 1683.5  # E of the fence on Fifteenth Avenue, and the pixels from where to where it can be followed
FENCE_ENDS = 395, 655
BOARDS = [((615, 323.5), 319), ((648.5, 327), 321)]
PATH = [(410, 381), (430, 395), (445, 405), (460, 414), (475, 422), (490, 437), (505, 455), (513, 477)]
BOARDWALK = [(18, 450), (45, 463), (75, 478), (120, 501), (165, 525), (225, 549)]
POLES = [((549, 316), 296), ((441, 343), 309), ((207, 305), 282), ((263, 305), 285), ((134, 293), 277)]
# The feet of the first four are hidden or below the edge of the picture, so their distance is a guess.
FIRS = [((334, 552), 172), ((685, 490), 185), ((18, 537), 262), ((806, 490), 290), ((447, 350), 257), ((227, 353), 252), ((186, 361), 277), ((151, 361), 281)]
SHORE_TREES = [((381, 262), 232, 7), ((426, 262), 232, 9), ((575, 261), 221, 14), ((550, 259), 241, 6), ((564, 259), 249, 5)]
STUMPS = [((206, 430), 419), ((190, 463), 455), ((233, 384), 377), ((237, 407), 399), ((615, 402), 394), ((502, 411), 404), ((505, 442), 437), ((563, 411), 405)]

# What else the picture tells of them, for the records. Where it tells nothing the old look stays.
LOOKS = dict(
    NS1230=dict(name='Large white house on Brooklyn Avenue', kind='dwelling', storeys=2, roof='hip', paint='white', model='brooklyn-hipped',
                about='The largest house in the view from Denny Hall: two storeys, white, under a hipped roof of light shingles, with a pair of windows above and a porch with an arch below. A low wing stands on its north side.'),
    NS1236=dict(name='White house, Brooklyn', roof='gable', ridge='in', paint='white', storeys=1.5, about='A white house with its gable to the east and a dark roof, half hidden behind a fir.'),
    NS1251=dict(name='Lean-to of the white house, Brooklyn', roof='lean', paint='grey', about='A low wing of grey boards under one light slope of roof, beside the white house.'),
    NS1255=dict(roof='gable', ridge='across', paint='weathered'),
    NS1244=dict(roof='gable', ridge='across', paint='white', storeys=1.5),
    NS1228=dict(storeys=1, roof='hip', paint='brown'),
    NS1233=dict(name='Cottage with a porch, Brooklyn', roof='hip', paint='cream', storeys=1, porch='wrap', about='A low cottage under a dark hipped roof, with a porch on white posts.'),
    NS1242=dict(storeys=1, roof='gable', ridge='in', paint='white'),
    NS1241=dict(name='White house with a flat roof, Brooklyn', kind='dwelling', storeys=1, roof='flat', paint='white'),
    NS1232=dict(storeys=1.5, roof='gable', ridge='in', paint='white', porch='full', about='A white gable to the east with two windows above and a dark porch below, under a dark roof.'),
    NS1222=dict(storeys=1, roof='hip', paint='brown'),
    NS1217=dict(roof='gable', ridge='across', paint='tan', about='Long and low under a big dark roof, with dark doors in the front. A barn or a shop.'),
    NS1240=dict(storeys=1, roof='flat', paint='white', about='One of three white cabins in a row.'),
    NS1248=dict(name='Cabin, Brooklyn', storeys=1, roof='flat', paint='white', about='One of three white cabins in a row.'),
    NS1246=dict(name='Cabin, Brooklyn', storeys=1, roof='gable', ridge='across', paint='white', about='One of three white cabins in a row.'),
    NS1243=dict(name='Dark barn, Brooklyn', kind='barn', storeys=1, roof='gable', ridge='across', paint='slate', about='Dark boards under a dark roof whose ends slope back.'),
    NS1219=dict(storeys=2, roof='gable', ridge='across', paint='white', about='Two storeys over the shore, white to the east with two dark windows, its gable to the north in shade.'),
    NS1229=dict(storeys=2, roof='gable', ridge='across', paint='white'),
    NS1218=dict(name='White house by the blank wall, Brooklyn', storeys=1.5, roof='gable', ridge='across', paint='white', about='White, with a grey roof, against the blank wall of a taller building.'),
    VX0200=dict(name='Building with a blank wall, Brooklyn', kind='warehouse', storeys=2, roof='flat', paint='white', party=['front'], about='A tall white wall without a window, over the shore. What it was is not known.'),
    VX0201=dict(name='Dwelling, Brooklyn', kind='dwelling', storeys=1, roof='flat', paint='white'),
    NS1238=dict(storeys=1.5, roof='flat', paint='white'),
    NS1231=dict(storeys=1, roof='gable', ridge='across', paint='white'),
    NS1235=dict(name='Cottage with three windows, Brooklyn', storeys=1, roof='gable', ridge='across', paint='white', model='brooklyn-cottage', about='A white cottage with three tall windows in a row under a dark roof.'),
    NS1237=dict(name='White house with a flat roof, Brooklyn', storeys=2, roof='flat', paint='white', about='Two storeys, square and white, with a flat roof.'),
    NS1239=dict(kind='shed', storeys=1, roof='flat', paint='white'),
    NS1226=dict(name='House with a tall gable, Brooklyn', storeys=1.5, roof='gable', ridge='in', paint='cream', model='brooklyn-gabled',
                about='A narrow gable to the east with one tall window under its point, a wing on each side of it.'),
    NS1234=dict(storeys=1, roof='gable', ridge='across', paint='white'),
    NS1253=dict(roof='gable', paint='white'), NS1254=dict(roof='gable', ridge='across', paint='white'),
    NS1223=dict(storeys=1, roof='gable', ridge='in', paint='white'),
    NS1221=dict(name='Store with a flat top, Brooklyn', storeys=2, roof='flat', paint='cream', model='brooklyn-store',
                about='A deep building of two storeys with a flat top. Two windows above a porch or an awning in front, two more high in the north side.'),
    NS1220=dict(name='Store with an awning, Brooklyn', storeys=2, roof='flat', paint='brown', model='brooklyn-store', about='Two storeys with a flat top, a white front with a window above an awning. Its long north side is dark.'),
    NS1224=dict(name='White cottage by the stores, Brooklyn', storeys=1, roof='gable', ridge='in', paint='white', porch='full', about='A white gable to the east with a porch or a wide door, and a light roof.'),
    NS1227=dict(storeys=1.5, roof='gable', ridge='in', paint='white'),
    NS1012=dict(storeys=1, roof='hip', paint='white'),
    NS1250=dict(storeys=1, roof='gable', ridge='in', paint='white'), NS1252=dict(storeys=1, roof='gable', ridge='in', paint='white'),
    NS1245=dict(storeys=1, roof='gable', ridge='in', paint='white'), NS1247=dict(roof='gable', ridge='in', paint='weathered'), NS1249=dict(roof='gable', ridge='across', paint='white'),
)


def compass(x, y):
    return np.asarray(x)*cos(TURN)-np.asarray(y)*sin(TURN), np.asarray(x)*sin(TURN)+np.asarray(y)*cos(TURN)


def scene(e, n):
    return np.asarray(e)*cos(TURN)+np.asarray(n)*sin(TURN), np.asarray(n)*cos(TURN)-np.asarray(e)*sin(TURN)


# Crossings of the streets of today, E and N, and how far the atlas has them to the east and north. The footprints
# below were read off the atlas after it was shifted by these, smoothly between them.
CROSSINGS = [(1414, 5442, 0.2, 4.1), (1501, 5442, 0.1, 4.1), (1588, 5442, -0.1, 4.1), (1675, 5442, 1.5, 4.1), (1414, 5282, -5.7, 1.8),
             (1501, 5282, -4.2, 1.8), (1588, 5282, -3.3, 1.8), (1675, 5282, -3.6, 1.8), (1414, 5607, 5.9, -2.4), (1501, 5607, 5.7, -2.4),
             (1588, 5607, 7.6, -2.4), (1675, 5607, 7.4, -2.4), (1414, 5769, 10.2, -0.4), (1501, 5769, 8.9, -0.4), (1588, 5769, 10.1, -0.4),
             (1675, 5769, 9.2, -0.4), (1327, 5442, 0.6, 4.5), (1240, 5442, 0.5, 4.5), (1327, 5282, -4.4, 2.5), (1240, 5282, -6.7, 2.5),
             (1414, 5080, -8.7, 0.5), (1327, 5080, -9.9, 0.5), (1240, 5080, -9.3, 0.5), (1501, 5081, -10.1, 0.5), (1588, 5081, -9.3, 0.5),
             (1675, 5073, -8.8, 0.5)]
# Footprints of the atlas: west, south, east, north. Then their corners in DL.
ATLAS = dict(farmhouse=(1603.0, 5410.0, 1616.2, 5418.8), italianate=(1601.0, 5386.8, 1616.5, 5395.8), hipped=(1471.0, 5408.0, 1486.8, 5418.2))
CORNERS = [('farmhouse', 'ne', (574.5, 326.7)), ('farmhouse', 'nw', (601, 323)), ('farmhouse', 'se', (546, 322)),
           ('italianate', 'ne', (490, 324)), ('italianate', 'se', (463, 319)), ('hipped', 'se', (784, 298)), ('hipped', 'nw', (828, 302))]
# Denny Hall in E and N, as it was taken for the first solution. The outline of today has it at 1914, 5611.
ATLAS_SOURCE = 'https://storage.googleapis.com/seatimemap/1908/19/84012/182995.png'
BELFRY = (1928, 5622)
# The bridge in the atlas: its line over the water by the two sheets, 54 and 57 degrees, and its north end.
LINE, NORTH = (57, 2), (3514, 3862)
SOUTH = (3391.6, 3668)
# Its trusses in DL: the deck at both ends of the span, the water below them, and the last of the land at the south shore.
SPAN = [((607.5, 220), (1.5, 1)), ((652.5, 221.5), (1.5, 1)), ((608, 231.5), (1.5, 2)), ((652, 232), (1.5, 2)), ((557, 219), (3, 3))]
# The hotel in DM, and its corners in the atlas. Its east end is drawn too far out by the measure of DM, so it counts less.
HOTEL = [((1549, 757.5), (3413, 3919), (12, 12)), ((1214, 735), (3438, 3906), (40, 12)), ((1601, 746), (3410, 3914.5), (12, 12))]

# The houses: left, near and right corner, the foot, eave and ridge, in pixels of DL. The near corner is the north-east one,
# the east side is to the left of it. '?' where the two sides cannot be told apart: such a house is taken to be square. '-' for a flat
# roof. An eighth number is a depth in metres that the picture hides and that is guessed.
HOUSES = '''
NS1215 566.5 581.5 600 325 307.7 297.7
NS1230 784 820 828 301 281 270 8
NS1216 463 490 509 324 303 -
NS1236 386 405 412 331 309 300 8
NS1251 409 434 439 331 318 307 4.5
NS1255 445 ? 463 341 336 332
NS1244 426 ? 439 281 270 261
NS1228 404 ? 428 284 279 270
NS1233 467 489 496 289 281 274
NS1242 490 ? 500 274 268 262
NS1241 501 ? 518 277 267 -
NS1232 524 537 549 290 279 268
NS1222 550 ? 579 281 275 265
NS1217 533 572 584 295 288 273
NS1240 606 ? 621 274 267 -
NS1248 622 ? 632 275 268 -
NS1246 638 ? 649 277 271 268
NS1243 630 ? 651 298 289 280
NS1219 636 652 661 256 244 236
NS1229 702 711 718 253 240 229
NS1218 735 750 758 255 243 235
VX0200 717 734 736 254 237 - 8
NS1238 767 ? 775 255 244 -
NS1231 813 831 834 253 248 242
NS1235 795 814 817 259 252 245.5 6
NS1237 744 757 761 280 267 -
NS1239 762 774 784 284 275 -
NS1226 748 760 766 302 292 282
NS1234 715 ? 741 304 295 291
NS1253 831 ? 841 314 306 303
NS1254 722 ? 738 340 327 321
NS1223 5 27 47 309 300 294
NS1221 62 72 91 281 265 -
NS1220 126 137 158 281 266 -
NS1224 157 169 186 283 276 270
NS1227 186 196 211 278 269 262
NS1012 260 266 279 261 256 250
NS1250 270 ? 281 292 284 280
NS1252 282 291 296 292 287 281
NS1245 131 137 150 316 304 295
NS1247 73 83 91 317 308 298
NS1249 98 ? 114 304 297 292
VX0201 836 ? 848 259 249 -
'''


EDGES = dict(far=(first.FAR, 'far shore of Portage Bay'), west=(first.WEST_SHORE, 'far shore of Lake Union'), latona=(first.LATONA, 'shore west of Latona'))


def held():
    """The skyline and the point that DL is held by, from the first solution, and the corners of the three houses on the ground."""
    far = {name: (np.array(at), pixel) for name, (at, pixel) in first.belfry()[1].items() if name.startswith(('skyline', 'point'))}
    land, corners = relief(), {}
    for name, corner, pixel in CORNERS:
        west, south, east, north = ATLAS[name]
        x, y = scene(east if corner[1] == 'e' else west, north if corner[0] == 'n' else south)
        corners[f'{name}, {dict(ne="north-east", nw="north-west", se="south-east")[corner]} corner'] = (np.array([x, y, float(land(x, y))]), pixel)
    return far, corners


# How much higher than the ground of the walk the picture has the feet of the three houses of the atlas, and how far off that ends.
# The far shore of the bay has none of it.
HIGHER, AT, ENDS = 2.4, 450, 950


def placed():
    """The camera of DL as the walk has it. Its lens did not point at the middle of the picture, and SIZE is set for that."""
    e = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == 'DL')
    right, up, ahead = np.array(e['axes'])
    yaw, tilt = np.arctan2(ahead[1], ahead[0]), np.arcsin(ahead[2])
    level = np.array([np.sin(yaw), -np.cos(yaw), 0])
    roll = np.arctan2(right@np.cross(level, ahead), right@level)
    SIZE['DL'] = tuple(2*np.array(e['centre'])*e['size'])
    return np.array([*e['cam'], yaw, tilt, roll, e['size'][0]/2/np.tan(radians(e['fov'])/2)])


def seen_ground(p):
    """The ground of the walk, raised near the camera until the three houses of the atlas stand on it."""
    land = relief()
    return lambda x, y: land(x, y)+HIGHER*np.clip((ENDS-np.hypot(x-p[0], y-p[1]))/(ENDS-AT), 0, 1)


def solve():
    far, corners = held()
    land, start = relief(), first.belfry()[0]
    at, pixel = (np.array([v[k] for v in far.values()], float) for k in (0, 1))
    line, pick = shores()
    foot, corner = (np.array([v[k] for v in corners.values()], float) for k in (0, 1))
    belfry = np.array(scene(*BELFRY))
    hotel, hotel_seen, hotel_good = (np.array([h[k] for h in HOTEL], float) for k in (1, 0, 2))
    guess = {k: v for k, v in GUESS.items() if k not in ('south', 'north', 'near')} | dict(at_south=(9.5, 1.5), at_north=(9.5, 1.5), truss=(6, 2))

    def parts(q):
        """The cameras, the shore and the north end of the bridge on its line, its other measures, the ground of the hotel, how far it runs on over the land."""
        shore, north, made, back = q[14:16], q[16:18], dict(zip(GUESS, q[18:27])), q[28]
        along = (north-shore)/np.hypot(*(north-shore))
        return q[:7], q[7:14], shore-along*back, north, along, made, q[27], back

    def of_bridge(south, along, made):
        first.SOUTH, first.ALONG, first.WEST = south, along, np.array([-along[1], along[0]])
        return {k: v for k, v in bridge(made).items() if not k.startswith('water')}

    def span(south, along, s, back):
        east = -np.array([-along[1], along[0]])*s['half']
        point = lambda t, side, high: [*(south+along*t+side), LAKE+high]
        return np.array([point(s['south'], east, s['at_south']), point(s['north'], east, s['at_north']), point(s['south'], east, 0), point(s['north'], east, 0), point(back, 0*east, 8.5)])

    def misses(q):
        p, d, south, north, along, s, ground, back = parts(q)
        long = np.hypot(*(north-south))
        shore = [np.nan_to_num(first.crossing(p, line, pick[k], [u for u, _ in seen])[1]-[v for _, v in seen], nan=60)/2 for k, (seen, _) in EDGES.items()]
        sky = project(p, at, SIZE['DL'])
        out = [*shore, (np.interp(pixel[:-1, 0], *sky[:-1].T)-pixel[:-1, 1])/3, (sky[-1]-pixel[-1])/12, (project(p, foot, SIZE['DL'])-corner)/[5, 3],
               (project(p, span(south, along, s, back), SIZE['DL'])-[a for a, _ in SPAN])/[b for _, b in SPAN]]
        out += [(project(d, a, SIZE['DM'])[0]-b)/good for a, b, good in of_bridge(south, along, s).values()]
        out += [(project(d, np.c_[hotel, np.full(3, LAKE+ground)], SIZE['DM'])-hotel_seen)/hotel_good]
        return np.r_[np.clip(np.concatenate([np.ravel(o) for o in out]), -1e3, 1e3), [(s[k]-a)/b/3 for k, (a, b) in guess.items()],
                     (q[14:16]-SOUTH)/[20, 30], (q[16:18]-NORTH)/8, (degrees(np.arctan2(along[1], along[0]))-LINE[0])/LINE[1],
                     (p[:2]-belfry)/3, (p[2]-30)/8, p[5]/.02, d[5]/.02, (d[2]-land(d[0], d[1])-2.5)/2, (ground-3)/1.5, (s['near']-long)/12, (back-40)/40, np.log(max(d[6], 1)/2800)/.25]

    kept = first.SOUTH, first.ALONG, first.WEST
    best = None
    for x, y in ((3490, 4050), (3460, 4080), (3440, 4020)):
        q = np.r_[start, x, y, -33, np.arctan2(3776-y, 3440-x), -.05, 0, 3000, SOUTH, NORTH, 6, 6, 90, 125, 11, 11, 6, 9, 230, 3, 40]
        t = least_squares(misses, q, x_scale=np.r_[1, 1, 1, .01, .01, .01, 20, 5, 5, 1, .02, .02, .01, 50, 2, 2, 2, 2, np.ones(10), 3], loss='soft_l1', max_nfev=300)
        best = t if best is None or t.cost < best.cost else best
    p, d, south, north, along, s, ground, back = parts(best.x)
    sd = np.sqrt(np.diag(np.linalg.pinv(best.jac.T@best.jac)))
    made = {k: v[:2] for k, v in of_bridge(south, along, s).items()}
    first.SOUTH, first.ALONG, first.WEST = kept
    points = span(south, along, s, back)
    words = 'south end of the span', 'north end of the span', 'water below its south end', 'water below its north end', 'end of the land at the bridge'
    edge = {f'{words} {i+1}': (at, q) for k, (picks, words) in EDGES.items() for i, (at, q) in enumerate(zip(first.crossing(p, line, pick[k], [u for u, _ in picks])[0], picks))}
    sky = project(p, at, SIZE['DL'])[:-1, 0]
    ridge = {name: (np.array([np.interp(q[0], sky, v) for v in at[:-1].T]), q) for name, (_, q) in list(far.items())[:-1]}
    seen = edge | ridge | dict(list(far.items())[-1:]) | corners | {w: (a, b) for w, a, (b, _) in zip(words, points, SPAN)}
    at_hotel = {f'hotel, {w} corner': ([*a, LAKE+ground], b) for w, (b, a, _) in zip(('north-west', 'north-east', 'south-west'), HOTEL)}
    return p, d, seen, made, at_hotel, dict(foot=south, head=north, along=along, back=back, ground=ground, **s), sd


def report(p, d, seen, made, at_hotel, b, sd):
    print('DL camera', p[:3].round(1), '±', sd[:3].round(1), 'field', round(degrees(2*atan(425/p[6])), 1), 'E and N', np.round(compass(*p[:2]), 1))
    print('DM camera', d[:3].round(1), '±', sd[7:10].round(1), 'field', round(degrees(2*atan(1000/d[6])), 1))
    print('bridge', {k: np.round(v, 2).tolist() for k, v in b.items()}, 'long', round(float(np.hypot(*(b['head']-b['foot']))), 1), 'direction', round(degrees(np.arctan2(*b['along'][::-1])), 1))
    for name, (at, pixel) in (seen | at_hotel | made).items():
        letter = 'DM' if name in made or name in at_hotel else 'DL'
        print(f'  {letter} {name}:', (project(p if letter == 'DL' else d, at, SIZE[letter])[0]-pixel).round(1).tolist())
    fence = project(p, np.array(list(FENCE.values())), SIZE['DL'])
    print('held back: the fence on Fifteenth Avenue is off by', [round(float(np.interp(u, *fence.T)-v), 1) for u, v in FENCE], 'px')
    ground = d.copy()
    old, first.FLAT = first.FLAT, b['ground']
    print('hotel by DM alone', {k: np.round(v, 1).tolist() for k, v in first.hotel(ground).items()})
    first.FLAT = old


def houses(p):
    """Each house with its near corner on the ground of the walk, moved along its line of sight where that is in a street or on the water."""
    land, (line, _) = seen_ground(p), shores()
    water = shapely.Polygon(line[:, :2])
    lay = lambda name: json.loads((DATA/f'later/ground/{name}.json').read_text())
    ways = [shapely.LineString(np.array(r['line'])[:, :2]).buffer(r.get('width', 5)/2+1) for name in ('streets', 'railways') for r in lay(name)
            if r.get('line') and any(3500 < x < 4700 and 3200 < y < 4300 for x, y, *_ in r['line'])]
    taken, away, shifts = shapely.union_all([*ways, water.buffer(3)]), np.arange(200, 1300, .5), {}
    eye, height = np.array(compass(*p[:2])), p[2]

    def way(u, v=274.5):
        r = ray(p, (u, v), SIZE['DL'])
        r = r/np.hypot(*r[:2])
        return np.array([*compass(*r[:2]), r[2]])

    def shape(name, pixels, n):
        left, near, right, foot, eave, ridge, *deep = pixels
        if near is None:
            # A square whose two sides fill the width.
            near = min(np.arange(left+1, right, .5), key=lambda u: abs(np.subtract(*shape(name, [left, u, right, foot, eave, ridge], n)[1:3])))
        a, b, c = way(near, foot), way(left), way(right)
        corner = eye+a[:2]*away[n]
        # To the left the wall runs south, to the right it runs west.
        south = corner[1]-(eye[1]+b[1]*(corner[0]-eye[0])/b[0])
        west = corner[0]-(eye[0]+c[0]*(corner[1]-eye[1])/c[1])
        west = deep[0] if deep else west
        rise = lambda v, u, far: (way(u, v)[2]-way(u, foot)[2])*far
        wall = rise(eave, near, away[n])
        top = ridge and rise(ridge, near, away[n])-wall
        return corner, south, west, wall, top

    found = {}
    index = {r['id']: r for r in later.read('north-shore')}
    for text in HOUSES.strip().splitlines():
        name, *pixels = text.split()
        pixels = [None if v in '-?' else float(v) for v in pixels]
        a = way(pixels[1] or (pixels[0]+pixels[2])/2, pixels[3])
        x, y = scene(*(eye[:, None]+a[:2, None]*away))
        gap = height+a[2]*away-land(x, y)
        dry = ~shapely.contains_xy(water, x, y)
        # Where it meets the ground, or comes nearest to it before the water.
        k = int((gap < 0).argmax()) if (gap[dry] < 0).any() else int(np.where(dry, gap, 99).argmin())
        tied = {'NS1215': 'farmhouse', 'NS1216': 'italianate', 'NS1230': 'hipped'}.get(name)
        order = [int(np.abs(away-np.hypot(*(np.array(ATLAS[tied][2:])-eye))).argmin())] if tied else sorted(range(len(away)), key=lambda n: abs(n-k))
        for n in order:
            corner, south, west, wall, top = shape(name, pixels, n)
            if tied:
                # The corner of the farmhouse in the atlas is that of the low wing, which stands 3 m out from the main block.
                corner = np.array(ATLAS[tied][2:])-[3 if tied == 'farmhouse' else 0, 0]
                south = min(south, ATLAS[tied][3]-ATLAS[tied][1])
            box = shapely.box(corner[0]-west, corner[1]-south, *corner)
            on_ground = shapely.transform(box, lambda q: np.stack(scene(*q.T), 1))
            if tied or not on_ground.intersects(taken):
                break
        taken = taken.union(on_ground.buffer(.5))
        shifts[name] = round(float(away[n]-away[k]), 1)
        middle = scene(corner[0]-west/2, corner[1]-south/2)
        found[name] = dict(at=[round(float(v), 1) for v in middle], size=[round(float(south), 1), round(float(west), 1)], wall=round(float(wall), 1), rise=top and round(float(top), 1), far=float(away[n]), gap=round(float(gap[n]), 1))
        print(name, found[name] | dict(far=round(away[n])), 'moved', shifts[name], '' if name in index else 'new')
    return found


def save(found):
    rows = later.read('north-shore')
    index = {r['id']: r for r in rows}
    dates = {k: v for k, v in index['NS1217'].items() if k in ('built', 'gone', 'sources')}
    for name, h in found.items():
        if name == 'VX0200':  # set by hand, since its line of sight meets the ground in the water
            continue
        r, tied, near = index.get(name), name in ('NS1215', 'NS1216', 'NS1230'), h['far'] < 450
        if r is None:
            r = index[name] = dict(id=name) | dates | dict(start=1891.9, read=1, guessed='When it was built, how deep it is and the sides away from the camera')
            rows.append(r)
        look = LOOKS.get(name, {})
        if look:
            for k in ('ridge', 'porch', 'wings', 'model', 'about', 'party'):
                r.pop(k, None)
        r.update(look)
        r.pop('rise', None)
        r.update(at=h['at'], size=[max(v, 2.2) for v in h['size']], turn=57.5, wall=h['wall'], **({'rise': h['rise']} if h['rise'] else {}))
        r['evidence'] = dict(place='map' if tied else 'photograph', size='photograph', shape='photograph')
        good = 4 if tied else 10 if near else 15 if h['far'] < 650 else 20
        why = f"Measured in the view from the belfry of Denny Hall of about 1896, {round(h['far'], -1):.0f} m from the camera."
        why += ' It stands where Baist’s atlas of 1908 draws a house of this shape, which the picture shows on the same line.' if tied else ' The foot of its north-east corner was set on the ground along the line of sight.'
        r['why'] = why+f' Good to some {good} m.'+(' Koch draws a small house on this shore, and they are taken for the same.' if name == 'NS1012' else ' The first houses of Brooklyn went up in 1891, and few were built after the panic of 1893.')
        if tied and ATLAS_SOURCE not in r['sources']:
            r['sources'] = [*r['sources'], ATLAS_SOURCE]
    later.save('north-shore', rows)


def yards(p):
    land = seen_ground(p)
    water = shapely.Polygon(shores()[0][:, :2])
    away = np.arange(60, 1100, .5)

    def foot(pixel):
        """The ground under a pixel and how far it is, on dry land."""
        r = ray(p, pixel, SIZE['DL'])
        r = r/np.hypot(*r[:2])
        at = p[:3]+away[:, None]*r
        gap = np.where(shapely.contains_xy(water, *at[:, :2].T), 99, at[:, 2]-land(*at[:, :2].T))
        k = int((gap < 0).argmax()) if (gap < 0).any() else int(gap.argmin())
        return at[k, :2].round(1).tolist(), float(away[k])

    def tall(pixel, top):
        at, far = foot(pixel)
        return at, round(float((ray(p, (pixel[0], top), SIZE['DL'])[2]/np.hypot(*ray(p, (pixel[0], top), SIZE['DL'])[:2])-ray(p, pixel, SIZE['DL'])[2]/np.hypot(*ray(p, pixel, SIZE['DL'])[:2]))*far), 1)

    eye = np.array(compass(*p[:2]))
    ends = []
    for u in FENCE_ENDS:
        r = np.array(compass(*ray(p, (u, 350), SIZE['DL'])[:2]))
        ends.append(np.round(scene(FENCE_LINE, eye[1]+r[1]*(FENCE_LINE-eye[0])/r[0]), 1).tolist())
    grown = lambda rows: [[*tall(a, b)[0], tall(a, b)[1]] for a, b in rows]
    old, seen = dict(built=[1859, 1890.95], gone=[1896.3, None]), dict(built=[1893.5, 1896.7], start=1895.7, gone=[1896.3, None])
    # Science Hall was built across the walks and the stumps.
    built_over = dict(gone=[1896.3, 1902.5], end=1901.5)
    note = dict(sources=[first.ARTICLE])
    boards = [foot(a) for a, _ in BOARDS]
    made = [
        dict(id='F-brooklyn-fifteenth', kind='fence', line=ends, style='rails') | seen | dict(why='A fence of two rails runs along the east side of Fifteenth Avenue in the view from Denny Hall of about 1896. Its line was not used for the camera, and the ground there falls within 4 pixels of it.', guessed='That it was put up for the campus in 1895, and its ends') | note,
        dict(id='F-brooklyn-boards', kind='fence', line=[a for a, _ in boards], style='low boards') | seen | dict(start=1893.0, built=[1890.95, 1896.7], why='A pale fence of boards north of the white farmhouse in the view from Denny Hall of about 1896.', guessed='When it was built') | note,
        dict(id='R-brooklyn-campus-path', kind='street', name='Path to the campus', line=[foot(a)[0] for a in PATH], width=1.8, surface='path', walks=[0, 0]) | seen | built_over | dict(why='A trodden path comes up the hill from Fifteenth Avenue to Denny Hall in the view from its belfry of about 1896. The hall opened in September 1895.', guessed='When it was trodden') | note,
        dict(id='R-brooklyn-campus-walk', kind='street', name='Boardwalk to the campus', line=[foot(a)[0] for a in BOARDWALK], width=1.8, surface='plank', walks=[0, 0]) | seen | built_over | dict(why='A walk of planks comes up the hill from the south-west to Denny Hall in the view from its belfry of about 1896.', guessed='When it was laid') | note,
        dict(id='G-brooklyn-campus-firs', kind='plants', sort='fir', at=grown(FIRS)) | old | dict(why='Young firs on the slope below Denny Hall and at Fifteenth Avenue, in the view from its belfry of about 1896.', guessed='How far away the four nearest are, since their feet are hidden') | note,
        dict(id='G-brooklyn-shore-trees', kind='plants', sort='tree', at=[[*tall(a, b)[0], tall(a, b)[1], round(float(w*foot(a)[1]/p[6]), 1)] for a, b, w in SHORE_TREES]) | old | dict(why='Slender trees at the shore of Portage Bay, in the view from the belfry of Denny Hall of about 1896.', guessed='The kind of tree') | note,
        dict(id='G-brooklyn-campus-stumps', kind='plants', sort='stump', at=grown(STUMPS)) | dict(built=[1888.27, 1896.3], start=1890.9) | built_over | dict(why='Stumps on the cleared slope below Denny Hall, in the view from its belfry of about 1896. Only those that can be told from the brush are here.') | note,
    ]
    stood = [tall(a, b) for a, b in POLES]
    made.append(dict(id='VX0204', kind='pole line', name='Poles in Brooklyn', line=[at for at, _ in stood], high=[high for _, high in stood], arms=0) | dict(built=[1890.95, 1896.7], start=1892.0, gone=[1896.3, None]) | dict(why='Five poles stand among the houses in the view from the belfry of Denny Hall of about 1896. Place and height were measured there, each by itself.', guessed='When they were put up. No wire or arm can be made out, so they have none') | note)
    path = DATA/'later/ground/yards-brooklyn.json'
    rows = [line.rstrip(',') for line in path.read_text().strip().splitlines()[1:-1]]
    rows = [r for r in rows if json.loads(r)['id'] not in {m['id'] for m in made}]+[json.dumps(m, ensure_ascii=False) for m in made]
    path.write_text('[\n'+',\n'.join(rows)+'\n]\n')
    for m in made:
        print(m['id'], m.get('at') or m['line'])


def cameras(solved):
    p, d, seen, made, *_ = solved
    rows = dict(DM=entry('DM', d, made, size=SIZE['DM'], source=first.ARTICLE, first=-1201, **WORDS['DM']))
    path = DATA/'later/photographs.json'
    photos = json.loads(path.read_text())['photos']
    for i, r in enumerate(photos):
        if r['letter'] in rows:
            photos[i] = rows[r['letter']] | dict(size=list(SIZE[r['letter']]))
            print(r['letter'], 'error at 900 wide', rows[r['letter']]['rms'])
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(r, ensure_ascii=False) for r in photos)+'\n]}\n')


def lay_bridge(b):
    """The three pieces of the bridge, its trusses and the hotel."""
    at = lambda t, east=0: (b['foot']+b['along']*t+np.array([b['along'][1], -b['along'][0]])*east).round(1).tolist()
    level = lambda high: round(float(LAKE+high), 2)
    south, north, low, high = b['south'], b['north'], b['at_south'], b['at_north']
    long = float(np.hypot(*(b['head']-b['foot'])))
    # The south end is led up to the ground of the model, and the north end down to the shore and on to the street of Latona.
    lines = {
        'R-latona-bridge-1': ([[3344, 3516], [3350, 3560], [3356, 3603], at(0), at(south/2), at(south)], [-38.4, -39.3, -40.8, level(b['hill']), level((b['hill']+low)/2), level(low)]),
        'R-latona-bridge-2': ([at(south), at(north)], [level(low), level(high)]),
        'R-latona-bridge-3': ([at(north), *[at(north+(long-north)*k) for k in (.33, .66)], at(long), [3548, 3893], [3563, 3926], [3575.8, 3955.7]],
                              [level(high), *[level(high+(b['shore']-high)*k) for k in (.33, .66)], level(b['shore']), -45.8, -45.1, -44.35]),
    }
    path = DATA/'later/ground/streets.json'
    rows = path.read_text().split('\n')
    for i, text in enumerate(rows):
        for name, (line, levels) in lines.items():
            if f'"id": "{name}"' in text:
                r = json.loads(text.rstrip(','))
                r |= dict(line=line, level=levels, width=round(float(2*b['half'])-.6, 1), why=BRIDGE_WHY)
                r['sources'] = [*r['sources'], *{ATLAS_SOURCE}-set(r['sources'])]
                rows[i] = json.dumps(r, ensure_ascii=False)+(',' if text.endswith(',') else '')
    path.write_text('\n'.join(rows))
    turn = round(90-degrees(np.arctan2(b['along'][1], b['along'][0])), 1)
    records = later.read('north-shore')
    for r in records:
        if r['id'] == 'NS1211':
            r |= dict(at=at((south+north)/2, float(b['half'])), size=[1.2, round(float(north-south), 1)], turn=round((360-turn) % 360, 1), floor=level((low+high)/2),
                      about='Two trusses of timber, one on each side of the deck, over the deep water of the narrows. Five panels, inclined ends, iron rods and beams across the top.',
                      why='The span stands in the photograph lent by Ron Edge, from before July 1891, and in the view from Denny Hall. Both cameras were solved with one line of the bridge, whose direction and north end are those of Baist’s atlas of 1908. Good to some 8 m along the bridge.')
        if r['id'] == 'NS1002':
            r |= dict(at=[3423.0, 3909.4], size=[25, 8.5], turn=330, tall=1.27, evidence=r['evidence'] | dict(place='map'), guessed='The south and east sides, and that it was a hotel from the start',
                      why=HOTEL_WHY)
        if r['id'] in ('NS1211', 'NS1002'):
            r['sources'] = [*r['sources'], *{ATLAS_SOURCE}-set(r['sources'])]
    later.save('north-shore', records)


def main():
    if sys.argv[1:] == ['houses']:
        return save(houses(placed()))
    if sys.argv[1:] == ['yards']:
        return yards(placed())
    solved = solve()
    report(*solved)
    if sys.argv[1:] == ['bridge']:
        lay_bridge(solved[5])
    if sys.argv[1:] == ['write']:
        cameras(solved)


if __name__ == '__main__':
    main()
