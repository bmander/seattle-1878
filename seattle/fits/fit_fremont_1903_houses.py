"""The houses of Fremont that photograph IE of 1903 shows, measured in it.

    python3 -m seattle.fits.fit_fremont_1903_houses          place, size and heights of each
    python3 -m seattle.fits.fit_fremont_1903_houses write    the records VX0400 on, and what follows for older ones

Every line of HOUSES has the ends of the wall that looks at the camera, its foot, its eave and its
ridge in pixels of IE, and how far away it stands. That distance is off the atlas of 1908 or the
sheet of 1893, or off the line of sight of FH where neither has the house. The camera looks along the lots,
so it sees the south-west side of each house nearly square, and its width is good to a pixel, 15 to 25 cm.
A foot that something hides (-) is the ground of the scene. A house whose place is off a map only keeps the
place across that IE gives it. Run it again after fit_fremont_1903, when the camera has moved.
"""
import json
import sys

import numpy as np

from seattle import later
from seattle.fits.fit_fremont import relief
from seattle.fits.fit_fremont_1903 import CENTRE, SIZE, beyond, solve
from seattle.fits.fit_fremont_1902 import ATLAS
from seattle.paths import DATA

PAGE = 'https://pauldorpat.com/2010/10/16/queen-anne-addendum-2-ralph-waldo-johnson-his-darkroom/'
SHEET = 'Sanborn map of 1893'
# Which way the lots run back from the camera, in degrees from the x axis, and the turn of a record whose front is
# S the side to the camera, N the far side, E and W the sides to the right and to the left of it.
LOTS = dict(low=(45.4, dict(S=315.4, N=135.4, E=45.4, W=225.4)), high=(58.8, dict(S=328.8, N=148.8, E=58.8, W=238.8)))
# id, lots, front, distance, metres back from the camera, pixels left right, foot eave ridge, ridge
# (gable to the camera, along the picture, hip), storeys, paint, by what the distance is known
HOUSES = '''
VX0400 low  W 361 12   660 770   -   437 437 flat  2   brick  map
VX0401 low  N 432 9    925 961 437   404 383 gable 1.5 cream  map
VX0402 low  N 424 8    877 905 453   423 408 gable 1.5 brown  map
VX0403 low  N 436 6    800 848 458   429 417 along 1.5 brown  map
VX0404 low  N 412 5    857 883   -   456 444 gable 1   brown  view
VX0405 low  N 408 8   1080 1114 440  393 373 gable 1.5 cream  map
VX0406 low  N 405 7   1250 1291 418  387 375 gable 2   white  map
VX0407 low  N 394 8   1307 1350 416  392 382 along 1   cream  map
VX0408 low  N 391 8   1360 1406   -  393 369 gable 1.5 cream  map
VX0409 low  N 361 8   1347 1406 460  411 391 hip   2   white  sheet
VX0410 low  N 361 7   1136 1158 470  424 413 gable 1.5 grey   sheet
VX0411 low  E 490 10  1251 1309 372  347 333 hip   1.5 white  map
VX0412 low  N 450 9   1355 1381 378  352 344 gable 1.5 white  map
VX0413 low  N 448 8   1310 1346 380  361 350 along 1.5 brown  map
VX0414 low  E 531 10   882 911 395   378 367 along 1.5 brown  sheet
VX0415 low  N 449 7    662 692   -   421 413 hip   1   brown  sheet
VX0416 low  S 473 8    672 711   -   412 402 gable 1.5 brown  map
VX0417 high W 594 6    763 777 389   377 369 gable 1   grey   map
VX0418 high W 640 9    777 801 398   380 372 hip   1.5 grey   map
FR0021 high E 776 9    475 503 397   383 372 along 1.5 cream  view
FR0023 low  N 518 9    709 744   -   409 400 along 1.5 cream  view
FR0025 low  S 600 6.5  620.5 651 400 381 369 along 1.5 cream  view
FR0026 low  N 466 7    637 669   -   418 408 along 1.5 white  view
FR0032 high W 525 11  1064 1112   -  364 347 along 1.5 grey   view
FR0034 low  N 468 8.5  946 985   -   382 368 hip   1.5 white  view
FR0035 low  N 442 9   1254 1302   -  360 350 hip   1.5 white  view
'''


