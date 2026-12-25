// Which part of a photograph to show for a mark, for a named subject and for a building.
// A framing is [x, y, zoom]: the middle of the view, in parts of the scan's width and height.
import { camera } from "./fitGeometry.js";
import stacy from "../../public/survey/stacy/views.json" with { type: "json" };

// Framings that depend on the scan or on the mark become [x, y, zoom] in aim().
// `pixels` has the middle of the view and its width in pixels of the scan, and `beside`
// has the same for a middle that lies [dx, dy] from the mark.
const pixels = (u, v, span) => (obs, { w, h }) => [u/w, v/h, w/span];
const beside = (dx, dy, span) => (obs, { w, h }) => [obs[0]+dx/w, obs[1]+dy/h, w/span];
const mark = (zoom, below = 0) => (obs) => [obs[0], obs[1]+below, zoom];
const stay = () => null;
const aim = (frame, q, obs) => typeof frame === "function" ? frame(obs, camera(q)) : frame;

// The first group that has the mark and the letter wins. `other` is for the photographs that
// a group does not list. Marks without a group are shown at 3 times.
export const FRAMINGS = [
  // Compare the whole Marion slope from the Frye ridge. Other surveyed
  // marks open closer to the individual gable, including partial views.
  { marks: [325], at: { S:[735/1920,605/1483,6.6], G:[833/1400,532/915,3.3], F:[1448/1600,456/905,6.5] } },
  { marks: [326], at: { S:[588/1920,612/1483,6.2], G:[838/1400,502/915,3.3], F:[1344/1600,465/905,7] } },
  { marks: [248], at: { S:[842/1920,456/1483,6.4], F:[1490/1600,368/905,7], AZ:[1513/1600,249/687,8.5] } },
  { marks: [89], at: { F:[823/1600,426/905,3.08], AZ:[771/1600,324/687,2.74],
    BA:[1088/1400,265/585,2.53], G:[1020/1400,435/915,4.4], AB:[1680/2200,680/1508,7] } },
  { marks: [90], at: { F:[656/1600,456/905,7], AZ:[644/1600,366/687,6.2], AV:[579/3000,821/1612,12] } },
  { marks: [247], at: { F:[965/1600,395/905,7], BA:[1240/1400,231/585,5.4],
    AL:[166/1900,505/1278,9], AB:[1419/2200,637/1508,7] } },
  { marks: [328], at: { F:[1004/1600,490/905,8.2], S:[80/1920,635/1483,9.5],
    G:[607/1400,548/915,5.2], AC:[1691/1920,488/1225,8] } },
  // The gables that later roofs hide. BJ and BM have these marks but no
  // framing, and there the view stays where it was.
  { marks: [222], at: { AV:pixels(2011,908,276), AE:pixels(1080,416,340), AF:pixels(661,373,318) }, other: stay },
  { marks: [188,203], at: { AM:pixels(1133,558,540), AK:pixels(314,687,567), AD:pixels(2228,1420,632),
    AV:pixels(1456,884,357), AE:pixels(111,337,343) }, other: stay },
  { marks: [332], at: { S:beside(0,101,383), T:beside(0,54,263), AL:beside(0,37,201) }, other: beside(0,36,230) },
  { marks: [262], at: { AD:beside(39,89,525), P:beside(20,32,304), AH:beside(25,48,284),
    AV:beside(10,26,185) }, other: beside(12,36,230) },
  // The surveyed peak sits high and to the right of the full cottage in AB.
  // Both dwellings can be compared from the north ridge control.
  { marks: [246], at: {
    F: [1317/1600, 360/905, 9], S: [548/1920, 438/1483, 8.8],
    N: [1080/1920, 683/1259, 12], O: [1052/1920, 655/1222, 12],
    AL: [405/1900, 498/1278, 12], T: [65/2586, 456/1124, 12],
  } },
  { marks: [269], at: { P:[.485,.294,2.55], AV:[.76,.597,7] } },
  { marks: [178], at: { P:[.866,.35,1.54] } },
  { marks: [53], at: { AQ:[.166,.42,4.6], AR:[.58,.35,10] } },
  { marks: [339], at: { AB:[.266,.706,2.48] } },
  // Keep the high chimney and raised walk in frame together.
  { marks: [181], at: { AH:[.1,.493,1.23] } },
  // Compare both ends of the gallery even when switching via a peak.
  { marks: [263,284,283], at: { J:[3410/5891,2360/4303,1.52], K:[66/1200,755/993,4.95],
    AV:[2150/3000,915/1612,7.5], AG:[536/1169,369/713,3.95] } },
  // The flag mark in P includes the back of the ridge. The
  // lower gable and rail marks give closer comparisons.
  { marks: [263], at: { P:[1495/2838,395/1726,3.27] } },
  { marks: [284,283], at: { P:[1358/2838,391/1726,5.25] } },
  { marks: [283], at: { L:[.90,315/735,2.38] } },
  { marks: [284], at: { L:[948/1000,283/735,4.16] } },
  // Keep the raised threshold in frame as well as the west peak.
  { marks: [276], at: {
    AG:[830/1169,389/713,4.3], AV:[2597/3000,906/1612,8.2],
    J:[5113/5891,2490/4303,2.85], K:[108/1200,706/993,4.9],
    P:[2190/2838,395/1726,5.1],
  } },
  // In L the corner is at the extreme left. Include the post feet
  // below the signs. In K show the short return above the awning.
  { marks: [182], at: { L:[.17,.628,1.34], K:[397/1200,766/993,9.8] } },
  // Keep the pair together when switching stations.
  { marks: [160,161], at: { X:[.188,.431,6.1], Y:[.253,.51,2.86], U:[.382,.64,5.55] } },
  { marks: [329,330,253,254], at: {
    A: [988/1600,479/1045,1.77], F: [508/1600,515/905,3.98],
    AC: [1486/1920,506/1225,9.1], C: [211/542,330/600,4.8],
    H: [1120/2300,838/1705,7], G: [62/1400,480/915,4],
  } },
  // Keep both runs of pale fence below the gable in the King Street crop.
  { marks: [50], at: { AS:[712/2000,359/1362,6.6] }, other: mark(10,.012) },
  { marks: [306], at: { AU:mark(9,.019) }, other: mark(10,.026) },
  // Center the building around the corner finial, which otherwise
  // leaves the west end or the foot of the staircase out of frame.
  { marks: [319], at: {
    F: [132/1600,508/905,4.1], A: [1420/1600,489/1045,1.35],
    G: [80/1400,489/915,3.3], H: [1185/2300,850/1705,7.9],
    C: [225/542,332/600,5.2], AC: [1400/1920,495/1225,8.9],
  } },
  // Keep both gables and the porch in view around the chimney mark.
  { marks: [249], at: { AB:[1137/2200,621/1508,5.4], F:[696/1600,319/905,12] } },
  { marks: [308,309,338], at: { AB:[.311,.376,4.1], AD:[.26,.275,10], V:[.65,.225,9],
    F:[.416,.322,9], N:[.576,.497,10] }, other: mark(4) },
];

