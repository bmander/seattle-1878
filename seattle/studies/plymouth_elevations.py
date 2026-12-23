"""Local elevation study of first Plymouth as Olympic Hall. Run from repo root.

These are small crops with unknown camera centres and shifted principal
points. Use them to estimate proportions, never to anchor the shared map.
Source links in docs/research/plymouth-church.md. Crop = (left, top, width, height) in the published
scan. Each hand pick is in pixels of the corresponding resized detail.

    Second and Spring, 1280 × 871      (0,32,310,500)      -> 589 × 950
    Margaret Conn,     4061 × 3545    (960,480,827,842)   -> 496 × 505
    Germania Hall,     1000 × 662     (782,233,218,270)   -> 501 × 621

All heights below the fixed finial are positive drops in metres.
"""
from math import sin, cos, radians

import numpy as np
from scipy.optimize import least_squares

from seattle.fits import fit_plymouth as church
from seattle.builders.plymouth_church import dimensions, floor_drop

# w/s = belfry peaks, sw/nw/se = cornice corners. Vent sills are picked
# at their two ends, glass at apex and both spring points. On obscured
# vertical pilasters only the horizontal position can be measured.
photos = ['Second and Spring', 'Conn parade', 'Germania Hall']
observations = [
    dict(peak=(130,134), w=(264,95), s=(438,112), sw=(353,175), nw=(189,204),
         se=(513,247), wel=(271,290), wer=(312,278), sel=(401,282), ser=(439,297),
         wt=(291,159), st=(420,177), band=(358,362), bandse=(485,401),
         glass=(161,482), gl=(130,533), gr=(193,523), fin=(156,450),
         pil=(239,390), edge=(485,381), left=(63,446)),
    dict(peak=(171,91), w=(245,34), s=(396,24), sw=(299,94), nw=(196,150),
         se=(479,137), wel=(250,218), wer=(276,201), sel=(356,189), ser=(403,197),
         st=(379,87), pil=(225,232), edge=(444,259), left=(127,375), capS=(100,210)),
    dict(peak=(360,139), w=(460,181), nw=(399,225), glass=(345,366),
         gl=(327,394), gr=(360,396), fin=(345,346), tg=(447,386), tgl=(437,406),
         tgr=(454,406), cap=(282,185), capN=(236,199), post=(277,313),
         sash=(130,437), left=(311,321), pil=(410,354)),
]
# Projection of the tower centre 10 m below the finial, pixels per
# metre there, azimuth, lens elevation, roll, range and vertical offset.
camera_prior = np.array([[351,184,55,46,0,0,43,17],
                         [300,111,54,61,0,1,40,17],
                         [428,226,34,-55,0,-1,50,15]])
camera_scale = [80,80,13,15,2.5,1.8,24,4]
labels = ['cornice', 'belfry peak', 'vent sill', 'vent height', 'vent width',
          'belt', 'nave head', 'nave centre', 'nave width', 'nave arch rise',
          'tower head', 'tower width', 'north cap', 'north span']
# Prior dimensions from the first detailed model (0c5b9e1). The weak
# priors limit drift where parts of the building are hidden by shops.
prior = np.array([9.76,7.79,11.1,2.22,1.04,13.72,13.99,4.41,2.04,1.142,
                  14.64,1.32,10.13,2.60])
scale = [.6,.45,.5,.4,.25,.6,.85,.35,.35,.26,.65,.25,.75,.42]


def built():
    ridge, _, bell, _ = dimensions
    _, centre, sill, width, height = church.west_lights['Nave']
    _, _, tsill, twidth, theight = church.west_lights['Tower']
    return np.array([
        bell+church.cornice_drop, bell+church.gable_drop, bell+church.vent_drop,
        church.vent_height, church.vent_width, bell+church.belt_drop,
        floor_drop-sill-height, centre, width, width*church.arch_ratio/2,
        floor_drop-tsill-theight, twidth, ridge+church.cap_drop-church.cap_thickness,
        church.plan[2][3],
    ])


