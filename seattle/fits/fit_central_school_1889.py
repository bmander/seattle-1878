"""The cameras of five close photographs of the brick Central School and the sizes of the building.

    python3 -m seattle.fits.fit_central_school_1889            the solution
    python3 -m seattle.fits.fit_central_school_1889 FOLDER     the same, and the entries of the walk

Four views from the corner of Sixth and Madison and one from Seventh and Madison are solved together with CX of late
1890, whose camera fit_after_the_fire.py knows from the houses along Columbia Street. CX and the map say where the school
stands and how it is turned. CX is 480 m away and its camera good to some thousandths of a radian, which is a metre or
two here, so it may lean a little, and the height comes from the yard: it is the one that the wooden school stood on,
whose level seven photographs gave. The plan is that of the Sanborn map of 1893 and may stray by some decimetres, the
heights are free. The close views were taken with the lens raised, so the height of the place it points to is solved too.

FOLDER holds the pictures as they come, by the names in FILE."""
import json
import sys
from math import atan2, cos, radians, sin
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import axes, entry, project, spread, tied
from seattle.paths import DATA, PUBLIC

# Pixels of the pictures as they come.
SIZE = dict(ME=(900, 1194), MF=(1100, 906), MG=(768, 564), MH=(768, 542), MI=(700, 501), CX=(1400, 895))
FIRST = -12701  # the marks of ME are numbered down from here, those of the next from a hundred below
YARD = 19.85  # the level ground of the wooden school, docs/research/central-school-1883.md, 1.7 m below the light course
SIDEWAYS = .02  # how far beside the middle of the print the lens may point, in shares of its width

# ---- Metres in the frame of the model: u to the south along Sixth Street, v to the east, z from the light course over
# the stone of the basement. n and s are the clock tower on Madison Street and the tower on Marion Street, p the wing in
# the middle of the long sides. A guess and its freedom.
SHAPE = dict(
    x=(221, 1), y=(-279, 1), turn=(.7, .7), floor=(YARD+1.7, .3), cxyaw=(0, .002), cxtilt=(0, .004),
    west=(-14.3, .3), east=(14.3, .3), north=(-19.6, .3), south=(19.6, .3),
    pw=(-16.5, .3), pe=(16.5, .3), pn=(-6.1, .3), ps=(6.2, .3),
    nw=(-3.75, .2), ne=(3.75, .2), nn=(-24.3, .4), sw=(-3.6, .2), se=(3.6, .2), ss=(24, .4),
    sill1=(1.2, .5), two=(4.5, .8), sill2=(5.7, .8), head2=(9, 1), three=(10.5, 1.5),
    eave=(11, 1.5), over=(.6, .3), deck=(15.5, 2), inset=(2, 1),
    peave=(15, 2), pdeck=(20, 3), pin=(3, 1.5), gable=(20, 3), small=(14.5, 2), smallu=(6.7, 1.5), proud=(.3, .5), tproud=(0, .5), sunk=(0, .5),
    ring=(17, 3), cone=(24, 3), tip=(26, 3), out=(0, .2), ngable=(26, 3), clock=(21.5, 3),
    cap=(31, 4), capu=(.8, .5), capv=(1.2, .6),
    sapex=(28, 4), seave=(17, 3), sover=(.6, .3),
    stackn=(-5.5, 1), stackw=(-10, 3), stacke=(-7, 3), stackd=(1, .4), stack=(21, 3), pole=(0, 3), polev=(-11, 3),
)


