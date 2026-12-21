"""Front to Second on Marion. All picks in native, top-left scan pixels.
python3 fit_marion.py prints per-view residuals and refreshes the register.
The cameras and the four surveyed ridge tips are never adjusted here.
"""
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from fit_school import photos
from fit_landmarks import sizes, Cage
from math import radians, tan
import pioneer_place as district

ids = {4:90, 6:89, 7:247, 68:328}
anchors = {i: next(m["xyz"] for m in photos["F"]["marks"] if m["i"]==k)
           for i,k in ids.items()}
# Local depth points away from the photographed gable, across points
# from left to right when facing the gable. Only the Frye home faces south.
# Depth, width, drop to outer rake, total height, then site-specific values.
priors = {
    4: ([6.5,4.8,2.05,6.45,3.15],[1.2,.65,.45,.63,.6]),
    6: ([9.4,6.2,3.1,6.85,5.55,1.1,3.0,7.5],[1.35,.68,.46,.53,.75,.48,.66,.66]),
    7: ([10.6,5.48,3.25,8.86,9.6],[1,.51,.46,.53,1.45]),
    68: ([10.6,4.65,2.3,6.02],[1.55,.62,.37,.41]),
    # Additional parameter is west tip X for the two unsurveyed lots.
    461: ([8.3,6.0,2.4,6.11,-304.35,3.02],[1.8,.56,.5,.45,1.25,.55]),
    462: ([5.15,4.27,2.14,5.85,-234],[.94,.56,.35,.55,4.4]),
}
# AB and AL contribute control checks only. Do not measure the obscured base.
# Test the earlier BA frontage separately. Do not use it to size the F facade.
checks={4:'AV',6:'BA AB',7:'AB AL',68:'AC',461:'BA',462:'BA'}
picks={
 4:{
  'AZ':{'Left rake':(610,367),'Right rake':(641,365),'Far peak':(667,348),
        'Far right rake':(684,365),'Lean-to':(589,378)},
  'F':{'Left rake':(614,461),'Right rake':(650,461),'Lean-to':(588,471)},
  'BA':{'Left rake':(919,292),'Right rake':(951,291),'Lean-to':(896,301)},
  'AV':{'Far peak':(605,810)}},
 6:{
  'F':{'Far peak':(801,428),'Left rake':(855,455),'Right rake':(883,454),
       'Far left rake':(789,456),'Chimney':(826,420),'Attic':(868,444),
       'West near':(836,469),'West far':(810,469)},
  'AZ':{'Far peak':(768,323),'Left rake':(806,353),'Right rake':(855,352),
        'Far left rake':(746,354),'Attic':(829,337),'West near':(789,365),
        'West far':(768,366),'Far left foot':(750,386)},
  # The foot of the rake is screened by the next roof. Use the
  # attic sash and chimney in this steep oblique instead.
  'G':{'Chimney':(981,401),'Attic':(1020,446),
       'Attic head':(1020,432),'Attic sill':(1020,460)},
  'BA':{'Far peak':(1089,255),'Left rake':(1135,278),'Right rake':(1160,278),
        'Far left rake':(1072,280),'West near':(1115,290),'West far':(1094,291),
        'Far left foot':(1077,307),'Attic':(1145,267)}},
 7:{
  'F':{'Left rake':(951,380),'Right rake':(986,380),'Far peak':(1004,360)},
  'BA':{'Left rake':(1225,221),'Right rake':(1266,220),'Far peak':(1275,198),
        'Attic':(1246,216),'Left foot':(1230,254),'Right foot':(1265,254),
        'Wing eave':(1171,237),'Wing foot':(1173,261),'Porch corner':(1302,224)}},
 68:{
  'F':{'Left rake':(963,485),'Right rake':(1013,485),'Far peak':(1027,463),
       'Far right rake':(1056,486),'West sash':(983,498),'Right foot':(1010,517)},
  'S':{'Right rake':(79,633),'Far peak':(100,599),'Far right rake':(148,637),
       'West sash':(33,654),'Right foot':(78,682),'Far right foot':(148,671)},
  'G':{'Left rake':(597,554),'Right rake':(620,556)}},
 461:{
  'F':{'Left cap':(652,465),'Right cap':(700,465),'Low cap':(628,483),
       'Left foot':(652,520),'Right foot':(700,520),'Low foot':(628,520),
       'Rear eave':(739,486)},
  'AC':{'Left cap':(1593,485),'Right cap':(1607,485),'Right foot':(1607,510)},
  'BA':{'Left cap':(949,301),'Right cap':(990,300),'Left foot':(950,350),'Right foot':(990,349)}},
 462:{
  'F':{'Left rake':(778,395),'Right rake':(809,396),'Far peak':(811,380)},
  'AZ':{'Peak':(889,278),'Left rake':(876,296),'Right rake':(902,295),
        'Far peak':(919,279),'Far right rake':(932,296),'Right foot':(903,326)},
  'BA':{'Peak':(1085,219),'Left rake':(1071,235),'Right rake':(1099,234),
        'Far peak':(1100,220),'Far right rake':(1113,235),'Left foot':(1075,258)}}
}
picks[462]['F']['Peak']=[794,380]
for i,k in ids.items():
    for l,q in photos.items():
        for m in q['marks']:
            if m['i']==k:
                picks[i].setdefault(l,{})['Peak']=np.round(np.array(m['obs'])*sizes[l],3).tolist()

