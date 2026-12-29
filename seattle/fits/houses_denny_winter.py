"""Houses between Third and Sixth, Union and Stewart, as CN and CB show them.

    python3 -m seattle.fits.houses_denny_winter

Each house stands on its plan on the Sanborn map of 1888 or 1884. The cameras of
fit_denny_winter.py turn a place in a picture into a place on a wall of that plan, so the marks
below are pixels of the scans, 1032 wide for CN and 1000 wide for CB. The program writes
the records from VG0015 on in data/later/records/landmarks-denny-winter.json and the table of
their shapes, src/later/landmarks/denny-winter-table.js.

Some houses in CN belong to other parts of docs/briefs/model-quality.md. They are measured here
too, and `--offers` prints the record and the table entry for whoever works on them.
"""
import json
import sys
from functools import lru_cache
from pathlib import Path

from seattle.tools.photo_desk import Desk

ROOT = Path(__file__).resolve().parents[2]
RECORDS, TABLE = ROOT/'data/later/records/landmarks-denny-winter.json', ROOT/'src/later/landmarks/denny-winter-table.js'
DOC = 'docs/research/denny-winter.md'
desk = lru_cache(None)(Desk)


def on(letter, u, v, **plane):
    """The place in the scene where a pixel meets a wall, x=… or y=…, or a level, z=…"""
    return desk(letter).at(u, v, **plane)


def up(letter, x, y, v):
    """The height over a place that is seen in the row v."""
    a, b = desk(letter).px([[x, y, -20], [x, y, -10]])[:, 1]
    return round(float(-20+10*(v-a)/(b-a)), 2)


def north(letter, y, *marks):
    """Windows in a wall to the north: column of the middle, rows of head and sill, width in metres."""
    out = []
    for u, head, sill, wide in marks:
        x, _, top = on(letter, u, head, y=y)
        out.append([y, round(float(x), 2), round(float(on(letter, u, sill, y=y)[2]), 2), round(float(top), 2), wide])
    return out


def west(letter, x, *marks):
    out = []
    for u, head, sill, wide in marks:
        _, y, top = on(letter, u, head, x=x)
        out.append([x, round(float(y), 2), round(float(on(letter, u, sill, x=x)[2]), 2), round(float(top), 2), wide])
    return out


HOUSES, OFFERS = [], []
OFFER = None  # the part of docs/briefs/model-quality.md that the next houses belong to, None for this one


def add(id, model, name, kind, box, floor, built, gone, why, guessed, spec, storeys=1, replaces=(), was=(), trace=None, maps=(1888,), start=None, end=None, photos=('CN',), **more):
    x0, y0, x1, y1 = box
    first = spec['parts'][0]
    row = dict(id=id, name=name, kind=kind, at=[round((x0+x1)/2, 2), round((y0+y1)/2, 2)], size=[round(x1-x0, 2), round(y1-y0, 2)], turn=0, storeys=storeys, roof=first[6].get('roof', 'gable') if len(first) > 6 else 'gable',
               floor=floor, wall=round(first[4]-floor, 2), rise=round(first[5]-first[4], 2), paint='white', trim='white', model='denny-winter-'+model, built=built)
    row.update({k: v for k, v in (('start', start), ('gone', gone), ('end', end)) if v is not None})
    row.update(evidence=dict(place='map' if maps else 'photograph', size='map' if maps else 'photograph', shape='photograph'), maps=list(maps), read=1)
    row.update({k: list(v) for k, v in (('trace', trace or ()), ('replaces', replaces), ('was', was)) if v})
    row.update(why=why, guessed=guessed, sources=[f'photograph {p}' for p in photos]+[f'Sanborn {m}' for m in maps]+[DOC], **more)
    row = {k: v for k, v in row.items() if v is not None}
    if OFFER:
        OFFERS.append((OFFER, row, spec))
    else:
        HOUSES.append((row, spec))


# Fourth and Pike, the north side.
Y = 356
OFFER = 'third-avenue-1903'
add('OFFER1', '1509-fourth', 'House at 1509 Fourth', 'dwelling', (-43.8, 349.7, -27.6, 358.6), -17.7, [1878.42, 1884.6], [1893.5, None],
    'A tall white front part under a low hipped roof, one window over another to the north, and a long low part behind it, in CN. The maps of 1884 and 1888 have the plan.', 'the south and east sides, and the start',
    dict(parts=[[-35, 349.7, -27.6, 356, -12.35, -11, dict(roof='hip', storeys=2, over=.5)], [-43.8, 351, -35, 358.6, -14.2, -12.2, dict(ridge='across')],
                [-40.9, 356.4, -39.1, 359.2, -13.6, up('CN', -40, 359.2, 411), dict(ridge='in', over=.15)]],
         n=north('CN', Y, (660, 408, 420, 1), (660, 425, 437, 1)), w=west('CN', -35, (696.5, 404.3, 408, .7))),
    storeys=2, replaces=['PK0484'], was=['S870'], trace=[1893, 6717], maps=(1884, 1888, 1893), start=1881.9)