def points(s):
    """Name and place of everything that is picked."""
    levels = dict(z0=0, sill1=s['sill1'], two=s['two'], sill2=s['sill2'], head2=s['head2'])
    q = {}
    for n, u, v in (('NW', 'north', 'west'), ('NE', 'north', 'east'), ('SW', 'south', 'west'), ('SE', 'south', 'east'), ('PNW', 'pn', 'pw'), ('PSW', 'ps', 'pw'), ('PNE', 'pn', 'pe'),
                    ('TNW', 'nn', 'nw'), ('TNE', 'nn', 'ne'), ('MSW', 'ss', 'sw'), ('MSE', 'ss', 'se')):
        for k, z in levels.items():
            q[f'{n}_{k}'] = (s[u], s[v], z)
    q['PNW_three'] = (s['pn'], s['pw'], s['three'])
    o, i = s['over'], s['inset']
    for n, u, v, a, b in (('NW', 'north', 'west', -1, -1), ('NE', 'north', 'east', -1, 1), ('SW', 'south', 'west', 1, -1), ('SE', 'south', 'east', 1, 1)):
        q[n+'_eave'] = (s[u]+a*o, s[v]+b*o, s['eave'])
        q[n+'_deck'] = (s[u]-a*i, s[v]-b*i, s['deck'])
    for n, u, v, a, b in (('PNW', 'pn', 'pw', -1, -1), ('PSW', 'ps', 'pw', 1, -1), ('PNE', 'pn', 'pe', -1, 1)):
        q[n+'_eave'] = (s[u]+a*o, s[v]+b*o, s['peave'])
        q[n+'_deck'] = (s[u]-a*s['pin'], s[v]-b*s['pin'], s['pdeck'])
    pu, nu, nv = (s['pn']+s['ps'])/2, s['nn']+(s['ne']-s['nw'])/2, (s['nw']+s['ne'])/2
    q |= dict(P_apex=(pu, s['pw']-s['proud'], s['gable']), PE_apex=(pu, s['pe']+s['proud'], s['gable']), N_small=(s['north']+s['smallu'], s['west']-.1, s['small']), S_small=(s['south']-s['smallu'], s['west']-.1, s['small']))
    w = (s['ne']-s['nw'])/2+s['out']  # the round turrets stand over the corners of the tower
    for n, a, b in (('NW', -1, -1), ('NE', -1, 1), ('SW', 1, -1), ('SE', 1, 1)):
        for k in ('ring', 'cone', 'tip'):
            q[f't{n}_{k}'] = (nu+a*w, nv+b*w, s[k])
    h = (s['ne']-s['nw'])/2+s['tproud']
    c = h-s['sunk']  # the clocks lie in the gables
    q |= dict(T_apexN=(nu-h, nv, s['ngable']), T_apexW=(nu, nv-h, s['ngable']), T_apexE=(nu, nv+h, s['ngable']), T_clockN=(nu-c, nv, s['clock']), T_clockW=(nu, nv-c, s['clock']), T_clockE=(nu, nv+c, s['clock']),
              cap_NW=(nu-s['capu'], nv-s['capv'], s['cap']), cap_NE=(nu-s['capu'], nv+s['capv'], s['cap']), cap_SW=(nu+s['capu'], nv-s['capv'], s['cap']), cap_mid=(nu, nv, s['cap']))
    mu, mv, r = s['ss']-3.6, (s['sw']+s['se'])/2, s['sover']
    q |= dict(M_apex=(mu, mv, s['sapex']), M_eaveSW=(s['ss']+r, s['sw']-r, s['seave']), M_eaveSE=(s['ss']+r, s['se']+r, s['seave']), M_eaveNW=(s['ss']-7.2-r, s['sw']-r, s['seave']))
    q |= dict(stack_w=(s['stackn'], s['stackw'], s['stack']), stack_s=(s['stackn']+s['stackd'], s['stackw'], s['stack']), stack_se=(s['stackn']+s['stackd'], s['stacke'], s['stack']), stack_e=(s['stackn'], s['stacke'], s['stack']), pole=(s['pole'], s['polev'], s['pdeck']))
    return q