def rows():
    cam = solve()[0]['IE']
    ground = relief()
    for line in HOUSES.strip().splitlines():
        i, lots, face, far, deep, *px, roof, storeys, paint, by = line.split()
        far, deep = float(far), float(deep)
        left, right, foot, eave, top = (None if e == '-' else float(e) for e in px)
        a, turns = LOTS[lots]
        back, across = (np.array([np.cos(np.radians(e)), np.sin(np.radians(e))]) for e in (a, a-90))
        # The point of the wall at the middle of the two pixels, `far` along the lens, and the wall through it.
        look = np.array([np.cos(cam[3]), np.sin(cam[3])])

        def way(u, v=400):
            w = beyond(cam, 'IE', (u, v), d=1)-cam[:3]
            return w[:2]
        m = way((left+right)/2)
        mid = cam[:2]+m*(far/(m@look))
        ends = [cam[:2]+way(u)*(((mid-cam[:2])@back)/(way(u)@back)) for u in (left, right)]
        wide = float((ends[1]-ends[0])@across)
        front = (ends[0]+ends[1])/2
        at = front+back*deep/2
        u = (left+right)/2

        def height(v, p):
            return float(beyond(cam, 'IE', (u, v), d=np.hypot(*(p-cam[:2])))[2])
        soil = float(ground(*front)[0])
        under = height(foot, front) if foot else soil
        up = height(eave, front)
        ridge = height(top, front if roof == 'gable' else at)
        side = face in 'EW'
        yield dict(id=i, at=np.round(at, 1).tolist(), size=[round(deep if side else wide, 1), round(wide if side else deep, 1)], turn=turns[face], storeys=float(storeys) if '.' in storeys else int(storeys),
                   roof=dict(along='gable', gable='gable').get(roof, roof), wall=round(up-under-.3, 1), rise=round(ridge-up, 1), floor=round(under+.3, 1), paint=paint), dict(roof=roof, side=side, by=by, soil=soil, foot=foot, front=front)


def look():
    for r, m in rows():
        print(r['id'], r['at'], r['size'], r['turn'], f"wall {r['wall']} rise {r['rise']} floor {r['floor']} ground {m['soil']:.1f}", r['roof'], m['roof'], 'foot seen' if m['foot'] else '')


# What else the picture shows of them, in the words of docs/ERAS.md, and what is seen, for `why`.
MORE = {
    'VX0400': (dict(name='Block of stores, Fremont Avenue and Blewett Street', kind='block', shop=['front'], model='fremont03-block'), 'A dark block of two high storeys with a heavy cornice. Its long side has two small windows and a door under a hood. The atlas of 1908 has brick there.'),
    'VX0401': (dict(basement=True, model='fremont03-bay-house'), 'The gable has two windows. Below them are a bay window at the left and a porch set back into the corner at the right, on a high foot with a window in it.'),
    'VX0402': (dict(basement=True), 'A dark gabled house with a pair of windows on each floor.'),
    'VX0403': (dict(), 'A dark house with its eave to the lake and two small windows under it.'),
    'VX0404': (dict(), 'A small dark gabled house with one window in a white frame.'),
    'VX0405': (dict(basement=True, model='fremont03-gallery-house', wings=[]), 'A gable of pale shingles over a porch of two storeys.'),
    'VX0406': (dict(model='fremont03-white-gable'), 'A white gable of two storeys with two windows above, a door and two windows below, and a lower wing at the left with a tall window.'),
    'VX0407': (dict(model='fremont03-cottage'), 'A cottage under a low roof with a dormer of three windows, a porch at its left half and a pair of windows beside it.'),
    'VX0408': (dict(), 'A pale gable with a square window. The roof of VX0409 hides the rest.'),
    'VX0409': (dict(basement=True, model='fremont03-hip-house'), 'A white house of two storeys under a hipped roof, with a belt between the storeys and a small wing under a roof of its own at the left. The sheet of 1893 has a house of this plan here.'),
    'VX0410': (dict(basement=True), 'A narrow pale gable on a high foot with a window under its peak. A pole hides what is to the right of it.'),
    'VX0411': (dict(basement=True, model='fremont03-dormer-house', chimneys=2), 'A large white house under a hipped roof with a gabled dormer of three windows and two chimneys.'),
    'VX0412': (dict(porch='full'), 'A white gable with one tall window over a dark porch.'),
    'VX0413': (dict(), 'A dark roof, with a white wall below it at the right.'),
    'VX0414': (dict(basement=True), 'A dark house with its eave to the lake, on open ground.'),
    'VX0415': (dict(), 'A low dark house under a hipped roof.'),
    'VX0416': (dict(), 'A dark gable with a pair of windows.'),
    'VX0417': (dict(), 'A small grey gable.'),
    'VX0418': (dict(), 'A grey house below the fire station.'),
}
# Older houses on the same ground, known from DH and the sheet of 1893, and the one of 1903.
ENDS = dict(NS1124='VX0401', NS1123='VX0402', NS0887='VX0403', NS1125='VX0405', NS0583='VX0406', NS1126='VX0406', NS0457='VX0409', NS0449='VX0410', NS0450='VX0410', NS0858='VX0414', NS0886='VX0415')
CHANGED = {'FR0021': 'IE', 'FR0023': 'IE', 'FR0025': 'IE', 'FR0026': 'IE', 'FR0032': 'IE', 'FR0034': 'IE', 'FR0035': 'IE'}
BY = dict(map='The distance is that of the atlas of 1908.', sheet='The distance is that of the sheet of 1893.', view='The distance is where the lines of sight of FH and IE cross, good to some 15 m.')


