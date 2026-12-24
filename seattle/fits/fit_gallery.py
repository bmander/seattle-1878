"""The Occidental Grocery and the row beside it, from two near photographs.

    python3 -m seattle.fits.fit_gallery            the solution
    python3 -m seattle.fits.fit_gallery --write    the same, and the camera of I, its points and data/gallery.json
    python3 -m seattle.fits.fit_gallery SCAN       the same, and the entry DF of the walk

DF is the photograph of about 1865 from which A. Curtis and T. W. Prosch both copied: Kellogg's drug
store on the street and the gallery of E. M. Sammis over it. SCAN is the copy of Paul Dorpat,
https://pauldorpat.com/wp-content/uploads/2015/10/kellogg-bro-druggists-on-mill-street-early-web.jpg
I shows the same building about 1880, with its row to the east.

DF has no surveyed point, and the Viewfinder pose of I leaves ten metres between its walls and the lots
of 1884. So the building, the row and both cameras come out together. The guesses are the lots 18 to 23
of the Sanborn map of 1884, and the freedom of each is what the drawing of that map leaves open. E, K, A
and L keep their poses. They see the roof, the chimneys and the corner from other sides and hold the
heights, which two near photographs from the same street would not.

Sizes are metres in the frame of pioneer_place.py: u east along Mill Street, v north. On the building s
runs east from its northwest corner along the front, and t south along the west wall."""
import json
import sys
from math import atan2, cos, degrees, pi, sin

import numpy as np
from scipy.optimize import least_squares

from seattle.builders import pioneer_place as street
from seattle.cameras import GALLERY, NONE, Camera, store
from seattle.fits import fit_kikisoblu
from seattle.paths import DATA, PUBLIC
from seattle.viewfinder import photos

SIZE = (1000, 644)
ARTICLE = 'https://pauldorpat.com/2015/10/08/seattle-now-then-mill-street-near-pioneer-square/'
OUT = DATA/'gallery.json'

# Guess and freedom.
GUESS = dict(
    # The building: its corner, turn, width, the depth of the hipped block, floor, eave, its overhang and
    # half the depth of its fascia, the ridge and the two ends of the ridge.
    u=(52.5, .5), v=(-10.6, .3), turn=(0, .02), wide=(9.3, .35), deep=(11.8, 3), floor=(-51.32, .15), eave=(-45.55, .4), over=(.35, .15),
    ridge=(-42.5, 1), front=(4.6, 1.5), back=(8, 2),
    # Upstairs, from the east: a sash, the wide window of the studio and another sash. Heads and sills.
    a0=(8.3, .8), a1=(7.4, .8), b0=(5.9, .8), b1=(3.9, .8), c0=(2.2, .8), c1=(1.3, .8),
    sash=(-46.6, .5), sash_sill=(-48.2, .5), studio=(-46.6, .5), studio_sill=(-48.2, .5),
    # The west wall: the door at the head of the stair and two sashes.
    d0=(6, 2), d1=(6.7, 2), door=(-46.6, .5), e0=(7.8, 2), e1=(8.4, 2), f0=(9.8, 2), f1=(10.5, 2), side=(-46.6, .5), side_sill=(-48.2, .6),
    # The chimney of DF, and one before it that was built later: s, t, width and top.
    chimney_s=(4.7, .5), chimney_t=(8, 3), chimney_wide=(.55, .15), chimney_top=(-41.6, .6),
    second_s=(5.2, 1), second_t=(3.6, 1.5), second_wide=(.55, .15), second_top=(-41.4, .6),
    # Lots 20 and 21: west and east wall, top of the parapet and the plane of the front.
    west20=(62.56, .5), east20=(67.75, .5), top20=(-44.4, 1), v20=(-10.5, .4), west21=(67.86, .5), east21=(72.7, .5), top21=(-46, 1), v21=(-10.5, .4),
    cap=(.2, .1),
    # Lot 22, the tall gable, with the overhang of its rake and its chimney from the ridge and the front.
    west22=(74.27, .5), east22=(83.16, .5), eave22=(-43.5, 1), ridge22=(-40.2, 1), v22=(-10.4, .4), rake=(.3, .12),
    chimney22_u=(0, .6), chimney22_v=(5.5, 1.5), chimney22_top=(-39.4, .6),
    # Lot 23: its east wall and the cornice.
    east23=(89.8, .6), top23=(-46.5, 1))

