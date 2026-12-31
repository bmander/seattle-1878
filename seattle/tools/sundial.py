"""The date and the hour of a photograph from its shadows.

    npm run build                                   first, or npm run build -- quick
    python3 -m seattle.tools.sundial JD             reads data/sundials/JD.json, writes build/sundials/JD.png
    python3 -m seattle.tools.sundial JD 1892.59 15.65
                                                    how the sun of that date and hour agrees, and the picture for it
    python3 -m seattle.tools.sundial check          all photographs that have strokes, against cameras.json

Paint on the scan what a thing shades and what lies in the sun beside it. docs/sundial.md has the form
of the strokes and says how to read the answer. `photo_desk scan` shows a piece with its pixels.
"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta

import cv2
import numpy as np

from seattle.chronology import cameras
from seattle.paths import DATA, ROOT
from seattle.tools.photo_desk import Desk

STROKES, PICTURES = DATA/'sundials', ROOT/'build/sundials'
TILT, YEAR, SPRING = 23.44, 365.2425, 80.5  # as in src/sun.js
SHADE, SUN = (255, 140, 40), (0, 200, 255)  # blue and yellow, in the order of OpenCV


def days(dec):
    """The two days of a year, from 0, on which the sun has a declination."""
    a = np.degrees(np.arcsin(np.clip(dec/TILT, -1, 1)))/360*YEAR
    return (SPRING+a) % YEAR, (SPRING+YEAR/2-a) % YEAR


def named(day, year=1890):
    return f'{date(year, 1, 1)+timedelta(days=int(day)):%b %-d}'


def clock(hour):
    m = round(hour*60)
    return f'{(m//60-1) % 12+1}:{m % 60:02} {"am" if m < 720 else "pm"}'


def seasons(low, high):
    """The days between two declinations as spans, one in each half of the year. They meet at midsummer or midwinter."""
    (a, d), (b, c) = days(low), days(high)
    if high > TILT-.6:
        return [(a, d)]
    if low < -TILT+.6:
        return [(c, b+YEAR if b < c else b)]
    return [tuple(sorted((a, b))) if abs(a-b) < 200 else (max(a, b), min(a, b)+YEAR), (c, d)]


def possible(spans, taken):
    """Those spans in the years in which the photograph can have been taken."""
    first, last = (t if t is not None else s for t, s in zip(taken, (1851, 1908)))
    return [(y+a/YEAR, y+b/YEAR) for y in range(int(first)-1, int(last)+1) for a, b in spans if y+b/YEAR >= first and y+a/YEAR <= last]


def solve(letter, dial=None):
    desk = Desk(letter)
    dial = dict(dial or json.loads((STROKES/f'{letter}.json').read_text()))
    dial['size'] = [desk.wide, desk.high]
    if 'piece' not in dial:
        spots = np.array([p for kind in ('shade', 'sun') for s in dial.get(kind, []) for p in (s['at'] if isinstance(s, dict) else s)], float)
        middle, half = (spots.min(0)+spots.max(0))/2, max(60, .75*np.ptp(spots, 0).max())
        l, t = np.maximum(middle-[half, .75*half], 0).astype(int)
        dial['piece'] = [int(l), int(t), int(min(desk.wide, l+2*half)), int(min(desk.high, t+1.5*half))]
    run = subprocess.run(['node', 'src/survey/dial.mjs', letter], input=json.dumps(dial), capture_output=True, text=True, cwd=ROOT)
    if run.returncode:
        sys.exit(run.stderr[-1500:])
    return desk, dial, json.loads(run.stdout)


def tell(letter, dial, found):
    dec, hour = found['spreads']['dec'], found['spreads']['hour']
    row = cameras()[letter]
    print(f"{letter}: sun toward {found['sun']['az']:.0f}, {found['sun']['alt']:.0f} high, declination {found['dec']:+.1f}, {clock(found['hour'])} by the sun")
    for other_dec, other_hour in found['others']:
        print(f"   OR AS WELL {other_dec:+.1f} at {clock(other_hour)}: paint an edge that tells the two apart")
    print(f"   hour   {clock(hour[1])} to {clock(hour[3])}, at most {clock(hour[0])} to {clock(hour[4])}")
    for what, (low, high) in ('days  ', (dec[1], dec[3])), ('most  ', (dec[0], dec[4])):
        print(f"   {what} {' or '.join(f'{named(a)} to {named(b)}' for a, b in seasons(low, high))}")
    spans = possible(seasons(dec[1], dec[3]), row['taken'])
    print(f"   taken {row['taken']}, best {row['best']}:", ', '.join(f'{a:.2f} to {b:.2f}' for a, b in spans) or 'NONE of these days lies in there')
    print(f"   agrees with {found['agrees']:.0%} of the strokes, {found['top']:.0%} at best" + ('' if found['top'] > .85 else '. THAT IS LITTLE: look at the picture'))
    for i, p in enumerate(found['posts']):
        print(f"   post {i}: {p['high']:.2f} m high, {p['far']:.1f} m away" + (f", its top {p['off']:.2f} m aside of the foot" if p['off'] > .1 else ''))
    if found['rise'] is not None:
        print(f"   they stand on ground that rises {found['rise']:+.1%}")
    kept = 0
    for i, s in enumerate(found['told']):
        line = f"   {s['kind']:5} {i}: on {', '.join(f'{k} {n}' for k, n in s['on'].items())}"
        if s['far'] is not None:
            q = found['strokes'][kept]
            kept += 1
            line += f", {s['far']:.0f} m away, agrees {q['agrees']:.0%}"
            if q['without']:
                line += f", without it {q['without'][0]:+.1f} at {clock(q['without'][1])}"
        print(line)
    return possible(seasons(dec[0], dec[4]), row['taken'])


def picture(desk, dial, found, out):
    """The strokes on the scan, what the model shades under the sun that was found, and the sky."""
    l, t, r, b = dial['piece']
    wide = 900
    s = wide/(r-l)
    plain = cv2.createCLAHE(2, (4, 4)).apply(cv2.cvtColor(desk.piece(l, t, r, b, wide), cv2.COLOR_BGR2GRAY))
    plain = cv2.cvtColor(plain, cv2.COLOR_GRAY2BGR)
    left, right = plain.copy(), plain.copy()
    for ink, kind in (SHADE, 'shade'), (SUN, 'sun'):
        for i, stroke in enumerate(dial.get(kind, [])):
            ring = ((np.array(stroke['at'] if isinstance(stroke, dict) else stroke, float)-[l, t])*s).astype(int)
            cv2.polylines(left, [ring], len(ring) > 2, ink, 2, 16)
            if len(ring) == 1:
                cv2.circle(left, tuple(map(int, ring[0])), 3, ink, -1, 16)
            cv2.putText(left, str(i+(len(dial.get('shade', [])) if kind == 'sun' else 0)), tuple(map(int, ring[0]+[4, -4])), 0, .5, ink, 1, 16)
    for post in dial.get('posts', []):
        a, b2 = (((np.array(post[k], float)-[l, t])*s).astype(int) for k in ('foot', 'top'))
        cv2.line(left, tuple(map(int, a)), tuple(map(int, b2)), (80, 220, 80), 2, 16)
    grid = np.array(found['shaded']['cells'], np.uint8).reshape(found['shaded']['down'], found['shaded']['across'])
    # The model alone: dark is shaded, light is in the sun, grey is sky.
    model = cv2.resize(cv2.cvtColor(np.array([120, 235, 50], np.uint8)[grid], cv2.COLOR_GRAY2BGR), right.shape[1::-1], interpolation=cv2.INTER_NEAREST)
    edge = cv2.morphologyEx(cv2.resize(grid, right.shape[1::-1], interpolation=cv2.INTER_NEAREST), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0
    right[edge] = SHADE
    # The sky: hours across, the seasons up, dark where most tries put the sun.
    sky = found['sky']
    share = np.array(found['share']).reshape(sky['rows'], sky['columns'])
    chart = cv2.resize(255-(255*(share/share.max())**.5).astype(np.uint8), (wide, 330), interpolation=cv2.INTER_NEAREST)[::-1]
    chart = cv2.cvtColor(np.ascontiguousarray(chart), cv2.COLOR_GRAY2BGR)
    for h in range(4, 21):
        x = int((h-sky['hour'][0])/sky['hour'][1]/sky['columns']*wide)
        cv2.line(chart, (x, 0), (x, 330), (225, 225, 225), 1)
        if h > 5:  # the names of the days are on the left
            cv2.putText(chart, str(h), (x+2, 326), 0, .4, (90, 90, 90), 1, 16)
    for m in range(12, 18):
        day = (date(1890, m % 12+1, 1)-date(1890, 1, 1)).days
        dec = TILT*np.sin(2*np.pi*(day-SPRING)/YEAR)
        y = int(330-(dec-sky['dec'][0])/sky['dec'][1]/sky['rows']*330)
        cv2.line(chart, (0, y), (wide, y), (225, 225, 225), 1)
        cv2.putText(chart, f'{named(day)} = {named([d for d in days(dec) if abs(d-day) > 2][0])}', (4, y-3), 0, .4, (90, 90, 90), 1, 16)
    blank = np.full((330, wide, 3), 255, np.uint8)
    for i, line in enumerate((f"{desk.letter}: {clock(found['hour'])} by the sun, declination {found['dec']:+.1f}", 'Above: the strokes, and what the gnomon shades on the scan.',
                              'Below: the same alone, and where the sun can have been.')):
        cv2.putText(blank, line, (20, 40+30*i), 0, .6, (40, 40, 40), 1, 16)
    out.parent.mkdir(parents=True, exist_ok=True)
    h = max(330, model.shape[0])
    pad = lambda im: np.vstack([im, np.full((h-im.shape[0], wide, 3), 255, np.uint8)])
    cv2.imwrite(str(out), np.vstack([np.hstack([left, right]), np.hstack([pad(model), pad(np.vstack([chart, blank])[:h])])]))


def check():
    """Whether cameras.json still says what the shadows say."""
    wrong, letters = [], sorted(path.stem for path in STROKES.glob('*.json'))
    with ThreadPoolExecutor(3) as pool:
        answers = list(pool.map(solve, letters))
    for letter, (_, dial, found) in zip(letters, answers):
        row = cameras()[letter]
        spans, hour = tell(letter, dial, found), found['spreads']['hour']
        if not any(a-.02 <= row['best'] <= b+.02 for a, b in spans) or not ('hour' in row and hour[0]-.1 <= row['hour'] <= hour[4]+.1):
            wrong.append(letter)
    print('These say something else in cameras.json: '+', '.join(wrong) if wrong else 'All agree with cameras.json')
    return bool(wrong)


if __name__ == '__main__':
    if sys.argv[1:] == ['check']:
        sys.exit(check())
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    letter, *given = sys.argv[1:]
    strokes = json.loads((STROKES/f'{letter}.json').read_text())
    if given:
        when, hour = map(float, given)
        strokes['as'] = [TILT*np.sin(2*np.pi*(when % 1*YEAR-SPRING)/YEAR), hour]
    answer = solve(letter, strokes)
    tell(letter, *answer[1:])
    to = PICTURES/f'{letter}{"-given" if given else ""}.png'
    picture(*answer, to)
    print('  ', to)