Y = 336.8
OFFER = 'judkins-1884'
add('OFFER2', '316-pike', 'House at 316 Pike', 'dwelling', (-53.7, 324.6, -43.1, 338.3), -16.9, [1878.42, 1884.6], [1893.5, None],
    'White, two storeys under a wide hipped roof, with three windows and a porch under a hip to the north, in CN. The maps of 1884 to 1893 have the plan. A store was in it later.', 'the south and east sides, and the start',
    dict(parts=[[-53.7, 324.6, -43.1, Y, -10.95, up('CN', -48.4, 331, 375), dict(roof='hip', storeys=2, over=.7)]],
         n=north('CN', Y, (791.5, 395, 406, .95), (811.5, 396, 407, .95), (829.5, 397, 408, .95), (790, 418, 429, .9)), w=west('CN', -53.7, (843, 397, 407, .9), (853.5, 394, 404, .9)),
         nd=[[Y, -47.6, -16.85]], lean=[[-51.6, Y, -43.4, 338.9, -14.35, -13.55, 'front']], deck=[[-51.4, Y, -43.6, 338.8, -16.9]],
         posts=[[[[x, 338.6] for x in (-51.2, -48.7, -46.2, -43.8)], -16.9, -14.4]]),
    storeys=2, replaces=['PK0508'], was=['S872'], trace=[1893, 6515], maps=(1884, 1888, 1893), start=1881.9)

Y = 300
add('OFFER3', '315-pike', 'Double house at 315 and 317 Pike', 'dwelling', (-60.4, 288, -48.7, 301.7), -16.9, [1878.42, 1884.6], [1893.5, None],
    'The double house of the maps of 1884 to 1893. In CN it is white and of two storeys, with two pairs of tall windows to Pike, a round porch roof between them and a wide low hipped roof.', 'the south and east sides',
    dict(parts=[[-60.4, 288, -48.7, Y, -11.45, -8.6, dict(roof='hip', storeys=2, over=.8)]],
         n=north('CN', Y, (906.5, 381, 389.5, .85), (914, 381, 389.5, .85), (940.5, 382, 391, .9), (949.5, 382, 391, .9), (940.5, 398, 408, .95), (949.5, 398, 408, .95), (906, 396, 405, .85)),
         w=west('CN', -60.4, (969.5, 380, 387.5, .8), (962, 396, 406, .8)),
         nd=[[Y, -52.6, -16.85], [Y, -55, -16.85]], lean=[[-57.2, Y, -50.6, 301.7, -14.35, -13.75, 'front']], deck=[[-57, Y, -50.8, 301.6, -16.9]], posts=[[[[x, 301.4] for x in (-56.8, -54.8, -52.8, -51)], -16.9, -14.4]],
         belt=[[[-48.7, Y], [-60.4, Y], -14.1, -13.95, .05], [[-60.4, Y], [-60.4, 288], -14.1, -13.95, .05]]),
    storeys=2, replaces=['UN0002'], trace=[1893, 6439], maps=(1884, 1888, 1893), koch=None)

add('OFFER4', '1528-third', 'House at 1528 Third', 'dwelling', (-97.2, 398.7, -78, 412.3), -12.2, [1878.42, 1884.6], [1893.5, None],
    'CN shows its long dark hipped roof and pieces of the white upper walls between the trees. The lower floor is hidden. The maps of 1884 to 1893 have the plan.', 'the windows, the lower floor and the height of the ground',
    dict(parts=[[-97.2, 402.4, -81.6, 412.3, -5.95, -4.5, dict(roof='hip', storeys=2, over=.5)], [-86.6, 398.7, -78, 404, -9, -7.6, dict(roof='hip')]], seen=[]),
    storeys=2, replaces=['PK0251'], trace=[1893, 6015], maps=(1884, 1888, 1893))

Y = 413.1
OFFER = 'third-avenue-1903'
add('OFFER5', '1525-fourth', 'Cottage behind 1535 Fourth', 'dwelling', (-54.3, 406.6, -46.5, Y), -15.7, [1884.6, 1887.2], [1893.5, None],
    'A steep white gable to the north with two windows and a small one above them, and a chimney on the ridge, in CN. Trees hide the walls. The map of 1888 has a house of a storey and a half here, with a porch round two sides.', 'the lower floor and the sides',
    dict(parts=[[-52.35, 406.6, -47.65, Y, -13.35, -10.5, dict(ridge='in', storeys=1.5, over=.3)], [-54.3, 406.9, -52.35, 412.8, -13.95, -13.2, dict(roof='lean', up='right', over=.2)], [-47.65, 406.9, -46.5, 412.8, -13.95, -13.45, dict(roof='lean', up='left', over=.2)]],
         n=north('CN', Y, (549.3, 473.5, 480.5, .75), (565, 474.5, 480, .75), (556.8, 463, 467, .5)), stack=[[-50, 407.6, -11.2, up('CN', -50, 407.6, 451)]]),
    storeys=1.5, replaces=['PK0249'], trace=[1893, 6480], maps=(1888, 1893), start=1885.4)

OFFER = None
# Pike, the south side, and the houses behind it.
Y = 301.2
add('VG0015', '401-pike', 'House at 401 Pike', 'dwelling', (1.2, 287.4, 7.5, Y), -18.3, [1878.42, 1886.9], [1888.27, 1890.95],
    'Low and white, with a gable to Pike and a long side to Fourth, in CN. The map of 1888 has the plan, which fits the picture to half a metre.', 'the south and east sides, and the start',
    dict(parts=[[1.2, 287.4, 7.5, Y, -15.3, -13.6, dict(ridge='in', over=.4)]], n=north('CN', Y, (672.8, 383, 389, .8)), nd=[[Y, 4.6, -18.25]],
         w=west('CN', 1.2, (702.8, 380, 385.5, .8), (684, 382, 387.5, .8)), wd=[[1.2, 291.9, -18.25]], lean=[[.2, 288.9, 1.2, 292.6, -16.55, -16.1, 'right']]),
    replaces=['UN0036'], trace=[1893, 7035], start=1885)

