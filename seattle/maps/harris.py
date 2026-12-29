"""The map of Seattle by S. C. Harris, 1875, drawn anew in clean lines and laid on the ground.

    python3 -m seattle.maps.harris                             public/survey/harris.svg, the whole sheet
    python3 -m seattle.maps.harris ground                      public/coast/harris.gz for the map of the walk, which town.py makes as well
    python3 -m seattle.maps.harris crop 1380 3480 2160 4000 [2]  part of the scan with our lines over it in red, twice as large
    python3 -m seattle.maps.harris where 1593 3749             place in the scene of a pixel of the scan
    python3 -m seattle.maps.harris ties                        how well the street corners agree

    data/harris/sheet.json    shores, railways, boundaries, parks and lettering, traced by hand on the scan
    data/harris/blocks.json   the blocks with their numbers, one to a row
    data/harris/ties.json     corners of streets that Harris laid out and the town still has

The one print that we know is in the Seattle Public Library, cracked, stained and torn:
https://spl.contentdm.oclc.org/digital/collection/p16118coll2/id/77. So nothing here is traced by
machine from its ink alone. The blocks stand in rows with a known count of lots, and each was fitted
to the lines of the scan as such a block, with its neighbours to steady it. Its four corners are
within a pixel or two, which is about two metres. What the holes in the paper took is drawn from the
rows around it and marked `lost`. The numbers of the lots and the ornaments of the title are left out.

Pixels are those of the full scan, 4672 x 5504, with east up and north to the left, as Harris drew it.
"""
from functools import lru_cache
from html import escape
import gzip
from math import atan2, cos, degrees, hypot, pi, sin
import json
import subprocess
import sys

import numpy as np
import shapely
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

from seattle.paths import BUILD, DATA, PUBLIC

folder = DATA/'harris'
cache = BUILD/'harris'
SOURCE = 'https://spl.contentdm.oclc.org/digital/iiif/p16118coll2/77/full/full/0/default.jpg'
# How far from the shore each line of the water lies, in pixels.
LINING = np.cumsum([4, 4.4, 4.8, 5.2, 5.6, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10])


@lru_cache(None)
def scan():
    import cv2
    file = cache/'harris.jpg'
    if not file.exists():
        cache.mkdir(parents=True, exist_ok=True)
        part = cache/'harris.part'
        subprocess.run(['curl', '-sfL', '-m', '300', '--retry', '3', '-o', part, SOURCE], check=True)
        part.rename(file)
    image = cv2.imread(str(file))
    assert image is not None and image.shape == (5504, 4672, 3), 'the scan is not the one expected'
    return image


def read(name):
    return json.loads((folder/f'{name}.json').read_text())


# ---- The ground
class Tie:
    """A plane through all the corners, bent a little around each of them. Far from every corner
    the plane alone holds, so the margins of the sheet stay straight."""
    def __init__(self, rows=None, reach=420, stiff=.6):
        rows = read('ties') if rows is None else rows
        self.names = [r['on'] for r in rows]
        self.print, self.town = (np.array([r[k] for r in rows], float) for k in ('px', 'at'))
        self.reach, self.stiff = reach, stiff
        self.plane = np.linalg.lstsq(np.c_[self.print, np.ones(len(rows))], self.town, rcond=None)[0]
        self.gaps = self.town-self.flat(self.print)
        self.weights = np.linalg.solve(self.kernel(self.print)+stiff*np.eye(len(rows)), self.gaps)

    def flat(self, q):
        return np.c_[q, np.ones(len(q))]@self.plane

    def kernel(self, q):
        return np.exp(-((q[:, None]-self.print[None])**2).sum(2)/self.reach**2)

    def place(self, q):
        """Places on the ground of pixels."""
        q = np.reshape(np.asarray(q, float), (-1, 2))
        return self.flat(q)+self.kernel(q)@self.weights

    def misses(self):
        """How far in metres each corner falls from its place when the others alone make the tie."""
        rows = [dict(px=p, at=a, on=n) for p, a, n in zip(self.print, self.town, self.names)]
        return [hypot(*(Tie(rows[:i]+rows[i+1:], self.reach, self.stiff).place(r['px'])[0]-r['at'])) for i, r in enumerate(rows)]


