"""Photographic dimensions of the first public school, in ridge coordinates.

Use the unmodified Viewfinder poses for all projections. Measurements are
hand picks on magnified image excerpts. A shared window grid is fit to the
long walls, with independent spacing on the gables.
"""
from pathlib import Path
import json, math
import numpy as np
from scipy.optimize import least_squares

ROOT=Path(__file__).resolve().parent
photos={q['letter']:q for q in json.loads((ROOT/'public/survey/controls.json').read_text())['photos']}
cp={m['i']:np.array(m['xyz']) for m in photos['AB']['marks']}
origin=cp[308]
length=np.linalg.norm(cp[309]-origin)
east=(cp[309]-origin)/length
basis=np.array([east,[-east[1],east[0],0],[0,0,1]])
bell=basis@(cp[338]-origin)
# Original scan width, left, top, horizontal and vertical crop magnification.
scans={'AB':(2428,504,398,2,2),'AD':(8479,1874,1510,1.5,1.5),
       'V':(2568,1583,265,3,3),'F':(1600,601,242,456/127,410/114),
       'N':(1920,1050,576,456/110,410/99)}
# Clockwise around the site. Each long wall is indexed from its west end.
# Labels T and B indicate the top and bottom row of sashes respectively.
picks={
 'AB':{'NT':[(790,498),(666,503),(541,509),(410,516)],
       'NB':[(790,659),(666,665),(540,674),(410,683)],
       'ET':[(171,498),(240,508)],'EB':[(170,648),(242,667)],
       'eave':[(924,433),(283,462)],'sill':[(896,756),(301,779)]},
 'AD':{'ST':[(445,405),(543,409),(644,412),(741,419)],
       'SB':[(445,540),(542,546),(640,552),(737,557)],
       'WT':[(197,410),(268,405),(338,400)],
       'eave':[(355,348),(844,368)],'sill':[(360,623),(817,644)]},
 'V':{'NT':[(331,233),(264,234),(195,234),(132,232)],
      'NB':[(330,323),(265,323),(195,322),(134,321)]},
 'F':{'WT':[(117,205),(165,207),(220,204)],'ST':[(261,202),(288,205),(316,205),(346,208)]},
 'N':{'ST':[(202,199),(249,201),(295,200),(340,202)],
      'SB':[(202,265),(249,266),(295,264),(342,263)]}
}
def project(key,points):
    q=photos[key]
    x,y,z=np.array(q['axes'])@(np.asarray(points)@basis+origin-q['cam']).T
    return .5+np.stack((x,-q['aspect']*y),axis=-1)/(2*z[...,None]*math.tan(math.radians(q['fov']/2)))
def pixels(k,points):
    w,x,y,s,t=scans[k]
    return (project(k,points)*[w,w/photos[k]['aspect']]-[x,y])*[s,t]
def roof_bias(k):
    # In distant views the whole roof can be displaced by a few scan pixels.
    # Use offsets relative to the two measured peaks for the fit only.
    w,x,y,s,t=scans[k]
    q=photos[k]
    return np.mean([np.subtract(m['obs'],m['fit']) for m in q['marks'] if m['i'] in (308,309)],axis=0)*[w*s,w*t/q['aspect']]
def locations(k,label,params):
    half,drop,sill,first,spacing,upper,lower,end,west,east=params
    side=1 if k in ('AB','V') else -1
    if label=='eave':return [(u,side*(half+.31),-drop) for u in (0,length)]
    if label=='sill':return [(u,side*half,-sill) for u in (end,length-end)]
    z=-upper if label[1]=='T' else -lower
    if label[0]=='W':return [(end-.064,y,z) for y in [west,0,-west]]
    if label[0]=='E':return [(length-end+.064,y,z) for y in [-east,east]]
    return [(first+i*spacing,side*(half+.064),z) for i in range(4)]
def fit():
    biases={k:roof_bias(k) for k in picks}
    weights={'AB':3.7,'AD':7.,'V':6,'F':6,'N':6}
    def residuals(p):
        parts=[]
        for k,sets in picks.items():
            for label,obs in sets.items():
                diff=pixels(k,locations(k,label,p))+biases[k]-obs
                parts.extend(diff.ravel()/weights[k]/(2 if label in ('sill','eave') else 1))
        return parts
    return least_squares(residuals,[4.9,3.7,11,3,3,5.1,8.7,.4,3.4,1.8],loss='soft_l1').x

if __name__=='__main__':
    p=fit()
    print('Ridge length',length,'bell',bell)
    print('Half width, roof drop, base drop, first bay, spacing, upper and lower drops, end offset, west spacing, east half spacing')
    print(p.round(3))
    for k,sets in picks.items():
        err=np.concatenate([pixels(k,locations(k,l,p))-obs for l,obs in sets.items() if l not in ('sill','eave')])
        rms=lambda d:np.mean(np.sum(d*d,axis=1))**.5
        print(k,len(err),'window centres at 900 px width. Raw RMS %.2f, roof-relative RMS %.2f'%tuple(rms(d)*900/(scans[k][0]*scans[k][3]) for d in [err,err+roof_bias(k)]))
        print('Raw projected crop centres', {l:pixels(k,locations(k,l,p)).round(1).tolist() for l in sets})