Y, X = 277.1, -.6
add('VG0016', '1426-fourth', 'House at 1426 Fourth', 'dwelling', (X, 265.8, 8.9, Y), -17.7, [1878.42, 1886.9], [1888.27, 1893.5],
    'One low storey with a small white gable to the street and a lower part south of it, in CN. The map of 1888 has the plan.', 'the south and east sides, the porch and the start',
    dict(parts=[[X, 270.9, 8.9, Y, -15.4, -13.8, dict(ridge='across', over=.3)], [X, 265.8, 5.2, 270.9, -15.5, -14.7, dict(roof='lean', up='back', over=.25)]],
         n=north('CN', Y, (734.5, 369.5, 376.5, .8)), nd=[[Y, 6.1, -17.65]], w=west('CN', X, (744.3, 370, 376.5, .7), (753.8, 367.5, 372.5, .7), (757.7, 366.5, 372, .7))),
    replaces=['UN0065'], trace=[1893, 7114], start=1885)

Y = 300.7
add('VG0017', 'pike-bakery', 'Store and bakery on Pike', 'store', (37.4, 288.3, 49, 303.4), -18.7, [1878.42, 1886.9], [1888.27, 1890.95],
    'Two low stores under one dark roof, with white boards over the fronts, a flat roof over the walk on posts, and the side to the west bare. In CN. The map of 1888 calls them a store and a bakery with an oven behind.', 'what the boards said, the shop windows, the back and the start',
    dict(parts=[[37.4, 288.3, 49, Y, -15.35, up('CN', 43.2, 291, 351.5), dict(roof='hip', over=.3)]],
         n=[[Y, 47.1, -17.9, -16.1, 1.9, dict(bars=[3, 2], lit=.5)], [Y, 43.7, -17.9, -16.1, 1.7, dict(bars=[3, 2], lit=.5)], [Y, 40.4, -17.9, -16.1, 1.7, dict(bars=[3, 2], lit=.5)]], nd=[[Y, 45.4, -18.65], [Y, 38.7, -18.65]],
         lean=[[37.3, Y, 49.1, 303.4, -15.95, -15.55, 'front']], deck=[[37.4, Y, 49, 303.3, -18.72]], posts=[[[[x, 303.2] for x in (48.8, 45.9, 43.1, 40.3, 37.6)], -18.7, -15.95]],
         front=[[[47, Y+.05], [43.4, Y+.05], -15.6, -12.25, 'white'], [[48.7, Y+.1], [47, Y+.1], -15.6, -13.9, 'white'], [[43.4, Y+.1], [42.1, Y+.1], -15.6, -14, 'white'], [[41.8, Y+.1], [39.3, Y+.1], -15.6, -14.9, 'white']]),
    replaces=['UN0032', 'UN0033'], trace=[1888, 3809], start=1885.2)

add('VG0018', '1427-fifth-rear', 'House on the alley south of Pike', 'dwelling', (38.7, 269.2, 49.5, 278.1), -13.75, [1878.42, 1886.9], [1893.5, None],
    'A dark roof along the lot, a white gable to the alley with two small windows, and a low part along the north side, in CN. The map of 1888 has the plan. The plate of Watkins of 1882 has much the same house.', 'the south and east sides, and the start',
    dict(parts=[[38.7, 269.2, 49.5, 275.3, -10.75, -8.4, dict(ridge='across', storeys=1, over=.3)], [39.4, 275.3, 47.4, 278.1, -11.4, -10.9, dict(roof='lean', up='front', over=.2)]],
         n=north('CN', 278.1, (573.8, 342.5, 347, .7), (577, 342.5, 347, .7)), w=west('CN', 38.7, (605.5, 342, 347, .6), (611.3, 341.5, 346, .6))),
    replaces=['UN0062'], was=['S1217'], trace=[1893, 7519], maps=(1888, 1893), start=1882)

Y, X = 263.5, 49.6
add('VG0019', '1425-fifth', 'House at 1425 Fifth', 'dwelling', (X, 255.6, 65.9, Y), -11.4, [1878.42, 1886.9], [1893.5, None],
    'Two storeys of light boards under a low roof, with a row of windows in the upper floor to the north, in CN. The map of 1888 has the plan.', 'the lower floor, the south and east sides, and the start',
    dict(parts=[[X, 255.6, 62.9, Y, -6, -4.9, dict(roof='hip', storeys=2, over=.35)], [62.9, 256.4, 65.9, 262.2, -7, -6.4, dict(roof='hip', storeys=1)]],
         n=north('CN', Y, (573.8, 317, 324.5, .95), (586.7, 317, 325, .95), (564, 315.5, 323, 1)), w=west('CN', X, (602, 318, 324.5, .9))),
    storeys=2, replaces=['UN0081'], trace=[1893, 7694], maps=(1888, 1893), start=1885)

add('VG0020', 'alley-shed', 'Shed on the alley south of Pike', 'shed', (29.6, 279.8, 32.7, 284.6), -17.2, [1878.42, 1886.9], [1888.27, 1893.5],
    'Light boards and a dark door to the alley, at the end of the board fence, in CN.', 'the roof, the back and the start',
    dict(parts=[[29.6, 279.8, 32.7, 284.6, -14.75, -14.3, dict(roof='lean', up='right', over=.15)]], skin='boards', tint='white', dark=[[[29.6, 284.6], [29.6, 279.8], 1.7, 2.5, -17, -15.4]]),
    replaces=['UN0051'], trace=[1888, 3772], start=1885)

