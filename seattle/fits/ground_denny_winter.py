"""Ground of the lots below Denny Hill in the winter of 1886, for CN and CB.

    python3 -m seattle.fits.ground_denny_winter

It writes the yard Y-denny-winter in data/later/ground/yards-denny-winter.json. The heights are
the feet of the houses in CN and CB, the corners that the Sanborn maps print, and between them
a guess. The old terrain is up to 4 m too high south of Pike and beside the camera of CB.
"""
import json
import random

from pathlib import Path

import numpy as np

from seattle.tools.photo_desk import Desk

DATA = Path(__file__).resolve().parents[2]/'data'
FEET = [
    # Block between Pike, Pine, Fourth and Fifth: 418 Pike, the outhouse, the stable, 1510 and 1516 Fifth, the cottage.
    [47.0, 325, -18.4], [57, 325, -18.4], [49.5, 344.5, -19.1], [57, 344.5, -19.1], [38, 338, -19.2], [38, 347, -20.1], [38, 357, -20.7],
    [46.5, 357, -20.3], [57, 348, -19.6], [57, 357.5, -20.6], [70, 356, -20.4], [64, 365, -21.7], [70, 370.5, -21.7], [29, 367, -21], [28, 358, -20.8],
    # South of Pike: the hall at 425 and the four houses at 501 to 507.
    [66, 300.4, -19.3], [66, 289, -18.4], [74.8, 300.4, -19.1], [94, 300, -18.7], [112, 300, -18.8], [131, 300, -18.7],
    # Fifth between Pine and Stewart: 1614, its kitchen, the board barn and the little barn on the lane.
    [101, 505.5, -24.4], [109, 505.5, -25.3], [118, 505.5, -25.8], [101, 497, -24], [67, 557, -18.2], [76, 557.5, -18.4], [67, 546, -18],
    [133, 493.5, -28.7], [140, 493.5, -28.9], [58, 488, -19.3], [70, 489, -20],
]
# The rail fence before the camera of CB, the tracks on both sides of it, and the brush between it and the houses.
FRONT = [[42, 675, -10.3], [54, 654, -13.45], [49, 649.5, -13.4], [45, 642.4, -13], [43, 639.3, -12.75], [40, 651, -11.9], [43.4, 630, -13.6], [61, 640, -13.6], [71, 622, -15.9], [44, 610, -15.4], [85, 596, -18.6], [66, 588, -17.6], [100, 575, -20.6], [112, 545, -23.8], [55, 575, -17.2], [130, 530, -26.8]]
# Along the streets at the heights that the maps print.
STREETS = [[-11, 325, -19.2], [-11, 360, -18.9], [-11, 400, -18.6], [-11, 440, -18.4], [-11, 311, -19.3], [15, 311, -19.2], [50, 310, -18.95], [85, 310, -18.75], [120, 309, -18.6], [150, 308.5, -18.5], [181, 308, -18.4],
           [86, 340, -20], [86, 375, -21.5], [87, 410, -22.9], [87, 440, -24.2], [40, 439, -21.6], [15, 439.5, -20], [130, 438, -25.4], [160, 438, -26.3], [181, 438, -26.9], [181, 340, -20.6], [181, 375, -22.8], [181, 410, -25],
           [20, 340, -19.4], [10, 360, -19], [10, 400, -18.9], [35, 385, -20.7], [55, 395, -21.4], [70, 395, -22.2], [40, 415, -21.2],
           [135, 325, -19.3], [135, 365, -21.3], [135, 400, -23.4], [110, 385, -22],
           [40, 296, -18.7], [15, 296, -18.9], [66, 278, -14.6], [100, 282, -17.8], [130, 282, -17.8], [165, 290, -17.8], [85, 285, -17.4], [15, 275, -18], [33, 270, -15.9], [165, 272, -16.9],
           [97, 458, -23.9], [87, 480, -22.0], [87, 520, -22.4], [87, 548, -20.6], [105, 475, -24.4], [135, 455, -26.2], [150, 480, -27.4], [120, 475, -25.6], [40, 455, -20.8], [66, 455, -22.8], [74, 520, -20.4], [50, 520, -17.2], [35, 550, -13.9]]
