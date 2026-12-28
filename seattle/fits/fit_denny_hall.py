"""The dining hall of the Hotel Denny, from the one photograph of it and the map of 1893.

    python3 -m seattle.fits.fit_denny_hall           the solution, and how it agrees with the map and the walk
    python3 -m seattle.fits.fit_denny_hall --write   the same, data/interiors/hotel-denny-hall.json and the drawings

fit_denny_interior.py hangs the hall on the lobby by the arch over its mantel, and takes the corners of the
room one by one. Here the south end is taken to be the same on both sides: a wall in the middle, a slanting wall
to either side, and the first truss where these meet the long walls. Then the trusses follow at one distance.
The second truss is solved with the rest. The third is not, and tests it. The north end is behind the camera.

The frame is that of fit_denny_interior.py, whose sizes of the arch are used and not solved again.
Pixels are those of public/research/hotel-denny/dining-hall.jpg.
"""
import json
import subprocess
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares

from seattle.fits.fit_denny_interior import FOLDER, OUT as LOBBY, axes, meet, on_map, project
from seattle.free_camera import spread
from seattle.paths import DATA

NAME = 'dining-hall'
OUT = DATA/'interiors/hotel-denny-hall.json'
known = json.loads(LOBBY.read_text())
ARCH = {k: v[0] for k, v in known['sizes'].items()}
SOUTH = ARCH['wall']
SIZES = {'mid': 2.57, 'half': 8., 'face': 3.9, 'first': 13., 'apart': 5.}      # and where the search starts
STEP = [1, 1, 1, 1, 1, 3, 3, .5, 20, 1, 1, .2, .05, .1]
# Points on the foot of the two long walls: which side, u, v.
FEET = [(1, 0, 509), (1, 30, 492), (-1, 636, 467.5), (-1, 768, 482)]


def picks(p):
    """Points of the hall and their pixels."""
    mid, half, face, first, apart = p
    at = lambda x, y, z=0: (mid+x, y, z)
    x, r, bar, top = (ARCH[k] for k in ('archX', 'archHalf', 'archBar', 'archTop'))
    return [((x-r, SOUTH, bar), (328, 338)), ((x+r, SOUTH, bar), (272, 338)), ((x, SOUTH, top), (299.5, 307)),
            (at(face, SOUTH), (197, 457)), (at(-face, SOUTH), (392, 452)),
            (at(half, first), (79, 463.5)), (at(-half, first), (503, 454)),
            (at(half, first+apart), (37, None)), (at(-half, first+apart), (609.5, None))]


def errors(v):
    list_ = picks(v[:5])
    seen = np.array([[np.nan if q is None else q for q in o] for _, o in list_], float)
    return project(NAME, v[5:], [x for x, _ in list_])-seen


def residuals(v):
    p, cam = v[:5], v[5:]
    e = errors(v).ravel()
    out = list(e[~np.isnan(e)]/1.2)
    for side, u, w in FEET:
        a, b = project(NAME, cam, [(p[0]+side*p[1], p[3]+y, 0) for y in (3, 5)])
        n = np.array([a[1]-b[1], b[0]-a[0]])
        out.append((np.array([u, w])-a)@n/np.hypot(*n)/1.5)
    out += [(cam[2]-1.6)/.3, cam[4]/.7, cam[5]/.7, (cam[6]-.85)/.3, cam[7]/.02, cam[8]/.15]
    out.append((p[0]-ARCH['archX'])/.1)         # the arch is in the middle of its wall
    return np.array(out)


def solve():
    r = least_squares(residuals, [*SIZES.values(), *known['cameras'][NAME]], x_scale=STEP)
    return r.x, spread(r)


def plan():
    """What the walk is built from, src/hotel/hallPlan.js."""
    code = 'import * as h from "./src/hotel/hallPlan.js";console.log(JSON.stringify(h))'
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', code], cwd=DATA.parent, check=True, capture_output=True, text=True).stdout)


def lines(h):
    """The hall of the walk as lines in space."""
    mid, half, eave, ridge = h['mid'], h['half'], h['eave'], h['ridge']
    c, out = h['corners'], []
    ring = lambda pts: list(zip(pts, pts[1:]+pts[:1]))
    for i, a in enumerate(c):
        b = c[(i+1) % 8]
        out += [((*a, z), (*b, z)) for z in (0, eave)]+[((*a, 0), (*a, eave))]
        n = np.subtract(b, a)/np.hypot(*np.subtract(b, a))
        for q in (h['windows'].get(str(i)) or [])+(h['doors'].get(str(i)) or []):
            out += ring([(*(a+n*x), z) for x, z in ((q[0], q[2]), (q[1], q[2]), (q[1], q[3]), (q[0], q[3]))])
    y0, y1, top = h['opening']
    out += ring([(mid-half, y, z) for y, z in ((y0, 0), (y1, 0), (y1, top), (y0, top))])
    t, turn = h['truss'], np.linspace(0, 2*np.pi, 25)
    for y in h['trusses'][:3]:
        for s in (-1, 1):
            out += [((mid+s*half, y, eave), (mid, y, ridge)), ((mid+s*t['foot'][0], y, 0), (mid+s*t['foot'][0], y, t['foot'][1]))]
        out += [((mid-3.9, y, z), (mid+3.9, y, z)) for z in t['beam']]+[((mid-half, y, t['rod']), (mid+half, y, t['rod']))]
        out += ring([(mid+t['hole'][1]*np.cos(a), y, t['hole'][0]+t['hole'][1]*np.sin(a)) for a in turn[:-1]])
    d = h['dormer']
    for s in (-1, 1):
        x = mid+s*(half-d['back'])
        out += ring([(x, d['y']+y, z) for y, z in ((-d['outer'], d['sill']), (d['outer'], d['sill']), (d['outer'], d['head']), (-d['outer'], d['head']))])
        out += ring([(x, d['y']+y, z) for y, z in ((-d['half'], d['eave']), (0, d['ridge']), (d['half'], d['eave']))])[:2]
    m = h['mantel']
    out += ring([(mid+x, h['south'], z) for x, z in ((-m['fire'], 0), (m['fire'], 0), (m['fire'], m['high']), (-m['fire'], m['high']))])
    r, bar, rise = ARCH['archHalf'], ARCH['archBar'], ARCH['archTop']-ARCH['archBar']
    bow = [(ARCH['archX']+r*np.cos(a), h['south'], bar+rise*np.sin(a)) for a in turn[:13]]
    return out+ring(bow)


