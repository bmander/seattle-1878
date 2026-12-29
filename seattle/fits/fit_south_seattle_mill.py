"""The lumber in the yard of Newell's mill, board by board, from photograph EK.

    python3 -m seattle.fits.fit_south_seattle_mill              solves the piles and writes data/south-seattle-mill.json
    python3 -m seattle.fits.fit_south_seattle_mill over X.png   draws them on the scan too, twice as large

The camera is that of fit_newell. The frame is that of fit_newell too: x east along the mill, y north, both from the
south west corner of its walls, z up from Seventh Avenue. The yard is taken as level, 0.64 m below Seventh, as the
feet of the posts have it to about 0.3 m. A mark is a pixel of the scan and a height above that yard in metres.

What is measured: where a pile lies, how long and how high it is, the way of its boards, and every board that has a
line of its own below. What is a guess: the boards inside a pile, whose number follows from the width and the
thickness given, how far each end stands out, the heights of loose boards that no foot gives, and the slabs and
chips of a heap, of which the picture gives the place, the size and the lie but not the pieces.
"""
import json
import sys

import numpy as np

from seattle.fits.fit_newell import STREET, in_walk
from seattle.paths import DATA, PUBLIC
from seattle.tools.photo_desk import Desk

YARD = -.64
TONES = 'white cream buff tan weathered plank pile'.split()
W, C, B, T, G, P, K = range(7)
# How many metres wide and thick the boards of a pile are, if it does not say.
WIDE, THICK = .24, .05


