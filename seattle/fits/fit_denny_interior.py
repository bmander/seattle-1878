"""The lobby and the dining hall of the Hotel Denny, from five photographs and the map of 1893.

    python3 -m seattle.fits.fit_denny_interior           the solution and its checks
    python3 -m seattle.fits.fit_denny_interior --write   the same, data/interiors/hotel-denny.json and the drawings

Four photographs of the lobby are solved together. What they share is a grid of square columns, the front
of the desk, and the newel of the stairs. Every camera is free. The dining hall is in one photograph, but
the arch over its mantel is the arch behind the landing of the lobby stairs, so the two rooms hang together.

The frame has its origin under the column left of the stairs. x runs east along the front, y north into the
building, z up from the floor. The wide bay before the stairs is set to 5 m. That this gives true metres is
not assumed: `scale` compares it with the stairs, the furniture and the map, none of which the solver sees.

Pixels are those of the scans in public/research/hotel-denny/.
"""
import json
import sys
from math import sqrt

import cv2
import numpy as np
from scipy.optimize import least_squares

from seattle.paths import DATA, PUBLIC

FOLDER = PUBLIC/'research/hotel-denny'
OUT = DATA/'interiors/hotel-denny.json'
BAY = 5.

SIZE = {'lobby-west': (768, 612), 'lobby-stairs': (768, 617), 'lobby-northwest': (1200, 917),
        'lobby-northeast': (640, 477), 'dining-hall': (768, 604)}