# The buildings near the cameras, and the two homes known from a photograph of their own. Each was measured by
# hand with seattle.fits.fit_fremont_1903 at. The places of the two homes are those of the atlas.
IF = ('https://pauldorpat.com/2013/06/07/seattle-now-then-a-fremont-trolley-derailed/',)
UW = 'https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/'
MEASURED = dict(place='photograph', size='photograph', shape='photograph')
SPECIAL = [
    dict(id='VX0420', name='Refuse burner of the Fremont mill', kind='tank', at=[1434.9, 4374.1], size=[3.4, 3.4], turn=276.5, storeys=1, roof='pyramid', wall=14.9, rise=1.8, floor=-50.8, walls='brick', paint='pinkbrick', model='fremont03-burner', built=[1892.5, 1893.5], start=1892.8, gone=[1903.5, None], replaces=['NS0585'],
         evidence=dict(place='map', size='photograph', shape='photograph'), guessed='the sides away from the camera and the colour of the brick',
         why='The sheet of 1893 has a square refuse burner of brick here, 56 feet high with a spark arrester. IE of 1903 shows a square burner of brick on the same place, 16.6 m to the point of its cap. The atlas of 1908 still has it. So it is one burner, and this record takes the place of NS0585. DH of about 1891 and DK of 1892 show the mill without it.', sources=[PAGE, SHEET, ATLAS]),
    dict(id='VX0421', name='House on Fremont Avenue, before the planked crossing', kind='dwelling', at=[1364.5, 4328.2], size=[8, 13.5], turn=65, storeys=2, roof='gable', ridge='in', wall=5.5, rise=1.6, floor=-49.1, paint='brown', model='fremont03-bridge-house', built=[1893.5, 1903.3], start=1898, gone=[1903.5, None], was=['NS0520', 'NS0521', 'NS0548'],
         evidence=dict(place='photograph', size='map', shape='photograph'), guessed='the year, the width, the front below its canopy, the north side and the colour',
         why='IE of 1903 has the south side of a dark house close by at the left, with its corner on the avenue. The atlas of 1908 has a house of this length there. The camera gives its distance to some 5 m only, by the ground, the boards and the storeys. Its place on the sheet of 1893 has two low dwellings and a vacant one, so those are gone.', sources=[PAGE, ATLAS]),
    dict(id='VX0422', name='Store on Fremont Avenue, beyond the planked crossing', kind='store', at=[1397.4, 4380.1], size=[5.8, 14], turn=58.8, storeys=2, roof='gable', ridge='in', wall=4.7, rise=1.9, floor=-49.7, paint='white', model='fremont03-white-store', built=[1893.5, 1903.3], start=1898, gone=[1903.5, None], was=['NS0507'],
         evidence=dict(place='map', size='map', shape='photograph'), guessed='the front under the awning, the north side and the back',
         why='IE of 1903 shows its white south side and the striped awning over the walk. Its corner and its length are those of the store with the lodge hall on the sheet of 1893. The older record NS0507 is that store. This one has the looks of 1903, and its dates are those of the looks.', sources=[PAGE, SHEET]),
    dict(id='VX0423', name='Dark house at Blewett Street and Albion Place, once the Temperance Hall', kind='dwelling', at=[1838.3, 4376.1], size=[7, 17], turn=315.4, storeys=2, roof='gable', ridge='in', wall=9.15, rise=3.5, floor=-32.55, paint='brown', model='fremont03-hall', built=[1893.5, 1903.6], start=1898, gone=[1903.64, None], was=['NS0539'],
         evidence=dict(place='map', size='map', shape='photograph'), guessed='what lies left of the picture, the sides and the back, and the colour',
         why='IF of 1903 shows the right half of its front. The sheet of 1893 has the Temperance Hall on this place, 7 m wide and 17 m deep. The atlas of 1908 has the same width and 22 m. The older record NS0539 is the hall. This one has the looks of 1903, and its dates are those of the looks.', sources=[*IF, SHEET, ATLAS]),
    dict(id='VX0424', name='Large house on Woodland Park Avenue, later Noble\'s Hospital', kind='dwelling', at=[1875.3, 4365.4], size=[10.6, 12], turn=238.8, storeys=2, roof='hip', wall=6.1, rise=4.7, floor=-32.6, paint='weathered', model='fremont03-mansion', built=[1893.5, 1903.6], start=1899, gone=[1903.64, None],
         evidence=dict(place='map', size='map', shape='photograph'), guessed='the year, what the trees hide below the upper storey, the three sides away from Albion Place and the colour',
         why='IF of 1903 shows the upper part of its side to Albion Place. The drawing of 3515 Woodland Park Avenue that Dorpat prints shows the same house from the street. The atlas of 1908 has its outline.', sources=[*IF, ATLAS]),
    dict(id='VX0425', name='Barn on Albion Place', kind='stable', at=[1857.5, 4357.9], size=[8.1, 10.9], turn=328.8, storeys=2, roof='hip', wall=4.75, rise=3.9, floor=-33.2, paint='tan', model='fremont03-barn', built=[1893.5, 1903.6], start=1899, gone=[1903.64, 1908],
         evidence=MEASURED, guessed='the year, the sides to the north and east, the colour and the date of its end',
         why='IF of 1903 shows it nearly whole, with a louvred cupola and an upper floor on posts. It is not on the atlas of 1908. It is taken for the barn of the large house behind it.', sources=[*IF]),
    dict(id='VX0429', name='Small shed beside the refuse burner', kind='shed', at=[1432.6, 4388.1], size=[2.9, 5], turn=325.4, storeys=1, roof='gable', ridge='across', wall=2.3, rise=1, floor=-50.9, paint='grey', model='fremont03-shed', built=[1893.5, 1903.3], start=1900, gone=[1903.5, None],
         evidence=dict(place='map', size='photograph', shape='photograph'), guessed='the year, its depth and the other sides',
         why='IE of 1903 shows it to the left of the burner, with a door. The atlas of 1908 has a small building on the spot.', sources=[PAGE, ATLAS]),
    dict(id='VX0430', name='Heap of slab wood by the refuse burner', kind='shed', at=[1440.0, 4368.7], size=[9.3, 5], turn=325.4, storeys=1, roof='flat', wall=3.2, floor=-50.9, paint='weathered', model='fremont03-slabs', built=[1893.5, 1903.3], start=1903, gone=[1903.5, None],
         evidence=MEASURED, guessed='its depth and how long it lay there', why='IE of 1903 shows slabs from the mill thrown up beside the burner.', sources=[PAGE]),
    dict(id='VX0431', name='Second heap of slab wood', kind='shed', at=[1444.2, 4363.9], size=[4.8, 4], turn=325.4, storeys=1, roof='flat', wall=2.2, floor=-50.8, paint='weathered', model='fremont03-slabs', built=[1893.5, 1903.3], start=1903, gone=[1903.5, None],
         evidence=MEASURED, guessed='its depth and how long it lay there', why='IE of 1903 shows it to the right of the first.', sources=[PAGE]),
    dict(id='VX0432', name='Stack of planks beside Fremont Avenue', kind='shed', at=[1378.4, 4305.4], size=[4.6, 3], turn=335, storeys=1, roof='flat', wall=1.9, floor=-51.6, paint='weathered', model='fremont03-planks', built=[1893.5, 1903.3], start=1903, gone=[1903.5, None], was=['NS0522'],
         evidence=MEASURED, guessed='its depth and how long it lay there', why='IE of 1903 has it in the front at the right, about fourteen layers that sag to one end.', sources=[PAGE]),
    dict(id='VX0426', name='J. W. Wheeler house, 43rd Street and Whitman Avenue', kind='dwelling', at=[2337.1, 5303.7], size=[7, 10], turn=58.8, storeys=2, roof='hip', wall=6.2, rise=2.2, paint='white', model='fremont03-wheeler', built=[1893.5, 1903.9], start=1902.5, gone=[1903.9, None],
         evidence=dict(place='map', size='map', shape='photograph'), guessed='the year it was built, the south and the west side and the height in metres',
         why='A photograph marked Buck 03 shows it from the street corner. The caption puts it on the south-west corner of 43rd and Whitman, where the atlas of 1908 has a house with a wing behind.', sources=[UW+'5850', ATLAS]),
    dict(id='VX0427', name='Lough residence, 3417 Wallingford Avenue', kind='dwelling', at=[2281.7, 3900.0], size=[5.6, 7.2], turn=58.8, storeys=1.5, roof='gable', ridge='in', wall=4.4, rise=3.4, paint='weathered', model='fremont03-lough', built=[1888.3, 1889.9], start=1889.3, gone=[1889.95, None],
         evidence=dict(place='map', size='photograph', shape='photograph'), guessed='the north side and the back, the colour and the sizes in metres',
         why='A photograph of 1889 shows the family before the house. The number is that of the later street. The atlas of 1908 has a house there.', sources=[UW+'153', ATLAS]),
    dict(id='VX0428', name='Low house beside the Lough residence', kind='dwelling', at=[2286.0, 3919.3], size=[8.5, 7], turn=58.8, storeys=1, roof='hip', wall=3, rise=1.6, paint='weathered', built=[1888.3, 1889.9], start=1889.3, gone=[1889.95, None],
         evidence=dict(place='photograph', size='photograph', shape='photograph'), guessed='its distance from the other house, its depth and the colour',
         why='The photograph of the Lough family of 1889 shows it to the north, one storey under a hipped roof with one chimney.', sources=[UW+'153', ATLAS]),
]
SPECIAL.sort(key=lambda r: r['id'])
ENDS |= {o: r['id'] for r in SPECIAL for o in r.get('was', [])}


