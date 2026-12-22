"""Fit neighbouring buildings and the cameras that saw them, all at once.

Every photograph named in a building's 'fit' may move a little (cameras.py)
while the surveyed points stay where they are. That keeps one camera for the
whole street, and lets the uncertainty of the camera reach the sizes.
"""
from types import SimpleNamespace

import numpy as np
from scipy.optimize import least_squares

from cameras import MOVE, TURN, Camera

PICK, TOUCH = 1.5, .05  # expected errors: a pick in pixels at 900 wide, two touching walls in metres
STEP = 1e-6


class Sightings:
    """What one photograph says about one building.

    A pick is a point, [x, y], or a line named by the two points it joins,
    "A to B": [[x, y], [x, y]], whose ends may lie anywhere along the edge.
    A coordinate may be null, or a limit such as {"min": 566} that only
    counts when the model passes it.
    """
    def __init__(self, marks, wide):
        self.scale = 900/wide
        self.lines = [k for k in marks if ' to ' in k]
        self.dots = [k for k in marks if ' to ' not in k]
        self.names = self.dots+self.lines
        self.ends = [k.split(' to ') for k in self.lines]
        self.on = np.array([marks[k] for k in self.lines], float).reshape(-1, 2, 2)
        cells = [[c if isinstance(c, dict) else dict(at=c) for c in marks[k]] for k in self.dots]
        read = [[[np.nan if c.get(w) is None else c[w] for c in row] for row in cells] for w in ('at', 'min', 'max')]
        self.at, self.low, self.high = np.array(read, float).reshape(3, -1, 2)

    def errors(self, camera, points):
        """Two errors for each pick in pixels at 900 wide, nan where it says nothing."""
        dots = camera.project([points[k] for k in self.dots]) if self.dots else np.zeros((0, 2))
        gap = np.where(np.isnan(self.low), np.where(np.isnan(self.high), dots-self.at,
                       np.maximum(0, dots-self.high)), np.minimum(0, dots-self.low))
        rows = [gap]
        if self.lines:
            a, b = camera.project([[points[k] for k in pair] for pair in self.ends]).transpose(1, 0, 2)
            along = (b-a)/np.linalg.norm(b-a, axis=1, keepdims=True)
            across = np.stack([-along[:, 1], along[:, 0]], -1)
            rows.append(np.einsum('ni,nki->nk', across, a[:, None]-self.on))
        return np.concatenate(rows)*self.scale


