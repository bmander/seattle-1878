"""The weather over Seattle at every hour of the slider: cloud, temperature, rain, snow
and fog. Run from the project directory. Sources in public/distance/credits.txt.

    python3 -m seattle.tools.weather        writes public/distance/weather.gz and diaries.gz
    python3 -m seattle.tools.weather later  only the years after LAST, added to the file as it is, with two thirds of the downloads
    python3 -m seattle.tools.weather check  tries the method on days whose weather is known
    python3 -m seattle.tools.weather diaries  only public/distance/diaries.gz, what the observers wrote down, as the archive has it

It needs h5py besides requirements.txt, and about 10 GB of downloads, of which it keeps little.
The diaries alone need neither, only 13 MB.

Nobody wrote down the hours of these years in Seattle. Four things are known:

* The observer at Olympia noted the rain and the highest and lowest temperature of each day
  from July 1877 on, and the one at Esquimalt across the strait did so from 1872.
* The Twentieth Century Reanalysis works out the weather of the whole earth from the readings
  of barometers alone, for each of these days. It knows nothing of the two diaries, so that
  they can tell how good it is.
* The airport of Seattle has reported every hour since 1948.
* From 1894 on an observer in Seattle noted the rain and the highest and lowest temperature.

For each day this looks for the day at the airport that is most like it at the same time of
the year, by the diary and by the reanalysis. The hours of that day stand in for the lost ones:
its clouds, its showers, its fog and the course of its temperature. How warm and
how cold it became comes from the diary and the reanalysis themselves, by the rule that
held between them and the thermometers in Seattle from 1894 to 1898.

Three days were not left to this alone, and the most similar day that fits stands in for them.
The first of May 1878 has the evening that the walk was painted in, with gaps in the clouds. Nobody
wrote down another, and the day that fits is the third of the 1148 of its season. Of the Battle of
Seattle T. S. Phelps wrote that the night before, January 25, 1856, set in heavily overcast and
misty, and that they fought beneath an overcast and lowering sky.

From 1894 to 1903 the diary is that of Seattle itself. The day became as warm and as cold as the
observer noted, only a day with rain stands in for one with rain and a dry one for a dry one, and
it snows on the days with snow in the diary. After a trace of either it is left to the method.

The years from 1851 to 1855 are not worked out. Each is lent whole by the year twelve years
later, 1863 to 1867, with its weather as it stands in the file.

The file has four tables, one after the other, from midnight of January 1, 1851, Pacific
standard time. Eight times a day: the share of the sky under cloud in percent, the temperature
in quarters of a degree Celsius above -25, and the snow on the ground in millimetres of water.
Every hour: how hard it rains from 0 to 5, and 8 more for snow and 16 more for fog. The
temperature is given as steps from the entry before.
"""

from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from datetime import date
import csv
import gzip
import json
import re
import subprocess
import sys
import numpy as np
from seattle.paths import PUBLIC, ROOT

CACHE = ROOT/"far-cache"/"weather"
OLYMPIA, ESQUIMALT, SEATTLE, AIRPORT = "USC00456109", "CAN01012700", "USW00024281", "USW00024233"
HOURLY = "727930-24233"  # the airport again
FIRST, LAST = date(1856, 1, 1).toordinal(), date(1893, 12, 31).toordinal()
LENT, LATER = range(1851, 1856), 12  # years before FIRST, and how many years later the lender is
OWN = range(1894, 1904)  # years after LAST, with a diary in Seattle itself
BOOK = range(1948, 1979)  # the years of the airport that are searched
THERMOMETERS = range(1894, 1899)  # when Seattle, Olympia and Esquimalt all read theirs
SEASON = 20  # days before and after
REANALYSIS = "https://downloads.psl.noaa.gov/Datasets/20thC_ReanV3/Dailies/"
FIELDS = {"air": "2mSI/air.2m", "rhum": "2mSI/rhum.2m", "prate": "sfcSI/prate", "tcdc": "miscSI/tcdc.eatm"}
HERE = 47.6, 237.67


