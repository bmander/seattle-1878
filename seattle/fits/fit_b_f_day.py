"""The cameras of three photographs of Fremont by Asahel Curtis, and the heights of the B. F. Day School.

    python3 -m seattle.fits.fit_b_f_day            the solution
    python3 -m seattle.fits.fit_b_f_day FOLDER     the same, and the entries FH, FI and FJ of the walk

FH and FI are two plates from one spot on Queen Anne Hill in 1902, side by side. FJ is the east front
of the school from a height across Linden Avenue. FOLDER holds the scans of the University of
Washington as curtis-1400.jpg, 1401 and 1524
(https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1400).

FJ is solved first, on the plan of the school in the atlas of 1908. It gives the windows, the eave and
the chimneys. The pair is solved with one eye and one lens and two directions. Its marks are the
eaves of the school, the feet of houses on the maps of 1893 and 1908, the trestle of the railway in the
lake, the shore of the lake, and what both plates show at their common edge.

The ground on the far shore is known on a coarse grid only, and the churches of Edgewater come out some
seven pixels high. With other weights for these marks the eye moves by up to 50 m along the slope.
None of them says how high it is above the ground. The stumps and trunks before it do: they come out as
thick as in life, half a metre to a metre, when it stands some seven metres over the ground of the walk,
and a fifth of that at two. The coarse grid may miss a brow there, or he stood on a stump or a log."""
import json
import sys
from math import atan2
from pathlib import Path

import numpy as np
from scipy.interpolate import RegularGridInterpolator
from scipy.optimize import least_squares

from seattle.fits.fit_fremont import LAKE, curve, relief
from seattle.free_camera import entry, project, ray, spread, tied
from seattle.houses import shore
from seattle.paths import DATA, PUBLIC

# The scans end in a white strip, which is not counted here.
SIZE = dict(FH=(768, 625), FI=(768, 694), FJ=(768, 512))
# The school on the atlas: its middle, the way north along Linden Avenue and the way east out of its front.
MIDDLE, NORTH, EAST = np.array([1858.8, 4993.75]), np.array([.518, .8554]), np.array([.8554, -.518])
LONG, WIDE = 48.5, 33
BELT = 1.0  # height of the course of stone over the basement


def school(east, north, z):
    """A place in metres east and north of the middle of the school, and above the course over its basement."""
    return (*(MIDDLE+EAST*east+NORTH*north), BELT+z)


# ---- FJ, the portrait. Heights over the course of stone, sizes in metres, with a guess and its freedom.
SHAPE = dict(end=(19.2, .8), back=(5.7, .8), over=(.85, .3), sill1=(.8, .5), top1=(3.8, .8), sill2=(5.6, .8), top2=(8.6, .8), eave=(11, 1), link=(10, 1.2),
             rise=(5, 2), stack=(19, 3))


