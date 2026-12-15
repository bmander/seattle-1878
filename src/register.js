import {sites as fitSites} from "./fitGeometry.js";
import L from "leaflet";
import { evidence } from "./buildings.js";

const $=id=>document.getElementById(id);
const palette={control:"#00605f",estimate:"#6243b4",review:"#af381e"};
const stages={control:"Control-based",estimate:"Photo estimates",review:"To investigate"};
function tag(name,text,cls=""){
  const el=document.createElement(name);
  el.textContent=text;
  el.className=cls;
  return el;
}
export function register(atlas,inventory,blocks,ll,photo,fit,visit,mill){
  const sites=inventory.concat(mill.early);
  const active=s=>$("millPhase").value==="early" ? !mill.laterIds.includes(s.id) : !mill.early.includes(s);
  const index=$("ledger"), cards=$("entries"), detail=$("record");
  const route=$("routeOn"),lots=$("lotsOn"),title=$("atlasTitle");
  const layers=new Map();
  let selected=null, subset=sites, previous, focus=null;
  function renderDetail(site){
    detail.replaceChildren();
    if (!site)return;
    detail.append(tag("small",site.id+"   /   "+site.district+"   /   "+(site.evidence?"Map estimate":stages[site.stage])));
    detail.append(tag("h3",site.name));
    const p=site.parts?.[0];
    if(p)detail.append(tag("div",p[2].toFixed(1)+" × "+p[3].toFixed(1)+" m"+(site.parts.length>1?" · main footprint":" · estimated footprint"),"extent"));
    const { points, references } = evidence(site);
    function sources(label, views, target=detail) {
      const row=tag("div","","sources");
      for(const {i, photo:q, mark, guide} of views){
        const b=tag("button",q.letter);
        b.title=q.title;
        b.setAttribute("aria-label",label+" · "+q.letter+" · "+q.title);
        b.onclick=()=>photo(i,mark?.id ?? guide);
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
    detail.append(tag("p",site.notes||(site.stage==="control"?
      "The listed features constrain the model. Unseen walls and details are inferred.":
      "Position and massing are estimated. Find a second view to check the depth.")));
    if(fitSites[site.id]){
      const a=tag("a","Fit building to photographs ↗");
      a.href="fit.html?site="+site.id;
      detail.append(a,tag("br",""));
    }
    if(site.walk || fitSites[site.id]){
      const walk=tag("button","Walk to this frontage","walkSite");
      walk.onclick=()=>{$("atlas").close();visit(site.walk || fitSites[site.id].walk)};
      detail.append(walk);
    }
    if(site.evidence){
      const a=tag("a",site.evidence.endsWith(".html")?"Drawing and records ↗":"Drawing and newspaper clippings (PDF) ↗");
      a.href=site.evidence;a.target="_blank";a.rel="noopener";detail.append(a,tag("br",""));
    }
    if(site.source){
      const a=tag("a",site.source.includes("loc.gov")?"Glover’s 1878 view ↗":site.source.includes("washington.edu")?"UW Libraries ↗":site.source.includes("contentdm")?"Seattle Public Library ↗":"Open Viewfinder ↗");
      a.href=site.source;a.target="_blank";a.rel="noopener";detail.append(a);
    }
  }
  function select(site,move=true){
    if(index.hidden)toggle(true);
    if(focus)focus.remove();
    selected=site;
    const group=layers.get(site);
    const bounds=group.getBounds();
    focus=L.circleMarker(bounds.getCenter(),{radius:15,color:"#152733",weight:2.5,fill:false,interactive:false}).addTo(atlas);
    if(move)atlas.setView(bounds.getCenter(),Math.max(17.5,atlas.getZoom()),{animate:false});
    renderDetail(site);
    document.querySelectorAll("#entries button").forEach(b=>b.classList.toggle("current",b.dataset.site===site.id));
    const panel=index.parentElement;
    panel.scrollTop=0;
    const overflow=detail.getBoundingClientRect().bottom-panel.getBoundingClientRect().bottom+12;
    const head=detail.getBoundingClientRect().top-panel.getBoundingClientRect().top-8;
    if(overflow>0)panel.scrollTop=Math.min(head,overflow);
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
    if(index.hidden||!subset.length){fit();return;}
    const b=L.latLngBounds([]);
    subset.forEach(s=>b.extend(layers.get(s).getBounds()));
    atlas.fitBounds(b,{padding:[22,22],maxZoom:18,animate:false});
  }
  function filter(move=true){
    const query=term.value.trim().toLowerCase();
    subset=sites.filter(s=>active(s)&&(!district.value||s.district===district.value)
      &&(!stage.value||s.stage===stage.value)
      &&[s.id,s.name,s.district,...s.controls.flatMap(c=>[c.id,c.feature,String(c.i)])].join(" ").toLowerCase().includes(query));
    cards.replaceChildren();
    for(const s of sites){
      const layer=layers.get(s);
      if((index.hidden?active(s)&&!s.point:subset.includes(s)))blocks.addLayer(layer);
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
  function toggle(on){
    index.hidden=!on;$("routePanel").hidden=on;
    $("refit").textContent=on?"Fit sites":"Fit walk";
    title.textContent=on?"Building register":"Seattle on foot";
    $("browse").textContent=on?"← Walking routes":"Building register ↗";
    if(on){
      previous=[route.checked,lots.checked];
      route.checked=false;lots.checked=true;
    }else{
      [route.checked,lots.checked]=previous;
      selected=null;focus?.remove();renderDetail(null);
    }
    route.onchange();lots.onchange();
    filter();
  }
  $("browse").onclick=()=>toggle(index.hidden);
  $("refit").onclick=refit;
  term.oninput=district.onchange=stage.onchange=()=>filter();
  $("resetSites").onclick=()=>{term.value=district.value=stage.value="";selected=null;focus?.remove();renderDetail(null);filter()};
  function counts(){
    $("results").querySelector("a").href=$("millPhase").value==="early" ?
      "survey/Seattle-Lava-Beds.geojson" : "survey/Seattle-1878.geojson";
    $("siteKey").replaceChildren();
    for(const k of Object.keys(stages)){
    const n=sites.filter(s=>active(s)&&s.stage===k).length;
    const b=tag("button",n+" "+stages[k].toLowerCase());
    b.prepend(tag("i","",k));b.onclick=()=>{stage.value=stage.value===k?"":k;filter()};
    $("siteKey").append(b);
    }
  }
  $("millPhase").addEventListener("millchange",()=>{counts();filter(false)});
  counts();
  filter(false);
  const params=new URLSearchParams(location.search);
  if(params.get("map")==="register"){
    toggle(true);
    const site=sites.find(s=>s.id===params.get("site"));
    if(site)select(site);
  }
  return ()=>{if(selected&&!index.hidden)select(selected);else refit()};
}