def fetch(url, name):
    path = CACHE/name
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".part")
        run = subprocess.run(["curl", "-sSL", "--max-time", "280", "--retry", "2", "-w", "%{http_code}", url, "-o", str(part)],
                             capture_output=True, text=True)
        # The archive has no file for some years of the airport.
        if run.stdout == "404":
            part.write_bytes(b"")
        elif run.returncode or run.stdout != "200":
            raise RuntimeError(f"Download failed for {url}. {run.stdout} {run.stderr}")
        part.rename(path)
    return path


def ordinals(years):
    return date(years[0], 1, 1).toordinal(), date(years[-1], 12, 31).toordinal()


TRACE = 0.1  # what counts as the rain of a day with a trace, in mm. The least that was measured is 0.3


def diary(station, first, last, trace=0.0, what=("PRCP", "TMAX", "TMIN")):
    """Rain in mm, highest and lowest temperature by day. NaN where nothing was written down."""
    path = fetch(f"https://noaa-ghcn-pds.s3.amazonaws.com/csv/by_station/{station}.csv", station + ".csv")
    days = np.full((last - first + 1, len(what)), np.nan)
    with open(path, newline="") as f:
        for row in csv.reader(f):
            if row[2] in what and not row[5]:
                k = date(int(row[1][:4]), int(row[1][4:6]), int(row[1][6:])).toordinal() - first
                if 0 <= k < len(days):
                    days[k, what.index(row[2])] = trace if row[4] == "T" else int(row[3]) / 10
    return days


def reanalysis(years):
    """Temperature in K, humidity and cloud in percent and rain in mm over Seattle by day."""
    def one(job):
        name, y = job
        kept = CACHE/f"20cr.{name}.{y}.npy"
        if not kept.exists():
            import h5py
            whole = fetch(f"{REANALYSIS}{FIELDS[name]}.{y}.nc", f"{name}.{y}.nc")
            with h5py.File(whole) as f:
                lat, lon = f["lat"][:], f["lon"][:]
                i, j = np.flatnonzero(np.abs(lat - HERE[0]) < 1), np.flatnonzero(np.abs(lon - HERE[1]) < 1)
                share = np.outer(1 - np.abs(lat[i] - HERE[0]), 1 - np.abs(lon[j] - HERE[1]))
                np.save(kept, (f[name][:, i[0]:i[-1] + 1, j[0]:j[-1] + 1] * share).sum((1, 2)))
            whole.unlink()
        return np.load(kept)
    # A file of the whole earth takes 40 MB, so only a few lie on the disk at once.
    with ThreadPoolExecutor(4) as pool:
        days = np.column_stack([np.concatenate(list(pool.map(one, [(name, y) for y in years]))) for name in FIELDS])
    days[:, 2] *= 86400
    # Its days are those of Greenwich, and end at four in the afternoon here.
    days[:-1] = days[:-1]*2/3 + days[1:]/3
    return days


def air_over(first, last):
    """The reanalysis from one day to another."""
    years = range(date.fromordinal(first).year, date.fromordinal(last).year + 1)
    return reanalysis(years)[first - ordinals(years)[0]:][:last - first + 1]


def force(code):
    """How hard it rains, 0 to 5, by the number that the observer gave the weather."""
    if 50 <= code <= 59:
        return 1 if code <= 51 else 2
    if 60 <= code <= 79:
        return {0: 3, 1: 3, 2: 4, 3: 4, 4: 5, 5: 5}.get(code % 10, 3)
    if 80 <= code <= 99:
        return 5 if code == 82 else 4 if code in (81, 84, 86, 88, 90) or code > 94 else 3
    return 0


