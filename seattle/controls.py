"""What the survey gives before anything is built, read from public/survey/ and data/."""
import json
import numpy as np
from seattle.paths import DATA, PUBLIC
survey=json.loads((PUBLIC/'survey/controls.json').read_text())
fits=json.loads((PUBLIC/'survey/facades.json').read_text())
CP={q['i']:np.array(q['xyz']) for p in reversed(survey["photos"]) for q in p['marks']}
# Surveyed points that belong to a building fitted to photographs follow it.
CP|={int(i):np.array(p) for i,p in json.loads((DATA/'cameras.json').read_text())['points'].items()}
streets=json.loads((PUBLIC/'survey/streets.json').read_text())
