# Columbia Street from the Hinckley Block · CX

[Compare the photograph](http://127.0.0.1:3000/?photo=CX). Warner & Randolph took it up Columbia Street from Second Avenue. The print is [MOHAI imlsmohai/10113](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/10113).

## The camera

This camera has since been [measured again](after-the-fire.md) with forty corners. What follows is how it was first placed.

The camera had been fitted to six marks on the hill, all more than 200 m away, and stood 96 m too far back, over Front Street. `seattle/fits/fit_columbia.py` fits it to twenty corners of buildings on the Sanborn map of 1893 as well, most of them between Second and Fourth. It now stands at the Second Avenue front of the Hinckley Block, at the height of the cupola in which the map notes "photo printing". The corners agree to 0.6 m in most cases and to 1.4 m in the worst. The Central School lies about 3.5 m to the side of its place on the map.

`python3 -m seattle.fits.fit_columbia` writes the pose into `data/later/captions.json`, and `python3 -m seattle.tools.later_photographs captions` carries the captions into the photographs.

## The date

Late in 1890, most likely November or early December.

* The Fire Department Headquarters, opened on 1 November 1890, shows its belfry below the tanks of the Coppins Water Works.
* The Hinckley Block carries the camera. [PCAD](https://pcad.lib.washington.edu/building/4635) gives its construction as 1890 to 1891, with the design begun in 1889. The camera needs the walls up to the roof, not the building finished.
* The lot from 314 to 324 Columbia is empty behind a fence. Koch draws the first of its houses in December 1890.
* The trees are bare.

## What was measured

* **Rainier Hotel.** Its floor is 6 m higher than the ground of the scene had put it. The photograph shows the veranda at the head of a bare bank, so the hotel now has a terrace, `Y-rainier-hotel`. The two tops of the hotel in the survey of the photographs give the same height, and the new outline fits CW and DA, which were not used for it.
* **Central School.** Two tall storeys over a low basement and an attic in the roof. The model had a storey too many. The south tower is as broad as the north one. The outline fits CW and DA here too.
* **Boston Block.** A tin roof that falls from the edge on Columbia, six chimneys in a row, a skylight with a round ventilator, and a railing of wrought iron in place of a parapet.
* **Seattle Press, Columbia House, Eureka House, Shorey Block, Atkins Block and the shop of O. Cruse & Son.** Each has a model in `src/later/landmarks/columbia-street.js`, with windows and lettering where the photograph has them.
* **Smaller houses.** The heights and roofs of about a dozen houses between Third and Sixth, among them the row at Sixth and Columbia, whose round corner does not rise over the eave.

## What is guessed

The colours, the walls that face away from the camera, the shop fronts behind the telegraph poles, how far the terrace reached to the east, and the last line on the board of O. Cruse & Son, which cannot be read and is left out.
