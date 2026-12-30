#!/usr/bin/env python3
"""Lay the model's flat parts out on sheets, ready to cut.

Reads the DXFs `solventc smith_tower.sv --set mitres=0 --flat DIR` writes (true size, one a part) and
the cut list it prints, and writes for each sheet a DXF and an SVG in millimetres, plus parts.json.

  - every outline is grown, and every hole shrunk, by half the kerf;
  - a part marked on its far side is turned over, so all engraving is done from above;
  - outlines are broken by short holding tabs so nothing drops until it is snapped out;
  - layers run in order: ENGRAVE, LABEL, CUT1 (holes), CUT2 (outlines).
"""
import argparse, json, math, os, re, sys
import ezdxf, numpy as np
from ezdxf import path as ezpath
from scipy.signal import fftconvolve
from shapely import affinity
from shapely.geometry import LineString, Polygon, box
from shapely.ops import polylabel, unary_union

# What each part is called in the guide, and the order they are numbered in: the order they are built.
NAMES = [
 ('floor-0', 'floor', 'hide'), ('liner', 'Second Ave liner, base and tower', 'hide'),
 ('yesler.liner', 'Yesler Way liner', 'hide'), ('south.liner', 'south liner', 'hide'),
 ('alley_s.liner', 'alley liner, south', 'hide'), ('ec_s.liner', 'east court liner, south side', 'hide'),
 ('ec_b.liner', 'east court liner, back', 'hide'), ('ec_n.liner', 'east court liner, north side', 'hide'),
 ('alley_n.liner', 'alley liner, north', 'hide'), ('north_a.liner', 'north liner, alley wing', 'hide'),
 ('nc_e.liner', 'north court liner, east side', 'hide'), ('nc_b.liner', 'north court liner, back', 'hide'),
 ('nc_w.liner', 'north court liner, west side', 'hide'), ('north_s.liner', 'north liner, street wing', 'hide'),
 ('nc_wall', 'north court: closing wall and prop', ''), ('nc_floor', 'north court floor', ''),
 ('ec_wall', 'east court: closing wall and prop', ''), ('ec_floor', 'east court floor', ''),
 ('nc_b.skin', 'north court skin, back', ''), ('nc_e.skin', 'north court skins, sides', ''),
 ('ec_b.skin', 'east court skin, back', ''), ('ec_s.skin', 'east court skins, sides', ''),
 ('skin', 'Second Ave skin, base and tower', ''), ('yesler.skin', 'Yesler Way skin', ''),
 ('south.skin', 'south skin', ''), ('alley_s.skin', 'alley skin, south', ''),
 ('alley_n.skin', 'alley skin, north', ''), ('north_a.skin', 'north skin, alley wing', ''),
 ('north_s.skin', 'north skin, street wing', ''),
 ('nc_strut-0', 'north court struts', ''), ('ec_strut-0', 'east court struts', ''),
 ('cornice-0', 'main cornice, bottom', 'hide'), ('cornice-1', 'main cornice, middle', 'hide'),
 ('cornice-2', 'main cornice, top, and roof', 'roof'),
 ('tower_floor-0', 'tower floor', 'hide'), ('tower_s.liner', 'tower liners, north and south', 'hide'),
 ('tower_e.liner', 'tower liner, east', 'hide'), ('tower_s.skin', 'tower skins, north and south', ''),
 ('tower_e.skin', 'tower skin, east', ''), ('pent_n', 'penthouse, north wall', ''),
 ('pent_s', 'penthouse, south wall', ''), ('pent_e', 'penthouse, east wall', ''),
 ('pent_roof', 'penthouse roof', ''),
 ('crown-0', 'tower cornice, bottom', ''), ('crown-1', 'tower cornice, middle', ''),
 ('crown-2', 'tower cornice, top', ''), ('tower_s.over', 'observatory, north and south', ''),
 ('tower_e.over', 'observatory, east and west', ''), ('eave', 'eave', 'hide'),
 ('rib_ns', 'pyramid rib, north-south', 'hide'), ('rib_we', 'pyramid rib, east-west', 'hide'),
 ('spire_w', 'pyramid faces, east and west', ''), ('spire_s', 'pyramid faces, north and south', ''),
 ('cap', 'cap block', ''), ('neck1', 'neck, lower', ''), ('neck2', 'neck, upper', ''),
 ('glass1', 'lantern, bottom', ''), ('glass2', 'lantern, middle', ''), ('glass3', 'lantern, top', ''), ('base', 'base plate', 'hide')]

SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc',
       '7': 'abc', '8': 'abcdefg', '9': 'gfabcd'}
STROKE = {'a': ((0, 2), (1, 2)), 'b': ((1, 2), (1, 1)), 'c': ((1, 1), (1, 0)), 'd': ((0, 0), (1, 0)),
          'e': ((0, 0), (0, 1)), 'f': ((0, 1), (0, 2)), 'g': ((0, 1), (1, 1))}


