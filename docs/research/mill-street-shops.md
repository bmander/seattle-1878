# Pioneer Place | The shops on the north side of Mill Street

A row of one-storey shops ran west from Front Street to Yesler’s mill. Six photographs of about 1871 to 1880 show it, and the scene follows them through the years. In about 1874 [D](http://127.0.0.1:3000/?photo=D) looks along the whole row: the Seattle Bakery and Grocery with canvas blinds, the Pioneer Drug Store of Matthew A. Kelly under a great mortar, a stove shop with a stove on a shelf above its door, the City Market under a pair of antlers, and plainer fronts beyond. By about 1878 the City Market had lost its lettering and Waddell & Miles had their name on the stove shop.

## What the photographs show

| Site | Seen in | Assumptions |
|---|---|---|
| [S091](http://127.0.0.1:3000/register.html?site=S091) Bakery | D, and its west corner in AM, AI, AD and M | The front turns about 22° (± 3°) toward the line of Front Street. No picture shows its east end, so the width of 9 m is a guess. |
| [S092](http://127.0.0.1:3000/register.html?site=S092) Drug store and stove shop | D, AM, AI, AD, M | 9.6 m wide. One false front covers both shops. |
| [S1070](http://127.0.0.1:3000/register.html?site=S1070) City Market | D, AM, AI, AD, M | 7.9 m wide. The butcher’s block stands where AM and AI have it. In D it is one post further west. |
| [S1071](http://127.0.0.1:3000/register.html?site=S1071) Two shops | D | Two fronts, 11.7 m together. |
| [S1072](http://127.0.0.1:3000/register.html?site=S1072) Shop | D | 7.5 m wide, ± 0.4 m. |
| [S1073](http://127.0.0.1:3000/register.html?site=S1073) Last shops | D | A high front and a low one, 11.3 m together, ± 0.5 m. |

Depths of 10 to 11 m, the roofs behind the fronts and most doors and windows are guesses. The lettering on the western fronts in D cannot be read, so they are left blank.

## The measurement

`python3 -m seattle.building fit` solves the row together with the cameras of D, AM and M. AI takes part with its surveyed camera. AD took no part and is a test. The errors are RMS at 900 px wide.

| Site | D | AM | AI | M | AD, not used |
|---|---|---|---|---|---|
| S091 | 0.7 | 0.6 | 0.9 | 1.0 | 0.3 |
| S092 | 2.0 | 1.8 | 2.0 | 2.4 | 4.7 |
| S1070 | 2.5 | 2.2 | 2.4 | 1.3 | 6.2 |
| S1071 | 1.2 | | | | |
| S1072 | 1.1 | | | | |
| S1073 | 0.8 | | | | |

The camera of D moved 0.5 m and its lens is 1.4% longer. Its seven surveyed points count double, for they are few against forty picks on one row. They fit to 1.4 px, against 1.3 before.

AD does not agree with the row, and this is open. Its camera could be moved to fit the shops to 2.4 px, but then the livery and the schoolhouse leave their marks. AI could be moved too. It gained 0.4 px on the shops and lost 5 px of the scan at the house S485, so it stays.

The three western sites rest on D alone, so their errors say little about distance along the street. They share the wall line of the City Market.

## Through the years

| What | In the scene | Why |
|---|---|---|
| CITY MARKET and the bull | until 1877 | In AM and AI. The board is bare in M, N and O. |
| WADDELL & MILES on the edge of the roof | 1877 to 1879.7 | In M. |
| WADDELL & MILES above STOVES | from 1879.7 | In N, and in O of January 1880. |
| The cover over the south walk, S389 and S390 | from 1876 | D looks along that walk and shows no posts. E of January 1878 has the cover. |

The days between two photographs are guesses. The lamp before the drug store stands on a square white pillar in D and AM.
