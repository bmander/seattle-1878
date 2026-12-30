// What lies flat: the floors that square the building, the cornices, the eave and the courts.
// Each is drawn in plan at its own underside, x south along Second Avenue from the tower's centre
// line, y back from the avenue.
use std
use std.place (coords)
use std.solids
use std.solids (cut, union)
use smith.shapes
use smith.dims
use smith.dims (m, t, fit, ease, tab, street_n, street_s, south, yesler_in, deep, nc_from, nc_to, nc_deep,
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

component Pegs(body: solid, e: line, f: group) {
  repeat p in f.tabs {
    o := smith.shapes.Peg(e, at: p, w: tab, d0: t, from: left, d1: 2 * t + 1mm)
    peg := solid(std.solids.Prism(face(o.loop), from: 0mm, to: t))
    peg union body
  }
}

// Slots over the same places, for a wall's tabs coming up or down.
component Mortices(body: solid, e: line, f: group, d: Length) {
  repeat p in f.tabs {
    o := smith.shapes.Peg(e, at: p, w: tab + 2 * fit, d0: d - fit, from: left, d1: d + t + fit)
    private construction void := solid(std.solids.Through(face(o.loop)))
    void cut body
  }
}

component Opening(body: solid, x0: Length, x1: Length, y0: Length, y1: Length) {
  o := smith.shapes.Plot(x0: x0, x1: x1, y0: y0, y1: y1)
  private construction void := solid(std.solids.Through(face(o.loop)))
  void cut body
}

// A floor of the main block: four alike, tabbed through every liner.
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

// The two courts through a plate: open to the street at the wall's own line for the fronts' skin,
// and wider by the court walls' skin behind it.
component Courts(body: solid) {
  n_mouth := Opening(body, x0: -street_n - 20mm, x1: -street_n + t + ease, y0: nc_from, y1: nc_to)
  n_well := Opening(body, x0: -street_n + t - ease, x1: -street_n + nc_deep + t + ease, y0: nc_from - t - ease, y1: nc_to + t + ease)
  e_mouth := Opening(body, x0: ec_from, x1: ec_to, y0: deep - t - ease, y1: deep + 20mm)
  e_well := Opening(body, x0: ec_from - t - ease, x1: ec_to + t + ease, y0: deep - ec_deep - t - ease, y1: deep - t + ease)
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
// takes the base liners' tabs and carries the brackets; 2 is the roof, and takes the tower's.
component Cornice(out: Length, bracket: Length, layer: Int) {
  hull := Hull()
  foot := Footprint()
  rim := smith.shapes.Offset(hull.loop, d: out, to: right)
  body := solid(std.solids.Prism(rim.f, from: 0mm, to: t))
  courts := Courts(body)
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
    s1 := Mortices(body, foot.yesler, smith.dims.yesler, d: t)
    s2 := Mortices(body, foot.south_f, smith.dims.south_f, d: t)
    s3 := Mortices(body, foot.alley_s, smith.dims.alley_s, d: t)
    s4 := Mortices(body, foot.ec_s, smith.dims.ec_s, d: t)
    s5 := Mortices(body, foot.ec_b, smith.dims.ec_b, d: t)
    s6 := Mortices(body, foot.ec_n, smith.dims.ec_n, d: t)
    s7 := Mortices(body, foot.alley_n, smith.dims.alley_n, d: t)
    s8 := Mortices(body, foot.north_a, smith.dims.north_a, d: t)
    s9 := Mortices(body, foot.nc_e, smith.dims.nc_e, d: t)
    s10 := Mortices(body, foot.nc_b, smith.dims.nc_b, d: t)
    s11 := Mortices(body, foot.nc_w, smith.dims.nc_w, d: t)
    s12 := Mortices(body, foot.north_s, smith.dims.north_s, d: t)
    wings := Mortices(body, foot.second, {tabs: [smith.dims.second.b0 + 7mm, smith.dims.second.l - smith.dims.second.b1 - 7mm]}, d: t)
  }
  when layer == 2 {
    shaft := Shaft()
    t1 := Mortices(body, shaft.south, smith.dims.tower_side, d: t)
    t2 := Mortices(body, shaft.back, smith.dims.tower_back, d: t)
    t3 := Mortices(body, shaft.north, smith.dims.tower_side, d: t)
    pent := Opening(body, x0: -pent_n / 2 + ec_from / 2 - tab / 2 - fit, x1: -pent_n / 2 + ec_from / 2 + tab / 2 + fit,
                    y0: deep - ec_deep - t - fit, y1: deep - ec_deep + 1mm)
    repeat x in [-pent_n + t / 2, ec_from - t / 2] {
      side := Opening(body, x0: x - t / 2 - fit, x1: x + t / 2 + fit, y0: 72mm - tab / 2 - fit, y1: 72mm + tab / 2 + fit)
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

// A ring of the tower's cornice, over the liners and on the skins' heads.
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
}

// The plate over the observatory: the liners' tabs come up into it, the spire's ribs down.
component Eave() {
  shaft := Shaft()
  rim := smith.shapes.Offset(shaft.loop, d: 0.28 * m, to: right)
  body := solid(std.solids.Prism(rim.f, from: 0mm, to: t))
  m1 := Mortices(body, shaft.front, smith.dims.tower_back, d: t)
  m2 := Mortices(body, shaft.south, smith.dims.tower_side, d: t)
  m3 := Mortices(body, shaft.back, smith.dims.tower_back, d: t)
  m4 := Mortices(body, shaft.north, smith.dims.tower_side, d: t)
  repeat x in [-10mm, 10mm] {
    a := Opening(body, x0: x - tab / 2 - fit, x1: x + tab / 2 + fit, y0: tower_d / 2 - t / 2 - fit, y1: tower_d / 2 + t / 2 + fit)
    b := Opening(body, x0: -t / 2 - fit, x1: t / 2 + fit, y0: tower_d / 2 + x - tab / 2 - fit, y1: tower_d / 2 + x + tab / 2 + fit)
  }
}

// ---- the courts and the penthouse ----------------------------------------------------------------

// A court's floor, `w` between the walls and `d` deep from the front; drawn on the mouth's middle,
// y into the building.
component CourtFloor(w: Length, d: Length) {
  o := smith.shapes.Plot(x0: -w / 2, x1: w / 2, y0: 0mm, y1: d)
  body := solid(std.solids.Prism(face(o.loop), from: 0mm, to: t))
  o2 := smith.shapes.Plot(x0: -w / 2 - t + fit, x1: w / 2 + t - fit, y0: t + fit, y1: d + t - fit)
  ears := solid(std.solids.Prism(face(o2.loop), from: 0mm, to: t))
  ears union body
}
