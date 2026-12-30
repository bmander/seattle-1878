"""Plants of the town beyond the photographs. Run by town.py.

Nothing here is evidence. The print of 1878 shows which land was cleared
(data/glover/ground_*.json), rows of fruit trees around the houses, brush on the
bluff and tall firs left standing among the lots. Photographs of the 1870s add
the stumps, felled trunks and tall dead firs, and two slopes of First Hill
with nothing else ("logged"). Each place is drawn from its own seed, so a new house moves only
the plants beside it. Views, streets and walks stay open.
"""
from math import cos, floor, hypot, pi, sin
from random import Random
import json

import numpy as np

from seattle.paths import DATA, PUBLIC
from seattle.builders import coal_wharf
from seattle.builders import planted
from seattle.maps import glover
from seattle import houses
from seattle.builders import lakes
from seattle import trees
from seattle.builders import yards
from seattle.cameras import Camera
from seattle.builders.pioneer_place import world

STEP = 13
# Land with hand-made planting, from photographs: left as it is.
# Rows of fruit trees that the print draws in two empty blocks: x, y, height.
# T, of about 1880, shows round crowns in rows in the first, between Third and
# Fourth at James. In the second, at Fifth and Cherry, S and T show only low growth.
ROWS = [(-103+9.4*i, -681+12.5*j, 3.8) for j in range(6) for i in range(8)]
ROWS += [(91, -499+9*j, 2.2) for j in range(8)]+[(100+9*i, -498, 2.2) for i in range(7)]
PLANTED = [(-325, 25, -870, 520), (-545, -325, -160, 304), (-490, -325, 304, 338), (-71, 112, -115, 118)]


def inside(x, y, ring):
    odd = False
    for (a, b), (c, d) in zip(ring, ring[1:]+ring[:1]):
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            odd = not odd
    return odd


def gap(x, y, p, q):
    u, v = q[0]-p[0], q[1]-p[1]
    t = min(1, max(0, ((x-p[0])*u+(y-p[1])*v)/(u*u+v*v or 1)))
    return hypot(x-p[0]-t*u, y-p[1]-t*v)


class Index:
    """Boxes or lines by the 40 m squares they touch."""
    def __init__(self, rows, box):
        self.cells = {}
        for row in rows:
            a, b, c, d = box(row)
            for i in range(floor(a/40), floor(c/40)+1):
                for j in range(floor(b/40), floor(d/40)+1):
                    self.cells.setdefault((i, j), []).append(row)

    def near(self, x, y):
        return self.cells.get((floor(x/40), floor(y/40)), ())


def traced(ground, free):
    """The firs and dead trunks that G shows on Denny Hill, firs.json."""
    book = json.loads((DATA/'firs.json').read_text())
    camera = Camera(book['photo'])
    o, rows = camera.position, []
    for q in book['firs']+book['snags']:
        fir = len(q) == 5
        u, foot = (q[3], q[4]) if fir else (q[0], q[2])
        ray = np.ravel(camera.rays(np.array([float(u)]), np.array([float(foot)]))[1])
        ray = ray/hypot(*ray[:2])
        # The knoll at Lenora stands farther back, behind the slope that they grow on.
        far = np.arange(850., 1200, 4)
        over = [o[2]+ray[2]*r-ground(o[0]+ray[0]*r, o[1]+ray[1]*r) for r in far]
        # Where the sightline meets the hill, or passes closest above it.
        i = next((i for i, h in enumerate(over) if h <= 0), int(np.argmin(np.divide(over, far))))
        # A house or a street there hides the foot, which is then farther back.
        while not free(o[0]+ray[0]*far[i], o[1]+ray[1]*far[i]):
            i += 1
        x, y = o[0]+ray[0]*far[i], o[1]+ray[1]*far[i]
        z = ground(x, y)
        def height(v):
            up = np.ravel(camera.rays(np.array([float(q[0])]), np.array([float(v)]))[1])
            return o[2]+up[2]/hypot(*up[:2])*far[i]-z
        top, turn = height(q[1]), .37*len(rows) % 6
        rows.append(['Snag', round(x, 1), round(y, 1), round(z, 2), round(top*(.93 if fir else 1), 1), round(turn, 1)])
        if fir:
            low = max(0, height(q[2]))
            rows.append(['Fir', round(x, 1), round(y, 1), round(z+low, 2), round(top-low, 1), round(turn, 1)])
    return rows


