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
    u,v=local(*mark('L')['xyz'][:2])
    z=mark('L')['xyz'][2]
    def pixel(k,du,dv,dz):
        q=cameras[k]
        a,b,d=np.array(q['axes'])@(np.r_[world(u+du,v+dv),z+dz]-q['cam'])
        f=sizes[k][0]/2/tan(radians(q['fov']/2))
        return np.array(sizes[k])/2+f*np.array([a,-b])/d
    # Invert L on a vertical plane parallel to Mill through the outer rail.
    def rail(x,y):
        q=cameras['L']
        w,h=sizes['L']
        focal=.5*w/tan(radians(q['fov']/2))
        ray=np.array(q['axes']).T@[x-w/2,h/2-y,focal]
        eye=np.r_[local(*q['cam'][:2]),q['cam'][2]]
        c,s=np.cos(angle),np.sin(angle)
        direction=np.array([c*ray[0]+s*ray[1],c*ray[1]-s*ray[0],ray[2]])
        return (eye+direction*(v-eye[1])/direction[1]-[u,v,z])[[0,2]]
    for k in ['L','K']:
        print(k,'observed',np.round(np.array(mark(k)['obs'])*sizes[k],2),
              'projected',pixel(k,0,0,0).round(2))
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
        ('K',0,-1.97,0,406,765),('K',0,-1.97,deck,407,776)]:
        fit=pixel(k,dx,dy,dz)
        print(k,(x,y),'->',fit.round(1),'error %.2f px'%np.linalg.norm(fit-[x,y]))
    assert pixel("L",pitch,0,0)[0]<30 and pixel("L",-pitch,0,0)[0]>100

if __name__=='__main__':
    check()