# Pixels of the scans, and an error where it is not the usual one. None where an edge fixes only one of the two.
DF = {
    'west end of the front eave': (600, 150), 'east end of the front eave': (94, 185), 'south end of the west eave': (920, 219),
    'front end of the ridge': (488, 21), 'rear end of the ridge': (687, 79, 4), 'west corner, high': (594, None), 'west corner, foot': (593.5, 588, 3),
    'east corner, high': (126, None), 'east corner, foot': (124, 574, 4), 'rear corner': (898.5, None),
    'a1 head': (222, 210.5), 'a0 head': (184, 212.5), 'a0 sill': (185, 301), 'a1 sill': (222, 300),
    'b0 head': (303.5, 208), 'b1 head': (397, 202), 'b0 sill': (304, 296), 'b1 sill': (397, 292),
    'c0 head': (485, 194), 'c1 head': (528, 190), 'c0 sill': (486, 287), 'c1 sill': (529, 284),
    'd0 head': (742, 221), 'd1 head': (764, 226), 'e0 head': (791, None), 'e1 head': (811, 229), 'f0 head': (849, 237), 'f1 head': (868, 240), 'f1 sill': (868, 324),
    'chimney, east side': (659, None), 'chimney, near side': (680, None), 'chimney, west side': (689, None), 'chimney': (678, 26, 2),
}
I = {
    'west end of the front eave': (1432, 333), 'east end of the front eave': (920, 425), 'front end of the ridge': (1412, 178), 'west corner, high': (1435, None), 'east corner, high': (956, None),
    'a1 head': (1048, 445), 'a0 head': (1009.5, 450.5), 'a0 sill': (1012, 565), 'a1 sill': (1049, 561),
    'b0 head': (1129, 434), 'b1 head': (1216, 420.5), 'b0 sill': (1135, 551), 'b1 sill': (1218.5, 542), 'c0 head': (1311, None, 6), 'c1 head': (1360, None, 6),
    'd0 head': (1722, 422), 'd1 head': (1767, 425),
    'second chimney, east side': (1357, None), 'second chimney, near side': (1379, None), 'second chimney, west side': (1391, None), 'second chimney': (1378, 110),
    'chimney, east side': (1724, None), 'chimney': (1746, 172, 5),
    '20, west end of the cornice': (921, 335), '20, east end of the cornice': (713, 384), '20, west wall': (910, None), '20, east wall': (727, None),
    '21, west end of the cornice': (706, 449), '21, east end of the cornice': (541, 474), '21, west wall': (704, None), '21, east wall': (551, None),
    '22, peak': (383, 222), '22, west eave': (496, 361), '22, east eave': (289, 410), '22, west wall': (521, None), '22, east wall': (309, None), '22, chimney': (637, 208, 4),
    '23, east end of the cornice': (163, 514, 5), '23, east wall': (182, None),
}
E = {
    'west end of the front eave': (None, 443, 3), 'east end of the front eave': (436, 441, 3), 'south end of the west eave': (645, 449, 4), 'front end of the ridge': (530, 395, 4),
    'rear end of the ridge': (588, 399, 4), 'west corner, high': (551.5, None, 3), 'chimney': (580, 386, 3), 'second chimney': (523, 381, 3),
    'd1 head': (596, 453, 3), 'e0 head': (604, None, 3), 'f0 head': (620, None, 3),
}
# What K, A and L sight, by the number of the surveyed point.
POINTS = {227: '22, peak', 171: '22, chimney', 278: 'second chimney, middle', 277: 'chimney, middle', 281: 'west end of the front eave', 282: '23, northeast corner'}
HELD = 'KAL'
FURNITURE = 110.7
TOP282 = next(m['xyz'][2] for r in photos.values() for m in r['marks'] if m['i'] == 282)

