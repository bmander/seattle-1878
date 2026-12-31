"""The camera and the lens of CI, Second Avenue south from Pike Street.

    python3 -m seattle.fits.fit_second_and_pike            the fit, and what else the lens could be
    python3 -m seattle.fits.fit_second_and_pike --write    and the camera into data/later/captions.json
    python3 -m seattle.tools.later_photographs captions    then takes it to the scene

Viewfinder has the axis of the lens in the middle of the print and the camera tilted a degree down.
But the corners of the houses lean outward to the foot at both edges, as in a picture taken with the
camera tilted up. So the print is the lower part of its plate, and the axis lies near its upper edge.

Three kinds of evidence hold the camera. The marks count at the places where the other photographs put
them, each with its uncertainty, since the places of the survey were solved with this very camera. The
lean of upright edges gives the tilt. Long straight edges say whether the lens bends lines. `k1` is the
usual coefficient: a point at r focal lengths from the axis moves out by the share k1 r^2. A barrel has
it below zero.
"""
import json
import sys
from functools import cache
from math import asin, atan, atan2, degrees, radians, tan

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

from seattle.paths import DATA, PUBLIC
from seattle.tools.later_photographs import GRID, stored

LETTER = 'CI'
# Edges that were built plumb, from the top to the foot in pixels of the scan.
UPRIGHT = {
    'house at the left, corner, upper floor': ((43, 162), (40, 276)),
    'house at the left, corner, lower floor': ((36.5, 332), (33.5, 425)),
    'house at the left, porch post': ((60.5, 336), (56, 408)),
    'cottage, last porch post': ((186.5, 360), (183.7, 428)),
    'cottage, second porch post': ((156.5, 368), (154.3, 428)),
    'cottage, corner of the wall': ((165, 312), (163.8, 334)),
    'university, east corner': ((186.5, 190), (185.7, 212)),
    'university, west corner': ((273, 186), (272.3, 214)),
    'barn of the blacksmith, corner': ((634, 372), (633, 440)),
    'house at the right, corner': ((1141, 368), (1145, 424)),
    'house at the right, window, left': ((1255, 405), (1257.5, 446)),
    'house at the right, window, right': ((1282, 405), (1285, 446)),
    'white house beyond Pike, left': ((1022.5, 327), (1022.5, 348)),
    'white house beyond Pike, right': ((1077.5, 327), (1077.7, 348))}
# Long edges that were built straight.
STRAIGHT = {
    'house at the left, corner': ((44, 155), (34, 425)),
    'house at the right, eave': ((1145, 366), (1299, 367)),
    'house at the right, ridge': ((1122, 273), (1295, 271)),
    'fence, rail': ((3, 446), (192, 438)),
    'cottage, rake of the gable': ((66, 247), (113, 341))}
PLUMB = .011  # how far from plumb such an edge may be, with the reading of short ones
BOW = .0008   # and how far a long one bows, as a share of its length
ALONG = 5     # metres that a mark may slide on the line of sight of the only other photograph that has it
RUN = 6       # pixels along an edge that err together
# Metres east, north and up, three turns, the lens, the axis across and down in pixels, k1, k2, height by width, skew.
FIELDS = 'x y z right up ahead lens across down k1 k2 height skew'.split()
UNIT = np.array([1, 1, 1, .01, .01, .01, .01, 100, 100, .1, .1, .01, .01])
POSE = [k for k in FIELDS[:7] if k != 'y']
# How far north the tripod stood. Left free it goes 0.95 ± 0.6 m farther, which only lowers the sum by 2.4,
# and takes the hip house at the left edge 15 px out of its place, which rests on the maps and AA as well.
NORTH = 430.927


@cache
def tone():
    return gaussian_filter(cv2.imread(str(PUBLIC/f'survey/later/{LETTER}.jpg'), 0).astype(float), .7)


def trace(a, b):
    """Points of the edge between two pixels, and the scatter about them."""
    a, b = np.array(a, float), np.array(b, float)
    for reach in (3, 2, 2):
        long = np.hypot(*(b-a))
        t = (b-a)/long
        n, s, d = np.array([-t[1], t[0]]), np.arange(0, long, 1), np.arange(-reach, reach+.01, .1)
        at = a+s[:, None, None]*t+d[:, None]*n
        steep = np.gradient(map_coordinates(tone(), [at[..., 1], at[..., 0]], order=3, mode='nearest'), axis=1)
        k = np.argmax(abs(steep.mean(0)))
        weight = np.clip(steep*np.sign(steep.mean(0)[k]), 0, None)*np.exp(-.5*(d-d[k])**2)+1e-9
        off, strong = (weight*d).sum(1)/weight.sum(1), weight.max(1)
        ok = strong > .35*np.median(strong)
        for _ in range(5):
            err = off-np.polyval(np.polyfit(s[ok], off[ok], 2), s)
            ok &= abs(err) < max(.25, 3.7*np.median(abs(err[ok])))
        line = np.polyfit(s[ok], off[ok], 1)
        a, b = a+line[1]*n, a+long*t+np.polyval(line, long)*n
    return (a+s[:, None]*t+(off-np.polyval(line, s))[:, None]*n)[ok], np.std(err[ok])


