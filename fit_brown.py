"""Brown Church, S001. Picks in native scan pixels, relative dimensions in metres.

Run python fit_brown.py to repeat the silhouette fit. The spire is fixed at
Viewfinder 336. Estimate proportions in the local frame of its observed tip
in F and AR so a small camera residual cannot lengthen the entire church.
The editor always uses the original cameras and absolute observations.
"""
from math import radians, tan
import json
from pathlib import Path
import numpy as np

picks = {
    'F': {
        'West louver': (396.7, 367.5), 'South louver': (408.4, 367.4),
        'Cornice N': (388, 355), 'Cornice S': (413, 355),
        'West peak': (339.4, 378.6),
        'South west dormer': (385, 392.5),
        'South east dormer': (407, 393.5),
    },
    'AR': {
        'North louver': (203, 561), 'Cornice N': (218, 547),
        'Cornice E': (188, 547), 'West peak': (342, 583),
        'Eave NW': (344, 617), 'Eave NE': (194, 615),
        'North west dormer': (294, 598), 'North east dormer': (241, 598),
    },
    'W': {'North louver': (133, 490)},
    'AB': {'North louver': (2109, 707)},
    'AC': {'South louver': (1706, 423), 'South west dormer': (1678, 436),
           'South east dormer': (1698, 436)},
}

# Retain the parcel footprint and its bearing. Name cornice corners
# clockwise from the easternmost point in F (SE, SW, NW, NE).
def features(d):
    bell, ridge, eave, r, west, east, v, drop = d
    pts = {'Tip': (0,0,0), 'West peak': (-15.63,0,-ridge),
           'East peak': (1.07,0,-ridge)}
    for key, i, j in [('S',1,-1), ('W',-1,-1), ('N',-1,1), ('E',1,1)]:
        pts['Cornice '+key] = (i*(r+.21),j*(r+.21),-bell)
        name = ('N' if j>0 else 'S') + ('E' if i>0 else 'W')
        pts['Eave '+name] = (-7.28+8.35*i,5.85*j,-eave)
    for name, i, j in [('South',0,-1),('West',-1,0),('North',0,1),('East',1,0)]:
        pts[name+' louver'] = (i*(r+.04),j*(r+.04),-(ridge+bell)/2)
    for name, j in [('North',1),('South',-1)]:
        for end, x in [('west',west),('east',east)]:
            pts[name+' '+end+' dormer'] = (-x,j*v,-drop)
    return pts


def solve():
    from scipy.optimize import least_squares
    photos = json.loads(Path('public/survey/controls.json').read_text())['photos']
    sizes = json.loads(Path('public/survey/thumb/sizes.json').read_text())
    def residuals(d, letters):
        pts = features(d)
        errors = []
        for q in photos:
            l = q['letter']
            if l not in letters:
                continue
            m = next(m for m in q['marks'] if m['i']==336)
            w,h = sizes[l]
            f = .5/tan(radians(q['fov'])/2)
            def pixel(k):
                a,b,z = np.array(q['axes']) @ (np.array(m['xyz']) + pts[k] - q['cam'])
                return np.array([w*(.5+f*a/z),h*(.5-f*q['aspect']*b/z)])
            offset = np.array(m['obs'])*[w,h]-pixel('Tip')
            for k, xy in picks[l].items():
                errors.extend(pixel(k)+offset-xy)
        return np.array(errors)
    initial = [7.4,11.2,15.2,1.6,10,4,4.8,13]
    result = least_squares(residuals, initial, args=(['F','AR'],), loss='soft_l1',
                           bounds=([6,10,14,1,8,2,4,12], [9,12,17,2,12,6,5.4,14]))
    print("Metres", result.x.round(3))
    for l in picks:
        e = residuals(result.x,[l]).reshape(-1,2)
        print(l, 'tip-relative RMS', np.sqrt((e*e).sum()/len(e)).round(2),e.round(1).tolist())

if __name__ == '__main__':
    solve()


def cage(run, tip, dimensions, floor):
    from fit_landmarks import Cage
    import pioneer_place as district
    _, ridge, eave, *_ = dimensions
    g = Cage(run, 'Brown Church', 'church', (*district.local(*tip[:2]),tip[2]),
             -district.angle, (-7.28,0,-floor), (16,11,floor-eave,eave-ridge),
             'Tip', 'F AR AC AB W G Z AV', 'AC AB W G Z AV')
    points = features(dimensions)
    for name, point in points.items():
        g.add(name,*point)
    for end, k, x in [('East','E',.72),('West','W',-15.28)]:
        for side, j in [('N',1), ('S',-1)]:
            g.add('Sill '+side+k,x,5.5*j,-floor)
            g.line(end+' peak', 'Eave '+side+k, 'Sill '+side+k)
    g.line('East peak','West peak')
    for side, letter in [('North','N'),('South','S')]:
        g.line('Eave '+letter+'W','Eave '+letter+'E')
        g.line('Sill '+letter+'W','Sill '+letter+'E')
        for end in ['east','west']:
            key = side+' '+end+' dormer'
            u,v,h = points[key]
            g.add(key+' head',u,v,h+.91)
            g.line(key,key+' head')
    for a,b in zip('SWNE','WNES'):
        g.line('Tip','Cornice '+a,'Cornice '+b)
    for l, obs in picks.items():
        for name,xy in obs.items():
            g.pick(l,name,*xy)
    g.survey({336:'Tip',251:'West peak'}, 'F AR AC AB W G Z AV')
    return g.spec
