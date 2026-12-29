"""The cameras of two photographs of Fremont by LeRoy Buck, 1903.

    python3 -m seattle.fits.fit_fremont_1903                 the cameras, and how far each mark is off
    python3 -m seattle.fits.fit_fremont_1903 write FOLDER    the same, and the entry IE of the walk
    python3 -m seattle.fits.fit_fremont_1903 at IE 660,440 x=1547.5
                                                             where a pixel lies at an x, a y, a z or a distance d

IE looks north over the low bridge up Fremont Avenue. IF is the corner of North 35th Street and
Albion Place on 21 August 1903, after a car had left the track there. FOLDER holds the scans of Paul Dorpat
(https://pauldorpat.com/2010/10/16/queen-anne-addendum-2-ralph-waldo-johnson-his-darkroom/ and
https://pauldorpat.com/2013/06/07/seattle-now-then-a-fremont-trolley-derailed/).

IE. The refuse burner of the mill gives the scale. The Sanborn sheet of 1893 has it, 56 feet high. The
places of the others are corners on Baist's atlas of 1908, each good to about a metre, and only their
place across the picture counts. Heights come from the eave and the chimneys of the school. The south
front of the school is 33 m wide on the atlas and comes out some 3 m narrower here. The chimneys, whose
height FJ gives, agree with the narrower one, so the atlas may draw it too wide. The house with the hipped roof
at the right edge (HIPPED) stands 4.3 m to the right of the one on the atlas and is held back too.
The lens and the way from the town go together: with the lens 100 pixels longer the eye stands 4 m farther back.

IF. The atlas has the dark building at the corner, which still stands, and the house of the later
hospital beyond it. The rails give the height of the eye: where the curve turns away, the two
rails are 118 pixels apart and 310 below the horizon, so the eye is 3.75 m above them if the gauge is that of
the railways. People by the track come out at 1.6 to 1.8 m then, and at 1.3 m with the narrow gauge of the
city lines. The lens is not well known. LENS is the one of IE for a plate that is not cut at the sides, with some
play, and the eye moves 5 m along the street for 300 pixels of it. The curve lies 20 m west of
that on the atlas. The corner was regraded in 1908, and the line may have been laid anew.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_b_f_day import school
from seattle.fits.fit_fremont import relief
from seattle.free_camera import entry, project, ray, spread
from seattle.paths import DATA, PUBLIC

SIZE = dict(IE=(1400, 903), IF=(1700, 1120))
SCANS = dict(IE='pd-x-rjf-fremontbrdg-buck03-web1.jpg', IF='pd-fremont-trolley-derail-then1.jpg')
# The plate at the museum shows more at the left and the top. This is its middle across the scan of IE.
CENTRE = dict(IE=(.4936, .5), IF=(.5, .5))
BURNER, FOOT, HIGH = (1435.4, 4373.9), -51, 17.07

# Name, place, height or None for the ground, pixel, metres that the map may be off, pixels up or None.
FIT = [
    ('refuse burner, top of its cap', BURNER, FOOT+HIGH, (1021, 285), .8, 4),
    ('refuse burner, foot', BURNER, FOOT, (1022, 603), .8, 5),
    ('school, eave at the south-west corner', school(-17.35, -25.1, 11.5)[:2], 12.5, (689, 354), 1.2, 1.5),
    ('school, west chimney of the south half', school(-15.2, -14.65, 19.6)[:2], 20.6, (693.5, 332), 1.2, 1.5),
    ('school, east chimney of the south half', school(15.2, -14.65, 19.6)[:2], 20.6, (767.5, 331), 1.2, 1.5),
    ('fire station, pole on its tower', (1800, 4874.1), None, (791, 370), 1.2, None),
    ('Baptist church, west corner', (1624.5, 4643), None, (803, 428), 1, None),
    ('brick block on Fremont Avenue, west corner', (1547.5, 4576), None, (661, 500), 1, None),
    ('house on the alley, west corner', (1610.5, 4626.5), None, (800, 460), 1, None),
    ('house with the bay window, middle of its front', (1629.5, 4605.5), None, (943, 455), 1, None),
    ('house with the porch of two storeys, middle of its front', (1637.2, 4575.2), None, (1097, 440), 1, None),
    ('white house on Blewett Street, middle of its front', (1655.2, 4555), None, (1263, 418), 1, None),
    ('gable at the right edge, middle of its front', (1670.6, 4543), None, (1380, 400), 1, None),
]
HELD = [
    ('school, eave at the south-east corner', school(17.35, -25.1, 11.5)[:2], 12.5, (774.5, 353.5)),
    ('Baptist church, south corner of the wing', (1640, 4637.5), None, (878, None)),
    ('brick block on Fremont Avenue, south corner', (1560, 4564.5), None, (770, None)),
    ('dark gabled house, west corner', (1619, 4613.5), None, (878, None)),
    ('cottage with the dormer, middle of its front', (1662.6, 4549.5), None, (1330, None)),
    ('HIPPED, west corner', (1633.5, 4513.5), None, (1347, None)),
]


def bridge():
    ground = relief()
    at = np.array([(*p, ground(*p)[0] if z is None else z) for _, p, z, *_ in FIT])
    seen = np.array([m[3] for m in FIT], float)
    off, up = np.array([m[4] for m in FIT]), np.array([m[5] or 1e9 for m in FIT])

    def miss(p):
        d = project(p, at, SIZE['IE'], CENTRE['IE'])-seen
        far = np.hypot(*(at[:, :2]-p[:2]).T)
        return np.r_[d[:, 0]/(off*p[6]/far), d[:, 1]/up, p[5]/.004]
    return least_squares(miss, [1348, 4279, -46, .966, .027, 0, 2380], x_scale=[5, 5, 2, .02, .02, .01, 100], loss='soft_l1', max_nfev=400), at, seen, ground


# ---- IF. Heights are counted from the foot of the dark building at its south corner.
CORNER, ALONG = np.array([1834.8, 4367.6]), np.array([-.71, .704])  # the corner, and the way along its front
HOSPITAL = [('later hospital, south corner', (1885.5, 4363.8), 405), ('later hospital, corner of the wing with the arch', (1878, 4367.5), 330)]
LENS = (2450, 250)
# Heights of the dark building at the left edge and at the corner: name, pixel up at 0 and at 193.
LEVELS = [('foot', 803, 783), ('belt', 572, 572.5), ('eave', 222, 250)]
RAILS = ((938, 882), (821, 880))
GAUGE = 1.435


def corner():
    def miss(q):
        p, high = q[:7], dict(foot=0, belt=q[7], eave=q[8])
        out = [(project(p, (*CORNER, 0), SIZE['IF'])[0, 0]-193)/25]
        wall = CORNER+ALONG*np.linspace(0, 9, 60)[:, None]
        for name, left, right in LEVELS:
            w = project(p, np.c_[wall, np.full(60, high[name])], SIZE['IF'])
            k = np.argsort(w[:, 0])
            out += [(w[0, 1]-right)/2.5, (np.interp(0, w[k, 0], w[k, 1])-left)/3]
        out += [(project(p, (*at, 0), SIZE['IF'])[0, 0]-u)/27 for _, at, u in HOSPITAL]
        a, b = (p[:3]+ray(p, r, SIZE['IF'])*(-p[2])/ray(p, r, SIZE['IF'])[2] for r in RAILS)
        out += [(np.hypot(*(a-b)[:2])-GAUGE)/.08, p[5]/.02, (p[6]-LENS[0])/LENS[1]]
        return np.array(out)
    return least_squares(miss, [1789, 4364, 3.7, -.17, .008, 0, LENS[0], 3.8, 9.6], x_scale=[3, 3, .5, .05, .02, .01, 200, .3, .5], max_nfev=800)


def solve():
    r, at, seen, ground = bridge()
    q = corner()
    p = q.x[:7].copy()
    base = float(ground(*CORNER)[0])
    p[2] += base
    return dict(IE=r.x, IF=p), (r, at, seen, ground), (q, base)


def beyond(p, letter, pixel, **on):
    """The point behind a pixel at an x, a y, a z, or d metres away over the ground."""
    size, c = SIZE[letter], CENTRE[letter]
    way = ray(p, (pixel[0]+size[0]*(.5-c[0]), pixel[1]+size[1]*(.5-c[1])), size)
    (k, v), = on.items()
    t = v/np.hypot(*way[:2]) if k == 'd' else (v-p['xyz'.index(k)])/way['xyz'.index(k)]
    return p[:3]+way*t


def main():
    cams, (r, at, seen, ground), (q, base) = solve()
    p = cams['IE']
    print('IE', p.round(4).tolist(), '+-', spread(r).round(3).tolist(), f'{p[2]-ground(*p[:2])[0]:.1f} m over the ground of the scene')
    picks = dict(IE={}, IF={})
    rows = {'fitted': [], 'held back': []}
    for m, a in zip(FIT, at):
        rows['fitted'].append((m[0], a, m[3], m[5]))
    for name, xy, z, uv in HELD:
        rows['held back'].append((name, np.array([*xy, ground(*xy)[0] if z is None else z]), uv, 1 if uv[1] else None))
    for kind, some in rows.items():
        across = []
        for name, a, uv, high in some:
            w = project(p, a, SIZE['IE'], CENTRE['IE'])[0]
            d = w[0]-uv[0], w[1]-uv[1] if high else None
            across.append(d[0]*900/1400)
            far = np.hypot(*(a[:2]-p[:2]))
            print(f'   {kind:10}{name:58}{d[0]:6.1f} across, {d[0]*far/p[6]:5.1f} m'+(f'{d[1]:7.1f} up' if high else ''))
            if kind == 'fitted':
                # The ground under the houses is that of the scene, so the height of their marks is the picture's.
                picks['IE'][name] = (tuple(a) if high else tuple(beyond(p, 'IE', uv, d=far)*[0, 0, 1]+[*a[:2], 0]), uv)
        print(f'   {kind}: middle {np.median(np.abs(across)):.1f}, rms {np.sqrt(np.mean(np.square(across))):.1f} px at 900 wide')
    c = cams['IF']
    print('IF', c.round(4).tolist(), '+-', spread(q).round(3).tolist(), 'belt and eave', q.x[7:].round(2).tolist())
    s = SIZE['IF']
    for name, left, right in LEVELS:
        high = dict(foot=0, belt=q.x[7], eave=q.x[8])[name]
        picks['IF'][f'dark building, {name} at the corner'] = ((*CORNER, base+high), (193, right))
    for name, xy, u in HOSPITAL:
        far = np.hypot(*(np.array(xy)-c[:2]))
        picks['IF'][name] = ((*xy, beyond(c, 'IF', (u, 500), d=far)[2]), (u, 500))
    for name, (a, uv) in picks['IF'].items():
        print('  ', name, (project(c, a, s)[0]-uv).round(1).tolist())
    for uv in RAILS+((640, 1016), (640, 965), (200, 1111), (200, 1057)):
        print('   rail', uv, beyond(c, 'IF', uv, z=base).round(1).tolist())
    return cams, picks


BLOG = 'https://pauldorpat.com/'
WORDS = dict(
    IE=dict(title='Fremont from the low bridge · Fremont Avenue and the mill', dated='1903', library='LeRoy Buck, collection of Paul Dorpat', source=BLOG+'2010/10/16/queen-anne-addendum-2-ralph-waldo-johnson-his-darkroom/',
            notes='LeRoy Buck wrote “Fremont, 1903” on the plate. The planks of the bridge carry the street and two tracks over the low ground at the outlet of Lake Union. '
                  'The brick tower burned the refuse of the saw mill. The B. F. Day School is on the sky line, with the fire station and the Baptist church to the right of it.'),
    IF=dict(title='A car off the track at 35th Street and Albion Place', dated='21 August 1903', library='LeRoy Buck, Fremont Historical Society', source=BLOG+'2013/06/07/seattle-now-then-a-fremont-trolley-derailed/',
            notes='A crowded car from Ballard to Woodland Park ran down Blewett Street, the 35th Street of today, and missed the curve into Albion Place. It stopped in the orchard behind the bank. '
                  'The dark building at the left still stands. The large house with the arch became a hospital later.'),
)


def write(cams, picks, folder):
    """Pictures and entries of the walk."""
    from PIL import Image
    rows = []
    for k, (n, words) in enumerate(WORDS.items()):
        if n == 'IF':  # Its few marks leave none to test the camera with, so the walk does not show it.
            continue
        centre = CENTRE[n] if CENTRE[n] != (.5, .5) else None
        r = entry(n, cams[n], picks[n], size=SIZE[n], first=-5101-100*k, centre=centre, **words)
        with Image.open(folder/SCANS[n]) as im:
            im = im.convert('RGB')
            im.save(PUBLIC/f'survey/later/{n}.jpg', quality=85, optimize=True)
            r['size'] = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=78)
        rows.append(r)
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in WORDS]+rows
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')
    print({r['letter']: r['rms'] for r in rows}, 'errors at 900 wide')


if __name__ == '__main__':
    if sys.argv[1:2] == ['at']:
        n, uv, on = sys.argv[2:5]
        k, v = on.split('=')
        print(beyond(solve()[0][n], n, [float(e) for e in uv.split(',')], **{k: float(v)}).round(2).tolist())
    else:
        found = main()
        if sys.argv[1:2] == ['write']:
            write(*found, Path(sys.argv[2]))
