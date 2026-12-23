"""Trace the calibrated photographs through a model.

Embree returns the first surface along every ray, so a picture of the model
has exactly the pixels of the scan and knows what hides what. Needs embreex:
pip install embreex

    python3 -m seattle.sightlines            coverage of every building with the dates of the photographs, best seen first
    python3 -m seattle.sightlines S070 S071  the photographs of some buildings
"""
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import gzip
import json
import sys

import numpy as np

from seattle.paths import DATA, PUBLIC
from seattle.eras import WALK
from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene

from seattle.cameras import Camera
from seattle.viewfinder import dated, photos, sizes

public = PUBLIC
WATER, HILL = 45, 41
# Shades for a clear picture of the shapes, not the night colours of the walk.
PAINT = {2: 205, 4: 245, 24: 185, 18: 120, 5: 60, 12: 90, 13: 70, 6: 75, 7: 75, 8: 75, 9: 75, 10: 75, 11: 75, 46: 45, 47: 45, 15: 120, 16: 95, 17: 130,
         22: 135, 23: 125, 25: 105, 26: 120, 28: 80, 41: 150, 43: 150, 45: 175, 49: 140, 52: 70, 53: 85}


def decode(path):
    """Vertices, material codes and triangles of one baked file."""
    raw = gzip.decompress(Path(path).read_bytes())
    offset = raw.index(b'\n')+1
    points, inks, faces = [], [], []
    for part in json.loads(raw[:offset])['parts']:
        n, k = part['count'], part['indices']
        v = np.frombuffer(raw, 'u1', 10*n, offset).reshape(10, n)
        f = np.frombuffer(raw, 'u1', 4*k, offset+10*n).reshape(4, k)
        delta = np.ascontiguousarray(f.T).view('<i4').ravel()
        faces.append(np.cumsum(delta).reshape(-1, 3)+sum(map(len, points)))
        xyz = (v[:6:2]+v[1:6:2].astype('i4')*256).T
        points.append(xyz*part['step']+part['origin'])
        inks.append(v[6])
        # Tiles say whose each vertex is, in two more bytes. See write() in town.py.
        offset += 10*n+4*k+(2*n if part.get('owners') else 0)
    return np.concatenate(points), np.concatenate(inks), np.concatenate(faces)


class Model:
    """Triangles with a material code each, ready for rays."""
    def __init__(self, triangles, ink):
        self.triangles = np.asarray(triangles, 'f4')
        self.ink = np.asarray(ink)
        self.scene = EmbreeScene()
        TriangleMesh(self.scene, self.triangles.copy(order='C'))
        a, b, c = self.triangles.transpose(1, 0, 2).astype(float)
        normal = np.cross(b-a, c-a)
        self.normal = normal/np.maximum(np.linalg.norm(normal, axis=1), 1e-12)[:, None]

    def view(self, letter, box=None, scale=1):
        """Trace a photograph, or a crop (left, top, right, bottom) of its scan.

        Coordinates are native scan pixels. A scale of 2 traces every half pixel.
        """
        w, h = sizes[letter]
        left, top, right, bottom = box or (0, 0, w, h)
        u = left+(np.arange(round((right-left)*scale))+.5)/scale
        v = top+(np.arange(round((bottom-top)*scale))+.5)/scale
        return Picture(self, letter, *Camera(letter).rays(*np.meshgrid(u, v)))


class Picture:
    """What each pixel sees: a triangle (or -1), its distance and position."""
    def __init__(self, model, letter, start, ray):
        shape = ray.shape[:2]
        ray = ray.reshape(-1, 3).astype('f4')
        origins = np.broadcast_to(np.asarray(start, 'f4'), ray.shape).copy()
        hit = model.scene.run(origins, ray, query='INTERSECT', output=True)
        self.model = model
        self.letter = letter
        self.ray = ray.reshape(*shape, 3)
        self.triangle = hit['primID'].reshape(shape)
        self.depth = np.where(self.triangle < 0, np.inf, hit['tfar'].reshape(shape))
        self.start = np.asarray(start)

    @property
    def points(self):
        return self.start+np.where(np.isfinite(self.depth), self.depth, 0)[..., None]*self.ray

    def shade(self):
        """A grey rendering with daylight from the south-west."""
        m = self.model
        seen = self.triangle >= 0
        tri = np.maximum(self.triangle, 0)
        normal = m.normal[tri]
        normal = normal*np.sign(-(normal*self.ray).sum(-1, keepdims=True)+1e-9)
        light = np.clip(normal@np.array([-.42, -.5, .76]), 0, 1)
        paint = np.array([PAINT.get(k, 205) for k in range(64)])[m.ink[tri] % 64]
        return np.where(seen, paint*(.5+.5*light+.12*np.minimum(normal[..., 2], 0)), 232).clip(0, 255).astype('u1')


@lru_cache(1)
def town(detail=1):
    """The baked town and campus, with streamed parts down to a detail level."""
    triangles, inks = [], []
    names = [public/'grounds.bin', public/'coast/base.bin']
    names += sorted(p for p in (public/'coast').glob('*_*_*.bin') if int(p.stem[-1]) <= detail)
    for path in names:
        points, ink, faces = decode(path)
        kind = ink[faces[:, 0]]
        # See eras.py. The first mark is off by default. South of y=-900 it is the
        # railway yard of 1880, which the photographs show.
        keep = (kind < 64) | (kind >= 128) | (points[faces[:, 0], 1] < -900)
        # Ships and trains stand in the walk only.
        at = points[faces[:, 0]]
        keep &= (kind < WALK) | (at[:, 0] >= -380) & (at[:, 1] >= -900) & (at[:, 1] <= 420)
        triangles.append(points[faces[keep]])
        inks.append(kind[keep] % 64)
    return Model(np.concatenate(triangles), np.concatenate(inks))


def register():
    return json.loads((DATA/'register.json').read_text())


def inside(points, part, margin=.7):
    """Whether points fall in a footprint [x, y, width, depth, angle]."""
    x, y, w, d, a = part
    c, s = np.cos(a), np.sin(a)
    dx, dy = points[..., 0]-x, points[..., 1]-y
    return (abs(c*dx+s*dy) < w/2+margin) & (abs(c*dy-s*dx) < d/2+margin)


def coverage(model=None, step=3):
    """Visible scan pixels and metres per pixel, by site and photograph."""
    model = model or town()
    sites = [s for s in register() if s.get('parts')]
    result = defaultdict(dict)
    for letter in photos:
        picture = model.view(letter, scale=1/step)
        solid = (picture.triangle >= 0) & (model.ink[np.maximum(picture.triangle, 0)] != WATER)
        solid &= model.ink[np.maximum(picture.triangle, 0)] != HILL
        points, depth = picture.points[solid], picture.depth[solid]
        focal = Camera(letter).focal
        for site in sites:
            mine = np.zeros(len(points), bool)
            for part in site['parts']:
                mine |= inside(points, part)
            if mine.sum() > 8:
                result[site['id']][letter] = (int(mine.sum())*step*step, float(np.median(depth[mine])/focal))
    return result


if __name__ == '__main__':
    seen = coverage()
    names = {s['id']: s for s in register()}
    wanted = sys.argv[1:] or sorted(seen, key=lambda k: -sum(n for n, _ in seen[k].values()))
    for key in wanted:
        views = sorted(seen[key].items(), key=lambda t: -t[1][0])
        print(key, names[key]['stage'], names[key]['name'])
        print('   ', ', '.join(f'{letter} ({dated(letter)}) {n} px at {100*m:.0f} cm' for letter, (n, m) in views[:9]))
