// The Smith Tower, Seattle (1914), 20 inches tall, from 3 mm sheet: 1:277 from Second Avenue's
// pavement to the top of the lantern.
//
// Every wall is two sheets thick: a skin pierced by the windows, and a liner behind it that carries
// the sashes as engraved lines.  Three floors square the building: their tabs go through the liners
// and pins on them through the skins.  A base plate takes the feet of both and the cornice their
// heads, and the tower, the penthouse and the pyramid go together the same way, so nothing is glued.
// Every wall stands on an edge of one walk of the building's outline (`foot`), and the floors and
// cornices are that walk moved in or out.
//
//   mitres := 1   the building as it stands, the skins mitred at Yesler Way's two corners
//   mitres := 0   the sheets as they are cut, square-edged: for --flat
unit mm
use std
use std.place (seats, coords)
use smith.dims
use smith.dims (t, m, fit)
use smith.plates
use smith.walls
use smith.top

mitres := 1

component StreetWall(f: group, m0: Length, m1: Length) {
  skin := smith.walls.Street(f, m0: m0, m1: m1)
  in std.top {
    behind := point
    behind coords(du: 0mm, dv: t) std.top
  }
  liner := smith.walls.Liner(f, kind: 0)
  liner seats(turn: 0deg, up: std.z, east: std.x) behind
}
component RearWall(f: group) {
  skin := smith.walls.Rear(f)
  in std.top {
    behind := point
    behind coords(du: 0mm, dv: t) std.top
  }
  liner := smith.walls.Liner(f, kind: 1)
  liner seats(turn: 0deg, up: std.z, east: std.x) behind
}
component CourtWall(f: group) {
  skin := smith.walls.Court(f)
  in std.top {
    behind := point
    behind coords(du: 0mm, dv: t) std.top
  }
  liner := smith.walls.Liner(f, kind: 2)
  liner seats(turn: 0deg, up: std.z, east: std.x) behind
}
component FrontWall(m1: Length) {
  skin := smith.walls.Front(smith.dims.second, mid: smith.dims.street_n, m1: m1, tw: smith.dims.tower_back)
  in std.top {
    behind := point
    behind coords(du: 0mm, dv: t) std.top
  }
  liner := smith.walls.FrontLiner(smith.dims.second, mid: smith.dims.street_n, tw: smith.dims.tower_back)
  liner seats(turn: 0deg, up: std.z, east: std.x) behind
}
component TowerWall(f: group, look: group, blind: Int) {
  skin := smith.walls.Tower(f, blind: blind)
  over := smith.walls.Lookout(look)
  in std.top {
    behind := point
    behind coords(du: 0mm, dv: t) std.top
  }
  liner := smith.walls.TowerLiner(f, blind: blind)
  liner seats(turn: 0deg, up: std.z, east: std.x) behind
}

// ---- the walls, each on its edge of the outline --------------------------------------------------
foot := smith.plates.Footprint()
shaft := smith.plates.Shaft()

run_w := mitres * t * tan(smith.dims.mitre_w)
run_s := mitres * t * tan(smith.dims.mitre_s)

second := FrontWall(m1: run_w)
yesler := StreetWall(smith.dims.yesler, m0: run_w, m1: run_s)
south := StreetWall(smith.dims.south_f, m0: run_s, m1: 0mm)
alley_s := RearWall(smith.dims.alley_s)
alley_n := RearWall(smith.dims.alley_n)
north_a := RearWall(smith.dims.north_a)
north_s := RearWall(smith.dims.north_s)
ec_s := CourtWall(smith.dims.ec_s)
ec_b := CourtWall(smith.dims.ec_b)
ec_n := CourtWall(smith.dims.ec_n)
nc_e := CourtWall(smith.dims.nc_e)
nc_b := CourtWall(smith.dims.nc_b)
nc_w := CourtWall(smith.dims.nc_w)
second seats(turn: 0deg, up: std.z, east: std.x) foot.second.p1
yesler seats(turn: smith.dims.yesler_a, up: std.z, east: std.x) foot.yesler.p1
south seats(turn: 90deg, up: std.z, east: std.x) foot.south_f.p1
alley_s seats(turn: 180deg, up: std.z, east: std.x) foot.alley_s.p1
ec_s seats(turn: 270deg, up: std.z, east: std.x) foot.ec_s.p1
ec_b seats(turn: 180deg, up: std.z, east: std.x) foot.ec_b.p1
ec_n seats(turn: 90deg, up: std.z, east: std.x) foot.ec_n.p1
alley_n seats(turn: 180deg, up: std.z, east: std.x) foot.alley_n.p1
north_a seats(turn: 270deg, up: std.z, east: std.x) foot.north_a.p1
nc_e seats(turn: 0deg, up: std.z, east: std.x) foot.nc_e.p1
nc_b seats(turn: 270deg, up: std.z, east: std.x) foot.nc_b.p1
nc_w seats(turn: 180deg, up: std.z, east: std.x) foot.nc_w.p1
north_s seats(turn: 270deg, up: std.z, east: std.x) foot.north_s.p1

