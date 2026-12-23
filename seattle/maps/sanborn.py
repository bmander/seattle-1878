"""Lots of the 1884 Sanborn insurance map, traced from its colours.

    python3 -m seattle.maps.sanborn trace              download the map and trace every building into sanborn.json
    python3 -m seattle.maps.sanborn S139 S127          the lots under some buildings, and how far our walls are from them
    python3 -m seattle.maps.sanborn sheet S139         the map around a building, with its lots and our footprints

Yellow is a wooden building, pink brick, blue stone, grey-green iron.
A solid line is a wall, so it parts two lots. A dashed one is not. Pictures land
in build/compare/. Lettering across a wall can still split a lot or join two, so
look at the sheet before using one.

"notes" in sanborn.json holds what was read by eye: a place on the lot in metres
east of Commercial and south of Mill, the number of storeys and the lettering.
Tracing again leaves the notes alone.
"""
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from math import cos, log, pi, radians, sin, tan
import json
import subprocess
import sys

import cv2
import numpy as np

from seattle.paths import BUILD, DATA
from seattle.builders import pioneer_place as place

path = DATA/'sanborn.json'
cache = BUILD/'sanborn'
SOURCE = 'https://storage.googleapis.com/seatimemap/1884'
ZOOM, TILE = 19, 512
# Hue from and to, of 180, and least saturation of each colour.
KINDS = {'frame': (17, 40, 26), 'brick': (160, 14, 20), 'stone': (75, 115, 20)}
WINDOW, STRIDE = 4, 2  # tiles in a traced square, and between two squares. No building is wider than the overlap.
EXTENT = (83960, 83996), (183084, 183124)  # tiles that hold the map, across and down
SMALL = 4  # square metres
DEEP = 195  # brightness that parts the two blues
TURN = radians(32.5)
LAT, LNG = 47.60791294304874, -122.33430300313955


def pixel(x, y):
    """Pixel on the whole map layer of a scene position."""
    e, n = x*cos(TURN)-y*sin(TURN), x*sin(TURN)+y*cos(TURN)
    lng, lat = LNG+e/75191, np.radians(LAT+n/111182)
    size = TILE*2**ZOOM
    return (lng+180)/360*size, (1-np.log(np.tan(lat)+1/np.cos(lat))/pi)/2*size


def scene(px, py):
    """Scene position of a pixel on the map layer."""
    size = TILE*2**ZOOM
    lng, lat = px/size*360-180, np.degrees(np.arctan(np.sinh(pi*(1-2*py/size))))
    e, n = (lng-LNG)*75191, (lat-LAT)*111182
    return e*cos(TURN)+n*sin(TURN), n*cos(TURN)-e*sin(TURN)


METRE = np.hypot(*np.subtract(pixel(1, 0), pixel(0, 0)))  # pixels


def tile(x, y):
    """One tile, kept in build/, or None outside the map."""
    file = cache/f'{ZOOM}_{x}_{y}.png'
    if not file.exists():
        cache.mkdir(parents=True, exist_ok=True)
        got = subprocess.run(['curl', '-sS', '-m', '60', '--retry', '3', '-w', '%{http_code}', '-o', str(file), f'{SOURCE}/{ZOOM}/{x}/{y}.png'],
                             capture_output=True, text=True).stdout
        if got != '200':
            assert got == '404', f'{got} for tile {x} {y}'
            file.write_bytes(b'')
    return cv2.imread(str(file)) if file.stat().st_size else None