def project(l,xyz):
    q=photos[l]
    w,h=sizes[l]
    x,y,z=np.array(q['axes'])@(np.array(xyz)-q['cam']).T
    return [w/2,h/2]+w/2/tan(radians(q['fov']/2))*np.array([x/z,-y/z]).T

def anchor(i,d):
    if i in ids:return anchors[i]
    from peterson import ray
    return ray(*( (676,466) if i==461 else (794,380) ),d[4])

def frame(i,d):
    x,y,z=anchor(i,d)
    def pt(u,v,h):return (x+v,y+u,z+h) if i==6 else (x+u,y-v,z+h)
    return pt

over=.26
def points(i,d):
    depth,w,r,h=d[:4]
    P=frame(i,d)
    far=depth+2*over
    f={'Peak':P(0,0,0),'Far peak':P(far,0,0)}
    for name,s in [('Left',-1),('Right',1)]:
        for a,u in [('',0),('Far ',far)]:
            key=a+(name.lower() if a else name)
            f[key+' rake']=P(u,s*(w/2+over),-r)
            f[key+' foot']=P(u+(-over if a else over),s*w/2,-h)
    if i==4:
        f['Lean-to']=P(.1,-w/2-d[4],-r-1.13)
    if i==6:
        f['Chimney']=P(d[4],-.71,d[5])
        f['Attic']=P(.14,0,-1.81)
        f['Attic head']=P(.14,0,-1.11)
        f['Attic sill']=P(.14,0,-2.51)
        for name,u in [('West near',d[6]),('West far',d[7])]:
            f[name]=P(u,-w/2-.13,1.71-h)
    if i==7:
        f['Attic']=P(.14,0,-2.68)
        f['Wing eave']=P(3.05,-w/2-d[4],4.03-h)
        f['Wing foot']=P(3.33,-w/2-d[4]+.23,-h)
        f['Porch corner']=P(depth+.21,w/2+1.58,4.47-h)
    if i==68:f['West sash']=P(.12,-.46,1.98-h)
    if i==461:
        f.update({'Left cap':P(0,-w/2,.13),'Right cap':P(0,w/2,.13),
                  'Low cap':P(0,-w/2-d[5],-1.86),'Low foot':P(0,-w/2-d[5],-h),
                  'Left foot':P(0,-w/2,-h),'Right foot':P(0,w/2,-h),
                  'Rear eave':P(far,w/2+over,-r)})
    return f

def error(i,d,l):
    p=points(i,d)
    rows=picks[i][l]
    return project(l,[p[k] for k in rows])-list(rows.values())

def fit(i,street=True):
    prior,sigma=priors[i]
    def residual(d):
        cost=[(d-prior)/sigma]
        for l in picks[i]:
            if l not in checks[i].split():
                cost.append(error(i,d,l).ravel()/dict(G=3.3,AZ=2.6,S=3.1).get(l,2.05))
        # A soft parcel constraint at the west boundary of Second.
        if i==462 and street:cost.append([max(0,d[4]+over+d[0]+228.02)*20])
        return np.concatenate(cost)
    return least_squares(residual,prior,loss='soft_l1',f_scale=1.8).x.round(4).tolist()

def rms(e):return float(np.sqrt(np.mean(np.sum(e*e,axis=1))))
dims={i:fit(i) for i in priors}
def parts(i):
    d=dims[i];dep,w=d[:2]
    P=frame(i,d)
    def lot(u,v,a,b):
        x,y,_=P(u,v,0)
        return [round(x,5),round(y,5),round(b if i==6 else a,5),round(a if i==6 else b,5),0]
    out=[lot(over+dep/2,0,dep,w)]
    if i==4:out.append(lot(over+dep/2,-(w+d[4])/2,dep,d[4]))
    if i==7:out.append(lot(5.70,-(w+d[4]-.23)/2,4.74,d[4]-.23))
    if i==461:out.append(lot(over+3.05,-(w+d[5])/2,6.1,d[5]))
    return out

