import { onPoint, pointTrips } from "./peninsula.js";
import { boardwalkPath, cherry, denny, path, point, total, wharfPath } from "./streetLines.js";

// The numbered landmarks between the university and the mill, by metres along
// that line, with the yaw and pitch that face each one, and the building that has
// to stand for it to be there. Keys 1–8 and ?stop=.
export const landmarks = [
  [0, "Territorial University", "S370", -0.13, 0.215],
  [101, "Dexter Horton Home", "S371", -0.37, 0.32],
  [242, "Public School", "S000", -0.695, 0.246],
  [414, "Brown Church", "S001", 2.31, 0.176],
  [635, "Front Street", null, -1.57, 0.03],
  [755, "Front Street shops", "S385", -1.39, 0.055],
  [903, "Pioneer Place", null, 2.35, 0.1],
  [total, "Yesler’s Mill", "S099", 2.1, 0.247],
].map(([metres, name, site, ...look]) => ({ name, site, at: point(metres), look, photo: "A" }));

// Where a visit without a link begins: on Denny Hill, at the camera of photograph CP and looking
// the same way, south over the town and the bay. The entry shows that photograph. The lens is
// closer than that of the walk, so that the photograph takes three fifths of the height of a wide
// screen, or the width of a narrow one.
export const threshold = { at: [-161.988, 566.173], look: [-1.5695, -0.06063], lens: { least: 36, tangent: 0.32 }, photo: "CP" };

// The street lines that lead to the views, with the photograph to suggest
// where a view names none.
const lines = {
  main: { points: () => path, photo: "A" },
  denny: { points: () => denny, photo: "U" },
  cherry: { points: () => cherry },
  wharf: { points: wharfPath, photo: "D" },
  boards: { points: boardwalkPath, photo: "X" },
};

// Eye-level views north of the campus: position, yaw, pitch, metres along the
// Denny Hill line, photograph, heading and the way there from the line.
const bluffApproach = [[-211,185],[-305,188],[-310,179],[-312,154]];
const senecaApproach = [...bluffApproach,[-313,54],[-314,-75],[-325,-75],[-364,-75],[-372,-66]];
export const residences = new Map([
  ["seneca", [-372,-66,.12,.2,507.47,"B","Seneca Street landing",senecaApproach]],
  ["northwharf", [-404,-113,.875,.073,507.47,"AY","North wharf warehouse",
    [...senecaApproach,[-373.6,-81],[-373.6,-113]]]],
  ["bluff", [-320.8,154,3.55,-.267,507.47,"AY","Front Street bluff",bluffApproach]],
  ["strand", [-400,122,-1.59,-.045,507.47,"AC","Beach below Front Street",
    [...bluffApproach,[-325,154],[-333,154],[-345,141],[-351,140],[-363,150],[-379,137],[-391,139],[-399,144],[-399,130]]]],
  ["arthur", [-310.75, 141.2, .335, .244, 507.47, "AR", "A. A. Denny residence", [[-211,185],[-305,188],[-310,179]]]],
  ["union", [-65.8, 184.6, 0.893, 0.117, 507.47, "X", "Union Street"]],
  ["cottages", [-52.62, 223, -1.54, 0.12, 507.47, "Y", "Cottage yards", [[-52.51, 185]]]],
  ["pike", [-204.5, 311, -0.786, 0.16, 291.4, "V", "Pike Street cottage"]],
  ["gable", [-126, 312, -2.11, 0.195, 369.7, "X", "Pike & Third"]],
  ["third", [-111, 167, -0.67, 0.197, 525, "X", "Third Avenue"]],
  ["lowersecond", [-212.7, 121, -0.705, 0.118, 282.4, "V", "Second below Union"]],
  ["second", [-210, 278, -0.4, 0.16, 282.4, "Z", "Second Avenue"]],
  ["doublehouse", [-302.4,531.5,.375,.293,62.05,"G","Front Street double house",[[-287,515],[-301,514]]]],
  ["stewart", [-243.7,524.1,1.009,.34,62.05,"G","Second and Stewart"]],
  ["stewartrow", [-290,515,.56,.25,62.05,"AY","Stewart Street uphill"]],
  ["hip", [-211, 492, -0.73, 0.19, 104.7, "Z", "Denny Hill"]],
]);

