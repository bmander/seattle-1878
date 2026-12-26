import { Vector3 } from "three";
import { onPoint } from "./peninsula.js";
import bank from "../public/sound/bank.json" with {type:"json"};

// Outdoor levels in dBA at the given reference radius in metres. The three
// sources are distributed over the open shed. No wall loss or line-source
// approximation. These are hypotheses, not measurements of the historic mill.
// yesler marks what the computed voice of the mill (millSound.js) replaces nearby.
const point = (x,y,z) => new Vector3(x,z,-y);
export const mill = [
  {key:"engine", at:point(-420.77,-540.19,-36), db:78, ref:2, mill:true, yesler:"main", rpm:55},
  {key:"drive", at:point(-413,-533,-49), db:74, ref:2, mill:true, yesler:"small", rpm:86.25},
  {key:"cut0", at:point(-430,-521.6,-48.7), db:90, ref:2, mill:true, yesler:"saw"},
];

// ISO 9613-1, dB/km from 63 Hz to 8 kHz, 12 C, 80% RH at sea level.
// Integrate powers, not decibels. The band weights include A weighting.
const air = [.102,.361,1.048,2.133,3.742,8.468,26.57,95.58];
// How loud and how fast the bed plays each of those. level is the share of the
// computed voice, which takes over as one comes near. state tells how the machines
// run as parts of their usual speed, and is missing while nobody works the mill.
export function millBed(level=0,state) {
  const clear=level>=1 ? 0 : Math.cos(Math.PI/2*Math.max(0,level));
  const share={}, speed={};
  for(const key of ["main","small"]) {
    // From afar the ear does not follow the governor. The dips of the cuts are in the score.
    const v=state?Math.max(0,state[key]):1, usual=level<=0 && Math.abs(v-1)<.12;
    speed[key]=usual?1:Math.max(.05,v);
    share[key]=usual?1:clear*Math.min(1,v/.8)**1.5;
  }
  share.saw=state && !state.sawing ? 0 : clear;
  return {share,speed};
}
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
      {key:"grist",at:home("S380",1.8,1.0),db:70,ref:2,mill:true},
      {key:"plane",at:home("S423"),db:78,ref:2,mill:true}],
    tracks:rail.slice(0,7).map(p=>point(...onPoint(city.place,p),p[2]+1.2)),
    // Steam of an engine waiting in the yard. The engine house came after 1878.
    shed:point(...onPoint(city.place,rail[0]),rail[0][2]+1.2), flats:point(-541,-895,-53.5),
    pianos:[home("S371",-6,4),home("S260",-3),home("S432",-3)],
    dishes:[home("S005"),home("S072"),home("S371",5),home("S274"),home("S432",3)],
    work:[home("S441",9),home("S095",-5),home("S409"),home("S274",8),home("S379",6)],
    yards:[home("S005",6),home("S260",11),home("S409",9),home("S274",15)],
  };
}

// Whether a sound belongs to an hour, with the height of the sun in degrees. The birds sing and
// the carpenters work from the first light to the end of the dusk, and the houses sleep at
// night. The mill, the yard engine and the dogs are heard at any time.
export function stirring({kind,key},hour,alt) {
  const light=alt>-8;
  if(kind || key.startsWith("killdeer"))return light;
  if(key.startsWith("blow"))return light && hour>6;
  if(key.startsWith("piano"))return hour>9 && hour<22.5;
  if(key.startsWith("cup") || key==="door")return hour>5.5 && hour<23;
  return true;
}

// Event times are real seconds. Generate phrases and rests rather than
// retriggering sounds on entering a tile.
export function eveningScore(town,listener,random=Math.random) {
  const between=(a,b)=>a+(b-a)*random();
  const pick=list=>list[Math.floor(random()*list.length)];
  const timers=[];
  function every(first,action) { timers.push({due:first,action}); }
  const emit=(key,at,db,rate=1)=>({key,at,db,rate});
  every(between(2,10), (play)=>{
    const key=pick(["cut0","cut1","cut2"]);
    play({...mill[2],key,cutting:true});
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
  function sing(bird) {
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
  const others=timers.length;
  town.birds.forEach(sing);
  const score=(now,play)=>{
    for(const timer of timers) if(timer.due<=now)
      timer.due=now+timer.action(play);
  };
  // Other birds from now on, once more trees are there.
  score.birds=(birds,now)=>{
    timers.length=others;
    birds.forEach(sing);
    for(const timer of timers.slice(others)) timer.due+=now;
  };
  return score;
}
