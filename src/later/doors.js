// The houses that one can go into, all but the mill and the house of 1878, a bicycle that is
// there in all years, and a train that one can drive. Until somebody comes near only their doors are
// here, and what is within is not even fetched. See expect() in workplaces.js.
import { distance as toCourt } from "../courthouse/courtFloors.js";
import { SITE as COURT } from "../courthouse/courtPlan.js";
import { cover as sheets, exists as courtExists, spots as climbs, stands as courtStands } from "../courthouse/darkDoor.js";
import { distance as toExchange } from "../exchange/exchangeFloors.js";
import { stands as exchangeStands, stations as chairs } from "../exchange/exchangePlan.js";
import { SEEN, SITE, stands as trainStands } from "../express/expressDates.js";
import { cover, spots, stands as hotelStands } from "../hotel/darkDoor.js";
import { cover as gate, stands as lightStands } from "../lightworks/darkDoor.js";
import { distance as toLight } from "../lightworks/lightFloors.js";
import { COLD, stations as posts } from "../lightworks/lightPlan.js";
import { cover as boards, stands as millStands } from "../firstmill/darkDoor.js";
import { distance as toMill } from "../firstmill/firstFloors.js";
import { COLD as UNLIT, stations as benches } from "../firstmill/firstPlan.js";
import { distance as toHotel } from "../hotel/hotelFloors.js";
import { covers, stands as powerStands } from "../power/darkDoors.js";
import { distance as toPower } from "../power/powerFloors.js";
import { stations } from "../power/powerPlan.js";
import { inventory } from "../inventory.js";
import { when } from "../time.js";
import { covers as shades, stands as rowStands, leads as cylinders, eyepiece } from "../phonograph/darkDoors.js";
import { distance as toTower } from "../phonograph/towerFloors.js";
import { cover as closed, exists as schoolExists, spots as climbing, stands as schoolStands } from "../school/darkDoor.js";
import { distance as toSchool } from "../school/schoolFloors.js";
import { SITE as SCHOOL } from "../school/schoolPlan.js";
import { cover as shut, spots as sittings, stands as studioStands } from "../studio/darkDoor.js";
import { distance as toStudio } from "../studio/studioFloors.js";

// Metres from which one is fetched. The farthest thing that any of them draws is the front of
// the exchange, from 260 m.
export const NEAR = 500;
const ROOM = 160; // the same for the house with the tower, the gallery of Sammis, the court house and the school, of which nothing is drawn from beyond 40 m
const SHED = 300; // for the first mill, of which nothing is drawn from beyond 220 m
const LEANS = 130; // and that for a bicycle, in the years in which it is all that is there

export function doors(driver) {
  const { viewer, pose } = driver, { scene } = viewer;
  const near = (stands, distance, reach = NEAR) => () => (stands(when.now) || stands(when.goal)) && distance(pose.x, pose.y, pose.z) < reach;
  const powers = covers(scene), hotels = cover(scene), towers = shades(scene), studios = shut(scene), courts = sheets(scene), schools = closed(scene), lights = gate(scene), mills = boards(scene);
  // Tells whether the picture has changed.
  const show = (dark, stands) => () => dark.visible !== (dark.visible = stands(when.now));
  return [
    {
      name: "powerhouse", has: (id) => stations.some((s) => s.id === id),
      needed: near(powerStands, toPower), meanwhile: show(powers, powerStands),
      load: () => import("../power/tending.js"), make: ({ tending }) => ({ powerhouse: tending({ ...driver, dark: powers }) }),
    },
    {
      name: "lightworks", has: (id) => id === COLD || posts.some((s) => s.id === id),
      needed: near(lightStands, toLight), meanwhile: show(lights, lightStands),
      load: () => import("../lightworks/running.js"), make: ({ running }) => ({ lightworks: running({ ...driver, dark: lights }) }),
    },
    {
      name: "firstmill", has: (id) => id === UNLIT || benches.some((s) => s.id === id),
      needed: near(millStands, toMill, SHED), meanwhile: show(mills, millStands),
      load: () => import("../firstmill/running.js"), make: ({ running }) => ({ firstmill: running({ ...driver, dark: mills }) }),
    },
    {
      name: "exchange", has: (id) => chairs.some((s) => s.id === id),
      needed: near(exchangeStands, toExchange),
      load: () => import("../exchange/operating.js"), make: ({ operating }) => ({ exchange: operating(driver) }),
    },
    {
      // The counter in the same room, and the bicycle that leans on that corner in every year.
      // Whoever still carries a telegram needs it wherever they are.
      name: "telegraph", has: (id) => id === "telegraph",
      needed: () => near(exchangeStands, toExchange)() || near(() => true, toExchange, LEANS)() || !!(inventory.find("telegram") || inventory.find("receipt")),
      load: () => import("../telegraph/messenger.js"), make: ({ messenger }) => ({ telegraph: messenger(driver) }),
    },
    {
      name: "hotel", has: (id) => Object.hasOwn(spots, id),
      needed: near(hotelStands, toHotel), meanwhile: show(hotels, hotelStands),
      load: () => import("../hotel/visiting.js"), make: ({ visiting }) => ({ hotel: visiting({ ...driver, dark: hotels }) }),
    },
    {
      name: "phonograph", has: (id) => cylinders.includes(id) || id === eyepiece,
      needed: near(rowStands, toTower, ROOM), meanwhile: show(towers, rowStands),
      load: () => Promise.all([import("../phonograph/listening.js"), import("../phonograph/stargazing.js")]),
      make([{ listening }, { stargazing }]) {
        const phonograph = listening({ ...driver, dark: towers });
        return { phonograph, telescope: stargazing(driver, phonograph) };
      },
    },
    {
      name: "studio", has: (id) => Object.hasOwn(sittings, id),
      needed: near(studioStands, toStudio, ROOM), meanwhile: show(studios, studioStands),
      load: () => import("../studio/visiting.js"), make: ({ visiting }) => ({ studio: visiting({ ...driver, dark: studios }) }),
    },
    {
      name: "courthouse", has: (id) => Object.hasOwn(climbs, id),
      needed: near(courtStands, toCourt, ROOM), // Its sheets are high up against the sky, so they wait for the walls.
      meanwhile: show(courts, (year) => courtExists(year) && (viewer.later?.drawn(COURT.record) ?? true)),
      load: () => import("../courthouse/visiting.js"), make: ({ visiting }) => ({ courthouse: visiting({ ...driver, dark: courts }) }),
    },
    {
      name: "centralschool", has: (id) => Object.hasOwn(climbing, id),
      needed: near(schoolStands, toSchool, ROOM),
      meanwhile: show(schools, (year) => schoolExists(year) && (viewer.later?.drawn(SCHOOL.record) ?? true)),
      load: () => import("../school/visiting.js"), make: ({ visiting }) => ({ centralschool: visiting({ ...driver, dark: schools }) }),
    },
    {
      // It wants the tracks of the ground and the cars of the fleet, see main.js.
      name: "express", has: (id) => id === "express",
      needed: near(trainStands, (x, y) => Math.hypot(x - SITE[0], y - SITE[1]), SEEN),
      load: () => import("../express/driving.js"), make: ({ expressDriving }) => ({ express: expressDriving(driver) }),
    },
  ];
}
