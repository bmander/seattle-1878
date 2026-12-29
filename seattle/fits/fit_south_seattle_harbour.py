"""What stands in FG, FD and FE, from the pixels of the three photographs.

    python3 -m seattle.fits.fit_south_seattle_harbour            prints where each thing comes out
    python3 -m seattle.fits.fit_south_seattle_harbour --write    makes data/later/ground/yards-south-seattle-harbour.json
                                                                 and data/later/records/landmarks-south-seattle-harbour.json,
                                                                 and the single parts of these in data/later/south-seattle-harbour.json

Run it after fit_tide_flats_1896 and fit_south_seattle_harbour_views, whose cameras it takes. In FG a thing lies where the ray through its
foot meets the mud. The slope of the mud comes from the front of the wharf of the Oregon Improvement Co. on the map of 1888,
whose burnt piles are the field in the picture, and from posts of a usual thickness near the eye. The water of that
hour stood some 1.5 m below the high tide of the scene, which would cover most of the mud. So the scene has the
mud beyond the bank a little above that tide, and the feet of the piles come out up to 1.5 m too high.
See docs/research/south-flats.md.
"""
import json
import sys

import numpy as np
from scipy.interpolate import RectBivariateSpline

from seattle.paths import DATA
from seattle.tools import later_photographs
from seattle.tools.later_photographs import GRID

OUT = DATA/'later/ground/yards-south-seattle-harbour.json'
RECORDS = DATA/'later/records/landmarks-south-seattle-harbour.json'
PARTS = DATA/'later/south-seattle-harbour.json'
SCAN = dict(FG=(690, 534), FD=(768, 432), FE=(768, 305))


class Camera:
    def __init__(self, letter):
        q = next(q for q in later_photographs.stored() if q['letter'] == letter)
        self.at, self.axes = np.array(q['cam']), np.array(q['axes'])
        self.size = SCAN[letter]
        self.f = self.size[0]/2/np.tan(np.radians(q['fov'])/2)

    def ray(self, u, v):
        """The way of a pixel, one metre along the flat ground."""
        way = np.array([(u-self.size[0]/2)/self.f, (self.size[1]/2-v)/self.f, 1])@self.axes
        return way/np.hypot(*way[:2])

    def on(self, u, v, height):
        """Where the ray meets a surface that falls with the distance: height(d) is a number or a function."""
        way = self.ray(u, v)
        if not callable(height):
            return self.at+way*(height-self.at[2])/way[2]
        far = np.arange(2, 900, .05)
        under = np.flatnonzero(self.at[2]+way[2]*far <= height(far))
        return self.at+way*far[under[0]]


# --- FG. The height of the mud at so many metres from the eye: as read, and as the scene has it.
FAR = (0, 12, 30, 75, 140, 200)
MUD = lambda d: np.interp(d, FAR, (-52.8, -53.2, -54.0, -55.0, -56.0, -56.2))
LAID = lambda d: np.interp(d, FAR, (-52.8, -53.2, -53.8, -54.3, -54.45, -54.5))
# Posts that can be told one from another: the middle, the top and the foot in pixels, and the width.
POSTS = [
    # The three before the eye at the left, and two thin ones at the right.
    (4, 357, 545, 34), (69.5, 319, 433, 28), (126, 165, 409, 25), (490.5, 326, 373, 8), (546.5, 296, 350, 8),
    # Before the field and in it, from left to right.
    (11, 216, 239, 4), (15.5, 214, 240, 4), (26, 228, 240, 6), (53, 217, 238, 6), (92, 216, 236, 5), (156, 217, 227, 3), (180, 213, 227, 2.5), (185, 213, 227, 5), (212, 214, 227, 4.5), (235.5, 177, 227, 4),
    (259, 173, 228, 4.5), (278.5, 176, 227, 4.5), (290, 198, 226, 3.5), (301, 217, 226, 2.5), (317.5, 191, 225, 2.8), (334, 183, 220, 2.4), (353, 192, 224, 2.6), (372, 196, 218, 2), (396, 194, 211, 2.4), (413, 194, 212, 2.6),
    (430, 178, 214, 1.8), (434, 174, 213, 1.8), (446, 173, 213, 2), (451, 174, 213, 2), (456, 175, 212, 1.6), (462, 181, 216, 2.4), (472, 196, 214, 2.6), (489, 167, 216, 2.6), (502, 175, 211, 2), (506.5, 167, 212, 2),
    (516, 180, 212, 2.2), (524.5, 167, 215, 3), (531, 189, 211, 1.8), (676.5, 191, 209, 2.4),
]
# At the outfall. They stand on the same mud, and the water runs between them.
FALLS = [(549, 244, 283, 5.5), (608, 240, 258, 4), (620, 217, 272, 5)]
# The wharf of the mill of 1888, D88-oimill, as it stands on the map, and the ground to the south to which the field runs on.
WHARF = [(-656, -1071), (-697, -1135), (-568, -1217), (-548, -1241), (-506, -1240), (-478, -1172), (-508, -1118), (-541, -1083), (-572, -1132)]
STREETS = -32.6
FIRE = dict(built=[1889.43, 1889.43], start=1895.8, gone=[1896.42, 1901.9], end=1897.5)
FILL = dict(built=[1895.57, 1896.33], start=1895.8, gone=[1896.42, None])


def inside(x, y, ring):
    odd = False
    for (a, b), (c, d) in zip(ring, ring[1:]+ring[:1]):
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            odd = not odd
    return odd


def field(eye, taken):
    """The burnt piles of the wharf. The ground, the rows and the range of the heights are read, each single pile is not."""
    rand, out = np.random.default_rng(1896), []
    c, s = np.cos(np.radians(STREETS)), np.sin(np.radians(STREETS))
    for i in range(-80, 80):
        for j in range(-80, 80):
            a, b = i*3.05+rand.normal(0, .22), j*3.35+rand.normal(0, .22)
            x, y = -600+a*c-b*s, -1150+a*s+b*c
            drop, tall = rand.random(), rand.beta(2.2, 2.6)
            if drop < .16 or not inside(x, y, WHARF) or any(np.hypot(x-p, y-q) < 1.2 for p, q in taken):
                continue
            d = np.hypot(x-eye[0], y-eye[1])
            # The tops lie between the old planks and a man's height above the mud of the picture.
            top = -53.9+2.0*tall
            out.append([round(x, 1), round(y, 1), round(max(top-float(LAID(d)), .3), 1), round(rand.uniform(.24, .36), 2)])
    return out


