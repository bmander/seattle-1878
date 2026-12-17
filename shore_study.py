"""Rebuild the standalone AY / AC comparison after running town.py."""
import base64
import gzip
import io
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

from union_shore import roofs

survey = Path('public/survey')
photos = {q['letter']:q for q in json.loads((survey/'controls.json').read_text())['photos']}
city = json.load(gzip.open('public/coast/index.gz'))
sites = {s['id']:s for s in city['inventory']}
colors = dict(zip(roofs,['#ffbf5a','#76edbb','#82d9ff','#ff8987','#fff8a8']))

def photo(letter,box,caption):
    q = photos[letter]
    image = Image.open(survey/(str(q['j'])+'.jpg')).convert('RGB')
    w,h = image.size
    focal = w/(2*math.tan(math.radians(q['fov']/2)))
    def project(p):
        a,b,d = np.array(q["axes"])@(np.array(p)-q['cam'])
        return np.array([w/2-box[0],h/2-box[1]])+np.array([a,-b])*focal/d
    crop = image.crop(box)
    data = io.BytesIO()
    crop.save(data,format='PNG')
    url = 'data:image/png;base64,'+base64.b64encode(data.getvalue()).decode()
    scale = 960/crop.width
    svg = f'<svg aria-hidden="true" viewBox="0 0 960 {crop.height*scale}">'
    for name,(_,eave,peak,_) in roofs.items():
        x,y,length,width,_ = sites[name]['parts'][0]
        a,r = x-length/2-.24,width/2+.24
        e = eave-.24*(peak-eave)/(width/2)
        pts = [scale*project(p) for p in ((a,y-r,e),(a,y,peak),(a,y+r,e),(a,y,peak),
                                          (2*x-a,y,peak),(2*x-a,y-r,e),(a,y-r,e))]
        line = ' '.join('%.1f,%.1f'%tuple(p) for p in pts)
        u,v = pts[1]
        svg += f'<g class="{name}" fill="{colors[name]}" stroke="{colors[name]}"><polyline fill="none" stroke-width="2.6" points="{line}"/>'
        svg += f'<text x="{u:.1f}" y="{v-14:.1f}" fill="{colors[name]}">{name}</text></g>'
    return f'''<figure><div class="scan"><img alt="Waterfront crop from {letter}" src="{url}">{svg}</svg></div>
    <figcaption><a href="{q['source']}">{letter} · full photograph</a> &nbsp; {caption}</figcaption></figure>'''

def plan():
    s=city['strand']
    def xy(x,y):return (x+445)*4, (205-y)*4
    def points(items):return ' '.join('%.1f,%.1f'%xy(*p) for p in items)
    def rect(x,y,w,h,color):
        a,b=xy(x,y+h)
        return f'<rect x="{a}" y="{b}" width="{4*w}" height="{4*h}" fill="{color}"/>'
    svg='<svg viewBox="0 0 740 600" role="img" aria-label="Plan from the Denny house on Front down to the west shore">'
    svg+=rect(-445,55,185,150,'#325361')
    for z,col in [(-54.65,'#e0cba7'),(-53.2,'#c0b28d'),(-50,'#a1a786'),(-45,'#899980'),(-40,'#788d7b'),(-35,'#657f70')]:
        line=[]
        for y,row in zip(s['ys'],s['grid']):
            if 52<=y<=206:
                # Keep the first upward crossing to draw the outer contour.
                x=-325
                for i,(a,b) in enumerate(zip(row,row[1:])):
                    if a<z<=b:
                        x=s['xs'][i]+(z-a)*(s['xs'][i+1]-s['xs'][i])/(b-a)
                        break
                line.append((x,y))
        svg+=f'<polygon fill="{col}" points="{points(line+[(-260,206),(-260,52)])}"/>'
    svg+=rect(-319,55,20.12,150,'#cec4ab')
    for a,b,c,d,*_ in s['decks']:
        if d>=55:svg+=rect(a,c,b-a,d-c,'#5c493a')
    route=[(-299,154),*s['path'],(-399,130),(-400,122),(-391,110),(-375,97),(-374,79),(-393,79.6),(-408,80)]
    svg+=f'<polyline stroke="#7d3931" fill="none" stroke-width="5" stroke-linejoin="round" stroke-dasharray="10 5" points="{points(route)}"/>'
    for x,y,w,h,_ in sites['S260']['parts']:svg+=rect(x-w/2,y-h/2,w,h,'#142f37')
    for name,(dx,dy) in zip(roofs,[(-67,25),(-66,-18),(0,-36),(42,9),(-45,-21)]):
        x,y,w,h,_=sites[name]['parts'][0]
        svg+=rect(x-w/2,y-h/2,w,h,colors[name])
        a,b=xy(x,y)
        svg+=f'<path d="M{a} {b}l{dx} {dy}" stroke="#172f30" stroke-width="2"/><text x="{a+dx}" y="{b+dy+7}">{name}</text>'
    return svg+'''<text x="540" y="277" transform="rotate(-90 540 277)">Front Street</text>
    <text x="646" y="184">Denny</text><text x="642" y="284">S260</text>
    <text x="100" y="288" transform="rotate(-77 100 288)">Elliott Bay</text>
    <path d="M30 554h100m-100 -6v12m100 -12v12M39 87l20 -32 -14 8m14 -8 -1 16" stroke="white" stroke-width="3" fill="none"/>
    <text x="80" y="537">25 m</text><text x="67" y="46">N</text></svg>'''

