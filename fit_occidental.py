"""Reconstruct the diagonal front of the wooden Occidental from the three
published camera frames. The hand picks below are independent of the
Viewfinder observations. Coordinates start at the upper left of each photo.
"""
from math import cos, sin, tan, radians
import numpy as np
from scipy.optimize import least_squares
import pioneer_place as district

# Left and right eaves of the flag gable, outside corner between wings,
# and far end of the south gable. An absent corner is hidden or out of frame.
PICKS = {
    'J': [(0.431172,0.532258), (0.617512,0.532258), (0.811616,0.535296), None],
    'P': [(0.408226,0.221987), (0.446428,0.223400), (0.490211,0.224813), (0.533135,0.228345)],
    'L': [None, None, (0.914500,0.401962), None],
}

def fit(photos):
    controls = {m['i']: np.array(m['xyz']) for q in photos for m in q['marks']}
    peak, south, rail = (controls[i] for i in [263,284,283])
    def outline(params):
        rotation, half, z = params
        a = district.angle + radians(rotation)
        along, inward = np.array([[cos(a),sin(a)],[-sin(a),cos(a)]])
        end, ridge = (v @ (south-peak)[:2] for v in (along,inward))
        post, offset = (v @ (rail-peak)[:2] for v in (along,inward))
        corners = [np.r_[peak[:2]+x*along+y*inward,z] for x,y in
                   [(-half,0),(half,0),(end,0),(end,2*ridge)]]
        return corners, (end,ridge,post,offset)

    def residual(params, pixels=False):
        corners, _ = outline(params)
        error = []
        for q in photos:
            if q['letter'] not in PICKS:
                continue
            f = .5/tan(radians(q['fov']/2))
            for xyz, uv in zip(corners, PICKS[q['letter']]):
                if uv is None:
                    continue
                x,y,z = np.array(q['axes']) @ (xyz-q['cam'])
                delta = np.array([x,-y])*f/z - (np.array(uv)-.5)/[1,q['aspect']]
                # Equalize the approximate object-space weight across distances.
                error.extend(delta * (900 if pixels else z/f))
        return np.array(error)

    result = least_squares(residual, [-50,4.5,-43], bounds=([-80,3,-45],[-25,6,-41]))
    if not result.success:
        raise ValueError(result.message)
    rotation, half, eave = result.x
    end,ridge,post,offset = outline(result.x)[1]
    rms = np.sqrt(np.sum(residual(result.x,True)**2)*2/len(result.fun))
    return dict(rotation=rotation,half=half,eave=eave,end=end,ridge=ridge,
                post=post,offset=offset,rms=rms)

if __name__ == '__main__':
    import json
    from pathlib import Path
    photos = json.loads(Path('public/survey/controls.json').read_text())['photos']
    print(json.dumps(fit(photos),indent=2))
