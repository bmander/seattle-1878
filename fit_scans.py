"""Small filmstrip previews and native pixel dimensions for the fitting tool."""
from pathlib import Path
from PIL import Image
import json

root=Path('public/survey')
out=root/'thumb'
out.mkdir(exist_ok=True)
sizes={}
for q in json.loads((root/'controls.json').read_text())['photos']:
 with Image.open(root/(str(q['j'])+'.jpg')) as im:
  sizes[q['letter']]=im.size
  im.thumbnail((248,170))
  im.convert('RGB').save(out/(q['letter']+'.jpg'), quality=78)
(out/'sizes.json').write_text(json.dumps(sizes,indent=1)+'\n')
