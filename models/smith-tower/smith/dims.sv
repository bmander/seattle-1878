// Every number of the Smith Tower model, in the building's own metres, and the scale that carries
// them to the sheet.  Where each one was measured is in ../SOURCES.md.
//
// A face is walked as it is seen from outside, left to right: `l` its length, `bays` its windows by
// centre `c`, width `w` and number of lights `n`, all in metres from its left corner,
// and on the streets `s`, the level its shopfront starts at over the rising pavement.
// `g0` and `g1` are the pavement's height at the wall's two ends.  `s0` and `s1`
// say how far its skin stops short of (or, negative, runs past) its two corners, `b0` and `b1` its
// liner; `tabs` are the places a floor's tabs come through the liner, and where liner and skin have
// feet in the base plate; `pins`, `pw` wide (0: none), those where a tab goes on through the skin, in a pier;
// `runs` what is left of a ledge between them (`i`, `o`: it is the first, the last).  `n0` and `n1`, on the walls beside
// a court, how deep the struts are notched into its skin at each end.
unit mm

// ---- the sheet and the scale -------------------------------------------------------------------
t := 3mm                      // the sheet
fit := 0.05mm                 // a slot's clearance on each face of the sheet in it
snug := 0mm                   // and at each end of the tab: none, so the ends grip (see coupon.sv)
lead := 0.4mm                 // the corners off a tab's tip, to start it
ease := 0.15mm                // and that of a whole plate dropped over standing walls
height := 508mm               // 20 in, Second Avenue's pavement to the top of the lantern
tall := 140.8                 // the same height in metres: 462 ft
m := height / tall            // one metre of the building, 1:277

// ---- levels, from the pavement at Second Avenue and Yesler Way ---------------------------------
storey := 3.353 * m           // 11 ft
sill0 := 9.1 * m              // the third floor's window sill
win_h := 2.2 * m
belt := 0.72 * m              // the ledge, under each sill
wall_top := 254mm             // under the main cornice: 70.4 m
roof := wall_top + 3 * t      // 72.9 m
crown_from := 407mm           // under the tower's cornice: 112.8 m
crown_to := crown_from + 3 * t
eave := 424mm                 // the plate the pyramid stands on
spire_from := eave + t
spire_to := height - 6 * t    // six discs stand on it
attic_z := 69.2 * m
attic_h := 0.85 * m
court_z := 7.3 * m            // the courts' floor, over the second storey
shop_to := 3.5 * m
mezz_z := 4.7 * m
mezz_h := 3.05 * m
pent_top := 82.0 * m

// ---- plan --------------------------------------------------------------------------------------
street_n := 13.545 * m        // Second Avenue's front, from the tower's centre line to its north end
street_s := 13.655 * m        // and to the corner on Yesler Way
south := 23.355 * m           // the centre line to the south wall
yesler_in := 15.85 * m        // where Yesler's front meets the south wall, back from Second Avenue
deep := 33.2 * m              // Second Avenue to the alley
nc_from := 13.3 * m           // the north court, from Second Avenue
nc_to := 19.65 * m
nc_deep := 7.9 * m
ec_from := 2.755 * m          // the east court, from the centre line
ec_to := 8.955 * m
ec_deep := 5.45 * m
yesler_l := sqrt((south - street_s) ^ 2 + yesler_in ^ 2)
yesler_a := atan2(yesler_in, south - street_s)
tower_w := 16.9 * m
tower_d := 13.6 * m
half := tower_w / 2
pent_n := 3.395 * m           // the penthouse's north wall, from the centre line
mitre_w := yesler_a / 2       // half the turn at each of Yesler's two corners
mitre_s := (90deg - yesler_a) / 2

// How far a strut's ends run into the skins at its court's mouth.  The alley's have a window 3.6 mm
// from the mouth, so its notches are half as deep and leave 2.1 mm beside the glass.
nc_key := t
ec_key := t / 2

