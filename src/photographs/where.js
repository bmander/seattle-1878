// The part of town that a photograph was taken from, for the groups of the contact sheet. Each
// has a rectangle [west, south, east, north] in metres of the walk, and the first that holds the
// camera counts. The last ones take what the others leave.
const areas = [
  ["Lake Union, Brooklyn and Ballard", [-Infinity, 3000, Infinity, Infinity]],
  ["Beacon Hill", [-300, -Infinity, Infinity, -1700]],
  ["The bay and the wharves", [-Infinity, -Infinity, -530, Infinity]],
  ["Queen Anne Hill, Lake Union and Capitol Hill", [-Infinity, 1000, Infinity, 3000]],
  ["Pike Street and Denny Hill", [-530, 250, 100, 1000]],
  ["First Hill", [150, -1700, Infinity, 1000]],
  ["Commercial Street and the south end", [-530, -1700, -370, -650]],
  ["Pioneer Place and Mill Street", [-530, -1700, 150, -540]],
  ["Front and Second Street", [-530, -540, -200, 250]],
  ["Around the university", [-200, -540, 150, 250]],
];
export const placeNames = areas.map(([name]) => name);
export const takenFrom = ([x, y]) => areas.find(([, [w, s, e, n]]) => x >= w && x < e && y >= s && y < n)?.[0];
