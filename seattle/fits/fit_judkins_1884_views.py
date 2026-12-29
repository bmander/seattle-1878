"""The cameras of GU and GV, sharper scans of the left part of CP and of CN, from houses measured in U and CO.

    python3 -m seattle.fits.fit_judkins_1884_views            the solutions
    python3 -m seattle.fits.fit_judkins_1884_views FOLDER     the same, and the entries GU and GV of the walk

FOLDER holds the two pictures of Paul Dorpat's site as gu.jpg and gv.jpg, see SOURCE. GU covers the left half of CP at more
than twice its scale. GV is the whole of CN at 1.26 times its scale, with more sky.
CP has its camera from the Viewfinder, and GU keeps its eye within some two metres. GV and U share 338 features that lie on
one another to within a pixel after one homography, so they are from one tripod, and GV keeps the eye of U.
Both are cut from wider plates, so the lens may point beside their middle.

The places are the corners of houses as fit_judkins_1884 had them from U, CO, CP and the plan before GU and GV were used
there, and for GV the marks of CN too, moved over from its scan. They are written down here and not read from that fit,
which now reads GU and GV: the cameras would rest on themselves.
What is kept out is not used in the solution. It says how far off the camera is elsewhere."""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread
from seattle.paths import DATA, PUBLIC

