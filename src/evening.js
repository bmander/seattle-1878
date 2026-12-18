import { Vector3 } from "three";
import { onPoint } from "./peninsula.js";
import bank from "../public/sound/bank.json" with {type:"json"};

// Outdoor levels in dBA at the given reference radius in metres. The three
// sources are distributed over the open shed. No wall loss or line-source
// approximation. These are hypotheses, not measurements of the historic mill.
const point = (x,y,z) => new Vector3(x,z,-y);
export const mill = [
  {key:"engine", at:point(-420.77,-540.19,-36), db:78, ref:2, mill:true},
  {key:"drive", at:point(-413,-533,-49), db:75, ref:2, mill:true},
  {key:"cut0", at:point(-430,-521.6,-48.7), db:90, ref:2, mill:true},
];

// ISO 9613-1, dB/km from 63 Hz to 8 kHz, 12 C, 80% RH at sea level.
// Integrate powers, not decibels. The band weights include A weighting.
const air = [.102,.361,1.048,2.133,3.742,8.468,26.57,95.58];
export function received({key,db,ref=1,mill=false}, distance) {
  const d = Math.max(ref,distance);
  const km = (d-ref)/1000;
  const power = bank[key].bands.reduce((sum,v,i)=>sum+v*10**(-air[i]*km/10),0);
  // Listening estimate for the mills. Leave the near field alone, then
  // allow 1 dB per doubling for the mixed ground path, capped at 4 dB.
  const excess = mill ? Math.max(0, Math.min(4, Math.log2(d/32))) : 0;
  return db - excess - 20*Math.log10(d/ref) + 10*Math.log10(power);
}
export function millLevel(eye, cutting=true) {
  const sources = cutting ? mill : mill.slice(0,2);
  return 10*Math.log10(sources.reduce((p,s)=>p+10**(received(s,eye.distanceTo(s.at))/10),0));
}

// Use the actual campus trees and the centres of foliage quads in the
// resident town mesh. Keep one candidate per 12 m cell, independent of LOD.
export function perches(woods,geo) {
  const cells=new Map();
  function add(x,y,z,h) {
    if(h<3 || z< -54.65 || y>760 || y< -1050 || x< -650 || x>480) return;
    const cell=Math.floor(x/12)+","+Math.floor(y/12);
    if (!(cells.get(cell)?.h>=h)) cells.set(cell,{x,y,z,h});
  }
  for(const [kind,x,y,z,s] of woods)
    if(kind!=="Brush") add(x,y,z,s*(kind==="Evergreen" || kind.startsWith("Fir") ? 20 : 10));
  const {index,attributes:{position:p,ink}}=geo;
  for(let i=0;i+5<index.count;i+=3) {
    const a=index.getX(i), kind=ink.getX(a)%64;
    if(kind!==52 && kind!==53) continue;
    const b=index.getX(i+1),c=index.getX(i+2);
    if(index.getX(i+3)!==a || index.getX(i+4)!==c || Math.abs(p.getY(a)-p.getY(b))>.2) continue;
    add((p.getX(a)+p.getX(b))/2,-(p.getZ(a)+p.getZ(b))/2,p.getY(a),p.getY(c)-p.getY(a));
    i+=3;
  }
  return [...cells.values()];
}

