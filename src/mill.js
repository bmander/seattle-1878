// The two frontages occupy the same lots. Their dates do not fix the
// street grade. Cache one surface for each combination on tile decode.
export const GABLES = 1, LOWER = 2;
// Before this year the early gables stood, and links to them open on the date of photograph P.
export const FRONTAGE = 1873, BEFORE = 1872.5;
export function millSettings(params, district) {
  const site = params.get("site");
  return {
    earlyMill: district.early.some(s => s.id === site) ||
      (params.get("mill") === "early" && !district.laterIds.includes(site)),
    lowGrade: params.get("millGrade") !== "high",
  };
}

// The date chooses the frontage, in a photograph as in the walk. See redate() in main.js.
export function millPhase(pose, photoLow) {
  const j = pose.photo?.j;
  const comparison = j === 28 || j === 18; // Lava Beds P and the view across the livery AV
  const low = comparison ? (photoLow ?? (j === 28)) : pose.lowGrade;
  return (pose.earlyMill ? GABLES : 0) | (low ? LOWER : 0);
}

const clamp = v => Math.max(0, Math.min(1, v));
function smooth(a,b,x) {
  const t = clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
// lower is place.lowerTown: the level of these yards, and how far the
// earlier street lay beneath them.
export function millHeight(u,v,z,k,phase,lower) {
  if (k===43 || u<=52 || u>=139 || v<=-181 || v>=-11) return z;
  const sx = clamp(Math.min((u-52)/16,(139-u)/10));
  const sy = clamp(Math.min((v+181)/36,(-30-v)/21));
  // Keep both lots north of Main level. The lower street descends
  // across the yard to the east and north, clear of both roof frames.
  const yardEdge = Math.max(clamp((u-76)/15),clamp((v+155)/26));
  // Retain the Main Street pad under S438 and the two walks.
  // Blend back to South Second at the existing grid lines.
  const stableLot = clamp((u-97)/6)*clamp((-v-145)/10);
  const drop = phase & LOWER ? lower.earlyDrop*sx*sy*yardEdge*(1-stableLot) : 0;
  if (k!==41 && k!==46) return z-drop;
  // Keep the coarse hillside (41) below both yard surfaces. Otherwise
  // interpolation across the lot changes the west edge of the road.
  // The detailed yard (46) steps down to the shed only inside the lot.
  const flare = Math.max(0,Math.min(19,(-v-24)*.65));
  const yard = smooth(76,81,u+flare)*(1-smooth(89,91,u))
             * smooth(-68,-51,v)*(1-smooth(-23,-11,v));
  const depth = (k===41 || (phase & GABLES)) ? Math.max(drop,3*yard) : drop;
  if (k===41) return z+smooth(0,.75,depth)*Math.min(0,lower.level-.3-depth-z);
  return z-depth;
}

// Keep the actual triangles in sync with the walk. Discarding a shop in
// the fragment shader alone leaves an invisible wall for funnel clicks.
export function prepareMill(group,place) {
  const c=Math.cos(place.angle),s=Math.sin(place.angle);
  const updates=[], lower=place.lowerTown;
  for (const m of group.children) {
    const geo=m.geometry, {position:p,ink}=geo.attributes;
    if (!ink) {
      if (m.userData.laterMill) updates.push(q=>{m.visible=!(q & GABLES);});
      if (m.userData.smithy) {
        const z=m.position.y;
        updates.push(q=>{m.position.y=z-(q & LOWER ? lower.earlyDrop : 0);});
      }
      continue;
    }
    const edits=[];
    // Plain arrays, for there are many corners and few of them lie here.
    const at=(p.data ?? p).array,wide=p.data?.stride ?? p.itemSize,off=p.offset ?? 0;
    let stores=false;
    for(let i=0;i<p.count;i++){
      if(m.userData?.fitted?.some(([a,b])=>i>=a && i<b))continue;
      const y=-at[i*wide+off+2];
      if(y>=-550)continue;
      const k=ink.getX(i);
      if(k>=192){stores=true;continue;}
      const x=p.getX(i)-place.origin[0],dy=y-place.origin[1];
      const u=x*c+dy*s,v=dy*c-x*s;
      if(u<=52||u>=139||v<=-181||v>=-11)continue;
      const z=p.getY(i), both=millHeight(u,v,z,k,GABLES | LOWER,lower);
      if(both!==z)edits.push([i,...[0,GABLES,LOWER].map(q=>millHeight(u,v,z,k,q,lower)),both]);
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
      updates.push(q=>geo.setDrawRange(0,q & GABLES ? end : idx.length));
    }
    if(edits.length) updates.push(q=>{
      for(const row of edits)p.setY(row[0],row[1+q]);
      p.needsUpdate=true;
      geo.computeBoundingSphere();
    });
  }
  let previous;
  return phase=>{
    if(previous===phase)return;
    for(const set of updates)set(phase);
    previous=phase;
  };
}