# A column has a letter for its row, B before the stairs and A nearer the front, and a number that grows to
# the east. B0 and B1 stand on either side of the stairs. Then: p the plinth on the floor, c the cap of its
# panelled lower part, a the top of the abacus. Then the corner. D1 to D3 are the piers of the desk, N the
# newel. None is a coordinate that the photograph does not give.
PICKS = {
    'lobby-west': [
        ('B2 p SE', 200.5, 488.5), ('B2 p NW', 266.5, None), ('B2 c SE', 202, 295.5), ('B2 c NE', 253, 295.5), ('B2 c NW', 266, None), ('B2 a SE', 193, 100),
        ('B1 p SE', 288.5, 416.5), ('B1 p NE', 319, 416.5), ('B1 p NW', 323.5, None), ('B1 c SE', 290, 305.5), ('B1 c NE', 318, 305.5), ('B1 c NW', 322, None),
        ('B1 a SE', 285, 192.5), ('B1 a NE', 320, 192.5), ('B0 p SE', 330.5, 383), ('B0 p NW', 352.5, None), ('B0 c SE', 331, 311), ('B0 c NW', 351.5, None),
        ('B0 a SE', 328.5, 237.5), ('B-1 p NW', 363, 368.5), ('B-1 c NW', 363, 312.5), ('A1 p NE', 100.5, 417), ('A1 p NW', 116.5, 415), ('A1 c SE', 75, 307.5),
        ('A1 a NE', 101, 195), ('A0 p SE', 189, 383.5), ('A0 a SE', 188, 238), ('D1 SE', 553, 438), ('D2 SE', 606.5, 482), ('D3 SE', 721, 575),
        ('N SE', 485.5, 385.5), ('N NE', 501, 385.5)],
    'lobby-stairs': [
        ('B0 p SE', 60, 501.5), ('B0 p NE', 82, None), ('B0 c SE', 60, 282.5), ('B0 c NE', 79.5, 284.5), ('B1 p SW', 567.5, 479), ('B1 p SE', 616, 476.5),
        ('B1 p NW', 546, None), ('B1 c SW', 569, 287), ('B1 c SE', 614.5, 290), ('B1 c NW', 548, 291), ('D2 SW', 676.5, 408), ('D2 SE', 695, 407),
        ('N SE', 214, None), ('N SW', 188, None),
        ('arch left lobby', 267, None), ('arch right lobby', 360, None), ('arch top lobby', 313, 138.5), ('arch bar lobby', None, 186), ('door foot lobby', None, 378)],
    'lobby-northwest': [
        ('B2 c SW', 843, 417), ('B2 c SE', 900, 411), ('B2 c NE', 948, 415), ('B1 c SW', 582, None), ('B1 c SE', 602, 420), ('B1 c NE', 636, 421),
        ('B0 c SW', 450.5, None), ('B0 c SE', 460, 425.5), ('B0 c NE', 484.5, 425.5), ('B-1 c SW', 399, None), ('B-1 c SE', 405, 427.5), ('B-1 c NE', 425, 427.5),
        ('A1 c SE', 254, 411), ('A1 c NE', 310.5, 415), ('A0 c SE', 231, 421), ('B2 a SE', 904, 125), ('B2 a NE', 964, 144), ('B1 a SE', 602, 257),
        ('B1 a NE', 645, 263), ('B0 a SE', 460, 321), ('B0 a NE', 489, 322.5), ('A1 a SE', 250, 207), ('A1 a NE', 318, 217), ('D1 SE', 955, 581), ('D2 SE', 1152, 620)],
    'lobby-northeast': [
        ('B-1 c SE', 45.5, 219.5), ('B0 c NW', 247, 239.5), ('B0 c SW', 270.5, 239.5), ('B0 c SE', 291, 241), ('B1 c NW', 385.5, 250), ('B1 c SW', 403.5, 250),
        ('B1 c SE', 412, None), ('B2 c NW', 441, 255), ('B2 c SW', 456.5, 255), ('A0 c NW', 480, 235), ('A0 c SW', 523, 233.5), ('A0 c SE', 533, None),
        ('A1 c NW', 547, 249.5), ('A1 c SW', 573.5, 250), ('B0 p SE', 290.5, None), ('B1 p NW', 384, 326), ('B1 p SW', 403.5, 327), ('A1 p NW', 546.5, 339),
        ('A1 p SW', 572.5, 340), ('B0 a NW', 242, 122.5), ('B0 a SW', 273.5, 118.5), ('B1 a NW', 383, 174), ('B1 a SW', 406, 173), ('B2 a NW', 439, 195.5),
        ('B2 a SW', 458, 195.5), ('A0 a NW', 478, 78), ('A0 a SW', 533, 70), ('A1 a NW', 545, 161), ('A1 a SW', 577, 158), ('D2 SW', 342.5, 308), ('D3 SW', 368, 306)],
    'dining-hall': [
        ('arch right hall', 272, None), ('arch left hall', 328, None), ('arch top hall', 299.5, 307), ('arch bar hall', None, 338),
        ('hall slant east', 79, 463), ('hall slant south', 197, 456), ('hall southwest', 503, 451), ('hall opening', 638, 468.5)],
}
# Points anywhere on the foot of the two long walls of the hall.
FEET = [('east', 0, 509), ('east', 30, 492), ('west', 700, 475), ('west', 768, 482)]
# The front row has two columns only. A third on either side would stand in the open floor before the
# camera in lobby-northwest and in lobby-northeast.
COLUMNS = [('B', -1), ('B', 0), ('B', 1), ('B', 2), ('A', 0), ('A', 1)]
WALL = .3   # between the lobby face and the hall face of the wall with the arch, a guess

# Start and, where a size has one, its loose expectation.
SIZES = dict(west=-4., east=9., front=-3.6, plinth=.25, cap=.24, abacus=.29, capHigh=1.8, abacusHigh=3.6,
             desk1=6.5, desk2=8.5, desk3=10.5, pier=.35, deskFront=3.6, newelX=.8, newelY=3.7, newel=.18,
             archX=2.55, archHalf=1.1, archTop=5.6, archBar=4.6, wall=9., hallEast=10., slantX=6.4, slantY=11.5, hallWest=-6., opening=18.)
EXPECT = dict(plinth=(.4, .1), pier=(.35, .2))
# x, y, z, bearing in degrees west of north, pitch, roll, focal length over width, shift of the axis over width
START = {'lobby-west': [14.4, 1.7, 1.6, 92, 0, 0, .73, 0, 0], 'lobby-stairs': [2.2, -5.7, 1.6, -9, 0, 0, .79, 0, 0],
         'lobby-northwest': [12.3, -4.3, 1.6, 63, 0, 0, .6, 0, 0], 'lobby-northeast': [-6.1, -4.9, 1.4, -58, 0, 0, .78, 0, 0],
         'dining-hall': [7.6, 32, 1.6, 162, 0, 0, .83, 0, .14]}
LOOSE = {2: (1.5, .6), 4: (0, .7), 5: (0, .7), 6: (.8, .3), 7: (0, .03), 8: (0, .12)}
STEP = [3, 3, .5, 20, 1, 1, .2, .05, .1]
names, cameras = list(SIZES), list(START)


