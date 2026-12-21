import trial from "../public/survey/S437-trial.json" with { type: "json" };
import survey from "../public/survey/controls.json" with { type: "json" };
import {
  sites,
  fields,
  fixed,
  storage,
  initial,
  bounds,
  camera,
  projection,
  coverage,
  within,
  newDraft,
  validateDraft,
} from "./fitGeometry.js";
import { fit, measures, rms, refit, sharedCenters, streetFits } from "./fitSolver.js";
import { localFit } from "./fitWalk.js";

const sightlines = {
  AB: "The AB trial tests the upper edge of a dark patch above the trees. The Plummer roof also projects here. No second view confirms the mark.",
  AU: "From Beacon Hill, the cap falls against a pale wall above a dark roof. The factory spans about 30 pixels. A separate chimney is hard to distinguish.",
  AR: "In the Denny Hill panorama the predicted cap sits just above the tree. The pale background has no distinct stack at that spot.",
  W: "The tree covers the expected stack and much of the ridge. Only the eastern end projects clear of its crown.",
  Z: "The entire building spans about 35 pixels here. The roof merges into the distant shoreline.",
  A: "The Front Street shop row blocks the factory. The original sightline to the cap intersects a building about 250 m from the camera.",
  E: "The grocery frontage crosses the original sightline to the cap about 90 m from the camera. Its edges belong to the foreground.",
};

const $ = (id) => document.getElementById(id);
const views = survey.photos.map(camera);
let street;
const url = new URL(location.href);
const option = (v, label) => new Option(label, v);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pressed = (el, b) => el.setAttribute("aria-pressed", String(b));
const active = (el) => el.getAttribute("aria-pressed") === "true";
const undo = [],
  redo = [],
  imgs = new Map();
let testing = false;
let site, id, draft, feature, primary, secondary, available, home, view, drag, hover, timeout;
let handles = [],
  inputs = [],
  cards = [];
