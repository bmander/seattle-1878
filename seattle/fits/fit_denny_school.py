"""The cameras of four close photographs of the Denny School and the sizes of the building.

    python3 -m seattle.fits.fit_denny_school            the solution
    python3 -m seattle.fits.fit_denny_school FOLDER     the same, and the entries LA to LD of the walk

LA and LB show the school of 1884, LC and LD the one with the wings of 1891, all of them from the corner of Fifth and
Battery. The four are solved together with one set of sizes. The plan is that of the Sanborn maps of 1888 and 1893 and
may stray by some decimetres, the heights are free. Nothing else gives the scale. The horizon lies low on all four
plates, so the lens was raised or the print is cut, and the height of the place it points to is solved too.

FOLDER holds the scans of the libraries as they come, la.jpg to ld.jpg."""
import json
import sys
from math import atan2, cos, radians, sin
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread, tied
from seattle.paths import DATA, PUBLIC

# FLOOR is the elevation of the foot of the siding in the scene. It is not solved: at -0.2 the cameras of LC and LD
# stand 1.2 m above Battery Street and the walk before the wall of the yard lies on the ground of the model.
AT, TURN, FLOOR = (-72.4, 1298.4), radians(16.2), -.2
# Pixels of the scans as the libraries give them, without the line of text below.
SIZE = dict(LA=(768, 436), LB=(640, 447), LC=(700, 536), LD=(629, 512))

FIRST = -11701  # the marks of LA are numbered down from here, those of LB from a hundred below
SIDEWAYS = .02  # how far beside the middle of the print the lens may point, in shares of its width

# ---- Metres in the frame of the model, u along Battery Street to the east, v to the north, z from the foot of the
# siding. A guess and its freedom.
SHAPE = dict(
    west=(-16, .25), south=(-14, .25), east=(16.5, .25), north=(13.5, .4), cl=(-5.6, .25), cr=(5.6, .25), cf=(-16.5, .25),
    sw=(-24, .3), sf=(-4.5, .3), sb=(5, .3),
    wl=(-38, .3), wr=(-28, .3), wf=(-14, 1), wb=(13.5, 3), el=(28.5, .4), er=(39.5, .4), ef=(-14, .4),
    eave=(9.8, 2), over=(.85, .4), peak=(12.5, 2), speak=(12.5, 2), wpeak=(12.7, 2), weave=(9.8, 2),
    sill1=(.9, .6), head1=(3.6, .8), sill2=(5.8, .8), head2=(8.4, 1), wsill1=(.9, .6), whead1=(3.6, .8), wsill2=(5.8, .8), whead2=(8.4, 1),
    a1=(-14, 1), at=(-11, 1), a2=(-7.5, 1), c1=(-4, 1), ct=(0, 1), c2=(4, 1), bt=(10.5, 1.5), b2=(14, 1.5), one=(.5, .25), three=(1.7, .6),
    r1=(-12.4, 1), rt=(-9.3, 1), r2=(-6, 1), two=(1, .4),
    w1=(-36, 1), wt=(-33, 1), w2=(-30, 1), wone=(.5, .25), wthree=(1.7, .6),
    tu=(.4, .8), tv=(-.2, .8), base=(4.9, 1), zbase=(13.6, 2), stage=(3.4, 1), zstage=(20.6, 3), top=(1.2, .8), ztop=(24.5, 3),
    sg=(12.6, 1.5), sgu=(-39, .3), sgv=(0, 3), cv=(-4, 4), cu=(-33, 3), cz=(15, 3), cw=(1.2, .8),
    side=(4.6, 1), side2=(7.9, 1), side3=(11, 1),
)


