// The points of the survey that the model follows, and where it has some of them instead.
import { photos } from "../../src/survey/controls.js";
import { sites as fitSites, world as fitWorld } from "../../src/survey/fitGeometry.js";

// Point 221 is a parapet of the 1860s, gone in the later views of the street.
// Point 173 is a reference only: R shows its corner 6 m south of where C and H put it.
export const measurements = photos.flatMap((p) => p.marks.filter((m) => m.modeled && m.i !== 221));
export const controls = new Map(measurements.map((m) => [m.id, { ...m, min: Infinity }]));
// The mapped bearing at S260 constrains the east tip more tightly than
// its survey depth. Verify the offset, the mesh and the original picks.
export const site260 = fitSites.S260, fittedEast = fitWorld(site260.points["East peak"]);
// Keep the original ridge observations and check the inferred 1878
// vertex separately. The 1879 report gives a displacement, not a level.
// B and the larger print of AY cross at the south gable of the mill of 1878.
export const star1878 = [-372.6, -49.996, -42.9];
// Check the fitted rail joint as well as the original L and K picks below.
const rawRail=controls.get("CW3QZGPZRS442");
const yaw=-32.5*Math.PI/180;
// F and AR together set the spire of the Brown Church north of the surveyed tip,
// and F the north gable of S327 south of point 295. AV, T and AL put the west
// gable of the Terry house on the lot of 1884, north-east of point 301.
export const spire1878 = fitWorld(fitSites.S001.points.Tip), gable1878 = [-47.75, -200.685, 1.72], terry1878 = [-91, -577.9, -15.3];
export const railJoint=[rawRail.xyz[0]-.72*Math.cos(yaw)+.22*Math.sin(yaw),
                 rawRail.xyz[1]-.72*Math.sin(yaw)-.22*Math.cos(yaw),rawRail.xyz[2]+.012];
// S shows the Methodist spire half a metre north of its solved point.
export const spire332 = measurements.find(m=>m.i===332).xyz.map((v,k)=>v+[0,.475,.09][k]);
