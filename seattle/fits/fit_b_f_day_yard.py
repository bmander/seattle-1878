"""The yard of the B. F. Day School and the open ground round it, from 1892 on.

    python3 -m seattle.fits.fit_b_f_day_yard          writes data/later/ground/yards-day-school.json

Places are metres east and north of the middle of the later school, along its own walls. The feet of
the walls, of the fence and of the street trees are read off FJ, the hedge and the fence of 1900 off
the brochure picture, the footpath and the cover of the bank off FH. What stands under `wild` is
strewn by rule: the pictures show such a cover, but no single plant."""
import json

import numpy as np

from seattle.fits.fit_b_f_day import EAST, MIDDLE, NORTH
from seattle.paths import DATA

BROCHURE = 'photograph FK'  # the picture of 1900 in the brochure "Seattle and the Orient"
PANORAMA = 'https://digitalcollections.lib.washington.edu/digital/collection/panoram/id/59'
FENCE = 26          # the white fence on Linden Avenue, off FJ
FIRST_FENCE = 28.2  # and off FK, before the school was doubled. That it stood farther out may be the error of FK
EDGE = 47.8         # the east edge of the street, as platted
SOUTH = -47.6        # the fence on the south side, off FK, good to some three metres
OPENED, DOUBLED = 1892.35, 1901.2


def at(x, n, *rest):
    return [round(float(v), 1) for v in MIDDLE+EAST*x+NORTH*n]+[float(v) if isinstance(v, np.floating) else v for v in rest]


def ring(*points):
    return [v for p in points for v in at(*p)]


LIFE = dict(built=[1891.6, 1892.75], start=OPENED, gone=[1903.5, None])
FIRST = dict(built=[1891.6, 1892.75], start=OPENED, gone=[1900.4, 1901.95], end=DOUBLED)
LATER = dict(built=[1900.4, 1901.95], start=DOUBLED, gone=[1903.5, None])

# x, n and height. The street rises to the east. In FJ the grass before the camera begins, and the picket
# fence ends, on a line that is 4 m high if it is the east edge of the street, and the foot of the pickets
# goes on up by .16 for each metre. The camera is then two metres above the grass.
SPOTS = [(17, -24, -.65), (17, -12, -.5), (17, -5, -.3), (17, 5, .1), (17, 20, .3), (17, 24, .5), (11, 0, -.25),
         (26, -34, -.1), (26, -20, .25), (26, -12.5, .5), (26, -6, .7), (26, 7, 1.35), (26, 14, 1.45), (26, 22, 1.75), (26, 34, 2.1),
         (17, -34, -1.2), (0, -26, -1.5), (0, -34, -2.1), (-17, -25, -2.4), (-17, -34, -3.2), (-17, 0, -1.9), (-11, 0, -1.6),
         (-17, 24, -1.1), (0, 26, -.2), (17, 34, 1.4), (0, 34, .4), (-17, 34, -.7),
         (EDGE, -3, 4), (EDGE, 6, 4), (EDGE, 17, 4.15), (EDGE, 34, 4.3), (EDGE, -18, 2.9), (EDGE, -34, 1.2), (EDGE, -55, -.8), (EDGE, 60, 4),
         (37, -34, .5), (37, -12, 1.9), (37, 6, 2.6), (37, 30, 3), (37, 55, 3.2), (37, -58, -2),
         (52, 15, 4.8), (63, 10, 6.5), (63, -8, 5.4), (63, 32, 6.2), (63, -30, 2.6), (63, -58, -1), (63, 62, 4.6),
         (82, 10, 6), (82, -25, 2.2), (82, 40, 5), (105, 10, 2.6), (105, -30, -.4), (105, 45, 3)]
GRAVEL = [dict(line=[at(37, -39), at(36, -62)], wide=9, share=1), dict(line=[at(33, -39), at(33, 39)], wide=11, share=1), dict(line=[at(24, -2), at(13, -2)], wide=4, share=1),
          dict(line=[at(-15, -8), at(-15, 9)], wide=5, share=.8), dict(line=[at(19, -26), at(-14, -28)], wide=3, share=.55),
          dict(line=[at(-14, -28), at(-19, -8)], wide=2.5, share=.5)]