# The lots south of Pike, which climb to Union Street: the houses at 1409 to 1427 Fifth, the row on Union, the stable on Fourth.
SOUTH = [[49.6, 263.5, -11.4], [62, 263.5, -11.2], [49.6, 255.6, -11.2], [63, 256, -11], [38.7, 278, -14.2], [49.5, 278, -13.9], [38.7, 269.2, -13.6], [49.5, 269.2, -13.2],
         [37.1, 261, -14.5], [40.8, 256, -14.1], [29.6, 280, -17.2], [32.7, 284.6, -17.3], [28, 262, -15.8], [46, 243, -13], [46, 236, -12.6], [55, 240, -12.2], [48, 250, -12.2],
         [40.7, 226, -10.6], [40.7, 217.7, -10.7], [53, 222, -10.4], [56, 227.5, -10.6], [56, 232, -11.3], [67, 232, -11], [24, 208, -13.1], [24, 201, -12.8], [6, 208, -13.1], [6, 201, -12.9],
         [18, 208, -13.1], [-4, 210, -12.7], [-4.9, 232.7, -16.6], [2.2, 232.7, -16.6], [2.2, 227, -16.2], [15, 235, -15.8], [15, 250, -16.9], [0, 250, -17.2], [37.2, 211, -11.2], [37.2, 197, -11],
         [56, 209, -10.7], [56, 197, -10.6], [28, 235, -13.8], [28, 220, -12.6], [-11, 290, -18.9], [-11, 250, -18.2], [-11, 215, -17.5]]
# Sixth at the east door of the power house of 1889, whose floor lies a little below the street.
DOOR = [[178, 457, -26.35], [184, 457, -26.35], [184, 466, -26.35], [178, 466, -26.35], [181, 447, -26.5]]
# East of Fifth, from the feet of the houses in CN and the corners on Union, Pike, Fifth and Sixth.
EAST = [[86, 200, -13.2], [86, 230, -14.9], [86, 260, -16.3], [99, 267, -15.2], [107, 267, -15.1], [117, 255, -15.2], [104, 255, -15.3], [104, 240, -15], [113, 241, -14.4], [98, 231, -14.4], [107, 231, -13.6], [104, 200, -11.5],
        [135, 261, -16.9], [143, 261, -17], [129, 240, -14.7], [150, 240, -15.8], [125, 215, -12.8], [163, 219, -15.4], [163, 195, -14.2], [181, 200, -14.9], [181, 230, -15.8], [181, 260, -16.9], [181, 285, -17.8],
        [199, 257, -17.3], [208, 257, -16.8], [198, 236.6, -15.5], [207, 236.6, -15.1], [205, 270, -17], [166, 262, -17.1], [200, 290, -17.6], [150, 285, -18.1]]
OUTLINE = [-24, 192, 76, 192, 90, 184, 174, 184, 220, 215, 222, 285, 222, 314, 190, 314, 190, 470, 157, 474, 157, 560, 120, 612, 84, 646, 66, 692, 20, 692, 20, 600, 12, 545, 22, 462, 5, 452, -24, 452]



def thing(id, name, why, sort=None, photo='CN', guessed='the years', start=1884.5, end=1887.6, **more):
    return dict(id=id, name=name, kind=more.pop('kind', 'plants'), **({'sort': sort} if sort else {}), **more, built=[1878.42, 1885.2], start=start, gone=[1887.2, 1888.27], end=end,
                why=why, guessed=guessed, sources=[f'photograph {photo}', 'docs/research/denny-winter.md'])


def scatter(box, step, high, seed, holes=()):
    """Bushes over a piece of ground, not nearer to a building than its hole, [x0, y0, x1, y1]."""
    rand, (x0, y0, x1, y1), out = random.Random(seed), box, []
    for i in range(int((x1-x0)/step)):
        for j in range(int((y1-y0)/step)):
            x, y = x0+(i+rand.random())*step, y0+(j+rand.random())*step
            if rand.random() < .85 and not any(a-1 < x < c+1 and b-1 < y < d+1 for a, b, c, d in holes):
                tall = rand.uniform(*high)
                out.append([round(x, 1), round(y, 1), round(tall, 1), round(tall*rand.uniform(1.1, 1.6), 1)])
    return out


