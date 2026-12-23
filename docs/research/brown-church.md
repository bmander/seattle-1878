# Brown Church at Second Avenue

[Walk to the church](http://127.0.0.1:3000/?stop=4) · [Compare the wharf and Denny Hill](http://127.0.0.1:3000/fit.html?site=S001&photo=F)

The church had a flat deck over steep slate sides by June 1878. BA and AZ show an earlier low gable, so the mansard was new. F and AR put the spire .9 m north of Viewfinder point 336. In [F](http://127.0.0.1:3000/?photo=F) the west and south belfry openings appear just above two small dormers. [AR](http://127.0.0.1:3000/?photo=AR) shows the corresponding pair on the north roof. The south pair also appears in AC. Trees cut across the belfry in AB. G and Z contribute only the tip. The earlier west peak in AV (251) belongs to the old gable.

Run `python3 -m seattle.fits.fit_brown` to repeat the fit to 13 corners in F and 7 in AR. Below the tip, the cornice of the belfry is 7.28 m down, the deck 11.16 m and the eave 14.94 m. The deck is 16.3 × 7 m. The residual is 1.2 px in each view. The check photos contribute nothing to the fit. In W and AB they are 11 and 15 px out.

The previous threshold lay about 4.4 m below the hillside. `brown_church.py` raises it 3.2 m, as high as the south windows in F allow, and cuts the ground before the front to leave 0.42 m below the landing. The cut falls from the middle of Second at 25 to 28 in 100. It was 42 in 100. The church stands with its front on the line of the street and its floor about 1.5 m below the roadway, so some cut is needed. No photograph shows it. The grade, foundation, entrance, trim, color and lower window pattern are estimates. The grid and three treads serve both the renderer and walking collisions. The tests check wall clearance and the sightline from landmark 4 in both Mill phases.
