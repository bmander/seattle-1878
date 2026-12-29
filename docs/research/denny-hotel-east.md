# The houses east of the Denny Hotel, about 1892

Notes on the smaller houses in three views by A. J. McDonald: CT, east from the Denny Hotel; BF, north
from First Hill to Lake Union; and BG, past the hotel to the lake. The larger buildings of these views
are on the pages of [the hollow below the hotel](denny-swale-1892.md), [Pike and Terry](pike-terry-1892.md)
and [the foot of the hill](denny-east-1892.md). This page has the houses between them that had only the
plan of the map before.

The plan is that of the Sanborn map of 1893. `seattle/fits/fit_denny_hotel_east.py` does the measuring.
What was read in the scans, in pixels, is in `data/later/denny-hotel-east/` as `ct.picks.json`,
`bf.picks.json` and `bg.picks.json`. The models are in `src/later/landmarks/denny-hotel-east-*.js`.

## The cameras

They are those of the pages above and were not changed. The scans of all three are 1500 wide.

| | corners in the fit | middle error | worst |
|---|---|---|---|
| CT | 44 | 0.8 px | 6.3 px |
| BF | 57 | 0.8 px | 8.3 px |

In BF the corners held back have a middle error of 2.8 px. In CT, with every house left at its place on
the map, the middle error is 2.0 px. A pixel of CT is 11 cm at Sixth,
17 cm at Seventh and 22 cm at Eighth. One of BF is 18 cm at Howell and 30 cm at Depot.

## How a house was measured

The marks are the ends of the eaves, the tips of the gables and, where it can be seen, the foot. A house
keeps its place and size on the map as far as the marks allow. 38 of the 61 moved
less than a metre, and four more than two: DE0180, DE0633, DE0476 and DE0190. The rays
through the edges of windows and doors were brought to the plane of their wall, which gives their width,
their height and the sill. Where the foot is hidden and the map gives no height, the floor is set half a
metre over the ground of the scene. That floor is a guess, and the eave and ridge above it are not.

A side without a reading has windows by the rule of the stock houses. The colours are light or dark as
the photograph has them, and which colour it was is a guess.

## Heights

In metres of the scene, where the printed 100 feet is -24.5. The error is that of the marks of the house
in pixels of the scan, after the fit.

### From CT

| record | house | floor | eave | ridge | middle error, px |
|---|---|---|---|---|---|
| DE0671 | Cascade Laundry barn | -26.5 | -20.9 | -19.0 | 1.1 |
| DE0666 | Dwelling | -26.2 | -20.8 | -19.8 | 1.5 |
| DE0667 | Stable | -27.2 | -22.4 | -21.3 | 0.8 |
| DE0668 | Tenement | -22.4 | -16.5 |  | 0.7 |
| DE0673 | Dwelling | -23.0 | -17.8 |  | 0.3 |
| DE0677 | Two dwellings, 616 and 618 Pine | -24.1 | -18.3 |  | 0.5 |
| DE0659 | Furnished rooms, 1523 Sixth | -20.8 | -18.4 | -15.4 | 1.0 |
| DE0685 | Dwelling | -19.4 | -12.0 |  | 2.2 |
| DE0699 | Tenements, 1516 Sixth | -20.7 | -15.3 | -14.1 | 0.8 |
| DE0575 | Dwelling, 1623 Eighth | -9.5 | -3.1 | -1.8 | 0.7 |
| DE0576 | Dwelling, 1612 Eighth | -4.7 | 1.9 | 4.2 | 0.5 |
| DE0579 | Two dwellings, 1613 and 1615 Ninth | -7.2 | -1.6 | 2.2 | 0.1 |
| DE0551 | Dwelling | -13.7 | -10.5 | -8.3 | 0.3 |
| DE0550 | Shed | -14.1 | -12.1 | -11.7 | 0.4 |
| DE0710 | Dwelling | -7.8 | -5.2 | -4.1 | 0.9 |
| DE0714 | Dwelling | -5.7 | 0.1 | 1.9 | 0.3 |
| DE0717 | Dwelling, 815 Pine | -5.0 | 1.0 | 4.2 | 0.5 |
| DE0725 | Dwelling | -6.2 | -2.6 | 0.3 | 0.5 |
| DE0730 | Dwelling | -6.4 | -1.5 | 0.4 | 0.3 |
| DE0826 | Dwelling | -6.4 | -0.7 | 1.4 | 0.3 |
| DE0836 | Dwelling, 1508 Eighth | -7.0 | -2.9 | 0.2 | 0.2 |
| DE0823 | Dwelling, 622 Pike | -16.4 | -10.8 | -8.7 | 0.4 |
| DE0804 | Dwelling | -16.3 | -13.7 | -11.6 | 0.4 |
| DE0766 | Dwelling, 1123 Pine | 16.8 | 23.1 | 25.3 | 0.4 |
| DE0716 | Dwelling | -8.1 | -1.0 | 0.9 | 0.3 |
| DE0737 | Free Methodist Church, 912 Pine | -10.8 | -1.5 | 1.1 | 0.2 |

