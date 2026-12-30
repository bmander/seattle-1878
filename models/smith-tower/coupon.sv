// Cut this first: a tab and seven slots of it, from 2.9 to 3.5 mm wide, in the sheet and at the
// kerf the tower will be cut with.  The slot the tab pushes into by hand is the one to match: the
// tower's are `t + 2 * fit`, 3.1 mm, the third.
unit mm
use std
use std.solids
use std.solids (union)
use smith.shapes
use smith.walls
use smith.dims (t, fit, tab)

plate := smith.shapes.Rect(x: 0mm, z: 0mm, w: 62mm, h: 16mm)
slots := solid(std.solids.Prism(face(plate.loop), from: -t, to: 0mm))
repeat 7 as i {
  slot := smith.walls.Hole(slots, x: 5mm + i * 8mm, z: 4mm, w: 2.9mm + i * 0.1mm, h: tab + 2 * fit)
}
stem := smith.shapes.Rect(x: 0mm, z: -30mm, w: 18mm, h: 14mm)
tongue := solid(std.solids.Prism(face(stem.loop), from: -t, to: 0mm))
tip := smith.walls.Tenon(tongue, x: 9mm, z: -16mm)
