"""Where the historical maps show a place, for the Maps tab of a building (src/survey/oldMaps.js).

    python3 -m seattle.maps.placed            public/coast/maps.json, which town.py makes as well
    python3 -m seattle.maps.placed sheets     data/sheets.json, the ground that each edition of the plans covers

maps.json has what the walk needs to find a place in the views of Glover and Koch: the ties of
glover.py and koch.py as numbers, and the pixel of each building that somebody has found there.

sheets.json has rows of squares, STEP to a tile of zoom 14, from the upper left. A row lists where
paper begins and ends, by turns. The tiles are downloaded to build/sheets/.
"""
from concurrent.futures import ThreadPoolExecutor
import json
import re
import subprocess
import sys

import numpy as np

from seattle.maps import glover, harris, koch
from seattle.paths import BUILD, DATA, PUBLIC

ARCHIVE = 'https://storage.googleapis.com/seatimemap/'
EDITIONS = 1884, 1888, 1893, 1908
ZOOM, TILE, STEP = 14, 512, 128


def rounded(values, digits):
    return np.round(np.asarray(values, float), digits).tolist()


def known():
    """Pixels of the buildings that were found on Glover's and on Koch's view, by id."""
    models = glover.standing()
    drawn = {}
    for r in glover.census():
        if r.get('is') in models:
            drawn.setdefault(r['is'], r['at'])
    later = [r for path in sorted((DATA/'later/records').glob('*.json')) for r in json.loads(path.read_text())]
    return drawn, {r['id']: r['koch'] for r in later if r.get('koch')}


def view(tie, bent, weights, found):
    """A tie as numbers. `bent` are its corners where the weights apply, see oldMaps.js, and the last
    three weights are those of a plane. `missed` says how many metres each corner is off when the
    others alone make the tie, for src/precision/."""
    return dict(plane=tie.plane.ravel().tolist(), at=rounded(tie.town, 2), bent=rounded(bent, 5), weights=rounded(weights, 5), missed=rounded(tie.misses(), 1), known=found)


def export(root):
    first, second = glover.tie(), koch.tie()
    drawn, seen = known()
    (root/'maps.json').write_text(json.dumps(dict(
        glover=view(first, first.town, np.vstack([first.weights, np.zeros((3, 2))]), drawn),
        koch=view(second, second.flat, second.weights, seen),
        sheets=json.loads((DATA/'sheets.json').read_text()) | dict(harris=dict(ring=harris.edge()))), separators=(',', ':')))


def fetch(path, *more):
    return subprocess.run(['curl', '-sSf', '-m', '60', '--retry', '3', *more, ARCHIVE+path], check=True, capture_output=True, text=True).stdout


def tile(key):
    import cv2
    file = BUILD/'sheets'/key.replace('/', '_')
    if not file.exists():
        file.parent.mkdir(parents=True, exist_ok=True)
        part = file.with_suffix('.part')
        fetch(key, '-o', part)
        part.rename(file)
    image = cv2.imread(str(file), cv2.IMREAD_UNCHANGED)
    if image.shape[2] < 4:
        return np.ones((STEP, STEP), bool)
    # Some tiles of 1893 are two pixels narrower than the others.
    image = cv2.resize(image, (TILE, TILE), interpolation=cv2.INTER_NEAREST)
    k = TILE//STEP
    return (image[:, :, 3] > 127).reshape(STEP, k, STEP, k).mean((1, 3)) >= .5


def sheet(year):
    listing = fetch(f'?prefix={year}/{ZOOM}/')
    assert '<IsTruncated>false' in listing, 'the list of tiles goes on'
    keys = re.findall(r'<Key>([^<]*\.png)</Key>', listing)
    places = np.array([[int(v) for v in key[:-4].split('/')[2:]] for key in keys])
    west, north = places.min(0)
    across, down = places.max(0)-(west, north)+1
    paper = np.zeros((down*STEP, across*STEP), bool)
    with ThreadPoolExecutor(8) as pool:
        for (x, y), part in zip(places-(west, north), pool.map(tile, keys)):
            paper[y*STEP:(y+1)*STEP, x*STEP:(x+1)*STEP] = part
    # Leave the empty margin out.
    rows, columns = np.flatnonzero(paper.any(1)), np.flatnonzero(paper.any(0))
    top, left = int(rows[0]), int(columns[0])
    lines = [np.flatnonzero(np.diff(np.r_[0, row.astype(int), 0])).tolist() for row in paper[top:rows[-1]+1, left:]]
    return dict(west=int(west)*STEP+left, north=int(north)*STEP+top, rows=lines)


def sheets():
    lines = [f' "{year}": {json.dumps(sheet(year), separators=(",", ":"))}' for year in EDITIONS]
    head = f' "about": "Ground that each edition covers. See seattle/maps/placed.py", "squares": {2**ZOOM*STEP},\n'
    (DATA/'sheets.json').write_text('{\n'+head+',\n'.join(lines)+'\n}\n')


if __name__ == '__main__':
    if sys.argv[1:] == ['sheets']:
        sheets()
    elif sys.argv[1:]:
        sys.exit(__doc__)
    else:
        export(PUBLIC/'coast')