// Named starting views for ?place= links, the map and the building register.
//   at     eye position, or the point on the line if omitted
//   look   yaw and pitch, in radians
//   photo  the comparison photograph to suggest
//   lens   the least horizontal field in degrees, and the tangent of half
//          the vertical field needed to frame the subject
// The rest is the way there on foot, which the tests walk both ways:
//   line   street line to start from, the main one if omitted
//   join   metres along that line, its start if omitted
//   via    waypoints from the line to the view
const lens = (least, field) => ({ least, tangent: Math.tan(field * Math.PI / 360) / 1.5 });

// Along Front Street, east on Columbia to the houses and churches.
const COLUMBIA = [-315,-405];
function columbia(x, y, yaw, pitch, framing) {
  // Down Second to the views south of Columbia: the engine house stands on the way.
  const corner = y < -420 ? [[x,-405]] : [];
  return { join: 609, via: [COLUMBIA,...corner,[x,y]], at: [x,y], look: [yaw,pitch], photo: "S", lens: framing };
}
// Along Front Street, east on Marion.
function marion(x, y, yaw, pitch, photo) {
  return { join: 609, via: [[-315,-316],[x,-316],[x,y]], at: [x,y], look: [yaw,pitch], photo };
}
const thirdAtMadison = [-131,-202];

const views = {
  // Reached from Cherry by a public right of way.
  masonic: { line: "cherry", join: 0, at: [-320,-553], look: [.61,.213], photo: "AM", lens: lens(48,78) },
  dispatch: { line: "cherry", join: 48.22, via: [[-270.7,-595]], at: [-274,-600], look: [.95,.196],
    photo: "H", lens: lens(48,72) },
  butler: { line: "cherry", join: 48.22, via: [[-270.7,-594]], at: [-253,-596], look: [.94,.116],
    photo: "AF", lens: lens(48,62) },
  block28: { line: "cherry", join: 97.06, at: [-220,-538], look: [-2.44,.102], photo: "R", lens: lens(48,75) },
  jamesAlley: { line: "cherry", join: 48.22, at: [-270.7,-591], look: [1.56,.112], photo: "AM", lens: lens(48,69) },

  southColumbia: columbia(-217.4,-416.2,-.69,.205,lens(55,65)),
  methodist: columbia(-226,-427,-.65,.306,lens(55,66)),
  whiteChurch: columbia(-225,-445.4,0,.359,lens(55,70)),
  churchRow: columbia(-225.8,-442,.18,.18,lens(55,86)),
  columbiaHill: columbia(-176,-417.4,-.82,.285,lens(55,72)),
  columbia: columbia(-314,-405,.31,.15),
  columbiaUpper: columbia(-224,-404,2.81,-.07),
  columbiaWalk: columbia(-235,-406,.23,.178,{ least: 46, tangent: .35 }),
  stacy: columbia(-217.7,-415.1,.94,.25,{ least: 46, tangent: .35 }),

  marion4: marion(-291,-282,.48,.20,"AZ"),
  marion6: marion(-287,-316,.89,.24,"F"),
  marion7: marion(-253,-316,.76,.35,"BA"),
  marion68: marion(-315,-323,-.5,.18,"F"),

  dennyhome: { join: 609, via: [[-315,-303],[-314,-295]], at: [-312.8,-292], look: [.54,-.10], photo: "AZ" },
  brotherhood: { join: 609, via: [[-315,-303]], at: [-310,-303], look: [2.61,.17], photo: "A" },
  baxter: { join: 609, via: [[-315.4,-251]], at: [-308.4,-248.5], look: [2.49,.17], photo: "F" },
  madison: { join: 294, via: [thirdAtMadison,[-131,-214],[-171,-214]], at: [-194,-214],
    look: [.64,.26], photo: "F" },
  house5: { join: 294, via: [thirdAtMadison], at: [-131.2,-195.5], look: [-2.07,.168], photo: "AB" },
  house5shed: { join: 294, via: [thirdAtMadison,[-131,-214],[-151,-214]], at: [-154,-202],
    look: [-.39,.397], photo: "AB" },
  house5porch: { join: 294, via: [thirdAtMadison,[-131,-214]], at: [-152,-220], look: [.89,.302], photo: "F" },
  plymouth: { join: 414, via: [[-217,-115]], at: [-211.2,-110], look: [.625,.49], photo: "V" },

  // Views from the street lines themselves.
  church: { join: 414, look: [2.31,.176], photo: "F" },
  school: { join: 242, look: [-.695,.246], photo: "AB" },
  denny: { line: "denny", look: [-1.465,-.091] },
  summit: { line: "denny", join: Infinity, look: [2.82,.08] },
  gardens: { line: "denny", look: [-1.54,-.073], photo: "V" },
  rainier: { line: "denny", look: [-1.675,-.068], photo: "W" },
  cherry: { line: "cherry", look: [-.008,.094] },
  downhill: { line: "cherry", join: Infinity, look: [3.122,-.11] },
  columbiahill: { join: 609, via: [[-315,-303],[-314,-411]], at: [-302,-411.5], look: [0,.085], photo: "S" },
  // Down Fourth from the top of Cherry, to the trestle on Jefferson.
  gulch: { line: "cherry", join: Infinity, via: [[-24,-507.8],[-25,-600],[-23,-691]], at: [4,-692.3], look: [.42,-.2], photo: "T" },
  boards: { line: "boards", look: [-.01,-.125] },
  backboards: { line: "boards", join: Infinity, look: [1.583,-.125] },
  wharf: { line: "wharf", look: [2.1,.215] },
  inbound: { line: "wharf", join: Infinity, look: [-2.098,-.045] },
  sound: { line: "wharf", join: Infinity, look: [1.97,.035], photo: "B" },
  // Up the stairs of the gallery, in through the open bays of the mill and onto the
  // stile over the rolls. The log slip lies on the other side, round the east end.
  mill: { line: "wharf", join: 34.94, via: [[-427.34,-537.97],[-430.81,-535.6],[-428.33,-531.97],[-431.39,-529.88],[-431.02,-526.5],[-429.8,-524.7],[-426.57,-526.9]],
    at: [-424.48,-523.82], look: [-1.2,-.17], photo: "D" },
  logslip: { line: "wharf", join: 3.04, via: [[-392.53,-543.53],[-392.63,-542.98],[-395,-541.12],[-395.58,-538.07],[-395.12,-536.68],[-416.59,-519.88],[-416.8,-518.77],[-427.27,-511.76]],
    at: [-427.98,-507.65], look: [2.4,-.1], photo: "D" },
};

