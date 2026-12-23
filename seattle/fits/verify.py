"""Re-project controls, check station frames, and re-fit roof widths and rises."""
import json
import numpy as np
from math import radians,cos,sin,tan
from scipy.optimize import least_squares
from seattle.paths import PUBLIC
photos=json.loads((PUBLIC/'survey/controls.json').read_text())['photos']
c,s=cos(radians(32.5)),sin(radians(32.5))
grid=np.array([[c,s,0],[-s,c,0],[0,0,1]])
for q in photos:
    az,t,r=q['az'],q['tilt'],q['roll']
    center=grid@np.array([(q['lng']+122.33430300313955)*75191,(q['lat']-47.60791294304874)*111182,q['alt']-55])
    forward=grid@[-sin(az)*cos(t),cos(az)*cos(t),sin(t)]
    right=grid@[cos(az),sin(az),0]
    up=np.cross(right,forward)
    axes=np.array([right*cos(r)+up*sin(r),up*cos(r)-right*sin(r),forward])
    np.testing.assert_allclose(axes,q['axes'],atol=1e-9)
    np.testing.assert_allclose(center,q['cam'],atol=1e-9)
    size=np.array([900,900/q['aspect']])
    def pixel(p):
        x,y,z=axes@(np.array(p)-center)
        assert z>0
        return size/2+np.array([x,-y])*450/(z*tan(radians(q['fov']/2)))
    errs=[]
    for m in q['marks']:
        p=pixel(m['xyz'])
        np.testing.assert_allclose(p,size*m['fit'],atol=1e-7)
        errs.append(np.linalg.norm(p-size*m['obs']))
    print(q['title'],len(errs),'pairs at 900 pixels wide. Median, RMS and maximum pixel error',np.round([np.median(errs),np.mean(np.square(errs))**.5,max(errs)],2))
    pairs={9:(330,329),56:(120,119),20:(195,174),60:(103,321),24:(279,280)}
    if q['j'] not in pairs:continue
    A,B=[np.array(next(m['xyz'] for m in q['marks'] if m['i']==i)) for i in pairs[q['j']]]
    v=A-B
    length=np.linalg.norm(v)
    print('Selected control separation in metres',round(length,3))
    if q.get('fit'):
        data=q['fit']
        normal=np.array([-v[1],v[0],0])/length*(1 if q['j']==9 else -1)
        def residual(w):
            a,b=w
            drop=[0,0,b]
            return (np.array([pixel(P-drop+normal*a*side) for P,side in [(A,-1),(A,1),(B,1)]])-data['eaves900']).flatten()
        fit=least_squares(residual,[4,3])
        dims=[length,fit.x[0]*2,fit.x[1]]
        np.testing.assert_allclose(dims,[data[k] for k in ['ridgeLength','width','rise']],atol=1e-5)
        print('Single-view baseline. Roof length, width and rise in metres',np.round(dims,2),'eave RMS pixels',round(float(np.linalg.norm(fit.fun)/np.sqrt(3)),2))
