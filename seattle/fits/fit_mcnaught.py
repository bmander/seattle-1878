"""The house of James McNaught at Fourth and Spring, from the photographs that look over it.

    python3 -m seattle.fits.fit_mcnaught       prints the place, the sizes and how far each mark is off

The model was drawn on the map of 1893, and no photograph had a say in its place. Here the place, the
heights and the tower are free. U and GU look down Fourth from Denny Hill and give the place across the
street. CD looks up from the bay and alone gives the place along it, for CF sees little of the house. CE and CM look over the house from First Hill.
Their cameras stay as they are but for a small turn, AIM, for a distant house shows every fault of a
camera that was fitted to nearer things. The picture of the Rainier Club that Boyd and Braas took from the
corner (UW imlsmohai/2794) has a free camera. It holds the shape, and never the place.

The sizes start from the map of 1893 and may leave it by the amounts in K. No map has a say in the place, so the
map of 1888, which has the house further north than the others, is a test of it.

The frame is that of the model: u runs south, v east, z up from the first floor. src/later/landmarks/mcnaught-mansion.js
is built with the sizes found here.
"""
import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import project
from seattle.tools.photo_desk import Desk

AT, FLOOR = np.array([22., -164.]), 1.9  # the record before this fit. FLOOR is held, for heights count from it
CLUB = (454, 630)
# Name: first guess and how far it may lie from it.
K = dict(
    east=(0, 6), north=(0, 6), twist=(0, .001),  # left free it turns by 1.3 ± 1.1 degrees, so it is held square to the street
    tower_u=(2.6, .6), tower_v=(-9.6, .6), tower_wide=(4.9, .8), tower_deep=(4.8, .8), tower_eave=(14, 2.5), tower_out=(.75, .25),
    crown=(19.8, 3), crown_half=(1.1, .4), front=(-9.5, .4), main_north=(-6.6, .4), main_south=(11.5, .4), wing_north=(-11.2, .5),
    wing_west=(-4, .4), main_east=(4.3, .5), eave=(8.3, 1.2), out=(.75, .2), deck=(12.3, 1.5), deck_in=(3.4, 1),
    chimney_u=(-.9, 2), chimney_v=(-4, 2), chimney_top=(13.3, 2), south_chimney_u=(9.4, 2), south_chimney_v=(1.4, 2), south_chimney_top=(13, 2),
    gable_u=(-3.15, .6), gable=(11.1, 1), gable_v=(-10.9, .5))
AIM = dict(U=1, GU=2, CD=3, CF=3, CE=2.5, CM=2.5)  # pixels
# Mark: pixel of the scan (None where it says nothing) and how well it is read.
MARKS = dict(
    U={'crown': (1166.3, 391, 1.2), 'tower wall NW': (1178.5, None, 1.2), 'main wall NW': (1150.7, None, 1.2), 'wing wall NW': (1110.3, None, 1.2),
       'main eave NW': (1157, 458, 1.5), 'wing eave NW': (1116, 458.5, 1.8), 'main deck NW': (1147, 439.5, 2), 'wing deck NW': (1103, 440, 2), 'chimney': (1144.5, 420, 1.5),
       'south chimney': (1128.7, 421, 1.5)},
    GU={'crown': (593, 168, 1.5), 'main deck NW': (576.5, 203.5, 2), 'wing deck NW': (547.5, 204, 2.5), 'main eave NW': (None, 216, 1.5), 'chimney': (574.2, 190, 2),
        'south chimney': (563.3, 189, 2)},
    CD={'crown': (959.5, 297.3, 1.2), 'tower eave NW': (941, 335.5, 1.5), 'tower wall NW': (944, None, 1.8), 'tower wall SW': (966.8, None, 1.5),
        'south chimney': (1000.3, 325.5, 1.5), 'main deck SW': (1003, 339, 3), 'main deck SE': (1027, 343, 2.5)},
    CF={'crown south': (881, 189.5, 1.5), 'south chimney': (893.8, 201.5, 1.5)},
    CE={'crown': (713.6, 643.7, 1.2), 'main wall SW': (703.8, None, 1.2), 'main wall SE': (745, None, 2), 'chimney': (734.3, 659, 1.5),
        'main eave SW': (None, 680, 1.2), 'main deck SW': (None, 667.5, 1.2)},
    CM={'crown': (855.7, 255.7, 1.2), 'main wall SW': (846, None, 1.2), 'main wall SE': (884.5, None, 2), 'chimney': (873, 269.8, 1.5),
        'main eave SW': (None, 288, 1.2), 'main deck SW': (None, 278.3, 1.2)},
    club={'crown NW': (280, 110, 1.5), 'crown SW': (299, 114, 1.5), 'crown NE': (268, 120, 2), 'tower eave NW': (275.5, 183, 2), 'tower eave SW': (341.5, 197, 2),
          'tower eave NE': (232, 211, 2.5), 'tower wall NW': (272, 230, None), 'tower wall SW': (329, 230, None), 'gable': (223, 230, 1.5), 'chimney': (214, 202, 2.5),
          'main eave NW': (158, 247, 2), 'main eave SW': (393.5, 282, 2), 'main deck NW': (176, 215, 2), 'main wall NW': (163.5, 280, None), 'main wall SW': (379.5, 300, None),
          'wing eave NW': (59, 261, 2.5), 'wing deck NW': (84, 230.5, 2.5), 'wing wall NW': (67.5, 290, None)})


