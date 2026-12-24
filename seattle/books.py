"""The scanned books on the shelf of the telephone exchange, page by page.

    python3 -m seattle.books            write public/books, 3 min; the scans go to far-cache/books, 53 MB
    python3 -m seattle.books victoria   one book alone

Needs curl and pdftoppm. The scans come from the Internet Archive. Nothing on a page is changed:
no speck is taken away, and Google's mark stays where Google put it. The notice that Google binds
in front of a book is left out, since it is no page of it. The rules of Victoria were photographed
for a microfiche, with the edge of the next page and the black of the table in the picture. Those
are cut off, and so are the test cards before and after the book.

A page of print is black and white in the scan. Four greys hold it at the size we keep. A page with
a photograph keeps its tones, a little smaller. src/exchange/scans.js tells which picture is which page.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

import numpy as np
from PIL import Image

from seattle.paths import PUBLIC, ROOT

CACHE = ROOT/'far-cache/books'
OUT = PUBLIC/'books'
# item at the Internet Archive, its file, the pages that are kept, and dots per inch
BOOKS = {
    'lockwood': ('practicalinform00lockgoog', '.pdf', 2, 203, 240),
    'victoria': ('cihm_16351', '_jp2.zip', 5, 36, 0),
    'poole': ('practicalteleph03poolgoog', '.pdf', 2, 317, 240),
    'meetings': ('meetingnational00assogoog', '.pdf', 2, 891, 200),
}
# The first picture of a book is number 0 and lies on the right. No cover of the meetings was scanned.
FIRST = {'meetings': 1}


def fetch(item, end):
    path = CACHE/(item + end)
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix('.part')
        subprocess.run(['curl', '-fL', '--retry', '4', '-C', '-', '-o', part, f'https://archive.org/download/{item}/{item}{end}'], check=True)
        part.rename(path)
    return path


def toned(pdf):
    """The pages with a picture in tones, as against black on white."""
    rows = subprocess.run(['pdfimages', '-list', pdf], check=True, capture_output=True, text=True).stdout.splitlines()[2:]
    return {int(r.split()[0]) for r in rows if r.split()[8] in ('jpx', 'jpeg')}


def trimmed(im, k, n):
    """A frame of the microfilm without the black round the page and the edge of its neighbour."""
    a = np.asarray(im).astype(float)
    h, w = a.shape
    light = np.array([(a[h//6:-h//6, x] > 90).mean() for x in range(w)]) > 0.4
    rows = np.array([(a[y, w//4:-w//4] > 90).mean() for y in range(h)]) > 0.4
    if k in (0, n - 1):  # the covers are dark, and stand alone
        light, rows = (a[h//6:-h//6] > 34).mean(0) > 0.5, (a[:, w//4:-w//4] > 34).mean(1) > 0.5
    x0, x1 = np.flatnonzero(light)[[0, -1]]
    y0, y1 = np.flatnonzero(rows)[[0, -1]]
    if 0 < k < n - 1:
        # The fold is the darkest line between the two pages.
        mean = a[y0 + 200:y1 - 200].mean(0)
        if k % 2:
            x1 = w - 480 + int(mean[w - 480:w - 130].argmin())
        else:
            x0 = 130 + int(mean[130:480].argmin())
    return im.crop((int(x0), int(y0), int(x1) + 1, int(y1) + 1))


def keep(im, path, tones):
    if tones:
        im.thumbnail((1400, 1340 if tones == 'page' else 1800), Image.LANCZOS)
        im.save(path, 'WEBP', quality=50, method=6)
    else:
        im.convert('L').point(lambda v: round(v/85)*85).save(path, 'WEBP', lossless=True, quality=90, method=5)


def bake(name):
    item, end, first, last, dpi = BOOKS[name]
    source, folder, n = fetch(item, end), OUT/name, last - first + 1
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir(parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        if end == '.pdf':
            tones = toned(source)
            step = 12

            def some(a):
                b = min(last, a + step - 1)
                subprocess.run(['pdftoppm', '-r', str(dpi), '-f', str(a), '-l', str(b), source, f'{tmp}/{a:04}'], check=True, capture_output=True)
                for f in sorted(Path(tmp).glob(f'{a:04}-*.ppm')):
                    page = int(re.search(r'-(\d+)\.ppm$', f.name)[1])
                    keep(Image.open(f), folder/f'{page - first + FIRST.get(name, 0):03}.webp', 'page' if page in tones else None)
                    f.unlink()
            jobs = range(first, last + 1, step)
        else:
            film = zipfile.ZipFile(source)
            names = sorted(m for m in film.namelist() if m.endswith('.jp2'))[first - 1:last]
            for m in names:
                (Path(tmp)/Path(m).name).write_bytes(film.read(m))

            def some(k):
                im = trimmed(Image.open(Path(tmp)/Path(names[k]).name).convert('L'), k, n)
                keep(im, folder/f'{k:03}.webp', 'film')
            jobs = range(n)
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(some, jobs))
    files = sorted(folder.glob('*.webp'))
    shapes = np.array([Image.open(f).size for f in files])
    print(f'{name}: {len(files)} pages, {sum(f.stat().st_size for f in files)/1e6:.1f} MB, '
          f'width to height {np.median(shapes[:, 0]/shapes[:, 1]):.3f}')


if __name__ == '__main__':
    for name in sys.argv[1:] or BOOKS:
        bake(name)