FIRST = {'GU': -5116, 'GV': -5216}  # number of the first mark
SIZE = {'GU': (1400, 929), 'GV': (1400, 779)}
SOURCE = {'GU': 'https://pauldorpat.com/x-swedish-luth-denny-knoll-f-denny-hill-c85web/', 'GV': 'https://pauldorpat.com/2-fm-d-hill-c-1885-web/'}
# Where the eye is taken to be, how far it may stray, and a first yaw, tilt, roll and focal length.
START = {'GU': ((-161.988, 566.173, 23.455), (2, 2, 1), (-1.37, -.09, -.03, 3440)), 'GV': ((-160.742, 568.596, 24.601), (1, 1, 1), (-.93, -.045, 0, 1760))}
WORDS = {
    'GU': dict(title='Denny Hill \u00b7 Third Avenue and the university, summer', dated='about 1885', library='Paul Dorpat, Seattle Now & Then',
               notes='A sharper scan of the left part of CP. Third Avenue runs down to the university. The church of the Swedish Lutherans is at the lower left. The photographer is not known.'),
    'GV': dict(title='Denny Hill \u00b7 Pike Street and First Hill, a sharper scan', dated='autumn 1884', library='Paul Dorpat, Seattle Now & Then',
               notes='The plate of CN from a better scan. It continues U to the left, from the same tripod. The church of the Swedish Lutherans is at the right, the Central School and the hospital stand on the hill.'),
}
MARKS = {
    'GU': [
        ('University, top of the dome', (0.0, 0.0, 20.46), (428, 178)),
        ('hospital, top of the north tower', (92.73, -170.08, 24.17), (237, 157)),
        ('Swedish church (LC0018), west end of the ridge', (-99.13, 352.75, -4.97), (410, 596)),
        ('Swedish church (LC0018), east end of the ridge', (-82.44, 352.75, -4.97), (172, 594)),
        ('Swedish church (LC0018), north-east corner of the eave', (-82.44, 358.17, -10.59), (148, 694)),
        ('Swedish church (LC0018), south-west corner of the eave', (-99.13, 347.34, -10.59), (438, 666)),
        ('stores and lodgings at Third and Union (UN0193), north end of the ridge of the front', (-83.33, 207.76, -8.19), (656, 447)),
        ('stores and lodgings at Third and Union (UN0193), north-east corner of the eave of the front', (-79.32, 207.76, -10.08), (623, 463)),
        ('hipped house on Pike (UN0002), north-west corner of the eave', (-60.3, 300.69, -10.87), (133, 584)),
        ('hipped house on Pike (UN0002), south-west corner of the eave', (-60.3, 290.88, -10.87), (177, 568)),
        ('east one of a pair on Pike (PK0917), north end of the ridge', (-144.7, 338.69, -8.65), (1135, 618)),
        ('east one of a pair on Pike (PK0917), north-east corner of the eave', (-141.51, 338.69, -11.52), (1095, 659)),
        ('east one of a pair on Pike (PK0917), north-west corner of the eave', (-147.9, 338.69, -11.52), (1182, 664)),
        ('west one of a pair on Pike (PK0499), north end of the ridge', (-152.97, 338.25, -8.69), (1260, 618)),
        ('west one of a pair on Pike (PK0499), north-east corner of the eave', (-150.23, 338.25, -11.58), (1219, 661)),
        ('west one of a pair on Pike (PK0499), north-west corner of the eave', (-155.71, 338.25, -11.58), (1303, 658)),
        ('shingled house below Third (S842), north end of the ridge of the front', (-132.65, 395.27, -4.82), (818, 703)),
        ('shingled house below Third (S842), north-east corner of the eave of the front', (-129.71, 395.27, -8.45), (762, 767)),
        ('shingled house below Third (S842), north-west corner of the eave of the front', (-135.59, 395.27, -8.45), (874, 769)),
        ('boarding house of the university (UN0364), south-west corner of the eave', (47.15, 37.83, 7.8), (88, 261)),
        ('hipped house below Third at University (PK0760), north-west corner of the eave', (-135.74, 109.65, -9.98), (1200, 389)),
    ],
    'GV': [
        ('Swedish church (LC0018), west end of the ridge', (-99.13, 352.75, -4.97), (1353.0, 563.0)),
        ('Swedish church (LC0018), east end of the ridge', (-82.44, 352.75, -4.97), (1222.0, 555.0)),
        ('Swedish church (LC0018), north-east corner of the eave', (-82.44, 358.17, -10.59), (1204.0, 607.0)),
        ('hipped house on Pike (UN0002), north-east corner of the eave', (-47.45, 300.69, -10.87), (1123.0, 544.0)),
        ('hipped house on Pike (UN0002), north-west corner of the eave', (-60.3, 300.69, -10.87), (1199.0, 546.0)),
        ('hipped house on Pike (UN0002), south-west corner of the eave', (-60.3, 290.88, -10.87), (1221.0, 539.0)),
        ('boarding house of the university (UN0364), north-west corner of the eave', (47.15, 54.83, 7.8), (1158.0, 373.0)),
        ('boarding house of the university (UN0364), south-west corner of the eave', (47.15, 37.83, 7.8), (1181.0, 372.0)),
        ('boarding house of the university (UN0364), north-west corner at the ground', (47.51, 54.47, 0.47), (1159.0, 401.0)),
        ('central school, of CN', (209.54, -276.35, 48.66), (1107.9, 269.6)),
        ('sisters of providence north tower, of CN', (92.73, -170.08, 24.17), (1263.9, 318.9)),
        ('uw stables, of CN', (55.05, -14.59, 9.56), (1218.6, 362.2)),
        ('Coppins Water Works tower, of CN', (511.52, -448.09, 60.53), (792.2, 266.6)),
        ('first of four, of CN', (126.87, 298.28, -10.52), (369.4, 476.5)),
        ('DRUGS, of CN', (74.43, 300.23, -8.4), (535.1, 482.1)),
        ('house 9 chimney, of CN', (-129.57, 483.62, 9.55), (1181.7, 612.9)),
        ('pair of white houses south, of CN', (253.26, -12.48, 11.1), (725.7, 351.1)),
        ('cc house 1, of CN', (291.58, -108.31, 16.68), (783.1, 337.9)),
        ('blocky building, of CN', (198.99, -160.81, 26.66), (1021.5, 310.8)),
        ('fancy back yard, of CN', (353.54, -20.32, 16.87), (551.0, 335.1)),
    ],
}
KEPT = {
    'GU': [
        ('house with porches on Third (S874), west end of the ridge', (-100.73, 36.63, -6.95), (997, 340)),
        ('house with porches on Third (S874), east end of the ridge', (-90.57, 36.63, -6.95), (937, 340)),
        ('house on Third (UN0027), west end of the ridge', (-92.47, 244.11, -10.04), (666, 500)),
        ('house on Third (UN0027), east end of the ridge', (-84.59, 244.11, -10.04), (588, 500)),
        ('white house north of Pike (S843), west end of the ridge', (-139.68, 364.86, -5.6), (1018, 632)),
        ('white house north of Pike (S843), east end of the ridge', (-129.71, 364.86, -5.6), (857, 636)),
        ('hipped house below Third (PK0919), north-west corner of the eave', (-137.92, 273.52, -12.62), (1128, 558)),
        ('hipped house below Third (PK0919), north-east corner of the eave', (-128.67, 273.52, -12.62), (995, 560)),
        ('white gable on Union (UN0192), north end of the ridge', (-69.8, 204.16, -9.32), (542, 457)),
        ('white shed on the alley (PK0774), east end of the ridge', (-148.67, 72.91, -17.7), (1304, 421)),
        ('white shed on the alley (PK0774), west end of the ridge', (-157.21, 72.91, -17.7), (1361, 421)),
        ('house behind the porches on Third (S1790), west end of the ridge', (-78.22, 1.88, -3.68), (886, 309)),
        ('house behind the porches on Third (S1790), east end of the ridge', (-68.58, 1.88, -3.68), (829, 309)),
    ],
    'GV': [
        ('Swedish church (LC0018), south-west corner of the eave', (-99.13, 347.34, -10.59), (1363.0, 601.0)),
        ('dormitory of the university (UN0371), north end of the ridge', (77.71, 29.94, 10.55), (1100.0, 363.0)),
        ('dormitory of the university (UN0371), north-east corner of the eave', (82.28, 29.94, 7.4), (1087.0, 373.0)),
        ('dormitory of the university (UN0371), north-west corner of the eave', (73.14, 29.94, 7.4), (1112.0, 373.0)),
        ('oud 4, of CN', (27.93, 200.67, -5.17), (986.1, 449.6)),
        ('westlake barn, of CN', (303.08, 203.18, 2.02), (210.0, 386.1)),
        ('house 10, of CN', (319.19, -13.35, 8.06), (599.9, 357.9)),
        ('711 Jefferson St, of CN', (298.82, -718.65, 41.48), (1244.5, 296.3)),
    ],
}


