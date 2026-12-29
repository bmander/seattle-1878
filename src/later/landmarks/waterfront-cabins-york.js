// The two fronts of the Hotel York at Front and Pike, and its cut corner, from the street view that
// Lawton Gowey kept, of about 1903, measured by seattle/fits/fit_hotel_york.py. The signs of the shops of
// that year, the awnings and the letters on the roof are left out. Metres above the walk at the corner.
const STRING = 5.64, FLOORS = [[6.17, 8.53], [9.86, 12.31], [13.59, 15.85]], FRIEZE = 16.3, CORNICE = 17.45, SILL = 18.5, SPRING = 20.06, LUNETTE = 20.72, EAVE = 22.1, CROWN = 22.75;
// The bays between the piers with the windows in them, in metres along each wall: on Pike Street
// from the west, on Front Street from the edge of the cut corner.
const PIKE = [[0.6, 2.53, [[1.2, 2.4]]], [3.41, 6.54, [[3.75, 4.85], [5.2, 6.3]]], [7.31, 10.19, [[7.6, 8.65], [9, 10.05]]], [11.13, 14.24, [[11.5, 12.6], [12.95, 14.05]]], [14.93, 18.23, [[15.45, 16.5], [17, 18.05]]], [19, 22.1, [[19.38, 20.31], [20.83, 21.71]]]];
const FRONT = [[0.35, 3.36, [[0.56, 1.52], [2.03, 2.99]]], [4.17, 8.92, [[4.25, 5.33], [5.86, 6.99], [7.5, 8.63]]], [9.73, 12.49, [[9.82, 10.72], [11.23, 12.17]]], [13.2, 14.9, [[13.3, 14.55]]]];
const STONE = "ashlar/sandstone", CARVED = "plain/sandstone", FRAME = "plain/brown";
const GLASS = { on: "glass", paint: "slate", trim: "white", bays: 0, storeys: 1, window: "none", top: "none", ground: "same", door: 15, first: 0, lit: 0.2 };

export function york(kit, { r: [u0, v0, u1, v1], z: [z0], cut }) {
  const a = [u1, v0], b = [u1, v1 - cut], c = [u1 - cut, v1], d = [u0, v1];
  kit.at({ z: z0 }, () => {
    side(kit, a, b, PIKE, [2, 3, 3, 3, 3, 3], [-1, -1, -1, -1, -1, 1]);
    side(kit, c, d, FRONT, [3, 5, 3, 2], [-1, 3, 1, -1]);
    corner(kit, b, c);
    pike(kit, a, b);
    front(kit, c, d);
    kit.cornice([a, b, c, d], CORNICE, { high: 0.75, out: 0.6, skin: "brown", style: "plain", closed: false });
    kit.band([a, b, c, d], STRING - 0.2, STRING + 0.12, 0.16, CARVED, { closed: false });
    // A small turret of stone hangs on either edge of the corner.
    for (const [x, y] of [b, c]) {
      kit.cylinder([x, y], STRING - 0.9, STRING - 0.45, 0.12, 0.36, { sides: 8, skin: CARVED });
      kit.cylinder([x, y], STRING - 0.45, STRING + 0.45, 0.36, 0.36, { sides: 8, skin: CARVED });
      kit.cylinder([x, y], STRING + 0.45, STRING + 1.05, 0.42, 0.05, { sides: 8, skin: CARVED });
    }
  });
}

