"""Pieces of a building. Each names the points a photograph can show and
draws itself with the same numbers, so a fit and the mesh cannot disagree.
"edges" pairs the points that a clear line joins (witness.py).

Metres in the frame of the front wall: x runs to the right for someone
facing it, y into the building, z is the elevation. A piece is a record in
data/buildings/*.json. Its numbers may be expressions of the building's sizes.
A piece with "on": [x, y, degrees] sits on another wall: its own frame starts
there, turned counterclockwise. One with "walk": false can be picked but is not
built: a board of another year. One with "thing": name comes and goes with that
entry of data/chronology/things.json, and not with the building.
"""
GLASS, DARK, SHINGLE, BRICK, SHADOW = 46, 5, 15, 17, 22


def across(piece, *names):
    return [piece[n] for n in names]


def box(f, m, x, y, z, ao=25):
    """A box between pairs of limits."""
    f.b(m, sum(x)/2, sum(y)/2, z[0], x[1]-x[0], y[1]-y[0], z[1]-z[0], ao)


RECTANGLE = [('left bottom', 'right bottom'), ('right bottom', 'right top'), ('right top', 'left top'), ('left top', 'left bottom')]


class Walls:
    """A block with clapboards on the front. Fields: x, y, z limits, paint.
    "under" is what it stands on: footing (dark boards), boards (the siding
    carried down), posts, or nothing. "foot" is the lowest ground beneath."""
    def points(self, p):
        return {f'{row}{side} {end}': (x, y, z)
                for row, y in zip(('', 'back '), p['y'])
                for side, x in zip(('left', 'right'), p['x'])
                for end, z in zip(('bottom', 'top'), p['z'])}

    def edges(self, p):
        return [e for e in RECTANGLE if e != RECTANGLE[0]]+[(f'{s} top', f'back {s} top') for s in ('left', 'right')]+[(f'back {s} bottom', f'back {s} top') for s in ('left', 'right')]

    def draw(self, f, p):
        (l, r), (a, b), (lo, hi) = across(p, 'x', 'y', 'z')
        paint, trim = p.get('paint', 1), p.get('trim', 4)
        f.start()
        box(f, paint, (l, r), (a, b), (lo, hi))
        under, foot = p.get('under', 'footing' if p.get('footing', True) else ''), min(p.get('foot', lo-3), lo-.3)
        if under == 'footing':
            box(f, SHADOW, (l+.04, r-.04), (a+.04, b-.04), (min(foot, lo-3), lo), 13)
        elif under == 'boards':
            # The siding goes on down to the ground, below a board at floor height.
            box(f, paint, (l+.02, r-.02), (a+.02, b-.02), (foot, lo), 20)
            box(f, trim, (l-.04, r+.04), (a-.04, b+.04), (lo-.16, lo+.02), 22)
        elif under == 'posts':
            box(f, SHADOW, (l+.03, r-.03), (a+.03, b-.03), (lo-.24, lo), 15)
            n, m = [max(2, round((q-o)/2.6)+1) for o, q in ((l, r), (a, b))]
            for i in range(n):
                for j in range(m):
                    if i in (0, n-1) or j in (0, m-1):
                        x, y = l+.13+(r-l-.26)*i/(n-1), a+.13+(b-a-.26)*j/(m-1)
                        box(f, 16, (x-.09, x+.09), (y-.09, y+.09), (foot, lo-.2))
        f.start(1)
        for x in (l, r):
            for y in (a, b):
                f.b(trim, x, y, foot if under == 'boards' else lo, .17, .17, hi-(foot if under == 'boards' else lo), 21)


