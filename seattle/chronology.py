"""When everything in the model of 1878 came and went.

    python3 -m seattle.chronology          bring the lives in public/coast/index.gz up to date, 20 s, no bake
    python3 -m seattle.chronology check    sites without a reasoned life, and dates that contradict each other
    python3 -m seattle.chronology S274     what is known of one site

data/chronology/*.json holds lives that somebody has looked into, by site id. ERAS.md gives their form.
Every other site gets bounds from what the project already knows: the four dates of its points in
Viewfinder, the photographs that show it, whether the maps of 1884, 1888 and 1893 have a building
of its outline, and whether it stood on the ground that burnt in 1889. A date within the bounds
is then a guess, and the inspector says so.
data/chronology/seen.json lists buildings that somebody saw in a photograph, or missed there. photo_dates.py
checks the dates of the photographs against them.
data/chronology/things.json holds the lives of wharves, ships, rails and other things that are no
building, by name or by the first part of a name. A fence or a yard lives as long as its houses.
"""
from bisect import bisect_right
from datetime import date
from functools import lru_cache
from math import hypot
import gzip
import json
import sys
import zlib

from shapely.geometry import Point, Polygon

from seattle.builders import planted
from seattle.paths import DATA, PUBLIC

folder = DATA/'chronology'
MODEL, FIRE, END = 1878.42, 1889.43, 1893.5
MAPS = {1884: 1884.6, 1888: 1888.27, 1893: 1893.5}
# The later frontage on Mill took the place of the gables that P of about 1872 shows. L has the shops in 1874.
# Every shop of it changes on one date, which is a guess.
FRONTAGE = 1873
# Beacon Hill has its forest in AT of the summer of 1880 and is bare in AU of 1882. The houses came with the clearing.
LOGGED = 1882
# Share of the houses of May 1878 that stood in a year, after the population of 1860, 1870, 1875 and 1880.
GROWTH = ([1853, 1860, 1865, 1870, 1874, 1876, 1878.33], [0, .06, .14, .38, .6, .75, 1])


def years(text):
    if not text:
        return None
    y, m, d = map(int, text[:10].split('-'))
    return round(y+(date(y, m, d)-date(y, 1, 1)).days/(date(y+1, 1, 1)-date(y, 1, 1)).days, 3)


def chance(key):
    return zlib.crc32(key.encode())/2**32


def between(x, xs, ys):
    i = min(max(bisect_right(xs, x), 1), len(xs)-1)
    return ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1])


@lru_cache(None)
def written():
    """Lives by hand, of sites and of photographs."""
    sites, cameras = {}, {}
    for path in sorted(folder.glob('*.json')):
        rows = json.loads(path.read_text())
        if path.stem == 'cameras':
            cameras = rows
        elif path.stem not in ('things', 'seen'):
            sites |= rows
    return sites, cameras


@lru_cache(None)
def things():
    return json.loads((folder/'things.json').read_text())


@lru_cache(None)
def handed():
    path = DATA/'later/years.json'
    return json.loads(path.read_text()) if path.exists() else {}


@lru_cache(None)
def cameras():
    """Date of every photograph: the window, and the date that the walk takes when one opens it."""
    hand = written()[1]
    out = {}
    for q in [q for f in (PUBLIC/'survey/controls.json', DATA/'later/photographs.json') for q in json.loads(f.read_text())['photos']]:
        row = hand.get(q['letter'], {})
        if row:
            a, b = row['taken']
            best, why = row.get('best'), row.get('why', '')
        else:
            w = q.get('window') or {}
            a, b, best, why = years(w.get('captured_at_lower')), years(w.get('captured_at_upper')), None, ''
        if best is None:
            # The model is that of 1878, so of all possible dates take the one next to it.
            best = min(max(MODEL, a or 0), b or 9999)
        # The hour by the sun, where the shadows tell it.
        out[q['letter']] = dict(taken=[a, b], best=best) | {k: row[k] for k in ('hours', 'hour') if k in row} | (dict(why=why) if why else {})
    return out


