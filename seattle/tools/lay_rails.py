"""Lay the rails of the later town: smooth lines through what the maps show, with exact joints and switches.

    python3 -m seattle.tools.lay_rails            lay the tracks of data/later/traced/rails.json into railways.json, and set
                                                  the trains of fleet.json on them where they stood
    python3 -m seattle.tools.lay_rails look       only say how each would lie

rails.json has the tracks as they were read off the maps, one a line, in the order in which they are laid. A track may
begin or end only on one that stands before it in the file:

    {"id": "T-x", "from": END, "via": [[x, y], ...], "to": END, "level": -51.43, "radius": 60, "hold": 0.5}

END is ["free"], where the track simply ends at the first or last point of `via`, ["free", [dx, dy]] if it runs in that
direction there because another goes on from it, or
    ["end", "T-y", 1]           joins the end of another, 0 for its first point and 1 for its last, and runs on in its direction
    ["on", "T-y", [x, y], 1]    a switch on T-y at the point nearest to that place. The track leaves it toward the growing
                                metres of T-y with 1, toward the falling ones with -1
    ["table", "TT-y"]           at the rim of a turntable, pointing at its middle
A piece of `via` can also be {"beside": "T-y", "by": 4.2, "from": [x, y], "to": [x, y]}: 4.2 m to the left of a track that
is laid already, seen in the direction from the first place to the second. `level` is a height, or [[x, y, z], ...], the height at the point of the track nearest to each place, even between them. null
is a track on the ground: it gets a height of its own there, so that it nowhere climbs more than an engine can. `radius` is the smallest one allowed, `hold` how far, in metres, the line may usually leave the map.
An end takes the height of what it joins, and the difference is spread over the track.
"""
import json
import subprocess
import sys

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

from seattle.paths import DATA

TRACES, RAILS, FLEET = DATA/'later/traced/rails.json', DATA/'later/ground/railways.json', DATA/'later/fleet.json'
STEEP = .032  # the steepest slope on the ground
OVER = .34  # the rail over the ground
BED = -51.43  # the rail over water
EASE = .025  # the slope over which a track comes to the height of the one it joins


def arc(p):
    return np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])


