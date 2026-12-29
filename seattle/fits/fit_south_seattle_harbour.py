"""What stands in FG, FD and FE, from the pixels of the three photographs.

    python3 -m seattle.fits.fit_south_seattle_harbour            prints where each thing comes out
    python3 -m seattle.fits.fit_south_seattle_harbour --write    makes data/later/ground/yards-south-seattle-harbour.json
                                                                 and data/later/records/landmarks-south-seattle-harbour.json,
                                                                 and the single parts of these in data/later/south-seattle-harbour.json

Run it after fit_tide_flats_1896 and fit_south_flats, whose cameras it takes. In FG a thing lies where the ray through its
foot meets the mud. The slope of the mud comes from the front of the wharf of the Oregon Improvement Co. on the map of 1888,
whose burnt piles are the field in the picture, and from posts of a usual thickness near the eye. The water of that
hour stood some 1.5 m below the high tide of the scene, which would cover most of the mud. So the scene has the
mud beyond the bank a little above that tide, and the feet of the piles come out up to 1.5 m too high.
See docs/research/south-flats.md.
"""
import json
import sys

import numpy as np

from seattle.paths import DATA
from seattle.tools import later_photographs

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


def lines(path, rows):
    path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')


def main(write=False):
    rows, things = tide_flats(), before_the_eye()
    for r in things:
        print(r['id'], r['name'], r['at'], r['size'], 'floor', r['floor'], r.get('wall', ''), len(r.get('parts', '')))
    print(len(rows), 'records,', sum(len(r['at']) for r in rows if r['kind'] == 'plants'), 'posts')
    if write:
        lines(OUT, rows)
        lines(RECORDS, [{k: v for k, v in r.items() if k != 'parts'} for r in things])
        PARTS.write_text('{\n'+',\n'.join(f'"{r["id"]}": '+json.dumps(r['parts']) for r in things if 'parts' in r)+'\n}\n')


if __name__ == '__main__':
    main('--write' in sys.argv)
