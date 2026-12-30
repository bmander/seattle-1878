// The walls: a skin pierced by every window, and behind it a liner that carries the sashes as
// engraved lines and the floors' tabs as slots.  Each is drawn in its own frame, seen from outside:
// x along the wall from its left corner, z up from the pavement, the outer face on the front plane.
use std
use std.place (coords)
use std.solids
use std.solids (cut, union)
use smith.shapes
use smith.dims (m, t, fit, storey, sill0, win_h, belt, wall_top, crown_from, crown_to, eave, roof,
  attic_z, attic_h, court_z, shop_to, mezz_z, mezz_h, half, tab, stub, snug, lead, base_floors, tower_floors,
  floor_a, floor_b, floor_c, floor_d, floor_e, strut_rows, strut_a, strut_b, strut_c, strut_d, strut_end)

// ---- what is cut from a wall, or drawn on it ---------------------------------------------------

component Hole(body: solid, x: Length, z: Length, w: Length, h: Length) {
  o := smith.shapes.Rect(x: x, z: z, w: w, h: h)
  private construction void := solid(std.solids.Through(face(o.loop)))
  void cut body
}

// Windows of one bay in the rows from `k0` up to, not at, `k1`.
component Column(body: solid, b: group, k0: Int, k1: Int) {
  repeat k1 - k0 as i {
    o := Hole(body, x: (b.c - b.w / 2) * m, z: sill0 + (k0 + i) * storey, w: b.w * m, h: win_h)
  }
}

// The attic's small windows under the cornice, one a light.
component Attic(body: solid, b: group) {
  gap := 0.35 * m
  w := (b.w * m - (b.n - 1) * gap) / b.n
  repeat b.n as i {
    o := Hole(body, x: (b.c - b.w / 2) * m + i * (w + gap), z: attic_z, w: w, h: attic_h)
  }
}

// A shopfront, from `z` to the head of the street storey.
component Shop(body: solid, b: group, z: Length) {
  w := (b.w + 0.1) * m
  o := Hole(body, x: b.c * m - w / 2, z: z, w: w, h: shop_to - z)
}

// The tall second storey's opening, its upper corners rounded.
component Mezzanine(body: solid, b: group) {
  w := (b.w + 0.1) * m
  r := 0.55 * m
  in std.front {
    foot := point
    fix((b.c * m - w / 2, mezz_z)) foot
    c1 := point hint((foot.x + w, mezz_z + mezz_h))
    c2 := point hint((foot.x, mezz_z + mezz_h))
    p1 := point hint((foot.x + w, mezz_z))
    foot distance(w, along: u) p1
    p1 level(v) foot
    p1 level(u) c1
    foot distance(mezz_h, along: v) c1
    c2 level(v) c1
    c2 level(u) foot
    loop := (sill := line(foot, p1)) -> (jamb := line(p1, c1)) -> round(r: r) (head := line(c1, c2)) ->
            round(r: r) (rise := line(c2, foot)) -> close
  }
  private construction void := solid(std.solids.Through(face(loop)))
  void cut body
}

// The material behind a skin's end that a turn of the street takes off, so two skins close to an
// edge.  `run` is how far back along the wall it reaches at the skin's back.
component Mitre(body: solid, x: Length, run: Length) {
  in std.top {
    p := point
    q := point
    r := point
    fix((x, 0mm)) p
    fix((x, t)) q
    fix((x + run, t)) r
    loop := (pq := line(p, q)) -> (qr := line(q, r)) -> (rp := line(r, p)) -> close
  }
  private construction void := solid(std.solids.Through(face(loop)))
  void cut body
}

// ---- skins -------------------------------------------------------------------------------------

