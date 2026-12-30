// Outlines the parts are made of: a rectangle in a wall, a rectangle on a wall in plan, and a walk
// offset from another.
use std
use std.place (coords)
use std.solids
use std.solids (cut, union)

// A rectangle in the frame's front, `x`, `z` its lower left corner.
component Rect(x: Length, z: Length, w: Length, h: Length) {
  in std.front {
    foot := point
    foot coords(du: x, dv: z) std.front
    loop := step(du: w) (sill := line(foot, hint((x + w, z)))) -> step(dv: h) (jamb := line) ->
            step(du: -w) (head := line) -> (rise := line) -> close
  }
}

// The walk `ring`, every edge moved `d` to one side: its left is into the building.
component Offset(ring: path, d: Length, to: Side) {
  in std.top {
    cycle e in ring {
      p := point hint((e.p1.x, e.p1.y))
      s := line(p, next.p)
      s parallel e
      p distance(d, side: to) e
    }
    f := face(s)
  }
}

// A rectangle in plan on the edge `e`: `w` wide about the place `at` along it, from `d0` on
// the side `from` of it to `d1` on its left.
component Peg(e: line, at: Length, w: Length, d0: Length, from: Side, d1: Length) {
  in std.top {
    a := point hint(at: e.p1, toward: e.p2, by: 0.4)
    b := point hint(at: e.p1, toward: e.p2, by: 0.6)
    c := point hint((b.x, b.y))
    d := point hint((a.x, a.y))
    e.p1 distance(at - w / 2, along: e) a
    e.p1 distance(at + w / 2, along: e) b
    e.p1 distance(at + w / 2, along: e) c
    e.p1 distance(at - w / 2, along: e) d
    a distance(d0, side: from) e
    b distance(d0, side: from) e
    c distance(d1, side: left) e
    d distance(d1, side: left) e
    loop := (ab := line(a, b)) -> (bc := line(b, c)) -> (cd := line(c, d)) -> (da := line(d, a)) -> close
  }
}

// A rectangle in plan by its two corners.
component Plot(x0: Length, x1: Length, y0: Length, y1: Length) {
  in std.top {
    foot := point
    foot coords(du: x0, dv: y0) std.top
    loop := step(du: x1 - x0) (front := line(foot, hint((x1, y0)))) -> step(dv: y1 - y0) (right := line) ->
            step(du: x0 - x1) (back := line) -> (left := line) -> close
  }
}
