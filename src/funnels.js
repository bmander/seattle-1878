import {
  BufferAttribute, BufferGeometry, Frustum, LineBasicMaterial, LineSegments,
  Matrix4, Raycaster, Vector2, Vector3,
} from 'three';
import { frustum } from './photoGeometry.js';

// Optical-axis distance, in the same metres as the street survey. The width
// and height then follow from each photograph's lens and aspect ratio.
const DEPTH = 8;
const faces = [[0,1,2],[0,2,3],[0,3,4],[0,4,1],[1,2,3],[1,3,4]];
const edges = [[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1]];

export function makeWires(camera,photos) {
  const rows = photos.map((q,i) => {
    const {apex,rays} = frustum(q);
    const vertices = [apex,...rays.map(ray=>apex.clone().addScaledVector(ray,DEPTH))];
    return {q,i,apex,vertices};
  });
  // Upload the five fixed vertices per photograph once. The GPU clips each
  // segment and tests it against the town, including partly hidden frames.
  const positions = new Float32Array(rows.length*5*3);
  let n=0;
  for(const row of rows)for(const v of row.vertices){
    v.toArray(positions,n);
    n+=3;
  }
  const g = new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(positions,3));
  const indices=new BufferAttribute(new Uint16Array(rows.length*edges.length*2),1);
  g.setIndex(indices);
  g.setDrawRange(0,0);
  const lines = new LineSegments(g,new LineBasicMaterial({
    color:0xffdf92, depthTest:true, depthWrite:false, transparent:true,
  }));
  lines.name='Historical camera funnels';
  lines.visible=false;
  lines.layers.set(1);
  camera.layers.enable(1);

  const visible=[], vp=new Matrix4(), view=new Frustum();
  function update(hide=false) {
    visible.length=0;
    lines.visible=false;
    if(hide)return;
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    view.setFromProjectionMatrix(vp);
    // Keep any funnel intersecting the view, even with its apex off screen.
    // Only the index list changes when stations enter or leave the view.
    let count=0, changed=false;
    next: for(const row of rows){
      for(const plane of view.planes) {
        const v=row.vertices;
        if(plane.distanceToPoint(v[0])<0 && plane.distanceToPoint(v[1])<0 &&
           plane.distanceToPoint(v[2])<0 && plane.distanceToPoint(v[3])<0 &&
           plane.distanceToPoint(v[4])<0)continue next;
      }
      row.distance=row.apex.distanceTo(camera.position);
      // Some walks start at a solved camera. Do not put a giant click target
      // across the screen while the viewer is standing at that very apex.
      if(row.distance<.5)continue;
      visible.push(row);
      const base=row.i*5;
      if(indices.array[count]!==base || count>=g.drawRange.count){
        for(const [a,b] of edges){
          indices.array[count++]=base+a;
          indices.array[count++]=base+b;
        }
        changed=true;
      } else count+=edges.length*2;
    }
    if(changed)indices.needsUpdate=true;
    g.setDrawRange(0,count);
    lines.visible=count>0;
  }
  return {visible,lines,update};
}

// Confirm occlusion only on selection. Test the actual point on the wire
// when a tap lands just beside a distant edge, not the sky beside it.
export function blocked(scene,caster,point) {
  caster.far=caster.ray.origin.distanceTo(point)-.005;
  caster.ray.lookAt(point);
  const hits=[];
  scene.traverseVisible(m=>{
    if(!hits.length && m.isMesh && m.material.depthWrite && m.layers.test(caster.layers))
      m.raycast(caster,hits);
  });
  return hits.length>0;
}

export function funnels({camera,renderer,scene},photos,open,dirty) {
  const canvas=renderer.domElement;
  const hud=document.querySelector('.hud'), button=document.getElementById('photos');
  const {visible,lines,update}=makeWires(camera,photos);
  scene.add(lines);
  const caster=new Raycaster(), pointer=new Vector2(), hit=new Vector3();
  const projected=new Vector3(), point=new Vector3();
  let enabled=true;
  function draw(away) {
    update(away || !enabled || hud.hidden);
    if(!visible.length)canvas.style.cursor='';
  }
  function pick(x,y,margin=5) {
    if(!visible.length)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    caster.setFromCamera(pointer.set(x*2/w-1,1-y*2/h),camera);
    const ray=caster.ray;
    let selected, best=Infinity;
    // Resolve thin distant wires in pixels. A close funnel can surround
    // several more distant ones, so actual edges take priority over interiors.
    for(const row of visible){
      for(const [a,b] of edges){
        ray.distanceSqToSegment(row.vertices[a],row.vertices[b],null,hit);
        projected.copy(hit).project(camera);
        if(!(Math.abs(projected.z)<=1 && Math.abs(projected.x)<=1 && Math.abs(projected.y)<=1))continue;
        const dx=(projected.x-pointer.x)*w/2,dy=(projected.y-pointer.y)*h/2;
        const d=dx*dx+dy*dy;
        if(d<=margin*margin && d<best){
          selected=row;best=d;point.copy(hit);
        }
      }
    }
    if(!selected)for(const row of visible){
      const v=row.vertices;
      for(const [i,j,k] of faces) {
        if(!ray.intersectTriangle(v[i],v[j],v[k],false,hit))continue;
        if(!(Math.abs(projected.copy(hit).project(camera).z)<=1))continue;
        const d=hit.distanceToSquared(ray.origin);
        if(d<best){best=d;selected=row;point.copy(hit)}
      }
    }
    if(selected)return {row:selected,point,depth:point.distanceTo(ray.origin)};
  }
  function enter(x,y,touch) {
    const choice=pick(x,y,touch?13:5);
    if(choice && !blocked(scene,caster,choice.point)){open(choice.row.i);return true}
    return false;
  }
  button.onclick=()=>{
    enabled=!enabled;
    button.setAttribute('aria-pressed',enabled);
    button.title=(enabled?'Hide':'Show')+' photograph funnels (P)';
    dirty();
  };
  return {visible,lines,draw,pick,enter,hover(x,y){
    canvas.style.cursor=x!==undefined && pick(x,y)?'pointer':'';
  }};
}