def one_year(path):
    """Of every hour the day, the hour, the cloud, the temperature, the rain and the fog."""
    rows = []
    if not path.stat().st_size:
        return rows
    for line in gzip.open(path, "rt", errors="replace"):
        # The hours are of universal time. A report belongs to the nearest one.
        hour = int(line[23:25]) - 8 + (int(line[25:27]) >= 30)
        day = date(int(line[15:19]), int(line[19:21]), int(line[21:23])).toordinal() + hour // 24
        more = line[105:].split("REM")[0]
        at = more.find("GF1")
        eighths = more[at + 3:at + 5] if at >= 0 else ""
        # Nine means that fog hid the sky.
        cloud = min(8, int(eighths)) / 8 if eighths.isdigit() and int(eighths) <= 9 else np.nan
        warm = int(line[87:92]) / 10 if line[92] not in "2367" and int(line[87:92]) < 900 else np.nan
        rain = max([force(int(c)) for c in re.findall(r"(?:MW|AU)\d(\d\d)", more)], default=0)
        rows.append((day, hour % 24, cloud, warm, rain, float(int(line[78:84]) < 1000)))
    return rows


def airport(years):
    """Cloud in shares, temperature, rain 0 to 5 and fog by day and hour."""
    first, last = ordinals(years)
    with ThreadPoolExecutor(8) as pool:
        paths = list(pool.map(lambda y: fetch(f"https://noaa-isd-pds.s3.amazonaws.com/data/{y}/{HOURLY}-{y}.gz", f"{y}.gz"), years))
    book = np.full((last - first + 1, 24, 4), np.nan)
    with ProcessPoolExecutor() as pool:
        for rows in pool.map(one_year, paths):
            for day, hour, *what in rows:
                if 0 <= day - first < len(book):
                    old = book[day - first, hour]
                    book[day - first, hour] = np.where(np.isfinite(what), what, old)
    whole = np.isfinite(book).sum(1).min(1) >= 20
    for k in np.flatnonzero(whole):
        for j in range(4):
            ok = np.isfinite(book[k, :, j])
            book[k, :, j] = np.interp(np.arange(24), np.flatnonzero(ok), book[k, ok, j])
    book[~whole] = np.nan
    return book


def season(first, n):
    return np.array([date.fromordinal(first + k).timetuple().tm_yday for k in range(n)])


def near(a, b):
    d = np.abs(a - b) % 365
    return np.minimum(d, 365 - d) <= SEASON


def ranks(values, yday):
    """The rank of a value among those of the same season, 0 to 1. So a station by the water
    compares with one inland, and the reanalysis of few barometers with that of many."""
    out = np.full(values.shape, np.nan)
    for d in range(1, 367):
        pool, here = near(yday, d), yday == d
        for j in range(values.shape[1]):
            known = np.sort(values[pool & np.isfinite(values[:, j]), j])
            if len(known):
                out[here, j] = np.where(np.isfinite(values[here, j]), np.searchsorted(known, values[here, j]) / len(known), np.nan)
    return out


def signs(days, world, first):
    """What tells of the weather of a day: the diary, then the reanalysis."""
    yday, rain = season(first, len(world)), np.log1p(days[:, 0])
    pad = np.pad(rain, 1, constant_values=np.nan)
    swing, warm = ranks(np.column_stack([days[:, 1] - days[:, 2], days[:, 1]]), yday).T
    air, damp, wet, cloud = ranks(world, yday).T
    return np.column_stack([rain, 0.15*pad[:-2], 0.15*pad[2:], 2.2*swing, 0.8*warm, 0.8*air, 0.8*damp, 1.6*wet, 0.8*cloud])


def as_painted(hours):
    """Days with gaps in the clouds of the evening, no fog, and ground that had time to dry. See fair() in weather.js."""
    cloud, fog, rain = hours[:, 18:21, 0], hours[:, 18:21, 3], hours[:, 14:21, 2]
    return ((cloud >= 0.1) & (cloud <= 0.7) & (fog == 0)).all(1) & (rain == 0).all(1)


def overcast(hours):
    """Days without a gap in the clouds."""
    return (hours[:, :, 0] == 1).all(1)


# What the day that stands in for a certain one has to be like.
ASKED = {
    date(1856, 1, 25).toordinal(): lambda hours: overcast(hours[:, 18:]),
    date(1856, 1, 26).toordinal(): overcast,
    date(1878, 5, 1).toordinal(): as_painted,
}