class Gable:
    """A pitched roof with its ridge along y. Fields: x, y, eave, ridge, lap past the front.
    With "hip" the back end slopes too, and the ridge stops that far before it."""
    def points(self, p):
        (l, r), (a, b) = p['x'], p['y']
        over, out = p.get('over', .3), p.get('ends', .25)
        c = p.get('at', (l+r)/2)
        return {f'{name} {row}': (x, y-(p.get('hip', 0) if (name, row) == ('ridge', 'back') else 0), z)
                for row, y in (('front', a-p.get('lap', 0)), ('back', b+out))
                for name, x, z in (('left eave', l-over, p['eave']), ('right eave', r+over, p['eave']),
                                   ('ridge', c, p['ridge']))}

    def edges(self, p):
        return [(f'{a} front', f'{a} back') for a in ('left eave', 'ridge', 'right eave')]+[
            (f'{a} {row}', f'ridge {row}') for a in ('left eave', 'right eave') for row in ('front', 'back')]

    def draw(self, f, p):
        q = self.points(p)
        f.start()
        for side in ('left', 'right'):
            lower = [q[f'{side} eave {row}'] for row in ('front', 'back')]
            upper = [q[f'ridge {row}'] for row in ('back', 'front')]
            f.face(p.get('paint', SHINGLE), *(lower+upper))
            f.face(SHADOW, *[(x, y, z-.12) for x, y, z in lower+upper])
            f.line(p.get('trim', 4), *[(x, y, z-.06) for x, y, z in lower], .07)
        if p.get('hip'):
            end = [q[k] for k in ('left eave back', 'right eave back', 'ridge back')]
            f.face(p.get('paint', SHINGLE), *end)
            f.line(p.get('trim', 4), *[(x, y, z-.06) for x, y, z in end[:2]], .07)
        for y in p['y'][:1 if p.get('hip') else 2]:
            f.face(p.get('gable', 1), (p['x'][0], y, p['eave']), (p['x'][1], y, p['eave']),
                   (q['ridge front'][0], y, p['ridge']-.05))


class Piles:
    """A deck on rows of piles. Fields: x, y, top of the deck, foot of the piles."""
    def points(self, p):
        return {f'{side} {row}': (x, y, p['top']) for side, x in zip(('left', 'right'), p['x']) for row, y in zip(('front', 'back'), p['y'])}

    def edges(self, p):
        return [('left front', 'right front'), ('left front', 'left back'), ('right front', 'right back')]

    def draw(self, f, p):
        (l, r), (a, b), top = p['x'], p['y'], p['top']
        f.start()
        box(f, 16, (l, r), (a, b), (top-.3, top))
        n, m = [max(2, round((q-o)/3)+1) for o, q in ((l, r), (a, b))]
        for i in range(n):
            for j in range(m):
                x, y = l+.2+(r-l-.4)*i/(n-1), a+.2+(b-a-.4)*j/(m-1)
                box(f, 16, (x-.13, x+.13), (y-.13, y+.13), (p['foot'], top-.3))


class Hip:
    """A hipped roof. Fields: x, y, eave, ridge, over (eaves past the walls).
    The ridge runs along the longer side. A square plan gives a pyramid."""
    def points(self, p):
        o = p.get('over', .35)
        (l, r), (a, b) = [(q[0]-o, q[1]+o) for q in (p['x'], p['y'])]
        half = min(r-l, b-a)/2
        c, m = (l+r)/2, (a+b)/2
        tips = [(c, a+half), (c, b-half)] if b-a > r-l else [(l+half, m), (r-half, m)]
        return {'left eave front': (l, a, p['eave']), 'right eave front': (r, a, p['eave']),
                'left eave back': (l, b, p['eave']), 'right eave back': (r, b, p['eave']),
                'ridge front': (*tips[0], p['ridge']), 'ridge back': (*tips[1], p['ridge'])}

    def edges(self, p):
        return [('left eave front', 'right eave front'), ('left eave front', 'left eave back'),
                ('right eave front', 'right eave back'), ('ridge front', 'ridge back')]

    def draw(self, f, p):
        q = self.points(p)
        lf, rf, lb, rb, s, t = [q[k] for k in ('left eave front', 'right eave front', 'left eave back', 'right eave back', 'ridge front', 'ridge back')]
        deep = s[0] == t[0]
        sides = [(lf, rf, s), (rf, rb, t, s), (rb, lb, t), (lb, lf, s, t)] if deep else [(lf, rf, t, s), (rf, rb, t), (rb, lb, s, t), (lb, lf, s)]
        f.start()
        for side in sides:
            f.face(p.get('paint', SHINGLE), *side)
        f.face(SHADOW, *[(x, y, z-.1) for x, y, z in (lf, rf, rb, lb)])
        for a, b in ((lf, rf), (rf, rb), (rb, lb), (lb, lf)):
            f.line(p.get('trim', 4), *[(x, y, z-.06) for x, y, z in (a, b)], .07)


