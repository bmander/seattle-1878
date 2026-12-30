"""The houses by Lake Union and at the foot of Queen Anne Hill, read off JC to JJ: places, heights, windows and doors.

    python3 -m seattle.fits.read_lake_union jc [--write] [LU0075 ...]
    python3 -m seattle.fits.read_lake_union draw JC out.png 560 330 890 520 [jc/ jc/LU0075 LU0076 ...]

The solver and the form of the picks are those of fit_denny_hotel_east. Here the picks are in
data/later/lake-union/<part>.picks.json, and the models are named lake-union-<id> in src/later/landmarks/lake-union.js.
"draw": false in a pick keeps the stock house, and only the shape goes into the record.
"""
import sys

from seattle.fits import fit_denny_hotel_east as base
from seattle.paths import DATA

base.FOLDER = DATA/'later/lake-union'
_store = base.store


def store(changed):
    picks = {i: p for f in base.FOLDER.glob('*.picks.json') for i, p in base.picks(f.name.split('.')[0]).items()}
    for i, r in changed.items():
        r['model'] = 'lake-union-'+i.lower()
        if picks[i].get('draw') is False:
            del r['model']
        r['sources'] = list(dict.fromkeys('docs/research/lake-union.md' if s.endswith('denny-hotel-east.md') else s for s in r['sources']))
        r['evidence']['place'] = 'photograph'
        r.setdefault('guessed', [f"The sides away from the camera of {picks[i]['photo']}, and the colours"])
    _store(changed)


base.store = store

if __name__ == '__main__':
    if sys.argv[1] == 'draw':
        base.draw(sys.argv[2], sys.argv[3], [int(k) for k in sys.argv[4:8]], sys.argv[8:])
    else:
        base.main(sys.argv[1], '--write' in sys.argv, [a for a in sys.argv[2:] if a[0] != '-'])
