"""The two tracks that IE of 1903 shows on the planks of Fremont Avenue.

    python3 -m seattle.fits.fit_fremont_1903_tracks

Four rails are read off IE and laid on the street. At its height the rails of a track come out 1.4 to 1.5 m apart, so
the gauge is standard, as in IF. The right-hand track is taken for the one of the 1890s, whose place no picture shows."""
import json

import numpy as np

from seattle.paths import DATA
from seattle.tools import photo_desk

LEVEL = -51.1
RAILS = dict(
    west=([(622.5, 595), (637.5, 632.5), (652.5, 680), (672.5, 725), (707.5, 772.5), (740, 800), (777.5, 825), (820, 850)],
          [(645, 595), (662.5, 617.5), (690, 657.5), (722.5, 700), (785, 765), (815, 790), (877.5, 825), (932.5, 850), (1045, 900)]),
    east=([(697.5, 617.5), (770, 680), (805, 717.5), (867.5, 755), (890, 768.75), (937.5, 792.5), (1098.75, 855)],
          [(727.5, 617.5), (792.5, 662.5), (822.5, 683.75), (890, 728.75), (917.5, 747.5), (962.5, 768.75), (1017.5, 790), (1098.75, 817.5)]))
PAGE = 'https://pauldorpat.com/2010/10/16/queen-anne-addendum-2-ralph-waldo-johnson-his-darkroom/'


def ground(desk, pixels):
    for u, v in pixels:
        ray = desk.axes.T @ [(u-desk.middle[0])/desk.f, (desk.middle[1]-v)/desk.f, 1]
        yield (desk.cam+ray*(LEVEL-desk.cam[2])/ray[2])[:2]


def middle(rails):
    """The line between two rails: a smooth curve through each, by the distance north, and half way between them."""
    a, b = [np.array(sorted(map(tuple, r), key=lambda p: p[1])) for r in rails]
    low, high = max(a[0, 1], b[0, 1]), min(a[-1, 1], b[-1, 1])
    y = np.linspace(low, high, 9)
    curves = [np.poly1d(np.polyfit(r[:, 1]-low, r[:, 0], 3)) for r in (a, b)]
    off = [float(np.abs(c(r[:, 1]-low)-r[:, 0]).max()) for c, r in zip(curves, (a, b))]
    x = np.array([c(y-low) for c in curves])
    slope = np.gradient(x.mean(0), y)
    return np.c_[x.mean(0), y], np.abs(x[1]-x[0])/np.hypot(1, slope), off


def main():
    desk, lines = photo_desk.Desk('IE'), {}
    for name, rails in RAILS.items():
        lines[name], gauge, off = middle([list(ground(desk, r)) for r in rails])
        print(name, 'gauge', gauge.round(2).tolist(), 'the rails are off their curve by', np.round(off, 2).tolist())
    path = DATA/'later/ground/carlines.json'
    rows = path.read_text().split('\n')
    write = lambda r: json.dumps(r, ensure_ascii=False)
    k = next(i for i, s in enumerate(rows) if '"id": "T-electric-green-lake"' in s)
    r = json.loads(rows[k].rstrip().rstrip(','))
    a, b = r['line'].index([1357.0, 4249.9]), r['line'].index([1498.2, 4532.7])
    r['line'][a+1:b] = [[1358.4, 4262], [1362, 4281], *lines['east'].round(1).tolist()]
    words = ' From the trestle to Ewing Street it lies on the right-hand track of photograph IE of 1903.'
    if words not in r['why']:
        r['why'] += words
    rows[k] = write(r)+','
    west = dict(id='T-ie-west', name='West track on the planks of Fremont Avenue', kind='rail', gauge='electric', wide=1.435, line=lines['west'].round(1).tolist(), built=[1893.5, 1903.3], start=1900, gone=[1903.5, None],
                guessed='the years, and where it goes on at both ends', why='IE of 1903 shows two tracks that come in from the right over the planks. This is the left-hand one.', sources=[PAGE])
    rows = [s for s in rows if '"id": "T-ie-west"' not in s]
    k = next(i for i, s in enumerate(rows) if '"id": "T-if-curve"' in s)
    curve = json.loads(rows[k].rstrip().rstrip(','))
    rows[k] = write(dict(curve, wide=1.435))+(',' if rows[k].rstrip().endswith(',') else '')
    rows.insert(k, write(west)+',')
    path.write_text('\n'.join(rows))
    json.loads(path.read_text())
    print(lines['east'].round(1).tolist(), lines['west'].round(1).tolist())


if __name__ == '__main__':
    main()
