"""The cameras of EU, EV and EW on Beacon Hill, and the houses on piles along Grant Street.

    python3 -m seattle.fits.fit_grant_street                    prints the cameras, the houses and the errors
    python3 -m seattle.fits.fit_grant_street --write [FOLDER]   puts the three into data/later/photographs.json too,
                                                                and with EU.jpg, EV.jpg and EW.jpg in FOLDER their scans

The three pictures were taken years apart from three places on the brow of the hill, and all show the
two rows of cottages that the Sanborn map of 1893 has on both sides of Grant Street. Everything is
solved at once: the cameras, and for each house a box with a gable. The place and the sides come from
the map with an error of their own. Houses built alike share their wall, their rise and their eaves.
The four cottages S1 to S4 are on no map, for they stand between two sheets. EV and EW alone give them.
After --write run fit_beacon_frames --write, which ties EU and EV to the far shore and to more of the town.

The marks in CHECK never enter the fit. They show what it is worth.
See docs/research/grant-street.md.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, spread
from seattle.paths import DATA, PUBLIC
from seattle.tools import later_photographs

SIZE = dict(EU=(1300, 857), EV=(700, 545), EW=(768, 607))
# What a mark is good for, in pixels of the scan.
SURE = dict(EU=1.2, EV=.8, EW=.8)
# Rows of houses built alike, from the north to the south: wall, rise and eaves expected.
ROWS = dict(
    east=(3, 2.2, 'TF0528 TF0532 TF0537 TF0562 TF0566 TF0569 TF0571'.split()),
    west=(3, 2.2, 'TF0533 TF0536 TF0563'.split()),
    tall=(5.5, 2.2, ['TF0527']),
    small=(3, 2, 'TF0524 TF0525'.split()),
    south=(3, 2.2, 'S1 S2 S3 S4'.split()),
)
NAMES = [k for row in ROWS.values() for k in row[2]]
ROW = np.array([i for i, row in enumerate(ROWS.values()) for _ in row[2]])
# The tip of Duwamish Head, point 27 of Viewfinder, and where it is on each scan. It holds the directions.
HEAD = np.array([-4075.664, 865.64, -55]), dict(EU=120, EV=198, EW=272)


# Corners picked on pieces of the scans at four times their size. The first two numbers are the left and
# the top of the piece. r is the ridge, o the eave and f the foot of the wall, each with its corner.
def piece(left, top, **houses):
    return {k: {c: (left+x/4, top+y/4) for c, (x, y) in marks.items()} for k, marks in houses.items()}


PICKS = dict(
    EU=piece(
        0, 540,
        TF0571=dict(rE=(365, 480), rW=(258, 433), oSE=(290, 545), oSW=(175, 505), oNE=(440, 515), fSE=(290, 605)),
        TF0569=dict(rE=(567, 445), rW=(465, 402), oSE=(497, 512), oSW=(385, 468), oNE=(637, 478)),
        TF0566=dict(rE=(782, 407), rW=(667, 362), oSE=(708, 465), oSW=(598, 420), oNE=(850, 440)),
        TF0562=dict(rE=(978, 370), rW=(865, 330), oSE=(905, 430), oSW=(797, 392), oNE=(1045, 405)),
        TF0537=dict(rE=(1168, 333), rW=(1060, 297), oSE=(1103, 390), oSW=(988, 352), oNE=(1232, 365)),
        TF0532=dict(rE=(1350, 300), rW=(1235, 267), oSE=(1285, 355), oSW=(1170, 320), oNE=(1410, 333)),
        TF0528=dict(rE=(1522, 270), rW=(1412, 242), oSE=(1465, 325), oSW=(1348, 290), oNE=(1580, 300)),
        TF0563=dict(rE=(340, 245), rW=(238, 215), oSE=(280, 303), oSW=(172, 268), oNE=(410, 272), fSE=(285, 345)),
        TF0536=dict(rE=(583, 208), rW=(490, 182), oSE=(527, 262), oSW=(430, 235)),
        TF0533=dict(rE=(730, 182), rW=(628, 155), oSE=(657, 240), oNE=(780, 215)),
        TF0527=dict(rE=(932, 102), oSE=(875, 155), oSW=(775, 130), oNE=(990, 130), fSE=(880, 265)),
        TF0525=dict(rE=(1062, 137), oSE=(1018, 182), oNE=(1110, 165)),
        TF0524=dict(rE=(1192, 113), oSE=(1138, 160), oNE=(1260, 155))),
    EV=piece(
        300, 330,
        TF0571=dict(rE=(1115, 370), oSE=(1070, 408), oSW=(950, 385), fSE=(1070, 440)),
        TF0569=dict(rE=(1212, 350)), TF0566=dict(rE=(1313, 325)), TF0562=dict(rE=(1408, 312)),
        TF0563=dict(rE=(877, 240), oSE=(838, 268), oNE=(900, 265), rW=(790, 225), oSW=(747, 255), fSE=(838, 300)),
        TF0536=dict(rE=(992, 222)), TF0533=dict(rE=(1060, 205), oNE=(1095, 232)),
        TF0527=dict(rE=(1170, 155), oSE=(1135, 185), oNE=(1190, 182), oSW=(1047, 178), fSE=(1140, 250)),
        S1=dict(rE=(572, 295), oNE=(595, 315)), S2=dict(rE=(462, 308)), S3=dict(rE=(387, 320)), S4=dict(rE=(300, 345))),
    EW=piece(
        400, 370,
        TF0571=dict(rE=(1150, 450), oSE=(1118, 487), oNE=(1175, 475), oSW=(1010, 458), fSE=(1118, 515)),
        TF0569=dict(rE=(1235, 437)), TF0566=dict(rE=(1322, 425)), TF0562=dict(rE=(1402, 412)),
        TF0563=dict(rE=(887, 333), oNE=(908, 350), oSE=(860, 360), oSW=(765, 338), rW=(805, 312), fSE=(860, 390), fNE=(908, 378)),
        TF0536=dict(rE=(985, 320), oSE=(963, 347)), TF0533=dict(rE=(1045, 308), oNE=(1065, 325)),
        TF0527=dict(rE=(1138, 270), oSE=(1112, 293), oNE=(1157, 285), oSW=(1022, 283), rW=(1050, 255), fSE=(1118, 352), fNE=(1157, 345)),
        TF0525=dict(rE=(1193, 295)), TF0524=dict(rE=(1245, 283)),
        S1=dict(rE=(622, 363), oNE=(650, 385), oSE=(595, 397), fNE=(645, 418), rW=(525, 343)),
        S2=dict(rE=(538, 375), oNE=(558, 400)), S3=dict(rE=(478, 380), oNE=(500, 405)), S4=dict(rE=(397, 392), oSE=(368, 428), fSE=(372, 458))),
)
# These never enter the fit.
CHECK = {('EU', 'TF0532', 'oSE'), ('EU', 'TF0566', 'rE'), ('EU', 'TF0533', 'oNE'), ('EU', 'TF0524', 'rE'), ('EU', 'TF0571', 'oNE'),
         ('EV', 'TF0566', 'rE'), ('EV', 'TF0527', 'oNE'), ('EV', 'TF0563', 'oSE'), ('EW', 'TF0569', 'rE'), ('EW', 'TF0527', 'oSE'), ('EW', 'TF0563', 'oNE')}
SOURCE = dict(
    EU='https://pauldorpat.com/2011/11/05/seattle-now-then-first-avenue-south/',
    EV='https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/5851',
    EW='https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/537')
FIRST = dict(EU=-3501, EV=-3601, EW=-3701)


def records():
    return {r['id']: r for r in json.loads((DATA/'later/records/tideflats.json').read_text())}


def begin():
    """The houses of the map, x, y, width, depth and floor, the errors allowed, and the way each looks: the east and the north side."""
    first, free, east = [], [], []
    known = records()
    for k in NAMES:
        r = known.get(k)
        if r:
            first.append([*r['at'], *r['size'], -51.3])
            free.append([1, 1, .4, .5, .4])
        else:
            n = int(k[1])
            first.append([-311-.8*(n-1), -1963-10*(n-1), 7, 11.5, -51.3])
            free.append([25, 25, 1, 1.5, .5])
        a = np.radians(r['turn'] if r else 81.5)
        way = np.array([np.sin(a), -np.cos(a)])
        east.append(way if way[0] > 0 else -way)
    east = np.array(east)
    return np.array(first, float), np.array(free), east, np.c_[-east[:, 1], east[:, 0]]


class Marks:
    def __init__(self, checks):
        rows = [(v, k, c, at) for v, houses in PICKS.items() for k, marks in houses.items() for c, at in marks.items() if ((v, k, c) in CHECK) == checks]
        self.rows = rows
        self.view = np.array([r[0] for r in rows])
        self.house = np.array([NAMES.index(r[1]) for r in rows])
        self.at = np.array([r[3] for r in rows])
        self.kind = np.array([r[2][0] for r in rows])
        self.along = np.array([1. if 'E' in r[2] else -1. for r in rows])
        self.across = np.array([0. if r[2][0] == 'r' else 1. if 'N' in r[2] else -1. for r in rows])

    def points(self, h, rows, east, north):
        x, y, w, d, floor = h[self.house].T
        wall, rise, over = rows[ROW[self.house]].T
        out = np.where(self.kind == 'f', 0, over)
        z = floor+np.select([self.kind == 'r', self.kind == 'f'], [wall+rise, 0], wall-over*rise/(w/2))
        at = np.c_[x, y]+east[self.house]*(self.along*(d/2+out))[:, None]+north[self.house]*(self.across*(w/2+out))[:, None]
        return np.c_[at, z]

    def errors(self, eyes, points):
        out = np.empty_like(self.at)
        for k, p in eyes.items():
            m = self.view == k
            out[m] = seen(p, points[m], SIZE[k])-self.at[m]
        return out


def seen(p, points, size):
    a = (np.atleast_2d(points)-p[:3])@axes(p).T
    return np.c_[size[0]/2+p[6]*a[:, 0]/a[:, 2], size[1]/2-p[6]*a[:, 1]/a[:, 2]]


def solve():
    marks, (first, free, east, north) = Marks(False), begin()
    alike = np.array([[a, b, .3] for a, b, _ in ROWS.values()])
    sure = np.array([SURE[v] for v in marks.view])[:, None]

    def split(q):
        return dict(zip(SIZE, q[:21].reshape(3, 7))), q[21:21+first.size].reshape(first.shape), q[21+first.size:].reshape(alike.shape)

    def misses(q):
        eyes, h, rows = split(q)
        return np.concatenate([(marks.errors(eyes, marks.points(h, rows, east, north))/sure).ravel(), ((h-first)/free).ravel(), ((rows-alike)/[1, .8, .15]).ravel(),
                               [(seen(eyes[k], HEAD[0], SIZE[k])[0, 0]-u)/6 for k, u in HEAD[1].items()], [p[5]/.03 for p in eyes.values()]])

    guess = np.r_[30, -2150, 35, 2.2, -.12, 0, 1900, -45, -2255, 30, 2.35, -.08, 0, 1180, -75, -2270, 25, 2.36, -.04, 0, 1030, first.ravel(), alike.ravel()]
    found = least_squares(misses, guess, x_scale='jac', loss='soft_l1', max_nfev=200)
    dev = spread(found)
    return *split(found.x), split(dev), (east, north), first


WORDS = dict(
    EU=dict(title='Beacon Hill · Grant Street and the sawmill on the spit', dated='about 1890', library='from Paul Dorpat',
            notes='The hill below the brow, the two trestles over the flats and the town behind. Between the trestles, at the left, stand the seven cottages of the east row '
                  'of Grant Street, on piles, and across the street the other houses with their white railings. The sawmill on the spit is at work, with logs in its pond. The '
                  'map of 1893 calls it abandoned, and no wire hangs over Grant Street yet for the cars of 1892. The pattern shop that Koch drew at the end of 1890 is not built. So the picture is older than the 1898 in the name of '
                  'Dorpat’s file. The photographer is not known.'),
    EV=dict(title='Beacon Hill · Grant Street and the tide flats, Wilse', dated='about 1898', library='Anders Wilse 646, MOHAI 1983.10.6049.2',
            notes='Anders Wilse looked over the flats at low water. The rows of cottages on Grant Street are both there, and five more houses stand to the south of them, '
                  'where the maps of 1893 leave a gap between two sheets. The poles carry the wire of the cars. The sawmill on the spit is a ruin. Bare piles mark lots in '
                  'the water, and the white grain elevator stands on the far side.'),
    EW=dict(title='Beacon Hill · Grant Street and the tide flats, 1900', dated='1900', library='University of Washington Libraries, UW290',
            notes='Nearly the same view as that of Wilse, two years later and from a little farther up the street. The back of the print says that the trestle in front is now '
                  'Airport Way. The five houses to the south of the old rows are at the left. The photographer is not known.'),
)
SPOTS = dict(rE='ridge, east end', rW='ridge, west end', oSE='eave, south east', oSW='eave, south west', oNE='eave, north east', fSE='foot, south east', fNE='foot, north east')


def main(write, folder=None):
    eyes, h, rows, dev, ways, first = solve()
    for k, p in eyes.items():
        d = dev[0][k]
        print(k, 'x y z', p[:3].round(1), '±', d[:3].round(1), 'yaw tilt roll', p[3:6].round(4), '±', d[3:6].round(4), 'lens', round(float(np.degrees(2*np.arctan(SIZE[k][0]/2/p[6]))), 2),
              '±', round(float(np.degrees(2*np.arctan(SIZE[k][0]/2/p[6]))*d[6]/p[6]), 2))
    both = {}
    for title, m in (('fitted', Marks(False)), ('held back', Marks(True))):
        at = m.points(h, rows, *ways)
        miss = m.errors(eyes, at)
        off = np.hypot(*miss.T)
        for k in eyes:
            q = off[m.view == k]
            print(f'{title:10}{k}: {len(q):3} marks, half within {np.median(q):.1f} px, rms {np.sqrt((q**2).mean()):.1f}, worst {q.max():.1f}')
        for row, e, o in zip(m.rows, miss, off):
            if o > 2.5:
                print('   ', title, *row[:3], e.round(1))
        both |= {row[:3]: (xyz, row[3]) for row, xyz in zip(m.rows, at)}
    for (name, row), r, d in zip(ROWS.items(), rows, dev[2]):
        print(f'{name:6} wall {r[0]:.2f} ± {d[0]:.2f}  rise {r[1]:.2f} ± {d[1]:.2f}  eaves {r[2]:.2f} ± {d[2]:.2f}')
    print('house        x        y  width  depth  floor   error              from the map')
    for k, r, d, a in zip(NAMES, h, dev[1], first):
        print(f'{k:7}', *(f'{v:8.2f}' for v in r), ' ±', *(f'{v:.1f}' for v in d), '' if k[0] == 'S' else (r[:2]-a[:2]).round(1))
    if write:
        stored = [q for q in later_photographs.stored() if q['letter'] not in SIZE]
        for k, p in eyes.items():
            picks = {f'{house}, {SPOTS[c]}': v for (view, house, c), v in both.items() if view == k}
            row = entry(k, p, picks, SIZE[k], SOURCE[k], FIRST[k], **WORDS[k])
            print(k, row['rms'], 'px at 900 wide')
            stored.append(row | dict(size=list(SIZE[k])))
            if folder:
                with Image.open(Path(folder)/f'{k}.jpg') as im:
                    assert im.size == SIZE[k], im.size
                    im = im.convert('RGB')
                    im.save(PUBLIC/f'survey/later/{k}.jpg', quality=90, optimize=True)
                    im.thumbnail((248, 170))
                    im.save(PUBLIC/f'survey/thumb/{k}.jpg', quality=78)
        later_photographs.write(stored)
        later_photographs.recaption()
    return eyes, h, rows


if __name__ == '__main__':
    main('--write' in sys.argv, next((a for a in sys.argv[1:] if a != '--write'), None))
