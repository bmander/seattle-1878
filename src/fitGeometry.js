// Site-local metres. Yaw is relative to Mill Street. Fixed camera axes are
// right, up and forward in the original east/north/elevation convention.
import data from "../public/survey/architecture.json" with { type: "json" };
import sizes from "../public/survey/thumb/sizes.json" with { type: "json" };
export const { sites, angle, origin } = data;
const common = [
  "East shift",
  "North shift",
  "Floor shift",
  "Rotation",
  "East span",
  "North span",
  "Eave height",
  "Roof rise",
];
const factory = (s) => s === sites.S437;
export function fields(s) {
  if (factory(s)) return [...common, "Stack shift"];
  if (!s.spin) return common;
  const names = common.slice();
  names[4] = "Width";
  names[5] = "Depth";
  if (s.front)
    return [
      ...names.slice(0, 6),
      "Cornice height",
      s === sites.S138 ? "Arch spring" : "End skew",
      ...s.extra.map((a) => a[0]),
    ];
  if (s.bands) names.push("Upper sash", "Attic sash");
  return names;
}
// Keep previously exported drafts, applied fits and bookmarked walk previews usable.
export const upgrade = (s, p) => (factory(s) && Array.isArray(p) && p.length === 8 ? [...p, 0] : p);
export const storage = "sea1878.fit.v1.";
export const initial = (s) => [
  0,
  0,
  0,
  0,
  ...s.size,
  ...fields(s)
    .slice(8)
    .map(() => 0),
];
export const fixed = (s, i) => !!s.front && s.locks.includes(i);
export const bounds = (s) =>
  s.front
    ? [
        ...initial(s)
          .slice(0, 6)
          .map((v) => [v, v]),
        [s.size[2] - 0.7, s.size[2] + 0.7],
        s === sites.S138 ? [-0.24, 0.24] : fixed(s, 7) ? [0, 0] : [-1.45, 1.45],
        ...s.extra.map(([, lo, hi]) => [lo, hi]),
      ]
    : [
        [-6, 6],
        [-6, 6],
        [-1.8, 1.8],
        [-30, 30],
        ...s.size.map((v, i) => [v * (i === 3 ? 0.4 : 0.68), v * (i === 3 ? 2 : 1.32)]),
        ...(factory(s) ? [[-2.5, 5]] : []),
        ...(s.bands
          ? [
              [-0.35, 0.55],
              [-0.45, 0.45],
            ]
          : []),
      ];
export const valid = (s, p) =>
  Array.isArray(p) &&
  p.length === fields(s).length &&
  bounds(s).every(([a, b], i) => Number.isFinite(p[i]) && p[i] >= a && p[i] <= b);
const c = Math.cos(angle),
  d = Math.sin(angle);
