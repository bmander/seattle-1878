// What lies flat: the floors that square the building, the cornices, the eave and the courts.
// Each is drawn in plan at its own underside, x south along Second Avenue from the tower's centre
// line, y back from the avenue.
use std
use std.place (coords)
use std.solids
use std.solids (cut, union)
use smith.shapes
use smith.dims
use smith.dims (m, t, fit, ease, snug, tab, stub, plinth, coping,  street_n, street_s, south, yesler_in, deep, nc_from, nc_to, nc_deep,
  ec_from, ec_to, ec_deep, half, tower_d, pent_n, lap_n, lap_s)

// The building's outline at the wall's face, walked with the building on its left; every wall is
// one of its edges.
component Footprint() {
  in std.top {
    nw := point
    nw coords(du: -street_n, dv: 0mm) std.top
    loop := step(u: street_s) (second := line(nw, hint((street_s, 0mm)))) ->
            step(u: south, v: yesler_in) (yesler := line) -> step(v: deep) (south_f := line) ->
            step(u: ec_to) (alley_s := line) -> step(dv: -ec_deep) (ec_s := line) ->
            step(u: ec_from) (ec_b := line) -> step(v: deep) (ec_n := line) ->
            step(u: -street_n) (alley_n := line) -> step(v: nc_to) (north_a := line) ->
            step(du: nc_deep) (nc_e := line) -> step(v: nc_from) (nc_b := line) ->
            step(u: -street_n) (nc_w := line) -> (north_s := line) -> close
  }
}

// The same without its courts: the line the cornice follows.
component Hull() {
  in std.top {
    nw := point
    nw coords(du: -street_n, dv: 0mm) std.top
    loop := step(u: street_s) (second := line(nw, hint((street_s, 0mm)))) ->
            step(u: south, v: yesler_in) (yesler := line) -> step(v: deep) (south_f := line) ->
            step(u: -street_n) (alley := line) -> (north := line) -> close
  }
}

// A floor's tabs through a wall's liner, and its pins on through the skin.
component Pegs(body: solid, e: line, f: group) {
  repeat p in f.tabs {
    o := smith.shapes.Peg(e, at: p, w: tab, d0: t, from: left, d1: 2 * t + 1mm)
    peg := solid(std.solids.Prism(face(o.loop), from: 0mm, to: t))
    peg union body
  }
  when f.pw > 0mm { repeat p in f.pins {
    o2 := smith.shapes.Peg(e, at: p, w: f.pw, d0: 0.1mm, from: left, d1: t + 1mm)
    nib := solid(std.solids.Prism(face(o2.loop), from: 0mm, to: t))
    nib union body
  } }
}

// Slots for a wall's tabs coming up or down at the places `f.at`: for its liner, and for its skin,
// which runs into the liner's where both have a tab.
component Mortices(body: solid, e: line, f: group) {
  repeat p in f.at {
    o := smith.shapes.Peg(e, at: p, w: tab + 2 * snug, d0: t - fit, from: left, d1: 2 * t + fit)
    private construction void := solid(std.solids.Through(face(o.loop)))
    void cut body
  }
}
component SkinSlots(body: solid, e: line, f: group) {
  repeat p in f.at {
    o := smith.shapes.Peg(e, at: p, w: tab + 2 * snug, d0: fit, from: right, d1: t + fit)
    private construction void := solid(std.solids.Through(face(o.loop)))
    void cut body
  }
}

component Opening(body: solid, x0: Length, x1: Length, y0: Length, y1: Length) {
  o := smith.shapes.Plot(x0: x0, x1: x1, y0: y0, y1: y1)
  private construction void := solid(std.solids.Through(face(o.loop)))
  void cut body
}

// A floor of the main block: three alike, tabbed through every liner and pinned into every skin.
component Floor() {
  foot := Footprint()
  in_ := smith.shapes.Offset(foot.loop, d: 2 * t + fit, to: left)
  body := solid(std.solids.Prism(in_.f, from: 0mm, to: t))
  p1 := Pegs(body, foot.second, smith.dims.second)
  p2 := Pegs(body, foot.yesler, smith.dims.yesler)
  p3 := Pegs(body, foot.south_f, smith.dims.south_f)
  p4 := Pegs(body, foot.alley_s, smith.dims.alley_s)
  p5 := Pegs(body, foot.ec_s, smith.dims.ec_s)
  p6 := Pegs(body, foot.ec_b, smith.dims.ec_b)
  p7 := Pegs(body, foot.ec_n, smith.dims.ec_n)
  p8 := Pegs(body, foot.alley_n, smith.dims.alley_n)
  p9 := Pegs(body, foot.north_a, smith.dims.north_a)
  p10 := Pegs(body, foot.nc_e, smith.dims.nc_e)
  p11 := Pegs(body, foot.nc_b, smith.dims.nc_b)
  p12 := Pegs(body, foot.nc_w, smith.dims.nc_w)
  p13 := Pegs(body, foot.north_s, smith.dims.north_s)
}