def ring(p, grow=0):
    """Corners of eight equal walls inside x and y, from the left end of the front wall."""
    (l, r), (a, b) = [(q[0]-grow, q[1]+grow) for q in (p['x'], p['y'])]
    u, v = (r-l)*(1-.5**.5), (b-a)*(1-.5**.5)
    return [(l+u, a), (r-u, a), (r, a+v), (r, b-v), (r-u, b), (l+u, b), (l, b-v), (l, a+v)]


class Eight(Walls):
    """A block of eight walls. Its points are the corners of the square around it."""
    def draw(self, f, p):
        lo, hi = p['z']
        for m, grow, a, b in ((SHADOW, -.04, lo-3, lo), (p.get('paint', 1), 0, lo, hi)):
            f.start()
            q = ring(p, grow)
            for (x, y), (u, v) in zip(q, q[1:]+q[:1]):
                f.face(m, (x, y, a), (u, v, a), (u, v, b), (x, y, b))
        for x, y in ring(p):
            f.line(p.get('trim', 4), (x, y, lo), (x, y, hi), .1)


class Spire(Hip):
    """A pointed roof over eight walls, with hollow slopes and a post on top."""
    def draw(self, f, p):
        q, low, high = ring(p, p.get('over', .35)), p['eave'], p['ridge']
        c, m = sum(p['x'])/2, sum(p['y'])/2
        inner = [(c+(x-c)*.5, m+(y-m)*.5, low+(high-low)*.4) for x, y in q]
        outer = [(x, y, low) for x, y in q]
        f.start()
        for i in range(8):
            j = (i+1) % 8
            f.face(p.get('paint', SHINGLE), outer[i], outer[j], inner[j], inner[i])
            f.face(p.get('paint', SHINGLE), inner[i], inner[j], (c, m, high))
        f.face(SHADOW, *[(x, y, z-.1) for x, y, z in outer])
        for i in range(8):
            f.line(p.get('trim', 4), *[(x, y, z-.06) for x, y, z in (outer[i], outer[(i+1) % 8])], .07)
        box(f, p.get('trim', 4), (c-.09, c+.09), (m-.09, m+.09), (high-.3, high+.9))


class Lean:
    """A roof with one slope. Fields: x, y, front and back heights, base of the wall under it."""
    def points(self, p):
        l, r = p['x']
        o = p.get('over', .25)
        (a, b), (h, k) = p['y'], (p['front'], p['back'])
        return {f'{side} {row}': (x, y, z) for side, x in (('left', l-o), ('right', r+o))
                for row, y, z in (('front', a-o, h), ('back', b, k))}

    def edges(self, p):
        return [('left front', 'right front'), ('left back', 'right back'), ('left front', 'left back'), ('right front', 'right back')]

    def draw(self, f, p):
        q = self.points(p)
        roof = [q[k] for k in ('left front', 'right front', 'right back', 'left back')]
        f.start()
        f.face(p.get('paint', SHINGLE), *roof)
        f.face(SHADOW, *[(x, y, z-.1) for x, y, z in roof])
        # The walls end level. Close the wedges between them and the slope.
        (a, b), low = p['y'], p['base']
        for x in p['x']:
            f.face(p.get('gable', 1), (x, a, low), (x, b, low), (x, b, p['back']-.05), (x, a, p['front']-.05))
        for y, z in ((a, p['front']), (b, p['back'])):
            f.face(p.get('gable', 1), (p['x'][0], y, low), (p['x'][1], y, low), (p['x'][1], y, z-.05), (p['x'][0], y, z-.05))


class Cornice:
    """Mouldings on brackets. Fields: x limits, top, out, high, y of the wall, brackets, drop."""
    def points(self, p):
        l, r = p['x']
        y, e = p.get('y', 0), p.get('end', 0)
        return {'left outer': (l-e, y-p['out'], p['top']), 'left wall': (l-e, y, p['top']),
                'right outer': (r+e, y-p['out'], p['top']), 'right wall': (r+e, y, p['top'])}

    def edges(self, p):
        return [('left outer', 'right outer'), ('left wall', 'left outer'), ('right outer', 'right wall')]

    def draw(self, f, p):
        (l, r), out, high = p['x'], p['out'], p['high']
        y, e, top, trim = p.get('y', 0), p.get('end', 0), p['top'], p.get('trim', 4)
        f.start()
        # Crown, soffit board and a shallow frieze against the wall.
        for a, b, w in ((0, .38, 1), (.38, .7, .9), (.7, 1, .8)):
            box(f, trim, (l-e*w, r+e*w), (y-out*w, y+.02), (top-high*b, top-high*a))
        n, drop = p.get('brackets', 0), p.get('drop', .6)
        for i in range(n):
            x = l+.12+(r-l-.24)*i/max(1, n-1)
            f.start()
            z = top-high
            box(f, trim, (x-.07, x+.07), (y-out*.72, y), (z-drop*.36, z))
            box(f, trim, (x-.055, x+.055), (y-out*.42, y), (z-drop*.74, z-drop*.36))
            box(f, trim, (x-.045, x+.045), (y-out*.2, y), (z-drop, z-drop*.74))


