"""The shore and the meadow beside the Latona Bridge from photograph DM, and the ground that DL shows bare.

    python3 -m seattle.fits.fit_latona

The shore of the lake is that of the atlas of 1908, which leaves water where DM of 1891 has a meadow with pools:
the edge of the water runs 20 to 60 m further out there, from the foot of the bridge past the hotel. Each picked
pixel goes down to the level of the lake. A pixel up or down is about a metre on the ground."""
import json

import numpy as np

from seattle.paths import DATA
from seattle.tools import photo_desk

LEVEL = -53.05
# Pixels of DM along the edge of the water, from the west to the foot of the bridge.
EDGE = [(1990, 703), (1640, 703), (1214, 686), (1000, 682), (857, 676), (721, 669), (628, 669), (543, 657), (443, 653), (314, 648), (230, 641)]
# The meadow rises to the deck, whose foot DM shows at (230, 641). Lower than the line of sight to the water beyond.
MEADOW = [(3516.8, 3861.4, -47.4), (3511, 3851, -49.1), (3500, 3840, -50.7), (3480, 3860, -50.2), (3440, 3870, -51.2), (3400, 3880, -52), (3375, 3885, -52.2), (3530, 3858, -47), (3560, 3850, -49.5), (3585, 3862, -50.5)]
GROUND = DATA/'later/ground'
DORPAT = 'https://pauldorpat.com/2013/06/29/seattle-now-then-the-latona-bridge/'


def edge():
    desk = photo_desk.Desk('DM')
    for u, v in EDGE:
        ray = desk.axes.T @ [(u-desk.middle[0])/desk.f, (desk.middle[1]-v)/desk.f, 1]
        yield (desk.cam+ray*(LEVEL-desk.cam[2])/ray[2])[:2]


def put(path, rows):
    old = json.loads(path.read_text())
    rows = {r['id']: r for r in rows}
    keep = [rows.pop(r['id'], r) for r in old]
    path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in keep+list(rows.values()))+'\n]\n')


def shore(points):
    path = DATA/'grades.json'
    text, first, last = path.read_text(), '[3323, 3918]', '[3609, 3873]'
    a, b = text.index(first), text.index(last)
    assert 0 < b-a < 600, 'the shore of Lake Union has another shape now'
    between = [[round(float(c)) for c in p] for p in points]+[[3565, 3806]]
    text = text[:a]+', '.join([first, *map(str, between), last])+text[b+len(last):]
    words, after = ' At Latona, west of the bridge, from photograph DM of 1891, good to about 5 m.', ' Below Queen Anne Hill, by the trestle,'
    if words not in text:
        assert after in text
        text = text.replace(after, words+after, 1)
    path.write_text(text)


def main():
    water = np.array(list(edge()))
    shore(water)
    rim = [*water, (3565, 3806), (3609, 3873)]
    outline = [round(float(c), 1) for p in [*rim, (3590, 3925), (3535, 3915), (3480, 3895), (3440, 3902), (3380, 3915), (3340, 3905)] for c in p]
    spots = [[round(float(x), 1), round(float(y), 1), -53.2] for x, y in rim[:-1]]+[list(p) for p in MEADOW]
    put(GROUND/'yards-fremont-latona.json', [
        dict(id='Y-latona-meadow', name='The meadow by the Latona Bridge', kind='yard', outline=outline, fade=6, step=4, spots=spots, built=[None, 1888.27], start=1880, gone=[1893.5, None],
             why='The ground of the scene is that of today, dredged at the shore. Photograph DM of 1891 shows a wet meadow from the hotel to the water, and the deck of the bridge comes down to it.',
             guessed='the heights, held between the lake, the foot of the bridge and the lines of sight, and all that lies east of the bridge', sources=[DORPAT]),
        dict(id='C-brooklyn-campus', kind='cleared', outline=[4082.3, 3277.1, 4350, 3480, 4640, 3640, 4650, 3706, 4640, 3780, 4560, 4027], built=[1893.5, 1895.7], start=1895, gone=[1896.3, None], cover='stumps',
             why='DL looks from Denny Hall over open ground with stumps, down to Fifteenth Avenue. The hall opened in September 1895.', guessed='the date, and the outline outside the picture', sources=[DORPAT]),
        dict(id='C-latona-south', kind='cleared', outline=[3530, 3160, 3190, 3160, 3190, 3470, 3340, 3490, 3480, 3500, 3500, 3400], built=[1891.2, 1896.7], start=1894, gone=[1896.7, None], cover='stumps',
             why='The hill south of the Latona Bridge has woods along its top in DM of 1891. In DL of about 1896 it is bare but for a few trees, which are placed one by one.', guessed='the date', sources=[DORPAT])])
    path = GROUND/'streets.json'
    lines = path.read_text().split('\n')
    words = ' Photograph DM of 1891 stands on their crossing and has grass there, so the grading is later.'
    for k, s in enumerate(lines):
        if '"id": "R-4th-northeast-1"' in s or '"id": "R-northeast-40th-1"' in s:
            r = json.loads(s.rstrip().rstrip(','))
            r['built'], r['start'], r['guessed'] = [1891.2, 1893.5], 1891.8, 'surface, walks and the year of the grading'
            if words not in r['why']:
                r['why'] += words
            lines[k] = json.dumps(r, ensure_ascii=False)+(',' if s.rstrip().endswith(',') else '')
    path.write_text('\n'.join(lines))
    print(water.round().tolist())


if __name__ == '__main__':
    main()
