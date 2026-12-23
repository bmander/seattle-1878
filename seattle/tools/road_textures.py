"""Road surfaces for the walk, taken from the calibrated photographs.

Each photograph is laid flat on the ground of the model, in metres across and
along its own street. Ruts then keep their place between the walks. The marked
areas leave out people, shadows, captions and scratches. Uneven light and
fading are taken out, and small overlapping pieces of what remains are joined
along their least visible seams into a strip that repeats in both directions.

The hill streets were a beaten track in a much wider right of way. The shape
of theirs, its edges and the tussocks beside it come from Second Street in V.
V is too coarse for the earth itself, which comes from P.

The photographs have no colour. The earth and grass here are plausible ones.

    python3 -m seattle.tools.road_textures           writes public/roads.jpg
    python3 -m seattle.tools.road_textures plans     also writes the plan of every photograph to build/

Needs NumPy, SciPy, Pillow and embreex. src/roads.js reads the strips.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

from seattle.paths import BUILD, PUBLIC
from seattle.cameras import Camera
from seattle.sightlines import Model, town
from seattle.viewfinder import photos

TEXEL = .02               # metres
SIDE = 640                # one strip, 12.8 m across the street and along it
PIECE, LAP = 80, 30       # pieces of 1.6 m share 60 cm with their neighbours
GROUND = 26, 41, 43, 46   # soil, hillside, planked street and lower town

# In the order of the strips. The street runs from one point to the next, away
# from the camera. Areas are corners in metres right of its axis and ahead of
# the camera: what to take, then what to leave out of it. `left` is the edge
# of the strip, and pieces may move `drift` metres across the street.
SURFACES = [
    # Front Street, 1878-82. Earth from the walk to the wall, with wagon tracks.
    dict(name='front', photo='A', street=[(-314.24, -130.62), (-315.08, -223.54)], left=-8, drift=.4,
         take=[[(-7.6, 21.6), (-1.2, 21.6), (.9, 27.2), (.8, 41), (-7.6, 41)]],
         leave=[[(-6.4, 29), (-5.5, 29), (-4.7, 36), (-4.2, 41), (-5.2, 41), (-6, 35)],  # cracks in the plate
                [(-4.5, 23.2), (-1.8, 23.2), (-1.8, 26.6), (-4.5, 26.6)],                # a dark stain
                [(-7.6, 24), (-6.8, 24), (-6.8, 27.8), (-7.6, 27.8)],                  # litter at the walk
                [(-.6, 24), (1.2, 24), (1.2, 30), (-.6, 30)]]),                         # the shadow of a tree
    # Cherry above Front, by 1888. Packed earth with stones and litter.
    dict(name='cherry', photo='Q', street=[(-318.92, -504.32), (-221.86, -505.12)], left=-6.4, drift=1.2,
         take=[[(-3.6, 38), (1.5, 37.6), (1.8, 42), (3.2, 43), (3.6, 58), (-3.8, 58), (-3.2, 50)]], leave=[]),
    # Commercial north of Main, 1877-81.
    dict(name='commercial', photo='N', street=[(-421.27, -678.49), (-361.81, -586.67)], left=-6.4, drift=.4,
         take=[[(-3.7, 11.4), (3.3, 11.6), (4.6, 17.4), (1.8, 18.7), (-1.2, 18.9), (-5, 17.6)]],
         leave=[[(-3.9, 10.9), (-2.9, 10.9), (-2.9, 12.3), (-3.9, 12.3)]]),              # the negative number
    # South Second, by 1877. Thin tracks that cross and part. The road of the
    # photograph lies 3.6 m west of the axis, and the strip is centred on it.
    dict(name='second', photo='P', street=[(-335.54, -733.1), (-278.56, -640.66)], left=-10, drift=1.2,
         take=[[(-7, 9.6), (-6.7, 8.4), (-2.6, 8.9), (-2, 11.6), (-3.4, 13.6), (-3.6, 16.8), (-1.4, 18), (-1.3, 22.5), (-5.4, 22.5), (-5.5, 17), (-6.2, 15), (-6.6, 13.4)]],
         leave=[]),
]
SECOND = [(-210.1, 314.37), (-210.8, 184.34)]
# The open lot side of Second below Pike in V, 1877-81. Rough grass.
VERGE = dict(name='verge', photo='V', street=SECOND, left=-6.4, drift=20, axis=True,
             take=[[(-9.6, 15.5), (-3.2, 15.5), (-3.2, 26), (-1.2, 45), (-.6, 57), (-9.6, 57)]], leave=[[(-10, 32), (-6, 32), (-7, 60), (-10, 60)]])
# The same street above Pike, where nothing hides the track. The middle of the
# track, right of the axis, at distances from Pine.
TRACK = dict(name='track', photo='V', street=[(-208.8, 440.85), (-210.1, 314.37)], left=-6.4, axis=True,
             take=[[(-8, 84), (4, 84), (4, 119), (-8, 119)]], leave=[])
MIDDLE = [(84, -1.35), (86, -1.5), (91, -1.6), (96, -1.95), (101, -2.4), (106, -1.75), (111, -1.7), (119, -1.65)]
HALF = 1.45               # metres from the middle to the edge of the track


def ground():
    model = town(0)
    level = np.isin(model.ink, GROUND) & (abs(model.normal[:, 2]) > .7)
    return Model(model.triangles[level], model.ink[level])


def heights(model, x, y):
    start = np.stack([x.ravel(), y.ravel(), np.full(x.size, 60)], -1).astype('f4')
    down = np.broadcast_to(np.array([0, 0, -1], 'f4'), start.shape).copy()
    hit = model.scene.run(start, down, query='INTERSECT', output=True)
    return np.where(hit['primID'] < 0, np.nan, 60-hit['tfar']).reshape(x.shape)


def plan(model, surface):
    """The photograph seen from straight above, far end at the top, and which
    of it to use. Also the position of its top left corner in metres."""
    corners = np.array([p for area in surface['take'] for p in area])
    left, near = corners.min(0)-.1
    right, far = corners.max(0)+.1
    across, ahead = np.meshgrid(np.arange(left, right, TEXEL), np.arange(far, near, -TEXEL))
    p, q = np.array(surface['street'])
    along = (q-p)/np.linalg.norm(q-p)
    side = np.array([along[1], -along[0]])
    camera = Camera(surface['photo'])
    # Distances run from the camera, or from the first point of the street.
    foot = 0 if surface.get('axis') else (camera.position[:2]-p)@along
    at = p+across[..., None]*side+(ahead+foot)[..., None]*along
    points = np.dstack([at, heights(model, at[..., 0], at[..., 1])])
    x, y, z = np.moveaxis((points-camera.position)@camera.axes.T, -1, 0)
    w, h = camera.size
    u, v = w/2+x*camera.focal/z-.5, h/2-y*camera.focal/z-.5
    seen = np.isfinite(u) & (z > 0) & (u > 1) & (v > 1) & (u < w-2) & (v < h-2)
    scan = Image.open(PUBLIC/f'survey/{photos[surface["photo"]]["j"]}.jpg').convert('L')
    picture = map_coordinates(np.asarray(scan, float), [np.where(seen, v, 0), np.where(seen, u, 0)], order=1)
    use = Image.new('1', seen.shape[::-1])
    draw = ImageDraw.Draw(use)
    for areas, fill in (surface['take'], 1), (surface['leave'], 0):
        for area in areas:
            draw.polygon([((a-left)/TEXEL, (far-b)/TEXEL) for a, b in area], fill=fill)
    return picture, np.asarray(use) & seen, (left, far)


def even(picture, use):
    """Take out light, shade and fading. The rest has mean 0 and spread 1."""
    def smooth(values, *metres):
        size = [m/TEXEL for m in metres]
        return gaussian_filter(values*use, size)/np.maximum(gaussian_filter(use.astype(float), size), 1e-6)
    tone = np.log(picture+12)
    tone = tone-smooth(tone, 1.5, 2.2)
    tone = tone/np.sqrt(smooth(tone**2, 1.2, 1.2)+1e-6)
    # Hold back specks and scratches that would show at every repeat.
    return 2.2*np.tanh(tone/2.2)


def cut(error):
    """Keep the side of a least-cost seam away from the first column."""
    cost = error.copy()
    for i in range(1, len(cost)):
        before = np.pad(cost[i-1], 1, constant_values=np.inf)
        cost[i] += np.minimum(np.minimum(before[:-2], before[1:-1]), before[2:])
    keep = np.zeros(cost.shape, bool)
    j = int(cost[-1].argmin())
    for i in range(len(cost)-1, -1, -1):
        keep[i, j:] = True
        if i:
            lo = max(0, j-1)
            j = lo+int(cost[i-1, lo:j+2].argmin())
    return keep


def quilt(tone, use, corner, surface, rng):
    """Piece together a strip that repeats, leaving every piece near its place across the street."""
    # Turned end for end along the street, the same ground serves twice.
    tones, uses = np.concatenate([tone, tone[::-1]]), np.concatenate([use, use[::-1]])
    holes = np.pad(np.cumsum(np.cumsum(~uses, 0), 1), ((1, 0), (1, 0)))
    whole = holes[PIECE:, PIECE:]-holes[:-PIECE, PIECE:]-holes[PIECE:, :-PIECE]+holes[:-PIECE, :-PIECE] == 0
    whole[len(tone)-PIECE+1:len(tone)] = False
    tops, lefts = np.nonzero(whole)
    places = corner[0]+lefts*TEXEL
    worn = np.zeros(len(tops))
    strip, filled = np.zeros((SIDE, SIDE)), np.zeros((SIDE, SIDE), bool)
    count = round(SIDE/(PIECE-LAP))
    for i in range(count*count):
        top, left = round((i//count)*SIDE/count), round((i % count)*SIDE/count)
        window = np.ix_(np.arange(top, top+PIECE) % SIDE, np.arange(left, left+PIECE) % SIDE)
        old, have = strip[window], filled[window]
        # The strip repeats across the street too. Beyond the photograph take its nearest edge.
        off = abs((places-surface['left']-left*TEXEL+SIDE*TEXEL/2) % (SIDE*TEXEL)-SIDE*TEXEL/2)
        near = np.nonzero(off <= max(surface['drift'], off.min()+surface['drift']))[0]
        near = rng.choice(near, min(4000, len(near)), replace=False)
        score = worn[near].copy()
        if have.any():
            y, x = np.nonzero(have)
            some = rng.choice(len(y), min(500, len(y)), replace=False)
            y, x = y[some], x[some]
            score += ((tones[tops[near][:, None]+y, lefts[near][:, None]+x]-old[y, x])**2).mean(1)
        k = near[score.argmin()]
        # Ground that has been used becomes a worse choice, so nothing shows up in a row.
        worn += .8*np.exp(-((tops-tops[k])**2+(lefts-lefts[k])**2)*TEXEL**2/.5)
        new = tones[tops[k]:tops[k]+PIECE, lefts[k]:lefts[k]+PIECE]
        error = (new-old)**2
        keep = np.ones((PIECE, PIECE), bool)
        middle = PIECE//2
        if have[middle, 0]:
            keep[:, :LAP] &= cut(error[:, :LAP])
        if have[middle, -1]:
            keep[:, -LAP:] &= cut(error[:, :-LAP-1:-1])[:, ::-1]
        if have[0, middle]:
            keep[:LAP] &= cut(error[:LAP].T).T
        if have[-1, middle]:
            keep[-LAP:] &= cut(error[:-LAP-1:-1].T)[:, ::-1].T
        blend = np.where(have, gaussian_filter(keep.astype(float), 2), 1)
        strip[window] = old*(1-blend)+new*blend
        filled[window] = True
    return (strip-strip.mean())/strip.std()


def beaten(model):
    """How worn the ground of a hill street is, 0 to 1, with the edges of the track in V."""
    picture, use, (left, far) = plan(model, TRACK)
    rows = far-np.arange(len(picture))*TEXEL
    middle = np.interp(rows, *np.array(MIDDLE).T)
    across = (np.arange(SIDE)-SIDE/2)*TEXEL
    y, x = np.mgrid[:len(picture), :SIDE]
    straight = map_coordinates(picture, [y, (middle[:, None]+across-left)/TEXEL], order=1, mode='nearest')
    straight = gaussian_filter(straight, .09/TEXEL)
    track = np.median(straight[:, abs(across) < .8], 1)[:, None]
    grass = np.median(straight[:, (abs(across) > 2) & (abs(across) < 3)], 1)[:, None]
    worn = ((straight-grass)/np.maximum(track-grass, 5)).clip(0, 1)
    # Planks and fences beyond the track are as pale as it is.
    worn = worn*(1-np.clip((abs(across)-HALF-.35)/.35, 0, 1))
    worn = np.maximum(worn, 1-np.clip((abs(across)-HALF+.75)/.4, 0, 1))
    # Lead the far end over into the near one.
    ends = 2.4
    n, fade = SIDE, round(ends/TEXEL)
    start = round((far-107.6)/TEXEL)  # a crease in the ground of the model crosses at 109 m
    strip = worn[start:start+n].copy()
    mix = np.linspace(0, 1, fade)[:, None]
    strip[:fade] = worn[start+n:start+n+fade]*(1-mix)+strip[:fade]*mix
    return strip


def cloud(rng, size):
    """Smooth variation that repeats with the strip, spread 1."""
    field = gaussian_filter(rng.standard_normal((SIDE, SIDE)), size/TEXEL, mode='wrap')
    return field/field.std()


# sRGB, from dark to pale: damp earth to dust, green shade to straw.
EARTH = [(58, 47, 37), (99, 83, 64), (135, 116, 90), (174, 155, 125)]
GRASS = [(38, 41, 24), (73, 74, 41), (112, 103, 60), (158, 140, 90)]


def tussocks(tone, rng):
    """Rough grass. V looks across it at a low angle, which draws every tuft
    out along the line of sight. Keep the tufts and their shade from V, and
    make up the blades."""
    tufts = gaussian_filter(tone, .13/TEXEL, mode='wrap')
    tufts /= tufts.std()
    blades = cloud(rng, .012)*.5+cloud(rng, .03)*.6+cloud(rng, .07)*.5
    return .75*tufts+blades*(.5+.12*np.clip(tufts, -2, 2))


def clods(tone, rng):
    """Trodden earth. The low sight lines draw stones out along the street too.
    Keep ruts and worn bands from the photograph and make up round clods."""
    bands = gaussian_filter(tone, .07/TEXEL, mode='wrap')
    lumps = cloud(rng, .012)*.4+cloud(rng, .025)*.6+cloud(rng, .055)*.6
    return .62*bands/bands.std()+.22*tone+.5*lumps


def paint(tone, ramp):
    return np.stack([np.interp(tone, [-2, -.5, .6, 2.2], c) for c in zip(*ramp)], -1)


def main():
    model = ground()
    rng = np.random.default_rng(1878)
    strips = {}
    if 'plans' in sys.argv:
        (BUILD).mkdir(exist_ok=True)
        for surface in [*SURFACES, VERGE, TRACK]:
            picture, use, _ = plan(model, surface)
            Image.fromarray((picture*np.where(use, 1, .35)).clip(0, 255).astype('u1')).save(BUILD/f'road-{surface["name"]}.png')
    for surface in [*SURFACES, VERGE]:
        picture, use, corner = plan(model, surface)
        strips[surface['name']] = quilt(even(picture, use), use, corner, surface, rng)
        print(f'{surface["name"]}: {photos[surface["photo"]]["title"]} ({surface["photo"]}), {use.sum()*TEXEL**2:.0f} m² of ground')
    worn = beaten(model)
    layers = []
    damp = cloud(rng, .9)
    earth = paint(.9*clods(strips['second'], rng)+.3+.25*damp, EARTH)
    verge = tussocks(strips['verge'], rng)
    # The edges fray with the grass.
    bare = (worn+.22*verge*4*worn*(1-worn)).clip(0, 1)
    bare = bare*bare*(3-2*bare)
    grass = paint(verge+.3*cloud(rng, 1.3), GRASS)
    layers.append(grass+(earth-grass)*bare[..., None])
    layers.append(np.repeat(255*bare[..., None], 3, -1))
    for name in 'front', 'cherry', 'commercial', 'second':
        layers.append(paint(.85*clods(strips[name], rng)+.25*cloud(rng, .9), EARTH))
    Image.fromarray(np.concatenate(layers).clip(0, 255).round().astype('u1')).save(PUBLIC/'roads.jpg', quality=82, optimize=True, subsampling=2)


if __name__ == '__main__':
    main()
