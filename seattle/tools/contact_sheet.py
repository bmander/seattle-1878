"""The pictures of the contact sheet and the timelines, public/survey/sheet/.

    python3 -m seattle.tools.contact_sheet          make those that are missing
    python3 -m seattle.tools.contact_sheet A BC     make these again, after a new scan

Run it after a photograph has been added. They fit into 960 x 400 pixels, twice the size in
which src/photographs/ shows them. building.js there knows that size.
"""
import json, sys
from seattle.paths import DATA, PUBLIC

SIZE = 960, 400


def main():
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    out, again = PUBLIC/'survey/sheet', set(sys.argv[1:])
    out.mkdir(exist_ok=True)
    photos = [q for f in (PUBLIC/'survey/controls.json', DATA/'later/photographs.json') for q in json.loads(f.read_text())['photos']]
    for q in photos:
        file = out/(q['letter']+'.webp')
        if file.exists() and q['letter'] not in again:
            continue
        with Image.open(PUBLIC/f"survey/{q['j']}.jpg") as im:
            im = im.convert('RGB')
            im.thumbnail(SIZE, Image.LANCZOS)
            im.save(file, quality=72, method=6)
        print(file.name, im.size)
    print(len(photos), 'photographs,', round(sum(f.stat().st_size for f in out.glob('*.webp'))/1e6, 1), 'MB')


if __name__ == '__main__':
    main()