def tide_flats():
    cam, rows = Camera('FG'), []
    source = dict(sources=['photograph FG'])

    def post(u, top, foot, wide):
        at = cam.on(u, foot, MUD)
        d = np.hypot(*(at-cam.at)[:2])
        z = cam.at[2]+cam.ray(u, top)[2]*d
        return [round(float(at[0]), 1), round(float(at[1]), 1), round(max(float(z)-float(LAID(d)), .3), 1), round(float(min(max(wide*d/cam.f, .2), .5)), 2)]
    posts, falls = [post(*p) for p in POSTS], [post(*p) for p in FALLS]
    for p, q in zip(POSTS+FALLS, posts+falls):
        print('  post at', p[:3], 'comes out at', q, 'top', round(q[2]+float(LAID(np.hypot(q[0]-cam.at[0], q[1]-cam.at[1]))), 1))
    rows.append(dict(id='XB0212', name='Tall piles of the burnt wharf', kind='plants', sort='stump', at=posts[5:], **FIRE,
                     why='Piles that stand out of the field of stumps in FG, each read by itself. Their feet are on the mud of the picture, and the tops are measured.', guessed='end. They burned in 1889 and the scene has them from the day of the fill on', **source))
    burnt = field(cam.at, [p[:2] for p in posts])
    rows.append(dict(id='XB0213', name='Burnt piles of the wharf of the Oregon Improvement Co.', kind='plants', sort='stump', at=burnt, **FIRE,
                     why='The field of piles in FG has its front where the map of 1888 has the front of the wharf of the sawmill, which burned on 6 June 1889. It runs on some 25 m farther south than the map of April 1888.',
                     guessed='end, and that the scene has them only from the day of the fill on, and the place and height of each single pile. The ground, the direction of the rows and the range of the heights are read', sources=['photograph FG', 'Sanborn 1888']))
    rows.append(dict(id='XB0214', name='Posts at the outfall', kind='plants', sort='stump', at=falls, **FILL | dict(gone=[1896.42, 1903.9], end=1897.5),
                     why='Three posts hold the trough of the outfall in FG.', guessed='start and end', **source))
    # The fill. a runs ahead of the camera along +x and r to its right.
    x0, y0 = cam.at[:2]
    crest = 5.1                                         # The bank runs with the streets, r = .64 a - 5.1, and its top lies at -51.5 to -52.2.
    def ground(a, r):
        z = float(LAID(np.hypot(a, r)))
        off = (r-(.64*a-crest))*.842
        along = (a*.842+r*.539)
        if -12 < along < 32:
            top = np.interp(along, (0, 7.4, 11.6, 15.5, 24), (-51.5, -51.8, -52.0, -52.25, -52.2))
            z = max(z, top-(max(0, abs(off)-.35)*(.62 if off < 0 else .5)))
        return z
    near, spots = [(-14, 20), (-14, -14), (44, -40), (44, 40), (20, 34)], []
    for a in np.arange(-13, 44, 2.6):
        for r in np.arange(-39, 40, 2.6):
            if inside(a, r, near):
                spots.append([round(x0+a, 1), round(y0-r, 1), round(ground(a, r), 2)])
    for along in np.arange(-9, 31, 2.1):
        for off in (-1.6, -.5, .5, 1.6):
            a, r = along*.842-(off)*.539, along*.539-4.29+off*.842
            if inside(a, r, near):
                spots.append([round(x0+a, 2), round(y0-r, 2), round(ground(a, r)+.12*np.sin(3.1*along+off), 2)])
    flat = lambda ring: [round(float(v), 1) for a, r in ring for v in (x0+a, y0-r)]
    why = 'The dredges had pumped this ground out of the bay from 29 July 1895 on. In FG it is wet sand and mud, with the water still running over it, and a bank with grass on it runs beside the trestle.'
    rows.append(dict(id='XB0215', name='The new fill, May 1896', kind='yard', outline=flat(near), surface='dirt', fade=.5, step=1.3, spots=spots, **FILL, why=why,
                     guessed='start, the outline, and the heights at the far side: the picture has them up to 1.5 m lower, under the high tide of the scene', sources=['photograph FG', 'https://pauldorpat.com/2011/11/05/seattle-now-then-first-avenue-south/']))
    far = [(44, 40), (44, -40), (95, -95), (195, -140), (196, -85), (225, -60), (252, -20), (262, 20), (190, 34), (166, 34), (162, 78), (100, 70)]
    spots = [[round(x0+a, 1), round(y0-r, 1), round(float(LAID(np.hypot(a, r))), 2)] for a in range(40, 270, 14) for r in range(-140, 90, 14) if inside(a, r, far)]
    rows.append(dict(id='XB0216', name='The new fill, May 1896', kind='yard', outline=flat(far), surface='dirt', fade=.5, step=9, spots=spots, **FILL, why=why,
                     guessed='start, the outline, and the heights: the picture has them up to 1.5 m lower, under the high tide of the scene', sources=['photograph FG', 'https://pauldorpat.com/2011/11/05/seattle-now-then-first-avenue-south/']))
    strip = dict(built=[1889.45, 1890.95], start=1889.8, gone=[1893.5, 1896.33], end=1895.6, sources=['Sanborn 1893', 'Koch, 1891', 'photograph FG'])
    rows.append(dict(id='XB0217', name='Trestle south of Dearborn Street, planks', kind='deck', outline=[-714.0, -1192.5, -709.0, -1218.7, -701.2, -1206.5, -661.5, -1231.8, -658.8, -1227.5], level=-51.6, piles=True, **strip,
                     why='On the map of 1893. FG has bare timbers here, and the fill beside them.', guessed='start and end'))
    return rows


class Piece:
    """The parts of a record in its own frame, which has the turn 0: u to the east, v to the north, z from its floor."""
    def __init__(self, cam, u, v, floor, height=None):
        at = cam.on(u, v, height or floor)
        self.cam, self.at, self.parts = cam, np.array([round(float(at[0]), 1), round(float(at[1]), 1), floor]), []

    def local(self, p):
        return [round(float(v), 2) for v in np.asarray(p, float)-self.at]

    def beam(self, p, q, wide, high, skin):
        self.parts.append(['beam', self.local(p), self.local(q), wide, high, skin])

    def plane(self, points, skin):
        self.parts.append(['plane', [self.local(p) for p in points], skin])