# What only DF or I shows, on a plane that the fit gives. (letter, plane, pixels)
FRONT = {  # DF, the shops: pixels on the front wall
    'variety door': ((162, 400), (237, 571)), 'first box window': ((280, 401), (350, 582)), 'druggist door': ((385, 397), (470, 576)), 'second box window': ((486, 395), (560, 580)),
    'VARIETY STORE.': ((124, 378), (317, 393)), 'KELLOGG & BRO DRUGGISTS': ((353, 348), (502, 387)),
}


def features(q):
    """The points of the pictures in the frame of the street."""
    c, s = cos(q['turn']), sin(q['turn'])

    def at(a, t, h):
        return q['u']+a*c+t*s, q['v']+a*s-t*c, h

    o, w, d, e = q['over'], q['wide'], q['deep'], q['eave']
    out = {
        'west end of the front eave': at(-o, -o, e), 'east end of the front eave': at(w+o, -o, e), 'south end of the west eave': at(-o, d+o, e),
        'front end of the ridge': at(w/2, q['front'], q['ridge']), 'rear end of the ridge': at(w/2, q['back'], q['ridge']),
        'west corner, high': at(0, 0, e-.5), 'west corner, foot': at(0, 0, q['floor']), 'east corner, high': at(w, 0, e-.5), 'east corner, foot': at(w, 0, q['floor']), 'rear corner': at(0, d, e-1.4),
    }
    for k, head, sill in (('a', 'sash', 'sash_sill'), ('b', 'studio', 'studio_sill'), ('c', 'sash', 'sash_sill')):
        for i in '01':
            out[k+i+' head'], out[k+i+' sill'] = at(q[k+i], 0, q[head]), at(q[k+i], 0, q[sill])
    for k, head in (('d', 'door'), ('e', 'side'), ('f', 'side')):
        for i in '01':
            out[k+i+' head'], out[k+i+' sill'] = at(0, q[k+i], q[head]), at(0, q[k+i], q['side_sill'])
    for name, k in (('chimney', 'chimney'), ('second chimney', 'second')):
        a, t, r, top = q[k+'_s'], q[k+'_t'], q[k+'_wide']/2, q[k+'_top']
        out |= {name: at(a-r, t-r, top), name+', near side': at(a-r, t-r, top-.7), name+', east side': at(a+r, t-r, top-.7), name+', west side': at(a-r, t+r, top-.7), name+', middle': at(a, t, top)}
    for k in ('20', '21'):
        a, b, z, v, r = q['west'+k], q['east'+k], q['top'+k], q['v'+k], q['cap']
        out |= {k+', west wall': (a, v, z-.8), k+', east wall': (b, v, z-.8), k+', west end of the cornice': (a-r, v+r, z), k+', east end of the cornice': (b+r, v+r, z)}
    a, b, v, r, z = q['west22'], q['east22'], q['v22'], q['rake'], q['eave22']
    out |= {'22, peak': ((a+b)/2, v+r, q['ridge22']), '22, west eave': (a-r, v+r, z), '22, east eave': (b+r, v+r, z), '22, west wall': (a, v, z-1.5), '22, east wall': (b, v, z-1.5),
            '22, chimney': ((a+b)/2+q['chimney22_u'], v-q['chimney22_v'], q['chimney22_top'])}
    b, z = q['east23'], q['top23']
    return out | {'23, east wall': (b, -10.3, z-.8), '23, east end of the cornice': (b+.1, -10, z), '23, northeast corner': (b, -10.3, TOP282)}


def scene(p):
    """From the frame of the street to that of the walk."""
    p = np.atleast_2d(np.asarray(p, float))
    c, s = cos(street.angle), sin(street.angle)
    return p@np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])+[*street.world(0, 0), 0]


