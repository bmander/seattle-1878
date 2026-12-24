"""The cameras of three photographs of Kikisoblu's home, and what they say about the cabins.

    python3 -m seattle.fits.fit_kikisoblu            the solution
    python3 -m seattle.fits.fit_kikisoblu FOLDER     the same, and the entries DB, DC and DD of the walk

DB is La Roche's portrait at her cabin of 1891 and DC the one by Haynes at the cabin before it.
DD is the panorama whose camera fit_pike_hill.py solves. FOLDER holds the scans of Paul Dorpat's
article under the names they have there:
https://pauldorpat.com/2017/10/22/seattle-now-and-then-princess-angeline-at-home/

DB rests on the plan of cabin 24 on the map of 1893. Its camera, the pitch, the eave and the porch come
out together, and the boards of the siding have to lie level. DC has no map. Its cabin and camera come
out together too. The stump that both pictures show gives it its place, and cabin 16 behind it on the
right its direction. Lengths in DC are only as good as the guess of a door 1.7 m high."""
import json
import sys
from math import asin, atan, atan2, cos, degrees, radians, sin, tan
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle import later
from seattle.fits import fit_pike_hill
from seattle.paths import DATA, PUBLIC
from seattle.tools.later_photographs import GRID, LAT, LNG

ARTICLE = 'https://pauldorpat.com/2017/10/22/seattle-now-and-then-princess-angeline-at-home/'
SCANS = dict(DB='1-princess-angeline-featured-home-laroche-then.jpeg', DC='4-angelines-earlier-home-then.jpeg', DD='02-mohai-princess-angeline-numbered.jpg')
SIZE = dict(DB=(1280, 785), DC=(1280, 867), DD=fit_pike_hill.SIZE)

# Cabin 24: half its width, its south and north walls, and the middle of its floor.
HALF, SOUTH, NORTH = 1.7, -2.05, 2.1
HOME = np.array([-432.4, 365.95, -41.75])
# Guess and freedom of what the portrait measures, from the floor.
NEW = dict(eave=(2.12, .4), pitch=(1.42, .4), deep=(1.05, .35), low=(1.86, .3), high=(2.2, .3), over=(.22, .1), front=(.14, .12), post=(1.86, .3), floor=(-.05, .08))


def cabin24(s):
    """Point, pixel and its error in the picture of La Roche."""
    k, W, S = s['pitch']/HALF, HALF, SOUTH
    tip = s['eave']-s['over']*k+.05
    return {
        'peak of the gable': ((0, S-s['front'], s['eave']+s['pitch']+.1), (440, -6), 2),  # where the two edges of the roof meet, just outside
        'east end of the roof edge': ((W+s['over'], S-s['front'], tip), (653, 257), 1),
        'west end of the roof edge': ((-W-s['over'], S-s['front'], tip), (143, 193), 1.5),
        'far end of the west eave': ((-W-s['over'], NORTH+.18, tip), (71, 300), 1.5),
        'northwest corner under the eave': ((-W, NORTH, s['eave']-.12), (88, 315), 1.5),
        'southwest corner': ((-W, S, s['eave']-.4), (174, 250), 1.5),
        'southeast corner': ((W, S, 1.5), (628, 330), 1.5),
        'head of the west porch post': ((-W, S-s['deep'], s['post']), (214, 208), 1.5),
        'foot of the west porch post': ((-W, S-s['deep'], s['floor']), (203, 580), 1.5),
        'east porch post': ((W, S-s['deep'], s['post']-.1), (698, 310), 1.5),
        'west end of the porch roof': ((-W-.12, S-s['deep']-.1, s['low']), (212, 200), 3),
        'east end of the porch roof': ((W+.12, S-s['deep']-.1, s['low']), (706, 284), 1.5),
        'porch roof on the wall, west': ((-W, S, s['high']), (183, 172), 3),
        'porch roof on the wall, east': ((W, S, s['high']), (650, 262), 4),
    }


# Two pixels each on boards and sills that lie level in the west and in the south wall, and on uprights.
WEST = [((91.7, 363.3), (110, 343.3)), ((90, 380), (110, 360)), ((88.3, 431.7), (164, 385)), ((86, 443.3), (163.3, 405)), ((141, 283.3), (170, 260)),
        ((140, 310), (169.3, 285)), ((82.7, 569.3), (96.7, 567.3)), ((107, 417), (138, 387)), ((116, 290), (140, 262))]
