import { heightAt } from "./sun.js";
import { evening, when } from "./time.js";
import { Vector3, Quaternion } from "three";
import { eveningScore, millBed, perches, territories, townSounds, received, stirring } from "./evening.js";
import bank from "../public/sound/bank.json" with { type:"json" };

const amp = db => 10**(db/20);
// The files that sound in a year. Only the birds sing in all of them.
export const soundsOf = year => evening(year) ? ["birds","town","bark"] : ["birds"];
export async function loadSounds(ctx,files) {
  const read = async file => {
    // Nobody hears anything before the first click, so the town comes first.
    const r = await fetch("sound/"+file+".mp3?v=halves",{priority:"low"});
    if (!r.ok) throw new Error("Missing sound: "+file);
    return [file,await ctx.decodeAudioData(await r.arrayBuffer())];
  };
  return Object.fromEntries(await Promise.all(files.map(read)));
}

// A short stereo scattering tail for outdoor reflections. No continuous
// background bed. The impulse decays completely in under half a second.
function reflections(ctx, input, output) {
  const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*.46),ctx.sampleRate);
  for(let c=0;c<2;c++){
    const data=ir.getChannelData(c);
    let seed=827+c*92, sample=0;
    for(let i=0;i<data.length;i++){
      const t=i/ctx.sampleRate;
      if(t<.024) continue;
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      sample=.71*sample+.29*(seed/2147483648-1);
      data[i]=sample*Math.exp(-13*(t-.024));
    }
    for(const [ms,v] of [[43,.91],[76,-.72],[137,.52]])
      data[Math.round((ms+c*v*4)*ctx.sampleRate/1000)] += v;
    const norm=.13/Math.sqrt(data.reduce((s,x)=>s+x*x,0));
    for(let i=0;i<data.length;i++)data[i]*=norm;
  }
  const room=ctx.createConvolver();
  room.normalize=false;
  room.buffer=ir;
  input.connect(room).connect(output);
}

// Three critically damped low passes approximate the air's spectral tilt.
// Normalize their integrated A-weighted power so distance loss is applied
// once, using the octave calculation in received().
function transmission(source,distance,rate) {
  const km=Math.max(.001,(distance-(source.ref||1))/1000);
  const fc=Math.min(rate*.46,3490/Math.sqrt(km));
  const c=Math.tan(Math.PI*fc/rate);
  const power=bank[source.key].bands.reduce((sum,p,j)=>{
    const ratio=Math.tan(Math.PI*62.5*2**j/rate)/c;
    return sum+p/(1+ratio*ratio)**6;
  },0);
  return [fc,10*Math.log10(Math.max(power,1e-9))];
}

