"""Two photographs of the ruins of Front Street, taken in June 1889.

    python3 -m seattle.fits.fit_after_the_fire_ruins          the cameras, and how far each point is off, 5 s
    python3 -m seattle.fits.fit_after_the_fire_ruins SCANS    the same, the scans and the entries HK and HL

SCANS is a folder with the prints as the library gives them: prosch_washington_167.jpg and boydBraas_93.jpg.

HK looks from Second Avenue at the fronts between Yesler Avenue and Columbia Street. The party walls stand where
the map of 1888 has them, and the heights of the storeys are solved with the camera. Points marked HELD are not used.
The place across the street is held by the window of the house from which the picture was taken.

HL looks at the backs of the same houses from Yesler Avenue. Its heights for the top come from HK. The
heights of the windows are free there, and can be compared with those of the fronts.
"""
import json
import sys
from math import atan2
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from seattle.free_camera import entry, project, spread
from seattle.paths import DATA, PUBLIC

FRONT, REAR = -328.5, -355.9
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/'
FILE = dict(HK='prosch_washington_167.jpg', HL='boydBraas_93.jpg')
# Size of the scan in which the points were read, and the part of it that is kept: the print without its mount.
SIZE, KEEP = dict(HK=(4000, 2787), HL=(1800, 1161)), dict(HK=(130, 120, 3888, 2358), HL=(6, 4, 1794, 1142))
# The lens was over the middle of the print.
MIDDLE = dict(HK=(2020, 1256), HL=(900, 580.5))
WIDE = 1800
# Edges of walls: name, x, y and a pixel on them.
EDGES = dict(
    HK=[('north wall of 623', FRONT, -512.8, 1222, 1100), ('south edge of 627', FRONT, -503.9, 1459, 820), ('south edge of 627, low', FRONT, -503.9, 1455, 1250),
        ('627 and the Safe Deposit Building', FRONT, -494.6, 1722, 950), ('Safe Deposit Building, north corner', FRONT, -485.4, 2020, 850),
        ('Safe Deposit Building, north corner, low', FRONT, -485.4, 2008, 1350), ('Safe Deposit Building, back corner', REAR, -485.4, 2364, 860),
        ('Safe Deposit Building, back corner, low', REAR, -485.4, 2353, 1120), ('709, south edge', FRONT, -469.9, 2506, 830), ('709, south edge, low', FRONT, -469.9, 2500, 1000),
        ('wall of the Union Block', FRONT, -443.9, 3480, 790), ('wall of the Union Block, low', FRONT, -443.9, 3452, 1400), ('back of the Yesler-Leary wall', -336.9, -549.97, 503, 880),
        ('HELD 623, south wall', FRONT, -523.3, 962, 940), ('HELD 709, north edge', FRONT, -462.4, 2775, 900), ('HELD pier at the stairs of 711', FRONT, -456.7, 2990, 1300)],
    HL=[('Safe Deposit Building and 627', REAR, -494.6, 713, 480), ('Safe Deposit Building, north corner', REAR, -485.4, 590, 640), ('627 and 625, low', REAR, -503.9, 870, 680),
        ('Post Building, north-west corner', -370.1, -529.3, 1140, 400), ('Post Building, north-east corner', -361.4, -534.2, 1580, 400),
        ('HELD wall between 625 and 623', REAR, -512.8, 1052, 450), ('wall of the Union Block, back end', -359.9, -443.9, 100, 450), ('slab at the stairs of 711, back end', -360, -454.7, 168, 500)])