# ---- The sheet, in pixels
def lines_of(shape):
    """The lines of whatever an intersection left, without its points."""
    parts = getattr(shape, 'geoms', [shape])
    return [np.array(p.coords) for p in parts if p.geom_type == 'LineString' and p.length > 1]


def largest(shape):
    parts = [p for p in getattr(shape, 'geoms', [shape]) if p.geom_type == 'Polygon']
    return max(parts, key=lambda p: p.area) if parts else None


def drawn():
    """All that the drawings share: closed shapes and lines by layer, and the letters."""
    sheet = read('sheet')
    west, north, east, south = sheet['frame']
    paper = box(*sheet['frame'])
    lake = Polygon([*sheet['lake'], (east, north), (west, north)]).intersection(paper)
    bay = Polygon([*sheet['bay'], (east, south), (west, south)]).buffer(0).intersection(paper)
    water = unary_union([lake, bay])
    land = paper.difference(water)
    limits = {k: Polygon(v) for k, v in sheet['limits'].items()}
    tears = unary_union([Polygon(t) for t in sheet['tears']])
    layers = {k: [] for k in ('blocks', 'lots', 'lostBlocks', 'lostLots')}
    numbers = []
    for row in read('blocks'):
        at = np.array(row['at'], float)
        whole = Polygon(at)
        shape = largest(whole.intersection(limits.get(row['plat'], paper)).intersection(land))
        if shape is None or shape.area < 60:
            continue
        lost = whole.intersection(tears).area > .55*whole.area
        a, b, c, d = at
        cuts = [LineString([a+(b-a)*t, d+(c-d)*t]) for t in np.arange(1, row['lots'])/max(1, row['lots'])]
        if row['n'] is not None and not row.get('half'):
            cuts.append(LineString([(a+d)/2, (b+c)/2]))
        middle = whole.centroid
        if row['n'] is not None:
            # A block that the shore has cut has its number on what is left, if there is room.
            inner = shape.buffer(-7)
            if not inner.is_empty:
                if not inner.contains(middle):
                    middle = inner.representative_point()
                numbers.append((str(row['n']), middle.x, middle.y, degrees(atan2(*(b-a)[::-1])), lost))
                cuts = [k.difference(middle.buffer(10)) for k in cuts]
        layers['lostBlocks' if lost else 'blocks'].append(np.array(shape.exterior.coords)[:-1])
        layers['lostLots' if lost else 'lots'] += [q for k in cuts for q in lines_of(k.intersection(shape))]
    shore = [np.array(sheet['lake']), np.array(sheet['bay'])]
    lining = []
    for far in LINING:
        edge = land.buffer(far, join_style='round').boundary.intersection(water.buffer(-1))
        lining += [np.array(LineString(q).simplify(.5).coords) for q in lines_of(shapely.line_merge(edge) if edge.geom_type == 'MultiLineString' else edge) if len(q) > 1]
    return dict(sheet=sheet, layers=layers, numbers=numbers, shore=shore, lining=lining, water=[np.array(largest(lake).exterior.coords), np.array(largest(bay).exterior.coords)])


