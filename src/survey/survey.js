import {sites,initial,camera,coverage,projection,transform,world} from "./fitGeometry.js";
import { views as photos } from "./controls.js";
import { loadMarks } from "./marks.js";
import { pixelsOf } from "./pointing.js";
import { twice } from "../walkInput.js";
import { loadPrecision, quality } from "../precision/load.js";
import { edges, pathOf } from "./silhouette.js";
import { GROVE, SUBJECTS, markFraming, siteFraming, siteShown, subjectFraming } from "./framings.js";
import { listed, when } from "./sightedBy.js";
import stacy from "../../public/survey/stacy/views.json" with { type: "json" };
import { dates } from "./researchPanel.js";
import { about, oclock, tens } from "../time.js";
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
    split = new URLSearchParams(location.search).get("split") === "1",
    // Whether the model stands in the sun of the photograph, where its hour is known.
    lit = new URLSearchParams(location.search).get("sun") === "1";
  // The date alone says what stands in a photograph. H and AO are inside a shop of the model,
  // which opens around them, and `near` does the same for others. Whoever wants to look past
  // the buildings of the day at a detail has to ask for it.
  const cut = new Set([27, 66]);
  const opens = (q) => cut.has(q.j) || !!q.near;
  const frame = $("alignment"),
    port = $("viewport");
  const main = document.querySelector('main');
  // What inspect() shows: a named subject of framings.js, or a building without marks.
  let grove=false,named=null,wharfSite=null;
  let flew=false,request=0,spot=null;
  // The building that led to this photograph, and its outline on the scan.
  // It is only the subject of those that face it.
  let building=null,subject=null,outline=null,traced="",frameOutline=false;
  // The photograph in which the reader has clicked the building, and whether it shows the model there.
  let picked=-1,hole=false;
  // What stands at every place of the photograph, and what the pointer is on.
  let pixels=null,hinted=null;
  // The last click or tap and the one before it, each with the ground that it hit.
  let tap=null,tapBefore=null;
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
    rate();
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
  const setPath = (svg, lines) => { for (const path of svg.children) path.setAttribute("d", pathOf(lines, 1000)); };
  function setOutline(next) {
    outline = next;
    setPath($("outline"), outline ? outline.lines : []);
  }
  // The whole scan but for the building, which leaves the model to be seen in its place.
  function around(lines) {
    const w = frame.clientWidth * scale, h = frame.clientHeight * scale;
    return `path(evenodd, "M0 0H${w}V${h}H0Z${pathOf(lines, w, h)}")`;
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
  function release() {
    building = subject = null;
    picked = -1;
    hole = false;
  }
  function drop() {
    if (!building) return;
    release();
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
    const other = picked === idx ? "" : when(subject, q) || (listed(subject).has(idx) ? "" : "hidden");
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
  // To ten minutes, as the buttons and then the clock of the scene show it.
  const hour = () => (q?.when?.hour === undefined ? null : tens(q.when.hour));
  // The switch for the light and the way out, both only where shadows tell the hour.
  function sunlight() {
    const known = hour() !== null, u = new URL(location.href);
    if (known && lit) u.searchParams.set("sun", "1");
    else u.searchParams.delete("sun");
    if (u.href !== location.href) history.replaceState(null, "", u);
    $("sunlit").hidden = $("walkHere").hidden = !known;
    if (!known) return;
    const time = oclock(hour());
    $("sunlit").setAttribute("aria-pressed", lit);
    $("sunlit").setAttribute("aria-label", $("sunlit").title = `Light the model as the sun stood in the photograph, about ${time}`);
    $("sunlit").lastElementChild.textContent = time;
    signpost();
  }
  // The ground under the camera may come after the photograph, with the later town.
  function signpost() {
    if (hour() === null) return;
    // A storey or more. Less may be the slope, or an error of the ground.
    const high = Math.round(desk.above(q)), below = high >= 5, time = oclock(hour());
    const words = below ? "Walk below" : "Walk here", [label, clock] = $("walkHere").querySelectorAll("span, time");
    if (label.textContent !== words) label.textContent = words;
    if (clock.textContent !== `at ${time}`) clock.textContent = `at ${time}`;
    const title = `Step out into the scene on the day of the photograph, at about ${time}` + (below ? `. The camera stood some ${high} m up, and you will stand on the ground below it` : ", where the camera stood");
    if ($("walkHere").title !== title) $("walkHere").setAttribute("aria-label", `${words} at ${time}. ` + ($("walkHere").title = title));
  }
  // Mill Street and the Methodist tower change with the photograph. Keep the
  // outline of a later building that has just been cleared from the model.
  function retrace() {
    if (active) signpost();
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
    group.hidden=!(named==="roofs" && scale>=5);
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
    chimney.hidden=!(named==="stack" && scale>=4);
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
  // One more button under the photograph.
  function button(textContent, onclick, more) {
    $("connections").append(Object.assign(document.createElement("button"), { textContent, onclick, ...more }));
  }
  const numbered = (letter) => photos.findIndex((t) => t.letter === letter);
  // What leads from the whole photograph, or a subject without a mark, to others.
  function links() {
    const {letter}=q;
    if (wharfSite || SUBJECTS[named]?.street) button("Full photograph", () => inspect(null));
    for (const [name, {at, label, back}] of Object.entries(SUBJECTS)) {
      if (label && at[letter]) button(named===name ? back : label, () => inspect(named===name ? null : name));
    }
    if (SUBJECTS.madison.at[letter]) {
      const to = named!=="madison" ? letter : letter==="F" ? "AL" : "F";
      button("Madison house · "+to, () => open(numbered(to), "madison"));
    }
    if (roofViews[letter]) {
      button("Main roofs · Cupola", () => open(numbered("AB"), "roofs"));
      button("Main roofs · Denny Hill", () => open(numbered("AR"), "roofs"));
      const to = named!=="stack" ? letter : letter==="AB" ? "AR" : "AB";
      button(named==="stack" ? "Chimney · "+to : "Probable soap factory", () => open(numbered(to), "stack"));
    }
    if (q.credit || letter==="AB") {
      button("Plummer grove · AB", () => {
        if (letter!=="AB" || named) open(numbered("AB"));
        grove=true;
        const url=new URL(location.href);
        url.searchParams.set("grove","1");
        history.replaceState(null,"",url);
        crop(...GROVE);
      });
      if (letter!=="AW") button("Jackson corner · AW", () => open(numbered("AW")));
      if (letter!=="AX") button("West porch · AX", () => open(numbered("AX")));
    }
    if ([18,28].includes(q.j)) button("Compare the two gables · P / AV", () => inspect(q.marks.find(m=>m.i===269).id));
    if ([0,1].includes(q.j)) {
      const next = photos.findIndex((other) => other.station === q.station && other.j !== q.j);
      button(q.j === 1 ? "Right panel · W →" : "← Left panel · V", () => open(next));
    }
  }
  // The line about the measurements of the photograph or of a mark.
  let marked = photos.every((photo) => photo.marks.length);
  function measured(p) {
    const local = q.credit || q.library;
    if (p) return (local ? "Local fit" : p.modeled ? "Modeled feature" : "Reference only")+" · "+p.err.toFixed(1)+" px error";
    if (named) return SUBJECTS[named].line;
    if (wharfSite) return wharfSite.id+" · "+wharfSite.name+" · estimated"+
      (wharfSite.ridgePicks ? " · "+wharfSite.ridgePicks[q.letter][3] : "")+
      (wharfSite.id==="S485" ? " · "+stacy[q.letter].status : "");
    if (!q.marks.length) return marked ? "Camera solved on its own page · no marks" : "";
    if (local) return q.marks.length+" local picks · "+q.rms.toFixed(q.credit ? 1 : 2)+" px RMS";
    if (q.localFit) return "30 local image picks · 1 Viewfinder anchor";
    return q.marks.length+" measurements · "+q.rms.toFixed(2)+" px RMS";
  }
  // How closely the scene agrees with the photograph, and how well a chosen mark is solved. The file
  // of it comes with the details, which few open.
  let known = null;
  function rate() {
    const box = $("rating"), photo = q, mark = photo && photo.marks.find((m) => m.id === selected);
    if (!photo || $("detailPanel").hidden) return;
    if (!known) {
      box.textContent = "";
      loadPrecision().then((found) => { known = found; rate(); }, (error) => console.error(error));
      return;
    }
    const { short, long } = known.photos[photo.letter] ?? { short: "Not rated", long: "" };
    box.textContent = mark ? quality(known.pointOf.get(mark.id)) : `${short}. ${long}`;
  }
  // The part of the photograph to show when no mark is selected.
  function framing(framed) {
    // Aim for about 80 metres across, retaining context on wide panoramas.
    if (spot) return [...spot.uv, Math.min(5, spot.width/80)];
    if (named) return subjectFraming(named, q, stackViews[q.letter]);
    if (wharfSite) return siteFraming(wharfSite, q);
    if (grove) return GROVE;
    if (framed && outline) {
      // Leave the neighbours in view, to find the place in the whole print.
      const [l,t,r,b]=outline.box.map(v=>Math.max(0,Math.min(1,v)));
      return [(l+r)/2,(t+b)/2,Math.min(8,.3/(r-l),.3/(b-t))];
    }
    return [.5,.5,1];
  }
  // The address of the photograph as it is shown now.
  function address() {
    const u = new URL(location.href);
    const put = (key, value) => value ? u.searchParams.set(key, value) : u.searchParams.delete(key);
    put("photo", q.letter);
    put("spot", spot && "1");
    put("outline", subject?.id);
    put("map", null);
    put("split", split && "1");
    if (spot || !q.plummerSpan || selected || named) put("grove", null);
    put("mark", wharfSite?.id || named || selected);
    return u;
  }
  function inspect(id) {
    if (id) spot=null;
    const framed = frameOutline;
    frameOutline = false;
    $("spotReturn").hidden = !spot;
    named = SUBJECTS[id]?.at[q.letter] ? id : null;
    wharfSite = id && inventory.find((s) => s.id === id && siteShown(s, q.letter));
    const p = q.marks.find((m) => m.id === id);
    selected = p?.id || null;
    // A camera can cover several editable sites. A selected control
    // should never send the walker to a different building's editor.
    const fit = SUBJECTS[named]?.fit || owners.get(selected) || suggestedFit;
    $("fitPhoto").hidden = !!wharfSite || !!SUBJECTS[named]?.noFit || !sites[fit];
    if (sites[fit]) $("fitPhoto").href = "fit.html?site="+fit+"&photo="+q.letter;
    history.replaceState(null, "", address());
    $("feature").value = selected || "";
    $("pinsOn").checked = !!p;
    $("pins").hidden = !p;
    $("metric").textContent = measured(p);
    rate();
    $("connections").replaceChildren();
    if (p) {
      const frame = markFraming(q, p);
      if (frame) crop(...frame);
      photos.forEach((other, i) => {
        if (i !== idx && other.marks.some((m) => m.id === p.id)) button("See "+other.letter, () => open(i, p.id), { title: other.title });
      });
      return;
    }
    links();
    grove=!!q.plummerSpan && new URLSearchParams(location.search).get("grove")==="1";
    if (split && SUBJECTS[named]?.label) $("mix").value=50;
    crop(...framing(framed));
  }
  // The marks of the photograph on the scan and in the list.
  function pinned() {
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
  }
  function open(i, id = null, fly = false, match = null, site = building) {
    spot = match;
    if (spot && active) details(false);
    hole = false;
    tap = null;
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
    const photo = q;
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
    pinned();
    $("matches").textContent = "Show controls";
    for (const [n, btn] of [...$("shots").children].entries())
      btn.setAttribute("aria-pressed", n === idx);
    const keep = $("pinsOn").checked;
    inspect(id);
    if (!id && keep) $("pins").hidden = !($("pinsOn").checked = true);
    // Those of the later photographs come after the first of them is open, see marks.js.
    if (!marked) loadMarks().then(() => {
      marked = true;
      if (!active || photos[idx] !== photo) return;
      pinned();
      if (id && !selected && q.marks.some((m) => m.id === id)) inspect(id);
      else {
        const p = q.marks.find((m) => m.id === selected);
        $("feature").value = selected || "";
        $("metric").textContent = measured(p);
        crop(left + 0.5 / scale, top + 0.5 / scale, scale);
      }
    }, (error) => console.error(error));
    resize();
    show(q,fly);
    sunlight();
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
    release();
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
    u.searchParams.delete("sun");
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
  $("walkHere").onclick = () => desk.enter(q, hour());
  $("sunlit").onclick = () => {
    lit = !lit;
    sunlight();
    dirty();
  };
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
    if(named==="roofs"||named==="stack"||wharfSite)return inspect(null);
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
    tap = null;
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
    tapBefore = tap;
    tap = null;
    // A mark brings its own crop, and the next click would hit something else.
    if (p && d(p) < 18) return inspect(p.id);
    // The panel of a building may move the picture, so the ground is looked up first.
    const { clientX, clientY, timeStamp } = e, within = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    tap = { clientX, clientY, timeStamp, touch, at: within ? desk.ground(q, clientX, clientY) : null };
    if (touch && tapBefore?.touch && twice(e, tapBefore) && stepIn()) return;
    pick([x, y], touch ? 8 : 5);
  };
  // Twice on open ground leads into the picture, to where the first click went.
  function stepIn() {
    const at = tapBefore?.at;
    tap = tapBefore = null;
    if (at) desk.enter(q, lit ? hour() : null, at);
    return !!at;
  }
  // The browser knows how fast a double click is for this mouse. Taps have been counted already.
  port.ondblclick = () => void (tap && !tap.touch && stepIn());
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
    // The hour of the sun on the model, or null for that of the scene.
    get hour() { return active && lit ? hour() : null; },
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