def views():
    """All surveyed photographs, with the corrections of data/cameras.json."""
    fixed, out = json.loads((DATA/'cameras.json').read_text())['cameras'], {}
    for q in json.loads((PUBLIC/'survey/controls.json').read_text())['photos']+stored():
        c = fixed.get(q['letter'], dict(move=[0]*3, turn=[0]*3, lens=0))
        out[q['letter']] = dict(cam=np.array(q['cam'])+c['move'], axes=Rotation.from_rotvec(c['turn']).as_matrix()@q['axes'], f=np.exp(c['lens'])/2/tan(radians(q['fov']/2)),
                                centre=q.get('centre', (.5, .5)), aspect=q['aspect'], rms=q.get('rms') or 1, marks=q['marks'], size=q.get('size'), fov=q['fov'])
    return out


def crossing(rays, at):
    """Where lines of sight cross, with the covariance. One line alone leaves the place along it open."""
    first = at
    for _ in range(6):
        parts = [(np.eye(3)/ALONG**2, first)] if len(rays) == 1 else []
        for q, (u, v) in rays:
            r = q['axes'].T@[(u-q['centre'][0])/q['f'], (q['centre'][1]-v)/q['f']/q['aspect'], 1]
            r /= np.linalg.norm(r)
            wide = max(1, np.linalg.norm(at-q['cam']))*max(1, q['rms'])/900/q['f']
            parts.append(((np.eye(3)-np.outer(r, r))/wide**2, q['cam']))
        spread = np.linalg.inv(sum(p for p, _ in parts))
        at = spread@sum(p@c for p, c in parts)
    return at, spread*max(1, sum((at-c)@p@(at-c) for p, c in parts)/max(1, 2*len(rays)-3))


class Print:
    def __init__(self):
        every = views()
        self.q = q = every.pop(LETTER)
        self.wide, self.high = q['size']
        self.names, at, spread, seen = [], [], [], []
        for m in q['marks']:
            rays = [(p, o['obs']) for p in every.values() for o in p['marks'] if o['id'] == m['id']]
            if rays:
                a, c = crossing(rays, np.array(m['xyz'], float))
                self.names.append(m['name']), at.append(a), spread.append(c), seen.append(np.array(m['obs'])*q['size'])
        self.at, self.spread, self.seen = np.array(at), np.array(spread), np.array(seen)
        self.turn, self.cam, self.f = q['axes'], q['cam'], self.wide/2/tan(radians(q['fov']/2))
        lean = []
        for ends in UPRIGHT.values():
            p, noise = trace(*ends)
            slope = np.polyfit(p[:, 1], p[:, 0], 1)[0]
            lean.append((*p.mean(0), slope, np.hypot(PLUMB, noise*RUN**.5/np.sqrt(((p[:, 1]-p[:, 1].mean())**2).sum()))))
        self.lean = np.array(lean)
        self.edges = []
        for ends in STRAIGHT.values():
            p, noise = trace(*ends)
            t = p[-1]-p[0]
            long = np.hypot(*t)
            t /= long
            s = (p-p.mean(0))@t
            reading = noise*np.sqrt(RUN*np.linalg.inv((b := np.c_[s**2, s, s**0]).T@b)[0, 0])*(long/2)**2
            self.edges.append((p[::3], t, np.array([-t[1], t[0]]), long, np.hypot(reading, BOW*long)))

    def lens(self, s, x, y):
        """Pixels of a direction x to the right and y down, in focal lengths."""
        r = x*x+y*y
        bend = 1+s['k1']*r+s['k2']*r*r
        f = self.f*np.exp(s['lens'])
        return np.c_[self.wide/2+s['across']+f*(x+s['skew']*y)*bend, self.high/2+s['down']+f*y*bend*(1+s['height'])]

    def back(self, s, px):
        f = self.f*np.exp(s['lens'])
        z = (px-[self.wide/2+s['across'], self.high/2+s['down']])/f
        for _ in range(25):
            z = z-(self.lens(s, *z.T)-px)/f
        return z

    def axes(self, s):
        return Rotation.from_rotvec([s['right'], s['up'], s['ahead']]).as_matrix()@self.turn

    def px(self, s, points):
        x, y, z = self.axes(s)@(points-self.cam-[s['x'], s['y'], s['z']]).T
        return self.lens(s, x/z, -y/z)

    def misses(self, s):
        """Errors in their own standard deviations: marks, uprights, straight edges."""
        near = np.stack([(self.px(s, self.at+e)-self.px(s, self.at-e))*50 for e in np.eye(3)*.01], -1)
        cov = near@self.spread@near.transpose(0, 2, 1)+np.eye(2)*(self.wide/900)**2
        marks = np.linalg.solve(np.linalg.cholesky(cov), (self.px(s, self.at)-self.seen)[..., None])[..., 0]
        px, seen, sure = self.lean[:, :2], self.lean[:, 2], self.lean[:, 3]
        z = self.back(s, px)
        a, b, c = (np.c_[z[:, 0], -z[:, 1], np.ones(len(z))]-1e-4*self.axes(s)[:, 2]).T
        d = self.lens(s, a/c, -b/c)-px
        bows = []
        for p, t, n, long, wide in self.edges:
            w = self.back(s, p)*self.f*np.exp(s['lens'])
            w -= w.mean(0)
            bows.append(np.polyfit(w@t, w@n, 2)[0]*(long/2)**2/wide)
        return marks, (d[:, 0]/d[:, 1]-seen)/sure, np.array(bows)

    def fit(self, more=(), leave=None, **held):
        """`leave` takes out one kind of evidence or a side of the uprights."""
        free = [FIELDS.index(k) for k in (*POSE, *more)]
        held = dict(y=NORTH-self.cam[1]) | held
        base = np.array([held.get(k, 0) for k in FIELDS], float)

        def sizes(p):
            v = base.copy()
            v[free] = p*UNIT[free]
            return dict(zip(FIELDS, v))

        def errors(p):
            marks, leans, bows = self.misses(sizes(p))
            left = self.lean[:, 0] < self.wide/2
            leans = {'uprights': leans[:0], 'left': leans[~left], 'right': leans[left]}.get(leave, leans)
            return np.concatenate([[] if leave == 'marks' else marks.ravel(), leans, bows])
        t = least_squares(errors, np.zeros(len(free)), x_scale='jac')
        sure = np.sqrt(np.diag(np.linalg.pinv(t.jac.T@t.jac)))*UNIT[free]
        return sizes(t.x), dict(zip((FIELDS[i] for i in free), sure)), 2*t.cost


