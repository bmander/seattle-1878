"""AB. Back-project the cottage openings onto the north wall (metres).
Run with Python for measurements, or Blender 4.3 with the original Horton-Gloaming
file loaded and an output path after -- to replace H1's north joinery.
"""
import json, math, sys
from pathlib import Path
import numpy as np

root = Path(__file__).resolve().parents[2]
survey = json.loads((root / 'public/survey/controls.json').read_text())
q = next(p for p in survey['photos'] if p['letter'] == 'AB')
peak = np.array(next(m['xyz'] for m in q['marks'] if m['i'] == 339))
axes, cam = np.array(q['axes']), np.array(q['cam'])
size = np.array([2428,1664])
f = size[0]/2/math.tan(math.radians(q['fov']/2))
# Original AB scan, top left clockwise. Inner edges of the glass and door leaf.
picks = {
    'attic': [(805,1061),(841,1057),(839,1126),(805,1129)],
    'sash': [(823,1189),(869,1185),(867,1267),(822,1271)],
    'door': [(711,1208),(759,1203),(757,1343),(709,1351)],
}
plane = .075

def project(points):
    x,y,z = axes @ (points + peak - cam).T
    return size/2 + f*np.stack([x,-y],axis=1)/z[:,None]

def corners(x,z,w,h):
    return np.array([[x+i*w/2,plane,z+j*h/2] for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]])

def fit(pixels):
    delta = (np.array(pixels)-size/2)/[f,-f]
    rays = np.c_[delta,np.ones(4)] @ axes
    pts = cam-peak + rays*((peak[1]+plane-cam[1])/rays[:,1:2])
    x,_,z = pts.mean(axis=0)
    w = pts[:,0] @ [.5,-.5,-.5,.5]
    h = pts[:,2] @ [.5,.5,-.5,-.5]
    return np.round([x,z,w,h],3)

openings = {key:fit(points) for key,points in picks.items()}
for key, dims in openings.items():
    err = np.linalg.norm(project(corners(*dims))-picks[key],axis=1)
    print(key, 'centre offsets, width and height in metres', dims, 'max error in scan pixels', round(max(err),2))
    assert max(err)<3.5

def rebuild():
    import bpy
    from mathutils import Matrix
    obj = next(o for o in bpy.context.scene.objects if o.name.startswith('H1  |'))
    old = obj.data
    assert len(old.vertices)==1620, 'Run once against the original 1878 campus asset'
    grid = Matrix.Rotation(math.radians(-32.5),4,'Z')
    to_world = np.array(grid @ obj.matrix_world)
    to_local = np.linalg.inv(to_world)
    coords = np.array([v.co[:] for v in old.vertices])
    relative = coords @ to_world[:3,:3].T + to_world[:3,3] - peak
    verts, faces, materials, uvs = [], [], [], []
    index = {}
    def face(ids,m,uv=None):
        faces.append(ids)
        materials.append(m)
        uvs.extend(uv if uv is not None else [(0,0)]*len(ids))
    # Preserve the rest of this object, including the roof and the original
    # UVs and night materials of the other elevations.
    tri=0
    for poly in old.polygons:
        first = tri
        tri+=len(poly.vertices)-2
        pts = relative[list(poly.vertices)]
        mat = old.materials[poly.material_index].name
        if 316<=first<936:
            assert pts[:,1].min()>-.03
            continue
        if mat=='Tan' and pts[:,1].max()>-.01:
            mat='Clapboard'
        if mat.startswith('Lamp') and pts[:,0].min()>4.86:
            mat='Glazing'
        ids=[]
        for k in poly.vertices:
            if k not in index:
                index[k]=len(verts)
                verts.append(coords[k])
            ids.append(index[k])
        face(ids,mat,[old.uv_layers['Lamplight'].data[j].uv[:] for j in poly.loop_indices])
    assert tri==2440
    def add(x,y,z):
        verts.append(to_local[:3,:3]@(peak+[x,y,z])+to_local[:3,3])
        return len(verts)-1
    def box(m,x,y,z,w,d,h):
        a=len(verts)
        for k in [-1,1]:
            for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                add(x+i*w/2,y+j*d/2,z+k*h/2)
        for ids in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            face([a+i for i in ids],m)
    def panel(m,x,z,w,h,y):
        pts=corners(x,z,w,h)
        face([add(a,y,b) for a,_,b in pts[::-1]],m,[(0,0),(1,0),(1,1),(0,1)])
    for name,(x,z,w,h) in openings.items():
        door=name=='door'
        box('Shadow',x,.046,z,w+.096,.04,h+.093)
        for s in [-1,1]:
            box('Paint',x+s*(w/2+.048),.093,z,.091,.119,h+.125)
        box('Paint',x,.095,z+h/2+.053,w+.213,.13,.10)
        box('Pearl',x,.108,z+h/2+.116,w+.266,.164,.032)
        box('Pearl',x,.108,z-h/2-.043,w+.232,.198,.077)
        if door:
            panel('Cedar',x,z,w,h,plane)
            for j in range(1,5):
                box('Barnwood',x+w*(j/5-.5),.078,z,.008,.008,h)
            box('Bronze',x-w*.39,.11,z-.117,.061,.075,.063)
            continue
        panel('Glazing' if name=='attic' else 'Lamp | tea',x,z,w,h,plane)
        # Two six-light sashes, with a stronger meeting rail.
        for s in [-1,1]:
            box('Ivory',x+s*w/6,.093,z,.021,.035,h)
            box('Ivory',x,.094,z+s*h/4,w,.035,.021)
        box('Paint',x,.1,z,w,.047,.052)
    x,z,w,h=openings['door']
    top=z-h/2-.085
    for i in range(5):
        y=.279+i*.283
        level=top-i*.209
        box('Fir boards',x,y,level-.037,1.25,.307,.074)
        box('Barnwood',x,y+.116,level-.141,1.186,.052,.148)
        for s in [-1,1]:
            box('Barnwood',x+.533*s,y,level-.138,.105,.285,.155)
    mesh=bpy.data.meshes.new('H1 | AB north elevation')
    mesh.from_pydata(verts,[],faces)
    keys=list(dict.fromkeys(materials))
    for k in keys:mesh.materials.append(bpy.data.materials[k])
    mesh.polygons.foreach_set('material_index',np.array([keys.index(k) for k in materials],dtype='i'))
    mesh.uv_layers.new(name='Lamplight').data.foreach_set('uv',np.array(uvs,dtype='f').ravel())
    mesh.update()
    assert not mesh.validate()
    obj.data=mesh
    obj['Source']='Viewfinder AB, control 339. Openings projected onto north elevation.'
    bpy.context.view_layer.update()
    out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
    assert out != Path(bpy.data.filepath)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)

if __name__=='__main__' and 'bpy' in sys.modules:
    rebuild()