class Yard:
    def __init__(self):
        self.desk, self.rand, self.parts, self.solids, self.covers, self.mounds = Desk('EK'), np.random.default_rng(1902), {}, {}, {}, {}
        o, x, y = (np.array(in_walk(np.array(p, float)))[:2] for p in ((0, 0, 0), (1, 0, 0), (0, 1, 0)))
        self.foot, self.turn = o, np.array([x-o, y-o])

    # ---- from the picture to the yard
    def ray(self, u, v):
        way = self.desk.at(u, v, z=STREET-5)-self.desk.cam
        flat = lambda p: np.array([*(self.turn@p[:2]), p[2]])
        eye = self.desk.cam
        return np.array([*(self.turn@(eye[:2]-self.foot)), eye[2]-STREET]), flat(way)

    def on(self, u, v, up=0.):
        """The point of the ray so many metres above the yard."""
        eye, way = self.ray(u, v)
        return eye+way*(YARD+up-eye[2])/way[2]

    def cast(self, u, v, plane):
        """The point of the ray on a plane through three points."""
        eye, way = self.ray(u, v)
        p, q, r = map(np.array, plane)
        n = np.cross(q-p, r-p)
        return eye+way*np.dot(p-eye, n)/np.dot(way, n)

    def px(self, points):
        p = np.atleast_2d(points)
        return self.desk.px(np.c_[p[:, :2]@self.turn+self.foot, p[:, 2]+STREET])

    def high(self, foot, v):
        """How high above the yard the point over a foot is that the picture has at v."""
        p, zs = self.on(*foot), np.linspace(YARD, 9, 400)
        return float(np.interp(-v, -self.px(np.c_[np.tile(p[:2], (400, 1)), zs])[:, 1], zs)-YARD)

    # ---- what lies there
    def begin(self, part):
        self.boards = self.parts.setdefault(part, [])
        self.solid, self.cover = self.solids.setdefault(part, []), self.covers.setdefault(part, [])
        self.mound = self.mounds.setdefault(part, [])

    def add(self, p, q, wide=WIDE, thick=THICK, tone=C, normal=(0, 0, 1)):
        p, q = np.array(p, float), np.array(q, float)
        e = (q-p)/np.linalg.norm(q-p)
        side = np.array([e[1], -e[0], 0])/np.hypot(e[0], e[1]) if np.hypot(e[0], e[1]) > 1e-4 else np.array([1., 0, 0])
        up = np.cross(side, e)
        roll = np.degrees(np.arctan2(np.dot(normal, side), np.dot(normal, up)))
        self.boards.append((*p, *q, wide, thick, roll, tone))

    def tone(self, tones):
        return int(self.rand.choice(np.atleast_1d(tones)))

    def one(self, a, b, wide=WIDE, thick=THICK, tone=C):
        """A single board between two marks (u, v, metres above the yard)."""
        self.add(self.on(*a), self.on(*b), wide, thick, tone)

    def stack(self, near, far, side, top, wide=WIDE, thick=THICK, tones=(C, C, W, B), rag=.12, up=0., grow=0., closed=True):
        """A pile of boards laid close. near and far are the feet of its edge on the side of the eye, side the foot of the
        other corner at the near end or a width in metres to the left, top the height in the picture over near.
        Its lower boards end `grow` metres farther out for each metre down."""
        a, b, high = self.on(*near), self.on(*far), self.high(near, top)
        way = (b-a)/np.linalg.norm(b-a)
        left = np.array([-way[1], way[0], 0])
        across = np.dot(self.on(*side)-a, left) if np.ndim(side) else side
        skew = np.dot(self.on(*side)-a, way)/across if np.ndim(side) else 0
        n, m = max(1, round((high-up)/thick)), max(1, round(abs(across)/wide))
        for j in range(n):
            z = up+(j+.5)*(high-up)/n
            for i in range(m):
                s = across*(i+.5)/m
                e = self.rand.normal(0, rag, 2)
                self.add(a+left*s+way*(skew*s+e[0])+[0, 0, z], b+left*s+way*(skew*s+e[1]+grow*(high-z))+[0, 0, z],
                         abs(across)/m*.97, (high-up)/n*.9, self.tone(tones))
        if closed:
            self.solid.append([*np.array([a, b, b+left*across+way*skew*across, a+left*across+way*skew*across])[:, :2].ravel(), high])
        return high

    def fan(self, a, b, c, d, n, thick=THICK, wide=None, layers=1, tones=(C, C, W, B), rag=.15, plane=None, lift=.02, sag=0.):
        """A sheet of n boards. The first runs from the mark a to b, the last from c to d. In a plane, or each mark with its height."""
        spot = (lambda m: self.cast(*m[:2], plane)) if plane is not None else (lambda m: self.on(*m))
        a, b, c, d = map(spot, (a, b, c, d))
        up = np.cross(b-a, c-a)+np.cross(d-b, d-c)
        up *= np.sign(up[2])/np.linalg.norm(up)
        pitch = (np.linalg.norm(c-a)+np.linalg.norm(d-b))/2/max(1, n-1)
        if n > 4:
            self.cover.append([*np.array([k-up*(layers*thick*1.1+lift) for k in (a, b, d, c)]).ravel()])
        for j in range(layers):
            for i in range(n):
                t = np.clip((i+self.rand.normal(0, .18 if n > 2 else 0))/max(1, n-1), 0, 1)
                p, q = a+(c-a)*t, b+(d-b)*t
                e = self.rand.normal(0, rag, 2)
                way = (q-p)/np.linalg.norm(q-p)
                drop = up*(j*thick*1.1+self.rand.uniform(0, lift))
                p, q = p+way*e[0]-drop, q+way*e[1]-drop
                p[2], q[2] = max(p[2], YARD+.03), max(q[2], YARD+.03)
                if sag:
                    mid = (p+q)/2-[0, 0, sag]
                    tone = self.tone(tones)
                    self.add(p, mid, wide or min(.3, max(.1, pitch*.95)), thick, tone, up)
                    self.add(mid, q, wide or min(.3, max(.1, pitch*.95)), thick, tone, up)
                else:
                    self.add(p, q, wide or min(.3, max(.1, pitch*.95)), thick, self.tone(tones), up)

    def heap(self, foot, back, side, high, n, long=(.6, 2.2), way=None, spread=30, tones=(C, B, T, G), wide=(.05, .14), power=1.):
        """A heap of slabs: the middle of its foot on the near side and on the far side, half its breadth in metres, its height.
        way is the lie of the pieces, as two marks on the yard, and spread how many degrees they stray."""
        a, b = self.on(*foot), self.on(*back)
        mid, deep = (a+b)/2, np.linalg.norm(b-a)/2
        e = (b-a)/np.linalg.norm(b-a)
        s = np.array([-e[1], e[0], 0])
        lie = 0. if way is None else np.arctan2(*(self.on(*way[1])-self.on(*way[0]))[1::-1])
        self.mound.append([*mid[:2], *e[:2], deep, side, high])
        for _ in range(n):
            r, t = np.sqrt(self.rand.uniform()), self.rand.uniform(0, 2*np.pi)
            p = mid+e*r*np.cos(t)*deep+s*r*np.sin(t)*side
            z = high*(1-r**2)**power*self.rand.uniform(.92, 1.08)+.05
            h = lie+np.radians(self.rand.normal(0, spread)) if way else self.rand.uniform(0, np.pi)
            length = self.rand.uniform(*long)
            d = np.array([np.cos(h), np.sin(h), 0])*length/2
            fall = -2*high*np.dot(p-mid, d)/max(deep, side)**2*.8+self.rand.normal(0, .06)*length
            p, q = p+d+[0, 0, z+fall], p-d+[0, 0, z-fall]
            p[2], q[2] = max(p[2], YARD+.04), max(q[2], YARD+.04)
            self.add(p, q, self.rand.uniform(*wide), self.rand.uniform(.02, .05), self.tone(tones))

    def litter(self, outline, n, long, way=None, spread=25, tones=(B, T, G, G), wide=(.05, .13), up=(.02, .1)):
        """Loose pieces on the ground inside an outline of pixels."""
        ring = np.array([self.on(*p)[:2] for p in outline])
        lie = 0. if way is None else np.arctan2(*(self.on(*way[1])-self.on(*way[0]))[1::-1])
        low, top = ring.min(0), ring.max(0)
        while n:
            p = self.rand.uniform(low, top)
            x, y = ring.T
            x1, y1 = np.roll(ring, -1, 0).T
            if np.sum(((y > p[1]) != (y1 > p[1])) & (p[0] < (x1-x)*(p[1]-y)/(y1-y+1e-12)+x)) % 2 == 0:
                continue
            n -= 1
            h = lie+np.radians(self.rand.normal(0, spread)) if way else self.rand.uniform(0, np.pi)
            d = np.array([np.cos(h), np.sin(h)])*self.rand.uniform(*long)/2
            z = YARD+self.rand.uniform(*up, 2)
            self.add([*(p-d), z[0]], [*(p+d), z[1]], self.rand.uniform(*wide), self.rand.uniform(.015, .04), self.tone(tones))


