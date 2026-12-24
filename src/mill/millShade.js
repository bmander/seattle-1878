import { lamps } from "./millPlan.js";
import { shadows } from "../machinery/shade.js";
// The shadows of the mill, on a grid along s, l and z. See machinery/shade.js.
export const { shadeVolume, shadeGlsl, castShade } = shadows({
  from: [-0.6, -12.7, -1.9], cell: [0.15, 0.15, 0.135], count: [424, 133, 54], reach: 90, lamps,
  power: ([, l, , strong = 1]) => (l < -8 ? 0.9 : strong),
  uniforms: `uniform vec3 carried; // middle of the carriage along s, and of the log on it: half its length, or nothing`,
  moving: ` // The carriage moves, so it has a shadow of its own.
 float under=smoothstep(.75,.2,a.z)*step(-.05,a.z)*smoothstep(1.75,1.05,abs(a.y+.4));
 float along=abs(a.x-carried.x);
 got*=1.-under*vec2(.5,.4)*smoothstep(4.1,3.3,along);
 got*=1.-under*vec2(.35,.25)*smoothstep(1.2,.5,abs(a.y-.35))*smoothstep(carried.z+.4,carried.z-.3,abs(a.x-carried.y));`,
});
