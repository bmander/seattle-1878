# Model quality

The goal is a city that is modelled both richly and precisely. These are two questions, and the dialog about the walk has a map for each and one for both, in 18 years from 1851 to 1903:

- **Fit:** how far off the scene may be, in metres. Every photograph and every control point has a rating on the same meter.
- **Detail:** how many things in a square of 100 m were made for that place. A stock house in exactly the right place has a good fit and next to no detail.
- **Both:** every building by the two at once. White ones are right to 3 m and look like themselves. The ochre ones are in the right place and stock, and there are the most of those.

The build works all of it out from the records and the marks in the photographs. Nobody scores anything by hand, so a better record makes a better map, and nothing else does.

```bash
npm run precision
```

lists where work would help the most, from the last build. With the letter of a photograph it lists the buildings that this photograph could still settle:

```bash
npm run precision -- DD
```

## Where it stands

| | 1878 | 1893 |
|---|---|---|
| Buildings | 1,014 | 13,104 |
| Half of them are right to | 2.3 m | 2.3 m |
| Look of its own, right to 3 m | 183 | 254 |
| Look of its own, place or size uncertain | 36 | 9 |
| Stock, right to 3 m | 511 | 11,727 |
| Stock, place or size uncertain | 284 | 1,114 |

- What is missing most is detail. In the middle a stock house of 1893 has 3 details of its own, where a building with a look of its own has 57.
- The richest buildings are the Yesler mansion with 381 details, the City Hall of the nineties with 319 and the New York Kitchen Block with 277.
- The best places are right to about 40 cm. No building reaches 10 cm. The two finest bands of the fit are there to show what is missing.
- In Fremont, Ballard and Latona the place is what is known least, as Koch’s view is hard to tie to the ground there.

## Control points

A control point is a feature that somebody marked in two photographs or more. `src/precision/network.mjs` solves each again from its lines of sight. The error is that of its worst direction, which is mostly the one toward the cameras. A line of sight is as good as the marks of its photograph fit on the whole, but never better than one pixel at 900 wide. Lines that pass each other farther than that make the error larger.

A mark in one photograph, or in several from the same spot, gives a direction and no place. It is not a control point, and the map shows it as a ring. Its place comes from the model, so it cannot tell whether the model is right. One more photograph that shows it would make it one.

Of 1,097 features 530 are solved, half of them to 1.1 m or better. To see whether the errors can be believed, the test leaves out one photograph after another and predicts its mark from the others. In the middle the miss is 0.45 of what the errors allow, and 3 of 100 miss by more than twice as much.

On the map of the scene **Control points** under **Layers** shows them as triangles in the colors of the fit. Click one to see where it may be: an ellipse of twice the standard error each way in the plan, as Viewfinder draws it. If the errors are right it holds the point 86 times in 100. For a mark seen from one side only the map draws the line of sight.

The corners that tie the views of Glover and Koch to the ground are part of the network. The error of each is how far it misses when the other corners place it. The build writes the network to `survey/control-points.geojson`.

## Cameras

Click a photograph on the map of the scene for the same outline around its camera. `src/precision/cameras.mjs` works it out from the marks of the photograph, with the place, the turn and the lens of the camera all free. Each mark counts by how well the photograph fits, and by how far off its feature may be, from what the photographs taken elsewhere say of it. A feature that no other photograph shows has its place from the model, and is taken to be off by as much as the insurance maps misplace a building. Photographs from one spot count together.

A camera with fewer than four marks has no outline, nor has one whose marks leave more than a kilometre open. Where a photograph was also placed by something else, such as a known tower, the camera is known better than its outline says. For the 98 photographs whose stations have an error in Viewfinder as well, the outline is 0.8 of Viewfinder’s size in the middle, and half of them lie between 0.5 and 1.2.

## The fit of a building

Each building has an error for its place, its size and its height, by what its record names as evidence. Together they are the root of the sum of their squares. Where the records can tell, the numbers are measured in each build:

| | |
|---|---|
| the insurance maps | a middle distance of 1.9 m from 89 buildings that photographs place, and 1.0 m in size |
| the rule for heights | misses the ridges of 574 buildings with a height from photographs by 0.9 m in the middle |
| Glover’s and Koch’s views | the five nearest corners, 13 m and 12 m in the middle and far more in the suburbs |

The rest is in `data/precision.json`, with the reason for each number. A solved control point on a building takes the place of the number for its place, if the building stood when one of the photographs was taken.

Dates count as well. Between two dates that a record leaves open each day is as likely as another. After the last date that anybody checked, buildings go at the rate that the maps of 1888 and 1893 show outside the fire, about 7 in 100 each year. When the scene may show a house that was not there, the house itself is the error. This is why the map gets darker after 1893.

## The detail of a building

`src/precision/detail.mjs` and `parts.mjs` count what was made for one building:

- **A model of its own** counts by its separate parts. Parts of the same shape count once, to 5 cm, so a fence of two hundred pickets is one. Where several buildings share a model, each gets its share.
- **A stock house** counts by what its record says of it alone: the outline, the storeys, a wing, a porch, a chimney, the colours. What the record calls a guess does not count, and neither does what a rule draws.
- **A model whose looks nobody knows** counts as a stock house, however many parts it has.

A building has a look of its own when it has at least half the details that are usual for its size among the buildings with a model of their own.

Trees and fences of 1878 count one each if a photograph shows them, and wharves, ships, walks and signs by their parts. Later streets, pole lines, fences and yards count one each in every square that they run through. Planted trees and the measured heights of yards count one by one.

## The squares

A square is 100 m wide, so its number for detail is the count per hectare. A building in several squares gives each its part.

For the fit it has the mean of what stands and lies in it, by the ground that each thing covers, with the mean taken of the powers of ten. Open ground is as good as the heights that the scene has of it, from 4 m in the town of 1878 to hundreds of metres across the lakes. A square with one fine building in a wood is therefore not a fine square. The panel says what is known least in it.

## Photographs

The rating of a photograph says how closely the scene agrees with what it shows. Each building in it counts by the part of the picture that it fills, with its own error and that of the camera at its distance. Where the camera is inside a building of the model or shows none, the buildings that its marks lie on count instead. A photograph with neither has no rating.

It also says how many of the buildings in plain view have a look of their own.

The list of photographs to work from adds up what each could still tell of the buildings that fill enough of the picture: how much closer they could come, and how much more there would be to see on the stock houses.

## What it leaves out

- The control points take the cameras as they are. Where a camera is wrong as a whole, its control points may be off together without a sign of it.
- Detail says how much there is and not whether it is right. A part that somebody made without a source counts as well.
- Windows of the later town are painted on the walls and not made of parts, so they do not count. This makes brick blocks look plainer than they are.
- The line between stock and a look of its own is a choice, half of what is usual, and so are the 3 m.
- It says nothing of people or of what is inside.
- The evidence that a record names is believed.
