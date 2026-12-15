"""Commercial Street fitting studies. Pixel coordinates are in the original
survey scans. No floor, grade or camera observations are inferred from them.
"""
import base64
import io
import json
from pathlib import Path
from random import Random
from math import pi
import commercial as street
import pioneer_place as district
from fit_landmarks import Cage

# Walk, preferred photographs, withheld photographs, shop board.
fronts = {
    "S139": ("store", "AN N AJ O", "O", "MINERS SUPPLIES"),
    "S140": ("jennings", "AN N O", "O", "W. A. JENNINGS"),
    "S127": ("brunswick", "N O", "O", "BRUNSWICK HOTEL"),
    "S138": ("bank", "AO M N O", "N O", "DEXTER HORTON & CO."),
}


def hotel_x(w, i):
    return (i + .5) * w / 13


def replacement(t, key, first, x, y, z, w, H, trim, glass, entry):
    """Bake a small alternative detail mesh with the same materials as the
    original. Do not add a draw call, consume the town RNG or change the
    vertex offsets of other buildings in the ordinary walk.
    """
    parent = t.tile
    run = dict(tile=parent, hide=[first, len(t.bins[parent][0])], bands=[])
    t.tile = 'draft-' + key
    data = t.bins[t.tile]
    B = t.box
    rand = Random(int(key[1:]))

    def pane():
        return rand.choice([6, 6, 6, 6, 6, 8, 9, 10, 11])

    def band(start, index):
        run['bands'].append([start, len(data[0]), index])

    # Only the street front is constrained. Preserve the existing shell.
    hotel = key == "S127"
    bays = 7 if hotel else 4 if key == "S140" else 3
    head = 4.25 if hotel else 5.30 if key == "S140" else 3.58
    unit = w/bays
    for j in range(bays+1):
        X = x+.11+(w-.22)*j/bays
        B(trim, X, y-.13, z, .18, .21, head)
        B(trim, X, y-.16, z, .28, .29, .38)
        B(trim, X, y-.14, z+head-.32, .32, .36, .2)
        if key == "S140":
            for dh, width in [(.38,.25),(.21,.35),(.11,.43)]:
                B(4, X, y-.185, z+head-dh, width, .30, .085)
    for j in range(bays):
        X = x+(j+.5)*unit
        if j == (2 if hotel else 1) or hotel and j == 5:
            entry(X, y-.11, z, min(head-.22,3.3))
            if key == 'S140':
                glass(X, y-.102, z+3.48, unit-.34, 1.56, pane(), trim)
        else:
            glass(X, y-.102, z+.46, unit-.34, head-.61, pane(), trim, True)
    if key == 'S140':
        # AN shows a fourth light, a high transom and a board above the cornice.
        B(trim, x+w/2, y-.19, z+head, w, .4, .19)
        band(0,9)
        B(2, x+w/2, y+.08, z+H+1.16, w, .26, .98)
        B(trim, x+w/2, y+.03, z+H+2.10, w+.08, .36, .10)
    if key == 'S139':
        band(0,10)
        start = len(data[0])
        glass(x+w/2, y-.091, z+H+.58, .66, 1.84, pane(), trim)
        band(start, 9)
    if hotel:
        # The groups are separated by narrow vertical strips in N and O.
        for j in (0,3,6,9,13):
            X = x + max(.10,min(w-.10,j*w/13))
            B(trim, X, y-.14, z+H, .16,.24,2*H+.10)
            B(trim, X, y-.22, z+H-.07, .33,.32,.22)
        for level in (1, 2):
            start = len(data[0])
            for j in range(13):
                glass(x+hotel_x(w,j), y-.091, z+H*level+.58, 1.22, 2.58,
                      pane(), trim, False, level == 1)
                if level==2:
                    B(trim,x+hotel_x(w,j),y-.23,z+H*level+3.34,1.72,.34,.14)
            band(start, 8+level)
    return finish(t,parent,run)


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


