"""The cameras of four photographs of Fremont, and the heights of its mills.

    python3 -m seattle.fits.fit_fremont            the solution
    python3 -m seattle.fits.fit_fremont FOLDER     the same, and the entries DH, DI, DJ and DK of the walk
    python3 -m seattle.fits.fit_fremont houses     the houses on the hill, into the records of the north shore

DH and DI look north from Queen Anne Hill, DJ from the west shore of the lake and DK west from its
north shore. FOLDER holds the scans of the University of Washington as seattle-1422.jpg, 696, 912
and 961 (https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1422).

The places are corners on the Sanborn sheet of 1893. The streets have the heights printed there and
the lake its level in the walk. The four cameras and the heights of the roofs come out together. A
place that one picture shows badly is held by the others.

fit_fremont_latona.py solved the cameras and set the houses again, with a sharper scan. This is the first round,
and FOLDER and `houses` would undo the second.

DH also has the houses on the hill north of the sheet of 1893. The foot of each is set on the
ground of the walk along its line of sight. Before that they stood where Koch draws them."""
import json
import sys
from math import atan2, cos, hypot, radians, sin
from pathlib import Path

import numpy as np
from scipy.interpolate import RegularGridInterpolator
from scipy.optimize import least_squares

from seattle import later
from seattle.free_camera import entry, project, ray, spread
from seattle.houses import shore
from seattle.paths import DATA, PUBLIC


def curve(x, y):
    return (x*x+y*y)/14.7e6


def half(*ends):
    return tuple(np.mean(ends, axis=0).round(2))


LAKE = -52.65
SIZE = dict(DH=(768, 484), DI=(768, 418), DJ=(768, 504), DK=(768, 497))
# Corners on the map of 1893. The tannery and the saw mill go round from the north-west.
TAN = [(1404.4, 4277.1), (1440.5, 4254.4), (1430.3, 4239.0), (1394.2, 4261.3)]
SAW = [(1476.5, 4379.2), (1488.5, 4380.0), (1491.7, 4331.5), (1478.1, 4331.2)]
PLANE = [(1472.3, 4440.6), (1484.0, 4441.2), (1485.7, 4417.6), (1474.2, 4416.9)]
DEPOT = [(1507.0, 4493.1), (1512.8, 4498.5), (1525.6, 4485.2), (1519.8, 4480.4)]

# Heights to find, with a guess and its freedom. The feet of the houses stand on the ground of the
# walk or a step or two above it.
GUESS = dict(tan_eave=(-42, 3), tan_ridge=(-36, 3), saw_eave=(-45, 3), saw_ridge=(-40, 3), plane_eave=(-46, 3), plane_ridge=(-42, 3), stack=(-32, 6),
             depot_eave=(-46, 2), depot_ridge=(-43.5, 2), front492=(-43, 2), front498=(-43, 2), shorey=(-49.3, .4),
             feet410=(-48.0, .5), feet414=(-49.2, .5), feet580=(-49.5, .5), feet462=(-48.8, .5), feet467=(-49.0, .5), feet472=(-46.2, .5), front470=(-43, 2), eave470=(-43.3, 2))

