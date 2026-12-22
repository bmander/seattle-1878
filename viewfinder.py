"""The calibrated Viewfinder cameras, shared by the photo fits and studies.

Poses and lenses stay fixed. Each photo looks along its third axis, with
the first two pointing right and up across the print. Scene coordinates are
metres. Pixels run right and down from the top left corner of the scan.
"""
import json
from math import radians, tan
from pathlib import Path
import numpy as np

survey = Path(__file__).resolve().parent/'public/survey'
photos = {q['letter']:q for q in json.loads((survey/'controls.json').read_text())['photos']}
# Width and height of the distributed scans, written by fit_scans.py.
sizes = json.loads((survey/'thumb/sizes.json').read_text())


def dated(letter):
    """The years a photograph may have been taken."""
    first, last = [d and d[:4] for d in (photos[letter]['window'].get(f'captured_at_{k}') for k in ('lower', 'upper'))]
    return first if first == last else f'{first}-{last[2:]}' if first and last else f'{first} or later' if first else f'by {last}' if last else 'undated'


def project(letter, points, width=None):
    """Pixel positions of one point or a list of points.

    Use the distributed scan, or a copy resized to a given width.
    """
    q = photos[letter]
    w,h = sizes[letter] if width is None else (width,width/q['aspect'])
    x,y,z = np.array(q['axes'])@(np.array(points)-q['cam']).T
    return np.array([w/2,h/2])+np.stack([x,-y],axis=-1)*w/(2*z[...,None]*tan(radians(q['fov']/2)))


def sight(letter, u, v, x):
    """Follow the bearing of a scan pixel to a north-south plane at scene x."""
    q = photos[letter]
    w,h = sizes[letter]
    f = w/(2*tan(radians(q['fov']/2)))
    a,b,c = q['cam']
    dx,dy,dz = [i*(u-w/2)+j*(h/2-v)+k*f for i,j,k in zip(*q['axes'])]
    return x, b+(x-a)*dy/dx, c+(x-a)*dz/dx
