"""Project the baked Seneca buildings on the local survey scans and Sanborn layer."""
import base64
import gzip
import io
import json
import math

import numpy as np
from PIL import Image

from seattle.paths import DATA, PUBLIC
from seattle.fits.fit_star import scenarios
from seattle.builders.seneca import ROOFS, TRANSVERSE
from seattle.viewfinder import photos, project

survey = PUBLIC/'survey'
city = json.load(gzip.open(PUBLIC/'coast/index.gz'))
sites = {s['id']:s for s in city['inventory'] if s['id'] in ROOFS}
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
    crop = image.crop(box)
    svg = ''
    for key,(eave,z,_) in ROOFS.items():
        x,y,dx,dy,_ = sites[key]['parts'][0]
        cross = key in TRANSVERSE
        a,b = (dy/2,dx/2) if cross else (dx/2,dy/2)
        def vertex(u,v,height):
            p = (x-v,y+u,height) if cross else (x+u,y+v,height)
            return (project(letter,p)-box[:2])*960/crop.width
        lines = [[vertex(-a,0,z),vertex(a,0,z)]]
        edge = eave-.27*(z-eave)/b
        for v in (-b-.27,b+.27):
            lines.append([vertex(-a-.2,0,z),vertex(-a-.2,v,edge),
                          vertex(a+.2,v,edge),vertex(a+.2,0,z)])
        svg += outline(key,lines)
    return figure(crop,960,svg,f'<a href="{q["source"]}">{letter} · full scan</a> &nbsp; {caption}',q['title'])


def plan(mill=None):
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
    if mill:
        early,late,alternate=mill
        pic=pic.crop((ox-122,oy-145,ox+142,oy+30))
        k=512*2**17/360/75191
        svg=''
        for pos,key,color in [(early,'early','#ffbd58'),(late,'late','#82f2fc'),(alternate,'mark','white')]:
            u,v=(122+(pos[0]+362)*k)*3,(145-(pos[1]+49)*k)*3
            svg+=f'<g class="{key}"><circle cx="{u:.2f}" cy="{v:.2f}" r="10" fill="{color}" stroke="#14242e" stroke-width="4"/></g>'
        return figure(pic,792,svg,'<a href="https://www.loc.gov/item/sanborn09315_001/">1884 Sanborn plan</a> · Viewfinder layer, Front Street at right.', 'Two possible later ridge positions and the proposed 1878 site')
    pic=pic.crop((ox-170,oy-164,ox+201,oy+190))
    def rect(l,r,s,n):
        k=512*2**17/360/75191
        return [((170+(x+362)*k)*2,(164-(y+49)*k)*2)
                for x,y in [(l,s),(l,n),(r,n),(r,s),(l,s)]]
    svg=''
    for key,site in sites.items():
        svg+=outline(key,[rect(x-w/2,x+w/2,y-h/2,y+h/2) for x,y,w,h,_ in site['parts']])
    return figure(pic,742,svg,'<a href="https://www.loc.gov/item/sanborn09315_001/">1884 Sanborn</a> · Viewfinder map layer. Front Street is on the right.', 'The Seneca slip and wharves in 1884')



