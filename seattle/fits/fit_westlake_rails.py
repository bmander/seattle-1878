"""The car line on Westlake Avenue, put back into the middle of the street.

JH of about 1902 has two tracks, one on the middle line of Rollin Street and one 3.6 m east of it, and in JG of the
winter of 1890 a car stands on the middle line by the Western Mill. The line on record ran 13 to 20 m further east,
through the houses. This lays it anew from the corner at Denny Way to the end of the plank road on the sheet of 1893.

    python3 -m seattle.fits.fit_westlake_rails [--write]
"""
import json
import sys

import numpy as np

from seattle.paths import DATA

FILE = DATA/'later/ground/carlines.json'
START, END = np.array((370.6, 1164.9)), np.array((733.2, 1728.1))  # R-rollin-1
ALONG = (END-START)/np.hypot(*(END-START))
EAST = np.array((ALONG[1], -ALONG[0]))
# The ground on the middle line in the scene, every 10 m from the south end of the street, and the planks from 600 m on.
GROUND = [-40.89, -40.65, -40.45, -40.32, -40.18, -39.9, -39.63, -39.41, -39.19, -39.03, -38.86, -38.7, -38.56, -38.55, -38.54, -38.6, -38.71, -38.82, -38.94, -39.06, -39.2, -39.31, -39.42,
          -39.54, -39.65, -39.74, -39.9, -39.96, -40.07, -40.17, -40.31, -40.44, -40.53, -40.68, -40.84, -40.99, -41.12, -41.23, -41.3, -41.48, -41.62, -41.77, -42.02, -42.22, -42.41, -42.6,
          -42.79, -43.36, -43.98, -44.6, -45.2, -45.68, -46.17, -46.67, -47.19, -47.71, -48.22, -48.7, -49.19, -49.68, -50.16]
PLANKS = -50.2
# The middle of the plank road on piles, from the sheet of 1893.
ROAD = np.array([(800.5, 1837.0), (819.0, 1970.7)])


def at(s, east=0.):
    return START+s*ALONG+east*EAST


def level(s):
    return PLANKS if s >= 600 else float(np.interp(s, np.arange(0, 601, 10), GROUND))


def bend(a, corner, b, radius=40.):
    """A smooth curve that leaves the line from a at the corner for the line to b."""
    p, q = [(v-corner)/np.hypot(*(v-corner)) for v in (a, b)]
    half = np.arccos(np.clip(p@q, -1, 1))/2
    d = min(radius/np.tan(half), .45*np.hypot(*(a-corner)), .45*np.hypot(*(b-corner)))
    u, w = corner+d*p, corner+d*q
    return [(1-t)**2*u+2*t*(1-t)*corner+t*t*w for t in np.linspace(0, 1, 7)]


def cross(a, b, c, d):
    """Where the lines ab and cd meet."""
    s = np.linalg.solve(np.stack([b-a, c-d], 1), c-a)[0]
    return a+s*(b-a)


def main():
    text = FILE.read_text().split('\n')
    where = {json.loads(line.rstrip(','))['id']: i for i, line in enumerate(text) if line.startswith('{')}
    old, trestle = [json.loads(text[where[i]].rstrip(',')) for i in ('T-electric-lake-union', 'T-trestle-westlake')]
    pts, z = np.array(old['line']), old['level']
    side = (pts-START)@EAST
    keep = next(i for i in range(len(pts)) if pts[i][1] > 1040)
    first = cross(pts[keep-7], pts[keep-1], START, END)
    last = cross(START, END, ROAD[0], ROAD[1])
    line = [(p, q) for p, q in zip(pts[:keep], z)]
    s0 = (first-START)@ALONG
    print('meets the middle line at', first.round(1), s0.round(1), 'and the road on piles at', last.round(1))
    for p in bend(pts[keep-1], first, at(s0+60), 30):
        line.append((p, float(np.interp(p[1], [1040, 1100, 1165], [z[keep], -41., GROUND[0]]))))
    begin, stop = (line[-1][0]-START)@ALONG, (last-START)@ALONG
    for s in np.arange(np.ceil(begin/10)*10+10, stop-30, 10):
        line.append((at(s), level(s) if s >= 0 else float(np.interp(s, [-60, 0], [-41., GROUND[0]]))))
    line += [(p, PLANKS) for p in bend(at(stop-60), last, ROAD[1], 60)]
    line.append((ROAD[1], PLANKS))
    old['line'] = [[round(float(c), 1) for c in p] for p, _ in line]
    old['level'] = [round(q, 2) for _, q in line]
    old['why'] = old['why'].split(' From Denny Way')[0]+' From Denny Way on it lies in the middle of the street: photograph JH has the rails there, and JG the car beside the mill. North of the mill it runs in the middle of the plank road of the sheet of 1893.'
    old['sources'] = [s for s in old['sources'] if not s.startswith('photograph')]+['photograph JG', 'photograph JH']
    # The trestle begins where the sheet ends, and joins its old line at y 2194.
    if trestle['line'][0][0] > 830:
        n = next(i for i, p in enumerate(trestle['line']) if p[1] > 2190)
        for key, new in (('line', [[819.0, 1970.7]]), ('level', [PLANKS]), ('apart', [0.])):
            trestle[key] = new+trestle[key][n:]
        trestle['why'] += ' It begins at the edge of the sheet of 1893, in the middle of the plank road.'
    spots = np.arange(20, 751, 10)
    second = {'id': 'T-electric-westlake-second', 'kind': 'rail', 'name': 'Second track on Westlake Avenue', 'line': [[round(float(c), 1) for c in at(s, 3.6)] for s in spots], 'gauge': 'electric',
              'level': [round(level(s), 2) for s in spots], 'built': [1893.5, 1902.0], 'gone': [1903.5, None], 'start': 1900,
              'guessed': 'the year, and how far it went. JH shows it from about Harrison Street to Denny Way.',
              'why': 'JH of about 1902 has two tracks. The middle of the second is 3.6 m east of the first. JG of the winter of 1890 shows one.', 'sources': ['photograph JG', 'photograph JH']}
    dump = lambda r: json.dumps(r, ensure_ascii=False)
    for r in (old, trestle):
        i = where[r['id']]
        text[i] = dump(r)+(',' if text[i].endswith(',') else '')
    if second['id'] in where:
        i = where[second['id']]
        text[i] = dump(second)+(',' if text[i].endswith(',') else '')
    else:
        text.insert(where['T-electric-lake-union']+1, dump(second)+',')
    json.loads('\n'.join(text))
    print(len(old['line']), 'points')
    if '--write' in sys.argv:
        FILE.write_text('\n'.join(text))


if __name__ == '__main__':
    main()