# These ends are broken, or their place is from HK or the map only.
LOOSE = ('back of the Yesler-Leary wall', 'wall of the Union Block, back end', 'slab at the stairs of 711, back end', 'Post Building, north-west corner', 'Post Building, north-east corner')
# Pairs of points of one height, which is solved: name, then x, y and pixel of each.
LEVELS = dict(
    HK=[('string over the ground floor', (FRONT, -494, 1745, 1153), (FRONT, -486, 2010, 1166)), ('sills of the third floor', (FRONT, -494, 1740, 989), (FRONT, -488.5, 1930, 997)),
        ('top of 627', (FRONT, -503.7, 1462, 767), (FRONT, -495, 1720, 768)), ('top of the Safe Deposit Building', (FRONT, -494, 1740, 752), (FRONT, -485.6, 2025, 757)),
        ('girder of 709 and 711', (FRONT, -469.5, 2525, 1216), (FRONT, -457, 2975, 1238)), ('girder of the Toklas store', (FRONT, -443, 3500, 1237), (FRONT, -433, 3900, 1249)),
        ('cornice of 709', (FRONT, -469.7, 2525, 883), (FRONT, -463.2, 2745, 890)), ('belt of 709', (FRONT, -469.7, 2520, 1033), (FRONT, -463, 2760, 1038)),
        ('lower ledge of the north wall', (FRONT-.4, -485.4, 2025, 1186), (REAR+1.5, -485.4, 2325, 1142)), ('upper ledge of the north wall', (FRONT-.4, -485.4, 2020, 1030), (REAR+1.5, -485.4, 2325, 1000))],
    HL=[('heads of the third floor', (REAR, -493.5, 698, 297), (REAR, -502.6, 845, 262)), ('heads of the second floor', (REAR, -493.5, 695, 428), (REAR, -502.6, 845, 403)),
        ('heads of the first floor', (REAR, -495.6, 737, 578), (REAR, -502.6, 843, 565))])
# Points with a height: the street in HK, from the heights printed in 1888, and in HL the tops from HK.
KNOWN = dict(
    HK=[('street', FRONT, -502, -48.9, 1500, 1345), ('street', FRONT, -490, -48.75, 1860, 1362), ('street', FRONT, -466, -48.3, 2640, 1410), ('street', FRONT, -445, -48, 3440, 1460)],
    HL=[('Safe Deposit Building, back corner, top', REAR, -485.4, -31.85, 592, 272), ('627, back corner, top', REAR, -503.9, -31.85, 873, 178), ('625, back corner, top', REAR, -503.9, -36.46, 873, 322)])
START = dict(HK=(-206, -424, -32, atan2(-61, -122), -.09, 0, 4700), HL=(-400, -575, -50.9, atan2(75, 45), .08, 0, 2500))
# How far a pixel may be off: edges, levels, known points. HK is the larger scan.
GIVE = dict(HK=(6, 2.5, 12), HL=(3, 3, 3))


def seen(n):
    """The size of a picture whose middle is where the lens was."""
    return 2*MIDDLE[n][0], 2*MIDDLE[n][1]


def off(n, q):
    """Name, pixels off and the weight of each."""
    p, heights, give = q[:7], q[7:], GIVE[n]
    for name, x, y, u, v in EDGES[n]:
        a, b = project(p, [(x, y, -40), (x, y, -39)], seen(n))
        held = name.startswith('HELD')
        yield name, [a[0]+(v-a[1])/(b[1]-a[1])*(b[0]-a[0])-u], 0 if held else 1/(2*give[0] if name in LOOSE else give[0])
    for (name, *points), z in zip(LEVELS[n], heights):
        for x, y, u, v in points:
            yield name, [project(p, (x, y, z), seen(n))[0][1]-v], 1/give[1]
    for name, x, y, z, u, v in KNOWN[n]:
        d = project(p, (x, y, z), seen(n))[0]-(u, v)
        yield name, d[1:] if n == 'HK' else d, 1/give[2]


def solve(n):
    def miss(q):
        # HK is taken out of a window of the Boston Block, whose front is at -205.8. HL stands on the street, 1.5 m under the eye.
        held = [(q[0]+206.5)/.3, q[5]/.03] if n == 'HK' else [(q[2]+49.9)/.3, q[5]/.03]
        return np.array([w*d for _, all_, w in off(n, q) for d in all_]+held)
    q0 = np.r_[START[n], [-43, -38, -31, -31, -43, -42, -34, -38, -43, -38.5] if n == 'HK' else [-34, -39, -44]]
    return least_squares(miss, q0, x_scale=np.r_[5, 5, 2, .05, .05, .02, 300, np.ones(len(q0)-7)], loss='soft_l1')


