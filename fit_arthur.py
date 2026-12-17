"""Arthur and Mary Denny house, Front Street. Survey axes in metres.

The two Sanborn sheets put the main walls parallel to Front and Union.
Hold 313, use the original image picks for 312, and fit the length along
the block. Do not rotate the whole dwelling toward the triangulated 312.
"""
import math
import numpy as np
from scipy.optimize import least_squares
from fit_school import photos
from fit_landmarks import sizes, Cage

def control(n):
    return np.array(next(m['xyz'] for m in photos['W']['marks'] if m['i']==n))

west=control(313)
views='AR W Z G AY'
checks='Z G AY'
# Native image pixels, including the crown of the stack facing Elliott Bay.
picks={
    'AR':{'NW eave':(1319,759),'NE eave':(1129,761),'North sash':(1192,812),
          'Main stack':(1220,669),'West foot':(1308,845),
          'Kitchen eave':(960,792),'Kitchen stack':(1030,744),
          'Kitchen sash 1':(1093,811),'Kitchen sash 2':(1014,814)},
    'W':{'NW eave':(1064,656),'NE eave':(905,659),'North sash':(960,704),
         'Main stack':(978,568),'Kitchen eave':(760,688),
         'Kitchen stack':(805,647),'Kitchen sash 1':(892,706),'Kitchen sash 2':(812,711)}
}
for k in views.split():
    for m in photos[k]['marks']:
        if m['i'] in (312,313):
            picks.setdefault(k,{})['West peak' if m['i']==313 else 'East peak']=np.array(m['obs'])*sizes[k]

def features(d):
    L,w,r,h,stack,flue,sash,tail,low,stack2,left,right,stackTop=d
    side=w/2
    p={'West peak':(0,0,0),'East peak':(L,0,0),'Main stack':(stack,0,flue),
       'North sash':(sash,side+.06,1.69-h),'West foot':(.32,side,-h),
       'Kitchen eave':(tail,side-.12,-low),
       'Kitchen stack':(stack2,.45,-stackTop),
       'Kitchen sash 1':(left,side-.29,1.48-h),
       'Kitchen sash 2':(right,side-.29,1.48-h)}
    for end,a in [('W',0),('E',L)]:
        for label,b in [('N',1),('S',-1)]:
            p[label+end+' eave']=(a,b*(side+.31),-r)
    return p

def project(k,xyz):
    q=photos[k]
    x,y,z=np.array(q['axes'])@(np.array(xyz)+west-q['cam']).T
    w,h=sizes[k]
    return [w/2,h/2]+np.stack([x,-y],axis=1)*w/(2*math.tan(math.radians(q['fov']/2))*z[:,None])

def errors(k,d):
    p=features(d)
    return project(k,[p[n] for n in picks[k]])-np.array(list(picks[k].values()))

def fit():
    # 1884/88 plan estimates, with loose priors for the hidden heights.
    seed=np.array([9.4,5.30,3.55,7.91,4.95,1.05,6.16,18.93,4.82,15.8,11.4,15.8,3.15])
    sigma=[.5,.65,.28,.31,.6,.34,.56,1.1,.46,1.25,1.15,1.08,.38]
    def residual(d):
        return np.r_[errors('AR',d).ravel()/4.3,errors('W',d).ravel()/4.3,(d-seed)/sigma]
    return least_squares(residual,seed,loss='soft_l1').x.round(4).tolist()

def cage(run,d):
    import pioneer_place as district
    L,w,r,h=d[:4]
    c=Cage(run,'A. A. Denny · Front near Union','arthur',
           (*district.local(*west[:2]),west[2]),-district.angle,
           (L/2,0,-h),[L,w,h-r,r],'West peak',views,checks)
    for k,p in features(d).items():c.add(k,*p)
    c.line('NW eave','West peak','SW eave','SE eave','East peak','NE eave','NW eave')
    c.line('West peak','East peak')
    c.line('NW eave','West foot')
    c.line('Kitchen sash 1','Kitchen sash 2')
    for k,marks in picks.items():
        for name,p in marks.items():c.pick(k,name,*p)
    return c.spec

if __name__=='__main__':
    d=fit()
    print(d, 'East peak shift (m)',west+[d[0],0,0]-control(312))
    for k in views.split():
        e=errors(k,d)
        print(k,len(e),np.mean((e*e).sum(axis=1))**.5,e.round(1).tolist())
