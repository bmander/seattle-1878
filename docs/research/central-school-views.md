# From Pike Street and from the Central School

BZ looks from Pike Street near Second over the lots to Third and the University. Two men stand on the
plank walk. The new Central School is behind the University, so the photograph is of 1883 or later. The
planing shop that the map of the summer of 1884 has north of Union is not there yet.
Second has gardens and fences here, and only two houses on this side below Pike.

## The camera of BZ

The scan is 768 pixels wide. A pixel is 5 cm at the first house, 12 cm at Third and 25 cm at the University.

The view was once raised by 1.4 m, since the ground of the scene hid the walk. The feet of the fences and the
houses show that the ground was wrong and not the camera. The camera is back at z -18.03, and Pike Street and the lots
now lie below it, with the fence foot at -20.25 and the road at about -20.65.

`seattle/fits/fit_central_school.py` compares it with 14 corners of houses on the map of 1884. Solved again
from ten of these corners, the camera moves by 0.3 m and turns by 0.07 degrees, so it was left as it is. The
houses do not all stand where the map has them. 1422 Second is 0.6 m farther south, 1410 Second 0.6 m farther
north, and the others are within 0.4 m.

CI, CO and CP look at the same houses from Denny Hill. The lines of sight to seven eaves pass each other
at 0.04 to 0.38 m.

## Heights

In metres of the scene, where the printed 100 feet is -24.5. An eave is the edge of the roof.

| record | building | floor | eave | ridge | from |
|---|---|---|---|---|---|
| PK0459 | 1422 Second | -20.4 | -14.4 | -13.1 | BZ, CI, CO |
| PK0627 | 1410 Second | -21.4 | -14.9 | -13.9 | BZ, CI, CO |
| PK0649 | Meat market on Union | -19.5 | -16.4 | -15.0 | BZ |
| VZ0003 | 1317 Third | -16.6 | -13.4 | -10.5 | BZ, CI, CP |
| VZ0004 | House above Third | -16.0 | -10.1 | -8.6 | BZ, CI, CP |
| VZ0005 | House at Third and Union | -16.3 | -12.6 | -8.3 | BZ |
| S849 | Cottage north of University | -17.5 | -13.0 | -9.5 | BZ, V |
| S286 | Shed behind the cottage below Third | -21.8 | -19.2 | -17.7 | BZ |
| S1260 | 1212 Sixth | 6.6 | 9.8 | 11.4 | BY |
| S1232 | 608 Union | -10.7 | -6.6 | -4.6 | BY |
| UN0248 | 1321 Sixth | -8.4 | -4.3 | -2.7 | BY |
| S1257 | 1313 Seventh | hidden | not clear | -0.1 | BY |
| VZ0006 | Stable behind 614 Spring | 12.9 | 15.4 | 17.4 | BY |
| UN0496 | Outhouse on Seneca | 1.7 | 4.6 | 5.9 | IN |

At 608 Union the pale panel in BY is the white south wall, 4.2 m high, and the dark band above it is the roof. Its foot is
0.4 m from the ground that Watkins' plate of 1882 gives. At 1313 Seventh the grey slope under a white ridge is a roof, and
the ridge lies 2 to 3 m lower than the plate of 1882 let one think. The heights printed in 1888 at Seventh also put the ground
lower there than those of 1893. This is open, and the house stands on the ground of the plate.

BY sees S1249, at Eighth and University, over the roof of 714 Seneca. The length of its roof, 9.7 m, is that on the map of 1888. Its
ridge is at 0.4.

BY shows one big fir at the left. The rays of BY and CL cross at [200, -120], so that is its place, and it is 10 m wide at the foot.
Spring Street runs level in front of 704 Spring. The foot of the board fence lies at 11.9 to 12.1 as far as x 312, and the street
climbs only beyond it.

### The dormitory of the university in BZ

S372, the boarding house north-east of the University, is on the list of another part and was not changed. In BZ it is already 16 m
long, as on the map of 1884, and white, under one hipped roof. Its west wall is at x 46.1 and runs from y 39.9 to 56.1. The eave is
at 7.5 and the ridge at 10.0, from about y 51 to 44. Of the windows in the west wall four can be made out on the upper floor, near
y 52.5, 49, 45.5 and 42.5. The model has the shorter house of X here, and the yellow house S1242 shows behind it.

