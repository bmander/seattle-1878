# The slope from Mill to Spring in Watkins 5211

[Watkins 5211](https://pauldorpat.com/2015/02/21/seattle-now-then-the-stetson-and-post-block/watkins-central-waterfront-fm-king-st-coal-wharf-1882-web/) of 1882 shows First Hill in one frame. `python3 -m seattle.fits.fit_slope` solves its camera again with nine survey points on the hill. The camera of `fit_south.py` missed them by 1.1 px across and 2.1 px down. The new one meets points left out of the fit to 1.2 px across and 1.3 px down. With the points shuffled the error is 124 px at best. One pixel is 0.4 to 0.7 m there.

The photograph fixes the direction of a house to about a metre and its distance to 10 to 20 m. T stands almost in the same line and helps little with the distance. S and AL bring it to about 2 m where they show the same house. Elsewhere the distance comes from the lot or the print, and the record says so.

* The white gable of S1013 is in 5211, S, T and F. The rays from the first three pass within 0.3 m of one place, 4 m from where the model had it.
* S1317 goes back to the print. The white gable once taken for it is S1390 on Seventh, and V has trees at its place. S1322 stands where the sight lines of T and Watkins 5211 meet, on a high basement, with its roof along the slope. S1316 goes back to the print, because the roof once taken for it stands farther up the hill. S1311 is lower than Glover draws it. S1344 has two full storeys.
* S has windows sharp enough to measure on 17 houses between Front and Sixth, and F on seven more. `openings` in the records holds them, by sight line on the wall, and `blank` leaves out the windows that a plain wall does not have. S1297 is kept low, because the porch of S1354 is clear above it in S. The long white wall between the trees in S and F is S1287.
* V shows S880 as a white gabled house on Spring and a low grey roof at S882. W, and Z of 1882, show water clear above the roofs on South Third Street. So S1598, S1615, S1621 and S1622 are lower than Glover draws them. They may have been newer than W, and the records say so.
* Watkins 5213 shows S1328, S1336 and S1337.
* The narrow white gable of S1024 is in S, 5211, T and AL. The four rays meet within a metre on its lot of 1884. It had been taken for a later gable on S496, which stands in front of it.
* Five houses of the print are left out: S1357, S1358 and S1385 to S1387. S, of the summer of 1878, shows their ground with no house on it, and F of June 1878 shows the same for the first two. `data/glover/hill.json` gives the reason for each. S1368, S1382, S1383 and S1408 stay, although photographs of 1880 to 1882 show bare ground or skyline there. In the views of 1878 the brow or trees hide their ground, so nothing of that year overrules the print. They may have gone by 1880.
* S shows S1776, S1880 and S1881, which Glover does not draw, so they stood in 1878.
* Most other small houses of the slope are behind trees, behind the brow or lost among other roofs. Their records say so.

As a control the outline of each moved house was compared with the edges in 5211 and T, and then put down at 150 other places within 60 m. The eight moved houses beat 94 % of these places at the middle, and 28 houses known from other photographs 85 %. A match by direction alone proves nothing: S1295, S1313 and S1321 have a light shape in the right direction and no better score than chance, and their records call them possible.

T and 5211 also show a roof near (33, -566), between Fourth and Fifth above James. The print has only trees there. V, of 1877 to 1879, has S878 in the way, S and R do not reach it, and the map of 1884 has no building. So it is left out as probably later.

The next frame north, on the same site, was taken from the same standpoint. Details left out of its fit are met to 1.7 px across and 1.8 px down. Smoke and blur hide the small houses in it, and nothing in the model rests on it.

Watkins also shows buildings later than the print, which are not in the model: the courthouse of 1882, the Stetson and Post terrace, the hospital with its tower, the cupola house near Madison and Sixth, a large house on the skyline near Marion, and several white blocks east of Fifth.
