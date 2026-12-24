// The building register: every building of 1878 on the Sanborn maps, with its evidence. A page of
// its own, register.html. ?site= opens it at one building.
import {sites as fitSites} from "./fitGeometry.js";
import { gunzipSync } from "fflate";
import L from "leaflet";
import { evidence } from "./buildings.js";
import { researchFor, histories } from "./research.js";
import { chapter, sourceLink } from "./researchPanel.js";
import { fromScene } from "../coords.js";

const $=id=>document.getElementById(id);
const palette={control:"#00605f",estimate:"#6243b4",review:"#af381e"};
const stages={control:"Control-based",estimate:"Photo estimates",review:"To investigate"};
function tag(name,text,cls=""){
  const el=document.createElement(name);
  el.textContent=text;
  el.className=cls;
  return el;
}
const ll=([x,y])=>{
  const {lat,lng}=fromScene({x,y:0,z:-y});
  return [lat,lng];
};
// The walk opens at a photograph, a mark on it, or the front of a building.
const walk=query=>{location.href="./?"+new URLSearchParams(query)};
const photo=(q,mark,site)=>walk({photo:q.letter,...(mark&&{mark}),outline:site.id});

const corner=(z,x,y)=>L.CRS.EPSG3857.pointToLatLng(L.point(x*256,y*256),z);
const bounds=L.latLngBounds(corner(16,10496,22886),corner(16,10499,22890));
const credits='Historical maps via <a href="https://bmander.com/seamap" target="_blank" rel="noopener">bmander.com/seamap</a>';
function sheets(atlas){
  let shown=[];
  function draw(){
    const year=$("edition").value,options={bounds,noWrap:true,keepBuffer:0};
    for(const layer of shown)layer.remove();
    // The overview comes with the walk, closer views from the archive.
    shown=[
      L.tileLayer(`survey/${year}/16/{x}/{y}.png`,{...options,attribution:credits,minNativeZoom:16,maxNativeZoom:16}),
      L.tileLayer(`survey/${year}/17/{x}/{y}.png`,{...options,bounds:L.latLngBounds(corner(17,20993.001,45772.001),corner(17,20996.999,45778.999)),minZoom:17,maxNativeZoom:17,maxZoom:19}),
      L.tileLayer(`https://storage.googleapis.com/seatimemap/${year}/{z}/{x}/{y}.png`,{...options,minZoom:18,maxZoom:19}),
    ].map(layer=>layer.addTo(atlas));
  }
  $("edition").onchange=draw;
  draw();
}