class Block:
    def __init__(self, buildings, leave=(), cameras=None):
        """Leave out (building, photograph, piece) triples, piece None for all of them.

        Given cameras are used as they are. Otherwise they are solved.
        """
        self.buildings = {b.key: b for b in buildings}
        self.seen, self.limits = {}, {}
        for b in buildings:
            missing = [n for marks in (*b.data['picks'].values(), *b.data.get('limits', {}).values())
                       for k in marks for n in k.split(' to ') if n not in b.points()]
            assert not missing, f'{b.key} has no {missing}'
            for letter in b.data['fit']:
                marks = {k: v for k, v in b.data['picks'][letter].items()
                         if (b.key, letter, None) not in leave and (b.key, letter, b.piece(k)) not in leave}
                if marks:
                    self.seen[b.key, letter] = Sightings(marks, Camera(letter).size[0])
            for letter, marks in b.data.get('limits', {}).items():
                self.limits[b.key, letter] = Sightings(marks, Camera(letter).size[0])
        self.fixed = cameras or {}
        self.letters = [] if cameras else sorted({q for _, q in self.seen})
        self.columns = [(b.key, n) for b in buildings for n in b.data['priors']]
        self.expected, self.loose = np.array([self.buildings[k].data['priors'][n] for k, n in self.columns], float).T
        self.count = len(self.columns)

    def unpack(self, values):
        sizes = {k: dict(b.sizes) for k, b in self.buildings.items()}
        for (key, name), v in zip(self.columns, values):
            sizes[key][name] = v
        turns = values[self.count:].reshape(-1, 6)*([MOVE]*3+[TURN]*3)
        return sizes, self.fixed | {q: Camera(q, t) for q, t in zip(self.letters, turns)}

    def camera(self, letter, cameras):
        return cameras.get(letter) or Camera(letter)

    def picks(self, key, sizes, cameras, only=None):
        """Weighted errors of one building's picks and limits."""
        points = self.buildings[key].points(sizes)
        rows = [s.errors(self.camera(q, cameras), points).ravel()/PICK
                for group in (self.seen, self.limits) for (k, q), s in group.items() if k == key]
        return np.nan_to_num(np.concatenate(rows)) if rows else np.zeros(0)

    def touching(self, sizes):
        names = {k: SimpleNamespace(**s) for k, s in sizes.items()}
        rows = []
        for key, b in self.buildings.items():
            for name, place in b.data.get('touches', {}).items():
                other = place.split('.')[0]
                if other not in names:
                    from building import Building
                    names[other] = SimpleNamespace(**Building(other).sizes)
                rows.append((sizes[key][name]-eval(place, {'__builtins__': {}}, names))/TOUCH)
        return np.array(rows)

    def controls(self, cameras):
        rows = []
        for q in self.letters:
            error, weight = cameras[q].controls()
            rows.append((error*weight[:, None]).ravel())
        return np.concatenate(rows) if rows else np.zeros(0)

    def parts(self, values):
        sizes, cameras = self.unpack(values)
        return [self.picks(k, sizes[k], cameras) for k in self.buildings]+[
            self.touching(sizes), self.controls(cameras), (values[:self.count]-self.expected)/self.loose, values[self.count:]]

    def slopes(self, values):
        """Differences by column. A size only disturbs its own building and the walls it touches."""
        base = self.parts(values)
        starts = np.cumsum([0]+[len(p) for p in base])
        keys = list(self.buildings)
        jac = np.zeros((starts[-1], len(values)))
        for i in range(len(values)):
            moved = values.copy()
            moved[i] += STEP
            sizes, cameras = self.unpack(moved)
            own = [self.columns[i][0]] if i < self.count else keys
            rows = [(keys.index(k), self.picks(k, sizes[k], cameras)) for k in own]
            rows.append((len(keys), self.touching(sizes)) if i < self.count else (len(keys)+1, self.controls(cameras)))
            for n, row in rows:
                jac[starts[n]:starts[n+1], i] = (row-base[n])/STEP
        jac[starts[-3]:] += np.diag(np.r_[1/self.loose, np.ones(len(values)-self.count)])
        return jac

    def solve(self):
        start = np.r_[[self.buildings[k].sizes[n] for k, n in self.columns],
                      *[Camera(q).correction/([MOVE]*3+[TURN]*3) for q in self.letters]]
        self.solved = least_squares(lambda v: np.concatenate(self.parts(v)), start, self.slopes,
                                    x_scale=np.r_[self.loose, np.ones(len(start)-self.count)])
        assert self.solved.success, 'The block did not settle'
        self.sizes, self.cameras = self.unpack(self.solved.x)
        spread = np.sqrt(np.diag(np.linalg.inv(self.solved.jac.T@self.solved.jac)))
        self.spread = dict(zip(self.columns, spread))
        turns = spread[self.count:].reshape(-1, 6)*([MOVE]*3+[TURN]*3)
        self.drift = dict(zip(self.letters, turns))
        return self

    def misses(self, key, letter, marks=None):
        """Distance in pixels at 900 wide for every pick of a building in a photograph."""
        b = self.buildings[key]
        marks = b.data['picks'][letter] if marks is None else marks
        camera = self.camera(letter, self.cameras)
        s = Sightings(marks, camera.size[0])
        gap = np.sqrt(np.nansum(s.errors(camera, b.points(self.sizes[key]))**2, axis=1))
        return dict(zip(s.names, gap.tolist()))


def rms(values):
    return float(np.sqrt(np.mean(np.square(list(values)))))


def predict(job):
    """Errors of picks that the fit never saw, for the check in building.py."""
    buildings, key, letter, piece = job
    b = next(b for b in buildings if b.key == key)
    if piece is None:
        # The cameras come from the neighbours. The building may still take its own shape.
        others = [o for o in buildings if o.key != key]
        for o in others:
            o.data.pop('touches', None)
        cameras = Block(others).solve().cameras
        block = Block([b], cameras=cameras).solve()
        return key, letter, piece, block.misses(key, letter)
    group = {k: v for k, v in b.data['picks'][letter].items() if b.piece(k) == piece}
    block = Block(buildings, leave=[(key, letter, piece)]).solve()
    return key, letter, piece, block.misses(key, letter, group)
