"""Photo correspondences for the school, Occidental and Felker House.

Use actual scan pixels. Measurements come from Viewfinder observations or
hand picks only. Projected handles never supply observations.
"""
import json
from pathlib import Path
from math import atan2, cos, sin
import pioneer_place as district
import fit_school as school
import fit_occidental as hotel
import felker as f

sizes = json.loads(Path("public/survey/thumb/sizes.json").read_text())


class Cage:
    def __init__(self, run, name, walk, anchor, spin, center, size, feature, views, checks):
        self.u, self.v, self.z = anchor
        self.c, self.s = cos(spin), sin(spin)
        self.points, self.edges, self.picks = {}, [], {}
        self.spec = dict(run, name=name, walk=walk, center=self.point(*center), spin=spin,
                         size=size, feature=feature, points=self.points, edges=self.edges,
                         picks=self.picks, preferred=views.split(), checks=checks.split(), locks=[0,1,2])

    def point(self, x, y, z):
        return [self.u + x*self.c - y*self.s, self.v + x*self.s + y*self.c, self.z + z]

    def add(self, key, *xyz):
        self.points[key] = self.point(*xyz)

    def line(self, *names):
        assert all(k in self.points for k in names)
        self.edges.extend(zip(names, names[1:]))

    def pick(self, letter, name, x, y):
        assert name in self.points
        self.picks.setdefault(letter, {})[name] = [round(x, 3), round(y, 3)]

    def survey(self, names, letters):
        for letter in letters.split():
            w, h = sizes[letter]
            for mark in school.photos[letter]['marks']:
                if mark['i'] in names:
                    x, y = mark['obs']
                    self.pick(letter, names[mark['i']], x*w, y*h)


def schoolhouse(run):
    half, drop, sill, first, spacing, upper, lower, end, west, east = params = school.fit()
    x, y, z = school.origin
    spin = atan2(school.east[1], school.east[0]) - district.angle
    L = school.length
    g = Cage(run, "Third Avenue schoolhouse", "school", (*district.local(x,y), z), spin,
             (L/2,0,-sill), (L-2*end,2*half,sill-drop,drop), "Bell roof",
             "AB AD O V F N Y M AL AI AJ X", "O Y M AL AI AJ X")
    for name, u, edge in [('West',0,end),('East',L,L-end)]:
        g.add(name+' peak',u,0,0)
        for side,j in [('N',1),('S',-1)]:
            k=side+name[0]
            g.add('Eave '+k,u,j*(half+.31),-drop)
            g.add('Sill '+k,edge,j*half,-sill)
            g.line(name+' peak','Eave '+k,'Sill '+k)
        g.line('Sill N'+name[0],'Sill S'+name[0])
    g.line('West peak','East peak')
    for side in 'NS':
        for level in ['Eave ','Sill ']:
            g.line(level+side+'W',level+side+'E')
    g.add('Bell roof',*school.bell)
    g.add('Chimney',L-1.06,-.27,.995)
    for j in [-1,1]:
        g.add('Bell rim '+str(j),school.bell[0]+j*.99,school.bell[1],1.71)
        g.line('Bell rim '+str(j),'Bell roof')
    def key(l, label, i):
        if label in ('sill','eave'):
            return label.title()+' '+('N' if l=='AB' else 'S')+'WE'[i]
        return label[0]+(' upper ' if label[1]=='T' else ' lower ')+str(i+1)
    # Undo crop and magnification in the historical measurement file.
    for l, groups in school.picks.items():
        w,x,y,s,t=school.scans[l]
        scale=sizes[l][0]/w
        for label, picks in groups.items():
            for i, ((a,b),pos) in enumerate(zip(picks,school.locations(l,label,params))):
                k=key(l,label,i)
                if k not in g.points:
                    g.add(k,*pos)
                g.pick(l,k,(x+a/s)*scale,(y+b/t)*scale)
    g.survey({308:'West peak',309:'East peak',338:'Bell roof'},'AB AD O V F N Y M AL AI AJ X')
    # Snow view O, independent south window centres, numbered west to east.
    for i, (a,b) in enumerate([(1067.1,597.9),(1077.8,597.6),(1089.1,597.4),(1099.3,597.6)]):
        g.pick('O','S upper '+str(i+1),a,b)
    return g.spec