_ = None
PICKS = dict(
    ME=dict(NW_z0=(535.6, 772), NW_sill1=(535.6, 738), NW_two=(535.6, 661.6), NW_sill2=(535.6, 625), NW_head2=(535.6, 547), NW_eave=(540, 488), NW_deck=(519.4, 413.7),
            TNW_head2=(265.5, 556), TNW_sill2=(265.5, 630.6), TNW_two=(265.5, 665), TNW_sill1=(265.5, 739), TNW_z0=(265.5, 770), TNE_head2=(143, 580), TNE_sill2=(142, 647.6), TNE_two=(142, 679), TNE_sill1=(137, 748), TNE_z0=(136, 777),
            tNW_cone=(269.5, 186), tNE_cone=(144.5, 236), tSW_cone=(372.5, 270), tNW_tip=(270, 136), tNE_tip=(145.7, 187.5), tSW_tip=(372.5, 224), tNW_ring=(269.5, 364), tNE_ring=(143, 399), tSW_ring=(375.5, 424),
            T_apexN=(197.5, 174), T_apexW=(333.7, 197.5), T_clockN=(206, 304), T_clockW=(323.7, 319), cap_NW=(274.3, 73.7), cap_NE=(243.7, 89.5), cap_SW=(285, 83.7),
            NE_two=(57.5, 705), NE_sill1=(56.5, 765), NE_eave=(46, 580), NE_deck=(110, 505), PNW_three=(704, 577), PNW_head2=(704, 605), PNW_sill2=(704, 672), PNW_two=(704, 703), PNW_sill1=(704, 764), PNW_eave=(713, 491), PNW_deck=(665, 395.6), PSW_deck=(701, 427),
            PSW_eave=(783, 550), P_apex=(755.6, 427), SW_sill2=(790, 731), SW_two=(790, 754), SW_sill1=(790, 799), SW_eave=(800, 655), M_apex=(606, 434), N_small=(597.5, 464.7), stack_w=(654, 372), stack_e=(620, 380), stack_s=(659, 377), pole=(684.7, 413)),
    MF=dict(TNW_head2=(370, 448), tNW_cone=(373.7, 158.7), tNE_cone=(269, 186.7), tSW_cone=(455.8, 196), tNW_tip=(376, 117), tNE_tip=(270.4, 148), tSW_tip=(456, 161), tNW_ring=(372.5, 290), tNE_ring=(262, 315), tSW_ring=(458, 325),
            T_apexN=(315, 140), T_apexW=(423, 152.5), T_clockN=(318, 241), T_clockW=(413, 245), cap_NW=(376.7, 56), cap_NE=(352.5, 64), cap_SW=(384, 63), NE_deck=(222.5, 388), NE_eave=(166, 456.7), NW_deck=(574, 320.6),
            PNW_three=(749.7, 446), PNW_head2=(749.7, 475.6), PNW_sill2=(750, 530), PNW_two=(750, 556.5), PNW_sill1=(750.5, 614.7), PNW_eave=(752.6, 368), PNW_deck=(718.8, 283.5), PSW_deck=(761.5, 309), P_apex=(797.6, 308), pole=(741, 299), PSW_eave=(841.8, 413.8),
            SW_eave=(882, 503.5), SW_sill2=(877, 577), SW_two=(877, 600), SW_sill1=(877, 644.7), S_small=(844.7, 447.6), N_small=(645, 361), stack_w=(702, 270), stack_e=(672.6, 274), stack_s=(710, 278.5)),
    MG=dict(tNW_cone=(320, 160.8), tNE_cone=(252, 168.3), tSW_cone=(365.3, 172.5), tNW_tip=(320.5, 134), tNE_tip=(252.5, 141.7), tSW_tip=(364.7, 148.3), tNW_ring=(320.5, 245), tNE_ring=(250, 248.3), tSW_ring=(366.5, 251.7),
            T_apexN=(282.2, 150), T_apexW=(345.8, 150), T_clockN=(285.5, 206.7), T_clockW=(342.8, 208.7), cap_NE=(299.2, 85.8), cap_NW=(317.5, 83.8), cap_SW=(320.8, 85),
            NW_head2=(452, 338.8), NW_sill2=(452, 371.5), NW_two=(452, 388), NW_sill1=(452, 423), NW_z0=(452, 438), NW_eave=(450.8, 312), NW_deck=(441.7, 265), NE_eave=(190, 320.6), NE_deck=(216.8, 275), NE_two=(191.8, _),
            TNW_head2=(319.7, 337), TNW_sill2=(319.7, 372), TNW_two=(319.7, 387.6), TNW_sill1=(319.7, 423.5), TNW_z0=(319.7, 441), TNE_two=(251.5, _), PNW_eave=(540.8, 280), PNW_deck=(516, 217), PSW_deck=(543, 224), P_apex=(565, 231.7), pole=(530.8, 220), M_apex=(493.8, 184.2),
            SW_eave=(608, 326.5), SW_head2=(603.5, 344), SW_sill2=(603.5, 372), SW_two=(603.5, 384.7), SW_sill1=(603.5, 411), N_small=(480.8, 283.3), stack_w=(509, 213.5), stack_e=(494, 215), stack_s=(514, 214.5)),
    MH=dict(tNE_cone=(534, 72.4), tNE_tip=(534, 53), tNE_ring=(535.6, 129), tSE_cone=(487, 94), tSE_tip=(487, 77), tSE_ring=(486, 148), tNW_cone=(564, 88), tNW_tip=(564, 71), tNW_ring=(565, 141), T_apexE=(507, 72.4), T_apexN=(552, 68.6), T_clockE=(510, 112), T_clockN=(548.6, 109),
            NE_two=(455, 226), NE_sill2=(455, 213), NE_z0=(455, 262), NE_eave=(453.6, 168), NE_deck=(453, 142.4), PNE_eave=(378, 162.4), PNE_two=(374, 234), PNE_deck=(382, 130), PE_apex=(352.4, 140), SE_two=(315, 246), SE_eave=(312, 212),
            TNE_two=(535, 228), TNE_z0=(535, 261), TNW_two=(562, _), NW_eave=(575, 197), NW_two=(571, _)),
    MI=dict(tNW_cone=(308.2, 108.8), tNE_cone=(239.7, 125), tSW_cone=(355.3, 135.3), tNW_tip=(309.7, 82.4), tNE_tip=(240.6, 97), tSW_tip=(355.3, 107.4), tNW_ring=(308, 197), tNE_ring=(238.5, 209.4), tSW_ring=(355.9, 219),
            T_apexN=(272, 98.5), T_apexW=(336.5, 103), T_clockN=(273.5, 158.8), T_clockW=(333, 163), cap_NE=(290.6, 43.5), cap_NW=(306, 39.7), cap_SW=(309.7, 42.6), NW_head2=(443.5, 289.7), NW_sill2=(443.5, 330), NW_two=(443.5, 349.4), NW_sill1=(443.5, 388), NW_z0=(443.5, 404.4),
            NW_eave=(445, 264.7), NW_deck=(436, 213), NE_sill2=(177.4, 351.5), NE_two=(177.4, 367.6), NE_sill1=(177, 400), NE_eave=(173, 295), NE_deck=(204.7, 253.5), TNW_head2=(307, 294), TNW_sill2=(307, 332), TNW_two=(307, 350), TNW_sill1=(307, 389.7), TNE_two=(236, _),
            PNW_three=(533, 295.6), PNW_head2=(533, 316), PNW_sill2=(533, 348.5), PNW_two=(533, 366), PNW_sill1=(533, 401.5), PNW_eave=(537.6, 250), PNW_deck=(512.6, 188), PSW_deck=(534.7, 203), P_apex=(559.7, 209.4), pole=(524.4, 197), PSW_eave=(581.8, 273.5),
            SW_eave=(602, 329.4), SW_sill2=(596.5, 376.5), SW_two=(596.5, 388), SW_sill1=(596.5, 413), M_apex=(485.3, 188), N_small=(470, 236.8), stack_w=(506.5, 184), stack_e=(486, 186)),
    CX=dict(tNW_tip=(228.7, 120), tSW_tip=(264, 121), tSE_tip=(278, 122.7), tNW_cone=(228.7, 134), tSW_cone=(263.6, 131.8), tSE_cone=(277.8, 137), tNW_ring=(228, 171), cap_mid=(253.6, 96), T_apexW=(246.4, 124.5), NW_head2=(227, 205), NW_sill2=(227, 221), NW_two=(227, 229.5), NW_sill1=(227, 245.5), NW_z0=(227, 252.4), NW_eave=(225, 194.5),
            PNW_eave=(288, 172.7), PSW_eave=(355.5, 171.8), PNW_deck=(309, 140), PSW_deck=(340, 139), P_apex=(316.4, 143.6), PNW_head2=(288.7, 204), PSW_head2=(349.5, 201), PNW_sill2=(288.7, 219), PSW_sill2=(349.5, 217.8), PNW_two=(288.7, 227), PSW_two=(349.5, 225.5), stack_w=(292.7, 141), stack_se=(300.5, 141),
            SW_eave=(421.8, 189), SW_head2=(421, 199.6), SW_sill2=(421, 215.5), SW_two=(421, 223.6), SW_deck=(413.6, 167), M_apex=(445.5, 110), M_eaveNW=(419.5, 161), M_eaveSW=(458, 160), M_eaveSE=(471.8, 162.7), MSW_head2=(458, 203.6), MSW_sill2=(458, 220), MSW_two=(458, 227.6), MSE_two=(468, _), S_small=(391, 174.5), N_small=(255.5, 176.4)),
)
FREE = [k for k in PICKS if k != 'CX']


