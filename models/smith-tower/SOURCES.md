# Where the numbers come from

One metre of the building is 3.608 mm of the model (508 mm / 140.8 m, 1:277.2). `smith/dims.sv` holds every dimension in the building's metres.

## Shape: lidar

The massing is measured from [USGS 3DEP](https://registry.opendata.aws/usgs-lidar/) survey `WA_KingCo_1_2021`: 209,731 returns on and around the block. Walls and the pyramid's faces are planes fitted to them.

| | lidar | published |
|---|---|---|
| pavement to lantern top | 140.8 m = 462 ft | 462 ft ([HistoryLink](https://www.historylink.org/File/4310)) |
| main roof | 72.8 m = 239 ft | |
| storey | 3.353 m = 11 ft | |

Heights of 500 or 522 ft and counts of 42 storeys are often repeated. The lidar does not support them.

### How close the model comes

The distance from each of the 32,606 returns more than 30 m up (over the neighbours' roofs) to the nearest surface of the assembled model:

| | returns | median | 90 % within | within 0.5 m |
|---|---|---|---|---|
| walls, 30–69 m | 7,501 | 0.12 m | 0.27 m | 98 % |
| main cornice and roof | 14,051 | 0.17 m | 1.29 m | 81 % |
| tower shaft | 4,288 | 0.12 m | 0.23 m | 98 % |
| tower cornice | 3,416 | 0.20 m | 0.69 m | 85 % |
| pyramid and lantern | 3,350 | 0.11 m | 0.22 m | 100 % |
| **all** | **32,606** | **0.14 m** | **0.56 m** | **89 %** |

0.14 m is 0.5 mm on the model. The model was fitted to the same survey, so this says how well 3 mm sheet follows the building, not how good the survey is. Most of what lies over a metre off is on the main roof, where the real one carries railings and equipment that the model leaves out.

## Windows: photographs

Bays, windows, cornices and the observatory were scaled off photographs between corners placed by the lidar. As a check, the assembled model was drawn from the camera position worked out for Carol Highsmith's photograph. The twelve points used to find that camera (the lantern's top, and eleven sill and window corners) fall within 1.6 pixels rms of the photograph, about 0.1 m, and the rest of the upper building lies over it window for window.

- Carol M. Highsmith, [Library of Congress 2010630666](http://www.loc.gov/item/2010630666/)
- Photographs on Wikimedia Commons:
  [L. C. Smith Building, 1914 (Curtis 2088)](https://commons.wikimedia.org/wiki/File:L_C_Smith_Building,_Seattle,_1914_(CURTIS_2088).jpeg),
  [looking north, March 1914 (Seattle 4979)](https://commons.wikimedia.org/wiki/File:Looking_north_at_a_completed_Smith_Tower,_Seattle,_Washington,_March_7,_1914_(SEATTLE_4979).jpg),
  [with scaffolding, February 1914 (Seattle 4977)](https://commons.wikimedia.org/wiki/File:Completed_Smith_Tower_with_window_cleaning_scaffolding_half_way_up_the_main_building,_Seattle,_Washington,_February_14,_1914_(SEATTLE_4977).jpg),
  [1914](https://commons.wikimedia.org/wiki/File:Seattle_-_Smith_Tower_1914.jpg),
  [about 1920](https://commons.wikimedia.org/wiki/File:Smith_Tower,_Seattle,_circa_1920s.jpg),
  [the aerial view with the north court](https://commons.wikimedia.org/wiki/File:SmithTower_Seattle_WA_USA2.jpg),
  and the three [Neo-Classical details](https://commons.wikimedia.org/wiki/File:Neo-Classical_-_Seattle,_WA_-_Smith_Tower_(1).jpg)
- Paul Dorpat, [The Abiding Smith Tower](https://pauldorpat.com/2011/04/23/seattle-now-then-the-abiding-smith-tower/), for the south and east sides

No photograph is copied into this repository.

## Inferred, not seen

- The lowest storeys on the alley and the north, which are drawn plain.
- The south wall of the east court, copied from the north one, and the width of the windows at the back of the north court.
- The struts across the courts below the top one in the east court. The north court's are seen.
- The penthouse's six north windows, the pavement's slope along the north wall, and the brackets' exact places.

## Where the sheet wins over the scale

- 3 mm is 0.83 m of the building. The windows are therefore set much deeper than the real ones.
- The cornices are three steps of a sheet each, standing for their mouldings. The brackets are fewer and plainer.
- Terra-cotta joints, dentils, roundels, the fretted band's pattern, the Second Avenue entrance, today's railings and the roof equipment are left out.
- The joints show. A 3 mm pin's end sits in some of the piers at three levels of the main block and two of the tower, and breaks the engraved ledge there. The walls' heads show as flush rectangles in the roof, and the fingers in the pyramid's hips.
- The base plate stands 5 mm out from the walls. It is not part of the building or of the 20 inches: the whole object is 511 mm high.
- The roof covers the tops of the courts' walls and stands 1.5 mm out over them.
- The pyramid's faces stand about 1 mm off the eave plate.
- Two of the six windows in each face of the pyramid hold a rib's tenon, 1 mm behind the surface, and are not open.
- The flagstaff is left out.
