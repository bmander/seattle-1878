"""The cameras of two close photographs of houses that DR and DT show from the water tower.

    python3 -m seattle.fits.fit_water_tower_close            the solution
    python3 -m seattle.fits.fit_water_tower_close FOLDER     the same, and the entries HC and HD of the walk

HC is 1016 and 1020 to 1024 Columbia from the street, HD the house of the Campbells on Boren. FOLDER holds the
scans of Paul Dorpat as hc.jpg (2000 px wide) and hd.jpg (1200 px wide). The plan comes from the Sanborn map of
1893, and the heights from DR and DT. Each may stray as far as its freedom below. The upright edges in HC stand
upright and its horizon lies low on the plate, so the lens was raised, and the place it points to is solved too. In HD the porch
floor is seen on its edge, so the eye is held near its height."""
import json
import sys
from math import atan2
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread, tied
from seattle.paths import DATA, PUBLIC

SIZE = dict(HC=(2000, 1154), HD=(1200, 799))

# ---- HC. Metres of the scene, with a guess and its freedom.
ROW = dict(back=(-400.5, .3), east=(625.9, .25), bump=(-406.1, .3), cut=(-410.4, .3), front=(-411.3, .3), shift=(0, .3), over=(.62, .15),
           eave=(47.5, .15), boards=(47.4, .2), foot=(42.1, .3), eave2=(47.95, .15), stack=(50.2, .3))


def row_marks(s):
    """Name, place, pixel."""
    south, west, floor, k = -408.8, 619.4, 41.9, s['shift']
    return [
        ('1016, south-west corner, foot of the boards', (west, south, floor), (630.6, 827.5)),
        ('1016, south-east corner, foot of the boards', (s['east'], south, floor), (933.8, 832.5)),
        ('1016, south-west corner, under the frieze', (west, south, s['boards']), (627.5, 421)),
        ('1016, north-west corner, under the frieze', (west, s['back'], s['boards']), (238, 476)),
        ('1016, south-east corner, under the frieze', (s['east'], south, s['boards']), (932.5, 484)),
        ('1016, eave, south-west', (west-s['over'], south-s['over'], s['eave']), (627.5, 374)),
        ('1016, eave, north-west', (west-s['over'], s['back']+s['over'], s['eave']), (180.6, 443)),
        ('1016, eave, south-east', (s['east']+s['over'], south-s['over'], s['eave']), (987, 459)),
        ('1016, porch, west post', (619.6, -410.5, 41.8), (730.6, 834)),
        ('1016, porch, east post', (s['east']+1.45, -410.5, 41.8), (1063.8, 843)),
        ('1020, corner of the west bay, foot', (630.9+k, s['bump'], s['foot']), (990.5, 810.5)),
        ('1020, corner of the west bay, eave', (630.9+k, s['bump'], s['eave2']), (990.5, 499)),
        ('1020, south-west corner, foot', (631.4+k, s['cut'], s['foot']), (1177.9, 813)),
        ('1020, south-west corner, eave', (631.4+k, s['cut'], s['eave2']), (1176.3, 485)),
        ('1020, front, west end, foot', (632.5+k, s['front'], s['foot']), (1247.4, 813)),
        ('1020, front, east end, foot', (635.1+k, s['front'], s['foot']), (1318.4, 815)),
        ('1024, south-east corner, foot', (652.6+k, s['cut'], s['foot']), (1629, 825)),
    ]


# ---- HD, the house of the Campbells.
CAMPBELL = dict(floor=(52.4, .2), eave=(59.35, .15), peak=(61.65, .15), wing=(58, .4), ridge=(61.1, .5), stack=(62.8, .8), sill=(53.2, .4), head=(55.5, .4),
                north=(-638.3, .3), south=(-648.5, .3), corner=(-644.1, .3), over=(.55, .15), flue=(-641.2, .8), gable=(.4, .2))


def campbell_marks(s):
    x = 727.0
    return [
        ('gable, north corner, floor', (x, s['corner'], s['floor']), (697, 430)),
        ('gable, south corner, floor', (x, s['south'], s['floor']), (885, 430)),
        ('gable, peak', (x-s['over'], (s['corner']+s['south'])/2, s['peak']+.3), (795, 3)),
        ('gable, eave, north', (x-s['over'], s['corner']+.55, s['eave']-.15), (671, 122)),
        ('gable, eave, south', (x-s['over'], s['south']-.55, s['eave']-.15), (917, 128)),
        ('lower window, sill', (x, s['south']+2.2, s['sill']), (790, 393)),
        ('lower window, head', (x, s['south']+2.2, s['head']), (790, 291)),
        ('porch, north post, foot', (x+.3, s['north']-.1, s['floor']), (424, 418)),
        ('porch, middle post, foot', (x+.3, (s['north']+s['corner'])/2, s['floor']), (558, 420)),
        ('house, north corner, eave', (x+2.1-.4, s['north']+s['gable'], s['wing']), (388, 189)),
        ('house, ridge, north end', (x+4.9, s['north']+s['gable'], s['ridge']), (411, 82)),
        ('chimney, top', (x+4.9, s['flue'], s['stack']), (583, 22)),
        ('bay, south-west corner, foot', (x+2.1, s['south']-1, s['floor']), (917, 415)),
    ]