# The old slope north of Pine: its height every 10 m from x -160 and y 480 on, and how high the trees on
# it reach in CN, as columns and rows of the scan.
SLOPE = [[-0.3, -0.4, -0.8, -1.1, -2.1, -3.4, -7.9, -11, -11.4, -12.2, -13, -13.9, -14.8, -15.5],
         [1.6, 1.3, -0.4, -0.6, -0.8, -2.4, -6.8, -9.4, -9.7, -10.7, -11.6, -12.8, -14, -14.8],
         [3.5, 3.1, 2.7, 2, 0.6, -0.9, -3.6, -5.1, -6.5, -7.8, -9.2, -10.5, -11.5, -12.6],
         [5.3, 4.7, 4, 3.5, 1.9, -0.1, -2, -3.5, -4.9, -6.4, -7.9, -9.2, -10.5, -11.9],
         [7.8, 7.1, 6.4, 5.4, 3.3, 1.5, -0.2, -1.9, -3.8, -5.3, -6.6, -8.1, -9.4, -10.6],
         [10.5, 9.7, 8.6, 7.3, 5.4, 3.4, 1.3, -0.6, -2.2, -3.7, -5.4, -6.9, -8.1, -9.5],
         [15.2, 15, 11.2, 9.7, 7.3, 4.9, 2.9, 1.3, -0.4, -2.3, -4, -5.5, -6.8, -8.1],
         [15.4, 15.5, 15, 13.9, 11.9, 7, 4.9, 2.9, 1.1, -0.4, -2.2, -3.9, -5.3, -6.7]]
FRINGE = [[-40, 330], [60, 330], [130, 335], [225, 348], [243, 385], [250, 420], [330, 440], [400, 465], [450, 482], [560, 494], [620, 480], [690, 466], [850, 474], [1100, 474]]


def grove():
    """Trees on the slope of Denny Hill in front of CN, each about as high as the dark edge that they make there."""
    desk, rand, firs, trees = Desk('CN'), random.Random(9), [], []
    for i in range(34):
        for j in range(12):
            x, y = -152+(i+rand.random())*3.36, 487+(j+rand.random())*3.5
            if -118 < x < -106 or abs(x+130.7) < 8 and y < 494 or abs(x+85.8) < 5 and abs(y-502.5) < 8:
                continue
            a, b = (x+160)/10, (y-480)/10
            c, d = int(a), int(b)
            z = sum(SLOPE[d+q][c+p]*(1-abs(a-c-p))*(1-abs(b-d-q)) for p in (0, 1) for q in (0, 1))
            (u, _), = desk.px([[x, y, z]])
            edge = float(np.interp(u, *zip(*FRINGE)))
            low, high = desk.px([[x, y, 0], [x, y, 10]])[:, 1]
            room = 10*(edge-low)/(high-low)-z
            tall = min(24, room*rand.uniform(.7, 1.02))
            if not -60 < u < 1090 or tall < 1.5:
                continue
            (firs if rand.random() < .45 else trees).append([round(x, 1), round(y, 1), round(tall, 1), round(tall*(.36 if firs and firs[-1][0] == round(x, 1) else .5), 1)])
    return firs, trees


