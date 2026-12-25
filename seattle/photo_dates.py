"""What the buildings in a photograph say about its date.

    python3 -m seattle.photo_dates          bounds of each photograph, and the building that sets each
    python3 -m seattle.photo_dates check    dates of photographs and buildings that contradict data/chronology/seen.json
    python3 -m seattle.photo_dates open AV  buildings in the frame of AV whose dates leave open whether they stood

data/chronology/seen.json is a list of what somebody saw in the pictures, by letter:

    "AC": {"there": ["S001"], "not yet": [], "gone": ["S099"], "note": "The hillside is open …"}

A building that is there was begun before the picture and gone after it. One that is not yet there
was finished after it. One that is gone went before it. Only the bounds of a life count here, `built`
and `gone`, and never `start` and `end`, which are guesses. A building goes into the list only if its
ground is in the frame with nothing in front of it.

`open` is where to look next. It gives the place of each building across the picture, from 0 at the
left to 1 at the right, its distance, its bounds, and whether the model draws it when the picture
opens. It does not know what stands in front.
"""
from functools import lru_cache
import gzip
import json
import sys

import numpy as np

from seattle import cameras, chronology, later
from seattle.paths import DATA, PUBLIC

SLACK = .011


@lru_cache(None)
def ledger():
    return json.loads((DATA/'chronology/seen.json').read_text())


@lru_cache(None)
def lives():
    """Bounds of every building, and the dates at which the walk raises and removes it."""
    drawn = json.loads((DATA/'later/years.json').read_text())
    out = {}
    for row in later.everything():
        if row.get('x'):
            continue
        start, end = (drawn.get(row['id']) or [None, None])[:2]
        out[row['id']] = {k: row.get(k) for k in ('built', 'gone')} | dict(start=row.get('start', start), end=row.get('end', end), name=row.get('name', ''))
    info = json.load(gzip.open(PUBLIC/'coast/index.gz'))
    for site in [*info['inventory'], *info['place']['millPhases']['early']]:
        if 'life' in site:
            out[site['id']] = site['life'] | dict(name=site['name'])
    for key, life in chronology.written()[0].items():
        out[key] = out.get(key, dict(name=key)) | {k: life[k] for k in ('built', 'gone', 'start', 'end') if k in life}
    return out


def bounds(letter):
    """Earliest and latest date by the buildings, each with what sets it."""
    low, high = [], []
    row = ledger().get(letter, {})
    for claim, side in (('there', 'built'), ('gone', 'gone')):
        for key in row.get(claim, ()):
            if (value := (lives()[key].get(side) or [None, None])[0]) is not None:
                low.append((value, f'{key} {claim}'))
    for claim, side in (('there', 'gone'), ('not yet', 'built')):
        for key in row.get(claim, ()):
            if (value := (lives()[key].get(side) or [None, None])[1]) is not None:
                high.append((value, f'{key} {claim}'))
    return max(low, default=None), min(high, default=None)


def faults():
    """Everything that does not agree, in words."""
    out, cameras = [], chronology.cameras()
    for letter, row in ledger().items():
        if letter not in cameras:
            out.append(f'{letter} is no photograph')
            continue
        if missing := [k for claim in ('there', 'not yet', 'gone') for k in row.get(claim, ()) if k not in lives()]:
            out.append(f'{letter} names {", ".join(missing)}, which has no life')
            continue
        (a, b), best = cameras[letter]['taken'], cameras[letter]['best']
        low, high = bounds(letter)
        if low and high and low[0] > high[0]+SLACK:
            out.append(f'{letter}: {low[1]} from {low[0]}, but {high[1]} until {high[0]}')
        if low and (a is None or a < low[0]-SLACK):
            out.append(f'{letter} can be of {low[0]} at the earliest, by {low[1]}, and cameras.json has {a}')
        if high and (b is None or b > high[0]+SLACK):
            out.append(f'{letter} can be of {high[0]} at the latest, by {high[1]}, and cameras.json has {b}')
        # The model opens at the best date and has to show the same.
        for claim in ('there', 'not yet', 'gone'):
            for key in row.get(claim, ()):
                start, end = lives()[key].get('start'), lives()[key].get('end')
                wrong = (claim == 'there' and (start is not None and best < start or end is not None and best >= end)
                         or claim == 'not yet' and start is not None and best >= start or claim == 'gone' and end is not None and best < end)
                if wrong:
                    out.append(f'{letter} opens at {best} with {key} {lives()[key]["name"]} {claim}, but the model has it from {start} to {end}')
    for letter, row in cameras.items():
        (a, b), best = row['taken'], row['best']
        if a is not None and b is not None and a <= chronology.END and not a <= best <= b:
            out.append(f'{letter} opens at {best}, outside {a} to {b}')
    return out