tower_s := TowerWall(smith.dims.tower_side, smith.dims.look_side, blind: 0)
tower_e := TowerWall(smith.dims.tower_back, smith.dims.look_front, blind: 1)
tower_n := TowerWall(smith.dims.tower_side, smith.dims.look_side, blind: 0)
look_w := smith.walls.Lookout(smith.dims.look_front)
tower_s seats(turn: 90deg, up: std.z, east: std.x) shaft.south.p1
tower_e seats(turn: 180deg, up: std.z, east: std.x) shaft.back.p1
tower_n seats(turn: 270deg, up: std.z, east: std.x) shaft.north.p1
look_w seats(turn: 0deg, up: std.z, east: std.x) shaft.front.p1

// ---- the floors, the cornices and the eave, each at its level ------------------------------------
in std.front {
  ground := fix((0mm, -t)) point
  repeat k in smith.dims.base_floors {
    level := point
    fix((0mm, smith.dims.sill0 + k * smith.dims.storey - (smith.dims.storey - smith.dims.win_h) / 2 - t / 2)) level
  }
  repeat k in smith.dims.tower_floors {
    high := point
    fix((0mm, smith.dims.sill0 + k * smith.dims.storey - (smith.dims.storey - smith.dims.win_h) / 2 - t / 2)) high
  }
  repeat 3 as i {
    main_at := point
    fix((0mm, smith.dims.wall_top + i * t)) main_at
    crown_at := point
    fix((0mm, smith.dims.crown_from + i * t)) crown_at
  }
  eave_at := fix((0mm, smith.dims.eave)) point
}
base := smith.plates.Base()
base seats(turn: 0deg, up: std.z, east: std.x) ground
repeat 3 as i {
  floor := smith.plates.Floor()
  floor seats(turn: 0deg, up: std.z, east: std.x) level[i]
}
repeat 2 as i {
  tower_floor := smith.plates.TowerFloor()
  tower_floor seats(turn: 0deg, up: std.z, east: std.x) high[i]
}
repeat o in smith.dims.main_out as i {
  cornice := smith.plates.Cornice(out: o, bracket: 1.9 * m, layer: i)
  cornice seats(turn: 0deg, up: std.z, east: std.x) main_at[i]
}
repeat o in smith.dims.crown_out as i {
  crown := smith.plates.Crown(out: o, bracket: 1.5 * m, layer: i)
  crown seats(turn: 0deg, up: std.z, east: std.x) crown_at[i]
}
eave := smith.plates.Eave()
eave seats(turn: 0deg, up: std.z, east: std.x) eave_at