def world(p, s):
    u, v, z = np.array(p, float).T
    a = radians(s['turn'])  # to the south the walls lean to the west, as the map has them
    return np.stack([s['x']+v*cos(a)-u*sin(a), s['y']-u*cos(a)-v*sin(a), s['floor']+z], -1)


def surveyed(letter):
    """The camera of a photograph of the walk, as free_camera.py has it."""
    q = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == letter)
    right, _up, ahead = np.array(q['axes'])
    yaw, tilt = atan2(ahead[1], ahead[0]), np.arcsin(ahead[2])
    level = np.array([sin(yaw), -cos(yaw), 0])
    roll = atan2(right@np.cross(level, ahead), right@level)
    return np.r_[q['cam'], yaw, tilt, roll, q['size'][0]/2/np.tan(radians(q['fov'])/2), .5, .5]


FIXED = dict(CX=surveyed('CX'))


def leaning(cam, s, letter):
    """CX with the small turn and tilt that the solution gives it, the others as they are."""
    return cam if letter != 'CX' else np.r_[cam[:3], cam[3]+s['cxyaw'], cam[4]+s['cxtilt'], cam[5:]]


def off(cam, s, letter):
    cam = leaning(cam, s, letter)
    q, picks = points(s), PICKS[letter]
    got = project(cam[:7], world([q[k] for k in picks], s), SIZE[letter], (cam[8], cam[7]))
    return got-np.array([[np.nan if c is None else c for c in v] for v in picks.values()], float)


