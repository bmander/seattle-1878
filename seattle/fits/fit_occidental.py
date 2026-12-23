"""S141. Joint fit to three original scans with fixed Viewfinder cameras.
All dimensions are metres in the frame of the flag peak. Local x runs
along the front towards Mill, y runs uphill along the long ridge.
"""
from math import sin, cos, radians, tan
import json
import numpy as np
from scipy.optimize import least_squares
from seattle.paths import PUBLIC
from seattle.builders import pioneer_place as district

# Coordinates in the original scan, not the viewer crop. Roof picks
# distinguish the edge of the bargeboard from the wall behind it.
TRAIN = ('J','P','L')
CHECK = ('AV','K','AG')
CONTROLS = {263:'Flag peak',284:'South peak',283:'Right rail'}
PICKS = {
    'J': {'Left eave':(2499,2235), 'Valley eave':(3751,2255), 'Corner':(4820,2276),
          'Back left':(1785,2368), 'Left rail':(2316,2600), 'James rail':(1990,2600),
          'Attic 1':(2996,2100), 'Attic 2':(3261,2109), 'Sign':(3112,2270),
          'Front 1':(2798,2475),'Front 2':(3114,2502),'Front 3':(3308,2478),
          'Front 4':(3881,2493),'Front 5':(4216,2498),'Front 6':(4578,2510),
          'West stack':(2660,1669)},
    'P': {'Left eave':(1149,379),'Valley eave':(1266,380),'Corner':(1381,385),
          'Far eave':(1530,395),'Back right':(1855,419),'Rear peak':(1793,316),
          'Attic 1':(1204,351),'Attic 2':(1229,351),'Sign':(1213,384),
          'Front 1':(1183,418),'Front 2':(1212,421),'Front 3':(1230,418),
          'Front 4':(1289,422),'Front 5':(1324,423),'Front 6':(1365,425),
          'Return 1':(1412,427),'Return 2':(1449,428),'Return 3':(1484,433),
          'South attic':(1454,369),'Mill rail':(1531,452)},
    'L': {'Corner':(900,287),'Return 1':(935,330),'Return 2':(962,331),
          'Return 3':(988,332),'South attic':(962,270),'Wing stack':(982,180)},
    'K': {'Front 5':(12,742),'Front 6':(66,744),'Corner':(104,709)},
    'AG': {'Far eave':(618,384),'Return 1':(593,398),'Return 2':(601,398),
           'Return 3':(608,398),'South attic':(601,379)},
    'AV': {'Left eave':(2072,900),'Valley eave':(2161,904),'Corner':(2254,908),
           'Far eave':(2293,909),'Attic 1':(2109,890),'Attic 2':(2127,891),
           'Front 1':(2094,920),'Front 2':(2117,924),'Front 3':(2132,922),
           'Front 4':(2176,925),'Front 6':(2234,927),'Return 1':(2258,927),
           'Return 2':(2268,927),'Return 3':(2278,927),'South attic':(2269,899),
           'Left rail':(2046,927),'Mill rail':(2303,944),'Sign':(2116,903)}
}

# Fixed construction allowances. The measured peaks are on the roof trim.
FRONT, VERGE, SIDE = .64, .44, .53
FLOOR = -49.77
def shape(p,controls):
    yaw,half,e,length,left,run,bay,pitch,spacing,upper,attic,small,cx,cy,cz,wx,wy,wz=p
    q=controls[263]
    r=district.angle+radians(yaw)
    axes=np.array([[cos(r),sin(r)],[-sin(r),cos(r)]])
    end,ridge=axes@(controls[284]-q)[:2]
    post,offset=axes@(controls[283]-q)[:2]
    z,h,rail=q[2],controls[284][2],controls[283][2]
    v=half*(z-h)/(z-e)
    door=FRONT-.18
    reach=2*ridge-FRONT
    points={
        'Flag peak':(0,0,z),'South peak':(end,ridge,h),'Right rail':(post,offset,rail),
        'Left eave':(-half,0,e),'Valley eave':(half,0,e),'Corner':(end,0,e),
        'Far eave':(end,2*ridge,e),'Valley':(v,ridge,h),
        'Rear peak':(0,length,z),'Back left':(-half,length,e),'Back right':(half,length,e),
        'Left rail':(left,offset,rail),'James rail':(left,run,rail),'Mill rail':(post,reach,rail),
        'Left post':(left,offset,FLOOR),'Right post':(post,offset,FLOOR),
        'Left sill':(VERGE-half,FRONT,FLOOR),'Right sill':(end-SIDE,FRONT,FLOOR),
        'Attic 1':(-1.02,door,attic),'Attic 2':(1.02,door,attic),
        'Sign':(0,FRONT-.28,e-.14),'South attic':(end-SIDE+.18,ridge,small),
        'West stack':(cx,cy,cz),'Wing stack':(wx,wy,wz)}
    for i,x in enumerate([-2.54,0,1.46,bay,bay+pitch,bay+2*pitch],1):
        points['Front '+str(i)]=(x,door,upper if i!=2 else rail-.85+1.32)
    for i in range(3):
        points['Return '+str(i+1)]=(end-SIDE+.18,ridge+(i-1)*spacing,upper)
    return points,axes

