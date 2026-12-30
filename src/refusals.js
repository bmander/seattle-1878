// Programs that the graphics card does not take. What is drawn with one is missing, and nothing else
// tells of it: a phone came up short of textures, and the ground was gone.
// So each is asked once it is made, when the answer costs no waiting, and a refusal is an error in the
// console. A phone has none, so with ?debug=shaders a note over the scene tells of it, and of what the
// card allows.
const NOTE = "position:fixed;z-index:9999;left:8px;right:8px;bottom:8px;max-height:60%;overflow:auto;margin:0;padding:10px;background:#000d;color:#fff;font:12px/1.4 monospace;white-space:pre-wrap;user-select:text";

export function why(gl, { program, vertexShader, fragmentShader }) {
  // Three.js takes the program away when its material goes or changes meanwhile.
  if (!program || gl.isContextLost() || gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const words = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertexShader), gl.getShaderInfoLog(fragmentShader)];
  return words.map((text) => text?.trim()).filter(Boolean).join("\n") || "It gives no reason.";
}

export function refusals(gl) {
  const met = new WeakSet(), bad = [];
  let count = 0, note = null, card = "";
  if (new URLSearchParams(location.search).get("debug") === "shaders") {
    const names = gl.getExtension("WEBGL_debug_renderer_info");
    card = [names && gl.getParameter(names.UNMASKED_RENDERER_WEBGL),
      ...["MAX_TEXTURE_IMAGE_UNITS", "MAX_VERTEX_TEXTURE_IMAGE_UNITS", "MAX_COMBINED_TEXTURE_IMAGE_UNITS", "MAX_FRAGMENT_UNIFORM_VECTORS", "MAX_VERTEX_UNIFORM_VECTORS", "MAX_VARYING_VECTORS"].map((name) => `${name} ${gl.getParameter(gl[name])}`)].filter(Boolean).join("\n");
    note = document.body.appendChild(document.createElement("pre"));
    note.style.cssText = NOTE;
  }
  return (program) => {
    if (met.has(program)) return; // Many materials share one.
    met.add(program);
    const reason = why(gl, program), name = program.name || "without a name";
    count++;
    if (reason) bad.push(`${name}: ${reason}`), console.error(`The graphics card does not take the shader ${name}, and what it draws is missing.\n${reason}`);
    if (note) note.textContent = `${count} shaders, ${bad.length} refused\n${bad.map((text) => text + "\n").join("")}${card}`;
  };
}
