"""Check the two additional Viewfinder camera poses against the exported observations.

Local coordinates and residuals use the same conventions as verify.py.
The refinement leaves all 3D controls fixed, so it is a sensitivity check,
not independent survey evidence. It does not change the cameras in the walk.
"""
import json
from math import cos, sin, radians, tan
import numpy as np
from scipy.optimize import least_squares
from seattle.paths import PUBLIC


def refit(photo):
    marks = photo['marks']
    pts = np.array([p['xyz'] for p in marks])
    observed = np.array([p['obs'] for p in marks])
    size = np.array([900, 900 / photo['aspect']])
    initial = np.array([*photo['cam'], photo['az'], photo['tilt'], photo['roll'], radians(photo['fov'])])

    def residuals(params):
        az, tilt, roll, fov = params[3:]
        az -= radians(32.5)
        right = np.array([cos(az), sin(az), 0])
        look = np.array([-sin(az)*cos(tilt), cos(az)*cos(tilt), sin(tilt)])
        up = np.cross(right, look)
        axes = np.array([right*cos(roll)+up*sin(roll), up*cos(roll)-right*sin(roll), look])
        x, y, z = axes @ (pts - params[:3]).T
        pixels = size / 2 + np.stack((x / z, -y / z), axis=1) * (450 / tan(fov / 2))
        return (pixels - observed * size).ravel()

    def rms(errors):
        return np.linalg.norm(errors) / len(marks)**0.5

    published = rms(residuals(initial))
    assert abs(published - photo['rms']) < .001
    result = least_squares(residuals, initial, loss='soft_l1', f_scale=1.8, x_scale='jac')
    assert result.success
    print(photo['letter'], len(marks), 'points, published RMS %.3f px, refit RMS %.3f px, station shift %.3f m' %
          (published, rms(result.fun), np.linalg.norm(initial[:3] - result.x[:3])))


if __name__ == '__main__':
    photos = json.loads((PUBLIC/'survey/controls.json').read_text())['photos']
    for photo in photos:
        if photo['letter'] in ('AB', 'AC'):
            refit(photo)
