import {
  sites,
  angle,
  storage,
  upgrade,
  valid,
  transform,
  world,
  local,
  initial,
} from "./fitGeometry.js";

export function applied(id) {
  const site = sites[id];
  try {
    const entry = JSON.parse(localStorage.getItem(storage + id + ".walk"));
    const params = upgrade(site, entry?.params);
    if (valid(site, params) && JSON.stringify(entry.base) === JSON.stringify(site.size)) return params;
  } catch {}
  return initial(site);
}
export function applySite(info, id, p) {
  const s = sites[id];
  if (!valid(s, p)) throw Error("Invalid fit");
  const move = transform(s, p),
    mapping = (pt) => world(move(local(pt)));
  const [du, dv] = [p[4] / s.size[0], p[5] / s.size[1]];
  // Main axes and perpendicular steps use different width directions.
  function box([x, y, w, h, r]) {
    const swapped = Math.abs(Math.sin(r - angle)) > 0.5;
    return [
      ...mapping([x, y, s.center[2]]).slice(0, 2),
      w * (swapped ? dv : du),
      h * (swapped ? du : dv),
      r + (p[3] * Math.PI) / 180,
    ];
  }
  const site = info.inventory.find((x) => x.id === id);
  site.parts = site.parts.map(box);
  for (const i of s.boxes) info.place.boxes[i] = box(info.place.boxes[i]);
  return (group) => {
    for (const mesh of group.children) {
      const range = s.tiles[mesh.name];
      if (!range) continue;
      const pos = mesh.geometry.attributes.position;
      if (range[1] > pos.count) throw Error("Incompatible fit mesh");
      for (let i = range[0]; i < range[1]; i++) {
        const [x, y, z] = mapping([pos.getX(i), -pos.getZ(i), pos.getY(i)]);
        pos.setXYZ(i, x, z, -y);
      }
      (mesh.userData.fitted ??= []).push(range);
      pos.needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
    }
  };
}
export function prepareFits(info, params) {
  const active = [];
  info.fitParams = {};
  for (const [id, site] of Object.entries(sites)) {
    const preview = params.get("fit") === id;
    const override = preview ? upgrade(site, params.get("shape")?.split(",").map(Number)) : null;
    const p = preview && valid(site, override) ? override : applied(id);
    if (p.some((v, i) => v !== initial(site)[i]) || preview) {
      info.fitParams[id] = p;
      active.push(applySite(info, id, p));
      const a = document.createElement("a");
      a.href = "fit.html?site=" + id;
      a.textContent = (preview ? "Preview" : "Local fit") + " · " + site.name + " →";
      a.dataset.site = id;
      document.getElementById("activeFits").append(a);
    }
  }
  if (active.length) info.fitGeometry = (g) => active.forEach((fn) => fn(g));
}

// Only raycast on a deliberate tap. Mesh ranges disambiguate neighboring
// buildings that share a single draw call, including the streamed trim.
export function pickedSite(hit) {
  if (!hit?.face) return null;
  for (const [id, s] of Object.entries(sites)) {
    const range = s.tiles[hit.object.name];
    if (range && hit.face.a >= range[0] && hit.face.a < range[1]) return id;
  }
  return null;
}
