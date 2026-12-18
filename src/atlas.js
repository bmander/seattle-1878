import {pointTrips,onPoint} from "./peninsula.js";
import {register} from "./register.js";
import L from "leaflet";
import { fromScene } from "./coords.js";
import controls from "../public/survey/controls.json" with { type: "json" };
import streets from "../public/survey/streets.json";
import { boardwalkPath, wharfPath, denny, cherry, path, point, stops } from "./itinerary.js";
const $ = (id) => document.getElementById(id);
const ll = ([x, y]) => {
  let { lat, lng } = fromScene({ x, y: 0, z: -y });
  return [lat, lng];
};
const origin = L.CRS.EPSG3857.pointToLatLng(L.point(10496 * 256, 22886 * 256), 16);
const end = L.CRS.EPSG3857.pointToLatLng(L.point(10499 * 256, 22890 * 256), 16);
const bounds = L.latLngBounds(origin, end);
const trace = path.map(ll);
const source = "https://storage.googleapis.com/seatimemap/";
const credits =
  'Historical maps via <a href="https://bmander.com/seamap" target="_blank" rel="noopener">bmander.com/seamap</a>';
let atlas,
  watch,
  fit,
  feature,
  detail,
  corridor,
  base,
  year = "1884";
function layers() {
  if (base) base.remove();
  if (detail) detail.remove();
  if (corridor) corridor.remove();
  year = $("edition").value;
  // The overview is the original high-DPI XYZ imagery, shipped with the walk.
  const options = { bounds, noWrap: true, keepBuffer: 0 };
  base = L.tileLayer("survey/" + year + "/16/{x}/{y}.png", {
    ...options,
    attribution: credits,
    minNativeZoom: 16,
    maxNativeZoom: 16,
  }).addTo(atlas);
  const corner = (x, y) => L.CRS.EPSG3857.pointToLatLng(L.point(x * 256, y * 256), 17);
  corridor = L.tileLayer("survey/" + year + "/17/{x}/{y}.png", {
    ...options,
    bounds: L.latLngBounds(corner(20993.001, 45772.001), corner(20996.999, 45778.999)),
    minZoom: 17,
    maxNativeZoom: 17,
    maxZoom: 19,
  }).addTo(atlas);
  detail = L.tileLayer(source + year + "/{z}/{x}/{y}.png", {
    ...options,
    minZoom: 18,
    maxZoom: 19,
  }).addTo(atlas);
  detail.on("tileerror", () => {
    if (atlas.getZoom() >= 17.5) $("resolution").hidden = false;
  });
  $("resolution").hidden = true;
}
function icon(a, cls, title, where, action) {
  return L.marker(where, {
    title,
    alt: title,
    icon: L.divIcon({ className: "locator " + cls, html: a, iconSize: [23, 23] }),
  }).on("click", action);
}
export function showMap(pose, city, jump, photo, visit) {
  $("atlas").showModal();
  if (!atlas) {
    atlas = L.map("plan", {
      zoomSnap: 0.125,
      zoomDelta: 0.75,
      minZoom: 14.5,
      maxZoom: 19,
      attributionControl: false,
      maxBounds: bounds.pad(0.12),
    });
    L.control.attribution({ prefix: false }).addTo(atlas);
    L.control.scale({ imperial: false, maxWidth: 90 }).addTo(atlas);
    const fits = L.latLngBounds([
      ...trace,
      ...cherry.map(ll),
      ...denny.map(ll),
      ll([0, 0]),
      ...wharfPath(city).map(ll),
      ...controls.photos.map((q) => [q.lat, q.lng]),
    ]);
    fit = () =>
      atlas.fitBounds(fits, {
        paddingTopLeft: [42, 32],
        paddingBottomRight: [42, 64],
        animate: false,
      });
    fit();
    if (pose.y > 120 || pose.y < -778) $("edition").value = "1888";
    layers();
    $("edition").onchange = layers;
    $("refit").onclick = fit;
    atlas.on("zoomend", () => {
      if (atlas.getZoom() < 17.5) $("resolution").hidden = true;
    });
    const lines = L.layerGroup();
    for (const road of streets.roads)
      for (const boundary of road.edges)
        L.polyline(boundary.map(ll), {
          color: "#007867",
          weight: 2,
          opacity: 0.75,
          interactive: false,
        }).addTo(lines);
    const blocks = L.layerGroup();
    for(const [u,v,a,b,len,r] of city.place.peninsula.paths){
      const corners=[[0,-r],[len,-r],[len,r],[0,r]].map(([s,h])=>ll(onPoint(city.place,[u+a*s-b*h,v+b*s+a*h])));
      L.polygon(corners,{color:"#176484",weight:.45,fillOpacity:.14,interactive:false}).addTo(blocks);
    }
    for(const [l,r,s,n] of [...city.place.gasworks.decks,city.place.creek.main]){
      const corners=[[l,s],[r,s],[r,n],[l,n]].map(p=>ll(onPoint(city.place,p)));
      L.polygon(corners,{color:"#176484",weight:.6,fillOpacity:.2,interactive:false}).addTo(blocks);
    }
    for(const lane of city.place.creek.lanes)
      L.polyline(lane.map(p=>ll(onPoint(city.place,p))),{color:"#007867",dashArray:"5 4",weight:2})
        .addTo(lines).bindTooltip("Estimated cartway");
    const pier = city.waterfront,
      ca = Math.cos(pier.angle),
      sa = Math.sin(pier.angle);
    for (const poly of pier.decks)
      L.polygon(
        poly.map(([u, v]) =>
          ll([pier.origin[0] + u * ca - v * sa, pier.origin[1] + u * sa + v * ca]),
        ),
        { color: "#176484", weight: 0.5, fillOpacity: 0.17, interactive: false },
      ).addTo(blocks);
    feature = L.layerGroup().addTo(atlas);
    L.polyline(trace, { color: "#fff6db", weight: 7, interactive: false }).addTo(feature);
    L.polyline(trace, { color: "#a6341f", weight: 3.5, interactive: true })
      .on("click", (e) => {
        let best = Infinity,
          target = 0;
        for (let t = 0; t <= path.at(-1)[2]; t++) {
          const d = atlas.distance(e.latlng, ll(point(t)));
          if (d < best) {
            best = d;
            target = t;
          }
        }
        $("atlas").close();
        jump(target);
      })
      .addTo(feature);
    stops.forEach(([d, name], i) =>
      icon(i + 1, "stop", name, ll(point(d)), () => {
        $("atlas").close();
        jump(d);
      }).addTo(feature),
    );
    for (const [route, key, color, label] of [
      [cherry, "cherry", "#00705f", "Cherry Street · walk uphill"],
      [denny, "denny", "#72398e", "Denny Hill · walk south"],
      [wharfPath(city), "wharf", "#226f98", "Yesler’s Mill to the wharf end"],
      [boardwalkPath(city), "boards", "#a45c08", "Pike to Union · boardwalk"],
    ]) {
      const uphill = route.map(ll);
      L.polyline(uphill, { color: "#fff6db", weight: 7, interactive: false }).addTo(feature);
      L.polyline(uphill, { color, weight: 4 })
        .bindTooltip(label)
        .on("click", (e) => {
          let best = Infinity,
            target = 0;
          for (let m = 0; m <= route.at(-1)[2]; m++) {
            const d = atlas.distance(e.latlng, ll(point(m, route)));
            if (d < best) {
              best = d;
              target = m;
            }
          }
          $("atlas").close();
          visit(key, target);
        })
        .addTo(feature);
    }
    for (const [key,name] of [["goodhelp","Our Lady of Good Help"],["rockery","Parish garden and creek"],["gascove","Gas Cove · creek mouth"],["gasworks","Seattle Gas Light works"],["uppermain","Upper Main Street"],["southschool","South School"],["coveyard","Gas Cove shore"],["millhill","White gable on Mill"],["mainroofs","Main Street roofs"],["stable","Probable Plummer stable"],["soap","Probable soap factory"],["oldhouse","Old dwelling"],["plummer","Plummer home"],["plummerwalk","Occidental grove"],["lava","Lava Beds"],["coal","Coal trestle"],["depot","Depot"],["works","Sash and door works"],["peninsula","Jackson landing"],["beach","Beach"],["veranda","Felker House"]]){
      const [end,,via]=pointTrips[key];
      const path=[[0,0],...via,end].map(p=>ll(onPoint(city.place,p)));
      const open=()=>{$("atlas").close();visit(key)};
      L.polyline(path,{weight:3,color:"#a64229",opacity:.84}).addTo(feature).bindTooltip(name).on("click",open);
      L.circleMarker(path.at(-1),{radius:6,weight:2,color:"white",fillColor:"#a64229",fillOpacity:1}).addTo(feature).bindTooltip(name).on("click",open);
    }
    const cameras = [];
    for (const [i, q] of controls.photos.entries()) {
      const loc = [q.lat, q.lng],
        f = q.axes[2],
        a = Math.atan2(f[1], f[0]),
        b = (q.fov * Math.PI) / 360;
      const at = (t) => ll([q.cam[0] + 74 * Math.cos(t), q.cam[1] + 74 * Math.sin(t)]);
      L.polygon([loc, at(a - b), at(a + b)], {
        color: "#005d96",
        weight: 1,
        fillOpacity: 0.22,
        interactive: false,
      }).addTo(feature);
      const [dx, dy] = [
        [-27, 0],
        [-52, 8],
        [34, 4],
        [-34, 27],
        [37, -19],
        [-15, -23],
        [-46, -22],
        [22, 32],
        [60, 0],
        [-51, 5],
        [-53, -23],
        [39, 22],
        [-40, 14],
        [-22, 34],
        [23, 35],
        [43, 17],
        [-68, -8],
        [-72, 28],
        [-32, 24],
        [24, -26],
        [24, -23],
        [32, 10],
        [-33, 10],
        [-8, -29],
        [39, 12],
        [-30, -21],
        [-27, 27],
        [57, -18],
        [-27, 18],
        [35, -34],
        [-36, -32], [35, 42], [24, 46], [-22, 38],
      ][i] ?? [0, -40];
      const makeIcon = (dx, dy) =>
        L.divIcon({
          className: "locator camera",
          iconSize: [23, 23],
          iconAnchor: [11.5 - dx, 11.5 - dy],
          html:
            '<span style="width:' +
            Math.hypot(dx, dy) +
            "px;transform:rotate(" +
            Math.atan2(-dy, -dx) +
            'rad)"></span><b>' +
            q.letter +
            "</b>",
        });
      const marker = L.marker(loc, {
        icon: makeIcon(dx, dy),
        title: q.title,
        alt: q.title,
        zIndexOffset: 200,
      })
        .on("click", () => photo(i))
        .addTo(feature);
      cameras.push({ marker, loc, dx, dy, makeIcon });
    }
    // Keep each station fixed and move only its label when the map scale changes.
    function separateLabels() {
      const occupied = stops.map(([d]) => atlas.latLngToLayerPoint(ll(point(d))));
      for (const { marker, loc, dx, dy, makeIcon } of cameras) {
        const root = atlas.latLngToLayerPoint(loc);
        const candidates = [[dx, dy]];
        for (const radius of [30, 46, 62, 78, 94]) {
          for (let i = 0; i < 24; i++) {
            const a = (i * Math.PI) / 12;
            candidates.push([Math.round(radius * Math.cos(a)), Math.round(radius * Math.sin(a))]);
          }
        }
        candidates.sort(
          ([x, y], [a, b]) => Math.hypot(x - dx, y - dy) - Math.hypot(a - dx, b - dy),
        );
        const [x, y] =
          candidates.find(([a, b]) =>
            occupied.every(
              (p) => Math.abs(root.x + a - p.x) >= 26 || Math.abs(root.y + b - p.y) >= 26,
            ),
          ) || candidates[0];
        occupied.push(root.add([x, y]));
        marker.setIcon(makeIcon(x, y));
      }
    }
    atlas.on("zoomend", separateLabels);
    separateLabels();
    watch = L.circleMarker(ll([pose.x, pose.y]), {
      interactive: false,
      radius: 7,
      color: "#fff",
      weight: 2,
      fillColor: "#129685",
      fillOpacity: 1,
    }).addTo(feature);
    for (const [id, group] of [
      ["routeOn", feature],
      ["streetsOn", lines],
      ["lotsOn", blocks],
    ]) {
      $(id).onchange = () => ($(id).checked ? group.addTo(atlas) : group.remove());
    }
    const refitSites = register(atlas,city.inventory,blocks,ll,photo,fit,visit,city.place.millPhases);
    new ResizeObserver(() => {
      if ($("atlas").open) {
        atlas.invalidateSize();
        refitSites();
      }
    }).observe($("plan"));
  }
  atlas.invalidateSize();
  watch.setLatLng(ll([pose.x, pose.y]));
  if ($("ledger").hidden && !atlas.getBounds().contains(watch.getLatLng())) fit();
}
// North-up local map. Keep the same Web Mercator imagery under the streaming view.
const cache = new Map();
export function mapBase(g, pose, refresh) {
  const zoom = 16,
    sz = 512;
  const px = (p) => L.CRS.EPSG3857.latLngToPoint(L.latLng(ll(p)), zoom).multiplyBy(2);
  let center = px([pose.x, pose.y]),
    a = px([pose.x + 1, pose.y]),
    b = px([pose.x, pose.y + 1]);
  let w = g.canvas.width,
    h = g.canvas.height;
  g.translate(w / 2, h / 2);
  for (let x = 10496; x < 10499; x++)
    for (let y = 22886; y < 22890; y++) {
      const u = x * sz - center.x,
        v = y * sz - center.y;
      if (u > w / 2 || u + sz < -w / 2 || v > h / 2 || v + sz < -h / 2) continue;
      const url = "survey/" + year + "/16/" + x + "/" + y + ".png";
      let tile = cache.get(url);
      if (!tile) {
        tile = new Image();
        cache.set(url, tile);
        tile.onload = refresh;
        tile.src = url;
      }
      if (tile.naturalWidth) g.drawImage(tile, u, v, sz, sz);
    }
  g.fillStyle = "#081d2c73";
  g.fillRect(-w / 2, -h / 2, w, h);
  g.transform(a.x - center.x, a.y - center.y, center.x - b.x, center.y - b.y, 0, 0);
  g.translate(-pose.x, pose.y);
}
