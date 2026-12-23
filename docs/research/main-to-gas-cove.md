# Main Street to Gas Cove

[Main Street above the crossing](http://127.0.0.1:3000/?place=uppermain) · [South School](http://127.0.0.1:3000/?place=southschool) · [Shore sheds](http://127.0.0.1:3000/?place=coveyard)

From the church, walk south on Third to Main. Turn uphill across the brook and take the first road to the right for the gas works. Main also runs west to South Second. The dirt strips represent wear inside the 66-foot reserves. The timber crossing and the turn onto the wharf are estimates. The dashed lines on the map, under **66 ft rights-of-way**, show the estimated cartways.

[Sanborn sheet 13](https://www.loc.gov/resource/g4284sm.g4284sm_g093151888/?sp=15) labels the intersections along Main at Fourth, Fifth and Sixth with 20, 30 and 50 feet in 1888. At Fifth and Jackson the figure is 10 feet. We follow the general fall toward the water, leaving the creek open below the later street and more relief at the school. Street numbering changed. The church frontage called Third in Glover is Fourth on this sheet.

[Bagley, vol. I, p. 164](https://archive.org/details/historyofseattle01bagl/page/164/mode/1up) dates the South School to 1873. AS and AU locate point 50. S050 takes this as the west peak of a gable running along Main. The building projects east from that point. The footprint remains provisional.

[King Street, SPL 22751](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2382) and [Stetson and Post mill, SPL 22761](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2392) match existing views AS and AQ. AQ is a contextual reference only. The pale fences in AS guide the two downhill runs. The [district history, p. 160](https://www.seattleschools.org/wp-content/uploads/2024/04/Building-for-Learning-2022-Gatzert.pdf) gives 0.33 acre. `school_fences` in `cove.py` assumes a 120 ft square and a gate west of the steps. The lot shape, whitewash, height and presence of these fences in May 1878 remain estimates.

[AS, King Street](http://127.0.0.1:3000/?photo=AS&mark=uppermain&split=1) shows a pale gable and a second house with a wing (S451 and S452). The corrected camera of AS puts both farther east than before. Their distances are guesses, chosen where the hillside meets the houses and Main stays open. Farther down, the [two shore roofs](http://127.0.0.1:3000/?photo=AS&mark=coveyard&split=1) near the long fence suggest S453. All three borrow from an 1880 print. No completed house is assigned to Joe Surber, whose lot was only being cleared in April 1878. S454 comes from Glover alone. The [May 8 fire report](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18780508.1.3) does not pin the burned property to that drawing.

The profiles, model schedule and street links are in `cove.py`. After changing heights, run `python3 -m seattle.tools.beacon`, `python3 -m seattle.town`, `python3 -m seattle.tools.research_previews`, `npm run build` and `npm test`.
