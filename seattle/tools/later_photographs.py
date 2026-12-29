"""Bring the later photographs of Viewfinder into the walk as viewpoints.

usage: python3 -m seattle.tools.later_photographs WORLD.json FOLDER
       python3 -m seattle.tools.later_photographs captions

WORLD.json is the reply of /api/stations/<any station>/world, and FOLDER holds
the scans by the id of the photograph. The poses are those of Viewfinder and
are not refitted here. data/later/photographs.json receives them with the points
seen in each, and public/survey/later the scans, at most 1800 pixels wide.
Names, dates in words and notes come from data/later/captions.json, by letter.
A "pose" there takes the place of that of Viewfinder, see fit_columbia.py. It can have a
`centre`, where a lens that was raised points on the scan, in shares of its width and height.
With `captions` only the words and the poses of that file are brought up to date.
Entries with `localFit` have cameras solved here and stay as they are.

The photographs of 1878 stay in public/survey/controls.json, where the
buildings of the walk were measured from them.
"""
import json
import sys
from math import cos, degrees, radians, sin
from pathlib import Path

import numpy as np
from seattle.paths import DATA, PUBLIC

LAT, LNG = 47.60791294304874, -122.33430300313955
GRID = np.array([[cos(radians(32.5)), sin(radians(32.5)), 0], [-sin(radians(32.5)), cos(radians(32.5)), 0], [0, 0, 1]])


def scene(lat, lng, alt):
    return GRID@[(lng-LNG)*75191, (lat-LAT)*111182, alt-55]


def axes(az, tilt, roll):
    """Right, up and forward of the print in the grid of the walk."""
    forward = np.array([-sin(az)*cos(tilt), cos(az)*cos(tilt), sin(tilt)])
    level = np.array([cos(az), sin(az), 0])
    right = cos(roll)*level+sin(roll)*np.cross(level, forward)
    return np.array([right, np.cross(right, forward), forward])@GRID.T


def placed(q, pose):
    """A photograph with another camera, and its marks as that one sees them."""
    turn, cam = axes(*(pose[k] for k in ('az', 'tilt', 'roll'))), np.array(pose['cam'])
    half = np.tan(radians(pose['fov']/2))
    u, v = pose.get('centre', (.5, .5))
    lng, lat, alt = GRID.T@cam/[75191, 111182, 1]+[LNG, LAT, 55]
    marks = []
    for m in q['marks']:
        x, y, z = turn@(m['xyz']-cam)
        fit = np.array([u+x/z/half/2, v-y/z/half/2*q['aspect']])
        err = 900*np.hypot(*(fit-m['obs'])/[1, q['aspect']])
        marks.append(m | dict(fit=fit.round(5).tolist(), err=round(float(err), 2)))
    return q | dict(lat=float(lat), lng=float(lng), alt=float(alt), **{k: pose[k] for k in ('az', 'tilt', 'roll', 'fov')},
                    cam=cam.round(3).tolist(), axes=np.round(turn, 7).tolist(), marks=marks, **({'centre': [u, v]} if 'centre' in pose else {}),
                    rms=round(float(np.sqrt(np.mean([m['err']**2 for m in marks]))), 2) if marks else None)


def stored():
    return json.loads((DATA/'later/photographs.json').read_text())['photos']


def write(out):
    text = ',\n'.join('  '+json.dumps(q, ensure_ascii=False) for q in out)
    (DATA/'later/photographs.json').write_text('{"photos": [\n'+text+'\n]}\n')


def recaption():
    captions = json.loads((DATA/'later/captions.json').read_text())
    out = []
    for q in stored():
        if q.get('localFit'):
            out.append(q)
            continue
        c = captions[q['letter']]
        if 'drop' in c:
            # Marks left out, each with its reason: the number of the point, and why.
            q = q | dict(marks=[m for m in q['marks'] if str(m['i']) not in c['drop']])
        if 'marks' in c:
            # Corners that a fit of our own has read in the scan. They need a "pose", which says how far off they are.
            q = q | dict(marks=[m for m in q['marks'] if m['i'] > 0]+c['marks'])
        if 'pose' in c:
            q = placed(q, c['pose'])
        if 'lift' not in c:
            q['notes'] = c['notes']
        head = {k: q[k] for k in ('letter', 'j', 'title', 'notes', 'dated')} | {k: c[k] for k in ('title', 'dated')}
        head |= {k: c[k] for k in ('near', 'lift') if k in c}
        out.append(head | {k: v for k, v in q.items() if k not in head and k not in ('near', 'lift')})
    write(out)