def match(marks, yday, book, bookday, usable):
    """The most similar day in the book for each day."""
    out = np.empty(len(marks), int)
    for k, mark in enumerate(marks):
        pool = np.flatnonzero(usable & near(bookday, yday[k]))
        known = np.isfinite(mark)
        out[k] = pool[np.argmin(((book[pool][:, known] - mark[known])**2).sum(1))]
    return out


def match_own(marks, rain, snow, yday, book, bookday, usable, hours):
    """The same by a diary in Seattle itself, which tells for certain whether it rained or snowed."""
    out, wet, warm = np.empty(len(marks), int), hours[:, :, 2] > 0, hours[:, :, 1]
    rained, top, foot = wet.any(1), warm.max(1), warm.min(1)
    # For a day with snow one that was wet in a cold hour, and not only near midnight, where joined()
    # bends the temperature.
    cold = np.where(wet, warm, np.inf)[:, 2:20].min(1) - foot <= 0.2*(top - foot)
    white = (snow > TRACE) & (rain > 0)
    for here, fits in ((rain == 0, ~rained), ((rain == TRACE) & ~white, True), ((rain > TRACE) & ~white, rained), (white, cold)):
        out[here] = match(marks[here], yday[here], book, bookday, usable & fits)
    return out


def library():
    first, last = ordinals(BOOK)
    hours = airport(BOOK)
    # The airport's own diary, from its hours.
    days = np.column_stack([diary(AIRPORT, first, last)[:, 0], hours[:, :, 1].max(1), hours[:, :, 1].min(1)])
    marks = signs(days, reanalysis(BOOK), first)
    return first, hours, marks, season(first, len(hours)), np.isfinite(hours[:, 0, 0]) & np.isfinite(marks).all(1)


def warmth(first, last, train=THERMOMETERS):
    """The highest and lowest temperature in Seattle by day, from whatever is known of it."""
    def known(a, b):
        turn = 2*np.pi*(np.arange(a, b + 1) - FIRST)/365.2425
        year = np.column_stack([np.ones(b - a + 1)] + [f(k*turn) for k in (1, 2) for f in (np.sin, np.cos)])
        world = air_over(a, b)[:, :1] - 280
        olympia, esquimalt = (diary(s, a, b)[:, 1:] for s in (OLYMPIA, ESQUIMALT))
        # The best first. The reanalysis is there on every day.
        return [np.column_stack([year, world, *more]) for more in ([olympia], [esquimalt], [esquimalt[:, 1:]], [])]
    a, b = ordinals(train)
    seen = diary(SEATTLE, a, b)[:, 1:]
    out = np.full((last - first + 1, 2), np.nan)
    for old, new in zip(known(a, b), known(first, last)):
        ok = np.isfinite(old).all(1) & np.isfinite(seen).all(1)
        rule = np.linalg.lstsq(old[ok], seen[ok], rcond=None)[0]
        out = np.where(np.isfinite(out), out, new @ rule)
    return np.maximum(out[:, 0], out[:, 1] + 1), out[:, 1]


def joined(hours, low, high):
    """Two days that follow each other come from different years. Closes the gap at midnight."""
    out, ramp = hours.copy(), np.linspace(0, 0.5, 8)[1:]
    gap = hours[1:, :1] - hours[:-1, -1:]
    out[:-1, -7:] += gap*ramp
    out[1:, :7] -= gap*ramp[::-1]
    return np.clip(out, low, high)


def snowfall(rain, warm, water, noted=None, now=0.0):
    """The hours in which it snows, and what lies on the ground in mm of water, now of it from the
    day before. noted is the snow of each day by a diary: with some it snows at least in the
    coldest hour that is wet, and with none it only rains."""
    limit = np.full(len(rain), 1.5)
    if noted is not None:
        coldest = np.where(rain > 0, warm, np.inf).min(1)
        limit = np.select([noted > TRACE, noted == 0], [np.maximum(limit, coldest), -np.inf], limit)
    snows = (rain > 0) & (warm <= limit[:, None])
    fall = np.array([0, 0.15, 0.4, 0.9, 2.2, 5])[rain]
    whole = fall.sum(1, keepdims=True)
    # As much as the diary has, if there is one.
    fall = np.where(np.isfinite(water)[:, None] & (whole > 0), fall*np.nan_to_num(water)[:, None]/np.maximum(whole, 1e-9), fall)
    lies = np.zeros(rain.size)
    for k, (f, s, t) in enumerate(zip(fall.ravel(), snows.ravel(), warm.ravel())):
        now = now + f if s else max(0.0, now - max(0.0, t)*(0.17 + 0.05*f))
        lies[k] = now
    return snows, lies.reshape(rain.shape)