NEW, OLD, DARK = (C, C, C, C, W, B), (T, G, G, P), (G, P, K, K)
# The lie of most of the lumber, from the lower left to the upper right.
LIE = ((100, 440), (200, 400))


def middle(y):
    """The piles between the mill and the lower edge, right of the slabs."""
    y.begin('piles')
    # The neat pile in the middle, some twelve courses of eight.
    y.stack((469, 392), (528, 367), (429, 382), 355, tones=NEW, rag=.07, grow=.12)
    y.stack((366, 388), (440, 362), 1.5, 373, tones=(T, G, B, C), rag=.2)
    y.fan((360, 383, .75), (497, 334, 1.5), (366, 378, .75), (505, 336, 1.45), 2, thick=.06, tones=(C, W))
    y.stack((372, 402), (430, 384), 1., 394, tones=(C, B, B), rag=.15)
    y.stack((410, 353), (478, 354), 1.1, 339, tones=NEW, rag=.2)
    # The double pile left of it, with a pile of three thick planks before it.
    y.stack((291, 443), (375, 413), .36, 427, wide=.36, thick=.17, tones=C, rag=.02)
    y.stack((282, 439), (367, 405), (268, 433), 406, wide=.3, thick=.09, tones=(C, C, B), rag=.1)
    y.stack((267, 433), (357, 399), .55, 394, wide=.28, thick=.08, tones=(C, C, B), rag=.12)
    y.stack((246, 420), (345, 384), 1., 401, tones=OLD, rag=.25)
    y.one((206, 441, .2), (262, 423, .2), .24, .15, C), y.one((221, 447, .15), (267, 432, .15), .22, .13, C)
    y.fan((206, 424, .15), (250, 411, .15), (207, 437, .1), (236, 426, .1), 4, tones=(B, T, C))
    # The long low pile of light boards, and the lights behind it.
    y.stack((190, 392), (320, 362), (180, 386), 375, thick=.045, tones=NEW, rag=.1, grow=.9)
    y.stack((318, 362), (393, 364), 1.2, 348, tones=NEW, rag=.3)
    y.fan((200, 385, .1), (350, 361, .15), (232, 389, .1), (330, 375, .1), 4, tones=OLD, rag=.3)
    # The bent boards at the left, on a heap of dark ones.
    y.fan((62, 361, .45), (194, 324, 1.05), (93, 383, .25), (249, 337, .85), 13, wide=.24, layers=2, tones=NEW, rag=.35, sag=-.1)
    y.fan((110, 381, .2), (285, 341, .3), (120, 384, .15), (262, 355, .3), 6, layers=3, tones=OLD, rag=.4)
    y.fan((218, 319, .75), (290, 321, .75), (240, 327, .75), (316, 332, .75), 7, layers=2, tones=(C, W, C), rag=.4)
    for u, v in ((252, 339), (272, 339), (311, 322+16)):
        p = y.on(u, v)
        y.add(p+[0, 0, 0], p+[0, 0, .68], .3, .3, P)
    y.fan((130, 306, .75), (183, 311, .75), (133, 312, .75), (197, 320, .6), 6, layers=2, tones=(C, W), rag=.35)
    for u, v in ((140, 322), (158, 324)):
        p = y.on(u, v)
        y.add(p, p+[0, 0, .65], .7, .3, G)
    y.fan((5, 318, .95), (126, 299, .95), (20, 335, .5), (128, 315, .5), 16, layers=4, tones=DARK+(T,), rag=.5, wide=.25)
    y.fan((8, 288, .3), (45, 285, .3), (8, 308, .3), (50, 296, .3), 8, layers=2, tones=DARK, rag=.4)
    y.fan((122, 334, .4), (165, 325, .4), (124, 343, .2), (160, 336, .2), 4, layers=2, tones=OLD)