// ---- faces -------------------------------------------------------------------------------------
tab := 8mm
pin := 3mm
stub := 5mm                   // the shorter tabs about the courts
br := pin / 2 + 0.3mm         // a ledge stops this far from a pin's middle
second := {l: street_n + street_s, s0: 0mm, s1: 0mm, b0: t, b1: 2 * t * tan(mitre_w),
  bays: [{c: 2.975, w: 3.7, n: 3, s: 3.4mm}, {c: 8.125, w: 3.7, n: 3, s: 3.4mm}, {c: 13.545, w: 4.3, n: 3, s: 3.4mm},
         {c: 18.965, w: 3.7, n: 3, s: 3.4mm}, {c: 24.115, w: 3.7, n: 3, s: 3.4mm}],
  tabs: [5.55 * m, 21.54 * m], pins: [5.55 * m, 21.54 * m], pw: pin, wings: [10mm, street_n + street_s - 2 * t * tan(mitre_w) - 7mm],
  runs: [{a: 0mm, b: 5.55 * m - br, i: 1, o: 0}, {a: 5.55 * m + br, b: 21.54 * m - br, i: 0, o: 0}, {a: 21.54 * m + br, b: street_n + street_s, i: 0, o: 1}]}
yesler := {l: yesler_l, g0: 0.05 * m, g1: 1.4 * m, s0: 0mm, s1: 0mm, b0: 2 * t * tan(mitre_w), b1: 2 * t * tan(mitre_s),
  bays: [{c: 2.5, w: 3.28, n: 3, s: 3.4mm}, {c: 7.03, w: 3.28, n: 3, s: 4.2mm}, {c: 11.56, w: 3.28, n: 3, s: 5.4mm},
         {c: 16.09, w: 3.28, n: 3, s: 6.6mm}],
  tabs: [4.765 * m, 13.825 * m], pins: [4.765 * m, 13.825 * m], pw: pin,
  runs: [{a: 0mm, b: 4.765 * m - br, i: 1, o: 0}, {a: 4.765 * m + br, b: 13.825 * m - br, i: 0, o: 0}, {a: 13.825 * m + br, b: yesler_l, i: 0, o: 1}]}
south_f := {l: deep - yesler_in, g0: 1.4 * m, g1: 3.0 * m, s0: 0mm, s1: t,
  b0: 2 * t * tan(mitre_s), b1: 2 * t,
  bays: [{c: 3.175, w: 4.0, n: 3, s: 7.4mm}, {c: 8.675, w: 4.0, n: 3, s: 9.2mm}, {c: 14.175, w: 4.0, n: 3, s: 11mm}],
  tabs: [5.925 * m, 11.425 * m], pins: [5.925 * m, 11.425 * m], pw: pin,
  runs: [{a: 0mm, b: 5.925 * m - br, i: 1, o: 0}, {a: 5.925 * m + br, b: 11.425 * m - br, i: 0, o: 0}, {a: 11.425 * m + br, b: deep - yesler_in - t, i: 0, o: 1}]}
alley_s := {l: south - ec_to, n0: 0mm, n1: ec_key, g0: 3.3 * m, g1: 3.7 * m, s0: 0mm, s1: 0mm, b0: t, b1: t,
  bays: [{c: 2.64, w: 3.18, n: 3}, {c: 7.22, w: 3.18, n: 3}, {c: 11.8, w: 3.18, n: 3}],
  tabs: [4.93 * m, 9.51 * m], pins: [4.93 * m, 9.51 * m], pw: pin,
  runs: [{a: 0mm, b: 4.93 * m - br, i: 1, o: 0}, {a: 4.93 * m + br, b: 9.51 * m - br, i: 0, o: 0}, {a: 9.51 * m + br, b: south - ec_to, i: 0, o: 1}]}
alley_n := {l: ec_from + street_n, n0: ec_key, n1: 0mm, g0: 3.8 * m, g1: 4.2 * m, s0: 0mm, s1: 0mm, b0: t, b1: t,
  bays: [{c: 2.92, w: 3.85, n: 3}, {c: 8.15, w: 3.85, n: 3}, {c: 13.38, w: 3.85, n: 3}],
  tabs: [5.535 * m, 10.765 * m], pins: [5.535 * m, 10.765 * m], pw: pin,
  runs: [{a: 0mm, b: 5.535 * m - br, i: 1, o: 0}, {a: 5.535 * m + br, b: 10.765 * m - br, i: 0, o: 0}, {a: 10.765 * m + br, b: ec_from + street_n, i: 0, o: 1}]}