def place(key, s):
    """Where a named point is."""
    t = key.split()
    side = lambda c: (1 if c[1] == 'E' else -1, 1 if c[0] == 'N' else -1)
    if t[0] == 'arch':
        y = s['wall']-(WALL if t[2] == 'lobby' else 0)
        x = s['archX']+{'left': -1, 'right': 1}.get(t[1], 0)*s['archHalf']
        return x, y, s['archTop'] if t[1] == 'top' else s['archBar']
    if t[0] == 'door':
        return 5.6, s['wall']-WALL, 0
    if t[0] == 'hall':
        return {'slant east': (s['hallEast'], s['slantY'], 0), 'slant south': (s['slantX'], s['wall'], 0),
                'southwest': (s['hallWest'], s['wall'], 0), 'opening': (s['hallWest'], s['opening'], 0)}[' '.join(t[1:])]
    if t[0][0] in 'AB':
        x = {-1: s['west'], 0: 0, 1: BAY, 2: s['east']}[int(t[0][1:])]
        half, z = {'p': (s['plinth'], 0), 'c': (s['cap'], s['capHigh']), 'a': (s['abacus'], s['abacusHigh'])}[t[1]]
        e, n = side(t[2])
        return x+e*half, (0 if t[0][0] == 'B' else s['front'])+n*half, z
    if t[0][0] == 'D':
        return s['desk'+t[0][1]]+(s['pier'] if t[1] == 'SE' else 0), s['deskFront'], 0
    e, n = side(t[1])
    return s['newelX']+e*s['newel'], s['newelY']+n*s['newel'], 0


def axes(cam):
    a, b, r = np.radians(cam[3:6])
    ahead = np.array([-np.sin(a)*np.cos(b), np.cos(a)*np.cos(b), np.sin(b)])
    right = np.array([np.cos(a), np.sin(a), 0])
    up = np.cross(right, ahead)
    return ahead, np.cos(r)*right+np.sin(r)*up, -np.sin(r)*right+np.cos(r)*up


def project(name, cam, points):
    w, h = SIZE[name]
    ahead, right, up = axes(cam)
    d = np.asarray(points, float)-cam[:3]
    k = cam[6]*w/np.maximum(d@ahead, .2)
    return np.stack([w*(.5+cam[7])+k*(d@right), h/2+cam[8]*w-k*(d@up)], 1)


def meet(name, cam, u, v, axis, value):
    """Where the ray of a pixel meets a level or an upright plane."""
    w, h = SIZE[name]
    ahead, right, up = axes(cam)
    d = ahead+right*(u-w*(.5+cam[7]))/(cam[6]*w)-up*(v-h/2-cam[8]*w)/(cam[6]*w)
    return cam[:3]+(value-cam[axis])/d[axis]*d


def split(v):
    n = len(names)
    return dict(zip(names, v)), {c: v[n+9*i:n+9*i+9] for i, c in enumerate(cameras)}


def errors(name, s, cam):
    """Pixels of the scan between the model and each pick, left empty where there is none."""
    seen = np.array([[np.nan if q is None else q for q in p[1:]] for p in PICKS[name]], float)
    return project(name, cam, [place(p[0], s) for p in PICKS[name]])-seen


def residuals(v, without=()):
    s, cams = split(v)
    out = []
    for name in cameras:
        cam = cams[name]
        if name not in without:
            e = errors(name, s, cam).ravel()*900/SIZE[name][0]/1.5
            e = e[~np.isnan(e)]
            out.append(np.sign(e)*np.sqrt(2*(np.sqrt(1+e*e)-1)))     # soft L1 on the picks alone
        out.append([(cam[i]-m)/d for i, (m, d) in LOOSE.items()])
    if 'dining-hall' not in without:
        cam = cams['dining-hall']
        for side, u, v0 in FEET:
            x, y = (s['hallEast'], cam[1]-3) if side == 'east' else (s['hallWest'], s['opening'])
            a, b = project('dining-hall', cam, [(x, y, 0), (x, y-1, 0)])
            n = np.array([a[1]-b[1], b[0]-a[0]])
            out.append([(np.array([u, v0])-a)@n/sqrt(n@n)/2])
    out.append([(s[k]-m)/d for k, (m, d) in EXPECT.items()])
    out.append([(s[k]-m)/50 for k, m in SIZES.items()])              # only so that a photograph can be left out
    return np.concatenate(out)


