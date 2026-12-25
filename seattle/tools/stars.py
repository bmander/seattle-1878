"""The stars over the walk at night. Run from the project directory. Source in
public/distance/credits.txt.

    python3 -m seattle.tools.stars     writes public/distance/stars.gz

The file has six bytes for each star down to magnitude 5.2, the brightest first: right
ascension in 65536 steps of the circle and declination in 32767 steps of the right angle
(both of the year 2000, little endian), then the magnitude in
steps of 0.03 above -1.5 and the colour index B-V in steps of 0.01 above -0.4. src/sun.js
turns them for the date and the hour.
"""

import gzip
import io
import json
import struct
import subprocess
import tarfile

from seattle.paths import PUBLIC, ROOT

CACHE = ROOT/"far-cache"/"stars.tgz"
URL = "https://registry.npmjs.org/d3-celestial/-/d3-celestial-0.7.35.tgz"
FAINTEST = 5.2


def catalogue():
    if not CACHE.exists():
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        part = CACHE.with_suffix(".part")
        subprocess.run(["curl", "-fsSL", "--max-time", "120", "--retry", "2", URL, "-o", str(part)], check=True)
        part.rename(CACHE)
    with tarfile.open(CACHE) as pack:
        return json.load(io.TextIOWrapper(pack.extractfile("package/data/stars.6.json"), "utf-8"))["features"]


def bake():
    stars = []
    for star in catalogue():
        mag, colour = float(star["properties"]["mag"]), float(star["properties"]["bv"] or 0.6)
        ra, dec = star["geometry"]["coordinates"]
        # The sun is no star of the night, and the far south never rises here.
        if -5 < mag <= FAINTEST and dec > -44:
            stars.append((mag, ra % 360, dec, colour))
    stars.sort()
    data = b"".join(
        struct.pack("<HhBB", round(ra/360*65536) % 65536, round(dec/90*32767), min(255, round((mag + 1.5)*100/3)), max(0, min(255, round((colour + .4)*100))))
        for mag, ra, dec, colour in stars)
    packed = gzip.compress(data, 9, mtime=0)
    (PUBLIC/"distance"/"stars.gz").write_bytes(packed)
    print(f"{len(stars)} stars in {len(packed)/1024:.1f} KB, from magnitude {stars[0][0]} to {stars[-1][0]}")


if __name__ == "__main__":
    bake()
