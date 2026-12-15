"""First Plymouth, Second Avenue. Local metres from Viewfinder spire 315.

Run python fit_plymouth.py for the vertical fit. The 1884 Sanborn outline
(Second, block 53) gives plan proportions, with its TOWER at the southwest.
The camera and point estimates in the shared survey are never modified.
"""
from math import tan, radians
from pathlib import Path
import json
import numpy as np

# Map at z20, rotated into street axes, ~9.94 pixels/m. The main body
# spans ~150 by 110 pixels. Origin at centre of 32px square marked TOWER.
west, east, south, north = -.7, 14.3, -.7, 10.3
cx, cy = (west+east)/2, (north+south)/2
r = 1.6
plan = [(cx,cy,east-west,north-south), (0,0,2*r,2*r),
        (-.3,8.25,2.6,2.6), (15.15,cy,1.7,6.3)]

# Second and Spring (c. 1902) and Germania Hall (c. 1903). Estimated
# west opening centres, sill heights above floor, glass widths and heights.
# Later views supply proportions only. They have no shared camera solution.
west_lights = {
    'Nave': (west,4.35,.68,1.82,5.59),
    'Tower': (-r,0,.87,1.22,5.07),
}
cap_drop, cap_overhang, cap_thickness = 2.24, .36, .08
# The belfry rooflets sit below the spring of the needle. See
# plymouth_elevations.py for the local comparisons with Olympic Hall.
cornice_drop, gable_drop = 2.28, .61
cornice_radius, gable_depth = 1.98, 2.08
belt_drop, arch_ratio = 5.49, 1.06
cap_depth = west - (plan[2][0]-plan[2][2]/2) + .06
vent_drop, vent_width, vent_height = 3.78, 1.05, 2.10

# Individual picks in the original scan pixels. Both west towers hide
# parts of the main eave. The third north window is partly obscured.
picks = {
    'V': {'East peak': (2213,411), 'Eave NE': (2204,474.5),
          'Eave NW': (2349,476), 'East sash': (2236,488),
          'Middle sash': (2277,488), 'West sash': (2318,487),
          'Spire foot': (2356,410)},
    'F': {'West peak': (20.5,329), 'Spire foot': (38.5,330),
          'South return': (55,366), 'South eave mid': (72,366.5)},
    'AC': {'West peak': (1619,389), 'Spire foot': (1629,389.5)},
    'Z': {'Tip': (94,446), 'Eave NE': (45,498), 'East peak': (46,477)},
}


def features(dim):
    ridge,eave,bell,head = dim
    pts = {'Tip':(0,0,0),'Spire foot':(0,0,-bell),
           'West peak':(west-.35,cy,-ridge),'East peak':(east+.35,cy,-ridge),
           'South return':(r,south-.35,-eave),
           'South eave mid':(cx,south-.35,-eave)}
    for side,x in [('W',west-.35),('E',east+.35)]:
        for edge,y in [('N',north+.35),('S',south-.35)]:
            pts['Eave '+edge+side] = (x,y,-eave)
    for i,name in enumerate(['West','Middle','East']):
        pts[name+' sash'] = (3.04+i*4.48,north+.05,-head)
    return pts


def solve():
    from scipy.optimize import least_squares
    photos = json.loads(Path('public/survey/controls.json').read_text())['photos']
    sizes = json.loads(Path('public/survey/thumb/sizes.json').read_text())
    def errors(d, letters):
        result = []
        for q in photos:
            l = q['letter']
            if l not in letters:
                continue
            m = next(m for m in q['marks'] if m['i']==315)
            w,h = sizes[l]
            f = .5/tan(radians(q['fov'])/2)
            def pixel(p):
                a,b,z = np.array(q['axes']) @ (np.array(m['xyz']) + p - q['cam'])
                return np.array([w*(.5+f*a/z),h*(.5-f*q['aspect']*b/z)])
            offset = np.array(m['obs'])*[w,h]-pixel((0,0,0))
            for k,xy in picks[l].items():
                result.extend(pixel(features(d)[k])+offset-xy)
        return np.array(result)
    fit = least_squares(errors, [8,15,8,16], args=(['F','V'],),loss='soft_l1')
    print('Ridge, eave, spire foot, window head below 315 (m)',fit.x.round(3))
    for l in ['V','F','AC']:
        print(l, 'tip-relative offsets (px)',errors(fit.x,[l]).reshape(-1,2).round(1))


if __name__ == '__main__':
    solve()


def cage(run, tip, dimensions, floor):
    from fit_landmarks import Cage
    import pioneer_place as district
    ridge,eave,bell,_ = dimensions
    g = Cage(run, 'Plymouth Church', 'plymouth', (*district.local(*tip[:2]),tip[2]),
             -district.angle, (cx,cy,-floor), (east-west,north-south,floor-eave,eave-ridge),
             'Tip', 'V F AC G Z', 'AC G Z')
    for name,xyz in features(dimensions).items():
        g.add(name,*xyz)
    for end,x in [('West',west),('East',east)]:
        for side,y in [('N',north),('S',south)]:
            k = side+end[0]
            g.add('Sill '+k,x,y,-floor)
            g.line(end+' peak','Eave '+k,'Sill '+k)
    g.line('West peak','East peak')
    g.line('Eave NW','Eave NE')
    g.line('South return','South eave mid','Eave SE')
    for j,side in enumerate(['SW','SE','NE','NW']):
        x,y = (-r if j in (0,3) else r),(-r if j<2 else r)
        g.add('Bell '+side,x/r*cornice_radius,y/r*cornice_radius,-bell-cornice_drop)
        g.add('Base '+side,x,y,-floor)
        g.line('Bell '+side,'Base '+side)
    for side,x,y,a,b in [('W',-r,0,'SW','NW'),('S',0,-r,'SW','SE'),
                         ('E',r,0,'SE','NE'),('N',0,r,'NW','NE')]:
        k = 'Bell gable '+side
        g.add(k,x/r*gable_depth,y/r*gable_depth,-bell-gable_drop)
        g.line('Bell '+a,k,'Bell '+b)
        g.line('Tip',k)
    # Offer the two front openings and north cap for future picks.
    for label,(x,y,z,w,h) in west_lights.items():
        g.add(label+' glass head',x-.05,y,z+h-floor)
        g.add(label+' glass sill',x-.05,y,z-floor)
        g.line(label+' glass head',label+' glass sill')
    nx,ny,w,d = plan[2]
    g.add('North cap',nx-w/2-cap_overhang,ny,-ridge-cap_drop+cap_thickness)
    for l,obs in picks.items():
        for name,xy in obs.items():
            g.pick(l,name,*xy)
    g.survey({315:'Tip'}, 'F V AC G')
    return g.spec