def points(s):
    """What both states show: name, place, pixel to come."""
    o, e = s['over'], s['eave']
    q = dict(
        corner_foot=(s['west'], s['south'], 0), corner_eave=(s['west']-o, s['south']-o, e),
        inner_foot=(s['cl'], s['south'], 0), cross_foot=(s['cl'], s['cf'], 0), cross_foot2=(s['cr'], s['cf'], 0),
        inner_eave=(s['cl']-o, s['south']-o, e), cross_eave2=(s['cr']+o, s['cf']-o, e), cross_peak=((s['cl']+s['cr'])/2, s['cf']-o, s['peak']),
        east_foot=(s['east'], s['south'], 0), east_eave=(s['east']+o, s['south']-o, e),
        base_w=(s['tu']-s['base'], s['tv']+s['base'], s['zbase']), base_s=(s['tu']-s['base'], s['tv']-s['base'], s['zbase']), base_e=(s['tu']+s['base'], s['tv']-s['base'], s['zbase']),
        stage_w=(s['tu']-s['stage'], s['tv']+s['stage'], s['zstage']), stage_s=(s['tu']-s['stage'], s['tv']-s['stage'], s['zstage']), stage_e=(s['tu']+s['stage'], s['tv']-s['stage'], s['zstage']),
        dome=(s['tu']-s['top'], s['tv']-s['top'], s['ztop']),
    )
    for n, x, y, w in (('a1', 'a1', 'south', 'one'), ('at', 'at', 'south', 'three'), ('a2', 'a2', 'south', 'one'), ('c1', 'c1', 'cf', 'one'), ('ct', 'ct', 'cf', 'three'), ('c2', 'c2', 'cf', 'one'), ('bt', 'bt', 'south', 'three'), ('b2', 'b2', 'south', 'one')):
        for g, t in ((-1, 'l'), (1, 'r')):
            for k in ('sill1', 'head1', 'sill2', 'head2'):
                q[f'{n}{t}_{k}'] = (s[x]+g*s[w], s[y], s[k])
    for n, w in (('r1', 'one'), ('rt', 'two'), ('r2', 'one')):
        for g, t in ((-1, 'r'), (1, 'l')):
            for k in ('sill1', 'sill2', 'head2'):
                q[f'{n}{t}_{k}'] = (s['west'], s[n]+g*s[w], s[k])
    # The stair house of 1884.
    q |= dict(stair_foot=(s['sw'], s['sf'], 0), stair_foot2=(s['sw'], s['sb'], 0), stair_eave=(s['sw']-o, s['sf']-o, e), stair_eave2=(s['sw']-o, s['sb']+o, e),
              stair_peak=(s['sw']-o, (s['sf']+s['sb'])/2, s['speak']), stair_inner=(s['west'], s['sf'], 0), back_foot=(s['west'], s['north'], 0), back_eave=(s['west']-o, s['north']+o, e))
    # The wings of 1891.
    f = s['weave']
    q |= dict(wing_foot=(s['wl'], s['wf'], 0), wing_foot2=(s['wr'], s['wf'], 0), wing_foot3=(s['wl'], s['wb'], 0), wing_eave=(s['wl']-o, s['wf']-o, f), wing_eave2=(s['wr']+o, s['wf']-o, f),
              wing_eave3=(s['wl']-o, s['wb']+o, f), wing_peak=((s['wl']+s['wr'])/2, s['wf']-o, s['wpeak']), side_peak=(s['sgu'], s['sgv'], s['sg']),
              far_foot=(s['el'], s['ef'], 0), far_foot2=(s['er'], s['ef'], 0), far_eave=(s['el']-o, s['ef']-o, f), far_eave2=(s['er']+o, s['ef']-o, f), far_peak=((s['el']+s['er'])/2, s['ef']-o, s['wpeak']),
              stack_w=(s['cu']-s['cw'], s['cv'], s['cz']), stack_e=(s['cu']+s['cw'], s['cv'], s['cz']))
    for n, w in (('w1', 'wone'), ('wt', 'wthree'), ('w2', 'wone')):
        for g, t in ((-1, 'l'), (1, 'r')):
            for k in ('sill1', 'head1', 'sill2', 'head2'):
                q[f'{n}{t}_{k}'] = (s[n]+g*s[w], s['wf'], s['w'+k])
    # The long side of the west wing is the same to the left and to the right of its gable.
    for n, at, w in (('s1', s['side3'], 'wone'), ('s2', s['side2'], 'wthree'), ('s3', s['side'], 'wone'), ('s4', 0, 'two'), ('s5', -s['side'], 'wone'), ('s6', -s['side2'], 'wthree'), ('s7', -s['side3'], 'wone')):
        for g, t in ((-1, 'r'), (1, 'l')):
            q[n+t] = (s['wl'], s['sgv']+at+g*s[w], s['wsill2'])
    return q