export function world([u, v, z]) {
  return [origin[0] + u * c - v * d, origin[1] + u * d + v * c, z];
}
export function local([x, y, z]) {
  x -= origin[0];
  y -= origin[1];
  return [c * x + d * y, c * y - d * x, z];
}
export function transform(s, p) {
  const [u, v, z] = s.center,
    [L, W, H, R] = s.size;
  // Undo each building's original bearing before scaling its own axes.
  // The translation controls remain parallel to Mill and Commercial.
  const spin = s.spin || 0,
    co = Math.cos(spin),
    si = Math.sin(spin);
  const a = spin + (p[3] * Math.PI) / 180,
    C = Math.cos(a),
    S = Math.sin(a);
  return ([x, y, h], band) => {
    const i = (((x - u) * co + (y - v) * si) * p[4]) / L,
      j = (((y - v) * co - (x - u) * si) * p[5]) / W;
    // Chimney shafts follow the ridge, retaining their extension above it.
    const k = h - z;
    if (s.front) {
      // A shear along the lot leaves the side lot lines and street width
      // alone. Above-grade heights scale about the existing threshold.
      const bank = s === sites.S138;
      const offset = bank ? p[8] * Math.max(0, (-W / 2 - j) / 0.53) : p[8] + (p[7] * i) / L;
      const spring =
        bank && j < -W / 2 + 1
          ? p[7] * Math.max(0, Math.min(1, (k - 0.61) / 2.53, (4.48 - k) / 0.42))
          : 0;
      const hFit = k <= 0 ? k : (k * p[6]) / H;
      return [x - offset * si, y + offset * co, z + hFit + spring + (band === undefined ? 0 : p[band])];
    }
    const height =
      k < 0
        ? k
        : k <= H
          ? (k * p[6]) / H
          : p[6] + Math.min(1, (k - H) / R) * p[7] + Math.max(0, k - H - R);
    // soap_works.py builds the battered shaft as a single sleeve between
    // the plinth and the neck. Translate all the neck and crown rings as
    // a unit, leaving the flue opening, parapet, walls and foot intact.
    const extension = factory(s) && h > s.points["Chimney cap"][2] - 2.6 ? p[8] : 0;
    return [
      u + p[0] + i * C - j * S,
      v + p[1] + i * S + j * C,
      z + p[2] + height + extension + (band === undefined ? 0 : p[band]),
    ];
  };
}
export function camera(q) {
  const [w, h] = sizes[q.letter];
  const f = 0.5 / Math.tan((Math.PI * q.fov) / 360);
  function project(pt) {
    const [X, Y, Z] = world(pt).map((n, i) => n - q.cam[i]);
    const [a, b, r] = q.axes.map((t) => t[0] * X + t[1] * Y + t[2] * Z);
    return r <= 0.05 ? null : [w * (0.5 + (f * a) / r), h * (0.5 - (f * q.aspect * b) / r)];
  }
  return { ...q, w, h, project };
}
export function projection(s, p, q) {
  const move = transform(s, p);
  return Object.fromEntries(
    Object.entries(s.points).map(([k, v]) => [k, q.project(move(v, s.bands?.[k]))]),
  );
}
export const within = (q, pt) => !!pt && pt[0] >= 0 && pt[0] <= q.w && pt[1] >= 0 && pt[1] <= q.h;
export function coverage(s, p, q) {
  const pts = Object.values(projection(s, p, q)).filter(Boolean);
  if (!pts.length) return null;
  const x = pts.map((t) => t[0]),
    y = pts.map((t) => t[1]);
  const box = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
  const [l, t, r, b] = box;
  if (l >= q.w || t >= q.h || r <= 0 || b <= 0) return null;
  return { box, span: Math.min(q.w, r) - Math.max(0, l), partial: l < 0 || t < 0 || r > q.w || b > q.h };
}
export function newDraft(id, views) {
  const site = sites[id],
    obs = {};
  for (const [letter, picks] of Object.entries(site.picks || {}))
    obs[letter] = Object.fromEntries(Object.entries(picks).map(([key, xy]) => [key, [...xy, true]]));
  if (id === "S432")
    for (const q of views)
      if (["AW", "AX"].includes(q.letter)) {
        for (const m of q.marks)
          if (Object.hasOwn(site.points, m.name)) {
            (obs[q.letter] ??= {})[m.name] = [
              Math.round(m.obs[0] * q.w),
              Math.round(m.obs[1] * q.h),
              true,
            ];
          }
      }
  return {
    schema: 1,
    id,
    base: site.size,
    params: initial(site),
    locked: fields(site).map((_, i) => (factory(site) && i === 8) || !!site.locks?.includes(i)),
    checks: [...(site.checks || [])],
    normalize: !!site.picks,
    obs,
  };
}
export function validateDraft(record, views) {
  const s = sites[record?.id];
  if (
    factory(s) &&
    Array.isArray(record.params) &&
    record.params.length === 8 &&
    Array.isArray(record.locked) &&
    record.locked.length === 8
  )
    record = { ...record, params: upgrade(s, record.params), locked: [...record.locked, true] };
  if (
    !Object.hasOwn(sites, record?.id) ||
    record.schema !== 1 ||
    (record.normalize !== undefined && typeof record.normalize !== "boolean") ||
    !valid(s, record.params) ||
    JSON.stringify(s.size) !== JSON.stringify(record.base) ||
    !record.obs ||
    typeof record.obs !== "object" ||
    Array.isArray(record.obs) ||
    !Array.isArray(record.locked) ||
    record.locked.length !== fields(s).length ||
    record.locked.some((b, i) => typeof b !== "boolean" || (fixed(s, i) && !b))
  )
    throw Error("Incompatible building or parameters");
  const checks = record.checks ?? [];
  if (
    !Array.isArray(checks) ||
    checks.some((l) => !views.some((q) => q.letter === l)) ||
    new Set(checks).size !== checks.length
  )
    throw Error("Invalid check photographs");
  // Preserve hand-edited roof measurements in earlier S072 drafts. Three
  // landmarks belonged to the silhouette in F and no longer exist on the wall.
  const retired = record.id === "S072" ? ["Crown", "Left jamb", "Right jamb"] : [];
  for (const [l, row] of Object.entries(record.obs)) {
    const q = views.find((q) => q.letter === l);
    if (!q || !row || typeof row !== "object" || Array.isArray(row))
      throw Error("Unknown camera or invalid picks");
    if (retired.some(name => Object.hasOwn(row, name))) {
      const picks = { ...row };
      for (const name of retired) delete picks[name];
      record = { ...record, obs: { ...record.obs, [l]: picks } };
    }
    for (const [name, pt] of Object.entries(record.obs[l])) {
      if (
        !Object.hasOwn(s.points, name) ||
        !Array.isArray(pt) ||
        pt.length !== 3 ||
        !Number.isFinite(pt[0]) ||
        !Number.isFinite(pt[1]) ||
        !within(q, pt) ||
        typeof pt[2] !== "boolean"
      )
        throw Error("Invalid pick in " + l);
    }
  }
  return record;
}
