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

import { gunzipSync } from "fflate";
import { decode } from "../scene.js";
import { numberOf } from "../halves.js";
import patches from "../../public/survey/storefronts.json" with { type: "json" };

const siteEntry = { S260: "arthur", S072: "dennyhome", S000: "school", S001: "church", S002: "plymouth", S005: "house5", S441: "madison" };

function addOpenings(id, s, p, move, mesh, group) {
  const patch = s.addition;
  const bytes = gunzipSync(Uint8Array.from(atob(patches[id]), (c) => c.charCodeAt(0)));
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10))));
  decode(bytes, meta, group, mesh.material);
  const detail = group.children.at(-1);
  const pos = detail.geometry.attributes.position;
  const band = new Int8Array(pos.count);
  for (const [a, b, index] of patch.bands) {
    if (a < 0 || a >= b || b > pos.count) throw Error("Invalid frontage band");
    band.fill(index, a, b);
  }
  for (let i = 0; i < pos.count; i++) {
    const pt = local([pos.getX(i), -pos.getZ(i), pos.getY(i)]);
    const [x, y, z] = world(move(pt, band[i] || undefined));
    pos.setXYZ(i, x, z, -y);
  }
  detail.userData.fitted = [[0, pos.count]];
  detail.userData.fitSite = id;
  detail.geometry.computeBoundingSphere();
}