doc='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Below Front Street · Seattle 1878</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f6f2e9;color:#1c3237;font:18px/1.5 Georgia,serif;max-width:1080px;padding:32px 5% 60px}
header,button,small{font:700 13px system-ui;letter-spacing:.06em}header{color:#805132;text-transform:uppercase;border-bottom:1px solid #9f998c;padding-bottom:15px}
h1,h2{font-weight:400;letter-spacing:-.03em;line-height:1.1;margin:.6em 0 .3em}h1{font-size:clamp(42px,6vw,70px)}h2{font-size:31px}p{max-width:69ch}a{color:#15635d}
figure{margin:0 0 22px}figcaption{font-size:16px;margin-top:7px}img,svg{display:block;width:100%}.scan{position:relative}.scan svg{position:absolute;inset:0}
text{font:700 21px system-ui;stroke:#18333b;stroke-width:5;paint-order:stroke;text-anchor:middle;fill:white}.scan text{fill:inherit;font-size:22px}
nav{display:flex;gap:6px;flex-wrap:wrap;background:#f6f2e9;position:sticky;top:0;z-index:2;padding:12px 0}
button{padding:9px 11px;border:1px solid #1c4545;background:none;color:#1c4545;border-radius:4px;cursor:pointer}
button[aria-pressed=true]{color:white;background:#1c4545}button:focus-visible{outline:3px solid #c25b37}
article{display:grid;grid-template-columns:1.4fr 1fr;align-items:center;gap:24px;border-top:1px solid #9f998c;padding-top:18px}article p{font-size:16px}
@media(max-width:700px){article{display:block}body{padding:20px 4%}button{padding:9px 8px;font-size:12px}.scan text{font-size:28px}}
</style>
<header>Seattle · 1878 &nbsp; / &nbsp; Waterfront study</header><main>
<h1>Below Front Street</h1>
<p>From the bluff opposite the Denny house near Union, the ground drops about 22 metres to the beach. The small roofs below the trees are easiest to separate in the view from the dock. Select a roof to trace it in both photographs.</p>
<nav aria-label="Show roof outlines">'''
for key,label in [('all','All roofs'),('off','Photo only')]+[(s,s) for s in roofs]:
    doc+=f'<button data-key="{key}" aria-pressed="{str(key=="all").lower()}">{label}</button>'
doc+='''</nav><div id="note" aria-live="polite"></div>'''
doc+=photo('AY',(35,215,225,314),'The pale roof behind the low gable is S443. Smoke rises over the darker building to its right.')
doc+=photo('AC',(737,426,973,533),'The bright tip of the low gable is visible again. The outlines farther right are tentative, especially where the roofs overlap.')
doc+='''<article><figure>'''+plan()+'''<figcaption>The dashed line follows the modeled walk. The shaded bands show the estimated slope.</figcaption></figure>
<div><h2>Reading the bank</h2><p>The 1875 Harris map labels the Denny block. The 1884 Sanborn sheet ends near Front opposite the house. The 1888 plan shows a bend in the shore below Union, after years of waterfront construction.</p>
<p>The outlines use the Viewfinder camera poses. They show how five estimated buildings project into each scan. With both views looking north, several positions along the shore can give a similar match. No new survey points are implied.</p>
<p>The footpath, rails, landing, planting and individual openings are conjectural.</p>
<p><a href="https://spl.contentdm.oclc.org/digital/collection/p16118coll2/id/77">Harris 1875</a> · <a href="https://www.loc.gov/item/sanborn09315_001/">Sanborn 1884</a> · <a href="https://www.loc.gov/item/sanborn09315_002/">Sanborn 1888</a></p></div></article></main>
<script>const notes='''+json.dumps({s:sites[s]['notes'] for s in roofs})+''';
for(const button of document.querySelectorAll("button"))button.onclick=()=>{
 const id=button.dataset.key;
 for(const b of document.querySelectorAll("button"))b.setAttribute("aria-pressed",b===button);
 for(const g of document.querySelectorAll(".scan g"))g.style.display=id==="all"||g.classList.contains(id)?"":"none";
 document.getElementById("note").textContent=notes[id]||"";
};</script></html>'''
Path("public/research/Front-Beach.html").write_text(doc)
