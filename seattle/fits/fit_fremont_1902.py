"""The houses, the churches and the fire station of Fremont in photograph FH of 1902.

    python3 -m seattle.fits.fit_fremont_1902          where each is seen in FH, against its place
    python3 -m seattle.fits.fit_fremont_1902 write    the records FR0001 to FR0044

The places and sizes are read off the real estate atlas of Baist, 1908. A footprint of 1908 is taken
over only where FH shows a building. FR0025, FR0027 and FR0042 differ
from the atlas and are set by where FH shows them. FH sees most of these as a pale front of some ten pixels, so storeys,
roofs and colours are partly guesses. Run it again after seattle.fits.fit_fremont, which sets three
of the older houses in ENDS back. Seven houses and the heights of both landmarks come from photograph IE
of 1903: run seattle.fits.fit_fremont_1903_houses write after this one, which puts the seven back."""
import json
import sys

import numpy as np

from seattle import later
from seattle.fits.fit_fremont import relief
from seattle.paths import DATA

CURTIS = 'https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1400'
ATLAS = 'Baist, Real estate atlas of Seattle, 1908'
E, W, NE, SW = 58.8, 238.8, 135.4, 315.4  # which way a front looks, as `turn`
# place, size across and along the front, turn, storeys, roof, paint, left and right pixel in FH, and
# the draft of Koch that it takes the place of.
HOUSES = '''
FR0005 1941.5 5003.5 12 12.5 W 2 hip cream 392 402 NS0833
FR0006 1930 4982.5 9 13 W 1.5 gable white 396 405 -
FR0007 1873.5 4914 6.5 13 W 1.5 gable white 408 417 NS0837
FR0008 1884.5 4927 7.5 11 W 1.5 gable grey 407 415 -
FR0009 1894.5 4934.5 6 11 W 1.5 gable cream 408 416 -
FR0010 1903.5 4944 7 11 W 1.5 gable white 406 414 NS0836
FR0011 1980 4958 10 13 E 2 hip white 427 437 -
FR0012 1957 4924.5 6.5 12.5 E 1.5 gable cream 438 446 -
FR0013 1948 4908 6 12.5 E 1.5 gable white 441 449 -
FR0014 1941.5 4903 6 12.5 E 1.5 gable grey 443 451 -
FR0015 1786 4843 9 10.5 E 1.5 gable cream 409 418 -
FR0016 1772.5 4830.5 7.5 12 E 1.5 gable white 412 421 -
FR0017 1763.5 4813.5 7 9 E 1.5 gable grey 417 425 -
FR0018 1857.5 4877.5 11 15 W 1.5 hip grey 418 431 NS0841
FR0019 1842 4850 7 14.5 W 1.5 gable white 424 435 NS0842
FR0020 1904.5 4849 13 15.5 E 2 hip cream 452 463 -
FR0021 1741 4957 9 12 E 1.5 gable cream 326 335 -
FR0022 1646 4729 6.5 14 E 1.5 gable white 410 421 -
FR0023 1645 4695 9.5 11 NE 2 gable white 433 440 -
FR0024 1679 4798 6.5 13 E 1.5 gable white 388 395 -
FR0025 1686.5 4783 8.5 6.5 SW 2 gable white 397 405 -
FR0026 1603.5 4671 9.5 10.5 NE 2 gable cream 434 443 -
FR0027 1471 4597 7 12 SW 2 gable white 407 415 -
FR0028 1711 4744 8 9.5 E 1.5 gable grey 437 445 -
FR0029 1739 4714 7 14.5 W 1.5 gable white 474 483 -
FR0030 1731.5 4706 8 9.5 W 1.5 gable cream 475 483 -
FR0031 1720.5 4683 8 10 W 1.5 gable cream 483 491 -
FR0032 1711 4668 9 13 W 1.5 gable white 487 498 -
FR0033 1689 4645 7.5 11.5 W 1.5 gable grey 497 504 -
FR0034 1651 4633 7.5 8.5 NE 2 hip white 485 493 -
FR0035 1691 4588 9 11 NE 1.5 gable white 542 549 -
FR0036 1758 4527 8.5 9 NE 2 gable white 616 624 NS0870
FR0037 1508.9 4568.4 17.7 13 SW 2 flat white 447 472 -
FR0038 1837.5 4662 11 16.5 W 2 hip cream 540 554 -
FR0039 1845.5 4683.5 9.5 13.5 W 1.5 gable white 531 543 -
FR0040 1874.5 4543.5 10 15.5 W 1 hip grey 644 656 NS0874
FR0041 1464 4617.5 7 10.5 SW 2 gable white 388 395 -
FR0042 1557 4666.5 8.5 11 SW 2 gable white 405 414 -
FR0043 1534 4623.5 21 14 NE 2 flat grey 417 440 -
FR0044 1548.6 4671.6 6.2 6.2 SW 1.5 gable white 395 402 -
'''
FACES = dict(E=E, W=W, NE=NE, SW=SW)
# On the Sanborn sheets of 1893, which leave their ground empty or have something else there. The others lie beyond them.
SHEET = ['FR0027', 'FR0037', 'FR0041', 'FR0043']
STORES = {
    'FR0027': 'Store with rooms above, Ewing Avenue', 'FR0037': 'Corner block, Ewing Avenue and Fremont Avenue',
    'FR0043': 'Block of stores, Blewett Street',
}
NOTES = {
    'FR0027': 'The sheet of 1893 and the atlas of 1908 have the lot empty. It is set in the row by where FH shows it, between the incubator factory and the printing office.',
    'FR0025': 'The atlas has no building there. Its foot is set on the ground of the scene along the line of sight, good to about 20 m.',
    'FR0042': 'In 1908 a longer building stands on the ground. This one is set by its foot, good to about 20 m.',
}