// An opening with a round head, or a square one.
function pane(kit, p, x0, x1, y0, y1, round, skin = GLASS, out = 0.03) {
  const h = (x1 - x0) / 2, m = (x0 + x1) / 2, all = [p(x0, y0, out), p(x1, y0, out)];
  if (!round) all.push(p(x1, y1, out), p(x0, y1, out));
  else for (let i = 0; i <= 6; i++) all.push(p(m + h * Math.cos((Math.PI * i) / 6), y1 + h * Math.sin((Math.PI * i) / 6), out));
  kit.plane(all, skin);
}
// The sashes of a window, for the near eye.
function sashes(kit, p, x0, x1, y0, y1) {
  const mid = (y0 + y1) / 2, t = 0.06;
  kit.bar(p, x0, x0 + t, y0, y1, 0.07, FRAME, { ends: false });
  kit.bar(p, x1 - t, x1, y0, y1, 0.07, FRAME, { ends: false });
  kit.bar(p, x0, x1, y0, y0 + t, 0.07, FRAME, { ends: false });
  kit.bar(p, x0, x1, y1 - t, y1, 0.07, FRAME, { ends: false });
  kit.bar(p, x0, x1, mid - 0.04, mid + 0.04, 0.08, FRAME, { ends: false });
}
// A scroll of leaves: a line that curls in, from a stem at x, y.
function scroll(kit, p, x, y, r, way, up = 1, out = 0.1) {
  let last = null;
  for (let i = 0; i <= 9; i++) {
    const w = (i / 9) * 4.6, q = r * (1 - 0.72 * (i / 9)), at = [x + way * (r - q * Math.cos(w)), y + up * q * Math.sin(w)];
    if (last) {
      const l = Math.hypot(at[0] - last[0], at[1] - last[1]) || 1, n = [(-(at[1] - last[1]) / l) * 0.045, ((at[0] - last[0]) / l) * 0.045];
      const four = [p(last[0] - n[0], last[1] - n[1], out), p(at[0] - n[0], at[1] - n[1], out), p(at[0] + n[0], at[1] + n[1], out), p(last[0] + n[0], last[1] + n[1], out)];
      kit.plane(way * up > 0 ? four.reverse() : four, CARVED);
      kit.plane([...four].reverse(), CARVED);
    }
    last = at;
  }
}
function flower(kit, p, x, y, r, out = 0.12) {
  for (let i = 0; i < 8; i++) {
    const w = (Math.PI * i) / 4, at = (s, t) => p(x + r * s * Math.cos(w + t), y + r * s * Math.sin(w + t), out);
    kit.plane([at(0.15, 0), at(0.75, -0.3), at(1, 0), at(0.75, 0.3)], CARVED);
  }
}
// A panel carved with a flower between two scrolls.
function panel(kit, p, x0, x1, y0, y1) {
  kit.plane([p(x0, y0, 0.03), p(x1, y0, 0.03), p(x1, y1, 0.03), p(x0, y1, 0.03)], "plain/terracotta");
  kit.fine(() => {
    const m = (x0 + x1) / 2, y = (y0 + y1) / 2, r = (y1 - y0) * 0.42;
    flower(kit, p, m, y, r);
    for (const way of [-1, 1]) for (let x = r * 1.15, up = 1; x + 2 * r * 0.8 < (x1 - x0) / 2; x += r * 1.7, up = -up) scroll(kit, p, m + way * x, y, r * 0.85, way, up);
  });
}