_ = None
PICKS = dict(
    LA=dict(corner_foot=(363, 375.8), corner_eave=(359, 185.7), inner_foot=(490.5, 373), cross_foot=(515.7, 373.2), cross_foot2=(624.2, 372), inner_eave=(491, 202.4), cross_eave2=(642.5, 216), cross_peak=(583, 172.5),
            east_foot=(687.5, 371.3), base_w=(379.5, 167.5), base_s=(428.7, 156.7), base_e=(495.5, 167), stage_w=(387.5, 102.5), stage_s=(432.5, 88.7), stage_e=(486.7, 97), dome=(433.7, 46.2),
            stair_foot=(196.2, 375.7), stair_eave=(190.5, 193), stair_eave2=(136.2, 210), stair_peak=(161.2, 174), stair_inner=(291.2, 374),
            a1l_sill2=(386.8, 284.5), a1r_sill2=(399, 284.5), a1l_head2=(386.8, 241), a1l_sill1=(386.8, 356.7), a1r_sill1=(399, 356.7), a1l_head1=(_, 313),
            atl_sill2=(415.8, 286.7), atr_sill2=(448.2, 287.5), atl_sill1=(415.8, 356.7), atr_sill1=(448.2, 356.7), a2l_sill2=(464.2, 288.5), a2r_sill2=(475, 289), a2l_sill1=(464.2, 356.7), a2r_head2=(475, 248.5),
            c1l_sill2=(534, 288.5), c1r_sill2=(544, 288.8), c1l_head2=(534, 248.7), c1l_sill1=(534, 356.5), c1l_head1=(_, 315.5), ctl_sill2=(559.7, 290), ctr_sill2=(586.2, 291.5), c2l_sill2=(601, 292.5), c2r_sill2=(610, 292.7), c2r_sill1=(610, 356.5),
            btl_sill2=(632.5, 297.5), btr_sill2=(655.5, 298.5), b2l_sill2=(667, 299), b2r_sill2=(673.7, 299.2), b2r_sill1=(674, 356.3),
            r1l_sill2=(340.5, 284.5), r1r_sill2=(347.5, 284.2), r1r_head2=(347.5, 242.5), r1r_sill1=(347.5, 356.5), rtl_sill2=(316.2, 286.7), rtr_sill2=(330, 286.5), r2l_sill2=(299.5, 289), r2r_sill2=(306.5, 288.8), r2l_sill1=(299.5, 356.5)),
    LB=dict(back_foot=(178.6, 326.4), back_eave=(166, 221), stair_foot2=(203.6, _), stair_foot=(278, 324.4), stair_inner=(319.6, 326), stair_eave2=(188, 203), stair_peak=(235, 171.6), stair_eave=(285.6, 193),
            corner_foot=(397.4, 326), corner_eave=(403.6, 200.4), inner_foot=(438, 328), cross_foot=(453, 328.3), cross_foot2=(477.4, 330), inner_eave=(438, 220), cross_peak=(472, 209), cross_eave2=(485, 238.6),
            base_w=(307, 193.6), base_s=(360, 191), base_e=(382, 200), stage_w=(312.4, 147), stage_s=(361, 143.6), stage_e=(379, 155), dome=(350, 118),
            r1l_sill2=(371, 265.5), r1r_sill2=(381, 265.5), r1l_head2=(371, 237.5), r1l_sill1=(371, 314), r1r_sill1=(381, 314), rtl_sill2=(344.4, 266.5), rtr_sill2=(360.6, 266.5), rtl_sill1=(344, 314.2), r2l_sill2=(324, 267.8), r2r_sill2=(333.4, 267.8), r2r_sill1=(333.4, 314.2)),
    LC=dict(corner_foot=(347.4, 352), corner_eave=(350, 216), inner_foot=(441, _), cross_foot=(456.6, 350), cross_foot2=(532.6, 350), inner_eave=(440, 225.5), cross_eave2=(546, 236.4), cross_peak=(503, 206), east_foot=(581.5, 350.5), east_eave=(589.8, 247),
            base_w=(366, 212), base_s=(399, 199.4), base_e=(445, 206), stage_w=(370.6, 163.6), stage_s=(399, 151), stage_e=(439, 158), dome=(405, 121),
            wing_foot=(103.5, 352.6), wing_foot2=(233.3, 352.2), wing_foot3=(43, 356.4), wing_eave=(93.6, 186.4), wing_eave2=(246.6, 203.6), wing_eave3=(37, 241), wing_peak=(175.6, 163), side_peak=(57.8, 191),
            far_foot=(643, 350), far_foot2=(686, 350.5), far_eave=(641, 255.3), far_peak=(669.5, 239.8), stack_w=(121, 149), stack_e=(152, 154),
            w1l_sill2=(122, 271.8), w1r_sill2=(136, 272), w1l_head2=(122, 234), w1l_sill1=(122, 334), w1r_sill1=(136, 334), w1l_head1=(_, 296), wtl_sill2=(153, 273.5), wtr_sill2=(188, 275.5), wtl_sill1=(153, 334.3), wtr_sill1=(188, 334.4), w2l_sill2=(203.8, 276.5), w2r_sill2=(216, 277), w2r_head2=(216, 242), w2l_sill1=(203.8, 334.5), w2r_sill1=(216, 334.5),
            s1l=(45.6, _), s1r=(47.6, _), s2l=(49.0, _), s2r=(56.0, _), s3l=(56.6, _), s3r=(59.4, _), s4l=(66.0, _), s4r=(71.0, _), s5l=(77.0, _), s5r=(80.0, _), s6l=(84.0, _), s6r=(91.0, _), s7l=(95.6, _), s7r=(99.0, _),
            a1l_sill2=(368, 286.5), a1r_sill2=(377.4, 286.7), atl_sill2=(388.8, 287.6), atr_sill2=(411.4, 288.2), atl_sill1=(389.8, 336), a2l_sill2=(422.4, 288.6), c1l_sill2=(469.4, 288.6), c1r_sill2=(477.4, 289), ctl_sill2=(488, 290), ctr_sill2=(507.4, 291.5), c2l_sill2=(518, 292.5), c2r_sill2=(524, 292.7)),
    LD=dict(corner_foot=(323.4, 314), corner_eave=(324, 186), inner_foot=(404.4, _), cross_foot=(419.4, 316), cross_foot2=(488, 317), inner_eave=(405, 199.4), cross_eave2=(502, 210.6), cross_peak=(465, 180.6), east_foot=(528, 318),
            base_w=(324, 180), base_s=(360.4, 170), base_e=(402.4, 178), stage_w=(329.4, 132), stage_s=(361, 121), stage_e=(397.4, 128.6), dome=(367, 93.4),
            wing_foot=(100, 311.7), wing_foot2=(216.7, 312), wing_foot3=(13, 314), wing_eave=(91, 150), wing_eave2=(231.7, 170.8), wing_eave3=(3.7, 200.8), wing_peak=(167, 130.5), side_peak=(38.3, 153.3),
            far_foot=(581, 319.3), far_foot2=(620, 320), far_peak=(608.5, 216.3), far_eave=(584, 229.5), stack_w=(99.7, 113), stack_e=(130.5, 119.5),
            w1l_sill2=(117.5, 236), w1r_sill2=(128.8, 236.5), w1l_sill1=(117, 294.6), w1r_sill1=(128.5, 295), wtl_sill2=(145, 238.3), wtr_sill2=(176.2, 240), wtl_sill1=(145, 296), wtr_sill1=(176.2, 297.5), w2l_sill2=(191.2, 242), w2r_sill2=(201.7, 242.7), w2r_head2=(201.7, 208.5), w2r_sill1=(201.7, 299.5),
            s1l=(15.3, _), s1r=(18.7, _), s2l=(20.8, _), s2r=(29.2, _), s3l=(32.2, _), s3r=(35.8, _), s4l=(44.2, _), s4r=(52.5, _), s5l=(62.5, _), s5r=(66.7, _), s6l=(71.2, _), s6r=(82.5, _), s7l=(88.3, _), s7r=(92.5, _),
            a1l_sill2=(340, 253), a1r_sill2=(348, 253.5), atl_sill2=(357.5, 255.5), atr_sill2=(377.4, 256.7), a2l_sill2=(388, 259), c1l_sill2=(432.4, 258.6), c1r_sill2=(438.4, 259.5), ctl_sill2=(449, 261), ctr_sill2=(466, 261.8), c2l_sill2=(474, 262.6), c2r_sill2=(480, 263), btl_sill2=(492.5, 267), b2l_sill2=(513.5, 269), b2r_sill2=(519, 270)),
)