X = 37.1
add('VG0021', 'alley-block', 'High shed on the alley south of Pike', 'shed', (X, 255.9, 40.8, 260.8), round(float(on('CN', 645, 348, x=X)[2]), 2), [1878.42, 1886.9], [1888.27, 1893.5],
    'A box of light boards without a window, in CN.', 'the roof, the back and the start',
    dict(parts=[[X, 255.9, 40.8, 260.8, round(float(on('CN', 645, 336.5, x=X)[2]), 2), round(float(on('CN', 645, 336.5, x=X)[2]), 2)+.35, dict(roof='lean', up='right', over=.12)]], skin='boards', tint='white'),
    replaces=['UN0084'], trace=[1888, 3801], start=1885)

# The back row of Union Street. The gable to the north stands over a lean-to whose roof comes down
# towards the camera. The maps of 1888 and later have longer kitchens there.
def union(id, number, x0, x1, eave, ridge, front, low, foot, windows, replaces, was, trace, gone, maps):
    y = 202
    add(id, f'{number}-union', f'House at {number} Union', 'dwelling', (x0, 195.6, x1, 208), foot, [1878.42, 1886.9], gone,
        'In CN a white gable to the north over the dark roof of a lean-to, and behind the gable a higher roof along the street with a white ridge. The map of 1888 has the plan.', 'the front, the lower floor and the start',
        dict(parts=[[x0, 197, x1, y, eave, ridge, dict(ridge='in', storeys=2, over=.35)], [x0, 195.6, x1, 200, eave, front, dict(ridge='across', storeys=2, over=.3)],
                    [x0-.2, y, x1+.2, 208, low, eave-1.9, dict(roof='lean', up='front', over=.3)]],
             n=windows, wd=[[x0-.2, 206.6, foot+.05]], belt=[[[x1+.5, 208.3], [x0-.5, 208.3], low-.2, low+.05, .03]]),
        storeys=2, replaces=replaces, was=was, trace=trace, maps=maps, start=1884.45)


union('VG0022', 412, 24.2, 29.6, -8.4, -6.15, -4.7, -10.9, -13, north('CN', 202, (780, 313, 317, .7), (787, 313, 317, .7)), ['UN0225'], ['S1218'], [1888, 3753], [1893.5, None], (1888, 1893))
union('VG0023', 406, 14.7, 20.4, -7.7, -6.3, -5.65, -10.6, -13, [], ['UN0230', 'UN0235'], [], [1893, 7271], [1893.5, None], (1888, 1893))
union('VG0024', 404, 5.8, 10.9, -8, -6.75, -6.1, -11.1, -13, [], ['UN0228', 'UN0232'], [], [1893, 7179], [1893.5, None], (1888, 1893))

OFFER = 'third-avenue-1903'
X, Y = -4.6, 209.9
add('OFFER6', '402-union', 'House at 402 Union', 'dwelling', (-4.6, 195.2, 1.9, Y), -12.6, [1878.42, 1886.9], [1893.5, None],
    'White, with a long side to Fourth. The back part has one window to the north, the front part is higher under a dark roof. In CN.', 'the front, the east side and the start',
    dict(parts=[[X, 195.2, 1.9, 201.8, -8.6, -6.6, dict(ridge='across', storeys=2)], [X, 201.8, 1.9, Y, -9.1, -8.1, dict(ridge='in', storeys=1)]],
         n=north('CN', Y, (860, 322, 329, .9)), w=west('CN', X, (884, 322, 329, 1), (891, 317, 324, .7))),
    storeys=2, replaces=['UN0234'], trace=[1893, 7023], maps=(1888, 1893), start=1884.5)
OFFER = None

X = 37.2
add('VG0025', '414-union', 'House at 414 Union', 'dwelling', (37.2, 195.4, 45.4, 209.2), -11.2, [1878.42, 1886.9], [1893.5, None],
    'White and high, two storeys under a dark hipped roof with white boards on its hips, and a lower part with a hipped roof and a veranda to the north. In CN. The map of 1888 has the plan.', 'the front, the east side and the start',
    dict(parts=[[X, 195.4, 43.8, 204.6, -4.8, -2.6, dict(roof='hip', storeys=2, over=.6)], [X, 204.6, 45.4, 209.2, -7.85, -5.85, dict(roof='hip', storeys=1, over=.4)]],
         w=west('CN', X, (746.7, 301.5, 306, .75), (751, 301, 306, .75), (757.3, 300, 305, .8), (744, 312, 319, .8), (757.3, 311, 316, .8)), stack=[[39.6, 200, -4, -1.5]],
         lean=[[X-.2, 209.2, 45.4, 211, -8.7, -8.2, 'front']], deck=[[X, 209.2, 45.3, 210.9, -11.1]], posts=[[[[x, 210.7] for x in (37.4, 39.4, 41.4, 43.4, 45.2)], -11.1, -8.7]]),
    storeys=2, replaces=['UN0226'], trace=[1893, 7495], maps=(1888, 1893), start=1885)

X = 49.7
add('VG0026', '416-union', 'House at 416 Union', 'dwelling', (X, 195.4, 57.9, 208.9), -10.6, [1878.42, 1886.9], [1893.5, None],
    'The twin of 414. CN has its hipped roof with white boards on the hips above the long roof in front of it.', 'all below the eaves, and the start',
    dict(parts=[[X, 195.4, 56.4, 204.4, -5.15, -2.9, dict(roof='hip', storeys=2, over=.6)], [X, 204.4, 57.9, 208.9, -7.85, -5.9, dict(roof='hip', storeys=1, over=.4)]]),
    storeys=2, replaces=['UN0229'], trace=[1893, 7648], maps=(1888, 1893), start=1885)

