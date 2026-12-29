"""A photograph and the model side by side, and the way from one to the other.

    node test/photo-desk.mjs &                                         first, after npm run build
    python3 -m seattle.tools.photo_desk compare BY out.png 560 300 1060 641
                                                                       the scan above, the model of the same piece below
    python3 -m seattle.tools.photo_desk over BY out.png 560 300 1060 641 [400] [all]
                                                                       boxes of the records drawn on the scan, up to 400 m away.
                                                                       Yellow: drawn at the date of the picture. Red: not drawn. `all` has both
    python3 -m seattle.tools.photo_desk scan BY out.png 560 300 1060 641
                                                                       the piece alone, larger, with the pixels at its edge
    python3 -m seattle.tools.photo_desk at BY 612,440 x=232.1          the point of the ray through a pixel at an x, a y or a z,
    python3 -m seattle.tools.photo_desk at BY 612,440                  or on the ground of the walk

Pieces are given by left, top, right and bottom in the pixels of the scan (BY has 1400 x 641).
`Desk('BY')` has the same for scripts: px(points), at(u, v, x=…, y=… or z=…), foot(u, v). Heights are
elevations of the scene. The camera is the one with the corrections of data/cameras.json.
"""
import json
import os
import sys
import urllib.error
import urllib.request

import cv2
import numpy as np
from scipy.spatial.transform import Rotation

from seattle import later, photo_dates
from seattle.paths import DATA, PUBLIC
from seattle.viewfinder import sizes

HOST = f"http://127.0.0.1:{int(os.environ.get('DESK', 3110))+1}"


def ask(**q):
    try:
        return urllib.request.urlopen(HOST, json.dumps(q).encode()).read().decode()
    except urllib.error.HTTPError as e:
        sys.exit(e.read().decode())


def ground(points):
    """The ground of the walk at each [x, y]."""
    return json.loads(ask(eval=f'(()=>{{const t=study.terrain;return {json.dumps(np.round(points, 3).tolist())}.map(([x,y])=>t.height(x,y))}})()'))


class Desk:
    def __init__(self, letter):
        self.letter = letter
        photos = {p['letter']: p for f in (PUBLIC/'survey/controls.json', DATA/'later/photographs.json') for p in json.loads(f.read_text())['photos']}
        q = photos[letter]
        self.wide, self.high = q.get('size') or sizes[letter]
        fix = json.loads((DATA/'cameras.json').read_text())['cameras'].get(letter, dict(move=[0]*3, turn=[0]*3, lens=0))
        self.cam = np.array(q['cam'])+fix['move']
        self.axes = Rotation.from_rotvec(fix['turn']).as_matrix() @ np.array(q['axes'])
        self.f = self.wide/2/np.tan(np.radians(q['fov']/2))*np.exp(fix['lens'])
        self.middle = np.array(q.get('centre', [.5, .5]))*[self.wide, self.high]
        self.year = json.loads((DATA/'chronology/cameras.json').read_text())[letter]['best']
        self.scan = cv2.imread(str(PUBLIC/f"survey/{q['j']}.jpg"))
        self.scan = cv2.resize(self.scan, (int(self.wide), int(self.high)), interpolation=cv2.INTER_AREA)

    def px(self, points):
        x, y, z = self.axes @ (np.atleast_2d(np.array(points, float))-self.cam).T
        z = np.where(z > .3, z, np.nan)
        return np.stack([self.middle[0]+self.f*x/z, self.middle[1]-self.f*y/z], -1)

    def at(self, u, v, x=None, y=None, z=None):
        ray = self.axes.T @ [(u-self.middle[0])/self.f, (self.middle[1]-v)/self.f, 1]
        i, to = next((i, k) for i, k in enumerate((x, y, z)) if k is not None)
        return self.cam+ray*(to-self.cam[i])/ray[i]

    def foot(self, u, v):
        """Where the ray through a pixel meets the ground of the walk."""
        ray = self.axes.T @ [(u-self.middle[0])/self.f, (self.middle[1]-v)/self.f, 1]
        s = np.concatenate([np.arange(5, 400, 2), np.arange(400, 2500, 10)])/np.hypot(*ray[:2])
        way = self.cam+s[:, None]*ray
        under = np.array([np.nan if g is None else g for g in ground(way[:, :2])], float)
        hit = np.flatnonzero(way[:, 2] < under)
        return way[hit[0]] if len(hit) else None

    def piece(self, l, t, r, b, wide=1400):
        return cv2.resize(self.scan[t:b, l:r], (wide, round((b-t)*wide/(r-l))), interpolation=cv2.INTER_CUBIC)

    def model(self, l, t, r, b, wide=1400, **more):
        from tempfile import NamedTemporaryFile
        with NamedTemporaryFile(suffix='.png') as f:
            ask(letter=self.letter, out=f.name, w=wide, h=round((b-t)*wide/(r-l)), crop=[l/self.wide, t/self.high, self.wide/(r-l)], year=more.pop('year', self.year), **more)
            # The walk is at dusk.
            return (255*np.clip(cv2.imread(f.name)/255*1.6, 0, 1)**.6).astype('uint8')