def landmarks(params, previous=False):
    b, p, v, h, m, belt, head, y, w, rise, top, u, cap, span = params
    radius, depth, back, arch = (1.80, 1.91, 2.60, .56) if previous else (
        church.cornice_radius, church.gable_depth, church.cap_depth, church.arch_ratio/2)
    return dict(
        peak=(-1.05,4.8,-8.43), w=(-depth,0,-p), s=(0,-depth,-p),
        sw=(-radius,-radius,-b), nw=(-radius,radius,-b), se=(radius,-radius,-b),
        wel=(-1.69,m/2,-v), wer=(-1.69,-m/2,-v), sel=(-m/2,-1.69,-v),
        ser=(m/2,-1.69,-v), wt=(-1.69,0,-v+h), st=(0,-1.69,-v+h),
        band=(-1.68,-1.68,-belt), bandse=(1.68,-1.68,-belt),
        glass=(-.75,y,-head), gl=(-.75,y+w/2,-head-rise),
        gr=(-.75,y-w/2,-head-rise), fin=(-.86,y,-head+.42),
        tg=(-1.65,0,-top), tgl=(-1.65,u/2,-top-u*arch), tgr=(-1.65,-u/2,-top-u*arch),
        cap=(-1.96,9.91,-cap), capS=(-1.96,9.19-span,-cap), capN=(-1.24+back,9.91,-cap),
        post=(-1.65,9.55,-belt), sash=(3.04,10.35,-16.78), left=(-.75,9.55-span,-belt),
        pil=(-1.6,1.6,-13.7), edge=(1.6,-1.6,-13.7))


def project(camera, xyz):
    x0, y0, size, azimuth, pitch, roll, distance, height = camera
    a, p, r = map(radians, (azimuth, pitch, roll))
    x, y, z = np.array(xyz).T
    z = z+10
    u = sin(a)*x-cos(a)*y
    d = cos(a)*x+sin(a)*y
    q = distance*cos(p)+height*sin(p)
    dz = cos(p)*d+sin(p)*z
    # Recover the shifted projection from the reference point.
    f = size*q/(q+dz)
    v = sin(p)*d-cos(p)*z-(distance*sin(p)-height*cos(p))*dz/q
    return np.array([x0+f*(u*cos(r)-v*sin(r)), y0+f*(u*sin(r)+v*cos(r))]).T


def residuals(camera, photo, points):
    diff = project(camera, [points[k] for k in photo])-list(photo.values())
    for key, offset in zip(photo, diff):
        if key in ('pil','edge'):
            offset[1] = 0
    return diff


def fit(fixed=None, previous=False):
    # Fit the same camera parameters independently for each comparison.
    # A free fit estimates common architectural dimensions in all views.
    weak = {'capN','cap','sash','left','band','bandse','post'}
    def objective(x):
        points = landmarks(x[24:] if fixed is None else fixed, previous)
        result = []
        for i, camera in enumerate(x[:24].reshape(3,8)):
            photo = observations[i]
            offsets = residuals(camera, photo, points)
            weights = np.array([9 if k in weak else 5 for k in photo])
            result.extend((offsets/weights[:,None]).ravel())
            result.extend((camera-camera_prior[i])/camera_scale)
        if fixed is None:
            result.extend((x[24:]-prior)/scale)
        return result

    start = camera_prior.ravel()
    lower = np.tile([-np.inf]*6+[20,11],3)
    if fixed is None:
        start = np.r_[start,prior]
        lower = np.r_[lower,np.zeros_like(prior)]
    result = least_squares(objective,start,loss='soft_l1',bounds=(lower,np.inf))
    if not result.success:
        raise RuntimeError(result.message)
    return result.x[:24].reshape(3,8), result.x[24:] if fixed is None else fixed


if __name__ == '__main__':
    _, estimate = fit()
    current = built()
    print('Metres                         prior   estimate  model')
    for key, old, guess, actual in zip(labels, prior, estimate, current):
        print(f'{key:28} {old:6.2f}    {guess:6.2f}  {actual:6.2f}')
    print('Median residual in detail pixels, in sample, with cameras refitted')
    for previous, values in [(True, prior), (False, current)]:
        cameras, _ = fit(values, previous)
        for name, camera, photo in zip(photos, cameras, observations):
            errors = residuals(camera, photo, landmarks(values, previous))
            median = np.median(np.linalg.norm(errors,axis=1))
            print('Prior' if previous else 'Built', name, round(median,1))
