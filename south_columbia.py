"""Block 31, east of Second. Local scan measurements, independent of the bundle.
Run directly to compare the west ridge ends with the other photographs.
"""
from pathlib import Path
import json
from math import radians, tan
import numpy as np
from middle_distance import tree

survey = Path("public/survey")
cameras = {q["letter"]:q for q in json.loads((survey/"controls.json").read_text())["photos"]}
sizes = json.loads((survey/"thumb/sizes.json").read_text())
# x, y in the full scan, width to display, purpose. S determines the bearing.
# Only the second fit ray sets depth. The other readings are held out.
picks = {
 497: {"S":[1568,425,454,"West gable"], "T":[619,469,246,"Depth"],
       "AL":[703,505,178,"Check"], "AM":[1001,469,192,"Possible earlier roof"],
       "AD":[2369,1187,620,"Possible earlier roof"]},
 498: {"S":[1846,455,323,"West gable"], "AD":[2804,1251,575,"Tentative depth"]},
 499: {"S":[1556,403,325,"Lower peak"], "T":[696,452,235,"Tentative depth"],
       "AL":[824,490,184,"Possible match"]}
}
def camera(k):
    q=cameras[k]
    w,h=sizes[k]
    return np.array(q['cam']),np.array(q['axes']),np.array([w,h])/2,w/(2*tan(radians(q['fov']/2)))

def ray(k,reading):
    c,m,centre,f=camera(k)
    u,v=(reading[:2]-centre)/f
    d=np.array([u,-v,1]) @ m
    return c,d/np.linalg.norm(d)

# Keep solver inputs independent of the captions used in the gallery.
depth_view={497:"T",498:"AD",499:"T"}

def fit(n,dx=0):
    obs=picks[n]
    k=depth_view[n]
    a,b=ray('S',obs['S'])
    x,y=obs[k][:2]
    c,d=ray(k,[x+dx,y])
    s,t=np.linalg.lstsq(np.stack([b,-d],axis=1),c-a,rcond=None)[0]
    assert s>0 and t>0
    p=a+s*b
    return p,np.linalg.norm(p-c-t*d)

peaks={n:fit(n)[0] for n in picks}
# Body length, gable width, drop from ridge, paint. The lengths, wings and
# returns are scaled from Sanborn 1884 block 31 and remain provisional.
houses={
 497:(9.32,6.52,3.48,2,"First Methodist parsonage",
      "The Seattle Public Library caption identifies the corner house as the parsonage built in 1875. Two narrow upstairs windows sit above the veranda in Peterson S. Across the bay, T separates the roof from the Methodist church. The white triangle in AL supports the position. AM and AD may show it before 1878. The 1884 plan shows a dwelling with a porch on two sides and a rear wing. Peiser’s 1886 parade view catches the stairs, brackets and fence at its right edge. The 1879 directory places the clergyman Isaac Dillon at this corner. The exact stair, trim date and May 1878 occupancy are uncertain."),
 498:(8.56,5.72,2.85,1,"Atwood house · probable site",
      "A library caption calls the house beyond the church the Atwood house. This is the lower gable to the right of the church in Peterson S. The identification is tentative. A tree interrupts the pair of windows. The gable above a porch in AD is a possible earlier view. Its sightline misses the one from S by about a metre. The first dwelling south of the church in the 1884 plan supports the lot choice. Its exact setback, rear addition and presence in May 1878 remain uncertain."),
 499:(5.32,5.42,2.35,24,"Uphill house on Columbia",
      "A low pale gable peeks over the dark verge of the corner house in S. The small triangle left of the steeple in T suggests a location midway up the block. AL offers a weaker check through the trees. The 1884 map labels a boarding house here. Its use in 1878 is unknown. The model joins the lower gable to the longer roof behind it. They could be separate buildings, and the whole group may be later.")
}

def rows():
    return {n:(*picks[n]['S'][:2],float(peaks[n][0]),*house) for n,house in houses.items()}

def wing(n,main):
    x,y,d,w,_=main
    if n==497:return [x+d/2+1.38,y+.20,2.76,9.18,0]
    if n==498:return [x+d/2+1.96,y-.9,3.92,3.78,0]
    return [x+d/2+3.14,y-4.07,6.28,14.45,0]

def grade(x,y,h):
    # Keep the uphill returns clear of the natural hill. Preserve the
    # slope in the front gardens, and blend back before the church.
    for a,b,w,d,level in [(-192,-430,6.9,5.0,-35.96),(-154.8,-433,3.9,8.0,-30.67)]:
        r=max(abs(x-a)-w,abs(y-b)-d,0)
        if r<5.5 and h>level:h+=(level-h)*(1-r/5.5)
    return h

def grounds(t,porches):
    s=t.street
    # Peiser looks north over a clipped lawn and a pale picket enclosure.
    # End the sloping fence at the pedestrian gate opposite the stair.
    y=peaks[497][1]
    east=s.edge('Second',1,-422.4)[0]
    corner=s.edge('Columbia',-1,east)[1]
    for a,b in [(-438,y-.91),(y+.91,corner),(-468,-458.7),(-457.85,-455.0),(-453.25,-451)]:
        s.rail('Second',1,a,b,1,height=1.01)
    for a,b in [(east,-185),(-184,-168.25),(-166.65,-146)]:
        s.rail('Columbia',-1,a,b,1,height=1.01)
    s.panel(-209.89,-438,-184.6,-438,20,'rail',.89)
    s.panel(-184.6,-438,-184.6,-423,20,'rail',.89)
    # A light timber path from the walk on Second to the bottom step.
    for n in (497,498):
        e=porches[f"S{n}"]
        u,v=e['origin']
        end=u+min(step[0] for step in e['treads'])
        a,b=s.edge('Second',1,v,9.23)
        s.boards(a,b,end,v,1.47)
    # Turn south through the gate before climbing the uphill stair.
    house=porches["S499"]
    x,y=house["origin"]
    foot=x+min(step[0] for step in house["treads"])
    s.boards(-167.45,s.edge('Columbia',-1,-167.45,9.23)[1],-167.45,y+.6,1.2)
    s.boards(-168.05,y,foot,y,1.2)
    for i,(a,b,h,r) in enumerate([
        (-207,-424.95,1.04,.7),(-206,-435.5,1.24,.66),(-202.6,-436.23,2.04,.42),
        (-199.4,-436.51,1.71,.46),(-186.08,-436.6,5.7,.39),(-188,-423.42,1.2,.48),
        (-177.8,-431.42,5.5,.41),(-174.7,-435.4,5.9,.42),(-172.6,-440,7.8,.45),
        (-163.1,-438.7,5.27,.46),(-170.3,-424.8,2.16,.4),(-151.5,-446.7,6.41,.46),
        (-196.8,-459.7,4.55,.55),(-188.3,-463,5.75,.46),(-205.5,-452,2.1,.56)]):
        tree(t,a,b,h,i%8,r)
    t.chunk()

if __name__=="__main__":
    for n,obs in picks.items():
        p,gap=fit(n)
        print(n,p.round(3),"ray gap",round(gap,2),"m")
        k=depth_view[n]
        b=ray("S",obs["S"])[1]
        d=ray(k,obs[k])[1]
        print("angle",round(np.degrees(np.arccos(b@d)),1),"degrees",
              "shift if",k,"moves right 2 px",round(np.linalg.norm(fit(n,2)[0]-p),2),"m")
        for k,reading in obs.items():
            c,m,centre,f=camera(k)
            u,v,w=m@(p-c)
            offset=centre+f*np.array([u,-v])/w-reading[:2]
            print(k,reading[3],offset.round(2),"px")