def world(p):
    u, v, z = np.array(p, float).T
    return np.stack([AT[0]+u*cos(TURN)-v*sin(TURN), AT[1]+u*sin(TURN)+v*cos(TURN), FLOOR+z], -1)


def solve():
    order, n = list(PICKS), len(SHAPE)
    middle = {k: v[0] for k, v in SHAPE.items()}

    def off(cam, s, letter):
        q, picks = points(s), PICKS[letter]
        got = project(cam[:7], world([q[k] for k in picks]), SIZE[letter], (cam[8], cam[7]))
        return got-np.array([[np.nan if c is None else c for c in v] for v in picks.values()], float)

    def cost(x):
        s, tie = tied(x[:n], SHAPE)
        out = [tie]
        for i, letter in enumerate(order):
            cam = x[n+9*i:n+9*i+9]
            d = np.nan_to_num(off(cam, s, letter))/SIZE[letter][0]*900
            out += [d.ravel(), [cam[4]/.02, cam[5]/.02, (cam[8]-.5)/SIDEWAYS]]
        return np.concatenate(out)

    # Each camera alone first, on the guess.
    cams = []
    for letter in order:
        best = None
        for u, v in ((-55, -50), (-70, -35), (-45, -30), (-60, -15)):
            for f in (.9, 1.4):
                x, y, _z = world([(u, v, 0)])[0]
                to = world([(-8, -5, 0)])[0]
                start = [x, y, FLOOR+.5, atan2(to[1]-y, to[0]-x), 0, 0, f*SIZE[letter][0], .7, .5]
                r = least_squares(lambda c: np.r_[np.nan_to_num(off(c, middle, letter)).ravel(), c[4]/.02, c[5]/.02], start, loss='soft_l1', x_scale=[5, 5, 1, .1, .02, .02, 200, .1, .01], max_nfev=300)
                best = r if best is None or r.cost < best.cost else best
        cams.append(best.x)
    r = least_squares(cost, np.concatenate([list(middle.values()), *cams]), loss='soft_l1', x_scale='jac', max_nfev=400)
    s = tied(r.x[:n], SHAPE)[0]
    return r, s, {letter: (r.x[n+9*i:n+9*i+9], off(r.x[n+9*i:n+9*i+9], s, letter)) for i, letter in enumerate(order)}


