import * as T from "three";
import { boarding, piece, glazing, lights as panesOf, without } from "../power/powerWalls.js";
import { bench, both, about } from "../mill/millParts.js";
import { barrel as cask, broom, bucket, coat, hat, lantern, oilCan, shelf, spanner, wad } from "../machinery/things.js";
import { barrel, bulbs, coal, door, house, inner, lanterns, roofAt, windows } from "./lightPlan.js";
import { threads } from "./lightPaint.js";
// The shed from within: rough boards on posts, the roof with its rafters, the doors slid aside, the
// lamps on their cords, the coal, a barrel of water, and a bench. What one can take is in lightFittings.js.
const { PI, abs, cos, sin, sqrt, min } = Math;
const [S0, S1] = inner.s, [L0, L1] = inner.l, H = house.eave;
export const wallW = (x, y, z) => [-x, L0 + y, z], wallE = (x, y, z) => [x, L1 - y, z], wallN = (x, y, z) => [S0 + y, x, z], wallS = (x, y, z) => [S1 - y, -x, z];
const slope = sqrt(house.half ** 2 + house.rise ** 2);

export function buildHouse(kit) {
  const b = bench([0, 0, 0], 5), panes = [];
  // --- The floor of planks on sleepers, and bricks before the fire. ---
  boarding(b, (x, y, z) => [z, x, y], [L0, L1], [S0 - 0.02, S1], { paint: "board", tone: 0.95, wide: 0.24, gap: 0.006, rough: 0.35 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 15; j++) { b.shade = 0.65 + 0.4 * abs(sin(i * 7.1 + j * 3.3)); b.box("brick", [1.28 + i * 0.205, 1.475 + i * 0.205], [-3.34 + j * 0.124, -3.225 + j * 0.124], [0, 0.022]); }
  // --- The walls: boards on edge, nailed to posts and rails that one sees. ---
  const cuts = windows.s.map((s) => [s - windows.wide / 2, s + windows.wide / 2, windows.sill, windows.head]);
  for (const [put, list] of [[wallW, cuts.map(([a, c, e, g]) => [-c, -a, e, g])], [wallE, cuts]]) boarding(b, put, [S0, S1], [0, H], { y: 0.004, cuts: list, paint: "board", tone: 1.35, wide: 0.23, gap: 0.007, rough: 0.4 });
  const gable = (l) => roofAt(l);
  boarding(b, wallN, [L0, L1], [0, gable], { y: 0.004, cuts: [[-door.half, door.half, 0, door.high]], paint: "board", tone: 1.3, wide: 0.23, gap: 0.007, rough: 0.4 });
  boarding(b, wallS, [L0, L1], [0, gable], { y: 0.004, paint: "board", tone: 1.3, wide: 0.23, gap: 0.007, rough: 0.4 });
  const beam = (put, x, y, z, paint = "fir", tone = 0.62) => { b.shade = tone; piece(b, paint, put, x, y, z); };
  for (const put of [wallW, wallE]) {
    for (const x of [-6.86, -5.6, -3.7, -1.9, -0.6, 0.6, 1.9, 3.7, 5.6, 6.86]) if (put !== wallW || x !== 1.9) beam(put, about(x, 0.05), [0.004, 0.1], [0, H]);
    for (const z of [0.05, 1.22, 2.25, H - 0.06]) for (const [p, q] of without([S0, S1, z - 0.045, z + 0.045], [])) beam(put, [p, q], [0.004, 0.06], [z - 0.045, z + 0.045]);
  }
  for (const [put, list] of [[wallN, [-3.38, -1.62, 1.62, 3.38]], [wallS, [-3.38, -1.2, 1.2, 3.38]]]) for (const x of list) beam(put, about(x, 0.05), [0.004, 0.1], [0, roofAt(x)]);
  beam(wallN, [-3.4, 3.4], [0.004, 0.09], [door.high, door.high + 0.14]);
  beam(wallS, [-3.4, 3.4], [0.004, 0.06], [2.2, 2.29]);
  // --- The roof: rafters, ties and the boards over them, black with smoke. ---
  for (const side of both) {
    boarding(b, (x, y, z) => [x, side * house.half * (1 - z / slope), H + (house.rise * z) / slope - 0.05 + y], [S0, S1], [0, slope], { paint: "board", tone: 0.62, wide: 0.24, gap: 0.01, rough: 0.35, backed: false });
    for (let i = 0; i < 12; i++) { const s = -6.6 + i * 1.2, p = (z, y) => [s, side * house.half * (1 - z / slope), H + (house.rise * z) / slope - 0.05 - y]; b.shade = 0.5; piece(b, "fir", (x, y, z) => [p(z, y)[0] + x, ...p(z, y).slice(1)], about(0, 0.025), [0.002, 0.12], [0.05, slope]); }
  }
  for (const s of [-4.4, -1.6, 1.2, 4.0]) { b.shade = 0.55; b.block("fir", about(s, 0.07), [-3.45, 3.45], [H - 0.1, H + 0.1], 0.006); for (const l of both) b.rod("fir", [s, l * 2.4, H + 0.05], [s, l * 0.3, H + 1.6], 0.045, 0.045, 5); }
  b.shade = 0.5; b.block("fir", [S0, S1], about(0, 0.03), [H + house.rise - 0.24, H + house.rise - 0.06], 0.004);
  // --- The windows, of two panes each, with dust on them. ---
  for (const [put, way] of [[wallW, -1], [wallE, 1]]) for (const s of windows.s) {
    const x = [way * s - windows.wide / 2, way * s + windows.wide / 2], z = [windows.sill, windows.head];
    b.shade = 0.6;
    for (const q of [[x[0] - 0.09, x[0]], [x[1], x[1] + 0.09]]) piece(b, "fir", put, q, [0, 0.03], [z[0] - 0.08, z[1] + 0.09]);
    piece(b, "fir", put, x, [0, 0.03], [z[1], z[1] + 0.09]); piece(b, "fir", put, [x[0] - 0.12, x[1] + 0.12], [-0.05, 0.07], [z[0] - 0.05, z[0]]);
    piece(b, "fir", put, about(way * s, 0.014), [-0.045, -0.015], z);
    panes.push(...panesOf((u, v) => put(u, -0.03, v), x, z, 2, 1));
  }
  // --- Things. A coat, a slate with the hours, brooms, a shelf with lamps in straw, cans of oil. ---
  coat(b, wallS, -0.95, 1.75, "drab", 0.7, 0.85, 3); hat(b, wallS, -0.4, 1.8, "soot", 1);
  broom(b, wallW, 5.4);
  shelf(b, wallE, -6.4, -4.9 - 0.5, 1.25, 0.26, 0.1);
  b.shade = 0.8; b.block("fir", [5.6, 6.86], [2.25, 3.36], [0.78, 0.84], 0.005); for (const s of [5.68, 6.78]) for (const l of [2.33, 3.28]) b.block("fir", about(s, 0.045), about(l, 0.045), [0, 0.78], 0.004);
  oilCan(b, [6.5, 3.05, 0.84], 1.1, 0.6);
  for (let i = 0; i < 4; i++) spanner(b, wallE, 5.75 + i * 0.14, 1.55, 0.2 + 0.05 * i, 0.02);
  wad(b, "linen", [5.9, 3.0, 0.88], 0.09, 4);
  bucket(b, [1.75, -1.15, 0], { r: 0.13, high: 0.24, water: 0, seed: 2 });
  // The barrel of water for the injector, and the pipe that fills it.
  cask(b, [...barrel.at, 0], [...barrel.at, barrel.high], barrel.r, { open: 0.2, tone: 0.75 });
  b.shade = 0.9; b.turned("wet", [...barrel.at, 0.72], [...barrel.at, 0.722], [[0, barrel.r * 0.9], [1, 0.001]], 18);
  // --- Coal in its bin of planks. ---
  b.shade = 0.7;
  for (const s of coal.s) b.block("fir", about(s, 0.03), coal.l, [0, coal.high], 0.005);
  b.block("fir", coal.s, about(coal.l[1], 0.03), [0, 0.3], 0.005);
  for (let i = 0; i < 240; i++) {
    const r = (k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    const s = coal.s[0] + 0.06 + r(1) * (coal.s[1] - coal.s[0] - 0.12), l = coal.l[0] + 0.05 + r(2) * (coal.l[1] - coal.l[0] - 0.08), high = 0.6 - 0.42 * (l - coal.l[0]) / 0.85 - 0.16 * abs(s) ;
    b.shade = 0.7 + 0.8 * r(3); let k = 4; b.lump("coal", [s, l, high * (0.75 + 0.25 * r(4))], 0.04 + 0.05 * r(5), () => r(k++));
  }
  b.shade = 1;
  b.face("coal", [coal.s[0], coal.l[0], 0.45], [coal.s[1], coal.l[0], 0.45], [coal.s[1], coal.l[1], 0.15], [coal.s[0], coal.l[1], 0.15]);
  for (const [s, l, z] of lanterns) lantern(b, (x, y, h) => [s + x, l, h + 0.0], 0, z + 0.3, 0.0);
  kit.add(b, "house");
  const pane = glazing(panes, kit.glass, "panes"); kit.group.add(pane);

  // --- The lamps: a pear of glass with a loop of carbon, under a socket of wood and brass. ---
  const c = bench([0, 0, 0], 5), g = bench([0, 0, 0], 5), t = bench([0, 0, 0], 5);
  for (const [s, l, z] of bulbs) {
    c.rod("soot", [s, l, z + 0.15], [s, l, min(roofAt(l), H + 0.9)], 0.0045, 0.0045, 5, 0);
    c.turned("walnut", [s, l, z + 0.105], [s, l, z + 0.16], [[0, 0.02], [0.7, 0.019], [1, 0.008]], 12, 1).turned("brass", [s, l, z + 0.075], [s, l, z + 0.106], [[0, 0.016], [1, 0.0185]], 12, 1);
    g.turned("jacket", [s, l, z - 0.062], [s, l, z + 0.082], [[0, 0.003], [0.03, 0.009], [0.14, 0.023], [0.38, 0.031], [0.62, 0.027], [0.9, 0.0165], [1, 0.0155]], 16);
    // One hairpin.
    const hair = (w) => [s + 0.0095 * sin(w) * 1.05, l, z + 0.052 - 0.085 * (1 - cos(w)) / 2 * 1.0];
    t.pipe("inLamp", Array.from({ length: 11 }, (_, i) => hair((i / 10) * 2 * PI)), 0.0012, { bend: 0, n: 4 });
  }
  kit.add(c, "cords");
  const glass = kit.hang(g.mesh(kit.glass, "bulbs")); glass.renderOrder = 1; void glass;
  const thread = new T.MeshBasicMaterial({ color: 0x000000 }), wire = t.mesh(thread, "threads");
  kit.hang(wire);
  // Around each thread is a glow, that the eye sees and not the lamp has.
  const halo = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(bulbs.flatMap(([s, l, z]) => [s, z + 0.005, -l])), 3)), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { color: { value: new T.Vector3() }, tall: { value: 600 } },
    vertexShader: "uniform float tall;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(160.,tall*projectionMatrix[1][1]*.19/max(.2,-p.z));}",
    fragmentShader: "uniform vec3 color;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*9.)*.55+exp(-d*d*90.)*1.6;gl_FragColor=vec4(pow(color*a*smoothstep(1.,.6,d),vec3(1./2.2)),1.);}",
  }));
  halo.name = "halo"; kit.group.add(halo);
  const tone = new T.Vector3();
  return {
    places: { lamps: new T.Vector3(0, 2.5, 0) },
    show(works) {
      const bright = works.mains.light("shed")[0];
      threads(bright, tone);
      thread.color.setRGB(min(1, tone.x * (0.05 + bright * 2)), min(1, tone.y * bright * 1.6), min(1, tone.z * bright * 1.1));
      halo.visible = bright > 0.004;
      halo.material.uniforms.color.value.copy(tone).multiplyScalar(min(2, bright)).multiply(new T.Vector3(1, 0.8, 0.5));
    },
    thread, halo,
  };
}