def solve(leave=()):
    order, n = [k for k in FREE if k not in leave], len(SHAPE)
    middle = {k: v[0] for k, v in SHAPE.items()}

    def cost(x):
        s, tie = tied(x[:n], SHAPE)
        out = [tie]
        for i, letter in enumerate(order):
            cam = x[n+9*i:n+9*i+9]
            out += [np.nan_to_num(off(cam, s, letter)).ravel()/SIZE[letter][0]*900, [cam[4]/.05, cam[5]/.02, (cam[8]-.5)/SIDEWAYS]]
        for letter, cam in FIXED.items():
            out.append(np.nan_to_num(off(cam, s, letter)).ravel()/SIZE[letter][0]*900)
        return np.concatenate(out)

    cams = []
    for letter in order:
        best = None
        for u, v in ((-60, 45), (-50, 35)) if letter == 'MH' else ((-55, -35), (-45, -50), (-70, -60)):
            for f in (.9, 1.5):
                x, y, _z = world([(u, v, 0)], middle)[0]
                to = world([(-12, 0, 0)], middle)[0]
                start = [x, y, middle['floor']-1, atan2(to[1]-y, to[0]-x), 0, 0, f*SIZE[letter][0], .6, .5]
                r = least_squares(lambda c: np.r_[np.nan_to_num(off(c, middle, letter)).ravel(), c[4]/.05, c[5]/.02, (c[8]-.5)/SIDEWAYS], start, loss='soft_l1', x_scale=[5, 5, 1, .1, .02, .02, 200, .1, .01], max_nfev=200)
                best = r if best is None or r.cost < best.cost else best
        cams.append(best.x)
    r = least_squares(cost, np.concatenate([list(middle.values()), *cams]), loss='soft_l1', x_scale='jac', max_nfev=200)
    s = tied(r.x[:n], SHAPE)[0]
    return r, s, {letter: (r.x[n+9*i:n+9*i+9], off(r.x[n+9*i:n+9*i+9], s, letter)) for i, letter in enumerate(order)} | {k: (c, off(c, s, k)) for k, c in FIXED.items()}


