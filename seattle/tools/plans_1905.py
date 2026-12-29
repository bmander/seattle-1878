"""The Sanborn map of 1904 and 1905 on the ground of the scene, for the town after the map of 1893.

    python3 -m seattle.tools.plans_1905 scan 2 136 out.jpg [50]          one sheet as the Library of Congress has it, in percent of its size.
                                                                         The four volumes: 1 the south end (1904), 2 the middle, 3 and 4 the north.
                                                                         `titl`, `ind1` … in place of the number give the title and the index
    python3 -m seattle.tools.plans_1905 sheet -265 170 45 480 out.jpg    a piece of the scene from the sheets that are tied, north of the plat up
    python3 -m seattle.tools.plans_1905 at 2-136 69 857,697              a pixel of a tied block, at 25 percent, in the scene
    python3 -m seattle.tools.plans_1905 ties                             the misses of the ties

The sheets draw the blocks to scale, 50 feet to an inch, and the streets wider than they are, so every block is tied by
itself. `data/later/plans-1905.json` has for each its box on the scan at 25 percent and its corners as [across, down, x, y],
in those pixels and in metres of the scene. To add one, read three corners or more off the sheet and off
`seattle.maps.footprints sheet 1893`.
"""
import json
import subprocess
import sys

import cv2
import numpy as np

from seattle.paths import BUILD, DATA

TIES = DATA/'later/plans-1905.json'
SCAN = 'https://tile.loc.gov/image-services/iiif/service:gmd:gmd428m:g4284m:g4284sm:g4284sm_g0931519{year}0{volume}:09315_0{volume}_19{year}-{sheet}/full/pct:{percent}/0/default.jpg'


def scan(volume, sheet, percent=50):
    file = BUILD/f'plans1905/{volume}-{sheet}-{percent}.jpg'
    if not file.exists():
        file.parent.mkdir(parents=True, exist_ok=True)
        name = f'{int(sheet):04}' if str(sheet).isdigit() else sheet
        url = SCAN.format(volume=volume, year='04' if int(volume) == 1 else '05', sheet=name, percent=percent)
        subprocess.run(['curl', '-sS', '-f', '-m', '120', '--retry', '3', '-o', str(file), url], check=True)
    return cv2.imread(str(file))


def ways():
    """For each tied block its sheet, its box, the way from pixels at 25 percent to the scene, and the misses of its ties in metres."""
    found = {}
    for key, block in json.loads(TIES.read_text()).items():
        p = np.array(block['ties'], float)
        # One scale and a turn, for the paper has no more. Down on the paper is south.
        u, v, one, none = p[:, 0], p[:, 1], np.ones(len(p)), np.zeros(len(p))
        a = np.vstack([np.c_[u, v, one, none], np.c_[-v, u, none, one]])
        c, s, x, y = np.linalg.lstsq(a, np.r_[p[:, 2], p[:, 3]], rcond=None)[0]
        way = np.array([[c, s, x], [s, -c, y]])
        found[key] = key.split()[0], block['box'], way, p[:, 2:]-np.c_[u, v, one] @ way.T
    return found


def place(key, points):
    """Pixels of a tied block, at 25 percent, in the scene."""
    return np.c_[np.array(points, float).reshape(-1, 2), np.ones(len(np.array(points, float).reshape(-1, 2)))] @ ways()[key][2].T


def flat(x0, y0, x1, y1, wide=1500, percent=50):
    """A piece of the scene as a picture, and its pixels to the metre."""
    k = wide/(x1-x0)
    size = wide, round((y1-y0)*k)
    out = np.full((size[1], size[0], 3), 255, np.uint8)
    for sheet, (l, t, r, b), way, _ in ways().values():
        s = percent/25
        image = scan(*sheet.split('-'), percent)[round(t*s):round(b*s), round(l*s):round(r*s)]
        full = np.vstack([way, [0, 0, 1]]) @ np.array([[1/s, 0, l], [0, 1/s, t], [0, 0, 1]])
        to = np.array([[k, 0, -k*x0], [0, -k, k*y1], [0, 0, 1]]) @ full
        out = np.minimum(out, cv2.warpPerspective(image, to, size, flags=cv2.INTER_AREA, borderValue=(255, 255, 255)))
    return out, k


if __name__ == '__main__':
    what, *rest = sys.argv[1:] or sys.exit(__doc__)
    if what == 'scan':
        cv2.imwrite(rest[2], scan(rest[0], rest[1], *map(int, rest[3:4])))
    elif what == 'sheet':
        cv2.imwrite(rest[4], flat(*map(float, rest[:4]))[0])
    elif what == 'at':
        print(place(' '.join(rest[:2]), list(map(float, rest[2].split(',')))).round(1).tolist())
    else:
        for key, (_, _, way, miss) in ways().items():
            print(key, 'metres to a pixel', np.hypot(*way[:, 0]).round(4), 'misses', np.hypot(*miss.T).round(1).tolist())
