"""Trees and brush north of the business district after 1884, read off the photographs.

    node test/photo-desk.mjs &
    python3 -m seattle.fits.fit_foliage_north                prints them
    python3 -m seattle.fits.fit_foliage_north --write        makes data/later/ground/yards-foliage-north.json
    python3 -m seattle.fits.fit_foliage_north draw GU out.png 0 540 500 929
                                                             the marks of a photograph on its scan

The marks are in data/later/foliage-north.json. A plant is [u, foot, top, width] in pixels of its scan: the column of
its stem, the row of its foot and of its top, and the width of its crown. Where something hides the foot, the second
number is a line of the plan on which the plant stands, as "x=-104.5" or "y=230", or a distance from the camera in
metres, "far=60". Its foot is then the ground there. A top as "h=6" is a height in metres, where the picture cuts it off. A mass is {"fill": [u, v, …], "far" or "x" or "y": …, "step": …}:
an outline on the ground, filled with plants of `high` metres from, to, and `wide`.

No plant stands in a house or a carriageway. A mass leaves out those of its time. A mark that falls in one comes up to five metres
nearer the camera until it is clear, for a plant that is seen stands before the wall, or else to the nearest clear place
within six metres. If there is none it is left out, and the run says so. A plant whose ground a house takes
later ends with the building of the house, and one on the ground of an older house begins when that is gone. These make
records of their own, with a letter after the id.
"""
import json
import sys

import cv2
import numpy as np

from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon

from seattle import later, photo_dates
from seattle.paths import DATA
from seattle.tools.photo_desk import Desk, ask

# The tide of src/tide.js.
SEA = -54.65

FILE = DATA/'later/ground/yards-foliage-north.json'
MARKS = DATA/'later/foliage-north.json'


def ray(desk, u, v):
    return desk.axes.T @ [(u-desk.middle[0])/desk.f, (desk.middle[1]-v)/desk.f, 1]


def land(points, year):
    """The ground at each [x, y] in a year. It is asked of the plan: the walk has the later ground
    only where the page has built it, and what is built depends on the picture shown last."""
    return json.loads(ask(eval=f"""(() => {{
      const later = study.viewer.later.ground, sea = {SEA};
      study.when.set({year});
      return {json.dumps(np.round(points, 3).tolist())}.map(([x, y]) => {{
        const found = later.top(x, y, {year});
        return found && found.z > sea ? found.z : study.terrain.height(x, y);
      }});
    }})()"""))


def sight(desk, u, v):
    """Where the ray through a pixel meets the ground of the picture's year."""
    way = ray(desk, u, v)
    s = np.concatenate([np.arange(5, 400, 2), np.arange(400, 2500, 10)])/np.hypot(*way[:2])
    p = desk.cam+s[:, None]*way
    under = np.array([np.nan if g is None else g for g in land(p[:, :2], desk.year)], float)
    hit = np.flatnonzero(p[:, 2] < under)
    return p[hit[0]] if len(hit) else None


def base(desk, u, foot):
    """The point on the ground under a mark."""
    if not isinstance(foot, str):
        return sight(desk, u, foot)
    axis, value = foot.split('=')
    way = ray(desk, u, desk.middle[1])
    if axis == 'far':
        p = desk.cam+way*float(value)/np.hypot(*way[:2])
    else:
        i = 'xy'.index(axis)
        p = desk.cam+way*(float(value)-desk.cam[i])/way[i]
        if (p-desk.cam) @ way < 0:
            return None
    z = land([p[:2]], desk.year)[0]
    return None if z is None else np.array([p[0], p[1], z])


def plant(desk, u, foot, top, wide):
    p = base(desk, u, foot)
    if p is None:
        raise SystemExit(f'{desk.letter} {u},{foot}: no ground')
    # The top stands over the foot, whichever way the camera tilts.
    zs = p[2]+np.linspace(0, 70, 1401)
    rows = desk.px(np.c_[np.full(1401, p[0]), np.full(1401, p[1]), zs])[:, 1]
    high = float(top[2:]) if isinstance(top, str) else float(np.interp(-top, -rows, zs)-p[2])
    deep = desk.axes[2] @ (p-desk.cam)
    return [round(float(p[0]), 1), round(float(p[1]), 1), round(high, 1), round(float(min(38.9, wide*deep/desk.f)), 1)]


def within(ring, x, y):
    odd = False
    for (a, b), (c, d) in zip(ring, ring[-1:]+ring[:-1]):
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            odd = not odd
    return odd