def main():
    out = {}
    for n in EDGES:
        r = out[n] = solve(n)
        sd = spread(r)
        print(n, r.x[:7].round(3).tolist(), '+-', sd[:3].round(1).tolist())
        for name, d, _ in off(n, r.x):
            print(f'   {name:46s}', np.round(d, 1).tolist(), f'{np.linalg.norm(d)*900/SIZE[n][0]:.1f} at 900 wide')
        for (name, *_), z, e in zip(LEVELS[n], r.x[7:], sd[7:]):
            print(f'   {name:46s}{z:7.2f} +- {e:.2f}')
    return out


def write(found, scans):
    Image.MAX_IMAGE_PIXELS = None
    words = dict(
        HK=dict(title='Walls on Front Street after the fire', dated='June 1889', library='UW Libraries, Prosch Washington Views 167',
                notes='From a window of the Boston Block on Second Avenue. The Safe Deposit Building with its gable is in the middle. Lumber lies ready and a floor is being laid for a new store on the lot in front.'),
        HL=dict(title='Behind the ruins of Front Street', dated='June 1889', library='UW Libraries, Boyd and Braas 93',
                notes='From Yesler Avenue toward the north. The backs of the brick stores have lost their floors and roofs. On the right one looks into the Post Building.'))
    rows = []
    for n, r in found.items():
        l, t, right, b = KEEP[n]
        image = Image.open(scans/FILE[n]).convert('RGB')
        s = image.width/SIZE[n][0]
        image = image.crop([round(k*s) for k in KEEP[n]])
        high = round(WIDE*image.height/image.width)
        image.resize((WIDE, high), Image.LANCZOS).save(PUBLIC/f'survey/later/{n}.jpg', quality=84, optimize=True, progressive=True)
        image.resize((248, round(248*high/WIDE)), Image.LANCZOS).save(PUBLIC/f'survey/thumb/{n}.jpg', quality=82, optimize=True)
        k, p = WIDE/(right-l), r.x[:7].copy()
        p[6] *= k
        size, centre = (WIDE, high), ((MIDDLE[n][0]-l)/(right-l), (MIDDLE[n][1]-t)/(b-t))
        picks = {}
        for (name, *points), z in zip(LEVELS[n], r.x[7:]):
            for i, (x, y, u, v) in enumerate(points):
                # A level gives only the height of the point. Its place along the wall is that of the camera.
                picks[name+(', north' if i else ', south') if points[0][0] == points[1][0] else name+(', back' if i else ', front')] = ((x, y, z), ((project(r.x[:7], (x, y, z), seen(n))[0][0]-l)*k, (v-t)*k))
        for name, x, y, z, u, v in KNOWN[n]:
            if n == 'HL':
                picks[name] = ((x, y, z), ((u-l)*k, (v-t)*k))
        for name, x, y, u, v in EDGES[n]:
            if not name.startswith('HELD'):
                z = least_squares(lambda z: project(r.x[:7], (x, y, z[0]), seen(n))[0][1]-v, [-40]).x[0]
                picks[name] = ((x, y, z), ((u-l)*k, (v-t)*k))
        q = entry(n, p, picks, size, UW+dict(HK='prosch_washington/id/167', HL='boydBraas/id/93')[n], dict(HK=-8801, HL=-8851)[n], centre=centre, **words[n])
        rows.append(q | dict(size=list(size)))
        print(n, size, 'rms', q['rms'])
    path = DATA/'later/photographs.json'
    lines = [s for s in path.read_text().split('\n') if not s.lstrip().startswith(tuple(f'{{"letter": "{n}"' for n in found))]
    end = max(i for i, s in enumerate(lines) if s.lstrip().startswith('{"letter"'))
    lines[end] = lines[end].rstrip(',')+','
    lines[end+1:end+1] = ['  '+json.dumps(q, ensure_ascii=False)+(',' if q is not rows[-1] else '') for q in rows]
    path.write_text('\n'.join(lines))


if __name__ == '__main__':
    cameras = main()
    if sys.argv[1:]:
        write(cameras, Path(sys.argv[1]))