def solve(without=()):
    v = np.array([*SIZES.values(), *sum(START.values(), [])], float)
    r = least_squares(residuals, v, x_scale=np.r_[np.ones(len(names)), np.tile(STEP, len(cameras))], max_nfev=300, args=(without,))
    return r, np.sqrt(np.diag(np.linalg.pinv(r.jac.T@r.jac)).clip(0))


# The corner of each riser of the first flight against the floor or the tread below it, at u = 90 in lobby-stairs.
RISERS = [424, 408.5, 394.5, 380.5, 367.5, 355, 343.5, 332.5, 321.5, 311.5, 302.5]


def stairs(cams):
    at = lambda p, k: meet('lobby-stairs', cams['lobby-stairs'], 90, RISERS[k], 1, p[0]+k*p[2])[2]-k*p[1]
    return least_squares(lambda p: [at(p, k) for k in range(len(RISERS))], [3.4, .18, .28])


def height(name, cam, top, foot):
    """How high a pixel is above a point of the floor."""
    p = meet(name, cam, *foot, 2, 0)
    w, h = SIZE[name]
    ahead, right, up = axes(cam)
    d = ahead+right*(top[0]-w*(.5+cam[7]))/(cam[6]*w)-up*(top[1]-h/2-cam[8]*w)/(cam[6]*w)
    return (cam[:3]+(p-cam[:3])@ahead*d)[2]


# The map of 1893 as sanborn-1893.jpg: the hotel turned upright. The 66 feet of Fourth Avenue and of Stewart
# Street on the same sheet give 51.2 and 50.0 mm to a pixel. Its printed scale bar gives 53.5.
MAP = .0506
MAP_STAIRS, MAP_WALL = 678, 785     # pixel of the middle of the stairs, and of the wall between lobby and hall


def on_map(x, y, s):
    """Pixel of the map. Only the middle of the stairs and the one wall are laid upon it."""
    return MAP_STAIRS+(x-s['archX'])/MAP, MAP_WALL-(y-s['wall']+WALL/2)/MAP


def compare(s, cams):
    """What the photographs put somewhere, and where the map of 1893 has it."""
    west, stair = cams['lobby-west'], cams['lobby-stairs']
    splay = [meet('lobby-west', west, u, v, 2, 0) for u, v in ((120, 374), (189, 368))]
    corner = meet('lobby-west', west, 478, 372, 2, 0)
    rows = [
        # name, ours, map pixel, x or y
        ('Front of the pavilion, inside', splay[0][1]-.4, 1120, 'y'),
        ('West splay of the pavilion, middle', (splay[0][0]+splay[1][0])/2, 567, 'x'),
        ('Front of the desk and first step', s['deskFront'], 870, 'y'),
        ('Bay before the stairs, west column', 0., 635, 'x'),
        ('Bay before the stairs, east column', BAY, 735, 'x'),
        ('Wall west of the stairs', corner[0], 557, 'x'),
        ('Right side of the lower flight', s['newelX'], 635, 'x'),
        ('East wall of the hall, inside', s['hallEast'], 853-8, 'x'),
        ('West wall of the hall, inside', s['hallWest'], 528+8, 'x'),
        ('South end of the opening to the annex', s['opening'], 628, 'y')]
    out = []
    for name, ours, pixel, axis in rows:
        there = s['archX']+(pixel-MAP_STAIRS)*MAP if axis == 'x' else s['wall']-WALL/2+(MAP_WALL-pixel)*MAP
        out.append((name, ours, there, ours-there))
    return out