def points(k):
    """Marks in the frame of the model. A wall is given at the height of the main eave."""
    k = {n: v for n, v in zip(K, k)}
    p = {}
    n, s = k['tower_u']-k['tower_wide']/2, k['tower_u']+k['tower_wide']/2
    w, e = k['tower_v']-k['tower_deep']/2, k['tower_v']+k['tower_deep']/2
    for name, (u, v, a, b) in dict(NW=(n, w, -1, -1), SW=(s, w, 1, -1), NE=(n, e, -1, 1)).items():
        p['tower wall '+name] = u, v, k['tower_eave']-2
        p['tower eave '+name] = u+a*k['tower_out'], v+b*k['tower_out'], k['tower_eave']
        p['crown '+name] = k['tower_u']+a*k['crown_half'], k['tower_v']+b*k['crown_half'], k['crown']
    p['crown'] = k['tower_u'], k['tower_v'], k['crown']
    p['crown south'] = k['tower_u']+k['crown_half'], k['tower_v'], k['crown']
    o, i = k['out'], k['deck_in']
    for name, u, v, a, b in (('main NW', k['main_north'], k['front'], -1, -1), ('main SW', k['main_south'], k['front'], 1, -1),
                             ('main SE', k['main_south'], k['main_east'], 1, 1), ('wing NW', k['wing_north'], k['wing_west'], -1, -1)):
        block, corner = name.split()
        p[f'{block} wall {corner}'] = u, v, k['eave']-1.5
        p[f'{block} eave {corner}'] = u+a*o, v+b*o, k['eave']
        p[f'{block} deck {corner}'] = u-a*i*(1 if block == 'main' else .6), v-b*i*(1 if block == 'main' else .6), k['deck']
    p['chimney'] = k['chimney_u'], k['chimney_v'], k['chimney_top']
    p['south chimney'] = k['south_chimney_u'], k['south_chimney_v'], k['south_chimney_top']
    p['gable'] = k['gable_u'], k['gable_v'], k['gable']
    return p


def scene(k, p):
    """From the frame of the model to the scene. The house turns about its middle."""
    east, north, twist = k[:3]
    u, v, z = np.array(p, float).T
    x, y = v, -u
    return np.c_[AT[0]+east+x*np.cos(twist)-y*np.sin(twist), AT[1]+north+x*np.sin(twist)+y*np.cos(twist), z+FLOOR]


def solve(leave=(), hold=False):
    views = [v for v in AIM if v not in leave]
    desks = {v: Desk(v) for v in views}
    first, loose = np.array(list(K.values()), float).T
    n = len(K)

    def errors(q, whole=False):
        k, aim, club = q[:n], q[n:n+2*len(views)].reshape(-1, 2), q[n+2*len(views):]
        p, out, told = points(k), [*(k-first)/loose, *(aim/np.array([[AIM[v]] for v in views])).ravel()], {}
        # A free camera of the club: it stands at the corner of the streets, some 1.6 m over the ground.
        for v in [*views, 'club']:
            names = list(MARKS[v])
            at = scene(k, [p[m] for m in names])
            seen = project(club[:7], at, CLUB, (.5, club[7])) if v == 'club' else desks[v].px(at)+aim[views.index(v)]
            for m, (a, b) in zip(names, seen):
                u, h, sure = MARKS[v][m]
                off = (0 if u is None else a-u), (0 if h is None or sure is None else b-h)
                told[v, m] = off
                out += [o/(sure or 1.5) for o in off]
        # The photographer kept the plate upright and raised the lens, so the horizon lies below the middle of the picture.
        out += [club[4]/.01, club[5]/.01, (club[7]-.7)/.2]
        return told if whole else np.array(out)
    eye = np.array([-12., -140, 0])
    ahead = np.array([18., -164, 8])-eye
    start = np.r_[first, np.zeros(2*len(views)), eye, np.arctan2(ahead[1], ahead[0]), .0, 0, 600, .7]
    scale = np.r_[loose, np.ones(2*len(views)), 5, 5, 3, .2, .05, .05, 150, .1]
    fit = least_squares(errors, start, x_scale=scale, loss='soft_l1', f_scale=2, max_nfev=400)
    spread = np.sqrt(np.diag(np.linalg.pinv(fit.jac.T@fit.jac)))
    return fit.x[:n], spread[:n], fit.x[n:n+2*len(views)].reshape(-1, 2), views, errors(fit.x, True), fit.x[-8:]


def main():
    k, spread, aim, views, told, club = solve()
    print('The house, in metres (the first two from', *AT, '):')
    for name, v, s in zip(K, k, spread):
        print(f'  {name:13}{v:8.3f} ±{s:.3f}   was {K[name][0]}')
    for v, a in zip(views, aim):
        print(f'{v}: turned by', *a.round(1), 'px.', ', '.join(f'{m} {o[0]:+.1f} {o[1]:+.1f}' for (w, m), o in told.items() if w == v))
    print('club: eye', club.round(2).tolist(), ', '.join(f'{m} {o[0]:+.1f} {o[1]:+.1f}' for (w, m), o in told.items() if w == 'club'))
    print('Without one photograph at a time, east and north:')
    for v in views:
        q, s, *_ = solve((v,))
        print(f'  {v}: {q[0]:+.2f} {q[1]:+.2f} ±{s[0]:.2f} {s[1]:.2f}')


if __name__ == '__main__':
    main()