def before_the_eye():
    """The records of FG: what is read timber by timber, the white shed and the goods on the flat cars."""
    cam, rows = Camera('FG'), []
    x0, y0 = cam.at[:2]
    source = dict(walls='frame', roof='flat', storeys=1, evidence=dict(place='photograph', size='photograph', shape='photograph'), sources=['photograph FG'])
    laid = lambda u, v, up=.06: cam.on(u, v, LAID)+[0, 0, up]

    # The outfall. The trough lies across the view some 40 m off, between the posts of XB0214.
    p = Piece(cam, 560, 262, -53.9)
    lip, end = cam.on(531, 258, -53.05), cam.on(689, 262.5, -53.05)
    far = lip+(end-lip)*1.6
    back = np.array([1.5, .3, 0])
    p.plane([lip+[0, 0, -.33], far+[0, 0, -.33], far+back+[0, 0, -.33], lip+back+[0, 0, -.33]], 'deck/plank')
    for off in (np.zeros(3), back):
        p.beam(lip+off+[0, 0, -.17], far+off+[0, 0, -.17], .08, .36, 'plain/plank')
    for u in (549, 608, 640, 672):
        a = cam.on(u, 264, -53.4)
        p.beam(a+[-.2, 0, 0], a+back*1.15, .2, .2, 'timber/pile')
    # The water falls from the lip and through the side of the trough, dark where it is thick.
    for (a, b, c, d), skin in ((((531, 262), (547, 262), (529, 281), (500, 281)), 'plain/iron'), (((556, 264), (604, 264), (592, 283), (548, 283)), 'plain/iron')):
        p.plane([cam.on(*d, LAID)+[0, 0, .08], cam.on(*c, LAID)+[0, 0, .08], cam.on(b[0], b[1], -53.25), cam.on(a[0], a[1], -53.25)], skin)
    # The stream over the mud, by its upper and lower edge in the picture.
    edge = [(0, 256.5, 274), (50, 258, 276), (100, 259.5, 278), (150, 260.5, 281), (200, 261.5, 285), (260, 263, 288.5), (320, 264, 290), (380, 266, 289), (440, 264, 291), (490, 268, 294), (530, 276, 295.5), (570, 283, 294), (607, 284.5, 287)]
    for (u, a, b), (w, c, d) in zip(edge, edge[1:]):
        p.plane([laid(u, b), laid(w, d), laid(w, c), laid(u, a)], 'plain/white')
    # The edge that the water cut, and planks that lie on the mud: from, to and their width.
    for (u, v), (w, z), wide, high, skin in (((40, 257.5), (330, 262.5), .3, .22, 'plain/pile'), ((330, 262.5), (416, 266.5), .3, .26, 'plain/pile'),
                                             ((362, 225), (444, 221.5), .3, .12, 'plain/canvas'), ((412, 237), (497, 240.5), .3, .1, 'plain/canvas'), ((310, 227), (333, 227), .3, .2, 'plain/pile'),
                                             ((180, 232.5), (222, 230), .35, .15, 'plain/canvas'), ((556, 221), (566, 221), .4, .3, 'plain/pile')):
        p.beam(laid(u, v), laid(w, z), wide, high, skin)
    rows.append(dict(id='XB0201', name='Outfall of the dredge', kind='shed', model='south-harbour-read', at=p.at[:2].tolist(), size=[1.2, 2.0], turn=0, floor=float(p.at[2]), **source, **FILL | dict(gone=[1896.42, 1897.9], end=1896.6), parts=p.parts,
                     why='In FG the dredge pours its water and sand out of a trough on posts. The water runs off to the left over the new mud.',
                     about='The dredges sent mud and water from the bottom of the bay through a pipe behind banks of earth. The mud settled and became land, and the water found its way back.',
                     guessed='start and end, the back of the trough, and how it goes on beyond the edge of the picture'))

    # The timbers at the lower right. The trestle of 1893 ran here, and they lie in its direction.
    p = Piece(cam, 540, 480, -51.0)
    along, across = np.array([.8425, -.5388, 0]), np.array([-.5388, -.8425, 0])
    near = cam.on(500, 520, -51.0)-[0, 0, .18]
    joint = cam.on(571, 450, -51.0)-[0, 0, .18]
    p.beam(near-along*2.4, joint+along*.1, .34, .36, 'timber/plank')
    for k in range(4):
        cap = joint+along*(2.72*k)
        p.beam(cap+[0, 0, -.36]-across*.5, cap+[0, 0, -.36]+across*4.6, .32, .34, 'timber/plank')
        for off in (.15, 2.2, 4.2):
            foot = cap+across*off
            p.parts.append(['post', [round(float(v), 2) for v in (foot-p.at)[:2]], -2.4, -.5, .34, 'timber/pile'])
        # A brace from the cap to the next post.
        p.beam(cap+across*.2+[0, 0, -.3], cap+across*1.7+[0, 0, -1.7], .1, .26, 'plain/plank')
    p.beam(joint+along*2.72+across*.3, joint+along*8.4+across*.3, .34, .36, 'timber/plank')
    p.beam(joint+across*2.4-along*2.0+[0, 0, -.05], joint+across*2.4+along*8.4+[0, 0, -.05], .34, .36, 'timber/plank')
    rows.append(dict(id='XB0202', name='Timbers of the trestle south of Dearborn Street', kind='shed', model='south-harbour-read', at=p.at[:2].tolist(), size=[1.4, 1.4], turn=0, floor=float(p.at[2]), **source, **FILL | dict(gone=[1896.42, 1897.9], end=1897.0),
                     parts=p.parts, why='The timbers at the lower right of FG lie in the direction of the trestle on the map of 1893, a few metres south of its place there, and at the height of its track. There are no rails and no planks on them.',
                     guessed='start and end, and what the edge of the picture cuts off'))
    # Planks on the mud and the bank near the eye, and a stone.
    p = Piece(cam, 116, 481, -52.9, LAID)
    for (u, v), (w, z), wide, high, skin in (((69, 481), (162, 481), .3, .06, 'plain/canvas'), ((371, 392), (396, 391), .35, .05, 'plain/canvas')):
        p.beam(laid(u, v, .05), laid(w, z, .05), wide, high, skin)
    stone = laid(235.5, 355, .1)
    p.beam(stone-[0, .16, 0], stone+[0, .14, .02], .3, .24, 'plain/granite')
    rows.append(dict(id='XB0203', name='Planks on the new fill', kind='shed', model='south-harbour-read', at=p.at[:2].tolist(), size=[1.0, 1.0], turn=0, floor=-52.9, **source, **FILL | dict(gone=[1896.42, 1897.9], end=1896.6), parts=p.parts,
                     why='They lie before the camera of FG.', guessed='start and end'))

    # Five posts by themselves, three thick ones at the left and two thin ones by the bank.
    p = Piece(cam, 126, 409, -52.9, MUD)
    for u, top, foot, wide in POSTS[:5]:
        q = cam.on(u, foot, MUD)
        d = float(np.hypot(*(q-cam.at)[:2]))
        high = cam.at[2]+cam.ray(u, top)[2]*d
        p.parts.append(['post', p.local(q)[:2], round(float(q[2])+52.9-.5, 2), round(float(high)+52.9, 2), round(wide*d/cam.f*.78, 2), 'timber/pile'])
    rows.append(dict(id='XB0207', name='Posts on the new fill', kind='shed', model='south-harbour-read', at=p.at[:2].tolist(), size=[1.0, 1.0], turn=0, floor=-52.9, **source, **FILL | dict(gone=[1896.42, 1903.9], end=1897.5), parts=p.parts,
                     why='Three thick posts stand before the camera of FG at the left and two thin ones by the bank.', guessed='start and end'))

    # The white shed on legs, 200 m off, at the edge of the yard.
    far, line = 215, np.array([.336, -.942])                  # The edge of the yard runs this way here.
    left, right = (cam.at+cam.ray(u, 186.5)*far for u in (210, 240.5))
    floor = round(float((left+right)[2]/2), 1)
    top = float((cam.at+cam.ray(225, 174.3)*far)[2])
    wide = round(float(np.hypot(*(right-left)[:2])/abs(line[1])), 1)
    middle = (left+right)/2+np.array([1.4, 0, 0])
    rows.append(dict(id='XB0204', name='White shed on legs', kind='shed', model='south-harbour-shed', at=[round(float(v), 1) for v in middle[:2]], size=[wide, 2.8], turn=round(float(np.degrees(np.arctan2(line[1], line[0]))), 1), floor=floor,
                     wall=round(top-floor-.25, 2), rise=.25, paint='white', porch='none', **source, **FILL | dict(built=[1893.5, 1896.33], start=1895, gone=[1896.42, 1903.9], end=1897.5),
                     why='A small white shed on braced legs stands before the box cars in FG. It is not on the map of 1893.', guessed='start and end, its depth, its back, and its distance, which is good to some 30 m'))
    # The goods on two flat cars. The place is that of the cars on their track.
    a, b = np.array([-446.6, -1185.4]), np.array([-437.7, -1207.9])
    rows.append(dict(id='XB0205', name='Goods on two flat cars', kind='shed', model='south-harbour-load', at=[round(float(v), 1) for v in (a+b)/2], size=[22.8, 2.2], turn=round(float(np.degrees(np.arctan2(*(b-a)[::-1]))), 1), floor=-50.2, wall=2.1,
                     **source, built=[1893.5, 1896.33], start=1896.3, gone=[1896.42, 1903.9], end=1896.5, why='Two flat cars in the row of FG carry some thirteen pale things of one kind, in two tiers.', guessed='start and end, and what the goods are'))
    # Lumber and boards that lie on the burnt wharf before the cars.
    p = Piece(cam, 380, 190, -52.0, lambda d: np.where(d < 214, -80, 99))
    p.at[2] = -52.0
    def lying(u, w, low, high, d, deep, skin):
        q, r = (cam.at+cam.ray(k, low)*d for k in (u, w))
        tall = (low-high)/cam.f*d
        p.beam(q+[deep/2, 0, tall/2], r+[deep/2, 0, tall/2], deep, round(float(tall), 2), skin)
    for row in ((366, 397, 190.5, 184.5, 214, 3, 'plain/white'), (400, 406.5, 190, 184, 214, 3, 'plain/white'), (292, 366, 189.5, 186, 216, 2, 'plain/tan'), (62, 99, 196, 192, 190, 2.4, 'plain/canvas'), (69, 94, 190, 187, 190, 2, 'plain/canvas'),
                (163, 206, 185.6, 184.4, 228, .6, 'plain/canvas'), (157, 176, 203, 201, 170, 1, 'plain/canvas')):
        lying(*row)
    for (u, v), (w, z), d, thick, skin in (((241, 184.5), (292, 191), 214, .3, 'plain/canvas'), ((292, 191), (365, 191), 214, .3, 'plain/canvas'), ((142, 201), (150, 181), 180, .5, 'plain/weathered'), ((139, 183), (152, 200), 180, .5, 'plain/weathered')):
        p.beam(cam.at+cam.ray(u, v)*d, cam.at+cam.ray(w, z)*d, thick, thick, skin)
    rows.append(dict(id='XB0206', name='Lumber on the burnt wharf', kind='shed', model='south-harbour-read', at=p.at[:2].tolist(), size=[1.0, 1.0], turn=0, floor=-52.0, **source, **FILL | dict(built=[1893.5, 1896.33], start=1896, gone=[1896.42, 1897.9], end=1896.6), parts=p.parts,
                     why='Bright stacks of boards and a long pipe or rail lie before the box cars in FG.', guessed='start and end, how deep the stacks are, and their distance, which is good to some 30 m'))
    return rows


