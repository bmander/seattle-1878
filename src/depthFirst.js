import * as T from "three";
import { leftOut } from "./chunks.js";
import { solid, vertex } from "./shaders.js";

// The shader of the town is long, and without help it runs two or three times for each
// pixel, for walls that a nearer one hides a moment later. So the depths of what stands
// near go first, with next to no shader. The town then comes a second time in its colours,
// and the graphics card drops what lies deeper before it is shaded.
// The first pass only hides. Its depths lie a hair behind the true ones, and it leaves
// out all that is in doubt, so that the picture is the same with it and without.

// Meshes farther than this hide little and cost their vertices twice.
const NEAR = 60;
export function depthFirst(scene, material) {
  const blind = new T.ShaderMaterial({
    name: "Town depths",
    vertexShader: vertex,
    fragmentShader: solid,
    uniforms: material.uniforms,
    side: T.DoubleSide,
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const pass = new T.Scene(), list = [], at = new T.Vector3();
  pass.name = "Town depths";
  pass.children = list;
  pass.matrixWorldAutoUpdate = false;
  return Object.assign((renderer, eye) => {
    // The pieces for this eye, and not those of the last picture or of the mirror. See chunks.js.
    eye.updateMatrixWorld();
    scene.onBeforeRender(renderer, scene, eye);
    // The colours come next and need not choose again. renderWorld() in scene.js forgets it after them.
    scene.userData.chosen = eye;
    scene.traverseVisible((mesh) => {
      // The planes of leaves are all holes. A mesh in pieces is not drawn itself, and would
      // bring all its pieces along.
      if (mesh.material !== material || mesh.name.startsWith("Plants") || leftOut(mesh)) return;
      const { center, radius } = mesh.geometry.boundingSphere;
      if (at.copy(center).applyMatrix4(mesh.matrixWorld).distanceTo(eye.position) < radius + NEAR) list.push(mesh);
    });
    // The meshes stay in their own scene and only lend themselves to this one.
    for (const mesh of list) mesh.material = blind;
    renderer.render(pass, eye);
    for (const mesh of list) mesh.material = material;
    list.length = 0;
  }, { look: blind });
}