notes={
 4:"The barn’s narrow gable and long lean-to appear in AZ, BA and F. The boards at its foot disappear into the fence, so the floor height is estimated.",
 6:"The south peak is point 89. Two windows on the long west wall recur in AZ and BA. F supplies the chimney and the rising fence. The exact door and path are inferred.",
 7:"The snow view BA shows three openings under an attic window and a lower wing to the north. Trees conceal most of the ground floor in F. The south porch and rear roof are estimates.",
 68:"A single window faces Front. F and S show a row of openings farther up Marion. The offset of the rear wall is uncertain.",
 461:"The high front and paired windows are visible in F and probably BA. The lower north section is clear only in F. The match in AC remains tentative.",
 462:"The likely match in AZ and BA lies close to the Second Street fence. The model keeps the east wall inside the lot. The roof ends are clearer than the lower wall and door."
}
names={4:"Frye barn",6:"Frye home",7:"House 6",68:"First gable south of Marion",
       461:"Stepped front beside the Denny gable",462:"Small gable above the Frye home"}

def register():
    src=Path('register.json')
    rows=json.loads(src.read_text())
    for i,d in dims.items():
        a=next(r for r in rows if r['id']==f'S{i:03d}')
        a.update(parts=parts(i),name=names[i],notes=notes[i])
        a['views']=[l for l in picks[i] if not any(m['i']==ids.get(i) for m in photos[l]['marks'])]
        if i not in ids:a['detailF']=project('F',anchor(i,d))[:2].round(3).tolist()
    src.write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')

def cage(i,run):
    d=dims[i]
    x,y,a,b,_=parts(i)[0]
    z=anchor(i,d)[2]-d[3]
    g=Cage(run,names[i],f'marion{i}',(*district.local(x,y),z),-district.angle,
           (0,0,0),(a,b,d[3]-d[2],d[2]),'Peak',' '.join(picks[i]),checks[i])
    for key,(u,v,h) in points(i,d).items():g.add(key,u-x,v-y,h-z)
    g.line('Peak','Far peak')
    for s in ['Left','Right']:
        f='Far '+s.lower()
        g.line('Peak',s+' rake',f+' rake','Far peak')
        g.line(s+' rake',s+' foot',f+' foot',f+' rake')
    if i==4:g.line('Left rake','Lean-to')
    if i==7:g.line('Wing foot','Wing eave')
    if i==6:g.line('Attic head','Attic','Attic sill')
    for l,marks in picks[i].items():
        for key,(u,v) in marks.items():g.pick(l,key,u,v)
    return g.spec

def crossing(i,key):
    """Triangulate one feature without roof, alignment or lot priors.

    Use the largest acute angle between rays. Opposite rays along one
    line have no more depth information than parallel rays.
    """
    observed={l:row[key] for l,row in picks[i].items()
              if key in row and not (i==461 and l=='BA')}
    if len(observed)<2:return None
    rays=[]
    for l,(u,v) in observed.items():
        r=ray_direction(l,(u,v))
        rays.append(r/np.linalg.norm(r))
    rays=np.array(rays)
    angle=np.rad2deg(np.arccos(np.clip(np.abs(rays@rays.T).min(),0,1)))
    # Do not turn nearly parallel lines of sight into surveyed depths.
    if angle<5:return None
    start=points(i,dims[i])[key]
    def residual(a):
        return np.concatenate([project(l,a)-b for l,b in observed.items()])
    result=least_squares(residual,start)
    return dict(xyz=result.x.round(3).tolist(),angle=round(float(angle),2),
                scans=list(observed),rms=round(rms(result.fun.reshape(-1,2)),2),
                gap=round(float(np.linalg.norm(result.x-start)),2))

def ray_direction(l,uv):
    w,h=sizes[l]
    u,v=uv
    f=w/(2*tan(radians(photos[l]['fov']/2)))
    return np.array([u-w/2,h/2-v,f])@np.array(photos[l]['axes'])