# --- FD and FE. East and north in metres from the origin of the scene. The plats of the tide lands follow them.
FLAT = GRID[:2, :2]
NORTH = 57.5                                        # The turn of a house whose front looks east.
TIDE = dict(FD=-54.68, FE=-55.35)                   # From fit_south_seattle_harbour_views.
HIGH_TIDE, MADE = -54.65, -52.7
SEEN_1901 = dict(built=[1896.42, 1901.9], start=1901.0, gone=[1901.9, None])
SEEN_1898 = dict(built=[1893.5, 1900.0], start=1898.0, gone=[1901.9, None])


BRUSH = []
HILL = DATA/'later/south-seattle-harbour-hill.json'


def east_north(p):
    return FLAT.T@np.asarray(p, float)[:2]


def scene(e, n):
    return [round(float(v), 1) for v in FLAT@(e, n)]


def at_east(cam, u, v, east):
    """Where a pixel lies if it is so far east."""
    way = cam.ray(u, v)
    return cam.at+way*(east-east_north(cam.at)[0])/east_north(way)[0]


# Piles in the water by themselves: the middle, the top, the water and the width, in pixels.
def dark_spots(letter, land, lower, least):
    """Narrow upright spots darker than what is round them, below the line of the land and above that of the brush."""
    import cv2
    from seattle.paths import PUBLIC
    scan = cv2.imread(str(PUBLIC/f'survey/later/{letter}.jpg'), 0)
    dark = cv2.medianBlur(scan, 21).astype(np.float32)-scan
    dark = cv2.GaussianBlur(cv2.resize(dark, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC), (3, 9), 0)
    count, label, stats, _ = cv2.connectedComponentsWithStats((dark > 22).astype(np.uint8), connectivity=4)
    out = []
    for i in range(1, count):
        x, y, w, h = stats[i][:4]/4
        u, v = x+w/2, y+h
        if v > np.interp(u, *zip(*land))+1 and v < np.interp(u, *zip(*lower)) and 2.5 <= h and h >= .8*w and w <= 5.5 and stats[i][4] > 35 and dark[label == i].max() > least:
            out.append((round(float(u), 1), round(float(y), 1), round(float(v), 1), round(float(w), 1)))
    return out


# Those of the head of the long row and of the twelve that the search does not find, in FD.
BY_HAND = [(430.3, 223.5, 228, 2), (431.7, 224, 228.5, 2), (433.5, 223.5, 227.5, 2), (434.5, 227, 231, 2), (436.5, 225, 230, 2), (438, 228, 232, 2), (606, 217, 226.5, 1.6), (610.5, 223, 228.5, 1.6), (615.5, 224, 230, 1.6), (620, 225, 231.5, 1.6),
           (516, 287.5, 294, 2), (519, 288, 295, 2), (522.5, 291, 301, 2.2), (537, 303, 309.5, 2.5), (541, 306, 312, 2.5), (521.5, 262, 270, 1.6), (588, 216.5, 222.5, 2)]
