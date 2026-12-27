// Where the sun, the moon and the stars stand over Seattle. A time is a day, counted from
// the first of the slider, and an hour of that day by the sun: noon is when it stands
// highest. The clocks of the town went by it as well, to within a quarter of an hour.
import { gridBearing } from "./coords.js";

export const YEAR = 365.2425;
const RAD = Math.PI / 180, { sin, cos, asin, acos, atan2, floor } = Math;
const LAT = 47.608, LNG = -122.334, TILT = 23.44, OLD_TILT = 23.439 * RAD;
export const latitude = LAT * RAD;
const S = sin(latitude), C = cos(latitude);

export const declination = (day) => TILT * sin((2 * Math.PI * ((((day % YEAR) + YEAR) % YEAR) - 80.5)) / YEAR);

// A direction by its height and its bearing from north over east, in the axes of the scene.
const turn = gridBearing * RAD, ST = sin(turn), CT = cos(turn);
const inScene = (east, up, north) => [east * ST + north * CT, up, east * CT - north * ST];
export function way(alt, az) {
  const east = cos(alt * RAD) * sin(az * RAD), north = cos(alt * RAD) * cos(az * RAD);
  return inScene(east, sin(alt * RAD), north);
}
// Height and bearing in degrees of what has a declination and an hour angle.
function stand(dec, angle) {
  const d = dec * RAD, h = angle * RAD;
  const up = S * sin(d) + C * cos(d) * cos(h), north = C * sin(d) - S * cos(d) * cos(h), east = -cos(d) * sin(h);
  return { alt: asin(Math.max(-1, Math.min(1, up))) / RAD, az: (atan2(east, north) / RAD + 360) % 360 };
}
export const sunWith = (dec, hour) => stand(dec, (hour - 12) * 15);
export const sunAt = (day, hour) => sunWith(declination(floor(day) + 0.5), hour);
// The height by a day with its hour as the fraction, like when.at.
export const heightAt = (at) => sunAt(at, (at - floor(at)) * 24).alt;

// The hour at which the sun passes a height before or after noon, or comes closest to it.
export function hourAt(day, alt, after) {
  const d = declination(floor(day) + 0.5) * RAD;
  const h = acos(Math.max(-1, Math.min(1, (sin(alt * RAD) - S * sin(d)) / (C * cos(d))))) / RAD / 15;
  return after ? 12 + h : 12 - h;
}
export const sunrise = (day) => hourAt(day, -0.83, false);
export const sunset = (day) => hourAt(day, -0.83, true);

// The light of an hour, whatever the season: before or after noon, and how high the sun is.
// By day that is a share of its height at noon, in the dusk down to 12 degrees below the
// horizon it is the height itself, and beyond a share of the way to midnight. So an evening
// stays an evening when the date moves from May to December, and only the clock differs.
const DARK = -12;
// Its height at noon and at midnight.
const reach = (day) => { const dec = declination(floor(day) + 0.5); return [90 - LAT + dec, dec - 90 + LAT]; };
export function lightAt(day, hour) {
  const [high, low] = reach(day), { alt } = sunAt(day, hour);
  return { after: hour >= 12, level: alt >= 0 ? alt / high : alt > DARK ? alt / -DARK : -1 - (alt - DARK) / (low - DARK) };
}
export function hourOf(day, { after, level }) {
  const [high, low] = reach(day);
  return hourAt(day, level >= 0 ? level * high : level > -1 ? level * -DARK : DARK - (level + 1) * (low - DARK), after);
}

// Days since noon of 1 January 2000 in Greenwich. 1851 began 2397123.5 days into the Julian count.
const since2000 = (day, hour) => 2397123.5 + floor(day) + (hour - LNG / 15) / 24 - 2451545;
const sidereal = (n) => 280.4606 + 360.98564737 * n + LNG;

// The moon after the short series of the Astronomical Almanac, good to a third of a degree.
// lit is the share of its face in the sun, waxing whether that share grows, and pole where the
// axis points that stands upright on the way of the sun. The moon turns about the same
// axis to within 1.5 degrees, so that this is the north of its face.
export function moonAt(day, hour) {
  const n = since2000(day, hour), t = n / 36525, s = (a, b) => sin((a + b * t) * RAD);
  const lon = 218.32 + 481267.881 * t + 6.29 * s(135, 477198.87) - 1.27 * s(259.3, -413335.36) + 0.66 * s(235.7, 890534.22) +
    0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03);
  const lat = 5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21);
  const l = lon * RAD, b = lat * RAD, x = cos(b) * cos(l), y = cos(b) * sin(l), z = sin(b);
  const north = y * sin(OLD_TILT) + z * cos(OLD_TILT), across = y * cos(OLD_TILT) - z * sin(OLD_TILT);
  const g = (357.528 + 0.9856003 * n) * RAD, sun = 280.46 + 0.9856474 * n + 1.915 * sin(g) + 0.02 * sin(2 * g);
  const apart = (((lon - sun) % 360) + 360) % 360;
  return { ...stand(asin(north) / RAD, sidereal(n) - atan2(across, x) / RAD), pole: stand(90 - OLD_TILT / RAD, sidereal(n) + 90), lit: (1 - cos(b) * cos(apart * RAD)) / 2, waxing: apart < 180 };
}

// Turns a place among the stars, by the coordinates of the year 2000, into a direction of the
// scene. Rows of a matrix. The axis of the earth has moved on by 1.7 degrees since the walk.
const drift = (-50.29 / 3600) * 123.7 * RAD;
export function starsAt(day, hour) {
  const lst = sidereal(since2000(day, hour)) * RAD, ce = cos(OLD_TILT), se = sin(OLD_TILT);
  const turned = ([x, y, z]) => {
    const u = y * ce + z * se, w = z * ce - y * se, a = x * cos(drift) - u * sin(drift), b = x * sin(drift) + u * cos(drift);
    const Y = b * ce - w * se, Z = b * se + w * ce, along = a * cos(lst) + Y * sin(lst), west = a * sin(lst) - Y * cos(lst);
    const up = S * Z + C * along, north = C * Z - S * along, east = -west;
    return inScene(east, up, north);
  };
  const [a, b, c] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(turned);
  return [0, 1, 2].map((i) => [a[i], b[i], c[i]]);
}