def mosaic(left, top, across, down):
    """Tiles joined together, white outside the map."""
    blank = np.full((TILE, TILE, 3), 255, 'u1')
    with ThreadPoolExecutor(8) as pool:
        tiles = list(pool.map(lambda t: tile(left+t % across, top+t//across), range(across*down)))
    return np.vstack([np.hstack([blank if t is None else t for t in tiles[i*across:(i+1)*across]]) for i in range(down)])


def stroke(turn, long=29):
    """A straight line of pixels, to look for walls with."""
    kernel, half = np.zeros((long, long), 'u1'), long//2
    end = np.array([cos(turn), sin(turn)])*half
    cv2.line(kernel, *[tuple(int(round(half+s*e)) for e in end) for s in (-1, 1)], 1)
    return kernel


STROKES = [stroke(radians(a)) for a in range(0, 180, 6)]


def paint(image):
    """Where each kind of building is coloured, and where walls are drawn."""
    hue, tint, light = cv2.split(cv2.cvtColor(cv2.bilateralFilter(image, 5, 40, 3), cv2.COLOR_BGR2HSV))
    areas = {}
    for kind, (low, high, least) in KINDS.items():
        inside = (hue >= low) & (hue <= high) if low < high else (hue >= low) | (hue <= high)
        areas[kind] = inside & (tint >= least)
    # A line is darker than what lies on both sides of it, however faint the sheet.
    light = image.max(axis=2)
    ink = cv2.morphologyEx(light, cv2.MORPH_BLACKHAT, np.ones((11, 11), 'u1')) > 38
    ink = (ink | (light < 130)).astype('u1')
    # Only a long straight stroke is a wall. Letters and dashes belong to the lot they stand on.
    wide, walls = cv2.dilate(ink, np.ones((3, 3), 'u1')), np.zeros_like(ink)
    for stroke in STROKES:
        walls |= cv2.morphologyEx(wide, cv2.MORPH_OPEN, stroke)
    walls = (walls > 0) & (ink > 0)
    letters = (ink > 0) & ~walls
    # Lettering that has a colour on both sides of it is part of that lot.
    for kind, area in areas.items():
        around = cv2.morphologyEx(area.astype('u1'), cv2.MORPH_CLOSE, np.ones((13, 13), 'u1')) > 0
        areas[kind] = (area | (letters & around)) & ~walls
    return areas, walls


def solid(area, reach):
    """An area with its holes filled and the bites of lettering at its edge closed."""
    around = 2*reach
    area = cv2.copyMakeBorder(area, *[around]*4, cv2.BORDER_CONSTANT)
    found, _ = cv2.findContours(area, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(area, found, -1, 1, -1)
    area = cv2.morphologyEx(area, cv2.MORPH_CLOSE, np.ones((2*reach+1, 2*reach+1), 'u1'))
    found, _ = cv2.findContours(area, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    return max(found, key=cv2.contourArea)[:, 0]-around


def thick(area):
    """How far the innermost pixel of an area is from its edge, whatever is written there."""
    whole = cv2.morphologyEx(np.pad(area, 9), cv2.MORPH_CLOSE, np.ones((7, 7), 'u1'))
    return cv2.distanceTransform(whole, cv2.DIST_L2, 5).max()


def squared(outline):
    """Corners of an outline. Runs along either axis of the building become straight."""
    turn = radians(cv2.minAreaRect(outline)[2])
    axes = np.array([[cos(turn), sin(turn)], [-sin(turn), cos(turn)]])
    spots = outline@axes.T
    corners = cv2.approxPolyDP(outline.reshape(-1, 1, 2), .45*METRE, True)[:, 0]
    at = [int(np.argmin(np.abs(outline-c).sum(1))) for c in corners]
    edges = []
    for a, b in zip(at, at[1:]+at[:1]):
        run = spots[a:b+1] if b > a else np.vstack([spots[a:], spots[:b+1]])
        step = np.abs(run[-1]-run[0])
        flat = int(np.argmin(step))  # the coordinate that stays the same
        if step[flat] < .2*step[1-flat]:
            place, size = np.median(run[len(run)//8:len(run)-len(run)//8, flat]), step[1-flat]
            if edges and edges[-1][0] == flat and abs(edges[-1][1]-place) < .5*METRE:
                old = edges.pop()
                place, size = np.average([old[1], place], weights=[old[2], size]), old[2]+size
            edges.append((flat, place, size, run[0], run[-1]))
        else:
            edges.append((None, None, step.max(), run[0], run[-1]))
    if len(edges) > 1 and edges[0][0] is not None and edges[0][0] == edges[-1][0] and abs(edges[0][1]-edges[-1][1]) < .5*METRE:
        edges.pop()
    result = []
    for before, after in zip(edges[-1:]+edges[:-1], edges):
        corner = np.array(after[3], float)
        for flat, place, *_ in (before, after):
            if flat is not None:
                corner[flat] = place
        result.append(corner)
        if before[0] == after[0] is not None:
            # A step in a wall: finish the last run before starting this one.
            corner[after[0]] = after[1]
            other = corner.copy()
            other[after[0]] = before[1]
            result.insert(-1, other)
    return np.array(result)@axes


def outlines(image):
    """Kind, corners and whether open of every coloured area with solid lines around it."""
    areas, walls = paint(image)
    light = image.max(axis=2)
    height, width = walls.shape
    for kind, area in areas.items():
        area = cv2.morphologyEx(area.astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1'))
        _, labels, stats, middles = cv2.connectedComponentsWithStats(area, connectivity=4)
        parts = []
        for i, (x, y, w, h, n) in enumerate(stats[1:], 1):
            if n > .5*SMALL*METRE**2 and 0 < x and 0 < y and x+w < width and y+h < height:
                mine = np.pad((labels[y:y+h, x:x+w] == i).astype('u1'), 1)
                spots = solid(mine, 6)+(x-1, y-1)
                # Water has a narrow blue rim, and a cistern is a small blue disc.
                if kind != 'stone' or (thick(mine) > 1.9*METRE and cv2.contourArea(spots) > 20*METRE**2):
                    parts.append(spots)
        for spots in joined(parts):
            if cv2.contourArea(spots) < SMALL*METRE**2:
                continue
            # The colour ends at the inner side of the line. The wall is its middle.
            x, y, w, h = cv2.boundingRect(spots)
            x, y = max(x-6, 0), max(y-6, 0)
            mask = np.zeros((min(h+12, height-y), min(w+12, width-x)), 'u1')
            cv2.drawContours(mask, [(spots-(x, y)).astype('i4')], -1, 1, -1)
            grown = cv2.dilate(mask, np.ones((3, 3), 'u1'))
            ring = (cv2.dilate(grown, np.ones((3, 3), 'u1')) > 0) & (mask == 0)
            near = cv2.dilate(walls[y:y+mask.shape[0], x:x+mask.shape[1]].astype('u1'), np.ones((3, 3), 'u1')) > 0
            found, _ = cv2.findContours(grown, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            corners = squared(max(found, key=cv2.contourArea)[:, 0])+(x, y)
            # Iron is the darker, greener blue.
            deep = kind == 'stone' and np.median(light[y:y+mask.shape[0], x:x+mask.shape[1]][mask > 0]) < DEEP
            yield 'iron' if deep else kind, corners, bool(near[ring].mean() < .8)


def joined(parts):
    """Join the triangles of a stable, which the map crosses from corner to corner."""
    thin = [cv2.minEnclosingTriangle(p.reshape(-1, 1, 2).astype('f4'))[0]*.72 < cv2.contourArea(p) < .8*np.prod(cv2.minAreaRect(p)[1]) for p in parts]
    left = [p for p, t in zip(parts, thin) if not t]
    waiting = [p for p, t in zip(parts, thin) if t]
    while waiting:
        group = [waiting.pop()]
        for one in group:
            box = cv2.boundingRect(one)
            for p in list(waiting):
                a = cv2.boundingRect(p)
                gap = max(a[0]-box[0]-box[2], box[0]-a[0]-a[2], a[1]-box[1]-box[3], box[1]-a[1]-a[3])
                if gap < 8 and len(group) < 4 and squareness(group+[p]) > .4:
                    group.append(p)
                    waiting[:] = [q for q in waiting if q is not p]
        if len(group) > 2 and squareness(group) > .7:
            hull = cv2.boxPoints(cv2.minAreaRect(np.concatenate(group)))
            left.append(np.concatenate([np.linspace(a, b, max(2, int(np.hypot(*(b-a)))), endpoint=False) for a, b in zip(hull, np.roll(hull, -1, 0))]).round().astype('i4'))
        else:
            left += group
    return left


def squareness(group):
    """How much of their common rectangle some areas fill."""
    return sum(map(cv2.contourArea, group))/np.prod(cv2.minAreaRect(np.concatenate(group))[1])


def square(corner):
    """The lots whose middle falls in the central tiles of one square of the map."""
    margin = (WINDOW-STRIDE)//2
    left, top = corner
    image = mosaic(left-margin, top-margin, WINDOW, WINDOW)
    lots = []
    for kind, corners, open_ in outlines(image):
        middle = (corners.min(0)+corners.max(0))/2/TILE-margin
        if (0 <= middle).all() and (middle < STRIDE).all():
            x, y = scene(*(corners+np.multiply((left-margin, top-margin), TILE)).T)
            lots.append(dict(kind=kind, **({'open': True} if open_ else {}), outline=np.stack([x, y], 1).round(2).tolist()))
    return lots


def trace():
    """Trace the whole map."""
    jobs = [(x, y) for x in range(*EXTENT[0], STRIDE) for y in range(*EXTENT[1], STRIDE)]
    with ProcessPoolExecutor(4) as pool:
        lots = [lot for found in pool.map(square, jobs, chunksize=4) for lot in found]
    lots.sort(key=lambda lot: np.mean(lot['outline'], axis=0).round(1).tolist())
    notes = json.loads(path.read_text())['notes'] if path.exists() else []
    path.write_text('{\n'+',\n'.join(f' "{name}": [\n'+',\n'.join('  '+json.dumps(row) for row in rows)+'\n ]'
                                       for name, rows in (('notes', notes), ('lots', lots)))+'\n}\n')
    return lots


def lots():
    """Every lot, with what its notes say."""
    record = json.loads(path.read_text())
    found = record['lots']
    for note in record['notes']:
        u, south = note['at']
        spot = place.world(u, -south)
        on = [lot for lot in found if not lot.get('open') and holds(lot, spot)]
        assert len(on) == 1, f'{len(on)} lots at the note {note}'
        on[0].update({k: v for k, v in note.items() if k != 'at'})
    return found


def holds(lot, spot):
    return cv2.pointPolygonTest(np.array(lot['outline'], 'f4'), tuple(map(float, spot)), False) > 0


def named(lot):
    storeys = lot.get('storeys')
    return ', '.join([lot.get('label', 'unread'), lot['kind']]+([f"{storeys} storey{'s' if storeys != 1 else ''}"] if storeys else [])+(['open'] if lot.get('open') else []))


def corners(part):
    """Corners of a footprint [x, y, width, depth, angle], the front ones first."""
    x, y, w, d, a = part
    return [(x+p*w/2*cos(a)-q*d/2*sin(a), y+p*w/2*sin(a)+q*d/2*cos(a)) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def under(part, everything=None):
    """The lots under a footprint, largest share first: the share of the
    footprint, the lot, and the limits of the lot in the frame of the footprint."""
    x, y, w, d, a = part
    turn = np.array([[cos(a), -sin(a)], [sin(a), cos(a)]])
    ours = np.array([(-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2)], 'f4')
    result = []
    for lot in everything or lots():
        theirs = ((np.array(lot['outline'])-(x, y))@turn).astype('f4')
        if (theirs.max(0) > ours[0]).all() and (theirs.min(0) < ours[2]).all():
            shared, _ = common(ours, theirs)
            if shared > .05*w*d:
                result.append((shared/(w*d), lot, theirs.min(0), theirs.max(0)))
    return sorted(result, key=lambda r: -r[0])


def common(ours, theirs, scale=10):
    """Area two outlines share. Lots need not be convex, so this counts tenths of a metre."""
    low = ours.min(0)-1
    size = ((ours.max(0)-low+1)*scale).astype(int)
    masks = []
    for outline in (ours, theirs):
        mask = np.zeros(size[::-1], 'u1')
        cv2.fillPoly(mask, [((outline-low)*scale).round().astype('i4')], 1)
        masks.append(mask)
    return float((masks[0] & masks[1]).sum())/scale**2, masks


def report(site, everything):
    """How the walls of a site lie against the lots under it."""
    print(site['id'], site['name'])
    for part in site['parts']:
        x, y, w, d, a = part
        rows = under(part, everything)
        print(f'  Footprint {w:.1f} m wide, {d:.1f} m deep'+('' if rows else '. No lot here'))
        for share, lot, low, high in rows:
            gaps = dict(left=low[0]+w/2, right=high[0]-w/2, front=low[1]+d/2, back=high[1]-d/2)
            print(f"    {share:4.0%} on {named(lot)}, {high[0]-low[0]:.1f} by {high[1]-low[1]:.1f} m. The map puts its",
                  ', '.join(f'{side} {gap:+.1f}' for side, gap in gaps.items()))
            if abs(sin(2*(a-place.angle))) < .05:
                u, v = np.transpose([place.local(*p) for p in lot['outline']])
                print(f'         u {u.min():.1f} to {u.max():.1f}, north {v.max():.1f}, south {v.min():.1f}')


def sheet(site, sites, everything, around=35, scale=16):
    """The map turned to face a site: lots in colour, our footprints in black."""
    x, y, w, d, a = site['parts'][0]
    turn = np.array([[cos(a), -sin(a)], [sin(a), cos(a)]])
    half = around+max(w, d)/2
    ends = (np.array([(-half, half), (half, half), (-half, -half)])@turn.T)+(x, y)
    spots = np.stack(pixel(*np.transpose([p+(x, y) for p in np.array([(-half, half), (half, half), (half, -half), (-half, -half)])@turn.T])), 1)
    first, last = np.floor(spots.min(0)/TILE).astype(int), np.floor(spots.max(0)/TILE).astype(int)
    image = mosaic(*map(int, first), *map(int, last-first+1))
    size = int(2*half*scale)
    flat = cv2.warpAffine(image, cv2.getAffineTransform((np.stack(pixel(*ends.T), 1)-first*TILE).astype('f4'),
                                                        np.array([(0, 0), (size, 0), (0, size)], 'f4')), (size, size), flags=cv2.INTER_CUBIC)

    def spot(points):
        p = (np.array(points)-(x, y))@turn
        return ((p*(1, -1)+half)*scale).round().astype('i4')
    ink = dict(frame=(0, 150, 0), brick=(40, 40, 230), stone=(230, 90, 0), iron=(190, 0, 190))
    for lot in everything:
        shape = spot(lot['outline'])
        if (shape.max(0) > 0).all() and (shape.min(0) < size).all():
            cv2.polylines(flat, [shape], True, ink[lot['kind']], 1 if lot.get('open') else 3)
    for other in sites:
        for part in other.get('parts') or []:
            shape = spot(corners(part))
            if (shape.max(0) > 0).all() and (shape.min(0) < size).all():
                cv2.polylines(flat, [shape], True, (0, 0, 0), 4 if other is site else 2)
                cv2.putText(flat, other['id'], tuple(int(v) for v in shape.mean(0)-(25, 0)), 0, .7, (0, 0, 0), 3)
                cv2.putText(flat, other['id'], tuple(int(v) for v in shape.mean(0)-(25, 0)), 0, .7, (0, 230, 255), 1)
    return flat


if __name__ == '__main__':
    if sys.argv[1:] == ['trace']:
        found = trace()
        print(len(found), 'lots.', ', '.join(f"{sum(lot['kind'] == k for lot in found)} {k}" for k in ('frame', 'brick', 'stone', 'iron')))
    elif len(sys.argv) > 1:
        rows = {s['id']: s for s in json.loads((DATA/'register.json').read_text())}
        everything = lots()
        drawn = sys.argv[1] == 'sheet'
        for key in sys.argv[1+drawn:]:
            if drawn:
                out = BUILD/f'compare/{key}_1884.jpg'
                out.parent.mkdir(parents=True, exist_ok=True)
                cv2.imwrite(str(out), sheet(rows[key], rows.values(), everything))
                print(out)
            else:
                report(rows[key], everything)
    else:
        sys.exit(__doc__)