def digits(text, cx, cy, h):
    """`text` in single strokes, `h` tall, centred on (cx, cy)."""
    k, pitch = h / 2, h * 0.8
    x = cx - (len(text) * pitch - (pitch - k)) / 2
    out = []
    for ch in text:
        out += [LineString([(x + a[0] * k, cy - h / 2 + a[1] * k), (x + b[0] * k, cy - h / 2 + b[1] * k)])
                for a, b in (STROKE[s] for s in SEG[ch])]
        x += pitch
    return out


def points(e):
    """An entity as a run of points, its arcs within 5 um, with no point written twice where arcs meet."""
    out = []
    for v in ezpath.make_path(e).flattening(0.005):
        if not out or math.dist(out[-1], (v.x, v.y)) > 1e-6:
            out.append((v.x, v.y))
    if len(out) > 2 and math.dist(out[0], out[-1]) <= 1e-6:
        out[-1] = out[0]
    return out


def read(path):
    outer, inner, marks, far = None, [], [], []
    for e in ezdxf.readfile(path).modelspace():
        p, layer = points(e), e.dxf.layer
        if layer == 'OUTER':
            assert outer is None, path
            outer = p
        elif layer == 'INNER':
            inner.append(p)
        else:
            (marks if layer == 'MARKS' else far).append(LineString(p))
    assert not (marks and far), path
    poly = Polygon(outer, inner)
    assert poly.is_valid, path
    if far:
        poly, marks = affinity.scale(poly, -1, 1, origin=(0, 0)), [affinity.scale(m, -1, 1, origin=(0, 0)) for m in far]
    x, y = poly.bounds[:2]
    move = lambda g: affinity.translate(g, -x, -y)
    return move(poly), [move(m) for m in marks]


def spot(poly, marks, how, h):
    """Where a part's number goes: on a face the building hides, else in a window's waste, else nowhere."""
    if how == 'hide':
        free = poly.buffer(-0.6).difference(unary_union([m.buffer(0.5) for m in marks]) if marks else Polygon())
        need = lambda n: (n * h * 0.8 / 2 + 0.2, h / 2 + 0.2)
        parts = sorted(getattr(free, 'geoms', [free]), key=lambda g: -g.area)[:1]
        big = parts[0]
        cands = [polylabel(big, 0.5)]
        bx = big.bounds
        cands += [c for c in (Polygon(box(bx[0], bx[1], bx[2], bx[3])).centroid,)]
        rng = np.random.default_rng(1)
        from shapely.geometry import Point
        cands += [Point(*p) for p in np.c_[rng.uniform(bx[0], bx[2], 400), rng.uniform(bx[1], bx[3], 400)]]
        return big, cands, need
    if how == '':
        holes = [Polygon(r) for r in poly.interiors]
        holes = [g.buffer(-0.5) for g in holes if g.area > 12]
        if not holes:
            return None
        g = max(holes, key=lambda g: g.area)
        return g, [g.centroid], lambda n: (n * h * 0.8 / 2, h / 2)
    return None


def label(num, poly, marks, how):
    for h in (3.5, 2.6, 1.9, 1.5):
        s = spot(poly, marks, how, h)
        if not s:
            return []
        g, cands, need = s
        for turn in (0, 90):
            w, v = need(len(num))
            if turn: w, v = v, w
            for c in cands:
                if g.contains(box(c.x - w, c.y - v, c.x + w, c.y + v)):
                    return [affinity.rotate(l, turn, origin=(c.x, c.y)) for l in digits(num, c.x, c.y, h)]
    return []


def tabbed(ring, gap):
    """The closed outline `ring` as open runs, broken by holding tabs away from its corners."""
    line = LineString(ring.coords)
    P = line.length
    n = max(2, round(2 * (P / 60) ** 0.6))
    c = np.array(ring.coords)
    seg = np.hypot(*np.diff(c, axis=0).T)
    at = np.r_[0, np.cumsum(seg)]
    # a place is good on a straight run, 1.5 mm or more from its ends, the longer the run the better
    good = [(a + 1.5, b - 1.5) for a, b, s in zip(at[:-1], at[1:], seg) if s > 5]
    if len(good) < 2:
        good = [(0.2, P - 0.2)]
    cuts = []
    for i in range(n):
        want = (i + 0.5) * P / n
        best = min((abs(want - min(max(want, a), b)), min(max(want, a), b)) for a, b in good)[1]
        if all(abs(best - q) > 4 or P < 40 for q in cuts):
            cuts.append(best)
    cuts = sorted(set(cuts))
    from shapely.ops import substring
    runs = []
    for a, b in zip(cuts, cuts[1:] + [cuts[0] + P]):
        s, e = a + gap / 2, b - gap / 2
        if e <= P:
            runs.append(list(substring(line, s, e).coords))
        elif s >= P:
            runs.append(list(substring(line, s - P, e - P).coords))
        else:
            runs.append(list(substring(line, s, P).coords) + list(substring(line, 0, e - P).coords)[1:])
    return runs