def mass(q):
    """Plants that fill an outline on the ground, a step apart and none in line."""
    ring = [tuple(p) for p in zip(q['outline'][::2], q['outline'][1::2])]
    step, (low, high), wide, out = q['step'], q['high'], q['wide'], []
    luck = np.random.default_rng(int(abs(sum(q['outline']))*10) % 99991)
    x0, x1, y0, y1 = min(p[0] for p in ring), max(p[0] for p in ring), min(p[1] for p in ring), max(p[1] for p in ring)
    for j, y in enumerate(np.arange(y0, y1+step, step*.87)):
        for x in np.arange(x0+(j % 2)*step/2, x1+step, step):
            a, b, h, w = x+luck.uniform(-.3, .3)*step, y+luck.uniform(-.3, .3)*step, luck.uniform(low, high), luck.uniform(.8, 1.15)*wide
            if within(ring, a, b):
                out.append([round(float(a), 1), round(float(b), 1), round(float(h), 1), round(float(w), 1)])
    return out


def houses():
    """The houses and streets of the later town: a tree of their plans, and of each its id, start and end."""
    lives, plans, days = photo_dates.lives(), [], []
    for h in later.everything():
        ring = later.rings(h)[0] if h.get('at') and not h.get('x') else ()
        if len(ring) > 2:
            life = lives[h['id']]
            plans.append(Polygon(ring).buffer(.3))
            days.append((h['id'], life.get('start') or 0, life.get('end') or 9999))
    # The carriageways: a street without its outer three metres, where trees may stand at the walk.
    for r in json.loads((DATA/'later/ground/streets.json').read_text()):
        if r['kind'] == 'street' and len(r.get('line', [])) > 1 and r.get('width', 10) > 7:
            plans.append(LineString(r['line']).buffer(r.get('width', 10)/2-3, cap_style='flat'))
            days.append((r['id'], r.get('start') or 0, r.get('end') or 9999))
    return STRtree(plans), plans, days


def standing(town, p, start, end):
    """The houses and streets over a point between two years."""
    tree, plans, days = town
    at = Point(p[:2])
    return [days[k] for k in tree.query(at) if plans[k].contains(at) and days[k][1] < end and days[k][2] > start]


def seen(r):
    """The years between which the photographs vouch for a plant."""
    a, b = (r.get('built') or [None, None])[1] or r.get('start') or 0, (r.get('gone') or [None, None])[0] or r.get('end') or 9999
    return min(a, b)-.01, max(a, b)+.01


def clear(town, desk, p, start, end):
    """A plant out of the houses and streets of its time: toward the camera along its ray, or else to the nearest place."""
    was = np.array(p[:2])
    if not standing(town, was, start, end):
        return p
    if desk is not None:
        cam = desk.cam[:2]
        far = np.hypot(*(was-cam))
        for near in np.arange(.25, 5.1, .25):
            x, y = np.round(was+(cam-was)*near/far, 1)
            if not standing(town, (x, y), start, end):
                k = 1-near/far
                return [round(float(x), 1), round(float(y), 1), round(float(p[2]*k), 1), round(float(p[3]*k), 1)]
    for off in np.arange(.5, 6.1, .5):
        for turn in np.arange(0, 2*np.pi, np.pi/8):
            q = np.round(was+off*np.array([np.cos(turn), np.sin(turn)]), 1)
            if not standing(town, q, start, end):
                return [round(float(q[0]), 1), round(float(q[1]), 1), *p[2:]]
    return None


def still(at, start, end, year):
    """For each plant the years about its picture in which the ground under it stays as it is. The scene
    sets a plant on the ground of its first year, so it would hang in the air after the ground was cut."""
    a, b = max(start, 1883), min(end, 1904)
    turns = json.loads(ask(eval=f"""(() => {{
      const {{ plan }} = study.viewer.later.ground, a = {a}, b = {b}, year = {min(max(year, a+.02), b-.02)};
      return {json.dumps([p[:2] for p in at])}.map(([x, y]) => {{
        const now = plan.earth(x, y, year), same = (t) => Math.abs((plan.earth(x, y, t) ?? now) - now) < 0.4;
        let from = null, to = null;
        for (let t = year; t > a + 0.01; t -= 0.05) if (!same(t)) {{ from = t + 0.05; break; }}
        if (from === null && !same(a + 0.01)) from = a + 0.05;
        for (let t = year; t < b; t += 0.05) if (!same(t)) {{ to = t - 0.05; break; }}
        return [from, to];
      }});
    }})()""")) if at else []
    return [(start if u is None else round(u, 2), end if v is None else round(v, 2), u is not None or v is not None) for u, v in turns]