# Name, place on the map, height, and pixel with its error in each picture.
MARKS = [
    ('tannery, south-west eave', TAN[3], 'tan_eave', dict(DH=(413, 370, 1), DI=(268.5, 339.4, 1), DJ=(270, 255.1, 1.5))),
    ('tannery, south-east eave', TAN[2], 'tan_eave', dict(DH=(552.5, 372.5, 1), DI=(363.8, 340.9, 1), DJ=(337.1, 249.5, 1))),
    ('tannery, north-east eave', TAN[1], 'tan_eave', dict(DJ=(364.6, 247.2, 1))),
    ('tannery, west end of the ridge', half(TAN[0], TAN[3]), 'tan_ridge', dict(DH=(419.3, 341.8, 1), DI=(273.5, 322.9, 1), DJ=(282.9, 238.4, 1.5))),
    ('tannery, east end of the ridge', half(TAN[1], TAN[2]), 'tan_ridge', dict(DH=(555, 344.3, 1), DI=(361.8, 323.5, 1), DJ=(349.3, 232.6, 1))),
    ('tannery, foot of the south-west corner', TAN[3], LAKE, dict(DH=(412.5, 407, 1.5))),
    ('tannery, foot of the south-east corner', TAN[2], LAKE, dict(DH=(552, 411, 1.5), DJ=(340, 272, 1))),
    ('saw mill, south gable', half(SAW[2], SAW[3]), 'saw_ridge', dict(DH=(594.3, 325.5, 1.5), DI=(397.1, 310.3, 1.5), DJ=(478.9, 234.8, 1))),
    ('saw mill, south-west eave', SAW[3], 'saw_eave', dict(DH=(577.5, 342.5, 2), DI=(385.9, 321.2, 2), DJ=(465.6, 247, 1.5))),
    ('saw mill, south-east eave', SAW[2], 'saw_eave', dict(DH=(610.5, 339.5, 2), DI=(407.4, 317.6, 2), DJ=(491.7, 243.3, 1))),
    ('saw mill, north end of the ridge', half(SAW[0], SAW[1]), 'saw_ridge', dict(DK=(93.8, 195.5, 1))),
    ('saw mill, north-east eave', SAW[1], 'saw_eave', dict(DK=(110.8, 216.3, 1))),
    ('saw mill, foot of the south gable', SAW[2], LAKE, dict(DJ=(489.4, 259.2, 1.5))),
    ('planing mill, south end of the ridge', half(PLANE[2], PLANE[3]), 'plane_ridge', dict(DK=(219.5, 205.8, 1))),
    ('planing mill, north end of the ridge', half(PLANE[0], PLANE[1]), 'plane_ridge', dict(DK=(290, 207, 1))),
    ('planing mill, south-west eave', PLANE[3], 'plane_eave', dict(DK=(206, 222, 2))),
    ('planing mill, north-east eave', PLANE[1], 'plane_eave', dict(DK=(303.8, 220.5, 2))),
    ('planing mill, top of the stack', (1468.3, 4430.5), 'stack', dict(DK=(236.3, 165.5, 1))),
    ('depot, ridge', half(DEPOT[0], DEPOT[2]), 'depot_ridge', dict(DK=(505, 211.5, 1))),
    ('store NS0492, south end of the front', (1437.3, 4431.3), 'front492', dict(DK=(176.8, 206.5, 1.5))),
    ('store NS0492, north end of the front', (1442.4, 4439.3), 'front492', dict(DK=(207.5, 206.5, 1.5))),
    ('Shorey House, corner of the porch', (1524.2, 4531.1), 'shorey', dict(DH=(485, 299.3, 1), DI=(335, 289.4, 1), DJ=(537.6, 242.3, 1))),
    ('Shorey House, east end of the porch', (1537.0, 4518.3), 'shorey', dict(DH=(519.5, 299.8, 1), DI=(358.2, 290, 1), DJ=(555.2, 241.9, 1))),
    ('stores NS0410, foot of the west corner', (1407.5, 4642.8), 'feet410', dict(DH=(215.5, 292.5, 1.5), DI=(144.1, 283.5, 1.5))),
    ('incubator factory, foot of the west corner', (1454.3, 4601.2), 'feet414', dict(DH=(313.3, 295, 1), DI=(213.8, 287.6, 1))),
    ('incubator factory, foot of the east corner', (1458.3, 4597.2), 'feet414', dict(DH=(322.5, 295.8, 1), DI=(221.2, 288.2, 1))),
    ('printing office, foot of the west corner', (1471.3, 4585.0), 'feet580', dict(DH=(353.8, 300, 1.5))),
    ('store NS0419, foot of the west corner', (1477.1, 4579.2), 'feet580', dict(DH=(368.8, 298.8, 1.5), DI=(255, 287.1, 1.5))),
    ('store NS0420, foot of the east corner', (1490.4, 4566.2), 'feet580', dict(DH=(398, 299.5, 1.5), DI=(275.3, 287.4, 1.5))),
    ('store NS0462, foot of the east corner', (1562.0, 4495.2), 'feet462', dict(DH=(585, 302.5, 2), DJ=(595, 240.1, 1.5))),
    ('store NS0582, foot of the east corner', (1570.5, 4484.6), 'feet462', dict(DH=(611.8, 304.5, 2), DJ=(612, 239.4, 2))),
    ('house NS0467, foot of the east corner', (1576.9, 4482.9), 'feet467', dict(DH=(630.5, 302, 2))),
    ('house NS0472, foot of the west corner', (1616.3, 4463.8), 'feet472', dict(DH=(727.3, 298, 2))),
    ('store NS0470, top at the west corner', (1584.5, 4472.0), 'front470', dict(DK=(709.5, 171, 1.5))),
    ('store NS0470, top at the south corner', (1587.9, 4467.8), 'front470', dict(DK=(719, 171, 1.5))),
    ('store NS0470, eave at the east corner', (1593.7, 4473.3), 'eave470', dict(DK=(756.5, 172, 1.5))),
]
# Camera guesses: place, a point it looks at, focal length in pixels, and how high it stands (guess and freedom).
FIRST = dict(DH=((1250, 3833), (1450, 4460), 1515, (15.5, 1.5)), DI=((1257, 3800), (1520, 4450), 1100, (16.5, 1.5)),
             DJ=((1498, 3928), (1440, 4340), 770, (-48.5, 2)), DK=((1756, 4191), (1504, 4456), 1400, (-50.5, 1)))


