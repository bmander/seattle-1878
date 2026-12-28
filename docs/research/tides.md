# The tide and the flats of the Duwamish

South of the town of 1878 the bay ended in mud. Twice a day the water left some seven square kilometres of it between King Street and West Seattle, cut by channels in which the river found its way out. The railroad crossed it on piles. After 1895 the flats were filled, and the harbor, the railroad yards and the stadiums stand on them today.

The scene has the tide of every hour from 1851 to 1903. It stands beside the weather at the upper left, in feet over the mean of the lower low waters, as the tables of this coast count. Point at it for the high and low waters of the day.

For a wide view of the mud, stand on the southern wharf at noon on 3 July 1878.

## The tide

The gauge at Seattle, station 9447130 of the National Ocean Service, has told how the bay answers the moon and the sun: 33 waves, each with its height and its delay (`data/tides.json`). The moon and the sun went their ways in 1878 as they do now, so the same waves give the tide of any hour then. This is how NOAA makes its own tables. `src/tide.js` does it with the angles of the moon and the sun and the slow swing over 18.6 years, after Schureman's *Manual of Harmonic Analysis and Prediction of Tides*.

What this is worth:

* NOAA's own service gives predictions for those years when asked. Every hour of half a year each in 1851, 1878, 1896 and 1903 was compared. The difference is 1 to 2 cm in the mean and 7 cm at worst, high and low water come at the same minute, and nothing is off on the whole.
* Most of that difference is the small wave M1. NOAA puts it about 20 degrees further on over the years than Schureman's formula in the form used here.
* Over nineteen years the mean of the higher high waters and that of the lower low waters come out within 2 cm of those that NOAA took from the gauge. `test/check-tide.mjs` tests this.
* It is not a table printed at the time. None is known to us for the town itself.
* Wind and air pressure move the water by some decimetres on a stormy day. That is lost.
* The harbor was filled and dredged since, and this may have changed the waves a little. The sea has also risen since, by about 20 cm in a century at this gauge. The heights here count from the mean waters and leave that out.

The clocks of the scene go by the sun over the town, and so do the hours of the tide.

**High tide of the town.** All wharves, beaches and photographs were fitted with the water at -54.65 m. This is taken to be the mean of the higher high waters, 3.46 m above the zero of the tables. The highest tides rise about half a metre above it, and the lowest fall almost five metres below. The photographs are always compared at this high tide, for each was fitted to it. While days or years run past, the water comes to rest at its mean.

## The flats

The first map of the Geological Survey, the [Seattle sheet](https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/WA/WA_Seattle_243633_1894_62500_geo.tif) at 1:62,500, was surveyed in 1894 and printed in 1895. It hatches what falls dry, leaves the channels white, and draws the river and the marsh behind the flats. The shores of Beacon Hill, Pigeon Point and Duwamish Head lie on it within about 50 m of those of the scene, so nothing had to be moved.

`seattle/tools/tideflats.py` traces it from two prints of the plate. The edge of the flats was drawn by hand, and the channels and the river come from the colours of the map (`data/tideflats.json`). The same tool takes the fill of later years out of the relief: Young's Cove below West Seattle, the port, and the low land where the marsh was.

`src/flats/bed.js` makes the ground from this, and `node src/flats/bake.mjs` writes it to `public/distance/flats.gz`. **The map gives no heights below high water, so all of these are estimates:**

* The outer edge of the flats lies at the lowest waters, and the mud rises from there to the foot of the marsh.
* The channels go down to about 5 m below high tide, and keep some water at low tide. The river is 6 m deep.
* The marsh stands 20 to 60 cm above high tide, and the land rises slowly up the valley.
* The beach below the town falls by 85 cm in ten metres, as the bank above it does.
* Between the southern wharf and King Street the map of 1894 has wharves and fill. There the edge of the mud follows the ships of the photographs, which needed water.

Mud, pools, sea lettuce, eelgrass, shells and marsh grass are painted by eye. The channels of a tide flat wander, and those of 1894 need not be those of 1878 or 1851. The scene has the same ones in all years. It also has no fill of the last years, which began in 1895.

## What moves with the water

* `src/tide.js` holds the height of the sea, and every shader that ended at the water asks it.
* `src/flats/mesh.js` draws the ground below high water, once with the landscape, and once without colour so that it hides the feet of the piles.
* Piles go down into the mud. Ships of 1878 and their rafts sink with the water and settle on the ground where it falls dry (`src/afloat.js`). The later ships do the same, and the floating docks at Marion Street go down with their boats while the gangway gets steeper.
* The logs of Yesler's mill pond go down too. As long as somebody works in the mill it has high water, or the chain could not reach them.

One cannot walk out on the mud, but [ride out on it](../telegraph.md#bicycle-mechanics). A click on a ship of 1878 at low tide still looks for her where she lies at high tide.