def soft(z):
    """An error beyond twice its size counts for less than its square."""
    a = np.abs(z)
    return np.where(a > 2, np.sign(z)*2*np.sqrt(2*np.sqrt(1+np.minimum(a, 1e6)**2/4)-2+1e-12), z)


# Freedom of the camera of I: the pose of the Viewfinder is far off here.
FREE = np.array([4, 4, .8, .1, .1, .03, .15])
STEP = np.array([10, 10, 1, 1, .1, .02, .3])


def solve():
    names = list(GUESS)
    n, middle, freedom = len(names), *np.array(list(GUESS.values())).T
    fixed = {k: Camera(k) for k in 'E'+HELD}
    sighted = {k: [(i, obs) for i in POINTS if (obs := fixed[k].sighted(i)) is not None] for k in HELD}
    guess = np.r_[scene((40, 12, -50.3))[0], street.angle, 0, 0, np.log(1600)]

    def cameras(x):
        d = x[n:n+7]*STEP
        p = guess+np.r_[scene((d[0], d[1], 0))[0][:2]-scene((0, 0, 0))[0][:2], d[2:]]
        return np.r_[p[:6], np.exp(p[6])], Camera('I', x[n+7:]*FREE)

    def misses(x, all=False):
        q = dict(zip(names, middle+x[:n]*freedom))
        p, near = cameras(x)
        made = features(q)
        errors = {}
        for letter, picks, usual, seen in (('DF', DF, 1.5, lambda at: fit_kikisoblu.project(p, at, SIZE)), ('I', I, 3, near.project), ('E', E, 2, fixed['E'].project)):
            at = seen(scene([made[k] for k in picks]))
            errors[letter] = [(k, j, at[i, j]-o[j], o[2] if len(o) > 2 else usual) for i, (k, o) in enumerate(picks.items()) for j in (0, 1) if o[j] is not None]
        for letter in HELD:
            camera = fixed[letter]
            at = camera.project(scene([made[POINTS[i]] for i, _ in sighted[letter]]))*camera.scale
            errors[letter] = [(i, j, at[k, j]-o[j]*camera.scale, 3) for k, (i, o) in enumerate(sighted[letter]) for j in (0, 1)]
        if all:
            return errors
        z = np.nan_to_num([d/w for rows in errors.values() for *_, d, w in rows], nan=1e3)
        return np.r_[soft(z), x[:n], x[n+7:], p[5]/.01, p[4]/.15]

    x = np.zeros(n+14)
    x[n+3] = (-2.6+pi/2)
    best = least_squares(misses, x, x_scale='jac', max_nfev=300)
    p, near = cameras(best.x)
    sd = fit_kikisoblu.spread(best)
    return dict(zip(names, middle+best.x[:n]*freedom)), p, near, misses(best.x, True), dict(zip(names, sd[:n]*freedom)), sd[n:n+7]*STEP, sd[n+7:]*FREE


def on(origin, ray, u=None, v=None):
    """Where a ray meets a plane along or across the street, in its frame."""
    o = np.r_[street.local(*origin[:2]), origin[2]]
    d = np.r_[street.local(*(np.add(origin, ray)[:2])), origin[2]+ray[2]]-o
    return o+d*((u-o[0])/d[0] if v is None else (v-o[1])/d[1])


def rail(near):
    """The two ends of the balcony's rail, sighted in I and in K, A, E and L where they mark it."""
    out = {}
    for i in (279, 280):
        rays = []
        for camera in (near, *(Camera(k) for k in 'EKAL')):
            if (o := camera.sighted(i)) is not None:
                at, d = camera.rays(np.array(o[0]), np.array(o[1]))
                rays.append((camera, o, at, d))
        t = least_squares(lambda x: np.concatenate([(c.project(x)-o)*c.scale/2 for c, o, *_ in rays]), near.position+rays[0][3]*20)
        out[i] = t.x, {c.letter: np.round((c.project(t.x)-o)*c.scale, 1).tolist() for c, o, *_ in rays}
    return out