north_a := {l: deep - nc_to, n0: 0mm, n1: nc_key, g0: 4.2 * m, g1: 2.6 * m, s0: t, s1: 0mm, b0: 2 * t, b1: t,
  bays: [{c: 3.6, w: 2.4, n: 2}, {c: 9.95, w: 2.4, n: 2}],
  tabs: [3.2 * m, 6.775 * m, 10.6 * m], pins: [6.775 * m], pw: pin,
  runs: [{a: t, b: 6.775 * m - br, i: 1, o: 0}, {a: 6.775 * m + br, b: deep - nc_to, i: 0, o: 1}]}
north_s := {l: nc_from, n0: nc_key, n1: 0mm, g0: 1.8 * m, g1: 0.25 * m, s0: 0mm, s1: t, b0: t, b1: 2 * t,
  bays: [{c: 3.45, w: 3.6, n: 3}, {c: 9.85, w: 3.6, n: 3}],
  tabs: [2.9 * m, 6.65 * m, 10.1 * m], pins: [6.65 * m], pw: pin,
  runs: [{a: 0mm, b: 6.65 * m - br, i: 1, o: 0}, {a: 6.65 * m + br, b: nc_from - t, i: 0, o: 1}]}

// the courts' walls, whose skins have their `feet` in the court's floor and, over their liners' tabs,
// heads in the roof, which stands out over them by `coping`.  A side's tabs leave room to slide the
// back wall down behind them, so the east court's, which is shallow, has no pins there, and
// their liners stop at the back wall's face to pass its tabs: a mouth's side starts behind the front's skin, a back wall runs behind both sides
coping := 1.5mm
nc_foot := 14mm               // a side skin's foot, from the mouth
ec_foot := 11mm
ec_s := {l: ec_deep, s0: t, s1: 0mm, b0: 2 * t, b1: fit,
  bays: [{c: 2.85, w: 2.8, n: 3}], tabs: [ec_deep / 2 + 2mm], pins: [0mm], pw: 0mm, feet: [ec_foot]}
ec_b := {l: ec_to - ec_from, s0: -t + fit, s1: -t + fit, b0: -2 * t, b1: -2 * t,
  bays: [{c: 3.1, w: 3.2, n: 3}], tabs: [3mm, ec_to - ec_from - 3mm], pins: [0.75 * m, 5.45 * m], pw: pin, feet: [5mm, ec_to - ec_from - 5mm]}
ec_n := {l: ec_deep, s0: 0mm, s1: t, b0: fit, b1: 2 * t,
  bays: [{c: 2.6, w: 2.8, n: 3}], tabs: [ec_deep / 2 - 2mm], pins: [0mm], pw: 0mm, feet: [ec_deep - ec_foot]}
nc_e := {l: nc_deep, s0: t, s1: 0mm, b0: 2 * t, b1: fit,
  bays: [{c: 3.35, w: 3.3, n: 3}, {c: 6.7, w: 1.0, n: 1}], tabs: [5.6 * m], pins: [5.6 * m], pw: pin, feet: [nc_foot]}
nc_b := {l: nc_to - nc_from, s0: -t + fit, s1: -t + fit, b0: -2 * t, b1: -2 * t,
  bays: [{c: 3.175, w: 5.0, n: 5}], tabs: [2.4mm, nc_to - nc_from - 2.4mm], pins: [0mm, nc_to - nc_from], pw: pin, feet: [5mm, nc_to - nc_from - 5mm]}
nc_w := {l: nc_deep, s0: 0mm, s1: t, b0: fit, b1: 2 * t,
  bays: [{c: 1.2, w: 1.0, n: 1}, {c: 4.55, w: 3.3, n: 3}], tabs: [2.3 * m], pins: [2.3 * m], pw: pin, feet: [nc_deep - nc_foot]}

// the tower above the main roof; its front rises in Second Avenue's skin.  `ends` are its liners' feet
// in the roof and heads in the eave plate, `feet` its skins' in the roof; the skins' heads are over their pins
tower_side := {l: tower_d, s0: t, s1: t, b0: 2 * t, b1: 2 * t,
  bays: [{c: 3.6, w: 4.75, n: 3}, {c: 10.0, w: 4.75, n: 3}],
  tabs: [tower_d / 2], pins: [tower_d / 2], pw: pin, feet: [tower_d / 2], ends: [tower_d / 2 - 11mm, tower_d / 2 + 11mm],
  runs: [{a: t, b: tower_d / 2 - br, i: 1, o: 0}, {a: tower_d / 2 + br, b: tower_d - t, i: 0, o: 1}]}
