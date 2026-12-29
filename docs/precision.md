# How precise the scene is

The dialog about the walk has a map of how far off the scene may be, in metres, at every place and in 18 years from 1851 to 1903. Every photograph has a rating on the same meter, and so has every control point. The build works all of it out from the records and the marks in the photographs. Nobody scores anything by hand, so a better record makes a better map, and nothing else does.

```bash
npm run precision
```

lists where work would help the most, from the last build. With the letter of a photograph it lists the buildings that this photograph could still settle:

```bash
npm run precision -- DD
```

## Where it stands

- In 1878 half of the 1,014 buildings are right to 2.5 m. In 1893 it is 3.7 m for half of 13,106.
- The best buildings are right to about 50 cm. No building reaches 10 cm. The two finest bands of the legend are there to show what is missing.
- For most houses the largest error is the front. Their outlines come from the insurance maps, and their windows, doors and porches follow a rule.
- In Fremont, Ballard and Latona it is the place, as Koch’s view is hard to tie to the ground there.

## Control points

A control point is a feature that somebody marked in two photographs or more. `src/precision/network.mjs` solves each again from its lines of sight. The error is that of its worst direction, which is mostly the one toward the cameras. A line of sight is as good as the marks of its photograph fit on the whole, but never better than one pixel at 900 wide. Lines that pass each other farther than that make the error larger.

A mark in one photograph gives a direction and no place. It is not a control point, and the map shows it as a ring. Its place comes from the model, so it cannot tell whether the model is right. One more photograph that shows it would make it one.

Of 894 features 468 are solved, half of them to 90 cm or better. To see whether the errors can be believed, the test leaves out one photograph after another and predicts its mark from the others. In the middle the miss is 0.45 of what the errors allow, and 3 of 100 miss by more than twice as much.

The corners that tie the views of Glover and Koch to the ground are part of the network. The error of each is how far it misses when the other corners place it. The build writes the network to `survey/control-points.geojson`.

## Buildings

Each building has an error for its place, its size, its height and its front, by what its record names as evidence. Together they are the root of the sum of their squares. Where the records can tell, the numbers are measured in each build:

| | |
|---|---|
| the insurance maps | a middle distance of 1.9 m from 89 buildings that photographs place, and 1.0 m in size |
| the rule for heights | misses the ridges of 542 buildings with a height from photographs by 0.8 m in the middle |
| Glover’s and Koch’s views | the five nearest corners, 13 m and 12 m in the middle and far more in the suburbs |

The rest is in `data/precision.json`, with the reason for each number. A solved control point on a building takes the place of the number for its place.

Dates count as well. Between two dates that a record leaves open each day is as likely as another. After the last date that anybody checked, buildings go at the rate that the maps of 1888 and 1893 show outside the fire, about 7 in 100 each year. When the scene may show a house that was not there, the house itself is the error. This is why the map gets darker after 1893.

## The map

A square is 100 m wide. It has the mean of what stands and lies in it, by the ground that each thing covers, with the mean taken of the powers of ten. Open ground is as good as the heights that the scene has of it, from 4 m in the town of 1878 to hundreds of metres across the lakes. Trees and brush on it follow a rule, unless a photograph shows them.

A square with one fine building in a wood is therefore not a fine square. The panel says what is known least in it.

## Photographs

The rating of a photograph says how closely the scene agrees with what it shows. Each building in it counts by the part of the picture that it fills, with its own error and that of the camera at its distance. Where the camera is inside a building of the model or shows none, the buildings that its marks lie on count instead. A photograph with neither has no rating.

The list of photographs to work from adds up what each could still tell: the buildings that fill enough of the picture and are known worse than a building drawn after a photograph.

## What it leaves out

- The cameras are taken as they are. Where a camera is wrong as a whole, its control points may be off together without a sign of it.
- For a front drawn by rule the error is one storey, since the number of storeys is all that is known. That is a choice and not a measurement.
- It says nothing of colours, materials, people, or what is inside.
- The evidence that a record names is believed.