def slabs(y):
    """The heaps of slabs, the sticks on the ground and the dark ends about the platform."""
    y.begin('slabs')
    y.heap((155, 306), (150, 286), 2.6, 1.1, 300, long=(.5, 1.7), way=((150, 306), (210, 290)), spread=35, tones=(C, B, B, T))
    y.heap((212, 311), (222, 284), 3.6, 1.9, 520, long=(.6, 2.6), way=((190, 308), (240, 304)), spread=26, tones=(C, B, B, T), power=.8)
    y.fan((250, 311, .1), (309, 279, 1.2), (283, 312, .1), (316, 284, 1.2), 9, layers=3, tones=(G, P, K, T), rag=.5)
    # Slabs over the whole left side, with the lie of the piles.
    y.litter([(5, 338), (55, 345), (95, 384), (200, 392), (232, 402), (200, 440), (110, 440), (5, 478)], 620, (.7, 3.4), LIE, 17, tones=(B, T, G, G, P), up=(.03, .42))
    y.litter([(5, 338), (55, 345), (95, 384), (200, 392), (232, 402), (200, 440), (110, 440), (5, 478)], 150, (.3, 1.2), None, tones=(C, B, T), up=(.2, .45))
    y.heap((175, 419), (172, 400), 1., .5, 45, long=(.7, 1.6), way=((155, 404), (200, 408)), spread=25, tones=(C, B, C), wide=(.12, .2))
    y.heap((210, 412), (215, 395), 1.2, .35, 60, long=(.6, 1.6), way=LIE, spread=22, tones=(B, T, C))
    for a, b, wide, tone in (((93, 400, .4), (111, 429, .3), .22, C), ((53, 413, .5), (59, 440, .2), .16, C), ((55, 398, .4), (59, 410, .4), .13, B), ((126, 375, .5), (131, 393, .3), .14, B),
                             ((125, 427, .3), (142, 409, .4), .1, C), ((140, 442, .3), (154, 430, .4), .12, B), ((155, 410, .6), (165, 438, .3), .3, B), ((8, 407, .4), (60, 395, .4), .1, C),
                             ((50, 396, .4), (122, 392, .4), .12, C), ((60, 398, .35), (115, 397, .35), .12, C), ((8, 357, .4), (62, 343, .5), .1, C), ((62, 343, .5), (129, 322, .5), .12, C),
                             ((46, 346, .4), (86, 338, .45), .1, B), ((82, 339, .45), (108, 325, .5), .1, C), ((57, 338, .5), (97, 328, .5), .3, B), ((57, 385, .4), (70, 391, .4), .13, C),
                             ((72, 392, .45), (85, 404, .4), .08, C), ((101, 385, .4), (122, 391, .4), .18, T), ((50, 415, .35), (108, 402, .35), .22, T), ((108, 429, .3), (200, 405, .35), .1, T),
                             ((130, 383, .3), (200, 368, .3), .12, B), ((115, 400, .3), (240, 369, .2), .14, G), ((20, 425, .3), (68, 441, .2), .14, T)):
        y.one(a, b, wide, .04, tone)
    # A stack of short blocks before the open gable, lower toward the west.
    a, b = y.on(118, 300), y.on(98, 300)
    west, north = (b-a)/np.linalg.norm(b-a), (y.on(133, 298)-a)/np.linalg.norm(y.on(133, 298)-a)
    for i, high in enumerate((1.95, 1.85, 1.35, .9, .65)):
        for j in range(round(high/.2)):
            for k in range(3):
                p = a+west*(i+.5)*.38+north*k*.56+[0, 0, .1+.2*j]+west*y.rand.normal(0, .02)
                y.add(p, p+north*.53, .35, .185, y.tone((B, B, C, T) if k == 0 else (B, T, T)))
    # Timbers and boards that lie about under the open gable.
    for a, b in (((80, 281, 1.6), (98, 293, .2)), ((70, 283, 1.4), (82, 297, .1)), ((62, 288, .3), (78, 298, .1)), ((57, 293, .2), (74, 296, .1)), ((35, 294, .3), (50, 288, .3))):
        y.one(a, b, .14, .08, B)