// A street wall of the main block: attic row, eighteen or nineteen rows, and the two storeys under.
component Street(f: group, m0: Length, m1: Length) {
  o := smith.shapes.Rect(x: f.s0, z: 0mm, w: f.l - f.s0 - f.s1, h: wall_top)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  repeat b in f.bays {
    col := Column(body, b, k0: 0, k1: 18)
    att := Attic(body, b)
    mez := Mezzanine(body, b)
    shop := Shop(body, b, z: b.s)
  }
  when m0 > 0mm { left := Mitre(body, x: 0mm, run: m0) }
  when m1 > 0mm { right := Mitre(body, x: f.l, run: -m1) }
  lines := Ledges(body, f, x0: f.s0, x1: f.l - f.s1, n0: 0mm, n1: 0mm, k0: 0, k1: 18)
  pins := Pinned(body, f, head: wall_top, rise: t)
  repeat p in f.tabs { foot := Tenon(body, x: p, z: 0mm, h: t, to: -1, w: tab) }
  band := Band(body, x0: f.s0, x1: f.l - f.s1)
  pavement := Score(body, x0: f.s0, x1: f.l - f.s1, z0: f.g0, z1: f.g1)
}

// A wall on the alley or to the north, its lowest storeys plain where they are buried or built against,
// notched at a court's mouth for the struts.
component Rear(f: group) {
  o := smith.shapes.Rect(x: f.s0, z: 0mm, w: f.l - f.s0 - f.s1, h: wall_top)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  repeat b in f.bays {
    col := Column(body, b, k0: -1, k1: 18)
    att := Attic(body, b)
  }
  repeat k in strut_rows {
    when f.n0 > 0mm { left := Hole(body, x: -t, z: sill0 + k * storey - belt - strut_end - snug, w: t + f.n0, h: strut_end + 2 * snug) }
    when f.n1 > 0mm { right := Hole(body, x: f.l - f.n1, z: sill0 + k * storey - belt - strut_end - snug, w: t + f.n1, h: strut_end + 2 * snug) }
  }
  lines := Ledges(body, f, x0: f.s0, x1: f.l - f.s1, n0: f.n0, n1: f.n1, k0: -1, k1: 18)
  pins := Pinned(body, f, head: wall_top, rise: t)
  repeat p in f.tabs { foot := Tenon(body, x: p, z: 0mm, h: t, to: -1, w: tab) }
  band := Band(body, x0: f.s0, x1: f.l - f.s1)
  pavement := Score(body, x0: f.s0, x1: f.l - f.s1, z0: f.g0, z1: f.g1)
}

// A court's wall, from the court's floor to the underside of the roof, with no cornice and no attic.
component Court(f: group) {
  o := smith.shapes.Rect(x: f.s0, z: court_z, w: f.l - f.s0 - f.s1, h: roof - t - court_z)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  repeat b in f.bays { col := Column(body, b, k0: 0, k1: 19) }
  repeat k in base_floors { row := PinHoles(body, f, k: k) }
  repeat p in f.feet { foot := Tenon(body, x: p, z: court_z, h: t, to: -1, w: stub) }
  repeat p in f.tabs { up := Tenon(body, x: p, z: roof - t, h: t, to: 1, w: tab) }
}

// Second Avenue's skin: the main block's front and the tower's in one piece, the tower rising out
// of the middle of it.
component Front(f: group, mid: Length, m1: Length, tw: group) {
  in std.front {
    foot := point
    foot coords(du: f.s0, dv: 0mm) std.front
    loop := step(du: f.l) (sill := line(foot, hint((f.l, 0)))) -> step(dv: wall_top) (s := line) ->
            step(u: mid + half) (s_roof := line) -> step(v: crown_from) (s_tower := line) ->
            step(u: mid - half) (head := line) -> step(v: wall_top) (n_tower := line) ->
            step(u: 0mm) (n_roof := line) -> (n := line) -> close
  }
  body := solid(std.solids.Prism(face(loop), from: -t, to: 0mm))
  repeat b in f.bays as i {
    mez := Mezzanine(body, b)
    shop := Shop(body, b, z: b.s)
    when i == 0 or i == 4 {
      col := Column(body, b, k0: 0, k1: 18)
      att := Attic(body, b)
    }
    when i > 0 and i < 4 { tall := Column(body, b, k0: 0, k1: 31) }
  }
  when m1 > 0mm { right := Mitre(body, x: f.l, run: -m1) }
  lines := Ledges(body, f, x0: 0mm, x1: f.l, n0: 0mm, n1: 0mm, k0: 0, k1: 18)
  repeat k in base_floors { row := PinHoles(body, f, k: k) }
  repeat p in f.tabs { shoe := Tenon(body, x: p, z: 0mm, h: t, to: -1, w: tab) }
  repeat p in f.wings { wing := Tenon(body, x: p, z: wall_top, h: t, to: 1, w: tab) }
  repeat p in tw.pins { top := Tenon(body, x: mid - half + p, z: crown_from, h: 3 * t, to: 1, w: tab) }
  tower_lines := Belts(body, x0: mid - half, x1: mid + half, k0: 18, k1: 31)
}