function register(atlas,city){
  const mill=city.place.millPhases,sites=city.inventory.concat(mill.early),early=()=>$("gables").value==="early";
  // The shops of 1878 and the gables before them stood on the same lots.
  const active=s=>!(early()?mill.laterIds:mill.early.map(e=>e.id)).includes(s.id);
  const cards=$("entries"),detail=$("record"),blocks=L.layerGroup().addTo(atlas);
  const layers=new Map();
  let selected=null, subset=sites, focus=null;
  function renderDetail(site){
    detail.replaceChildren();
    if (!site)return;
    detail.append(tag("small",site.id+"   /   "+site.district+"   /   "+(site.evidence?"Map estimate":stages[site.stage])));
    detail.append(tag("h3",site.name));
    const p=site.parts?.[0];
    if(p)detail.append(tag("div",p[2].toFixed(1)+" × "+p[3].toFixed(1)+" m"+(site.parts.length>1?" · main footprint":" · estimated footprint"),"extent"));
    const { points, references } = evidence(site);
    const research=researchFor(site,points,references);
    if(research.title) detail.append(tag("p",research.title,"extent"));
    function sources(label, views, target=detail) {
      const row=tag("div","","sources");
      for(const {photo:q, mark, guide} of views){
        const b=tag("button",q.letter);
        b.title=q.title;
        b.setAttribute("aria-label",label+" · "+q.letter+" · "+q.title);
        b.onclick=()=>photo(q,mark?.id ?? guide,site);
        row.append(b);
      }
      target.append(tag("p",label,"evidence"));
      if(row.childElementCount)target.append(row);
      else target.append(tag("small","No observations in this collection"));
    }
    for(const p of points) {
      if(!p.local)sources(p.feature+" · "+p.i,p.views);
    }
    if(points[0]?.local){
      const choice=tag("select","");
      choice.setAttribute("aria-label","Local fit point");
      points.forEach((p,i)=>choice.add(new Option(p.feature,i)));
      const local=tag("div","");
      detail.append(tag("p","Local fit points"),choice,local);
      choice.onchange=()=>{
        const point=points[+choice.value];
        local.replaceChildren();
        sources(point.feature,point.views,local);
      };
      choice.onchange();
    }
    if(references.length)sources("Reference photographs",references);
    detail.append(tag("p",site.parts ? research.summary : site.notes));
    if(research.notes)detail.append(tag("p",research.notes));
    if(fitSites[site.id]){
      const a=tag("a","Fit building to photographs ↗");
      a.href="fit.html?site="+site.id;
      detail.append(a,tag("br",""));
    }
    if(site.walk || fitSites[site.id]){
      const go=tag("button","Walk to this frontage","walkSite");
      go.onclick=()=>walk({place:site.walk || fitSites[site.id].walk});
      detail.append(go);
    }
    for(const [url,label] of research.docs)detail.append(sourceLink(label+" ↗",url),tag("br",""));
    if(site.parts)for(const id of research.chapters)detail.append(chapter(id));
  }
  function select(site,move=true){
    if(focus)focus.remove();
    selected=site;
    const group=layers.get(site);
    const bounds=group.getBounds();
    focus=L.circleMarker(bounds.getCenter(),{radius:15,color:"#152733",weight:2.5,fill:false,interactive:false}).addTo(atlas);
    if(move)atlas.setView(bounds.getCenter(),Math.max(17.5,atlas.getZoom()),{animate:false});
    renderDetail(site);
    document.querySelectorAll("#entries button").forEach(b=>b.classList.toggle("current",b.dataset.site===site.id));
    detail.scrollIntoView({block:"nearest"});
  }
  for(const site of sites){
    const group=L.featureGroup(),color=palette[site.stage];
    function add(shape){
      shape.bindTooltip(site.name,{sticky:true}).on("click",()=>select(site)).addTo(group);
    }
    for(const [x,y,w,d,r,shear=0] of site.parts||[]){
      const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>ll([
        x+(i*w*Math.cos(r)-(j*d+i*w*shear)*Math.sin(r))/2,
        y+(i*w*Math.sin(r)+(j*d+i*w*shear)*Math.cos(r))/2]));
      add(L.polygon(corners,{color,weight:1.6,fillOpacity:.66}));
    }
    if(site.point)add(L.circleMarker(ll(site.point),{radius:5,color,weight:2,fillColor:"#ffefe2",fillOpacity:1}));
    layers.set(site,group);
  }
  const district=$("district"),stage=$("stage"),term=$("findSite");
  for(const name of [...new Set(sites.map(s=>s.district))].sort())district.add(new Option(name,name));
  function refit(){
    if(!subset.length)return;
    const b=L.latLngBounds([]);
    subset.forEach(s=>b.extend(layers.get(s).getBounds()));
    atlas.fitBounds(b,{padding:[22,22],maxZoom:18,animate:false});
  }
  function filter(move=true){
    const query=term.value.trim().toLowerCase();
    subset=sites.filter(s=>active(s)&&(!district.value||s.district===district.value)
      &&(!stage.value||s.stage===stage.value)
      &&[s.id,s.name,s.district,histories[s.id]?.title,...s.controls.flatMap(c=>[c.id,c.feature,String(c.i)])].join(" ").toLowerCase().includes(query));
    cards.replaceChildren();
    for(const s of sites){
      const layer=layers.get(s);
      if(subset.includes(s))blocks.addLayer(layer);
      else blocks.removeLayer(layer);
    }
    if(!subset.includes(selected)){selected=null;focus?.remove();renderDetail(null);}
    $("siteCount").textContent=subset.length+" "+(subset.length===1?"site":"sites");
    for(const site of [...subset].sort((a,b)=>Number(!!b.walk)-Number(!!a.walk)||(b.id>"S380"&&b.id<="S386")-(a.id>"S380"&&a.id<="S386")||a.name.localeCompare(b.name))){
      const b=tag("button",site.name);
      b.dataset.site=site.id;b.classList.toggle("current",selected===site);
      b.prepend(tag("i","",site.stage));
      b.append(tag("small",site.id));
      b.onclick=()=>select(site);
      cards.append(b);
    }
    if(!subset.length)cards.append(tag("p","No matches. Try a different district or search."));
    if(move)refit();
  }
  $("refit").onclick=refit;
  term.oninput=district.onchange=stage.onchange=()=>filter();
  $("resetSites").onclick=()=>{term.value=district.value=stage.value="";selected=null;focus?.remove();renderDetail(null);filter()};
  function counts(){
    $("results").querySelector("a").href=early() ?
      "survey/Seattle-Lava-Beds.geojson" : "survey/Seattle-1878.geojson";
    $("siteKey").replaceChildren();
    for(const k of Object.keys(stages)){
    const n=sites.filter(s=>active(s)&&s.stage===k).length;
    const b=tag("button",n+" "+stages[k].toLowerCase());
    b.prepend(tag("i","",k));b.onclick=()=>{stage.value=stage.value===k?"":k;filter()};
    $("siteKey").append(b);
    }
  }
  $("gables").onchange=()=>{counts();filter(false)};
  const site=sites.find(s=>s.id===new URLSearchParams(location.search).get("site"));
  if(mill.early.includes(site))$("gables").value="early";
  counts();
  filter();
  if(site)select(site);
}

async function start(){
  const reply=await fetch("coast/index.gz");
  if(!reply.ok)throw Error("coast/index.gz "+reply.status);
  const data=new Uint8Array(await reply.arrayBuffer());
  // Some servers have already unpacked it.
  const city=JSON.parse(new TextDecoder().decode(data[0]===31 ? gunzipSync(data) : data));
  const atlas=L.map("sites",{zoomSnap:.125,zoomDelta:.75,minZoom:14.5,maxZoom:19,attributionControl:false,maxBounds:bounds.pad(.12)});
  L.control.attribution({prefix:false}).addTo(atlas);
  L.control.scale({imperial:false,maxWidth:90}).addTo(atlas);
  atlas.fitBounds(bounds,{animate:false});
  sheets(atlas);
  register(atlas,city);
}
start().catch(error=>{
  console.error(error);
  $("siteCount").textContent="The register did not load. Reload the page to try again.";
});