def cut(q):
    """The four cameras and the heights in one row of unknowns."""
    cams = {n: q[7*i:7*i+7] for i, n in enumerate(FIRST)}
    return cams, dict(zip(GUESS, q[28:]))


def misses(cams, high):
    for name, place, z, seen in MARKS:
        for n, (a, b, e) in seen.items():
            at = (*place, high.get(z, z))
            yield name, n, at, (a, b), project(cams[n], at, SIZE[n])[0]-(a, b), e


def solve():
    def off(q):
        cams, high = cut(q)
        held = [(high[k]-a)/b for k, (a, b) in GUESS.items()]
        for n, (_, _, _, (z, free)) in FIRST.items():
            held += [(cams[n][2]-z)/free, cams[n][5]/.02]
        return np.r_[np.concatenate([d/e for *_, d, e in misses(cams, high)]), held]

    q = []
    for (x, y), (a, b), f, (z, _) in FIRST.values():
        q += [x, y, z, atan2(b-y, a-x), 0, 0, f]
    best = least_squares(off, [*q, *(a for a, _ in GUESS.values())], loss='soft_l1', x_scale=np.r_[[20, 20, 3, .1, .05, .02, 100]*4, [b for _, b in GUESS.values()]], max_nfev=400)
    return *cut(best.x), spread(best), best.cost


