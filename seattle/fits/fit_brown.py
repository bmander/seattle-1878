"""Brown Church, S001. Picks in native scan pixels, relative dimensions in metres.

Run python3 -m seattle.fits.fit_brown to repeat the silhouette fit. F and AR fix the deck,
the eave, the tower and the dormers. They agree when the whole church stands
0.9 m north of Viewfinder 336, whose nine sightlines miss each other by up to
ten pixels. F shows the spire 4.6 pixels left of the surveyed point.
The editor always uses the original cameras and absolute observations.
"""
import numpy as np
from seattle.cameras import Camera

tip = (-226.8, -204.25, -15.99)  # Viewfinder 336
picks = {
    'F': {
        'Deck NW': (322.5, 379.8), 'Deck SW': (361.7, 377.9), 'Deck SE': (424.9, 381.2),
        'Eave NW': (313.4, 404.7), 'Eave SE': (430, 405.5),
        'Cornice N': (386.8, 355.5), 'Cornice S': (403.8, 355.2), 'Cornice E': (416.4, 355.5),
        'West louver': (396.9, 367.2), 'South louver': (408.5, 367.2),
        'South west dormer': (384.8, 390.8), 'South east dormer': (406.9, 391.2),
    },
    'AR': {
        'Deck NW': (341, 581), 'Deck NE': (193, 581), 'Eave NW': (350, 617),
        'North louver': (203, 561), 'North west dormer': (293, 598), 'North east dormer': (241.5, 598),
    },
    'W': {'North louver': (133, 490)},
    'AB': {'North louver': (2109, 707)},
    'AC': {'South louver': (1706, 423), 'South west dormer': (1678, 436),
           'South east dormer': (1698, 436)},
}
start = (-15.4, .9, 3.5, 11.2, .8, 15, 1.3, 7.4, 10, 4.4)


# Name the corners of the tower's cornice clockwise from the east as F has
# them: E is the southeast corner, S the southwest, N the northwest, B hidden.
def features(d):
    west, east, half, deck, out, eave, r, bell, far, near = d
    pts = {'Tip': (0,0,0)}
    for name, x, i, j in [('NW',west,-1,1),('SW',west,-1,-1),('SE',east,1,-1),('NE',east,1,1)]:
        pts['Deck '+name] = (x, j*half, -deck)
        pts['Eave '+name] = (x+i*out, j*(half+out), -eave)
    for key, i, j in [('E',1,-1),('S',-1,-1),('N',-1,1),('B',1,1)]:
        pts['Cornice '+key] = (i*(r+.24), j*(r+.24), -bell)
    for name, i, j in [('South',0,-1),('West',-1,0),('North',0,1),('East',1,0)]:
        pts[name+' louver'] = (i*(r+.04), j*(r+.04), -8.95)
    for name, j in [('North',1),('South',-1)]:
        for end, x in [('west',far),('east',near)]:
            pts[name+' '+end+' dormer'] = (-x, j*(half+.42), -12.95)
    return pts


def solve():
    """The dimensions and where the spire stands from 336."""
    from scipy.optimize import least_squares
    views = {l: Camera(l) for l in picks}
    seen = {l: dict(p) for l, p in picks.items()}
    for l in ('F', 'AR'):
        seen[l]['Tip'] = views[l].sighted(336)
    def residuals(p, letters):
        pts = features(p[3:])
        return np.concatenate([views[l].project(np.array(tip)+p[:3]+pts[k])-xy
                               for l in letters for k, xy in seen[l].items()])
    result = least_squares(residuals, (0,0,0)+start, args=(['F','AR'],), loss='soft_l1')
    print("Spire from 336", result.x[:3].round(2), "Metres", result.x[3:].round(2))
    for l in picks:
        e = residuals(result.x, [l]).reshape(-1,2)
        print(l, 'RMS', np.sqrt((e*e).sum()/len(e)).round(2), e.round(1).tolist())


if __name__ == '__main__':
    solve()


def cage(run, tip, dimensions, floor):
    from seattle.fits.fit_landmarks import Cage
    from seattle.builders import pioneer_place as district
    west, east, half, deck, out, eave, *_ = dimensions
    middle = (west+east)/2
    g = Cage(run, 'Brown Church', 'church', (*district.local(*tip[:2]),tip[2]),
             -district.angle, (middle,0,-floor), (east-west+1,2*half+1,floor-eave,eave-deck),
             'Tip', 'F AR AC AB W G Z', 'AC AB W G Z')
    points = features(dimensions)
    for name, point in points.items():
        g.add(name,*point)
    for name, x, j in [('NW',west-.5,1),('SW',west-.5,-1),('SE',east+.5,-1),('NE',east+.5,1)]:
        g.add('Sill '+name, x, j*(half+.5), -floor)
        g.line('Deck '+name, 'Eave '+name, 'Sill '+name)
    for row in ('Deck', 'Eave', 'Sill'):
        g.line(*(row+' '+k for k in ('NW','SW','SE','NE','NW')))
    for side in ('North','South'):
        for end in ('east','west'):
            key = side+' '+end+' dormer'
            u,v,h = points[key]
            g.add(key+' head',u,v,h+1.3)
            g.line(key,key+' head')
    for a,b in zip('ESNB','SNBE'):
        g.line('Tip','Cornice '+a,'Cornice '+b)
    for l, obs in picks.items():
        for name,xy in obs.items():
            g.pick(l,name,*xy)
    g.survey({336:'Tip'}, 'F AR AC AB W G Z')
    return g.spec
