// The pyramid, the lantern on it, the penthouse and the struts across the courts.
use std
use std.place (coords)
use std.shapes
use std.solids
use std.solids (cut, union)
use smith.shapes
use smith.walls
use smith.plates
use smith.dims (m, t, fit, tab, tiers, snug, stub, mast, knuckles, knuckle, roof, pent_top, strut_end,
  spire_win_w, spire_win_h, tongue_h, tongue_in)

// One pointed window in a sloping face, its foot's middle at (`x`, `z`), with a line round it for
// its hood.
component Pointed(body: solid, x: Length, z: Length, w: Length, h: Length) {
  in std.front {
    a := point
    b := point
    top := point
    fix((x - w / 2, z)) a
    fix((x + w / 2, z)) b
    fix((x, z + h)) top
    cr := point hint((x - 1.2 * w, z))        // the right side's centre stands off to the left
    cl := point hint((x + 1.2 * w, z))
    cr level(v) a
    cl level(v) a
    loop := (foot := line(a, b)) -> (right := arc(center: cr, start: b, end: top)) ->
            (left := arc(center: cl, start: top, end: a)) -> close
  }
  private construction void := solid(std.solids.Through(face(loop)))
  void cut body
}

component Hood(body: solid, x: Length, z: Length, w: Length, h: Length) {
  in std.front {
    a := point
    b := point
    top := point
    fix((x - w / 2, z)) a
    fix((x + w / 2, z)) b
    fix((x, z + h)) top
    cr := point hint((x - 1.2 * w, z))
    cl := point hint((x + 1.2 * w, z))
    cr level(v) a
    cl level(v) a
    right := arc(center: cr, start: b, end: top)
    left := arc(center: cl, start: top, end: a)
  }
  right in body.near
  left in body.near
}

// A face of the pyramid: `a` and `b` its half widths at the eave and the head, `rise` its height up
// the slope, `short` how far it stops inside its two hips for the faces it stands between, `lift`
// where its foot is cut so its back clears the eave, `gap` its windows' spacing.  Two fingers on each
// hip join it to its neighbours: one that stops `short` has them, the full ones the notches, `deep`.
component SpireFace(a: Length, b: Length, rise: Length, short: Length, lift: Length, gap: Length, up: Scalar, deep: Length) {
  in std.front {
    h0 := point
    h1 := point
    h2 := point
    h3 := point
    fix((-a, 0mm)) h0
    fix((a, 0mm)) h1
    fix((b, rise)) h2
    fix((-b, rise)) h3
    construction hip_r := line(h1, h2)
    construction hip_l := line(h3, h0)
    construction hip_u := line(h0, h3)
    p0 := point hint((-a + short, lift))
    p1 := point hint((a - short, lift))
    p2 := point hint((b - short, rise))
    p3 := point hint((-b + short, rise))
    h0 distance(lift, along: v) p0
    h0 distance(lift, along: v) p1
    p2 level(v) h2
    p3 level(v) h3
    p1 distance(short, side: left) hip_r
    p2 distance(short, side: left) hip_r
    p0 distance(short, side: left) hip_l
    p3 distance(short, side: left) hip_l
    loop := (foot := line(p0, p1)) -> (right := line(p1, p2)) -> (head := line(p2, p3)) -> (left := line(p3, p0)) -> close
    // the ribs along the hips
    r1 := point hint((a - 5mm, 3mm))
    r2 := point hint((b + 5mm, rise * 0.8))
    r3 := point hint((-b - 5mm, rise * 0.8))
    r0 := point hint((-a + 5mm, 3mm))
    h0 distance(3mm, along: v) r0
    h0 distance(3mm, along: v) r1
    h0 distance(0.8 * rise, along: v) r2
    h0 distance(0.8 * rise, along: v) r3
    r1 distance(1.25 * m, side: left) hip_r
    r2 distance(1.25 * m, side: left) hip_r
    r0 distance(1.25 * m, side: left) hip_l
    r3 distance(1.25 * m, side: left) hip_l
    rib_r := line(r1, r2)
    rib_l := line(r3, r0)
  }
  body := solid(std.solids.Prism(face(loop), from: -t, to: 0mm))
  repeat r in tiers {
    repeat r.n as i {
      win := Pointed(body, x: (i - (r.n - 1) / 2) * gap, z: r.z * m * up, w: spire_win_w, h: spire_win_h)
      hood := Hood(body, x: (i - (r.n - 1) / 2) * gap, z: r.z * m * up, w: 1.75 * m, h: 1.95 * m)
    }
  }
  repeat at in knuckles {
    f_r := Finger(body, hip: hip_r, foot: h1, at: at, inward: left, short: short, deep: deep)
    f_l := Finger(body, hip: hip_u, foot: h0, at: at, inward: right, short: short, deep: deep)
  }
  rib_r in body.near
  rib_l in body.near
}

