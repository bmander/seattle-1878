"""The cloud over Seattle on every day of the slider, for the tracks of the sun.
Run from the project directory. Sources in public/distance/credits.txt.

    python3 -m seattle.tools.weather        writes public/distance/weather.gz
    python3 -m seattle.tools.weather check  tries the method on 1950 to 1955

Nobody has the hours of sunshine of these years. But the observer at Olympia wrote down
the rain and the highest and lowest temperature of each day from July 1877 on, and the one
at Esquimalt across the strait did so from 1872. For each of their days this looks for the
day most like it at the same time of the year since 1948: as much rain on it, the day before
and the day after, and as wide a step from the cool of the night to the heat of the day,
which is what a clear sky brings. The sky of that day, seen every hour from the airport of
Seattle, stands in for the lost one. Before 1872 there is no diary, and whole years are
borrowed as they come.

The file has the share of the sky under cloud in percent, eight times a day from midnight of
January 1, 1856, Pacific standard time. 1856 to 1858 have the borrowed skies of 1868 to 1870, but for the day of the battle.
"""

from concurrent.futures import ThreadPoolExecutor
from datetime import date
import csv
import gzip
import subprocess
import sys
import numpy as np
from seattle.paths import PUBLIC, ROOT

CACHE = ROOT/"far-cache"/"weather"
OLYMPIA, ESQUIMALT, AIRPORT = "USC00456109", "CAN01012700", "USW00024227"
FIRST, LAST = date(1856, 1, 1).toordinal(), date(1893, 12, 31).toordinal()
YEARS = range(1948, 1996)  # later the airport reported no cloud above 12,000 feet
SEASON = 20  # days before and after


def fetch(url, name):
    path = CACHE/name
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".part")
        run = subprocess.run(["curl", "-sSL", "--max-time", "90", "--retry", "2", "-w", "%{http_code}", url, "-o", str(part)],
                             capture_output=True, text=True)
        # The archive has no file for some years of the airport.
        if run.stdout == "404":
            part.write_bytes(b"")
        elif run.returncode or run.stdout != "200":
            raise RuntimeError(f"Download failed for {url}. {run.stdout} {run.stderr}")
        part.rename(path)
    return path


def diary(station, first, last):
    """Rain in mm, highest and lowest temperature by day. NaN where nothing was written down."""
    path = fetch(f"https://noaa-ghcn-pds.s3.amazonaws.com/csv/by_station/{station}.csv", station + ".csv")
    days = np.full((last - first + 1, 3), np.nan)
    with open(path, newline="") as f:
        for row in csv.reader(f):
            if row[2] in ("PRCP", "TMAX", "TMIN") and not row[5]:
                k = date(int(row[1][:4]), int(row[1][4:6]), int(row[1][6:])).toordinal() - first
                if 0 <= k < len(days):
                    days[k, ("PRCP", "TMAX", "TMIN").index(row[2])] = int(row[3]) / 10
    return days


def airport(years):
    """The sky over the airport by day and hour, in shares."""
    def one(y):
        return fetch(f"https://noaa-isd-pds.s3.amazonaws.com/data/{y}/727930-24233-{y}.gz", f"{y}.gz")
    first, last = date(years[0], 1, 1).toordinal(), date(years[-1], 12, 31).toordinal()
    sky = np.full((last - first + 1, 24), np.nan)
    with ThreadPoolExecutor(8) as pool:
        for path in pool.map(one, years):
            if not path.stat().st_size:
                continue
            for line in gzip.open(path, "rt", errors="replace"):
                at = line.find("GF1", 105)
                eighths = line[at + 3:at + 5] if at > 0 else ""
                if not eighths.isdigit() or int(eighths) > 9:
                    continue
                # Nine means that fog hid the sky. The hours are of universal time.
                hour = int(line[23:25]) - 8
                k = date(int(line[15:19]), int(line[19:21]), int(line[21:23])).toordinal() - first - (hour < 0)
                if 0 <= k < len(sky):
                    sky[k, hour % 24] = min(8, int(eighths)) / 8
    whole = np.isfinite(sky).sum(1) >= 20
    for k in np.flatnonzero(whole):
        ok = np.isfinite(sky[k])
        sky[k] = np.interp(np.arange(24), np.flatnonzero(ok), sky[k, ok])
    sky[~whole] = np.nan
    return first, sky


def season(first, n):
    return np.array([date.fromordinal(first + k).timetuple().tm_yday for k in range(n)])


def near(a, b):
    d = np.abs(a - b) % 365
    return np.minimum(d, 365 - d) <= SEASON


def signs(days, first):
    """What tells of the sky. The temperatures count by their rank among the days of the same
    station and season, so that a station by the water compares with one inland."""
    yday, rain = season(first, len(days)), np.log1p(days[:, 0])
    swing, warm = days[:, 1] - days[:, 2], days[:, 1]
    ranks = np.full((len(days), 2), np.nan)
    for d in range(1, 367):
        pool = near(yday, d)
        for j, v in enumerate((swing, warm)):
            known = np.sort(v[pool & np.isfinite(v)])
            here = (yday == d) & np.isfinite(v)
            if len(known):
                ranks[here, j] = np.searchsorted(known, v[here]) / len(known)
    pad = np.pad(rain, 1, constant_values=np.nan)
    return np.column_stack([rain, 0.15*pad[:-2], 0.15*pad[2:], 2.2*ranks[:, 0], 0.8*ranks[:, 1]])