FRONT = [((350.3, 180), (600.3, 231.5)), ((400.3, 347.6), (525.3, 363.8)), ((569.4, 321.2), (604.7, 324.1)), ((378.2, 363.8), (445.9, 374.1)), ((240, 125), (500, 177)), ((370, 35), (470, 57))]
UPRIGHT = [((93, 310), (84, 520)), ((178, 222), (168, 420)), ((234, 240), (227, 440)), ((627, 290), (624, 360)), ((352, 260), (350, 390))]

OLD = dict(wide=(3, .7), deep=(3, .7), high=(1.8, .25), rise=(1.75, .5), over=(.28, .15), left=(.16, .15), right=(.2, .15), near=(.1, .1), far=(.85, .2), door=(1.68, .12))


def older(s):
    """The same for Haynes. The long side with the door is the front, and the door is near its right end."""
    w, d = s['wide']/2, s['deep']/2
    tip, top = s['high']-s['over']*s['rise']/d+.05, s['high']+s['rise']+.05
    return {
        'left end of the eave': ((-w-s['left'], -d-s['over'], tip), (177, 388), 1.5), 'right end of the eave': ((w+s['right'], -d-s['over'], tip), (450, 352), 2.5),
        'left end of the ridge': ((-w-s['left'], 0, top), (368, 146), 1), 'right end of the ridge': ((w+s['right'], 0, top), (716, 55), 1.5),
        'eave behind': ((w+s['right'], d+s['over'], tip), (925, 365), 2.5),
        'near corner': ((w, -d, s['high']-.1), (433, 425), 1.5), 'foot of the near corner': ((w, -d, .05), (440, 698), 3),
        'left corner': ((-w, -d, s['high']-.2), (191, 420), 1.5), 'right corner': ((w, d, s['high']-.3), (905, 420), 1.5),
        'door, top right': ((w-s['near'], -d, s['door']), (420, 431), 1), 'door, top left': ((w-s['far'], -d, s['door']), (351, 437), 1),
        'door, foot left': ((w-s['far'], -d, .05), (362, 702), 1.5), 'door, foot right': ((w-s['near'], -d, .05), (424, 697), 2.5),
    }


# The stump: middle of its top and of its foot in both pictures.
STUMP = dict(DB=[(782, 482), (790, 725)], DC=[(963, 452), (975, 600)])


def axes(p):
    """Right, up and forward of a camera x, y, z, yaw, tilt, roll, focal length."""
    yaw, tilt, roll = p[3:6]
    ahead = np.array([cos(yaw)*cos(tilt), sin(yaw)*cos(tilt), sin(tilt)])
    right = np.array([sin(yaw), -cos(yaw), 0])
    up = np.cross(right, ahead)
    return np.array([right*cos(roll)+up*sin(roll), up*cos(roll)-right*sin(roll), ahead])


def project(p, at, size):
    a, b, far = axes(p)@(np.atleast_2d(at)-p[:3]).T
    return np.c_[size[0]/2+p[6]*a/far, size[1]/2-p[6]*b/far]


def ray(p, pixel, size):
    return np.array([(pixel[0]-size[0]/2)/p[6], (size[1]/2-pixel[1])/p[6], 1])@axes(p)


def off(p, made, size, place=lambda at: at):
    return project(p, [place(at) for at, *_ in made.values()], size)-[pixel for _, pixel, _ in made.values()]


def weighed(e, made):
    return (e/np.array([w for *_, w in made.values()])[:, None]/4).ravel()


def tied(q, guess):
    s = dict(zip(guess, q))
    return s, [(s[k]-a)/b for k, (a, b) in guess.items()]


def new():
    """Camera in the frame of cabin 24, and its sizes."""
    size = SIZE['DB']

    def misses(q):
        p, (s, held) = q[:7], tied(q[7:], NEW)
        made, out = cabin24(s), []
        for lines, k, wall in ((WEST, 0, -HALF), (FRONT, 1, SOUTH)):
            for ends in lines:
                z = [(d := ray(p, e, size))[2]*(wall-p[k])/d[k] for e in ends]
                out.append((z[1]-z[0])*p[6]/30)
        for ends in UPRIGHT:
            n = np.cross(*[ray(p, e, size) for e in ends])
            out.append(n[2]/np.linalg.norm(n)*67)
        return np.r_[weighed(off(p, made, size), made), out, held, p[5]/.05, np.log(max(p[6], 99)/1400)/.6]

    start = [a for a, _ in NEW.values()]
    best = min((least_squares(misses, np.r_[x, y, .2, atan2(-2-y, 1-x), .05, 0, f, start], loss='soft_l1', x_scale=np.r_[1, 1, .5, .1, .1, .02, 300, [b for _, b in NEW.values()]])
                for x in (-3, -1) for y in (-7, -10) for f in (1000, 1500)), key=lambda t: t.cost)
    return best.x[:7], tied(best.x[7:], NEW)[0], spread(best)