def fit(photos,report=False):
    photos={q['letter']:q for q in photos}
    controls={m['i']:np.array(m['xyz']) for q in photos.values() for m in q['marks']}
    sizes=json.loads((PUBLIC/'survey/thumb/sizes.json').read_text())
    frames={}
    for l in TRAIN+CHECK:
        q=photos[l]
        size=np.array(sizes[l])
        f=.5*size[0]/tan(radians(q['fov']/2))
        frames[l]=(np.array(q['axes']),np.array(q['cam']),f,size/2)
    def errors(p,l):
        pts,axes=shape(p,controls)
        rot,cam,f,center=frames[l]
        targets=PICKS[l]
        a=np.array([pts[k] for k in targets])
        a[:,:2]=controls[263][:2]+a[:,:2]@axes
        x,y,d=rot@(a-cam).T
        return center+np.array([x,-y]).T*f/d[:,None]-list(targets.values()),d/f
    # Soft priors regularise the partly hidden rails and stacks. The common
    # eave and perpendicular ridges are assumptions. Roof pitches follow
    # from the measured peaks and the common eave height.
    start=np.array([-53,4.8,-42.8,28,-6.5,10,5.8,2.8,1.75,-44.5,-41.7,-42.25,
                    -3,2.5,-38.5,11.35,3.6,-38.4])
    spread=np.array([5,.6,.5,7,1.2,3,.4,.23,.25,.4,.35,.3,.55,1,.55,.65,.6,.6])
    def residual(p):
        err=list((p-start)/spread*.12)
        for l in TRAIN:
            dif,scale=errors(p,l)
            # Work in metres at each feature, with extra weight for J's
            # resolved detail. A robust loss limits obscured corner picks.
            err.extend((dif*scale[:,None]*(1.8 if l=='J' else 1)).ravel())
        return err
    result=least_squares(residual,start,loss='soft_l1',f_scale=.20)
    if not result.success:raise ValueError(result.message)
    p=result.x
    if report:
        print('Bearing, roof half span, eave, ridge length:',np.round(p[:4],3))
        for l in TRAIN+CHECK:
            d,s=errors(p,l)
            print(l,'fit' if l in TRAIN else 'check',len(d),'picks',
                  round(np.sqrt(np.mean(np.sum(d*d,axis=1))),2),'px RMS,',
                  round(np.sqrt(np.mean(np.sum(d*d,axis=1)*s*s)),3),'m at depth')
    pts,axes=shape(p,controls)
    return dict(rotation=p[0],points=pts,axes=axes)

def footprint(peak,fit):
    pts,axes=fit['points'],fit['axes']
    half=pts['Valley eave'][0]-VERGE
    end,r,_=pts['South peak']
    back=pts['Rear peak'][1]-VERGE
    def wall(x,y,w,d):
        xy=peak[:2]+np.array([x,y])@axes
        return [round(float(a),5) for a in (*xy,w,d,district.angle+radians(fit['rotation']))]
    return [wall(0,(FRONT+back)/2,2*half,back-FRONT),
            wall((half+end-SIDE)/2,r,end-SIDE-half,2*(r-FRONT))]

if __name__=='__main__':
    photos=json.loads((PUBLIC/'survey/controls.json').read_text())['photos']
    data=fit(photos,True)
    for name,point in data['points'].items():print(name,np.round(point,2))