def report(v, sd):
    s, cams = split(v)
    print('Sizes in metres')
    for i, k in enumerate(names):
        print(f'  {k:11}{s[k]:8.2f} ± {sd[i]:.2f}')
    print('Cameras: x, y, z, bearing west of north, focal length over width, and RMS in px at 900 wide')
    for i, c in enumerate(cameras):
        e = errors(c, s, cams[c])*900/SIZE[c][0]
        q = cams[c]
        print(f'  {c:16}{q[0]:7.2f}{q[1]:7.2f}{q[2]:6.2f}{q[3]:7.1f}{q[6]:6.2f}   {sqrt(np.nanmean(e**2)):.2f}   worst {PICKS[c][int(np.nanargmax(np.nanmax(abs(e), 1)))][0]} {np.nanmax(abs(e)):.1f}')
    r = stairs(cams)
    print(f'Stairs: riser {r.x[1]:.3f}, tread {r.x[2]:.3f}, first riser at y {r.x[0]:.2f}, eleven steps to {1000*sqrt(np.mean(r.fun**2)):.0f} mm')
    print('Scale: size in this frame, and what such a thing usually measures')
    for name, value, usual in scale(cams):
        print(f'  {name:34}{value:.2f}   {usual}')
    print('Map of 1893: ours, the map, the difference')
    for name, a, b, d in compare(s, cams):
        print(f'  {name:40}{a:7.2f}{b:7.2f}{d:+7.2f}')
    print('The hall door from the hall and from the lobby, x of its sides')
    hall = [meet('dining-hall', cams['dining-hall'], u, 400, 1, s['wall'])[0] for u in (250, 196)]
    lobby = [meet('lobby-stairs', cams['lobby-stairs'], u, 300, 1, s['wall']-WALL)[0] for u in (400, 470)]
    print('  ', np.round(hall, 2), np.round(lobby, 2))


def scale(cams):
    r = stairs(cams).x
    west, east = 'lobby-northwest', 'lobby-northeast'
    return [('Two risers and a tread', 2*r[1]+r[2], '0.61 to 0.64, the old rule of builders'),
            ('Library table', height(west, cams[west], (425, 655), (445, 828)), '0.74 to 0.78'),
            ('Leather armchair', height(west, cams[west], (290, 502), (290, 622)), '0.95 to 1.05'),
            ('Shoulder of the stuffed elk', height(west, cams[west], (800, 446), (800, 526)), '1.4 to 1.6 for a bull'),
            ('Seat of the wooden chair', height(east, cams[east], (60, 378), (47, 437)), '0.44 to 0.47')]


def edges(s):
    """The model as lines in space."""
    out = []
    for row, number in COLUMNS:
        ring = {k: [place(f'{row}{number} {k} {c}', s) for c in ('SW', 'SE', 'NE', 'NW')] for k in 'pca'}
        for k in 'pca':
            out += [(ring[k][i], ring[k][(i+1) % 4]) for i in range(4)]
        out += [((*ring['p'][i][:2], 0), (*ring['p'][i][:2], .35)) for i in range(4)]
        out += [((*ring['c'][i][:2], .35), ring['c'][i]) for i in range(4)]
        out += [((*ring['c'][i][:2], s['capHigh']), (*ring['c'][i][:2], s['abacusHigh'])) for i in range(4)]
    y = s['deskFront']
    out += [((s['desk1'], y, 0), (s['desk3']+s['pier'], y, 0))]
    for k in '123':
        out += [((s['desk'+k]+d, y, 0), (s['desk'+k]+d, y, 1.05)) for d in (0, s['pier'])]
    out += [((s['newelX']+a*s['newel'], s['newelY']-s['newel'], 0), (s['newelX']+a*s['newel'], s['newelY']-s['newel'], 1.7)) for a in (-1, 1)]
    return out


def arch(s, side):
    y = s['wall']-(WALL if side == 'lobby' else 0)
    t = np.linspace(0, np.pi, 25)
    rise = s['archTop']-s['archBar']
    p = [(s['archX']+s['archHalf']*np.cos(a), y, s['archBar']+rise*np.sin(a)) for a in t]
    return list(zip(p, p[1:]))+[(p[0], p[-1])]


def hall(s, north):
    foot = [(s['hallEast'], north, 0), (s['hallEast'], s['slantY'], 0), (s['slantX'], s['wall'], 0), (s['hallWest'], s['wall'], 0), (s['hallWest'], north, 0)]
    return list(zip(foot, foot[1:]))+[((s['hallWest'], s['opening'], 0), (s['hallWest'], s['opening'], 3.4))]