def pack(items, W, H, margin, gap, clamp, res=1.0):
    """Greedy, largest first: each part goes at the lowest, then leftmost place it fits, in any quarter turn."""
    gw, gh = int((W - 2 * margin) / res), int((H - 2 * margin) / res)
    sheets, placed = [], {}

    def raster(poly):
        from shapely import contains_xy, prepare
        g = poly.buffer(gap / 2 + 0.71 * res, join_style='mitre')
        x0, y0, x1, y1 = g.bounds
        nx, ny = math.ceil((x1 - x0) / res), math.ceil((y1 - y0) / res)
        X, Y = np.meshgrid(x0 + (np.arange(nx) + .5) * res, y0 + (np.arange(ny) + .5) * res)
        prepare(g)
        return contains_xy(g, X, Y), x0, y0

    # a part takes all of its outline, holes and all: holes are cut first, and one put in a hole
    # would be cut from waste already come loose
    order = sorted(items, key=lambda k: -Polygon(items[k].exterior).envelope.area)
    for key in order:
        poly = items[key]
        solid = Polygon(poly.exterior)
        turns = []
        for a in (0, 90, 180, 270):
            r = affinity.rotate(solid, a, origin=(0, 0))
            turns.append((a, *raster(r)))
        for s in range(len(sheets) + 1):
            if s == len(sheets):
                blank = np.zeros((gh, gw), bool)
                c = math.ceil((clamp - margin) / res)      # the corners stay clear for clamps
                blank[:c, :c] = blank[:c, -c:] = blank[-c:, :c] = blank[-c:, -c:] = True
                sheets.append(blank)
            occ, best = sheets[s], None
            for a, m, x0, y0 in turns:
                mh, mw = m.shape
                if mh > gh or mw > gw:
                    continue
                hit = fftconvolve(occ.astype(np.float32), m[::-1, ::-1].astype(np.float32), 'valid') > 0.5
                ys, xs = np.nonzero(~hit)
                if len(ys):
                    # the lowest top edge, then the lowest left
                    i = np.lexsort((xs, ys + mh))[0]
                    c = (ys[i] + mh, xs[i], a, ys[i], xs[i], m, x0, y0)
                    if best is None or c[:3] < best[:3]:
                        best = c
            if best:
                _, _, a, y, x, m, x0, y0 = best
                occ[y:y + m.shape[0], x:x + m.shape[1]] |= m
                placed[key] = (s, a, margin + x * res - x0, margin + y * res - y0)
                break
    return placed, len(sheets)