# A house or shed: its left and right side and its top in FD, how far east its front is, how deep it is, its roof, the rise of that, and words.
SHEDS = [
    ('XB0241', 'Dark mill with four rows of windows', 'warehouse', (418.5, 448.5, 178), -100, 16, dict(roof='gable', ridge='across', rise=2.5, storeys=4, paint='brown', trim='white'), 'Four rows of six pale windows stand out of a dark front.', 'the depth, the walls and the back'),
    ('XB0242', 'Low shed on the west shore of the new land', 'shed', (343, 355.5, 163.5), -690, 9, dict(roof='flat', storeys=2, paint='brown'), 'It stands by itself at the edge of the land, with a mast on it.', 'the depth'),
    ('XB0243', 'Shed among the mills', 'warehouse', (525, 543.5, 175.5), -300, 14, dict(roof='gable', ridge='across', rise=3, storeys=2, paint='brown'), 'Its roof is a level line.', 'the distance, the depth and all below the roof'),
    ('XB0244', 'Mill with a band of windows', 'warehouse', (550.5, 574.5, 173), -300, 18, dict(roof='gable', ridge='across', rise=3, storeys=3, paint='weathered', trim='white'), 'A row of pale windows runs along its front, 8 pixels below the roof.', 'the distance, the depth and all below the windows'),
    ('XB0245', 'Long shed among the mills', 'warehouse', (575, 611, 175), -340, 16, dict(roof='gable', ridge='across', rise=3, storeys=2, paint='brown'), 'Its roof is a long line. FE has all of its length.', 'the distance, the depth and all below the roof'),
    ('XB0246', 'House with an open front among the mills', 'warehouse', (657.5, 688, 167.7), -400, 22, dict(roof='flat', storeys=3, paint='weathered', trim='brown'), 'It has a flat dark roof, a dark post in the middle and a bright opening.', 'the distance and the depth'),
    ('XB0247', 'Large pale house at the north of the mills', 'warehouse', (738.5, 772, 162.5), -450, 26, dict(roof='flat', storeys=4, paint='tan', trim='brown'), 'A pale front with a dark edge along its roof, cut off by the side of the picture.', 'the distance, the depth and the north end'),
    ('XB0248', 'Gabled mill beside the elevator', 'warehouse', (485, 512.5, 180), -200, 34, dict(roof='gable', ridge='in', rise=5.5, storeys=2, paint='brown'), 'A wide dark gable with a bright patch of roof beside it.', 'the distance, the depth and all below the roof'),
    ('XB0249', 'Tall dark building on the new land', 'warehouse', (69, 86.5, 149.5), -650, 20, dict(roof='flat', storeys=6, paint='brown', trim='tan', tall=.8), 'Three rows of lights cross its dark front. Its foot is behind the edge of the land.', 'the depth, the back, and what it was'),
    ('XB0240', 'Low dark shed on the west shore of the new land', 'shed', (0, 33, 166.6), -690, 10, dict(roof='flat', storeys=1, paint='brown'), 'It lies along the shore at the left edge of the picture, with thin masts behind it.', 'the depth, the south end, and that it is no hull of a ship'),
    ('XB0251', 'Dark low building beside the trestle', 'warehouse', (0, 23.5, 187), -62, 12, dict(roof='flat', storeys=2, paint='brown'), 'It stands at the left edge of the picture, on the far side of the trestle.', 'the depth, the walls and the south end'),
]
# The bright walls of small houses on the made land: left, right, top and foot in FD.
WALLS = [(690, 696, 180, 189.5), (716.5, 721.5, 184, 188.5), (593, 605, 193, 198), (682, 692, 194, 199), (730, 735, 190, 196), (747, 759, 190, 197.5), (547, 552.5, 192, 199), (653.5, 658, 185, 187.5), (703, 712, 195, 198), (471, 479, 177.5, 181)]


