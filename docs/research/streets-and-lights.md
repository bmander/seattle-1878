# Streets, boardwalks and lights

Open `?place=boards` to walk east along the south side of Pike from Second, turn south on Third and stop at Union. The planks run 181.5 m. Start at `?place=backboards` for the other end. Select **66 ft rights-of-way** to see both property lines in green.

The 66 ft dimension supplied for this reconstruction runs from fence to fence, including the strips used for walking. Each boundary is offset 33 ft (10.0584 m) perpendicular to the street. `trace.py` retains the Sanborn picks under `points`. `streetscape.py` derives `axis` and paired `edges`, allowing small adjustments on Second, Third and Pike to reconcile the later map with photographed houses. Adjacent offsets meet at the bends. The older clearance values only seed terrain sampling and scenery. The 66 ft rule governs the right-of-way overlay and generated residential frontage. Photographed commercial buildings, wharf decks and older campus fences retain their own geometry. The map does not establish individual lot boundaries or whether a street had been opened in 1878.

`data/fences.json` holds the fences that photographs show in the gardens and yards. Each line names its photograph. Most follow a street or lot line near the foot in the picture, because the ground of the model is up to 3 m off there. `streetscape.py` draws them. Rows under `instead` leave out older fences that a photograph contradicts. Lines traced only in the plates of 1882 say so. The print draws no lot fences in the blocks that were read, so none is taken from it. `python3 -m seattle.builders.fences` lists lines that run into a house, a walk or a roadway. Four do so in their photographs. `meets` in the row says what they touch, and they are not listed.

Street wear is independent of those boundaries. `src/streetField.js` uses the estimated axes to place wheel ruts and a variable strip of earth, with more wear on lower Cherry and Front than on the hillside. The [road surfaces](#road-surfaces-from-the-photographs) come from the photographs. Off-centre plank paths generally measure 1.3–1.4 m across and follow the terrain about 11 cm above grade. The material treatment and the paths around individual porches are interpretations. Compare C, Q, X and AA for ground cover and boardwalk evidence. AA includes later features such as a streetcar and a lamp outside the Savery house that are excluded from the scene.

Only four street lamps remain. Viewfinder controls 101 and 102 locate the poles near Mill and Commercial. The additional two near downtown shops, the lantern shapes and the amount of light are inferred. The house windows and the Horton porch sconces are separate from street lighting.

## Road surfaces from the photographs

`road_textures.py` lays five photographs flat on the ground of the model with their calibrated cameras, evens out the light, leaves out people, shadows, captions and scratches, and pieces what remains into strips of 12.8 m that repeat. `public/roads.jpg` holds the strips and `src/roads.js` lays them along the streets.

| Strip | Photograph | Used on |
| --- | --- | --- |
| Beaten track in grass | V, Second above and below Pike, 1877–81 | Streets on the hill and north of the university |
| Front | A, south from Seneca, 1878–82 | Front along the shops |
| Cherry | Q, above Front, by 1888 | Cherry, and the busier ends of the hill streets |
| Commercial | N, north of Main, 1877–81 | Commercial, Mill and Washington |
| South Second | P, by 1877 | South Second and the Main Street cut, and the earth of the beaten track |

V looks down on Second from Denny Hill. The track there is 2.7 to 3.5 m wide in a right of way of 20 m. It keeps about 1.7 m east of the middle above Pike, and swings to 2 m west of it below. The scene follows that line from 84 m below Pine to 60 m below Pike, the stretch traced in V, and eases back to the middle of the street beyond. A barn hides it from 8 to 28 m below Pike, where the line is a guess. On other quiet streets the shape of the track is borrowed from Second and its small bends are invented.

Ruts and worn bands on Front and Commercial keep their measured place across the street. The rest is less certain. The low sight lines smear stones and grass along the view, so blades and clods smaller than about 10 cm are made up. The photographs have no colour, and the earth and grass are plausible shades. Run `python3 -m seattle.tools.road_textures plans` to write the flattened photographs to `build/`.
