// The files with which the walk begins, for main.js, which loads them, and for build.mjs, which
// gives them to the entry with their sizes.
export const FIRST_FILES = ["grounds.bin", "coast/base.bin", "coast/index.gz", "distance/shore.gz", "distance/ranges.gz", "distance/beacon.gz", "distance/flats.gz", "distance/alki.gz", "first/land.gz"];
// Those of them that make the ground of 1878 as one walks on it, see first/townFrom.js, and the ground before that.
export const TOWN_FILES = ["grounds.bin", "coast/index.gz", "distance/beacon.gz", "distance/shore.gz", "distance/flats.gz", "distance/alki.gz"], LAND_FILE = "first/land.gz";
// What was gone by REBUILT, for an earlier year only. See halves.js.
export const GONE_FILE = "coast/gone.bin";
export const PICTURES = ["distance/clouds.jpg", "roads.jpg"];
// The walk does without these. The weather comes with the first files, since it changes all the light.
export const WEATHER = "distance/weather.gz", STARS = "distance/stars.gz", MOON = "distance/moon.jpg";
// The face of the moon four times as large, which only the telescope asks for.
export const MOON_CLOSE = "distance/moon-close.jpg";
// What the observers of the weather wrote down, which a click on the sign of the weather asks for.
export const DIARIES = "distance/diaries.gz";
// What each photograph shows, which only a panel, a photograph or the map asks for.
export const SIGHTINGS = "survey/sightings.gz";
// Where the old maps show a building, which the panel of a building asks for. See survey/oldMaps.js.
export const OLD_MAPS = "survey/maps.gz";
// The map of 1875 as lines, for whoever chooses it. See atlas/harris.js.
export const HARRIS = "coast/harris.gz";
// Only a visit to a later year waits for these.
export const STREETS_FILE = "later/streets.json";
// What the houses with a model are from afar, see later/rough.js.
export const FAR_FILE = "later/far.gz";
export const LATER_FILES = ["later/ground.gz", "later/city.gz", FAR_FILE, STREETS_FILE];
// What the build has worked out of them, see src/later/ground/known.js. Its version is in later/streets.json too.
export const knownFile = (version) => "later/known.gz?v=" + version;
// Streets that the build has made, in the squares of plan.js. later/streets.json has their
// version and their names. STREETS is how many metres around the eye the page fetches them, and
// farther off only what is in the view.
export const STREETS = 400;
export const nameOf = ({ i, j }) => i + "_" + j;
export const streetFile = (name, version) => `later/streets/${name}.gz?v=${version}`;
// How far [x, y] is from a square of so many metres.
export const apartFrom = ([i, j], size, x, y) => Math.hypot(Math.max(0, Math.abs((i + 0.5) * size - x) - size / 2), Math.max(0, Math.abs((j + 0.5) * size - y) - size / 2));
// The square itself as [west, south, east, north], with a margin around it.
export const roomFrom = ([i, j], size, margin = 0) => [i * size - margin, j * size - margin, (i + 1) * size + margin, (j + 1) * size + margin];
export const streetsFrom = (names, size, [x, y]) => names.filter((name) => apartFrom(name.split("_").map(Number), size, x, y) <= STREETS);
export const tileFile = (id) => "coast/" + id + ".bin";
// The one tile that is always there. See stream() in city.js.
export const gablesOf = ({ tiles }) => tileFile(tiles.find((id) => id.endsWith("_3")));
