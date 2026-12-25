// The files with which the walk begins, for main.js, which loads them, and for build.mjs, which
// gives them to the opening with their sizes.
export const FIRST_FILES = ["grounds.bin", "coast/base.bin", "coast/index.gz", "distance/shore.gz", "distance/ranges.gz", "distance/beacon.gz", "first/land.gz"];
export const PICTURES = ["distance/clouds.jpg", "roads.jpg"];
// The walk does without these: what each photograph shows, the weather and the stars.
export const EXTRAS = ["survey/sightings.gz", "distance/weather.gz", "distance/stars.gz"];
// Only a visit to a later year waits for these.
export const LATER_FILES = ["later/ground.gz", "later/city.gz"];
export const tileFile = (id) => "coast/" + id + ".bin";
// The one tile that is always there. See stream() in city.js.
export const gablesOf = ({ tiles }) => tileFile(tiles.find((id) => id.endsWith("_3")));