def tilted(y):
    """The two loads of new boards that slid down on skids from the platforms, and the low trestle under one of them."""
    y.begin('slides')
    edge = [np.array([x, -2.2, 1.85]) for x in (30, 47)]
    foot = y.on(287, 314, .12)
    plane = (*edge, foot)
    top = lambda u, v: (u, v)
    y.fan(top(352, 260), top(403, 278), top(332, 276), top(396, 299), 16, plane=plane, layers=2, wide=.22, tones=NEW, rag=.3)
    y.fan(top(320, 288), top(371, 291), top(304, 303), top(378, 307), 9, plane=plane, layers=3, wide=.26, tones=NEW, rag=.35)
    y.fan((288, 309, .35), (345, 306, .35), (294, 312, .2), (330, 310, .2), 3, tones=(B, T), layers=2)
    for u, v in ((287, 314), (293, 316), (387, 309)):
        p = y.on(u, v, .05)
        far = np.array([p[0]+(-.4 if u < 300 else -1.2), -2.2, 1.75])
        y.add(p-[0, 0, .05], far, .14, .14, T)
    # The second load: its foot on a trestle of short posts, its head by the platform to the street.
    low = [y.on(412, 318, .84), y.on(488, 318, .84)]
    plane = (*low, np.array([52., .7, 1.9]))
    y.fan(top(446, 283), top(512, 283), top(413, 312), top(488, 316), 18, plane=plane, layers=2, wide=.27, tones=NEW, rag=.45)
    p = y.cast(500, 291, plane)
    y.add(p, y.cast(548, 294, plane), .25, .06, C)
    for a, b in (((472, 283), 486), ((495, 284), 512), ((512, 291), 531)):
        head = y.cast(b, 268, (np.array([48., .75, 1.8]), np.array([55., .75, 1.8]), np.array([50., .75, 0.])))
        y.add(y.cast(*a, plane)-[0, 0, .15], head, .14, .14, B)
    for u, v in ((408, 332), (438, 331), (456, 334), (485, 325)):
        p = y.on(u, v)
        y.add(p, p+[0, 0, .72], .22, .22, P)
    y.add(y.on(408, 332, .75), y.on(456, 334, .75), .2, .16, P), y.add(y.on(408, 332, .1), y.on(456, 334, .1), .12, .12, G)
    y.heap((436, 332), (440, 322), 1.6, .5, 40, long=(.4, 1.1), tones=(B, T, G))
    y.litter([(455, 330), (490, 318), (530, 315), (520, 322)], 40, (.4, 2), ((460, 328), (520, 316)), 20)
    # Slabs that lie along the platform under the long lean-to, and a heap of ends on the platform to the street.
    for _ in range(110):
        x, at, long = y.rand.uniform(25.8, 41), y.rand.uniform(-1.8, -.3), y.rand.uniform(.5, 2.6)
        z = 1.84+y.rand.uniform(0, .38)*(1 if x < 34 else .4)
        y.add([x, at, z], [x+long, at+y.rand.normal(0, .15), z+y.rand.normal(0, .08)], y.rand.uniform(.06, .16), .04, y.tone((B, T, G, G, P)))
    for _ in range(150):
        x, at, h = y.rand.uniform(49, 54.3), y.rand.uniform(1.4, 4.6), y.rand.uniform(0, 2*np.pi)
        z = 1.86+.75*y.rand.uniform(.6, 1)*max(0, 1-((x-52)/3)**2-((at-3)/2)**2)
        d = np.array([np.cos(h), np.sin(h), y.rand.normal(0, .3)])*y.rand.uniform(.2, .7)
        p, q = np.array([x, at, z])-d, np.array([x, at, z])+d
        p[2], q[2] = max(p[2], 1.86), max(q[2], 1.86)
        y.add(p, q, y.rand.uniform(.08, .25), .04, y.tone((T, G, P, P, B)))
    # Slabs on the platform to the street and boards on it.
    for a, b, w, t in (((533, 253), (563, 254), .3, C), ((535, 250), (557, 250), .15, B), ((485, 258), (508, 255), .5, G), ((553, 255), (565, 266), .15, B), ((511, 258), (524, 264), .3, G)):
        z = 2.0 if a[1] > 254 else 2.7
        y.add(y.on(*a, z-YARD), y.on(*b, z-YARD), w, .06, t)


