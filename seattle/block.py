"""Fit neighbouring buildings and the cameras that saw them, all at once.

Every photograph named in a building's 'fit' may move (cameras.py) while the
surveyed points stay where they are, apart from those that follow a building.
That keeps one camera for the whole street, and lets the uncertainty of the
camera reach the sizes. Lot lines of a map come in as priors.
"""
import numpy as np
from scipy.optimize import least_squares

from seattle.cameras import NONE, Camera

PICK, TOUCH = 1.5, .05  # expected errors: a pick in pixels at 900 wide, two touching walls in metres
STEP = 1e-6
# Photographs that keep their surveyed camera. Few points hold AI. Moved to suit the shops on
# Mill Street by a third of a pixel it lost the house S485, which took no part in the fit.
HELD = {'AI'}


def ends(pick):
    """The point a pick names, or the two points joined by an edge, "A to B"."""
    return pick.split(' to ')


class Sightings:
    """What one photograph says about one building.

    A pick is a point, [x, y], or a line, "A to B": [[x, y], [x, y]], whose
    ends may lie anywhere along the edge. A coordinate of a point may be null,
    or a limit such as {"min": 566} that only counts when the model passes it.
    """
    def __init__(self, marks):
        self.dots = [k for k in marks if len(ends(k)) == 1]
        self.lines = [k for k in marks if len(ends(k)) == 2]
        self.names = self.dots+self.lines
        self.on = np.array([marks[k] for k in self.lines], float).reshape(-1, 2, 2)
        bounds = [[self.bounds(c) for c in marks[k]] for k in self.dots]
        self.low, self.high = np.array(bounds, float).reshape(-1, 2, 2).transpose(2, 0, 1)

    @staticmethod
    def bounds(c):
        if c is None:
            c = {}
        return (c.get('min', -np.inf), c.get('max', np.inf)) if isinstance(c, dict) else (c, c)

    def errors(self, camera, points):
        """Two errors for each pick in pixels at 900 wide, nan behind the camera."""
        dots = camera.project(np.reshape([points[k] for k in self.dots], (-1, 3)))
        rows = [dots-np.clip(dots, self.low, self.high)]
        if self.lines:
            a, b = camera.project([[points[n] for n in ends(k)] for k in self.lines]).transpose(1, 0, 2)
            along = (b-a)/np.linalg.norm(b-a, axis=1, keepdims=True)
            across = np.stack([-along[:, 1], along[:, 0]], -1)
            rows.append(np.einsum('ni,nki->nk', across, a[:, None]-self.on))
        return np.concatenate(rows)*camera.scale