// A finger on a hip, or the notch for one, its middle `at` up the hip from its foot.
component Finger(body: solid, hip: line, foot: point, at: Length, inward: Side, short: Length, deep: Length) {
  in std.front {
    a := point hint(at: hip.p1, toward: hip.p2, by: 0.3)
    b := point hint(at: hip.p1, toward: hip.p2, by: 0.5)
    c := point hint((b.x, b.y))
    d := point hint((a.x, a.y))
    foot distance(at - knuckle / 2 - if(short > 0mm, 0mm, snug), along: hip) a
    foot distance(at + knuckle / 2 + if(short > 0mm, 0mm, snug), along: hip) b
    foot distance(at + knuckle / 2 + if(short > 0mm, 0mm, snug), along: hip) c
    foot distance(at - knuckle / 2 - if(short > 0mm, 0mm, snug), along: hip) d
    a distance(if(short > 0mm, 0.1mm, 0mm), side: inward) hip
    b distance(if(short > 0mm, 0.1mm, 0mm), side: inward) hip
    c distance(if(short > 0mm, short + 1mm, deep), side: inward) hip
    d distance(if(short > 0mm, short + 1mm, deep), side: inward) hip
    loop := (ab := line(a, b)) -> (bc := line(b, c)) -> (cd := line(c, d)) -> (da := line(d, a)) -> close
  }
  when short > 0mm {
    peg := solid(std.solids.Prism(face(loop), from: -t, to: 0mm))
    peg union body
  }
  when short == 0mm {
    private construction void := solid(std.solids.Through(face(loop)))
    void cut body
  }
}

// A rib's tenon in the window whose sill is `z` up the pyramid: square to the face, which stands `out`
// from the axis at its foot.  `sg` is the side of the axis, `inward` and `above` the sides of the
// face's line going up and of the sill's going in.
component Tongue(body: solid, out: Length, lean: Scalar, h: Length, z: Length, sg: Scalar, inward: Side, above: Side) {
  in std.front {
    f0 := point
    f1 := point
    n0 := point
    fix((sg * out, 0mm)) f0
    fix((sg * (out - lean * h), h)) f1
    fix((sg * (out - lean * z), z)) n0
    construction outside := line(f0, f1)
    n1 := point hint((sg * (out - lean * z - 5mm), z - 2mm))
    construction sill := line(n0, n1)
    sill perpendicular outside
    n1 distance(t, side: inward) outside
    p0 := point hint((sg * (out - lean * z - 4mm), z - 1mm))
    p1 := point hint((sg * (out - lean * z - 1mm), z))
    p2 := point hint((sg * (out - lean * z - 2mm), z + 3mm))
    p3 := point hint((sg * (out - lean * z - 5mm), z + 2mm))
    p0 distance(t + 0.5mm, side: inward) outside
    p3 distance(t + 0.5mm, side: inward) outside
    p1 distance(tongue_in, side: inward) outside
    p2 distance(tongue_in, side: inward) outside
    p0 distance(fit, side: above) sill
    p1 distance(fit, side: above) sill
    p2 distance(tongue_h, side: above) sill
    p3 distance(tongue_h, side: above) sill
    loop := (low := line(p0, p1)) -> (end := line(p1, p2)) -> (high := line(p2, p3)) -> (root := line(p3, p0)) -> close
  }
  peg := solid(std.solids.Prism(face(loop), from: -t / 2, to: t / 2))
  peg union body
}

// One of the two crossed ribs inside the pyramid, `out` the faces' distance from the axis at its foot,
// with a tenon for each window on their middle lines.  `lap` 1 is slotted from its head, 0 from its foot; that
// one carries the lantern's mast, up to `top`.
component Rib(a: Length, out: Length, lean: Scalar, h: Length, lap: Int, top: Length) {
  in std.front {
    foot := point
    foot coords(du: -a, dv: 0mm) std.front
    loop := step(du: 2 * a) (sill := line(foot, hint((a, 0mm)))) -> step(du: -lean * h, dv: h) (right := line) ->
            step(du: -2 * (a - lean * h)) (head := line) -> (left := line) -> close
  }
  body := solid(std.solids.Prism(face(loop), from: -t / 2, to: t / 2))
  repeat x in [-10mm, 10mm] {
    o := smith.shapes.Rect(x: x - tab / 2, z: -t, w: tab, h: t + 0.5mm)
    peg := solid(std.solids.Prism(face(o.loop), from: -t / 2, to: t / 2))
    peg union body
  }
  when lap == 0 {
    pole := smith.shapes.Rect(x: -mast / 2, z: h - 1mm, w: mast, h: top - h + 1mm)
    stick := solid(std.solids.Prism(face(pole.loop), from: -t / 2, to: t / 2))
    stick union body
  }
  repeat r in tiers {
    when r.n == 1 or r.n == 3 {
      right_t := Tongue(body, out: out, lean: lean, h: h, z: r.z * m, sg: 1, inward: left, above: right)
      left_t := Tongue(body, out: out, lean: lean, h: h, z: r.z * m, sg: -1, inward: right, above: left)
    }
  }
  when lap == 1 { slot := smith.walls.Hole(body, x: -t / 2 - fit, z: h / 2, w: t + 2 * fit, h: h) }
  when lap == 0 { slot0 := smith.walls.Hole(body, x: -t / 2 - fit, z: -t, w: t + 2 * fit, h: h / 2 + t) }
}