function side(kit, a, b, bays, arcade, blind) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, 0);
  kit.wall(a, b, EAVE, kit.facade({ on: "brick", paint: "brick", trim: "sandstone", foot: "wall" }));
  bays.forEach(([l, r, windows], i) => {
    const x0 = l, x1 = r;
    FLOORS.forEach(([low, high], k) => {
      for (const [w0, w1] of windows) {
        pane(kit, p, w0, w1, low, high);
        kit.fine(() => sashes(kit, p, w0, w1, low, high));
      }
      // One stone lintel over the pair, one sill below it, and the carved panel between two floors.
      kit.bar(p, x0, x1, high, high + 0.22, 0.05, CARVED, { ends: false });
      kit.bar(p, x0, x1, low - 0.18, low, 0.1, CARVED, { ends: false });
      if (k) panel(kit, p, x0, x1, FLOORS[k - 1][1] + 0.26, low - 0.22);
    });
    panel(kit, p, x0, x1, FRIEZE, CORNICE);
    // Under the roof an arcade below a round panel, with a curved gable for each bay.
    const m = arcade[i], s = (r - l - 0.1) / m, q = Math.min(0.42, s * 0.36), mid = (l + r) / 2, half = (r - l) / 2 + 0.1;
    for (let j = 0; j < m; j++) {
      const x = l + 0.05 + (j + 0.5) * s, shut = blind[i] === j;
      pane(kit, p, x - q, x + q, SILL, SPRING, true, shut ? "brick/darkbrick" : GLASS);
      kit.fine(() => {
        kit.arch(a, b, { at: x, foot: SILL, wide: 2 * q, high: SPRING + q - SILL, thick: 0.12, out: 0.12, skin: CARVED, sides: 8, head: 0 });
        if (!shut) kit.bar(p, x - q, x + q, 19.25, 19.32, 0.07, FRAME, { ends: false });
      });
    }
    const rise = (x) => Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)), top = [], round = [];
    for (let j = 0; j <= 10; j++) {
      const x = mid + half * Math.cos((Math.PI * j) / 10);
      top.push([x, EAVE - 0.35 + (CROWN - EAVE + 0.35) * rise(x)]);
      round.push([mid + (x - mid) * 0.8, LUNETTE + (CROWN - 0.35 - LUNETTE) * rise(x)]);
    }
    kit.plane(top.map(([x, y]) => p(x, y, 0.06)), "ashlar/terracotta");
    kit.plane(top.map(([x, y]) => p(x, y, -0.3)).reverse(), "brick/brick");
    for (let j = 1; j < top.length; j++) kit.quad(p(...top[j], 0.06), p(...top[j - 1], 0.06), p(...top[j - 1], -0.3), p(...top[j], -0.3), CARVED);
    kit.plane(round.map(([x, y]) => p(x, y, 0.09)), "plain/terracotta");
    kit.fine(() => {
      const R = Math.min(0.5, (CROWN - LUNETTE) * 0.27);
      for (const way of [-1, 1]) scroll(kit, p, mid + way * 0.08, LUNETTE + 0.75, R, way, 1, 0.16), scroll(kit, p, mid + way * R * 1.6, LUNETTE + 0.42, R * 0.7, way, 1, 0.16);
    });
  });
  // Piers between the bays, with stone caps and a tapering post over the roof.
  const piers = [[0, bays[0][0]], ...bays.slice(1).map(([l], i) => [bays[i][1], l]), [bays.at(-1)[1], long]];
  for (const [x0, x1] of piers) {
    const x = (x0 + x1) / 2;
    kit.bar(p, x0, x1, STRING, FRIEZE, 0.14, "brick/brick", { under: false });
    kit.bar(p, x0, x1, FRIEZE - 0.7, CORNICE, 0.18, STONE, { top: false });
    kit.bar(p, x - 0.25, x + 0.25, CORNICE + 0.75, EAVE + 0.1, 0.16, STONE, { under: false });
    kit.post(p(x, 0, -0.05), EAVE, EAVE + 1.1, 0.42, STONE);
    kit.post(p(x, 0, -0.05), EAVE + 1.1, EAVE + 1.25, 0.56, CARVED);
  }
}