@lru_cache(None)
def followed():
    """Site and photograph, where seen.json has the photograph show the form that came after the site,
    or says that the site itself is not yet there. A shed can keep the ground of an older one."""
    was = {r['id']: r.get('was', ()) for f in (DATA/'later/records').glob('*.json') for r in json.loads(f.read_text()) if not r.get('x')}
    return {(site, letter) for letter, row in json.loads((folder/'seen.json').read_text()).items()
            for site in [*(s for i in row.get('there', ()) for s in was.get(i, ())), *row.get('not yet', ())]}


@lru_cache(None)
def marked():
    """The few houses that a file in data/houses/ gives to one side of 1880."""
    out = {}
    for path in sorted((DATA/'houses').glob('*.json')):
        rows = json.loads(path.read_text())
        for key, row in rows.items() if isinstance(rows, dict) else ():
            if isinstance(row, dict) and ('until' in row or 'since' in row):
                out[key] = 'until' if 'until' in row else 'since'
    return out


@lru_cache(None)
def maps(year):
    from seattle import later
    return later.maps(year)


@lru_cache(None)
def follows(year, n):
    """The same building on the next map, by number of the lot."""
    from seattle import later
    after = {1884: 1888, 1888: 1893}[year]
    lot = maps(year)[n]
    twin = later.same(lot, maps(after))
    return twin and twin['kind'] == lot['kind'] and twin['n']


def lots(parts, year, least=.33):
    """The lot of a map that most of a building lies on."""
    from seattle import later
    import numpy as np
    from seattle.maps.sanborn import corners
    best = (0, None)
    for part in parts:
        p = np.array(corners(part[:5]))
        for lot in later.near(maps(year), part[:2], 30):
            ours, theirs = later.shared(p, lot['outline'])
            # The place in the model can be off by some metres. A small lot within a large plan counts as well.
            value = max(ours, theirs if theirs > .7 and ours > .2 else 0)*min(1, .5+part[2]*part[3]/120)**.2
            if value > best[0]:
                best = value, lot
    return best[1] if best[0] > least else None


def meant(sites):
    """For each site its lot on the first map that covers it. Where a house was placed from the print of
    1878 alone, the lot can lie some metres off. It is then the closest one of its size that no other
    site claims."""
    from seattle import later
    found, taken, loose = {}, set(), []
    for site in sites:
        x, y = site['parts'][0][:2]
        year = next((q for q in (1884, 1888) if later.covered(q, x, y)), None)
        if year is None:
            continue
        lot = lots(site['parts'], year)
        if lot:
            found[site['id']] = lot
            taken.add((year, lot['n']))
        elif site['stage'] == 'estimate':
            loose.append((site, year))
    pairs = []
    for site, year in loose:
        x, y = site['parts'][0][:2]
        area = sum(p[2]*p[3] for p in site['parts'])
        for lot in later.near(maps(year), (x, y), 20):
            gap = hypot(*(lot['mid']-(x, y)))
            if gap < 18 and .45 < lot['area']/area < 2.2 and (year, lot['n']) not in taken:
                pairs.append((gap, site['id'], year, lot['n'], lot))
    for gap, key, year, n, lot in sorted(pairs, key=lambda q: q[:4]):
        if key not in found and (year, n) not in taken:
            taken.add((year, n))
            found[key] = lot | dict(off=round(gap))
    return found