// buffers has the files by name, and may get more of them later. Then begin() starts what goes on
// all the time.
export function soundField(ctx,buffers,town,camera,random=Math.random,heard=()=>true) {
  const output=ctx.createGain(), mix=ctx.createGain(), sum=ctx.createGain();
  mix.connect(sum);
  reflections(ctx,mix,sum);
  const guard=ctx.createDynamicsCompressor();
  guard.threshold.value=-10;
  guard.ratio.value=12;
  guard.knee.value=8;
  guard.attack.value=.002;
  guard.release.value=.28;
  sum.connect(guard).connect(output);
  output.gain.value=0;
  output.connect(ctx.destination);
  const active=new Set(), local=new Vector3(), inverse=new Quaternion();
  const score=eveningScore(town,camera.position,random);
  const epoch=ctx.currentTime;
  let lastTick=-1;
  function position(voice,now,fresh) {
    const {source,pan,level,filters}=voice;
    const d=local.subVectors(source.at,camera.position).length();
    // Keep the audio listener at the origin. Rotate world bearings into
    // ear coordinates, including the actual tilt and roll of photo cameras.
    local.applyQuaternion(inverse).normalize();
    const set=(param,value)=>{
      if(fresh) param.value=value;
      else param.setTargetAtTime(value,now,.032);
    };
    set(pan.positionX,local.x);
    set(pan.positionY,local.y);
    set(pan.positionZ,local.z);
    const on=heard(source);
    if(Math.abs(d-voice.distance)<.06 && voice.on===on)return;
    voice.distance=d;
    voice.on=on;
    const [fc,loss]=transmission(source,d,ctx.sampleRate);
    for(const f of filters)set(f.frequency,fc);
    const db=received(source,d);
    // Preserve relative levels uphill. Taper close machinery above 60 dBA
    // for headphone headroom. Device volume determines actual ear SPL.
    const target=db<=60?db:60+11*(1-Math.exp((60-db)/11));
    set(level.gain,on?amp(target-90-bank[source.key].db-loss):0);
  }

  // The 55 rpm engine drives a roughly 420 rpm saw through step-up
  // gearing. Match the dip baked into the cut, then let the governor
  // recover. Schedule against the audio clock, independent of frame rate.
  const loops={};
  let bed=millBed();
  function loadSaw(start,length) {
    const {rate,nominal}=loops.main;
    rate.setValueAtTime(nominal,start);
    rate.linearRampToValueAtTime(.947*nominal,start+.84);
    rate.setValueAtTime(.947*nominal,start+length-1.04);
    rate.linearRampToValueAtTime(1.012*nominal,start+length+.15);
    rate.linearRampToValueAtTime(nominal,start+length+1.3);
  }
  // Yesler's machines pass through a gain of their own, one for each kind.
  const shares={};
  for(const key of ["main","small","saw"]) {
    shares[key]=ctx.createGain();
    shares[key].connect(mix);
  }
  // As a visitor comes to the mill, its computed voice takes the place of the bed.
  // Whatever stands still in the mill is not heard from afar either.
  function mill(level,state) {
    const next=millBed(level,state), now=ctx.currentTime;
    for(const key in shares) if(Math.abs(next.share[key]-bed.share[key])>.002 || next.share[key]!==bed.share[key] && next.share[key]%1===0) {
      shares[key].gain.setTargetAtTime(next.share[key],now,.08);
      bed.share[key]=next.share[key];
    }
    for(const key in loops) if(Math.abs(next.speed[key]-bed.speed[key])>.004 || next.speed[key]!==bed.speed[key] && next.speed[key]===1) {
      const {rate,nominal}=loops[key];
      // The clip of a cut may have laid its dip ahead. The true speed goes first.
      rate.cancelScheduledValues(now);
      rate.setTargetAtTime(nominal*next.speed[key],now,.1);
      bed.speed[key]=next.speed[key];
    }
  }
  function play(source,delay=0,loop=false) {
    if(source.cutting && bed.share.saw<=0) return;
    const d=camera.position.distanceTo(source.at);
    if(!loop && (!heard(source) || !source.mill && received(source,d)<25)) return;
    const clip=bank[source.key];
    if(!buffers[clip.file]) return;
    const node=ctx.createBufferSource();
    node.buffer=buffers[clip.file];
    const nominal=source.rpm ? source.rpm*clip.length/(60*clip.turns) : source.rate||1;
    node.playbackRate.value=nominal;
    const pan=ctx.createPanner(), level=ctx.createGain();
    pan.panningModel="HRTF";
    pan.rolloffFactor=0;
    let prev=node;
    const filters=[];
    for(let i=0;i<3;i++){
      const f=ctx.createBiquadFilter();
      f.type="lowpass";
      f.Q.value=-6.0206;
      prev.connect(f);
      filters.push(f);
      prev=f;
    }
    prev.connect(level).connect(pan).connect(source.yesler ? shares[source.yesler] : mix);
    const voice={source,level,pan,filters,distance:Infinity};
    active.add(voice);
    position(voice,ctx.currentTime,true);
    node.onended=()=>{
      active.delete(voice);
      node.disconnect();
      for(const filter of filters)filter.disconnect();
      level.disconnect();
      pan.disconnect();
    };
    if(loop) {
      if(source.yesler) loops[source.yesler]={rate:node.playbackRate,nominal};
      node.loop=true;
      node.loopStart=clip.start;
      node.loopEnd=clip.start+clip.length;
      node.start(ctx.currentTime,clip.start);
    } else {
      // Compute travel time at emission. Avoid pitch sweeps during a hop.
      const start=ctx.currentTime+delay+d/339;
      if(source.cutting && bed.share.main===1) loadSaw(start,clip.length);
      node.start(start,clip.start,clip.length);
    }
  }
  inverse.copy(camera.quaternion).invert();
  let waiting=town.loops;
  function begin() {
    const ready=waiting.filter(s=>buffers[bank[s.key].file]);
    waiting=waiting.filter(s=>!ready.includes(s));
    for(const s of ready)play(s,0,true);
  }
  begin();
  function move() {
    inverse.copy(camera.quaternion).invert();
    for(const voice of active)position(voice,ctx.currentTime,false);
  }
  function tick() {
    const time=ctx.currentTime-epoch;
    if(time-lastTick<.11)return;
    lastTick=time;
    score(time,play);
  }
  function volume(value) {
    output.gain.setTargetAtTime(value,ctx.currentTime,.045);
  }
  const birds=list=>score.birds(list,ctx.currentTime-epoch);
  return {begin,move,tick,volume,mill,birds,ctx,mix,camera};
}