// A wall of the tower above the roof.  `blind` leaves out the middle bay's rows the penthouse hides.
component Tower(f: group, blind: Int) {
  o := smith.shapes.Rect(x: f.s0, z: roof, w: f.l - f.s0 - f.s1, h: crown_from - roof)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  repeat b in f.bays as i {
    when blind == 0 or i != 1 {
      low := Hole(body, x: (b.c - b.w / 2) * m, z: roof + 1.5mm, w: b.w * m,
                  h: sill0 + 19 * storey + win_h - roof - 1.5mm)
      col := Column(body, b, k0: 20, k1: 31)
    }
    when blind == 1 and i == 1 { col := Column(body, b, k0: 22, k1: 31) }
  }
  lines := Ledges(body, f, x0: f.s0, x1: f.l - f.s1, n0: 0mm, n1: 0mm, k0: 20 + 2 * blind, k1: 31)
  repeat k in tower_floors { row := PinHoles(body, f, k: k) }
  repeat p in f.pins { up := Tenon(body, x: p, z: crown_from, h: 3 * t, to: 1, w: tab) }
  repeat p in f.feet { down := Tenon(body, x: p, z: roof, h: t, to: -1, w: tab) }
}

// The observatory's storey, between the tower's cornice and the eave: one low window a bay.
component Lookout(f: group) {
  o := smith.shapes.Rect(x: f.s0, z: crown_to, w: f.l - f.s0 - f.s1, h: eave - crown_to)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  repeat b in f.bays {
    w := Hole(body, x: (b.c - b.w / 2) * m, z: crown_to + 1.6mm, w: b.w * m, h: 4.6mm)
  }
  repeat p in f.feet { down := Tenon(body, x: p, z: crown_to, h: 2 * t, to: -1, w: tab) }
}

// ---- lines on a skin -----------------------------------------------------------------------------

component Score(body: solid, x0: Length, x1: Length, z0: Length, z1: Length) {
  in std.front {
    a := point
    b := point
    fix((x0, z0)) a
    fix((x1, z1)) b
    mark := line(a, b)
  }
  mark in body.near
}

// The ledge under each row's sills, the length of the wall.
component Belts(body: solid, x0: Length, x1: Length, k0: Int, k1: Int) {
  repeat k1 - k0 as i {
    ledge := Score(body, x0: x0, x1: x1, z0: sill0 + (k0 + i) * storey - belt, z1: sill0 + (k0 + i) * storey - belt)
  }
}

// The same on a wall of the main block or the tower, whole but where the wood is cut: at a floor's
// row it stops each side of the pins, and beside a court at a strut's notch, `n0` or `n1` deep, where
// the strut's top carries it on.
component Ledges(body: solid, f: group, x0: Length, x1: Length, n0: Length, n1: Length, k0: Int, k1: Int) {
  repeat k1 - k0 as i {
    k := k0 + i
    held := if(k == strut_a or k == strut_b or k == strut_c or k == strut_d, 1, 0)
    pinned := if(k == floor_a or k == floor_b or k == floor_c or k == floor_d or k == floor_e, 1, 0)
    z := sill0 + k * storey - belt
    when pinned == 0 { ledge := Score(body, x0: x0 + held * n0, x1: x1 - held * n1, z0: z, z1: z) }
    when pinned == 1 {
      repeat r in f.runs { part := Score(body, x0: r.a + held * r.i * n0, x1: r.b - held * r.o * n1, z0: z, z1: z) }
    }
  }
}

