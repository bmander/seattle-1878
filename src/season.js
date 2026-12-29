// What the time of year does to all that grows: when the leaves come, turn and fall, when the
// fruit trees bloom, and when the grass is dry. The town was painted for the first of May, so
// on that day every number here is one that changes nothing. Firs stay as they are.
import { Vector2 } from "three";
import { smooth } from "./maths.js";
import { off } from "./switches.js";
import { WALK, YEAR, when } from "./time.js";

// Days of the year, 0 for the first of January, for each kind of plant. leaf: the buds open
// until the crown is full. turn: it takes its colour. fall: it goes bare, down to keep, the
// share of a plant that is evergreen. bloom: opens and is over. They are the usual dates at
// Puget Sound for bigleaf maple, for apple, pear and plum, for red alder, which hardly turns,
// and for a thicket of salmonberry, vine maple and bracken with salal between them.
export const KINDS = ["maple", "fruit", "alder", "brush"];
export const calendar = {
  maple: { leaf: [92, 118], turn: [272, 300], fall: [292, 322], keep: 0, bloom: null },
  fruit: { leaf: [96, 118], turn: [280, 308], fall: [298, 330], keep: 0, bloom: [86, 98, 106, 117] },
  alder: { leaf: [80, 108], turn: [286, 316], fall: [294, 326], keep: 0, bloom: null },
  brush: { leaf: [68, 106], turn: [262, 296], fall: [286, 326], keep: 0.38, bloom: null },
};
// No two trees keep the same date. In spring some are ahead by up to EARLY days, and in
// autumn they are up to LATE days apart.
const EARLY = 10, LATE = 22;
// Of the grass: the drought of summer, and the wet and dull months around the new year.
const DRY = [176, 218, 262, 300], DULL = [300, 345, 52, 112], LUSH = [124, 146, 160, 190];
// Between these days all is as it was painted.
const PAINTED = [119, 122];

const within = ([a, b, c, d], day) => smooth(a, b, day) * (1 - smooth(c, d, day));

// The day of the year at a date in decimal years.
export const yearday = (year) => (year + 1e-6 - Math.floor(year + 1e-6)) * 365;

// The twin of phase() below. own is between 0 and 1, and each plant has one of its own.
export function foliage(kind, day, own = 0.5) {
  const { leaf, turn, fall, keep, bloom } = calendar[kind], spring = day + EARLY * own, autumn = day + LATE * (own - 0.5);
  return {
    leaves: Math.max(keep, smooth(...leaf, spring) * (1 - (1 - keep) * smooth(...fall, autumn))),
    // What stays on in winter is green, and shows as the rest falls.
    turned: smooth(...turn, autumn) * (keep ? 1 - smooth(...fall, autumn) : 1),
    bloom: bloom ? within(bloom, spring) : 0,
    age: smooth(leaf[0], leaf[1], spring) - 1 + smooth(125, 200, day),
  };
}
export const sward = (day) => ({ dry: within(DRY, day), dull: Math.max(smooth(DULL[0], DULL[1], day), 1 - smooth(DULL[2], DULL[3], day)), lush: within(LUSH, day) });

export const season = {
  // The day of the year, and how much it counts, from 0 to 1.
  uniforms: { season: { value: new Vector2(yearday(WALK), 0) } },
  // Follows the date. Photographs are compared in the leaves of May, as in the light of that
  // evening. Years that run past faster than about one in a second would make every tree
  // flicker, so there the seasons run together into that same May. True if anything changed.
  step(photo = false) {
    const now = this.uniforms.season.value, day = yearday(when.now), pace = when.speed / YEAR;
    const calm = (day > PAINTED[0] && day < PAINTED[1]) || photo || off("season");
    const share = calm ? 0 : 1 - smooth(0.8, 1.4, pace);
    if (now.x === day && now.y === share) return false;
    const seen = now.y > 0 || share > 0;
    now.set(day, share);
    return seen;
  },
};

const f = (v) => (Number.isInteger(v) ? v + "." : String(v));
const vec = (list) => `vec${list.length}(${list.map(f).join(",")})`;
const rows = KINDS.map((name, i) => {
  const { leaf, turn, fall, keep, bloom } = calendar[name];
  return `${i < KINDS.length - 1 ? `if(kind==${i})` : ""}{leaf=${vec(leaf)};turn=${vec(turn)};fall=${vec(fall)};keep=${f(keep)};${bloom ? `bloom=${vec(bloom)};` : ""}}`;
}).join("\n else ");