def automatic(site, points, first=None):
    """Bounds and reasons from what the project holds."""
    from seattle import later
    ours, theirs, why, sources = [None, MODEL], [MODEL, None], [], []
    x, y = site['parts'][0][:2]
    mark = marked().get(site['id'])
    if mark == 'until':
        theirs[1] = 1880.8
        why.append('Glover’s print has it. The later photographs do not.')
    if mark == 'since' or site.get('later'):
        ours, theirs = [MODEL, 1880.8 if mark else 1888.27], [1880.8 if mark else 1888.27, None]
        why.append('Not there in 1878. A later photograph shows it.')
    # The four dates of its points: not yet, there, still there, gone.
    low = [years(points[c['i']]['dates'][0]) for c in site['controls']]
    seen = [years(d) for c in site['controls'] for d in points[c['i']]['dates'][1:3] if d]
    gone = [years(points[c['i']]['dates'][3]) for c in site['controls']]
    shown = []
    for letter in sorted(set(site['views']) | set(site['matches']), key=lambda q: (len(q), q)):
        a, b = cameras()[letter]['taken']
        if b and b < ours[1]:
            ours[1] = b
            shown.append(letter)
        if a and a > theirs[0]:
            theirs[0] = a
            shown.append(letter)
    if seen and min(seen) < ours[1]:
        ours[1] = min(seen)
    if seen and max(seen) > theirs[0]:
        theirs[0] = max(seen)
    if low := [v for v in low if v and v < ours[1]]:
        ours[0] = max(low)
    if ours[0] and ours[0] > ours[1]:
        ours[1] = theirs[0]
    if gone := [v for v in gone if v and v > theirs[0]]:
        theirs[1] = min(v for v in [*gone, theirs[1]] if v)
    if site['controls']:
        why.append('Viewfinder dates its points.')
        sources.append('Viewfinder')
    if shown:
        why.append(f"Photograph{'s' if len(set(shown)) > 1 else ''} {', '.join(dict.fromkeys(shown))} narrow{'' if len(set(shown)) > 1 else 's'} the date.")
    # The maps, one after the other. From the first on, the building is the lot that it stands on.
    lot, took, stands = None, None, []
    for year, when in MAPS.items():
        # Viewfinder dates some points by the day of the map itself.
        if theirs[1] and theirs[1] <= when+.02 or not later.covered(year, x, y):
            continue
        before = lot
        if year == 1893 and later.burnt(x, y):
            break
        if lot is not None and year != 1884:
            n = follows(lot['year'], lot['n']) if {1884: 1888, 1888: 1893}.get(lot['year']) == year else None
            lot = maps(year)[n] if n not in (None, False) else later.same(lot, maps(year), .35)
        elif not stands:
            lot = first if first and first['year'] == year else lots(site['parts'], year) if first is None or first['year'] < year else None
        if lot is not None or when <= theirs[0]+.02:
            lot = lot or before
            stands.append(year)
            theirs[0] = max(theirs[0], when)
            continue
        other = lots(site['parts'], year, .12)
        theirs[1], took = when, other is not None
        why.append(f"The map of {year} has {'another building' if took else 'nothing'} on its ground.")
        sources.append(f'Sanborn map of {year}')
        break
    if stands:
        why.insert(0, f"A building of its outline is on the map{'s' if len(stands) > 1 else ''} of {', '.join(map(str, stands[:-1]))+' and '*(len(stands) > 1)+str(stands[-1])}."
                   + (f" It lies {first['off']} m from the place in the model, which rests on the print." if first and first.get('off') and first['year'] == stands[0] else ''))
        sources = [f'Sanborn map of {s}' for s in stands]+sources
    if later.burnt(x, y) and (theirs[1] is None or theirs[1] > FIRE):
        theirs = [FIRE, FIRE]
        why.append('Its ground burnt in 1889.')
        sources.append('later/fire.json')
    if theirs[0] and theirs[0] >= END:
        theirs = [END, None]
    if not why:
        why.append('It is in the model of 1878, and nothing here dates it more closely.')
    life = dict(built=ours, gone=theirs, why=' '.join(why))
    if sources:
        life['sources'] = list(dict.fromkeys(sources))
    if took:
        life['took'] = True
    return life


def settle(life, key, spot):
    """Best dates where nobody has set one: how much of the town stood, and the older the closer to the mill."""
    life = {k: v for k, v in life.items() if k != 'evidence'}
    took = life.pop('took', False)
    a, b = life.get('built') or [None, None]
    guess = life.pop('guessed', [])
    if life.get('start') is None and not (a is not None and b is not None and b-a < .6):
        if a is None or b is None or b <= MODEL+.01:
            low, high = (between(v, *GROWTH) for v in (max(a or 1853, 1853), min(b or MODEL, 1878.33)))
            q = .6*min(1, (hypot(spot[0]+362, spot[1]+587)/900)**.7)+.4*chance(key)
            life['start'] = round(between(low+(high-low)*q, GROWTH[1], GROWTH[0]), 2)
        else:
            life['start'] = round(a+(b-a)*chance(key), 2)
        guess.append('start')
    if life.get('start') is None:
        life['start'] = round((a+b)/2, 3)
    c, d = life.get('gone') or [None, None]
    if life.get('end') is None:
        if d is None:
            life['end'] = END
            if c is not None and c < END:
                guess.append('end')
        elif c is None or d-c < .05:
            life['end'] = d
        else:
            # What stands there next begins in the middle of the same bounds.
            life['end'] = round((c+d)/2-.01 if took else c+(d-c)*(.1+.8*chance('end'+key)), 2)
            guess.append('end')
    if guess:
        life['guess'] = guess
    return life