// What the building stands on, pressed up last from below onto the feet of every wall, and of the
// walls and props under the courts.  Its top is the pavement at Second Avenue.
component Base() {
  hull := Hull()
  foot := Footprint()
  rim := smith.shapes.Offset(hull.loop, d: plinth, to: right)
  body := solid(std.solids.Prism(rim.f, from: 0mm, to: t))
  l1 := Mortices(body, foot.second, {at: smith.dims.second.tabs})
  l2 := Mortices(body, foot.yesler, {at: smith.dims.yesler.tabs})
  l3 := Mortices(body, foot.south_f, {at: smith.dims.south_f.tabs})
  l4 := Mortices(body, foot.alley_s, {at: smith.dims.alley_s.tabs})
  l5 := Mortices(body, foot.ec_s, {at: smith.dims.ec_s.tabs})
  l6 := Mortices(body, foot.ec_b, {at: smith.dims.ec_b.tabs})
  l7 := Mortices(body, foot.ec_n, {at: smith.dims.ec_n.tabs})
  l8 := Mortices(body, foot.alley_n, {at: smith.dims.alley_n.tabs})
  l9 := Mortices(body, foot.north_a, {at: smith.dims.north_a.tabs})
  l10 := Mortices(body, foot.nc_e, {at: smith.dims.nc_e.tabs})
  l11 := Mortices(body, foot.nc_b, {at: smith.dims.nc_b.tabs})
  l12 := Mortices(body, foot.nc_w, {at: smith.dims.nc_w.tabs})
  l13 := Mortices(body, foot.north_s, {at: smith.dims.north_s.tabs})
  s1 := SkinSlots(body, foot.second, {at: smith.dims.second.tabs})
  s2 := SkinSlots(body, foot.yesler, {at: smith.dims.yesler.tabs})
  s3 := SkinSlots(body, foot.south_f, {at: smith.dims.south_f.tabs})
  s4 := SkinSlots(body, foot.alley_s, {at: smith.dims.alley_s.tabs})
  s5 := SkinSlots(body, foot.alley_n, {at: smith.dims.alley_n.tabs})
  s6 := SkinSlots(body, foot.north_a, {at: smith.dims.north_a.tabs})
  s7 := SkinSlots(body, foot.north_s, {at: smith.dims.north_s.tabs})
  repeat x in [-street_n, -street_n + nc_deep] {
    n := Opening(body, x0: x - fit, x1: x + t + fit, y0: (nc_from + nc_to) / 2 - stub / 2 - snug, y1: (nc_from + nc_to) / 2 + stub / 2 + snug)
  }
  repeat y in [deep, deep - ec_deep] {
    e := Opening(body, x0: (ec_from + ec_to) / 2 - stub / 2 - snug, x1: (ec_from + ec_to) / 2 + stub / 2 + snug, y0: y - t - fit, y1: y + fit)
  }
}

// The two courts through a plate: open to the street at the wall's own line for the fronts' skin,
// and wider by the court walls' skin behind it.
component Courts(body: solid) {
  n_mouth := Opening(body, x0: -street_n - 20mm, x1: -street_n + t + ease, y0: nc_from, y1: nc_to)
  n_well := Opening(body, x0: -street_n + t - ease, x1: -street_n + nc_deep + t + ease, y0: nc_from - t - ease, y1: nc_to + t + ease)
  e_mouth := Opening(body, x0: ec_from, x1: ec_to, y0: deep - t - ease, y1: deep + 20mm)
  e_well := Opening(body, x0: ec_from - t - ease, x1: ec_to + t + ease, y0: deep - ec_deep - t - ease, y1: deep - t + ease)
}