def occidental(t):
    u,v,z,h,rail,p,length,floor,deck=t.hotel
    half,e,end,r,post,b=[p[k] for k in ('half','eave','end','ridge','post','offset')]
    from math import radians
    g=Cage(t.runs['S141'],"Occidental Hotel","occidental",(u,v,0),radians(p['rotation']),
           ((end-half)/2,length/2,floor),(end+half,length,e-floor,z-e),
           "Flag peak","J P AV L K","L K AV")
    for k,a,c in [('Left eave',-half,0),('Valley eave',half,0),('Corner',end,0),('Far eave',end,2*r),
                  ('Back left',-half,length),('Back right',half,length)]:
        g.add(k,a,c,e)
    g.add('Flag peak',0,0,z)
    g.add('Rear peak',0,length,z)
    g.add('South peak',end,r,h)
    g.add('Valley',half*(z-h)/(z-e),r,h)
    g.line('Back left','Left eave','Flag peak','Valley eave','Corner','South peak','Far eave','Valley')
    g.line('Valley eave','Valley','South peak')
    g.line('Back left','Rear peak','Back right')
    g.line('Flag peak','Rear peak')
    for side,a,k in [('Left',-half,'Left eave'),('Right',end,'Corner')]:
        g.add(side+' sill',a,0,floor)
        g.add(side+' rail',a-1.27 if a<0 else post,b,rail)
        g.add(side+' post',a-1.27 if a<0 else post,b,floor)
        g.line(k,side+' sill')
        g.line(side+' post',side+' rail')
    g.line('Left rail','Right rail')
    g.line('Left post','Right post')
    g.line('Left sill','Right sill')
    for i,a in enumerate([-2.39,0,2.39,6.05,8.99,11.96]):
        g.add('Front '+str(i+1),a,-.177,deck+(1.275 if i==1 else 1.41))
    for i in range(3):
        g.add('Return '+str(i+1),end+.172,r+1.86*(i-1),deck+1.41)
    for i,a in enumerate([-.95,.95]):
        g.add('Attic '+str(i+1),a,-.17,e+1.985)
    g.add('South attic',end+.182,r,e+1.14)
    g.spec['bands'] = {k:8 for k in g.points if k.startswith(('Front ','Return ')) and k!='Front 2'}
    g.spec['bands'].update({'Attic 1':9,'Attic 2':9})
    for l,obs in hotel.PICKS.items():
        for k,pt in zip(['Left eave','Valley eave','Corner','Far eave'],obs):
            if pt:
                g.pick(l,k,pt[0]*sizes[l][0],pt[1]*sizes[l][1])
    g.survey({263:'Flag peak',284:'South peak',283:'Right rail'},'J P L K')
    # Independent window centres on the two elevations. Use the same
    # numbering as the builder, left to right along the wall.
    for l,groups in {
        'J':{'Attic':[(2996,2100),(3261,2109)]},
        'P':{'Attic':[(1204,351),(1229,351)], 'Front':[(1183,418),(1212,421),(1230,418),(1289,422),(1324,423),(1365,425)],
             'Return':[(1412,427),(1449,428),(1484,433)],'South attic':[(1454,369)]},
        'L':{'Return':[(935,330),(962,331),(988,332)],'South attic':[(962,270)]},
        'K':{'Front':[None,None,None,None,(12,742),(66,744)]}
    }.items():
        for label,obs in groups.items():
            for i,pt in enumerate(obs):
                if pt:
                    g.pick(l,label if len(obs)==1 else label+' '+str(i+1),*pt)
    # AV shows both fronts. These hand picks from the livery panorama
    # stay out of the fit, including the partially obscured front row.
    for k,x,y in [('Flag peak',319,144),('South peak',542,170),('Valley eave',382,220),
                  ('Corner',517,226),('Far eave',574,228),('Attic 1',307,200),('Attic 2',333,201),
                  ('Front 1',285,244),('Front 2',319,250),('Front 3',341,247),('Front 4',404,251),
                  ('Front 6',488,254),('Return 1',523,254),('Return 2',538,254),('Return 3',552,255),
                  ('South attic',540,214)]:
        g.pick('AV',k,1897+x*450/652,752+y*297/431)
    return g.spec


