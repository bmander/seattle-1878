# How light the houses were

The photographs have no colour, but they say how light a wall was. `data/tones.json` puts together what all photographs say of 265 houses, those that five or more of them show. It calls 54 of them pale with a probability of 80 % or more, and 41 of these were confirmed by looking. Nothing in the scene reads the file yet.

**It says pale or nothing.** A low tone does not say that a wall was dark. In 14 houses with a low tone, picked at random, at least five were pale ones behind trees or shops with an open front in the shade. The same tree stands before a house in every picture, so more photographs do not help.

**It is no colour.** Most plates of these years saw blue and little else, and none is likely to have seen red.

## How it works

1. `draw` puts the town through each solved camera, as the build does for [the list of photographs](development.md#which-photograph-shows-which-building). Every pixel then has its building and its distance.
2. `measure` finds the walls among them by their planes, leaves out two pixels at each edge, and takes the grey that a quarter of the wall is lighter than. Leaves, windows and shade are darker than a wall as a rule.
3. `write` ranks the greys within each photograph. The rank is the same whatever curve the plate, the print and the scan have. It then fits everything at once: for each photograph its light from every side, its haze and how far it can be trusted, and for each house one tone. The tone may drift, and most of it is forgotten after eight years, because houses were painted again.

Photographs from one tripod and time count as one. They share the sun, and the errors of the camera.

    python3 -m seattle.tools.tones draw       # needs the baked town, one minute
    python3 -m seattle.tools.tones measure
    python3 -m seattle.tools.tones write
    python3 -m seattle.tools.tones check      # all numbers below

`write` lists pale houses that nobody has looked at. Look at them in the photographs and enter them in `CONFIRMED` or `DOUBTFUL` in `seattle/tools/tones.py`.

## How far to trust it

The fit uses 119 photographs from 99 tripods, with 2,896 houses. It does not know the paints in the records.

| Test | Result |
|---|---|
| A grey left out, foretold from one other tripod | r 0.16 |
| The same from three or more | r 0.39 |
| Greys left out that lie within one error, and within two | 65 % and 92 %, where 68 % and 95 % are due |
| Tones from one half of the tripods against the other half | r 0.47, which makes 0.64 for both together |
| Paints that people read from photographs: the pale house has the lighter tone | in 75 % of pairs, and 73 % with one photograph alone |
| Houses called pale at 80 % or more that have such a paint | 23 of 24 are pale, against 69 % of all |

Three limits:

* The people who read the paints may have used the same photographs. That test shows that the right wall was measured, and not that the paint was white.
* Whoever confirmed the 41 knew what the fit had said. The other 13 are mostly signs over open shops, outlines of a few pixels, and walls that something hides.
* What looks like new paint after some years can also be dirt, a different kind of plate or a poor scan.

## What it says of the scene

Of the 41 confirmed houses 15 have a paint in their record, and it is white for all of them. UN0474, the double dwelling on Fourth, has neither a paint nor a model of its own, so a rule picks its colour. It should be a pale one. The other 25 have their own models, whose paints were not compared.

## Why not colour

Two plates that see different colours would tell more than light and dark. Three things stand against it here. Pairs of photographs from before and after 1880, when dry plates came in, agree as well as pairs from one side of it. Only 23 houses have three views each from before 1887 and from 1888 on. And no surface of known colour was found to calibrate by: brick seems lighter than wood in these pictures, perhaps because brick blocks and wooden houses stand in different places and have different windows.