def frame(p):
    """Back from the scene to the frame of the model."""
    x, y = p[0]-AT[0], p[1]-AT[1]
    return x*cos(TURN)+y*sin(TURN), y*cos(TURN)-x*sin(TURN), p[2]-FLOOR


WORDS = dict(
    LA=dict(title='The Denny School, just built', dated='1884', library='UW Libraries, UW21451z',
            notes='The school that Stephen J. Meany designed, from the corner of Fifth and Battery. The ground before it is raw earth, and the posts of a fence stand without rails. A lattice goes round the foot of the belfry, whose sashes let the sky through. The camera stood above the later street, which was cut down to its grade in about 1891.'),
    LB=dict(title='The Denny School from the west', dated='about 1890', library='UW Libraries, Warner 152',
            notes='Warner and Randolph took this from Fifth. The stair house at the west end has its porch with a balcony, and the belfry now carries a flagpole. In 1891 the porch gave way to a wing.'),
    LC=dict(title='The Denny School with its new wings', dated='about 1892', library='MOHAI, imlsmohai 6922',
            notes='The library dates the print to about 1890, but the wings of 1891 by John Parkinson stand at both ends. The yard is held by a new wall of planks with steps at the corner, and six young street trees stand between stakes. Children wait on the yard.'),
    LD=dict(title='The Denny School, about 1902', dated='about 1902', library='UW Libraries, A. Curtis 04327',
            notes='Four of the street trees have grown since LC. The basement of the west wing opens to Fifth with doors of its own. The library writes “circa 1905”, but the negative has nearly the same number as FJ of about 1902. The regrade of the hill took part of the school in 1906 and the rest in 1928. Its belfry stands in Denny Park.'),
)
# The print within the scan, without the card on which it is mounted: left, top, right, bottom.
CROP = dict(LA=(0, 0, 768, 436), LB=(46, 54, 597, 374), LC=(14, 12, 685, 500), LD=(2, 0, 627, 500))
SOURCE = dict(LA='seattle/id/1453', LB='warner/id/152', LC='imlsmohai/id/6922', LD='curtis/id/1536')
# What a pick is called in the entry. Of the windows those that say most are kept.
NAMES = dict(
    corner_foot='main block, south-west corner, foot of the siding', corner_eave='main block, south-west corner of the eaves', cross_foot='projection, west corner, foot of the siding', cross_foot2='projection, east corner, foot of the siding',
    cross_peak='peak of the pediment on Battery Street', cross_eave2='projection, east end of the eaves', east_foot='main block, south-east corner, foot of the siding', east_eave='main block, south-east corner of the eaves',
    base_w='foot of the belfry, north-west corner of its cornice', base_s='foot of the belfry, south-west corner of its cornice', base_e='foot of the belfry, south-east corner of its cornice',
    stage_w='belfry, north-west corner of the upper cornice', stage_s='belfry, south-west corner of the upper cornice', stage_e='belfry, south-east corner of the upper cornice', dome='top of the dome',
    stair_foot='stair house, south-west corner, foot of the siding', stair_eave='stair house, south-west corner of the eaves', stair_peak='stair house, peak of the gable', stair_eave2='stair house, north-west corner of the eaves', back_eave='main block, north-west corner of the eaves', back_foot='main block, north-west corner, foot of the siding',
    wing_foot='west wing, south-west corner, foot of the siding', wing_foot2='west wing, south-east corner, foot of the siding', wing_foot3='west wing, north-west corner, foot of the siding', wing_eave='west wing, south-west corner of the eaves', wing_eave3='west wing, north-west corner of the eaves', wing_peak='west wing, peak of the pediment', side_peak='west wing, peak of the gable on Fifth',
    far_foot='east wing, south-west corner, foot of the siding', far_foot2='east wing, south-east corner, foot of the siding', far_peak='east wing, peak of the pediment', stack_w='chimney of the west wing, west edge', stack_e='chimney of the west wing, east edge',
    a1l_sill2='first upper window of the front, west end of the sill', ctr_sill2='upper window of the projection, east end of the sill', b2r_sill2='last upper window of the front, east end of the sill', a1r_sill1='first lower window of the front, east end of the sill',
    r2l_sill1='west side of the main block, lower window, north end of the sill', r1r_sill2='west side of the main block, upper window, south end of the sill', w1l_sill2='west wing, first upper window, west end of the sill', w2r_sill1='west wing, last lower window, east end of the sill',
)