// The lantern's layers, each with a square hole for the mast.
component Eye(body: solid) {
  o := smith.shapes.Plot(x0: -t / 2 - fit, x1: t / 2 + fit, y0: -mast / 2 - snug, y1: mast / 2 + snug)
  private construction void := solid(std.solids.Through(face(o.loop)))
  void cut body
}
component Round(d: Length) {
  in std.top {
    o := point
    fix((0mm, 0mm)) o
    rim := circle(center: o) hint(r: d / 2)
    radius(d / 2) rim
  }
  body := solid(std.solids.Prism(face(rim), from: 0mm, to: t))
  eye := Eye(body)
}

component Octagon(d: Length) {
  in std.top {
    o := point
    fix((0mm, 0mm)) o
    e := point
    e coords(du: 10mm, dv: 0mm) std.top
    construction ref := line(o, e)
    oct := std.shapes.Polygon(o, ref, n: 8, r: d / 2, phase: 22.5deg)
  }
  body := solid(std.solids.Prism(face(oct.e), from: 0mm, to: t))
  eye := Eye(body)
}

component Cap(w: Length, d: Length) {
  slab := smith.shapes.Plot(x0: -w / 2, x1: w / 2, y0: -d / 2, y1: d / 2)
  body := solid(std.solids.Prism(face(slab.loop), from: 0mm, to: t))
  eye := Eye(body)
}

// A strut across a court's mouth: level on top, an arch under, its ends run `key` into the skins'
// notches on both sides.
component Strut(span: Length, key: Length) {
  in std.front {
    a := point
    b := point
    k := point
    fix((0mm, -strut_end)) a
    fix((span, -strut_end)) b
    p := fix((span + key - fit, -strut_end)) point
    c := fix((span + key - fit, 0mm)) point
    d := fix((fit - key, 0mm)) point
    q := fix((fit - key, -strut_end)) point
    fix((span / 2, -0.6 * m)) k
    o := point hint((span / 2, -8 * m))
    under := arc(center: o, start: b, end: a)
    k coincident under
    loop := (right := line(c, p)) -> (foot_r := line(p, b)) -> under -> (foot_l := line(a, q)) -> (left := line(q, d)) -> (top := line(d, c)) -> close
  }
  body := solid(std.solids.Prism(face(loop), from: -t, to: 0mm))
}

// A wall of the penthouse, `l` long, with `n` windows in two groups if any, a tab into the roof and one
// into the lid.
component PentWall(l: Length, n: Int, at: Length) {
  o := smith.shapes.Rect(x: 0mm, z: roof, w: l, h: pent_top - t - roof)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  down := smith.walls.Tenon(body, x: at, z: roof, h: t, to: -1, w: tab)
  up := smith.walls.Tenon(body, x: l / 2, z: pent_top - t, h: t, to: 1, w: tab)
  repeat n as i {
    w := smith.walls.Hole(body, x: (0.85 + 2 * i + if(i >= 3, 0.85, 0)) * m, z: 77.0 * m, w: 1.1 * m, h: 2.3 * m)
  }
}

// A wall or prop under a court's floor, a tab into the base plate and one into the floor.
component Sheet(w: Length, h: Length) {
  o := smith.shapes.Rect(x: 0mm, z: 0mm, w: w, h: h)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  down := smith.walls.Tenon(body, x: w / 2, z: 0mm, h: t, to: -1, w: stub)
  up := smith.walls.Tenon(body, x: w / 2, z: h, h: t, to: 1, w: stub)
}

// The penthouse's lid, notched on three sides for its walls' heads.
component Lid(w: Length, d: Length) {
  o := smith.shapes.Plot(x0: 0mm, x1: w, y0: 0mm, y1: d)
  body := solid(std.solids.Prism(face(o.loop), from: 0mm, to: t))
  n := smith.plates.Opening(body, x0: -1mm, x1: t + fit, y0: d / 2 - tab / 2 - snug, y1: d / 2 + tab / 2 + snug)
  s := smith.plates.Opening(body, x0: w - t - fit, x1: w + 1mm, y0: d / 2 - tab / 2 - snug, y1: d / 2 + tab / 2 + snug)
  e := smith.plates.Opening(body, x0: w / 2 - tab / 2 - snug, x1: w / 2 + tab / 2 + snug, y0: d - t - fit, y1: d + 1mm)
}