def solve(letter):
    at, seen = (np.array([m[k] for m in MARKS[letter]], float) for k in (1, 2))
    eye, free, turn = START[letter]

    def off(q):
        return np.r_[((project(q[:7], at, SIZE[letter], q[7:])-seen)/2).ravel(), (q[:3]-eye)/free, (q[7:]-.5)/.1]
    return least_squares(off, [*eye, *turn, .5, .5], x_scale=[5, 5, 2, .02, .02, .02, 100, .05, .05], loss='soft_l1', max_nfev=500)


def tell(letter, q, marks):
    d = project(q[:7], np.array([m[1] for m in marks]), SIZE[letter], q[7:])-[m[2] for m in marks]
    for m, e in zip(marks, d):
        print(f'  {m[0]:92}', *e.round(1))
    print('  median', np.median(np.hypot(*d.T)).round(1), 'px of', SIZE[letter][0])


if __name__ == '__main__':
    lines = []
    for letter in MARKS:
        r = solve(letter)
        print(letter, 'x y z yaw tilt roll focal, centre', r.x.round(4).tolist(), '\nspread', spread(r).round(4).tolist())
        tell(letter, r.x, MARKS[letter])
        print('kept out')
        tell(letter, r.x, KEPT[letter])
        if len(sys.argv) > 1:
            size = SIZE[letter]
            scan = cv2.imread(str(Path(sys.argv[1])/(letter.lower()+'.jpg')))
            assert scan.shape[1::-1] == size, scan.shape
            cv2.imwrite(str(PUBLIC/f'survey/later/{letter}.jpg'), scan, [cv2.IMWRITE_JPEG_QUALITY, 88])
            cv2.imwrite(str(PUBLIC/f'survey/thumb/{letter}.jpg'), cv2.resize(scan, (248, round(248*size[1]/size[0])), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 78])
            new = entry(letter, r.x[:7], {m[0]: m[1:] for m in MARKS[letter]}, size, SOURCE[letter], FIRST[letter], centre=tuple(r.x[7:]), **WORDS[letter]) | dict(size=list(size))
            lines.append('  '+json.dumps(new, ensure_ascii=False))
    if lines:
        # One photograph to a line. The lines of the others stay as they are.
        path = DATA/'later/photographs.json'
        rows = [x for x in path.read_text().rstrip().removesuffix(']}').rstrip().split('\n') if x[:15] not in ('  {"letter": "GU', '  {"letter": "GV')]
        path.write_text('\n'.join(rows).rstrip(',')+',\n'+',\n'.join(lines)+'\n]}\n')
