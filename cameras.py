"""Corrected poses for the photographs that buildings are measured from.

The Viewfinder solution in public/survey/controls.json stays as it is. It fits
points across the town, which can leave a camera a few decimetres out for the
buildings right in front of it. cameras.json records small moves and turns
found together with those buildings by building.py, which holds the surveyed
points fixed. Photographs without a record keep the Viewfinder pose.
"""
from collections import Counter
from math import radians, tan
from pathlib import Path
import json

import numpy as np
from scipy.spatial.transform import Rotation

from viewfinder import photos, sizes

path = Path(__file__).resolve().parent/'cameras.json'
records = json.loads(path.read_text())
LOOSE = np.repeat([.7, .01], 3)  # expected size of a correction, metres and radians
sightings = Counter(m['id'] for q in photos.values() for m in q['marks'])


def rms(values):
    return float(np.sqrt(np.mean(np.square(list(values)))))


class Camera:
    """A photograph and a correction: metres east, north and up, then turns
    about the axes of the print (right, up, forward) in radians."""
    def __init__(self, letter, correction=None):
        q = photos[letter]
        self.letter = letter
        if correction is None:
            record = records.get(letter)
            correction = record['move']+record['turn'] if record else np.zeros(6)
        self.correction = np.asarray(correction, float)
        self.position = np.array(q['cam'])+self.correction[:3]
        self.axes = Rotation.from_rotvec(self.correction[3:]).as_matrix()@np.array(q['axes'])
        self.size = np.array(sizes[letter], float)
        self.scale = 900/self.size[0]  # errors are given for a scan 900 wide
        self.focal = self.size[0]/(2*tan(radians(q['fov']/2)))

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
        marks = photos[self.letter]['marks']
        return (self.project([m['xyz'] for m in marks])-self.size*[m['obs'] for m in marks])*self.scale

    def controls(self):
        """The same errors weighted for a fit.

        A point seen in only two photographs leans on this very camera, so it counts for half.
        """
        weight = [.5 if sightings[m['id']] > 2 else .25 for m in photos[self.letter]['marks']]
        return self.strays()*np.array(weight)[:, None]

    def miss(self):
        return rms(np.linalg.norm(self.strays(), axis=1))


def store(cameras, spreads):
    """Record corrections with their uncertainty and the error left at the surveyed points."""
    for letter, spread in spreads.items():
        camera = cameras[letter]
        records[letter] = dict(move=camera.correction[:3].round(4).tolist(), turn=camera.correction[3:].round(6).tolist(),
                               spread=np.round(spread, 5).tolist(),
                               controls=[round(c.miss(), 2) for c in (Camera(letter, np.zeros(6)), camera)])
    path.write_text('{\n'+',\n'.join(f' {json.dumps(k)}: {json.dumps(records[k])}' for k in sorted(records))+'\n}\n')
