import { newDraft, sites, initial, bounds, fixed, transform } from "./fitGeometry.js";

// Each observation is in its own scan's native pixels. An absent observation
// contributes nothing, even when the camera sees the predicted position.
export function measures(draft, views, p = draft.params) {
  const s = sites[draft.id],
    move = transform(s, p),
    rows = [];
  for (const q of views) {
    for (const [key, [x, y, enabled]] of Object.entries(draft.obs[q.letter] || {})) {
      const xy = q.project(move(s.points[key], s.bands?.[key]));
      const delta = xy ? [xy[0] - x, xy[1] - y] : [1e5, 1e5];
      const check = !!draft.checks?.includes(q.letter);
      rows.push({
        letter: q.letter,
        key,
        enabled,
        check,
        use: enabled && !check,
        delta,
        error: Math.hypot(...delta),
      });
    }
  }
  return rows;
}
export function rms(rows, include = (r) => r.use) {
  const used = rows.filter(include);
  return used.length ? Math.sqrt(used.reduce((t, r) => t + r.error ** 2, 0) / used.length) : null;
}
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
function solve(A, b) {
  // Partial pivoting on the small damped normal system.
  const m = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < m.length; i++) {
    let j = i;
    for (let k = i + 1; k < m.length; k++) if (Math.abs(m[k][i]) > Math.abs(m[j][i])) j = k;
    [m[j], m[i]] = [m[i], m[j]];
    m[i] = m[i].map((x) => x / m[i][i]);
    for (let k = 0; k < m.length; k++)
      if (k !== i) {
        const f = m[k][i];
        m[k] = m[k].map((x, l) => x - f * m[i][l]);
      }
  }
  return m.map((r) => r.at(-1));
}
export function fit(draft, views) {
  const site = sites[draft.id],
    base = initial(site),
    limits = bounds(site);
  const ids = base.map((_, i) => i).filter((i) => !draft.locked[i] && !fixed(site, i));
  const sigma = [1.5, 1.5, 0.6, 6, 1.8, 1.4, 0.75, 0.6, site.bands ? 0.32 : 1.5, 0.3];
  if (site.front) sigma.splice(6, 4, 0.36, 0.58, 0.65, 0.44, 0.44);
  const picks = views
    .filter((q) => !draft.checks?.includes(q.letter))
    .flatMap((q) =>
      Object.entries(draft.obs[q.letter] || {})
        .filter(([, v]) => v[2])
        .map(([key, xy]) => [q, site.points[key], xy, site.bands?.[key]]),
    );
  if (!picks.length || !ids.length) return draft.params.slice();
  function residuals(p) {
    const move = transform(site, p),
      out = [];
    for (const [q, pt, [x, y], band] of picks) {
      const v = q.project(move(pt, band));
      if (!v) return null;
      // Equalize errors expressed as a fraction of each scan’s width.
      const scale = draft.normalize ? 900 / q.w : 1;
      out.push((v[0] - x) * scale, (v[1] - y) * scale);
    }
    // A mild prior keeps a one-view fit from drifting along the viewing ray.
    for (const i of ids) out.push(((p[i] - base[i]) * 2) / sigma[i]);
    return out;
  }
  const cost = (r) =>
    r
      ? r.reduce((s, x, i) => s + (i < 2 * picks.length ? 32 * (Math.hypot(1, x / 4) - 1) : x * x), 0)
      : Infinity;
  let p = draft.params.slice(),
    lambda = 0.003;
  for (let k = 0; k < 28; k++) {
    const r = residuals(p);
    if (!r) break;
    const w = r.map((x, i) => (i < 2 * picks.length ? 1 / Math.hypot(1, x / 4) : 1));
    const J = ids.map((i) => {
      const next = p.slice();
      next[i] += 0.0001;
      return (residuals(next) || r).map((x, j) => (x - r[j]) * 1e4);
    });
    const weighted = J.map((col) => col.map((v, i) => v * w[i]));
    const A = weighted.map((col, i) => J.map((j, l) => dot(col, j) * (i === l ? 1 + lambda : 1)));
    const step = solve(
      A,
      weighted.map((col) => -dot(col, r)),
    );
    const next = p.slice();
    for (const [j, i] of ids.entries())
      next[i] = Math.max(limits[i][0], Math.min(limits[i][1], p[i] + step[j]));
    if (cost(residuals(next)) < cost(r)) {
      p = next;
      lambda = Math.max(1e-7, lambda * 0.35);
      if (Math.max(...step.map(Math.abs)) < 1e-6) break;
    } else if ((lambda *= 8) > 1e8) break;
  }
  return p;
}

// Start free parameters from their prior on every split. A check view must
// not influence the fit through a previous solution, even with sparse data.
export function refit(draft, views) {
  const params = initial(sites[draft.id]).map((v, i) => (draft.locked[i] ? draft.params[i] : v));
  return fit({ ...draft, params }, views);
}

// Recompute from the same observations and held-out views as the individual
// downloads. Neighbors never supply measurements to the active building.
export function streetFits(views) {
  return Object.fromEntries(
    Object.entries(sites)
      .filter(([, s]) => s.front)
      .map(([id]) => [id, refit(newDraft(id, views), views)]),
  );
}

// Different scans and lens settings can still share one optical center.
// Include check views in this diagnostic, never in the normal equations.
export function sharedCenters(rows, views) {
  const enabled = new Set(rows.filter((r) => r.enabled).map((r) => r.letter));
  const groups = new Map();
  for (const { letter, cam } of views) {
    if (!enabled.has(letter)) continue;
    const key = cam.join(",");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(letter);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}