def harbour():
    """The ground records and the things of FD and FE."""
    fd, fe = Camera('FD'), Camera('FE')
    ground, things = [], []
    flat = lambda ring: [v for e, n in ring for v in scene(e, n)]

    def land(id, name, ring, dates, **words):
        """A flat yard. It has spots and no level, as the bank of a level yard would run far out over the deep water."""
        spots = [[*scene(e, n), MADE] for e in range(-735, 330, 15) for n in range(-2690, -1430, 15) if inside(e, n, ring)]+[[*scene(*p), MADE] for p in ring]
        ground.append(dict(id=id, name=name, kind='yard', surface='dirt', fade=.5, step=9, outline=flat(ring), spots=spots, **dates, **words))

    # The made land. In FE it ends some 2150 m south of the origin of the scene. In FD it runs on beyond the left edge.
    land('XB0221', 'Made land south of the town, about 1899', [(-24, -2004), (30, -1963), (101, -1829), (195, -1842), (285, -1821), (311, -1788), (287, -1714), (200, -1620), (145, -1553), (151, -1440), (-150, -1440), (-330, -1590), (-540, -1660), (-566, -1840), (-570, -1960), (-520, -2130), (-397, -2146), (-302, -2056), (-200, -2050)], SEEN_1898 | dict(gone=[1900.0, 1901.9], end=1901.0),
         why='FE and FD both have this land. Its east shore comes out the same in the two within 15 m, and EZ of about 1898 has its corner within 30 m of there.', guessed='start, the height, and the north and west sides, which no picture shows', sources=['photograph FE', 'photograph FD', 'photograph EZ'])
    land('XB0222', 'Made land south of the town, about 1901', [(-24, -2004), (30, -1963), (101, -1829), (195, -1842), (285, -1821), (311, -1788), (287, -1714), (200, -1620), (145, -1553), (151, -1440), (-150, -1440), (-330, -1590), (-540, -1660), (-566, -1840), (-640, -1960), (-712, -2080), (-705, -2281), (-680, -2407), (-690, -2563), (-690, -2680), (-200, -2680), (-199, -2446), (-213, -2264), (-220, -2159), (-200, -2050)], SEEN_1901,
         why='FD of about 1901 has a wide flat land behind the trestle, where FE has water. Both of its shores are read. It takes the place of XB0221.', guessed='start, the height, and the south end beyond the edge of the picture', sources=['photograph FD', 'photograph FE'])
    ground.append(dict(id='XB0223', name='Bulkhead of the made land', kind='wall', width=.4, line=[scene(*p) for p in [(-24, -2004.5), (30.5, -1963.5), (101.5, -1829.5), (195, -1842.6), (285.5, -1821.5), (311.6, -1788), (287.6, -1714)]], level=-51.9, **SEEN_1898,
                       why='The east shore of the made land is a straight dark edge in FD and FE.', guessed='start, and that boards hold it', sources=['photograph FD', 'photograph FE']))
    # The trestle in the line of First Avenue South.
    line = 3.0
    ground.append(dict(id='XB0224', name='Trestle in the line of First Avenue South', kind='deck', level=-51.4, piles=True, outline=flat([(line-5, -1735), (line+5, -1735), (line+5, -2680), (line-5, -2680)]), **SEEN_1898 | dict(start=1897.0),
                       why='A long trestle runs due north across FD and FE. It comes out 7 m west of the line of Commercial Street on the map of 1893, which is First Avenue South, and that is within the error.', guessed='start, the width, both ends, and that it carried the avenue', sources=['photograph FD', 'photograph FE']))
    # The track on piles behind the shore in FE, buried by 1901.
    ground.append(dict(id='XB0225', name='Trestle west of First Avenue South', kind='deck', level=-51.4, piles=True, outline=flat([(-185, -2055), (-177, -2055), (-99, -1866), (-107, -1866)]), **SEEN_1898 | dict(gone=[1900.0, 1901.9], end=1901.0),
                       why='FE shows light between its piles. In FD of about 1901 the ground is filled.', guessed='start, end and width', sources=['photograph FE', 'photograph FD']))
    # The wharf with the huts, a spur of the trestle to West Seattle.
    ground.append(dict(id='XB0226', name='Wharf with huts on the bay', kind='deck', level=-51.4, piles=True, outline=flat([(-1012, -2300), (-990, -2300), (-990, -2040), (-1012, -2040)]), **SEEN_1898 | dict(start=1896),
                       why='EV, EZ, FD and FE have a low dark line with huts on it, which leaves the trestle to West Seattle and runs due north.', guessed='start and width', sources=['photograph FD', 'photograph FE', 'photograph EV', 'photograph EZ']))
    huts = [('XB0227', 'Dark huts beside the trestle to West Seattle', (201, 229, 155.5), dict(rise=2.5, roof='gable', ridge='across')), ('XB0228', 'Small hut on the wharf in the bay', (247.5, 254, 156), dict(rise=1.5, roof='gable', ridge='across')),
            ('XB0229', 'Round dark roof at the end of the wharf in the bay', (305.5, 322.5, 153), dict(rise=6.5, roof='hip'))]

    def shed(id, name, kind, box, east, deep, more, why, guessed, floor=MADE, dates=SEEN_1901, sources=('photograph FD',), longer=0):
        u0, u1, top = box
        a, b = at_east(fd, u0, top, east), at_east(fd, u1, top, east)
        n0, n1, high = east_north(a)[1], east_north(b)[1], float((a[2]+b[2])/2)-floor
        n1, rise = n1+longer, more.get('rise', 0)
        things.append(dict(id=id, name=name, kind=kind, at=scene(east-deep/2, (n0+n1)/2), size=[round(float(n1-n0), 1), deep], turn=NORTH, floor=floor, wall=round(high-rise, 1), porch='none', chimneys=0, walls='frame', **more, **dates,
                           evidence=dict(place='photograph', size='photograph', shape='photograph'), why=why, guessed='start, '+guessed, sources=list(sources)))
    for id, name, box, more in huts:
        shed(id, name, 'shed', box, -995, 11, dict(storeys=1, paint='brown', **more), 'FD and FE both have it, at the same place within 40 m.', 'the depth, the walls and what it was', -51.3, SEEN_1898 | dict(start=1896), ('photograph FD', 'photograph FE'))
    for row in SHEDS:
        both = row[0] in ('XB0245', 'XB0246', 'XB0248')
        shed(*row[:-2], row[-2]+(' FE has it too, and that gives the distance.' if both else ''), row[-1].replace('the distance, ', '') if both else row[-1], floor=-51.3 if row[4] == -62 else MADE,
             dates=SEEN_1898 if both else SEEN_1901, sources=('photograph FD', 'photograph FE') if both else ('photograph FD',), longer=52 if row[0] == 'XB0245' else 0)
    for i, (u0, u1, top, foot) in enumerate(WALLS):
        a, b = fd.on(u0, foot, MADE), fd.on(u1, foot, MADE)
        east, (n0, n1) = float(east_north((a+b)/2)[0]), (east_north(a)[1], east_north(b)[1])
        high = (foot-top)*np.hypot(*(a-fd.at)[:2])/fd.f
        things.append(dict(id=f'XB0{252+i}', name='Small white house on the made land', kind='shed', at=scene(east-4, (n0+n1)/2), size=[round(float(max(n1-n0, 3)), 1), 8], turn=NORTH, floor=MADE, storeys=1, wall=round(float(high)*.8, 1), rise=round(float(high)*.3, 1), roof='gable', ridge='across', paint='white',
                           porch='none', chimneys=0, walls='frame', **SEEN_1901, evidence=dict(place='photograph', size='photograph', shape='guess'), why='A bright wall among the dark roofs of FD. The land has its height, so its foot gives the distance.', guessed='start, the depth, the roof, and that it is a house and not a stack of boards', sources=['photograph FD']))
    def lone(id, name, dates, why, guessed, sources, make):
        p = Piece.__new__(Piece)
        p.cam, p.parts = fd, []
        p.at = make(p)
        things.append(dict(id=id, name=name, kind='shed', model='south-harbour-read', at=[round(float(v), 1) for v in p.at[:2]], size=[2.0, 2.0], turn=0, floor=round(float(p.at[2]), 2), storeys=1, roof='flat', walls='frame', **dates, evidence=dict(place='photograph', size='photograph', shape='photograph'), why=why, guessed=guessed, sources=sources, parts=p.parts))

    def stacks(p):
        p.at = np.array([*scene(-380, -1700), MADE])
        for u, top, wide in ((638, 168.5, 1.6), (647.3, 167.5, 1.6), (576, 172.5, .9), (620.5, 171.5, .7), (722, 158, 1.8), (731.5, 156, 1.2), (726.5, 164, 1.6)):
            q = at_east(fd, u, top, -350)
            p.parts.append(['post', p.local(q)[:2], -.5, round(float(q[2]-MADE), 2), wide, 'plain/iron'])
        return p.at
    lone('XB0231', 'Stacks and masts among the mills', SEEN_1901, 'Seven dark uprights stand over the roofs of FD.', 'start, the distance, and which of them are stacks and which are masts of ships', ['photograph FD'], stacks)

    def tank(p):
        p.at = np.array([*scene(-645, -2411), MADE])
        a, b = at_east(fd, 95, 158, -645), at_east(fd, 104.5, 158, -645)
        mid, half, high = (a+b)/2, float(np.hypot(*(b-a)[:2]))/2, float(a[2]-MADE)
        for k in range(12):
            t = np.radians([k*30, k*30+30])
            q = [[mid[0]+half*np.cos(w), mid[1]+half*np.sin(w)] for w in t]
            p.plane([[*q[0], MADE-.5], [*q[1], MADE-.5], [*q[1], MADE+high], [*q[0], MADE+high]], 'boards/brown')
            p.plane([[*q[0], MADE+high], [*q[1], MADE+high], [*mid[:2], MADE+high+1.2]], 'tarroof/tar')
        for v in (157.7, 160.8, 163.9):
            for k in range(9):
                u = 71.7+k*1.65
                p.plane([at_east(fd, *a, -649.8) for a in ((u, v+.65), (u+1.15, v+.65), (u+1.15, v-.65), (u, v-.65))], 'plain/white')
        for v, thick in ((152, .7), (160.5, 2.5), (166, 3)):
            p.beam(at_east(fd, 86, v, -650), at_east(fd, 100 if v == 152 else 95.5, v, -650), 3 if v > 155 else .6, thick, 'plain/brown')
        p.beam(at_east(fd, 100, 151.5, -650), at_east(fd, 100, 158, -650), .5, .5, 'plain/brown')
        return p.at
    lone('XB0232', 'Tank and rows of lights of the tall dark building', SEEN_1901, 'A round dark tank stands at the north side of XB0249 in FD, with a beam between the two. Three rows of pale squares cross the front of XB0249.', 'start, that the tank is round, what it was, and that the squares are windows, nine in a row', ['photograph FD'], tank)

    def chute(p):
        p.at = np.array([*scene(-100, -2038), MADE])
        for u0, u1, top, foot in ((415.5, 417.6, 179, 190), (414.6, 416, 174, 180), (411.7, 414, 190, 195)):
            a, b = at_east(fd, u0, top, -99), at_east(fd, u1, foot, -99)
            lo, hi = np.minimum(a, b), np.maximum(a, b)
            p.parts.append(['box', p.local(lo-[.4, .4, 0]), p.local(hi+[.4, .4, 0]), 'plain/white'])
        return p.at
    lone('XB0233', 'White upright beside the dark mill', SEEN_1901, 'A narrow bright upright in three pieces stands at the south side of XB0241 in FD.', 'start, and what it was', ['photograph FD'], chute)

    def dark(p):
        p.at = np.array([*scene(-62, -2205), HIGH_TIDE])
        for u0, u1, top in ((209, 225, 197), (218, 238, 194), (230, 298, 190.5)):
            a, b = at_east(fd, u0, top, -62), at_east(fd, u1, top, -62)
            p.beam([*((a[:2])), (a[2]+HIGH_TIDE)/2], [*b[:2], (b[2]+HIGH_TIDE)/2], 9, round(float(a[2]-HIGH_TIDE), 2), 'plain/pile')
        for u in (240, 245, 250, 255, 260, 268):
            a = at_east(fd, u, 178, -62)
            p.parts.append(['post', p.local(a)[:2], 0, round(float(a[2]-HIGH_TIDE), 2), .4, 'timber/pile'])
        return p.at
    lone('XB0234', 'Dark stack beside the trestle', SEEN_1901, 'A long black mass with a sloping south end stands behind the trestle in FD, with thin posts over it.', 'start, the depth, and what it was: timber, coal or earth', ['photograph FD'], dark)

    def pipes(p):
        p.cam, p.at = fe, np.array([*fe.on(50, 236, HIGH_TIDE)[:2], HIGH_TIDE])
        for way in ([(26, 220.5), (45, 223.5), (58, 226), (63, 228), (60, 230), (45, 232.5), (25, 234.5), (0, 236.3)], [(97, 230), (80, 232.5), (66, 234), (54, 237), (49, 239.5), (53, 242.5)]):
            at = [fe.on(u, v, TIDE['FE'])*[1, 1, 0]+[0, 0, HIGH_TIDE+.3] for u, v in way]
            for a, b in zip(at, at[1:]):
                p.beam(a, b, 2.2, .7, 'plain/pile')
        return p.at
    lone('XB0235', 'Two dark curves on the water', SEEN_1898 | dict(gone=[1900.0, 1901.9], end=1901.0), 'FE has two bent dark lines on the water south of the made land. A dredge sends its mud through a pipe that floats on the bay, and such a pipe lies in bends.', 'start, end, and that they are pipes of a dredge', ['photograph FE'], pipes)

    def along(line, wide, deep, every=None):
        def make(p):
            p.at = np.array([*np.mean(line, axis=0)[:2], -51.45])
            p.parts.append(['trestle', [p.local([*q[:2], -51.5]) for q in line], wide, deep]+([every] if every else []))
            return p.at
        return make
    lone('XB0263', 'Timbers of the trestle in the line of First Avenue South', SEEN_1898 | dict(start=1897.0), 'FD has light between its bents, some 6 m apart.', 'start, the thickness of the timbers, and both ends', ['photograph FD', 'photograph FE'], along([scene(line, -1990), scene(line, -2680)], 9.6, .9, 6))
    lone('XB0264', 'Timbers of the wharf with huts', SEEN_1898 | dict(start=1896), 'The wharf is a dark line in FD and FE.', 'start and the thickness of the timbers', ['photograph FD', 'photograph FE'], along([scene(-1001, -2300), scene(-1001, -2040)], 21, .9, 12))
    way = next(r for r in json.loads((DATA/'later/ground/railways.json').read_text()) if r['id'] == 'T-terminal-out')['line']
    for id, part in (('XB0265', way[9:15]), ('XB0266', way[14:])):
        lone(id, 'Timbers of the trestle to West Seattle', dict(built=[1889.45, 1890.95], start=1890.5, gone=[1901.9, None]), 'The trestle is a dark line across the bay in FD and FE. Its place is that of the track T-terminal-out.', 'start and the thickness of the timbers', ['photograph FD', 'photograph FE'], along(part, 4.4, 1.3, 12))

    def heaps(p):
        p.at = np.array([*scene(-330, -2330), MADE])
        for u, v, wide in ((84, 179, 3), (89, 178.5, 3), (95, 178, 2.5), (105, 178.5, 5), (110.5, 178, 3), (116, 179, 4), (121, 178.5, 3), (127, 179.5, 5), (134, 180, 5), (143, 180.5, 5), (156, 181, 6), (165, 181, 7), (170, 180.5, 5), (184, 181.5, 7), (193, 181, 3), (204, 182.5, 8)):
            p.beam(fd.on(u-wide/2, v+1, MADE)+[0, 0, .8], fd.on(u+wide/2, v+1, MADE)+[0, 0, .8], 3, 1.8, 'plain/white')
        return p.at
    lone('XB0267', 'Pale heaps on the made land', SEEN_1901, 'A row of pale heaps lies on the bare land in FD.', 'start, the depth of the heaps, and what they are', ['photograph FD'], heaps)

    brush = []
    for u, top in ((5, 340), (30, 356), (60, 358), (95, 354), (125, 362), (165, 330), (185, 326), (205, 322), (235, 334), (262, 320), (285, 314), (310, 322), (345, 352), (390, 376), (425, 362), (450, 350), (478, 328), (505, 314), (532, 318), (560, 312), (585, 296), (612, 272), (632, 288), (655, 276), (680, 272), (705, 290), (722, 246), (745, 262), (764, 272)):
        far = 13+(u % 4)
        q = fd.at+fd.ray(u, top)*far
        brush.append([round(float(q[0]), 1), round(float(q[1]), 1), round(float(q[2]), 1)])
    BRUSH[:] = brush

    # The white house on the shore north of the elevator at West Seattle.
    a = fd.on(163.3, 133.3, HIGH_TIDE)
    b = fd.on(170, 133.3, HIGH_TIDE)
    far = 4130/np.hypot(*(a-fd.at)[:2])
    a, b = (fd.at+(q-fd.at)*[far, far, 0]+[0, 0, 0] for q in (a, b))
    wide = float(np.hypot(*(b-a)[:2]))
    things.append(dict(id='XB0236', name='White house on the shore north of the elevator', kind='mill', at=[round(float(v), 1) for v in ((a+b)/2)[:2]], size=[round(wide, 1), 14], turn=round(float(np.degrees(np.arctan2(*(b-a)[1::-1]))), 1), floor=-51.6, storeys=4, wall=19, rise=1.5, roof='gable', ridge='across', paint='white', porch='none', chimneys=0,
                       walls='frame', piles=True, **SEEN_1898 | dict(start=1896), evidence=dict(place='photograph', size='photograph', shape='photograph'), why='A bright tall block in FD and in EZ, 63 pixels to the right of the tower of the elevator in FD. It stands where its ray meets the shore of the model.', guessed='start, the depth, and what it was', sources=['photograph FD', 'photograph EZ']))

    def ramp(p):
        p.at = np.array([*things[-1]['at'], -51.6])
        p.beam(*(fd.at+fd.ray(u, v)*4130 for u, v in ((169.5, 130), (176, 125.8))), 3, 2.5, 'plain/white')
        return p.at
    lone('XB0268', 'Ramp of the white house', SEEN_1898 | dict(start=1896), 'A bright slanting line climbs away from the house in FD.', 'start, and that it is a ramp', ['photograph FD'], ramp)
    # The low white roof south of the elevator at West Seattle, in the line of the houses of LW0040.
    way = np.array([-.454, -.891])
    a, b = (np.array([-3929, -609])+way*s for s in (118, 52))
    things.append(dict(id='XB0269', name='Low white shed south of the elevator', kind='warehouse', at=[round(float(v), 1) for v in (a+b)/2], size=[66.0, 16], turn=243, floor=-51.6, storeys=1, wall=6, rise=2.5, roof='gable', ridge='across', paint='white', porch='none', chimneys=0, walls='frame', piles=True, **SEEN_1898 | dict(start=1896),
                       evidence=dict(place='photograph', size='photograph', shape='photograph'), why='A low bright shed runs from pixel 80 to pixel 101 in FD, on the left of the tower. EZ has it as a pale line.', guessed='start and the depth', sources=['photograph FD']))

    # The piles.
    def field(p, cam, spots, tide, east=None):
        at = [cam.on(u, v, tide) if east is None else at_east(cam, u, v, east) for u, _, v, _ in spots]
        p.at = np.array([*np.mean(at, axis=0)[:2], HIGH_TIDE])
        for q, (u, top, _, wide) in zip(at, spots):
            d = float(np.hypot(*(q-cam.at)[:2]))
            p.parts.append(['post', p.local(q)[:2], -5, round(float(np.clip(cam.at[2]+cam.ray(u, top)[2]*d-HIGH_TIDE, .5, 4.5)), 2), round(float(np.clip(wide*d/cam.f*.4, .3, .6)), 2), 'timber/pile'])
        return p.at
    spots = dark_spots('FD', [(0, 203), (440, 206), (475, 209), (600, 212), (660, 216), (700, 224), (768, 234)], [(0, 214), (290, 214), (310, 224), (380, 224), (381, 300), (430, 300), (480, 292), (500, 300), (545, 312), (550, 240), (585, 230), (650, 242), (651, 200), (768, 200)], 38)
    spots = sorted({s for s in spots if not any(abs(s[0]-q[0]) < 1.6 and abs(s[2]-q[2]) < 4 for q in BY_HAND)} | set(BY_HAND))
    row = lambda s: s[2] < 214 and s[0] < 470 and abs(east_north(fd.on(s[0], s[2], TIDE['FD']))[0]-97.3) < 20
    spots = [s for k, s in enumerate(spots) if not k or s[0]-spots[k-1][0] > .8 or s[2] > 214]
    west, rest = [s for s in spots if row(s)], [s for s in spots if not row(s)]
    dates = SEEN_1898
    why = 'Read one by one in FD, where they meet the water. The rows run due north and due west within what can be measured, as the plats of the tide lands do.'
    lone('XB0237', 'Long row of piles in the water, running north', dates, why+' FE has six of them too. A pixel is 13 m of distance here, so all are set on the line that fits them best.', 'start and the thickness', ['photograph FD', 'photograph FE'], lambda p: field(p, fd, west, TIDE['FD'], 97.3))
    lone('XB0238', 'Rows of piles in the water, running west', dates, why+' FE has the rows too.', 'start and the thickness', ['photograph FD', 'photograph FE'], lambda p: field(p, fd, rest, TIDE['FD']))
    spots = [s for s in dark_spots('FE', [(0, 270), (235, 270), (236, 262), (380, 262), (430, 257), (480, 259), (535, 255), (600, 250), (700, 250), (768, 250)], [(0, 275), (248, 275), (249, 304), (688, 304), (690, 268), (735, 266), (736, 200), (768, 200)], 22) if not (300 < s[0] < 352 and s[2] < 268)]
    shore = [(20+u/6, 189.8, 191.4, 1.3) for u in (48, 62, 78, 92, 108, 125, 165, 180, 195, 215, 270, 285, 300, 325, 600, 625, 640, 675, 700, 730, 760, 790, 815, 830, 855, 880, 900, 925, 960, 985, 1010, 1040, 1090, 1120, 1180, 1215, 1240, 1270, 1290)]
    lone('XB0279', 'Row of piles along the shore of 1901', SEEN_1901, 'A row of dark dots stands in the strip of water between the trestle and the made land in FD.', 'start, and how far they stand from the shore', ['photograph FD'], lambda p: field(p, fd, shore, TIDE['FD'], -192))

    def poles(p):
        p.at = np.array([*scene(line, -2350), -51.4])
        for u in (124, 129, 144, 169, 201, 206.7):
            q = at_east(fd, u, 189.5, line-4)
            p.parts.append(['post', p.local(q)[:2], -.1, round(float(q[2]+51.4), 2), .25, 'timber/pile'])
        return p.at
    lone('XB0262', 'Poles on the trestle in the line of First Avenue South', SEEN_1901, 'Six thin uprights stand on the trestle in FD.', 'start, and that they are poles', ['photograph FD'], poles)
    lone('XB0239', 'Piles in the water north of the ruined sawmill', dates, 'Read one by one in FE, where they meet the water. FD does not reach so far to the right.', 'start and the thickness', ['photograph FE'], lambda p: field(p, fe, spots, TIDE['FE']))
    hill = json.loads(HILL.read_text())
    level = lambda x, y: float(RectBivariateSpline(hill['x0']+10*np.arange(len(hill['z'])), hill['y0']+10*np.arange(len(hill['z'][0])), np.array(hill['z'])).ev(x, y))
    ground.append(dict(id='XB0219', name='Brush on the edge of the hill', kind='plants', sort='shrub', at=[[x, y, round(min(max(z-level(x, y), .8), 6), 1), 3] for x, y, z in BRUSH], built=[1893.5, 1901.9], start=1899, gone=[1901.9, 1903.9], end=1903,
                       why='Bushes stand along the lower edge of FD. The height of each comes from its top in the picture.', guessed='start, end, and how far each stands from the eye, some 15 m', sources=['photograph FD']))
    print(len(west), len(rest), len(spots), 'piles of FD and FE')
    return ground, things