def portrait_marks(s):
    """Name, metres east and north of the middle, height, pixel, and its error across and up."""
    e, n0, n1, d, o = WIDE/2, -LONG/2, LONG/2, s['end'], s['over']
    a, b = n0+d, n1-d
    rows = [
        ('south-east corner, head of the upper windows', e, n0, s['top2'], (129, 252), (.8, 1)),
        ('south-east corner, course over the basement', e, n0, 0, (127.5, 339.3), (1, 1)),
        ('south half, inner corner, course over the basement', e, a, 0, (302.5, 341.5), (1, 1)),
        ('south half, inner corner, head of the upper windows', e, a, s['top2'], (303.8, 250), (.8, 1)),
        ('back of the recess, south corner', e-s['back'], a, s['top2'], (319.5, 250), (1.2, 9)),
        ('north half, inner corner, course over the basement', e, b, 0, (402, 344.5), (1.2, 2)),
        ('north half, inner corner, head of the upper windows', e, b, s['top2'], (404, 248), (.8, 1)),
        ('north-east corner, course over the basement', e, n1, 0, (613.3, 346), (1.2, 3)),
        ('north-east corner, head of the upper windows', e, n1, s['top2'], (615, 246), (.8, 1)),
        ('eave, south-east corner', e+o, n0-o, s['eave'], (115.5, 229.5), (1, 1)),
        ('eave, inner corner of the south half', e+o, a+o, s['eave'], (307.5, 225.6), (1, 1)),
        ('eave, inner corner of the north half', e+o, b-o, s['eave'], (395, 223), (1, 1)),
        ('eave, north-east corner', e+o, n1+o, s['eave'], (627.5, 218.3), (1, 1)),
        ('eave over the entry, south end', e-s['back']+o, a+o, s['link'], (323, 238.5), (9, 1)),
        ('eave over the entry, north end', e-s['back']+o, b-o, s['link'], (396, 236), (9, 1)),
        ('peak of the north roof', e-d/2, (b+n1)/2, s['eave']+s['rise'], (497.5, 187.5), (2.5, 2)),
        ('chimney of the south half', e-1.3, (n0+a)/2, s['stack'], (216.5, 151), (3, 1.5)),
        ('chimney of the north half', e-1.3, (b+n1)/2, s['stack'], (506, 136.5), (3, 1.5)),
    ]
    for (kind, z), at in zip((('sill of the lower windows', 'sill1'), ('head of the lower windows', 'top1'), ('sill of the upper windows', 'sill2')),
                             ((327.8, 330, 332.3, 334), (297.5, 297.5, 298.5, 299), (280.7, 280, 280, 280))):
        for (where, n, u), v in zip((('south-east corner', n0, 128), ('south half, inner corner', a, 303), ('north half, inner corner', b, 403), ('north-east corner', n1, 614)), at):
            rows.append((where+', '+kind, e, n, s[z], (u, v), (9, .8)))
    return rows


def portrait():
    def off(q, whole=False):
        s, loose = tied(q[7:], SHAPE)
        rows = portrait_marks(s)
        d = project(q[:7], np.array([school(*r[1:4]) for r in rows]), SIZE['FJ'])-[r[4] for r in rows]
        return (d, rows, s) if whole else np.r_[(d/[r[5] for r in rows]).ravel(), loose, q[4]/.05, q[5]/.02]
    eye = np.array(school(WIDE/2+46, 10, 7))
    start = [*eye, atan2(-EAST[1], -EAST[0])+.15, .02, 0, 490, *[a for a, _ in SHAPE.values()]]
    r = least_squares(off, start, x_scale=np.r_[[5, 5, 1, .05, .02, .01, 80], [b for _, b in SHAPE.values()]], loss='soft_l1', max_nfev=500)
    return r, *off(r.x, True)


# ---- FH and FI, the pair.
EAVE = 11.5
# Places on the maps of 1908 and 1893 whose foot is seen: name, place, pixel, and its error across and up.
FEET = [
    ('fire station, foot', (1797, 4876), (402, 267.5), (2, 3)),
    ('Baptist church, foot', (1640, 4645), (470, 293), (2, 3)),
    ('Congregational church, foot', (1893, 4555), (646, 282), (2.5, 5)),
    ('Methodist Episcopal church, foot', (1747, 4533), (614, 287), (2.5, 5)),
    ('Shorey House, foot of the south corner', (1537.2, 4517.9), (521, 324.3), (1.5, 1.5)),
]
SCHOOL = [
    ('school, eave at the north corner of the west side', school(-WIDE/2-.85, -LONG/2+19.2+.85, EAVE), (357.2, 253.6), (1.3, 1.2)),
    ('school, eave at the south-east corner', school(WIDE/2+.85, -LONG/2-.85, EAVE), (382.6, 252.6), (1.3, 1.2)),
    ('school, ridge of the south half', school(0, -LONG/2+9.6, EAVE+4.8), (370, 249.3), (6, 1.5)),
]
# The same thing at the right edge of FH and the left edge of FI.
BOTH = [((640.5, 264.5), (6.5, 319)), ((646, 272), (12.5, 327)), ((692, 253), (60, 308)), ((697, 324), (62, 377)), ((710, 287), (76, 343)), ((731, 330), (95, 384))]
RAILS = [(290, 377), (320, 375.5), (350, 374), (380, 372.5), (410, 371)]  # the trestle at the water in FI
SHORE = [(560, 376), (585, 376), (690, 376), (760, 377.5), (700, 367), (750, 368), (660, 356), (700, 359), (740, 361), (763, 363)]
RIDGE = [(20, 250), (60, 248), (100, 247), (140, 241.5)]  # the ground of Phinney Ridge against the sky in FH


