# A trial fit for the chimney

[Open the AB trial](http://127.0.0.1:3000/fit.html?site=S437&photo=AB&trial=chimney) · [Download the fit](../../public/survey/S437-trial.json)

The trial opens in memory. **Inspect cap** zooms to the upper edge of a dark patch in the cupola photograph. **G** hides the guides. **Original** shows the starting height with dashes. In the Chimney tab, toggle the Plummer roof to see how closely the two buildings overlap in this projection. The violet rings show the two predicted house chimneys. Switch photos to see the sightline notes. Export trial edits to keep them. The ordinary draft is separate.

- The single tentative cap pick is (443.5, 387.5) on the 2200 × 1508 AB scan. Its date window ends in 1877, before the April 1878 advertisement. The patch could belong to a different building or be a blemish. The photograph cannot establish a tenant.
- With only stack shift free and a 1.5 m prior scale, the solve raises the tip by 1.25 m, from 11.71 to 12.96 m above the model floor. Error drops from 6.88 to 3.16 px. The fitted cap falls 3.12 px right and 0.46 px below the pick. Changing the assumed upper edge by ±2 px gives rises of 0.84–1.66 m. This checks sensitivity to the pick alone.
- A and E look through foreground shops. W includes a tree. AR and Z lack a clear cap and AU overlaps other rooflines. The study also screened 13 additional Viewfinder scans by projecting the original tip into their camera frames. Several are much later. None yielded a defensible second pick. The extra scans remain outside the fit.
- In the included Glover crop, approximate vertical spans run from y=415 to 502 at the stack and y=442 to 490 at the front wall. The illustration gives the chimney more prominence than either model. It informed the original reconstruction and supplies no independent metric constraint.

Run `node test/check-fit.mjs` after building to reproduce the fit and verify the changed vertices in both levels of detail.