class Windows:
    """A row of sash. Fields: at (centres), sill, high (to the spring of an arch),
    wide, hood, arched, y of the wall. "raised" gives single windows a higher sill,
    where the ground stands against the wall, "heads" a lower head, under a roof.
    None leaves one out."""
    def points(self, p):
        q, y, w = {}, p.get('y', 0)-.12, p['wide']/2
        cap = p.get('hood')
        for i, x in enumerate(p['at'], 1):
            for end, z in (('sill', p['sill']), ('head', p['sill']+p['high'])):
                q[f'{i} {end} left'], q[f'{i} {end} right'] = (x-w, y, z), (x+w, y, z)
            q[f'{i} middle'] = (x, y, p['sill']+p['high']/2)
            if cap:
                z, a = p['sill']+p['high']+cap['high'], w+cap['side']
                q[f'{i} hood left'], q[f'{i} hood right'] = (x-a, y+.12-cap['out'], z), (x+a, y+.12-cap['out'], z)
        return q

    def edges(self, p):
        return [(f'{i} {a}', f'{i} {b}') for i in range(1, len(p['at'])+1) for a, b in (
            ('sill left', 'sill right'), ('sill right', 'head right'), ('head right', 'head left'), ('head left', 'sill left'))]

    def draw(self, f, p):
        cap, y = p.get('hood'), p.get('y', 0)
        g = f.offset(0, y) if y else f
        trim = p.get('trim', 4)
        cols, rows = p.get('panes', (2, 2))
        for i, x in enumerate(p['at']):
            sill = p.get('raised', {}).get(i, p['sill'])
            head = p.get('heads', {}).get(i, p['sill']+p['high'])
            if sill is None or head is None:
                continue
            g.window(x, sill, p['wide'], head-sill, i in p.get('lit', ()), trim, 16, cols, rows, False,
                     'round' if p.get('arched') else '')
            if cap:
                g.start()
                z, a, out = p['sill']+p['high'], p['wide']/2+cap['side'], cap['out']
                box(g, trim, (x-a+.09, x+a-.09), (-out*.45, 0), (z+.1, z+cap['high']*.62))
                box(g, trim, (x-a, x+a), (-out, 0), (z+cap['high']*.62, z+cap['high']))
                g.start(1)
                for s in (-1, 1):
                    u = x+s*(a-.12)
                    box(g, trim, (u-.06, u+.06), (-out*.7, 0), (z+cap['high']*.25, z+cap['high']*.62))
                    box(g, trim, (u-.05, u+.05), (-out*.36, 0), (z-.18, z+cap['high']*.25))