class Block:
    def __init__(self, buildings, leave=None, cameras=None):
        """Leave out one (building, photograph, piece).

        Given cameras are used as they are. Otherwise they are solved.
        """
        self.buildings = {b.key: b for b in buildings}
        self.views, self.ties = [], []
        letters, solved = set(), set()
        for b in buildings:
            limits = b.data.get('limits', {})
            known = b.points()
            missing = [n for marks in (*map(b.picks, b.data['picks']), *limits.values())
                       for k in marks for n in ends(k) if n not in known]
            assert not missing, f'{b.key} has no {missing}'
            for letter in b.data['fit']:
                marks = {k: v for k, v in b.picks(letter).items() if (b.key, letter, b.piece(k)) != leave}
                if marks:
                    solved.add(letter)
                    self.views.append((b.key, letter, Sightings(marks)))
            self.views += [(b.key, letter, Sightings(marks)) for letter, marks in limits.items()]
            letters |= {*b.data['picks'], *limits}
            # A wall can only follow a neighbour that is solved with it.
            self.ties += [(b.key, size, other, place) for size, (other, place) in b.data.get('touches', {}).items()
                          if other in self.buildings]
        self.letters = [] if cameras else sorted(solved-HELD)
        self.fixed = {q: Camera(q) for q in letters} | (cameras or {})
        self.give = np.reshape([self.fixed[q].loose for q in self.letters], (-1, len(NONE)))
        self.columns = [(b.key, n) for b in buildings for n in b.priors]
        self.expected, self.loose = np.array([self.buildings[k].priors[n] for k, n in self.columns], float).T
        self.count = len(self.columns)

    def unpack(self, values):
        sizes = {k: dict(b.sizes) for k, b in self.buildings.items()}
        for (key, name), v in zip(self.columns, values):
            sizes[key][name] = v
        turns = values[self.count:].reshape(-1, len(NONE))*self.give
        return sizes, self.fixed | {q: Camera(q, t) for q, t in zip(self.letters, turns)}

    def seen(self, view, points, cameras):
        """Weighted errors of the picks and limits in one view of one building."""
        _, letter, sightings = view
        return np.nan_to_num(sightings.errors(cameras[letter], points).ravel()/PICK)

    def touching(self, sizes):
        return np.array([(sizes[key][size]-self.buildings[other].number(place, sizes[other]))/TOUCH
                         for key, size, other, place in self.ties])

    def controls(self, cameras):
        return np.concatenate([cameras[q].controls().ravel() for q in self.letters] or [[]])

    def parts(self, values):
        """Errors of every view, then the ties, the surveyed points and the priors."""
        sizes, cameras = self.unpack(values)
        points = {k: b.points(sizes[k]) for k, b in self.buildings.items()}
        return [self.seen(view, points[view[0]], cameras) for view in self.views]+[
            self.touching(sizes), self.controls(cameras), (values[:self.count]-self.expected)/self.loose, values[self.count:]]

    def slopes(self, values):
        """Differences by column. A size only disturbs its own building and the
        walls that touch, a camera only its own photograph."""
        base = self.parts(values)
        starts = np.cumsum([0]+[len(p) for p in base])
        ties, controls, priors = range(len(self.views), len(self.views)+3)
        points = {k: b.points(self.unpack(values)[0][k]) for k, b in self.buildings.items()}
        jac = np.zeros((starts[-1], len(values)))
        for i in range(len(values)):
            moved = values.copy()
            moved[i] += STEP
            sizes, cameras = self.unpack(moved)
            if i < self.count:
                key = self.columns[i][0]
                shifted = self.buildings[key].points(sizes[key])
                rows = [(n, self.seen(v, shifted, cameras)) for n, v in enumerate(self.views) if v[0] == key]
                rows.append((ties, self.touching(sizes)))
            else:
                letter = self.letters[(i-self.count)//len(NONE)]
                rows = [(n, self.seen(v, points[v[0]], cameras)) for n, v in enumerate(self.views) if v[1] == letter]
                rows.append((controls, self.controls(cameras)))
            for n, row in rows:
                jac[starts[n]:starts[n+1], i] = (row-base[n])/STEP
        jac[starts[priors]:] = np.diag(np.r_[1/self.loose, np.ones(len(values)-self.count)])
        return jac

    def solve(self):
        start = np.r_[[self.buildings[k].sizes[n] for k, n in self.columns],
                      *[self.fixed[q].correction/self.fixed[q].loose for q in self.letters]]
        solved = least_squares(lambda v: np.concatenate(self.parts(v)), start, self.slopes,
                               x_scale=np.r_[self.loose, np.ones(len(start)-self.count)])
        assert solved.success, 'The block did not settle'
        self.sizes, self.cameras = self.unpack(solved.x)
        spread = np.sqrt(np.diag(np.linalg.inv(solved.jac.T@solved.jac)))
        self.spread = dict(zip(self.columns, spread))
        self.drift = dict(zip(self.letters, spread[self.count:].reshape(-1, len(NONE))*self.give))
        return self

    def misses(self, key, letter, marks=None):
        """Distance in pixels at 900 wide for every pick of a building in a photograph."""
        b = self.buildings[key]
        s = Sightings(b.picks(letter) if marks is None else marks)
        gap = np.sqrt(np.nansum(s.errors(self.cameras[letter], b.points(self.sizes[key]))**2, axis=1))
        return dict(zip(s.names, gap.tolist()))


def predict(buildings, key, letter=None, piece=None):
    """Errors of picks that the fit never saw, by photograph, for the check in building.py."""
    b = next(b for b in buildings if b.key == key)
    if piece is None:
        # The cameras come from the neighbours. The building may still take its own shape.
        cameras = Block([o for o in buildings if o is not b]).solve().cameras
        block = Block([b], cameras=cameras).solve()
        return {q: block.misses(key, q) for q in b.data['fit']}
    group = {k: v for k, v in b.picks(letter).items() if b.piece(k) == piece}
    return {letter: Block(buildings, leave=(key, letter, piece)).solve().misses(key, letter, group)}
