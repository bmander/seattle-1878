"""Every photograph that shows a building, used in its fit or not.

    python3 -m seattle.witness S127     the photographs of a building and its surveyed points
    python3 -m seattle.witness          the same for all buildings with a file

For each photograph this gives the years it may have been taken, how much of
the building it shows past everything in front, and whether the edges of the
model lie on edges of the scan. The model is slid over the scan up to REACH
pixels at 900 wide in every direction. It "agrees" when fewer than 1 % of the
other places match as well as its own, and "may agree" below 3 %. "no match"
can mean another year, a bad print, a camera that is off, or no such building.
A star marks a photograph that agrees and was not used. It is a reason to look,
not a proof: "python3 -m seattle.witness chance" found that a place 12 px away agrees in
8 % of cases and may agree in another 8 %. In the photographs of a fit the right
place agrees in 67 %, and passes at 3 % in 89 %.

building.py fit prints this after every solution, before it is stored.
"""
from concurrent.futures import ThreadPoolExecutor
import sys

import cv2
import numpy as np

from seattle import picking
from seattle.building import described, preview
from seattle.cameras import Camera, followers, records, rms
from seattle.sightlines import Picture, inside
from seattle.viewfinder import dated, photos

REACH, CLOSE = 20, 2.5  # pixels at 900 wide: how far to slide the model, and what still counts as in place
LEAST = 150  # pixels of a building that is seen at all
PIECE = 25  # pixels
NEAR = 1.2  # metres around a footprint in which a surveyed point may belong to it


