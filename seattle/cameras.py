"""Corrected poses for the photographs that buildings are measured from.

The Viewfinder solution in public/survey/controls.json stays as it is. It fits
points across the town, which can leave a camera out of place for the buildings
right in front of it. cameras.json records moves, turns and small changes of
lens found together with those buildings by building.py,
by fit_yard.py for AS, by fit_sammis.py for AV and AG, by fit_gallery.py for I,
by fit_valley.py for BY, by fit_docks.py for CF and CD and by fit_judkins.py
for CO. Photographs without a
record keep the Viewfinder pose.

The fit holds the surveyed points still, except those that a building file
names under "points". Such a point belongs to the building: it goes where the
building goes and has no say in the pose. cameras.json records its new place.
"""
from collections import Counter
from math import radians, tan
import json

import numpy as np
from scipy.spatial.transform import Rotation

from seattle.paths import DATA
from seattle.viewfinder import photos, sizes

path = DATA/'cameras.json'
stored = json.loads(path.read_text())
records, places = stored['cameras'], {int(i): p for i, p in stored['points'].items()}
# Points that fit_yard.py places together with the camera of AS.
YARD = {37, 50, 54, 55, 56}
# Those on the shops of the 1860s that fit_sammis.py places together with the cameras of AV and AG.
SHOPS = {192, 193, 206, 207, 209, 219, 220, 221}
# Those on the Occidental Grocery, its row and the wall behind them that fit_gallery.py places together with the camera of I.
GALLERY = {171, 177, 227, 277, 278, 279, 280, 281, 282}
# Surveyed points that follow a building.
followers = YARD | SHOPS | GALLERY | {int(i) for f in (DATA/'buildings').glob('*.json') for i in json.loads(f.read_text()).get('points', {})}
# Expected size of a correction: metres east, north and up, three turns in radians, a factor of the lens.
LOOSE = np.array([5, 5, 1, .02, .02, .02, .02])
NONE = np.zeros(7)
# Photographs whose few surveyed points count for more. D has seven of them against forty
# picks on one row of shops, which would else pull the camera off the mill and the lamps.
FIRM = {'D': 2}
sightings = Counter(m['id'] for q in photos.values() for m in q['marks'])


def rms(values):
    return float(np.sqrt(np.mean(np.square(list(values)))))


class Camera:
    """A photograph and a correction: metres east, north and up, turns about
    the axes of the print (right, up, forward) in radians, and the logarithm
    of a factor of the focal length."""
    def __init__(self, letter, correction=None):
        q = photos[letter]
        self.letter = letter
        if correction is None:
            record = records.get(letter)
            correction = [*record['move'], *record['turn'], record['lens']] if record else NONE
        self.correction = np.asarray(correction, float)
        self.position = np.array(q['cam'])+self.correction[:3]
        self.axes = Rotation.from_rotvec(self.correction[3:6]).as_matrix()@np.array(q['axes'])
        self.size = np.array(sizes[letter], float)
        self.marks = [m for m in q['marks'] if m['i'] not in followers]
        # Without a surveyed point of its own, a photograph goes where the buildings put it.
        self.loose = LOOSE if self.marks else 4*LOOSE
        self.scale = 900/self.size[0]  # errors are given for a scan 900 wide
        self.focal = self.size[0]/(2*tan(radians(q['fov']/2)))*np.exp(self.correction[6])

    def project(self, points):
        """Native scan pixels of an array of points, nan behind the camera."""
        x, y, z = self.axes@(np.asarray(points, float)-self.position).reshape(-1, 3).T
        z = np.where(z > .1, z, np.nan)
        shape = np.shape(points)[:-1]+(2,)
        return (self.size/2+self.focal*np.stack([x/z, -y/z], -1)).reshape(shape)

    def rays(self, u, v):
        """Position and unit rays through scan pixels."""
        right, up, forward = self.axes
        ray = (u[..., None]-self.size[0]/2)*right+(self.size[1]/2-v[..., None])*up+self.focal*forward
        return self.position, ray/np.linalg.norm(ray, axis=-1, keepdims=True)

    def strays(self):
        """Errors at the surveyed points in pixels at 900 wide."""
        xyz, seen = [np.reshape([m[k] for m in self.marks], (-1, n)) for k, n in (('xyz', 3), ('obs', 2))]
        return (self.project(xyz)-self.size*seen)*self.scale

    def sighted(self, i):
        """Scan pixels where the survey marked a point, or None."""
        return next((self.size*m['obs'] for m in photos[self.letter]['marks'] if m['i'] == i), None)

    def controls(self):
        """The same errors weighted for a fit.

        A point seen in only two photographs leans on this very camera, so it counts for half.
        """
        weight = [.5 if sightings[m['id']] > 2 else .25 for m in self.marks]
        return self.strays()*np.reshape(weight, (-1, 1))*FIRM.get(self.letter, 1)

    def uncorrected(self):
        return Camera(self.letter, NONE)

    def miss(self):
        return rms(np.linalg.norm(self.strays(), axis=1)) if self.marks else 0.


def store(cameras, spreads, points):
    """Record corrections with their uncertainty and the error left at the
    surveyed points, and where the points that follow a building went."""
    for letter, spread in spreads.items():
        camera = cameras[letter]
        move, turn, lens = np.split(camera.correction, [3, 6])
        records[letter] = dict(move=move.round(4).tolist(), turn=turn.round(6).tolist(), lens=round(float(lens[0]), 6),
                               spread=np.round(spread, 5).tolist(),
                               controls=[round(c.miss(), 2) for c in (camera.uncorrected(), camera)])
    points = places | points
    parts = {'cameras': records, 'points': {i: np.round(points[i], 4).tolist() for i in sorted(points)}}
    path.write_text('{\n'+',\n'.join(f' "{name}": {{\n'+',\n'.join(
        f'  {json.dumps(str(k))}: {json.dumps(rows[k])}' for k in sorted(rows))+'\n }' for name, rows in parts.items())+'\n}\n')