# The houses of DH beyond the sheet: record, left and right end and foot in pixels, storeys, how
# the roof lies (gable to the lake, side to the lake or hip) and the paint. A house of Koch's view
# within 120 m keeps its record. The others are new.
HOUSES = """
    NS0786 73 86 244 1 side white
    NS1040 84 94 257.5 1.5 gable white
    NS1048 62 72 290 2 gable white
    NS1041 120 130 247 1 side weathered
    NS0787 138 146 246 1 gable white
    NS0785 151 163 243 1 side white
    NS1111 164 173 247 1.5 gable white
    NS1112 180 189 244 2 hip white
    NS1113 192 204 245 1 gable white
    NS1114 204 219 245 1 side white
    NS1115 224 232 242 1 side white
    NS1116 234 244 239 1 side white
    NS0781 249 257 235 1.5 gable white
    NS0794 259 268 241 2 gable cream
    NS1117 269 278 239 1.5 hip white
    NS1118 279 285 239 1 side white
    NS0779 253 262 214 2 side white
    NS1042 214 222 255 1 side white
    NS1119 249 255 254 1.5 gable white
    NS0795 260 278 252 1 side white
    NS1043 148 159 271 1 gable white
    NS0878 291 301 242 1 side white
    NS0863 310 319 240 2 hip white
    NS0880 311 319 252 1.5 hip white
    NS1044 301 312 256 1 side white
    NS0791 330 336 230 1 gable white
    NS1120 342 352 283 2 gable grey
    NS0879 362 368 247 2 gable white
    NS0881 406 418 253 1 hip grey
    NS0883 423 432 254 2 hip grey
    NS0882 461 473 243 1.5 side white
    NS0885 474 487 255 2 hip white
    NS0884 452 460 248 1 side white
    NS0860 507 516 223 1 hip cream
    NS0845 495 500 207 1 gable white
    NS1121 512 531 264 1 side white
    NS0886 530 544 256 2 gable white
    NS0859 543 553 225 1 hip white
    NS0861 569 580 224 1 side cream
    NS1122 541 552 263 1 side white
    NS0887 564 571 257 1.5 hip grey
    NS1123 585 595 260 1.5 hip grey
    NS1124 596 609 256 2 gable white
    NS0888 615 629 247 1.5 hip grey
    NS1125 638 652 258 2 gable white
    NS0858 611 643 221 1 side white
    NS0862 590 596 215 1 gable grey
    NS0865 683 698 226 1.5 side white
    NS1126 689 699 254 1.5 hip grey
    NS1127 711 716 270 1 side white
    NS0868 714 727 237 1.5 side white
    NS0889 708 713 237 1 gable white
    NS0857 692 700 210 1 side white
    NS0834 544 552 181 1 side white
    NS0838 515 521 187 1 gable white
"""
# Koch has houses here too, on ground that DH shows bare.
BARE = 'NS0788 NS0789 NS0790 NS0835 NS0839 NS0840'.split()
NORTH = 327.3  # turn of a front that looks south, down the hill


def relief():
    """The height of the open ground beyond the grid of the town."""
    x, y, h = shore()
    grid = RegularGridInterpolator((y, x), h)
    return lambda a, b: grid(np.c_[b, a])-54.65-curve(a, b)


def houses():
    cams, *_ = solve()
    p, size, height = cams['DH'], SIZE['DH'], relief()
    rows = later.read('north-shore')
    index = {r['id']: r for r in rows}
    away = np.arange(420, 2600, .5)
    a = radians(NORTH)
    back = np.array([-sin(a), cos(a)])
    moved = []
    for line in HOUSES.strip().splitlines():
        i, left, right, low, storeys, lies, paint = line.split()
        left, right, low = float(left), float(right), float(low)
        way = ray(p, ((left+right)/2, low), size)
        at = p[:3]+away[:, None]*way/np.linalg.norm(way)
        k = int(np.argmax(at[:, 2] < height(at[:, 0], at[:, 1])))
        foot, far = at[k, :2], away[k]
        # What is seen of a house is its front and a little of its east side.
        deep = dict(gable=1.35, side=.65, hip=.95)[lies]
        wide = max(3.6, (right-left)*far/p[6]/(.966+.26*deep))
        w, d = round(wide, 1), round(max(3.6, wide*deep), 1)
        place = [round(float(v), 1) for v in foot+back*d/2]
        storeys = float(storeys) if '.' in storeys else int(storeys)
        r = index.get(i)
        if r is None:
            r = dict(id=i, name='Dwelling, Fremont', kind='dwelling', built=[1888.3, 1893.5], start=1890.5, guessed='start')
            rows.append(r)
        elif 'koch' in r and r['evidence']['place'] == 'print':
            moved.append(hypot(*np.subtract(r['at'], place)))
        for k in 'wings porches porch bays chimneys x'.split():
            r.pop(k, None)
        r.update(at=place, size=[w, d], turn=NORTH, storeys=storeys, roof='hip' if lies == 'hip' else 'gable', paint=paint,
                 evidence=dict(place='photograph', size='photograph', shape='photograph'), read=1, sources=[UW+'1422', UW+'912'], gone=[1893.5, None],
                 why='Seen in photograph DH of about 1891. Its foot is set on the ground of the scene along the line of sight, good to about 20 m. The hill is as full in DJ of 1893.'
                 + (' Koch draws a house near by.' if 'koch' in r else ''))
        r.pop('ridge', None)
        if lies != 'hip':
            r['ridge'] = 'in' if lies == 'gable' else 'across'
        if i in index and 'guessed' in r:
            r['guessed'] = 'the earliest year'
    for i in BARE:
        index[i]['x'] = 'a house of Koch on ground that photograph DH of about 1891 shows bare'
    later.save('north-shore', rows)
    print(len(HOUSES.strip().splitlines()), 'houses.', f'Those of Koch moved {np.median(moved):.0f} m in the middle, {max(moved):.0f} m at most' if moved else 'All were there')


