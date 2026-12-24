"""The camera of BY, from the houses right below it.

    python3 -m seattle.fits.fit_valley

Viewfinder placed the camera with points across the valley. It stood 9 m south of
the tower of the school. The corners of the houses in front of the school, as the
Sanborn map of 1888 draws them, say how far away it was. They count across the
print only, since the height of their ground was what this picture had to give.
The north side of the tower holds the camera: Judkins stood in its opening.
"""
import json

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

from seattle.cameras import store
from seattle.paths import DATA

LETTER = 'BY'
# Plan of 1888, height in the picture, column of the scan 1400 wide.
CORNERS = [
    ('stable, southwest', 215.15, -182.5, 17.8, 368), ('stable, southeast', 222.2, -182.6, 17.5, 500),
    ('605 Spring, end of the back row', 213.2, -176.3, 20.8, 343), ('605 Spring, southeast', 204.0, -165.2, 22, 182),
    ('605 Spring, southwest', 195.2, -165.2, 22, 39), ('605 Spring, northeast', 204.0, -155.2, 22, 197),
    ('605 Spring, kitchen', 196.95, -173.0, 20.5, 52), ('tool house, southwest', 209.35, -158.5, 18, 280),
    ('tool house, southeast', 213.8, -158.5, 18, 344), ('614 Madison, southwest', 229.9, -211.8, 21, 792),
    ('614 Madison, southeast', 235.7, -211.8, 21, 910), ('1005 1/2 Seventh, southwest', 229.9, -197.5, 21.5, 697),
    ('615 Spring, southwest', 233.0, -164.0, 21, 612), ('614 Spring, southwest', 230.0, -112.2, 16, 493),
    ('1106 Seventh, southwest', 290.2, -109.8, 14, 1050),
]
# Middle of the north gable of the school and the column and row of its crest.
CREST = (210, -255.6, 35.4), (217, 523)
# The camera stands just inside the north side of the tower.
OPENING = -274.0
# Marks of the survey that lie on nothing one can name in the scan.
ASTRAY = {187}


class Later:
    """A photograph of the later town with a correction, as cameras.py applies it."""
    def __init__(self, record, correction=None):
        self.record, self.correction = record, np.zeros(7) if correction is None else np.asarray(correction, float)
        self.position = np.array(record['cam'])+self.correction[:3]
        self.axes = Rotation.from_rotvec(self.correction[3:6]).as_matrix()@np.array(record['axes'])
        self.size = np.array(record['size'], float)
        self.focal = self.size[0]/(2*np.tan(np.radians(record['fov']/2)))*np.exp(self.correction[6])

    def project(self, points):
        x, y, z = self.axes@(np.atleast_2d(points)-self.position).T
        return self.size/2+self.focal*np.stack([x/z, -y/z], -1)

    def strays(self):
        """Errors at the marks of the survey, in pixels at 900 wide."""
        marks = self.record['marks']
        return (self.project([m['xyz'] for m in marks])-[self.size*m['obs'] for m in marks])*900/self.size[0]

    def uncorrected(self):
        return Later(self.record)

    def miss(self):
        return float(np.sqrt(np.mean(np.sum(self.strays()**2, 1))))


def solve(record):
    keep = [m['i'] not in ASTRAY for m in record['marks']]
    # Crockett Point is a guess along a far shore.
    loose = np.array([12. if m['i'] == 144 else 4. for m in record['marks']])[keep]
    plan, columns = np.array([c[1:4] for c in CORNERS]), np.array([c[4] for c in CORNERS])

    def errors(p, prior=True):
        camera = Later(record, p)
        marks = camera.strays()[keep]*record['size'][0]/900/loose[:, None]
        crest = (camera.project(CREST[0])[0]-CREST[1])/6
        held = [p[0]-.4, p[2]/5, p[6]/.05, (camera.position[1]-OPENING)/.02 if prior else 0]
        return np.concatenate([(camera.project(plan)[:, 0]-columns)/5, marks.ravel(), crest, held])
    found = least_squares(errors, np.zeros(7), loss='soft_l1')
    spread = np.sqrt(np.diag(np.linalg.inv(found.jac.T@found.jac)))
    # How deep the camera stands in the opening is known to half a metre.
    spread[1] = .5
    return found.x, spread


def main():
    record = next(q for q in json.loads((DATA/'later/photographs.json').read_text())['photos'] if q['letter'] == LETTER)
    found, spread = solve(record)
    camera = Later(record, found)
    for name, *place, column in CORNERS:
        print(f'{name:32} {camera.project(place)[0, 0]-column:6.1f} px across')
    for m, (across, down) in zip(record['marks'], camera.strays()):
        print(f"{m['name'][:32]:32} {across:6.1f} {down:6.1f}")
    print('at', camera.position.round(2).tolist(), 'correction', found.round(5).tolist())
    store({LETTER: camera}, {LETTER: spread}, {})


if __name__ == '__main__':
    main()
