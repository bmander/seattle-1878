"""The cameras of two photographs of the house at Summit Avenue and Columbia Street, later the Otis Hotel.

    python3 -m seattle.fits.fit_summit_columbia            the solution
    python3 -m seattle.fits.fit_summit_columbia FOLDER     the same, and the entry KH of the walk

KH is Asahel Curtis's view up Summit from the crossing, from the south-west. The other, imlsmohai 3423 of the Museum
of History and Industry, looks from the north-west and only helps here: it ties the heights and gives the bay at the
north-west corner. FOLDER holds the scan of Paul Dorpat as kh.jpg (1200 px wide).

Both share the sizes of the house. Its plan comes from the Sanborn map of 1893 and each line may stray as far as its
freedom below. The heights are free. They hang on the two eyes, which stand a man's height over the street of the scene.
The horizon lies low on both plates, so the place the lens points to is solved too."""
import json
import sys
from math import atan2
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread, tied
from seattle.paths import DATA, PUBLIC

SIZE = dict(KH=(1200, 819), mohai=(640, 434))
WEIGHT = dict(KH=1, mohai=1.3)
EYE = dict(KH=(51.95, .3), mohai=(52, .6))

# Metres of the scene, with a guess and its freedom.
HOUSE = dict(
    # The tower: its four walls, the eave over them, and its courses from the top down.
    tower_w=(876.6, .2), tower_e=(881.1, .25), tower_n=(-398.85, .2), tower_s=(-403.25, .2), over=(.9, .3),
    peak=(64.5, 2), eave=(62.3, 2), frieze=(62, 2), impost=(60.5, 2), belt3=(58, 2), belt2=(55.5, 2), belt1=(54.5, 2),
    # The house beside it, and the bay at its south-west corner: square below, with cut corners above.
    west=(880.1, .2), south=(-408.1, .2), bay_w=(881.5, .2), bay_s=(-408.9, .2), cut=(882.5, .5),
    slate=(60.5, 2), inset=(.4, .3), cornice=(57.5, 2), sill2=(56, 2), lintel=(54.5, 2), sill=(52.4, 2), table=(51.7, 1.5), lawn=(50.9, .8), deck=(51.7, 1.5),
    # The bay at the north-west corner.
    north_w=(877.7, .2), north_s=(-394.9, .2), north_n=(-393.4, .2), north=(-392.8, .2), north_c=(878.3, .3), north_e=(879.6, 1), top=(60.7, 2),
)


def from_south(s):
    """Name, place, pixel. In Curtis's view."""
    w, e, n, f = s['tower_w'], s['tower_e'], s['tower_n'], s['tower_s']
    return [
        ('tower, south-west corner, frieze', (w, f, s['frieze']), (796, 9.5)),
        ('tower, north-west corner, frieze', (w, n, s['frieze']), (735.5, 59.5)),
        ('tower, south-east corner, frieze', (e, f, s['frieze']), (963, 19.5)),
        ('tower, tip of the eave, north-west', (w-s['over'], n+s['over'], s['eave']), (705, 52)),
        ('tower, south-west corner, foot of the arch', (w, f, s['impost']), (796, 76)),
        ('tower, north-west corner, foot of the arch', (w, n, s['impost']), (735, 118.5)),
        ('tower, south-east corner, foot of the arch', (e, f, s['impost']), (963, 84)),
        ('tower, south-west corner, course at the second floor', (w, f, s['belt2']), (798, 291)),
        ('house, south-west corner, cornice', (s['west'], s['south'], s['cornice']), (1037.5, 153.5)),
        ('bay, west end, cornice', (s['bay_w'], s['south'], s['cornice']), (1096, 156.5)),
        ('bay, corner of the front, cornice', (s['cut'], s['bay_s'], s['cornice']), (1176, 148)),
        ('house, south-west corner, top of the mansard', (s['west']+s['inset'], s['south']+s['inset'], s['slate']), (1050, 33.5)),
        ('bay, south-west corner, lintel', (s['bay_w'], s['bay_s'], s['lintel']), (1126, 307.5)),
        ('bay, west end, lintel', (s['bay_w'], s['south'], s['lintel']), (1096, 316)),
        ('bay, south-west corner, sill', (s['bay_w'], s['bay_s'], s['sill']), (1126, 410)),
        ('bay, west end, sill', (s['bay_w'], s['south'], s['sill']), (1096, 412)),
        ('bay, south-west corner, sill of the second floor', (s['bay_w'], s['bay_s'], s['sill2']), (1125.5, 257.5)),
        ('bay, south-west corner, water table', (s['bay_w'], s['bay_s'], s['table']), (1126, 445)),
        ('bay, south-west corner, lawn', (s['bay_w'], s['bay_s'], s['lawn']), (1126, 482)),
        ('porch, south-west corner, foot of the white board', (w, f, s['deck']), (797, 468)),
        ('porch, at the north-west corner of the tower', (w, n, s['deck']), (736, 470)),
    ]