class Look:
    """One photograph of one building."""
    def __init__(self, model, building, camera):
        self.letter, self.building = camera.letter, building
        self.seen, self.better = 0, None
        where = building.points()
        spots = camera.project(list(where.values()))
        spots = spots[np.isfinite(spots).all(axis=1)]*camera.scale
        size = camera.size*camera.scale
        if len(spots) == 0 or (spots.max(0) < 0).any() or (spots.min(0) > size).any():
            return
        low, high = np.maximum(spots.min(0), 0), np.minimum(spots.max(0), size)
        # A small building gets a finer look.
        zoom = min(1/camera.scale, 2 if max(high-low) < 250 else 1)
        self.size = 1/zoom
        u, v = [np.arange(a, b, self.size)+self.size/2 for a, b in zip(low, high)]
        if not (len(u) and len(v)):
            return
        picture = Picture(model, self.letter, *camera.rays(*np.meshgrid(u/camera.scale, v/camera.scale)))
        first, last = model.spans[building.key]
        self.seen = int(((picture.triangle >= first) & (picture.triangle < last)).sum()*self.size**2)
        if self.seen >= LEAST:
            self.match(model, camera, where)

    def match(self, model, camera, where):
        """Slide the visible edges of the building over the scan."""
        shape = np.round(camera.size*camera.scale/self.size).astype(int)
        scan = cv2.resize(picking.scan(self.letter), tuple(map(int, shape)), interpolation=cv2.INTER_AREA)
        across, down = slopes(cv2.GaussianBlur(scan, (0, 0), 1))
        # Contrast against the surroundings, so a dark sky line counts no more than a sill.
        around = np.sqrt(cv2.blur(across**2+down**2, (41, 41)))+2
        factor = camera.scale/self.size
        rows = []
        for a, b in self.building.edges():
            ends = camera.project([where[a], where[b]])*factor
            if not np.isfinite(ends).all():
                continue
            way = ends[1]-ends[0]
            length = np.hypot(*way)
            if not 6 <= length < 4000:
                continue
            t = (np.arange(int(length))+.5)/int(length)
            # Even steps along the print are uneven along the wall.
            depth = [camera.axes[2]@(np.array(where[k])-camera.position) for k in (a, b)]
            t3 = t/depth[1]/((1-t)/depth[0]+t/depth[1])
            points = np.array(where[a])+t3[:, None]*np.subtract(where[b], where[a])
            spots = ends[0]+t[:, None]*way
            open_ = shown(model, camera.position, points) & (spots > 0).all(1) & (spots < shape-1).all(1)
            normal = np.array([-way[1], way[0]])/length
            # Pieces of an edge short enough to stay on it when a camera is a little off.
            for part in np.array_split(np.arange(len(t)), max(1, len(t)//PIECE)):
                part = part[open_[part]]
                if len(part) >= 6:
                    rows.append((spots[part], normal, len(part)))
        if len(rows) < 6:
            return
        # How each place beside a piece ranks as an edge, from 0 to 1. The power leaves only the best to count.
        beside = np.arange(-REACH-1, REACH+1.1, .5)/self.size
        ranks, normals, weight = [], [], []
        for spots, normal, n in rows:
            at = (spots[None]+beside[:, None, None]*normal).astype('f4')
            along, up, level = [cv2.remap(s, at[..., 0], at[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for s in (across, down, around)]
            tone = np.abs(((along*normal[0]+up*normal[1])/level).mean(axis=1))
            rank = tone.argsort().argsort()/len(tone)
            # A pixel either way is no disagreement.
            ranks.append(np.max([np.roll(rank, k) for k in range(-2, 3)], axis=0)**10)
            normals.append(normal)
            weight.append(n)
        moves = np.mgrid[-REACH:REACH+.1:.5, -REACH:REACH+.1:.5].reshape(2, -1).T
        self.moves = moves[np.hypot(*moves.T) <= REACH]
        place = ((self.moves/self.size)@np.transpose(normals)-beside[0])/(beside[1]-beside[0])
        ranks, weight = np.array(ranks), np.array(weight)
        self.score = ranks[np.arange(len(ranks)), place.round().astype(int)]@weight/weight.sum()
        self.better = self.beaten((0, 0))

    def beaten(self, move):
        """Share of the other places that match at least as well as this one."""
        gone = np.hypot(*(self.moves-move).T)
        return float((self.score[gone > 2*CLOSE] >= self.score[gone <= CLOSE].max()).mean())

    @property
    def verdict(self):
        if self.better is None:
            return 'too little to compare'
        return next(word for limit, word in ((.01, 'agrees'), (.03, 'may agree'), (1, 'no match')) if self.better <= limit)


def shown(model, start, points):
    """Whether each point is seen from the camera, with a hand's breadth to spare."""
    ray = np.asarray(points)-start
    far = np.linalg.norm(ray, axis=1)
    hit = model.scene.run(np.broadcast_to(start, ray.shape).astype('f4').copy(), (ray/far[:, None]).astype('f4'), query='DISTANCE')
    return hit > far-.3


def slopes(image):
    image = image.astype('f4')
    return cv2.Sobel(image, cv2.CV_32F, 1, 0), cv2.Sobel(image, cv2.CV_32F, 0, 1)


def witnesses(buildings, cameras=None):
    """All photographs of some buildings, by site."""
    model = preview(buildings)
    cameras = {q: Camera(q) for q in photos} | (cameras or {})
    jobs = [(b.key, model, b, camera) for b in buildings for camera in cameras.values()]
    with ThreadPoolExecutor(4) as pool:
        looks = list(pool.map(lambda job: Look(*job[1:]), jobs))
    result = {b.key: [] for b in buildings}
    for (key, *_), look in zip(jobs, looks):
        if look.seen >= LEAST:
            result[key].append(look)
    return result


def tell(buildings, cameras=None):
    """Print the witnesses of some buildings, those that no fit has used marked with a star."""
    looks = witnesses(buildings, cameras)
    for b in buildings:
        print(b.key, b.data['about'][0])
        for look in sorted(looks[b.key], key=lambda k: -k.seen):
            role = 'fitted' if look.letter in b.data['fit'] else 'picked' if look.letter in b.data['picks'] else ''
            star = '*' if not role and look.verdict == 'agrees' else ' '
            print(f' {star}{look.letter:3}{dated(look.letter):14}{look.seen:7} px  {role:7}{look.verdict}'
                  +('' if look.better is None else f' ({look.better:.1%})'))
        for line in surveyed(b, cameras or {}):
            print('  '+line)
    return looks


def surveyed(b, cameras):
    """What every photograph says of the surveyed points on a building."""
    mine = {int(i): name for i, name in b.data.get('points', {}).items()}
    marks = {}
    for q in photos.values():
        for m in q['marks']:
            if m['i'] in mine or m['i'] not in followers and any(inside(np.array(m['xyz'][:2]), part, NEAR) for part in b.footprints()):
                marks.setdefault(m['i'], []).append((q['letter'], m))
    where = b.points()
    names, places = list(where), np.array(list(where.values()))
    for i, seen in sorted(marks.items()):
        old = np.array(seen[0][1]['xyz'])
        gaps, before, free = [], [], []
        for letter, m in seen:
            camera = cameras.get(letter) or Camera(letter)
            spot = camera.size*m['obs']
            gaps.append(np.linalg.norm(camera.project(places)-spot, axis=1)*camera.scale)
            # A camera that moved with the building cannot testify for the survey.
            free.append(letter not in cameras and letter not in records)
            before.append(float(np.linalg.norm(camera.project(old)-spot)*camera.scale))
        gaps = np.array(gaps)
        total = np.sqrt((gaps**2).mean(axis=0))
        best = int(np.nanargmin(total))
        name = mine.get(i)
        shown_in = ' '.join(letter for letter, _ in seen)
        line = f'Point {i} "{seen[0][1]["name"]}" in {shown_in}: '
        if name:
            now = total[names.index(name)]
            line += f'follows {name}, {now:.1f} px. The surveyed place gives {rms(before):.1f} px'
            theirs, ours = np.array(before)[free], gaps[free, names.index(name)]
            if len(theirs) > 1 and rms(theirs) < rms(ours):
                line += (f'. CHECK: {" ".join(q for (q, _), f in zip(seen, free) if f)}, whose cameras stayed put, '
                         f'miss it by {rms(theirs):.1f} px there and by {rms(ours):.1f} px here')
            elif total[best] < .5*now and now > 2:
                line += f'. CHECK: {names[best]} fits better, {total[best]:.1f} px'
        else:
            line += f'held in place, {rms(before):.1f} px'+(f'. It may be {names[best]}, {total[best]:.1f} px' if total[best] < 5 else '')
        yield line


def chance(buildings):
    """How often a wrong place passes for a match, and how often the photographs of a fit do."""
    found = witnesses(buildings)
    looks = [(k, k.letter in b.data['fit']) for b in buildings for k in found[b.key] if k.better is not None]
    wrong = [look.beaten(12*np.array([np.cos(a), np.sin(a)])) for look, _ in looks for a in np.arange(8)*np.pi/4]
    right = [look.better for look, fit in looks if fit]
    for limit in (.01, .03):
        print(f'Below {limit:.0%}: {np.mean(np.array(right) <= limit):.0%} of {len(right)} fitted views, {np.mean(np.array(wrong) <= limit):.1%} of {len(wrong)} wrong places')


if __name__ == '__main__':
    if sys.argv[1:] == ['chance']:
        chance(described())
    else:
        tell([b for b in described() if b.key in sys.argv[1:] or not sys.argv[1:]])