def build(t):
    """Rows of kind, x, y, foot, height, turn. The page draws those near the
    walk as solid trees and the others as cards. The first are those of planted.py,
    whose lives come with them."""
    plan = glover.outskirts()
    sea = json.loads((DATA/'grades.json').read_text())['outskirts']['high_water']['points'][::-1]
    lots = [tuple(r[:4]) for r in t.footprints]+[tuple(p[:4]) for s in [*houses.sites(), *json.loads((DATA/'register.json').read_text())]
                                                 for p in s.get('parts') or ()]
    built = Index(lots, lambda r: (r[0]-r[2]/2-14, r[1]-r[3]/2-14, r[0]+r[2]/2+14, r[1]+r[3]/2+14))
    lines = [(p, q, r['width']/2) for r in plan['roads'] for p, q in zip(r['points'], r['points'][1:])]
    lines += [(p[:2], q[:2], w) for p, q, w in t.roads]
    lines += [(p[:2], q[:2], 1.6) for p, q in zip(coal_wharf.INCLINE, coal_wharf.INCLINE[1:])]
    creek = t.place['creek']
    course = [world(u, v) for u, v, _ in creek['profile']]
    lines += [(p, q, .6) for p, q in zip(course, course[1:])]
    gulch = t.place['gulch']
    lines += [(p[:2], q[:2], .9) for p, q in zip(gulch['course'], gulch['course'][1:])]
    lines += [(b[:2], b[2:4], b[4]) for b in gulch['bridges']]
    lines += [(world(l, (a+b)/2), world(r, (a+b)/2), (b-a)/2) for l, r, a, b, _ in (creek['bridge'], creek['main'])]
    ways = Index(lines, lambda r: (min(r[0][0], r[1][0])-14, min(r[0][1], r[1][1])-14, max(r[0][0], r[1][0])+14, max(r[0][1], r[1][1])+14))
    photos = json.loads((PUBLIC/'survey/controls.json').read_text())['photos']
    sights = [(p['cam'], m['xyz']) for p in photos for m in p['marks']]
    seen = Index(sights, lambda r: (min(r[0][0], r[1][0])-6, min(r[0][1], r[1][1])-6, max(r[0][0], r[1][0])+6, max(r[0][1], r[1][1])+6))
    xs, ys = t.xs, t.ys
    made, taken = [], {}
    # The planks of the wharves.
    decked = lambda x, y: any(l <= x <= r and a <= y <= b for l, r, a, b, *_ in t.strand['decks'])

    def plant(kind, x, y, h, turn, wide, room=1.6, drawn=False):
        """Add a plant unless something stands there. wide is the crown's radius."""
        if planted.closed(x, y, kind):
            return
        if not drawn and any(a <= x <= b and c <= y <= d for a, b, c, d in PLANTED):
            return
        if any(abs(x-a) < w/2+room+wide*.5 and abs(y-b) < d/2+room+wide*.5 for a, b, w, d in built.near(x, y)):
            return
        if any(gap(x, y, p, q) < w+1.8+wide*.4 for p, q, w in ways.near(x, y)):
            return
        cell = floor(x/8), floor(y/8)
        if any(hypot(x-a, y-b) < .8*(wide+w) for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b, w in taken.get((cell[0]+i, cell[1]+j), ())):
            return
        if decked(x, y):
            return
        z = t.land(x, y) if xs[0] <= x <= xs[-1] and ys[0] <= y <= ys[-1] else houses.distant(x, y)
        if z < houses.TIDE+1.5 or lakes.wet(x, y):
            return
        # AY shows close scrub on this bank in 1878, and one old fir: data/glover/ground_yards.json.
        if kind == 'Fir' and x < -255 and 330 < y < 760:
            h = min(h, 9)
        if kind == 'Fir':
            h = max(2, yards.under(x, y, houses.skyline(x, y, z+h, 0, 1050))-z)
        if kind in ('Fir', 'Fruit', 'Maple', 'Alder'):
            h = trees.fit(x, y, h, wide, z)
            if h < 1.2:
                return
        else:
            h = trees.clear(x, y, h, wide)
            if not h:
                return
        for cam, mark in seen.near(x, y):
            u, v = mark[0]-cam[0], mark[1]-cam[1]
            k = ((x-cam[0])*u+(y-cam[1])*v)/(u*u+v*v or 1)
            if 0 < k < 1.02 and abs((x-cam[0])*v-(y-cam[1])*u)/hypot(u, v) < wide+.8 and cam[2]+k*(mark[2]-cam[2]) < z+h+1:
                return
        taken.setdefault(cell, []).append((x, y, wide))
        made.append([kind, round(x, 1), round(y, 1), round(z, 2), round(h, 1), round(turn, 1)])

    def obstacle(x, y):
        """What a plant of a photograph may not stand in."""
        if any(abs(x-a) < w/2 and abs(y-b) < d/2 for a, b, w, d in built.near(x, y)):
            return 'in a house'
        return 'on a wharf' if decked(x, y) else 'in a lake' if lakes.wet(x, y) else None
    made, sown = planted.build(t, obstacle)
    first = len(made)
    made += traced(lambda x, y: t.land(x, y) if y <= ys[-1] else houses.distant(x, y),
                   lambda x, y: not decked(x, y) and not any(abs(x-a) < w/2+2 and abs(y-b) < d/2+2 for a, b, w, d in built.near(x, y))
                   and all(gap(x, y, p, q) > w+1.5 for p, q, w in ways.near(x, y)))
    taken.update({(floor(x/8), floor(y/8)): [(x, y, 1)] for _, x, y, *_ in made[first:]})
    for _, x, y, _, h, _, *more in made[:first]:
        taken.setdefault((floor(x/8), floor(y/8)), []).append((x, y, more[1]/2 if more else .15*h))

    rng = Random(1878)
    for x, y, h in ROWS:
        plant('Fruit', x+rng.uniform(-.8, .8), y+rng.uniform(-.8, .8), h*rng.uniform(.8, 1.2), rng.uniform(0, 6), .42*h, drawn=True)

    # Fruit trees, a shade tree and currant bushes around the dwellings.
    for site in houses.sites():
        x, y, w, d = site['parts'][0][:4]
        if w*d > 260:
            continue
        rng = Random(site['id'])
        for i in range(rng.choice([2, 3, 4, 6, 7])):
            a, r = rng.uniform(0, 2*pi), rng.uniform(3, 12)
            what, size, turn = rng.random(), rng.random(), rng.uniform(0, 6)
            u, v = x+(w/2+r)*cos(a), y+(d/2+r)*sin(a)
            if what < .62:
                plant('Fruit', u, v, 3+2.4*size, turn, 1.6)
            elif what < .72:
                plant('Maple', u, v, 5+3*size, turn, 2.4)
            else:
                plant('Brush', u, v, 1+1.1*size, turn, .8, .6)

    # What grew between the lots, left from the forest or come up since.
    for i in range(floor(-840/STEP), floor(700/STEP)):
        for j in range(floor(-870/STEP), floor(1600/STEP)):
            rng = Random(i*4099+j)
            x, y = (i+rng.random())*STEP, (j+rng.random())*STEP
            what, size, turn = rng.random(), rng.random(), rng.uniform(0, 6)
            shore = t.interp(y, [(b, a) for a, b in reversed(sea)]) if y > -48 else -325
            if x < shore+9:
                continue
            clump = .5+.5*sin(x*.021+1.7*sin(y*.013))*cos(y*.019-x*.006)
            if x < shore+75 and y > 280:  # the bluff
                # Firs still covered it north of Pike in the view of 1876. Farther
                # north the view of about 1881 shows stumps and felled trunks.
                if y < 640 and what < .34:
                    plant('Fir', x, y, 12+17*size, turn, 2.4)
                elif y > 640 and what < .3:
                    plant('Log' if what < .14 else 'Stump', x, y, 4+9*size if what < .14 else .7+1.2*size, turn, .8)
                elif what < .62:
                    plant('Brush', x, y, 1.2+1.8*size, turn, 1, .8)
                elif what < .3*clump+.62:
                    plant('Alder', x, y, 3.5+3*size, turn, 1.6)
                continue
            if any(inside(x, y, ring) for ring in glover.logged()):
                if what < .2:
                    plant('Stump', x, y, .7+1.5*size*size, turn, .8)
                elif what < .33:
                    plant('Log', x, y, 5+9*size, turn, .8)
                elif what < .37:
                    plant('Snag', x, y, 12+20*size, turn, .5, 4)
                elif what < .7:
                    plant('Brush', x, y, .8+1.2*size, turn, .9, .8)
            elif any(inside(x, y, ring) for ring in glover.ground('thicket')):
                if what < .6:
                    plant('Alder', x, y, 5+4*size, turn, 1.8)
                elif what < .9:
                    plant('Brush', x, y, 1.2+1.6*size, turn, 1, .8)
            elif any(inside(x, y, ring) for ring in plan['cleared']):
                # Farther out, less has been cleared away.
                wild = min(1, max(.25, (x-60)/330, (y-520)/300))
                # The plates of 1882 show no living fir on the slope below Ninth.
                if what < .2*wild and any(inside(x, y, ring) for ring in glover.ground('open')):
                    plant('Stump' if what < .11*wild*clump else 'Brush', x, y, .8+1.3*size, turn, .9, .8)
                elif what < .11*wild*clump:
                    plant('Fir', x, y, 15+19*size, turn, 3.2, 4)
                elif what < .2*wild:
                    plant('Fir', x, y, 3+6*size, turn, 1.2)
                elif what < .2+.15*wild:
                    plant('Stump', x, y, .7+1.3*size*size, turn, .8)
                elif what < .2+.19*wild:
                    plant('Log', x, y, 4+8*size, turn, .8)
                elif what < .2+.225*wild:
                    plant('Snag', x, y, 9+20*size, turn, .5, 4)
                elif what < .5+.16*clump:
                    plant('Brush', x, y, .9+1.3*size, turn, .9, .8)
                elif what > .97:
                    plant('Maple', x, y, 5+4*size, turn, 2.4)
            elif -342 < x < 265 and y < 740 and what < .8:
                # Standing forest where the page's own, farther out, has a gap.
                plant('Fir', x, y, 17+18*size, turn, 2.6, 5)
    return made, sown