def match(marks, yday, book, bookday, usable):
    """The most similar day in the book for each day, or -1."""
    out = np.full(len(marks), -1)
    for k, mark in enumerate(marks):
        if not np.isfinite(mark[0]):
            continue
        pool = np.flatnonzero(usable & near(bookday, yday[k]))
        known = np.isfinite(mark)
        out[k] = pool[np.argmin(((book[pool][:, known] - mark[known])**2).sum(1))]
    return out


def library():
    first, sky = airport(YEARS)
    days = diary(AIRPORT, first, first + len(sky) - 1)
    marks = signs(days, first)
    return first, sky, marks, season(first, len(sky)), np.isfinite(sky[:, 0]) & np.isfinite(marks).all(1)


def check():
    first, sky, book, bookday, usable = library()
    a, b = date(1950, 1, 1).toordinal(), date(1955, 6, 30).toordinal()
    span = slice(a - first, b - first + 1)
    seen, usable = sky[span], usable.copy()
    usable[span] = False
    # By then the observer read the instruments in the morning, and an entry tells of the day before.
    marks, yday = signs(diary(OLYMPIA, a + 1, b + 1), a), season(a, b - a + 1)
    found = match(marks, yday, book, bookday, usable)
    rand = np.random.default_rng(1878)
    chance = np.array([rand.choice(np.flatnonzero(usable & near(bookday, d))) for d in yday])
    ok = (found >= 0) & np.isfinite(seen[:, 0])
    real = seen[ok, 8:18].mean(1)
    kind = lambda v: np.digitize(v, (.35, .8))
    print(f"{ok.sum()} days of 1950 to 1955, the old station at Olympia against the sky over Seattle by day")
    for name, pick in (("matched by the diary", found), ("any day of the season", chance)):
        got = sky[pick[ok], 8:18].mean(1)
        print(f"  {name}: correlation {np.corrcoef(got, real)[0, 1]:.2f}, off by {np.abs(got - real).mean():.2f} of the sky on average, "
              f"clear, mixed or overcast as seen on {(kind(got) == kind(real)).mean():.0%} of the days, "
              f"overcast taken for clear or clear for overcast on {(np.abs(kind(got) - kind(real)) == 2).mean():.0%}, "
              f"mean cover {got.mean():.2f} for {real.mean():.2f}")


def bake():
    first, sky, book, bookday, usable = library()
    n = LAST - FIRST + 1
    yday, pick, source = season(FIRST, n), np.full(n, -1), np.zeros(n, int)
    for code, station, a, b in ((1, OLYMPIA, date(1877, 7, 1).toordinal(), LAST),
                                (2, ESQUIMALT, date(1872, 1, 1).toordinal(), date(1879, 7, 31).toordinal())):
        found = match(signs(diary(station, a, b), a), season(a, b - a + 1), book, bookday, usable)
        here = slice(a - FIRST, b - FIRST + 1)
        free = (pick[here] < 0) & (found >= 0)
        pick[here] = np.where(free, found, pick[here])
        source[here] = np.where(free, code, source[here])
    # Without a diary: the years from 1949 on, one after the other.
    whole = [y for y in YEARS if np.isfinite(sky[date(y, 1, 1).toordinal() - first:date(y, 12, 31).toordinal() - first + 1, 0]).mean() > .98]
    seen = np.flatnonzero(np.isfinite(sky[:, 0]))
    for k in np.flatnonzero(pick < 0):
        y = date.fromordinal(FIRST + k).year - 1859
        y += 12 if y < 0 else 0
        want = date(whole[y % len(whole)], 1, 1).toordinal() - first + yday[k] - 1
        pick[k] = seen[np.abs(seen - want).argmin()]
    cover = np.rint(100*sky[pick].reshape(n, 8, 3).mean(2)).astype(np.uint8)
    # Phelps: the night of January 25, 1856, set in heavily overcast and misty, and the battle of
    # the next day was fought beneath an overcast and lowering sky.
    cover[date(1856, 1, 25).toordinal() - FIRST, 6:] = cover[date(1856, 1, 26).toordinal() - FIRST] = 100
    data = gzip.compress(cover.tobytes(), 9, mtime=0)
    (PUBLIC/"distance"/"weather.gz").write_bytes(data)
    print(f"{n} days in {len(data)//1024} KB. {(source == 1).sum()} by the diary of Olympia, {(source == 2).sum()} by that of Esquimalt, "
          f"{(source == 0).sum()} borrowed. {cover[:, 3:6].mean():.0f} % of the sky under cloud by day")


if __name__ == "__main__":
    check() if "check" in sys.argv[1:] else bake()