def dense(line, step=5):
    return np.array([a+(b-a)*k/n for a, b in zip(line, line[1:]) for n in [max(1, int(np.hypot(*(b-a))/step))] for k in range(n)])


def pair():
    ground = relief()
    xs, ys, h = shore()
    sheet = RegularGridInterpolator((ys, xs), h)
    rails = {r['id']: r for r in json.loads((DATA/'later/ground/railways.json').read_text())}
    line = dense(np.array([p for i in ('T-slse-lakes', 'T-slse-fremont') if i in rails for p in rails[i]['line']], float))
    line = line[(line[:, 0] < 2150) & (line[:, 0] > 1500)]
    line = np.c_[line, LAKE-curve(*line.T)]
    feet = np.array([(*p, ground(*p)[0]) for _, p, *_ in FEET], float).reshape(-1, 3)
    water, away = np.arange(200, 5200, 8.), np.arange(300, 8000, 15.)

    def along(c, u, size, far):
        d = ray(c, (u, size[1]/2), size)
        a = atan2(d[1], d[0])
        return c[0]+far*np.cos(a), c[1]+far*np.sin(a)

    def cams(q):
        return np.r_[q[:6], q[9]], np.r_[q[:3], q[6:9], q[9]]

    def off(q):
        c, e = cams(q)
        parts = []
        for marks, at in ((SCHOOL, np.array([m[1] for m in SCHOOL])), (FEET, feet)):
            parts.append((project(c, at, SIZE['FH'])-[m[2] for m in marks])/[m[3] for m in marks])
        w = project(e, line, SIZE['FI'])
        o = np.argsort(w[:, 0])
        parts.append([(np.interp(u, w[o, 0], w[o, 1])-v)/1.5 for u, v in RAILS])
        for a, b in BOTH:
            parts.append((project(e, c[:3]+ray(c, a, SIZE['FH'])*1000, SIZE['FI'])[0]-b)/.8)
        for u, v in SHORE:
            x, y = along(e, u, SIZE['FI'], water)
            land = sheet((np.clip(y, -9900, 9900), np.clip(x, -9900, 9900))) > 2
            k = np.flatnonzero(land[1:] != land[:-1])
            t = project(e, np.c_[x[k], y[k], LAKE-curve(x[k], y[k])], SIZE['FI'])[:, 1]-v if len(k) else np.array([9.])
            parts.append([t[np.argmin(abs(t))]/2.5])
        for u, v in RIDGE:
            x, y = along(c, u, SIZE['FH'], away)
            ok = (abs(x) < 9900) & (abs(y) < 9900)
            x, y, far = x[ok], y[ok], away[ok]
            z = ground(x, y)
            k = np.argmax((z-c[2])/far)
            parts.append([(project(c, [x[k], y[k], z[k]+1.5], SIZE['FH'])[0, 1]-v)/5])
        stands = ground(q[0], q[1])[0]
        parts.append([q[2]-stands-7, q[5]/.008, q[8]/.008])
        return np.concatenate([np.ravel(p) for p in parts])
    r = least_squares(off, [815, 4069, 29, .708, -.077, -.02, .03, -.05, .03, 901], x_scale=[50, 50, 5, .05, .02, .02, .05, .02, .02, 100], diff_step=1e-4, loss='soft_l1', max_nfev=200)
    c, e = cams(r.x)
    picks = {m[0]: (m[1], m[2]) for m in SCHOOL} | {m[0]: (tuple(p), m[2]) for m, p in zip(FEET, feet)}
    # Marks of the second plate: the church that both have, and the trestle where it stands in the water.
    w = project(e, line, SIZE['FI'])
    right = {'Congregational church, foot': (tuple(feet[2]), (12, 336))}
    for u, v in RAILS[::2]:
        right[f'trestle of the railway at the water, {len(right)}'] = (tuple(line[np.argmin(abs(w[:, 0]-u))]), (u, v))
    return r, dict(FH=c, FI=e), dict(FH=picks, FI=right), ground(*r.x[:2])[0]


