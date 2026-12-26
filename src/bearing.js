// Bearings, for the compass and for whoever needs them ahead of three.js. In degrees.

// Geographic bearing of the walking grid’s positive X axis, which is turned by 32.5 degrees.
export const gridBearing = 90 - 32.5;
const winds = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"];
// The compass point nearest to a bearing.
export const wind = (bearing) => winds[((Math.round(bearing / 45) % 8) + 8) % 8];