UW = 'https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/'
SCANS = dict(DH=1422, DI=696, DJ=912, DK=961)
WORDS = dict(
    DH=dict(title='Fremont from Queen Anne Hill · the tannery and the mill', dated='about 1891', library='UW Libraries, UW23887z',
            notes='Fremont some three years after it was platted. The dark building in the lake is the tannery of D. L. Kellogg, and the saw mill of the Fremont Milling Company lies behind it. '
                  'The pale building left of it is a store at the bridge over the outlet of the lake, and the long white front beyond the mill is the Shorey House. '
                  'The library writes about 1890, the back of the print about 1891. The houses on the hill were placed from this picture, good to about 15 m.'),
    DI=dict(title='Fremont from Queen Anne Hill · before the trestle', dated='about 1890', library='UW Libraries, Seattle Photographs 696',
            notes='The same view from a few steps away and a little earlier. The bay before the tannery has no poles of the car line yet, and few logs lie at the mill. '
                  'The library gives 1890 to 1910. The year is a guess.'),
    DJ=dict(title='Fremont from the trestle on Lake Union', dated='1893', library='UW Libraries, UW4411',
            notes='Clarence L. Andrews called it Fremont from the Boulevard. The electric cars to Fremont ran on a trestle along the west shore of the lake, with a plank road on both sides of the tracks. '
                  'The tannery stands in the middle and the hill of Fremont at the right.'),
    DK=dict(title='Logs in Lake Union at Fremont', dated='1892', library='UW Libraries, UW4412',
            notes='Clarence L. Andrews stood on the north shore and looked west to the mills. The stack is that of the planing mill, the small hipped roof the railway station. '
                  'Trains were unloaded on the skids at the right, and the logs rolled down into the lake.'),
)


def write(cams, high, folder):
    """Pictures and entries of the walk."""
    from PIL import Image
    rows = []
    for k, (n, words) in enumerate(WORDS.items()):
        picks = {name: ((*at, high.get(z, z)), seen[n][:2]) for name, at, z, seen in MARKS if n in seen}
        r = entry(n, cams[n], picks, size=SIZE[n], source=UW+str(SCANS[n]), first=-701-100*k, **words)
        with Image.open(folder/f'seattle-{SCANS[n]}.jpg') as im:
            assert im.size == SIZE[n], im.size
            im = im.convert('RGB')
            im.save(PUBLIC/f'survey/later/{n}.jpg', quality=88, optimize=True)
            r['size'] = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=78)
        rows.append(r)
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in WORDS]+rows
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')
    print({r['letter']: r['rms'] for r in rows}, 'errors at 900 wide')


def main():
    cams, high, sd, cost = solve()
    print(f'cost {cost:.1f}')
    for i, (n, p) in enumerate(cams.items()):
        e = [hypot(*d) for _, m, _, _, d, _ in misses(cams, high) if m == n]
        print(n, p.round(3).tolist(), '+-', sd[7*i:7*i+3].round(1).tolist(), f'mean {np.mean(e):.1f} px of {len(e)} marks')
    for name, n, _, _, d, e in misses(cams, high):
        if hypot(*d) > 3:
            print('  ', n, name, d.round(1).tolist())
    for (k, z), s in zip(high.items(), sd[28:]):
        print(f'  {k:12s}{z:8.2f} +- {s:.1f}')
    return cams, high


if __name__ == '__main__':
    if sys.argv[1:] == ['houses']:
        houses()
    else:
        found = main()
        if sys.argv[1:]:
            write(*found, Path(sys.argv[1]))
