"""The face of the moon. Run from the project directory. Source in public/distance/credits.txt.

    python3 -m seattle.tools.moon     writes public/distance/moon.jpg and moon-close.jpg

The picture has two squares side by side, both of the near side as one looks at it with north up.
The left one shows how pale the ground is. The right one shows how much the ground rises to the
east: grey is level, and white and black are a slope of SLOPES up and down. That is all that
src/moon.js needs to raise the craters where the sun is low, since it always stands over the
equator of the moon to within 1.5 degrees.

The second file is the same picture CLOSE times as large, for whoever looks through the telescope
in the tower of the Stetson and Post Block. The page fetches it only there.
"""

import subprocess

import cv2
import numpy as np

from seattle.paths import PUBLIC, ROOT

CACHE = ROOT/"far-cache"/"moon"
KIT = "https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/"
# The colour of the ground, and its height in half metres, both by longitude and latitude.
GROUND, HEIGHT = "lroc_color_2k.jpg", "ldem_4_uint.tif"
CLOSE_GROUND, CLOSE_HEIGHT = "lroc_color_poles_4k.tif", "ldem_16_uint.tif"
SIZE, DISC = 256, 124  # A square and the radius of the moon in it, in pixels. As in moon.js.
CLOSE = 4              # So many times as large is the picture for the telescope. As in moon.js.
FINE = 4               # So many points a side make one pixel.
SLOPES = .35           # As in moon.js.
RADIUS = 1737400


def fetch(name):
    path = CACHE/name
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix(".part")
        subprocess.run(["curl", "-fsSL", "--max-time", "120", "--retry", "2", KIT + name, "-o", str(part)], check=True)
        part.rename(path)
    return cv2.imread(str(path), cv2.IMREAD_UNCHANGED)


def near_side(chart, size, disc):
    """A chart by longitude and latitude, with 0 east in its middle, as a disc seen from afar."""
    n = size*FINE
    x, y = np.meshgrid(*[(np.arange(n) + .5 - n/2)/(disc*FINE)]*2)
    # What lies beyond the rim takes the colour of the rim, so that none of it shows a seam.
    k = np.maximum(1, np.hypot(x, y)/.998)
    x, y = x/k, -y/k
    lat, lng = np.arcsin(y), np.arctan2(x, np.sqrt(np.maximum(0, 1 - x*x - y*y)))
    high, wide = chart.shape
    u, v = (lng/(2*np.pi) + .5)*wide - .5, (.5 - lat/np.pi)*high - .5
    face = cv2.remap(chart, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR)
    return cv2.resize(face, (size, size), interpolation=cv2.INTER_AREA)


def slopes(metres):
    """How much the ground rises to the east, for each metre."""
    high, wide = metres.shape
    lat = (.5 - (np.arange(high) + .5)/high)*np.pi
    step = 2*np.pi*RADIUS*np.maximum(np.cos(lat), .05)/wide
    return (np.roll(metres, -1, 1) - np.roll(metres, 1, 1))/(2*step[:, None])


def bake(name, ground, height, times=1, quality=90):
    size, disc = SIZE*times, DISC*times
    ground, height = fetch(ground), fetch(height)
    pale = near_side(cv2.cvtColor(ground, cv2.COLOR_BGR2GRAY).astype(np.float32), size, disc)
    y, x = np.mgrid[:size, :size] + .5 - size/2
    on = np.hypot(x, y) < disc*.97
    # The seas are dark and the young craters with their rays shine.
    dark, light = np.percentile(pale[on], [2, 98])
    pale = np.clip(.36 + .6*(pale - dark)/(light - dark), .2, 1)
    rise = near_side(slopes(height.astype(np.float32)/2), size, disc)
    both = np.hstack([pale*255, np.clip(rise/SLOPES, -1, 1)*127 + 128])
    path = PUBLIC/"distance"/name
    cv2.imwrite(str(path), np.round(both).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, quality, cv2.IMWRITE_JPEG_OPTIMIZE, 1])
    print(f"{name} in {path.stat().st_size/1024:.0f} KB, slopes to {np.abs(rise[on]).max():.2f}, {np.mean(np.abs(rise[on]) > SLOPES):.2%} of them cut")


if __name__ == "__main__":
    bake("moon.jpg", GROUND, HEIGHT)
    bake("moon-close.jpg", CLOSE_GROUND, CLOSE_HEIGHT, CLOSE, 86)