export const seasonGLSL = `
#ifndef SEASON
#define SEASON
uniform vec2 season;
float spell(vec4 d){return smoothstep(d.x,d.y,season.x)*(1.-smoothstep(d.z,d.w,season.x));}
// Of a kind of plant: the share of its leaves, how far they have turned, its bloom, and their
// age: from -1 as the buds open over 0 in May to 1 at midsummer.
vec4 phase(int kind,float own){
 if(season.y<=0.)return vec4(1.,0.,0.,0.);
 vec2 leaf,turn,fall;vec4 bloom=vec4(-9.,-8.,-7.,-6.);float keep;
 ${rows}
 float spring=season.x+${f(EARLY)}*own,autumn=season.x+${f(LATE)}*(own-.5),up=smoothstep(leaf.x,leaf.y,spring);
 return mix(vec4(1.,0.,0.,0.),vec4(
  max(keep,up*(1.-(1.-keep)*smoothstep(fall.x,fall.y,autumn))),
  smoothstep(turn.x,turn.y,autumn)*(keep>0.?1.-smoothstep(fall.x,fall.y,autumn):1.),
  smoothstep(bloom.x,bloom.y,spring)*(1.-smoothstep(bloom.z,bloom.w,spring)),
  up-1.+smoothstep(125.,200.,season.x)),season.y);
}
// A leaf of the solid crowns has its plant in one number, 1 to 4 for the kinds and 16 for every
// step of its own time, and in the other its rank among those that come first and fall last.
// 5 is a tuft of grass. From 6 on it is a twig, that shows once the crown is thin.
bool inLeaf(vec2 mark){
 int m=int(mark.x+.5),kind=m%16;
 if(kind==0||kind==5)return true;
 if(season.y<=0.)return kind<5;
 vec4 p=phase((kind-1)%5,float(m/16)/15.);
 return kind>5?p.x<.97:mark.y/255.<max(p.x,p.z*.9)||p.x>=1.;
}
// In the evening of the walk.
const vec3 BLOSSOM=vec3(.2,.19,.21),BARK=vec3(.0175,.0175,.022);
// What the colour of the grass is multiplied by. spot is uneven, about 0 to 1.
vec3 sward(float spot){
 if(season.y<=0.)return vec3(1.);
 float dry=spell(${vec(DRY)}),dull=max(smoothstep(${f(DULL[0])},${f(DULL[1])},season.x),1.-smoothstep(${f(DULL[2])},${f(DULL[3])},season.x));
 vec3 by=mix(vec3(1.),vec3(2.35,1.68,.92),dry*(.62+.38*spot));
 by*=mix(vec3(1.),vec3(.86,.89,.8),dull*(.5+.5*spot));
 by*=mix(vec3(1.),vec3(.9,1.12,.8),spell(${vec(LUSH)}));
 return mix(vec3(1.),by,season.y);
}
// The same for brush and for the woods of the hills, seen from afar.
vec3 thicket(float spot){
 if(season.y<=0.)return vec3(1.);
 vec4 p=phase(3,spot);
 vec3 by=mix(vec3(1.),mix(vec3(1.7,1.05,.62),vec3(2.1,.95,.5),spot),p.y*smoothstep(.36,.7,p.x));
 return by*mix(vec3(1.05,.86,.84),vec3(1.),smoothstep(.36,.9,p.x));
}
// The colour of a leaf in the evening of the walk, from that which it has in May. spot is
// uneven within a crown: its outer sprays turn first.
vec3 leafColour(vec3 green,int kind,float own,vec4 p,float spot){
 if(season.y<=0.)return green;
 vec3 gold=kind==0?mix(vec3(.145,.095,.016),vec3(.125,.06,.014),own)
  :kind==1?mix(vec3(.12,.094,.018),vec3(.115,.047,.015),own)
  :kind==2?vec3(.058,.047,.02)
  :own>.55?vec3(.13,.028,.014):vec3(.088,.05,.02);
 green=mix(green,vec3(.052,.069,.02),.75*max(0.,-p.w));
 green*=mix(vec3(1.),vec3(.8,.86,.84),max(0.,p.w));
 return mix(green,gold*(.7+.6*spot),smoothstep(.0,.55,p.y*1.5-.55*spot));
}
#endif
`;
// Where the crowns lie on the sheet that horizon.js draws: left, top, width and height in dots, and
// how many dots to one of the drawing. Each strip has eight crowns side by side.
// The herbs are what stands low on open ground, one of each beside the next, see herbs.js.
export const SHEET = { size: [4096, 1024], boughs: [0, 0, 4096, 512, 2], leaves: [0, 512, 2048, 256, 1], firs: [2048, 512, 1024, 256, 1], herbs: [0, 768, 2048, 256, 1] };
const at = ([x, y, wide, high], [w, h] = SHEET.size) => `texture2D(crowns,vec2(${f(x / w)},${f((h - y - high) / h)})+uv*vec2(${f(wide / w)},${f(high / h)}))`;
// The cards of the trees. Needs noise(). uv is within a strip of the sheet. show gets the light and the hold of the leaves there, or of the bare boughs.
// Returns 0 for a bough, 1 for a leaf and 2 for a blossom.
export const cardGLSL = `
uniform sampler2D crowns;
vec4 firAt(vec2 uv){return ${at(SHEET.firs)};}
vec4 leafAt(vec2 uv){return ${at(SHEET.leaves)};}
vec4 herbAt(vec2 uv){return ${at(SHEET.herbs)};}
float cardLeaf(vec2 uv,vec4 p,float own,out vec4 show){
 if(p.x>=1.&&p.z<=0.){show=leafAt(uv);return 1.;}
 vec2 q=vec2(uv.x*8.,uv.y)*13.+own*37.,wide=fwidth(q);
 // Single sprays near by. Far off, where they are finer than the picture, all of a crown.
 float spray=smoothstep(.16,.84,noise(q)*.7+noise(q*2.7+5.)*.3);
 spray=mix(spray,.12+.76*own,smoothstep(.5,1.6,max(wide.x,wide.y)));
 vec4 leaves=leafAt(uv);
 show=${at(SHEET.boughs)};
 if(spray<max(p.x,p.z*.9)&&leaves.a>.36){show=leaves;return spray<p.z*.9?2.:1.;}
 // Twigs are thinner than a pixel far off, and must not vanish there.
 show.a*=1.+.22*max(0.,log2(max(wide.x,wide.y)*39.4+.001));
 return 0.;
}
`;