// The same through the roof, which covers the courts' skins and stands out over them.
component Wells(body: solid) {
  n := Opening(body, x0: -street_n - 20mm, x1: -street_n + nc_deep - coping, y0: nc_from + coping, y1: nc_to - coping)
  e := Opening(body, x0: ec_from + coping, x1: ec_to - coping, y0: deep - ec_deep + coping, y1: deep + 20mm)
}

// A corner of a cornice cut square to its bisector, `c` back along each side.
component Clip(body: solid, x: Length, y: Length, cx: Length, cy: Length) {
  in std.top {
    p := point
    q := point
    r := point
    fix((x, y)) p
    fix((x + cx, y)) q
    fix((x, y + cy)) r
    loop := (pq := line(p, q)) -> (qr := line(q, r)) -> (rp := line(r, p)) -> close
  }
  private construction void := solid(std.solids.Through(face(loop)))
  void cut body
}

// One bracket, `w` wide, from the wall's line out to `out`.
component Bracket(body: solid, e: line, at: Length, out: Length) {
  o := smith.shapes.Peg(e, at: at, w: 0.75 * m, d0: out, from: right, d1: 1mm)
  peg := solid(std.solids.Prism(face(o.loop), from: 0mm, to: t))
  peg union body
}

// A layer of the main cornice, standing `out` from the wall all round but at the courts, and
// notched for Second Avenue's skin and liner, which rise through it into the tower.  `layer` 0
// carries the brackets and takes the skins' heads; the liners' run up through all three; 2 is the
// roof, and takes the courts' skins' heads and the feet of the tower and the penthouse.
component Cornice(out: Length, bracket: Length, layer: Int) {
  hull := Hull()
  foot := Footprint()
  rim := smith.shapes.Offset(hull.loop, d: out, to: right)
  body := solid(std.solids.Prism(rim.f, from: 0mm, to: t))
  when layer < 2 { courts := Courts(body) }
  when layer == 2 { wells := Wells(body) }
  front := Opening(body, x0: -lap_n, x1: lap_s, y0: -20mm, y1: 1mm)
  tower := Opening(body, x0: -half - ease, x1: half + ease, y0: 0mm - ease, y1: 2 * t + ease)
  when layer > 0 {
    clip := out * 0.6
    nw := Clip(body, x: -street_n - out, y: -out, cx: clip, cy: clip)
    ne := Clip(body, x: -street_n - out, y: deep + out, cx: clip, cy: -clip)
    se := Clip(body, x: south + out, y: deep + out, cx: -clip, cy: -clip)
  }
  when layer == 0 {
    repeat p in [1.0, 5.55, 21.65, 26.1] { b1 := Bracket(body, hull.second, at: p * m, out: bracket) }
    repeat p in [0.9, 4.77, 9.3, 13.82, 17.7] { b2 := Bracket(body, hull.yesler, at: p * m, out: bracket) }
    repeat p in [0.6, 5.93, 11.43, 16.75] { b3 := Bracket(body, hull.south_f, at: p * m, out: bracket) }
    repeat p in [0.6, 4.93, 9.51, 13.8, 21.2, 26.3, 31.5, 36.3] { b4 := Bracket(body, hull.alley, at: p * m, out: bracket) }
    repeat p in [0.6, 6.78, 13.0, 20.45, 26.55, 32.6] { b5 := Bracket(body, hull.north, at: p * m, out: bracket) }
    k1 := SkinSlots(body, foot.second, {at: smith.dims.second.wings})
    k2 := SkinSlots(body, foot.yesler, {at: smith.dims.yesler.pins})
    k3 := SkinSlots(body, foot.south_f, {at: smith.dims.south_f.pins})
    k4 := SkinSlots(body, foot.alley_s, {at: smith.dims.alley_s.pins})
    k5 := SkinSlots(body, foot.alley_n, {at: smith.dims.alley_n.pins})
    k6 := SkinSlots(body, foot.north_a, {at: smith.dims.north_a.pins})
    k7 := SkinSlots(body, foot.north_s, {at: smith.dims.north_s.pins})
  }
  s1 := Mortices(body, foot.second, {at: smith.dims.second.wings})
  s2 := Mortices(body, foot.yesler, {at: smith.dims.yesler.tabs})
  s3 := Mortices(body, foot.south_f, {at: smith.dims.south_f.tabs})
  s4 := Mortices(body, foot.alley_s, {at: smith.dims.alley_s.tabs})
  s5 := Mortices(body, foot.ec_s, {at: smith.dims.ec_s.tabs})
  s6 := Mortices(body, foot.ec_b, {at: smith.dims.ec_b.tabs})
  s7 := Mortices(body, foot.ec_n, {at: smith.dims.ec_n.tabs})
  s8 := Mortices(body, foot.alley_n, {at: smith.dims.alley_n.tabs})
  s9 := Mortices(body, foot.north_a, {at: smith.dims.north_a.tabs})
  s10 := Mortices(body, foot.nc_e, {at: smith.dims.nc_e.tabs})
  s11 := Mortices(body, foot.nc_b, {at: smith.dims.nc_b.tabs})
  s12 := Mortices(body, foot.nc_w, {at: smith.dims.nc_w.tabs})
  s13 := Mortices(body, foot.north_s, {at: smith.dims.north_s.tabs})
  when layer == 2 {
    c1 := SkinSlots(body, foot.ec_s, {at: smith.dims.ec_s.tabs})
    c2 := SkinSlots(body, foot.ec_b, {at: smith.dims.ec_b.tabs})
    c3 := SkinSlots(body, foot.ec_n, {at: smith.dims.ec_n.tabs})
    c4 := SkinSlots(body, foot.nc_e, {at: smith.dims.nc_e.tabs})
    c5 := SkinSlots(body, foot.nc_b, {at: smith.dims.nc_b.tabs})
    c6 := SkinSlots(body, foot.nc_w, {at: smith.dims.nc_w.tabs})
    shaft := Shaft()
    t1 := Mortices(body, shaft.south, {at: smith.dims.tower_side.ends})
    u1 := SkinSlots(body, shaft.south, {at: smith.dims.tower_side.feet})
    t2 := Mortices(body, shaft.back, {at: smith.dims.tower_back.ends})
    u2 := SkinSlots(body, shaft.back, {at: smith.dims.tower_back.feet})
    t3 := Mortices(body, shaft.north, {at: smith.dims.tower_side.ends})
    u3 := SkinSlots(body, shaft.north, {at: smith.dims.tower_side.feet})
    pent := Opening(body, x0: -pent_n / 2 + ec_from / 2 - tab / 2 - snug, x1: -pent_n / 2 + ec_from / 2 + tab / 2 + snug,
                    y0: deep - ec_deep - t - fit, y1: deep - ec_deep + fit)
    repeat x in [-pent_n + t / 2, ec_from - t / 2] {
      side := Opening(body, x0: x - t / 2 - fit, x1: x + t / 2 + fit, y0: 72mm - tab / 2 - snug, y1: 72mm + tab / 2 + snug)
    }
  }
}