UW = 'https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/'
SCANS = dict(FH=1400, FI=1401, FJ=1524)
WORDS = dict(
    FH=dict(title='Fremont from Queen Anne Hill · the B. F. Day School on the hill', dated='1902', library='UW Libraries, A. Curtis 00673',
            notes='Asahel Curtis stood on the north slope of Queen Anne Hill, among the stumps of a forest that was cut a few years before. Fremont lies across the outlet of Lake Union. '
                  'The B. F. Day School is the large pale roof on the sky line, a little left of the middle. The dark firs behind it are those of Woodland Park and the crest of Phinney Ridge, and the slope below them is brush. '
                  'The plate beside it is FI.'),
    FI=dict(title='Lake Union and Edgewater from Queen Anne Hill', dated='1902', library='UW Libraries, A. Curtis 00676',
            notes='The right half of the view FH, from the same spot. The north end of Lake Union, with the trestle of the Seattle, Lake Shore and Eastern Railway in the water. '
                  'The land behind Edgewater is cut over, with lone firs and dead trunks, and the forest begins again on the far ridge.'),
    FJ=dict(title='The B. F. Day School in Fremont', dated='about 1902', library='UW Libraries, A. Curtis 04314',
            notes='The front on Linden Avenue. The left half is the school of 1892 by John Parkinson, the right half and the entry between them were added in 1901 by James Stephen. '
                  'A fence of two white rails goes round the yard, and young street trees stand behind it without leaves. Asahel Curtis stood on the slope across the street, which rises there, some two metres above the grass.'),
)


def write(cams, picks, folder):
    """Pictures and entries of the walk."""
    from PIL import Image
    rows = []
    for k, (n, words) in enumerate(WORDS.items()):
        r = entry(n, cams[n], picks[n], size=SIZE[n], source=UW+str(SCANS[n]), first=-4801-100*k, **words)
        with Image.open(folder/f'curtis-{SCANS[n]}.jpg') as im:
            im = im.convert('RGB').crop((0, 0, *SIZE[n]))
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
    r, d, rows, s = portrait()
    sd = spread(r)
    ground = relief()
    print('FJ', r.x[:7].round(3).tolist(), '+-', sd[:3].round(1).tolist(), f'{r.x[2]-ground(*r.x[:2])[0]:.1f} m over the ground')
    for (k, v), e in zip(s.items(), sd[7:]):
        print(f'  {k:6s}{v:7.2f} +- {e:.1f}')
    picks = {}
    for m, w in zip(rows, d):
        if max(m[5]) < 5:
            picks[m[0]] = (school(*m[1:4]), m[4])
        if np.hypot(*(w/m[5])) > 2.5:
            print('  ', m[0], w.round(1).tolist())
    q, cams, both, stands = pair()
    sd = spread(q)
    print('pair', q.x.round(3).tolist(), '+-', sd[:3].round(1).tolist(), f'cost {q.cost:.1f}, {q.x[2]-stands:.1f} m over the ground')
    for n in cams:
        for name, (at, pixel) in both[n].items():
            print('  ', n, name, (project(cams[n], at, SIZE[n])[0]-pixel).round(1).tolist())
    return cams | dict(FJ=r.x[:7]), both | dict(FJ=picks)


if __name__ == '__main__':
    found = main()
    if sys.argv[1:]:
        write(*found, Path(sys.argv[1]))