def frame(p, s):
    """Back from the scene to the frame of the model."""
    a, x, y = radians(s['turn']), p[0]-s['x'], p[1]-s['y']
    return -x*sin(a)-y*cos(a), x*cos(a)-y*sin(a), p[2]-s['floor']


def onto(cam, s, letter, pixel, u=None, v=None):
    """Where the ray of a pixel meets the plane u or the plane v, in the frame of the model."""
    turn, (w, h) = axes(cam), SIZE[letter]
    ray = np.array([(pixel[0]-w*cam[8])/cam[6], (h*cam[7]-pixel[1])/cam[6], 1])@turn
    a, b = np.array(frame(cam[:3], s)), np.array(frame(cam[:3]+ray, s))
    t = (u-a[0])/(b-a)[0] if u is not None else (v-a[1])/(b-a)[1]
    return a+t*(b-a)


WORDS = dict(
    ME=dict(title='The Central School on Madison Street', dated='about 1893', library='Paul Dorpat, Seattle Now & Then',
            notes='The brick school that Boone and Meeker designed, from the corner of Sixth and Madison. It opened in 1889 with the high school on its third floor. A wall of planks holds the bank along the new walk, and the street trees stand between stakes. Behind the school rises the tower of the court house of 1891. The rails in front are those of the Madison Street cable cars.'),
    MF=dict(title='The Central School from Sixth and Madison', dated='about 1898', library='Paul Dorpat, Seattle Now & Then',
            notes='The camera stood a little lower down Madison Street than that of ME. The street trees have grown for some years, but are smaller than in MG. The clocks are white rings round a dark disc without hands.'),
    MG=dict(title='The Central School with grown trees', dated='about 1900', library='UW Libraries, seattle 1026',
            notes='From a window or a porch north of Madison Street. Broad stairs of wood lead up from the walk to the clock tower, and frame rooms stand in the corner of the yard toward Sixth and Marion.'),
    MH=dict(title='The Central School from Seventh and Madison', dated='about 1902', library='UW Libraries, A. Curtis 1526',
            notes='The only near view of the east side. Children and teachers came up a curved drive from the corner of Seventh. The negative of A. Curtis has the number 4316, close to that of FJ of about 1902.'),
    MI=dict(title='The new Central School', dated='about 1890', library='MOHAI, imlsmohai 10945',
            notes='The library dates the print to about 1895. But the yard is raw, no street tree is planted, and the clocks have hands on dark dials, where ME has white rings. So it is the earliest of the near views.'),
)
FILE = dict(ME='dp-by-boone-central-school-web.jpg', MF='dp-central-school-lkse-web1.jpg', MG='seattle-1026.jpg', MH='curtis-1526.jpg', MI='imlsmohai-10945.jpg')
# The print within the scan, without its white border or card: left, top, right, bottom.
CROP = dict(ME=(0, 0, 900, 1194), MF=(0, 0, 1100, 906), MG=(0, 0, 768, 564), MH=(75, 0, 694, 500), MI=(10, 10, 692, 463))
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
SOURCE = dict(ME='https://pauldorpat.com/2015/02/28/seattle-now-then-the-boone-home/', MF='https://pauldorpat.com/2011/01/15/seattle-now-then-the-central-business-district-from-harborview/',
              MG=UW+'seattle/id/1026', MH=UW+'curtis/id/1526', MI=UW+'imlsmohai/id/10945')
