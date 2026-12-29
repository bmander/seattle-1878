# The wharves at Seneca Street

[Seneca landing](http://127.0.0.1:3000/?place=seneca) · [North wharf](http://127.0.0.1:3000/?place=northwharf) · [Compare the photographs and map](http://127.0.0.1:3000/Seneca.html)

Look across the water in [B](http://127.0.0.1:3000/?photo=B). The warehouse at left has a broad opening followed by four narrow windows. [AY](http://127.0.0.1:3000/?photo=AY) shows its west gable and the piles below. The roof runs inland about 18.5 m from point 116. [W](http://127.0.0.1:3000/?photo=W) looks back at the long roof from Denny Hill.

[Star Mills · Sources](http://127.0.0.1:3000/Star-Mills-Seneca.html) · [Compare two positions for S380](http://127.0.0.1:3000/Seneca.html#star)

At the right edge of B two freight doors line up below a small hatch. The same gable, with a low lean-to on its bay side, stands above the long roof in AY. The bearings of the two views cross within about 1 m for the peak, the west eave and the lean-to. This puts the mill of 1878 at the foot of Seneca, about 40 m south of pin 112. The [May 14, 1879 report](https://www.loc.gov/resource/sn83045610/1879-05-14/ed-1/?sp=3) describes a move and a large west addition, and pin 112 is the ridge of that later mill. A well-known picture of [Starr’s mill](https://pauldorpat.com/busby-mill-then-mr/) shows it enlarged, so it was not used.

Two [larger prints of AY](https://pauldorpat.com/2009/10/13/another-edge-clipping-1878/) give the rest of the shore in 1878. One continuous deck runs south from the landing to two tall board barns, S819 and S820, with white vents on their ridges. A wall of whole logs carries Front Street above it. A pile driver stands on the deck beside a small white shed, S816, which the first model took for a larger building. S447, the narrow shed by the slip and the long warehouse of the [1884 plan](https://www.loc.gov/item/sanborn09315_001/) are not in AY. The first is now a long wing inland of the mill, on the evidence of one dark line. Run `python3 -m seattle.fits.fit_quay` for the residuals of seven of these buildings, between 0.3 and 1.5 pixels in the scan of AY. S820 also carries the bare north gable that W shows against the water. S812, S814, S1719 and S445 rest on single sightlines. So does S819. Its distance is known only within about 10 m. If it stood nearer the camera of AY, W would show it in the gap beside S820. The log wall stops it farther back.

The access ramps, slip limits, freight, skiff and planting are interpretations. The scene leaves water open between the piers and omits the later rail alignment. Run `python3 -m seattle.studies.seneca_study` after `python3 -m seattle.town` to refresh the comparison. This uses SciPy and the original image crops and survey observations in `seneca_sources`. The photo bearings are checked again with point 112 withheld from all three camera fits.

## The lumber wharf

The lumber wharf of the 1884 map, `D84-star`, stands where AY has open water. The scene shows how such a wharf was begun, with a pile driver that one can work: [The pile driver](../pile-driver.md). When it was built and by whom is not known.
