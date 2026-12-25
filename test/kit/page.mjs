// A page without a screen, for modules that paint on a canvas. Everything asked of the pen
// gives something that can be asked again.
const box = { width: 40, actualBoundingBoxAscent: 1, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 1 };
const pen = new Proxy({}, {
  get: (o, k) => o[k] ?? (k === "measureText" ? () => ({ ...box }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }) : () => pen),
  set: (o, k, v) => { o[k] = v; return true; },
});
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => pen }) };