def spread(t):
    return np.sqrt(np.diag(np.linalg.pinv(t.jac.T@t.jac)))


def lot(name):
    row = next(r for r in later.everything() if r['id'] == name)
    return np.concatenate(later.rings(row))


def old(new_camera):
    """Camera on the plan, the sizes of the older cabin, its middle and its turn."""
    size, tall = SIZE['DC'], lot('PK0156')
    top, foot = [ray(new_camera, e, SIZE['DB']) for e in STUMP['DB']]

    def set_out(q):
        c, s, mid = cos(q[10]), sin(q[10]), q[7:10]
        return lambda at: mid+[at[0]*c-at[1]*s, at[0]*s+at[1]*c, at[2]]

    def misses(q):
        p, mid, far, (s, held) = q[:7], q[7:10], q[11], tied(q[12:], OLD)
        made = older(s)
        stump = [new_camera[:3]+d*far/np.hypot(*d[:2]) for d in (top, foot)]
        sea = project(p, [(p[0]+1e5*cos(p[3]+.26), p[1]+1e5*sin(p[3]+.26), p[2])], size)[0, 1]
        return np.r_[weighed(off(p, made, size, set_out(q)), made), ((project(p, stump, size)-STUMP['DC'])/[8, 20]).ravel(),
                     (project(p, [(*c, -37.1) for c in tall], size)[:, 0].min()-938)/8, (sea-457)/6, held, p[5]/.03, np.log(max(p[6], 99)/1500)/.6,
                     (far-6.2)/1, (mid[2]+42.8)/.5, (p[2]-mid[2]-1.5)/.3, max(0, p[0]+420.6)/.1]  # west of cabin 26, which may have stood

    tries = []
    for turn in (-.6, -.2, .2):
        c, s = cos(turn), sin(turn)
        q = np.r_[-431+11*c-7*s, 357+11*s+(-7)*c, -41.4, 2.54+turn, 0, 0, 2000, -431, 357, -42.9, turn, 6.2, [a for a, _ in OLD.values()]]
        tries.append(least_squares(misses, q, loss='soft_l1', max_nfev=200, x_scale=np.r_[2, 2, .3, .1, .02, .02, 300, 1, 1, .3, .1, 1, [b for _, b in OLD.values()]]))
    best = min(tries, key=lambda t: t.cost)
    q = best.x
    return q[:7], tied(q[12:], OLD)[0], q[7:10], q[10], q[11], set_out(q), spread(best)


def entry(letter, p, picks, size=None, source=ARTICLE, first=None, **words):
    """One line of data/later/photographs.json. Marks are numbered down from `first`."""
    size, turn = size or SIZE[letter], axes(p)
    if first is None:
        first = -201-100*'DB DC DD'.split().index(letter)
    east, north, up = GRID.T@p[:3]
    ahead, right = GRID.T@turn[2], GRID.T@turn[0]
    az, tilt = atan2(-ahead[0], ahead[1]), asin(ahead[2])
    level = np.array([cos(az), sin(az), 0])
    marks = []
    for name, (at, pixel) in picks.items():
        if not (0 < pixel[0] < size[0] and 0 < pixel[1] < size[1]):
            continue
        fit = project(p, at, size)[0]
        marks.append(dict(i=first-len(marks), id=f'{letter}-{len(marks)+1}'.lower(), name=name, xyz=np.round(at, 3).tolist(), obs=np.round(np.divide(pixel, size), 5).tolist(),
                          fit=np.round(fit/size, 5).tolist(), err=round(float(np.hypot(*(fit-pixel))*900/size[0]), 2), modeled=False))
    return dict(letter=letter, j='later/'+letter, **words, station=None, photo=None, window=dict(captured_at_lower=None, captured_at_upper=None), localFit=True,
                lat=LAT+north/111182, lng=LNG+east/75191, alt=up+55, az=az, tilt=tilt, roll=atan2(right@np.cross(level, ahead), right@level),
                fov=degrees(2*atan(size[0]/2/p[6])), aspect=size[0]/size[1], cam=np.round(p[:3], 3).tolist(), axes=np.round(turn, 7).tolist(), marks=marks,
                rms=round(float(np.sqrt(np.mean([m['err']**2 for m in marks]))), 2), source=source)