X, Y = 40.7, 225.9
add('VG0027', '1409-fifth-rear', 'House behind 1409 Fifth', 'dwelling', (X, 217.7, 52.9, Y), -10.6, [1878.42, 1886.9], [1893.5, None],
    'A long white wall with two small windows under a dark roof, and a steep white gable over a porch to the west, in CN. The plate of Watkins of 1882 has much the same house.', 'the south and east sides, and the start',
    dict(parts=[[X, 217.7, 52.9, Y, -7.45, -4.7, dict(ridge='across', storeys=1.5, over=.35)]], n=north('CN', Y, (681, 317, 322, .8), (694.5, 317, 322, .8)), w=west('CN', X, (708.5, 306, 310, .6)),
         lean=[[39.2, 217.9, X, 224.6, -8.25, -7.8, 'right']], deck=[[39.3, 218, X, 224.5, -10.55]], posts=[[[[39.4, y] for y in (218.2, 220.3, 222.4, 224.4)], -10.55, -8.2]], wd=[[X, 221.6, -10.5]]),
    storeys=1.5, replaces=['UN0213'], was=['S1221'], trace=[1893, 7575], maps=(1888, 1893), start=1882)

X = 55.9
add('VG0028', '1409-fifth', 'House at 1409 Fifth', 'dwelling', (X, 216.7, 70.5, 227.5), -10.4, [1878.42, 1886.9], [1893.5, None],
    'A small white gable to the west at the end of a dark roof, in CN. The map of 1888 has the plan.', 'all sides but the west gable, and the start',
    dict(parts=[[X, 222.4, 67, 227.5, -8.05, -5.2, dict(ridge='across', storeys=1, over=.3)], [61.5, 216.7, 70.5, 222.4, -7.4, -5.2, dict(ridge='across', storeys=1.5, over=.3)]]),
    storeys=1.5, replaces=['UN0216'], trace=[1893, 7764], maps=(1888, 1893), start=1885)

X = 56.1
add('VG0029', '1413-fifth', 'House at 1413 Fifth', 'dwelling', (X, 228.1, 67, 236.2), -11.4, [1878.42, 1886.9], [1893.5, None],
    'A small steep gable to the west and a dark roof behind it, in CN. The map of 1888 has the plan.', 'all sides but the west gable, and the start',
    dict(parts=[[X, 230.9, 67, 235.3, -9.1, -6.8, dict(ridge='across', storeys=1, over=.3)]], w=west('CN', X, (637, 312, 316, .5))),
    replaces=['UN0208'], trace=[1893, 7734], maps=(1888, 1893), start=1885)

X = 45.9
add('VG0030', '1415-fifth', 'House at 1415 Fifth', 'dwelling', (X, 235.8, 55.2, 243.1), -13, [1878.42, 1886.9], [1893.5, None],
    'Low, with a wide dark roof and a small gable to the west, in CN. The map of 1888 has the plan.', 'the walls, and the start',
    dict(parts=[[X, 235.8, 55.2, 243.1, -10.5, -8.2, dict(roof='hip', storeys=1, over=.35)], [X-.8, 235, X+3, 237.6, -10.6, -9.75, dict(ridge='across', over=.2)]]),
    replaces=['UN0202'], trace=[1893, 7602], maps=(1888, 1893), start=1885)

add('VG0031', 'grey-shed', 'Grey shed south of 1425 Fifth', 'shed', (48, 246.6, 53, 252.4), -12.2, [1878.42, 1885.2], [1887.2, 1888.27],
    'A grey board gable to the west, in CN. The map of 1888 has nothing here.', 'how far away it stood, its length, and the years',
    dict(parts=[[48, 246.8, 53, 252.2, -9.7, -8.2, dict(ridge='across', over=.25)]], skin='boards', tint='grey'), start=1884.5, end=1887.7, maps=())

Y = 232.7
add('VG0032', '1410-fourth-stable', 'Stable on Fourth', 'stable', (-4.9, 227, 2.2, Y), -16.6, [1884.6, 1886.9], [1888.27, 1893.5],
    'A light wall with one small window, behind young trees, in CN. The map of 1888 has a stable on this plan.', 'the roof, the doors and the start',
    dict(parts=[[-4.9, 227, 2.2, Y, -13.3, -11.8, dict(ridge='across', over=.25)]], n=north('CN', Y, (823, 347, 354, .6))),
    replaces=['UN0164'], trace=[1888, 3615], start=1885)

# Behind the barn of CB.
Y = 348.7
add('VG0033', '1504-sixth-rear', 'House on the alley west of Sixth', 'dwelling', (124.9, 340.9, 137.2, Y), -22.4, [1878.42, 1886.9], [1893.5, None],
    'CB has its roof beside the board barn, a higher part and a lower one to the east with a white wall under it. The map of 1888 has the higher part.', 'all but the north side of the roofs, and the start',
    dict(parts=[[124.9, 340.9, 131.3, Y, -18.5, -14.3, dict(ridge='across', storeys=1.5, over=.2)], [131.3, 342.8, 137.1, Y, -20.2, -17.6, dict(ridge='across', storeys=1, over=.2)]]),
    storeys=1.5, replaces=['DE0783'], was=['S1211'], trace=[1893, 8309], maps=(1888, 1893), start=1882, photos=('CB',))