def past(first, last, book, before=None, own=True):
    """The weather of every hour from one day to another, and what each day rests on. before is the
    temperature and the snow of the hour before the first. Without own the diary of Seattle is left out."""
    _, hours, marks, bookday, usable = book
    n, world = last - first + 1, air_over(first, last)
    olympia, esquimalt = diary(OLYMPIA, first, last), diary(ESQUIMALT, first, last)
    seattle = diary(SEATTLE, first, last, TRACE) if own else np.full((n, 3), np.nan)
    snow = diary(SEATTLE, first, last, TRACE, ("SNOW",))[:, 0] if own else None
    source = np.select([np.isfinite(d[:, 0]) for d in (seattle, olympia, esquimalt)], [3, 1, 2], 0)
    yday, pick = season(first, n), np.zeros(n, int)
    for code, days in ((1, olympia), (2, esquimalt), (0, np.full((n, 3), np.nan))):
        here = source == code
        if here.any():
            told = signs(days, world, first)
            pick[here] = match(told[here], yday[here], marks, bookday, usable)
            for k, fits in ((day - first, fits) for day, fits in ASKED.items() if first <= day <= last):
                if here[k]:
                    pick[k] = match(told[k:k + 1], yday[k:k + 1], marks, bookday, usable & fits(hours))[0]
    here = source == 3
    if here.any():
        pick[here] = match_own(signs(seattle, world, first)[here], seattle[here, 0], snow[here], yday[here], marks, bookday, usable, hours)
    cloud, warm, rain, fog = np.moveaxis(hours[pick], 2, 0)
    high, low = np.where(np.isfinite(seattle[:, 1:]).all(1), seattle[:, 1:].T, warmth(first, last))
    top, foot = warm.max(1, keepdims=True), warm.min(1, keepdims=True)
    warm = joined(low[:, None] + (warm - foot)/np.maximum(top - foot, 0.5)*(high - low)[:, None], -25, 38)
    if before:
        warm[0, :7] += (before[0] - warm[0, 0])*np.linspace(1, 0, 8)[:7]
    rain = np.rint(rain).astype(int)
    water = np.select([source == 3, np.isfinite(olympia[:, 0])], [seattle[:, 0], olympia[:, 0]], esquimalt[:, 0])
    snows, lies = snowfall(rain, warm, water, snow, before[1] if before else 0.0)
    return dict(cloud=cloud, warm=warm, rain=rain, fog=fog > 0.5, snows=snows, lies=lies, source=source)