export function markFraming(q, { i, obs }) {
  const group = FRAMINGS.find((g) => g.marks.includes(i) && (g.at[q.letter] || g.other));
  return aim(group ? group.at[q.letter] || group.other : mark(3), q, obs);
}

// What has a name in the address but no mark. `at` has the photographs that show it, and
// `line` stands in place of the measurements. Those with a `label` have a button that shows
// them and goes `back` again, and open with half of the model. `fit` is the site that the
// editor opens, and `noFit` says that there is none to edit.
export const SUBJECTS = {
  block31: { at: { S:[1610/1920,443/1483,3.15] }, noFit: true, street: true,
    line: "South of Columbia · Methodist church and neighbors" },
  columbiaWalk: { at: { S:[1190/1920,535/1483,4.1] }, noFit: true, street: true,
    line: "Columbia Street · Front to Third" },
  columbia: { at: { S:[958/1920,485/1483,2.22] }, noFit: true, street: true,
    line: "Columbia Street · Front to Third" },
  uppermain: { at: { AS:[312/2000,365/1362,6.1] }, noFit: true,
    line: "Positions estimated from the 1880 print", label: "Houses above Main", back: "Full photograph" },
  coveyard: { at: { AS:[761/2000,492/1362,8] }, noFit: true,
    line: "Positions estimated from the 1880 print", label: "Shore sheds", back: "Full photograph" },
  gasworks: { at: { AS:[1085/2000,454/1362,5.2], AU:[976/1500,429/967,7] }, noFit: true,
    line: "S450 · approximate site, no surveyed corners", label: "Gas works on the beach", back: "Full photograph" },
  millhill: { at: { K:[344/1200,687/993,10.8] }, noFit: true,
    line: "S449 · proposed site at South Seventh", label: "White gable up Mill Street", back: "Full Mill Street view" },
  madison: { at: { F:[565/1600,345/905,10.2], AL:[158/1900,466/1278,12] }, fit: "S441",
    line: "Madison above Second · estimated from F and AL" },
  // Its place comes from the fit of S437, so these go by that.
  stack: { at: { AB:mark(8,.018), AR:mark(10.5,.018) },
    line: "Chimney position estimated from Glover’s drawing" },
  roofs: { at: { AB:[.302,.292,7.4], AR:[.36,.348,10.6] },
    line: "Two proposed roof matches · local estimates" },
};
export const subjectFraming = (name, q, obs) => aim(SUBJECTS[name].at[q.letter], q, obs);

export const GROVE = [.237,.283,4.6];

// Buildings without marks. The others have their place in F or S in the inventory.
export const SITES = {
  S004: { BA:[940/1400,291/585,4.6] },
  S461: { BA:[960/1400,300/585,4.6], AC:[1600/1920,490/1225,8] },
  S462: { BA:[1085/1400,245/585,4.6], AZ:[893/1600,300/687,6.5] },
  S477: { AZ:[1383/1600,351/687,6.5] },
};
export const siteShown = (site, letter) => (letter === "F" && site.detailF) ||
  ((site.detailS || SITES[site.id]) && site.views.includes(letter));

export function siteFraming(site, q) {
  const { w, h } = camera(q);
  if (site.ridgePicks) {
    const [x,y,span] = site.ridgePicks[q.letter];
    return [x/w, (y+span*.075)/h, Math.min(12,w/span)];
  }
  if (site.id === "S485") {
    const [x,y,width,height] = stacy[q.letter].box;
    return [(x+width/2)/w, (y+height/2)/h, Math.min(12,w/(2.6*width),h/(2.6*height))];
  }
  if (SITES[site.id]?.[q.letter]) return SITES[site.id][q.letter];
  if (q.letter === "S") return [site.detailS[0]/1920, (site.detailS[1]+32)/1483, 6.4];
  return [site.detailF[0]/1600, (site.detailF[1]+22)/905, 7];
}