Y = 382.8
add('VG0034', '1518-fifth', 'House behind 1518 Fifth', 'dwelling', (100, 376.4, 110.3, Y), -21.8, [1878.42, 1886.9], [1893.5, None],
    'A white gable to the north at its west end, with one window over another, in CB. The board barn hides the rest. The map of 1888 has the plan.', 'the rest of the house, and the start',
    dict(parts=[[100, 376.4, 104.6, Y, -18.5, -16.25, dict(ridge='in', storeys=1.5, over=.25)], [104.6, 376.4, 110.3, Y, -18.8, -17.2, dict(ridge='across', storeys=1, over=.25)]], n=north('CB', Y, (640, 392, 401, .75)), seen=['back', 'right']),
    storeys=1.5, replaces=['DE0661'], was=['S1208'], trace=[1893, 8085], maps=(1888, 1893), start=1882, photos=('CB',))

Y = 477.8
add('VG0035', '1611-fifth', 'House at Fifth and Pine', 'dwelling', (55.8, 469.2, 71.4, Y), -21.7, [1878.42, 1886.9], [1893.5, None],
    'A long dark roof with one tall white-framed opening in it, and a low shed roof west of it, in CB. Brush hides the walls. The map of 1888 has the plan.', 'the walls, and the start',
    dict(parts=[[58.8, 469.2, 71.6, Y, -19.5, -16.2, dict(ridge='across', storeys=1, over=.35)], [51.3, 472, 58.8, 477, -18.8, -17.2, dict(roof='lean', up='front', over=.2)], [67, 475.4, 68.1, 477.9, -17.75, -17.5, dict(roof='lean', up='front', over=.08)]],
         n=[[477.9, 67.55, -19.4, -17.85, .75]]),
    storeys=1.5, replaces=['DE0644'], trace=[1893, 7722], maps=(1888, 1893), start=1885, photos=('CB',))


add('VG0049', '1512-fifth', 'House at 1512 Fifth', 'dwelling', (99.4, 355.85, 120.75, 363.35), -20.6, [1878.42, 1884.6], [1893.5, None],
    'Two storeys under a low dark hipped roof with wide eaves, along the lot north of the alley, in CB. The maps have the plan.', 'the porch, the south and east sides, and the start',
    dict(parts=[[101.25, 355.85, 120.75, 363.35, -14.4, -12.4, dict(roof='hip', storeys=2, over=.8)]], n=north('CB', 363.35, (643, 371.5, 380.5, .9), (651.7, 371.5, 383, .9)),
         lean=[[99.4, 356.4, 101.25, 362.8, -17.6, -17.1, 'right']], deck=[[99.4, 356.4, 101.25, 362.8, -20.4]], posts=[[[[99.6, y] for y in (356.6, 359.6, 362.6)], -20.4, -17.6]]),
    storeys=2, replaces=['DE0777'], trace=[1893, 8105], maps=(1888, 1893), start=1884, photos=('CB',))


F = -11.5
add('VG0036', 'north-school', 'North School, an engine house', 'school', (-84.6, 458, -67.8, 467), F, [1882.9, 1883.4], [1893.5, 1903.4],
    'The school of 1873, closed in 1883 and used by a hose company. A photograph of about 1880 shows the south wall with a door between four tall windows and a chimney at each end. It is S691 on lower ground. CN has brush where its roof would be seen on the old terrain. In photograph CY of 1903 one sees the wall of the church where its roof would be.', 'the height, which CN only gives a limit for, the north side, the ends, and the end of the school',
    dict(parts=[[-84.6, 458, -67.8, 467, F+4.1, F+8.3, dict(ridge='across', storeys=1, over=.4)]], seen=['front'], s=[[458, x, F+.9, F+3.4, 1.1] for x in (-82.6, -79.4, -73, -69.8)]+[[458, -76.2, F+.1, F+3, 1.3, dict(bars=[2, 1])]],
         stack=[[-82.8, 462.5, F+7, F+9.3], [-69.6, 462.5, F+7, F+9.3]]),
    replaces=['PK0233'], was=['S691'], trace=[1893, 6174], maps=(1888, 1893), start=1883.2, end=1898, photos=('CY',))

# East of Fifth and along Sixth, on the maps of 1888 and 1893. CN shows their north and west sides.
WEST = 'the south and east sides, and the start'
# CN and CB put its north-west corner within 1.6 m of the map, and its eaves at the same height to 0.3 m.
add('VG0040', '1425-sixth', 'House at 1425 Sixth', 'dwelling', (152.6, 262.8, 171.8, 269.8), -17.8, [1878.42, 1886.9], [1893.5, None],
    'A white house with its roof along the lot and a gable to the west, in CN and in CB. The maps have the plan.', 'the low rooms behind, the porch, '+WEST,
    dict(parts=[[160.5, 262.8, 170.2, 269.8, up('CB', 160.5, 269.8, 355), up('CB', 160.5, 266.3, 340), dict(ridge='across', storeys=1.5, over=.35)], [156.6, 263, 160.5, 269.6, -15.6, -14.3, dict(ridge='across', over=.2)], [152.6, 262.8, 156.6, 266.2, -16, -15.2, dict(roof='lean', up='front', over=.2)]],
         n=[[269.8, 163, -16.7, -15, .9], [269.8, 167.6, -16.7, -15, .9]], w=[[160.5, 266.3, -13.6, -12.2, .8]]), storeys=1.5, replaces=['UN0072'], trace=[1893, 8626], maps=(1888, 1893), start=1884, photos=('CN', 'CB'))

add('VG0041', '1422-sixth', 'House at 1422 Sixth', 'dwelling', (199.45, 254.45, 208.45, 259.95), -17.2, [1878.42, 1886.9], [1893.5, None],
    'A steep gable to Sixth with a small window high up, and a lower white part behind it, in CN. The maps have the plan.', WEST,
    dict(parts=[[199.45, 254.45, 203.95, 259.95, -13.8, -10.7, dict(ridge='across', storeys=1.5, over=.25)], [203.95, 254.45, 208.45, 259.95, -14, -12.4, dict(ridge='across', over=.25)]],
         w=west('CN', 199.45, (231.5, 316.5, 319.5, .7)), wd=[[199.45, 255.6, -17.15]]), replaces=['UN0131'], was=['S1229'], trace=[1893, 8887], maps=(1888, 1893), start=1884.45)

