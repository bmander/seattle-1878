import previews from "../../public/survey/details/index.json" with { type: "json" };
import { titles, told } from "./chapters.js";
import { researchFor } from "./research.js";
import { taken } from "../time.js";

export function el(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function sourceLink(text, url) {
  const link = el("a", "studyLink", text);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

// main.js gives every photograph its row of chronology/cameras.json.
export const dates = (photo) => photo.when ? taken(photo.when) : "Undated";

let fieldNotes;
export function chapter(id) {
  const section = el("details", "fieldNote");
  const text = el("div", "fieldText");
  section.append(el("summary", "", titles[id]), text);
  section.ontoggle = async () => {
    if (!section.open || text.childNodes.length) return;
    text.textContent = "Loading notes…";
    try {
      fieldNotes ??= fetch("research.json").then(r => {
        if (!r.ok) throw Error(r.status);
        return r.json();
      });
      const notes = await fieldNotes;
      if (!notes[id]) throw Error(id);
      // Trusted project Markdown, compiled by build.mjs. Inventory and user
      // content are always assigned via textContent.
      text.innerHTML = notes[id];
      if (section.open && section.isConnected) section.scrollIntoView({block:"nearest"});
    } catch {
      fieldNotes = null;
      text.replaceChildren(el("p", "", "Couldn’t load these notes."));
      const retry = el("button", "", "Try again");
      retry.onclick = () => { text.replaceChildren(); section.ontoggle(); };
      text.append(retry);
    }
  };
  return section;
}

export function researchPanel(site, points, references, openPhoto) {
  const panel = el("div","buildingBody researchBody");
  panel.id = "siteResearch";
  panel.tabIndex = 0;
  const { title, summary, notes, docs, chapters, cameras } = researchFor(site, points);
  const preview = previews[site.id];
  const view = preview && points.find(p => p.id === preview.point)?.views
    .find(v => v.photo.letter === preview.letter);
  if (site.detailF || site.id === "S010" || (site.detailS && !points.length)) {
    const ref = references.find(r => r.photo.letter === (site.detailS ? "S" : "F"));
    const button = el("button","studyPhoto");
    const image = el("img","");
    image.src = "survey/details/" + site.id + ".jpg";
    image.alt = site.name;
    button.append(image,el("span","",site.detailS ? "S · 1878" : "F · June 1878"),el("b","","Compare →"));
    button.onclick = () => openPhoto(ref.i,ref.guide);
    panel.append(button);
    for (const {photo} of references)
      if (photo.source) docs.set(photo.source, photo.letter + " · " + photo.title);
  }
  if (site.mapDetail) {
    const link=el("a","studyPhoto");
    link.href=site.mapDetail;
    link.target="_blank";
    const image=el("img","");
    image.src=site.mapDetail;
    image.alt=site.district==="Front & James" ? "Block 28 above Front Street in Glover’s 1878 drawing" : "Long waterfront building to the left of the gas works";
    link.append(image,el("span","","Glover · 1878"),el("b","","Open map ↗"));
    panel.append(link);
  }
  const as=references.find(r=>r.photo.letter==="AS" && ["uppermain","coveyard"].includes(r.guide));
  if(as){
    const button=el("button","studyPhoto");
    const image=el("img","");
    image.src="survey/gasworks/"+as.guide+".jpg";
    image.alt=site.name;
    button.append(image,el("span","","AS · King Street, 1880"),el("b","","Compare →"));
    button.onclick=()=>openPhoto(as.i,as.guide);
    panel.append(button);
  }
  if (site.id === "S449" || site.id === "S450") {
    const gas=site.id==="S450";
    const k=references.find(r=>r.photo.letter===(gas?"AS":"K"));
    const button=el("button","studyPhoto");
    const image=el("img","");
    image.alt=gas?"Roofs and piles across Gas Cove":"White gable above the storefronts on Mill Street";
    image.src=gas?"survey/gasworks/AS.jpg":"survey/mill-hill/K.jpg";
    button.append(image,el("span","",gas?"AS · Gas Cove from King Street":"K · Mill Street east"),el("b","","Compare →"));
    button.onclick=()=>openPhoto(k.i,k.guide);
    panel.append(button);
  }
  if (view) {
    const { photo, i, mark } = view;
    const button = el("button","studyPhoto");
    const image = el("img","");
    image.alt = "";
    image.src = "survey/details/" + site.id + ".jpg";
    button.title = photo.title;
    button.setAttribute("aria-label", "Compare " + photo.title + " at " + mark.name);
    button.append(image,el("span","",photo.letter + "  ·  " + dates(photo)),el("b","","Compare →"));
    button.onclick = () => openPhoto(i,mark.id);
    panel.append(button);
  }
  const trestle = site.id === "S050" && references.find(r => r.photo.letter === "AQ");
  if (trestle) {
    const button = el("button","studyPhoto");
    const image = el("img","");
    image.src = "survey/thumb/AQ.jpg";
    image.alt = "Coal trestle with the hillside at the far left";
    button.append(image, el("span","","AQ · Stetson and Post mill"), el("b","","View →"));
    button.onclick = () => openPhoto(trestle.i,null);
    panel.append(button);
  }
  if (title) panel.append(el("h4","",title));
  panel.append(el("p","studySummary",summary));
  if (view?.photo.source) {
    const { photo } = view;
    docs.set(photo.source, photo.letter + " · " + photo.title);
  }
  if (docs.size) {
    panel.append(el("h3","","Sources & studies"));
    for (const [url,label] of docs) panel.append(sourceLink(label,url));
  }
  // A record of the later town can link to pictures that are not among the photographs of the walk.
  const pictures = Object.entries(site.later?.pictures ?? {});
  if (pictures.length) {
    panel.append(el("h3","","Pictures"));
    for (const [url,caption] of pictures) panel.append(sourceLink(caption,url));
  }
  const status = points[0]?.local ? "Local photo fit" : points.length ? "Viewfinder controls" : told(site) ? "Written accounts" : "Estimated from images or maps";
  panel.append(el("h3","","Reconstruction"));
  if (notes) panel.append(el("p","studySummary",notes));
  const facts = el("dl","studyFacts");
  function fact(k,v) { facts.append(el("dt","",k),el("dd","",v)); }
  fact("Basis",site.id === "S380" ? "Estimated from later ridge" : status);
  if (site.id === "S380") fact("From point 112", "About 40 ft inland");
  const first = site.parts?.[0];
  if (first) fact(site.parts.length > 1 ? "Main footprint" : "Model footprint",first[2].toFixed(1)+" × "+first[3].toFixed(1)+" m");
  if (points.length) fact(site.id === "S380" ? "Linked scene views" : "Measured in", cameras.size + (cameras.size === 1 ? " photograph" : " photographs"));
  if (site.id === "S260") {
    fact("Shape fitted from", "AR and W");
    fact("Checked against", "Z, G and AY");
  }
  if (site.id === "S072") {
    fact("Shape fitted from", "F and AZ");
    fact("Checked against", "BA and AV");
  }
  if (site.id === "S063") {
    fact("Shape fitted from", "A and F");
    fact("Checked against", "AC, C, G and H");
  }
  if (site.id === "S064") {
    fact("Shape fitted from", "F, A and G");
    fact("Checked against", "AC, C and H");
  }
  if (references.length) fact("Other views",references.length);
  panel.append(facts);
  if (chapters.length) {
    panel.append(el("h3","","Field notes"));
    for (const id of chapters) panel.append(chapter(id));
  }
  return panel;
}
