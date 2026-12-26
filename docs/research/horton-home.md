# The home of Dexter Horton, about 1888

Notes on photograph BQ, "Third Avenue · Dexter Horton's home". The scan has 1800 x 1448 pixels. It
looks east by north from the middle of the crossing of Third and Seneca at the house, 30 m away,
and up the hill to the University. A pixel is 1.7 cm at the front of the house.

`seattle/fits/fit_horton.py` solves the camera and the house. `seattle/builders/horton.py` draws the
house, its walls and its fence, and `seattle/builders/campus.py` puts them into the mesh of the campus.

## The date

The library has "probably 1875", and the walk had a guess after 1893. The picture itself says more. At
the left stands 1220 Third, with poles, braces and boards over the windows. It is not in CP, of 1885 or
1886. The Sanborn map of April 1888 has it, with a "temporary shed" behind it. The trees are bare. So the
winter of 1887 to 1888 is the best guess, and the winter before is possible.

UW seattle/929 shows the same corner some years earlier. A picket fence and fruit trees stand where 1220
Third was built later, and the street trees are thinner. It is not in the walk, but it helped here.

## The camera

| | before | now |
|---|---|---|
| place | x -136.2, y -49.1 | x -123.7, y -41.3, each within 1.2 m |
| height | -16.2, raised by 2.6 m | -14.4, within 0.35 m, not raised |
| lens | 49.7 degrees | 56.0 degrees |
| tilt and roll | 6.2 up and 0 | 5.0 up and 1.5 to the left |
| marks | 5 | 65 readings, middle 0.8 px, worst 7.5 px |

The camera was 13 m too far back. The boards of the walls run to two points on the horizon, and their
slopes fix the tilt and the roll without any knowledge of the house. The two readings that are 7 px off
are columns of the University. The house and the camera of 929 are solved together with BQ, and the
west peak and the back chimney also have to agree with U, V, Y, CI and CP. A man on the porch in 929
comes out 1.75 m tall. That measurement was not in the fit.

## The house

| | metres of the scene |
|---|---|
| front on Third | x -95.5, from y -21.6 to -15.3 |
| block with the two gables | x -89.9 to -84.5, south wall y -23.7 |
| lower rear, one-storey kitchen | to x -79.7, to x -73.5 |
| floor of the veranda | -13.1 |
| eaves, rear eaves, kitchen eaves | -5.1, -6.0, -9.2 |
| peaks of the gables, rail of the deck | -3.8, -2.9 |

Places are good to about 0.6 m and heights to 0.2 m. Sizes are better than that, for an error moves the
whole house at once. It stands about one degree out of the grid. The Sanborn sheets have it 1.7 m
farther north, and the sheet of 1888 also 2.6 m farther west than that of 1893.

BQ and 929 show the west and the south side: the bracketed eaves, the open gables, the round hoods of the
windows, the arches of the veranda with their drops, the balconies on the veranda and on the bay, the
bored panels under the floor, the railed deck and the two chimneys. The older model had a wider front, a
floor 0.8 m too high and a rear that stood out to the south.

Not measured: the north side and the east side. No photograph shows the east. Y shows the north from afar, and
the model agrees with it in the gable, the pair of windows under it, the two windows of the rear and the rail
of the deck.
The colours are a guess. The walls are light and the trim is a little darker.

## The yard and the streets

- **The walls.** A low pale wall runs along Third with an iron fence on it. A higher one with a coping
  climbs Seneca, and a third stands behind the yard, about 2.7 m high. 929 has the wall on Third. The walls
  are in the model from the first year of the house, which is a guess.
- **The slope of Seneca.** The foot of the wall rises from -15.5 at Third to -10.9 at x -73. That is the straight
  line to the 172 feet printed at Fourth. The older ground was up to 2 m too low behind the yard.
- **Third.** The walk lies at -15.6 at the corner. The number of 1888 at the crossing can be read as 120 or
  130 feet, -18.4 or -15.4. BQ fits the 130. The map of 1893 prints 125 feet, or -16.9, so the street was
  probably cut down in between. The model does not follow that. It lays planks there from 1890, at the
  older height. That year is a guess.
- **The surface.** Both streets are bare earth, with plank walks. Seneca has a walk on one side only.
- **Trees.** Two stand on Third and four on Seneca. Of the firs before the University only the direction
  and the height of the tops are known.

V and U gave the older model a foot of -12.3 for the house. BQ has the floor of the veranda at -13.1 and the
lawn near -13.9, from much nearer.

The picket fence of the University crosses Seneca in the model. BQ shows it on the hill only. It is part of the
older campus and stays for now.

Not built: the hydrant at the corner, the wooden frame in front of the steps, and the raised piece of walk
at the top of Seneca. The walk shows every photograph in the leaves of May, so its trees are green where
those of BQ are bare.
