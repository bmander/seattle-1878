// The two frontages occupy the same lots. Use one phase for rendering,
// surface heights, the register and collisions, independent of walk position.
export const LATER = 0, LAVA = 1, LIVERY = 2;
export function millPhase(pose, checked) {
  if (!pose.photo) return pose.walk && pose.earlyMill ? LAVA : LATER;
  return !checked ? LATER : pose.photo.j === 28 ? LAVA : pose.photo.j === 18 ? LIVERY : LATER;
}

const clamp = v => Math.max(0, Math.min(1, v));
function smooth(a,b,x) {
  const t = clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
export function millHeight(u,v,z,k,phase) {
  if (!phase || k===43 || u<=52 || u>=139 || v<=-181 || v>=-11) return z;
  const sx = clamp(Math.min((u-52)/16,(139-u)/10));
  const sy = clamp(Math.min((v+181)/36,(-30-v)/21));
  // Keep both lots north of Main level. The early street descends
  // across the yard to the east and north, clear of both roof frames.
  const yardEdge = Math.max(clamp((u-76)/15),clamp((v+155)/26));
  // Retain the Main Street pad under S438 and the two walks.
  // Blend back to South Second at the existing grid lines.
  const stableLot = clamp((u-97)/6)*clamp((-v-145)/10);
  const drop = phase===LAVA ? 3*sx*sy*yardEdge*(1-stableLot) : 0;
  if (k!==41 && k!==46) return z-drop;
  // The yard in both early views rises to Mill behind the shed.
  const flare = Math.max(0,Math.min(19,(-v-24)*.65));
  const yard = smooth(76,81,u+flare)*(1-smooth(90,103,u))
             * smooth(-68,-51,v)*(1-smooth(-23,-11,v));
  const depth = Math.max(drop,3*yard);
  if (k===41) return z+smooth(0,.75,depth)*Math.min(0,-51.85-depth-z);
  return z-depth;
}

// Keep the actual triangles in sync with the walk. Discarding a shop in
// the fragment shader alone leaves an invisible wall for funnel clicks.
export function prepareMill(group,place) {
  const c=Math.cos(place.angle),s=Math.sin(place.angle);
  const updates=[];
  for (const m of group.children) {
    const geo=m.geometry, {position:p,ink}=geo.attributes;
    if (!ink) {
      if (m.userData.laterMill) updates.push(q=>{m.visible=!q;});
      if (m.userData.smithy) {
        const z=m.position.y;
        updates.push(q=>{m.position.y=z-(q===LAVA?3:0);});
      }
      continue;
    }
    const edits=[];
    let stores=false;
    for(let i=0;i<p.count;i++){
      if(m.userData?.fitted?.some(([a,b])=>i>=a && i<b))continue;
      const y=-p.getZ(i);
      if(y>=-550)continue;
      const k=ink.getX(i);
      if(k>=192){stores=true;continue;}
      const x=p.getX(i)-place.origin[0],dy=y-place.origin[1];
      const u=x*c+dy*s,v=dy*c-x*s;
      if(u<=52||u>=139||v<=-181||v>=-11)continue;
      const z=p.getY(i), low=millHeight(u,v,z,k,LAVA);
      if(low!==z)edits.push([i,z,low,millHeight(u,v,z,k,LIVERY)]);
    }
    if(stores){
      // Stable partition once on decode. Three.js uses drawRange for
      // both depth rendering and ray intersections.
      const idx=geo.index.array, later=[];
      let end=0;
      for(let j=0;j<idx.length;j+=3){
        const i=idx[j];
        if(ink.getX(i)>=192 && -p.getZ(i)<-550)later.push(i,idx[j+1],idx[j+2]);
        else {idx[end++]=i;idx[end++]=idx[j+1];idx[end++]=idx[j+2];}
      }
      idx.set(later,end);
      updates.push(q=>geo.setDrawRange(0,q?end:idx.length));
    }
    if(edits.length) updates.push(q=>{
      for(const row of edits)p.setY(row[0],row[1+q]);
      p.needsUpdate=true;
      geo.computeBoundingSphere();
    });
  }
  let previous=LATER;
  return phase=>{
    if(previous===phase)return;
    for(const set of updates)set(phase);
    previous=phase;
  };
}