def front(y):
    """The boards nearest to the eye, the skids on the ground and the hand truck."""
    y.begin('front')
    # Long boards at the lower middle, light above dark.
    y.fan((327, 437, .45), (457, 396, .5), (331, 442, .4), (462, 402, .4), 3, tones=(C, W), rag=.1, wide=.24)
    y.fan((340, 446, .25), (464, 405, .3), (345, 455, .15), (462, 414, .2), 4, layers=2, tones=DARK, rag=.3)
    y.one((291, 451, .2), (345, 433, .25), .25, .07, C), y.one((241, 480, .1), (345, 445, .15), .24, .06, C)
    y.fan((353, 447, .65), (437, 413, .7), (358, 467, .3), (455, 421, .35), 3, wide=.38, thick=.04, tones=(B, C, B), rag=.05)
    y.fan((352, 471, .3), (453, 427, .3), (362, 486, .1), (462, 436, .15), 6, layers=2, tones=OLD+(B,), rag=.35, wide=.22)
    y.fan((180, 505, .3), (252, 482, .35), (225, 507, .15), (262, 490, .2), 5, tones=(C, W, B), rag=.1, wide=.24)
    y.one((160, 501, .1), (206, 485, .1), .22, .06, B), y.one((130, 503, .1), (185, 488, .1), .2, .06, T)
    for a, b, w, t in (((317, 462, .06), (328, 458, .06), .1, C), ((202, 452, .06), (215, 455, .06), .22, B), ((290, 466, .08), (330, 455, .1), .25, B), ((300, 480, .08), (360, 462, .1), .2, T), ((372, 468, .4), (400, 458, .4), .16, C)):
        y.one(a, b, w, .04, t)
    # Skids, single timbers half sunk in the ground, that the piles are laid on.
    for a, b in (((405, 500), (531, 444)), ((515, 505), (594, 460)), ((525, 507), (600, 463)), ((612, 450), (668, 418)), ((559, 426), (606, 402)), ((700, 505), (762, 453)), ((745, 505), (770, 488))):
        y.one((*a, .06), (*b, .06), .26, .2, T)
    # The long timbers across them.
    y.fan((508, 396, .62), (762, 446, .6), (497, 401, .58), (700, 442, .55), 3, wide=.27, thick=.2, tones=(C, C, W), rag=.05)
    y.one((499, 404, .4), (666, 440, .35), .28, .2, B)
    y.one((469, 406, .55), (532, 420, .55), .34, .34, C)
    y.one((533, 422, .45), (611, 441, .4), .1, .3, G)
    y.one((460, 416, .4), (582, 446, .35), .32, .12, B), y.one((456, 420, .3), (596, 454, .28), .3, .1, C), y.one((460, 429, .25), (535, 443, .22), .24, .08, B)
    y.one((533, 430, .3), (609, 448, .28), .34, .08, C), y.one((597, 450, .3), (704, 477, .22), .28, .08, C), y.one((580, 449, .2), (667, 476, .18), .28, .08, C), y.one((664, 474, .16), (722, 487, .14), .28, .08, C)
    y.one((722, 487, .14), (768, 499, .12), .2, .06, C)
    # The loose layer behind them.
    y.fan((613, 380, .5), (764, 398, .5), (640, 388, .45), (764, 404, .45), 3, wide=.27, thick=.1, tones=(C, W, B), rag=.15)
    y.one((636, 380, .7), (698, 381, .7), .3, .14, C)
    y.one((638, 387, .5), (764, 427, .45), .26, .06, C), y.one((640, 390, .42), (764, 432, .4), .26, .06, B), y.one((614, 384, .55), (645, 393, .5), .2, .05, C)
    y.one((648, 388, .4), (764, 412, .35), .28, .06, T), y.one((655, 393, .35), (764, 421, .3), .26, .06, G)
    y.fan((535, 396, .4), (641, 394, .45), (540, 401, .35), (660, 400, .4), 3, wide=.24, tones=(C, B, C), rag=.3)
    y.fan((545, 394, .3), (601, 386, .3), (560, 393, .3), (640, 386, .35), 3, tones=(B, T, C), rag=.2)
    y.one((580, 401, .35), (700, 420, .3), .22, .06, B), y.one((613, 404, .32), (699, 423, .28), .26, .06, T), y.one((604, 412, .22), (660, 421, .22), .4, .06, G)
    y.fan((660, 421, .3), (764, 434, .3), (668, 426, .25), (764, 440, .25), 2, wide=.26, tones=(B, C))
    y.one((649, 463, .06), (757, 452, .1), .12, .05, C), y.one((724, 463, .04), (750, 454, .06), .07, .03, B), y.one((590, 461, .05), (605, 463, .05), .15, .05, B), y.one((739, 485, .06), (762, 489, .06), .16, .05, C)
    # Chips and short ends on the ground.
    way = ((560, 485), (610, 470))
    y.litter([(385, 503), (460, 440), (530, 447), (600, 465), (764, 500), (764, 507), (385, 507)], 330, (.08, .5), None, tones=(C, B, T, T), wide=(.02, .07), up=(.02, .03))
    y.litter([(540, 470), (640, 470), (690, 505), (520, 505)], 45, (.3, 1.1), way, 35, tones=(C, B), wide=(.05, .1), up=(.02, .05))
    y.litter([(445, 445), (590, 450), (640, 455), (600, 470), (440, 470)], 90, (.1, .5), None, tones=(C, B, T), wide=(.03, .08), up=(.02, .04))
    # The hand truck, with thick planks on it that two men took hold of.
    y.one((35, 490, 1.02), (168, 445, 1.02), .16, .36, C)
    y.fan((33, 494, .98), (197, 441, 1.), (38, 504, .92), (190, 450, .94), 3, wide=.27, thick=.09, tones=(C, W), rag=.05)
    y.fan((5, 462, .55), (100, 437, .5), (5, 480, .4), (160, 431, .4), 6, layers=2, tones=OLD+(B,), rag=.6, wide=.24)
    y.one((100, 491, .72), (180, 463, .72), .14, .14, G), y.one((92, 482, .72), (165, 456, .72), .14, .14, G)