tower_back := {l: tower_w, s0: 0mm, s1: 0mm, b0: t, b1: t,
  bays: [{c: 3.03, w: 3.7, n: 3}, {c: 8.45, w: 4.3, n: 3}, {c: 13.87, w: 3.7, n: 3}],
  tabs: [5.74 * m, 11.16 * m], pins: [5.74 * m, 11.16 * m], pw: pin, feet: [half - 9mm, half + 9mm], ends: [half - 9mm, half + 9mm],
  runs: [{a: 0mm, b: 5.74 * m - br, i: 1, o: 0}, {a: 5.74 * m + br, b: 11.16 * m - br, i: 0, o: 0}, {a: 11.16 * m + br, b: tower_w, i: 0, o: 1}]}
look_front := {l: tower_w, s0: 0mm, s1: 0mm, feet: [3.03 * m, 13.87 * m], bays: [{c: 3.03, w: 3.5, n: 4}, {c: 8.45, w: 3.5, n: 4},
  {c: 13.87, w: 3.5, n: 4}]}
look_side := {l: tower_d, s0: t, s1: t, feet: [3.6 * m, 10.0 * m], bays: [{c: 3.6, w: 4.75, n: 5}, {c: 10.0, w: 4.75, n: 5}]}

// ---- floors: each stands in the middle of the spandrel under row k's sills -----------------------
floor_a := 5
floor_b := 11
floor_c := 17
floor_d := 23
floor_e := 28
base_floors := [floor_a, floor_b, floor_c]
tower_floors := [floor_d, floor_e]
plinth := 5mm                 // how far the base plate stands out from the walls

// ---- cornices: how far each layer stands out, bottom to top --------------------------------------
main_out := [0.7 * m, 1.9 * m, 2.3 * m]
crown_out := [0.7 * m, 1.5 * m, 1.9 * m]
lap_n := 6.545 * m            // the main cornice laps the tower's front to here, north of the centre line
lap_s := 6.555 * m

// ---- the pyramid ---------------------------------------------------------------------------------
// Its faces' planes as the lidar has them: how far each stands from the axis at the eave plate's
// top, and how much nearer it comes for each metre of rise.
lean_we := 0.3075             // the faces to Second Avenue and the alley
lean_ns := 0.3948
rise_from := spire_from / m - 118.8        // metres above the level the two planes were read at
out_we := (6.39 - lean_we * rise_from) * m
out_ns := (8.01 - lean_ns * rise_from) * m
spire_h := spire_to - spire_from
slant_we := sqrt(1 + lean_we ^ 2)
slant_ns := sqrt(1 + lean_ns ^ 2)
tiers := [{z: 3.0, n: 3}, {z: 6.77, n: 2}, {z: 10.5, n: 1}]      // its windows, bottom to top
rib_h := 53mm
// The windows, a pointed arch on a sill, and the ribs' tenons in the two that stand on a face's
// middle line.  A tenon stands on the sill and is as tall as lets its upper corners just under the
// arch, which is what centres the face on it; it stops short of the face so the window still shows.
spire_win_w := 1.2 * m
spire_win_h := 1.45 * m
arch_r := (spire_win_h ^ 2 + spire_win_w ^ 2 / 4) / spire_win_w
tongue_h := sqrt(arch_r ^ 2 - (arch_r - spire_win_w / 2 + t / 2 + fit) ^ 2)
tongue_in := 1mm
// the fingers of the north and south faces in the edges of the others, by their middles' distance up
// the hip from its foot
knuckles := [14mm, 42mm]
knuckle := 7mm
// the lantern on top, a disc a layer: a square cap, two rounds of moulding, three of glass, threaded
// on a mast that stands on the east-west rib
mast := 2.2mm                 // as wide as passes between the faces' heads
strut_a := 17                 // the arched struts across the courts, at these rows' ledges
strut_b := 12
strut_c := 8
strut_d := 4
strut_rows := [strut_a, strut_b, strut_c, strut_d]
strut_end := 1.25 * m         // a strut's height where it meets the wall
