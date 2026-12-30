# Smith Tower, 20 inches tall

A laser-cut model of Seattle's Smith Tower (1914) at 1:277, from 3 mm sheet: 508 mm from the Second Avenue pavement to the top of the lantern, 79 parts on two 20 × 30 in sheets. It is written in [Solvent](https://github.com/bmander/geomsolver) and measured from the 2021 King County lidar and from photographs.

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
2. **Cut the coupon** from the same sheet at the same settings. Its seven slots run from 2.9 to 3.5 mm in steps of 0.1. The tower's slots are 3.1 mm, the third. If the tab pushes into the third by hand, cut the sheets. If not, change the numbers below and run `build.sh`.
3. **Cut the sheets**, layers in this order:

| layer | colour | what |
|---|---|---|
| `ENGRAVE` | blue | sashes, ledges, pavement line: a light line |
| `LABEL` | cyan | part numbers, on hidden faces or in window waste |
| `CUT1` | magenta | windows and slots |
| `CUT2` | green | outlines, with 0.15 mm gaps that hold the parts in the sheet |

The lines are already moved out by half of a 0.15 mm kerf, so set no kerf offset at the machine. The corners are left clear for clamps, 19 mm each way. The narrowest wood is 1.1 mm, between small windows, so choose a sheet without voids and lift the skins out with care.

To fit another sheet or laser:

| change | where |
|---|---|
| sheet thickness | `t` in `smith/dims.sv` |
| looser or tighter tabs | `fit` in `smith/dims.sv`, per side |
| kerf, holding gaps, sheet size | `./build.sh --kerf 0.2 --tab 0.2 --sheet 762 508` |

A thicker sheet moves the walls' inner faces, so read what `build.sh` reports before cutting.

## Put together

![The eight steps](images/steps.png)

Every wall is double. A dark, engraved **liner** slots over the floors, and a pierced **skin** is glued over it, so the sashes show through the windows. Staining or painting the liners before assembly makes the windows read. Dry-fit each step, then glue. Mask the glue faces if you paint.

Engraving always faces out. Parts marked with a star carry no number: find them on the sheet maps.

1. **Floors and rear liners.** Stand the four floors (1) in the liners on Yesler Way (3), the south (4), the alley (5, 9) and round both courts (6, 7, 8 on the alley; 11, 12, 13 on the north). The tabs end flush with the liners' faces. Check that it stands square before the glue sets.
2. **North and front liners.** Add the north liners (10 by the alley, 14 by the street), then the tall Second Avenue liner (2).
3. **Courts.** In each court glue the closing wall at the mouth and the prop at the back (15★ north, 17★ east), and the floor on them (16★, 18★). Then glue the back skin (19, 21) and the two side skins (20, 22).
4. **Outside skins.** First bevel three edges on the back with a sanding block, so the skins close at Yesler Way's two corners. Take off nothing at the front face:
   - Second Avenue (23), its Yesler edge below the roof, and Yesler (24), its Second Avenue edge: 1.7 mm back over the 3 mm.
   - Yesler (24), its other edge, and the south skin (25), its Yesler edge: 0.85 mm back.

   Glue on 23, 24, 25, 26, 27, 28 and 29. Then press the struts across the courts' mouths from outside, arch down, into the notches in the skins' edges: 30★ on the north (28.8 mm long, 3 mm into each side), 31★ on the alley (25.3 mm, 1.5 mm into each side). Each ends flush with the skins, its top in line with the engraved ledge. Put a strut in dry at the top and bottom of each court while the glue on the skins is wet, and the notches set the skins the right distance apart.

   ![A strut and its notches](images/struts.png)
5. **Main cornice.** Lower the three plates over the front of the tower in order: 32 with its brackets, 33, then 34★, which is the roof.
6. **Tower.** Make up a box from the two tower floors (35) and the three liners (36, 36, 37). The floors' plain edge faces Second Avenue. Lower it behind the front liner, its feet in the roof, and glue the front liner to it. Then glue on the skins (38, 38, 39). The one missing its lower middle windows (39) faces the alley, where the penthouse covers them: walls 40, 41★ and 42★, with 42 between the other two, and the lid 43★. The wall with six windows faces north.
7. **Tower cornice and observatory.** Drop the three rings (44, 45, 46) over the liners onto the skins. Stand the observatory strips on them (47 north and south, 48 east and west) and close them with the eave plate (49).
8. **Pyramid and lantern.** Halve the ribs together (50, 51) and stand them in the eave plate, 51 running east to west. Each face hangs on two of their tenons, which go into its top window and the middle one of its bottom three. Push the faces straight in, square to their slope: **the narrow north and south faces (53) first**, then the wide east and west faces (52) over their edges. The other way round, the narrow faces catch on the wide ones. The tenons stop 1 mm inside the windows. Darken their ends first so those windows match the rest. A line of shadow stays open under each face.

   ![The pyramid's faces and the tenons they hang on](images/pyramid.png)

   Stack 54★ to 59★ on a 1.5 mm wire, which is also the flagstaff. The 20 inches stop at the lantern's top.

## Build it again

```sh
SOLVENTC=/path/to/solventc PYTHON=python3 ./build.sh
```

Python needs `ezdxf`, `numpy`, `scipy` and `shapely`. The run takes about half a minute and fails if the model does not solve, if any two parts share material, or if the sheets do not read back as the parts. The files here were made with geomsolver `cf62d85`.