def write():
    was = {}
    for old, new in ENDS.items():
        was.setdefault(new, []).append(old)
    older = {r['id']: r for r in later.read('landmarks-fremont-1902')}
    kept = [r for r in later.read('landmarks-fremont-1903') if not 'VX0400' <= r['id'] <= 'VX0432']
    out = []
    for r, m in rows():
        if m['roof'] in ('gable', 'along'):
            seen_front = r['turn'] in (315.4, 135.4)
            r['ridge'] = 'in' if (m['roof'] == 'gable') == seen_front else 'across'
        if r['id'] in older:
            o = older[r['id']]
            o.update({k: v for k, v in r.items() if k != 'id'})
            if 'IE' not in o['why']:
                o['why'] += ' IE of 1903 shows its south-west side from near, and gives the width, the heights and the roof. '+BY[m['by']]
                o['sources'] = [PAGE]+o['sources']
            o['evidence'] = dict(place='photograph', size='photograph', shape='photograph')
            o['guessed'] = 'the year, how far back it goes, the other sides and the colour'
            continue
        more, seen = MORE[r['id']]
        r = dict(id=r['id'], name=more.get('name', 'Dwelling, Fremont'), kind=more.get('kind', 'dwelling')) | r | {k: v for k, v in more.items() if v}
        r |= dict(built=[1890.95 if r['id'] in was or m['by'] == 'sheet' else 1893.5, 1903.3], start=1898, gone=[1903.5, None], evidence=dict(place=m['by'].replace('view', 'photograph').replace('sheet', 'map'), size='photograph', shape='photograph'), read=1)
        if r['paint'] == 'brick':
            r |= dict(walls='brick', paint='darkbrick')
        guess = 'the year, how far back it goes, the sides away from the lake and the colour'
        why = f"Seen in photograph IE of 1903. {seen} {BY[m['by']]}"
        if r['id'] in was:
            r['was'] = was[r['id']]
            why += ' It may be the house of the older record on this ground, altered or measured better.'
        out.append(r | dict(guessed=guess, why=why, sources=[PAGE, ATLAS]))
    later.save('landmarks-fremont-1903', sorted(out+[r | dict(read=1) for r in SPECIAL]+kept, key=lambda r: r['id']))
    later.save('landmarks-fremont-1902', list(older.values()))
    north = later.read('north-shore')
    for r in north:
        if r['id'] in ENDS:
            r.update(gone=[1893.5, 1903.3], end=1898)
            note = f"{'IF' if r['id'] == 'NS0539' else 'IE'} of 1903 has {ENDS[r['id']]} on its ground."
            if note not in r.get('why', ''):
                r['why'] = (r.get('why', '')+' '+note).strip()
                old = r.get('guessed') or []
                r['guessed'] = old+['end'] if isinstance(old, list) and old else (old+'; ' if old else '')+'the year of its end'
    later.save('north-shore', north)
    print(len(out), 'new records')


if __name__ == '__main__':
    write() if sys.argv[1:] == ['write'] else look()
