"""Make compact details of measured features for the walking inspector.

Run after updating the survey or register. Uses only original scan pixels.
Sites with local roof picks in F receive crops without measured point IDs.
"""
import gzip
import json
from collections import defaultdict
from math import dist, tan, radians
from pathlib import Path
from PIL import Image

survey = Path("public/survey")
out = survey / "details"
out.mkdir(exist_ok=True)
photos = json.loads((survey / "controls.json").read_text())["photos"]
city = json.loads(gzip.decompress(Path("public/coast/index.gz").read_bytes()))
sizes = json.loads((survey / "thumb/sizes.json").read_text())
# Readable frames chosen by eye, in scan pixels (centre x, centre y, width).
details = {"S500": ("AM",1132,554,495), "S501": ("AF",657,377,286), "S218": ("S",1738,410,510), "S011": ("S",820,458,245), "S070": ("S",584,622,315), "S071": ("S",722,622,300),
           "S004": ("AZ",641,368,198), "S006": ("AZ",812,353,224),
           "S007": ("BA",1233,227,215), "S068": ("F",1003,491,174), "S009": ("F",1317,360,230), "S141": ("J", 3402, 2380, 4010), "S143": ("AG", 827, 386, 268), "S149": ("L", 140, 331, 446), "S050": ("AS",694,355,208), "S306": ("AU",1214,364,162), "S379": ("B",1423,352,198), "S380": ("B",1565,332,171),
           "S260": ("AR",1153,754,513), "S005": ("AB", 1084, 621, 402), "S274": ("G", 347, 317, 112), "S273": ("G", 145, 348, 113),
           "S001": ("F",375,361,290), "S002": ("F",95,337,280),
           "S000": ("AB",704,587,865), "S138": ("AO",514,257,796),
           "S370": ("U",950,488,615), "S063": ("A",961,462,1000), "S072": ("AZ",536,410,151), "S064": ("F",195,511,422)}
prefer = {"S370":"V","S371":"V","S000":"AB","S001":"F","S002":"V","S141":"J",
          "S099":"D","S406":"AP","S244":"AA","S275":"AA","S432":"AW","S377":"AB"}
batches = defaultdict(list)
records = {}
for site in city["inventory"]:
    key = site["id"]
    if not site.get("parts"):
        continue
    ids = {c["id"] for c in site["controls"]}
    choices = []
    for photo in photos:
        code = photo["letter"]
        marks = [m for m in photo["marks"] if m["id"] in ids or
                 (key=="S432" and m["id"].startswith("plummer-") and "fence" not in m["name"].lower())]
        if not marks:
            continue
        w,h = sizes[code]
        mx,my = zip(*[(m["obs"][0]*w,m["obs"][1]*h) for m in marks])
        x,y = (min(mx)+max(mx))/2,(min(my)+max(my))/2
        scale = w/(2*tan(radians(photo["fov"])/2)*max(1,dist(photo["cam"],marks[0]["xyz"])))
        span = max(site["parts"][0][2:4])
        width = max(105,scale*max(16,2*span),1.7*(max(mx)-min(mx)),3.2*(max(my)-min(my)))
        if len(marks)==1:
            y += min(width*.095,3.5*scale)
        if key in details and code==details[key][0]:
            _,x,y,width = details[key]
        width = min(w,h*2.4,width)
        pref = details[key][0] if key in details else prefer.get(key)
        score = (code==pref,min(4,len(marks))**.5 * min(35,scale))
        choices.append((score,code,photo["j"],marks[0]["id"],x,y,width))
    if key=="S010":
        _,x,y,width=details["S009"]
        batches[next(p["j"] for p in photos if p["letter"]=="F")].append((key,x,y,width))
    if site.get("detailS") and not choices:
        u,v = site["detailS"]
        j = next(p["j"] for p in photos if p["letter"]=="S")
        batches[j].append((key,u,v+30,284 if key=="S477" else 231))
    elif site.get("detailF"):
        u,v = site["detailF"]
        j = next(p["j"] for p in photos if p["letter"]=="F")
        batches[j].append((key,u,v+22,214))
    if choices:
        _,code,j,point,x,y,width = max(choices)
        batches[j].append((key,x,y,width))
        records[key]=dict(letter=code,point=point)
for j, batch in batches.items():
    with Image.open(survey/f"{j}.jpg") as scan:
        for key,x,y,width in batch:
            w=round(width)
            h=round(width/2.4)
            left=max(0,min(scan.width-w,round(x-w/2)))
            top=max(0,min(scan.height-h,round(y-h/2)))
            detail=scan.crop((left,top,left+w,top+h)).convert("RGB")
            if key=="S380" and j==56:
                # The south gable is at the extreme edge of the full scan.
                with Image.open("seneca_sources/56.png") as original:
                    detail=original.crop((16,92,400,252)).convert("RGB")
            detail.thumbnail((720,300),Image.Resampling.LANCZOS)
            detail.save(out/f"{key}.jpg",quality=88,optimize=True)
(out/"index.json").write_text(json.dumps(records,indent=2)+"\n")
print(len(records),"photograph details")
