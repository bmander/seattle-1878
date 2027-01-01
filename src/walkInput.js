// Pointer coordinates are CSS pixels, independent of screen density.
const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
const slop = e => e.pointerType === "touch" ? 10 : 6;
// Whether a tap makes a double tap with the last one. Phones need not synthesize dblclick.
export const twice = (e, last) => e.timeStamp - last.timeStamp <= 450 && distance(e, last) <= 36;

// In Game Mode crosshair() gives the point in the middle that the mouse stands for, see gameMode.js,
// and aim() hears of it before the view turns.
export function walkInput(canvas, { enabled, hover, pan, zoom, setZoom, pick, travel, crosshair = () => null, aim }) {
  const points = new Map();
  let turned = -Infinity; // when the mouse has last turned the view without a button
  let tapping = false, pinch, lastTap, mouseTarget, firstClick;

  function reset() {
    points.clear();
    tapping = firstClick = false;
    pinch = lastTap = mouseTarget = null;
  }

  function startPinch() {
    // Use a fixed baseline so successive left/right events don't compound
    // rounding errors. Reset the baseline when the pair of fingers changes.
    const [a, b] = points.values();
    pinch = { span: Math.max(1, distance(a, b)), zoom: zoom() };
  }

  canvas.onpointerdown = e => {
    if (!enabled() || e.button !== 0) return;
    const touch = e.pointerType === "touch";
    if (points.size && (!touch || points.values().next().value.pointerType !== "touch")) return;
    if (!points.size && !e.isPrimary) return;
    // A mouse without a cursor cannot leave the canvas, and the browser refuses to capture it.
    if (!crosshair()) canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    tapping = points.size === 1;
    mouseTarget = null;
    if (touch) firstClick = false;
    if (!touch || !tapping) lastTap = null;
    if (points.size === 2) {
      hover();
      startPinch();
    }
  };

  canvas.onpointermove = e => {
    const middle = e.pointerType !== "touch" && crosshair();
    if (middle) {
      if (!enabled() || !e.movementX && !e.movementY) return;
      turned = performance.now();
      aim(...middle);
      // The view goes where the mouse goes. A drag pulls the scene along instead.
      pan(-e.movementX, -e.movementY);
      return;
    }
    const prev = points.get(e.pointerId);
    if (!prev) {
      if (!points.size && e.pointerType !== "touch") hover(e.clientX, e.clientY);
      return;
    }
    if (!enabled()) return reset();
    if (points.size > 1) {
      points.set(e.pointerId, e);
      if (points.size === 2) {
        const [a, b] = points.values();
        setZoom(pinch.zoom * distance(a, b) / pinch.span, pinch);
      }
      return;
    }
    if (tapping && distance(prev, e) < slop(e)) return;
    tapping = false;
    lastTap = null;
    points.set(e.pointerId, e);
    hover();
    pan(e.clientX - prev.clientX, e.clientY - prev.clientY);
  };

  function release(e) {
    if (!points.delete(e.pointerId)) return;
    tapping = false;
    pinch = null;
    if (points.size === 2) startPinch();
  }
  canvas.onpointercancel = canvas.onlostpointercapture = e => {
    // Normal capture loss follows pointerup. Don't discard the first tap
    // or the other finger's capture when that happens.
    if (!points.has(e.pointerId)) return;
    lastTap = null;
    release(e);
  };
  canvas.onpointerleave = () => { if (!points.size) hover(); };
  canvas.onpointerup = e => {
    const prev = points.get(e.pointerId);
    if (!prev) return;
    const middle = crosshair(), tap = tapping && (middle || distance(prev, e) < slop(e));
    release(e);
    if (!tap || !enabled()) return resetTap();
    const touch = e.pointerType === "touch";
    const dest = pick(...(middle ?? [e.clientX, e.clientY]), touch);
    if (!touch) {
      mouseTarget = dest;
      return;
    }
    // Both taps must hit walkable ground, and the second tap determines
    // the actual landing.
    if (dest && lastTap && twice(e, lastTap)) {
      lastTap = null;
      travel(dest);
    } else {
      lastTap = dest ? e : null;
    }
  };
  function resetTap() {
    lastTap = null;
    firstClick = false;
  }

  // Preserve the desktop's native double-click interval. A captured drag
  // or a synthetic click after a touch has no mouse destination.
  canvas.onclick = e => {
    firstClick = !!mouseTarget && (e.detail === 1 || firstClick);
  };
  canvas.ondblclick = e => {
    if (firstClick && mouseTarget && e.button === 0 && enabled()) travel(mouseTarget);
    firstClick = false;
  };
  return { reset, get active() { return points.size > 0 || performance.now() - turned < 150; } };
}
