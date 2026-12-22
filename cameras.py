"""Corrected poses for the photographs that buildings are measured from.

The Viewfinder solution in public/survey/controls.json stays as it is. It fits
points across the town, which can leave a camera a few decimetres out for the
buildings right in front of it. cameras.json records small moves and turns
found together with those buildings by building.py, which holds the surveyed
points fixed. Photographs without a record keep the Viewfinder pose.
"""
from math import radians, tan
from pathlib import Path
import json

import numpy as np

from viewfinder import photos, sizes

path = Path(__file__).resolve().parent/'cameras.json'
MOVE, TURN = .7, .01  # expected size of a correction, metres and radians


class Camera:
    """A photograph and a correction: metres east, north and up, then turns
    about the axes of the print (right, up, forward) in radians."""
    def __init__(self, letter, correction=None):
        q = photos[letter]
        self.letter = letter
        if correction is None:
            record = json.loads(path.read_text()).get(letter) if path.exists() else None
            correction = record['move']+record['turn'] if record else np.zeros(6)
        self.correction = np.asarray(correction, float)
        self.position = np.array(q['cam'])+self.correction[:3]
        self.axes = rotation(self.correction[3:])@np.array(q['axes'])
        self.size = np.array(sizes[letter], float)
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

    def controls(self):
        """Errors at the surveyed points in pixels of a scan 900 wide, and their weights.

        A point seen in only two photographs leans on this very camera, so it counts for half.
        """
        marks = photos[self.letter]['marks']
        seen = self.project([m['xyz'] for m in marks])
        error = (seen-self.size*[m['obs'] for m in marks])*900/self.size[0]
        return error, np.array([.5 if sightings[m['id']] > 2 else .25 for m in marks])


sightings = {}
for photo in photos.values():
    for mark in photo['marks']:
        sightings[mark['id']] = sightings.get(mark['id'], 0)+1


def rotation(turn):
    """Matrix for a small turn about the camera's own axes."""
    angle = np.linalg.norm(turn)
    if angle < 1e-15:
        return np.eye(3)
    x, y, z = turn/angle
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3)+np.sin(angle)*k+(1-np.cos(angle))*k@k


def store(cameras, spreads):
    """Record corrections with their uncertainty and the error left at the surveyed points."""
    rows = json.loads(path.read_text()) if path.exists() else {}
    for letter, camera in cameras.items():
        before, after = [np.sqrt(np.mean(np.sum(Camera(letter, c).controls()[0]**2, axis=1)))
                         for c in (np.zeros(6), camera.correction)]
        rows[letter] = dict(move=camera.correction[:3].round(4).tolist(), turn=camera.correction[3:].round(6).tolist(),
                            spread=np.round(spreads[letter], 5).tolist(),
                            controls=[round(float(before), 2), round(float(after), 2)])
    path.write_text('{\n'+',\n'.join(f' {json.dumps(k)}: {json.dumps(rows[k])}' for k in sorted(rows))+'\n}\n')