def ships():
    """Where the ships of FD lie, for data/later/fleet.json."""
    fd = Camera('FD')
    for name, u0, u1, v, top in (('bark with four masts', 531, 577, 157, 130.5), ('schooner', 667, 693, 156.5, 146.5)):
        a, b = (fd.on(u, v, TIDE['FD']) for u in (u0, u1))
        d = np.hypot(*((a+b)/2-fd.at)[:2])
        print(name, 'middle', ((a+b)/2)[:2].round(), 'long', round(float(np.hypot(*(b-a)[:2])), 1), 'the way from its left end to its right', round(float(np.degrees(np.arctan2(*(b-a)[1::-1]))), 1), 'masts', round(float((v-top)*d/fd.f), 1))


def lines(path, rows):
    path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')


def main(write=False):
    rows, things = tide_flats(), before_the_eye()
    for old, new in zip((rows, things), harbour()):
        old.extend(new)
    ships()
    for r in things:
        print(r['id'], r['name'], r['at'], r['size'], 'floor', r['floor'], r.get('wall', ''), len(r.get('parts', '')))
    print(len(rows), 'records,', sum(len(r['at']) for r in rows if r['kind'] == 'plants'), 'posts')
    if write:
        lines(OUT, rows)
        lines(RECORDS, [{k: v for k, v in r.items() if k != 'parts'} for r in things])
        PARTS.write_text('{\n'+',\n'.join(f'"{r["id"]}": '+json.dumps(r['parts']) for r in things if 'parts' in r)+'\n}\n')


if __name__ == '__main__':
    main('--write' in sys.argv)