def table():
    cameras = chronology.cameras()
    for letter, row in ledger().items():
        low, high = bounds(letter)
        said = lambda q: f'{q[0]:>8} {q[1]:<32}' if q else ' '*41
        a, b = cameras[letter]['taken']
        print(f'{letter:<3} {a:>8} to {b:<8} best {cameras[letter]["best"]:<8} {said(low)} {said(high)}'.rstrip())


def grounds():
    """Corners of every building of the walk and of the later town, on the plan."""
    info = json.load(gzip.open(PUBLIC/'coast/index.gz'))
    out = {row['id']: np.concatenate(later.rings(row)) for row in later.everything() if not row.get('x') and 'at' in row}
    for site in info['inventory']:
        if site.get('parts') and 'life' in site:
            out[site['id']] = np.array([(x+a*w/2, y+b*d/2) for x, y, w, d, *_ in site['parts'] for a in (-1, 1) for b in (-1, 1)])
    return out


def standpoint(letter):
    """Position of a camera, and where points fall across its picture."""
    if letter in cameras.photos:
        camera = cameras.Camera(letter)
        return camera.position, lambda points: camera.project(points)[:, 0]/camera.size[0]
    q = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == letter)

    def across(points):
        x, _, z = np.array(q['axes'])@(points-q['cam']).T
        return q.get('centre', [.5, .5])[0]+x/np.where(z > .1, z, np.nan)/(2*np.tan(np.radians(q['fov']/2)))
    return np.array(q['cam'], float), across


def undecided(letter, least=.012):
    """Buildings in the frame that may or may not have stood, the widest in the picture first."""
    (position, place), row = standpoint(letter), chronology.cameras()[letter]
    (a, b), best = row['taken'], row['best']
    a, b, out = a or -np.inf, b or np.inf, []
    settled = {k for claim in ('there', 'not yet', 'gone') for k in ledger().get(letter, {}).get(claim, ())}
    for key, ring in grounds().items():
        life = lives().get(key)
        if not life or key in settled:
            continue
        (c, d), (e, f) = ([x if x is not None else z for x, z in zip(life.get(k) or (None, None), (-np.inf, np.inf))] for k in ('built', 'gone'))
        if d <= a and e >= b or c >= b or f <= a:
            continue
        # The height hardly matters for the place across the picture.
        spots = np.c_[ring, np.full(len(ring), position[2]-10)]
        across = place(spots)
        if np.isnan(across).any() or across.max() < 0 or across.min() > 1 or np.ptp(across) < least:
            continue
        start, end = life.get('start'), life.get('end')
        drawn = (start is None or start <= best) and (end is None or best < end)
        out.append((across, np.hypot(*(ring.mean(0)-position[:2])), key, life, drawn))
    return sorted(out, key=lambda q: -np.ptp(q[0]))


if __name__ == '__main__':
    if sys.argv[1:] == ['check']:
        if wrong := faults():
            sys.exit('\n'.join(wrong))
        print(f'{len(ledger())} photographs agree with the buildings that they show')
    elif sys.argv[1:2] == ['open']:
        for letter in sys.argv[2:]:
            row = chronology.cameras()[letter]
            print(f'{letter} {row["taken"][0]} to {row["taken"][1]}, opens at {row["best"]}')
            for across, away, key, life, drawn in undecided(letter):
                print(f'  {key:<8} {across.min():5.2f} to {across.max():4.2f} {away:5.0f} m  built {life["built"]} gone {life["gone"]}  {"drawn" if drawn else "not drawn":<9} {life["name"]}')
    else:
        table()