add('VG0042', '1424-fifth', 'House at 1424 Fifth', 'dwelling', (95.9, 264.4, 111.1, 270.4), -14.9, [1878.42, 1886.9], [1893.5, None],
    'Two storeys, white, with two tall windows to the north, in CN. The maps have the plan, with a porch to Fifth.', 'the roof, the porch, '+WEST,
    dict(parts=[[99.1, 264.4, 107.3, 270.4, -10.7, -8.9, dict(ridge='across', storeys=2, over=.35)], [107.3, 264.4, 111.1, 270.4, -12.2, -11, dict(ridge='across', over=.2)]],
         n=north('CN', 270.4, (413.7, 327, 333, .9), (420, 327, 333.5, .9)), lean=[[96.6, 264.9, 99.1, 269.9, -12.4, -11.9, 'right']], deck=[[96.6, 264.9, 99.1, 269.9, -14.85]],
         posts=[[[[96.8, y] for y in (265.1, 267.4, 269.7)], -14.85, -12.4]]), storeys=2, replaces=['UN0069'], trace=[1893, 8057], maps=(1888, 1893), start=1884)

add('VG0043', '1420-fifth', 'House at 1420 Fifth', 'dwelling', (104.1, 251.7, 117.1, 259.2), -15, [1878.42, 1886.9], [1888.27, 1893.5],
    'A gable to Fifth with two windows, and a veranda with white posts along the north side, in CN. The map of 1888 has the plan.', 'the lower part, '+WEST,
    dict(parts=[[104.1, 251.7, 117.1, 257.7, -11.9, -9.1, dict(ridge='across', storeys=1.5, over=.4)]], w=[[104.1, 256, -12.8, -11.5, .8], [104.1, 253.2, -12.9, -11.5, .8]],
         lean=[[104.1, 257.7, 112.5, 259.2, -12.3, -11.95, 'front']], deck=[[104.1, 257.7, 112.5, 259.1, -14.6]], posts=[[[[x, 259] for x in (104.3, 107, 109.7, 112.3)], -14.6, -12.3]]),
    storeys=1.5, replaces=['UN0089'], was=['S1222'], trace=[1888, 4104], start=1884.45)

add('VG0044', '1414-fifth', 'House at 1414 Fifth', 'dwelling', (102.2, 236.7, 116.1, 243.25), -14.8, [1878.42, 1886.9], [1893.5, None],
    'White, two storeys under a low roof, with a balcony on posts along its front on Fifth and doors to it, in CN. The maps have the plan.', WEST,
    dict(parts=[[103.65, 236.7, 110.75, 243.25, -8.4, -7.2, dict(roof='hip', storeys=2, over=.4)], [110.75, 238.75, 116.1, 243.25, -11.8, -10.6, dict(ridge='across', over=.2)]],
         n=north('CN', 243.25, (467.7, 312.5, 318.5, .9)), w=west('CN', 103.65, (485.7, 313.5, 319, .8), (490.3, 312, 318.5, .7), (494.5, 311.5, 318.5, .7)),
         deck=[[102.2, 236.7, 103.65, 243.25, -11.5]], posts=[[[[102.35, y] for y in (236.9, 239, 241.1, 243.1)], -14.8, -10.6]]),
    storeys=2, replaces=['UN0103'], was=['S1224'], trace=[1893, 8094], maps=(1888, 1893), start=1884.45)

add('VG0045', '1412-fifth', 'House at 1412 Fifth', 'dwelling', (96.7, 227.5, 107.65, 234.95), -14.1, [1878.42, 1886.9], [1893.5, None],
    'Two white gables side by side to Fifth, the southern one a little higher, over the roof of a veranda, in CN. The maps have the plan.', 'the lower floor, '+WEST,
    dict(parts=[[98.15, 231.2, 107.65, 234.95, -11.2, -9.1, dict(ridge='across', storeys=1.5, over=.25)], [98.15, 227.5, 107.65, 231.2, -11.2, -8.3, dict(ridge='across', storeys=1.5, over=.25)]],
         w=west('CN', 98.15, (517, 313, 316.5, .7))+[[98.15, 229.4, -10.8, -9.8, .7]], lean=[[96.7, 227.5, 98.15, 234.95, -11.9, -11.5, 'right']], deck=[[96.7, 227.5, 98.15, 234.95, -14]],
         posts=[[[[96.85, y] for y in (227.7, 230, 232.4, 234.8)], -14, -11.9]]), storeys=1.5, replaces=['UN0206'], was=['S1223'], trace=[1893, 8133], maps=(1888, 1893), start=1884.45)

# Measured in CB. Its west gable then falls within 1.5 px of the one that CN has between the trees.
add('VG0046', 'pike-and-sixth', 'House at Pike and Sixth', 'dwelling', (196.9, 291.5, 205.7, 298.5), -17.9, [1878.42, 1884.6], [1888.27, 1890.95],
    'A low white house with a steep dark roof along Pike and a gable to Sixth, in CB, and its gable between the trees in CN. The map of 1888 has the plan.', 'the south and east sides, and the start',
    dict(parts=[[196.9, 291.5, 205.7, 298.5, -14.65, -11.1, dict(ridge='across', storeys=1.5, over=.3)]], n=north('CB', 298.5, (240.5, 373, 376.5, .9)), nd=[[298.5, 199.6, -17.75]],
         w=[[196.9, 295, -13.9, -12.6, .8]], stack=[[202, 295, -11.6, -10]]), storeys=1.5, replaces=['UN0106'], trace=[1888, 4457], start=1884, photos=('CB', 'CN'))