def write(f, W, H, jobs, kerf, gap):
    """One sheet's DXF and SVG: `jobs` its parts where they lie, each an outline, its marks and its number."""
    lay, k = {'ENGRAVE': [], 'LABEL': [], 'CUT1': [], 'CUT2': []}, kerf / 2
    for q, marks, lab in jobs:
        lay['ENGRAVE'] += [(list(m.coords), False) for m in marks]
        lay['LABEL'] += [(list(m.coords), False) for m in lab]
        for r in q.interiors:
            h = Polygon(r).buffer(-k, join_style='mitre')
            assert h.geom_type == 'Polygon', 'a hole vanished in the kerf'
            lay['CUT1'].append((list(h.exterior.coords), True))
        runs = tabbed(Polygon(q.exterior).buffer(k, join_style='mitre', mitre_limit=3).exterior, gap)
        lay['CUT2'] += [(r, False) for r in runs]
    # inner cuts column by column, so the head does not cross the sheet for each
    lay['CUT1'].sort(key=lambda c: (round(c[0][0][0] / 40), c[0][0][1]))
    doc = ezdxf.new('R2000'); doc.units = 4; doc.header['$MEASUREMENT'] = 1
    ms = doc.modelspace()
    rgb = {'ENGRAVE': (5, '#0000ff'), 'LABEL': (4, '#00b0b0'), 'CUT1': (6, '#ff00ff'), 'CUT2': (3, '#00a000')}
    with open(f + '.svg', 'w') as o:
        o.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}mm" height="{H}mm" viewBox="0 0 {W} {H}">\n')
        for name, (col, web) in rgb.items():
            doc.layers.add(name, color=col)
            o.write(f'<g id="{name}" fill="none" stroke="{web}" stroke-width="0.1">\n')
            for pts, closed in lay[name]:
                pts = pts[:-1] if closed else pts
                ms.add_lwpolyline([(round(x, 4), round(y, 4)) for x, y in pts], close=closed, dxfattribs={'layer': name})
                o.write('<path d="M' + 'L'.join(f'{x:.3f} {H - y:.3f}' for x, y in pts) + ('Z' if closed else '') + '"/>\n')
            o.write('</g>\n')
        o.write('</svg>\n')
    doc.saveas(f + '.dxf')
    return lay


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('flat'); ap.add_argument('cutlist'); ap.add_argument('out')
    ap.add_argument('--coupon', help='the flat parts of coupon.sv, laid on a scrap of their own')
    ap.add_argument('--kerf', type=float, default=0.15); ap.add_argument('--tab', type=float, default=0.15)
    ap.add_argument('--sheet', type=float, nargs=2, default=(762.0, 508.0)); ap.add_argument('--margin', type=float, default=6)
    ap.add_argument('--gap', type=float, default=2)
    ap.add_argument('--clamp', type=float, default=19.05, help='the square kept clear in each corner')
    a = ap.parse_args()
    count = {}
    for l in open(a.cutlist):
        m = re.match(r'\s+(\d+) × .* — (\S+)\.body\.dxf — ([^;]*)', l)
        if m: count[m[2]] = (int(m[1]), m[3].strip())
    know = {n[0] for n in NAMES}
    assert set(count) == know, (set(count) ^ know)
    parts, items = [], {}
    for i, (key, title, how) in enumerate(NAMES, 1):
        poly, marks = read(os.path.join(a.flat, key + '.body.dxf'))
        num = str(i)
        lab = [] if how == 'roof' else label(num, poly, marks, how)
        parts.append(dict(num=i, key=key, title=title, count=count[key][0], poly=poly, marks=marks, label=lab,
                          objects=count[key][1]))
        for j in range(count[key][0]):
            items[(i, j)] = poly
    W, H = a.sheet
    placed, n = pack(items, W, H, a.margin, a.gap, a.clamp)
    os.makedirs(a.out, exist_ok=True)
    report = []
    for s in range(n):
        shapes, jobs = [], []
        for (i, j), (sh, ang, dx, dy) in sorted(placed.items()):
            if sh != s: continue
            p = parts[i - 1]
            mv = lambda g: affinity.translate(affinity.rotate(g, ang, origin=(0, 0)), dx, dy)
            jobs.append((mv(p['poly']), [mv(m) for m in p['marks']], [mv(m) for m in p['label']]))
            shapes.append(((i, j), jobs[-1][0]))
            report.append(dict(sheet=s + 1, num=i, copy=j + 1, turn=ang, x=round(dx, 3), y=round(dy, 3)))
        lay = write(os.path.join(a.out, f'sheet-{s + 1}'), W, H, jobs, a.kerf, a.tab)
        # what must hold of a sheet
        for u in range(len(shapes)):
            b = shapes[u][1].bounds
            assert b[0] >= a.margin - .5 and b[1] >= a.margin - .5 and b[2] <= W - a.margin + .5 and b[3] <= H - a.margin + .5, shapes[u][0]
            for v in range(u):
                d = shapes[u][1].distance(shapes[v][1])
                assert d >= a.gap - 0.01, (shapes[u][0], shapes[v][0], d)
        used = sum(g.area for _, g in shapes) / (W * H)
        cut = sum(LineString(c).length for c, _ in lay['CUT1'] + lay['CUT2']) / 1000
        eng = sum(LineString(c).length for c, _ in lay['ENGRAVE'] + lay['LABEL']) / 1000
        print(f'sheet {s + 1}: {len(shapes)} parts, {used:.0%} used, {cut:.1f} m cut, {eng:.1f} m engraved, {len(lay["CUT1"])} holes')
    if a.coupon:
        x, jobs = 5, []
        for name in ('slots', 'tongue'):
            q, _ = read(os.path.join(a.coupon, name + '.dxf'))
            jobs.append((affinity.translate(q, x, 5), [], [])); x += q.bounds[2] + 4
        write(os.path.join(a.out, 'coupon'), 100.0, 30.0, jobs, a.kerf, a.tab)
    assert len(report) == sum(p['count'] for p in parts)
    json.dump(dict(sheet=[W, H], kerf=a.kerf, tab=a.tab, sheets=n, parts=[dict(num=p['num'], key=p['key'], title=p['title'],
              count=p['count'], objects=p['objects'], labelled=bool(p['label']), size=[round(v, 2) for v in p['poly'].bounds[2:]]) for p in parts], placed=report),
              open(os.path.join(a.out, 'parts.json'), 'w'), indent=1)
    print(len(report), 'parts on', n, 'sheets; without a number:', [p['num'] for p in parts if not p['label']])


if __name__ == '__main__':
    main()
