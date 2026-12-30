// Cut this first: a tab as the tower's are, and seven slots for it, in the sheet and at the kerf the
// tower will be cut with.  A small hole marks the first slot's end.  The third is the tower's own
// slot; each one after it is what a kerf 0.025 mm wider would give, and each before, narrower.  Read
// the `--kerf` for build.sh off the one the tab pushes into by hand and stays in.
unit mm
use std
use std.solids
use std.solids (union)
use smith.shapes
use smith.walls
use smith.dims (t, fit, snug, tab)

step := 0.025mm
plate := smith.shapes.Rect(x: 0mm, z: 0mm, w: 66mm, h: 16mm)
slots := solid(std.solids.Prism(face(plate.loop), from: -t, to: 0mm))
first := smith.walls.Hole(slots, x: 3mm, z: 7mm, w: 2mm, h: 2mm)
repeat 7 as i {
  // a wider kerf set at the sheet makes the tab longer and the slot shorter, by as much each
  over := (i - 2) * step
  slot := smith.walls.Hole(slots, x: 9mm + i * 8mm, z: 4mm, w: t + 2 * fit - over, h: tab + 2 * snug - 2 * over)
}
stem := smith.shapes.Rect(x: 0mm, z: -30mm, w: 18mm, h: 14mm)
tongue := solid(std.solids.Prism(face(stem.loop), from: -t, to: 0mm))
tip := smith.walls.Tenon(tongue, x: 9mm, z: -16mm, h: t, to: 1, w: tab)