# What a pick is called in the entry: the corner, then the height on it.
CORNER = dict(NW='north-west corner', NE='north-east corner', SW='south-west corner', SE='south-east corner', PNW='west pavilion, north corner', PSW='west pavilion, south corner', PNE='east pavilion, north corner',
              TNW='clock tower, north-west corner', TNE='clock tower, north-east corner', MSW='south tower, south-west corner', MSE='south tower, south-east corner',
              tNW='north-west turret', tNE='north-east turret', tSW='south-west turret', tSE='south-east turret')
LEVEL = dict(z0='course over the basement', sill1='sills of the first floor', two='course of the second floor', sill2='sills of the second floor', head2='heads of the second floor', three='course of the third floor',
             eave='gutter', deck='edge of the deck', ring='foot', cone='foot of its cap', tip='top')
OTHER = dict(P_apex='peak of the west pavilion', PE_apex='peak of the east pavilion', N_small='peak of the small gable to the north', S_small='peak of the small gable to the south', T_apexN='clock tower, peak of the gable to Madison Street',
             T_apexW='clock tower, peak of the gable to Sixth Street', T_apexE='clock tower, peak of the gable to Seventh Street', T_clockN='clock to Madison Street', T_clockW='clock to Sixth Street', T_clockE='clock to Seventh Street',
             cap_NW='roof of the clock tower, north-west corner of its top', cap_NE='roof of the clock tower, north-east corner of its top', cap_SW='roof of the clock tower, south-west corner of its top', M_apex='top of the south tower')


def called(key):
    corner, _, level = key.partition('_')
    return OTHER.get(key) or (f'{CORNER[corner]}, {LEVEL[level]}' if corner in CORNER and level in LEVEL else None)


def write(found, s, folder):
    """Pictures and entries of the walk."""
    from PIL import Image
    rows, at = [], points(s)
    for k, (n, words) in enumerate(WORDS.items()):
        cam, (l, t, r, b), (w, h) = found[n][0], CROP[n], SIZE[n]
        marks = {called(key): (world([at[key]], s)[0], np.subtract(pick, (l, t))) for key, pick in PICKS[n].items() if called(key) and None not in pick}
        q = entry(n, cam[:7], marks, size=(r-l, b-t), source=SOURCE[n], first=FIRST-100*k, centre=((cam[8]*w-l)/(r-l), (cam[7]*h-t)/(b-t)), **words)
        with Image.open(folder/FILE[n]) as im:
            im = im.convert('RGB').crop(CROP[n])
            q['size'] = im.size
            im.save(PUBLIC/f'survey/later/{n}.jpg', quality=86, optimize=True)
            im.thumbnail((248, 170))
            im.save(PUBLIC/f'survey/thumb/{n}.jpg', quality=78)
        rows.append(q)
    path = DATA/'later/photographs.json'
    photos = [q for q in json.loads(path.read_text())['photos'] if q['letter'] not in WORDS]+rows
    path.write_text('{"photos": [\n'+',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in photos)+'\n]}\n')
    print({r['letter']: (r['rms'], len(r['marks'])) for r in rows}, 'errors at 900 wide')


def main():
    r, s, found = solve()
    sd = spread(r)
    for k, e in zip(SHAPE, sd):
        print(f'{k:8s}{s[k]:8.2f} +- {e:.2f}   guess {SHAPE[k][0]}')
    for letter, (cam, d) in found.items():
        w = SIZE[letter][0]
        print(letter, 'at', np.round(cam[:3], 2), 'u, v, z', np.round(frame(cam, s), 2), 'tilt roll', cam[4:6].round(3), f'f/w {cam[6]/w:.2f} middle {cam[8]:.3f} {cam[7]:.2f} rms {np.sqrt(np.nanmean(d**2)*2)*900/w:.2f} px at 900 wide')
        for k, e in zip(PICKS[letter], d):
            if np.nan_to_num(np.abs(e)).max()*900/w > 3.5:
                print('    ', k, e.round(1))
    if len(sys.argv) > 1:
        write(found, s, Path(sys.argv[1]))
    return s, found


if __name__ == '__main__':
    main()