def things():
    """What stood between the houses in CN and CB."""
    yield thing('N-denny-winter-alley', 'Board fence on the alley south of Pike', 'It runs from Pike along the alley in CN, with a small shed in it.', kind='fence', style='boards', line=[[31.6, 300.6], [31.5, 285]])
    yield thing('N-denny-winter-alley-2', 'Board fence on the alley south of Pike', 'The part south of the shed, in CN.', kind='fence', style='boards', line=[[31.5, 279.4], [31.4, 262], [12, 261]])
    yield thing('N-denny-winter-pike', 'Board fence on Pike', 'It joins the alley and the house at 401 Pike in CN.', kind='fence', style='boards', line=[[31.6, 300.8], [8, 301.1]])
    yield thing('N-denny-winter-fourth', 'White fence on Fourth', 'Low white boards before the yards of 401 Pike and 1426 Fourth in CN.', kind='fence', style='low boards', line=[[-1, 287], [-1, 259]])
    yield thing('N-denny-winter-high', 'High boards behind 1409 Fifth', 'Grey boards stand before the long white wall in CN.', kind='fence', style='boards', line=[[34.6, 228.4], [45, 228.4]])
    yield thing('N-denny-winter-418', 'White boards before 418 Pike', 'A low white fence runs from the house to Pike in CN.', kind='fence', style='low boards', line=[[42.4, 323.6], [38.6, 341]])
    yield thing('N-denny-winter-316', 'Pickets behind 316 Pike', 'White pickets north of the house in CN.', kind='fence', style='pickets', line=[[-51.6, 342.6], [-66.5, 342.6]])
    yield thing('P-denny-winter-pike', 'Poles on Pike', 'Two thin dark poles on the south side of Pike in CN. How far apart the next ones stood is not known.', kind='pole line', line=[[14, 302.6], [-12.4, 302.4]], high=[9.5, 9.5])
    for i, (line, wide) in enumerate((([[180, 432], [180.4, 380], [180.8, 309]], .9), ([[168.4, 436], [167.6, 398]], 1.6), ([[187, 394], [190, 340], [193, 309]], .9)), 1):
        yield thing(f'R-denny-winter-walk-{i}', 'Walk on Sixth', 'A pale strip of boards or bare earth in the grass of Sixth north of Pike, in CB.', kind='street', photo='CB', guessed='the surface, the ends and the years', start=1884.4, end=1887.3, line=line, width=wide, surface='path', walks=[0, 0])
    yield thing('N-denny-winter-pine', 'Board fence on Pine', 'Grey boards behind the little barn and the white house, in CB.', kind='fence', photo='CB', style='boards', line=[[139, 447.5], [166, 447]])
    yield thing('G-denny-winter-brush-lots', 'Brush west of Sixth', 'CB has it dark and high between the fence on Pine and the stable at the alley of Pike.', 'shrub', 'CB', at=scatter([118, 385, 160, 440], 3.8, (1.6, 3.4), 11))
    yield thing('G-denny-winter-trees-sixth', 'Dark trees at Sixth and Pine', 'A dark mass at the left edge of CB, higher than the roof of the little barn.', 'tree', 'CB', guessed='the kind and the place of each tree, and the years', at=[[173, 446, 7.5, 5], [177, 440, 8, 5.5], [172, 455, 7, 5], [182, 447, 8.5, 6], [186, 438, 7.5, 5], [179, 453, 6.5, 4.5], [190, 446, 8, 5.5]])
    yield thing('G-denny-winter-brush-fourth', 'Brush between Fourth and Fifth', 'CN has dark brush and no house here.', 'shrub', at=scatter([2, 372, 26, 430], 3.6, (1.2, 3), 1)+scatter([26, 376, 76, 430], 4.2, (.8, 2.2), 2))
    yield thing('G-denny-winter-brush-pine', 'Brush at Fourth and Pine', 'CN looks over dark brush and young firs in front of the houses on Third and Fourth.', 'shrub', at=scatter([-74, 415, -24, 429], 4.4, (1.2, 2.6), 3)+scatter([-100, 472, -30, 500], 5, (1.8, 4), 8))
    yield thing('G-denny-winter-brush-barn', 'Brush before the barn', 'CB looks over it from its rail fence to the barn and the white house.', 'shrub', 'CB', at=scatter([44, 560, 84, 620], 3.4, (.7, 1.4), 4)+scatter([36, 482, 62, 548], 3.2, (1.8, 3.2), 5)+scatter([84, 510, 128, 560], 3.4, (.7, 1.4), 6))
    yield thing('G-denny-winter-brush-house', 'Brush between the barn and the white house', 'CB has it higher than the porch of the house.', 'shrub', 'CB', at=scatter([79, 470, 97, 540], 3.4, (1.5, 2.8), 7)+scatter([118, 440, 134, 478], 4, (1.5, 3), 10))
    yield thing('G-denny-winter-stumps', 'Stumps on the slope before the barn', 'Three pale stumps stand in the brush of CB.', 'stump', 'CB', at=STUMPS)
    yield thing('G-denny-winter-fir', 'Firs on Pine near Third', 'The tips of young firs stand against the white walls of 1528 Third in CN.', 'fir', at=FIRS)
    firs, trees = grove()
    why = 'A dark growth of young firs and leafless trees fills the lower part of CN and hides the houses that the maps have on this slope. Its upper edge is measured in CN, the single trees are not.'
    yield thing('G-denny-winter-slope-firs', 'Young firs on the slope of Denny Hill', why, 'fir', at=firs, guessed='the place of each tree, and the years', start=1885)
    yield thing('G-denny-winter-slope-trees', 'Trees on the slope of Denny Hill', why, 'tree', at=trees, guessed='the place of each tree, and the years', start=1885)
    yield thing('G-denny-winter-trunk', 'Pale trunk on the slope of Denny Hill', 'A bare pale tree with a forked trunk stands left of the middle of CN.', 'snag', at=[[-82, 500, 21]], start=1885)


