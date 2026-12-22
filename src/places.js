import { path, residences } from "./itinerary.js";
import { onPoint, pointTrips } from "./peninsula.js";
import { walks } from "./walks.js";

// Named starting views for ?place= links, the map and the building register.
// Each one joins a walk so that Resume has a clear way back to the route:
//   walk   guided walk to rejoin, the main one if omitted
//   join   metres along that walk
//   via    waypoints from the route to the view, retraced in reverse
//   at     eye position, or stay on the route if omitted
//   look   yaw and pitch, in radians
//   photo  the comparison photograph to suggest
//   lens   the least horizontal field in degrees, and the tangent of half
//          the vertical field needed to frame the subject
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
  // Start on a public right of way and retrace the street or alley to Cherry.
  masonic: { walk: "cherry", join: 0, at: [-320,-553], look: [.61,.213], photo: "AM", lens: lens(48,78) },
  dispatch: { walk: "cherry", join: 48.22, via: [[-270.7,-595]], at: [-274,-600], look: [.95,.196],
    photo: "H", lens: lens(48,72) },
  butler: { walk: "cherry", join: 48.22, via: [[-270.7,-594]], at: [-253,-596], look: [.94,.116],
    photo: "AF", lens: lens(48,62) },
  block28: { walk: "cherry", join: 97.06, at: [-220,-538], look: [-2.44,.102], photo: "R", lens: lens(48,75) },
  jamesAlley: { walk: "cherry", join: 48.22, at: [-270.7,-591], look: [1.56,.112], photo: "AM", lens: lens(48,69) },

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

  // Views from the guided walks themselves.
  church: { join: 414, photo: "F" },
  school: { join: 242, photo: "AB" },
  gardens: { walk: "denny", gardens: true, look: [-1.54,-.073], photo: "V" },
  rainier: { walk: "denny", look: [-1.675,-.068], photo: "W" },
  sound: { walk: "inbound", look: [1.97,.035], photo: "B" },
};

// Side trips that rejoin the main walk at Mill and Commercial. As in
// pointTrips, positions and bearings follow the Mill Street grid.
const downtownTrips = {
  occidental: [[81,.2,.88,.18],"J"],
  pioneer: [[53,.2,.44,.068]],
  commercial: [[-1.85,-220.55,Math.PI/2+.0367,.062],"N"],
  newengland: [[2,-187,Math.atan2(17,-14),.20],"N"],
  store: [[0,-135,Math.atan2(8,-13),.24],"AN"],
  jennings: [[0,-138,Math.atan2(5,-14),.22],"AN"],
  bank: [[2,-95,Math.atan2(12,-13),.12],"AO"],
  // Return to the road via the open stairs before following the route.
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

export function findPlace(key, district) {
  if (fixed.has(key)) return fixed.get(key);
  if (key && walks.has(key)) return { walk: key };
  if (residences.has(key)) {
    const [x, y, yaw, pitch, join, photo, , via] = residences.get(key);
    return { walk: "denny", join, via, at: [x,y], look: [yaw,pitch], photo };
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