// The two edges of the fretted band between the top storey and the attic.
component Band(body: solid, x0: Length, x1: Length) {
  low := Score(body, x0: x0, x1: x1, z0: attic_z - 0.75 * m, z1: attic_z - 0.75 * m)
  high := Score(body, x0: x0, x1: x1, z0: attic_z - 0.25 * m, z1: attic_z - 0.25 * m)
}

// ---- liners --------------------------------------------------------------------------------------

// The sashes seen through one opening: a line for each mullion, and the meeting rail, which stops
// at the liner's own ends (`lo`, `hi`) where a neighbour's edge backs the last of the window.
component Sash(body: solid, x: Length, z: Length, w: Length, h: Length, n: Int, rail: Int, lo: Length, hi: Length) {
  repeat n - 1 as i {
    mull := Score(body, x0: x + (i + 1) * w / n, x1: x + (i + 1) * w / n, z0: z, z1: z + h)
  }
  when rail == 1 { meet := Score(body, x0: if(x < lo, lo, x), x1: if(x + w > hi, hi, x + w), z0: z + 0.55 * h, z1: z + 0.55 * h) }
}

component Sashes(body: solid, f: group, k0: Int, k1: Int) {
  repeat b in f.bays {
    repeat k1 - k0 as i {
      s := Sash(body, x: (b.c - b.w / 2) * m, z: sill0 + (k0 + i) * storey, w: b.w * m, h: win_h, n: b.n, rail: 1, lo: f.b0, hi: f.l - f.b1)
    }
  }
}

component Lights(body: solid, f: group) {
  repeat b in f.bays {
    mez := Sash(body, x: (b.c - b.w / 2 - 0.05) * m, z: mezz_z, w: (b.w + 0.1) * m, h: mezz_h, n: 3, rail: 1, lo: f.b0, hi: f.l - f.b1)
    shop := Sash(body, x: (b.c - b.w / 2 - 0.05) * m, z: b.s, w: (b.w + 0.1) * m, h: shop_to - b.s, n: 3, rail: 0, lo: f.b0, hi: f.l - f.b1)
  }
}

// The slots of one floor, `z` its underside.
component Slots(body: solid, f: group, z: Length) {
  repeat p in f.tabs {
    s := Hole(body, x: p - tab / 2 - snug, z: z - fit, w: tab + 2 * snug, h: t + 2 * fit)
  }
}

// The holes a floor's pins fill in a skin, under row `k`.
component PinHoles(body: solid, f: group, k: Int) {
  when f.pw > 0mm { repeat p in f.pins {
    s := Hole(body, x: p - f.pw / 2 - snug, z: sill0 + k * storey - (storey - win_h) / 2 - t / 2 - fit, w: f.pw + 2 * snug, h: t + 2 * fit)
  } }
}

// What holds a skin of the main block: the floors' pins, and heads over them in the cornice.
component Pinned(body: solid, f: group, head: Length, rise: Length) {
  repeat k in base_floors { row := PinHoles(body, f, k: k) }
  repeat p in f.pins { up := Tenon(body, x: p, z: head, h: rise, to: 1, w: tab) }
}

// A tab `w` wide and `h` long on an edge at the height `z`, up if `to` is 1 and down if it is -1, its
// corners taken off to start it in its slot.
component Tenon(body: solid, x: Length, z: Length, h: Length, to: Scalar, w: Length) {
  in std.front {
    a := point
    b := point
    c := point
    d := point
    e := point
    g := point
    fix((x - w / 2, z)) a
    fix((x + w / 2, z)) b
    fix((x + w / 2, z + to * (h - lead))) c
    fix((x + w / 2 - lead, z + to * h)) d
    fix((x - w / 2 + lead, z + to * h)) e
    fix((x - w / 2, z + to * (h - lead))) g
    loop := (root := line(a, b)) -> (s1 := line(b, c)) -> (c1 := line(c, d)) -> (tip := line(d, e)) ->
            (c2 := line(e, g)) -> (s2 := line(g, a)) -> close
  }
  peg := solid(std.solids.Prism(face(loop), from: -t, to: 0mm))
  peg union body
}

