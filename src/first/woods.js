// The forest that covered the hill in 1856 and all of the point in 1851, and the year in which each place was opened.
// The curves are guesses. data/first/ground.json says what they rest on.
const { max, min, hypot, floor } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));

// Metres from a line [x, y, x, y].
function gap(x, y, [a, b, c, d]) {
  const u = c - a, v = d - b, t = clamp(((x - a) * u + (y - b) * v) / (u * u + v * v));
  return hypot(x - a - t * u, y - b - t * v);
}

// Metres from the shore to the edge of the woods in January 1856, by y.
const EDGE = [[-940, 100], [-860, 90], [-770, 68], [-640, 80], [-595, 100], [-560, 115], [-510, 85], [-470, 5], [-400, 0]];
const DEEP = 600, SLOW = 12.5, NORTH = 7, LAST_CUT = 1870.5, CAMPUS = [-19, 2, 128, 113, 1861.2];
// Edges of the forest that photographs show, by y as [y, x]: that of 1859 in AF and AE, which AV of 1865 has
// hardly farther out, and that of 1869 in AG, which X and BP of 1872 have at the same place. Y of the autumn of
// 1874 and BK of January 1875 still show the forest behind it, and in V and BT of June 1878 the ridge has dead
// trunks and brush. Nobody knows how it went in between. Here it goes from the town outward.
const FIRST = [[-600, 10], [-569, 29], [-535, 50], [-490, 19], [-460, -20], [-380, -37], [-343, -36], [-288, -48], [-238, -72]];
const WALL = [[-900, 106], [-838, 170], [-702, 200], [-410, 119], [-312, 139], [-248, 180], [-174, 194], [-148, 320], [-82, 300]];
const HELD = 1875, WENT = 1, BACK = 260, STOOD = 1865.7, FELL = 3.4;
// The foot of the forest on Denny Hill in BI of 1869, by x as [x, y]. X and AR of 1872 have open ground there.
const HILL = [[-500, 284], [-422, 287], [-370, 304], [-314, 331], [-255, 353], [-187, 396], [-119, 420], [10, 560], [60, 620]];
const HILL_ON = 1870.2, UP = 330;
export const GONE = HELD + WENT + 2.4;
const along = (v, line) => v > line[0][0] && v < line.at(-1)[0];
function edge(y, line = EDGE) {
  for (let i = 1; i < line.length; i++) if (y <= line[i][0]) {
    const [a, p] = line[i - 1], [b, q] = line[i];
    return p + (q - p) * clamp((y - a) / (b - a));
  }
  return line.at(-1)[1];
}
// The cemetery that is now Denny Park and the wagon road to it, cut through the woods in 1864:
// from, to and metres to each side. The road is that of data/glover/ground_town.json.
const CUT = [[190.5, 1331.6, 220.7, 1378.7, 56], [-186.5, 1509.8, -129, 1484.7, 9], [-129, 1484.7, 174.4, 1375.2, 9]], CUT_ON = 1864;
export function opened(x, y) {
  const far = (x + 325 - edge(y)) / DEEP;
  let year = far < 0 ? 1853 : min(LAST_CUT, 1856 + SLOW * min(1, far) ** 0.8 + NORTH * clamp((y + 450) / 900));
  if (along(y, FIRST) && x < edge(y, WALL)) {
    const was = edge(y, FIRST);
    if (x > was) year = STOOD + (FELL * (x - was)) / (edge(y, WALL) - was);
    else if (y < -455) year = min(year, 1859.3);
  }
  if (along(y, WALL) && x > edge(y, WALL)) year = HELD + WENT * min(1, (x - edge(y, WALL)) / BACK);
  if (along(x, HILL) && y > edge(x, HILL)) year = HILL_ON + FELL * min(1, (y - edge(x, HILL)) / UP);
  // The grounds of the university were cleared in the spring of 1861.
  const [a, b, w, d, at] = CAMPUS;
  if (Math.abs(x - a) < w && Math.abs(y - b) < d) year = min(year, at);
  if (y > 1100 && CUT.some((q) => gap(x, y, q) < q[4])) year = min(year, CUT_ON);
  return year;
}
// The clearings around the lone houses of 1854 in the woods across the bay, as [x, y, reach, year].
// They are records BY0004 to BY0006, and how wide each was is a guess.
export const LONE = [[-3838, -2745, 34, 1853.7], [-4080, -4150, 34, 1853.3], [-4042, -4462, 34, 1853.1]];
export const lone = (x, y) => LONE.find(([a, b, r]) => hypot(x - a, y - b) < r)?.[3];
const f = (v) => (Number.isInteger(v) ? v + "." : String(v));
// The same on the graphics card: how far the streets and yards of a place have come, from 0
// in the forest to 1. All are there by GONE.
const lineGLSL = (name, line) => `float ${name}(float v){
 float e=${f(line[0][1])};
${line.slice(1).map(([b, q], i) => ` e=mix(e,${f(q)},clamp((v-(${f(line[i][0])}))/${f(b - line[i][0])},0.,1.));`).join("\n")}
 return e;
}
`;
const alongGLSL = (v, line) => `${v}>${f(line[0][0])}&&${v}<${f(line.at(-1)[0])}`;
export const openedGLSL = `
${lineGLSL("shoreEdge", EDGE)}${lineGLSL("firstEdge", FIRST)}${lineGLSL("wallEdge", WALL)}${lineGLSL("hillEdge", HILL)}
float settling(vec2 at){
 float y=at.y,far=(at.x+325.-shoreEdge(y))/${f(DEEP)};
 float open=far<0.?1853.:min(${f(LAST_CUT)},1856.+${f(SLOW)}*pow(min(1.,far),.8)+${f(NORTH)}*clamp((y+450.)/900.,0.,1.));
 float wall=wallEdge(y),was=firstEdge(y),hill=hillEdge(at.x);
 if(${alongGLSL("y", FIRST)}&&at.x<wall){
  if(at.x>was)open=${f(STOOD)}+${f(FELL)}*(at.x-was)/(wall-was);
  else if(y<-455.)open=min(open,1859.3);
 }
 if(${alongGLSL("y", WALL)}&&at.x>wall)open=${f(HELD)}+${f(WENT)}*min(1.,(at.x-wall)/${f(BACK)});
 if(${alongGLSL("at.x", HILL)}&&y>hill)open=${f(HILL_ON)}+${f(FELL)}*min(1.,(y-hill)/${f(UP)});
 if(abs(at.x-(${f(CAMPUS[0])}))<${f(CAMPUS[2])}&&abs(y-${f(CAMPUS[1])})<${f(CAMPUS[3])})open=min(open,${f(CAMPUS[4])});
 if(y>1100.){
${CUT.map(([a, b, c, d, r]) => `  if(length(at-vec2(${f(a)},${f(b)})-vec2(${f(c - a)},${f(d - b)})*clamp(dot(at-vec2(${f(a)},${f(b)}),vec2(${f(c - a)},${f(d - b)}))/${f((c - a) ** 2 + (d - b) ** 2)},0.,1.))<${f(r)})open=min(open,${f(CUT_ON)});`).join("\n")}
 }
 return smoothstep(.2,2.4,today-open);
}
`;