// Side trips from Mill and Commercial. As in
// pointTrips, positions and bearings follow the Mill Street grid.
const downtownTrips = {
  occidental: [[81,.2,.88,.18],"J"],
  pioneer: [[53,.2,.44,.068]],
  commercial: [[-1.85,-220.55,Math.PI/2+.0367,.062],"N"],
  newengland: [[2,-187,Math.atan2(17,-14),.20],"N"],
  store: [[0,-135,Math.atan2(8,-13),.24],"AN"],
  jennings: [[0,-138,Math.atan2(5,-14),.22],"AN"],
  bank: [[2,-95,Math.atan2(12,-13),.12],"AO"],
  // Up the open stairs from the road.
  arcade: [[7.7,-84,Math.PI/2,.02],"M",[[0,-83.5],[7.7,-83.5]]],
  arlington: [[-1,-185,Math.atan2(-20,18),.20],"AL"],
  brunswick: [[-5,-179,Math.atan2(29,14),.23],"N"],
  millrow: [[58.5,5.6,Math.atan2(-16.2,10.5),.145],"I"],
  westmill: [[39,3.9,Math.atan2(-14.8,-5.2),.115],"K"],
  millcorner: [[28,8,Math.atan2(-19,-9),.218],"K"],
  millwest: [[50,2.8,Math.atan2(-13.4,-5.35),.10],"E"],
  sfhotel: [[5.5,-219,Math.atan2(10.4,-16.2),.235],"AH"],
  corner: [[-9,-.35,-.43,.17]],
};
const trips = new Map(Object.entries({ ...downtownTrips, ...pointTrips }));
const fixed = new Map(Object.entries(views));

function describe(key, district) {
  if (fixed.has(key)) return fixed.get(key);
  if (residences.has(key)) {
    const [x, y, yaw, pitch, join, photo, , via] = residences.get(key);
    return { line: "denny", join, via, at: [x,y], look: [yaw,pitch], photo };
  }
  if (!trips.has(key)) return;
  const [[u, v, yaw, pitch], photo, via = []] = trips.get(key);
  const { origin, angle } = district;
  const [, , join] = path.find(([x, y]) => Math.hypot(x - origin[0], y - origin[1]) < 0.1);
  return {
    join,
    via: via.map((p) => onPoint(district, p)),
    at: onPoint(district, [u,v]),
    look: [angle + yaw, pitch],
    photo,
  };
}

