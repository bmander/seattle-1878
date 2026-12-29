// The train of the Northern Pacific beside its depot, and when one can drive it. This is all that the
// walk needs to know before somebody comes near. The rest is in expressPlan.js.
export const RECORD = "R-northern"; // in data/later/fleet.json
export const SITE = [-464, -435], SEEN = 180; // metres from which the engine is fetched. The opening looks on from farther off
// From the day the train first stands here until the tracks in the street are laid anew.
const START = 1889.9, END = 1893.4;
export const NOON = 1890.95; // the date of Koch's view, for a link that names no other
export const stands = (year) => year >= START && year < END;