// ---- the courts ------------------------------------------------------------------------------------
nc_w_ := smith.dims.nc_to - smith.dims.nc_from
ec_w_ := smith.dims.ec_to - smith.dims.ec_from
in std.top {
  nc_mid := point
  fix((-smith.dims.street_n, (smith.dims.nc_from + smith.dims.nc_to) / 2)) nc_mid
  ec_mid := point
  fix(((smith.dims.ec_from + smith.dims.ec_to) / 2, smith.dims.deep)) ec_mid
  nc_in := point
  fix((-smith.dims.street_n + smith.dims.nc_deep, smith.dims.nc_to)) nc_in
  ec_in := point
  fix((smith.dims.ec_to, smith.dims.deep - smith.dims.ec_deep)) ec_in
}
use std.place (raised)
nc_lift := point
nc_lift raised(d: smith.dims.court_z - t, along: std.z) nc_mid
ec_lift := point
ec_lift raised(d: smith.dims.court_z - t, along: std.z) ec_mid
nc_floor := smith.plates.CourtFloor(w: nc_w_, d: smith.dims.nc_deep, foot: smith.dims.nc_foot)
nc_floor seats(turn: 270deg, up: std.z, east: std.x) nc_lift
ec_floor := smith.plates.CourtFloor(w: ec_w_, d: smith.dims.ec_deep, foot: smith.dims.ec_foot)
ec_floor seats(turn: 180deg, up: std.z, east: std.x) ec_lift
nc_wall := smith.top.Sheet(w: nc_w_, h: smith.dims.court_z - t)
nc_wall seats(turn: 270deg, up: std.z, east: std.x) foot.nc_e.p1
nc_prop := smith.top.Sheet(w: nc_w_, h: smith.dims.court_z - t)
nc_prop seats(turn: 270deg, up: std.z, east: std.x) nc_in
ec_wall := smith.top.Sheet(w: ec_w_, h: smith.dims.court_z - t)
ec_wall seats(turn: 180deg, up: std.z, east: std.x) foot.alley_s.p2
ec_prop := smith.top.Sheet(w: ec_w_, h: smith.dims.court_z - t)
ec_prop seats(turn: 180deg, up: std.z, east: std.x) ec_in
repeat k in smith.dims.strut_rows {
  nc_s := point
  nc_s raised(d: smith.dims.sill0 + k * smith.dims.storey - smith.dims.belt, along: std.z) foot.nc_e.p1
  ec_s_ := point
  ec_s_ raised(d: smith.dims.sill0 + k * smith.dims.storey - smith.dims.belt, along: std.z) foot.alley_s.p2
  nc_strut := smith.top.Strut(span: nc_w_, key: smith.dims.nc_key)
  nc_strut seats(turn: 270deg, up: std.z, east: std.x) nc_s
  ec_strut := smith.top.Strut(span: ec_w_, key: smith.dims.ec_key)
  ec_strut seats(turn: 180deg, up: std.z, east: std.x) ec_s_
}

// ---- the penthouse -----------------------------------------------------------------------------------
pent_back := smith.dims.deep - smith.dims.ec_deep
pent_l := pent_back - smith.dims.tower_d
pent_w := smith.dims.pent_n + smith.dims.ec_from
in std.top {
  pn := point
  fix((-smith.dims.pent_n, pent_back)) pn
  ps := point
  fix((smith.dims.ec_from, smith.dims.tower_d)) ps
  pe := point
  fix((smith.dims.ec_from - t, pent_back)) pe
  pl := point
  fix((-smith.dims.pent_n, smith.dims.tower_d)) pl
}
pent_n := smith.top.PentWall(l: pent_l, n: 6, at: pent_back - 72mm)
pent_n seats(turn: 270deg, up: std.z, east: std.x) pn
pent_s := smith.top.PentWall(l: pent_l, n: 0, at: 72mm - smith.dims.tower_d)
pent_s seats(turn: 90deg, up: std.z, east: std.x) ps
pent_e := smith.top.PentWall(l: pent_w - 2 * t, n: 0, at: pent_w / 2 - t)
pent_e seats(turn: 180deg, up: std.z, east: std.x) pe
pl_up := point
pl_up raised(d: smith.dims.pent_top - t, along: std.z) pl
pent_roof := smith.top.Lid(w: pent_w, d: pent_l)
pent_roof seats(turn: 0deg, up: std.z, east: std.x) pl_up