STUMPS = [[63.5, 602, 1], [58, 595, 1.4], [56.8, 594, 1.5], [66, 598, .9], [54.5, 599, 1.6]]
FIRS = [[-77.4, 424, 8, 3.2], [-81.4, 424, 7.6, 3], [-91.4, 424, 8.6, 3.4], [-96.2, 424, 9.8, 3.6], [-89, 427, 6.5, 2.8]]
# The lots round the North School, from Pine up to the old slope, with the heights that the maps print at Third and Fourth.
# The lot of the engine house beside the school was levelled at -10 later, with a bank up to -7.7 on this side. So the
# west end of the school stands against the hill. A roof of the school over -3.3 would show in CN.
SCHOOL = [[-104, 441, -11.5], [-76, 441, -13.2], [-45, 440.5, -16.2], [-24, 440, -17.8], [-99, 454, -9.5], [-99, 464, -9.8], [-90, 454, -9.6], [-94, 452.5, -9.4], [-94, 456, -9.6], [-85, 455, -8.2], [-85, 461, -8.05], [-85, 466, -7.85], [-85, 471, -7.7], [-94, 470, -9.9], [-81, 456, -11.2], [-81, 463, -11.2], [-81, 470, -10.8], [-76, 456, -11.7], [-58, 456, -14],
          [-76, 470, -11.4], [-58, 470, -13.6], [-34, 470, -16], [-28, 455, -16.8], [-85, 488, -7.5], [-60, 490, -11], [-34, 490, -14.6], [-85, 420, -12.6], [-60, 420, -14.9], [-30, 420, -17.3]]
LOTS = [-104, 414, -22, 414, -22, 502, -104, 502]


def main():
    spots = FEET+FRONT+STREETS+SOUTH+EAST+DOOR
    path = DATA/'later/ground/yards-denny-winter.json'
    yard = dict(id='Y-denny-winter', name='Lots between Union, Stewart, Fourth and Sixth', kind='yard', fade=8, outline=OUTLINE, spots=spots, built=[1878.42, 1886.9], start=1883.2, gone=[1893.5, None],
                evidence=dict(place='map', height='photograph'), why='The feet of eleven houses are measured in CN and CB, and the maps of 1884 to 1893 print the height of the corners. The ground between them is a guess.',
                sources=['photograph CN', 'photograph CB', 'Sanborn 1888', 'docs/research/denny-winter.md'], # Before the streets of the maps, which then lie on this ground.
                guessed='the start, and the ground between the houses')
    school = dict(yard, id='Y-denny-winter-school', name='Lots round the North School', outline=LOTS, spots=SCHOOL, gone=[1893.5, 1903.4], end=1898, sources=['photograph CN', 'photograph CY', 'Sanborn 1888', 'docs/research/denny-winter.md'],
                  evidence=dict(place='map', height='photograph'), why='In CN only brush is seen where the roof of the school would stand on the old terrain, so its lot lay at -11.5 or lower. The lot of the engine house beside it was levelled at -10 later, and the maps print the height of Fourth and Pine. It ends with the school, before Third was cut.',
                  guessed='the start, the end, and the ground between the corners')
    # The lot of the engine house of 1889.9 lies on it, and the yard that is first in the files counts. So
    # this one stands in yards.json, after that lot.
    shared = DATA/'later/ground/yards.json'
    lines = [l for l in shared.read_text().rstrip().removesuffix(']').rstrip().split('\n') if '"Y-denny-winter-school"' not in l]
    lines[-1] = lines[-1].rstrip(',')+','
    shared.write_text('\n'.join(lines)+'\n'+json.dumps(school, ensure_ascii=False)+'\n]\n')
    rows = [yard, *things()]
    path.write_text('[\n'+',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)+'\n]\n')
    print(len(spots), 'spots')


if __name__ == '__main__':
    main()
