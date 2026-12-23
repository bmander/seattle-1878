"""Third Avenue school. Coordinates in metres along and across the solved ridge."""
import json, math, os
from pathlib import Path
from seattle.fits import fit_school as survey
from seattle.grades import grades, plane


def grade(x,y,h):
    # Match the low skirt in AB. Let the cross slope resume beyond the yard.
    def ease(t):
        t=max(0,min(t,1))
        return t*t*(3-2*t)
    road=.24*ease((x+132)/16)+.76*ease((x+115)/15)
    f=road*ease((-70-x)/11)*ease((36-abs(y+171.75))/28)
    return h+f*max(0,plane(grades["school_yard"]["plane"],x,y)-h)


def build(t):
    half,drop,sill,first,spacing,upper,lower,end,west,east=survey.fit()
    L=survey.length
    X,Y,Z=survey.origin
    angle=math.atan2(*survey.east[1::-1])
    t.rotate(X,Y,angle)
    t.chunk()
    verts,indices,_=t.bins['base']
    start,k=len(verts),len(indices)
    t.block(X+L/2,Y,L-2*end,2*half)
    t.footprints.append([*t.transform(X+L/2,Y),L-2*end,2*half,angle])
    def point(x,y,z):return (X+x,Y+y,Z+z)
    def box(m,x,y,z,*size):t.box(m,*point(x,y,z),*size)
    def face(m,*pts,uv=False):t.face(m,*(point(*p) for p in pts),uv=uv)
    def bar(m,p,q,r,R=None,n=7):t.pole(m,point(*p),point(*q),r,R,n)
    # Roof edge extends past the side walls, boards close the gable underneath.
    span=L-2*end
    edge=half+.31
    top=-drop*half/edge-.035
    box(0,L/2,0,-sill-1.2,span-.09,2*half-.1,1.2)
    box(2,L/2,0,-sill,span,2*half,sill+top)
    for x,s in [(end,-1),(L-end,1)]:
        face(2,(x,-half,top),(x,half,top),(x,0,-.035))
        box(4,x,0,-sill,.11,2*half+.1,.18)
        for j in [-1,1]:
            box(4,x,j*half,-sill,.19,.19,sill+top)
            box(4,x,j*(half-.32),-drop-.15,.62,1.11,.17)
            a=x+end*s
            bar(4,(a,0,-.07),(a,j*edge,-drop-.07),.105,n=4)
    for j in [-1,1]:
        face(15,(0,0,0),(L,0,0),(L,j*edge,-drop),(0,j*edge,-drop))
        box(4,L/2,j*edge,-drop-.16,L,.115,.18)
        box(5,L/2,j*(half+.135),-drop-.12,L,.31,.07)
        box(4,L/2,j*half,-sill,span,.12,.18)
        box(4,L/2,j*half,-drop-.21,span,.09,.13)
    box(17,L-1.06,-.27,-.88,.49,.54,1.73)
    box(17,L-1.06,-.27,.8,.63,.67,.18)
    box(5,L-1.06,-.27,.98,.38,.41,.015)
    # All glass is resident so the same openings survive in the distant views.
    def opening(x,y,z,nx,ny,glass):
        def pt(u,v,d):return (x+nx*d-ny*u,y+ny*d+nx*u,z+v)
        def part(m,u,v,d,w,h,b):
            box(m,*pt(u,v,d),*((b,w) if nx else (w,b)),h)
        if glass is None:
            part(5,0,0,.028,1.39,2.66,.07)
            part(12,0,.02,.073,1.17,2.48,.058)
            for j in [-1,1]:
                part(4,j*.672,0,.088,.115,2.65,.17)
                for a,h in [(.19,.76),(1.12,1.19)]:
                    part(13,j*.269,a,.107,.403,h,.019)
                    part(12,j*.269,a+.051,.12,.323,h-.102,.014)
            part(4,0,2.58,.111,1.61,.16,.23)
            bar(14,pt(.482,1.04,.124),pt(.482,1.04,.213),.032,.051)
            return
        a,b=.354,.917
        part(5,0,-b-.065,.023,2*a+.146,2*b+.126,.072)
        face(glass,*(pt(u,v,.064) for u,v in [(-a,-b),(a,-b),(a,b),(-a,b)]),uv=True)
        for j in [-1,1]:
            part(4,j*(a+.063),-b-.067,.07,.096,2*b+.134,.116)
        part(4,0,-b-.116,.093,2*a+.32,.098,.215)
        part(4,0,b+.018,.086,2*a+.263,.128,.16)
        part(4,0,b+.13,.107,2*a+.34,.038,.21)
        part(28,0,-b,.078,.028,2*b,.021)
        for v in [-b/2,0,b/2]:
            part(28,0,v-.012,.08,2*a,.054 if not v else .025,.027)
    for floor,z in enumerate([-upper,-lower]):
        for j in [-1,1]:
            for i in range(4):
                lit=(floor,i,j) in [(1,1,-1),(1,2,-1),(0,1,1),(0,2,1)]
                opening(first+i*spacing,j*half,z,0,j,9 if lit else 6)
            opening(L-end,j*east,z,1,0,7)
    for i in [-1,0,1]:opening(end,i*west,-upper,-1,0,8 if not i else 6)
    bar(4,(end,0,-2.15),(end-.105,0,-2.15),.327,n=16)
    bar(5,(end-.105,0,-2.15),(end-.13,0,-2.15),.218,n=16)
    steps=[]
    for j in [-1,1]:
        y=j*west
        opening(end,y,-sill,-1,0,None)
        # Three timber treads. Record the very same heights for the walk.
        foot=t.land(*t.transform(X+end-1.5,Y+y))
        rise=(Z-sill-foot)/3
        for i,(u,d) in enumerate([(0,.91),(.91,.31),(1.22,.31)]):
            z=-sill-i*rise
            box(16,end-u-d/2,y,z-.69,d,1.82,.626)
            box(22,end-u-d/2-.012,y,z-.064,d+.024,1.89,.064)
            steps.append([end-u-d,end-u,y,Z+z])
    # Open square bell lantern, with arch spandrels and a flared hipped cap.
    x,y,z=survey.bell
    box(2,x,y,-1,1.55,1.55,1.19)
    box(4,x,y,.11,1.74,1.74,.14)
    for i in [-1,1]:
        for j in [-1,1]:box(4,x+.682*i,y+.682*j,.23,.201,.201,1.41)
    for a,b in [(1,0),(0,1),(-1,0),(0,-1)]:
        def arch(u,h,r=.71):return x+r*a-u*b,y+r*b+u*a,h
        for i in range(10):
            angles=[k*math.pi/10 for k in [i,i+1]]
            p,q=[(.59*math.cos(v),1.05+.49*math.sin(v)) for v in angles]
            face(2,arch(*p),arch(*q),arch(q[0],1.64),arch(p[0],1.64))
            face(4,arch(*p,.585),arch(*q,.585),arch(*q),arch(*p))
        face(21,arch(-.99,1.71,.99),arch(.99,1.71,.99),arch(.55,1.86,.55),arch(-.55,1.86,.55))
        face(21,arch(-.55,1.86,.55),arch(.55,1.86,.55),(x,y,z))
    box(4,x,y,1.585,1.87,1.87,.117)
    bar(12,(x,y,1.09),(x,y,1.62),.054)
    bar(14,(x,y,.63),(x,y,1.15),.277,.173,12)
    bar(14,(x,y,.527),(x,y,.63),.376,.277,12)
    bar(14,(x,y,.425),(x,y,.533),.069)
    if path:=os.getenv('SCHOOL_EXPORT'):
        Path(path).write_text(json.dumps(dict(vertices=verts[start:],indices=[i-start for i in indices[k:]])))
    t.rotate()
    return dict(origin=[X,Y],axis=survey.east[:2].tolist(),treads=steps)
