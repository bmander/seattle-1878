# The B. F. Day School in Fremont, 1892 to 1903

[FH, 1902](http://127.0.0.1:3000/?photo=FH) · [FI, 1902](http://127.0.0.1:3000/?photo=FI) · [FJ, about 1902](http://127.0.0.1:3000/?photo=FJ) · [FK, 1900](http://127.0.0.1:3000/?photo=FK) · [FL, about 1903](http://127.0.0.1:3000/?photo=FL)

The school stands on Linden Avenue between North 39th and North 40th Street, on land that was the farm of B. F. Day. It opened in 1892 with eight rooms and was doubled in 1901. It is still a school. Two plates that Asahel Curtis took from Queen Anne Hill in 1902 show it on the sky line above Fremont, and a third shows its front from near. A page of a book of 1900 shows the building before the addition, and a view up Fremont Avenue has the school on the sky line. All five are fitted now. The school has a model of its own in both states.

## The photographs

| | Title there | Date | Used for |
|---|---|---|---|
| FH | [Fremont district from Queen Anne Hill](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1400), A. Curtis 00673 | 1902 | the wide view, the forest, the houses |
| FI | [Fremont district and north end of Lake Union](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1401), A. Curtis 00676 | 1902 | the plate to the right of it |
| FJ | [B. F. Day school](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1524), A. Curtis 04314 | about 1902 | the front on Linden Avenue, the yard |
| FK | [The school in 1900](https://commons.wikimedia.org/wiki/File:Seattle_-_B.F._Day_School_-_1900.jpg), "Seattle and the Orient", page 111 | 1900 or a little before | the south front, the fence, the hedge |
| FL | [Looking north on Fremont Avenue](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/7361), MOHAI | about 1903 | the hill from the low bridge |

FK comes from a book that The Times Printing Company published in 1900, edited by Alfred D. Bowen, which does not name the photographer. It is the only picture found of the school before the addition. Commons says that pictures in this book were cleaned up, and that the chimneys and backgrounds of some were altered. The chimneys come out 0.9 m higher than in FJ. That may be such a change, or our plan.

Two more pictures were used that are not in the walk:

- [Fremont from Queen Anne Hill, about 1907](https://pauldorpat.com/2014/06/07/seattle-now-then-the-lake-union-dam-washout/), by Oakes. It shows the south side and the engine house beside it.
- [A panorama of Fremont, about 1908](https://digitalcollections.lib.washington.edu/digital/collection/panoram/id/59). It shows the west side.

`seattle/fits/fit_b_f_day_more.py` has solved cameras for both, two prints of the panorama among them. They are left out of the walk because it ends in the middle of 1903, and a photograph has to open at a date on which it was taken. In all of them the school stands where the model has it.

Two views carry early dates that the pictures do not bear out. FL is catalogued as about 1892. The Baptist church with its tower stands in it, which was dedicated in March 1901, and [Paul Dorpat has the same photograph](https://pauldorpat.com/2014/06/07/seattle-now-then-the-lake-union-dam-washout/) with the lettering "Fremont, 1903". [A panorama to the north](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/10117) is catalogued as about 1894. It has the same broken line of firs on the ridge as FH, and Fremont Avenue is graded, so it is probably of 1901 or later. No camera fits it: the school, the burner, the streets and the shore disagree by 10 to 30 pixels in 1000. It looks like the print of a camera with a turning lens.

No wide view of the 1890s that shows the school was found. DH and DI were taken before it was built, and DJ of 1893 ends to the west of it.

## Which half is the older one

PCAD says that the addition was a south wing. The history of the school district says north. The pictures settle it for the north. The front with the porch in FK has a group of three windows at each end on both floors and three windows in the middle. Oakes shows the same front in about 1907, and it looks south. In FK the ground falls to the left of that front, as the hill falls from Linden Avenue to Fremont Avenue.

So the building of 1892 is the south half. Its architect was John Parkinson. James Stephen repeated it on the north side in 1901 and joined the two by a lower part with an arched door on Linden Avenue.

The school district gives May 1892 for the opening, PCAD September. The scene opens it in May. In which month of 1901 the second half was ready is a guess.

## The fit

`python3 -m seattle.fits.fit_b_f_day` solves the cameras. The plan is that of Baist's atlas of 1908. FJ is solved on it, to about one pixel at 30 marks, and gives the heights:

| Above the course of stone over the basement | |
|---|---|
| Windows of the lower floor | 1.1 to 4.3 m |
| Windows of the upper floor | 6.1 to 9.1 m |
| Eave of the two halves | 11.5 m |
| Eave over the entry | 10.6 m |
| Ridge | 16.2 m |
| Chimneys | 19.8 m |

Curtis stood across the street on rising ground. The picket fence at the right edge of FJ shows it. Its near end is at the east edge of Linden Avenue and stands about 4.2 m above the foot of the school, and it climbs one metre in six from there. On the flat ground that the scene had, the pickets would be 2.7 m high. On the slope they are 1.9 m high, as the clods of earth and a stake before the camera also need it, and the camera is some two metres above the grass. The ground east of the avenue was raised to that. How it goes on behind the camera is a guess. It was not checked against a survey of today.

`python3 -m seattle.fits.fit_b_f_day_more` solves FK and FL, to about seven pixels at a width of 900. FK stands south-east of the school. The peak of its porch is 19 pixels higher than in the model. FL stands on the low bridge.

FH and FI are solved together, with one eye and one lens. The marks are the eaves of the school, the engine house, two churches with their spires, the Shorey House, the railway trestle in the lake and the shore. The school fits to about a pixel. The spires at Edgewater fit sideways and come out some seven pixels high, for the ground there is known on a coarse grid only. The eye is on the north slope of Queen Anne Hill, good to about 50 m. The marks do not say how high it was above the ground. The stumps before it come out as thick as in life when it stands some seven metres above the ground of the scene, which is too coarse there to show a brow.

## The yard

FK and FJ show a bare lot without a tree of the old forest. A fence of two white rails on square posts runs along Linden Avenue and the south side.

- In 1900 a clipped hedge runs from the steps to the south-east corner and along the east wall, up to the sills of the lower windows. Rough grass covers the lot, one thin bare tree stands before the south front, and dark brush closes the view to the west.
- The ground falls to the south. The corner of the fence stands some 28 m east and 48 m south of the middle of the later school, good to three metres. In FJ the fence on Linden Avenue is 26 m east. Either it was moved or that is the error of FK. The posts are 1.5 m high and stand 3.7 m apart, and the ground at the corner is about three metres lower than before the entry. FK has rough grass before the corner and no made street, so the gravel on Linden Avenue begins in 1901. FK also has the foot of the south wall lower than FJ. Perhaps the yard was filled with gravel when the school was doubled. The land of the scene is up to half a metre higher there than FK asks for, and the yard lies on it.
- In about 1902 the hedge is gone and the yard is gravel and thin grass. Four young street trees stand just inside the fence on Linden Avenue, without leaves. The tallest, by the entry, is some nine metres high.
- The rails lie on the outer faces of the posts, one at the top and one at half height. In FK the post at the south-east corner is thicker and has a pointed cap.
- In FK the brick cheeks of the steps come down in a curve under a pale coping.
- In FJ gravel covers the whole street, with darker wheel tracks. Earth and stones lie on the slope before the camera. Downpipes run down the walls of the front, and five dark posts of uneven height stand in the gap of the fence.
- In FH a dark slope of grass and brush falls away to the west and south of the school, with pale footpaths. One comes up to the south-west corner. Another runs down the slope farther south.
- In the panorama of about 1908 low scrub and what looks like bracken cover the bank on the west side.
- A flagpole of about 28 m stands by the fence, and a white pole with four cross arms in front of the entry.

The scene has the yard in two states, before and after the addition. `python3 -m seattle.fits.fit_b_f_day_yard` writes both to `data/later/ground/yards-day-school.json`.

| | 1892 to 1901 | from 1901 |
|---|---|---|
| Lot | rough grass, worn bare at the steps | gravel, with grass left at the walls and at the back |
| At the walls | shrubs from 1893, a clipped hedge from 1896 | grass and weeds |
| Trees | one thin tree before the front | four street trees |
| West bank | ferns, brambles, fireweed and stumps, from 1896 brush | brush, bracken and long grass, with the footpath |
| Across the street | grass | grass, earth, stones, the picket fence |

The stones of FJ and the street trees stand where the picture has them. Single tufts, ferns and weeds are strewn by a rule, so many to a hundred square metres, and none of them is real. What grows there is a guess too, for the plates show only its height and tone: sword fern, bracken, blackberry, salal, dock, fireweed and daisies are common on such ground here. The years of the shrubs and of the hedge before 1900 are guesses.

## The slopes round it in 1902

**Behind the school** a closed row of tall firs stands on the sky line in FH, at the south edge of Woodland Park. It ends a little to the right of the school. To the left the crest of Phinney Ridge has houses and single small firs, with low brush on the slope below them. The hillside from the school down to the stores has houses, brush and grass, and no wood. To the right the land is open up to the sky line, with a few lone firs.

**Across the water** the north slope of Queen Anne Hill was freshly logged. Stumps, slash and long trunks cover the ground before the camera. A few dead trunks and thin firs were left, the tallest about 19 and 25 m high. Young broad-leaved trees, probably alder and maple, grow in a belt along the lower edge.

**To the east** FI shows open ground with houses from the railway trestle up through Edgewater and Wallingford. Closed forest begins again on the far ridge.

The scene follows this by 1902. `seattle/fits/fit_fremont_slopes.py` sets 25 stumps, 9 dead trunks, 11 firs and 25 firs on the sky line where the plates show them. The small stumps, the thickets, the brush and the trees within the row behind the school are strewn over the ground where the plates have them, and no single one is real. The scene has nothing for logs and slash on the ground.

When the woods went is a guess. Koch still draws forest on the slope of Queen Anne Hill in December 1890, and the plates prove only that it was gone by 1902. The scene fells it in the middle of 1900, since the cut wood looks fresh. The clearings behind Fremont are set to 1897 and 1898.

## The buildings round it

FH shows the hill below the school full of houses. 40 houses and stores were added from it, FR0005 to FR0044, by `python3 -m seattle.fits.fit_fremont_1902 write`. Most have their place and size from the atlas of 1908, and only where FH shows a building. They lie two pixels from their place in FH on average. Their years, storeys, roofs and colours are guesses. Seven houses that only Koch gives were taken to be the same as houses of the atlas, and six more end before 1902. Many more houses are in the picture than in the scene.

- **Fire Station No. 9** stands on the next block to the south. It is of [1901](https://pauldorpat.com/2012/02/04/seattle-now-then-fire-station-no-9/) and has a model of its own.
- **The Baptist church** has a tower and stands lower on the hill. It was [dedicated on 24 March 1901](https://pcad.lib.washington.edu/building/5283), and [a later picture](https://pauldorpat.com/2009/05/10/seattle-now-then-the-musical-baptists-of-fremont/) gives its look.
- **The Congregational church** at Edgewater and **the Methodist Episcopal church** have the two spires at the right in FH. [The congregation](https://pcad.lib.washington.edu/building/18847) of the first was formed in 1889. No source for the year of either building was found. The church that Koch draws in Fremont is taken to be the first.

## Open

- A house shows at the right edge of FJ. Its foot is hidden, so it is not in the scene.
- The north side is in none of the pictures. It has the windows of the south side.
- The doors on the west side are taken to be as those on the east. The panorama of 1908 shows only a deep shadow there.
- What the school looked like inside is not known. The halls behind the arches are made up.
- How far the picket fence of FJ ran on to the east.
- The panorama of about 1908 has a long low shed at the south-west corner. FH does not show it, so it is not in the scene.
- Where the fence ran on the west and the north side.
- In FL a round tower of brick with a pointed roof stands by the mill, probably its burner, with piles of slabs beside it. The scene has a tank on posts there.
- The ground of the yard on the west side. Fremont Avenue was cut down later, and [a picture of 1909](https://digitalcollections.lib.washington.edu/digital/collection/lee/id/60) shows the new bank.
