// The look of an early digital camera over the finished picture: a little soft, darker towards the
// corners, with noise. The walk and the picture before it, src/entry/view.js, share it. Whoever
// uses it has tap(q), the picture at a place, contact(q), the shade in its corners, the size
// of a pixel, and grain from noise.js.
export const film = `vec3 filmed(vec2 st){
 vec2 q=st-.5;
 float r=dot(q,q)*2.;
 vec2 v=st-.002*r*q;
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 vec3 sharp=tap(v);
 vec3 blur=(tap(v+dx)+tap(v-dx)+tap(v+dy)+tap(v-dy))*.25;
 vec3 bleed=(tap(v+3.*dy)+tap(v-3.*dy))*.5;
 vec3 edge=(tap(v+2.*dx)+tap(v-2.*dx)+bleed*2.)*.25;
 vec3 col=mix(sharp,blur,.56)+.11*(blur-edge)+.06*(bleed-sharp);
 col.r+=tap(v+q*pixel*r).r-sharp.r;
 col.b+=tap(v-q*pixel*r).b-sharp.b;
 col+=max(edge-vec3(.59,.47,.35),vec3(0.))*.22;
 col*=contact(v);
 float y=dot(col,vec3(.299,.587,.114));
 col=mix(vec3(y),col,.94);
 col*=1.-.047*r-.089*r*r;
 col+=vec3(-.006,-.004,.009)-.024*(1.-smoothstep(.02,.22,y));
 vec2 p=gl_FragCoord.xy;
 float fine=hash(p)+hash(p+50.)+hash(p+91.)-1.5;
 vec3 rgb=vec3(hash(p+12.),hash(p+3.),hash(p+146.))-.5;
 vec2 block=floor(p/8.);
 float jpeg=hash(block)-.5;
 vec3 cnoise=vec3(noise(p*.32),noise(p*.27+4.),noise(p*.26+12.))-.5;
 col+=(1.-.88*y)*(fine*.039+rgb*.024+cnoise*.041+jpeg*.016);
 col=floor(col*107.+.5)/107.;
 return col;
}`;
