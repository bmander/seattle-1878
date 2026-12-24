"""Marks for parts that not every view shows, added to the material of a face.

The dates in chronology.py say what stands, on foot and in every photograph, and
shaders.js takes the first two marks off. They still tell sightlines.py which parts
are not of 1878. The third keeps the ships out of the photographs. The first also
marks the corner grocery, which can be hidden around the camera of H.
"""
LATER, GONE, WALK = 64, 128, 192

# Places where the first two marks have an older use: the corner grocery, the
# two trees at the Plummer fence and the west shops of Front that E looks through.
GROCER = -340, -300, -650, -610
FENCE = -425, -405, -879, -860
SHOPS = -345, -315, -560, -480

# Railway buildings of 1880 and the store of 1883, from peninsula.py.
YARD = 410, 419, 420, 421, 422


def within(box, x, y):
    return box[0] < x < box[1] and box[2] < y < box[3]


def bay(x, y):
    """Where the third mark means the walk only. Elsewhere it is the later Mill frontage."""
    return x < -380 or y < -900 or y > 420


def mark(kind, x, y, reach=0):
    """The mark, once it is sure to mean what its name says at this place."""
    for box in {LATER: (GROCER, FENCE), GONE: (SHOPS,), WALK: ()}[kind]:
        l, r, s, n = box
        assert not (l-reach < x < r+reach and s-reach < y < n+reach), (kind, x, y)
    assert kind != WALK or bay(x-reach, y), (x, y)
    return kind