# ---- The whole sheet as a picture
SERIF, SANS = "'Bodoni 72','Bodoni MT',Didot,'Playfair Display','Times New Roman',serif", "'Helvetica Neue',Arial,'Liberation Sans',sans-serif"
SLAB = "Rockwell,'Clarendon LT Std','Roboto Slab','Bitstream Charter',Georgia,serif"
# How each hand of the sheet is set. The letters of a word are stretched to the length that they have on it.
STYLES = dict(
    street=f'font-family:{SANS};font-style:italic;font-weight:500', owner=f'font-family:{SANS};font-style:italic;font-weight:500',
    small=f'font-family:{SANS};font-weight:500', sans=f'font-family:{SANS};font-weight:500', ownerbold=f'font-family:{SANS};font-style:italic;font-weight:700',
    plat=f'font-family:{SANS};font-weight:800', claim=f'font-family:{SERIF};font-weight:400;fill:#4a4338', fat=f'font-family:{SERIF};font-weight:900',
    script=f'font-family:{SERIF};font-style:italic;font-weight:700;fill:url(#hatch);stroke:#2c2721;stroke-width:1', scriptbold=f'font-family:{SERIF};font-style:italic;font-weight:900',
    hatch=f'font-family:{SLAB};font-weight:800;fill:url(#hatch);stroke:#2c2721;stroke-width:1.6',
    title=f'font-family:{SLAB};font-weight:800;fill:#f5eedb;stroke:#2c2721;stroke-width:2.4', city=f'font-family:{SLAB};font-weight:900',
    condensed=f"font-family:'Arial Narrow','Helvetica Neue Condensed',{SANS};font-weight:800", reference=f'font-family:{SERIF};font-weight:700;letter-spacing:.1em', table=f'font-family:{SERIF};font-style:italic;font-weight:600')
CAPITAL = .7
# About how wide a capital is for its size, where it is not as wide as most.
WIDTHS = {**dict.fromkeys(' .,I’', .28), **dict.fromkeys('JL', .55), 'M': .84, 'W': .92}


def setting(style, capital, text, long):
    """The size of the letters and how they fill their length: apart, as on the sheet, or pressed
    together where our letters are wider than his. Those of the title are drawn out."""
    size = capital/CAPITAL
    room = long/(size*sum(WIDTHS.get(c, .54 if c.islower() else .69) for c in text))
    if style in ('title', 'city', 'condensed', 'scriptbold'):
        return size, 'spacingAndGlyphs'
    return size*min(1, max(.78, room)), 'spacing' if room > 1 else 'spacingAndGlyphs'


def number(v):
    return f'{v:.1f}'.removesuffix('.0')


def path(lines, closed=False):
    end = 'Z' if closed else ''
    return ''.join('M'+'L'.join(f'{number(x)} {number(y)}' for x, y in q)+end for q in lines)


def length(q):
    q = np.asarray(q, float)
    return float(np.hypot(*np.diff(q, axis=0).T).sum())