// base() gives the mesh with the trees of the town.
export function soundControls(viewer,city,terrain,base) {
  const [toggle,volume,status]=["sound","loudness","soundStatus"].map(id=>document.getElementById(id));
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio) {
    toggle.checked=false;
    toggle.disabled=volume.disabled=true;
    status.textContent="Not available in this browser";
    return {start() {},move() {},renew() {},field:()=>null};
  }
  let ctx,field,loading=false,failed=false,interval,sleep;
  const buffers={};
  const missing=()=>[...new Set([when.now,when.goal].flatMap(soundsOf))].filter(file=>!buffers[file]);
  // With another year other sounds can be missing.
  const tick=()=>{ field.tick(); if(!failed)start(); };
  const audible=()=>toggle.checked && !document.hidden;
  const level=()=>audible()?(volume.value/100)**1.5:0;
  function message() {
    if(!toggle.checked) return "Off";
    if(failed) return "Unavailable. Turn off and on to retry.";
    if(loading) return "Loading…";
    return ctx?.state==="running" ? "On" : "Starts when you click, tap or press a key";
  }
  function update() {
    clearTimeout(sleep);
    clearInterval(interval);
    field?.volume(level());
    if(audible() && field) {
      field.move();
      field.tick();
      interval=setInterval(tick,160);
    } else if(!audible() && ctx?.state==="running") {
      sleep=setTimeout(()=>ctx.suspend().catch(()=>{}),240);
    }
    status.textContent=message();
  }
  // Browsers hold the audio of a new page until the visitor does something.
  // Everything is loaded by then, so the first click or key only resumes it.
  function wake() {
    if(audible() && ctx && ctx.state!=="running") ctx.resume().catch(()=>{});
  }
  async function start() {
    const files=missing();
    if(!toggle.checked || loading || field && !files.length) return;
    loading=true;
    failed=false;
    try {
      if(!ctx) {
        ctx=new Audio();
        ctx.onstatechange=update;
      }
      wake();
      update();
      Object.assign(buffers,await loadSounds(ctx,files));
      const town=field ? null : townSounds(city,terrain,viewer.terrain.woods,base().geometry);
      if(field) field.begin();
      // Only the birds sing in every year.
      else field=soundField(ctx,buffers,town,viewer.camera,Math.random,source=>(!!source.kind || evening(when.now)) && (when.evening || stirring(source,when.hour,heightAt(when.at))));
    } catch(error) {
      failed=true;
      console.warn("Evening audio unavailable",error);
    }
    loading=false;
    update();
  }
  toggle.addEventListener("change",()=>{
    wake();
    update();
    start();
  });
  volume.oninput=()=>field?.volume(level());
  document.addEventListener("visibilitychange",()=>{
    wake();
    update();
  });
  for(const event of ["pointerdown","touchend","keydown"])
    window.addEventListener(event,wake,{capture:true,passive:true});
  update();
  return {
    // Once the date is known, which tells what sounds.
    start,
    move() { if(audible()) field?.move(); },
    // The town has more trees than before.
    renew() { field?.birds(territories(perches(viewer.terrain.woods,base().geometry))); },
    // For the engines and the mill: the mix they join, or null while nothing can be heard.
    field:()=>field && audible() && ctx.state==="running" ? field : null,
  };
}