def check():
    book = library()
    start, hours, marks, bookday, usable = book
    a, b = date(1950, 1, 1).toordinal(), date(1955, 6, 30).toordinal()
    span = slice(a - start, b - start + 1)
    seen, others = hours[span], usable.copy()
    others[span] = False
    # By then the observer read the instruments in the morning, and an entry tells of the day before.
    days, world, yday = diary(OLYMPIA, a + 1, b + 1), air_over(a, b), season(a, b - a + 1)
    nothing = np.full(days.shape, np.nan)
    # The airport's own diary tells how good one in the town is.
    own = np.column_stack([diary(AIRPORT, a, b, TRACE)[:, 0], seen[:, :, 1].max(1), seen[:, :, 1].min(1)])
    rand = np.random.default_rng(1878)
    ways = {"by the diary and the reanalysis": match(signs(days, world, a), yday, marks, bookday, others),
            "by the diary alone": match(signs(days, np.full(world.shape, np.nan), a), yday, marks, bookday, others),
            "by the reanalysis alone": match(signs(nothing, world, a), yday, marks, bookday, others),
            "by a diary in Seattle and the reanalysis": match_own(signs(own, world, a), own[:, 0], nothing[:, 0], yday, marks, bookday, others, hours),
            "any day of the season": np.array([rand.choice(np.flatnonzero(others & near(bookday, d))) for d in yday])}
    ok = np.isfinite(seen[:, 0, 0]) & np.isfinite(days).all(1) & np.isfinite(own).all(1)
    kind = lambda v: np.digitize(v, (.35, .8))
    print(f"{ok.sum()} days of 1950 to 1955, against the airport by day")
    for name, pick in ways.items():
        got, real = hours[pick[ok], 8:18], seen[ok, 8:18]
        (c, w), (d, x) = (v[:, :, [0, 2]].mean(1).T for v in (got, real))
        print(f"  {name}: clear, mixed or overcast as seen on {(kind(c) == kind(d)).mean():.0%} of the days, "
              f"clear and overcast confused on {(np.abs(kind(c) - kind(d)) == 2).mean():.0%}, "
              f"wet or dry as seen on {((w > 0) == (x > 0)).mean():.0%}")
    # The years when Seattle had an observer and Olympia kept its old hours.
    a, b = ordinals(range(1897, 1899))
    seen = diary(SEATTLE, a, b)
    high, low = warmth(a, b, range(1894, 1897))
    print("1897 and 1898, against the thermometers in Seattle, by the rule of the three years before")
    print(f"  highest off by {np.nanmean(np.abs(high - seen[:, 1])):.1f} degrees C, lowest by {np.nanmean(np.abs(low - seen[:, 2])):.1f}")
    got = past(a, b, book, own=False)
    wet, real = got["rain"].max(1) >= 3, seen[:, 0] >= 0.5
    print(f"  wet or dry as noted on {(wet == real)[np.isfinite(seen[:, 0])].mean():.0%} of the days")
    # Before any diary only the reanalysis is left. The first diaries tell how good it was by then.
    for name, station, years in (("Esquimalt", ESQUIMALT, range(1872, 1877)), ("Olympia", OLYMPIA, range(1878, 1883))):
        a, b = ordinals(years)
        days, world = diary(station, a, b), reanalysis(years)
        ok = np.isfinite(days[:, 0])
        real, rain = days[ok, 0] >= 1, world[ok, 2]
        wet = rain > np.quantile(rain, 1 - real.mean())
        print(f"  the reanalysis of {years[0]} to {years[-1]} has rain or none as {name} noted on {(wet == real).mean():.0%} of the days, by chance {real.mean()**2 + (1 - real.mean())**2:.0%}")


def lent(tables):
    """The tables with the years before FIRST, which later ones lend. The leap years agree."""
    a, b = (date(y + LATER, m, d).toordinal() - FIRST for y, m, d in ((LENT[0], 1, 1), (LENT[-1], 12, 31)))
    out = []
    for k, table in enumerate(tables):
        rows = table.reshape(LAST - FIRST + 1, -1)
        if k == 1:
            rows = np.cumsum(table, dtype=np.uint8).reshape(rows.shape)
        rows = np.concatenate([rows[a:b + 1], rows]).ravel()
        out.append(np.diff(rows, prepend=np.uint8(0)) if k == 1 else rows)
    return out


def written(got):
    """The four tables of the file."""
    three = lambda v: v.reshape(-1, 3).mean(1)
    def steps(v):
        v = np.rint(v).astype(int)
        return np.diff(v, prepend=0).astype(np.uint8)
    return [np.rint(100*three(got["cloud"])).astype(np.uint8), steps(4*(three(got["warm"]) + 25)),
            np.rint(np.minimum(255, three(got["lies"]))).astype(np.uint8),
            (got["rain"] + 8*got["snows"] + 16*got["fog"]).astype(np.uint8).ravel()]