def svg():
    d = drawn()
    sheet, layers = d['sheet'], d['layers']
    west, north, east, south = sheet['frame']
    out = [f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="86 76 4514 5380" font-kerning="none">
<title>Map of the City of Seattle, Washington Territory, showing its additions and the Walla Walla Rail Road, 1875</title>
<desc>Drawn by S. C. Harris, lithographed by Britton, Rey &amp; Co., San Francisco. Drawn anew from the print in the Seattle Public Library, {SOURCE.split('/iiif')[0]}/collection/p16118coll2/id/77. Dashed blocks are lost in the print and follow the rows around them. East is up.</desc>
<defs><pattern id="hatch" width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><path fill="#f5eedb" d="M0 0h4.4v4.4H0z"/><path fill="#2c2721" d="M0 0h4.4v1.7H0z"/></pattern>
<pattern id="mill" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path fill="#2c2721" d="M0 0h6v2H0z"/></pattern></defs>
<style>path,rect,circle{{fill:none;stroke:#2c2721;stroke-linejoin:round}}text{{fill:#2c2721;stroke:none}}#water path{{fill:#e4ebe6;stroke:none}}#lining path{{stroke:#6f8b94;stroke-width:.9}}#shore path{{stroke-width:3}}
#lots path{{stroke-width:.8;stroke:#6d6558}}#blocks path{{stroke-width:1.7}}.lost path{{stroke-dasharray:5 4;stroke:#a08c70}}#parks path{{fill:#dfe6cb;stroke-width:1.4}}#grounds path{{stroke-width:1.7}}
#bounds path{{stroke-width:1.3}}#bounds .section{{stroke-width:1.1;stroke-dasharray:16 5}}#bounds .claim{{stroke-width:2}}#numbers circle{{fill:#f5eedb;stroke-width:1}}#numbers text{{font:600 12px {SANS};text-anchor:middle}}#numbers .lost{{opacity:.5}}
{''.join(f'.{k}{{{v}}}' for k, v in STYLES.items())}</style>
<path style="fill:#f5eedb;stroke:none" d="M86 76h4514v5380H86z"/>''']

    def layer(name, lines, closed=False, more=''):
        out.append(f'<g id="{name}"{more}><path d="{path(lines, closed)}"/></g>')
    layer('water', d['water'], True)
    layer('lining', d['lining'])
    layer('parks', [p for k, p in sheet['grounds'] if k == 'park'], True)
    layer('lots', layers['lots'])
    layer('blocks', layers['blocks'], True)
    layer('lostLots', layers['lostLots'], more=' class="lost"')
    layer('lostBlocks', layers['lostBlocks'], True, ' class="lost"')
    layer('grounds', [p for k, p in sheet['grounds'] if k != 'park'], True)
    out.append('<g id="bounds">'+''.join(f'<path class="{kind}" d="{path([p for k, p in sheet["lines"] if k == kind])}"/>' for kind in ('tract', 'section', 'claim'))+'</g>')
    layer('shore', d['shore'])
    # The shore along the hole in the paper is a guess.
    out.append(f'<path style="stroke:#f5eedb;stroke-width:3.4;stroke-dasharray:7 7" d="{path([sheet["inferred"]])}"/>')
    out.append(f'<path style="fill:url(#mill);stroke-width:1.5" d="{path(sheet["buildings"], True)}"/>')
    out.append(f'<path style="stroke-width:7" d="{path(sheet["road"])}"/><path style="stroke-width:5;stroke:#f5eedb" d="{path(sheet["road"])}"/><path style="stroke-width:1" d="{path(sheet["road"])}"/>')
    for rail in sheet['rails']:
        track = path([rail['line']])
        out.append(f'<g><title>{escape(rail["name"])}</title>'+(f'<path style="stroke-width:11" d="{track}"/><path style="stroke-width:7.4;stroke:#f5eedb;stroke-dasharray:11 11" d="{track}"/>' if rail['kind'] == 'checkered'
                   else f'<path style="stroke-width:1.8" d="{track}"/><path style="stroke-width:9;stroke-dasharray:1.8 4.2" d="{track}"/>')+'</g>')
    out.append('<g id="numbers">'+''.join(f'<g transform="translate({number(x)} {number(y)})rotate({number(turn)})"{" class=\"lost\"" if lost else ""}><circle r="{11 if len(n) > 2 else 10}"/>'
                                         + (f'<text y="4.2">{n}</text>' if n else '')+'</g>' for n, x, y, turn, lost in d['numbers'])+'</g>')

    def letters(rows, name):
        out.append(f'<g id="{name}">')
        for i, (style, capital, text, line) in enumerate(rows):
            size, fit = setting(style, capital, text, length(line))
            long, face = number(length(line)), f'class="{style}" font-size="{number(size)}" '
            if len(line) == 2:
                (x, y), (x1, y1) = line
                out.append(f'<text {face}transform="translate({number(x)} {number(y)})rotate({number(degrees(atan2(y1-y, x1-x)))})" textLength="{long}" lengthAdjust="{fit}">{escape(text)}</text>')
            else:
                out.append(f'<path id="{name}{i}" style="stroke:none" d="{path([line])}"/><text {face}><textPath href="#{name}{i}" textLength="{long}" lengthAdjust="{fit}">{escape(text)}</textPath></text>')
        out.append('</g>')
    letters(sheet['letters'], 'letters')
    letters(sheet['title'], 'title')
    out.append('<g id="reference" class="table" font-size="29">'+''.join(''.join(f'<text x="{x+dx}" y="{number(y)}">{escape(t)}</text>' for dx, t in zip((0, 238, 318, 412), texts) if t) for x, y, *texts in sheet['reference'])+'</g>')
    out.append(f'<g id="compass">{compass(*sheet["compass"])}</g>')
    out.append(f'<path style="stroke-width:2" d="{path([frame(sheet, 0), frame(sheet, 37)], True)}"/><path style="stroke-width:15" d="{path([frame(sheet, 21)], True)}"/></svg>\n')
    return '\n'.join(out)


def frame(sheet, out):
    a, b, c, d = sheet['frame']
    return [(a-out, b-out), (c+out, b-out), (c+out, d+out), (a-out, d+out)]


def star(x, y, r):
    """The six points of the compass, each in a dark and a light half."""
    dark, light = [], []
    for k in range(6):
        tip, side, other = ((x+far*cos(k*pi/3+turn), y+far*sin(k*pi/3+turn)) for far, turn in ((r, 0), (r*.33, pi/6), (r*.33, -pi/6)))
        dark.append([(x, y), tip, side])
        light.append([(x, y), tip, other])
    return dark, light


def compass(x, y, r):
    dark, light = star(x, y, r)
    text = 'class="fat" font-size="34" text-anchor="middle"'
    return (f'<path d="M{x-448} {y}H{x+430}M{x} {y-r-62}V{y+r+30}"/><path style="fill:#f5eedb" d="{path(light, True)}"/><path style="fill:#2c2721" d="{path(dark, True)}"/>'
            f'<path style="fill:#2c2721" d="M{x-455} {y}l58 -17l-14 17l14 17z"/>'
            + ''.join(f'<text {text} transform="translate({x+dx} {y+dy})rotate(-90)" y="12">{n}</text>' for n, dx, dy in (('N', -480, 0), ('S', 452, 0), ('E', 0, -r-84), ('W', 0, r+52))))


# ---- The sheet on the ground, for src/atlas/harris.js
def dense(line, step=120):
    line = np.asarray(line, float)
    return np.concatenate([line[:1], *(a+(b-a)*(np.arange(1, n+1)/n)[:, None] for a, b in zip(line, line[1:]) for n in [max(1, int(np.ceil(hypot(*(b-a))/step)))])])


def ground():
    """Metres in the axes of the walk. A line is a flat list of its x and y."""
    tie, d = Tie(), drawn()
    sheet, layers = d['sheet'], d['layers']
    metre = float(np.sqrt(abs(np.linalg.det(tie.plane[:2]))))

    def lay(line, closed=False, digits=1):
        q = tie.place(dense([*line, line[0]] if closed else line))
        return np.round(q[:-1] if closed else q, digits).ravel().tolist()
    def words(rows):
        return [[style, round(capital*metre, 1), text, lay(line)] for style, capital, text, line in rows]
    turned = []
    for n, x, y, turn, lost in d['numbers']:
        (a, b), (e, f) = tie.place([(x, y), (x+10*cos(turn*pi/180), y+10*sin(turn*pi/180))])
        turned.append([n, round(a, 1), round(b, 1), round(atan2(f-b, e-a), 3), int(lost)])
    x, y, r = sheet['compass']
    dark, light = star(x, y, r)
    table = [['table', 20, text, [[x+dx, y], [x+dx+wide, y]]] for x, y, *texts in sheet['reference'] for dx, wide, text in zip((0, 238, 318, 412), (60 if len(texts[0]) < 8 else 210, 62, 68, 175), texts) if text]
    table += [['fat', 24, 'N', [[x-468, y+11], [x-468, y-11]]]]
    return dict(
        metre=round(metre, 4), paper=lay(frame(sheet, 60), True), frame=[lay(frame(sheet, k), True) for k in (0, 37)], band=lay(frame(sheet, 21), True),
        water=[lay(q[:-1], True) for q in d['water']], lining=[lay(q) for q in d['lining']], shore=[lay(q) for q in d['shore']],
        **{k: [lay(q, k.endswith('locks'), 1) for q in v] for k, v in layers.items()}, numbers=turned,
        parks=[lay(p, True) for k, p in sheet['grounds'] if k == 'park'], grounds=[lay(p, True) for k, p in sheet['grounds'] if k != 'park'],
        **{kind: [lay(p) for k, p in sheet['lines'] if k == kind] for kind in ('tract', 'section', 'claim')},
        buildings=[lay(p, True) for p in sheet['buildings']], road=[lay(p) for p in sheet['road']], rails=[[r['kind'], lay(r['line'])] for r in sheet['rails']],
        dark=[lay(p, True) for p in dark], light=[lay(p, True) for p in light]+[lay([[x-448, y], [x+430, y]]), lay([[x, y-r-62], [x, y+r+30]])],
        letters=words([*sheet['letters'], *sheet['title'], *table]))


def edge():
    """The neat line of the sheet on the ground, for placed.py."""
    return Tie().place(dense([*frame(read('sheet'), 0), frame(read('sheet'), 0)[0]], 600))[:-1].round(1).tolist()


def export(root):
    (root/'harris.gz').write_bytes(gzip.compress(json.dumps(ground(), ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))


def crop(x0, y0, x1, y1, k=2):
    import cv2
    part = cv2.resize(scan()[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    d = drawn()

    def draw(lines, closed, colour):
        cv2.polylines(part, [np.round((np.asarray(q, float)-(x0, y0))*k*8).astype(int) for q in lines], closed, colour, 1, cv2.LINE_AA, 3)
    sheet, layers = d['sheet'], d['layers']
    draw(layers['blocks'], True, (0, 0, 230))
    draw(layers['lostBlocks'], True, (230, 0, 200))
    draw(layers['lots'], False, (90, 90, 255))
    draw(d['shore'], False, (230, 90, 0))
    draw([p for _, p in sheet['grounds']], True, (0, 130, 0))
    draw([p for _, p in sheet['lines']]+sheet['road']+[r['line'] for r in sheet['rails']], False, (0, 160, 230))
    for n, x, y, *_ in d['numbers']:
        cv2.putText(part, n, (int((x-x0+11)*k), int((y-y0-6)*k)), 0, .22*k, (200, 40, 0), 1, cv2.LINE_AA)
    draw([line for *_, line in sheet['letters']+sheet['title']], False, (160, 0, 160))
    file = cache/f'crop_{x0}_{y0}.png'
    cache.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(file), part)
    print(file)


def main(what='svg', *values):
    if what == 'svg':
        (PUBLIC/'survey/harris.svg').write_text(svg())
    elif what == 'ground':
        export(PUBLIC/'coast')
    elif what == 'crop':
        crop(*map(int, values[:4]), *map(float, values[4:]))
    elif what == 'where':
        print(*Tie().place([float(v) for v in values])[0].round(1))
    elif what == 'ties':
        tie = Tie()
        plane, off = np.hypot(*tie.gaps.T), np.array(tie.misses())
        for name, px, gap in sorted(zip(tie.names, tie.print, off), key=lambda r: -r[2]):
            print(f'{gap:5.1f} m  {name} at {px[0]:.0f} {px[1]:.0f}')
        print(f'{len(off)} corners. A plane alone misses them by {np.median(plane):.1f} m in the middle and by {plane.max():.0f} at most, and the tie one that it does not know by {np.median(off):.1f} and {off.max():.0f}.')
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main(*sys.argv[1:])