def prefix(key):
    """The entry of things.json for a thing: its name, or the longest start of it."""
    rows = things()
    best = max((k for k in rows if key == k or key.startswith(k) and key[len(k):][:1] in ':@' or k.endswith(':') and key.startswith(k)), key=len, default=None)
    row = rows.get(best)
    if row and 'part' in row:
        # waterfront.json dates whole wharves and lines, under names of its own.
        life = written()[0]['part:'+row['part']]
        row = {k: life[k] for k in ('start', 'end', 'why') if k in life} | row
    return row


@lru_cache(None)
def bare():
    """Ground where a photograph shows what grew, so that nothing of 1878 is left on it from its `start`."""
    rows = [r for p in sorted((DATA/'later/ground').glob('yards*.json')) for r in json.loads(p.read_text()) if r['kind'] == 'bare']
    return [(r, Polygon(list(zip(r['outline'][::2], r['outline'][1::2])))) for r in rows]


def shown(x, y):
    """Whether a photograph gives all that grew at a place, the dead trunks too."""
    return any(ring.contains(Point(x, y)) for _, ring in bare()) or planted.shut(round(float(x), 2), round(float(y), 2))[1] is not None


def felled(x, y):
    """When a building took the place of a tree."""
    from seattle import later
    open_by = [r['start'] for r, ring in bare() if ring.contains(Point(x, y))]
    since = planted.shut(round(float(x), 2), round(float(y), 2))[1]
    if since:
        open_by.append(since)
    if open_by:
        return min(open_by)
    if later.burnt(x, y):
        return FIRE
    for year, when in ((1888, (1884.6+1888.27)/2), (1893, (1888.27+1893.5)/2)):
        for lot in later.near(maps(year), (x, y), 3):
            if (lot['low']-1 <= (x, y)).all() and (lot['high']+1 >= (x, y)).all():
                import cv2
                if cv2.pointPolygonTest(lot['outline'].astype('f4'), (float(x), float(y)), True) > -1:
                    return round(when, 2)
    return None


