"""Build the city register and a GIS layer. Fail closed on unregistered lots.
Run after changes to register.json, or automatically at the end of town.py.
"""
from pathlib import Path
from collections import Counter
from math import sin, cos, radians
import json, gzip
from seattle.paths import DATA, PUBLIC

def read(file):
    return json.loads(Path(file).read_text())

def ll(x,y):
    a=radians(32.5)
    return [round(-122.33430300313955+(x*cos(a)-y*sin(a))/75191,8),
            round(47.60791294304874+(y*cos(a)+x*sin(a))/111182,8)]

def outline(row):
    x,y,w,d,a=row
    ring=[ll(x+u*w*cos(a)/2-v*d*sin(a)/2, y+u*w*sin(a)/2+v*d*cos(a)/2)
          for u,v in [(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]]
    return [ring]

def save_sites(records):
    """Update records in register.json where they stand. Add new ones at the end."""
    path=DATA/'register.json'
    fresh={r['id']:r for r in records}
    rows=[fresh.pop(r['id'],r) for r in json.loads(path.read_text())]
    path.write_text(json.dumps(rows+list(fresh.values()),ensure_ascii=False,indent=1)+'\n')

def compile_sites(buildings):
    from seattle import houses
    sites=read(DATA/'register.json')+houses.sites()
    photos=read(PUBLIC/'survey/controls.json')['photos']
    points=read(DATA/'source-index.json')['points']
    letters={p['letter'] for p in photos}
    indexed=Counter(tuple(round(v,5) for v in b) for b in buildings)
    used=set()
    features=[]
    for site in sites:
        sid=site['id']
        assert sid not in used and site['name'] and site['district'],sid
        used.add(sid)
        stage=site['stage']
        assert stage in ('control','estimate','review'),sid
        assert site['controls'] or site['views'] or (site.get('source') and site.get('mapDetail') and (PUBLIC/site['mapDetail']).is_file()),sid
        assert set(site['views']) <= letters,sid
        for pt in site['controls']:
            row=points[pt['i']]
            assert pt['id']==row['id'],sid
            pt['years']=[date[:4] for date in row['dates'][1:3]]
        ids={c['id'] for c in site['controls']}
        matches={q['letter']:m['id'] for q in photos for m in q['marks'] if m['id'] in ids}
        site['matches']=matches
        if stage=='review':
            assert 'parts' not in site and site['notes'] and ids,sid
            geo=dict(type='Point',coordinates=ll(*site['point']))
        else:
            assert bool(site['controls'])==(stage=='control'),sid
            assert site['parts'] and site['mesh'] in ('town','supplemental'),sid
            if stage=='control':assert matches,sid
            for b in site['parts']:
                assert b[2]>0 and b[3]>0,sid
                if site['mesh']=='town':
                    key=tuple(b)
                    assert indexed[key]>0, f'{sid} footprint changed. Review register.json before export.'
                    indexed[key]-=1
            geo=dict(type='MultiPolygon',coordinates=[outline(b) for b in site['parts']])
        views=sorted(set(site['views'])|matches.keys(),key=lambda x:(len(x),x))
        features.append(dict(type='Feature',id=sid,geometry=geo,properties=dict(
            id=sid,name=site['name'],district=site['district'],stage=stage,
            control_ids=' '.join(p['id'] for p in site['controls']),views=' '.join(views),
            notes=site['notes'],source=site.get('source',''))))
    assert not +indexed, f'Unregistered footprints: {list((+indexed).elements())}'
    (PUBLIC/'survey/Seattle-1878.geojson').write_text(json.dumps(
        dict(type='FeatureCollection',features=features),ensure_ascii=False,indent=1))
    print('Building register',Counter(s['stage'] for s in sites))
    return sites

def export(info,root,sites=None):
    info['inventory']=sites or compile_sites(info['buildings'])
    mill=info['place']['millPhases']
    layer=read(PUBLIC/'survey/Seattle-1878.geojson')
    layer['features']=[f for f in layer['features'] if f['id'] not in mill['laterIds']]
    for site in mill['early']:
        props={k:site[k] for k in ('id','name','district','stage','notes')}
        props.update(views='P AV',control_ids='',source='')
        layer['features'].append(dict(type='Feature',id=site['id'],properties=props,
          geometry=dict(type='MultiPolygon',coordinates=[outline(b) for b in site['parts']])))
    (PUBLIC/'survey/Seattle-Lava-Beds.geojson').write_text(json.dumps(layer,ensure_ascii=False,indent=1))
    from seattle import chronology
    chronology.apply(info)
    (root/'index.gz').write_bytes(gzip.compress(json.dumps(info,separators=(',',':')).encode(),mtime=0))

if __name__=='__main__':
    root=PUBLIC/'coast'
    export(json.load(gzip.open(root/'index.gz')),root)