function corner(kit, a, b) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, 0), m = long / 2;
  kit.wall(a, b, EAVE, kit.facade({ on: "brick", paint: "brick", trim: "sandstone", foot: "wall" }));
  FLOORS.forEach(([low, high], k) => {
    pane(kit, p, m - 0.71, m + 0.71, low, high);
    kit.fine(() => sashes(kit, p, m - 0.71, m + 0.71, low, high));
    kit.bar(p, m - 0.9, m + 0.9, low - 0.2, low, 0.12, CARVED);
    if (k < 2) kit.bar(p, m - 0.9, m + 0.9, high, high + 0.24, 0.08, CARVED);
    if (k) panel(kit, p, m - 0.88, m + 0.88, FLOORS[k - 1][1] + 0.3, low - 0.24);
  });
  // The uppermost of the large windows has a carved round head in an arch of rough stones.
  pane(kit, p, m - 0.7, m + 0.7, 15.95, 15.97, true, "plain/terracotta", 0.05);
  kit.arch(a, b, { at: m, foot: 13.59, wide: 1.5, high: 3.2, thick: 0.42, out: 0.16, skin: STONE, sides: 10, head: 0 });
  kit.fine(() => { for (const x of [-0.5, 0, 0.5]) flower(kit, p, m + x * 0.8, 16.2, 0.18, 0.14); });
  kit.pediment(p(0, 0, 0).slice(0, 2), p(long, 0, 0).slice(0, 2), CORNICE + 0.7, 1.05, { out: 0.62, skin: "plain/brown" });
  for (const x of [-0.55, 0.55]) {
    pane(kit, p, m + x - 0.36, m + x + 0.36, SILL + 0.4, SPRING + 0.05, true);
    kit.arch(a, b, { at: m + x, foot: SILL + 0.4, wide: 0.72, high: 1.57, thick: 0.13, out: 0.12, skin: CARVED, sides: 8, head: 0 });
  }
  const top = [];
  for (let j = 0; j <= 10; j++) top.push([m + (m - 0.15) * Math.cos((Math.PI * j) / 10), EAVE - 0.4 + (CROWN + 0.3 - EAVE) * Math.sin((Math.PI * j) / 10)]);
  kit.plane(top.map(([x, y]) => p(x, y, 0.06)), "ashlar/terracotta");
  kit.plane(top.map(([x, y]) => p(x, y, -0.3)).reverse(), "brick/brick");
  kit.plane(top.map(([x, y]) => p(m + (x - m) * 0.72, LUNETTE + 0.25 + (y - EAVE + 0.4) * 1.35, 0.09)), "plain/terracotta");
  kit.fine(() => { for (const way of [-1, 1]) scroll(kit, p, m + way * 0.06, LUNETTE + 0.85, 0.42, way, 1, 0.16); });
  kit.bar(p, 0, long, 0, STRING - 0.2, 0.14, "rustic/sandstone", { top: false });
  // The door below, in a round arch, with the name of the owner over it.
  shopArch(kit, a, b, m, 1.9, 4.3);
  kit.letters("PALMER", p(m - 0.9, 0, 0).slice(0, 2), p(m + 0.9, 0, 0).slice(0, 2), STRING - 0.52, 0.3, { ink: "brown", out: 0.2 });
  kit.sign("HOTEL YORK", p(m - 1.2, 0, 0).slice(0, 2), p(m + 1.2, 0, 0).slice(0, 2), 9.0, 0.5, { ink: "white", board: "black", out: 0.2, font: 1 });
}

// A round arch of rough stones with glass in its head and a dark opening below.
function shopArch(kit, a, b, at, wide, high, door = true) {
  const p = kit.onWall(a, b, 0), h = wide / 2, spring = high - h;
  if (h < 1.6) pane(kit, p, at - h, at + h, 0.1, spring, true, GLASS, 0.17);
  else pane(kit, p, at - h, at + h, 0.1, high, false, GLASS, 0.17);
  if (door) kit.plane([p(at - 0.55, 0.05, 0.19), p(at + 0.55, 0.05, 0.19), p(at + 0.55, 2.5, 0.19), p(at - 0.55, 2.5, 0.19)], "plain/black");
  kit.bar(p, at - h, at + h, 2.75, 2.9, 0.24, FRAME, { ends: false });
  kit.arch(a, b, { at, foot: 0.1, wide, high: high - 0.1 + (h < 1.6 ? 0 : 0.45), thick: 0.6, out: 0.26, skin: STONE, sides: 10, ...(h < 1.6 ? { head: 0 } : { head: 1 }) });
}

function front(kit, a, b) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, 0);
  kit.bar(p, 0, long, 0, STRING - 0.2, 0.14, "rustic/sandstone", { top: false });
  for (const [at, wide, high] of [[1.9, 2.1, 4.5], [6.4, 4.2, 4.05], [10.9, 2, 4.5], [14.2, 1.5, 4.3]]) shopArch(kit, a, b, at, wide, high);
}
function pike(kit, a, b) {
  const p = kit.onWall(a, b, 0), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  kit.bar(p, 18.8, long, -0.6, STRING - 0.2, 0.14, "rustic/sandstone", { top: false });
  shopArch(kit, a, b, 20.65, 2.1, 4.4, false);
  for (const m of [5.1, 9, 12.88]) {
    pane(kit, p, m - 0.36, m + 0.36, 3.25, 4.15, true);
    kit.fine(() => kit.arch(a, b, { at: m, foot: 3.25, wide: 0.72, high: 1.26, thick: 0.2, out: 0.05, skin: "brick/darkbrick", sides: 6, head: 0 }));
  }
}
