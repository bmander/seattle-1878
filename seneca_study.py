"""Project the baked Seneca buildings on the local survey scans and Sanborn layer."""
import base64
import gzip
import io
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

from seneca import ROOFS, TRANSVERSE

survey = Path('public/survey')
city = json.load(gzip.open('public/coast/index.gz'))
sites = {s['id']:s for s in city['inventory'] if s['id'] in ROOFS}
photos = {p['letter']:p for p in json.loads((survey/'controls.json').read_text())['photos']}
colors = dict(zip(ROOFS, ['#ffbf50','#82f2fc','#9ce78a','#ff9fb6']))


def figure(image,width,svg,caption,alt):
    data = io.BytesIO()
    image.save(data,format='PNG')
    url = base64.b64encode(data.getvalue()).decode()
    return f'''<figure><div class="scan"><img alt="{alt}" src="data:image/png;base64,{url}">
    <svg viewBox="0 0 {width} {width*image.height/image.width}" aria-hidden="true">{svg}</svg>
    </div><figcaption>{caption}</figcaption></figure>'''


def outline(key,lines):
    color = colors[key]
    svg = f'<g class="{key}" fill="none" stroke-linejoin="round">'
    for line in lines:
        points = ' '.join('%.1f,%.1f'%tuple(p) for p in line)
        for c,w in [('#172329',5.1),(color,2.9)]:
            svg+=f'<polyline points="{points}" stroke="{c}" stroke-width="{w}"/>'
    return svg+'</g>'


def scan(letter,box,caption):
    q = photos[letter]
    image = Image.open(survey/f"{q['j']}.jpg").convert('RGB')
    w,h = image.size
    f = w/(2*math.tan(math.radians(q['fov']/2)))
    crop = image.crop(box)
    svg = ''
    for key,(eave,z,_) in ROOFS.items():
        x,y,dx,dy,_ = sites[key]['parts'][0]
        cross = key in TRANSVERSE
        a,b = (dy/2,dx/2) if cross else (dx/2,dy/2)
        def vertex(u,v,height):
            p = (x-v,y+u,height) if cross else (x+u,y+v,height)
            l,m,d = np.array(q['axes'])@(np.array(p)-q['cam'])
            return (np.array([w/2-box[0],h/2-box[1]])+np.array([l,-m])*f/d)*960/crop.width
        lines = [[vertex(-a,0,z),vertex(a,0,z)]]
        edge = eave-.27*(z-eave)/b
        for v in (-b-.27,b+.27):
            lines.append([vertex(-a-.2,0,z),vertex(-a-.2,v,edge),
                          vertex(a+.2,v,edge),vertex(a+.2,0,z)])
        svg += outline(key,lines)
    return figure(crop,960,svg,f'<a href="{q["source"]}">{letter} · full scan</a> &nbsp; {caption}',q['title'])


def plan():
    # Viewfinder 1884 layer, EPSG:3857, zoom 17. Rotate to the walk grid.
    pic=Image.new('RGB',(1536,1536),'#d6cfbf')
    for i in range(3):
        for j in range(3):
            tile=Image.open(survey/f'1884/17/{20993+i}/{45775+j}.png').convert('RGBA')
            tile=tile.resize((512,512))
            pic.paste(tile,(512*i,512*j),tile)
    origin = (512*1.088673128783,512*1.20045483159)  # local (-362,-49)
    pic=pic.rotate(-32.5,center=origin,resample=Image.Resampling.BICUBIC)
    ox,oy=origin
    pic=pic.crop((ox-170,oy-164,ox+201,oy+190))
    def rect(l,r,s,n):
        k=512*2**17/360/75191
        return [((170+(x+362)*k)*2,(164-(y+49)*k)*2)
                for x,y in [(l,s),(l,n),(r,n),(r,s),(l,s)]]
    svg=''
    for key,site in sites.items():
        svg+=outline(key,[rect(x-w/2,x+w/2,y-h/2,y+h/2) for x,y,w,h,_ in site['parts']])
    return figure(pic,742,svg,'<a href="https://www.loc.gov/item/sanborn09315_001/">1884 Sanborn</a> · Viewfinder map layer. Front Street is on the right.', 'The Seneca slip and wharves in 1884')


