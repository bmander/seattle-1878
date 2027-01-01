import { GABLES, millPhase, millHeight, prepareMill } from "./mill.js";
import * as T from "three";
import { light, lightGLSL } from "./daylight.js";
import { bytes } from "./bytes.js";
import { readMeshes } from "./meshes.js";
import { decode } from "./scene.js";
import { split } from "./chunks.js";
import { ACROSS, onMesh } from "./outland.js";
import { bin } from "./maths.js";
import { tileFile } from "./files.js";
import { REBUILT } from "./years.js";
import { joined, numbered } from "./halves.js";
import { spare, whole } from "./spare.js";
import { lives, runs } from "./lives.js";
import { when } from "./time.js";
export { bytes };
function signs(meta, g) {
  for (const [n, [title, x, y, z, o, w, h, rot = 0]] of meta.signs.entries()) {
    const owner = meta.signOwners?.[n] ?? 0;
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 128;
    const ctx = c.getContext("2d");
    const painted = [
      "SADDLERY & HARNESS", "S. BAXTER & CO.", "PIONEER DRUG STORE",
      "SPRING-BEDS.",
      "SASH & DOOR FACTORY.", "SEATTLE BAKERY & GROCERY",
      "S T O V E S", "WADDELL & MILES", "CITY           MARKET",
      "ELEPHANT STORE", "GROCERIES", "HARDWARE", "BOOTS & SHOES", "BATHS",
      "BRUNSWICK HOTEL",
      "WISCONSIN HOUSE", "WAGON & BLACKSMITH SHOP",
      "SAN FRANCISCO STORE",
      "REAL ESTATE",
      "OCCIDENTAL GROCERY",
      "CLOTHING", "MINER’S SUPPLIES", "BEER HALL",
      "DEXTER HORTON & CO.",
    ].includes(title);
    ctx.fillStyle = painted ? "#e5dabc" : "#382c28";
    ctx.fillRect(0, 0, 1024, 128);
    ctx.strokeStyle = "#ae9274";
    ctx.lineWidth = 4;
    ctx.strokeRect(7, 7, 1010, 114);
    ctx.fillStyle = painted ? "#39261a" : "#e5cda5";
    ctx.textAlign = "center";
    ctx.font = "bold 94px Georgia,serif";
    if (title === "J. S. MAGGS · DENTIST") {
      ctx.save();
      ctx.scale(1,.5);
      ctx.fillText("J. S. MAGGS",512,104,924);
      ctx.fillText("D E N T I S T",512,222,920);
      ctx.restore();
    } else if (title === "OCCIDENTAL GROCERY") {
      // Two lines on the board of the balcony in I.
      ctx.save();
      ctx.scale(1,.5);
      ctx.fillText("OCCIDENTAL",512,112,900);
      ctx.fillText("GROCERY.",512,226,700);
      ctx.restore();
    } else if (title === "SASH & DOOR FACTORY.") {
      // AT shows a bare board that tall narrow block letters with small serifs nearly fill.
      // They are drawn here, stroke by stroke, because no common typeface has them.
      ctx.fillStyle = "#e5dabc";
      ctx.fillRect(0, 0, 1024, 128);
      ctx.strokeStyle = "#39261a";
      ctx.lineJoin = "miter";
      const foot = (x, y) => `M${x - 1.6} ${y}H${x + 1.6}`;
      const letters = {
        S: "M8 5V3.6L6.4 1H3.6L2 3.6V5.4L3.4 7.2 6.6 8.8 8 10.6V12.4L6.4 15H3.6L2 12.4V11",
        A: `M2 15 4.6 1H5.4L8 15M3 10.4H7${foot(2, 15)}${foot(8, 15)}`,
        H: `M2 1V15M8 1V15M2 8H8${foot(2, 1)}${foot(8, 1)}${foot(2, 15)}${foot(8, 15)}`,
        "&": "M8.6 8.4 6.6 14 5 15H3.4L2 12.6V10.6L6.4 6V3L5.4 1H4L3 3V5L8.6 15",
        D: "M1 1H6L8 4V12L6 15H1M2.4 1V15",
        O: "M2 4 4 1H6L8 4V12L6 15H4L2 12Z",
        R: `M1 1H6L8 3.4V5.8L6 8H2.4M2.4 1V15M5.4 8 8 15${foot(2.4, 15)}${foot(8, 15)}`,
        F: `M1 1H8.4V4M2.4 1V15M2.4 8H6.4M6.4 6.4V9.6${foot(2.4, 15)}`,
        C: "M8 5V4L6 1H4L2 4V12L4 15H6L8 12V11",
        T: `M1.4 4V1H8.6V4M5 1V15${foot(5, 15)}`,
        Y: `M2 1 5 8.4 8 1M5 8.4V15${foot(2, 1)}${foot(8, 1)}${foot(5, 15)}`,
        ".": "M1.4 14.2H3",
      };
      let x = 10;
      for (const letter of title) {
        const wide = letter === " " ? 13 : letter === "." ? 24 : 57.5;
        if (letters[letter]) {
          // The strokes are laid by hand, for the town is also built where there is no Path2D.
          const across = wide / (letter === "." ? 4 : 10);
          let u = 0, v = 0;
          ctx.lineWidth = letter === "." ? 18 : 15;
          ctx.beginPath();
          for (const [, step, all] of letters[letter].matchAll(/([MLHVZ])([^MLHVZ]*)/g)) {
            const n = (all.match(/-?[\d.]+/g) ?? []).map(Number);
            if (step === "Z") ctx.closePath();
            for (let i = 0; i < n.length; i += step === "H" || step === "V" ? 1 : 2) {
              if (step === "H") u = n[i];
              else if (step === "V") v = n[i];
              else [u, v] = [n[i], n[i + 1]];
              ctx[step === "M" && !i ? "moveTo" : "lineTo"](x + across * u, 9 + 6.9 * v);
            }
          }
          ctx.stroke();
        }
        x += wide;
      }
    } else ctx.fillText(title, 512, 97, 958);
    const tex = new T.CanvasTexture(c);
    tex.anisotropy = 4;
    const gallery = title === "OCCIDENTAL" || title === "SADDLERY & HARNESS" || title === "J. S. MAGGS · DENTIST";
    const mat = new T.ShaderMaterial({
      // Retain the light and dark boards against each other in K. At
      // this distance the lettering itself is below scan resolution.
      uniforms: { ...light, haze: { value: gallery ? .65 : 1 }, hiddenShop: { value: false }, sign: { value: tex } },
      vertexShader:
        "varying vec2 st; varying float d; varying vec3 at,face; void main(){at=(modelMatrix*vec4(position,1.)).xyz;face=mat3(modelMatrix)*normal;st=uv;vec4 p=modelViewMatrix*vec4(position,1.); d=-p.z;gl_Position=projectionMatrix*p;}",
      fragmentShader:
        lightGLSL + "uniform float haze;uniform bool hiddenShop;uniform sampler2D sign;varying vec2 st;varying float d;varying vec3 at,face; void main(){if(hiddenShop)discard;vec3 col=mix(texture2D(sign,st).rgb*vec3(.46,.49,.56),vec3(.39,.42,.46),haze*smoothstep(24.,180.,d));if(other>0.)col=hourScreen(col,face,sunlitAt(at,face));gl_FragColor=vec4(col,1.);}",
    });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, z, -y);
    const laterMill = ["FURNITURE","WISCONSIN HOUSE","J. S. MAGGS · DENTIST","SADDLERY & HARNESS"].includes(title);
    const grocery = title === "OCCIDENTAL GROCERY";
    m.userData.sign=title;
    m.userData.owner=owner;
    m.userData.laterMill = laterMill;
    m.userData.smithy = title==="WAGON & BLACKSMITH SHOP";
    m.onBeforeRender = (_renderer, _scene, camera) => {
      const cuts = g.children[0].material.uniforms;
      mat.uniforms.hiddenShop.value =
        !lives.alive(owner) ||
        (grocery && cuts.grocery.value) ||
        (cuts.streetCut.value > 0 && camera.position.distanceTo(m.position) < cuts.streetCut.value);
    };
    m.rotation.y = ({ E: 1, W: -1, S: 0, N: 2 }[o] * Math.PI) / 2 + rot;
    g.add(m);
  }
}
function* meshesOf(b, mat) {
  const file = b.parts ? b : readMeshes(b), m = file.meta, g = new T.Group();
  yield;
  decode(file, m, g, mat);
  return [m, g];
}
export function unpack(b, mat) {
  const [m, g] = whole(meshesOf(b, mat));
  signs(m, g);
  return g;
}
// The town of the base, ready to be drawn: whole, or without what is gone by REBUILT. set() lets
// it follow the date and the phase of the mill.
export function* townOf(late, gone, info, mat) {
  // The date moves corners about. Who has read the file already may need it once more, for the
  // whole town, and joined() makes new ones.
  const [head, group] = yield* meshesOf(gone || !late.parts ? late : structuredClone(late), mat);
  if (gone) {
    yield;
    const [rest, others] = yield* meshesOf(gone, mat);
    for (const [i, mesh] of [...group.children].entries()) {
      yield;
      group.remove(mesh);
      group.add(joined(mesh, others.children[i], rest.parts[i]));
    }
    signs(rest, group);
  } else group.children.forEach((mesh, i) => numbered(mesh, head.parts[i]));
  signs(head, group);
  yield;
  // Fits go by the corners of the whole mesh, and so does the church, which burnt.
  if (gone) info.fitGeometry?.(group);
  const mill = prepareMill(group, info.place), from = info.inventory.find((s) => s.id === "S218").life.then[0].from;
  yield;
  const church = gone ? prepareMethodist(group.getObjectByName("base").geometry, { ...info.methodist, from }) : () => {};
  return { group, whole: !!gone, mesh: (name) => group.getObjectByName(name), set: (year, phase) => (church(year), mill(phase)) };
}
// Frees what a group of unpacked meshes holds on the graphics card.
function free(group, material) {
  for (const m of group.children) {
    m.geometry.dispose();
    if (m.material !== material) {
      m.material.uniforms.sign.value.dispose();
      m.material.dispose();
    }
  }
}
// Resolve spans after prepareMill has partitioned its own index ranges.
// Collapse the inactive triangles so both depth and picking see one tower.
export function prepareMethodist(geometry, schedule) {
  const index = geometry.index;
  function span([first, count]) {
    const start = index.array.indexOf(first);
    if (start < 0 || start%3 || start+count>index.count) throw Error("Invalid church indices");
    const saved = index.array.slice(start,start+count);
    return visible => {
      if (visible) index.array.set(saved,start);
      else index.array.fill(first,start,start+count);
      index.addUpdateRange(start,count);
    };
  }
  const spire=span(schedule.spire), pinnacles=span(schedule.pinnacles);
  let previous;
  return year => {
    const early = year < schedule.from;
    if (early===previous) return;
    spire(!early);
    pinnacles(early);
    index.needsUpdate=true;
    previous=early;
  };
}