const fmt = (v) => (v === null ? "—" : v.toFixed(2));
const byLetter = (l) => views.find((q) => q.letter === l);
const canvas = $("plate");
function announce(t) {
  $("toast").textContent = t;
  $("toast").hidden = false;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("toast").hidden = true), 3500);
}
function store() {
  // Trial edits stay in memory. Applying to the local walk is still explicit.
  if (testing) {
    $("saved").textContent = "Trial · Export to save";
    return;
  }
  try {
    localStorage.setItem(storage + id, JSON.stringify(draft));
    $("saved").textContent = "Saved locally";
  } catch {
    $("saved").textContent = "Unsaved";
    announce("Storage unavailable. Export JSON to keep changes.");
  }
}
function checkpoint() {
  undo.push(structuredClone(draft));
  if (undo.length > 80) undo.shift();
  redo.length = 0;
}
function go(from, to) {
  if (!from.length) return;
  to.push(draft);
  draft = from.pop();
  refresh();
  store();
}
function change(fn, solve = false) {
  checkpoint();
  fn();
  if (solve && $("auto").checked) draft.params = fit(draft, views);
  store();
  refresh();
}
function photo(q) {
  if (!imgs.has(q.letter)) {
    const im = new Image();
    im.onload = draw;
    im.onerror = () => announce("Cannot load photograph " + q.letter);
    im.src = "survey/" + q.j + ".jpg";
    imgs.set(q.letter, im);
  }
  return imgs.get(q.letter);
}
function focus(q, full = false, p = initial(site)) {
  const f = coverage(site, p, q);
  if (full || !f) return { x: q.w / 2, y: q.h / 2, scale: 1 };
  const [l, t, r, b] = f.box;
  const scale = clamp(Math.min((0.68 * q.w) / (r - l), (0.62 * q.h) / (b - t)), 1, 46);
  return scale < 1.2
    ? focus(q, true)
    : { x: clamp((l + r) / 2, 0, q.w), y: clamp((t + b) / 2, 0, q.h), scale };
}
function viewport(el, q, v) {
  const { width: w, height: h } = el.getBoundingClientRect();
  const unit = Math.min(w / q.w, h / q.h) * v.scale;
  const left = w / 2 - v.x * unit,
    top = h / 2 - v.y * unit;
  return {
    w,
    h,
    left,
    top,
    unit,
    xy: ([x, y]) => [left + x * unit, top + y * unit],
    scan: ([x, y]) => [(x - left) / unit, (y - top) / unit],
  };
}
function paint(el, q, v, small) {
  const im = photo(q),
    ctx = el.getContext("2d");
  const { w, h, left, top, unit, xy } = viewport(el, q, v);
  const ratio = Math.min(2, devicePixelRatio || 1);
  if (el.width !== Math.round(ratio * w) || el.height !== Math.round(ratio * h)) {
    el.width = Math.round(ratio * w);
    el.height = Math.round(ratio * h);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!im.naturalWidth) {
    ctx.fillStyle = "#e4e1d2";
    ctx.font = "13px Sans";
    ctx.fillText(im.complete ? "Scan unavailable" : "Loading photograph…", 24, h / 2);
    return;
  }
  ctx.drawImage(im, left, top, unit * q.w, unit * q.h);
  if (!active($("lines"))) return;
  const pts = projection(site, draft.params, q);
  const marks = draft.obs[q.letter] || {};
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, unit * q.w, unit * q.h);
  ctx.clip();
  const line = (a, b) => {
    ctx.moveTo(...a);
    ctx.lineTo(...b);
  };
  if (id === "S437" && $("house").checked) {
    // Independent context only. Never register handles or picks for the house.
    const house = sites.S432;
    const roof = projection(house, initial(house), q);
    ctx.save();
    ctx.beginPath();
    for (const [a, b] of house.edges) {
      if (/gallery|rail|return/i.test(a + b) || !roof[a] || !roof[b]) continue;
      line(xy(roof[a]), xy(roof[b]));
    }
    for (const key of ["West chimney", "East chimney"]) {
      if (!roof[key]) continue;
      const [x, y] = xy(roof[key]);
      const r = small ? 2 : 5;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 2 * Math.PI);
    }
    ctx.strokeStyle = "#1a1331bd";
    ctx.lineWidth = small ? 2.3 : 3.5;
    ctx.stroke();
    ctx.strokeStyle = "#e3b7ff";
    ctx.lineWidth = small ? 1 : 1.7;
    ctx.stroke();
    ctx.restore();
  }
  if (site.front && $("neighbors").checked) {
    ctx.save();
    ctx.beginPath();
    for (const [key, params] of Object.entries(street)) {
      const neighbor = sites[key];
      if (key === id || !neighbor.picks[q.letter]) continue;
      const cage = projection(neighbor, params, q);
      for (const [a, b] of neighbor.edges) if (cage[a] && cage[b]) line(xy(cage[a]), xy(cage[b]));
    }
    ctx.strokeStyle = "#21172caa";
    ctx.lineWidth = small ? 2 : 3;
    ctx.stroke();
    ctx.strokeStyle = "#e3b7ff";
    ctx.lineWidth = small ? 1 : 1.5;
    ctx.stroke();
    ctx.restore();
  }
  if (active($("baseline"))) {
    const old = projection(site, initial(site), q);
    ctx.beginPath();
    ctx.setLineDash([5, 5]);
    for (const [a, b] of site.edges) if (old[a] && old[b]) line(xy(old[a]), xy(old[b]));
    ctx.strokeStyle = "#05090ce0";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "#f8f2e9";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [a, b] of site.edges) if (pts[a] && pts[b]) line(xy(pts[a]), xy(pts[b]));
  const ink = "#10232b",
    mint = "#81ffe9",
    gold = draft.checks?.includes(q.letter) ? "#94caff" : "#ffca72";
  ctx.strokeStyle = "#10232b9c";
  ctx.lineWidth = small ? 2.1 : 3.4;
  ctx.stroke();
  ctx.strokeStyle = small ? "#8afde4ca" : "#87ffebed";
  ctx.lineWidth = small ? 1 : 1.55;
  ctx.stroke();
  const ring = (pt, r, fill, color, width) => {
    ctx.beginPath();
    ctx.arc(...pt, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const selected = hover || feature;
  let label;
  for (const [name, uv] of Object.entries(pts).sort(
    ([a], [b]) => Number(a === selected) - Number(b === selected),
  )) {
    const mark = marks[name],
      hot = selected === name,
      point = uv && xy(uv);
    if (!small && within(q, uv)) handles.push({ name, point });
    if (mark) {
      const click = xy(mark),
        color = mark[2] ? gold : "#adb2b4";
      if (!small) handles.push({ name, point: click });
      if (point) {
        ctx.beginPath();
        line(point, click);
        ctx.strokeStyle = ink;
        ctx.lineWidth = small ? 1.7 : 3;
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = small ? 0.9 : 1.6;
        ctx.stroke();
      }
      if (!small || hot) {
        ring(click, hot ? 6 : 4.6, null, ink, 3.6);
        ring(click, hot ? 6 : 4.6, null, color, 1.9);
      }
    }
    if (within(q, uv)) {
      ring(point, small ? (hot ? 3.4 : 1.45) : hot ? 5 : 3.1, mint, ink, small ? 1 : 1.35);
      if (hot && !small) {
        ring(point, 9, null, ink, 3);
        ring(point, 9, null, "#fff8e9", 1.4);
        label = point;
      }
    }
  }
  ctx.restore();
  if (label && label[0] > 0 && label[0] < w && label[1] > 0 && label[1] < h) {
    ctx.font = "12px Sans, sans-serif";
    const length = ctx.measureText(selected).width + 18,
      x = clamp(label[0] - length / 2, 6, w - length - 6);
    const y = label[1] < 46 ? label[1] + 15 : label[1] - 41;
    ctx.beginPath();
    ctx.roundRect(x, y, length, 25, 4);
    ctx.fillStyle = "#0d2129f5";
    ctx.fill();
    ctx.fillStyle = "#e9fff8";
    ctx.fillText(selected, x + 9, y + 17);
  }
}
function draw() {
  handles = [];
  paint(canvas, primary, view, false);
  paint($("other"), secondary, focus(secondary), true);
  $("zoom").textContent = Number(view.scale.toFixed(1)) + "×";
  $("houseLegend").hidden = id !== "S437" || !$("house").checked;
  $("legend").hidden = !active($("lines"));
}
const evidence = {
  S004: "90 fixes the barn peak. AZ separates the north lean-to from the main span. The fence hides the foot. AV checks the short ridge.",
  S006: "89 fixes the south peak. Compare the two west windows in AZ and F with BA. G resolves the attic sash. AB is only a ridge check through the trees.",
  S007: "247 fixes the near gable. BA shows the lower north wing and the small peak on the porch. AL and AB check the ridge alone.",
  S068: "328 is the first peak south of Marion. F and S show one west sash and the cluster of openings uphill. G looks back along the street.",
  S139: "AN shows a single loft sash. N and AJ show the projecting cornice from the south. Check the snow view O. Base uses the revised openings at the starting dimensions.",
  S140: "Five capitals divide the four tall lights in AN. N and O show the edge of the cornice. Omit snow and walk levels. Base uses the revised openings at the starting dimensions.",
  S127: "Thirteen lights per row in N, numbered north to south. Check O for the arched middle row and square heads above. Base uses the same count before fitting.",
  S138: "The top step and wall plane stay fixed. AO and M span two walk levels. N and O check the distant cornice. Trim recess reaches its limit in the starting fit. The side window is inferred from AO alone.",
  S273: "270 is the west peak of the south wing. G and AC show the spacing between the gables. Check the second peak in AY and H. The rear lean-to and entrance are inferred.",
  S274: "324 appears to be the southwest corner of the gallery roof. Compare both returned edges in G and AC. H and AY are checks. The upper roof is indistinct.",
  S260: "313 fixes the west peak. Compare the north eaves and kitchen in AR and W. The 312 picks constrain the far end along the mapped block. Check Z, G and AY.",
  S072: "179 fixes the low west peak. AZ shows the south wall, both sashes and stack before grading. Use F for the roof and chimney only. The dark silhouette crosses the rail. BA shows two sashes beside a pale left bay.",
  S063: "A shows the doors, sashes and blank north wall. F reveals a third storey at the water and the south stair. Check the landing in C and AC. G and H show the eastern peak. Access platforms stay with Front Street.",
  S064: "Point 319 fixes the porch finial. F shows the south windows and west gable. A and G constrain the Front Street gallery. AC, H and C check the outlines. The landing stays with the seawall.",
  S441: "F and AL constrain the two hips and the recessed porch. AL serves as a comparison when refitting to F here. The original model used both views. Point 245 belongs to the foreground house.",
  S005: "249 fixes the chimney. AB sets the uphill house. F checks its south gable and was used to size the downhill wing and porch. The two wings move together.",
  S002: "F and V constrain the roof relative to spire 315. AC and Z check the gable ends. Three later Olympic Hall photos guide the belfry, glass and cornice. Their local measurements are separate from this fit.",
  S001: "F and AR show two dormers on each slope. AC checks the south pair. Trees obscure the belfry in AB. AV checks the earlier west peak only. The steps and floor are inferred.",
  S000: "The roof peaks and window rows link Third Avenue to the cupola. Check O for the south windows in snow. The bell roof is a Viewfinder control.",
  S141: "J and P show opposite ends of the long eaves. L looks back along Mill. Check the two gables from AV, the gallery from K and the south windows from AG.",
  S406: "The Peiser close-up AP helped set its own camera. Check the west gable in AQ from the coal wharf. The service shed stays fixed.",
  S432: "Both porch photographs helped solve their own camera positions. Both contribute to the original reconstruction.",
};
function previewLink() {
  return "./?place=" + site.walk + "&fit=" + id + "&shape=" + draft.params.join(",");
}
function rebuild() {
  draft.params = refit(draft, views);
}
function toggleCheck(letter) {
  change(() => {
    const checks = new Set(draft.checks);
    if (checks.has(letter)) checks.delete(letter);
    else checks.add(letter);
    draft.checks = [...checks];
    rebuild();
  });
}
$("normalize").onchange = () =>
  change(() => {
    draft.normalize = $("normalize").checked;
    rebuild();
  });
function renderChecks(rows) {
  $("evidence").textContent =
    evidence[id] ||
    "Only mark features you can identify. Photographs without measurements are absent from this comparison.";
  $("normalize").checked = !!draft.normalize;
  $("walkPreview").href = previewLink();
  $("streetTools").hidden = !site.front;
  if (site.front) $("streetWalk").href = previewLink() + "&street=1";
  $("startingFit").hidden = !site.picks;
  if (site.picks) $("startingFit").href = "survey/" + id + "-fit.json";
  const original = measures(draft, views, initial(site));
  const list = $("results");
  list.replaceChildren();
  const header = document.createElement("div");
  header.className = "resultRow headerRow";
  header.innerHTML = "<span>Photo</span><span>Base</span><span>Draft</span><span>Role</span>";
  list.append(header);
  for (const q of available) {
    const l = q.letter,
      group = rows.filter((r) => r.letter === l);
    if (!group.length) continue;
    const include = (r) => r.letter === l && r.enabled;
    const before = rms(original, include),
      now = rms(group, include);
    const check = draft.checks?.includes(l);
    const row = document.createElement("div");
    row.className = "resultRow" + (q === primary ? " selected" : "");
    const name = document.createElement("button");
    name.textContent = l;
    name.title = q.title;
    name.setAttribute("aria-label", "Inspect " + l);
    name.onclick = () => setPhoto(q);
    const base = document.createElement("span"),
      score = document.createElement("span");
    base.textContent = fmt(before);
    score.textContent = fmt(now);
    if (now !== null && Math.abs(before - now) > 0.005) {
      score.className = now < before ? "better" : "worse";
      score.textContent = (now < before ? "↓ " : "↑ ") + score.textContent;
    }
    const toggle = document.createElement("button");
    pressed(toggle, !!check);
    toggle.textContent = check ? "Check" : "Fit";
    toggle.title = check ? "Include " + l + " in the fit" : "Set " + l + " aside for checking";
    toggle.setAttribute("aria-label", toggle.title);
    toggle.onclick = () => toggleCheck(l);
    row.append(name, base, score, toggle);
    list.append(row);
  }
  if (!rows.length) list.textContent = "Mark a feature to start comparing.";
}
function renderMeasurements(rows) {
  const container = $("measurements");
  container.replaceChildren();
  const intro = document.createElement("p");
  intro.textContent = rows.length
    ? "Uncheck a pick to exclude it from fitting. Select a row to locate the feature."
    : "No measurements yet. Drag a model point to a feature you can identify.";
  container.append(intro);
  for (const q of available) {
    const items = rows.filter((r) => r.letter === q.letter);
    if (!items.length) continue;
    const title = document.createElement("p");
    title.textContent =
      q.letter +
      (items[0].check ? " · Check · " : " · Fit · ") +
      fmt(rms(items, (r) => r.enabled)) +
      " px RMS";
    container.append(title);
    for (const r of items.sort((a, b) => b.error - a.error)) {
      const div = document.createElement("div");
      div.className = "match";
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = r.enabled;
      check.setAttribute("aria-label", "Use " + r.letter + " " + r.key);
      check.onchange = () => change(() => (draft.obs[r.letter][r.key][2] = check.checked), true);
      const b = document.createElement("button");
      b.textContent = r.key;
      b.classList.toggle("active", q === primary && r.key === feature);
      const e = document.createElement("strong");
      e.textContent = r.error.toFixed(1) + " px";
      b.append(e);
      b.onclick = () => {
        feature = r.key;
        setPhoto(q);
        const [x, y] = draft.obs[q.letter][feature];
        view = { x, y, scale: Math.max(2, view.scale) };
        draw();
      };
      div.append(check, b);
      container.append(div);
    }
  }
}
function refresh(light = false) {
  const rows = measures(draft, views),
    used = rows.filter((r) => r.use);
  const count = new Set(used.map((r) => r.letter)).size;
  const r = rows.find((r) => r.letter === primary.letter && r.key === feature);
  $("delta").textContent = r ? (r.enabled ? r.error.toFixed(1) + " px" : "Excluded") : "Unmarked";
  $("remove").disabled = !r;
  const check = draft.checks?.includes(primary.letter);
  $("legend").classList.toggle("held", !!check);
  const here = rms(rows, (r) => r.enabled && r.letter === primary.letter);
  $("resid").textContent =
    (check ? "Check · " : "") + (here == null ? "No observations" : fmt(here) + " px RMS");
  $("rms").textContent = fmt(rms(rows)) + (used.length ? " px" : "");
  $("picks").textContent = used.length + " / " + count + (count === 1 ? " view" : " views");
  $("solve").disabled = !used.length || draft.locked.every(Boolean);
  $("undo").disabled = !undo.length;
  $("redo").disabled = !redo.length;
  $("feature").value = feature;
  $("keyhint").textContent = active($("place"))
    ? "Click the photograph to place " + feature + " · Esc to cancel"
    : !active($("lines"))
      ? "Guides hidden · Press G to show"
      : "Drag a point to match it · Scroll to zoom · Drag the photo to pan";
  for (const [i, { range, num, lock }] of inputs.entries()) {
    range.value = draft.params[i];
    if (document.activeElement !== num) num.value = draft.params[i].toFixed(2);
    range.disabled = num.disabled = lock.checked = draft.locked[i];
  }
  for (const { b, q, info } of cards) {
    pressed(b, q === primary);
    const subset = rows.filter((r) => r.letter === q.letter && r.enabled);
    info.textContent = subset.length
      ? subset[0].check
        ? "Check"
        : fmt(rms(subset, (r) => r.enabled)) + " px"
      : coverage(site, draft.params, q)
        ? ""
        : "off frame";
  }
  const free = draft.locked.filter((v) => !v).length;
  const caution =
    count === 0
      ? rows.length
        ? "No active picks. Enable a view to fit the building."
        : "No picks. The lines are predictions only. Check for occlusion before marking."
      : count === 1 || used.length * 2 < free
        ? "Sparse evidence. The starting dimensions influence this fit. Add another angle or lock uncertain values."
        : "Cameras stay fixed. Smaller residuals alone do not confirm a building’s identity or date.";
  const limits = bounds(site);
  const tight = fields(site).filter(
    (_, i) => !draft.locked[i] && limits[i].some((v) => Math.abs(v - draft.params[i]) < 0.001),
  );
  const shared = sharedCenters(rows, views);
  const warning = $("fitWarning");
  warning.textContent = shared
    .map(
      (group) =>
        group.join(" and ") +
        " share a camera position. These photographs give no baseline for triangulation.",
    )
    .join(" ");
  warning.hidden = !shared.length;
  $("caution").textContent =
    (tight.length
      ? tight.join(", ") + " at the fitting limit. Check the geometry and camera alignment. "
      : "") +
    caution +
    " ";
  const a = document.createElement("a");
  a.href =
    id === "S437"
      ? "survey/Seattle-Soap-Factory.pdf"
      : id === "S438"
        ? "survey/stable.html"
        : "https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1250";
  if (site.picks) a.href = primary.source || $("photoName").href;
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = site.picks ? "Open photograph →" : "Source →";
  $("caution").append(a);
  if (!$("validation").hidden) renderChecks(rows);
  if (!light && !$("measurements").hidden) renderMeasurements(rows);
  draw();
}
function setPhoto(q) {
  if (primary !== q && secondary === q) secondary = primary;
  primary = q;
  view = focus(q);
  hover = null;
  drag = null;
  pressed($("place"), false);
  $("letter").textContent = q.letter;
  $("sightline").textContent = sightlines[q.letter] || "";
  $("inspectStack").textContent = q.letter === "AB" ? "Inspect cap" : "Inspect AB";
  $("photoName").textContent = q.title + " →";
  $("photoName").href =
    q.source || "https://viewfinder.bmander.com/world?sta=" + q.station + "&focus=" + q.photo;
  const dates = [q.window?.captured_at_lower, q.window?.captured_at_upper].map(
    (d) => d?.slice(0, 4) || "?",
  );
  $("credit").textContent =
    (q.localFit ? "Local camera" : "Viewfinder · " + dates.join("–")) +
    "  ·  " +
    q.w +
    " × " +
    q.h +
    "  ·  " +
    (q.credit || "Date range approximate");
  $("compare").replaceChildren(
    ...available.filter((v) => v !== q).map((t) => option(t.letter, t.letter + " · " + t.title)),
  );
  $("compare").value = secondary.letter;
  url.searchParams.set("site", id);
  url.searchParams.set("photo", q.letter);
  history.replaceState(null, "", url);
  refresh();
  const card = cards.find((c) => c.q === primary).b;
  const strip = $("strip"),
    dx = card.getBoundingClientRect().left - strip.getBoundingClientRect().left;
  if (dx < 0) strip.scrollLeft += dx;
  else if (dx + card.offsetWidth > strip.clientWidth)
    strip.scrollLeft += dx + card.offsetWidth - strip.clientWidth;
}
function startingDraft() {
  const d = newDraft(id, views);
  if (site.picks) d.params = refit(d, views);
  return d;
}
function loadSite(key, letter, imported, useTrial = false) {
  testing = useTrial && key === trial.id;
  if (!testing) url.searchParams.delete("trial");
  $("house").checked = false;
  $("study").hidden = key !== trial.id;
  $("reset").textContent = testing ? "Reset trial" : "Reset draft…";
  $("import").disabled = testing;
  $("import").title = testing ? "Return to your draft before importing a file" : "";
  $("trialLink").href = testing ? "?site=S437&photo=AB" : "?site=S437&photo=AB&trial=chimney";
  $("trialLink").textContent = testing ? "Return to draft" : "Open trial →";
  $("tryStack").href = "./?place=soap&fit=S437&shape=" + trial.params.join(",");
  pressed($("baseline"), testing);
  id = key;
  site = sites[key];
  if (site.front) street ??= streetFits(views);
  $("baseline").textContent = site.patch ? "Base" : "Original";
  $("baseline").title = site.patch
    ? "Show revised openings at the starting dimensions (B)"
    : "Show the original outline as a dashed line (B)";
  $("restore").textContent = site.front ? "Restore starting dimensions" : "Restore original geometry";
  $("neighbors").checked = site.front && url.searchParams.get("street") === "1";
  $("sites").value = key;
  undo.length = redo.length = 0;
  imgs.clear();
  let saved;
  try {
    const str = localStorage.getItem(storage + id);
    if (str) {
      const stored = validateDraft(JSON.parse(str), views);
      if (stored.id === id) saved = stored;
    }
  } catch {
    announce("Could not read a compatible draft. Showing original geometry.");
  }
  draft = testing ? validateDraft(structuredClone(trial), views) : saved || startingDraft();
  if (imported) {
    checkpoint();
    draft = imported;
    store();
  }
  $("saved").textContent = testing
    ? "Temporary trial"
    : imported || saved
      ? "Saved locally"
      : site.picks
        ? "Photo fit"
        : "Original model";
  feature = site.feature;
  $("walk").href = "./?place=" + site.walk;
  const preferred = site.preferred || ["AW", "AX", "AB", "AR", "AU"];
  const rank = (q) => (preferred.includes(q.letter) ? preferred.indexOf(q.letter) : 100);
  available = views
    .filter(
      (q) => coverage(site, initial(site), q) || draft.obs[q.letter] || coverage(site, draft.params, q),
    )
    .sort((a, b) => rank(a) - rank(b));
  primary = available.find((q) => q.letter === letter) || available[0];
  secondary = testing && primary.letter === "AB" ? byLetter("AU") : available.find((q) => q !== primary);
  $("feature").replaceChildren(...Object.keys(site.points).map((k) => option(k, k)));
  $("count").textContent = available.length + " candidate views";
  cards = available.map((q) => {
    const b = document.createElement("button"),
      im = new Image(),
      title = document.createElement("span"),
      info = document.createElement("b");
    b.title = q.title;
    b.setAttribute("aria-label", q.letter + " · " + q.title);
    b.onclick = () => setPhoto(q);
    im.src = "survey/thumb/" + q.letter + ".jpg";
    im.alt = "";
    title.textContent = q.letter;
    title.append(info);
    b.append(im, title);
    return { b, q, info };
  });
  $("strip").replaceChildren(...cards.map((c) => c.b));
  $("strip").scrollLeft = 0;
  inputs = fields(site).map((name, i) => {
    const el = document.createElement("div");
    el.className = "field";
    const txt = document.createElement("span");
    txt.textContent = name + (i === 3 ? " °" : "");
    const [min, max] = bounds(site)[i];
    const make = (type) => {
      const v = document.createElement("input");
      v.type = type;
      v.setAttribute(
        "aria-label",
        (type === "checkbox" ? "Lock " : type === "range" ? "Slide " : "") + name,
      );
      if (type !== "checkbox") {
        v.min = min;
        v.max = max;
        v.step = type === "range" ? 0.01 : "any";
      }
      return v;
    };
    const range = make("range"),
      num = make("number"),
      lock = make("checkbox");
    if (fixed(site, i)) {
      lock.disabled = true;
      el.title = "Fixed by the street study";
    }
    let adjusting = false;
    range.oninput = () => {
      if (!adjusting) checkpoint();
      adjusting = true;
      draft.params[i] = +range.value;
      refresh(true);
      store();
    };
    range.onchange = () => {
      adjusting = false;
      refresh();
    };
    num.onchange = () => {
      num.blur();
      if (num.value === "") refresh();
      else change(() => (draft.params[i] = clamp(+num.value, min, max)));
    };
    lock.onchange = () => change(() => (draft.locked[i] = lock.checked));
    el.append(txt, range, num, lock);
    return { el, range, num, lock };
  });
  $("fields").replaceChildren(...inputs.map((i) => i.el));
  setPhoto(primary);
  choosePanel(testing ? "study" : site.picks ? "checks" : "parameters");
}
function screen(e) {
  const b = canvas.getBoundingClientRect();
  return [e.clientX - b.left, e.clientY - b.top];
}
function nearest([x, y]) {
  let best = 13,
    candidate = null;
  for (const {
    name,
    point: [u, v],
  } of handles) {
    const distance = Math.hypot(u - x, v - y);
    if (distance < best) {
      best = distance;
      candidate = name;
    }
  }
  return candidate;
}
function zoom(factor, center) {
  const { w, h, scan } = viewport(canvas, primary, view);
  center ??= [w / 2, h / 2];
  const [x, y] = scan(center);
  view.scale = clamp(view.scale * factor, 1, 120);
  const { unit } = viewport(canvas, primary, view);
  view.x = clamp(x + (w / 2 - center[0]) / unit, 0, primary.w);
  view.y = clamp(y + (h / 2 - center[1]) / unit, 0, primary.h);
  draw();
}
function mark(pt) {
  if (!drag.changed) {
    checkpoint();
    drag.changed = true;
  }
  const [x, y] = viewport(canvas, primary, view).scan(pt);
  (draft.obs[primary.letter] ??= {})[feature] = [clamp(x, 0, primary.w), clamp(y, 0, primary.h), true];
  if ($("auto").checked) draft.params = fit(draft, views);
  refresh(true);
}
canvas.onpointerdown = (e) => {
  if (drag || e.button !== 0) return;
  canvas.focus();
  canvas.setPointerCapture(e.pointerId);
  const pt = screen(e),
    placing = active($("place"));
  if (placing && !within(primary, viewport(canvas, primary, view).scan(pt))) return;
  const name = placing ? feature : nearest(pt);
  drag = { pt, name, pointer: e.pointerId, start: { ...view } };
  if (name) {
    feature = name;
    hover = name;
    refresh();
    if (placing) mark(pt);
  }
};
canvas.onpointermove = (e) => {
  const pt = screen(e);
  if (!drag) {
    const key = active($("place")) ? feature : nearest(pt);
    canvas.style.cursor = key ? "crosshair" : "grab";
    if (hover !== key) {
      hover = key;
      draw();
    }
    return;
  }
  if (e.pointerId !== drag.pointer) return;
  const dx = pt[0] - drag.pt[0],
    dy = pt[1] - drag.pt[1];
  if (drag.name) {
    if (drag.changed || Math.hypot(dx, dy) > 2) mark(pt);
  } else {
    const { unit } = viewport(canvas, primary, view);
    view.x = clamp(drag.start.x - dx / unit, 0, primary.w);
    view.y = clamp(drag.start.y - dy / unit, 0, primary.h);
    draw();
  }
};
canvas.onpointerup = canvas.onlostpointercapture = (e) => {
  if (!drag || e.pointerId !== drag.pointer) return;
  if (drag.changed) {
    store();
    pressed($("place"), false);
  }
  drag = null;
  hover = null;
  refresh();
};
canvas.onpointerleave = () => {
  if (!drag) {
    hover = null;
    draw();
  }
};
canvas.onwheel = (e) => {
  e.preventDefault();
  if (!drag) zoom(Math.exp(-e.deltaY * 0.002), screen(e));
};
$("plus").onclick = () => zoom(1.4);
$("minus").onclick = () => zoom(1 / 1.4);
$("frame").onclick = () => {
  view = focus(primary, false, draft.params);
  draw();
};
$("zoom").onclick = () => {
  view = focus(primary, true);
  draw();
};
$("feature").onchange = (e) => {
  feature = e.target.value;
  pressed($("lines"), true);
  refresh();
};
$("place").onclick = () => {
  pressed($("lines"), true);
  pressed($("place"), !active($("place")));
  refresh();
};
$("remove").onclick = () => change(() => delete draft.obs[primary.letter][feature], true);
$("baseline").onclick = () => {
  pressed($("baseline"), !active($("baseline")));
  pressed($("lines"), true);
  refresh();
};
$("lines").onclick = () => {
  pressed($("place"), false);
  pressed($("lines"), !active($("lines")));
  refresh();
};
$("solve").onclick = () => change(() => (draft.params = fit(draft, views)));
$("restore").onclick = () => change(() => (draft.params = initial(site)));
$("undo").onclick = () => go(undo, redo);
$("redo").onclick = () => go(redo, undo);
$("swap").onclick = () => setPhoto(secondary);
$("compare").onchange = (e) => {
  secondary = byLetter(e.target.value);
  draw();
};
$("sites").onchange = (e) => loadSite(e.target.value);
const panels = {
  checks: "validation",
  parameters: "geometry",
  matches: "measurements",
  study: "chimney",
};
function choosePanel(name) {
  for (const [tab, panel] of Object.entries(panels)) {
    pressed($(tab), tab === name);
    $(panel).hidden = tab !== name;
  }
  $("panel").scrollTop = 0;
  refresh();
}
for (const tab of Object.keys(panels)) $(tab).onclick = () => choosePanel(tab);
$("neighbors").onchange = () => {
  if ($("neighbors").checked) url.searchParams.set("street", "1");
  else url.searchParams.delete("street");
  history.replaceState(null, "", url);
  draw();
};
$("house").onchange = () => {
  pressed($("lines"), true);
  draw();
};
$("inspectStack").onclick = () => {
  feature = "Chimney cap";
  setPhoto(byLetter("AB"));
  const [x, y] = trial.obs.AB[feature];
  view = { x, y, scale: 39 };
  pressed($("lines"), true);
  pressed($("baseline"), true);
  refresh();
};

function modal(html) {
  $("content").innerHTML = html;
  $("modal").showModal();
}
$("help").onclick = () =>
  modal(`<h2>Fit a building</h2>
<p>Pick a roof corner or chimney that you can actually identify. Drag the mint model point onto it, or choose a feature and use <b>Place pick</b>. Gold rings are observations. Select the second photograph to swap views.</p>
<p>With auto-fit on, moving a pick adjusts the unlocked dimensions across all active measurements. Lock values you trust, particularly with only one angle. The solver limits the influence of large errors and favors the original model when evidence is sparse.</p>
<p>Use Measurements to exclude questionable picks. RMS is the root mean square distance in original scan pixels. Toggle Original (B) for a dashed reference outline. A smaller number can still result from a mistaken correspondence.</p>
<p>East and north follow the local street grid. Spans scale the connected walls and wings together. Eave height is measured from the model datum and roof rise from eave to ridge. Stack shift adds height to the factory chimney alone. For oblique buildings, Width and Depth follow the building axes. Views lets you reserve whole photographs as checks. Fixed cameras include locally fitted AP, AW and AX. Their close-ups helped construct the original models. Upper sash moves the Occidental’s upper windows along the front and return. Attic sash moves the pair under the flag peak.</p>
<p>Commercial Street keeps floors and lot widths fixed. Setback moves the wall inward. End skew is the right end’s additional setback relative to the left, split about the midpoint. Cornice height runs from floor to cap. Display lift moves the shop ledge and Capital lift stretches the glazing up to the column heads. Arch spring raises or lowers the bank arches. Trim recess reduces the depth of the bank’s projecting trim. The violet guides and four-building preview use the other buildings’ starting fits. Only your current building contributes editable measurements. Sash shifts move an entire window row in metres. For revised opening counts the baseline shows those same openings before adjustment.</p>
<p>Drafts are stored per building in this browser. Review to preview or apply them to your walk. Export JSON to share a fit. No edits go to Viewfinder.</p>`);
$("files").onclick = () => ($("menu").hidden = !$("menu").hidden);
document.addEventListener("click", (e) => {
  if (e.target !== $("files")) $("menu").hidden = true;
});
$("export").onclick = () => {
  const a = document.createElement("a");
  a.download = "Seattle-1878-" + id + ".json";
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(draft, null, 2) + "\n"], { type: "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
$("import").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    if (f.size > 200000) throw Error("File too large");
    const record = validateDraft(JSON.parse(await f.text()), views);
    loadSite(record.id, Object.keys(record.obs)[0], record);
    announce("Imported draft · Undo to restore the previous version");
  } catch {
    announce("Cannot import this file. Choose an exported building fit.");
  } finally {
    e.target.value = "";
  }
};
$("reset").onclick = () => {
  if (testing) {
    change(() => (draft = structuredClone(trial)));
    return;
  }
  modal(
    '<h2>Reset draft?</h2><p>Restore the original measurements, dimensions and locks for this building. The applied walk is unchanged.</p><button class="primary" id="confirm">Reset draft</button>',
  );
  $("confirm").onclick = () => {
    change(() => (draft = startingDraft()));
    $("modal").close();
  };
};
$("review").onclick = () => {
  const saved = localFit(id);
  const start = saved ?? initial(site);
  const diff = (site.front && !saved) || draft.params.some((x, i) => x !== start[i]);
  const changed = !!saved;
  const rows = measures(draft, views);
  const n = new Set(rows.filter((r) => r.use).map((r) => r.letter)).size;
  const check = (r) => r.enabled && r.check;
  const ncheck = new Set(rows.filter(check).map((r) => r.letter)).size;
  const oldChecks = rms(measures(draft, views, start), check),
    newChecks = rms(rows, check);
  modal(`<h2>${site.name}</h2>
    <p>${n} contributing views · ${rows.filter((r) => r.use).length} picks<br>${n ? "RMS on these picks &nbsp; " + fmt(rms(measures(draft, views, start))) + " → " + fmt(rms(rows)) + " px" : "Manual adjustment without photo measurements"}</p>
    ${ncheck ? `<p class="${newChecks > oldChecks ? "worse" : "better"}">${ncheck} check view${ncheck === 1 ? "" : "s"} · ${fmt(oldChecks)} → ${fmt(newChecks)} px RMS<br>${newChecks > oldChecks ? "The fit is worse on the photographs set aside." : "These photographs were left out of this fit."}</p>` : ""}
    <table><tr><th>Parameter</th><th>${site.patch && !changed ? "Base" : "Walk"}</th><th>Draft</th></tr>${fields(
      site,
    )
      .map(
        (k, i) =>
          `<tr><td>${k} ${i === 3 ? "°" : "m"}</td><td>${fmt(start[i])}</td><td>${fmt(draft.params[i])}</td></tr>`,
      )
      .join("")}</table>
    ${site.patch ? "<p>The comparison holds the revised opening count constant. Preview and Apply replace the original openings as well as adjusting the dimensions.</p>" : ""}
    <p>${n < 2 ? "Limited photographic evidence. " : ""}Preview the mesh, entrances and nearby lots for conflicts. Applying changes this browser’s walk and map. Terrain and boardwalks stay fixed. Shared data and cameras are unchanged.</p>
    <a id="preview" href="${previewLink()}" target="_blank" rel="noopener">Preview in walk →</a>
    <button class="primary" id="apply" ${diff ? "" : "disabled"}>Apply to my walk</button>
    ${changed ? '<button id="clear">Remove local fit</button>' : ""}`);
  function saveWalk(clear) {
    try {
      if (clear) localStorage.removeItem(storage + id + ".walk");
      else
        localStorage.setItem(
          storage + id + ".walk",
          JSON.stringify({ base: site.size, params: draft.params }),
        );
      $("modal").close();
      announce(
        clear ? "Original walk restored · Draft retained" : "Applied locally · Return to walk to see it",
      );
    } catch {
      $("modal").close();
      announce("Storage unavailable. Preview or export the draft instead.");
    }
  }
  $("apply").onclick = () => saveWalk(false);
  if (changed) $("clear").onclick = () => saveWalk(true);
};
window.onkeydown = (e) => {
  if ($("modal").open || drag || ["INPUT", "SELECT"].includes(e.target.tagName)) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $(e.shiftKey ? "redo" : "undo").click();
  } else if (!e.altKey && !e.ctrlKey && !e.metaKey) {
    const key = {
      b: "baseline",
      g: "lines",
      f: "frame",
      Delete: "remove",
      Backspace: "remove",
      "+": "plus",
      "-": "minus",
    }[e.key];
    if (key) {
      e.preventDefault();
      $(key).click();
    }
    if (e.key === "Escape") {
      pressed($("place"), false);
      $("menu").hidden = true;
      refresh();
    }
  }
};
$("sites").replaceChildren(...Object.entries(sites).map(([key, s]) => option(key, s.name)));
const requested = url.searchParams.get("site");
loadSite(
  Object.hasOwn(sites, requested) ? requested : "S432",
  url.searchParams.get("photo"),
  null,
  url.searchParams.get("trial") === "chimney",
);
const resize = new ResizeObserver(draw);
resize.observe(canvas);
resize.observe($("other"));