def corners(at, size, turn):
    a = np.radians(turn)
    e, m = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
    return [np.array(at)+e*size[0]*i/2+m*size[1]*j/2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def camera():
    q = next(p for p in json.loads((DATA/'later/photographs.json').read_text())['photos'] if p['letter'] == 'FH')
    turn, (wide, high) = np.array(q['axes']), q['size']
    f = wide/2/np.tan(np.radians(q['fov']/2))

    def pixels(at):
        a = (np.atleast_2d(at)-q['cam'])@turn.T
        return np.c_[wide/2+f*a[:, 0]/a[:, 2], high/2-f*a[:, 1]/a[:, 2]]
    return pixels


def rows():
    for line in HOUSES.strip().splitlines():
        i, x, y, w, d, face, storeys, roof, paint, left, right, draft = line.split()
        yield dict(id=i, at=[float(x), float(y)], size=[float(w), float(d)], turn=FACES[face], storeys=float(storeys) if '.' in storeys else int(storeys), roof=roof, paint=paint), (float(left), float(right)), draft


def look():
    pixels, ground = camera(), relief()
    off = []
    for r, (left, right), _ in rows():
        u = pixels([[*p, ground(*p)[0]] for p in corners(r['at'], r['size'], r['turn'])])[:, 0]
        off.append((u.min()+u.max()-left-right)/2)
        print(r['id'], f'{u.min():6.1f} {u.max():6.1f}  seen {left:.0f} {right:.0f}  off {off[-1]:+.1f}')
    print(f'{len(off)} houses, {np.mean(np.abs(off)):.1f} px in the middle')


# Older houses on the ground of the new ones, or on ground that is bare in the atlas of 1908.
ENDS = {
    'NS0427': (1898, 1902.99, 'FH of 1902 has a large block on its ground, FR0037.'),
    'NS0429': (1898, 1902.99, 'FH of 1902 has a large block on its ground, FR0037.'),
    'NS0831': (1901, 1908, 'The atlas of 1908 has no house there, on the lot of the B. F. Day School. In FH the school hides the place.'),
    'NS0857': (1898, 1902.99, 'FH of 1902 and the atlas of 1908 have FR0031 some 11 m away. That may be the same house.'),
    'NS0868': (1898, 1902.99, 'FH of 1902 and the atlas of 1908 have FR0035 some 11 m away. That may be the same house.'),
    'NS0889': (1898, 1902.99, 'FH of 1902 and the atlas of 1908 have FR0035 some 11 m away, and nothing else near by.'),
}

DORPAT = 'https://pauldorpat.com/'
LANDMARKS = [
    dict(id='FR0001', name='Fire Station No. 9', kind='public', model='fire-station-9', at=[1801, 4874.7], size=[12, 16.5], turn=E, storeys=2, wall=9, rise=4, roof='hip', paint='white', floor=-8.2,
         built=[1901, 1901.99], start=1901.5, gone=[1903.5, None], guessed='the month, the back and the north side',
         evidence=dict(place='map', size='map', shape='photo'),
         about='A fire station of wood at 3829 Linden Avenue. The horses stood on the ground floor, the men and the hay were above. It was replaced in the early 1950s.',
         why='Paul Dorpat gives 1901. FH of 1902 shows its row of upper windows below the school. IE of 1903 has its eave, which puts the floor 1.7 m lower than FH alone did. The looks are those of a photograph of 1923.',
         sources=[DORPAT+'2012/02/04/seattle-now-then-fire-station-no-9/', 'https://pcad.lib.washington.edu/building/6305', CURTIS, ATLAS]),
    dict(id='FR0002', name='Fremont Baptist Church', kind='church', model='fremont-baptist', at=[1635, 4644.9], size=[11, 19], turn=NE, storeys=1, basement=True, wall=5.4, rise=6.4, roof='gable', ridge='in', paint='white', floor=-26.0,
         built=[1900.5, 1901.23], start=1901.2, gone=[1903.5, None], guessed='the south side and the colour',
         evidence=dict(place='map', size='map', shape='photo'),
         about='The first church of the Baptists of Fremont, of wood, with an open belfry. It was dedicated on 24 March 1901. The church that took its place was begun in 1924.',
         why='PCAD gives the dedication and 44 by 66 feet, which the footprint on the atlas of 1908 agrees with. The front is that of an undated photograph. IE of 1903 shows the back, 13.3 m wide, with a wing across it, and puts the floor 1.3 m lower than FH did.',
         sources=['https://pcad.lib.washington.edu/building/5283', DORPAT+'2009/05/10/seattle-now-then-the-musical-baptists-of-fremont/', DORPAT+'2010/10/16/queen-anne-addendum-2-ralph-waldo-johnson-his-darkroom/', CURTIS, ATLAS]),
    dict(id='FR0003', name='Edgewater Congregational Church', kind='church', at=[1887.9, 4556], size=[12.5, 12], turn=328.8, storeys=1, wall=5.5, rise=6.5, roof='gable', ridge='in', paint='white',
         towers=[dict(at=[-8, -3.5], wide=4.2, sides=4, high=12.5, roof='pyramid', rise=9)],
         built=[1889, 1890.95], gone=[1903.5, None], replaces=['NS0596'], guessed='the year, that the church of Koch is this one, and which way it faces',
         evidence=dict(place='map', size='photograph', shape='photograph'),
         about='White church with a square tower and a spire at the left of its gable. Its congregation was formed in 1889 and was the first to build in Fremont.',
         why='FH and FI of 1902 show it. The atlas of 1908 names it and colours nearly the whole lot. Koch draws a church with such a tower some 145 m away, and he is off by 100 m and more here. No source for the year was found.',
         sources=['https://pcad.lib.washington.edu/building/18847', CURTIS, ATLAS]),
    dict(id='FR0004', name='Methodist Episcopal Church, Fremont', kind='church', at=[1747.8, 4534.6], size=[7.8, 14.2], turn=NE, storeys=1, wall=5, rise=4.2, roof='gable', ridge='in', paint='white',
         towers=[dict(at=[-3, -6], wide=2.8, sides=4, high=11, roof='pyramid', rise=8)],
         built=[1890.95, 1902.99], start=1898, gone=[1903.5, None], guessed='the year and all but the spire and the place',
         evidence=dict(place='map', size='map', shape='photograph'),
         about='Small white church with a thin spire.',
         why='FH of 1902 shows the spire over the houses. The atlas of 1908 has it as M.E. Church. No source for the year was found.',
         sources=[CURTIS, ATLAS]),
]


def write():
    north = later.read('north-shore')
    drafts = {r['id']: r for r in north}
    out = [r | dict(read=1) for r in LANDMARKS]
    for r, _, draft in rows():
        i, old = r['id'], drafts.get(draft)
        r |= dict(name=STORES.get(i, 'Dwelling, Fremont'), kind='store' if i == 'FR0027' else 'block' if i in STORES else 'dwelling',
                  built=[1893.5 if i in SHEET else 1890.95, 1902.99], start=1898, gone=[1903.5, None])
        by = 'photograph' if i in NOTES else 'map'
        r['evidence'] = dict(place=by, size=by, shape='photograph')
        if r['roof'] == 'gable':
            r['ridge'] = 'in' if r['size'][1] > r['size'][0] else 'across'
        guess = ['the year', 'the storeys, the roof and the colour']
        why = 'Seen in photograph FH of 1902. '+NOTES.get(i, 'The place and the size are those of the atlas of 1908.')
        if i in SHEET and i not in NOTES:
            why += ' The Sanborn sheet of 1893 does not have it.'
        if old:
            r |= dict(replaces=[draft], built=old['built'])
            r.pop('start')
            guess = ['that it is the house of Koch', guess[1]]
            why += f" Koch draws a house {np.hypot(*np.subtract(old['at'], r['at'])):.0f} m away, taken to be this one. His view is off by more than that here."
        r |= dict(guessed='; '.join(guess), why=why, sources=[CURTIS, ATLAS], read=1)
        out.append(r)
    later.save('landmarks-fremont-1902', sorted(out, key=lambda r: r['id']))
    for i, (end, latest, why) in ENDS.items():
        r = drafts[i]
        if r.get('end') != end:
            r['why'] = (r.get('why', '')+' '+why).strip()
            r['guessed'] = 'the year of its end'
        r.update(gone=[1893.5, latest], end=end)
    later.save('north-shore', north)
    print(len(out), 'records')


if __name__ == '__main__':
    write() if sys.argv[1:] == ['write'] else look()