// ---- the tower ---------------------------------------------------------------------------------

component Shaft() {
  in std.top {
    nw := point
    nw coords(du: -half, dv: 0mm) std.top
    loop := step(du: 2 * half) (front := line(nw, hint((half, 0mm)))) -> step(dv: tower_d) (south := line) ->
            step(du: -2 * half) (back := line) -> (north := line) -> close
  }
}

// A floor of the tower, tabbed to its three rear walls.  It only meets Second Avenue's liner, which
// rises from the ground: the three walls and two floors are made up first and lowered behind it,
// their feet into the roof, and a tab forward would stop them.
component TowerFloor() {
  shaft := Shaft()
  in_ := smith.shapes.Offset(shaft.loop, d: 2 * t + fit, to: left)
  body := solid(std.solids.Prism(in_.f, from: 0mm, to: t))
  p2 := Pegs(body, shaft.south, smith.dims.tower_side)
  p3 := Pegs(body, shaft.back, smith.dims.tower_back)
  p4 := Pegs(body, shaft.north, smith.dims.tower_side)
}

// A ring of the tower's cornice, dropped over the liners onto the skins, whose heads run up through
// all three; the observatory's feet come down through the upper two.  Each slot opens on the hole, and
// the liner in it keeps the tab in.
component Crown(out: Length, bracket: Length, layer: Int) {
  shaft := Shaft()
  rim := smith.shapes.Offset(shaft.loop, d: out, to: right)
  hole := smith.shapes.Offset(shaft.loop, d: t - ease, to: left)
  body := solid(std.solids.Prism(rim.f, from: 0mm, to: t))
  private construction void := solid(std.solids.Through(hole.f))
  void cut body
  when layer > 0 {
    clip := out * 0.6
    c1 := Clip(body, x: -half - out, y: -out, cx: clip, cy: clip)
    c2 := Clip(body, x: half + out, y: -out, cx: -clip, cy: clip)
    c3 := Clip(body, x: half + out, y: tower_d + out, cx: -clip, cy: -clip)
    c4 := Clip(body, x: -half - out, y: tower_d + out, cx: clip, cy: -clip)
  }
  when layer == 0 {
    repeat p in [0.6, 5.59, 11.31, 16.3] {
      f1 := Bracket(body, shaft.front, at: p * m, out: bracket)
      f2 := Bracket(body, shaft.back, at: p * m, out: bracket)
    }
    repeat p in [0.6, 6.8, 13.0] {
      s1 := Bracket(body, shaft.south, at: p * m, out: bracket)
      s2 := Bracket(body, shaft.north, at: p * m, out: bracket)
    }
  }
  h1 := SkinSlots(body, shaft.front, {at: smith.dims.tower_back.pins})
  h2 := SkinSlots(body, shaft.south, {at: smith.dims.tower_side.pins})
  h3 := SkinSlots(body, shaft.back, {at: smith.dims.tower_back.pins})
  h4 := SkinSlots(body, shaft.north, {at: smith.dims.tower_side.pins})
  when layer > 0 {
    o1 := SkinSlots(body, shaft.front, {at: smith.dims.look_front.feet})
    o2 := SkinSlots(body, shaft.south, {at: smith.dims.look_side.feet})
    o3 := SkinSlots(body, shaft.back, {at: smith.dims.look_front.feet})
    o4 := SkinSlots(body, shaft.north, {at: smith.dims.look_side.feet})
  }
}