// The view behind a name, with the way there on foot as a list of points.
export function findPlace(key, city) {
  const place = describe(key, city.place);
  if (!place) return;
  const line = lines[place.line ?? "main"];
  const start = point(place.join ?? 0, line.points(city));
  const { at = start, look, lens, photo = line.photo, via = [] } = place;
  return { at, look, lens, photo, way: [start, ...via, at] };
}

// The places that the map finds by name, besides the landmarks.
export const placeNames = [
  ["wharf", "Yesler’s Wharf"], ["denny", "Denny Hill ↓"], ["union", "Union Street"], ["arthur", "A. A. Denny house"], ["bluff", "Front Street bluff"],
  ["strand", "Beach below Front"], ["seneca", "Seneca landing"], ["northwharf", "North wharf"], ["cottages", "Cottage yards"],
  ["gardens", "University slope"], ["lowersecond", "Second below Union"], ["rainier", "Mount Rainier"], ["sound", "Elliott Bay"],
  ["summit", "Denny Hill ↑"], ["boards", "Pike boardwalk"], ["pike", "Pike cottage"], ["gable", "Pike & Third"], ["cherry", "Cherry uphill"],
  ["downhill", "Cherry downhill"], ["columbiahill", "Columbia uphill"], ["gulch", "The Gulch on Jefferson"], ["millrow", "Mill Street shops"],
  ["goodhelp", "Our Lady of Good Help"], ["rockery", "Parish garden & creek"], ["gascove", "Gas Cove · creek mouth"],
  ["uppermain", "Upper Main Street"], ["southschool", "South School"], ["coveyard", "Gas Cove shore"], ["gasworks", "Seattle Gas Light works"],
  ["millhill", "White gable on Mill"], ["millwest", "West gable"], ["westmill", "Mill Street west"], ["millcorner", "Corner awning"],
  ["pioneer", "Occidental Hotel"], ["corner", "Mill & Commercial"], ["lava", "Lava Beds"], ["millgable", "South Second at Mill"],
  ["smithy", "Blacksmith shop"], ["whitehouse", "South Second gables"], ["commercial", "Commercial Street"], ["arcade", "East boardwalk"],
  ["bank", "Horton bank"], ["newengland", "New England House"], ["brunswick", "Brunswick Hotel"], ["arlington", "Arlington House"],
  ["sfhotel", "San Francisco Hotel"], ["peninsula", "Jackson landing"], ["jackson", "Jackson Street"], ["mainroofs", "Main Street roofs"],
  ["stable", "Plummer stable?"], ["stablefront", "Wagon entrance"], ["soap", "Soap factory"], ["soapmain", "Factory from Main"],
  ["oldhouse", "Old dwelling"], ["plummer", "Plummer home"], ["plummerwalk", "Occidental grove"], ["yards", "South yards"], ["beach", "Tidal beach"],
  ["king", "King Street"], ["depot", "Freight depot"], ["works", "Sash & door works"], ["rail", "Coal trestle"], ["coal", "Outer coal wharf"],
  ["felker", "Felker House"], ["veranda", "Felker veranda"], ["felkerwest", "West gable by the bay"],
];

// The buildings whose names the map shows from afar, the first of them first.
export const prominent = [
  "S370", // Territorial University
  "S099", // Yesler’s steam mill
  "S141", // Occidental Hotel
  "S202", // Yesler Hall
  "S000", // Third Avenue schoolhouse
  "S260", // A. A. Denny residence
  "S012", // First Presbyterian Church
  "S002", // Plymouth Church
  "S063", // Occidental Brotherhood Building
  "S218", // First Methodist Episcopal Church
  "LC0004", // McNaught mansion
  "S371", // Dexter Horton home
  "S219", // Baptist church
  "R267", // Arlington House
  "S127", // Brunswick Hotel
  "S398", // New England House
  "LC0003", // Stacy mansion
  "LH0007", // Central School of 1883
  "S139", // San Francisco Store
  "S441", // Dr. G. A. Weed house · later John Leary
  "S217", // C. C. Terry home
];
