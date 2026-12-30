// The face of the moon and the light of the sun on it. The picture has two squares side by side,
// both of the near side as one looks at it with north up: how pale the ground is, and how much it
// rises to the east. python3 -m seattle.tools.moon makes it. The moon always turns the same side
// to us. Its rocking by some degrees, the libration, is left out.
import * as T from "three";
import { picture } from "./bytes.js";
import { MOON_SIZE } from "./daylight.js";
import { MOON_CLOSE } from "./files.js";
import { developedGLSL, iris } from "./iris.js";

// Until the picture has come the moon is evenly grey and smooth.
const plain = new T.DataTexture(new Uint8Array([190, 190, 190, 255, 128, 128, 128, 255]), 2, 1);
plain.needsUpdate = true;
let asked = null;
export const moon = {
  uniforms: { moonMap: { value: plain }, moonFine: { value: 1 }, ...iris.uniforms },
  // bitmap: the picture. Its first row is the north. fine: how many times as large it is as SIZE says.
  show(bitmap, fine = 1) {
    // The small one may come after the large one.
    if (fine < this.uniforms.moonFine.value) return;
    const map = new T.Texture(bitmap);
    map.flipY = false;
    map.needsUpdate = true;
    this.uniforms.moonMap.value.dispose();
    this.uniforms.moonMap.value = map;
    this.uniforms.moonFine.value = fine;
  },
  // Fetches the large picture for the telescope, once. Without it the small one stays.
  near(done) {
    asked ??= picture(MOON_CLOSE).then((face) => { this.show(face, CLOSE); done?.(); }).catch((error) => {
      console.warn("The moon stays small:", error);
      asked = null;
    });
    return asked;
  },
};

// The side of a square and the radius of the moon in it, in pixels, as in moon.py.
export const SIZE = 256, DISC = 124;
// So many times as large is the picture for the telescope.
export const CLOSE = 4;
// The slope that the second square shows as white. Black is as much downhill, and grey is level.
export const SLOPES = 0.35;
// How much steeper than they are the slopes are drawn, so that the craters show from so far away.
const RELIEF = 2;
export const moonGLSL = developedGLSL + `
uniform float opening;
uniform mat3 heaven;
uniform sampler2D moonMap;
uniform float moonFine;
uniform vec3 moonWay;
uniform vec2 moonFace;
// The sky with the moon before it. v is a direction, and still is 1 unless the days run past.
vec3 moonOn(vec3 col,vec3 v,float still){
  // How much of the moon's radius a point of the screen covers.
  float wide=length(fwidth(v))/${MOON_SIZE};
  float d=length(v-moonWay)/${MOON_SIZE},there=moonFace.x*still;
  if(there<=0.||d>18.)return col;
  float disc=1.-smoothstep(1.-wide*.5,1.+wide*.5,d);
  // The glow of the air around it, and in the wide open eye.
  col+=vec3(.2,.23,.27)*there*moonFace.y*(1.+opening)*exp(-max(1.,d)*.42/(1.+.4*opening));
  if(disc<=0.)return col;
  // Right and up on the face, and z towards us. The axis of the moon stands upright on the way of
  // the sun among the stars, to within 1.5 degrees, so that the face leans to the left when it rises and to the right when it sets.
  vec3 pole=heaven*vec3(0.,-.3978,.9175),up=normalize(pole-moonWay*dot(pole,moonWay)),right=cross(moonWay,up);
  vec2 at=vec2(dot(v-moonWay,right),dot(v-moonWay,up))/${MOON_SIZE};
  at/=max(1.,length(at)*1.002);
  float z=sqrt(max(0.,1.-dot(at,at)));
  // The sun as seen from the moon. It is so far away that it stands there as it does for us.
  float back=2.*moonFace.y-1.;
  vec2 to=normalize(vec2(dot(sunWay,right),dot(sunWay,up))+vec2(1e-6,0.))*sqrt(max(0.,1.-back*back));
  vec2 uv=vec2(.25,.5)+at*vec2(${DISC / SIZE / 2},${-DISC / SIZE});
  // Somewhat sharper than one point of the picture for one of the screen.
  float lod=max(0.,log2(wide*moonFine*${0.6 * DISC}));
  float pale=textureLod(moonMap,uv,lod).r,rise=(textureLod(moonMap,uv+vec2(.5,0.),lod).r-${128 / 255})*${2 * RELIEF * SLOPES};
  // Ground that rises to the east looks west. Low light shows that, and high light hides it.
  vec3 n=normalize(vec3(at,z)-rise*vec3(max(.05,z),0.,-at.x));
  float high=dot(n,vec3(to,back)),round=dot(vec3(at,z),vec3(to,back));
  // The dust throws light back to where it came from. So the full moon is as bright at its rim as
  // in the middle, and a flat disc to the eye.
  float sun=max(0.,high)*smoothstep(-.06,.05,round),day=min(1.,2.*sun/(sun+max(.06,z)));
  vec3 face=vec3(1.,.965,.87)*pale*pow(day,.68);
  // The open iris takes in so much of it that the seas are lost, and it is a white disc.
  face=developed(face,1.+15.*opening);
  // The rest lies in the light of the earth, which is full there when the moon is new here.
  face+=vec3(.24,.27,.33)*pale*(1.-moonFace.y);
  // The brighter of the two outshines the other, the moon or the air before it. So no part of it, not
  // even a sea, is darker than the sky.
  vec3 both=pow(pow(developed(col,aperture),vec3(2.5))+pow(face,vec3(2.5)),vec3(.4));
  // The last pass exposes the whole picture. The moon has its own exposure already.
  return mix(col,developed(both,1./aperture),disc*there);
}
`;