def mill_comparison():
    # The two small source crops retain the original pixel grid. Judkins
    # is outside the walking set, so keep its actual solved camera here.
    src = DATA/'seneca_sources'
    back = json.loads((src/'judkins.json').read_text())
    raw = next(m for m in photos['B']['marks'] if m['i']==112)
    x,y,w,d,_ = sites['S380']['parts'][0]
    early = [x,y-d/2,ROOFS['S380'][1]]
    later = raw['xyz']
    html = '''<section id="star"><header>S380 &nbsp; / &nbsp; Star Mills</header>
    <h2>Which side of the move?</h2>
    <p>By <a href="https://www.loc.gov/resource/sn83045610/1879-05-14/ed-1/?sp=3">May 14, 1879</a> Buzby had shifted his mill roughly forty feet out over the water. The Judkins panorama is later than the move. If its high gable is the mill, where would the same gable have appeared in 1878?</p>
    <p>A larger print of AY settles where the mill stood in June 1878. Its bearing to the south gable crosses that of B at the gold marker. Use the markers to compare <b>horizontal position</b>. Each short line gives the bearing to the south end of the ridge. A white ring marks the actual Viewfinder pick. The three picks helped solve point 112, so their agreement cannot independently date the photographs.</p>
    <div class="switch" role="group" aria-label="Mill bearings">
    <button data-mode="both" aria-pressed="true">Both sites</button>
    <button data-mode="early" aria-pressed="false"><i style="--key:#ffbd58"></i>1878 estimate</button>
    <button data-mode="late" aria-pressed="false"><i style="--key:#82f2fc"></i>Point 112</button>
    <button data-mode="none" aria-pressed="false">Originals</button></div>'''
    def plate(q,size,origin,image,title,note):
        W,H=size
        u0,v0=origin
        scale=960/image.width
        f=W/(2*math.tan(math.radians(q['fov']/2)))
        def bearing(p):
            a,b,c=np.array(q['axes'])@(np.array(p)-q['cam'])
            return W/2+f*a/c
        obs=q.get('obs')
        if obs is None:
            obs=next((m['obs'] for m in q['marks'] if m['i']==112),None)
        svg=''
        for target,color,kind in [(early,'#ffbd58','early'),(later,'#82f2fc','late')]:
            u=(bearing(target)-u0)*scale
            if 0<u<960:
                path=f'M{u:.2f},10 v86 m-9,-10 l9,10 9,-10'
            else:
                assert u>=960
                path='M858,54 h92 m-15,-14 l15,14 -15,14'
            svg+=f'<g class="{kind}"><path d="{path}" stroke="#10232b" stroke-width="10"/><path d="{path}" stroke="{color}" stroke-width="6"/></g>'
        stats=''
        if obs:
            ox,oy=obs[0]*W,obs[1]*H
            ring=f'cx="{(ox-u0)*scale:.2f}" cy="{(oy-v0)*scale:.2f}" r="11"'
            svg+=f'<g class="mark"><circle {ring} stroke="#17232e" stroke-width="7"/><circle {ring} stroke="white" stroke-width="4"/></g>'
            stats=f'<p class="px">Horizontal pixel in the {W:,} px scan<br>Pick {ox:.1f} &nbsp; · &nbsp; Point 112 {bearing(later):.1f} &nbsp; · &nbsp; 1878 {bearing(early):.1f}</p>'
        fig=figure(image,960,svg,f'<a href="{q["source"]}">Open original scan ↗</a>',title)
        return f'<article>{fig}<div><h3>{title}</h3><p>{note}</p>{stats}</div></article>'
    html+=plate(photos['B'],(4273,2826),(3873,759),Image.open(src/'56.png'),
        'B · Windward, 1877 or later',
        'Two doorways and a small upper hatch line up on the south face. A lower roof slopes west. The gold and blue markers lie on the same bearing here, so B alone cannot choose between them. B gives us the best elevation. The low roof is in AY too.')
    html+=plate(photos['AC'],(1920,1225),(923,435),Image.open(survey/'57.jpg').crop((923,435,1082,532)),
        'AC · South of Yesler’s wharf, 1878–83',
        'The high roof rises just left of the plume. The earlier bearing falls near the smoke, where the nearer warehouse cuts across the view. The plume alone cannot locate a mill. This date range spans the move.')
    html+=plate(back,(2462,1288),(1450,689),Image.open(src/'3.png'),
        'Judkins panorama · 1884–88',
        'Looking south reverses the order. The mark sits on the far end of the dark ridge. Follow it right to the light north gable. Using that nearer peak would shift the comparison by almost half the separation between sites.')
    html+=plate(photos['AY'],(768,457),(201,228),Image.open(survey/'15.jpg').crop((201,228,351,310)),
        'AY · Peterson dock panorama, 1873–83',
        'The larger print, lettered 1878, resolves the pale streak behind the warehouse. It is the west slope of the mill, with the peak of the south gable and a small window at its right end and the lean-to at its left. The eave, the peak and the edge of the lean-to all meet the bearings of B within a metre at the gold marker.')
    rows=scenarios(photos,src,later,early)
    html+='''<h2>Checking the dates without the ridge</h2>
    <p>We refit each camera’s position, orientation and field of view without 112. That left eight landmarks in B, 21 in AC and 26 in Judkins. Then we used only the horizontal locations of the three ridge marks to test four possible sequences. This test was made before the larger print of AY was found. Judkins always comes after the move.</p>
    <table><thead><tr><th>B</th><th>AC</th><th>Later peak<br>Local x, y (m)</th><th>RMS miss</th></tr></thead><tbody>'''
    for b,a,cx,cy,miss in rows:
        html+=f'<tr><td>{b}</td><td>{a}</td><td>{cx:.1f}, {cy:.1f}</td><td>{miss:.2f} m</td></tr>'
    html+='</tbody></table>'
    html+='<article>'+plan((early,later,rows[2][2:4]))+'''<div><h3>The gap between the piers</h3>
    <p>The blue dot marks point 112 near the Star Building label. Gold shows the position from B and AY. The white dot is the later peak predicted if only B predates the move. All three dots refer to the south end of the ridge.</p></div></article>'''
    return html+'''
    <p>The first row fits best. The bearings also allow B to be earlier than the other two views, but that puts the later peak in the gap between the wharves on the 1884 plan. None gives an exact map match. The other landmarks come from the same survey, and errors in the wharf alignment, the chosen ridge end or the direction of the move could change the result.</p>
    <details><summary>How to read the numbers</summary><p>The local grid uses x for distance inland and y for distance north along Front Street. Each bearing is a line at the surveyed ridge height. We shift any earlier bearing 12.192 m toward the bay, then solve for the point nearest all three lines. The last column gives the root mean square perpendicular distance from that point to those lines. It measures agreement between rays. The uncertainty of the building’s location is larger. The markers above use the original cameras, which remain unchanged.</p></details>
    <h2>What goes into the scene</h2>
    <p>The mill stands where B and AY cross, with its lean-to. Point 112 stays as the ridge of the later, enlarged mill, about 40 m farther north. The report of 1879 gives the move as about forty feet, so either point 112 marks another part of the enlarged building or the report is rough.</p>
    <p>In B the gable spans roughly 136 pixels across the eaves and rises about 134 pixels from the apparent sill. The scene gives the timber core an 8 m width, a 9.75 m deck-to-ridge height and a provisional depth of 12.2 m. The last dimension borrows the shorter side of the planned 40 × 67 ft mill. Its reported 40 ft height concerns the enlarged building.</p>
    <p>The joint solve puts the peak about 23 pixels high in B and 15 pixels low in Judkins. The scene takes the older building’s proportions from the façade. The stack, tackle, window details, cargo and shoreline are interpretations. <a href="Star-Mills-Seneca.html">Read the directory and newspaper clippings ↗</a></p></section>
    <script>
    const star=document.getElementById("star");
    for(const b of star.querySelectorAll("button")) b.onclick=()=>{
      for(const item of star.querySelectorAll("button"))item.setAttribute("aria-pressed",item===b);
      const mode=b.dataset.mode;
      for(const g of star.querySelectorAll("svg g"))g.style.display=mode==="both"||g.classList.contains(mode)||(mode!=="none"&&g.classList.contains("mark"))?"":"none";
    };
    </script>'''