def view(world, photo):
    """One photograph of Viewfinder in the form of controls.json."""
    s = next(s for s in world['stations'] if s['id'] == photo['station_id'])
    turn = axes(photo['photo_az'], photo['photo_tilt'], photo['photo_roll'])
    cam, half = scene(s['lat'], s['lng'], s['alt']), np.tan(photo['size_rad']/2)
    marks, points = [], {c['id']: c for c in world['control_points']}
    # The numbers of the points in the survey of 1878, so that corrected places count here too.
    number = {p['id']: p['i'] for p in json.loads((DATA/'source-index.json').read_text())['points']}
    for m in world['image_measurements']:
        if m['photo_id'] != photo['id']:
            continue
        c = points[m['control_point_id']]
        if c['est_lat'] is None:
            continue
        # Viewfinder counts heights from the foot of the print.
        u, v = m['u'], 1-m['v']
        xyz = scene(c['est_lat'], c['est_lng'], c['est_alt'])
        x, y, z = turn@(xyz-cam)
        fit = [.5+x/z/half/2, .5-y/z/half/2*photo['aspect']]
        err = 900*np.hypot(fit[0]-u, (fit[1]-v)/photo['aspect'])
        marks.append(dict(i=number[c['id']], name=c['description'], id=c['id'], xyz=np.round(xyz, 3).tolist(), obs=[round(u, 5), round(v, 5)],
                          fit=np.round(fit, 5).tolist(), err=round(float(err), 2), modeled=False))
    return dict(station=s['id'], photo=photo['id'], window=s['derived_window'], lat=s['lat'], lng=s['lng'], alt=s['alt'],
                az=photo['photo_az'], tilt=photo['photo_tilt'], roll=photo['photo_roll'], fov=degrees(photo['size_rad']), aspect=photo['aspect'],
                cam=np.round(cam, 3).tolist(), axes=np.round(turn, 7).tolist(), marks=marks,
                rms=round(float(np.sqrt(np.mean([m['err']**2 for m in marks]))), 2) if marks else None,
                source='https://viewfinder.bmander.com/api/'+photo['blob_path'])


def main():
    if sys.argv[1:] == ['captions']:
        return recaption()
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    world, folder = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2])
    photos = {p['id']: p for p in world['photos']}
    out, scans = [], PUBLIC/'survey/later'
    # Those that Viewfinder does not have come from fits of their own, such as fit_kikisoblu.py.
    own = [q for q in stored() if q.get('localFit')]
    scans.mkdir(exist_ok=True)
    for letter, c in json.loads((DATA/'later/captions.json').read_text()).items():
        q = view(world, photos[c['photo']])
        if 'pose' in c:
            q = placed(q, c['pose'])
        with Image.open(folder/c['photo']) as im:
            im = im.convert('RGB')
            im.thumbnail((1800, 1800))
            im.save(scans/(letter+'.jpg'), quality=84, optimize=True)
            size = im.size
            im.thumbnail((248, 170))
            im.save(PUBLIC/'survey/thumb'/(letter+'.jpg'), quality=78)
        if 'lift' in c:
            # The ground of the walk is higher here than the camera was.
            q['cam'][2], q['alt'] = round(q['cam'][2]+c['lift'], 3), q['alt']+c['lift']
            c['notes'] += f" The ground of the scene is higher here than in the picture, so this view is raised by {c['lift']} m."
        out.append({'letter': letter, 'j': 'later/'+letter, 'title': c['title'], 'notes': c['notes'], 'dated': c['dated'], **{k: c[k] for k in ('near', 'lift') if k in c}, 'size': size, **q})
    write(out+own)
    print(len(out), 'photographs,', sum(f.stat().st_size for f in scans.glob('*.jpg'))//10**6, 'MB')


if __name__ == '__main__':
    main()