WORDS = dict(
    DB=dict(title='Kikisoblu at home · the cabin of 1891', dated='between 1891 and 1896', library='MOHAI · from Paul Dorpat',
            notes='Frank La Roche took Kikisoblu, daughter of Chief Si’ahl, on the porch of her last home with her dog. The town called her Princess Angeline. '
                  'The title on the print, “Queen Angeline & Her Palace”, is the photographer’s. The lumberman Amos Brown had the cabin built for her in 1891. '
                  'Ron Edge found its place from this picture, a panorama and the map of 1893. The cabin was modelled from this picture, so it fits by itself. '
                  'The tree behind the shed stands where its bearing here crosses that of its crown in DD.'),
    DC=dict(title='Kikisoblu at home · the older cabin', dated='1890', library='Murray Morgan · from Paul Dorpat',
            notes='F. Jay Haynes, photographer of the Northern Pacific Railroad, took Kikisoblu before her older cabin in 1890. The stump at the right is the one before the porch in DB, '
                  'and it places this cabin about nine metres south of the later one, good to about two metres. A man stands at the right edge, beside a house on posts that no map shows here.'),
    DD=dict(title='From the bay · the hillside of cabins', dated='after 1893', library='MOHAI · numbered by Ron Edge, from Paul Dorpat',
            notes='The cabins from Pike Street, at the right, to beyond Pine. The small yellow numbers are Ron Edge’s, who used this print to find the home of Kikisoblu. '
                  'His 1 is on her cabin, over the roof with the sign of 1888, and his 2 on the tree beside it. The heights of the hillside in the walk were read from this picture. '
                  'It is from the later 1890s, and the walk ends in 1893 and shows that year here.'),
)


def main():
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    p, s, sd = new()
    here = np.r_[p[:3]+HOME, p[3:]]
    print('DB camera', np.round(here[:3], 2), '±', np.round(sd[:3], 2), 'field', round(degrees(2*atan(640/p[6])), 1), {k: round(float(v), 2) for k, v in s.items()})
    q, t, mid, turn, far, place, sd = old(here)
    print('DC camera', np.round(q[:3], 2), '±', np.round(sd[:3], 2), 'field', round(degrees(2*atan(640/q[6])), 1), {k: round(float(v), 2) for k, v in t.items()})
    print('   cabin', np.round(mid, 2), '±', np.round(sd[7:10], 2), 'turned', round(degrees(turn), 1), '±', round(degrees(sd[10]), 1), 'stump', round(float(far), 1), 'm from La Roche')
    view = fit_pike_hill.solve()
    # The tree stands where its bearing in DB meets the middle of its crown in DD.
    a, b = ray(here, (1005, 300), SIZE['DB'])[:2], np.array([cos(view[3]), sin(view[3])])+np.array([sin(view[3]), -cos(view[3])])*(4500-5000)/view[6]
    k = np.linalg.solve(np.c_[a, -b], view[:2]-here[:2])[0]
    print('tree', np.round(here[:2]+k*a, 1))
    picks = dict(DB={n: (np.add(at, HOME), e) for n, (at, e, _) in cabin24(s).items()}, DC={n: (place(at), e) for n, (at, e, _) in older(t).items()},
                 DD={f'upright edge at {x:.0f}, {y:.0f}': ((x, y, -40), (u, float(project(view, (x, y, -40), SIZE['DD'])[0, 1]))) for x, y, u, _ in fit_pike_hill.UPRIGHTS})
    rows = [entry(k, c, picks[k], **WORDS[k]) for k, c in (('DB', here), ('DC', q), ('DD', view))]
    print('errors at 900 wide', {r['letter']: r['rms'] for r in rows})
    if len(sys.argv) < 2:
        return
    for r in rows:
        letter = r['letter']
        with Image.open(Path(sys.argv[1])/SCANS[letter]) as im:
            assert im.size == SIZE[letter], im.size
            im = im.convert('RGB')
            # The cabins of the panorama would be specks at the usual width.
            im.thumbnail((3600, 3600) if letter == 'DD' else (1800, 1800))
            im.save(PUBLIC/f'survey/later/{letter}.jpg', quality=84, optimize=True)
            r['size'] = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{letter}.jpg', quality=78)
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in WORDS]+rows
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')


if __name__ == '__main__':
    main()