def later(tables, book):
    """The tables with the years after LAST, which have a diary in Seattle."""
    level = np.cumsum(tables[1], dtype=np.uint8)[-1]
    got = past(LAST + 1, ordinals(OWN)[1], book, before=(level/4 - 25, float(tables[2][-1])))
    more = written(got)
    more[1][0] = (int(more[1][0]) - int(level)) % 256  # the steps go on
    print(f"{(got['source'] == 3).sum()} of the {len(got['source'])} days after {date.fromordinal(LAST)} by the diary of Seattle")
    return [np.concatenate([a, b]) for a, b in zip(tables, more)]


def write(tables):
    data = gzip.compress(b"".join(t.tobytes() for t in tables), 9, mtime=0)
    (PUBLIC/"distance"/"weather.gz").write_bytes(data)
    print(f"{len(tables[3])//24} days in {len(data)//1024} KB, by table {[len(gzip.compress(t.tobytes(), 9))//1024 for t in tables]}")


def redo_later():
    raw = np.frombuffer(gzip.decompress((PUBLIC/"distance"/"weather.gz").read_bytes()), np.uint8)
    n, there = LAST - date(LENT[0], 1, 1).toordinal() + 1, len(raw)//48
    write(later([t.reshape(there, -1)[:n].ravel() for t in np.split(raw, [8*there, 16*there, 24*there])], library()))


# What is kept of the diaries, by the names of the archive. WT is weather that was seen: fog, smoke or haze, rain, snow.
WRITTEN = "TMAX", "TMIN", "TOBS", "PRCP", "SNOW", "SNWD", "WT01", "WT08", "WT16", "WT18"


def diaries():
    """The entries of the three observers for the panel of the weather. A day that nobody wrote down
    is null, and so is an element that is missing. The numbers are those of the archive: tenths of a
    degree Celsius and of a millimetre, and whole millimetres of snow. An entry with a mark of the
    archive is a list of the number, the mark of the measurement and that of a check it failed."""
    begin, end = date(LENT[0], 1, 1).toordinal(), date(OWN[-1], 12, 31).toordinal()
    out = {}
    for name, station in (("Seattle", SEATTLE), ("Olympia", OLYMPIA), ("Esquimalt", ESQUIMALT)):
        path = fetch(f"https://noaa-ghcn-pds.s3.amazonaws.com/csv/by_station/{station}.csv", station + ".csv")
        seen = {}
        with open(path, newline="") as f:
            for _, day, what, value, measured, failed, *_ in csv.reader(f):
                if what in WRITTEN:
                    k = date(int(day[:4]), int(day[4:6]), int(day[6:])).toordinal() - begin
                    if 0 <= k <= end - begin:
                        entry = [int(value), measured, failed] if measured or failed else int(value)
                        seen.setdefault(what, {})[k] = entry
        first, last = min(min(v) for v in seen.values()), max(max(v) for v in seen.values())
        out[name] = {"id": station, "from": first, **{w: [seen[w].get(k) for k in range(first, last + 1)] for w in WRITTEN if w in seen}}
    data = gzip.compress(json.dumps(out, separators=(",", ":")).encode(), 9, mtime=0)
    (PUBLIC/"distance"/"diaries.gz").write_bytes(data)
    print(f"Diaries in {len(data)//1024} KB: " + ", ".join(f"{n} {date.fromordinal(begin + s['from'])} on, {sum(v is not None for v in s['TMIN'])} days" for n, s in out.items()))


def bake():
    book = library()
    got = past(FIRST, LAST, book)
    write(later(lent(written(got)), book))
    source = got["source"]
    print(f"Of the {len(source)} days before, {(source == 1).sum()} by the diary of Olympia, "
          f"{(source == 2).sum()} by that of Esquimalt, {(source == 0).sum()} by the reanalysis alone. {100*got['cloud'][:, 8:18].mean():.0f} % of the sky under cloud by day, "
          f"rain in {(got['rain'] >= 3).mean():.0%} of the hours, {got['warm'].mean():.1f} degrees C")


if __name__ == "__main__":
    if "check" in sys.argv[1:]:
        check()
    elif "later" in sys.argv[1:]:
        redo_later()
    elif "diaries" in sys.argv[1:]:
        diaries()
    else:
        bake()
        diaries()
