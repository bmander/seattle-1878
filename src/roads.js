import * as T from "three";

// The strips of road_textures.py, one above the other in roads.jpg: a beaten
// track in grass, how bare its ground is, and the earth of Front, Cherry,
// Commercial and South Second. Each covers 12.8 m and repeats both ways.
export function roadStrips(image, renderer) {
  const size = image.width,
    layers = image.height / size;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = image.height;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.drawImage(image, 0, 0);
  const texture = new T.DataArrayTexture(new Uint8Array(c.getImageData(0, 0, size, image.height).data.buffer), size, size, layers);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  // Streets are seen at a low angle.
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

// lane is metres right of the middle of the street and along it, and way the
// bearing of the street. The second sample runs the other way and takes over
// here and there, so that no stone returns every 12.8 m.
export const roadway = `
uniform sampler2D lanes,stretches;
uniform highp sampler2DArray roads;
// How far a place moves over the ground to the next dot of the picture. The shader sets it
// first of all, since a branch cannot ask its neighbours.
vec2 acrossX,acrossY;
vec3 strip(vec2 lane,vec2 way,float layer){
 vec2 st=lane/12.8+vec2(layer==2.?.625:.5,0.);
 vec2 dx=acrossX,dy=acrossY,side=vec2(way.y,-way.x);
 dx=vec2(dot(dx,side),dot(dx,way))/12.8;
 dy=vec2(dot(dy,side),dot(dy,way))/12.8;
 float turn=smoothstep(.38,.62,noise(vec2(lane.y*.13+layer*7.,lane.x*.16)));
 return mix(textureGrad(roads,vec3(st,layer),dx,dy).rgb,
  textureGrad(roads,vec3(st.x,.43-st.y,layer),dx*vec2(1.,-1.),dy*vec2(1.,-1.)).rgb,turn);
}`;
