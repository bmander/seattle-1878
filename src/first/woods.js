// The forest that covered the hill in 1856, and the year in which each place was opened.
// The curves are guesses. data/first/ground.json says what they rest on.
const { max, min, hypot, floor } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));

// Metres from the shore to the edge of the woods in January 1856, by y.
const EDGE = [[-940, 100], [-860, 90], [-770, 68], [-640, 80], [-595, 100], [-560, 115], [-510, 85], [-470, 5], [-400, 0]];
const DEEP = 600, SLOW = 12.5, NORTH = 7, LAST_CUT = 1870.5, CAMPUS = [-19, 2, 128, 113, 1861.2];
function edge(y) {
  for (let i = 1; i < EDGE.length; i++) if (y <= EDGE[i][0]) {
    const [a, p] = EDGE[i - 1], [b, q] = EDGE[i];
    return p + (q - p) * clamp((y - a) / (b - a));
  }
  return EDGE.at(-1)[1];
}
export function opened(x, y) {
  const far = (x + 325 - edge(y)) / DEEP;
  let year = far < 0 ? 1853 : min(LAST_CUT, 1856 + SLOW * min(1, far) ** 0.8 + NORTH * clamp((y + 450) / 900));
  // The grounds of the university were cleared in the spring of 1861.
  const [a, b, w, d, at] = CAMPUS;
  if (Math.abs(x - a) < w && Math.abs(y - b) < d) year = min(year, at);
  return year;
}
const f = (v) => (Number.isInteger(v) ? v + "." : String(v));
// The same on the graphics card: how far the streets and yards of a place have come, from 0
// in the forest to 1. All are there by 1873.
export const openedGLSL = `
float settling(vec2 at){
 float y=at.y,e=${f(EDGE[0][1])};
${EDGE.slice(1).map(([b, q], i) => ` e=mix(e,${f(q)},clamp((y-(${f(EDGE[i][0])}))/${f(b - EDGE[i][0])},0.,1.));`).join("\n")}
 float far=(at.x+325.-e)/${f(DEEP)};
 float open=far<0.?1853.:min(${f(LAST_CUT)},1856.+${f(SLOW)}*pow(min(1.,far),.8)+${f(NORTH)}*clamp((y+450.)/900.,0.,1.));
 if(abs(at.x-(${f(CAMPUS[0])}))<${f(CAMPUS[2])}&&abs(y-${f(CAMPUS[1])})<${f(CAMPUS[3])})open=min(open,${f(CAMPUS[4])});
 return smoothstep(.2,2.4,today-open);
}
`;

// Every fir as [x, y, z, height, the year in which it fell]. top(x, y) is the ground, and
// houses are [x, y, reach, year].
export function woods({ places, trails, ground, tall: [low, high] }, top, houses) {
  let seed = 1856;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const size = Math.sqrt(ground), list = [];
  const gap = (x, y, [a, b, c, d]) => {
    const u = c - a, v = d - b, t = clamp(((x - a) * u + (y - b) * v) / (u * u + v * v));
    return hypot(x - a - t * u, y - b - t * v);
  };
  for (let Y = -940; Y < 740; Y += size) for (let X = -342; X < 265; X += size) {
    const x = floor((X + rand() * size) * 10) / 10, y = floor((Y + rand() * size) * 10) / 10, share = rand(), chance = rand();
    let end = opened(x, y) + 0.9 * (chance - 0.5);
    if (end < 1856.2) continue;
    if (places.some(([a, b, r]) => hypot(x - a, y - b) < r) || trails.some((t) => gap(x, y, t) < t[4])) continue;
    for (const [a, b, r, year] of houses) if (hypot(x - a, y - b) < r) end = min(end, year - 0.4);
    if (end < 1856.2) continue;
    const z = top(x, y);
    // None on the beach, on its bank and in the marsh.
    if (!(z > -48.6) || !(top(x - 6, y) > z - 4.5)) continue;
    list.push([x, y, floor(z * 100 - 25) / 100, floor(10 * (low + (high - low) * (0.75 * share + 0.25 * chance))) / 10, floor(end * 100) / 100]);
  }
  return list;
}
