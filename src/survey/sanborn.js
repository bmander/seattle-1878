// The Sanborn maps as Web Mercator tiles of 512 pixels, for the map and for the building register.
export const editions = [1884, 1888, 1893];
// The sheets reach over so many tiles at zoom 16. They come with the walk, as do the blocks
// along Commercial Street at zoom 17. Closer views are fetched from the archive.
export const ALL = { west: 10496, east: 10499, north: 22886, south: 22890 };
export const LOCAL = { west: 20993, east: 20997, north: 45772, south: 45779 };
export const ARCHIVE = "https://storage.googleapis.com/seatimemap/";
// The map of Harris is the only paper map from before 1878. seattle/maps/harris.py has drawn it anew.
export const harris = { text: "S. C. Harris, 1875, redrawn from the print in the Seattle Public Library", url: "https://spl.contentdm.oclc.org/digital/collection/p16118coll2/id/77" };
export const credits = { text: "Historical maps via bmander.com/seamap", url: "https://bmander.com/seamap" };
