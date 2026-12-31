# The sun of a photograph from its shadows

`seattle/tools/sundial.py` finds when a photograph was taken from the shades in it. One paints on the scan what a thing shades and what lies in the sun beside it, and the tool names the hours and days on which the sun does that. It is a tool for research and changes no file of `data/`. Build first, with `npm run build` or `npm run build -- quick`. If the records of `data/later/` have changed since the last build, run `python3 -m seattle.town` before that.

```bash
python3 -m seattle.tools.sundial JD
```

reads `data/sundials/JD.json` and writes `build/sundials/JD.png`. With a date and an hour behind the letter, as in `JD 1892.59 15.65`, it says how well that sun agrees and draws it as `JD-given.png`. `check` goes through all files of strokes and names the photographs for which `data/chronology/cameras.json` says something else. Each photograph takes up to a minute.

## The strokes

Pixels are those of the full scan. `python3 -m seattle.tools.photo_desk scan` shows a piece of it with a grid of them.

| Key | What it holds |
|---|---|
| `shade`, `sun` | strokes in the shade of the gnomon and in the sun, both needed. One point is a spot, two are a line, more are the inside of a ring |
| `gnomon` | ids of the buildings that throw the shades. Without it all buildings do, and with `[]` only the posts |
| `posts` | things that the model lacks, as `{"foot": [u, v], "top": [u, v], "wide": 0.12}`, upright |
| `rails` | beams from the top of one post to another, `{"from": 0, "to": 1, "wide": 0.12}` |
| `level` | the ground: absent for that of the scene, a height, a plane `{"at": [x, y, z], "rise": [dx, dy]}`, or `{"posts": 1.05}` where posts of one height tell how it slopes |
| `error` | how far off things may be: `pixels` (1) for the strokes, `metres` (0.1) for the model, `tilt` (0.02) for the ground across a row of posts |
| `piece` | the part of the scan in the picture, `[left, top, right, bottom]` |
| `year` | the date whose buildings stand, if not the best one of the photograph |
| `note` | what one should know about the strokes |

A stroke is a list of points, or `{"at": [...]}` with `"on": "ground"` or the id of a building if something stands before it in the model, or with `"plane": [u, v]` for the plane of the face at another pixel, where the model has a wall that ends too soon.

Paint both sides of an edge of a shade, close to it but not on it. An edge that runs across the way of the sun tells the hour, and one along it the height. Strokes far from any edge say little.

## The answer

From each spot the gnomon covers a part of the sky. The sun stood in it for a spot in the shade, and outside of it for a spot in the sun. The tool lays out the strokes and the gnomon 48 times with small errors and counts where the sun can be. `hour` and `days` hold two thirds of these tries, `at most` and `most` nine tenths. Hours are by the sun, with noon when it stands highest. The sun has every height twice a year, so there are two spans of days. Leaves, snow, buildings and the bounds in `taken` have to tell which.

`OR AS WELL` names another sun that explains the strokes as well, or nearly. Then an edge is missing that tells the two apart, and a shadow that was not painted may do it.

Look at the picture before believing the numbers: strokes, the shades of the model on the scan, these shades alone, and the sky with the hours across and the seasons up. The lines below the answer say how much of each stroke agrees and what comes out without it. If one stroke alone moves the answer far, look at it again.

## What it can and cannot tell

`node test/check-sundial.mjs` shades a house and a post under five suns and finds each within 1.5 degrees of declination and nine minutes, as the shape is exact there. In a photograph the errors of the model are larger than those of the strokes. The strokes of BE, BU and JD were painted by somebody who knew the answer from [earlier work](research/belltown-1884.md), so they show that the tool can reach it, and are no proof that it would have found it alone.

| | Strokes say | `cameras.json` says | |
|---|---|---|---|
| BE | 1:38 to 2:28 pm, September 22 to November 6 | 1:48 pm, end of September | Agrees, near the edge. The shade of an eave 300 m away is only 20 pixels high |
| BU | 4:46 to 5:38 pm, May 7 to August 5 | 5:48 pm, early July | Ten minutes apart, and open. The walk is seen so flatly that a slope of one part in a hundred moves the hour by some seven minutes |
| EO | 11:50 am to 12:06 pm, November 23 to January 18 | noon, middle of December | Found by the sundial. The strokes were painted before it was run, and a reckoning by hand from the same camera and model agrees |
| JD | 2:18 to 4:06 pm, April 27 to August 15 | 3:39 pm, early August | Agrees. Which day it is depends on which edges of the porch one trusts, see the `note` in its file |

All other photographs were gone through in December 2026, see [the results](research/sundials/README.md): 14 answers are sound and 20 good for the hour. Of the photographs with a day on record that could be tested, one fits, one misses by a week and two fail, both where the model or its slope is wrong.

The hour is thus good to about half an hour, and to ten minutes where a building stands close, as in EO. The day is good to some weeks at best, and near midsummer and midwinter, when the height of the sun hardly changes, to two months.
