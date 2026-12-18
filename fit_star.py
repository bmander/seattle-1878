"""Check four move hypotheses, holding point 112 out of each camera refit.

The other landmark coordinates still come from the shared Viewfinder solve.
This is a sensitivity check, not three new independent camera calibrations.
"""
from itertools import product
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation


def bearing(q, controls, horizontal, height):
    # Snapshot rows are control number, model XYZ, normalized u and v (up).
    samples = np.array(controls)
    assert 112 not in samples[:,0]
    f = .5 / math.tan(math.radians(q['fov']) / 2)
    focal = np.array([f, f*q['aspect']])
    def pose(a):
        return np.array(q['cam'])+a[3:6], Rotation.from_rotvec(a[:3]).as_matrix()@q['axes'], focal*math.exp(a[6])
    def errors(a):
        x,r,lens = pose(a)
        rays = (samples[:,1:4]-x)@r.T
        pixels = (.5+lens*rays[:,:2]/rays[:,2:]-samples[:,4:])*[900,900/q['aspect']]
        return pixels.ravel()
    solution = least_squares(errors,np.zeros(7),loss='soft_l1',f_scale=2)
    assert solution.success
    x,r,lens = pose(solution.x)
    # Intersect the vertical image column with the chosen ridge level.
    n = r[0] - (horizontal-.5)/lens[0]*r[2]
    n /= np.linalg.norm(n[:2])
    return n[:2], (x-[0,0,height])@n


def scenarios(photos, src, later, early):
    anchors = json.loads((src/'other.json').read_text())
    judkins = json.loads((src/'judkins.json').read_text())
    judkins.update(aspect=2462/1288,j=3)
    def line(q):
        u = q['obs'][0] if q is judkins else next(m['obs'][0] for m in q['marks'] if m['i']==112)
        return bearing(q,anchors[str(q['j'])],u,later[2])
    normals,offsets = map(np.array,zip(*(line(q) for q in [photos['B'],photos['AC'],judkins])))
    rows = []
    for b,a in product([False,True],repeat=2):
        # Same reference level in all four fits to isolate the move in plan.
        rhs = offsets - np.array([b,a,False])*(normals@(np.array(early[:2])-later[:2]))
        xy = np.linalg.lstsq(normals,rhs,rcond=None)[0]
        rms = np.sqrt(np.mean((normals@xy-rhs)**2))
        rows.append(('Before' if b else 'After','Before' if a else 'After',*xy,rms))
    return rows
