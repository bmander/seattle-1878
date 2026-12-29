"""Read the walls of the houses round Pike Street off V, W, Z, AY and BB.

    python3 -m seattle.fits.fit_pike_valley wall S278 left W [out.png]
        the scan straightened onto one wall of a record of data/houses/, with a grid of metres:
        from the left end of the wall as one faces it, and up from the floor. Whatever stands
        proud of the wall is displaced. `roof` in place of a wall lays the grid on the ground
        plan at the height of the eave, `level=2.4` at another height.
    python3 -m seattle.fits.fit_pike_valley look W 0 560 2543 1438 S279 S278 … [out=out.png]
        the scan, and below it the last bake with these records as their files now have them

The numbers read here are in seattle/pike_valley.py, which draws them.
"""
from math import cos, pi, sin
import sys

import cv2
import numpy as np

from seattle import houses, picking
from seattle.cameras import Camera
from seattle.paths import BUILD


def frame(b, name):
    """Left end and direction of a wall, in the frame of the front."""
    if name.startswith('wing'):
        row = b.row['wings'][int(name.split()[1])-1]
        (l, a), (w, d) = row['at'], row['size']
        name = name.split()[-1]
    else:
        l, a, (w, d) = 0, 0, b.row['size']
    return dict(front=(l, a, 0, w), right=(l+w, a, 90, d), back=(l+w, a+d, 180, w), left=(l, a+d, -90, d))[name]


def wall(key, name, letter, out, scale=100, level=None):
    b = houses.house(key)
    x, y, turn = b.frame()
    floor = b.sizes['floor']
    if name == 'roof':
        w, d = b.row['size']
        z = floor+(b.sizes['wall'] if level is None else level)
        left, right, low, high = -2, w+2, -2, d+2
        p, q = np.meshgrid(left+np.arange(int((right-left)*scale))/scale, high-np.arange(int((high-low)*scale))/scale)
        spots = np.stack([x+p*cos(turn)-q*sin(turn), y+p*sin(turn)+q*cos(turn), np.full(p.shape, z)], -1)
    else:
        l, a, deg, w = frame(b, name)
        x, y = x+l*cos(turn)-a*sin(turn), y+l*sin(turn)+a*cos(turn)
        turn += deg*pi/180
        left, right, low, high = -1, w+1, -1, b.sizes['wall']+b.sizes['rise']+1
        p, q = np.meshgrid(left+np.arange(int((right-left)*scale))/scale, high-np.arange(int((high-low)*scale))/scale)
        spots = np.stack([x+p*cos(turn), y+p*sin(turn), floor+q], -1)
    at = Camera(letter).project(spots)
    flat = cv2.remap(picking.scan(letter), *(at.astype('f4').transpose(2, 0, 1)-.5), cv2.INTER_CUBIC)
    flat = cv2.cvtColor(flat, cv2.COLOR_GRAY2BGR)
    for i in np.arange(np.ceil(left*2)/2, right, .5):
        u = int((i-left)*scale)
        cv2.line(flat, (u, 0), (u, len(flat)), (0, 200, 255) if i % 1 == 0 else (120, 120, 60), 1)
        cv2.putText(flat, f'{i:g}', (u+2, 12), 0, .42, (0, 0, 255), 1)
    for i in np.arange(np.ceil(low*2)/2, high, .5):
        v = int((high-i)*scale)
        cv2.line(flat, (0, v), (flat.shape[1], v), (0, 200, 255) if i % 1 == 0 else (120, 120, 60), 1)
        cv2.putText(flat, f'{i:g}', (2, v-2), 0, .42, (0, 0, 255), 1)
    cv2.imwrite(str(out), flat)


# The paints of the palette as they look by day, for the picture of `look` only.
TONES = {1: .85, 2: .92, 3: .95, 4: .95, 5: .1, 12: .3, 13: .2, 15: .33, 16: .36, 17: .4, 18: .4, 19: .52, 20: .62, 21: .36, 22: .36, 23: .42, 24: .7, 46: .16, 47: .3}


def look(letter, box, keys, out, wide=1400, sun=(-.72, .32, .62)):
    from seattle.building import Sketch, preview
    shades = []

    class Shaded(Sketch):
        def face(self, m, *points, ao=26, uv=False):
            n = len(self.triangles)
            super().face(m, *points, ao=ao, uv=uv)
            shades.extend([ao]*(len(self.triangles)-n))
    import seattle.building as building
    kept, building.Sketch = building.Sketch, Shaded
    model = preview([houses.house(k) for k in keys])
    building.Sketch = kept
    l, t, r, b = box
    s = wide/(r-l)
    picture = model.view(letter, (l, t, r, b), s)
    ids = picture.triangle
    ink = np.asarray(model.ink)
    ao = np.full(len(ink), 26.)
    ao[len(ink)-len(shades):] = shades
    tone = np.array([TONES.get(int(k) % 64, .45) for k in ink])*(.34+.66*ao/31)
    n = np.cross(model.triangles[:, 1]-model.triangles[:, 0], model.triangles[:, 2]-model.triangles[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    sun = np.array(sun)/np.linalg.norm(sun)
    i = np.maximum(ids, 0)
    n = n[i]*np.sign(-(n[i]*picture.ray).sum(-1, keepdims=True)+1e-9)
    light = np.clip(n@sun, 0, 1)
    spots = (picture.points+n*.03).reshape(-1, 3).astype('f4')
    hidden = model.scene.run(spots, np.broadcast_to(sun, spots.shape).astype('f4').copy()).reshape(ids.shape) >= 0
    shade = np.where(ids < 0, .8, tone[i]*(.45+.65*light*~hidden))
    shade = cv2.cvtColor((255*np.clip(shade, 0, 1)).astype('uint8'), cv2.COLOR_GRAY2BGR)
    scan = cv2.resize(picking.scan(letter)[t:b, l:r], shade.shape[1::-1], interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    cv2.imwrite(str(out), np.vstack([cv2.cvtColor(scan, cv2.COLOR_GRAY2BGR), shade]))


if __name__ == '__main__':
    what, *rest = sys.argv[1:]
    (BUILD/'compare').mkdir(parents=True, exist_ok=True)
    named = [k for k in rest if k.endswith('.png')]
    out = named[0].split('=')[-1] if named else BUILD/'compare/pike.png'
    rest = [k for k in rest if k not in named]
    if what == 'wall':
        level = next((float(k[6:]) for k in rest if k.startswith('level=')), None)
        rest = [k for k in rest if '=' not in k]
        wall(rest[0], ' '.join(rest[1:-1]), rest[-1], out, level=level)
    else:
        look(rest[0], [int(k) for k in rest[1:5]], rest[5:], out)
    print(out)