class Bays:
    """A shop front of piers and recessed openings.

    Fields: piers (centres), wide, z limits, recess, transom, panes, doors
    (openings with a door, counted from 1), sill for the rest, lows (a higher
    sill for an opening in the bank, or None).
    """
    def points(self, p):
        middle = sum(p['z'])/2
        q = {f'pier {i}': (x, -.08, middle) for i, x in enumerate(p['piers'], 1)}
        for end, z in zip(('foot', 'top'), p['z']):
            q[end+' left'], q[end+' right'] = [(p['piers'][i], -.08, z) for i in (0, -1)]
        return q

    def edges(self, p):
        return [('top left', 'top right')]

    def draw(self, f, p):
        (lo, hi), half, trim = p['z'], p['wide']/2, p.get('trim', 4)
        light, cols = p.get('transom', .55), p.get('panes', 2)
        for i, x in enumerate(p['piers']):
            f.start()
            box(f, trim, (x-half, x+half), (-.1, .02), (lo, hi))
            f.start(1)
            box(f, trim, (x-half-.05, x+half+.05), (-.15, .02), (lo, lo+.34))
            box(f, trim, (x-half-.05, x+half+.05), (-.15, .02), (hi-.2, hi))
        for i, (a, b) in enumerate(zip(p['piers'], p['piers'][1:]), 1):
            l, r = a+half, b-half
            f.start()
            box(f, DARK, (l, r), (-.03, .02), (lo, hi))
            bottom = lo+(.12 if i in p.get('doors', ()) else p.get('sill', .5))
            raised = p['lows'][i-1] if 'lows' in p and i not in p.get('doors', ()) else None
            if raised:
                bottom = min(max(bottom, raised), hi-light-.7)
            f.face(GLASS, (l+.1, -.05, hi-light, 0, 0, 40+i), (r-.1, -.05, hi-light, 255, 0, 40+i),
                   (r-.1, -.05, hi-.12, 255, 255, 40+i), (l+.1, -.05, hi-.12, 0, 255, 40+i))
            f.face(GLASS, (l+.1, -.05, bottom, 0, 0, 80+i), (r-.1, -.05, bottom, 255, 0, 80+i),
                   (r-.1, -.05, hi-light-.13, 255, 255, 80+i), (l+.1, -.05, hi-light-.13, 0, 255, 80+i))
            box(f, trim, (l, r), (-.09, -.02), (hi-light-.13, hi-light))
            f.start(1)
            for k in range(1, cols):
                u = l+.1+(r-l-.2)*k/cols
                box(f, 16, (u-.018, u+.018), (-.075, -.04), (bottom, hi-.12))
            for k in range(1, p.get('rows', 1)):
                z = bottom+(hi-light-.13-bottom)*k/p['rows']
                box(f, 16, (l+.1, r-.1), (-.075, -.04), (z-.018, z+.018))
            if i in p.get('doors', ()):
                box(f, 12, (l+.1, r-.1), (-.07, -.03), (bottom, bottom+.85))
            else:
                box(f, trim, (l, r), (-.09, -.02), (lo, bottom))


class Chimney:
    """Fields: x, y, z limits, wide."""
    def points(self, p):
        return {'top': (p['x'], p['y'], p['z'][1])}

    def edges(self, p):
        return []

    def draw(self, f, p):
        w, (lo, hi) = p.get('wide', .55), p['z']
        f.start()
        f.b(BRICK, p['x'], p['y'], lo, w, w, hi-lo)
        f.b(BRICK, p['x'], p['y'], hi-.3, w+.14, w+.14, .17)
        if 'pipe' in p:
            f.line(DARK, (p['x'], p['y'], hi), (p['x'], p['y'], hi+p['pipe']), .1)


class Sign:
    """A board. Fields: x limits, z limits, out from the wall, lean of its top edge,
    text, foot of a post under its far end."""
    def points(self, p):
        y, lean = -p.get('out', .1), p.get('lean', 0)
        return {f'{side} {end}': (x, y-t, z) for side, x in zip(('left', 'right'), p['x'])
                for end, z, t in zip(('bottom', 'top'), p['z'], (0, lean))}

    def edges(self, p):
        return RECTANGLE

    def draw(self, f, p):
        q, paint = self.points(p), p.get('paint', 13)
        board = [q['left bottom'], q['right bottom'], q['right top'], q['left top']]
        back = [(x, y+.09, z) for x, y, z in board]
        f.start()
        f.face(paint, *board)
        for i in range(4):
            f.face(paint, board[i-1], back[i-1], back[i], board[i])
        for x in p['x']:
            x += .1 if x == p['x'][0] else -.1
            f.line(DARK, (x, 0, p['z'][1]), (x, back[2][1], p['z'][1]), .02, None, 4)
        if 'post' in p:
            x, y = max(p['x'], key=abs), -p.get('out', .1)
            box(f, p.get('trim', 4), (x-.07, x+.07), (y+.02, y+.16), (p['post'], p['z'][1]+.05))
        if p.get('text'):
            x, y, z = [sum(c)/4 for c in zip(*board)]
            f.text(p['text'], x, y-p.get('lean', 0)/2-.04, z,
                   .93*(p['x'][1]-p['x'][0]), .74*(p['z'][1]-p['z'][0]))