// Every fir as [x, y, z, height, the year in which it fell]. top(x, y) is the ground, and
// houses are [x, y, reach, year].
export function woods({ places, trails, ground, tall: [low, high] }, top, houses) {
  let seed = 1856;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const size = Math.sqrt(ground), list = [];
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

// The forest that the settlers of 1852 to 1855 cut, on the point and close behind the shore.
// David Denny found it unbroken in September 1851. Catharine Blaine
// wrote in December 1853 that the town was mostly in the woods still, and in August 1854 that
// it was stumpy. Trees fall for the houses first, homes as [x, y, reach, year], then from the
// mill and from Maynard's ground outward. Rows like those above, and brush lower than 4 m.
// dry(x, y) is false on the beach, in the marsh and where the village stood.
export function firstCut({ ground, tall: [low, high] }, top, dry, homes, later) {
  let seed = 1851;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const size = Math.sqrt(ground), list = [], cells = new Map(), key = (x, y) => floor(x / 8) + "," + floor(y / 8);
  for (const [x, y] of later) cells.set(key(x, y), true);
  const cut = [[-361, -552], [-446, -742], [-250, -500]];
  for (let Y = -1000; Y < 740; Y += size) for (let X = -640; X < 265; X += size) {
    const x = floor((X + rand() * size) * 10) / 10, y = floor((Y + rand() * size) * 10) / 10, share = rand(), chance = rand(), under = rand();
    let end = 1853.15 + 0.011 * min(...cut.map(([a, b]) => hypot(x - a, y - b))) + 1.1 * (chance - 0.2);
    for (const [a, b, r, year] of homes) if (hypot(x - a, y - b) < r) end = min(end, year - 0.1);
    // Where the forest of 1856 stands on, only the ground of a house is cut.
    if (opened(x, y) >= 1856.2 && !homes.some(([a, b, r, year]) => year < 1856.2 && hypot(x - a, y - b) < r)) continue;
    end = floor(100 * min(1855.9, max(1852.25, end))) / 100;
    if (!dry(x, y)) continue;
    const z = floor(top(x, y) * 100 - 25) / 100;
    if (!cells.has(key(x, y))) list.push([x, y, z, floor(10 * (low + (high - low) * (0.75 * share + 0.25 * chance))) / 10, end]);
    // Salmonberry, salal and fern between them.
    if (under < 0.55) {
      const a = floor((x + 3 + 3 * share) * 10) / 10, b = floor((y - 2 - 3 * chance) * 10) / 10;
      if (dry(a, b)) list.push([a, b, floor(top(a, b) * 100 - 10) / 100, floor(10 * (1.1 + 1.6 * under + share)) / 10, end]);
    }
  }
  return list;
}