export function randomSeries(seed) {
  return () => (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
}

// A sparse population of potential *singers*, not a count of all birds.
// Spacing in metres applies within species, not between different species.
export function territories(trees) {
  const random=randomSeries(18780501);
  const birds=[];
  const edges=trees.map(t=>({...t,rank:random()})).sort((a,b)=>a.rank-b.rank);
  for(const [kind,spacing,level,eligible] of [
    ["robin",114,84,t=>t.h>=5],
    ["song",89,81,t=>t.h<=10],
    ["crown",158,81,t=>t.h<=8 && t.y> -430],
    ["towhee",142,79,t=>t.h<=11 && (t.x> -240 || t.y>60)],
    ["wren",230,81,t=>t.h>=11 && (t.x>100 || t.y>420)],
  ]) {
    const claimed=[];
    for(const tree of edges) {
      const {x,y,z,h}=tree;
      if(!eligible(tree) || claimed.some(t=>Math.hypot(x-t.x,y-t.y)<spacing) ||
         birds.some(b=>Math.hypot(x-b.at.x,y+b.at.z)<18)) continue;
      claimed.push(tree);
      const height=kind==="robin"?h*.76:kind==="crown"?2.8:1+random()*1.4;
      birds.push({kind,at:point(x,y,z+height),db:level+random()*4-2,rate:.97+random()*.06});
    }
  }
  return birds;
}

export function townSounds(city,terrain,woods,geo) {
  const home=(id,dx=0,dy=0)=>{
    const [x,y]=city.inventory.find(site=>site.id===id).parts[0];
    return point(x+dx,y+dy,terrain.height(x,y)+2.4);
  };
  const rail=city.place.peninsula.rail;
  return {
    birds:territories(perches(woods,geo)),
    loops:[...mill.slice(0,2),
      {key:"grist",at:point(-380,-42,-49),db:70,ref:2,mill:true},
      {key:"plane",at:home("S423"),db:78,ref:2,mill:true}],
    tracks:rail.slice(0,7).map(p=>point(...onPoint(city.place,p),p[2]+1.2)),
    shed:home("S420"), flats:point(-541,-895,-53.5),
    pianos:[home("S371",-6,4),home("S260",-3),home("S432",-3)],
    dishes:[home("S005"),home("S072"),home("S371",5),home("S274"),home("S432",3)],
    work:[home("S441",9),home("S095",-5),home("S409"),home("S274",8),home("S379",6)],
    yards:[home("S005",6),home("S260",11),home("S409",9),home("S274",15)],
  };
}

// Event times are real seconds, even on the accelerated guided walk. Generate
// phrases and rests rather than retriggering sounds on entering a tile.
export function eveningScore(town,listener,random=Math.random) {
  const between=(a,b)=>a+(b-a)*random();
  const pick=list=>list[Math.floor(random()*list.length)];
  const timers=[];
  function every(first,action) { timers.push({due:first,action}); }
  const emit=(key,at,db,rate=1)=>({key,at,db,rate});
  every(between(2,10), (play)=>{
    const key=pick(["cut0","cut1","cut2"]);
    play({...mill[2],key,rate:between(.97,1.02)});
    return bank[key].length+between(9,23);
  });
  let lastHammer=-1, lastRun=-1;
  every(between(3,17),(play)=>{
    // Each clip is a continuous run of real hammer blows. Vary the pace of the
    // performance slightly, keeping the human rhythm inside each run.
    lastHammer=(lastHammer+1+Math.floor(random()*(town.work.length-1)))%town.work.length;
    lastRun=(lastRun+1+Math.floor(random()*5))%6;
    play(emit("blow"+lastRun,town.work[lastHammer],between(92,97),between(.96,1.04)));
    return between(12,36);
  });
  every(between(4,38),play=>{
    play(emit(pick(["cars0","cars1"]),pick(town.tracks),99,between(.94,1.02)));
    return between(64,164);
  });
  every(between(18,62),play=>{play(emit("steam",town.shed,84));return between(87,183);});
  every(between(13,56),play=>{play(emit("killdeer0",town.flats,83));return between(61,160);});
  every(between(28,78),play=>{
    // Choose a different yard each time the listener is too close.
    const yards=town.yards.filter(at=>at.distanceTo(listener)>125);
    if(yards.length)play(emit("bark",pick(yards),93,between(.84,1.07)));
    return between(87,224);
  });
  for(const at of town.pianos) {
    let take=random()<.5?0:1;
    every(between(2,17),play=>{
      play(emit("piano"+take,at,68,between(.95,1.02)));
      take=1-take;
      return between(36,82);
    });
  }
  for(const at of town.dishes) {
    every(between(1,24),play=>{
      play(emit("cup"+Math.floor(random()*3),at,between(62,68),between(.92,1.1)));
      return between(17,54);
    });
    every(between(22,114),play=>{play(emit("door",at,78));return between(100,240);});
  }
  // High-perched robins sing in bouts. Lower voices and forest songs
  // are increasingly intermittent at this hour.
  for(const bird of town.birds) {
    const {kind}=bird;
    const [count,lo,hi]={
      robin:[4,11,30],song:[4,21,57],crown:[2,38,86],towhee:[2,55,148],wren:[1,94,235],
    }[kind];
    let variant=Math.floor(random()*count), left=0;
    every(between(0,(hi+lo)*.5),play=>{
      if(!left) left=kind==="robin" ? 3+Math.floor(random()*3) : random()<.27 && kind!=="wren"?2:1;
      variant=(variant+1+Math.floor(random()*(count-1)))%count;
      const key=kind+variant;
      play({...bird,key,db:bird.db-between(0,3)});
      if(--left) return bank[key].length/bird.rate+(kind==="robin"?between(.5,1.85):between(3,9));
      return between(lo,hi);
    });
  }
  // Usually the exhaust blends into the engine wash. Occasionally a
  // stronger puff carries clear of the stack, sometimes with a weaker
  // return half a revolution later (21 turns every 16 seconds).
  let lastPuff=-1;
  every(between(2,6),play=>{
    lastPuff=(lastPuff+1+Math.floor(random()*3))%4;
    const db=between(84,86);
    const puff=(i,drop)=>({...mill[0],key:"puff"+i,db:db-drop,rate:between(.96,1.04)});
    play(puff(lastPuff,0));
    if(random()<.32)play(puff((lastPuff+1)%4,4),8/21);
    return between(7,16);
  });
  return (now,play)=>{
    for(const timer of timers) if(timer.due<=now)
      timer.due=now+timer.action(play);
  };
}
