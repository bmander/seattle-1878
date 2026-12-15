"""Append the measured school and its terrain to Campus-AB.blend."""
import bpy, json, gzip, math, sys
from pathlib import Path
from mathutils import Matrix,Vector
meshfile,out=sys.argv[sys.argv.index('--')+1:]
scene=bpy.context.scene
layer=bpy.data.collections.new('Third Avenue | Public School')
scene.collection.children.link(layer)
rot=Matrix.Rotation(math.radians(32.5),3,'Z')
palette=['Stone','Clapboard','Pearl','Paint','Ivory','Shadow','Glazing','Reflection','Lamp | tea','Lamp | honey','Lamp | straw','Lamp | candle','Walnut','Panel','Bronze','Shingles','Seam','Brick','Oxide','Zinc','Cedar','Slate','Barnwood','Fir boards','Tan','Meadow','Soil','Summer pasture','Dark sash']
def mesh(name,pts,faces,materials,uv=None):
    m=bpy.data.meshes.new(name)
    center=Vector((-91,-172,-11))
    m.from_pydata([Vector(v)-center for v in pts],[],faces)
    ids=sorted(set(materials))
    for i in ids:m.materials.append(bpy.data.materials[palette[i]])
    for p,i in zip(m.polygons,materials):p.material_index=ids.index(i)
    if uv:
        lm=m.uv_layers.new(name='Lamplight')
        for l in m.loops:lm.data[l.index].uv=uv[l.vertex_index]
    m.update()
    o=bpy.data.objects.new(name,m)
    layer.objects.link(o)
    o.location=rot@center
    o.rotation_euler=rot.to_euler()
    return o
data=json.loads(Path(meshfile).read_text())
v=data['vertices']
idx=data['indices']
school=mesh('Public school | 23 sash windows and two inferred entrances',[p[:3] for p in v],
            [idx[i:i+3] for i in range(0,len(idx),3)],[v[i][3] for i in idx[::3]],
            [(p[4]/255,p[5]/255) for p in v])
grid=json.load(gzip.open('public/coast/index.gz'))
points=[]
faces=[]
for j,y in enumerate(grid['ys']):
    for i,x in enumerate(grid['xs']):
        points.append((x,y,grid['grid'][j][i]))
        if not (-147<x<=-30 and -225<y<=(-92 if x<=-71 else -111)):continue
        k=len(points)-1
        l=k-len(grid['xs'])
        faces.extend([(l-1,l,k),(l-1,k,k-1)])
subset=sorted(set(i for f in faces for i in f))
lookup={q:i for i,q in enumerate(subset)}
mesh('Schoolyard | grade from the walk',[points[q] for q in subset],[[lookup[q] for q in f] for f in faces],[27]*len(faces))
def camera(name,pos,aim,lens):
    cam=bpy.data.cameras.new(name)
    obj=bpy.data.objects.new(name,cam)
    layer.objects.link(obj)
    obj.location=rot@Vector(pos)
    obj.rotation_euler=(rot@Vector(aim)-obj.location).to_track_quat('-Z','Y').to_euler()
    cam.lens=lens
    cam.clip_end=1500
    cam.dof.use_dof=False
    return obj
target=(-91,-171.8,-4.68)
camera('School | AB side',(-71,-141,1.2),target,39)
scene.camera=camera('School | from Third',(-118,-157,-13.6),target,32)
bpy.ops.object.select_all(action='DESELECT')
school.select_set(True)
bpy.context.view_layer.objects.active=school
for s in bpy.data.screens:
    for area in s.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active.region_3d
            view.view_location=rot@Vector(target)
            view.view_distance=29
            view.view_rotation=scene.camera.rotation_euler.to_quaternion()
            view.view_perspective='PERSP'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(out).resolve()),compress=True)
