"""Front near Marion, S072. Fit the low gable, keeping Viewfinder 179 fixed.

Pixels measured on the native images, with the origin at top left. BA and
AV are checks on the shell. The earlier windows are not observations of
the dark round-headed feature in F.
"""
import math
import numpy as np
from scipy.optimize import least_squares
from fit_landmarks import Cage, sizes
from fit_school import photos

views = 'F AZ BA AV'
checks = 'BA AV'
peak = next(m['xyz'] for m in photos['F']['marks'] if m['i']==179)
over = .23
picks = {
    'AZ': {'NW rake':(484.0,410.1), 'SW rake':(524,409),
           'East ridge':(565.8,394.3), 'SE rake':(583.4,410.5),
           'Chimney':(536,382.5), 'Front sill':(504,437.5),
           'South sash 1':(538,421), 'South sash 2':(568,422)},
    'F': {'NW rake':(580.3,506.6), 'SW rake':(624,506.6),
          'Chimney':(620.3,481.6), 'Crown':(604.5,502.7),
          'Left jamb':(598.5,509.2), 'Right jamb':(611.2,509.2)},
    'BA': {'NW rake':(885,326.7), 'SW rake':(924,324.7),
           'Front sill':(905,347.6),'Chimney':(922.8,307.3),
           'South sash 1':(932,334.4)},
    'AV': {'NW rake':(440.4,846.7),'SW rake':(453.3,846.8)},
}

def landmarks(d):
    length,width,drop,height,stack,flue,first,last,offset,radius,crown=d
    x,y,z=peak
    floor=z-height
    pts={'West ridge':peak, 'East ridge':(x+length+2*over,y,z),
         'Front sill':(x+over,y,floor), 'Chimney':(x+stack,y,z+flue),
         'Crown':(x+over-.12,y+offset,z-crown)}
    for side,sign in [('N',1),('S',-1)]:
        for end,r in [('W',0),('E',length+2*over)]:
            pts[side+end+' rake']=(x+r,y+sign*(width/2+over),z-drop)
            pts[side+end+' sill']=(x+(over if end=='W' else length+over),y+sign*width/2,floor)
    for i,u in enumerate([first,last],1):
        pts[f'South sash {i}']=(x+u,y-width/2-.10,floor+1.48)
    for edge,sign in [('Left',1),('Right',-1)]:
        pts[edge+' jamb']=(x+over-.12,y+offset+sign*radius,z-crown-radius)
    return pts

def residual(d,k):
    q=photos[k]
    w,h=sizes[k]
    f=w/(2*math.tan(math.radians(q['fov']/2)))
    pts=landmarks(d)
    x,y,z=np.array(q['axes'])@(np.array([pts[key] for key in picks[k]])-q['cam']).T
    return [w/2,h/2]+f*np.stack([x,-y],axis=1)/z[:,None]-np.array(list(picks[k].values()))

def fit():
    # A weak prior keeps the hidden threshold and stack within the lot.
    prior=np.array([8.2,5.3,1.50,4.35,4.2,1.17,2.3,6.3,-.25,.77,1.08])
    sigma=[1.8,.55,.18,.23,.7,.28,.65,.65,.35,.13,.17]
    def error(d):
        return np.r_[residual(d,'F').ravel()/1.55,residual(d,'AZ').ravel()/2.,
                     (d-prior)/sigma]
    return np.round(least_squares(error,prior).x,4).tolist()

def cage(run,d):
    import pioneer_place as district
    x,y,z=peak
    length,width,drop,height=d[:4]
    anchor=x+over+length/2
    g=Cage(run,"Front Street · Denny site","dennyhome",
           (*district.local(anchor,y),z-height),-district.angle,(0,0,0),
           [length,width,height-drop,drop],"West ridge",views,checks)
    for key,(a,b,c) in landmarks(d).items():
        g.add(key,a-anchor,b-y,c-z+height)
    for level in ['sill','rake']:
        g.line(*(k+' '+level for k in ('NW','NE','SE','SW','NW')))
    for k in ['NW','NE','SE','SW']:
        g.line(k+' rake',k+' sill')
    g.line('NW rake','West ridge','SW rake')
    g.line('NE rake','East ridge','SE rake')
    g.line('West ridge','East ridge')
    g.line('Left jamb','Crown','Right jamb')
    g.line('South sash 1','South sash 2')
    for k,obs in picks.items():
        for name,xy in obs.items():
            g.pick(k,name,*xy)
    g.survey({179:'West ridge'},views)
    return g.spec

if __name__=='__main__':
    dims=fit()
    print('Dimensions (m)',dims)
    for k in views.split():
        errors=residual(dims,k)
        print(k,'check' if k in checks.split() else 'fit',len(errors),
              'points, native px RMS',round(np.mean(np.sum(errors**2,axis=1))**.5,2))
        print(errors.round(1).tolist())