def draw(v):
    """The model over the five photographs and over the map."""
    s, cams = split(v)
    for name in cameras:
        big = 1200/SIZE[name][0]
        sheet = cv2.resize(cv2.imread(str(FOLDER/f'{name}.jpg')), None, fx=big, fy=big, interpolation=cv2.INTER_CUBIC)
        lines = arch(s, 'hall')+hall(s, cams[name][1]-1.5) if name == 'dining-hall' else edges(s)+(arch(s, 'lobby') if name == 'lobby-stairs' else [])
        ahead = axes(cams[name])[0]
        for a, b in lines:
            a, b = np.array(a, float), np.array(b, float)
            da, db = (a-cams[name][:3])@ahead, (b-cams[name][:3])@ahead
            if max(da, db) < .6:
                continue
            if da < .6: a = a+(b-a)*(.6-da)/(db-da)
            if db < .6: b = b+(a-b)*(.6-db)/(da-db)
            p, q = (project(name, cams[name], [a, b])*big*16).clip(-3e6, 3e6).astype(int)
            cv2.line(sheet, tuple(map(int, p)), tuple(map(int, q)), (60, 60, 255), 2, cv2.LINE_AA, 4)
        for key, u, w in PICKS[name]:
            if u is not None and w is not None:
                cv2.circle(sheet, (int(u*big), int(w*big)), 5, (0, 220, 255), 2, cv2.LINE_AA)
        cv2.imwrite(str(FOLDER/f'fit-{name}.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 85])
    sheet = cv2.imread(str(FOLDER/'sanborn-1893.jpg'))
    at = lambda x, y: tuple(int(round(q*16)) for q in on_map(x, y, s))
    red, blue = (40, 40, 220), (200, 90, 0)
    line = lambda a, b, c: cv2.line(sheet, at(*a[:2]), at(*b[:2]), c, 3, cv2.LINE_AA, 4)
    for row, n in COLUMNS:
        a, b = place(f'{row}{n} p SW', s), place(f'{row}{n} p NE', s)
        cv2.rectangle(sheet, at(*a[:2]), at(*b[:2]), red, -1, cv2.LINE_AA, 4)
    line((s['desk1'], s['deskFront']), (s['desk3']+s['pier'], s['deskFront']), red)
    for u in ((120, 374, 189, 368), (463, 366, 478, 372)):
        line(meet('lobby-west', cams['lobby-west'], *u[:2], 2, 0), meet('lobby-west', cams['lobby-west'], *u[2:], 2, 0), red)
    for a, b in hall(s, 30)[:4]:
        line(a, b, red)
    for name in cameras:
        q, ahead = cams[name], axes(cams[name])[0]
        cv2.arrowedLine(sheet, at(*q[:2]), at(*(q[:2]+2.6*ahead[:2])), blue, 3, cv2.LINE_AA, 4, .3)
    cv2.imwrite(str(FOLDER/'fit-plan.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 88])


if __name__ == '__main__':
    r, sd = solve()
    report(r.x, sd)
    s, cams = split(r.x)
    print('Each lobby photograph left out of the fit, then only its camera solved: RMS in px at 900 wide')
    for name in cameras[:4]:
        o, _ = solve((name,))
        t, _ = split(o.x)
        shared = [p[0].split()[0] not in ('arch', 'door') for p in PICKS[name]]     # only this one shows those in the lobby
        def alone(q):
            e = errors(name, t, q)[shared].ravel()*900/SIZE[name][0]/1.5
            return np.r_[e[~np.isnan(e)], [(q[i]-m)/d for i, (m, d) in LOOSE.items()]]
        q = least_squares(alone, cams[name], x_scale=STEP, loss='soft_l1').x
        e = errors(name, t, q)[shared]*900/SIZE[name][0]
        print(f'  {name:16}{np.sqrt(np.nanmean(e**2)):.2f}')
    if '--write' in sys.argv:
        OUT.parent.mkdir(exist_ok=True)
        flight = stairs(cams).x
        OUT.write_text(json.dumps({
            'about': 'Lobby and dining hall of the Hotel Denny. Written by seattle/fits/fit_denny_interior.py, which explains the frame. Metres.',
            'bay': BAY, 'sizes': {k: [round(float(s[k]), 3), round(float(d), 3)] for k, d in zip(names, sd)},
            'stairs': dict(zip(('first', 'riser', 'tread'), np.round(flight, 3).tolist())),
            'cameras': {c: np.round(cams[c], 4).tolist() for c in cameras}}, indent=1)+'\n')
        draw(r.x)
