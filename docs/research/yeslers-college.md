# Yesler's College and the corner of Second and Seneca

[Second Avenue from Denny Hill, CO](http://127.0.0.1:3000/?photo=CO) · [The panorama, CP](http://127.0.0.1:3000/?photo=CP) · [Second Avenue from above, Z](http://127.0.0.1:3000/?photo=Z)

The map of August 1884 has a building of two storeys on Second north of Seneca and calls it Yesler's College. Paul Dorpat tells [what it was](https://pauldorpat.com/2012/07/01/seattle-now-then-buzbys-waterfront-mill/). In 1880 the Sisters of the Holy Names bought the house of the druggist John Suffern on the corner for their first school. In the same year they built a larger school next to it, with two classrooms and a dormitory above. It opened in January 1881 and moved to Seventh and Jackson in 1884. The [Pacific Coast Architecture Database](https://pcad.lib.washington.edu/building/8103/) gives the same years. I found no source that says what Yesler had to do with it. By 1888 it was a boarding house, and in 1893 a dwelling, 1209 Second.

| Record | Building | Middle, x and y | Size, m | Eave and ridge above the floor, m |
|---|---|---|---|---|
| PK0837 | The school, 1880 | −237.1, −1.3 | 10.8 × 15.3, gallery 2.7 | 8.5, 10.4, belfry 15.5 |
| CO0016 | The Pavilion, 1884 or 1885 | −242.7, −94.5 | 18.4 × 36.8 | 5.0, 10.2 |
| S262 | The Suffern house, before 1878 | −233.9, −24.1 | 7.8 × 9.3 | 6.4, 8.4 |

## The fit

`python3 -m seattle.fits.fit_yesler_college` solves the school from seven photographs, CO, CU, CP, CI, CK, Z and CF, and the Pavilion from four of them. The errors are 0.2 to 1.4 pixels RMS in six views and 3.5 in CF, where the school is small and far away. For the Pavilion they are 0.7 to 1.9. The depth of the gallery is uncertain. The photographs want 3.2 m, the maps 2.3, and the model has 2.7.

A [photograph of July 1889](https://pauldorpat.com/2021/07/15/seattle-now-then-second-avenue-post-fire-1889/) looks up at the belfry from the next block. It gives the base with its small square openings, the louvres under pointed heads, the bell-curved cap with the cresting, the paired brackets and the chimneys. The trim is dark there and pale in CO, so it was painted in between. The model has one grey for both. The front behind the gallery and the back are guesses.

The same post has a second print, from farther south. It shows the street front of the Pavilion with two cornices, a gable and finials. The large tent of the Lake Union Furniture Company in the foreground stood in the scene north of Seneca, on the ground of the school. The print has it south of the Pavilion. Where the front of the Pavilion begins and ends gives the distances, and they put the tent on the south corner of Spring, a lot that is empty on the map of 1888. Durant's book tent stood 12 m farther south.

## The corner before 1880

Dorpat also has a photograph of the Suffern house from the crossing, with no school behind it. The upright lines of the house give the standpoint. A line of white pickets then runs along Second, and its corner falls within about ten centimetres of the corner of the lot. Two maples with whitewashed trunks stand at the edge of the walk, 15 m apart. CO has a large bare tree at the end of the walk in the winter of 1885 to 1886, within half a metre of the line to the southern one. It is probably the same tree. The northern one and the pickets are gone there. The porch has four posts over the whole width, as on the maps. The door is at its north end and not in the middle, where the model had it. The town of 1878 has all this now. How far the fruit trees stand from the street is a guess.

## Houses that never were

Two cottages stood in the roadway of Second, one at University in 1884 (PK0711) and one at Seneca in 1888 (PK0856). Both came from tracing the maps by colour. At those places there is only bare paper beside the edge of a sheet. The records stay with the reason, and the scene leaves them out.