// ---- the pyramid -------------------------------------------------------------------------------------
in std.side {
  axis_y := smith.dims.tower_d / 2
  w0 := fix((axis_y - smith.dims.out_we, smith.dims.spire_from)) point
  w1 := fix((axis_y - smith.dims.out_we + smith.dims.lean_we * smith.dims.spire_h, smith.dims.spire_to)) point
  e0 := fix((axis_y + smith.dims.out_we, smith.dims.spire_from)) point
  e1 := fix((axis_y + smith.dims.out_we - smith.dims.lean_we * smith.dims.spire_h, smith.dims.spire_to)) point
  construction w_mid := line(w0, w1)
  construction e_mid := line(e0, e1)
  core := fix((axis_y, smith.dims.spire_from)) point
}
mid := plane(u: hint(dir: (1, 0, 0)), v: hint(dir: (0, 0, 1))) hint(origin: (0, 24, 0))
mid parallel std.front
fix(origin == (0mm, smith.dims.tower_d / 2, 0mm)) mid
fix(dir == (1, 0, 0)) mid.u
fix(dir == (0, 0, 1)) mid.v
in mid {
  s0 := fix((smith.dims.out_ns, smith.dims.spire_from)) point
  s1 := fix((smith.dims.out_ns - smith.dims.lean_ns * smith.dims.spire_h, smith.dims.spire_to)) point
  n0 := fix((-smith.dims.out_ns, smith.dims.spire_from)) point
  n1 := fix((-smith.dims.out_ns + smith.dims.lean_ns * smith.dims.spire_h, smith.dims.spire_to)) point
  construction s_mid := line(s0, s1)
  construction n_mid := line(n0, n1)
}
out_we1 := smith.dims.out_we - smith.dims.lean_we * smith.dims.spire_h
out_ns1 := smith.dims.out_ns - smith.dims.lean_ns * smith.dims.spire_h
hip_ := t / 0.9942 + fit      // through a face at the pyramid's hips, 96.2 degrees inside
spire_w := smith.top.SpireFace(a: smith.dims.out_ns, b: out_ns1, rise: smith.dims.spire_h * smith.dims.slant_we,
  short: 0mm, lift: t * smith.dims.lean_we, gap: 3.1 * m, up: smith.dims.slant_we, deep: hip_)
spire_w seats(turn: 0deg, up: w_mid, east: std.x) w0
spire_e := smith.top.SpireFace(a: smith.dims.out_ns, b: out_ns1, rise: smith.dims.spire_h * smith.dims.slant_we,
  short: 0mm, lift: t * smith.dims.lean_we, gap: 3.1 * m, up: smith.dims.slant_we, deep: hip_)
spire_e seats(turn: 180deg, up: e_mid, east: std.x) e0
spire_s := smith.top.SpireFace(a: smith.dims.out_we, b: out_we1, rise: smith.dims.spire_h * smith.dims.slant_ns,
  short: hip_, lift: t * smith.dims.lean_ns, gap: 2.5 * m, up: smith.dims.slant_ns, deep: hip_)
spire_s seats(turn: 0deg, up: s_mid, east: std.y) s0
spire_n := smith.top.SpireFace(a: smith.dims.out_we, b: out_we1, rise: smith.dims.spire_h * smith.dims.slant_ns,
  short: hip_, lift: t * smith.dims.lean_ns, gap: 2.5 * m, up: smith.dims.slant_ns, deep: hip_)
spire_n seats(turn: 180deg, up: n_mid, east: std.y) n0
rib_ns := smith.top.Rib(a: smith.dims.out_ns - t * smith.dims.slant_ns - fit, out: smith.dims.out_ns, lean: smith.dims.lean_ns, h: smith.dims.rib_h, lap: 1, top: smith.dims.rib_h)
rib_ns seats(turn: 0deg, up: std.z, east: std.x) core
rib_we := smith.top.Rib(a: smith.dims.out_we - t * smith.dims.slant_we - fit, out: smith.dims.out_we, lean: smith.dims.lean_we, h: smith.dims.rib_h, lap: 0, top: smith.dims.spire_h + 6 * t)
rib_we seats(turn: 90deg, up: std.z, east: std.x) core

// ---- the lantern -------------------------------------------------------------------------------------
in std.side {
  repeat 6 as i {
    disc_at := point
    fix((axis_y, smith.dims.spire_to + i * t)) disc_at
  }
}
cap := smith.top.Cap(w: 2.0 * m, d: 1.83 * m)
neck1 := smith.top.Round(d: 2.9 * m)
neck2 := smith.top.Round(d: 2.3 * m)
glass1 := smith.top.Octagon(d: 2.0 * m)
glass2 := smith.top.Octagon(d: 2.65 * m)
glass3 := smith.top.Octagon(d: 2.25 * m)
cap seats(turn: 0deg, up: std.z, east: std.x) disc_at[0]
neck1 seats(turn: 0deg, up: std.z, east: std.x) disc_at[1]
neck2 seats(turn: 0deg, up: std.z, east: std.x) disc_at[2]
glass1 seats(turn: 0deg, up: std.z, east: std.x) disc_at[3]
glass2 seats(turn: 0deg, up: std.z, east: std.x) disc_at[4]
glass3 seats(turn: 0deg, up: std.z, east: std.x) disc_at[5]
