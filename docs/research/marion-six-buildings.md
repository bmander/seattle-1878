# Six buildings on Marion

[Compare the rooflines in nine views](http://127.0.0.1:3000/Marion.html). In [AZ, before Front Street was filled](http://127.0.0.1:3000/?photo=AZ&mark=MXSL6UPWZEA6W), look for the Frye home and barn. The house shows two windows toward the water and a gable facing Marion. A long lean-to extends north of the barn. Both buildings reappear above the new street frontage in [Peterson’s June 1878 photograph](http://127.0.0.1:3000/?photo=F&mark=MXSL6UPWZEA6W). The earlier scan has a broad date range, so we cannot date their construction from it.

The fit keeps the Viewfinder cameras and four existing roof controls fixed. Measurements of the Frye home in F, AZ and G give a main block about 6.9 by 8.5 metres. Across nine marks in [the snow view BA](http://127.0.0.1:3000/?photo=BA&mark=MXSL6UPWZEA6W), withheld from that dimension fit, the root mean square error is about two pixels. Some of the same ridge points helped solve the cameras. Windows and roof edges are more informative checks than the ridges alone.

House 6 stands farther up Marion. The narrow gable south of the street belongs to a long house. Two other identifications remain tentative. [Compare the stepped frontage in BA and F](http://127.0.0.1:3000/Marion.html#case). Holding the facade plane fixed, its two top corners indicate a rise of about 1.7 metres. Four separate checks at the lower corners and window centres agree. A two-metre change in assumed depth shifts the result by about seven centimetres. This makes a lift plausible. It leaves the earlier street level unresolved.

For the small uphill gable the three sightlines span only about 15°. Keeping the rear wall out of Second Street puts the near peak 1.7 metres from its free intersection. One partly hidden roof directly behind the barn lacks a reliable match and is omitted.

Run `python3 -m seattle.fits.fit_marion` to reproduce the fits, individual sightline intersections and local register entries. Then run `python3 -m seattle.town`, `python3 -m seattle.tools.research_previews` and `npm run build`. The scene keeps the 1878 street and yard when comparing earlier photographs.