class Opening:
    """A doorway or a dark opening. Fields: x limits, z limits, door."""
    def points(self, p):
        return {f'{side} {end}': (x, -.05, z) for side, x in zip(('left', 'right'), p['x'])
                for end, z in zip(('bottom', 'top'), p['z'])}

    def edges(self, p):
        return RECTANGLE[1:]

    def draw(self, f, p):
        (l, r), (lo, hi), trim = p['x'], p['z'], p.get('trim', 4)
        f.start()
        box(f, DARK, (l, r), (-.05, .02), (lo, hi))
        if p.get('door'):
            box(f, 12, (l+.05, r-.05), (-.08, -.04), (lo+.06, min(hi-.3, lo+2.2)))
        f.start(1)
        for x in (l, r):
            box(f, trim, (x-.06, x+.06), (-.1, .02), (lo, hi))
        box(f, trim, (l-.06, r+.06), (-.12, .02), (hi, hi+.12))


class Awning:
    """A roof on posts over the walk. Fields: x limits, top and out of the outer
    edge, rise back to the wall, foot of the posts, posts (how many, or the
    places of those that do not stand evenly)."""
    def points(self, p):
        q = {f'post {i}': (x, y, (p['foot']+p['top'])/2) for i, (x, y) in enumerate(self.posts(p), 1)}
        return q | {f'{side} {row}': (x, y, z) for side, x in zip(('left', 'right'), p['x'])
                for row, y, z in (('outer', -p['out'], p['top']), ('wall', 0, p['top']+p.get('rise', .3)))}

    def posts(self, p):
        """Places of the posts along the outer edge."""
        (l, r), n = p['x'], p['posts']
        if isinstance(n, list):
            return [(x, .1-p['out']) for x in n]
        return [(l+.12+(r-l-.24)*i/(n-1), .1-p['out']) for i in range(n)]

    def edges(self, p):
        return [('left outer', 'right outer'), ('left wall', 'left outer'), ('right outer', 'right wall')]

    def draw(self, f, p):
        (l, r), out, top, trim = p['x'], p['out'], p['top'], p.get('trim', 4)
        q = self.points(p)
        f.start()
        roof = [q[k] for k in ('left outer', 'right outer', 'right wall', 'left wall')]
        f.face(p.get('paint', SHINGLE), *roof)
        f.face(SHADOW, *[(x, y, z-.1) for x, y, z in roof])
        box(f, trim, (l, r), (-out, .12-out), (top-.32, top))
        for x in (l, r):
            f.line(trim, (x, -out, top-.05), (x, 0, top+p.get('rise', .3)-.05), .08, None, 4)
        for i, (x, y) in enumerate(self.posts(p)):
            box(f, trim, (x-.07, x+.07), (y-.07, y+.07), (p.get('feet', {}).get(i, p['foot']), top-.3))


class Stairs:
    """Open wooden steps down to the ground. Fields: x limits, y of the top
    edge, z (foot, top), steps, run. They go out along -y."""
    def points(self, p):
        return {}

    def edges(self, p):
        return []

    def draw(self, f, p):
        (l, r), y, (lo, hi), n, run = p['x'], p['y'], p['z'], p['steps'], p['run']
        rise = (hi-lo)/n
        f.start()
        for i in range(1, n):
            z, v = hi-rise*i, y-run*i
            box(f, 20, (l, r), (v-.03, v+run), (z-.05, z), 24)
            box(f, SHADOW, (l+.05, r-.05), (v+run-.06, v+run-.02), (z, z+rise-.04), 14)
        for x in (l+.04, r-.04):
            f.face(16, (x, y, hi-.03), (x, y-run*n, lo), (x, y-run*n, lo-.3), (x, y, hi-.36))
        if hi-lo > 1:
            # A rail on both sides of a high flight.
            for x in (l+.05, r-.05):
                f.line(16, (x, y, hi+.88), (x, y-run*(n-1), lo+rise+.88), .04, None, 4)
                for v, z in ((y-.04, hi), (y-run*(n-1), lo+rise)):
                    box(f, 16, (x-.045, x+.045), (v-.045, v+.045), (z-.3, z+.9))


class Ramp:
    """Planks up to a wide door. Fields: x limits, y of the top edge, z (foot, top), run."""
    def points(self, p):
        return {}

    def edges(self, p):
        return []

    def draw(self, f, p):
        (l, r), y, (lo, hi), run = p['x'], p['y'], p['z'], p['run']
        f.start()
        n = max(2, round(run/.6))
        at = lambda i: (y-run*i/n, hi+(lo-hi)*i/n)
        for i in range(n):
            (v, z), (u, w) = at(i), at(i+.94)
            f.face(20, (l, v, z), (r, v, z), (r, u, w), (l, u, w), ao=20+i % 4)
        for x in (l+.03, r-.03):
            f.face(16, (x, y, hi-.02), (x, y-run, lo-.02), (x, y-run, lo-.4), (x, y, lo-.4))


