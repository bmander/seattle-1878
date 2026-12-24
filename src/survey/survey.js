import {sites,initial,camera,coverage,projection,transform,world} from "./fitGeometry.js";
import { views as photos } from "./controls.js";
import { pixelsOf } from "./pointing.js";
import { edges } from "./silhouette.js";
import { listed, when } from "./sightedBy.js";
import stacy from "../../public/survey/stacy/views.json" with { type: "json" };
import { dates } from "./researchPanel.js";
import { about } from "../time.js";
import {views as roofViews} from "../../public/survey/main-roofs.json";
import {views as baseStackViews} from "../../public/survey/chimney.json";
const $ = (id) => document.getElementById(id);
const link = (q) => q.localFit ? q.source : "https://viewfinder.bmander.com/world?sta=" + q.station + "&focus=" + q.photo;
export function surveyUI(show, back, dirty, nearSchool, fits={}, inventory=[], tracer, desk) {
  const owners = new Map();
  for (const site of inventory) {
    for (const c of site.controls) owners.set(c.id, site.id);
  }
  let suggestedFit;
  const stackViews={...baseStackViews};
  // Keep the original scan observations. Only update the predicted locations.
  for(const q of photos){
    const cam=camera(q);
    if(fits.S437 && stackViews[q.letter]){
      const xy=projection(sites.S437,fits.S437,cam)['Chimney cap'];
      if(xy)stackViews[q.letter]=[xy[0]/cam.w,xy[1]/cam.h];
    }
    if(fits.S432 && q.plummerSpan){
      const box=coverage(sites.S432,fits.S432,cam)?.box;
      if(box)q.plummerSpan=[box[0]/cam.w,box[2]/cam.w];
    }
    if(fits.S432 && ['AW','AX'].includes(q.letter)){
      const move=transform(sites.S432,fits.S432);
      for(const m of q.marks){
        const pt=sites.S432.points[m.name];
        if(!pt)continue;
        const uv=cam.project(move(pt));
        if(!uv)continue;
        m.xyz=world(move(pt));
        m.fit=[uv[0]/cam.w,uv[1]/cam.h];
        m.err=Math.hypot(uv[0]-m.obs[0]*cam.w,uv[1]-m.obs[1]*cam.h);
      }
      q.rms=Math.sqrt(q.marks.reduce((s,m)=>s+m.err*m.err,0)/q.marks.length);
    }
  }
  let idx =
      new URLSearchParams(location.search).get("place") === "denny"
        ? photos.findIndex((q) => q.letter === "U")
        : 0,
    active = false,
    q,
    scale = 1,
    left = 0,
    top = 0,
    drag,
    selected = null,
    split = new URLSearchParams(location.search).get("split") === "1";
  // The date alone says what stands in a photograph. H and AO are inside a shop of the model,
  // which opens around them, and `near` does the same for others. Whoever wants to look past
  // the buildings of the day at a detail has to ask for it.
  const cut = new Set([27, 66]);
  const opens = (q) => cut.has(q.j) || !!q.near;
  const frame = $("alignment"),
    port = $("viewport");
  const main = document.querySelector('main');
  let grove=false,roofs=false,stack=false,wharfSite=null;
  let flew=false,request=0,spot=null;
  // The building that led to this photograph, and its outline on the scan.
  // It is only the subject of those that face it.
  let building=null,subject=null,outline=null,traced="",frameOutline=false;
  // The photograph in which the reader has clicked the building, and whether it shows the model there.
  let picked=-1,hole=false;
  // What stands at every place of the photograph, and what the pointer is on.
  let pixels=null,hinted=null;
  const scan=$("original");
  async function loadPixels(photo) {
    pixels=null;
    hint(null);
    try {
      const data=await pixelsOf(photo.letter);
      if(active && q===photo)pixels=data;
    } catch(error) {
      // The photograph is still there to look at.
      console.error(error);
    }
  }
  async function loadPhoto(photo) {
    const current=++request;
    scan.hidden=true;
    scan.alt=photo.title+(photo.credit || photo.library ? " · "+(photo.credit || photo.library) : photo.localFit ? " by Theodore Peiser" : " from Viewfinder");
    scan.src="survey/"+photo.j+".jpg";
    try {
      await scan.decode();
      if(current===request && active)scan.hidden=false;
    } catch {
      if(current===request && active)$("pn").textContent=photo.letter+" · Photograph unavailable";
    }
  }
  function resize() {
    if (!active) return;
    const r=port.getBoundingClientRect();
    const w=Math.min(r.width,r.height*q.aspect);
    const h=w/q.aspect;
    q.box={x:r.x+(r.width-w)/2,y:r.y+(r.height-h)/2,width:w,
      screenW:$('world').clientWidth,screenH:$('world').clientHeight};
    Object.assign(frame.style,{width:w+'px',height:h+'px',left:q.box.x+'px',top:q.box.y+'px'});
    if(hole)mix();
    dirty();
  }
  function details(on) {
    $("detailPanel").hidden=!on;
    $("inspect").setAttribute('aria-expanded',on);
    main.classList.toggle('inspecting',on);
    resize();
  }
  $("inspect").onclick=()=>details($("detailPanel").hidden);
  $("closeDetails").onclick=()=>details(false);
  function mix() {
    let v = +$("mix").value;
    $("original").style.opacity = split ? 1 : v / 100;
    $("original").style.clipPath = split
      ? "inset(0 0 0 " + (left + (1 - v / 100) / scale) * 100 + "%)"
      : hole && outline ? around(outline.lines) : "none";
    $("rule").hidden = !split || v === 100 || v === 0;
    $("rule").style.left = 100 - v + "%";
    $("ratio").textContent = v + "%";
    $("mix").style.setProperty("--blend",v+"%");
    $("wipe").setAttribute("aria-pressed", split);
  }
  function trace() {
    traced = tracer.version();
    return tracer.trace(subject, q);
  }
  const trail = (lines, w = 1000, h = w) => lines.map((l) => "M" + l.map(([u,v]) => (w*u).toFixed(2)+" "+(h*v).toFixed(2)).join("L") + "Z").join("");
  const setPath = (svg, lines) => { for (const path of svg.children) path.setAttribute("d", trail(lines)); };
  function setOutline(next) {
    outline = next;
    setPath($("outline"), outline ? outline.lines : []);
  }
  // The whole scan but for the building, which leaves the model to be seen in its place.
  function around(lines) {
    const w = frame.clientWidth * scale, h = frame.clientHeight * scale;
    return `path(evenodd, "M0 0H${w}V${h}H0Z${trail(lines, w, h)}")`;
  }
  // The outline as the build saw it, for as long as the walls are not there to trace.
  function drawn(id) {
    const shape = pixels?.shape(id);
    return shape ? { lines: edges(shape), box: shape.box } : null;
  }
  const inPrint = () => [left, top, 1/scale, 1/scale].map(v => 1000*v).join(" ");
  // Name what is under the pointer, with a line around it.
  function hint(id, text = "", [x, y] = []) {
    const svg = $("hint"), name = $("hintName");
    if (id !== hinted) {
      hinted = id;
      const shape = id && pixels?.shape(id);
      setPath(svg, shape ? edges(shape) : []);
    }
    svg.toggleAttribute("hidden", !id);
    name.hidden = !text;
    if (!text) return;
    name.textContent = text;
    name.style.left = 100*x+"%";
    name.style.top = 100*y+"%";
    name.style.setProperty("--offset", x<.2?"-8%":x>.8?"-92%":"-50%");
    name.classList.toggle("below", y<.12);
  }
  // Read about a building of this photograph.
  function choose(site, far) {
    hint(null);
    details(false);
    $("askHint").hidden = true;
    building = subject = site;
    picked = idx;
    hole = false;
    $("outlineChoice").lastElementChild.textContent = "Outline " + site.name;
    setOutline(trace() ?? drawn(site.id));
    remember(site.id);
    drawOutline();
    mix();
    desk.ask(site, { i: idx, photo: q, far });
  }
  function drop() {
    if (!building) return;
    building = subject = null;
    picked = -1;
    hole = false;
    setOutline(null);
    remember(null);
    drawOutline();
    mix();
    desk.close();
  }
  // The address leads to the building again.
  function remember(id) {
    const u = new URL(location.href);
    if (id) u.searchParams.set("outline", id);
    else u.searchParams.delete("outline");
    history.replaceState(null, "", u);
  }
  function pointed([x, y], reach) {
    return pixels?.at(left + x/scale, top + y/scale, reach);
  }
  function pick(at, reach) {
    const hit = pointed(at, reach);
    if (!hit) return;
    const site = hit.id && desk.find(hit.id);
    if (site) return choose(site, hit.far);
    drop();
    // Trees, people and boats are not in the drawing, so one lands on what is behind them.
    hint(null, hit.id ? "This building is still loading" : desk.where(q, left + at[0]/scale, top + at[1]/scale, hit.far), at);
  }
  function drawOutline() {
    const on = !!subject && $("outlineOn").checked;
    const svg = $("outline"), name = $("outlineName");
    $("outlineChoice").hidden = !subject || !outline;
    svg.toggleAttribute("hidden", !(on && outline));
    name.hidden = !on;
    if (!on) return;
    const other = picked === idx || listed(subject).has(idx) ? "" : when(subject, q) || "hidden";
    name.textContent = subject.name + (!outline ? " · outside this photograph" : { before: " · not built yet", after: " · gone by then", hidden: " · probably hidden" }[other] ?? "");
    name.classList.toggle("away", !outline);
    name.style.left = name.style.top = "";
    if (!outline) return;
    svg.setAttribute("viewBox", inPrint());
    const [l, t, r, b] = outline.box.map((v,i) => (v - (i%2 ? top : left))*scale);
    name.hidden = r<0 || l>1 || b<0 || t>1;
    const x = (Math.max(0,l)+Math.min(1,r))/2;
    name.style.left = 100*x+"%";
    name.style.top = 100*Math.max(0,t)+"%";
    // Stay on the print at its edges, and inside a roof that fills it.
    name.style.setProperty("--offset", x<.27?"-8%":x>.73?"-92%":"-50%");
    name.classList.toggle("below", t<.12);
  }
  // Mill Street and the Methodist tower change with the photograph. Keep the
  // outline of a later building that has just been cleared from the model.
  function retrace() {
    if (!active || !subject || traced===tracer.version()) return;
    const next = trace();
    if (!next) return;
    setOutline(next);
    drawOutline();
  }
  function crop(x, y, n) {
    scale = Math.max(1, Math.min(12, n));
    const limit = (a) => Math.max(0, Math.min(1 - 1 / scale, a));
    left = limit(x - 0.5 / scale);
    top = limit(y - 0.5 / scale);
    // AD looks across three blocks of uncertain foreground. Only offer the
    // section cut when the school is in frame at high magnification.
    const schoolCut =
      q.j === 42 &&
      scale >= 5 &&
      left <= 0.279 &&
      left + 1 / scale >= 0.241 &&
      top <= 0.306 &&
      top + 1 / scale >= 0.245;
    // AG looks across the livery and the shops of its own year. The optional
    // cut is only for a close-up containing the measured peak of the hotel stable.
    const stableCut=q.j===40 && scale>=3 && left<=.695 && left+1/scale>=.695 &&
      top<=.484 && top+1/scale>=.484;
    // At these early stations the later commercial roofs can completely
    // hide the measured gables. Only cut back to a selected, visible mark.
    const target = selected && scale >= 3 && q.marks.find(m => m.id === selected &&
      [188,203,222].includes(m.i) && m.obs[0]>=left && m.obs[0]<=left+1/scale &&
      m.obs[1]>=top && m.obs[1]<=top+1/scale);
    let blockCut;
    if (target) {
      const peak = target.i===222 ? target : q.marks.find(m=>m.i===203) || target;
      const depth = Math.hypot(...peak.xyz.map((v,i)=>v-q.cam[i]));
      blockCut = depth - (peak.i===222 ? 2.6 : peak.i===203 ? 8 : 20);
    }
    q.crop = { left, top, scale, schoolCut, stableCut, blockCut };
    $("occlusion").hidden = !opens(q) && !schoolCut && !stableCut && !blockCut;
    if (!opens(q)) $("hideLabel").textContent="Clear foreground";
    if (q.j===42) $("hideLabel").textContent=blockCut ? "Clear foreground before Masonic Hall" : "Hide blocks in front of school";
    Object.assign($("original").style, {
      width: scale * 100 + "%",
      height: scale * 100 + "%",
      left: -left * scale * 100 + "%",
      top: -top * scale * 100 + "%",
    });
    // Label two candidate correspondences independently of the bundle marks.
    const group=$("roofGuide");
    group.hidden=!(roofs && scale>=5);
    if(!group.hidden){
      const {fit,size:[w,h]}=roofViews[q.letter];
      const anchors=[fit[0],fit[3].map((a,i)=>(a+fit[4][i])/2)];
      for(const [i,el] of [...group.children].entries()){
        const [x,y]=anchors[i];
        el.style.left=(x/w-left)*scale*100+"%";
        el.style.top=(y/h-top)*scale*100+"%";
      }
    }
    const chimney=$("stackGuide");
    chimney.hidden=!(stack && scale>=4);
    if(!chimney.hidden){
      const [u,v]=stackViews[q.letter];
      chimney.firstChild.style.left=(u-left)*scale*100+"%";
      chimney.firstChild.style.top=(v-top)*scale*100+"%";
    }
    const guide=$("groveSpan");
    guide.hidden=!(grove && q.plummerSpan && scale>2.9 && !selected);
    if(!guide.hidden){
      const [a,b]=q.plummerSpan;
      guide.style.left=(a-left)*scale*100+"%";
      guide.style.width=(b-a)*scale*100+"%";
      guide.style.top=(.237-top)*scale*100+"%";
    }
    $("hint").setAttribute("viewBox", inPrint());
    drawOutline();
    // The walking pin is a projection, never a measured control. Keep it
    // independent of the scan's opacity and the surveyed landmark layer.
    const pin = $("walkPin");
    pin.hidden = !spot;
    if (spot) {
      const x = (spot.uv[0]-left)*scale, y = (spot.uv[1]-top)*scale;
      pin.hidden = x<0 || x>1 || y<0 || y>1;
      pin.style.left = 100*x+"%";
      pin.style.top = 100*y+"%";
      pin.classList.toggle("below",y<.5);
      pin.style.setProperty("--offset",x<.27?"-8%":x>.73?"-92%":"-50%");
    }
    for (const el of $("pins").children) {
      const p = q.marks[+el.dataset.idx];
      for (const [node, xy] of [
        [el.firstChild, p.obs],
        [el.lastChild, p.fit],
      ]) {
        node.style.left = (xy[0] - left) * scale * 100 + "%";
        node.style.top = (xy[1] - top) * scale * 100 + "%";
      }
      el.className = p.id === selected ? "picked" : selected ? "dim" : "";
    }
    $("one").textContent = scale === 1 ? "1×" : scale.toFixed(1) + "×";
    port.classList.toggle("panning", scale > 1);
    mix();
    dirty();
  }
  function zoom(factor, rx, ry) {
    // Button zoom targets the walker even near an edge. Wheel zoom stays
    // anchored to the cursor so the rest of the print can be explored.
    if (rx === undefined) {
      if (spot) return crop(...spot.uv, scale * factor);
      rx = ry = .5;
    }
    const n = Math.max(1, Math.min(12, scale * factor));
    crop(left + rx / scale + (0.5 - rx) / n, top + ry / scale + (0.5 - ry) / n, n);
  }
  function inspect(id) {
    if (id) spot=null;
    const framed = frameOutline;
    frameOutline = false;
    $("spotReturn").hidden = !spot;
    const main = q.letter==="AS" && ["uppermain","coveyard"].includes(id) ? id : null;
    const gas = id==="gasworks" && ["AS","AU"].includes(q.letter);
    const millhill = id==="millhill" && q.letter==="K";
    const boardwalk = q.letter==="S" && id==="columbiaWalk";
    const block31=q.letter==="S" && id==="block31";
    const hillside = block31 || boardwalk || (q.letter==="S" && id==="columbia");
    wharfSite = id && inventory.find(s => s.id === id && (
      (q.letter === "F" && s.detailF) ||
      (s.detailS && s.views.includes(q.letter)) ||
      (["S004","S461","S462"].includes(s.id) && s.views.includes(q.letter))
    ));
    const madison = id==="madison" && ["F","AL"].includes(q.letter);
    stack=id==="stack" && !!stackViews[q.letter];
    roofs=id==="roofs" && !!roofViews[q.letter];
    const p = q.marks.find((m) => m.id === id);
    selected = id = p?.id || null;
    // A camera can cover several editable sites. A selected control
    // should never send the walker to a different building's editor.
    const fit = madison ? "S441" : p && owners.has(id) ? owners.get(id) : suggestedFit;
    $("fitPhoto").hidden = !!wharfSite || hillside || main || gas || millhill || !sites[fit];
    if (sites[fit]) $("fitPhoto").href = "fit.html?site="+fit+"&photo="+q.letter;
    const u = new URL(location.href);
    u.searchParams.set("photo", q.letter);
    if (spot) u.searchParams.set("spot","1");
    else u.searchParams.delete("spot");
    if (subject) u.searchParams.set("outline",subject.id);
    else u.searchParams.delete("outline");
    u.searchParams.delete("map");
    if (split) u.searchParams.set("split", "1");
    else u.searchParams.delete("split");
    if(spot || !q.plummerSpan || id || roofs || stack)u.searchParams.delete("grove");
    if(wharfSite)u.searchParams.set("mark",wharfSite.id);
    else if(hillside)u.searchParams.set("mark",block31 ? "block31" : boardwalk ? "columbiaWalk" : "columbia");
    else if(main)u.searchParams.set("mark",main);
    else if(gas)u.searchParams.set("mark","gasworks");
    else if(millhill)u.searchParams.set("mark","millhill");
    else if(madison)u.searchParams.set("mark","madison");
    else if(stack)u.searchParams.set("mark","stack");
    else if(roofs)u.searchParams.set("mark","roofs");
    else if (id) u.searchParams.set("mark", id);
    else u.searchParams.delete("mark");
    history.replaceState(null, "", u);
    $("feature").value = id || "";
    $("pinsOn").checked = !!p;
    $("pins").hidden = !p;
    $("connections").replaceChildren();
    $("metric").textContent = p
      ? (p.modeled ? "Modeled feature" : "Reference only") + " · " + p.err.toFixed(1) + " px error"
      : q.marks.length + " measurements · " + q.rms.toFixed(2) + " px RMS";
    if (q.credit) $("metric").textContent = p ? "Local fit · "+p.err.toFixed(1)+" px error" : q.marks.length+" local picks · "+q.rms.toFixed(1)+" px RMS";
    else if (q.library) $("metric").textContent = p ? "Local fit · "+p.err.toFixed(1)+" px error" : q.marks.length+" local picks · "+q.rms.toFixed(2)+" px RMS";
    else if (!p && q.localFit) $("metric").textContent = "30 local image picks · 1 Viewfinder anchor";
    if (!p) {
      if(wharfSite || hillside) {
        $("metric").textContent = hillside ? "Columbia Street · Front to Third" : wharfSite.id+" · "+wharfSite.name+" · estimated";
        const b=document.createElement("button");
        if (block31) $("metric").textContent="South of Columbia · Methodist church and neighbors";
        if (wharfSite?.ridgePicks) $("metric").textContent+=" · "+wharfSite.ridgePicks[q.letter][3];
        if (wharfSite?.id==="S485") $("metric").textContent+=" · "+stacy[q.letter].status;
        b.textContent="Full photograph";
        b.onclick=()=>inspect(null);
        $("connections").append(b);
      }
      if(q.letter==="AS"){
        for(const [key,label] of [["uppermain","Houses above Main"],["coveyard","Shore sheds"]]){
          const b=document.createElement("button");
          b.textContent=main===key ? "Full photograph" : label;
          b.onclick=()=>inspect(main===key ? null : key);
          $("connections").append(b);
        }
        if(main)$("metric").textContent="Positions estimated from the 1880 print";
      }
      if (["AS","AU"].includes(q.letter)) {
        const b=document.createElement("button");
        b.textContent=gas ? "Full photograph" : "Gas works on the beach";
        b.onclick=()=>inspect(gas ? null : "gasworks");
        $("connections").append(b);
        if(gas)$("metric").textContent="S450 · approximate site, no surveyed corners";
      }
      if (q.letter==="K") {
        const b=document.createElement("button");
        b.textContent=millhill ? "Full Mill Street view" : "White gable up Mill Street";
        b.onclick=()=>inspect(millhill ? null : "millhill");
        $("connections").append(b);
        if(millhill)$("metric").textContent="S449 · proposed site at South Seventh";
      }
      if (["F","AL"].includes(q.letter)) {
        const other = q.letter === "F" ? "AL" : "F";
        const b = document.createElement("button");
        b.textContent = "Madison house · " + (madison ? other : q.letter);
        b.onclick = () => open(photos.findIndex(t => t.letter === (madison ? other : q.letter)), "madison");
        $("connections").append(b);
        if (madison) $("metric").textContent = "Madison above Second · estimated from F and AL";
      }
      if(roofViews[q.letter]){
        for(const [letter,label] of [["AB","Cupola"],["AR","Denny Hill"]]){
          const b=document.createElement("button");
          b.textContent="Main roofs · "+label;
          b.onclick=()=>open(photos.findIndex(t=>t.letter===letter),"roofs");
          $("connections").append(b);
        }
        const other=q.letter==="AB"?"AR":"AB";
        const chimney=document.createElement("button");
        chimney.textContent=stack?"Chimney · "+other:"Probable soap factory";
        chimney.onclick=()=>open(photos.findIndex(t=>t.letter===(stack?other:q.letter)),"stack");
        $("connections").append(chimney);
        if(stack)$("metric").textContent="Chimney position estimated from Glover’s drawing";
        if(roofs)$("metric").textContent="Two proposed roof matches · local estimates";
      }
      if (q.credit || q.letter==="AB") {
        for(const [letter,title] of [["AB","Plummer grove · AB"],["AW","Jackson corner · AW"],["AX","West porch · AX"]]){
          if(letter===q.letter && letter!=="AB") continue;
          const b=document.createElement("button");
          b.textContent=title;
          b.onclick=()=> {
            if(letter!==q.letter || roofs || stack)open(photos.findIndex(t=>t.letter===letter));
            if(letter==="AB"){
              grove=true;
              const url=new URL(location.href);
              url.searchParams.set("grove","1");
              history.replaceState(null,"",url);
              crop(.237,.283,4.6);
            }
          };
          $("connections").append(b);
        }
      }
      if ([18,28].includes(q.j)) {
        const cap=q.marks.find(m=>m.i===269);
        const b=document.createElement("button");
        b.textContent="Compare the two gables · P / AV";
        b.onclick=()=>inspect(cap.id);
        $("connections").append(b);
      }
      if ([0, 1].includes(q.j)) {
        const b = document.createElement("button");
        const next = photos.findIndex((other) => other.station === q.station && other.j !== q.j);
        b.textContent = q.j === 1 ? "Right panel · W →" : "← Left panel · V";
        b.onclick = () => open(next);
        $("connections").append(b);
      }
      grove=!!q.plummerSpan && new URLSearchParams(location.search).get("grove")==="1";
      // Aim for about 80 metres across, retaining context on wide panoramas.
      if (spot) crop(...spot.uv, Math.min(5, spot.width/80));
      else if(block31) crop(1610/1920,443/1483,3.15);
      else if(boardwalk) crop(1190/1920,535/1483,4.1);
      else if(hillside) crop(958/1920,485/1483,2.22);
      else if(wharfSite){
        if(wharfSite.ridgePicks){
          const [x,y,span]=wharfSite.ridgePicks[q.letter];
          const {w,h}=camera(q);
          crop(x/w,(y+span*.075)/h,Math.min(12,w/span));
        } else if(wharfSite.id==="S485"){
          const [x,y,width,height]=stacy[q.letter].box;
          const {w,h}=camera(q);
          crop((x+width/2)/w,(y+height/2)/h, Math.min(12,w/(2.6*width),h/(2.6*height)));
        } else if(q.letter==="S"){
          const [u,v]=wharfSite.detailS;
          crop(u/1920,(v+32)/1483,6.4);
        } else if(q.letter==="T") crop(433/2586,449/1124,9);
        else if(q.letter==="AZ" && wharfSite.id==="S477") crop(1383/1600,351/687,6.5);
        else if(q.letter==="F" && !wharfSite.detailF) crop(1510/1600,410/905,6.3);
        else if(q.letter==="BA"){
          const [u,v]={S461:[960,300],S462:[1085,245],S004:[940,291]}[wharfSite.id];
          crop(u/1400,v/585,4.6);
        } else if(q.letter==="AC") crop(1600/1920,490/1225,8);
        else if(q.letter==="AZ") crop(893/1600,300/687,6.5);
        else {
          const [u,v]=wharfSite.detailF;
          crop(u/1600,(v+22)/905,7);
        }
      }
      else if(stack){
        const [u,v]=stackViews[q.letter];
        crop(u,v+.018,q.letter==="AB"?8:10.5);
      }
      else if(main){
        if(split)$("mix").value=50;
        crop(...(main==="uppermain" ? [312/2000,365/1362,6.1] : [761/2000,492/1362,8]));
      }
      else if(gas){
        if(split)$("mix").value=50;
        crop(...(q.letter==="AS" ? [1085/2000,454/1362,5.2] : [976/1500,429/967,7]));
      }
      else if (millhill) {
        if (split) $("mix").value = 50;
        crop(344/1200,687/993,10.8);
      }
      else if(madison)crop(...(q.letter==="F"?[565/1600,345/905,10.2]:[158/1900,466/1278,12]));
      else if(roofs)crop(...(q.letter==="AB"?[.302,.292,7.4]:[.36,.348,10.6]));
      else if(grove)crop(.237,.283,4.6);
      else if(framed && outline){
        // Leave the neighbours in view, to find the place in the whole print.
        const [l,t,r,b]=outline.box.map(v=>Math.max(0,Math.min(1,v)));
        crop((l+r)/2,(t+b)/2,Math.min(8,.3/(r-l),.3/(b-t)));
      }
      else crop(0.5, 0.5, 1);
      return;
    }
    // The surveyed peak sits high and to the right of the full cottage in AB.
    // Both dwellings can be compared from the north ridge control.
    const twins = {
      F: [1317/1600, 360/905, 9], S: [548/1920, 438/1483, 8.8],
      N: [1080/1920, 683/1259, 12], O: [1052/1920, 655/1222, 12],
      AL: [405/1900, 498/1278, 12], T: [65/2586, 456/1124, 12],
    };
    // Compare the whole Marion slope from the Frye ridge. Other surveyed
    // marks open closer to the individual gable, including partial views.
    const marion = {
      325: { S:[735/1920,605/1483,6.6], G:[833/1400,532/915,3.3], F:[1448/1600,456/905,6.5] },
      326: { S:[588/1920,612/1483,6.2], G:[838/1400,502/915,3.3], F:[1344/1600,465/905,7] },
      248: { S:[842/1920,456/1483,6.4], F:[1490/1600,368/905,7], AZ:[1513/1600,249/687,8.5] },
      89: { F:[823/1600,426/905,3.08], AZ:[771/1600,324/687,2.74],
            BA:[1088/1400,265/585,2.53], G:[1020/1400,435/915,4.4], AB:[1680/2200,680/1508,7] },
      90: { F:[656/1600,456/905,7], AZ:[644/1600,366/687,6.2], AV:[579/3000,821/1612,12] },
      247: { F:[965/1600,395/905,7], BA:[1240/1400,231/585,5.4],
             AL:[166/1900,505/1278,9], AB:[1419/2200,637/1508,7] },
      328: { F:[1004/1600,490/905,8.2], S:[80/1920,635/1483,9.5],
             G:[607/1400,548/915,5.2], AC:[1691/1920,488/1225,8] },
    };
    if (marion[p.i]?.[q.letter]) crop(...marion[p.i][q.letter]);
    else if ([188,203,222].includes(p.i)) {
      const {w,h}=camera(q);
      const frame=({
        AM:[1133,558,540],AK:[314,687,567],AD:[2228,1420,632],
        AV:p.i===222?[2011,908,276]:[1456,884,357],
        AE:p.i===222?[1080,416,340]:[111,337,343],AF:[661,373,318],
      })[q.letter];
      if(frame) crop(frame[0]/w,frame[1]/h,w/frame[2]);
    }
    else if (p.i===332 || p.i===262) {
      const {w,h}=camera(q);
      const [dx,dy,span]=({S:[0,101,383],AD:[39,89,525],P:[20,32,304],
        AH:[25,48,284],AV:[10,26,185],T:[0,54,263],AL:[0,37,201]})[q.letter] ||
        [p.i===262?12:0,36,230];
      crop(p.obs[0]+dx/w,p.obs[1]+dy/h,w/span);
    }
    else if (p.i===246 && twins[q.letter]) crop(...twins[q.letter]);
    else if (p.i===269 && q.letter==="P") crop(.485,.294,2.55);
    else if(p.i===269 && q.letter==="AV") crop(.76,.597,7);
    else if(p.i===178 && q.letter==="P") crop(.866,.35,1.54);
    else if (q.letter==="AQ" && p.i===53) crop(.166,.42,4.6);
    else if (q.letter==="AR" && p.i===53) crop(.58,.35,10);
    else if (q.letter === "AB" && p.i === 339) crop(0.266, 0.706, 2.48);
    // Keep the high chimney and raised walk in frame together.
    else if (q.letter === "AH" && p.i === 181) crop(.1, .493, 1.23);
    else if ([263,284,283].includes(p.i)) {
      // Compare both ends of the gallery even when switching via a peak.
      const hotel={
        J:[3410/5891,2360/4303,1.52],
        // The flag mark in P includes the back of the ridge. The
        // lower gable and rail marks give closer comparisons.
        P:p.i===263 ? [1495/2838,395/1726,3.27] : [1358/2838,391/1726,5.25],
        L:p.i===283 ? [.90,315/735,2.38] : [948/1000,283/735,4.16],
        K:[66/1200,755/993,4.95],
        AV:[2150/3000,915/1612,7.5], AG:[536/1169,369/713,3.95],
      };
      crop(...(hotel[q.letter] || [...p.obs,3]));
    }
    else if (p.i===276) {
      // Keep the raised threshold in frame as well as the west peak.
      const stable={
        AG:[830/1169,389/713,4.3], AV:[2597/3000,906/1612,8.2],
        J:[5113/5891,2490/4303,2.85], K:[108/1200,706/993,4.9],
        P:[2190/2838,395/1726,5.1],
      };
      crop(...(stable[q.letter] || [...p.obs,3]));
    }
    else if (p.i === 182) {
      // In L the corner is at the extreme left. Include the post feet
      // below the signs. In K show the short return above the awning.
      if(q.letter==="L") crop(.17,.628,1.34);
      else crop(397/1200,766/993,9.8);
    } else if (p.i === 160 || p.i === 161) {
      // Keep the pair together when switching stations.
      const pair = { X: [0.188, 0.431, 6.1], Y: [0.253, 0.51, 2.86], U: [0.382, 0.64, 5.55] };
      crop(...(pair[q.letter] || [...p.obs, 3]));
    } else if ([329,330,253,254].includes(p.i)) {
      const framing = {
        A: [988/1600,479/1045,1.77], F: [508/1600,515/905,3.98],
        AC: [1486/1920,506/1225,9.1], C: [211/542,330/600,4.8],
        H: [1120/2300,838/1705,7], G: [62/1400,480/915,4],
      };
      crop(...(framing[q.letter] || [...p.obs, 3]));
    } else if (p.i === 50) {
      // Keep both runs of pale fence below the gable in the King Street crop.
      if (q.letter === "AS") crop(712/2000,359/1362,6.6);
      else crop(p.obs[0],p.obs[1]+.012,10);
    } else if (p.i === 306) {
      crop(p.obs[0],p.obs[1]+(q.letter==="AU" ? .019 : .026),q.letter==="AU"?9:10);
    } else if (p.i === 319) {
      // Center the building around the corner finial, which otherwise
      // leaves the west end or the foot of the staircase out of frame.
      const framing = {
        F: [132/1600,508/905,4.1], A: [1420/1600,489/1045,1.35],
        G: [80/1400,489/915,3.3], H: [1185/2300,850/1705,7.9],
        C: [225/542,332/600,5.2], AC: [1400/1920,495/1225,8.9],
      };
      crop(...(framing[q.letter] || [...p.obs, 3]));
    } else if (p.i === 249) {
      // Keep both gables and the porch in view around the chimney mark.
      if (q.letter === "AB") crop(1137/2200, 621/1508, 5.4);
      else if (q.letter === "F") crop(696/1600, 319/905, 12);
      else crop(...p.obs, 3);
    } else if ([308, 309, 338].includes(p.i)) {
      const framing = {
        AB: [0.311, 0.376, 4.1],
        AD: [0.26, 0.275, 10],
        V: [0.65, 0.225, 9],
        F: [0.416, 0.322, 9],
        N: [0.576, 0.497, 10],
      };
      crop(...(framing[q.letter] || [...p.obs, 4]));
    } else crop(...p.obs, 3);
    photos.forEach((other, i) => {
      if (i === idx || !other.marks.some((m) => m.id === id)) return;
      const b = document.createElement("button");
      b.textContent = "See " + other.letter;
      b.title = other.title;
      b.onclick = () => open(i, id);
      $("connections").append(b);
    });
  }
  function open(i, id = null, fly = false, match = null, site = building) {
    spot = match;
    if (spot && active) details(false);
    hole = false;
    if (!active) {
      picked = -1;
      flew=fly;
      if(fly) {
        split=false;
        $("mix").value=70;
        $("pinsOn").checked=false;
      }
    }
    active = true;
    idx = (i + photos.length) % photos.length;
    q = photos[idx];
    // Follow the building through the photographs that show it.
    building = spot ? null : site;
    subject = building && shows(building, idx) ? building : null;
    setOutline(subject && trace());
    frameOutline = true;
    if (subject) $("outlineChoice").lastElementChild.textContent = "Outline " + subject.name;
    const cam=camera(q);
    const candidates=Object.keys(sites).filter(id=>coverage(sites[id],initial(sites[id]),cam));
    const place=new URLSearchParams(location.search).get('place')||'';
    suggestedFit=(id==='stack'&&candidates.includes('S437')?'S437':null)||
      candidates.find(id=>place.startsWith(sites[id].walk))||
      candidates.filter(id=>sites[id].picks?.[q.letter]).sort((a,b)=>
        coverage(sites[b],initial(sites[b]),cam).span-coverage(sites[a],initial(sites[a]),cam).span)[0]||candidates[0];
    if ($("atlas").open) $("atlas").close();
    document.querySelector("main").classList.add("photo");
    frame.hidden = $("survey").hidden = false;
    $("pname").textContent = q.title;
    document.querySelector(".scaleNote").textContent=q.credit
      ? "Local errors use the original scan pixels. These same roof and porch points guided the fit."
      : "Control errors use a 900 px image width. Zoom and drag to compare details.";
    // When the picture was taken. Of a range of years, also the one that the model beside it shows.
    const known = dates(q), model = known.includes("–") ? " · model shows " + about(q.when.best) : "";
    $("pn").textContent = q.letter + "   /   " + known + model;
    $("occlusion").hidden = !opens(q);
    $("hideLabel").textContent = q.j === 10 ? "Hide cupola frame and campus trees" : q.near ? "Clear what stands at the camera"
      : q.j === 66 ? "Cut away the opposite shop" : q.j === 27 ? "Hide the grocery block" : "Clear foreground";
    $("cutaway").checked = opens(q);
    $("photoGrade").hidden = ![28,18].includes(q.j);
    $("photoLowGrade").checked = q.j === 28;
    $("picnote").textContent = q.letter==="AB"
      ? "The Plummer lot projects among the trees above and left of the schoolhouse. Several yards contribute to the skyline. The roof identification is tentative. "+q.notes : q.notes;
    if(roofViews[q.letter])$("picnote").textContent="The pale gable and long ridge may be the same pair in AB and AR. The two sightlines meet north of Main. The labels follow the estimated roofs. "+$("picnote").textContent;
    $("roofStudy").hidden = !roofViews[q.letter] && !q.credit;
    $("beaconStudy").hidden = ![18,22,28].includes(q.j);
    loadPhoto(q);
    loadPixels(q);
    $("station").textContent = q.localFit ? (q.source.includes("pauldorpat.com") ? "Open Paul Dorpat’s page" : "Open Seattle Public Library print") : "Open Viewfinder station";
    if(q.credit) {
      $("station").textContent=q.credit+" ↗";
    } else if(q.library) {
      $("station").textContent=q.library+" ↗";
    }
    $("station").href = link(q);
    $("coords").textContent =
      q.lat.toFixed(6) + "°, " + q.lng.toFixed(6) + "°  ·  " + q.alt.toFixed(1) + " m";
    $("lens").textContent = q.fov.toFixed(1) + "° horizontal field of view";
    $("pins").replaceChildren();
    $("feature").replaceChildren(new Option("Inspect a landmark…", ""));
    for (const [k, p] of q.marks.entries()) {
      const el = document.createElement("span");
      el.dataset.idx = k;
      el.innerHTML = "<i></i><b></b>";
      $("pins").append(el);
    }
    for (const p of [...q.marks].sort(
      (a, b) => Number(b.modeled) - Number(a.modeled) || a.name.localeCompare(b.name),
    )) {
      const related = photos
        .filter((t) => t !== q && t.marks.some((m) => m.id === p.id))
        .map((t) => t.letter);
      $("feature").add(
        new Option(p.name + (related.length ? "  ·  " + related.join(" ") : ""), p.id),
      );
    }
    $("matches").textContent = "Show controls";
    for (const [n, btn] of [...$("shots").children].entries())
      btn.setAttribute("aria-pressed", n === idx);
    const keep = $("pinsOn").checked;
    inspect(id);
    if (!id && keep) $("pins").hidden = !($("pinsOn").checked = true);
    resize();
    show(q,fly);
    desk.follow(building, { i: idx, photo: q });
  }
  // Known to be there, or at least within the frame.
  function shows(site, i) {
    return listed(site).has(i) || !!tracer.trace(site, photos[i]);
  }
  // Take up a building that was not there yet when its link opened the photograph.
  function follow(site) {
    if (active && !building && !spot && scale===1 && shows(site, idx)) open(idx, selected, false, null, site);
  }
  function close() {
    active = false;
    building=subject=null;
    picked=-1;
    hole=false;
    pixels=null;
    hint(null);
    spot=null;
    $("spotReturn").hidden=$("walkPin").hidden=true;
    request++;
    scan.hidden=true;
    scan.removeAttribute("src");
    document.querySelector("main").classList.remove("photo");
    frame.hidden = $("survey").hidden = true;
    details(false);
    const u = new URL(location.href);
    u.searchParams.delete("photo");
    u.searchParams.delete("spot");
    u.searchParams.delete("outline");
    u.searchParams.delete("grove");
    u.searchParams.delete("split");
    u.searchParams.delete("mark");
    history.replaceState(null, "", u);
    back(flew);
  }
  photos.forEach((q, i) => {
    const b = document.createElement("button");
    b.textContent = q.letter;
    b.title = q.title + " · " + dates(q);
    b.setAttribute("aria-label", q.title);
    b.onclick = () => open(i);
    $("shots").append(b);
  });
  $("feature").onchange = () => inspect($("feature").value);
  $("exit").onclick = close;
  $("cutaway").onchange = $("photoLowGrade").onchange = dirty;
  $("pinsOn").onchange = () => ($("pins").hidden = !$("pinsOn").checked);
  $("outlineOn").onchange = drawOutline;
  $("mix").oninput = mix;
  $("wipe").onclick = () => {
    split = !split;
    const u = new URL(location.href);
    if (split) u.searchParams.set("split", "1");
    else u.searchParams.delete("split");
    history.replaceState(null, "", u);
    mix();
  };
  $("one").onclick = () => {
    if(roofs||stack||wharfSite)return inspect(null);
    const url=new URL(location.href);
    url.searchParams.delete("grove");
    history.replaceState(null,"",url);
    grove=false;
    crop(0.5, 0.5, 1);
  };
  $("plus").onclick = () => zoom(1.55);
  $("minus").onclick = () => zoom(1 / 1.55);
  for (const [id, v] of [
    ["photoOnly", 100],
    ["meshOnly", 0],
  ])
    $(id).onclick = () => {
      $("mix").value = v;
      mix();
    };
  function relative(e) {
    const r = frame.getBoundingClientRect();
    return [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height];
  }
  port.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.0016), ...relative(e));
  };
  port.onpointerdown = (e) => {
    const [x, y] = relative(e);
    port.setPointerCapture(e.pointerId);
    hint(null);
    drag = { x, y, left, top, from: [e.clientX, e.clientY], still: true, wipe: split && Math.abs(x - 1 + $("mix").value / 100) < 0.06 };
  };
  port.onpointermove = (e) => {
    const [x, y] = relative(e);
    if (!drag) {
      if (e.pointerType !== "mouse") return;
      const id = pointed([x, y], 2)?.id, site = id && id !== subject?.id ? desk.find(id) : null;
      port.classList.toggle("pointing", !!id);
      hint(site ? id : null, site?.name, [x, y]);
      return;
    }
    // A finger never holds quite still.
    if (drag.still && Math.hypot(e.clientX - drag.from[0], e.clientY - drag.from[1]) < (e.pointerType === "mouse" ? 4 : 9)) return;
    drag.still = false;
    if (drag.wipe) {
      $("mix").value = (1 - x) * 100;
      mix();
      return;
    }
    crop(drag.left + (0.5 + drag.x - x) / scale, drag.top + (0.5 + drag.y - y) / scale, scale);
  };
  port.onlostpointercapture = () => (drag = null);
  port.onpointerup = (e) => {
    if (!drag?.still || drag.wipe) return;
    const [x, y] = relative(e), touch = e.pointerType !== "mouse";
    const d = (p) =>
      Math.hypot(
        ((p.obs[0] - left) * scale - x) * frame.clientWidth,
        ((p.obs[1] - top) * scale - y) * frame.clientHeight,
      );
    const p = !$("pins").hidden && [...q.marks].sort((a, b) => d(a) - d(b))[0];
    if (p && d(p) < 18) inspect(p.id);
    else pick([x, y], touch ? 8 : 5);
  };
  port.onpointerleave = () => drag || hint(null);
  new ResizeObserver(resize).observe(port);
  window.addEventListener(
    "keydown",
    (e) => {
      if (!active || $("spotList").open || $("atlas").open) return;
      e.stopImmediatePropagation();
      if (e.key === "Escape") return building && picked >= 0 ? drop() : close();
      if (e.target.closest?.("#building")) return;
      if (e.target === $("mix") || e.target === $("feature")) return;
      if (e.key === "ArrowRight") open(idx + 1);
      if (e.key === "ArrowLeft") open(idx - 1);
    },
    true,
  );
  return {
    open,
    close,
    follow,
    retrace,
    drop,
    // The building as the model has it, in its place on the photograph.
    model(on) {
      hole = on;
      if (on && split) $("wipe").click();
      mix();
    },
    related() {
      if (!nearSchool()) return open(idx);
      const i = photos.findIndex(q=>q.letter==="AB");
      open(i,photos[i].marks.find(m=>m.i===308).id);
    },
    preferred(letter) {
      if (!active) idx = photos.findIndex((q) => q.letter === letter);
    },
  };
}