export function localFit(id) {
  const site = sites[id];
  try {
    const entry = JSON.parse(localStorage.getItem(storage + id + ".walk"));
    const params = upgrade(site, entry?.params);
    if (valid(site, params) && JSON.stringify(entry.base) === JSON.stringify(site.size)) return params;
  } catch {}
  return null;
}
export function applySite(info, id, p) {
  const s = sites[id];
  if (!valid(s, p)) throw Error("Invalid fit");
  const move = transform(s, p),
    mapping = (pt) => world(move(local(pt)));
  const [du, dv] = [p[4] / s.size[0], p[5] / s.size[1]];
  // Main axes and perpendicular steps use different width directions.
  function box([x, y, w, h, r]) {
    const swapped = Math.abs(Math.sin(r - angle - (s.spin || 0))) > 0.5;
    const result = [
      ...mapping([x, y, s.center[2]]).slice(0, 2),
      w * (swapped ? dv : du),
      h * (swapped ? du : dv),
      r + (p[3] * Math.PI) / 180,
    ];
    return result;
  }
  const site = info.inventory.find((x) => x.id === id);
  site.parts = site.parts.map((part, i) => (s.fixedParts?.includes(i) ? part : box(part)));
  const turn = (p[3] * Math.PI) / 180;
  if (info.marion?.[id]) {
    const entry = info.marion[id];
    const [first,end] = s.obstacles;
    entry.replace = s.obstacles;
    entry.lots = [...site.parts];
    for(const [a,b,c,d] of info.obstacles.slice(first+site.parts.length,end))
      entry.lots.push(box([(a+c)/2,(b+d)/2,c-a,d-b,0]));
    entry.origin = mapping([...entry.origin,s.center[2]]).slice(0,2);
    entry.axis = [Math.cos(turn),Math.sin(turn)];
    entry.treads = entry.treads.map(([a,b,v,z,w]) =>
      [a*du,b*du,v*dv,move([s.center[0],s.center[1],z])[2],w*dv]);
  }
  if (info.stewart?.[id]) {
    const entry = info.stewart[id];
    entry.origin = mapping([...entry.origin, s.center[2]]).slice(0,2);
    const bearing = angle + s.spin + turn;
    entry.axis = [Math.cos(bearing), Math.sin(bearing)];
    entry.width *= dv;
    entry.treads = entry.treads.map(([lo,hi,y,z,...width]) => [lo*du,hi*du,y*dv,z+p[2],...width.map(w => w*dv)]);
  }
  if (id === "S064" || id === "S063") {
    const key = id === "S064" ? "baxter" : "brotherhood";
    // The pier and its flight stay fixed to the seawall. Move the gallery
    // posts with the shell, retaining the original obstacle array indices.
    const [first,end] = s.obstacles;
    info[key] = {origin:site.parts[0].slice(0,2),axis:[1,0],treads:[],
      replace:s.obstacles,lots:[...site.parts]};
    for (const [a,b,c,d] of info.obstacles.slice(first+1,end))
      info[key].lots.push(box([(a+c)/2,(b+d)/2,c-a,d-b,0]));
  }
  if (siteEntry[id]) {
    // Replace the original collision cells with oriented footprints.
    // Keep array indices intact for the Mill phases.
    const entry = info[siteEntry[id]];
    entry.replace = s.obstacles;
    entry.lots = [...site.parts];
    if (id === "S005" || id === "S441" || id === "S072" || id === "S260") {
      // Additional obstacles follow the fitted walls. These represent
      // the separate north shed posts at S005 and the three bays at S441,
      // and the stairs and railings at the Denny houses.
      const [first, end] = s.obstacles;
      for (const [a,b,c,d] of info.obstacles.slice(first + site.parts.length, end))
        entry.lots.push(box([(a+c)/2, (b+d)/2, c-a, d-b, 0]));
    }
    if (id === "S001") {
      const [a, b, c, d] = info.obstacles[s.obstacles[0] + 1];
      entry.lots.push(box([(a + c) / 2, (b + d) / 2, c - a, d - b, 0]));
    }
    entry.origin = mapping([...entry.origin, s.center[2]]).slice(0, 2);
    // North-facing stair axes at Plymouth and House 5.
    const cross = id === "S002" || id === "S005" || id === "S441";
    const axis = angle + s.spin + turn + (cross ? Math.PI / 2 : 0);
    const [along, across] = cross ? [dv, du] : [du, dv];
    entry.axis = [Math.cos(axis), Math.sin(axis)];
    entry.width = (entry.width ?? 0.945) * across;
    if (entry.bank) {
      const [lo,hi,south,north,bottom,top]=entry.bank;
      entry.bank=[lo*along,hi*along,south*across,north*across,bottom+p[2],top+p[2]];
    }
    entry.treads = entry.treads.map(([lo, hi, y, z, ...width]) =>
      [lo * along, hi * along, y * across, id === "S072" ? move([s.center[0],s.center[1],z])[2] : z + p[2], ...width.map(w => w * across)]);
  }
  if (id === "S406") {
    // Gallery and entry treads have their own walkable surfaces. Map a
    // query back into the original deck rectangles before testing them.
    const [x, y] = s.center,
      c = Math.cos(turn),
      a = Math.sin(turn);
    info.place.peninsula.deckFit = (u, v) => {
      const i = u - x - p[0],
        j = v - y - p[1];
      return [x + (c * i + a * j) / du, y + (c * j - a * i) / dv, p[2]];
    };
  }
  for (const i of s.boxes) info.place.boxes[i] = box(info.place.boxes[i]);
  return (group) => {
    for (const mesh of group.children) {
      if (id === "S064" && mesh.userData.sign === "S. BAXTER & CO.") {
        const [x,y,z] = mapping([mesh.position.x,-mesh.position.z,mesh.position.y]);
        mesh.position.set(x,z,-y);
        mesh.rotation.y += turn;
        mesh.scale.set(du,p[6]/s.size[2],1);
      }
      if (id === "S141" && mesh.userData.sign === "OCCIDENTAL") {
        const [x, y, z] = mapping([mesh.position.x, -mesh.position.z, mesh.position.y]);
        mesh.position.set(x, z, -y);
        mesh.rotation.y += turn;
        mesh.scale.set(du, p[6] / s.size[2], 1);
      }
      if (s.sign && mesh.userData.sign === s.sign) {
        const [x, y, z] = mapping([mesh.position.x, -mesh.position.z, mesh.position.y]);
        mesh.position.set(x, z, -y);
        mesh.scale.set(1, p[6] / s.size[2], 1);
      }
      const range = s.tiles[mesh.name];
      if (!range) continue;
      const pos = mesh.geometry.attributes.position;
      if (range[1] > pos.count) throw Error("Incompatible fit mesh");
      for (let i = range[0]; i < range[1]; i++) {
        const [x, y, z] = mapping([pos.getX(i), -pos.getZ(i), pos.getY(i)]);
        pos.setXYZ(i, x, z, -y);
      }
      if (s.addition?.tile === mesh.name) {
        addOpenings(id, s, p, move, mesh, group);
      }
      if (mesh.name === "base" && s.windows) {
        for (const [first, end, band] of s.windows) {
          if (first < range[0] || end > range[1]) throw Error("Incompatible window range");
          for (let i = first; i < end; i++) pos.setY(i, pos.getY(i) + p[band]);
        }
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
    const single = params.get("fit") === id;
    const override = single ? upgrade(site, params.get("shape")?.split(",").map(Number)) : null;
    const candidate = valid(site, override) ? override : localFit(id);
    // Applying the corrected bay layout alone is meaningful even at
    // baseline dimensions. An absent local fit keeps the baked facade.
    if (candidate || single) {
      const p = candidate ?? initial(site);
      info.fitParams[id] = p;
      active.push(applySite(info, id, p));
      const a = document.createElement("a");
      a.href = "fit.html?site=" + id;
      a.textContent = (single ? "Preview" : "Local fit") + " · " + site.name + " →";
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
  if (hit.object.userData.fitSite) return hit.object.userData.fitSite;
  const corner = numberOf(hit.object, hit.face.a);
  for (const [id, s] of Object.entries(sites)) {
    const range = s.tiles[hit.object.name];
    if (range && corner >= range[0] && corner < range[1]) return id;
  }
  return null;
}