def timbers(y):
    """The pile at the right edge, the timbers on the ground behind it and the kerb of the road."""
    y.begin('street')
    y.stack((645, 357), (762, 366), .85, 342, tones=NEW, rag=.3, up=.08)
    y.stack((671, 350), (762, 358), .9, 329, tones=NEW, rag=.18, up=.08)
    y.one((598, 341, .1), (627, 330, .1), .2, .2, P), y.one((622, 332, .1), (690, 303, .1), .3, .2, T)
    y.fan((627, 330, .15), (646, 340, .1), (636, 328, .15), (655, 340, .1), 3, tones=(T, G))
    y.litter([(600, 342), (628, 332), (668, 330), (640, 345)], 60, (.2, 1.1), None, tones=OLD)
    y.litter([(645, 293), (668, 284), (670, 298), (650, 300)], 25, (.4, 1.4), None, tones=(C, B, T), up=(.1, .6))
    # A rack of posts and braces across the road, taller than a man by half, with a boarded back and long boards on top.
    face = lambda at: (np.array([60., at, 0]), np.array([70., at, 0]), np.array([60., at, 3]))
    front, back = 6.74, 9.
    for x in (62.1, 64.9, 67.9, 71):
        y.add([x, front, YARD], [x, front, 3.1], .2, .2, G), y.add([x, back, YARD], [x, back, 3.1], .22, .22, P)
        y.add([x, front, 3.], [x, back, 3.], .15, .25, G)
        y.add([x+.1, front+.1, 2.6], [x+.1, back-.1, YARD+.2], .06, .16, P)
    y.add([61.2, front, 3.17], [72, front, 3.17], .2, .16, C), y.add([61.2, back, 3.17], [72, back, 3.17], .2, .16, G)
    for a, b in (((700, 259), (686, 308)), ((733, 258), (721, 308))):
        y.add(y.cast(*a, face(front-.15)), y.cast(*b, face(front-.6)), .14, .1, C)
    for j in range(15):
        z = YARD+.12+.25*j
        # The lower boards are off at the west end.
        x0 = 65.1 if 2 <= j <= 4 else 62.2
        for q0, q1 in ((x0, 66.6), (66.62, 71.2)):
            y.add([q0, back-.14, z], [q1, back-.14, z], .03, .245, y.tone((T, G, G)))
    for z, at, n, u0, v0, u1, v1, tones in ((0, 5.6, 11, 657, 247, 762, 255, OLD), (0, 5.3, 12, 646, 238, 762, 251, (T, G, G))):
        p, q = y.cast(u0, v0, face(at)), y.cast(u1, v1, face(at))
        for i in range(n):
            for j in range(3):
                e = y.rand.normal(0, .25, 2)
                y.add(p+[e[0], .3*i, -.07*j], q+[e[1], .3*i, -.07*j], .28, .055, y.tone(tones))
    for x in (62.1, 64.9, 67.9):
        for at in (front, back):
            y.add([x, at-.6, 3.9], [x, at+.6, 3.9], .15, .15, P), y.add([x, at, 3.2], [x, at, 3.9], .3, .3, P)
    # Two long planks reach over from the platform of the mill, one as a rail on short posts.
    y.add([55.2, 10.4, 2.05], [62.1, 7.4, 2.6], .3, .07, T), y.add([55.2, 10.4, 2.8], [62.1, 7.4, 3.2], .06, .2, B)
    for t in (.05, .3):
        p = np.array([55.2, 10.4, 2.05])*(1-t)+np.array([62.1, 7.4, 2.6])*t
        y.add(p, p+[0, 0, .75], .12, .12, T)
    # A low bed of timbers before it.
    for at in (.2, 2.9):
        y.add([64.1, at, YARD+.55], [71.5, at, YARD+.55], .2, .24, B), y.add([63.6, at, YARD+.08], [71.5, at, YARD+.08], .2, .16, B)
        for x in (64.6, 67.1, 69.7):
            y.add([x, at, YARD], [x, at, YARD+.44], .3, .24, G)
    for x in (64.4, 67.1, 69.7):
        y.add([x, 0, YARD+.4], [x, 3.1, YARD+.4], .18, .16, T)
    y.litter([(600, 277), (640, 266), (650, 272), (606, 281)], 25, (.4, 1.8), None, tones=(T, G), up=(.05, .4))


