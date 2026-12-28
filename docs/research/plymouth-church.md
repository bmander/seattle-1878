# First Plymouth Congregational Church

[Approach from Second](http://127.0.0.1:3000/?place=plymouth) · [Compare V with the wharf](http://127.0.0.1:3000/fit.html?site=S002&photo=V) · [Congregation history](https://plymouthchurchseattle.org/history)

The first church was dedicated in 1873. On the [1884 Sanborn plan, block 53](https://storage.googleapis.com/seatimemap/1884/20/167959/366207.png), the square marked TOWER projects from the southwest corner of a roughly 15 × 11 m hall on the east side of Second near Spring. The model holds the finial at Viewfinder 315. It uses the later map to estimate the shape in 1878, including a smaller northwest projection and shallow east extension. The east roof remains conjectural.

Run `python3 -m seattle.fits.fit_plymouth` to repeat the height fit relative to the observed tip in V and F. The ridge sits 8.56 m below the finial, the eaves 15.41 m below it. V and F together put the hall .5 m farther east and .65 m farther south than the plan does. They show a needle 1.6 m wide at its foot. Three dark openings in V guide the north window spacing. G shows the taper of the spire above the Elephant Store. AC and Z give more distant checks. The four shared tip observations come from F, V, AC and G. The tip in Z is a tentative local identification. The editor compares absolute scan pixels and its optional adjustment worsens the combined check error, so the scene retains the map proportions.

The west elevation uses later photographs of the same building as Olympic Hall. [Margaret Conn’s parade view (1899)](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1698) shows a single pointed louver under each visible tower gable. [Second and Spring (about 1902)](https://pauldorpat.com/2019/01/26/seattle-now-then-second-and-spring-1902/) shows a tall diamond-paned window beneath the west peak and a curved molding above. [Germania Hall (about 1903)](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1143) shows the north cornice, the narrower tower window and the head of a side sash. The model carries these forms back to 1878 and retains the spire seen in the [Peterson view](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2198). Run `python3 -m seattle.studies.plymouth_elevations` to repeat the local comparison. It fits a perspective for each of these three close views and estimates shared dimensions relative to the fixed 1878 roof. The belfry peaks sit about 0.52 m below the nave ridge. The main west light is about 1.82 m wide, with its head 14.77 m below the finial. The photographs constrain the upper parts much better than the sills.

| Olympic Hall detail | Previous median gap (px) | Revised median gap (px) |
| --- | ---: | ---: |
| Second and Spring | 13.3 | 5.2 |
| Conn parade | 6.7 | 3.4 |
| Germania Hall | 7.6 | 4.0 |

Each column refits its own local cameras. Distances are measured in the resized crops listed in the script. These are in-sample errors. The three close views have no surveyed camera positions and provide no observations to the shared solve or the five-view editor. The editor's additional glass and cornice handles remain available for future measurements.

The diagonal beside the tower in F suggests a stair. The south entrance, landing height, hillside cut, precise opening dimensions, colors and interior glow are inferred. `plymouth_church.py` generates the walls and all twelve walking surfaces from the same dimensions. Both Mill phases use the same church.
