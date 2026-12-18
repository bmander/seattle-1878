"""Check both readings of the gallery at point 182 without moving the cameras.
Use the original 1,000 and 1,200 pixel scan widths, not screen pixels.
"""
import json
from pathlib import Path
from math import asinh, tan, pi, radians
import numpy as np
import harness
from pioneer_place import local, world, angle

def check():
    src=Path("public/survey")
    cameras={p['letter']:p for p in json.loads((src/'controls.json').read_text())['photos']}
    sizes=json.loads((src/'thumb/sizes.json').read_text())
    def mark(k):
        return next(m for m in cameras[k]['marks'] if m['i']==182)
    u,v,z=harness.corner(mark('L')['xyz'])
    def observed(k):
        return np.array(mark(k)['obs'])*sizes[k]
    def focal(k):
        return sizes[k][0]/2/tan(radians(cameras[k]['fov']/2))
    def pixel(k,du,dv,dz):
        q=cameras[k]
        a,b,d=np.array(q['axes'])@(np.r_[world(u+du,v+dv),z+dz]-q['cam'])
        f=focal(k)
        return np.array(sizes[k])/2+f*np.array([a,-b])/d
    # Intersect the L sightline with the plane through the measured
    # column in K. Its unused row in K measures the vertical conflict.
    def ray_l(x,y):
        q=cameras['L']
        w,h=sizes['L']
        return np.array(q['axes']).T@[x-w/2,h/2-y,focal('L')]
    origin=np.array(cameras['L']['cam'])
    direction=ray_l(*observed('L'))
    right,_,forward=np.array(cameras['K']['axes'])
    normal=right-forward*(observed('K')[0]-sizes['K'][0]/2)/focal('K')
    joint=origin+direction*(normal@(cameras['K']['cam']-origin))/(normal@direction)
    delta=np.r_[local(*joint[:2]),joint[2]]-[u,v,z]
    print('Exact L and K column, offset from 182 (m)',(delta+harness.RAIL_OFFSET).round(3))
    print('Unconstrained K row error (px)',round(pixel('K',*delta)[1]-observed('K')[1],2))
    assert np.linalg.norm(delta)<.08
    def rail(x,y):
        ray=ray_l(x,y)
        eye=np.r_[local(*origin[:2]),origin[2]]
        c,s=np.cos(angle),np.sin(angle)
        d=np.array([c*ray[0]+s*ray[1],c*ray[1]-s*ray[0],ray[2]])
        return (eye+d*(v-eye[1])/d[1]-[u,v,z])[[0,2]]
    for k in ['L','K']:
        print(k,'observed',observed(k).round(2),'survey',pixel(k,*-np.array(harness.RAIL_OFFSET)).round(2),
              'joint',pixel(k,0,0,0).round(2))
    pitch=harness.WIDTH/harness.BAYS
    print("Second upright (26,252), along street and up in metres:",rail(26,252).round(3))
    for du in [-pitch,pitch]:
        print(f"{du:+.2f} m along Mill gives",pixel('L',du,0,0).round(1))
    # Map coordinates at zoom 19, relative to the upper left of tile
    # 83984/183113. The map may have been used to place the point itself.
    north=47.60791294304874+(np.sin(-angle)*world(u,v)[0]+np.cos(angle)*world(u,v)[1])/111182
    east=-122.33430300313955+(np.cos(angle)*world(u,v)[0]+np.sin(angle)*world(u,v)[1])/75191
    tile=512*(np.array([1+east/180,1-asinh(tan(radians(north)))/pi])*2**18-[83984,183113])
    print('1884 tile position',tile.round(1),'vs projection x 545–600, y 383–412')
    # Separate from the Viewfinder observations. The fascia and feet
    # informed the dimensions, so these residuals measure agreement only.
    deck=-harness.DECK_DROP
    for k,dx,dy,dz,x,y in [
        ('L',pitch,0,0,26,252),('L',0,0,deck,71,325),
        ('L',0,0,deck-harness.FASCIA,72,343),
        ('L',0,-harness.POST_INSET,harness.walk_z(u,u)-z,65,702),
        ('L',pitch,-harness.POST_INSET,harness.walk_z(u+pitch,u)-z,22,720),
        ('K',0,-harness.RETURN,0,406,765),('K',0,-harness.RETURN,deck,407,776),
        ('K',0,-harness.REACH+.12,harness.TOP-z,409,711)]:
        fit=pixel(k,dx,dy,dz)
        print(k,(x,y),'->',fit.round(1),'error %.2f px'%np.linalg.norm(fit-[x,y]))
    assert pixel("L",pitch,0,0)[0]<30 and pixel("L",-pitch,0,0)[0]>100

if __name__=='__main__':
    check()