class Railing:
    """A rail with two bars on posts. Fields: runs (pairs of points), z of the floor."""
    def points(self, p):
        return {}

    def edges(self, p):
        return []

    def draw(self, f, p):
        f.start()
        for (a, b), (c, d) in p['runs']:
            for z in (.5, .92):
                f.line(16, (a, b, p['z']+z), (c, d, p['z']+z), .035, None, 4)
            n = max(1, round(((a-c)**2+(b-d)**2)**.5/1.8))
            for i in range(n+1):
                x, y = a+(c-a)*i/n, b+(d-b)*i/n
                box(f, 16, (x-.045, x+.045), (y-.045, y+.045), (p['z'], p['z']+.95))


class Prism:
    """Walls around any outline, with a level top. Fields: at (corners [x, y],
    counterclockwise from above), z limits. For ground between walls that are not square."""
    def points(self, p):
        return {f'{i} {end}': (x, y, z) for i, (x, y) in enumerate(p['at'], 1) for end, z in zip(('bottom', 'top'), p['z'])}

    def edges(self, p):
        n = len(p['at'])
        return [(f'{i} top', f'{i % n+1} top') for i in range(1, n+1)]

    def draw(self, f, p):
        (lo, hi), at = p['z'], p['at']
        f.start()
        for (x, y), (u, v) in zip(at, at[1:]+at[:1]):
            f.face(p.get('paint', 1), (x, y, lo), (u, v, lo), (u, v, hi), (x, y, hi))
        f.face(p.get('roof', SHINGLE), *[(x, y, hi) for x, y in at])