def felker(t):
    W,D,B,Y,A,H,G,E,O=f.W,f.D,f.B,f.Y,f.A,f.H,f.G,f.E,f.O
    n=D/2
    g=Cage(t.runs['S406'],"Felker House","felker",t.peak,0,(W/2,0,-H),
           (W,D,H-E,E),'West peak','AP AQ AL','AQ')
    g.spec['fixedParts']=[2]
    g.spec['locks']=[0,1,2,3,4,5]
    for side,x in [('West',0),('East',W)]:
        g.add(side+' peak',x,0,0)
        g.add(side+' chimney',.52 if not x else W-.54,0,1.01)
        for letter,j in [('N',1),('S',-1)]:
            k=letter+side[0]
            g.add('Eave '+k,x+(O if x else -O),j*(n+.18),-E-.1)
            g.add('Sill '+k,x,j*n,-H)
            g.line(side+' peak','Eave '+k,'Sill '+k)
    g.line('East peak','West peak')
    g.line('Eave NW','Eave NE')
    g.line('Sill NW','Sill NE')
    g.line('Sill NW','Sill SW')
    for k,a,y in [('NW',-B,n+B),('NE',W,n+B),('SW',-B,-n)]:
        g.add('Gallery '+k,a,y,-G)
        g.add('Deck '+k,a,y,-H)
        g.line('Gallery '+k,'Deck '+k)
    for level in ['Gallery ','Deck ']:
        g.line(level+'NE',level+'NW',level+'SW')
    g.add('Ell eave',W+ .18,n-Y-O,-E-.115)
    g.add('Ell sill',W,n-Y,-H)
    g.line('Eave SE','Ell eave','Ell sill','Sill SE')
    g.add('West attic',-.098,0,-E+.775)
    for i in range(3):
        g.add('West '+str(i+1),-.098,(1-i)*2.08,-G+1.355)
    # Peiser close-up measured on the original 1515 x 1021 working copy.
    from fit_felker import measurements
    _,pix=measurements([W,D,E,H,G,B,Y,A,O])
    for k,(x,y) in zip(['East peak','West peak','Eave NE','Eave NW','Eave SE',
                        None,None,'Sill NW','Sill NE',None,None,'Gallery NE','Gallery NW',
                        'Deck NE','Deck NW','Ell eave',None],pix):
        if k:
            g.pick('AP',k,x*sizes['AP'][0]/1515,y*sizes['AP'][1]/1021)
    # Peiser north windows, indexed from the west end. Avoid doors and
    # lower sashes obscured by figures. Use the glass centers in felker.py.
    for j,upper,lower in [(1,511,None),(2,411,412),(4,211,215),(5,111,112)]:
        for name,x,y,h in [('Upper',upper,106,-G+1.4),('Lower',lower,274,-H+1.825)]:
            if x is None:
                continue
            key=f'{name} {j}'
            g.add(key,W*(.2*j-.1),n+.098,h)
            g.pick('AP',key,1160+x*2,740+y*2)
    # The west and east stacks overlap in AQ. Leave that cap unassigned.

    for k,x,y in [('West chimney',2005,520),('East chimney',1109,471)]:
        g.pick('AP',k,x,y)
    for k,x,y in [('West peak',417.6,613.28),('Eave NW',345,651),('West attic',416,637),
                  ('Gallery NW',313,697),('Deck NW',313,753),('Deck SW',477,751),('West 1',381,672),('West 2',415,670)]:
        g.pick('AQ',k,x,y)
    return g.spec


def landmarks(t):
    return {'S000':schoolhouse(t.runs['S000']),'S141':occidental(t),'S406':felker(t)}