def shop(g, key, w, z, H):
    if key == 'S139':
        g.spec['extra'].append(['Loft shift', -.38, 1.64])
        g.spec['extra'].append(['Display lift',-.16,1.40])
        for side,x in [('left',0),('right',w)]:
            k='Display '+side
            g.add(k,x,-.365,z+H+.05)
            g.spec['bands'][k]=10
        g.line('Display left','Display right')
        # The far end of the shop ledge is clear. The near end meets
        # Jennings and is not a reliable pick.
        for l,x,y in [('AN',624,333),('N',713,727),('O',696,695)]:
            g.pick(l,'Display right',x,y)
        for label, drop in [('head',1.84), ('sill',0)]:
            name = 'Loft ' + label
            g.add(name, w/2, -.213, z+H+.58+drop)
            g.spec['bands'][name] = 9
        g.line('Loft head', 'Loft sill')
        g.survey({92:'Cornice left',91:'Cornice right'}, 'AN AJ N O')
        # The visible return at the left end of the projecting cornice.
        for l,x,y in [('AN',377,55),('N',650,558),('O',622,505),('AJ',394,444)]:
            g.pick(l, 'Left return', x,y)
        for l,x,y in [('AN',521,174),('N',682,628),('O',659,585),('AJ',439,521)]:
            g.pick(l, 'Loft head', x,y)
        g.pick('AN', 'Loft sill',520,275)
        g.pick('O', 'Loft sill',660,662)
        g.pick('AJ', 'Loft sill',438,585)
    else:
        g.spec['extra'].append(['Capital lift',-.30,.84])
        g.survey({94:'Cornice left',93:'Cornice right'}, 'AN N O')
        for l,x,y in [('AN',28,125),('N',601,624),('O',563,576)]:
            g.pick(l, 'Left return', x,y)
        for j,(a,b) in enumerate([(39,218),(151,237),(244,249),(325,260),(400,273)]):
            k = 'Capital '+str(j+1)
            g.add(k, .11+(w-.22)*j/4, -.335, z+5.30-.21)
            g.spec['bands'][k] = 9
            g.pick('AN',k,a,b)
            if j:
                g.line('Capital '+str(j),k)
        for l,x,y in [('N',669,687),('O',641,648)]:
            g.pick(l,'Capital 5',x,y)
        g.line('Cornice left','Capital 1')
        g.line('Cornice right','Capital 5')


def brunswick(g,w,z,H):
    # Centres of glazing in the two rows, north to south. Keep the snow
    # view out of the solve, including its clear upper rectangular lights.
    g.spec['extra'] += [['Middle sash',-.4,1.0],['Top sash',-1.12,.45]]
    g.survey({252:'Cornice left',156:'Cornice right'},'N')
    for level, label, left, right in [
        (1,'Middle',[(1455,627),(1466,620),(1475,616),(1486,611),(1498,605),
                     (1509,600),(1524,594),(1539,588),(1560,580),(1570,575),
                     (1585,568),(1604,561),(1624,550)],
                    [(1508,573),(1524,567),(1537,561),(1554,555),(1571,547),
                     (1588,540),(1610,531),(1633,522),(1657,511),(1681,500),
                     (1704,491),(1731,479),(1762,466)]),
        (2,'Top',[(1455,492),(1466,484),(1475,477),(1486,467),(1498,457),
                  (1509,448),(1524,436),(1539,424),(1554,412),(1569,399),
                  (1585,385),(1603,371),(1623,352)],
                 [(1507,430),(1522,418),(1535,407),(1551,394),(1568,381),
                  (1584,367),(1606,349),(1628,331),(1651,314),(1677,293),
                  (1701,272),(1729,250),(1760,224)])]:
        for j,(a,b) in enumerate(zip(left,right,strict=True)):
            k = f'{label} {j+1}'
            g.add(k,hotel_x(w,j),-.213,z+H*level+.58+1.29)
            g.spec['bands'][k] = 8+level
            g.pick('N',k,*a)
            g.pick('O',k,*b)
            if j:
                g.line(f'{label} {j}',k)
            if level==2 and j in (0,6,12):
                g.line(k,f'Middle {j+1}')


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
        _,side,_,a,b,d,top,n,_,_,name,*_ = row
        u,v,spin,w = street.front(row,cp)
        z = cp(82)[2] if key=='S138' else street.walk_z(side,(a+b)/2)
        H = (top-z-1.23)/n
        run = t.runs[key]
        bank_site = key=='S138'
        patches[key] = run['addition' if bank_site else 'patch'].pop('encoded')
        g = Cage(run,name,walk,(u,v,0),spin,(w/2,d/2,z),(w,d,top-z,0),
                 'Cornice left',views,checks)
        # The fourth size entry is the end-to-end difference in setback
        # (or the spring-line correction for the fixed stone front).
        g.spec.update(front=True, sign=sign, bands={}, extra=[],
                      locks=list(range(6)) + ([7] if key=='S127' else []))
        if bank_site:
            g.spec['extra'].append(['Trim recess',-.12,.33])
        else:
            g.spec['extra'].append(['Setback',-.30,1.55])
        for label,x in [('left',-.0465),('right',w+.0465)]:
            g.add('Cornice '+label,x,-.53,top-.11)
            g.add('Foot '+label,max(0,min(x,w)),0,z)
            g.line('Cornice '+label,'Foot '+label)
        g.add('Left return',-.0465,.15,top-.11)
        g.line('Left return','Cornice left','Cornice right')
        if bank_site:
            bank(g,w,z)
        elif key=='S127':
            brunswick(g,w,z,H)
        else:
            shop(g,key,w,z,H)
        specs[key] = g.spec
    Path('public/survey/storefronts.json').write_text(json.dumps(patches,indent=1)+'\n')
    return specs