def facade_test():
    """Compare the tall panel only. Map each scan onto the same frontage
    plane. Infer the lift from the top corners, withholding bases and windows.
    """
    wall=anchor(461,dims[461])[0]
    windows={'F':[(673,503),(688,503)],'BA':[(967,334),(980,334)]}
    def measure(l,x):
        cam=np.array(photos[l]['cam'])
        out={}
        marks={k:picks[461][l][k] for k in picks[461]['BA']}
        marks.update(zip(['Left sash','Right sash'],windows[l]))
        for k,uv in marks.items():
            r=ray_direction(l,uv)
            out[k]=cam+r*((x-cam[0])/r[0])
        return out
    current=measure('F',wall)
    def diff(dx):
        earlier=measure('BA',wall+dx)
        return {k:current[k]-earlier[k] for k in current}
    def lift(dx):return np.mean([p[2] for k,p in diff(dx).items() if k.endswith('cap')])
    dz=lift(0)
    held=[v[2] for k,v in diff(0).items() if not k.endswith('cap')]
    panel=np.array([current[k] for k in ['Left cap','Right cap','Right foot','Left foot','Left sash','Right sash']])
    return dict(windows=windows,lift=round(float(dz),3),
        baseline=project('BA',panel).round(3).tolist(),
        lowered=project('BA',panel-[0,0,3]).round(3).tolist(),
        pairs={k:dict(up=round(float(v[2]),3),north=round(float(v[1]),3)) for k,v in diff(0).items()},
        heldRms=round(float(np.mean((np.array(held)-dz)**2)**.5),3),
        depthTest=[round(float(lift(dx)),3) for dx in [-2,2]])

def offset_test(l,pts,obs):
    """A single view resolves transverse and vertical shifts much better
    than range. Hold horizontal range fixed and never feed this back into
    the cameras, the free intersections, or the 1878 shell.
    """
    if len(obs)<3:return None
    xyz=np.array([pts[k] for k in obs])
    x,y,_=np.array(photos[l]['cam'])-xyz.mean(axis=0)
    side=np.array([-y,x,0])/np.hypot(x,y)
    def delta(d):return side*d[0]+[0,0,d[1]]
    def error(d):return (project(l,xyz+delta(d))-list(obs.values())).ravel()
    res=least_squares(error,[0,0])
    xy=project(l,np.array(list(pts.values()))+delta(res.x))
    return dict(right=round(float(res.x[0]),3),up=round(float(res.x[1]),3),
        rms=round(rms(res.fun.reshape(-1,2)),2),model=dict(zip(pts,xy.round(3).tolist())))

def export():
    studies={}
    for i,d in dims.items():
        pts=points(i,d)
        lines=[['Peak','Far peak']]
        for s in ['Left','Right']:
            k='Far '+s.lower()
            lines.extend([['Peak',s+' rake',k+' rake','Far peak'],
                          [s+' rake',s+' foot',k+' foot',k+' rake']])
        P=frame(i,d)
        dep,w,r,h=d[:4]
        lines.append(['Left foot','Right foot'])
        if i==4:
            pts['Lean foot']=P(over,-w/2-d[4],-h)
            lines.append(['Left foot','Lean foot','Lean-to','Left rake'])
        if i==7:
            pts.update({'Join eave':P(3.05,-w/2,4.03-h),'Join foot':P(3.33,-w/2,-h),
                        'Wing ridge':P(5.7,-w/2-d[4],5.57-h),'Join ridge':P(5.7,-w/2,5.57-h)})
            lines.extend([['Join foot','Wing foot','Wing eave','Join eave'],
                          ['Wing eave','Wing ridge','Join ridge']])
        if i==461:
            pts['Step']=P(0,-w/2,-1.86)
            pts['Left sash']=P(0,-.45,1.85-h)
            pts['Right sash']=P(0,1.43,1.85-h)
            lines=[['Low foot','Low cap','Step','Left cap','Right cap','Right foot','Left foot','Low foot'],
                   ['Step','Left foot']]
        views={}
        for l,obs in picks[i].items():
            # The historical shop is compared at its actual elevation.
            # Never slide the scan or the projection to disguise a difference.
            xy=project(l,list(pts.values()))
            e=project(l,[pts[k] for k in obs])-list(obs.values())
            views[l]=dict(marks=obs,model=dict(zip(pts,xy.round(3).tolist())),
                          rms=round(rms(e),2),check=l in checks[i].split(),offset=offset_test(l,pts,obs))
        studies[f'S{i:03d}']=dict(name=names[i],notes=notes[i],lines=lines,
            cp=ids.get(i),parts=parts(i),views=views,
            rays={k:q for k in pts if (q:=crossing(i,k))})
    obj=dict(studies=studies,facade=facade_test(),scans={k:q['j'] for k,q in photos.items() if any(k in row for row in picks.values())})
    Path('public/survey/marion.json').write_text(json.dumps(obj,indent=1,ensure_ascii=False)+'\n')

if __name__=='__main__':
    register()
    export()
    for i,d in dims.items():
        print(i,d,parts(i))
        for l in picks[i]:
            e=error(i,d,l)
            print(l,'%.2f'%rms(e), ' '.join('%s %s'%(k,np.round(v,1)) for k,v in zip(picks[i][l],e) if np.linalg.norm(v)>3))
    print('S462 without the Second Street constraint',fit(462,False))
    print('S461 apparent lift from BA to F (m)',facade_test()['lift'])
