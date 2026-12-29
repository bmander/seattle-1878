"""The mansion at Ninth and University and its tank house, read off photograph CT.

    python3 -m seattle.fits.fit_denny_hotel_east_lawn            prints the places and heights
    python3 -m seattle.fits.fit_denny_hotel_east_lawn --write    and puts them into data/later/denny-hotel-east/lawn.json

The plan of both is that of the sheet of 1893 (UN0439 and UN0438). The camera is that of fit_denny_swale_1892 and stays.
A seam of the sheets runs through the mansion. Its place is off by some 12 pixels across the line of sight, so the plan
is moved to the marks, mostly to the south, since the sheet prints 102 feet from it to the stable in the other direction.
src/later/landmarks/denny-hotel-east-lawn.js builds them.
"""
import json
import sys

import numpy as np
from scipy.optimize import brentq

from seattle.paths import DATA
from seattle.tools.photo_desk import Desk

# Of the mansion: a place on the sheet and the column in which CT has it.
ACROSS = {
    'the axis of the round tower': (507.7, 17.5, 1444.5),
    'the north post of the open gallery': (505.5, 12.7, 1458.5),
    'its south post': (505.5, 8.0, 1469.0),
    'the round porch, north edge': (507.2, 19.3, 1441.0),
}
EAST = -.3          # metres east for each metre south, as the plan is moved
# Rows: name, a place on the sheet, the row of the scan.
MANSION = [('foot', 505.5, 15, 322.3), ('deck', 505.5, 15, 319.0), ('second', 505.5, 10, 309.6), ('eave', 505.5, 10, 299.4),
           ('gable', 505.5, 10.3, 294.8), ('dome', 507.7, 17.5, 284.8), ('spring', 507.7, 17.5, 298.0), ('chimney', 510.5, 12, 280.5)]
TANK = [('foot', 540.7, 19, 320.3), ('top', 541.6, 19, 286.2), ('platform', 541, 19, 283.2), ('tank', 543.5, 19.2, 276.6)]
TANK_WINDOWS = [(359.4, 287.6, 361.8, 292.2), (359.4, 296.0, 361.9, 300.4), (359.5, 304.0, 362.0, 308.3)]


def height(desk, x, y, v):
    return brentq(lambda z: desk.px([[x, y, z]])[0][1]-v, -20, 80)


def work():
    desk = Desk('CT')
    lean = lambda s: {k: desk.px([[x+EAST*s, y-s, 25]])[0][0]-u for k, (x, y, u) in ACROSS.items()}
    south = brentq(lambda s: np.mean(list(lean(s).values())), -5, 15)
    move = [round(EAST*south, 2), round(-south, 2)]
    out = dict(mansion=dict(move=move), tank={})
    out['mansion'] |= {k: round(height(desk, x+move[0], y+move[1], v), 2) for k, x, y, v in MANSION}
    out['tank'] |= {k: round(height(desk, x, y, v), 2) for k, x, y, v in TANK}
    # The west face of the tank house: [north, south] at the foot and at the top, and its windows, on the plane of the map.
    on = lambda u, v, x=541.1: brentq(lambda y: desk.px([[x, y, height(desk, x, 19, v)]])[0][0]-u, -20, 60)
    out['tank']['face'] = [[round(on(1355.8, 319, 540.7), 2), round(on(1367.3, 319, 540.7), 2)], [round(on(1357.4, 287, 541.6), 2), round(on(1363.8, 287, 541.6), 2)]]
    out['tank']['windows'] = [[round((on(1000+a, t)+on(1000+b, t))/2, 2), round(height(desk, 541.1, 19, low), 2), round(on(1000+a, t)-on(1000+b, t), 2), round(height(desk, 541.1, 19, t)-height(desk, 541.1, 19, low), 2)] for a, t, b, low in TANK_WINDOWS]
    return out, lean(south)


if __name__ == '__main__':
    out, left = work()
    for k, d in left.items():
        print(f'{k:38} {d:5.1f} px')
    for k, d in out.items():
        print(k, json.dumps(d))
    if '--write' in sys.argv:
        (DATA/'later/denny-hotel-east/lawn.json').write_text('{\n'+',\n'.join(f'{json.dumps(k)}: {json.dumps(d)}' for k, d in out.items())+'\n}\n')
