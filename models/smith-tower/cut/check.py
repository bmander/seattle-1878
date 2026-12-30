#!/usr/bin/env python3
"""Read the finished sheets back and check them against the flat parts, by nothing nest.py kept:
the holding tabs closed, the kerf taken off again, each outline and its holes must be the part;
and the thinnest wood left anywhere must stand the handling."""
import json, os, sys
import ezdxf
from shapely import affinity
from shapely.geometry import LineString, Polygon
from shapely.ops import linemerge, unary_union
sys.path.insert(0, os.path.dirname(__file__))
from nest import read

flat, out = sys.argv[1:3]
meta = json.load(open(os.path.join(out, 'parts.json')))
parts = {p['num']: p for p in meta['parts']}
k, W, H = meta['kerf'] / 2, *meta['sheet']
found, worst, thin = 0, 0, {}
for s in range(1, meta['sheets'] + 1):
    ms = ezdxf.readfile(os.path.join(out, f'sheet-{s}.dxf')).modelspace()
    runs = [LineString([p[:2] for p in e.get_points()]) for e in ms if e.dxf.layer == 'CUT2']
    holes = [Polygon([p[:2] for p in e.get_points()]) for e in ms if e.dxf.layer == 'CUT1']
    marks = [LineString([p[:2] for p in e.get_points()]) for e in ms if e.dxf.layer == 'ENGRAVE']
    # close the holding tabs: each run's end is a tab's width from the next one's start
    ends = [(r.coords[0], i) for i, r in enumerate(runs)]
    left, rings = set(range(len(runs))), []
    while left:
        i = left.pop(); pts = list(runs[i].coords)
        while True:
            d, j = min(((a[0] - pts[-1][0]) ** 2 + (a[1] - pts[-1][1]) ** 2, j) for a, j in ends)
            assert d ** .5 < meta['tab'] + 0.01, (s, 'a run with no next', d ** .5)
            if j not in left: break
            left.discard(j); pts += list(runs[j].coords)
        rings.append(Polygon(pts))
    for i, r in enumerate(rings):      # nothing inside another part's outline, openings included
        assert not any(r.buffer(-.01).intersects(q) for q in rings[:i]), (s, 'two outlines meet')
    want = [p for p in meta['placed'] if p['sheet'] == s]
    assert len(rings) == len(want), (s, len(rings), len(want))
    for p in want:
        poly, m = read(os.path.join(flat, parts[p['num']]['key'] + '.body.dxf'))
        put = lambda g: affinity.translate(affinity.rotate(g, p['turn'], origin=(0, 0)), p['x'], p['y'])
        true = put(poly)
        ring = min(rings, key=lambda r: r.centroid.distance(Polygon(true.exterior).centroid) + abs(r.area - Polygon(true.exterior).area) / 100)
        mine = [h for h in holes if ring.contains(h.centroid) and Polygon(true.exterior).contains(h.representative_point())
                and any(abs(h.centroid.x - Polygon(r).centroid.x) < .02 and abs(h.centroid.y - Polygon(r).centroid.y) < .02 for r in true.interiors)]
        assert len(mine) == len(true.interiors), (p, len(mine), len(true.interiors))
        cutout = ring.buffer(-k, join_style='mitre').difference(unary_union([h.buffer(k, join_style='mitre') for h in mine]))
        off = cutout.symmetric_difference(true).area / true.length
        worst = max(worst, off); found += 1
        got = sum(1 for q in map(put, m) if any(q.hausdorff_distance(e) < .01 for e in marks))
        assert got == len(m), (p, 'marks', got, len(m))
        # the thinnest web: the widest band that opens the part up
        lo = 0.2
        while lo < 3.0:
            o = true.buffer(-lo / 2).buffer(lo / 2 + 1e-3, join_style='mitre')
            if true.difference(o).area > 0.35: break
            lo += 0.1
        thin[p['num']] = round(lo, 1)
assert found == sum(p['count'] for p in meta['parts'])
print(f'{found} parts read back off {meta["sheets"]} sheets; worst mean outline error {worst * 1000:.1f} um')
print('thinnest web, mm:', ', '.join(f'{parts[n]["key"]} {v}' for n, v in sorted(thin.items(), key=lambda q: q[1]) if v < 2.4))
assert min(thin.values()) >= 0.9