def main():
    q, p, near, errors, sd, sp, si = solve()
    made = features(q)
    print('building and row', {k: (round(float(a), 2), round(float(sd[k]), 2)) for k, a in q.items()})
    print('DF camera', np.round(street.local(*p[:2]), 2), round(p[2], 2), '±', np.round(sp[:3], 2), 'tilt and roll', np.round(np.degrees(p[4:6]), 2), 'field', round(degrees(2*atan2(500, p[6])), 1))
    print('I correction', near.correction.round(4), 'at', np.round(street.local(*near.position[:2]), 2), 'surveyed points', round(near.uncorrected().miss(), 2), 'to', round(near.miss(), 2))
    for k, rows in errors.items():
        d = np.array([r[2] for r in rows])
        print(k, 'rms', round(float(np.sqrt(np.mean(d**2))), 2), 'worst', [(r[0], 'xy'[r[1]], round(float(r[2]), 1)) for r in sorted(rows, key=lambda r: -abs(r[2]))[:3]])
    ends = rail(near)
    for i, (at, off) in ends.items():
        print('rail', i, np.round([*street.local(*at[:2]), at[2]], 2), off)
    shops = {}
    for name, picks in FRONT.items():
        a, b = [on(p[:3], fit_kikisoblu.ray(p, e, SIZE), v=q['v']) for e in picks]
        shops[name] = [round(float(e), 2) for e in (b[0]-q['u'], a[0]-q['u'], b[2], a[2])]
    print('shops of 1865: west and east edge from the west corner, foot and head', shops)

    if '--write' in sys.argv:
        places = {i: scene(made[k])[0] for i, k in POINTS.items()} | {i: at for i, (at, _) in ends.items()}
        # The furniture store across South Second is not part of the fit. Its west wall, between the
        # surveyed ends of its parapet, holds the window that I and K sight at its upper right corner.
        places[177] = scene(on(*near.rays(*np.array(near.sighted(177))), u=FURNITURE))[0]
        assert set(places) == GALLERY
        store({'I': near}, {'I': si}, places)
        OUT.write_text(json.dumps({k: round(float(a), 3) for k, a in q.items()}, indent=1)+'\n')
    for scan in sys.argv[1:]:
        if not scan.startswith('--'):
            entry(p, made, scan)


WORDS = dict(
    title='Kellogg’s drug store and the gallery of Sammis', dated='about 1865', library='from Paul Dorpat',
    notes='The building that was the Occidental Grocery in 1878, some thirteen years earlier. A. S. Pinkham had the variety store and Gardner and David Kellogg the drug store. '
          'E. M. Sammis had his gallery upstairs. The skylight in the roof, the wide window and the boarded stair in the alley are its. '
          'Sammis made the only known photograph of Chief Seattle. Paul Dorpat wrote that this was in an earlier studio, at Main Street and Commercial, so it may not have been here. '
          'The building was refined from this picture and from I, so it fits by itself.')


def entry(p, made, scan):
    from PIL import Image
    picks = {k: (scene(made[k])[0], o[:2]) for k, o in DF.items() if o[0] is not None and o[1] is not None}
    row = fit_kikisoblu.entry('DF', p, picks, size=SIZE, source=ARTICLE, first=-601, **WORDS)
    with Image.open(scan) as im:
        assert im.size == SIZE, im.size
        im = im.convert('RGB')
        im.save(PUBLIC/'survey/later/DF.jpg', quality=90, optimize=True)
        row['size'] = im.size
        im.thumbnail((248, 170))
        im.save(PUBLIC/'survey/thumb/DF.jpg', quality=78)
    print('DF', row['rms'], 'at 900 wide')
    path = DATA/'later/photographs.json'
    rows = [q for q in json.loads(path.read_text())['photos'] if q['letter'] != 'DF']+[row]
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in rows)+'\n]}\n')


if __name__ == '__main__':
    main()