// A liner of the main block; `kind` 0 a street wall, 1 a rear one, 2 a court's.
component Liner(f: group, kind: Int) {
  o := smith.shapes.Rect(x: f.b0, z: 0mm, w: f.l - f.b0 - f.b1, h: wall_top)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  repeat p in f.tabs { down := Tenon(body, x: p, z: 0mm, h: t, to: -1, w: tab) }
  repeat k in base_floors { floor := Slots(body, f, z: sill0 + k * storey - (storey - win_h) / 2 - t / 2) }
  repeat p in f.tabs { up := Tenon(body, x: p, z: wall_top, h: 3 * t, to: 1, w: tab) }
  rows := Sashes(body, f, k0: if(kind == 1, -1, 0), k1: 18)
  when kind == 0 { low := Lights(body, f) }
}

// Second Avenue's liner, base and tower in one piece like its skin.
component FrontLiner(f: group, mid: Length, tw: group) {
  in std.front {
    foot := point
    foot coords(du: f.b0, dv: 0mm) std.front
    loop := step(u: f.l - f.b1) (sill := line(foot, hint((f.l - f.b1, 0)))) -> step(dv: wall_top) (s := line) ->
            step(u: mid + half - t) (s_roof := line) -> step(v: eave) (s_tower := line) ->
            step(u: mid - half + t) (head := line) -> step(v: wall_top) (n_tower := line) ->
            step(u: f.b0) (n_roof := line) -> (n := line) -> close
  }
  body := solid(std.solids.Prism(face(loop), from: -t, to: 0mm))
  repeat p in f.tabs { down := Tenon(body, x: p, z: 0mm, h: t, to: -1, w: tab) }
  repeat k in base_floors { floor := Slots(body, f, z: sill0 + k * storey - (storey - win_h) / 2 - t / 2) }
  repeat q in tw.ends { up := Tenon(body, x: mid - half + q, z: eave, h: t, to: 1, w: tab) }
  repeat p in f.wings { wing := Tenon(body, x: p, z: wall_top, h: 3 * t, to: 1, w: tab) }
  low := Lights(body, f)
  repeat b in f.bays as j {
    repeat if(j == 0 or j == 4, 18, 31) as i {
      s := Sash(body, x: (b.c - b.w / 2) * m, z: sill0 + i * storey, w: b.w * m, h: win_h, n: b.n, rail: 1, lo: f.b0, hi: f.l - f.b1)
    }
  }
}

// A liner of the tower, stood on the roof by its tabs and holding the eave by them.
component TowerLiner(f: group, blind: Int) {
  o := smith.shapes.Rect(x: f.b0, z: roof, w: f.l - f.b0 - f.b1, h: eave - roof)
  body := solid(std.solids.Prism(face(o.loop), from: -t, to: 0mm))
  repeat k in tower_floors { floor := Slots(body, f, z: sill0 + k * storey - (storey - win_h) / 2 - t / 2) }
  repeat p in f.ends {
    up := Tenon(body, x: p, z: eave, h: t, to: 1, w: tab)
    down := Tenon(body, x: p, z: roof, h: t, to: -1, w: tab)
  }
  repeat b in f.bays as j {
    repeat if(blind == 1 and j == 1, 9, 11) as i {
      s := Sash(body, x: (b.c - b.w / 2) * m, z: sill0 + (30 - i) * storey, w: b.w * m, h: win_h, n: b.n, rail: 1, lo: f.b0, hi: f.l - f.b1)
    }
  }
}
