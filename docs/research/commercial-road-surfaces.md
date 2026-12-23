# Reading different road surfaces

The project owner identifies four successive conditions. The original ground was close to sea level. Sawdust raised the neck between Pioneer Place and the small peninsula to the south. Crews cut back the fill to prepare for a log road. A later plank surface carried a thin layer of dirt. No construction date or precise elevation has been assigned to any of these conditions. A dirt surface alone cannot distinguish them.

Viewfinder locks the altitude of control 82 (B774HY7ODKO72) at 3.23088 m, or 10.6 ft. This is the bank's top step. The chart uses this benchmark as zero. In model coordinates its height is −51.76912 m, with a 55 m offset to Viewfinder altitude. The benchmark does not define contemporary mean sea level. Horizontal distance increases south from Mill (s = −v).

The [photo comparisons](http://127.0.0.1:3000/commercial.html) keep the step fixed while changing the bank sidewalk. Use `python3 -m seattle.fits.fit_commercial` for per-frame ray intersections. The picks below use 900-pixel-wide frames.

| View | Pick | Assumed plane | Height relative to top step |
| --- | --- | --- | --- |
| M | Outer board near ramp (250, 574) | s = 82 m | about −0.18 m |
| M | Apparent ramp foot (250, 625) | s = 82 m | about −1.65 m |
| AO | Boards below stairs (417, 449) | u = −10 m | about −1.09 m |

The M board pick changes about 9 cm for a three-pixel vertical shift. The AO pick changes about 6 cm. Pose, perspective, the position of the assumed planes and the slope of the boards introduce additional uncertainty. AO has a locked camera altitude. The two board picks are at different positions. Their difference cannot date the work or measure a change of road height. The model uses the M walk for navigation. In AO only, the model draws a lower panel and a stair flight at the entrance. Riser count and projection are illustrative. The rest of the scene stays on the same provisional surface.

The gold profile retains the previous walkable interpolation, which was informed by photos across dates. Its roughly 1.1 m dip is a modeling choice. Neither M and N's overlapping date windows nor O's January 1880 snow supports treating them as a single grade survey. Camera heights over the mesh are diagnostics only. The profile needs a separate fit per road phase once observations can be assigned. Keep each deck and ramp tied to its own view. The five runs of walks total about 325 m.

For future solves, give large masonry buildings and uphill landmarks priority as candidates for stable controls after checking the feature persisted. Buildings on piles could move vertically. Keep plan observations separate from heights. For a group of identifiable features on a single timber building, fit a shared vertical translation for each period in which its support height was constant. Split the group if the structure changed. Roof heights, entrances, and sills cannot independently fix the road across dates. The existing shared Viewfinder camera and feature solutions are unchanged.

At Arlington, projecting the opposite parapet at (598, 246) onto the west wall places it 18.33 m south of the fixed corner. The far roof end at (815, 249) on that plane is 30.49 m east of the front.

The final layout represents a late-1870s interpretation. The 1884 Sanborn tiles help bound depths. Earlier photographs constrain a few surviving outlines and later ones help infer returns. The period source set spans changes in tenants and buildings, including the Dispatch and Pony Saloon sites. Sign texts, window divisions, unobserved side walls, doorways, gutters and exact stair locations remain estimates. No new street lamps were added.