VZ0003, VZ0004 and VZ0005 are on the maps of 1884 and 1888 but were not in the traced plan, because
they had gone before the map of 1893. VZ0001 and VZ0002, a white hut and a long low shed, stand in the yards of BZ and are not on
the map of 1884.

## Two more views, IM and IN

Neither has a survey in Viewfinder. `seattle/fits/fit_union_and_cupola.py` solves both cameras and prints how far each
mark is off.

**IN** looks from the cupola of the University over Fourth and Seneca to Providence Hospital and the wooden
Central School. The back of the print says 1887. The camera is solved together with the boxes of nine near houses, so that a wrong place on the
map cannot bend it. It comes out at [-0.66, -2.64], z 15.45, which is known to 1.5 m across and 0.4 m in height. The marks are off by 2.2 px at 900 wide.
The feet of the fences then fall on the line of the lots on Seneca to 0.5 m. An earlier fit held the camera 1.2 m higher and had 1.6 px on fewer marks.

**IM** is by Walter Davis, who took it for Charles Louch, the grocer at 1412 to 1416 Front. It looks up Union Street from
the west side of Front, from about [-328, 272] at z -9.4, over the roof of the grocery. The towers and the cupola fix the direction. The house
at Front and Union and the steam laundry fix the place, to about 2 m. The marks are off by 2.9 px at 900 wide.
The tower beside the cupola is that of the Coppins Water Works, which was not used to name it and falls within 1 px.

The library dates IM about 1885. That is too early, since the hospital has the great tower of 1887. The mount of a print
speaks of the hams of 1888. The first Central School should stand clear in the sky and is not there, so the
view is later than the fire of April 10, 1888. The slide was coloured by hand, so its colours are not used.

### What was drawn from IN

`src/later/landmarks/seneca-fifth.js` has the models of the houses and `judkins-hospital.js` that of the hospital. Heights in metres of the scene.
The other sides and most colours are guesses, and each record names its own.

| record | floor | eave | ridge | what IN shows |
|---|---|---|---|---|
| VZ0007, 417 Seneca | 3.0 | 7.4 | 11.6 | Gable to Seneca with two windows over a porch with a hipped roof. On the west a gable with an arched window over a square bay. A low part with a door at the back. It takes the place of S1243, which is one storey and too low. |
| VZ0008, 422 Spring | 4.6 | 8.5 | 11.7 | A low front with a flat roof, a bay and a porch, and a gable with two windows behind it. It takes the place of S1244. |
| UN0505, stable of 417 Seneca | 2.2 | 5.6 | 10.0 | A steep dark roof, a white west gable with a small square window, and a low shed with a lattice. |
| UN0534, stable on the alley | 3.0 | 5.9 | 8.1 | Only its ridge, with a strip of lattice, over the nearer stable. |
| UN0529, wood house on Fifth | 4.4 | 8.1 | 10.6 | Its gable and pale roof behind the ridge of 417 Seneca. |
| UN0538, 1108 Fifth | 6.5 | 8.0 | 11.1 | The roof runs down over a porch, with a white gable to the street. |
| UN0546, 1102 Fifth | 6.35 | 13.4 | 14.9 | Two tall storeys under a low hipped roof, a bay up both floors, and a balcony over the door. |
| UN0690, Fifth and Spring | 3.85 | 7.8 | 11.5 | A white gable of two storeys to Spring with hooded windows. |
| UN0706, 1005 Fifth | 2.8 | 5.7 | 7.8 | A small white gable to the west and a long roof over the west rooms. |
| UN0721, 426 Madison | 1.35 | 8.3 | 9.7 | Two storeys under a low hipped roof, two tall chimneys, one window high in the north wall, and a porch with square posts on the west. |
| UN0708, in the yard of the hospital | 11.2 | 17.2 | 19.0 | A white house with a hipped roof, over the roof of 1102 Fifth. |
| UN0692, bird house | 12.0 | 15.7 | 17.7 | Eight sides, white, with a pointed roof. |
| FH0376, Ninth and Columbia | 35.6 | 39.2 | 43.1 | A white gable on the brow of the hill, 620 m away. |
| FH0391, 711 Ninth | 35.0 | 36.4 | 39.0 | A dark roof beside it. It is drawn a metre too high, since the ground of the scene stands higher than in IN. |
| LH0020, Providence Hospital | 7.0 | | | White walls, galleries on the north side, dormers, two domed towers and the great tower with its curved spire. |