doc='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="A warehouse and a flour mill frame the landing at Seneca. Compare the two positions proposed for Star Mills, then check the reconstructed roofs against the wharves.">
<title>The Seneca wharves · Seattle Time Machine</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f6f2e9;color:#1c3237;font:18px/1.5 Georgia,serif;max-width:1080px;padding:32px 5% 60px}
header,button{font:700 13px system-ui;letter-spacing:.06em}header{color:#805132;text-transform:uppercase;border-bottom:1px solid #9f998c;padding-bottom:15px}
h1,h2{font-weight:400;letter-spacing:-.03em;line-height:1.1;margin:.6em 0 .3em}h1{font-size:clamp(42px,6vw,70px)}h2{font-size:31px}p{max-width:71ch}a{color:#15635d}
figure{margin:0 0 24px}figcaption{font-size:16px;margin-top:7px}img,svg{display:block;width:100%}.scan{position:relative}.scan svg{position:absolute;inset:0}
nav,.switch{display:flex;gap:6px;flex-wrap:wrap;background:#f6f2e9;position:sticky;top:0;z-index:2;padding:12px 0}
button{padding:9px 11px;border:1px solid #1c4545;background:none;color:#1c4545;border-radius:4px;cursor:pointer}
button[aria-pressed=true]{color:white;background:#1c4545}button:focus-visible{outline:3px solid #c25b37}
i{display:inline-block;margin-right:6px;height:.86em;width:.86em;background:var(--key);border-radius:50%;border:1px solid #163335}
article{display:grid;grid-template-columns:1.25fr 1fr;align-items:center;gap:24px;border-top:1px solid #9f998c;padding-top:18px}article p{font-size:16px}
@media(max-width:700px){article{display:block}body{padding:20px 4%}button{padding:9px 8px;font-size:12px}}
table{width:100%;max-width:650px;border-collapse:collapse;font:15px/1.4 system-ui;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:9px 4px;border-bottom:1px solid #c8c3b8}tbody tr:first-child{background:#dbe6de}summary{cursor:pointer;color:#15635d}
#star{margin:36px 0}#star svg{fill:none;stroke-linejoin:round}#star h3{font-weight:400;font-size:24px;margin:0}
#star .px{font:600 13px/1.75 system-ui;color:#425453;font-variant-numeric:tabular-nums}
#star article{padding-bottom:14px}.switch{margin-bottom:14px}#star img{background:#efeadd}
</style>
<header>Seattle · 1878 &nbsp; / &nbsp; Waterfront study</header><main>
<h1>The Seneca wharves</h1>
<p>The warehouse and the flour mill frame the landing. Compare the two positions proposed for Star Mills, then check the reconstructed roofs against the wharves.</p>'''+mill_comparison()+'''<h2>The landing in 1878</h2><p>The outlines include hidden roof edges. S380 stands where B and AY cross.</p>
<nav aria-label="Show roof outlines"><button data-key="all" aria-pressed="true">All roofs</button><button data-key="off" aria-pressed="false">Originals</button>'''
for key,color in colors.items():
    doc+=f'<button data-key="{key}" aria-pressed="false"><i style="--key:{color}"></i>{key}</button>'
doc+='''</nav><p id="note" aria-live="polite"></p>'''
doc+=scan('B',(1330,278,1600,394),'Look for the large door and four sash windows at left, then the two loading doors above one another at right. The gold ridge sits a little low.')
doc+=scan('AY',(199,218,375,319),'The small pale roof at left is the lean-to of the mill, S448. The yellow ridge of S379 runs inland from control 116.')
doc+=scan('AC',(934,431,1114,526),'From south of Yesler’s wharf, the roofs overlap. None can be matched with certainty.')
doc+='''<article>'''+plan()+'''<div><h2>Six years later</h2>
<p>The 1884 map shows a warehouse along the south lip of the slip and a narrower footprint running across its end. Neither is in the large print of AY, so both came later.</p>
<p>S379 follows point 116. The blue footprint is the mill of 1878. The outlined gables use the original Viewfinder cameras. Select Originals to see the unmarked scans.</p></div></article></main>
<script>const notes='''+json.dumps({k:v['name']+'. '+v['notes'] for k,v in sites.items()})+''';
for(const button of document.querySelectorAll("nav button"))button.onclick=()=>{
 const id=button.dataset.key;
 for(const b of document.querySelectorAll("nav button"))b.setAttribute("aria-pressed",b===button);
 for(const g of document.querySelectorAll(".scan g[class^=S]"))g.style.display=id==="all"||g.classList.contains(id)?"":"none";
 document.getElementById("note").textContent=notes[id]||"";
};</script></html>'''
(PUBLIC/'research/Seneca.html').write_text(doc)