### From BF

| record | house | floor | eave | ridge | middle error, px |
|---|---|---|---|---|---|
| DE0592 | Dwelling | -17.0 | -14.0 | -12.0 | 1.2 |
| DE0461 | Dwelling | -18.2 | -12.2 | -10.4 | 0.9 |
| DE0462 | Dwelling | -17.9 | -14.5 | -12.9 | 1.2 |
| DE0468 | Dwelling, 1011 Olive | -17.5 | -13.9 | -12.0 | 0.6 |
| DE0487 | Dwelling | -17.4 | -12.5 | -10.5 | 0.8 |
| DE0491 | Dwelling | -16.7 | -12.1 | -9.9 | 0.8 |
| DE0490 | Dwelling, 1108 Howell | -16.5 | -12.5 | -10.9 | 0.9 |
| DE0489 | Dwelling | -16.9 | -12.3 | -10.6 | 0.3 |
| DE0488 | Dwelling | -17.2 | -12.7 | -10.8 | 0.3 |
| DE0476 | Dwelling, 1809 Minor | -16.5 | -11.6 | -9.8 | 0.5 |
| DE0178 | Two dwellings, 1906 and 1908 Twelfth | -15.9 | -8.2 | -5.4 | 1.2 |
| DE0313 | Dwelling, 1900 Twelfth | -15.1 | -10.6 | -7.8 | 7.0 |
| DE0182 | Dwelling, 1212 Stewart | -15.7 | -12.6 | -8.5 | 1.5 |
| DE0180 | German Methodist Episcopal Church | -15.3 | -11.0 | -6.5 | 0.4 |
| DE0335 | Dwelling | -15.2 | -11.6 | -8.5 | 2.0 |
| DE0480 | Store, 1200 Howell | -16.5 | -7.7 |  | 0.9 |
| DE0475 | Dwelling | -15.6 | -9.9 | -7.2 | 2.6 |
| DE0348 | Dwelling | -16.1 | -8.6 | -5.3 | 1.1 |
| DE0190 | Two dwellings, corner of Howard and Depot | -15.7 | -7.0 | -3.2 | 1.1 |
| DE0342 | Two stores, 2108 and 2110 Depot | -14.1 | -5.5 |  | 0.2 |
| DE0346 | Stores, 14 and 15 Depot | -13.3 | -2.6 |  | 0.1 |
| DE0629 | Dwelling, 1624 Minor | -1.2 | 2.1 | 4.5 | 0.7 |
| DE0762 | Dwelling, 1611 Minor | 8.2 | 14.3 | 15.8 | 0.6 |
| DE0765 | Dwelling, 1617 Minor | 13.1 | 17.1 | 19.3 | 0.9 |
| DE0633 | Dwelling | 11.7 | 14.6 | 17.2 | 1.5 |
| DE0748 | Dwelling | -11.6 | -8.5 | -7.0 | 0.2 |
| DE0744 | Stable | -7.5 | -5.4 | -3.8 | 0.4 |
| DE0743 | Dwelling | -7.5 | -4.5 | -2.3 | 0.1 |
| DE0300 | Two dwellings, 1108 Stewart | -16.8 | -13.2 | -11.2 | 0.5 |
| UN0158 | Shed | 5.3 | 7.5 | 8.3 | 2.4 |
| UN0156 | Shed | 5.2 | 6.7 | 7.4 | 1.4 |
| UN0157 | Shed | 4.5 | 5.5 | 5.6 | 0.5 |
| DE0344 | Store and tenements, 2107 on the alley | -16.2 | -7.8 | -6.2 | 0.1 |

### From BG

| record | house | floor | eave | ridge | middle error, px |
|---|---|---|---|---|---|
| DE0365 | Dwelling | -13.3 | -9.6 | -7.9 | 2.7 |
| DE0369 | Dwelling | -15.1 | -11.9 | -10.3 | 4.5 |

## What is weak

- **DE0313** misses its marks by 7 px. Its roof and the map do not agree, and it was left near the map.
- **DE0178**: the main ridge is 19 px off across, though the heights fit.
- **DE0180**, the German church, stands 3.9 m west of its place on the map.
- **DE0671 and DE0666** go on below the lower edge of CT. Their floors are guesses.
- **DE0823, DE0737 and DE0716** are half hidden. Their upper windows are read and the rest is not.
- **DE0365 and DE0369** stand behind bushes in BG. The map gives them no porch and BG shows none.

## What cannot be told

DE0337, DE0449, DE0301, DE0306, DE0310, DE0453, DE0338, DE0318, DE0467, DE0581, DE0848, DE0850, DE0353 and
DE0622 are hidden in BF, or cannot be told from the houses beside them. DE0650 shows CT only its dark back
under a retaining wall, and DE0672 only a low dark roof. They keep the stock shape.