// The plate over the observatory: the liners' tabs come up into it, the spire's ribs down.
component Eave() {
  shaft := Shaft()
  rim := smith.shapes.Offset(shaft.loop, d: 0.28 * m, to: right)
  body := solid(std.solids.Prism(rim.f, from: 0mm, to: t))
  m1 := Mortices(body, shaft.front, {at: smith.dims.tower_back.ends})
  m2 := Mortices(body, shaft.south, {at: smith.dims.tower_side.ends})
  m3 := Mortices(body, shaft.back, {at: smith.dims.tower_back.ends})
  m4 := Mortices(body, shaft.north, {at: smith.dims.tower_side.ends})
  repeat x in [-10mm, 10mm] {
    a := Opening(body, x0: x - tab / 2 - snug, x1: x + tab / 2 + snug, y0: tower_d / 2 - t / 2 - fit, y1: tower_d / 2 + t / 2 + fit)
    b := Opening(body, x0: -t / 2 - fit, x1: t / 2 + fit, y0: tower_d / 2 + x - tab / 2 - snug, y1: tower_d / 2 + x + tab / 2 + snug)
  }
}

// ---- the courts and the penthouse ----------------------------------------------------------------

// A court's floor, `w` between the walls and `d` deep from the front; drawn on the mouth's middle,
// y into the building.  The three skins stand in its edges, `foot` from the front at the sides, the
// liners behind keeping them there; the closing wall and the prop come up into it from below.
component CourtFloor(w: Length, d: Length, foot: Length) {
  o := smith.shapes.Plot(x0: -w / 2 + fit, x1: w / 2 - fit, y0: 0mm, y1: d)
  body := solid(std.solids.Prism(face(o.loop), from: 0mm, to: t))
  o2 := smith.shapes.Plot(x0: -w / 2 - t + fit, x1: w / 2 + t - fit, y0: t + fit, y1: d + t - fit)
  ears := solid(std.solids.Prism(face(o2.loop), from: 0mm, to: t))
  ears union body
  wall := Opening(body, x0: -stub / 2 - snug, x1: stub / 2 + snug, y0: -1mm, y1: t + fit)
  prop := Opening(body, x0: -stub / 2 - snug, x1: stub / 2 + snug, y0: d - fit, y1: d + t + 1mm)
  repeat x in [-w / 2 + 5mm, w / 2 - 5mm] {
    back := Opening(body, x0: x - stub / 2 - snug, x1: x + stub / 2 + snug, y0: d - fit, y1: d + t + 1mm)
  }
  left_ := Opening(body, x0: -w / 2 - t - 1mm, x1: -w / 2 + fit, y0: foot - stub / 2 - snug, y1: foot + stub / 2 + snug)
  right_ := Opening(body, x0: w / 2 - fit, x1: w / 2 + t + 1mm, y0: foot - stub / 2 - snug, y1: foot + stub / 2 + snug)
}
