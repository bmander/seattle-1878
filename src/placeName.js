import { residences } from "./itinerary.js";

const near = (value, centre, reach) => Math.abs(value - centre) < reach;
const between = (value, low, high) => value > low && value < high;

// The heading for a position on the ground, in scene metres. Small places
// come first, then streets, then the wider district.
export function placeName({ x, y, z }, terrain, onBoards = false) {
  if (terrain.onPier(x, y))
    return x < -564 ? "Wharf end" : x < -479 ? "Yesler’s Wharf" : "Yesler’s Mill";
  if (between(y, 300, 460) && x < -345 && terrain.coalWharf(x, y) !== null)
    return x < -478 ? "Pike Street coal wharf" : "Coal incline at Pike";
  const wharf = x < -380 && y < -530 ? terrain.local(x, y) : null;
  if (wharf && terrain.planks(...wharf) !== null) {
    if (wharf[0] > -126) return "Behind Commercial Street";
    return wharf[1] > -90 ? "Harrington & Smith’s Wharf" : "Wharf south of Washington Street";
  }
  if (terrain.outland?.beyond(x, y)) return outskirts(x, y, terrain);
  if (between(x, -218, -171) && between(y, -116, -84)) return "Plymouth Church";
  if (between(x, -341, -304) && between(y, -314, -279)) return "Front near Marion";
  if (between(x, -339, -306) && between(y, -254, -221)) return "Front & Madison";
  if (onBoards)
    return y > 303 ? "Pike boardwalk" : y > 290 ? "Pike & Third" : y > 206 ? "Third Avenue" : "Union Street";
  for (const [u, v, , , , , label] of residences.values())
    if (Math.hypot(u - x, v - y) < 4) return label;
  if (x < -325 && between(y, -389, -302) && z < -51) return "Beach below Front Street";
  if (x < -319 && between(y, 12, 290))
    return z < -51 ? "Beach below Front Street" : "Front Street bluff";
  if (x < -324 && y >= -119 && y <= 4)
    return y < -67 ? "North wharf" : "Foot of Seneca Street";
  if (y > 59) return northOfCampus(x, y);
  if (x >= -325 && x < 65 && between(y, -519, -493)) return cherryStreet(x);
  if (between(x, -308, 56) && between(y, -584, -425)) return "First Hill";
  if (Math.hypot(x + 137.63, y + 207.36) < 17) return "House 5 · Third near Madison";
  return (y < -550 && millDistrict(terrain, x, y)) || mainWalk(x, y);
}

// The streets beyond the surveyed town by their names, the open ground by its district.
const crossings = new Set(["Mill Street to the Hill", "Railway to Lake Union", "Lane off Pike"]);
const avenues = /^(West|Front|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth)$/;
function outskirts(x, y, { streets = [], local }) {
  const here = streets
    .map(({ name, points }) => ({
      name: name.replace(/ \d$/, ""),
      far: Math.min(...points.slice(1).map(([a, b], i) => {
        const [c, d] = points[i], u = a - c, v = b - d;
        const t = Math.max(0, Math.min(1, ((x - c) * u + (y - d) * v) / (u * u + v * v)));
        return Math.hypot(x - c - t * u, y - d - t * v);
      })),
    }))
    .filter((s) => s.far < 11)
    .sort((a, b) => a.far - b.far);
  const avenue = here.find((s) => avenues.test(s.name)), across = here.find((s) => !avenues.test(s.name));
  if (avenue && across && !crossings.has(across.name)) return `${avenue.name} & ${across.name}`;
  if (across?.name === "Railway to Lake Union") return "Coal railway to Lake Union";
  if (across?.name === "Mill Street to the Hill") return "Upper Mill Street";
  if (across) return crossings.has(across.name) ? across.name : `${across.name} Street`;
  if (avenue) return `${avenue.name} Street`;
  if (x < -325 && between(y, 304, 440)) return "Shore at Pike";
  const [u, v] = local(x, y);
  if (y < -944) {
    if (y > -1168 && x < 78) return u > 404 && between(v, -345, -262) ? "Seattle Gas Light works" : "South of Main Street";
    return x < 20 ? "Beach below Beacon Hill" : "Beacon Hill";
  }
  if (x > 155) return y < -40 ? "First Hill" : y < 200 ? "East of the University" : "Woods toward Lake Union";
  return x < -160 || y > 900 ? "Belltown" : "Denny Hill";
}