def draw(v, h):
    cam, big = v[5:], 1200/768
    ahead = axes(cam)[0]
    sheet = cv2.resize(cv2.imread(str(FOLDER/f'{NAME}.jpg')), None, fx=big, fy=big, interpolation=cv2.INTER_CUBIC)
    for a, b in lines(h):
        a, b = np.array(a, float), np.array(b, float)
        da, db = (a-cam[:3])@ahead, (b-cam[:3])@ahead
        if max(da, db) < .6:
            continue
        if da < .6: a = a+(b-a)*(.6-da)/(db-da)
        if db < .6: b = b+(a-b)*(.6-db)/(da-db)
        p, q = (project(NAME, cam, [a, b])*big*16).clip(-3e6, 3e6).astype(int)
        cv2.line(sheet, tuple(map(int, p)), tuple(map(int, q)), (60, 60, 255), 2, cv2.LINE_AA, 4)
    cv2.imwrite(str(FOLDER/'fit-dining-hall-walk.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 85])
    sheet = cv2.imread(str(FOLDER/'sanborn-1893.jpg'))
    at = lambda x, y: tuple(int(round(q*16)) for q in on_map(x, y, ARCH))
    line = lambda a, b, c, w=3: cv2.line(sheet, at(*a), at(*b), c, w, cv2.LINE_AA, 4)
    c, red = h['corners'], (40, 40, 220)
    for i in range(8):
        line(c[i], c[(i+1) % 8], red)
    for y in h['trusses']:
        line((h['mid']-h['half'], y), (h['mid']+h['half'], y), red, 1)
    (x0, x1), (y0, y1) = h['annex']['x'], h['annex']['y']
    for a, b in (((x1, y0), (x0, y0)), ((x0, y0), (x0, y1)), ((x0, y1), (x1, y1))):
        line(a, b, red)
    cv2.arrowedLine(sheet, at(*cam[:2]), at(*(cam[:2]+2.6*ahead[:2])), (200, 90, 0), 3, cv2.LINE_AA, 4, .3)
    x, y = on_map(h['mid'], 21, ARCH)
    cv2.imwrite(str(FOLDER/'fit-dining-hall-plan.jpg'), sheet[max(0, int(y)-330):int(y)+330, max(0, int(x)-420):int(x)+420], [cv2.IMWRITE_JPEG_QUALITY, 88])


if __name__ == '__main__':
    v, sd = solve()
    size, cam, h = dict(zip(SIZES, v)), v[5:], plan()
    e = errors(v)*900/768
    print(f'Error {np.sqrt(np.nanmean(e**2)):.1f} px at 900 wide, worst {np.nanmax(abs(e)):.1f}')
    print('Sizes in metres, and those of the scene')
    for i, k in enumerate(SIZES):
        print(f'  {k:8}{v[i]:7.2f} ± {sd[i]:.2f}   {h[k]:.2f}')
        assert abs(h[k]-v[i]) < max(.05, sd[i]), k
    print('Camera: x, y, z, bearing west of north, focal length over width ', *np.round(cam[[0, 1, 2, 3, 6]], 2))
    # The upper edge of the beams where they pass the middle, read off the photograph: the first two set
    # the height, the third only follows from the distance.
    print('Upper edge of the beams at the middle of the hall')
    for y, (u, w) in zip(h['trusses'], ((313, 261), (347, 206), (556, 86))):
        x, _, z = meet(NAME, cam, u, w, 1, y)
        print(f'  truss at {y:5.2f}: {z:.2f} m high, {x-size["mid"]:+.2f} from the middle')
    print('Map of 1893, which is not used: the outer walls less their thickness')
    for name, ours, there in (('west wall', size['mid']-size['half'], -5.1+.35), ('east wall', size['mid']+size['half'], 11.4-.35), ('where the north end begins', h['last'], 29.8)):
        print(f'  {name:28}{ours:7.2f}{there:7.2f}{ours-there:+7.2f}')
    if '--write' in sys.argv:
        OUT.write_text(json.dumps({
            'about': 'Dining hall of the Hotel Denny. Written by seattle/fits/fit_denny_hall.py, in the frame of hotel-denny.json. Metres.',
            'sizes': {k: [round(float(a), 3), round(float(b), 3)] for k, a, b in zip(SIZES, v, sd)},
            'camera': np.round(cam, 4).tolist()}, indent=1)+'\n')
        draw(v, h)
