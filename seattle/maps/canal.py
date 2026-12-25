"""The canal survey of 1895 on the ground of the walk.

    python3 -m seattle.maps.canal                      fetch the sheets, print how well the grid fits each
    python3 -m seattle.maps.canal draw x0 y0 x1 y1     write build/canal.png, the sheets over a part of the walk
    python3 -m seattle.maps.canal place sheet u v ...  the places of pixels of a sheet

The United States Engineers surveyed the way of the ship canal from the Sound over Salmon Bay to
Lake Washington in 1895. The City Engineer traced it in 1904 and 1905 on eleven sheets, with tide
lines, contours of two feet, tracks and buildings. The Museum of History & Industry has the blueprints.
Each sheet has crosses every thousand feet of the survey's own grid, north up. The grid was laid on
the Sanborn sheets of 1893 by the corners of Third and First Avenue West on Shilshole and Ballard
Avenue. The mills of 1893 then lie on those of the survey within 3 m from Stimson to West Coast.
"""
import subprocess
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from seattle.paths import ROOT

CACHE = ROOT/'far-cache/canal'
# The place of 10,000 east and 8,000 north, and the turn of the walk's grid from the compass.
EAST, NORTH, TURN = 281., 6945.7, np.radians(32.5)
FOOT = .3048
# Number at the museum, inner frame in pixels and crosses [u, v, thousands east, thousands north].
SHEETS = {
    1: (13407, (125, 68, 1130, 878), [(182, 201, 1, 14), (507, 201, 2, 14), (182, 530, 1, 13), (507, 529, 2, 13), (836, 529, 3, 13), (182, 857, 1, 12), (507, 857, 2, 12), (836, 857, 3, 12)]),
    2: (13396, (120, 62, 1130, 880), [(361, 379, 3, 11), (687, 378, 4, 11), (1012, 377, 5, 11), (361, 706, 3, 10), (687, 705, 4, 10), (1012, 703, 5, 10)]),
    3: (13391, (125, 60, 1128, 876), [(143, 278, 5, 10), (470, 278, 6, 10), (797, 278, 7, 10), (143, 606, 5, 9), (470, 606, 6, 9), (797, 606, 7, 9), (1122, 606, 8, 9)]),
    4: (13405, (134, 58, 1130, 862), [(181, 467, 8, 9), (510, 467, 9, 9), (828, 467, 10, 9), (181, 791, 8, 8), (508, 791, 9, 8), (830, 791, 10, 8), (510, 144, 9, 10)]),
    5: (13397, (138, 62, 1130, 870), [(193, 107, 9, 8), (193, 433, 9, 7), (517, 433, 10, 7), (845, 107, 11, 8), (845, 433, 11, 7), (193, 757, 9, 6), (515, 757, 10, 6), (845, 757, 11, 6)]),
    6: (13408, (130, 66, 1145, 880), [(169, 342, 9, 5), (494, 342, 10, 5), (822, 342, 11, 5), (169, 671, 9, 4), (494, 671, 10, 4)]),
    7: (13406, (97, 68, 1130, 898), [(184, 255, 11, 9), (518, 253, 12, 9), (518, 588, 12, 8), (853, 585, 13, 8), (184, 588, 11, 8)]),
    8: (13394, (125, 62, 1138, 868), [(218, 211, 12, 7), (546, 211, 13, 7), (214, 538, 12, 6), (546, 538, 13, 6), (210, 866, 12, 5), (537, 868, 13, 5)]),
    9: (13413, (132, 58, 1138, 870), [(152, 207, 13, 5), (152, 531, 13, 4), (484, 531, 14, 4)]),
}


def scan(sheet):
    path = CACHE/f'{sheet}.jpg'
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        url = f'https://digitalcollections.lib.washington.edu/digital/iiif/imlsmohai/{SHEETS[sheet][0]}/full/full/0/default.jpg'
        subprocess.run(['curl', '-fsSL', '--retry', '2', url, '-o', str(path)], check=True)
    return np.asarray(Image.open(path).convert('RGB'), float)


def grid(sheet):
    """From thousands of feet, east and north, to pixels, and the largest miss of a cross."""
    p = np.array(SHEETS[sheet][2], float)
    m = np.c_[p[:, 2:], np.ones(len(p))]
    a = np.linalg.lstsq(m, p[:, :2], rcond=None)[0]
    return a, np.abs(m@a-p[:, :2]).max()


def place(sheet, u, v):
    """The place in the walk of a pixel of a sheet."""
    a = grid(sheet)[0]
    e, n = (np.linalg.solve(a[:2].T, np.array([u, v])-a[2])-(10, 8))*1000*FOOT
    c, s = np.cos(TURN), np.sin(TURN)
    return EAST+c*e+s*n, NORTH-s*e+c*n


def draw(x0, y0, x1, y1, metre=1.4):
    """The sheets over a part of the walk, y up."""
    x, y = np.meshgrid(np.arange(x0, x1, 1/metre), np.arange(y1, y0, -1/metre))
    c, s = np.cos(TURN), np.sin(TURN)
    e, n = c*(x-EAST)-s*(y-NORTH), s*(x-EAST)+c*(y-NORTH)
    at = np.stack([10+e/FOOT/1000, 8+n/FOOT/1000, np.ones_like(e)], -1)
    out = np.zeros((*x.shape, 3))
    for sheet, (_, frame, _) in SHEETS.items():
        u, v = np.moveaxis(at@grid(sheet)[0], -1, 0)
        on = (u > frame[0]+4) & (u < frame[2]-4) & (v > frame[1]+4) & (v < frame[3]-4)
        if on.any():
            page = scan(sheet)
            out[on] = np.stack([map_coordinates(page[..., k], [v[on], u[on]], order=1) for k in range(3)], -1)
    return Image.fromarray(out.astype('u1'))


if __name__ == '__main__':
    command, *rest = sys.argv[1:] or ['fit']
    if command == 'draw':
        (ROOT/'build').mkdir(exist_ok=True)
        draw(*map(float, rest)).save(ROOT/'build/canal.png')
    elif command == 'place':
        for u, v in zip(rest[1::2], rest[2::2]):
            print(*np.round(place(int(rest[0]), float(u), float(v)), 1))
    else:
        for sheet in SHEETS:
            scan(sheet)
            print(sheet, 'crosses within', round(grid(sheet)[1], 1), 'px')