def compare(desk, out, box):
    a, b = desk.piece(*box), desk.model(*box)
    cv2.imwrite(out, np.vstack([a, cv2.resize(b, a.shape[1::-1])]))


def scan(desk, out, box):
    l, t, r, b = box
    im = cv2.createCLAHE(2, (4, 4)).apply(cv2.cvtColor(desk.piece(*box), cv2.COLOR_BGR2GRAY))
    im, s = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR), 1400/(r-l)
    step = next(k for k in (5, 10, 20, 50, 100) if k*s > 45)
    for u in range(-(-l//step)*step, r, step):
        cv2.putText(im, str(u), (int((u-l)*s), 10), 0, .38, (0, 0, 255), 1, 16)
    for v in range(-(-t//step)*step, b, step):
        cv2.putText(im, str(v), (0, int((v-t)*s)+4), 0, .38, (0, 0, 255), 1, 16)
        for u in range(-(-l//step)*step, r, step):
            cv2.circle(im, (int((u-l)*s), int((v-t)*s)), 1, (0, 200, 255), -1)
    cv2.imwrite(out, im)


def over(desk, out, box, reach=400, both=False):
    l, t, r, b = box
    im, s, lives = desk.piece(*box), 1400/(r-l), photo_dates.lives()
    rows = []
    for q in later.everything():
        if q.get('x') or not q.get('at') or np.hypot(*(np.array(q['at'])-desk.cam[:2])) > reach:
            continue
        life = lives[q['id']]
        drawn = (life.get('start') or (life.get('built') or [0])[0] or 0) <= desk.year < (life.get('end') or 9999)
        if drawn or both:
            rows.append((q, drawn))
    rings = [(q, drawn, np.array(p)) for q, drawn in rows for p in later.rings(q)[:1]]
    z = iter(ground(np.concatenate([p for *_, p in rings])))
    for q, drawn, p in rings:
        low = np.array([k if (k := next(z)) is not None else np.nan for _ in p], float)
        foot = desk.px(np.c_[p, low])
        top = desk.px(np.c_[p, np.full(len(p), low.max()+2.7*(q.get('storeys') or 1)+.5)])
        if np.isnan(foot).any() or np.isnan(top).any() or foot[:, 0].max() < l or foot[:, 0].min() > r or foot[:, 1].max() < t or top[:, 1].min() > b:
            continue
        ink = (0, 220, 255) if drawn else (60, 60, 255)
        foot, top = [((k-[l, t])*s).astype(int) for k in (foot, top)]
        cv2.polylines(im, [foot, top], True, ink, 1, 16)
        for c, d in zip(foot, top):
            cv2.line(im, tuple(map(int, c)), tuple(map(int, d)), ink, 1, 16)
        where = tuple(int(k) for k in top.mean(0)-[22, 0])
        cv2.putText(im, q['id'], where, 0, .4, (0, 0, 0), 3, 16)
        cv2.putText(im, q['id'], where, 0, .4, ink, 1, 16)
    cv2.imwrite(out, im)


if __name__ == '__main__':
    what, letter, *rest = sys.argv[1:]
    desk = Desk(letter)
    if what == 'at':
        u, v = map(float, rest[0].split(','))
        spot = desk.at(u, v, **{rest[1][0]: float(rest[1][2:])}) if rest[1:] else desk.foot(u, v)
        print(None if spot is None else np.round(spot, 2).tolist())
    else:
        out, box = rest[0], [int(k) for k in rest[1:5]]
        if what == 'over':
            over(desk, out, box, *[float(k) for k in rest[5:6]], both='all' in rest)
        else:
            dict(compare=compare, scan=scan)[what](desk, out, box)