def write(found, s, folder):
    """Pictures and entries of the walk."""
    from PIL import Image
    rows, at = [], points(s)
    for k, (n, words) in enumerate(WORDS.items()):
        cam, (l, t, r, b), (w, h) = found[n][0], CROP[n], SIZE[n]
        marks = {name: (world([at[key]])[0], np.subtract(PICKS[n][key], (l, t))) for key, name in NAMES.items() if key in PICKS[n] and None not in PICKS[n][key]}
        q = entry(n, cam[:7], marks, size=(r-l, b-t), source='https://digitalcollections.lib.washington.edu/digital/collection/'+SOURCE[n], first=FIRST-100*k, centre=((cam[8]*w-l)/(r-l), (cam[7]*h-t)/(b-t)), **words)
        with Image.open(folder/f'{n.lower()}.jpg') as im:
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
    n = len(SHAPE)
    for i, (letter, (cam, d)) in enumerate(found.items()):
        w = SIZE[letter][0]
        print(letter, 'u, v, z', np.round(frame(cam), 2), '+-', sd[n+9*i:n+9*i+3].round(2), 'tilt roll', cam[4:6].round(3), f'f/w {cam[6]/w:.2f} middle {cam[8]:.3f} {cam[7]:.2f} rms {np.sqrt(np.nanmean(d**2)*2)*900/w:.2f} px at 900 wide')
        for k, e in zip(PICKS[letter], d):
            if np.nan_to_num(np.abs(e)).max()*900/w > 3:
                print('    ', k, e.round(1))
    if len(sys.argv) > 1:
        write(found, s, Path(sys.argv[1]))


if __name__ == '__main__':
    main()