def shares(town, r, year):
    """The record, and one more for each time at which houses take or leave the ground of some of its plants."""
    start, end, parts = r.get('start') or 0, r.get('end') or 9999, {}
    for p, (a, b, cut) in zip(r['at'], still(r['at'], start, end, year)):
        by = ['the ground'] if cut else []
        for name, u, v in sorted(standing(town, p, a, b), key=lambda h: h[1]):
            if u-a > b-v:
                b, by = min(b, u), by+[name]
            else:
                a, by = max(a, v), by+[name]
        if b-a > .4:
            parts.setdefault((a, b), ([], set()))[0].append(p)
            parts[a, b][1].update(by)
        else:
            print(r['id'], p, 'has no time free of', by, file=sys.stderr)
    out = []
    for n, ((a, b), (at, by)) in enumerate(sorted(parts.items(), key=lambda q: (bool(q[1][1]), q[0]))):
        q = dict(r, at=at)
        if by:
            if by-{'the ground'}:
                q['why'] += f" The ground is that of {', '.join(sorted(by-{'the ground'}))} at another time."
            if 'the ground' in by:
                q['why'] += ' The ground was cut or filled here at another time.'
            if a > start:
                q.update(start=a, built=[a, max(a, (r.get('built') or [a, a])[1])])
            if b < end:
                q.update(end=b, gone=[min(b, (r.get('gone') or [b, b])[0] or b), b])
        if n:
            q['id'] += chr(96+n)
        out.append(q)
    return out


def rows():
    desks, out, town = {}, [], houses()
    for m in json.loads(MARKS.read_text()):
        r = {k: v for k, v in m.items() if k not in ('photo', 'marks', 'fill')}
        if r['kind'] == 'plants':
            at, span = [], seen(r)
            for p in r.get('at', []):
                q = clear(town, None, p, *span)
                if q != p:
                    print(m['id'], p, 'in a house or a street, now', q, file=sys.stderr)
                at += [q] if q else []
            if m.get('marks'):
                if m['photo'] not in desks:
                    desks[m['photo']] = Desk(m['photo'])
                for mark in m['marks']:
                    p = clear(town, desks[m['photo']], plant(desks[m['photo']], *mark), *span)
                    if p is None:
                        print(m['id'], m['photo'], mark, 'falls in a house or a street', file=sys.stderr)
                    else:
                        at.append(p)
            for q in m.get('fill', []):
                at += [p for p in mass(q) if not standing(town, p, *span)]
            r['at'] = at
            out += shares(town, r, desks[m['photo']].year if m.get('photo') in desks else Desk(m['photo']).year if m.get('photo') else sum(span)/2)
        else:
            out.append(r)
    return out


def draw(letter, out, box):
    desk, s = Desk(letter), 1400/(box[2]-box[0])
    im = desk.piece(*box)
    for r in rows():
        if r['kind'] != 'plants':
            continue
        if not (r.get('start') or 0) <= desk.year < (r.get('end') or 9999):
            continue
        for x, y, h, *w in r['at']:
            z = land([[x, y]], desk.year)[0]
            if z is None:
                continue
            a, b = desk.px([[x, y, z], [x, y, z+h]])
            if np.isnan([*a, *b]).any():
                continue
            half = (w[0] if w else h*.7)*desk.f/(desk.axes[2] @ ([x, y, z]-desk.cam))/2
            l, t, e, f = [int((k-c)*s) for k, c in ((b[0]-half, box[0]), (b[1], box[1]), (b[0]+half, box[0]), (a[1], box[1]))]
            if max(abs(k) for k in (l, t, e, f)) < 20000:
                cv2.rectangle(im, (l, t), (e, f), dict(fir=(80, 255, 80), mast=(80, 255, 80), street=(0, 200, 255), shrub=(255, 160, 60)).get(r['sort'], (80, 80, 255)), 1, 16)
    cv2.imwrite(out, im)


if __name__ == '__main__':
    if sys.argv[1:2] == ['draw']:
        draw(sys.argv[2], sys.argv[3], [int(k) for k in sys.argv[4:8]])
    else:
        found = rows()
        if '--write' in sys.argv:
            FILE.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in found)+'\n]\n')
        for r in found:
            print(r['id'], r.get('name'), r.get('sort', r['kind']), r.get('at') or r.get('outline'))