# FK shows no path in the grass. The feet of the steps are hidden behind the fence.
TRODDEN = [dict(line=[at(0, -28), at(0, -30.5)], wide=2.4, share=.7)]

# The south side falls away in FK of 1900: from the foot of the hedge to the corner of the fence.
SPOTS += [(26, -47.6, -2.4), (12, -47.6, -3), (-4, -47.6, -3.4), (-22, -47.6, -4), (28, -56, -3.2), (4, -56, -3.8)]
# FK has the foot of the wall lower than FJ. The yard was filled with gravel, it seems, when the school was doubled.
BEFORE = {(17, -24): -2, (17, -12): -1.5, (17, -5): -1, (17, 5): -.4, (17, -34): -2.6, (0, -26): -2, (0, -34): -2.6, (26, -34): -2.1, (26, -20): -1.4, (26, -12.5): -.7, (26, -6): 0,
          (26, -47.6): -3, (12, -47.6): -3.2, (28, -56): -3.3, (37, -58): -3, (37, -34): -1.6, (37, -12): .9, (EDGE, -34): -.2, (EDGE, -55): -2}
# The land of the scene where it stands higher than that. Nothing takes it away out here, so a yard only fills.
LAND = {(17, -24): -1.25, (17, -12): -.53, (17, -5): -.1, (17, 5): .4, (17, 20): 1.26, (17, 24): 1.5, (11, 0): .01, (26, -34): -1.66,
        (26, -20): -.81, (26, -12.5): -.42, (17, -34): -1.85, (-11, 0): -1.64, (-17, 24): -1.08, (0, 26): .39, (17, 34): 2.09, (0, 34): .89,
        (-17, 34): -.62, (37, -34): -1.44, (37, 55): 3.29, (37, -58): -2.67, (26, -47.6): -2.48, (12, -47.6): -2.85, (28, -56): -2.86}


def spots(changed={}):
    out = [(x, n, changed.get((x, n), z)) for x, n, z in SPOTS]
    return [at(x, n, round(max(z, LAND.get((x, n), -99)+.09), 2)) for x, n, z in out]


def yard(id, spans, worn, why, changed={}, green=False):
    return dict(id=id, name='Yard of the B. F. Day School', kind='yard', outline=ring((-26, -64), (34, -64), (44, -75), (125, -75), (125, 80), (44, 80), (31, 40), (-26, 40)), fade=7, step=2.5, above=True, **(dict(green=True) if green else {}),
                spots=spots(changed), worn=worn, **spans, why=why,
                guessed='the ground on the west and the north side, and east of the street all but its edge', sources=['photograph FJ', BROCHURE])


def row(a, b, step, high, spread, seed, wide=None):
    """Plants along a line, at uneven steps. Up to `spread` metres to each side."""
    rng = np.random.default_rng(seed)
    (x0, n0), (x1, n1) = a, b
    long = np.hypot(x1-x0, n1-n0)
    out = []
    s = step*rng.random()
    while s < long:
        t, off = s/long, spread*(2*rng.random()-1)
        x, n = x0+(x1-x0)*t-(n1-n0)/long*off, n0+(n1-n0)*t+(x1-x0)/long*off
        out.append(at(x, n, round(float(high[0]+(high[1]-high[0])*rng.random()), 2), *([wide] if wide else [])))
        s += step*(.45+1.1*rng.random())
    return out


def plants(id, name, sort, places, spans, why, guessed, sources):
    return dict(id=id, name=name, kind='plants', sort=sort, at=places, **spans, why=why, guessed=guessed, sources=sources)


def wild(id, name, outline, per, spans, why, guessed, sources):
    return dict(id=id, name=name, kind='wild', outline=ring(*outline), per=per, **spans, why=why, guessed=guessed, sources=sources)


