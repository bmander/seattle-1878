"""The cameras of the other photographs that look over the valley of BY.

    python3 -m seattle.fits.fit_valley_others            prints the corrections
    python3 -m seattle.fits.fit_valley_others store      writes them to data/cameras.json

CL looks from First Hill to the north-west, CB and CN from Denny Hill to the south-east,
BZ and CT from Denny Hill as well. CL and CN are right as Viewfinder solved them. The corners
of houses on the Sanborn map of 1888 are here to check that, across the print only.

CB, BZ and CT were raised to clear the ground of the walk near the camera, and that puts
the valley 3 to 25 px too low in them. Here they go back to the height of the photograph.
BZ and CT need nothing else. CB also gets a small turn, a roll and a longer lens, from its
marks and the corners. The page cannot take the entry of CB as it is: from there the camera
looks at the underside of the hill of the walk. BZ can, with a `near` of 30 m.
"""
import json
import sys

import numpy as np
from scipy.optimize import least_squares

from seattle.cameras import store
from seattle.fits.fit_valley import Later
from seattle.paths import DATA

# Plan of 1888, height in the picture, column of the scan at its size in photographs.json.
CORNERS = {
    'CL': [
        ('house on Marion near Eighth, southwest', 345.3, -311.6, 20.5, 967), ('the same, southeast', 353.3, -311.6, 20.5, 1015),
        ('the same, northeast', 353.3, -303.6, 20.5, 1072),
        ('708 Marion, southwest', 294.3, -295.3, 20, 817), ('the same, southeast', 306.8, -295.6, 20, 879),
        ('the same, northeast', 306.9, -290.1, 20, 914),
        ('703 Madison, northeast', 291.8, -246.3, 21, 1090),
        ('911 Eighth, southeast', 358.2, -278.8, 23, 1288), ('the same, northeast', 358.3, -272.3, 23, 1336),
        ('723 Madison, northeast', 360.9, -249.7, 23, 1484),
        ('722 Madison, southwest', 351.5, -217.8, 22, 1572), ('the same, southeast', 358.0, -218.0, 22, 1630),
        ('the same, end of the rear wing', 358.7, -202.0, 21, 1696),
        ('1013 Eighth, southeast', 357.8, -184.9, 20, 1764),
        ('kindergarten, southwest', 249.8, -82.8, 11, 1543), ('the same, southeast', 261.8, -83.2, 11, 1597),
    ],
    'CB': [
        ('1209 Seventh, northeast', 264.2, -.4, 6, 412), ('1207 Seventh, southwest', 254.7, -16.3, 8, 452),
        ('kindergarten, northeast', 262.0, -77.2, 13, 473), ('the same, northwest', 250.0, -76.8, 13, 503),
        ('605 University, northeast', 206.2, 32.2, 4, 545), ('601 University, southwest', 191.1, 22.4, 5, 598),
        ('1211 Sixth, northeast', 165.5, -8.7, 8, 682), ('the same, southwest', 154.9, -13.7, 8, 715),
        ('1408 Fifth, northeast', 109.1, 201.0, -8, 762), ('the same, southwest', 99.7, 194.2, -8, 803),
    ],
    'CN': [
        ('1209 Seventh, northeast', 264.2, -.4, 6, 545), ('1207 Seventh, southwest', 254.7, -16.3, 8, 581),
        ('605 University, northeast', 206.2, 32.2, 4, 603), ('601 University, southwest', 191.1, 22.4, 5, 649),
        ('1211 Sixth, northeast', 165.5, -8.7, 8, 729), ('the same, southwest', 154.9, -13.7, 8, 758),
        ('1408 Fifth, northeast', 109.1, 201.0, -8, 552), ('the same, southwest', 99.7, 194.2, -8, 594),
    ],
    'BZ': [], 'CT': [],
}
# The peak of the university stands 7 px beside its place in CB.
ASTRAY = {340}
CHECKED, LOWERED = ('CL', 'CN'), ('BZ', 'CT')


def solve(record, corners):
    keep = [m['i'] not in ASTRAY for m in record['marks']]
    start = np.zeros(7)
    start[2] = -(record.get('lift') or 0)
    plan, columns = np.array([c[1:4] for c in corners]).reshape(-1, 3), np.array([c[4] for c in corners])

    def errors(p):
        camera = Later(record, p)
        marks = camera.strays()[keep]*record['size'][0]/900/3
        held = (p-start)/[15, 15, 4, .05, .05, .05, .05]
        return np.concatenate([(camera.project(plan)[:, 0]-columns)/5 if len(plan) else [], marks.ravel(), held])
    found = least_squares(errors, start, loss='soft_l1')
    return found.x, np.sqrt(np.diag(np.linalg.inv(found.jac.T@found.jac)))


def main():
    records = {q['letter']: q for q in json.loads((DATA/'later/photographs.json').read_text())['photos']}
    cameras, spreads = {}, {}
    for letter, corners in CORNERS.items():
        record = records[letter]
        if letter in CHECKED:
            found, spread = np.zeros(7), np.zeros(7)
        elif letter in LOWERED:
            found, spread = np.array([0, 0, -record['lift'], 0, 0, 0, 0], float), np.zeros(7)
        else:
            found, spread = solve(record, corners)
        camera = Later(record, found)
        if letter not in CHECKED:
            cameras[letter], spreads[letter] = camera, spread
        print(letter, 'at', camera.position.round(2).tolist(), 'correction', found.round(5).tolist(), 'spread', spread.round(3).tolist())
        for name, *place, column in corners:
            print(f'   {name:42} {camera.project(place)[0, 0]-column:6.1f} px across')
        for m, before, after in zip(record['marks'], Later(record).strays(), camera.strays()):
            print(f"   {m['name'][:42]:42} {after[0]:6.1f} {after[1]:6.1f}   before {before[0]:6.1f} {before[1]:6.1f}")
    if 'store' in sys.argv:
        store(cameras, spreads, {})


if __name__ == '__main__':
    main()
