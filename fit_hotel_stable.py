"""S143. Fit roof vectors relative to the photographed peak in each scan.
Compare the original model and check the fit on P, where the far end
disappears behind another roof. All coordinates are original scan pixels.
"""
from math import radians, cos, sin, tan
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from pioneer_place import angle

# West peak, north and south west eaves, east peak and far south eave.
# The obscured left edge of J and the interrupted ridge in P are excluded.
PICKS={
    'AG':[(812,345),(774,385),(851,389),(856,347),(893,388)],
    'AV':[(2559,860),None,(2612,917),(2628,860),(2682,914)],
    'J':[(5133,1930),None,(5554,2438),None,None],
    'K':[(93,673),None,(150,746),None,None],
    'P':[(2177,308),None,(2239,405),None,None],
}
FIT=('AG','AV','J','K')

def check():
    survey=Path('public/survey')
    photos={q['letter']:q for q in json.loads((survey/'controls.json').read_text())['photos']}
    sizes=json.loads((survey/'thumb/sizes.json').read_text())
    p=np.array(next(m['xyz'] for m in photos['AG']['marks'] if m['i']==276))
    def error(params,views):
        yaw,width,length,drop=params
        a=angle+radians(yaw)
        along=length*np.array([cos(a),sin(a),0])
        side=width/2*np.array([sin(a),-cos(a),0])
        eave=p-[0,0,drop]
        vertices=[p,eave-side,eave+side,p+along,eave+side+along]
        residual=[]
        for k in views:
            q=photos[k]
            x,y,d=np.array(q['axes'])@(np.array(vertices)-q["cam"]).T
            f=sizes[k][0]/(2*tan(radians(q['fov']/2)))
            pixels=np.array([x,-y]).T*f/d[:,None]
            for i,pick in enumerate(PICKS[k]):
                if i and pick:
                    diff=pixels[i]-pixels[0]-pick+np.array(PICKS[k][0])
                    residual.extend(diff*d[0]/f)
        return np.array(residual)
    # The Sanborn livery measures about 13 m along its long side. Without
    # this constraint the oblique views trade a longer ridge for extra yaw.
    def objective(x):
        return error((x[0],x[1],13.5,x[2]),FIT)
    a,w,h=least_squares(objective,[28,9,4]).x
    print('With a 13.5 m ridge: yaw, roof width, drop',np.round([a,w,h],3))
    from hotel_stable import YAW, SPAN, LENGTH, DROP
    for k in PICKS:
        def rms(params):
            return np.sqrt(np.mean(np.sum(error(params,[k]).reshape(-1,2)**2,axis=1)))
        old=rms((0,9.74,13.23,3.22))
        new=rms((YAW,SPAN,LENGTH,DROP))
        print(k,'fit' if k in FIT else 'check',round(old,2),'->',round(new,2),'m on image plane at peak')
        assert new<old
    assert abs(YAW-a)<1 and abs(SPAN-w)<.25 and abs(DROP-h)<.15

if __name__=='__main__':
    check()