doc='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Seneca wharves · Seattle 1878</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f6f2e9;color:#1c3237;font:18px/1.5 Georgia,serif;max-width:1080px;padding:32px 5% 60px}
header,button{font:700 13px system-ui;letter-spacing:.06em}header{color:#805132;text-transform:uppercase;border-bottom:1px solid #9f998c;padding-bottom:15px}
h1,h2{font-weight:400;letter-spacing:-.03em;line-height:1.1;margin:.6em 0 .3em}h1{font-size:clamp(42px,6vw,70px)}h2{font-size:31px}p{max-width:71ch}a{color:#15635d}
figure{margin:0 0 24px}figcaption{font-size:16px;margin-top:7px}img,svg{display:block;width:100%}.scan{position:relative}.scan svg{position:absolute;inset:0}
nav{display:flex;gap:6px;flex-wrap:wrap;background:#f6f2e9;position:sticky;top:0;z-index:2;padding:12px 0}
button{padding:9px 11px;border:1px solid #1c4545;background:none;color:#1c4545;border-radius:4px;cursor:pointer}
button[aria-pressed=true]{color:white;background:#1c4545}button:focus-visible{outline:3px solid #c25b37}
i{display:inline-block;margin-right:6px;height:.86em;width:.86em;background:var(--key);border-radius:50%;border:1px solid #163335}
article{display:grid;grid-template-columns:1.25fr 1fr;align-items:center;gap:24px;border-top:1px solid #9f998c;padding-top:18px}article p{font-size:16px}
@media(max-width:700px){article{display:block}body{padding:20px 4%}button{padding:9px 8px;font-size:12px}}
</style>
<header>Seattle · 1878 &nbsp; / &nbsp; Waterfront study</header><main>
<h1>The Seneca wharves</h1>
<p>Two gables frame the landing. Follow one roof through three photographs and the later street plan. The outlines show the full roof, including parts hidden by nearer buildings.</p>
<nav aria-label="Show roof outlines"><button data-key="all" aria-pressed="true">All roofs</button><button data-key="off" aria-pressed="false">Originals</button>'''
for key,color in colors.items():
    doc+=f'<button data-key="{key}" aria-pressed="false"><i style="--key:{color}"></i>{key}</button>'
doc+='''</nav><p id="note" aria-live="polite"></p>'''
doc+=scan('B',(1330,278,1600,394),'Look for the large door and four sash windows at left, then the two loading doors above one another at right. The solved camera puts the gold ridge slightly low and the blue one high.')
doc+=scan('AY',(199,218,375,319),'The small pale roof at left may be the outer end of S447. The yellow ridge of S379 runs inland from control 116.')
doc+=scan('AC',(934,431,1114,526),'From south of Yesler’s wharf, the roofs overlap. The match for the narrow pink shed is especially uncertain.')
doc+='''<article>'''+plan()+'''<div><h2>Six years later</h2>
<p>The 1884 map shows a warehouse along the south lip of the slip and a narrower footprint running across its end. These guide S447 and S448. The map alone cannot date either structure to 1878.</p>
<p>S379 and S380 follow the solved roof points even where the later plan differs. The outlined gables use the original Viewfinder cameras. Select Originals to see the unmarked scans.</p></div></article></main>
<script>const notes='''+json.dumps({k:v['name']+'. '+v['notes'] for k,v in sites.items()})+''';
for(const button of document.querySelectorAll("button"))button.onclick=()=>{
 const id=button.dataset.key;
 for(const b of document.querySelectorAll("button"))b.setAttribute("aria-pressed",b===button);
 for(const g of document.querySelectorAll(".scan g"))g.style.display=id==="all"||g.classList.contains(id)?"":"none";
 document.getElementById("note").textContent=notes[id]||"";
};</script></html>'''
Path('public/research/Seneca.html').write_text(doc)