@lru_cache(None)
def built_over():
    """Later houses, a little wider, and roadways by squares of 40 m, with their first year."""
    from shapely import affinity
    from shapely.geometry import LineString, box
    out = {}
    def first(r):
        years = [y for y in r.get('built') or () if y]
        return r.get('start') or (sum(years)/len(years) if years else None)
    def put(r, shape):
        if (year := first(r)) is None:
            return
        west, south, east, north = shape.bounds
        for i in range(int(west//40), int(east//40)+1):
            for j in range(int(south//40), int(north//40)+1):
                out.setdefault((i, j), []).append((year, shape))
    for p in sorted((DATA/'later/records').glob('*.json')):
        for r in json.loads(p.read_text()):
            if 'outline' in r:
                put(r, Polygon(list(zip(r['outline'][::2], r['outline'][1::2]))).buffer(.6))
            elif 'at' in r and 'size' in r:
                w, d = r['size'][0]/2+.6, r['size'][1]/2+.6
                put(r, affinity.translate(affinity.rotate(box(-w, -d, w, d), r.get('turn', 0), origin=(0, 0)), *r['at'][:2]))
    for name in ('streets', 'carlines'):
        for r in json.loads((DATA/f'later/ground/{name}.json').read_text()):
            if r.get('kind') in ('street', 'rail') and 'line' in r:
                # The width of a street is that between the lots. Its trees stand by the walks.
                room = r.get('width', 4)/2 - (max(r.get('walks') or (0,))+1.5 if r['kind'] == 'street' else 0)
                put(r, LineString(r['line']).buffer(max(1.5, room), cap_style=2))
    return out


def taken(x, y, start):
    """When a later house or roadway takes the spot of a plant that a photograph shows. What was there
    before the plant, or came with it, does not count: the photograph shows them side by side."""
    spot = Point(x, y)
    return min((year for year, shape in built_over().get((int(x//40), int(y//40)), ()) if year > (start or 0) and shape.contains(spot)), default=None)


@lru_cache(None)
def neighbours():
    """Middle, first and last year of the later buildings, for the trees among them."""
    import numpy as np
    rows = [r for p in (DATA/'later/records').glob('*.json') for r in json.loads(p.read_text()) if 'at' in r]
    return np.array([r['at']+[r.get('start') or 1885] for r in rows])


def heights():
    """How high and how wide the things of town.py are in its mesh, by the number of their owner."""
    import numpy as np
    out = {}
    for path in (PUBLIC/'coast').glob('*.bin'):
        raw = gzip.decompress(path.read_bytes())
        at = raw.index(b'\n')+1
        for part in json.loads(raw[:at])['parts']:
            n = part['count']
            xyz = [np.frombuffer(raw, 'u1', 2*n, at+2*k*n).reshape(2, -1).T.copy().view('<u2')[:, 0]*part['step'][k] for k in range(3)]
            at += 10*n+4*part['indices']
            if not part.get('owners'):
                continue
            own = np.cumsum(np.frombuffer(raw, 'u1', 2*n, at).reshape(2, -1).T.copy().view('<u2')[:, 0], dtype='u2')
            at += 2*n
            order = np.argsort(own, kind='stable')
            ids, first = np.unique(own[order], return_index=True)
            size = [np.maximum.reduceat(v[order], first)-np.minimum.reduceat(v[order], first) for v in xyz]
            for i, w, d, high in zip(ids, *size):
                old = out.get(int(i), (0, 0))
                out[int(i)] = max(old[0], float(high)), max(old[1], float(max(w, d)))
    return out


def lone(kind, x, y, high):
    """When a tall fir among the houses was felled, as the views of the town show it.

    First Hill and Denny Hill had few left on their lots by 1886 (photographs CE, CL, CM and
    CP). None stands on Denny Hill in 1891 and 1892 (BD, BF, BG) or before the court house
    in 1892 (CZ, DA). The year of each tree is a guess.
    """
    if kind != 'Fir' or high < 12:
        return None
    rows = neighbours()
    close = (abs(rows[:, 0]-x) < 45) & (abs(rows[:, 1]-y) < 45) & (rows[:, 2] < 1892.4)
    return round(1880+6*chance(f'fir {x} {y}'), 2) if close.sum() >= 3 else None


def apply(info):
    """Write the lives into the index of the viewer."""
    from seattle import later
    points = json.loads((DATA/'source-index.json').read_text())['points']
    hand = written()[0]
    lives = {}
    mill = info['place']['millPhases']
    firsts = meant([s for s in info['inventory'] if s.get('parts')])
    for site in info['inventory']:
        site.pop('life', None)
        if not site.get('parts'):
            continue
        key = site['id']
        life = automatic(site, points, firsts.get(key))
        if key in hand:
            life = {k: v for k, v in life.items() if k in ('built', 'gone')} | hand[key] | dict(reasoned=True)
        if key in mill['laterIds']:
            life |= dict(start=FRONTAGE, why=life['why']+' P of about 1872 still has gables here.')
        if site.get('later') and life.get('start') is None:
            life['start'] = min(LOGGED, life['built'][1])
            life['why'] += ' That the slope was logged by 1882 is a guess.'
        site['life'] = lives[key] = life = settle(life, key, site['parts'][0])
        # later_years.py knows when the next house comes to its ground.
        if 'end' in life.get('guess', ()) and handed().get(key, [None, None])[1]:
            life['end'] = handed()[key][1]
        # A guess gives way to the date at which the walk opens a photograph of it.
        for best in (cameras()[q]['best'] for q in sorted({*site['matches'], *site['views']}) if (key, q) not in followed()):
            if 'start' in life.get('guess', ()) and life['start'] > best >= (life['built'][0] or 0):
                life['start'] = best
            if 'end' in life.get('guess', ()) and life['end'] <= best < (life['gone'][1] or END):
                life['end'] = round(best+.1, 2)
    for site in mill['early']:
        site['life'] = lives[site['id']] = dict(built=[None, 1865], gone=[1865, 1878.42], start=1862, end=FRONTAGE, guess=['start', 'end'],
                                                why='In AV of 1865 and P of about 1872. L of about 1876 has the storefronts that took its place.')
        site['life'] |= hand.get(site['id'], {})
    size = {info['owners'][i]: row for i, row in heights().items() if i < len(info['owners'])}
    # The bake keeps the trunk of a fir apart from its boughs, as a thing of the yard.
    crowns = {}
    for key, thing in info.get('things', {}).items():
        if key.startswith('tree') and size.get(key, (0, 0))[0] >= 5:
            crowns.setdefault((round(thing['at'][0]/15), round(thing['at'][1]/15)), []).append((*thing['at'], size[key][0]))

    def crown(key, x, y):
        """The tree of a bare trunk, or the thing itself."""
        high, wide = size.get(key, (0, 0))
        if not key.startswith('yard') or high < 5 or wide > 1.6:
            return None
        i, j = round(x/15), round(y/15)
        near = [t for a in (i-1, i, i+1) for b in (j-1, j, j+1) for t in crowns.get((a, b), ())]
        return min((t for t in near if hypot(t[0]-x, t[1]-y) < 12), key=lambda t: hypot(t[0]-x, t[1]-y), default=None)
    for key, thing in info.get('things', {}).items():
        x, y = thing['at']
        by = [lives[k] for k in thing.get('by', ()) if k in lives]
        row = prefix(key)
        burnt = later.burnt(x, y) and not key.startswith(('beach', 'street', 'stumps'))
        if row:
            start, end = row.get('start'), row.get('end')
            thing.pop('why', None)
            thing.update({k: row[k] for k in ('name', 'why') if k in row})
        elif key.startswith('tree') or crown(key, x, y):
            tree = crown(key, x, y) or (x, y, size.get(key, (0, 0))[0])
            start, end = None, min((t for t in (felled(*tree[:2]), lone('Fir', *tree)) if t), default=None)
        elif by:
            start, end = min(q['start'] for q in by), max(q['end'] for q in by)
        elif key.startswith('walk'):
            near = [lives[s['id']]['start'] for s in info['inventory'] if s['id'] in lives and hypot(s['parts'][0][0]-x, s['parts'][0][1]-y) < 60]
            start, end = max(1865, sorted(near)[len(near)//4] if near else 1870), None
        else:
            start = end = None
        if burnt and (end is None or end > FIRE):
            end = FIRE
        # What stands on the last map has END. A later end is a known one, as in span() of src/time.js.
        if key.startswith('tree') or crown(key, x, y):
            tree = crown(key, x, y) or (x, y)
            until, since = planted.shut(round(float(tree[0]), 2), round(float(tree[1]), 2), 'Fir')
            start = max(start or until, until) if until else start
            if since and since <= planted.WALK:
                start, end = None, since  # forest until then, and open ground after it
        thing['life'] = [start, None if end is None or END <= end < 1895 else end]
    # The first rows are those of planted.py. A last year that nobody knows is that of the rule.
    sown = info.get('sown', [])
    foliage = []
    for i, (start, end) in enumerate(sown):
        x, y = info['foliage'][i][1:3]
        foliage.append([i, min(t for t in (end or felled(x, y), taken(x, y, start), 9999) if t)])
    foliage = [q for q in foliage if q[1] < 9999]
    since = [[i, start] for i, (start, _) in enumerate(sown)]
    since += [[i, until] for i, row in enumerate(info['foliage']) if i >= len(sown) and (until := planted.shut(*row[1:3], row[0])[0])]
    foliage += [[i, min(when)] for i, row in enumerate(info['foliage']) if i >= len(sown) and (row[0] not in ('Stump', 'Log', 'Snag') or shown(*row[1:3]))
               and (when := [t for t in (felled(*row[1:3]), lone(row[0], row[1], row[2], row[4])) if t])]
    # The viewer knows a tree by its spot, so what stands on one spot falls together.
    spot = lambda i: tuple(info['foliage'][i][1:3])
    first = {}
    for i, when in foliage:
        first[spot(i)] = min(when, first.get(spot(i), when))
    foliage = [[i, first[spot(i)]] for i, _ in foliage]
    raw = gzip.decompress((PUBLIC/'grounds.bin').read_bytes())
    trees = json.loads(raw[:raw.index(b'\n')])['trees']
    campus = [[t[1], t[2], when] for t in trees if (when := felled(*t[1:3]))]
    info['felled'] = dict(foliage=foliage, campus=campus, since=since)
    info['cameras'] = cameras()
    return info


def check():
    from seattle import later
    info = json.load(gzip.open(PUBLIC/'coast/index.gz'))
    hand, shots = written()
    known = {s['id'] for s in info['inventory'] if s.get('parts')} | {s['id'] for s in info['place']['millPhases']['early']}
    register = {s['id'] for s in json.loads((DATA/'register.json').read_text())}
    seen = {}
    for path in sorted(folder.glob('*.json')):
        for key in json.loads(path.read_text()) if path.stem not in ('cameras', 'things', 'seen') else ():
            if key in seen:
                print(f'{key} is in {seen[key]} and in {path.name}, which counts')
            seen[key] = path.name
    parts = {'part:'+row['part'] for row in things().values() if 'part' in row}
    for key in sorted(hand.keys()-known-register-parts):
        print(key, 'has a life, but is '+('no part of things.json' if key.startswith('part:') else 'not in the register'))
    loose = []
    for site in info['inventory']:
        life = site.get('life')
        if not life:
            continue
        key, name = site['id'], site['name']
        a, b = life['built']
        c, d = life['gone']
        start, end = life['start'], life['end']
        def say(text):
            print(f'{key} {name}: {text}')
        if key in hand and not (hand[key].get('why') and hand[key].get('sources')):
            say('no reason or no source')
        if a and b and a > b or c and d and c > d:
            say(f'bounds the wrong way round, {life["built"]} {life["gone"]}')
        if a and start < a-.01 or b and start > b+.01:
            say(f'starts {start}, outside {life["built"]}')
        if c and end < c-.01 or d and end > d+.01:
            say(f'ends {end}, outside {life["gone"]}')
        if start >= end:
            say(f'gone before built, {start} to {end}')
        if not (marked().get(key) == 'since' or site.get('later')) and not start <= MODEL < end:
            say(f'in the model of 1878, but lives from {start} to {end}')
        if later.burnt(*site['parts'][0][:2]) and end > FIRE:
            say(f'outlives the fire, to {end}')
        for letter in sorted(set(site['matches'])):
            if (key, letter) in followed():
                continue
            p, q = info['cameras'][letter]['taken']
            best = info['cameras'][letter]['best']
            if q and start > q+.01 or p and end < p-.01:
                say(f'photograph {letter} of {p} to {q} shows it, but it lives from {start} to {end}')
            elif not start <= best < end:
                say(f'photograph {letter} shows it and opens at {best}, but it lives from {start} to {end}')
        if key not in hand:
            loose.append(key)
    print(f'{len(loose)} of {len(known)} sites have no life by hand:')
    print(' '.join(loose))


if __name__ == '__main__':
    if sys.argv[1:] == ['check']:
        check()
    else:
        path = PUBLIC/'coast/index.gz'
        info = apply(json.load(gzip.open(path)))
        if sys.argv[1:]:
            for site in info['inventory']:
                if site['id'] in sys.argv[1:]:
                    print(site['id'], site['name'], json.dumps(site['life'], indent=1, ensure_ascii=False))
        else:
            path.write_bytes(gzip.compress(json.dumps(info, separators=(',', ':')).encode(), mtime=0))
