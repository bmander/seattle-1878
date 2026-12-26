// The houses after 1878 that one can go into. Until somebody comes near only their doors are
// here, and what is within is not even fetched. See expect() in workplaces.js.
import { distance as toExchange } from "../exchange/exchangeFloors.js";
import { END, START, stations as chairs } from "../exchange/exchangePlan.js";
import { cover, spots, stands as hotelStands } from "../hotel/darkDoor.js";
import { distance as toHotel } from "../hotel/hotelFloors.js";
import { covers, stands as powerStands } from "../power/darkDoors.js";
import { distance as toPower } from "../power/powerFloors.js";
import { stations } from "../power/powerPlan.js";
import { inventory } from "../inventory.js";
import { when } from "../time.js";
import { covers as shades, stands as rowStands, station as victrola } from "../victrola/darkDoors.js";
import { distance as toTower } from "../victrola/towerFloors.js";

// Metres from which one is fetched. The farthest thing that any of them draws is the front of
// the exchange, from 260 m.
export const NEAR = 500;
const ROOM = 160; // the same for the house with the tower, of which nothing is drawn from beyond 40 m

export function doors(driver) {
  const { viewer: { scene }, pose } = driver;
  const near = (stands, distance, far = NEAR) => () => (stands(when.now) || stands(when.goal)) && distance(pose.x, pose.y, pose.z) < far;
  const powers = covers(scene), hotels = cover(scene), towers = shades(scene);
  const show = (dark, stands) => () => (dark.visible = stands(when.now));
  return [
    {
      name: "powerhouse", has: (id) => stations.some((s) => s.id === id),
      needed: near(powerStands, toPower), meanwhile: show(powers, powerStands),
      load: () => import("../power/tending.js"), make: ({ tending }) => ({ powerhouse: tending({ ...driver, dark: powers }) }),
    },
    {
      name: "exchange", has: (id) => chairs.some((s) => s.id === id),
      needed: near((year) => year >= START && year < END, toExchange),
      load: () => import("../exchange/operating.js"), make: ({ operating }) => ({ exchange: operating(driver) }),
    },
    {
      // The counter in the same room. Whoever still carries a telegram needs it wherever they are.
      name: "telegraph", has: (id) => id === "telegraph",
      needed: () => near((year) => year >= START && year < END, toExchange)() || !!(inventory.find("telegram") || inventory.find("receipt")),
      load: () => import("../telegraph/messenger.js"), make: ({ messenger }) => ({ telegraph: messenger(driver) }),
    },
    {
      name: "hotel", has: (id) => Object.hasOwn(spots, id),
      needed: near(hotelStands, toHotel), meanwhile: show(hotels, hotelStands),
      load: () => import("../hotel/visiting.js"), make: ({ visiting }) => ({ hotel: visiting({ ...driver, dark: hotels }) }),
    },
    {
      name: "victrola", has: (id) => id === victrola,
      needed: near(rowStands, toTower, ROOM), meanwhile: show(towers, rowStands),
      load: () => import("../victrola/listening.js"), make: ({ listening }) => ({ victrola: listening({ ...driver, dark: towers }) }),
    },
  ];
}