function northOfCampus(x, y) {
  if (y > 480) return "Denny Hill";
  if (y > 417) return "Pine Street";
  if (y > 352) return "Foot of Denny Hill";
  if (y > 302) return "Pike Street";
  if (y > 199) return "Pike valley";
  if (y > 171) return "Union Street";
  return "University Hill";
}

function cherryStreet(x) {
  if (x < -310) return "Front & Cherry";
  if (near(x, -222, 10)) return "Second & Cherry";
  if (near(x, -122, 10)) return "Third & Cherry";
  if (near(x, -25, 10)) return "Fourth & Cherry";
  return "Cherry Street";
}

// South of Mill Street, in metres east (u) and north (v) of Mill & Commercial.
function millDistrict(terrain, x, y) {
  const [u, v] = terrain.local(x, y);
  if (u < -42 && v < -334 || u < -145 && v < -285) return "Coal trestle";
  if (v < -383 && u < 10) return "Sash & Door Factory";
  if (v < -350) return u > 46 ? "Railway yard" : "King Street";
  if (u < -58 && v < -284) return "Tidal beach";
  if (u < -56 && v < -264) return "Jackson Street landing";
  if (u < -31 && between(v, -330, -290)) return "Felker House";
  if (u >= 91 && u < 135) {
    if (between(v, -196, -177.25)) return "Main and South Second";
    if (v >= -184 && v < -156) return "Main · probable Plummer stable";
    if (u >= 92 && v >= -222 && v < -184) return "Main · probable soap factory";
  }
  if (u > 42 && u <= 108 && v > -205 && v <= -147) return "Main and South Second";
  if (u > 404 && between(v, -345, -262)) return "Seattle Gas Light works";
  if (between(u, 518, 574) && between(v, -228, -179)) return "Main · South School";
  if (u > 108 && near(v, -189, 10.1)) return "Main Street";
  if (between(u, 283, 305) && v >= -179 && v < -96) return "Third · below the church";
  if (u >= 380 && u <= 401 && between(v, -250, -99)) return "Road to the gas works";
  if (between(u, 358, 518) && between(v, -179, -99)) return "Above Main Street";
  if (u > 303 && between(v, -288, -188)) return "Gas Cove";
  if (u > 86 && between(v, -277, -254)) return "Plummer home · Jackson";
  if (u > 235 && v <= -102 && terrain.nearCreek(x, y, 25))
    return v < -185 ? "Gas Cove" : "Creek below the church";
  if (u > 86 && v >= -254 && v <= -215) return "Occidental grove";
  if (between(v, -290, -268)) return "Jackson Street";
  if (between(u, -28, -6) && between(v, -222, -199)) return "San Francisco Hotel";
  if (near(u, 0, 42) && v < -15) return "Commercial Street";
  if (near(u, 0, 16) && near(v, 0, 16)) return "Mill & Commercial";
  if (u >= 42 && u < 112 && v >= -12 && v < 44) return "Pioneer Place";
  if (between(u, 78, 125) && v < -318) return "Plank street · South Second";
  if (u >= 42 && u <= 139 && v < -12) return "Lava Beds · South Second";
  if (between(u, 270, 366) && between(v, -105, -22)) {
    if (v < -82) return "Washington Street";
    return u > 328 ? "The parish garden" : "Our Lady of Good Help";
  }
  if (u > 520 && near(v, 0, 36)) return "Mill & South Seventh";
  if (u > 220 && near(v, 0, 20)) return "Mill Street hill";
  if (u > 15 && near(v, 0, 15)) return "Mill Street";
}

// From the university down to Front Street and south to the mill.
function mainWalk(x, y) {
  if (y > -48) return x > -72 ? "Territorial University" : "Dexter Horton Home";
  if (y > -124) return "University Hill";
  if (y > -217) return "Public School";
  if (y > -270) return x > -193 ? "Below the schoolhouse" : "Brown Church";
  if (y > -312) return "The Hillside";
  if (x > -308) return "Descent to Front Street";
  if (y > -401) return "Front Street";
  if (y > -556) return "Front Street shops";
  return x > -394 ? "Mill Street" : "Yesler’s Mill";
}