def main():
    p = Print()
    up = lambda s: degrees(asin(p.axes(s)[2, 2]))
    line = lambda name, s, sure, chi, more: print(f'{name:32s}{chi:7.1f}  tilt {up(s):+.1f}', *(
        f'axis {p.high/2+s[k]:.0f} ± {sure[k]:.0f} px down' if k == 'down' else f'{k} {s[k]:+.3f} ± {sure[k]:.3f}' for k in more), sep='  ')
    print(f'{len(p.at)} marks, {len(p.lean)} uprights, {len(p.edges)} straight edges. Sum of squares, in standard deviations:')
    for name, more in {'axis in the middle': [], 'axis in the middle, bent': ['k1'], 'axis up or down': ['down'], 'the same, bent': ['down', 'k1'], 'bent twice': ['down', 'k1', 'k2'],
                       'axis anywhere': ['across', 'down'], 'anywhere, bent': ['across', 'down', 'k1'], 'print stretched or skewed': ['down', 'height', 'skew']}.items():
        line(name, *p.fit(more), more)
    print('With a part of the evidence left out:')
    for leave in ('uprights', 'left', 'right'):
        line(leave, *p.fit(['down', 'k1'], leave), ['down', 'k1'])
    print('With a barrel held:', *(f'k1 {k}: {p.fit(["down"], k1=k)[2]:.1f}' for k in (-.02, -.05, -.1, -.2)), sep='  ')
    s, sure, _ = p.fit(['down'])
    for name, was, now in zip(UPRIGHT, *(p.misses(k)[1]*p.lean[:, 3]*100 for k in (p.fit()[0], s))):
        print(f'  {name:40s} off plumb by {was:+5.1f} before, {now:+5.1f} px in 100 now')
    if '--write' in sys.argv:
        right, _, ahead = p.axes(s)@GRID
        az, tilt = atan2(-ahead[0], ahead[1]), asin(ahead[2])
        level = np.array([np.cos(az), np.sin(az), 0])
        roll = atan2(right@np.cross(level, ahead), right@level)
        f = p.f*np.exp(s['lens'])
        path = DATA/'later/captions.json'
        captions = json.loads(path.read_text())
        captions[LETTER]['pose'] = dict(cam=np.round(p.cam+[s['x'], s['y'], s['z']], 3).tolist(), az=round(az, 6), tilt=round(tilt, 6), roll=round(roll, 6),
                                        fov=round(degrees(2*atan(p.wide/2/f)), 4), centre=[.5, round(float(.5+s['down']/p.high), 5)])
        path.write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(c, ensure_ascii=False)}' for k, c in captions.items())+'\n}\n')
        print('camera written:', captions[LETTER]['pose'])


if __name__ == '__main__':
    main()