add('VG0047', '1418-sixth', 'House at 1418 Sixth', 'dwelling', (197.55, 234.35, 207.05, 238.85), -15.4, [1878.42, 1886.9], [1893.5, None],
    'A small white gable to Sixth with a dark window, in CN. The maps have the plan.', 'all but the west gable, and the start',
    dict(parts=[[197.55, 234.35, 207.05, 238.85, -12.6, -10.25, dict(ridge='across', storeys=1.5, over=.25)]], w=[[197.55, 236.6, -12.8, -11.7, .8]]),
    storeys=1.5, replaces=['UN0254'], was=['S1230'], trace=[1893, 8882], maps=(1888, 1893), start=1884.45)

add('VG0048', 'sixth-alley-stable', 'Stable behind 1425 Sixth', 'stable', (135.15, 257.75, 142.65, 264.25), -16.8, [1878.42, 1886.9], [1888.27, 1893.5],
    'A grey roof along the lot with a white gable to the west, a window in the gable and a dark opening below, in CN. The map of 1888 has the plan.', WEST,
    dict(parts=[[135.15, 257.75, 142.65, 264.25, -14.35, -12.2, dict(ridge='across', storeys=1.5, over=.25)]], skin='boards', tint='white', w=west('CN', 135.15, (359.8, 326, 328.5, .8)), dark=[[[135.15, 264.25], [135.15, 257.75], 2.2, 4.6, -16.7, -14.6]]),
    storeys=1.5, replaces=['UN0079'], trace=[1888, 4242], start=1884)

def own(id, model, name, kind, box, floor, wall, rise, built, gone, why, guessed, photos, **more):
    """A record whose model is written out in denny-winter.js."""
    x0, y0, x1, y1 = box
    HOUSES.append((dict(id=id, name=name, kind=kind, at=[round((x0+x1)/2, 2), round((y0+y1)/2, 2)], size=[round(x1-x0, 2), round(y1-y0, 2)], turn=0, storeys=1, roof='gable', floor=floor, wall=wall, rise=rise,
                        paint='white', trim='white', model='denny-winter-'+model, built=built, gone=gone, **more, evidence=dict(place='photograph', size='photograph', shape='photograph'), read=1, why=why, guessed=guessed,
                        sources=[f'photograph {p}' for p in photos]+[DOC]), None))


own('VG0037', 'rail', 'Rail fence before the camera of CB', 'shed', (41, 636.2, 53.1, 656.4), -13.2, 1.2, .1, [1878.42, 1884.6], [1887.2, 1888.27],
    'Five pale posts cross the foreground of CB with one rail on them. In two of the gaps the rail has slipped down.', 'how it goes on to both sides, and the years', ['CB'], start=1884, end=1887.2)
own('VG0038', 'tent', 'Tent on Pike', 'shed', (239.8, 280, 255.4, 292), -17.8, 3.2, 7, [1884.6, 1886.6], [1886.6, 1888.27],
    'A white tent some 15 m wide stands behind the fence of Pike in CB, with its gable and an open door to the north.', 'how far behind Pike it stood, its length, and the years', ['CB'], start=1886.3, end=1886.9)
Y = 365.6
add('VG0039', 'pike-alley-stable', 'Stable on the alley north of Pike', 'stable', (162.6, 360, 175.6, Y), -23.4, [1878.42, 1884.6], [1886.7, 1888.27],
    'A roof with a white gable to the west, light boards below it and a lower lean-to at its west end, in CB. The map of 1888 has a small building at the place of the lean-to.', 'the back, the doors and the years',
    dict(parts=[[168.5, 360, 175.6, Y, -20.7, -17.7, dict(ridge='across', storeys=1.5, over=.3)], [162.6, 360, 168.5, Y, -22.2, -19.9, dict(roof='lean', up='front', over=.2)]], skin='boards', tint='white', dark=[[[175.6, Y], [162.6, Y], 2, 3.6, -23.3, -21.2]]),
    storeys=1.5, start=1884, end=1887.5, photos=['CB'])

def main():
    if '--offers' in sys.argv:
        for part, row, spec in OFFERS:
            print(part, json.dumps(row, ensure_ascii=False), json.dumps(spec), sep='\n', end='\n\n')
        return
    mine = {row['id'] for row, _ in HOUSES}
    old = [r for r in json.loads(RECORDS.read_text()) if r['id'] not in mine]
    rows = sorted(old+[row for row, _ in HOUSES], key=lambda r: r['id'])
    RECORDS.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')
    lines = [f'register("{row["model"]}", plainHouse({json.dumps(spec)}));' for row, spec in HOUSES if spec]
    TABLE.write_text('// Written by seattle/fits/houses_denny_winter.py, which has the marks that these numbers come from.\n// The fields are explained at plainHouse in denny-winter.js.\nimport { register } from "./index.js";\nimport { plainHouse } from "./denny-winter.js";\n\n'+'\n'.join(lines)+'\n')
    for row, spec in ((r, s) for r, s in HOUSES if s):
        print(row['id'], row['model'], 'floor', row['floor'], 'eave', spec['parts'][0][4], 'ridge', spec['parts'][0][5], 'n', [w[1:4] for w in spec.get('n', [])], 'w', [w[1:4] for w in spec.get('w', [])])


if __name__ == '__main__':
    main()