def from_north(s):
    """The same in the view of the Museum of History and Industry."""
    w, e, n, f, o = s['tower_w'], s['tower_e'], s['tower_n'], s['tower_s'], s['over']
    rows = [
        ('tower, north-west corner, frieze', (w, n, s['frieze']), (549, 167)),
        ('tower, south-west corner, frieze', (w, f, s['frieze']), (578.5, 172.5)),
        ('tower, north-east corner, frieze', (e, n, s['frieze']), (507.5, 174.5)),
        ('tower, peak', ((w+e)/2, (n+f)/2, s['peak']), (542, 143)),
        ('tower, eave, north-west', (w-o, n+o, s['eave']), (549, 162)),
        ('tower, eave, south-west', (w-o, f-o, s['eave']), (589, 169)),
        ('tower, eave, north-east', (e+o, n+o, s['eave']), (497, 171)),
    ]
    for name, size, at_n, at_s in (('course under the loggia', 'belt3', 215, 219.5), ('course at the second floor', 'belt2', 245, 248),
                                   ('course over the porch', 'belt1', 257, 260), ('foot of the white board', 'deck', 293.5, 295)):
        rows += [(f'tower, north-west corner, {name}', (w, n, s[size]), (549, at_n)), (f'tower, south-west corner, {name}', (w, f, s[size]), (578.7, at_s))]
    for name, at, x, under, over in (('south end', ('north_w', 'north_s'), 502.5, 218, 182.5), ('west corner', ('north_w', 'north_n'), 490.7, 215.5, 180),
                                     ('north corner', ('north_c', 'north'), 476, 215.5, 180), ('north wall', ('north_e', 'north'), 464, 218.5, 183)):
        rows += [(f'north bay, {name}, cornice', (s[at[0]], s[at[1]], s['cornice']), (x, under)), (f'north bay, {name}, top', (s[at[0]], s[at[1]], s['top']), (x, over))]
    return rows


MARKS = dict(KH=from_south, mohai=from_north)


def parts(q):
    """The sizes, what each picture shows with the distance to it, and everything that the solution keeps small."""
    s, tie = tied(q[16:], HOUSE)
    out, cost = {}, []
    for k, (name, marks) in enumerate(MARKS.items()):
        c, rows = q[8*k:8*k+8], marks(s)
        d = project(c[:7], np.array([r[1] for r in rows], float), SIZE[name], (.5, c[7]))-[r[2] for r in rows]
        out[name] = c, rows, d
        cost += [*(d*WEIGHT[name]).ravel(), c[4]/.01, c[5]/.01, (c[2]-EYE[name][0])/EYE[name][1]]
    return s, out, np.r_[cost, tie]


def look(x, y, to, f, middle):
    return [x, y, 51.9, atan2(to[1]-y, to[0]-x), 0, 0, f, middle]


def solve():
    found = []
    for x, y, f in ((863, -435, 1200), (866, -430, 1050)):
        for u, v, g in ((848, -370, 700), (840, -360, 900)):
            start = [*look(x, y, (x+2, 0), f, .63), *look(u, v, (882, -393), g, .68), *[a for a, _ in HOUSE.values()]]
            found.append(least_squares(lambda q: parts(q)[2], start, loss='soft_l1', x_scale='jac', max_nfev=600))
    return min(found, key=lambda t: t.cost)


WORDS = dict(
    title='Summit Avenue north from Columbia Street', dated='about 1903', library='Asahel Curtis, from Paul Dorpat',
    source='https://pauldorpat.com/2017/08/19/seattle-now-then-swedish-hospital-1929/',
    notes='From the crossing. At the right the great house of the map of 1893, by then the Otis, a boarding house. Its tower has a porch below and an open loggia on top. '
          'The wooden wing with the second tower and the brick wing beyond it are later than the map. So are the walks, the poles and the conifer.')


def write(best, folder):
    """The picture and its entry in the walk."""
    from PIL import Image
    c, rows, _ = parts(best.x)[1]['KH']
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] != 'KH']
    first = min(m['i'] for q in photos for m in q['marks'])
    q = entry('KH', c[:7], {m[0]: (m[1], m[2]) for m in rows}, size=SIZE['KH'], first=first//100*100-1, centre=(.5, c[7]), **WORDS)
    with Image.open(folder/'kh.jpg') as im:
        im = im.convert('RGB')
        im.save(PUBLIC/'survey/later/KH.jpg', quality=88, optimize=True)
        q['size'] = im.size
        im.thumbnail((248, 170))
        im.save(PUBLIC/'survey/thumb/KH.jpg', quality=78)
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(p, ensure_ascii=False) for p in [*photos, q])+'\n]}\n')
    print('KH', q['rms'], 'px at 900 wide')


def main():
    best = solve()
    s, out, _ = parts(best.x)
    sd = spread(best)
    for name, (c, rows, d) in out.items():
        print(name, c.round(3).tolist(), f'rms {np.sqrt((d**2).mean()):.2f} px')
        for m, e in zip(rows, d):
            print(f'   {m[0]:56s}', e.round(1).tolist())
    print({k: (round(float(v), 2), round(float(e), 2)) for (k, v), e in zip(s.items(), sd[16:])})
    if len(sys.argv) > 1:
        write(best, Path(sys.argv[1]))


if __name__ == '__main__':
    main()
