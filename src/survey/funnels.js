import {
  BufferAttribute, BufferGeometry, Frustum, LineBasicMaterial, LineSegments,
  Matrix4, Plane, Raycaster, Vector2, Vector3, Vector4,
} from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { frustum } from './photoGeometry.js';
import { dates } from './researchPanel.js';

// Optical-axis distance, in the same metres as the street survey. The width
// and height then follow from each photograph's lens and aspect ratio.
const DEPTH = 8;
const faces = [[0,1,2],[0,2,3],[0,3,4],[0,4,1],[1,2,3],[1,3,4]];
const edges = [[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1]];

export function makeWires(camera,photos) {
  const rows = photos.map((q,i) => {
    const {apex,rays} = frustum(q);
    const vertices = [apex,...rays.map(ray=>apex.clone().addScaledVector(ray,DEPTH))];
    // The four sides and the picture, as planes that face the middle.
    const middle=vertices.reduce((sum,v)=>sum.add(v),new Vector3()).divideScalar(vertices.length);
    const walls=faces.slice(0,5).map(f=>{
      const plane=new Plane().setFromCoplanarPoints(...f.map(k=>vertices[k]));
      return plane.distanceToPoint(middle)<0?plane.negate():plane;
    });
    return {q,i,apex,vertices,walls};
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
      // From inside, a funnel is on every side and would catch most clicks. It
      // is still drawn, but the mouse passes through to what lies beyond it.
      row.inside=row.walls.every(plane=>plane.distanceToPoint(camera.position)>0);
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

// The funnel under the mouse once more, in broad bright lines. The graphics card draws a plain
// line one pixel wide at most, so these are narrow quads. They hide behind the town as the wires do.
export function makeHighlight() {
  const g=new LineSegmentsGeometry().setPositions(new Float32Array(edges.length*6));
  const mesh=new LineSegments2(g,new LineMaterial({
    color:0xffffff, linewidth:3.5, depthTest:true, depthWrite:false, transparent:true,
  }));
  mesh.name='Camera funnel under the mouse';
  mesh.visible=mesh.frustumCulled=false;
  mesh.renderOrder=1;
  mesh.layers.set(1);
  const {data}=g.attributes.instanceStart;
  return {mesh,show(row){
    mesh.visible=!!row;
    if(!row)return;
    edges.forEach(([a,b],i)=>{
      row.vertices[a].toArray(data.array,i*6);
      row.vertices[b].toArray(data.array,i*6+3);
    });
    data.needsUpdate=true;
  }};
}

// The part of an edge within the view, as two points from -1 to 1, or null.
const ends=[new Vector4(),new Vector4()];
function seen(camera,a,b) {
  const [p,q]=ends;
  for(const [v,end] of [[a,p],[b,q]])
    end.set(v.x,v.y,v.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  let from=0,to=1;
  for(const side of [v=>v.w+v.x,v=>v.w-v.x,v=>v.w+v.y,v=>v.w-v.y,v=>v.w+v.z]){
    const d=side(p),e=side(q);
    if(d<0 && e<0)return null;
    if(d<0)from=Math.max(from,d/(d-e));
    else if(e<0)to=Math.min(to,d/(d-e));
  }
  if(from>to)return null;
  return [from,to].map(t=>{
    const w=p.w+(q.w-p.w)*t;
    return {x:(p.x+(q.x-p.x)*t)/w,y:(p.y+(q.y-p.y)*t)/w};
  });
}
// Where the label of a funnel stands, from -1 to 1: over the middle of the upper edge of the
// picture as far as that is in view, and clear of its higher end, else over the highest point
// in view. Null if one looks through a funnel so close that no edge of it is in view.
export function labelPoint(camera,{vertices:v}) {
  const top=seen(camera,v[1],v[2]);
  if(top)return {x:(top[0].x+top[1].x)/2,y:Math.max(top[0].y,top[1].y)};
  return edges.flatMap(([a,b])=>seen(camera,v[a],v[b])??[])
    .reduce((best,p)=>best && best.y>=p.y?best:p,null);
}

// Confirm occlusion only where a wire or a face is under the pointer. Test the actual point on
// the wire when a tap lands just beside a distant edge, not the sky beside it.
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

export function funnels({camera,renderer,scene},photos,open,dirty,busy=()=>false) {
  const canvas=renderer.domElement;
  const hud=document.querySelector('.hud'), shown=document.getElementById('photos');
  const {visible,lines,update}=makeWires(camera,photos);
  const highlight=makeHighlight(), label=document.getElementById('cameraLabel');
  scene.add(lines,highlight.mesh);
  const caster=new Raycaster(), pointer=new Vector2(), hit=new Vector3();
  const projected=new Vector3(), point=new Vector3();
  // The mouse over the canvas, the funnel that a click would open there, and the size of its label.
  let mouse=null, lit=null, size;
  function draw(away) {
    update(away || !shown.checked || hud.hidden);
    // The view may have moved under a mouse that rests.
    light();
    if(lit)place();
  }
  // Returns whether another funnel is lit than before.
  function light() {
    const row=mouse && !busy()?target(...mouse)?.row ?? null:null;
    if(row===lit)return false;
    lit=row;
    highlight.show(row);
    canvas.style.cursor=row?'pointer':'';
    label.hidden=!row;
    if(row){
      label.textContent=dates(row.q);
      size=[label.offsetWidth,label.offsetHeight];
    }
    return true;
  }
  function place() {
    const w=canvas.clientWidth,h=canvas.clientHeight,at=labelPoint(camera,lit);
    const x=at?(at.x+1)*w/2:mouse[0],y=at?(1-at.y)*h/2:mouse[1];
    const inside=(v,most)=>Math.max(8,Math.min(most-8,v));
    label.style.left=inside(x-size[0]/2,w-size[0])+'px';
    label.style.top=inside(y-size[1]-10,h-size[1])+'px';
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
      if(row.inside)continue;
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
      if(row.inside)continue;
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
  // What a click opens: the funnel there, unless something stands before it.
  function target(x,y,margin) {
    const choice=pick(x,y,margin);
    return choice && !blocked(scene,caster,choice.point)?choice:null;
  }
  function enter(x,y,touch) {
    const choice=target(x,y,touch?13:5);
    if(choice)open(choice.row.i);
    return !!choice;
  }
  shown.onchange=dirty;
  // For a mouse that turns the view: the next picture lights what is there then.
  function aim(x,y) { mouse=[x,y]; }
  return {visible,lines,draw,pick,enter,aim,hover(x,y){
    mouse=x===undefined?null:[x,y];
    if(light())dirty();
  }};
}
