import { dates, el } from "./researchPanel.js";
import { photosAtSpot } from "./spotPhotos.js";

const $ = id => document.getElementById(id);

// geometries() gives the meshes that can be in the way, and ready() waits until all are there.
export function spotList(photos, geometries, ready, pause, choose) {
  const dialog = $("spotList"), rows = $("spotRows");
  let matches = [], place;

  function row(match) {
    const {photo, uv, distance} = match;
    const button = el("button","spotRow");
    button.dataset.photo = photo.letter;
    const thumb = el("span","spotThumb");
    const frame = el("span","");
    frame.style.aspectRatio = photo.aspect;
    frame.style.width = Math.min(100,photo.aspect*66)+"%";
    const image = el("img","");
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.src = "survey/thumb/"+photo.letter+".jpg";
    const dot = el("i","");
    dot.style.left = 100*uv[0]+"%";
    dot.style.top = 100*uv[1]+"%";
    frame.append(image,dot);
    thumb.append(frame);
    const text = el("span","spotCaption");
    const meta = el("small","");
    meta.append(el("b","",photo.letter),dates(photo)+"  ·  "+Math.round(distance)+" m away");
    text.append(meta,el("span","",photo.title));
    const arrow = el("span","spotArrow","→");
    arrow.setAttribute("aria-hidden","true");
    button.append(thumb,text,arrow);
    button.onclick = () => {
      dialog.close();
      choose(match);
    };
    return button;
  }

  function show(current) {
    rows.replaceChildren();
    $("spotPlace").textContent = place;
    const n = matches.length;
    $("spotSummary").textContent = n
      ? n+" photo"+(n===1?"":"s")+" · The dot marks your position. Sightlines are estimated from the model."
      : "No photograph covers this spot. Move a little and try again.";
    for (const obscured of [false,true]) {
      const group = matches.filter(m=>m.obscured===obscured);
      if (!group.length) continue;
      rows.append(el("h3","",(obscured?"Possibly obscured":"Open sightlines")+" · "+group.length));
      for (const match of group) {
        const button = row(match);
        if (match.photo===current) button.setAttribute("aria-current","true");
        rows.append(button);
      }
    }
    dialog.showModal();
    rows.scrollTop=0;
    rows.querySelector('[aria-current]')?.scrollIntoView({block:"nearest"});
  }

  function find(pose) {
    place = `${document.querySelector("header h1").textContent} · ${document.getElementById("corner").textContent}`;
    matches = photosAtSpot(photos,pose,geometries());
    return matches;
  }
  $("spotPhotos").disabled = false;
  let asked = false;
  $("spotPhotos").onclick = async () => {
    if (asked) return;
    asked = true;
    await ready();
    asked = false;
    const pose = pause();
    if (!pose) return;
    find(pose);
    show();
  };
  dialog.onclick = e => {
    if (e.target!==dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)
      dialog.close();
  };
  return {find,show};
}
