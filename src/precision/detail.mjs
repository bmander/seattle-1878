// How much of what one sees at a building was made for that building. A model of its own counts by
// its parts, see parts.mjs. A stock house counts by what its record says of it alone: a wing, a
// porch, a colour that somebody read. What a rule or a guess adds counts for nothing.
const many = (v) => (Array.isArray(v) ? v.length : v ? 1 : 0);
const seen = (word) => ["photograph", "photo", "view", "print", "text"].includes(word);

// What the evidence of a record is. The landmarks name their sources instead.
export function evidenceOf(r) {
  if (r.evidence) return r.evidence;
  const sources = [].concat(r.sources ?? []).join(" "), plan = /Sanborn/.test(sources), photo = /photograph|https?:/.test(sources), koch = /Koch/.test(sources);
  const at = plan ? "map" : photo ? "photograph" : koch ? "print" : "guess";
  return { place: at, size: at === "print" ? "guess" : at, shape: photo ? "photograph" : koch ? "print" : "guess" };
}

// `r` is a record of data/later/records/ or of data/houses/.
export function facts(r) {
  const e = evidenceOf(r), shape = seen(e.shape), plan = e.size !== "guess" && e.size !== "type", guessed = [].concat(r.guessed ?? []).join("; ");
  const sure = (field, words = field) => r[field] !== undefined && !new RegExp(`\\b(${words})`, "i").test(guessed);
  let n = plan ? 1 : 0;
  // Of a house on an insurance map the storeys, the walls and the shape of the plan are known.
  if ((plan || shape) && sure("storeys")) n++;
  if (plan || shape) n += many(r.wings) + (many(r.porches) || (r.porch && r.porch !== "none" && sure("porch") ? 1 : 0)) + many(r.shop);
  if (sure("walls") && r.walls !== "frame") n++;
  for (const field of ["bays", "towers", "stack", "openings", "blank"]) if (sure(field)) n += many(r[field]);
  if (shape) {
    for (const field of ["roof", "ridge", "door", "steps", "style", "front", "columns", "crown", "lantern"]) if (sure(field)) n++;
    if (sure("chimneys")) n += many(r.chimneys);
    if (sure("paint", "paint|colou?r")) n++;
    if (sure("trim", "trim|paint|colou?r")) n++;
  }
  for (const field of ["sign", "title", "wall", "rise", "balcony", "basement", "piles", "clip", "tall"]) if (r[field] && sure(field, field === "wall" || field === "rise" ? `${field}\\b|heights?` : field)) n++;
  return n;
}

// A model that many buildings share says little of each. One whose looks nobody knows says nothing.
export function detailOf(record, parts, shared = 1) {
  const known = facts(record);
  return record.model && seen(evidenceOf(record).shape) ? Math.max(known, Math.round(parts / shared)) : known;
}

// What is usual for a building of a size among those with a model of their own, from [area, details].
export function usual(models) {
  const sorted = [...models].sort((a, b) => a[0] - b[0]), wide = Math.min(41, sorted.length);
  return (area) => {
    let i = sorted.findIndex(([a]) => a >= area);
    if (i < 0) i = sorted.length;
    const from = Math.max(0, Math.min(sorted.length - wide, i - (wide >> 1)));
    return sorted.slice(from, from + wide).map(([, n]) => n).sort((a, b) => a - b)[wide >> 1];
  };
}
