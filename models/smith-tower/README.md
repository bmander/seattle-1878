# Smith Tower, 20 inches tall

A laser-cut model of Seattle's Smith Tower (1914) at 1:277, from 3 mm sheet: 508 mm from the Second Avenue pavement to the top of the lantern, on a 3 mm base plate. It is 79 parts on two 20 × 30 in sheets, and every one notches into its neighbours, so it goes together without glue. It is written in [Solvent](https://github.com/bmander/geomsolver) and measured from the 2021 King County lidar and from photographs.

![The model from Second Avenue and Yesler Way](images/tower.png)

## Files

| | |
|---|---|
| `cut/coupon.dxf`, `.svg` | the fit test: cut this first |
| `cut/sheet-1.dxf`, `cut/sheet-2.dxf` | the two sheets, in mm (the same in `.svg`) |
| `images/sheet-1-map.png`, `images/sheet-2-map.png` | which part is which |
| `smith_tower.sv`, `smith/` | the model; every number is in `smith/dims.sv` |
| `build.sh` | solves, checks and lays out the sheets again |
| [`SOURCES.md`](SOURCES.md) | where each measurement came from, how close it is, and what is inferred |

## Cut

1. **Measure the sheet** in several places. The model is drawn for 3.0 mm, and "3 mm" plywood is often 2.7 to 3.2.
2. **Cut the coupon** from the same sheet at the same settings, and push its tab into the seven slots by hand. Without glue the fit is everything: you want the slot that takes the tab with a firm push and holds it when you turn it over. The small hole marks slot 1.

   | slot | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
   |---|---|---|---|---|---|---|---|
   | `--kerf` | 0.10 | 0.125 | **0.15** | 0.175 | 0.20 | 0.225 | 0.25 |

   Slot 3 is the tower as drawn, so if that is the one, cut the sheets. If not, run `./build.sh --kerf` with the number under yours and cut the sheets it writes.
3. **Cut the sheets**, layers in this order:

| layer | colour | what |
|---|---|---|
| `ENGRAVE` | blue | sashes, ledges, pavement line: a light line |
| `LABEL` | cyan | part numbers, on hidden faces or in window waste |
| `CUT1` | magenta | windows and slots |
| `CUT2` | green | outlines, with 0.15 mm gaps that hold the parts in the sheet |

The lines are already moved out by half of the kerf, so set no kerf offset at the machine. The corners are left clear for clamps, 19 mm each way. The narrowest wood is 1.1 mm, between small windows, so choose a sheet without voids and lift the skins out with care.

To fit another sheet or laser:

| change | where |
|---|---|
| sheet thickness | `t` in `smith/dims.sv` |
| how hard the tabs grip | `--kerf`, from the coupon |
| room for the sheet's thickness in a slot | `fit` in `smith/dims.sv`, per face |
| holding gaps, sheet size | `./build.sh --tab 0.2 --sheet 762 508` |

The model also solves, with no two parts overlapping, at 2.8 and 3.2 mm.

## Put together

![The eight steps](images/steps.png)

Every wall is double: a dark, engraved **liner** and a pierced **skin** in front of it, so the sashes show through the windows. Staining or painting the liners before assembly makes the windows read, but keep paint off the tabs and out of the slots.

The floors' tabs go through the liners, and small pins on their ends go on through the skins, in the piers between the windows. The base plate then takes the feet of both, and the cornice their heads.

![The cornice coming down on the walls' heads; the pins show between the windows](images/joints.png)

Engraving always faces out. Parts marked with a star carry no number: find them on the sheet maps. Do not force a tab: if one is tight, take a stroke of sandpaper off its ends. Keep a rubber band round the walls until the base plate and cornice are on.

1. **Floors and rear liners.** Push the liners onto the tabs of the three floors (1), all with the same side up. Start with the courts, the back wall first and then its two sides: 7, then 6 and 8, on the alley; 12, then 11 and 13, on the north. Then the alley (5, 9), the south (4) and Yesler Way (3).
2. **North and front liners.** Add 10 by the alley and 14 by the street, then the tall Second Avenue liner (2).
3. **Skins and struts.** First bevel three edges on the back with a sanding block, so the skins close at Yesler Way's two corners. Take off nothing at the front face:
   - Second Avenue (23), its Yesler edge below the roof, and Yesler (24), its Second Avenue edge: 1.7 mm back over the 3 mm.
   - Yesler (24), its other edge, and the south skin (25), its Yesler edge: 0.85 mm back.

   Push the courts' skins on, again the back first and then the sides: 21, then 22 and 22, on the alley; 19, then 20 and 20, on the north. The alley court's side skins have no pins: they stay loose until their feet and heads are in. Then the outside skins, in this order: 25, 26, 27, 28, 29, 24 and last 23.

   Press the struts across the courts' mouths from outside, arch down, into the notches in the skins' edges: 30★ on the north (28.8 mm long), 31★ on the alley (25.3 mm). Each ends flush with the skins, its top in line with the engraved ledge.

   ![A strut and its notches](images/struts.png)
4. **Underneath.** Lay the building on its back. Push each court's floor up from below onto its skins' feet (16★ north, 18★ east). Press the closing wall into the slot at the mouth and the prop into the one at the back (15★ north, 17★ east). Then press the base plate (60) onto all the feet, starting along one wall and working across.
5. **Main cornice.** Stand it up and lower the three plates over the front of the tower in order: 32 with its brackets, 33, then 34★, which is the roof. The liners' heads run through all three and end flush with the roof.
6. **Tower and penthouse.** Make up a box from the two tower floors (35), the three liners (37, 36, 36) and their skins (39, 38, 38), pushed on in that order. The floors' plain edge faces Second Avenue. Lower the box behind the front liner, its feet into the roof. The skin missing its lower middle windows (39) faces the alley, where the penthouse covers them: walls 40, 41★ and 42★ stand in the roof, with 42 between the other two, and the lid 43★ presses onto their heads. The wall with six windows faces north.
7. **Tower cornice and observatory.** Drop the three rings (44, 45, 46) over the liners; the skins' heads run up through all three. Push the observatory strips' feet down into them (47 north and south, 48 east and west) and close them with the eave plate (49), which goes onto the liners' heads.
8. **Pyramid and lantern.** Halve the ribs together (50, 51) and stand them in the eave plate, 51, the one with the mast, running east to west. Each face hangs on two of the ribs' tenons, which go into its top window and the middle one of its bottom three. Push the faces straight in, square to their slope: the narrow north and south faces (53) first, then the wide east and west faces (52), whose notches close over the fingers at the hips. The tenons stop 1 mm inside the windows. Darken their ends first so those windows match the rest. A line of shadow stays open under each face.

   ![The pyramid's faces, the tenons they hang on and the fingers at the hips](images/pyramid.png)

   Thread 54★ to 59★ onto the mast. The 20 inches stop at the lantern's top.

### Where a drop of glue would help

Put together, 64 of the 79 parts are locked in by the ones round them. The other 15 can be drawn straight out and are held by the push fit alone: the base plate, the eight struts, the penthouse's lid, the pyramid's four faces and the lantern's top disc. If the model will be handled or moved, a drop of glue on each of those makes it permanent. Leave them dry and it comes apart again, in the reverse order.

## Build it again

```sh
SOLVENTC=/path/to/solventc PYTHON=python3 ./build.sh
```

Python needs `ezdxf`, `numpy`, `scipy` and `shapely`. The run takes about half a minute and fails if the model does not solve, if any two parts share material, or if the sheets do not read back as the parts. The files here were made with geomsolver `cf62d85`.