// A tile of the town with its middle and its level, and how far it is from the eye and from a
// spot ahead of it.
const tileOf = (id, [from, until] = []) => {
  const [i, j, l] = id.split("_").map(Number);
  return { id, x: i * 64 + 32, y: j * 64 + 32, l, from: from ?? -Infinity, until: until ?? Infinity };
};
const apart = (t, { x, y, yaw }) => [Math.hypot(x - t.x, y - t.y), Math.hypot(x - t.x + Math.cos(yaw) * 48, y - t.y + Math.sin(yaw) * 48)];
const within = ([d, ahead], r) => d < r || ahead < r - 12;
const WALKING = (l) => l === 1 ? 161 : 85; // metres
const streamed = (info) => info.tiles.filter((id) => !id.endsWith("_3")).map((id) => tileOf(id, info.tileYears?.[id]));
// The tiles that someone on foot there waits for, each with the years between which it holds anything.
export const tilesFrom = (info, pose) => streamed(info).filter((t) => within(apart(t, pose), WALKING(t.l)));

export function stream(viewer, info, invalidate, town, gables) {
  // Keep the small gable tile resident with the base. A switch never
  // exposes an empty lot while waiting for a new request to finish.
  let phase = 0;
  town.set(when.now, phase);
  gables.visible=false;
  viewer.scene.add(gables);
  const tiles = streamed(info);
  let inflight = 0,
    received = 0,
    evicted = 0,
    failures = 0;
  const stats = {};
  function dispose(g) {
    viewer.scene.remove(g);
    free(g, viewer.material);
  }
  // The town with all its parts takes the place of the one without.
  function renew(next) {
    next.set(when.now, phase);
    viewer.scene.add(next.group);
    dispose(town.group);
    town = next;
    invalidate();
  }
  function* make(data, wanted) {
    if (!wanted()) return null;
    const group = unpack(data, viewer.material);
    yield;
    info.fitGeometry?.(group);
    const applyMill = prepareMill(group,info.place);
    for (const mesh of [...group.children]) if (mesh.geometry.index && mesh.geometry.attributes.owner) {
      yield;
      split(mesh);
    }
    if (wanted()) return { group, applyMill };
    dispose(group);
    return null;
  }
  async function get(t) {
    const ctrl = (t.req = new AbortController());
    inflight++;
    try {
      const data = await bytes(tileFile(t.id), ctrl.signal);
      // Several may come at once, and each takes some milliseconds. They show around the eye,
      // so they do not wait until the town after 1878 is planned.
      const made = await spare.through(make(data, () => !ctrl.signal.aborted && t.want), { urgent: true });
      if (made) {
        Object.assign(t, made);
        t.applyMill(phase);
        viewer.scene.add(t.group);
        received++;
        t.retry = 0;
        spare.show(invalidate, !tiles.some((other) => other.want && !other.group));
      }
    } catch (e) {
      if (!ctrl.signal.aborted) {
        failures++;
        t.retry = Date.now() + 6000;
        setTimeout(invalidate, 6200);
      }
    } finally {
      inflight--;
      t.req = null;
      pump();
    }
  }
  function pump() {
    let count = 0,
      waiting = 0,
      missing = 0;
    for (const t of tiles) {
      if (t.group) count++;
      else if (t.want) {
        if (t.retry > Date.now()) missing++;
        else {
          waiting++;
          if (!t.req && inflight < 4) get(t);
        }
      }
    }
    Object.assign(stats, { count, waiting, received, evicted, failures, missing });
    const status = document.querySelector("#status");
    if (status)
      status.textContent =
        count +
        " active tiles  ·  " +
        (missing ? missing + " delayed" : waiting ? waiting + " loading" : "up to date");
  }
  function update(p) {
    const next=millPhase(p, document.getElementById("photoLowGrade").checked);
    if(next!==phase){
      phase=next;
      gables.visible=!!(phase & GABLES);
      viewer.material.uniforms.earlyMill.value=gables.visible;
      for(const tile of tiles)tile.applyMill?.(phase);
    }
    town.set(when.now, phase);
    // Doors and windows wait for the walls that they belong to.
    const walled = town.whole || Math.min(when.now, when.goal) >= REBUILT;
    for (const t of tiles) if (t.group) t.group.visible = walled;
    // A tile with nothing of these years, or of those on the way there, can wait.
    const first = Math.min(when.now, when.goal), last = Math.max(when.now, when.goal);
    for (const t of tiles) {
      const away = apart(t, p), [d, ahead] = away;
      const r = [17, 76, 10, 57, 42].includes(p.photo?.j)
        ? t.l === 1
          ? 925
          : 465
        : [74, 79, 22, 75, 13, 14, 0, 1, 2, 8, 21, 26, 33, 30, 35, 16, 23, 25, 44, 47, 58, 90, 28, 18].includes(p.photo?.j) || p.photo?.later
          ? t.l === 1
            ? 500
            : 282
          : p.photo
            ? t.l === 1
              ? 240
              : 145
            : WALKING(t.l);
      t.score = Math.min(d, ahead + 17) + (t.l - 1) * 32;
      t.want = within(away, r) && t.from <= last && t.until > first;
      if (!t.want && t.req) t.req.abort();
      if (d > r + 72 && t.group) {
        dispose(t.group);
        t.group = t.applyMill = null;
        evicted++;
      }
    }
    tiles.sort((a, b) => a.score - b.score);
    pump();
  }
  return { tiles, stats, update, renew, gables };
}
export function extend(terrain, info, phase=0) {
  const early = !!(phase & GABLES);
  if (lives.city !== info) lives.load(info);
  const wharf = (name) => lives.alive(lives.number("wharf:" + name));
  const { xs, ys, docks, frontCut } = info, outland = terrain.outland;
  const overWater = (x,y) => x < frontCut[0] ||
    (x < frontCut[2] && y > frontCut[1] && y < frontCut[3]);
  const place = info.place,
    c = Math.cos(place.angle),
    s = Math.sin(place.angle);
  function local(x, y) {
    x -= place.origin[0];
    y -= place.origin[1];
    return [x * c + y * s, y * c - x * s];
  }
  // Walk on the same triangles as the renderer, including both grades
  // of the underlying hill. Use the exported road subdivision at the yard.
  const mill=place.millPhases, lower=place.lowerTown;
  const without=(items,[first,end])=>items.slice(0,first).concat(items.slice(end));
  // What a wall or a walk belongs to decides whether it is there at this date.
  const owned = new Map(), { rowOwners = {} } = info;
  const stands = (thing) => lives.alive(owned.get(thing) ?? 0);
  function own(things, numbers) {
    const list = runs(numbers);
    if (list.length) things.forEach((thing, i) => list[i] && owned.set(thing, list[i]));
  }
  own(info.obstacles, info.obstacleOwners);
  own(docks, rowOwners.docks);
  own(info.walks, rowOwners.walks);
  own(place.peninsula.paths, rowOwners.paths);
  own(info.posts, rowOwners.posts);
  own(info.planks, rowOwners.planks);
  const obstacles=early?without(info.obstacles,mill.laterObstacles):info.obstacles;
  const entries = [info.school, info.church, info.methodist, info.plymouth, info.house5, info.madison, info.baxter, info.brotherhood, info.dennyhome, info.arthur, ...Object.values(info.stewart ?? {}), ...Object.values(info.marion ?? {}), ...Object.values(info.columbia ?? {}), ...Object.values(info.front ?? {})].filter(Boolean);
  const fittedLots = entries.flatMap((e) => e.lots ?? []);
  const grid=info.grid.map((row,j)=>ys[j]>=-550 ? row : row.map((z,i)=>
    millHeight(...local(xs[i],ys[j]),z,41,phase,lower)));
  const road=phase && mill.vs.map(v=>mill.us.map(u=>millHeight(u,v,lower.level,46,phase,lower)));
  const creekCells = new Map(place.creek.cells.map(([x,y,h]) => [xs.indexOf(x)+xs.length*ys.indexOf(y),h]));
  // The upper creek and its bridges, as in gulch.py.
  const { cells: gulchCells, bridges, course, filled } = place.gulch;
  for (const [x,y,h] of gulchCells) creekCells.set(xs.indexOf(x)+xs.length*ys.indexOf(y), h);
  const [bridgeWest, bridgeEast] = [Math.min(...bridges.map((b) => b[0])), Math.max(...bridges.map((b) => b[2]))];
  function bridge(x, y) {
    if (x < bridgeWest || x > bridgeEast || y > -410 || y < -700) return null;
    for (const [a, b, c, d, half, z, w] of bridges) {
      const t = (x - a) / (c - a);
      if (t >= 0 && t <= 1 && Math.abs(y - b - t * (d - b)) <= half) return z + (w - z) * t;
    }
    return null;
  }
  const reach = place.creek.profile;
  function nearCreek(x,y,margin) {
    if(y > -780 || x < -302 || x > -65) return false;
    const [u,v]=local(x,y);
    const p=reach[Math.round(reach[0][1]-v)];
    return !!p && Math.abs(u-p[0])<margin;
  }
  // In the hollow between James and Fourth, below the brow of its banks, until it was filled.
  function inGulch(x, y) {
    if (lives.year >= filled || y > -596 || y < -720 || x < -14 || x > 130) return false;
    for (let i = 1; i < course.length; i++) {
      const [a, b] = course[i - 1], [c, d] = course[i];
      const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
      if (Math.hypot(x - a - t * (c - a), y - b - t * (d - b)) < 11) return true;
    }
    return false;
  }
  // The beach below the log wall and the way down to it, as in foreshore.py.
  const shoreline = place.foreshore;
  const beach = onMesh({
    position: shoreline.vertices.flatMap(([x, y, z]) => [x, z, -y]),
    index: shoreline.faces,
    count: shoreline.faces.length / 3,
  }, [-346, -324, -390, -302]);
  // The planked ground behind Commercial Street and its wharves, as in wharves.py.
  function planks(u, v) {
    const { decks, street, high, low } = info.wharves;
    if (u >= street || !decks.some(([a, b, c, d]) => u >= a && u <= b && v >= c && v <= d)) return null;
    const down = (t) => Math.max(0, Math.min(1, t));
    return high + (low - high) * Math.min(down((street - u) / 16), v > -43.8 ? down((-26 - v) / 6) : 1);
  }
  // The coal wharf at Pike, as in coal_wharf.py, and the landing on Lake Union, as in bay.py.
  const coalWharf = (x, y) => onDeck(info.pike, x, y);
  // Its planks begin on the fill of Front, some way inside the grid of the town. Their end is askew.
  const coalHead = info.pike[0][0] + 1;
  const coalTrack = (x, y) => x < coalHead && y > 265 && y < 345 && wharf("pike") ? coalWharf(x, y) : null;
  function onDeck(runs, x, y) {
    for (const [a, b, z, c, d, w, right, left] of runs) {
      const span = Math.hypot(c - a, d - b), dx = (c - a) / span, dy = (d - b) / span;
      const along = (x - a) * dx + (y - b) * dy, out = (y - b) * dx - (x - a) * dy;
      if (along >= 0 && along <= span && out >= right && out <= left) return z + ((w - z) * along) / span;
    }
    return null;
  }
  // The earth of the peninsula and of the flat north of it, without what stands on them.
  function spit(u, v) {
    const {us,vs,grid}=v< -242?place.peninsula:place.peninsula.north;
    if(u<us[0] || u>us.at(-1) || v<vs[0] || v>vs.at(-1)) return -Infinity;
    const i=bin(us,u), j=bin(vs,v);
    const a=(u-us[i])/(us[i+1]-us[i]), b=(v-vs[j])/(vs[j+1]-vs[j]);
    const lo=grid[j], hi=grid[j+1];
    return lo[i]*(1-Math.max(a,b))+hi[i+1]*Math.min(a,b)
        +lo[i+1]*Math.max(0,a-b)+hi[i]*Math.max(0,b-a);
  }
  // Its height at a place in the scene, or null.
  function peninsula(x, y) {
    const [u,v]=local(x,y);
    if (!(v < -242 || (v < -184 && u < -41) || (u>40 && v< -205))) return null;
    const z=spit(u,v);
    return z < -54.45 ? null : z;
  }
  function ground(x, y) {
    const planked = bridge(x, y);
    if (planked !== null) return planked;
    const coal = coalTrack(x, y);
    if (coal !== null) return coal;
    if (x > 680 && y > 1680) {
      const deck = onDeck(info.pier, x, y);
      if (deck !== null && lives.alive(lives.number("rails:lake"))) return deck;
    }
    if (x < -380 && y < -530) {
      const deck = planks(...local(x, y));
      if (deck !== null && wharf("commercial")) return deck;
    }
    if (x < -325 && x > -345 && y < -302 && y > -389) {
      const sand = beach(x, y);
      const walk = shoreline.walk.findIndex((p) => p[1] <= y);
      const side = Math.abs(x + 333) - .52;
      if (side < .6 && walk > 0) {
        const [[, a, z], [, b, w]] = shoreline.walk.slice(walk - 1);
        const plank = z + ((w - z) * (y - a)) / (b - a) + .14;
        // Half a metre beside the logs makes one step down to the sand.
        return side > 0 && sand !== null ? plank + ((sand - plank) * side) / .6 : plank;
      }
      if (sand !== null) return sand > -54.53 ? sand : null;
    }
    const gas = place.gasworks;
    if (y < gas.ys.at(-1) && x>=gas.xs[0] && x<gas.xs.at(-1) && y>=gas.ys[0]) {
      const [u,v]=local(x,y);
      for(const [l,r,s,n,h] of gas.decks)
        if(u>=l && u<=r && v>=s && v<=n)return h;
      // No walking under the piles or stepping straight down off the dock.
      if ((u>408 && u<476 && v< -264) || (u>395 && u<=408 && v< -268)) return null;
      const {xs,ys,grid}=gas, i=bin(xs,x), j=bin(ys,y);
      const a=(x-xs[i])/(xs[i+1]-xs[i]), b=(y-ys[j])/(ys[j+1]-ys[j]);
      const h=grid[j][i]*(1-Math.max(a,b))+grid[j+1][i+1]*Math.min(a,b)
          +grid[j][i+1]*Math.max(a-b,0)+grid[j+1][i]*Math.max(b-a,0);
      return h> -54.53 ? h : null;
    }
    const shore = info.strand;
    if (shore && x < shore.bounds[1] && x >= shore.bounds[0] &&
        y >= shore.bounds[2] && y <= shore.bounds[3]) {
      for (const [l,r,s,n,z,slope=0] of wharf("seneca") ? shore.decks : [])
        if (x>=l && x<=r && y>=s && y<=n) return z + (x-l)*slope;
      const {xs,ys,grid} = shore, i = bin(xs,x), j = bin(ys,y);
      const a=(x-xs[i])/(xs[i+1]-xs[i]), b=(y-ys[j])/(ys[j+1]-ys[j]);
      const lo=grid[j], hi=grid[j+1];
      const z = lo[i]*(1-Math.max(a,b)) + hi[i+1]*Math.min(a,b)
        + lo[i+1]*Math.max(0,a-b) + hi[i]*Math.max(0,b-a);
      return z < -54.53 ? null : z;
    }
    const [u, v] = local(x, y),
      g = place.grade;
    // Main straddles the oblique edge of the lower town surface.
    if (x < -325 && u>=139 && Math.abs(v+189)<=10) return lower.level+lower.main[1]*(u-lower.main[0]);
    if (v < -242 || (v < -184 && u < -41) || (u>40 && v< -205)) {
      const point=place.peninsula;
      let top=-Infinity;
      const [du,dv,dz]=point.deckFit ? point.deckFit(u,v) : [u,v,0];
      for(const [l,r,s,n,h] of point.decks) if(du>=l && du<=r && dv>=s && dv<=n) return h+dz;
      for(const path of point.paths) {
        const [a,b,dx,dy,len,r,z,rise]=path;
        if(!stands(path)) continue;
        const along=(u-a)*dx+(v-b)*dy;
        if(along>=0 && along<=len && Math.abs((v-b)*dx-(u-a)*dy)<=r)
          top=Math.max(top,z+rise*along);
      }
      top=Math.max(top,spit(u,v));
      return top < -54.45 ? null : top;
    }
    if (!early && u>145 && u<168) {
      const [a,b,back,front,l,r] = mill.harnessWalk;
      if(u>=a && u<=b && v>=back && v<=front) return l+(r-l)*(u-a)/(b-a);
    }
    if (v > -12 && v < -7 && u > 9 && u < 29) {
      const [a,b,c,d,z] = place.cornerWalk;
      const dx=c-a, dy=d-b, span=Math.hypot(dx,dy);
      const along=((u-a)*dx+(v-b)*dy)/span, out=((u-a)*dy-(v-b)*dx)/span;
      if (along >= 0 && along <= span && out >= 0 && out <= 2.985)
        return out <= 2.64 ? z : z-.192;
    }
    if (v > -11 && v < -7 && u > 27 && u < 90)
      for (const [west, east, back, front, z] of place.millWalks)
        if (u >= west && u <= east && v >= back && v <= front) return z;
    if (v > 4 && v < 12 && u > -41 && u < 18)
      for (const plank of info.planks) {
        const [a, b, w, d, r, z] = plank, p = x - a, q = y - b;
        if (Math.abs(p * Math.cos(r) + q * Math.sin(r)) <= w / 2 && Math.abs(q * Math.cos(r) - p * Math.sin(r)) <= d / 2 && stands(plank)) return z;
      }
    if (u >= 40 && u <= 139 && v >= -205 && v <= -11) {
      for(const [a,b,c,d,z] of place.lavaWalks)
        if(u>=a && u<=b && v>=c && v<=d)return millHeight(u,v,z,63,phase,lower);
      if(!phase)return lower.level;
      const {us,vs}=mill,i=bin(us,u),j=bin(vs,v);
      const a=(u-us[i])/(us[i+1]-us[i]),b=(v-vs[j])/(vs[j+1]-vs[j]);
      return road[j][i]*(1-Math.max(a,b))+road[j+1][i+1]*Math.min(a,b)
        +road[j][i+1]*Math.max(0,a-b)+road[j+1][i]*Math.max(0,b-a);
    }
    if (u < -41 || u > 40 || v < g[0][0] || v > g.at(-1)[0]) return null;
    const [left, right, south, north, floor] = place.hotelWalk;
    if (u >= left && u <= right && v >= south && v <= north) return floor;
    // Same lower-left to upper-right diagonal as town.face, including
    // the transitions at both ends of the raised hotel site.
    for (const [a,b,s0,s1,z,k] of place.commercialWalks) {
      if (u >= a && u <= b && -v >= s0 && -v <= s1)
        return z + (k-z) * (-v-s0) / (s1-s0);
    }
    const cols = place.sectionU;
    const j = bin(cols, u);
    for (let i = 1; i < g.length; i++) {
      if (v > g[i][0]) continue;
      const a = (u - cols[j]) / (cols[j + 1] - cols[j]);
      const b = (v - g[i - 1][0]) / (g[i][0] - g[i - 1][0]);
      const lo = place.sections[i - 1], hi = place.sections[i];
      return lo[j] * (1 - Math.max(a, b)) + hi[j + 1] * Math.min(a, b)
        + lo[j + 1] * Math.max(0, a - b) + hi[j] * Math.max(0, b - a);
    }
    return null;
  }
  const pier = info.waterfront;
  const cPier = Math.cos(pier.angle),
    sPier = Math.sin(pier.angle);
  function onPier(x, y) {
    x -= pier.origin[0];
    y -= pier.origin[1];
    const u = x * cPier + y * sPier,
      v = y * cPier - x * sPier;
    return pier.decks.some((poly) =>
      poly.every(([a, b], i) => {
        const [c, d] = poly[(i + 1) % poly.length];
        return (c - a) * (v - b) - (d - b) * (u - a) >= -1e-7;
      }),
    );
  }
  // The floors, stairs and the stile of the mill, as in mill.py. They lie over the wharf.
  const { box: [millWest, millEast, millSouth, millNorth], floors } = pier.hall;
  const corners = [[millWest, millSouth], [millEast, millSouth], [millEast, millNorth], [millWest, millNorth]]
    .map(([u, v]) => [pier.origin[0] + u * cPier - v * sPier, pier.origin[1] + u * sPier + v * cPier]);
  const [hallXs, hallYs] = [0, 1].map((i) => corners.map((p) => p[i]));
  const hallBounds = [Math.min(...hallXs), Math.min(...hallYs), Math.max(...hallXs), Math.max(...hallYs)];
  const sawmill = lives.number("S099");
  function millFloor(x, y) {
    if (!lives.alive(sawmill)) return null;
    if (x < hallBounds[0] || x > hallBounds[2] || y < hallBounds[1] || y > hallBounds[3]) return null;
    x -= pier.origin[0];
    y -= pier.origin[1];
    const u = x * cPier + y * sPier, v = y * cPier - x * sPier;
    if (u < millWest || u > millEast || v < millSouth || v > millNorth) return null;
    for (const [w, e, s, n, z] of floors) if (u >= w && u <= e && v >= s && v <= n) return z;
    return null;
  }
  const lots=early ? without(place.boxes,mill.laterBoxes).concat(mill.early.flatMap(s=>s.parts)) : place.boxes;
  const obbs = lots
    .concat(fittedLots)
    .concat(pier.boxes)
    .concat(info.posts)
    // The houses that beacon.py builds are known only from the register.
    .concat(info.inventory.filter((s) => s.district === "Beacon Hill").flatMap((s) => s.parts ?? []))
    .map((item) => {
      const [x, y, w, d, r, shear = 0] = item, lot = [x, y, w / 2 + 0.29, d / 2 + 0.29, Math.cos(r), Math.sin(r), shear];
      if (owned.has(item)) owned.set(lot, owned.get(item));
      return lot;
    });
  // Whose footprint the middle of a lot lies in. The porches and steps of the
  // campus and the churches lie beside theirs.
  {
    const parts = info.inventory.concat(mill.early).flatMap((s) => (s.parts ?? []).map((p) => [lives.number(s.id), ...p]));
    const spots = obbs.map((lot) => [lot, lot[0], lot[1], 1.5]).concat(entries.filter((e) => e.origin).map((e) => [e, ...e.origin, 9]));
    for (const [lot, px, py, far] of spots) {
      if (owned.has(lot)) continue;
      let best = 0, least = far;
      for (const [n, x, y, w, d, r] of parts) {
        const p = px - x, q = py - y;
        if (Math.abs(p) > 40 || Math.abs(q) > 40) continue;
        const cos = Math.cos(r), sin = Math.sin(r);
        const gap = Math.hypot(Math.max(0, Math.abs(p * cos + q * sin) - w / 2), Math.max(0, Math.abs(q * cos - p * sin) - d / 2))
          + 1e-3 * Math.hypot(p, q);
        if (gap < least) [best, least] = [n, gap];
      }
      if (best) owned.set(lot, best);
    }
  }
  const within = (x, y, box, p = 0) =>
    x >= box[0] - p && x <= box[2] + p && y >= box[1] - p && y <= box[3] + p;
  const old = (x, y) =>
    (x >= -71 && x < 109 && y >= -111 && y < 115) || (x >= -147 && x < -71 && y >= -92 && y <= 58);
  // The tops of the rough planks sit about four inches above grade.
  // Blend the rise across the foot's contact patch at the walkway edge.
  const boards = info.walks.map((walk) => {
    const [x, y, u, v, w] = walk;
    return [x, y, u - x, v - y, 1 / ((x - u) ** 2 + (y - v) ** 2), w / 2, walk];
  });
  // The walk asks for heights many times a frame, so the boards lie sorted by squares.
  const walkways = new Map(), square = (v) => Math.floor(v / 10);
  for (const board of boards) {
    const [a, b, dx, dy, , half] = board, r = half + 0.2;
    for (let i = square(Math.min(a, a + dx) - r); i <= square(Math.max(a, a + dx) + r); i++)
      for (let j = square(Math.min(b, b + dy) - r); j <= square(Math.max(b, b + dy) + r); j++) {
        const key = i * 10000 + j;
        if (!walkways.has(key)) walkways.set(key, []);
        walkways.get(key).push(board);
      }
  }
  function plankRise(x, y) {
    let rise = 0;
    const near = walkways.get(square(x) * 10000 + square(y));
    if (!near) return rise;
    for (let i = 0; i < near.length; i++) {
      const board = near[i];
      if (!stands(board[6])) continue;
      const a = board[0], b = board[1], dx = board[2], dy = board[3], k = board[4], half = board[5];
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) * k));
      const dist = Math.hypot(x - a - t * dx, y - b - t * dy);
      rise = Math.max(rise, 0.111 * (1 - T.MathUtils.smoothstep(dist, half - 0.18, half + 0.13)));
    }
    return rise;
  }
  function height(x, y) {
    if (old(x, y)) return terrain.height(x, y) + plankRise(x, y);
    const boards = millFloor(x, y);
    if (boards !== null) return boards;
    // This runs many times for every picture, so here and in what it calls nothing is unpacked: that would make garbage.
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i], dx = x - entry.origin[0], dy = y - entry.origin[1];
      if (Math.abs(dx) >= 18 || Math.abs(dy) >= 18 || !stands(entry)) continue;
      const a = entry.axis[0], b = entry.axis[1];
      const u = dx * a + dy * b,
        v = dy * a - dx * b;
      for (let k = 0; k < entry.treads.length; k++) {
        const tread = entry.treads[k];
        if (u >= tread[0] && u <= tread[1] && Math.abs(v - tread[2]) < (tread[4] ?? entry.width ?? 0.945)) return tread[3];
      }
      const bank = entry.bank;
      if (bank && u >= bank[0] && u <= bank[1] && v >= bank[2] && v <= bank[3])
        return bank[4] + (bank[5] - bank[4]) * (u - bank[0]) / (bank[1] - bank[0]);
    }
    // Specific treads precede the overlapping deck at Second and Marion.
    if (info.twins && Math.abs(x-info.twins[0][0])<4 && Math.abs(y-info.twins[0][1])<18)
      for (const tread of info.twins)
        if (within(x,y,tread)) return tread[4];
    const planked = bridge(x, y);
    if (planked !== null) return planked;
    const deck = ground(x, y);
    if (outland?.beyond(x, y)) return deck ?? outland.height(x, y);
    if (y < ys[0] && deck !== null) return deck;
    if (overWater(x,y)) {
      if (deck !== null) return deck;
      const stair = info.wharfStair;
      if (x > stair.x[0] && y >= stair.landing[0]) {
        if (y <= stair.landing[1]) return stair.top;
        const step = Math.floor((y - stair.landing[1]) / stair.depth);
        if (step < stair.steps.length) return stair.steps[step];
      }
      if (y > frontCut[1] && y < frontCut[3])
        for (const surface of info.hallDeck)
          if (within(x,y,surface)) return surface[4];
      if (x >= -338 && y > -250 && y < -232)
        for (const surface of info.baxterDeck)
          if (within(x,y,surface)) return surface[4];
      if (x < info.apron[0]) return -51.65;
      if (!within(x, y, info.apron)) {
        for (const flight of info.flights) {
          const step = Math.floor(((y - flight.y) * flight.sign) / flight.depth);
          if (step >= 0 && step < flight.steps.length) return flight.steps[step];
        }
        return -51.65;
      }
      x = info.apron[2];
    }
    let i = bin(xs, x),
      j = bin(ys, y),
      a = (x - xs[i]) / (xs[i + 1] - xs[i]),
      b = (y - ys[j]) / (ys[j + 1] - ys[j]);
    // The hollow has a finer triangular mesh than the rest of the hill.
    if (y < -740) {
      const [u,v] = local(x,y);
      const [west,east,south,north,top] = place.creek.bridge;
      if (u>=west && u<=east && v>=south && v<=north) return top;
      const [l,r,s,n,z] = place.creek.main;
      if (u>=l && u<=r && v>=s && v<=n) return z;
    }
    if (y < -540) {
      const patch = creekCells.get(i+xs.length*j);
      if (patch) {
        const n = Math.sqrt(patch.length)-1;
        const col = Math.min(n-1,Math.floor(a*n)), row = Math.min(n-1,Math.floor(b*n));
        const k = row*(n+1)+col, f = a*n-col, g = b*n-row;
        return patch[k]*(1-Math.max(f,g)) + patch[k+n+2]*Math.min(f,g) +
          patch[k+1]*Math.max(f-g,0) + patch[k+n+1]*Math.max(g-f,0);
      }
    }
    return (
      plankRise(x, y) +
      Math.max(
        deck ?? -Infinity,
        grid[j][i] * (1 - Math.max(a, b)) +
          grid[j + 1][i + 1] * Math.min(a, b) +
          grid[j][i + 1] * Math.max(0, a - b) +
          grid[j + 1][i] * Math.max(0, b - a),
      )
    );
  }
  const boxes = new Map();
  const replaced = new Set(entries.flatMap((e) => e.replace ? info.obstacles.slice(...e.replace) : []));
  for (const o of obstacles) if(!replaced.has(o))
    for (let i = Math.floor((o[0] - 1) / 12); i <= Math.floor((o[2] + 1) / 12); i++)
      for (let j = Math.floor((o[1] - 1) / 12); j <= Math.floor((o[3] + 1) / 12); j++) {
        let k = i * 1000 + j;
        if (!boxes.has(k)) boxes.set(k, []);
        boxes.get(k).push(o);
      }
  const turned = new Map();
  for (const lot of obbs) {
    const [x, y, w, d, , , shear] = lot, r = Math.hypot(w, d + w * Math.abs(shear));
    for (let i = Math.floor((x - r) / 12); i <= Math.floor((x + r) / 12); i++)
      for (let j = Math.floor((y - r) / 12); j <= Math.floor((y + r) / 12); j++) {
        const k = i * 1000 + j;
        if (!turned.has(k)) turned.set(k, []);
        turned.get(k).push(lot);
      }
  }
  // Walls, with room for the walker's shoulders.
  function built(x, y) {
    const here = Math.floor(x / 12) * 1000 + Math.floor(y / 12);
    return (turned.get(here) ?? []).some((lot) => {
      const [a, b, w, d, c, s, shear] = lot, u = (x-a)*c + (y-b)*s;
      return Math.abs(u) < w && Math.abs((y-b)*c - (x-a)*s - u*shear) < d && stands(lot);
    }) || (boxes.get(here) ?? []).some((o) => within(x, y, o, 0.32) && stands(o));
  }
  function valid(x, y) {
    // The trains stand wherever they were last driven to.
    if (terrain.vehicles?.(x, y)) return false;
    const deck = ground(x, y);
    const pierHere = x < -360 && onPier(x, y) && wharf("yesler");
    if (!pierHere && deck === null) {
      const far = x < xs[0] ? y > 304 || x < ACROSS : x > xs.at(-1) || y > ys.at(-1) || y < ys[0];
      if (far && !outland?.within(x, y)) return false;
      // Dry land, down to the line of the tide.
      const z = height(x, y);
      if (z === null || z < -54.52) return false;
      if (far) return !outland?.wet(x, y) && !built(x, y);
    }
    if (!pierHere && deck === null && overWater(x,y) && !docks.some((o) => within(x, y, o) && stands(o))) return false;
    if (old(x, y) && !terrain.valid(x, y)) return false;
    return !built(x, y);
  }
  // Whether a place belongs to the bay: below the high tide, with no deck, dock or wall over it.
  // Nobody walks there, and height() has no bed for it, but one can ride in and fall in. Its bottom
  // is outland.bed, and tide.js has the water. The lakes lie higher and are not the bay.
  function bay(x, y) {
    if (old(x, y) || ground(x, y) !== null || (x < -360 && onPier(x, y) && wharf("yesler"))) return false;
    if (outland?.wet(x, y) || built(x, y)) return false;
    if (!outland?.beyond(x, y) && overWater(x, y)) return !docks.some((o) => within(x, y, o) && stands(o));
    return height(x, y) < -54.52;
  }
  function clear(x, y, X, Y) {
    let h = height(x, y);
    const n = Math.max(1, Math.ceil(Math.hypot(X - x, Y - y) / 0.2));
    for (let i = 1; i <= n; i++) {
      const a = x + ((X - x) * i) / n,
        b = y + ((Y - y) * i) / n,
        k = height(a, b);
      if (!valid(a, b) || !Number.isFinite(k) || Math.abs(h - k) > 0.38) return false;
      h = k;
    }
    return true;
  }
  return { height, valid, bay, clear, built, vehicles: (x, y) => !!terrain.vehicles?.(x, y), local, onPier, millFloor, nearCreek, inGulch, outland, planks, coalWharf, coalTrack, peninsula };
}