def nearest(p, q):
    """Where a line comes closest to a point: distance, metres along, the point and the direction there."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    d = np.diff(p, axis=0)
    long = np.hypot(*d.T)
    k = np.clip(((q-p[:-1])*d).sum(1)/long**2, 0, 1)
    at = p[:-1]+d*k[:, None]
    far = np.hypot(*(at-q).T)
    i = int(far.argmin())
    return far[i], arc(p)[i]+long[i]*k[i], at[i], d[i]/long[i]


def along(p, s):
    a = arc(p)
    return np.stack([np.interp(s, a, p[:, 0]), np.interp(s, a, p[:, 1])], 1)


def smooth(trace, first, last, radius, hold):
    """The smoothest line along a trace. first and last are directions at the ends, or None for a free one."""
    trace = np.asarray(trace, float)
    long = arc(trace)[-1]
    step = min(5, .075*radius)
    n = max(4, round(long/step))
    p = along(trace, np.linspace(0, long, n+1))
    tight = np.zeros(n+1)  # how firmly a point is held to the smallest radius
    for turn in range(150):
        h = np.hypot(*np.diff(p, axis=0).T).mean()
        rows, cols, values, right, count = [], [], [], [], 0

        def add(terms, value, weight):
            nonlocal count
            for col, v in terms:
                rows.append(count); cols.append(col); values.append(v*weight)
            right.append(value*weight)
            count += 1
        ends = arc(p)
        for i in range(n+1):
            _, _, at, d = nearest(trace, p[i])
            # Near a joint the track goes its own way, and elsewhere only what lies beside the trace counts.
            free = min(1 if first is None else ends[i]/14, 1 if last is None else (ends[-1]-ends[i])/14, 1)
            side = np.array([-d[1], d[0]])
            add([(2*i, side[0]), (2*i+1, side[1])], side@at, free/hold)
            add([(2*i, d[0]), (2*i+1, d[1])], d@at, .05)
        for i in range(1, n):
            bow, on = p[i-1]-2*p[i]+p[i+1], p[i+1]-p[i-1]
            bow = bow-on*(bow@on)/(on@on)
            most = .94*(on@on)/4/radius/max(np.hypot(*bow), 1e-9)
            for c in (0, 1):
                add([(2*(i-1)+c, 1), (2*i+c, -2), (2*(i+1)+c, 1)], 0, 25/h**2)
                if tight[i]:
                    add([(2*(i-1)+c, 1), (2*i+c, -2), (2*(i+1)+c, 1)], bow[c]*min(1, most), tight[i])
        for i in range(1, n-1):
            for c in (0, 1):
                add([(2*(i-1)+c, -1), (2*i+c, 3), (2*(i+1)+c, -3), (2*(i+2)+c, 1)], 0, 400/h**3)
        fixed = {0: trace[0], n: trace[-1]}
        if first is not None:
            fixed[1] = trace[0]+np.asarray(first)*h
        if last is not None:
            fixed[n-1] = trace[-1]-np.asarray(last)*h
        for i, q in fixed.items():
            for c in (0, 1):
                add([(2*i+c, 1)], q[c], 3000)
        a = coo_matrix((values, (rows, cols)), shape=(count, 2*n+2)).tocsr()
        q = spsolve((a.T@a).tocsc(), a.T@np.array(right)).reshape(-1, 2)
        # The points tend to crowd in the corners.
        q = along(q, np.linspace(0, arc(q)[-1], n+1))
        moved = np.abs(q-p).max()
        p = q
        bend = curve(p)
        sharp = bend*radius > .97
        if not sharp.any() and moved < .02:
            break
        for i in np.flatnonzero(sharp):
            tight[max(0, i-1):i+2] = np.maximum(20, tight[max(0, i-1):i+2]*1.15).clip(0, 400)
    return p


def curve(p):
    """Turn per metre at each point."""
    d = np.diff(p, axis=0)
    way = np.unwrap(np.arctan2(d[:, 1], d[:, 0]))
    long = np.hypot(*d.T)
    return np.concatenate([[0], np.abs(np.diff(way))/((long[1:]+long[:-1])/2), [0]])


def thin(p, off):
    """As few of the points as give the same line, within so many metres."""
    keep = {0, len(p)-1}
    heap = [(0, len(p)-1)]
    while heap:
        i, j = heap.pop()
        if j-i < 2:
            continue
        u = p[j]-p[i]
        far = np.abs(u[0]*(p[i:j+1, 1]-p[i, 1])-u[1]*(p[i:j+1, 0]-p[i, 0]))/(np.hypot(*u) or 1)
        k = int(far.argmax())
        if far[k] > off:
            keep.add(i+k)
            heap += [(i, i+k), (i+k, j)]
    return p[sorted(keep)]


def corners(p):
    d = np.diff(p, axis=0)
    return np.degrees(np.abs(np.diff(np.unwrap(np.arctan2(d[:, 1], d[:, 0])))))


def beside(line, by, a, b):
    """Points to the left of a stretch of a line."""
    line = np.asarray(line, float)
    s, t = nearest(line, a)[1], nearest(line, b)[1]
    out = []
    for q in along(line, np.linspace(s, t, max(2, round(abs(t-s)/8)))):
        _, _, at, d = nearest(line, q)
        d = d*(1 if t > s else -1)
        out.append((at+by*np.array([-d[1], d[0]])).tolist())
    return out


def heights(line, level):
    """The height at each point of the line."""
    if level is None or isinstance(level, (int, float)):
        return [level]*len(line)
    known = sorted((nearest(line, q[:2])[1], q[2]) for q in level)
    out = []
    for s in arc(np.asarray(line, float)):
        after = next((i for i, (t, _) in enumerate(known) if t > s), None)
        if after in (None, 0):
            out.append(known[0 if after == 0 else -1][1])
            continue
        (a, za), (b, zb) = known[after-1], known[after]
        out.append(None if za is None or zb is None else za+(zb-za)*(s-a)/(b-a))
    return out


def soil(points):
    out = subprocess.run(['node', 'seattle/tools/ground_heights.mjs'], input=json.dumps(points), capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def bed(line, level, fixed):
    """Heights for the points of a track that lies on the ground: as low as it can lie without going under it and
    without a slope over STEEP. fixed are the heights at its two ends, or None."""
    if all(z is not None for z in level):
        return line, level
    line = np.asarray(line, float)
    s, long = arc(line), arc(line)[-1]
    # Long straight pieces get points between, so that the track can follow the ground.
    more = [np.linspace(a, b, max(1, round((b-a)/25))+1)[:-1] if None in (za, zb) else [a] for a, b, za, zb in zip(s, s[1:], level, level[1:])]
    at = np.concatenate([*more, [long]])
    given = {round(float(a), 6): z for a, z in zip(s, level)}
    known = [given.get(round(float(a), 6)) for a in at]
    for e, z in zip((0, -1), fixed):
        if z is not None:
            known[e] = z
    fine = np.linspace(0, long, max(2, round(long/4)+1))
    low = np.array([BED if z is None else z+OVER for z in soil(np.round(along(line, fine), 2).tolist())])
    top = np.max(low[None, :]-STEEP*np.abs(fine[:, None]-fine[None, :]), axis=1)
    top = np.convolve(np.pad(top, 5, mode='edge'), np.ones(11)/11, 'valid')
    out = np.interp(at, fine, top)
    ties = [(a, z) for a, z in zip(at, known) if z is not None]
    if ties:
        a, z = np.array(ties).T
        far = np.abs(at[:, None]-a[None, :])*STEEP*1.2
        out = np.clip(out, (z-far).max(1), (z+far).min(1))
        out = np.array([k if k is not None else v for k, v in zip(known, out)])
    return along(line, at).round(2), out.tolist()


def lay(tracks, tables):
    laid = {}
    for t in tracks:
        via = [q for p in t.get('via', []) for q in (beside(laid[p['beside']]['line'], p['by'], p['from'], p['to']) if isinstance(p, dict) else [list(p)])]
        ends, points, ways, high = (t.get('from', ['free']), t.get('to', ['free'])), [None, None], [None, None], [None, None]
        for e, (kind, *rest) in enumerate(ends):
            way = -1 if e else 1  # the direction in which the track runs through this end
            if kind == 'free' and rest:
                points[e], ways[e] = np.array(via[-1 if e else 0]), np.array(rest[0])/np.hypot(*rest[0])
            elif kind == 'end':
                other = laid[rest[0]]
                line = np.array(other['line'])
                points[e] = line[-1 if rest[1] else 0]
                out = line[-1]-line[-2] if rest[1] else line[0]-line[1]
                ways[e], high[e] = way*out/np.hypot(*out), other['level'][-1 if rest[1] else 0]
            elif kind == 'on':
                line, level = np.array(laid[rest[0]]['line']), laid[rest[0]]['level']
                _, s, at, d = nearest(line, rest[1])
                points[e], ways[e] = at, way*rest[2]*d
                i = min(len(line)-2, int(np.searchsorted(arc(line), s, 'right'))-1)
                a, b, k = level[i], level[i+1], (s-arc(line)[i])/(arc(line)[i+1]-arc(line)[i])
                high[e] = None if a is None or b is None else a+(b-a)*k
            elif kind == 'table':
                table = tables[rest[0]]
                u = np.array(via[-1 if e else 0])-table['at']
                u /= np.hypot(*u)
                points[e], ways[e], high[e] = table['at']+u*table['radius'], way*u, table['level']
        ref = [np.array(p) for p in via if not any(q is not None and np.hypot(*(q-p)) < 2 for q in points)]
        ref = [p for p in [points[0], *ref, points[1]] if p is not None]
        radius = t.get('radius', 60)
        p = smooth(ref, *ways, radius, t.get('hold', .5))
        off = radius*.07**2/8
        for _ in range(9):
            line = thin(p, off).round(2)
            for e, q in enumerate(points):
                if q is not None:
                    line[-e] = np.round(q, 2)
            if len(line) < 3 or corners(line).max() < max(4.6, corners(p).max()+.3):
                break
            off /= 2
        line, level = bed(line, heights(line, t.get('level')), high)
        s = arc(line)
        for e in (0, 1):
            if high[e] is None or level[-e] is None:
                continue
            gap = high[e]-level[-e]
            reach = max(abs(gap)/EASE, 1)
            level = [z if z is None else z+gap*max(0, 1-(s[-1]-v if e else v)/reach) for z, v in zip(level, s)]
        away, where = max((nearest(line, q)[0], q) for q in ([list(q) for q in via] or [line[0].tolist()]))
        steep = max([abs(b-a)/(v-u) for a, b, u, v in zip(level, level[1:], s, s[1:]) if a is not None and b is not None] or [0])
        if steep > .045:
            i = max((k for k in range(len(level)-1) if None not in level[k:k+2]), key=lambda k: abs(level[k+1]-level[k])/(s[k+1]-s[k]))
            print(f"{t['id']} climbs {100*steep:.1f} % at {line[i].tolist()}")
        laid[t['id']] = dict(line=line.tolist(), level=level, facts=f"{s[-1]:7.0f} m {len(line):4} points, radius {1/max(curve(p).max(), 1e-4):5.0f}, corner {max([0, *corners(line)]):.1f}, "
                             f"up {100*steep:.1f} %, {away:.1f} m off the map" + (f' at {where[0]:.0f}, {where[1]:.0f}' if away > 1 else '') + (' <<<' if curve(p).max()*radius > 1.02 or away > 2.5 else ''))
    return laid


def short(level):
    level = [None if z is None else round(z, 2) for z in level]
    return level[0] if len(set(level)) == 1 else level


def follow(fleet, rails):
    """The trains stay where they are on the ground, on the line as it lies now."""
    moved = []
    for r in fleet:
        rail = rails.get(r.get('rail'))
        if not rail:
            continue
        old, new = np.array(r['line'], float), np.array(rail['line'], float)
        s = arc(old)
        front = along(old, [min(r.get('front', s[-1]), s[-1])])[0]
        if (nearest(new, old[-1])[1] < nearest(new, old[0])[1]):
            new = new[::-1]
        level = rail['level'] if isinstance(rail['level'], list) else [rail['level']]*len(rail['line'])
        if len(level) and not np.allclose(new[0], rail['line'][0]):
            level = level[::-1]
        # Only the stretch that the record had, from the vertex before it to the one after it.
        arcs = arc(new)
        i, j = np.searchsorted(arcs, nearest(new, old[0])[1]+.1)-1, np.searchsorted(arcs, nearest(new, old[-1])[1]-.1)
        i, j = max(0, int(i)), min(len(new)-1, max(int(j), int(i)+1))
        new, level = new[i:j+1], level[i:j+1]
        r['line'], r['level'] = new.tolist(), short(level)
        off, at, *_ = nearest(new, front)
        r['front'] = round(float(at), 1)
        moved.append((r['id'], off))
    return moved


def main(look=False):
    rails = json.loads(RAILS.read_text())
    by = {r['id']: r for r in rails}
    laid = lay(json.loads(TRACES.read_text()), {i: r for i, r in by.items() if r['kind'] == 'turntable'})
    for i, t in laid.items():
        print(f"{i:20} {t['facts']}" + ('' if i in by else '  NO RECORD'))
        if i in by:
            by[i]['line'], by[i]['level'] = t['line'], short(t['level'])
    if look:
        return
    RAILS.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rails)+'\n]\n')
    fleet = json.loads(FLEET.read_text())
    for i, off in follow(fleet['fleet'], by):
        if off > .15:
            print(f'{i} stands {off:.2f} m from where it was')
    save(fleet)


def save(fleet):
    head = json.dumps(fleet['about'], ensure_ascii=False)
    FLEET.write_text('{\n"about": '+head+',\n"fleet": [\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in fleet['fleet'])+'\n]\n}\n')


if __name__ == '__main__':
    main('look' in sys.argv[1:])
