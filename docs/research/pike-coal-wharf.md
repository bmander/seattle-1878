# The coal wharf at Pike Street

`coal_wharf.py` builds S698, the wharf of the Seattle Coal and Transportation Company. [Peterson's view of about 1876](https://pauldorpat.com/peterson-pike-wharf-c76web/), which is our [B](http://127.0.0.1:3000/?photo=B&outline=S698), shows a low deck on piles, a trestle above it for the coal cars, a long bunker at the outer end and part of the incline. It is placed by B and [BB](http://127.0.0.1:3000/?photo=BB&outline=S698), as described below. The accounts of its end differ: [PCAD](https://pcad.lib.washington.edu/building/20069) has shipworm bring it down in 1877, and [Paul Dorpat](https://pauldorpat.com/2010/07/18/seattle-now-then-pike-pier/) has it abandoned in 1878. The print draws it whole, so it stands in the model. The print also ends the wharf in an arm to the north. No photograph shows the arm: the bunker would hide it in B, and BB cuts it off. Its 36 m are an estimate.

The print leads the track across Front just north of the large false front, S803, and draws its rails on down Pike. The model does the same. The rails on Pike belong to the walk of 1878 only, since the line was given up soon after. Both the track and the deck below it can be walked.

No second photograph of the bunker standing turned up. The [Curtis copy at UW](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/132) and Dorpat's [detail of the incline](https://pauldorpat.com/pike-hillclimb-ca1877-web-3/) are both B again. [BB](http://127.0.0.1:3000/?photo=BB&outline=S698) shows the bare piles about 1881, from the King Street wharf that replaced this one. `python3 -m seattle.fits.fit_pike` writes its camera from `fit_belltown.py`. The scan is [Dorpat's sharper detail](https://pauldorpat.com/pikepier-ruins-c1881-web-2/) of [the whole picture](https://digitalcollections.lib.washington.edu/digital/collection/hester/id/121), turned about the camera to bring the axis of the lens to its middle. Its 30 roof marks also guided the camera, so their errors are no independent test. Nor is the date more than "about 1881": the viewer files it under 1880 to 1882.

`python3 -m seattle.fits.fit_pike wharf` fits one straight wharf to both pictures: 15 bents of the trestle, its track and its deck in B, and the heads of the piles in BB. It assumes even bays, a level deck and a straight line in plan from Front to the foot of the incline.

| | Fit | Spread |
| --- | --- | --- |
| Foot of the incline | (-439.0, 281.6) | 3 m along the wharf, 10 m across |
| Outer end of the bunker | (-611.5, 290.6), 173 m out | |
| Bunker | 45 m long | |
| Bearing toward the bay | 240°, west-southwest | 3° |
| Bay of the trestle | 6.73 m | 0.15 m |
| Track, low deck | -41.20, -48.45 | 0.2 m |

The place across the line is the weak part. B alone hardly fixes it. It rests on BB, where the piles end left of the pale house S809, and on taking that end for the last pile of the deck in B. The model used to follow the print, with a wharf 268 m long, farther north and turned 15° more to the west. Now the print gives only the crossing of Front and the arm.

B shows the incline from its right edge down into the trees, at a slope of 0.45. At that edge it is as high as Front, so the model runs a level trestle from Front to there. [AY](http://127.0.0.1:3000/?photo=AY) of 1878 disagrees: in [the largest print of it](https://pauldorpat.com/2009/10/13/another-edge-clipping-1878/) a short sloping piece on bents stands about 20 m nearer to Front. It may be a different structure, or a later one. This is open.

The sand under the wharf comes from the same two pictures. In both, the piles can be followed to where they enter it, and the line of the wharf turns those points into heights. B and BB agree within 1 m except at the last pile, where logs lie on the sand in B:

| Metres from the foot of the incline | 31 | 39 | 44 | 52 | 61 | 67 |
| --- | --- | --- | --- | --- | --- | --- |
| Sand above the tide in B | 2.4 | 1.4 | 1.1 | 0.9 | 0.0 | -0.6 |
| Sand above the tide in BB | 0.8 | 0.6 | 0.3 | 0.0 | -0.1 | -0.3 |

The profile between them is `pike` under `north_shore` in `data/grades.json`. It only raises the ground, by up to 3 m, and moves the tide line about 45 m out from the high-water line of the maps. The water's edge in both pictures lies about as far out all the way to Union, so the beach fades out over 70 to 80 m on either side instead of ending at the wharf. AY shows water at the foot of the bank there, where the tide was probably higher. `farfield.py` and `union_shore.py` both read the profile. After a change run `python3 -m seattle.tools.farfield shore`, then `python3 -m seattle.town`.