class Block:
    """A solid that narrows upward: a chopping block, a pedestal. Fields: x and y of
    its middle, wide and deep at the top, foot (how much wider it is below), z limits."""
    def points(self, p):
        w = p['wide']/2
        return {f'{side} {end}': (p['x']+s*(w+g), p['y'], z) for side, s in (('left', -1), ('right', 1))
                for end, z, g in zip(('bottom', 'top'), p['z'], (p.get('foot', 0)/2, 0))}

    def edges(self, p):
        return RECTANGLE[1:]

    def draw(self, f, p):
        x, y, w, d, paint = p['x'], p['y'], p['wide']/2, p.get('deep', p['wide'])/2, p.get('paint', 4)
        low, top = [[(x+s*(w+g), y+r*(d+g), z) for s, r in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                    for z, g in zip(p['z'], (p.get('foot', 0)/2, 0))]
        f.start()
        for i in range(4):
            f.face(paint, low[i-1], low[i], top[i], top[i-1])
        f.face(paint, *top)


class Rail:
    """A level bar. Fields: x limits, z, out from the wall, thick."""
    def points(self, p):
        return {side: (x, -p['out'], p['z']) for side, x in zip(('left', 'right'), p['x'])}

    def edges(self, p):
        return [('left', 'right')]

    def draw(self, f, p):
        h = p.get('thick', .09)/2
        f.start(1)
        box(f, p.get('paint', 4), p['x'], (-p['out']-.03, .03-p['out']), (p['z']-h, p['z']+h))


class Mortar:
    """The sign of a druggist, a mortar with its pestle on a stand. Fields: x, y, z limits, wide across the rim."""
    def points(self, p):
        return {'top': (p['x'], p['y'], p['z'][1]), 'foot': (p['x'], p['y'], p['z'][0])}

    def edges(self, p):
        return []

    def draw(self, f, p):
        x, y, (lo, hi), r, m = p['x'], p['y'], p['z'], p['wide']/2, p.get('paint', 16)
        h = hi-lo
        f.start(1)
        for a, b, s, e in ((0, .1, .72, .66), (.1, .3, .5, .52), (.3, .92, .55, .93), (.92, 1, 1, 1)):
            f.line(m, (x, y, lo+a*h), (x, y, lo+b*h), s*r, e*r, 9)
        f.line(m, (x+.1*r, y, hi-.1), (x-1.5*r, y, hi+.5*r), .05, .05, 5)


class Stove:
    """A cooking stove set up as a sign. Fields: x, y, z limits (feet, top of its pipe), wide."""
    def points(self, p):
        return {'top': (p['x'], p['y'], p['z'][1]), 'foot': (p['x'], p['y'], p['z'][0])}

    def edges(self, p):
        return []

    def draw(self, f, p):
        x, y, (lo, hi), w = p['x'], p['y'], p['z'], p['wide']/2
        h = hi-lo
        f.start(1)
        for s in (-1, 1):
            for r in (-1, 1):
                f.line(DARK, (x+s*w*.8, y+r*w*.6, lo), (x+s*w*.7, y+r*w*.5, lo+.2*h), .03, None, 4)
        box(f, DARK, (x-w, x+w), (y-w*.7, y+w*.7), (lo+.18*h, lo+.6*h), 13)
        box(f, SHADOW, (x-w*1.15, x+w*1.15), (y-w*.85, y+w*.85), (lo+.6*h, lo+.66*h), 13)
        box(f, SHADOW, (x-w*.55, x+w*.55), (y-w*.7-.03, y-w*.7), (lo+.26*h, lo+.52*h), 13)
        f.line(DARK, (x+w*.5, y+.1, lo+.66*h), (x+w*.5, y+.1, hi), .075, None, 6)


class Antlers:
    """A pair of antlers over a butcher's front. Fields: x, y, z limits, wide."""
    def points(self, p):
        return {'top': (p['x'], p['y'], p['z'][1]), 'foot': (p['x'], p['y'], p['z'][0])}

    def edges(self, p):
        return []

    def draw(self, f, p):
        x, y, (lo, hi), w, m = p['x'], p['y'], p['z'], p['wide']/2, p.get('paint', 4)
        f.start(1)
        for s in (-1, 1):
            at = [(x+s*u*w, y-.1*v, lo+v*(hi-lo)) for u, v in ((.05, 0), (.6, .16), (.95, .5), (.9, .82), (.62, 1))]
            for i, (a, b) in enumerate(zip(at, at[1:])):
                f.line(m, a, b, .045-.007*i, .038-.007*i, 4)
            for (u, _, v), rise in zip(at[1:4], (.34, .3, .2)):
                f.line(m, (u, y-.05, v), (u-s*.22*w, y-.2, v+rise*(hi-lo)), .026, .012, 4)


class Beast:
    """A painted ox on a board, seen from the side. Fields: x limits, z limits, out from the wall."""
    def points(self, p):
        return Opening.points(self, p)

    def edges(self, p):
        return []

    def draw(self, f, p):
        (l, r), (lo, hi), y = p['x'], p['z'], -p['out']
        f.start(1)
        for shape in (((.12, .4), (.8, .36), (.95, .95), (.2, .97)), ((.8, .36), (.97, .5), (.95, .95)), ((.12, .4), (.2, .97), (.08, .8)),
                      ((0, .62), (.1, .5), (.18, .95), (.06, .92)),
                      ((.16, 0), (.25, 0), (.29, .45), (.14, .45)), ((.38, .04), (.45, .04), (.47, .42), (.34, .42)),
                      ((.66, .04), (.73, .04), (.78, .42), (.66, .42)), ((.84, 0), (.92, 0), (.96, .52), (.8, .45))):
            f.face(p.get('paint', 12), *[(l+u*(r-l), y, lo+v*(hi-lo)) for u, v in shape])


kinds = dict(walls=Walls(), gable=Gable(), hip=Hip(), eight=Eight(), spire=Spire(), piles=Piles(), lean=Lean(), cornice=Cornice(), windows=Windows(), bays=Bays(),
             chimney=Chimney(), sign=Sign(), opening=Opening(), awning=Awning(), stairs=Stairs(), ramp=Ramp(), railing=Railing(),
             prism=Prism(), block=Block(), rail=Rail(), mortar=Mortar(), stove=Stove(), antlers=Antlers(), beast=Beast())


def more_kinds(**more):
    """For a module with kinds of its own. Two of one name would draw each other's pieces."""
    if twice := sorted(k for k in more if k in kinds and type(kinds[k]).__qualname__+type(kinds[k]).__module__ != type(more[k]).__qualname__+type(more[k]).__module__):
        raise ValueError(f"The kit has {', '.join(twice)} already. Take another name.")
    kinds.update(more)