**The ground.** Seneca and Fifth are earth and grass here, with one narrow walk of planks before 417 Seneca. The planked streets of the map of 1893 now
start in 1889, which is a guess. Low pickets run
east from the corner of the alley, then white boards, then high dark ones. Boards line both sides of the alley. West of it is a low
whitewashed fence. White boards close the ground of the cottages on Fifth and that of the hospital on Spring. The fences are in
`data/later/ground/fences.json` and `yards-central-school.json`. A fir as high as the house stands on the campus side of Seneca, and bare fruit
trees fill the garden to the east. Each of the two poles has a
second one that is a guess.
Two rail fences that the model of the campus had along the north side of Seneca are not in the picture. They now go in 1886, a guess.

**Not there yet.** The map of 1888 has a tank house with eight sides on Spring, UN0701. IN shows bare slope where it would stand, so it was built after the picture.

**Not done.** The steam laundry, UN0703, still has the plan of 1893. The hospital hides it in IN. The other
houses on the hill behind the school are not measured.

### What IM shows of its foreground

The map of 1888 has the Clayton House, 1422 Front, PK0461. IM does not. It would stand before the smoke house behind the grocery, which is
in full view. So the house came after the spring of 1888, and that sheet of the map was finished later than the fire at the school. The
scene still has it from 1887.

## Fences, trees and ground

The fence along the walk is of narrow boards with gaps, and its last stretch at the right is lower and of newer
boards. A white fence with capped posts stands before 1422 Second and plain palings go on to the south of
it. A low white fence runs along the east side of Third, at the foot of the slope.

The slope of the University has a thicket of young firs. In CI they seem up to 25 m high, because the
dark ground behind them cannot be told from them. BZ has none of them above the edge
of the campus, so they are drawn no higher than that. The grove between Second and Third hides the ground up to the
sills of 1317 Third. The single trees are guessed.

## Below the tower of the school, BY

[The houses below the school](below-the-school.md) has the camera and the first reading of these blocks. The
points below were read again on the scan, with the same camera.

- **1104 to 1110 Seventh**, the two double houses, are less deep than they were drawn. The roof runs from 291 to 298.8,
  with a lower part at the back, and the edge of the porch roof is at 289.6.
- **614 Madison** has no board across its gable. Its chimneys are narrow and dark. Behind the kitchen stand a crossed
  post, two posts with lines and a short piece of pickets. Growth as high as a man fills the garden down to a
  hut of upright boards under loose ones.
- **614 Spring** had a wing across its back that was not its own. The roof belongs to the stable on the alley, VZ0006, which is
  on the map of 1888. Its corner falls within 0.1 m of the map. The pickets run on to it along the line of the lot, and the ground there lies 0.6 to 0.9 m higher
  than it was drawn.
- **615 Spring** has its gable with the white window in the open again. The ridge had been drawn 9 m too long. The low part between the
  house and its tail is on the map, and BY looks over it.
- **1116 Seventh, UN0571**, has a stove pipe before the ridge, two small windows close under the eave and a low part
  at its east end.
- **Seventh and Spring** have no walks here. Both are bare earth, and only the west side of Seventh along the
  garden has a path with a white plank at its edge. Their height was taken from the feet of the fences.
- The rail fence at Spring and Seventh starts farther west than it was drawn. A large dark tree at the east end of the board
  fence of 704 Spring hides what stands behind it.
- The small shed UN0578 is on the map of 1888. BY has brush in its place, so it comes later.

## Dates

PK0646, the carpenter and planing shop, and the shed PK0644 are not in BZ and are on the map of 1884. PK0649,
PK0645, PK0760 and the three new houses on Third are in it. The buggy of the middle street came after it.

## Guessed

The sides that look away from Pike Street, the porch of 1317 Third, the front of the meat market, how far away
the hut, the trees and the campus firs stand, all years beyond what
the map and the photographs allow, the single plants, and the east half of the shed UN0554, which stands behind bushes in BY.

## Open

- PK0760, 1315 Third, is one and a half storeys under a low hipped roof in BZ, with its eave at about -10.6. The
  scene draws two full storeys.
- A large pale hipped roof and a long dark one near Fourth and Seneca, at columns 630 to 730, have no
  building of the scene.
