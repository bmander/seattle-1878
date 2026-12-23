"""Commercial Street fitting studies. Pixel coordinates are in the original
survey scans. No floor, grade or camera observations are inferred from them.
"""
import base64
import io
import json
from math import pi
from seattle.paths import PUBLIC
from seattle.builders import commercial as street
from seattle.builders import pioneer_place as district
from seattle.fits.fit_landmarks import Cage

# Walk, preferred photographs, withheld photographs, shop board.
fronts = {
    "S138": ("bank", "AO M N O", "N O", "DEXTER HORTON & CO."),
}


def bank_return(t,x,y,z,glass):
    # AO alone, south wall. Intersect (110,329) to (154,334) and the
    # sill at (133,470) with a glazing plane 0.14 m proud of this wall.
    # M crops it out. This is an illustration, excluded from the score.
    parent = t.tile
    t.tile = 'draft-S138'
    angle = t.angle
    t.rotate(x,y,angle-pi/2)
    glass(x-4.26, y-.018, z+.97, 1.16, 2.25, 6, 24)
    t.rotate(x,y,angle)
    return finish(t,parent,dict(tile=parent,bands=[]))


def finish(t,parent,run):
    stream = io.BytesIO()
    t.write(t.tile, t.bins.pop(t.tile), fileobj=stream)
    run['encoded'] = base64.b64encode(stream.getvalue()).decode('ascii')
    t.tile = parent
    return run


def bank(g,w,z):
    # No horizontal or floor correction at the fixed benchmark. Read the
    # spring line and intrados, not the later lettering or the walk.
    g.survey({86:'Cornice left',85:'Cornice right'},'AO M N O')
    for j,(x,y,a,b) in enumerate([(403,326,406,283),(521,342,525,296),(627,351,628,311)]):
        X=.26+(w-.52)*(j+.5)/3
        name = str(j+1)
        g.add('Spring '+name,X,-.32,z+3.14)
        g.add('Arch '+name,X,-.32,z+4.06)
        g.pick('AO','Spring '+name,x,y)
        g.pick('AO','Arch '+name,a,b)
        g.line('Spring '+name,'Arch '+name)
        if j:
            g.line('Spring '+str(j),'Spring '+name)
    for j,(x,y) in enumerate([(145,443),(159,458),(172,469)]):
        g.pick('M','Arch '+str(j+1),x,y)


def storefronts(t):
    def cp(i):
        x,y,z = t.t.CP[i]
        return *district.local(x,y),z

    specs, patches = {}, {}
    for key,(walk,views,checks,sign) in fronts.items():
        row = next(r for r in street.lots if r[0]==key)
        _,_,_,_,_,d,top,_,_,_,name,*_ = row
        u,v,spin,w = street.front(row,cp)
        z = cp(82)[2]
        run = t.runs[key]
        patches[key] = run['addition'].pop('encoded')
        g = Cage(run,name,walk,(u,v,0),spin,(w/2,d/2,z),(w,d,top-z,0),
                 'Cornice left',views,checks)
        # The fourth size entry is the correction to the spring line.
        g.spec.update(front=True, sign=sign, bands={}, extra=[],
                      locks=list(range(6)))
        g.spec['extra'].append(['Trim recess',-.12,.33])
        for label,x in [('left',-.0465),('right',w+.0465)]:
            g.add('Cornice '+label,x,-.53,top-.11)
            g.add('Foot '+label,max(0,min(x,w)),0,z)
            g.line('Cornice '+label,'Foot '+label)
        g.add('Left return',-.0465,.15,top-.11)
        g.line('Left return','Cornice left','Cornice right')
        bank(g,w,z)
        specs[key] = g.spec
    (PUBLIC/'survey/storefronts.json').write_text(json.dumps(patches,indent=1)+'\n')
    return specs