def solve(marks, shape, size, starts, raised=False, stand=None):
    def parts(q):
        s, tie = tied(q[8:], shape)
        rows = marks(s)
        d = project(q[:7], np.array([r[1] for r in rows]), size, (.5, q[7]))-[r[2] for r in rows]
        # A camera on its stand is nearly level, and points at the middle of its plate unless the lens was raised.
        return s, rows, d, [q[4]/(.02 if raised else .06), q[5]/.02, 0 if raised else (q[7]-.5)/.001, (q[2]-stand[0])/stand[1] if stand else 0], tie

    def cost(q):
        _, _, d, level, tie = parts(q)
        return np.r_[(d/size[0]*900).ravel(), level, tie]

    found = [least_squares(cost, [*start, .5, *[v[0] for v in shape.values()]], loss='soft_l1', x_scale='jac', max_nfev=3000) for start in starts]
    best = min(found, key=lambda t: t.cost)
    return best, *parts(best.x)[:3]


def look(x, y, z, to, f):
    return [x, y, z, atan2(to[1]-y, to[0]-x), 0, 0, f]


def cameras():
    out = {}
    out['HC'] = solve(row_marks, ROW, SIZE['HC'], [look(x, y, 43, (628, -407), f) for x, y in ((606, -425), (598, -430)) for f in (1500, 2300)], raised=True)
    out['HD'] = solve(campbell_marks, CAMPBELL, SIZE['HD'], [look(x, y, 52.5, (729, -644), f) for x, y in ((700, -644), (695, -650), (705, -640)) for f in (1000, 1600)], stand=(52.7, .5))
    return out


HOUSES = 'https://pauldorpat.com/2015/04/18/seattle-now-then-first-hill-row-houses/'
HILL = 'https://pauldorpat.com/archivepage/seattle-now-then-second-hill-from-first-hill/'
WORDS = dict(
    HC=dict(title='The row at 1020 to 1024 Columbia', dated='about 1891', library='MOHAI, from Paul Dorpat', source=HOUSES,
            notes='The north side of Columbia east of Terry. 1016 stands at the left, and beside it the row of three houses with a pointed roof in its middle. '
                  'The walk is a deck of planks with a drop to the street before it. DR shows the same houses from the water tower. The row was taken down in 1952.'),
    HD=dict(title='The Campbell house on Boren Avenue', dated='about 1895', library='from Paul Dorpat', source=HILL,
            notes='The west front from its lawn. The photograph DT shows the same gable from the water tower, with the name of the family written over it. '
                  'The firs at the left stand north of the house.'),
)


def write(found, folder):
    """Pictures and entries of the walk."""
    from PIL import Image
    rows = []
    for k, (n, words) in enumerate(WORDS.items()):
        r, _, marks, _ = found[n]
        centre = (.5, r.x[7]) if n == 'HC' else None
        q = entry(n, r.x[:7], {m[0]: (m[1], m[2]) for m in marks}, size=SIZE[n], first=-5601-100*k, centre=centre, **words)
        with Image.open(folder/f'{n.lower()}.jpg') as im:
            im = im.convert('RGB').crop((0, 0, *SIZE[n]))
            im.thumbnail((1400, 1400))
            im.save(PUBLIC/f'survey/later/{n}.jpg', quality=86, optimize=True)
            q['size'] = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=78)
        rows.append(q)
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in WORDS]+rows
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')
    print({r['letter']: r['rms'] for r in rows}, 'errors at 900 wide')


def main():
    found = cameras()
    for n, (r, s, rows, d) in found.items():
        sd = spread(r)
        print(n, r.x[:8].round(3).tolist(), '+-', sd[:3].round(1).tolist(), f'rms {np.sqrt((d**2).mean())/SIZE[n][0]*900:.2f} px at 900 wide')
        print('  ', {k: round(float(v), 2) for k, v in s.items()})
        for m, e in zip(rows, d):
            print(f'   {m[0]:48s}', e.round(1).tolist())
    if len(sys.argv) > 1:
        write(found, Path(sys.argv[1]))


if __name__ == '__main__':
    main()