# The road that wagons wore into the yard: its middle in pixels, and its width in metres. One arm goes along the mill,
# the other in front of the piles to the right edge.
ROADS = (([(655, 268), (628, 283), (590, 306), (548, 328), (490, 332), (430, 329), (375, 326), (330, 328)], 5.),
         ([(600, 300), (570, 335), (565, 362), (610, 374), (680, 374), (762, 379)], 4.4))


def roads(y):
    """Each road as the points of its left edge and then of its right edge, and the same for its ruts."""
    out = []
    for marks, wide in ROADS:
        p = np.array([y.on(*m)[:2] for m in marks])
        t = np.linspace(0, len(p)-1, 6*len(p))
        # Between the marks the way goes round, by a cubic through four of them.
        g = np.gradient(p, axis=0)
        i = np.minimum(t.astype(int), len(p)-2)
        f = (t-i)[:, None]
        line = (2*f**3-3*f**2+1)*p[i]+(f**3-2*f**2+f)*g[i]+(3*f**2-2*f**3)*p[i+1]+(f**3-f**2)*g[i+1]
        way = np.gradient(line, axis=0)
        left = np.c_[-way[:, 1], way[:, 0]]/np.hypot(*way.T)[:, None]
        for rut, a, b in ((0, 1.95, 1.75), (0, 1.5, 1.42), (0, 1.1, .95), (0, .5, .42), (0, .1, -.12), (0, -.55, -.7), (0, -1.05, -1.1), (0, -1.5, -1.72), (0, -2.1, -2.16)):
            stray = (.1*np.sin(t*(1.1+.3*np.sin(7*a))+5*a))[:, None]
            out.append([rut, *np.round(np.r_[line+left*(a*wide/5+stray), line+left*(b*wide/5+stray+y.rand.normal(0, .03, (len(t), 1)))], 2).tolist()])
    return out


PARTS = (middle, slabs, tilted, front, timbers)


def solve():
    y = Yard()
    for part in PARTS:
        part(y)
    return y


def outline(b):
    """The eight corners of a board."""
    p, q, (wide, thick, roll) = np.array(b[:3]), np.array(b[3:6]), b[6:9]
    e = (q-p)/np.linalg.norm(q-p)
    side = np.array([e[1], -e[0], 0])/np.hypot(e[0], e[1]) if np.hypot(e[0], e[1]) > 1e-4 else np.array([1., 0, 0])
    up, r = np.cross(side, e), np.radians(roll)
    side, up = side*np.cos(r)-up*np.sin(r), up*np.cos(r)+side*np.sin(r)
    return np.array([o+side*s*wide/2+up*t*thick/2 for o in (p, q) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))])


def draw(y, out):
    import cv2
    im = cv2.resize(cv2.imread(str(PUBLIC/'survey/later/EK.jpg')), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    ink = ((60, 220, 255), (255, 200, 60), (120, 255, 120), (80, 120, 255), (255, 120, 255), (200, 200, 200))
    for i, (part, boards) in enumerate(y.parts.items()):
        for b in boards:
            if min(b[6], b[7]) < .045 and np.hypot(b[0]-b[3], b[1]-b[4]) < 1.2:
                continue
            p = y.px(outline(b))*2
            for j in range(4):
                for a, c in ((j, (j+1) % 4), (j+4, (j+1) % 4+4), (j, j+4)):
                    cv2.line(im, tuple(p[a].astype(int).tolist()), tuple(p[c].astype(int).tolist()), ink[i], 1, 16)
    cv2.imwrite(out, im)


def main(out=None):
    y = solve()
    rows = {}
    for part, boards in y.parts.items():
        rows[part] = dict(solid=[np.round(s, 2).tolist() for s in y.solids[part]], cover=[np.round(s, 2).tolist() for s in y.covers[part]], mound=[np.round(s, 2).tolist() for s in y.mounds[part]],
                          boards=[[*(round(100*float(k)) for k in b[:8]), round(float(b[8])), b[9]] for b in boards])
        print(f'{part:8}{len(boards):6} boards, {10*len(boards)} triangles')
    hub = y.on(138, 486, .34)
    rows['wheels'] = [np.round(hub[:2], 2).tolist(), np.round(hub[:2]+[-1.1, 0], 2).tolist()]
    rows['road'] = roads(y)
    text = ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in rows.items())
    (DATA/'south-seattle-mill.json').write_text(f'{{"tones": {json.dumps(TONES)},\n{text}}}\n')
    if out:
        draw(y, out)


if __name__ == '__main__':
    main(sys.argv[2] if sys.argv[1:2] == ['over'] else None)