# The pale stones in the grass before the camera of FJ, one by one, on the ground of SPOTS: x, n and width.
STONES = [(57.1, 8.4, 0.13), (56.5, 8.8, 0.1), (56.6, 8.7, 0.14), (57.0, 9.1, 0.09), (56.6, 9.2, 0.14), (56.9, 9.7, 0.06), (53.4, 10.1, 0.11), (54.2, 10.0, 0.12), (54.5, 10.3, 0.13), (54.3, 10.5, 0.14), (53.0, 11.7, 0.2), (53.3, 12.0, 0.12), (55.6, 11.4, 0.09), (49.7, 13.5, 0.17), (49.2, 13.9, 0.14), (51.0, 13.6, 0.14), (51.0, 14.3, 0.17), (55.5, 12.7, 0.07), (56.1, 13.2, 0.15), (56.6, 12.3, 0.1), (57.5, 8.0, 0.1), (57.4, 7.5, 0.1), (55.3, 5.4, 0.08), (53.5, 2.4, 0.15), (53.8, 3.3, 0.11), (50.9, 1.8, 0.17), (55.6, 7.2, 0.07), (57.1, 5.5, 0.07), (56.2, 5.6, 0.07)]


def records():
    fj, both = ['photograph FJ'], ['photograph FJ', BROCHURE]
    block = ((-46, -58), (31, -58), (31, 58), (-46, 58))
    bank = ((-95, -80), (-22, -44), (-20, 30), (-46, 58), (-95, 58))
    east = ((EDGE+.6, -30), (86, -30), (86, 44), (EDGE+.6, 44))
    hedge = 'Dense clipped green hides the foot of the south wall east of the steps, and of the east wall, in the picture of 1900. FJ of about 1902 shows the walls bare.'
    young = dict(built=[1892.35, 1900.4], start=1893.2, gone=[1892.75, 1900.4], end=1896.2)
    grown = dict(built=[1892.35, 1900.4], start=1896.2, gone=[1900.4, 1901.95], end=DOUBLED)
    out = [
        yard('Y-day-school', FIRST, TRODDEN, 'The feet of the walls and of the fence in FJ give the ground on the side of Linden Avenue. The picture of 1900 shows the basement at the west end of the south front, and short grass on the lot.', BEFORE, True),
        yard('Y-day-school-1901', LATER, GRAVEL, 'In FJ gravel lies from the walls over the street to the grass before the camera. The land rises to the east: the picket fence there would be 2.7 m high if it stood as low as the white one.'),
        dict(id='O-day-school', name='Yard of the B. F. Day School', kind='bare', outline=ring(*block), **LIFE,
             why='No firs stand in the yard in the picture of 1900 or in FJ. What grew there is given one by one.', sources=both),
        plants('G-day-school-street', 'Street trees at the B. F. Day School', 'street', [at(25, -11.6, 3.6), at(25, -3.9, 4.9), at(25, 7.5, 9.2), at(25, 24, 6)],
               dict(built=[1892.35, 1901.95], start=1896, gone=[1903.5, None]),
               'Young trees stand just inside the fence on Linden Avenue in FJ, without leaves. The tallest is by the entry.', 'the year they were planted', fj),
        plants('G-day-school-sapling', 'Young tree before the B. F. Day School', 'street', [at(5, -38, 6.5, 2.2)],
               dict(built=[1892.35, 1900.4], start=1895, gone=[1900.4, 1901.95], end=DOUBLED),
               'A thin bare tree stands before the south front in the picture of 1900.', 'the start and the end, and the place to some four metres', [BROCHURE]),
        # The hedge as it was set, and as it stood in 1900.
        plants('G-day-school-hedge-young', 'Young hedge of the B. F. Day School', 'shrub',
               [at(x, -25.3, .7, .75) for x in np.arange(3.2, 17.4, .8)]+[at(18.3, n, .7, .75) for n in np.arange(-24.4, -6, .8)], young,
               hedge, 'that it was set low in 1893, and grew for three years', [BROCHURE]),
        dict(id='G-day-school-hedge', name='Hedge of the B. F. Day School', kind='fence', style='hedge', line=[at(2.6, -25.2), at(18.2, -25.2), at(18.2, -5.6)], **grown,
             why=hedge, guessed='start and end, and how far it went on along the east wall', sources=both),
        dict(id='G-day-school-hedge-west', name='Hedge of the B. F. Day School', kind='fence', style='hedge', line=[at(-3.7, -25.2), at(-5.4, -25.2)], **grown,
             why='A piece of it stands on the left of the steps in the picture of 1900. The basement windows beyond are free.', guessed='start and end', sources=[BROCHURE]),
        plants('G-day-school-west-brush', 'Brush west of the B. F. Day School', 'shrub',
               [at(x, n, high, 2.6) for x, n, high in ((-25, -22, 2.4), (-27, -24, 2.7), (-29.2, -23, 2.6), (-31, -25.5, 2.9), (-33.4, -24, 2.6), (-35.6, -26, 2.8), (-28, -19, 2.5), (-26, -15, 2.3), (-32, -20.5, 2.6))],
               dict(built=[1892.35, 1900.4], start=1896, gone=[1900.4, 1902.5], end=DOUBLED),
               'Dark brush of an even height closes the view to the left of the school in the picture of 1900.', 'where it stands, the start and the end', [BROCHURE]),
        # Uncut grass at the posts, where no scythe goes and nobody walks.
        plants('G-day-school-fence-grass', 'Grass at the fence of the B. F. Day School', 'grass',
               row((FENCE, SOUTH+1), (FENCE, -5), .5, (.18, .5), .28, 1)+row((FENCE, 1), (FENCE, 54), .55, (.18, .5), .28, 2)+row((-39, SOUTH), (FENCE, SOUTH), .5, (.2, .6), .3, 3), LATER,
               'Darker tufts stand at the feet of the posts in the picture of 1900, and in FJ.', 'where each stands', both),
        plants('G-day-school-fence-grass-1892', 'Grass at the first fence of the B. F. Day School', 'grass',
               row((FIRST_FENCE, SOUTH), (FIRST_FENCE, 54), .55, (.15, .42), .28, 1)+row((-39, SOUTH), (FIRST_FENCE, SOUTH), .5, (.18, .5), .3, 3), FIRST,
               'Darker tufts stand at the feet of the posts in the picture of 1900.', 'where each stands', [BROCHURE]),
        plants('G-day-school-fence-weeds', 'Weeds at the fence of the B. F. Day School', 'weeds',
               row((-39, SOUTH), (FENCE, SOUTH), 3.1, (.35, .8), .3, 4)+row((FENCE, 14), (FENCE, 54), 4.5, (.3, .7), .3, 5), LATER,
               'Darker tufts stand at the feet of the posts in the picture of 1900.', 'the sort, and where each stands', both),
        plants('G-day-school-wall-grass', 'Grass at the walls of the B. F. Day School', 'grass',
               row((-16.5, -25), (-6, -25), .5, (.15, .4), .2, 6)+row((-17, -24), (-17, -6), .5, (.2, .5), .25, 7)+row((-17, 6), (-17, 24), .5, (.2, .5), .25, 8)+row((-16, 25), (16, 25), .5, (.2, .5), .25, 9), LATER,
               'The feet of the walls are bare in FJ but for low tufts.', 'the west and the north side', fj),
        # The lot of the first school: short grass, and clods and stones before the fence.
        wild('W-day-school-lot', 'Lot of the B. F. Day School', ((-20, SOUTH+.5), (27.8, SOUTH+.5), (27.8, 40), (-20, 40)), dict(grass=[90, .07, .26], weeds=[3.5, .12, .3]), FIRST,
             'Short uneven grass covers the lot in the picture of 1900.', 'every single tuft, and the north side', [BROCHURE]),
        plants('G-day-school-clods', 'Stones before the fence of the B. F. Day School', 'stone',
               [at(27.5, -51, .3, .75), at(24.1, -52.5, .22, .75), at(24.9, -52.2, .2, .5), at(4, -49, .12, .25), at(-1.3, -48.8, .1, .25), at(22.6, -48.2, .1, .25), at(9, -49.1, .1, .25)], FIRST,
               'Two dark heaps and some pale stones lie before the fence in the picture of 1900.', 'the places, good to some three metres', [BROCHURE]),
        wild('W-day-school-south', 'Open ground south of the B. F. Day School', ((-46, -72), (47, -72), (47, -56), (30, SOUTH-.4), (-40, SOUTH-.4)), dict(grass=[110, .1, .42], weeds=[7, .2, .7]), LIFE,
             'Rough grass lies before the fence in the picture of 1900.', 'every single tuft', [BROCHURE]),
        wild('W-day-school-yard', 'Yard of the B. F. Day School', ((-20, SOUTH+.5), (15, SOUTH+.5), (15, -27), (-20, -27)), dict(grass=[65, .06, .24], weeds=[3.5, .1, .3]), LATER,
             'FJ shows gravel with thin grass at the left of the school.', 'every single tuft', fj),
        wild('W-day-school-north', 'Lot north of the B. F. Day School', ((-20, 26), (25, 26), (25, 57), (-20, 57)), dict(grass=[45, .12, .42], weeds=[5, .2, .6]), LATER,
             'Dark low growth shows beyond the north end of the school in FJ.', 'every single plant', fj),
        # The bank. In 1902 it is an even dark cover with a bush here and there, and paths through it.
        wild('W-day-school-bank', 'Bank below the B. F. Day School', bank, dict(grass=[20, .25, .8], fern=[11, .5, 1.2], bramble=[12, .5, 1.3], weeds=[3, .4, 1.1], shrub=[1.5, 1, 2.6]), dict(built=[1890.95, 1902.5], start=1896, gone=[1903.5, None]),
             'A dark even cover without trees lies on the bank below the school in FH. In a panorama of about 1908 it is brush and bracken with bushes.', 'the sorts, every single plant and the start', ['photograph FH', PANORAMA]),
        wild('W-day-school-slash', 'Cut-over bank below the B. F. Day School', bank, dict(stump=[.55, .5, 1.5], fern=[8, .4, 1.2], weeds=[7, .6, 1.5], grass=[11, .25, .7], bramble=[4, .4, .9]), dict(built=[1890.95, 1892.75], start=OPENED, gone=[1892.75, 1902.5], end=1896),
             'The block was cleared by the time the school opened, and FH shows the bank without stumps.', 'all of it: new clearings here had stumps, bracken and fireweed', ['photograph FH']),
        # East of the street, before the camera of FJ.
        wild('W-day-school-east', 'Grass east of Linden Avenue', east, dict(grass=[85, .07, .3], weeds=[6, .1, .3], stone=[3, .05, .11]), LIFE,
             'Short grass with many small stones lies before the camera in FJ.', 'every single tuft, and the ground beyond the picture', fj),
        plants('G-day-school-stones', 'Stones east of Linden Avenue', 'stone', [at(x, n, round(max(.05, wide*.5), 2), .25) for x, n, wide in STONES], LATER, 'Pale stones lie in the grass before the camera in FJ.', 'their height', fj),
        plants('G-day-school-picket-weeds', 'Weeds at the picket fence in FJ', 'weeds', row((EDGE+1.5, 14.2), (62, 14.2), .9, (.3, .6), .25, 10), LATER,
               'Dark growth stands at the foot of the picket fence in FJ.', 'where each stands', fj),
        dict(id='V-day-school', name='Poles on Linden Avenue', kind='pole line', line=[at(30, -38), at(30, 2.4)], high=[11, 10.9], arms=4, built=[1892.35, 1901.95], start=1897, gone=[1903.5, None],
             why='A white pole with four cross arms stands before the entry in FJ, and the arms of another show at the left edge.', guessed='the place of the south one, and the start', sources=fj),
    ]
    return out


def main():
    rows = records()
    (DATA/'later/ground/yards-day-school.json').write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')
    print(len(rows), 'records,', sum(len(r.get('at', [])) for r in rows), 'plants one by one')


if __name__ == '__main__':
    main()
