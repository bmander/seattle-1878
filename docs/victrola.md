# Play the Victrola

The middle house of the [Stetson and Post Block](research/stetson-post.md), on Second Street at Marion, has a tower. Its front door stands open from the first evening of the house in 1881 until 1893. Go up the long stair from Second, or from 1889 on over the terrace of the shops from Marion, and then up through the hall, the landing and the attic into the tower. A ladder leads through a hatch to a little room under the bell of the roof, with a round light on each side. The machine stands there with its records. `?station=victrola` leads there at once.

**It does not belong there.** The first Victrola was sold in 1906, thirteen years after the last evening of the walk, and the records are from 1907 to 1924. The rooms on the way up are a guess as well: we know the house only from outside.

## At the machine

Press E, or the button, when you stand before it.

| | |
|---|---|
| 1 to 8 | puts on a record and plays it. A click on a sleeve in the rack does the same |
| Space | lets go of the brake or sets it |
| N | lowers the needle or lifts it out |
| C, held | winds the spring |
| O | opens and shuts the two doors before the horn, which are all it has for loud and soft |
| E | steps away. The record plays on |

A full spring plays about three sides. When it is nearly down the platter slows, and the music sinks with it. At the end of a side the needle comes up and the brake falls in. The music follows one through the house, duller with every floor, and comes out of the round lights to the street. The speaker of the walk has to be on.

## The records

Eight sides of the Victor company, in the public domain in the United States, where every recording published before 1926 is by now.

| | | |
|---|---|---|
| 1 | Vesti la giubba | Enrico Caruso, 1907 |
| 2 | Golden Slippers | Fisk University Jubilee Quartet, 1909 |
| 3 | Paddy Duffy’s Cart | American Quartet, 1911 |
| 4 | The Memphis Blues | Victor Military Band, 1914 |
| 5 | Livery Stable Blues | Original Dixieland Jass Band, 1917 |
| 6 | After You’ve Gone | Marion Harris, 1918 |
| 7 | Waltz in D flat major, Chopin | Sergei Rachmaninoff, 1921 |
| 8 | Somebody Loves Me | Paul Whiteman and His Orchestra, 1924 |

`public/sound/credits.txt` names the source of every file. The files are in `public/sound/records/`, and the page fetches one only when somebody puts it on.

## How it is made

Everything is in `src/victrola/`. `towerPlan.js` has the place of every room, stair and thing in metres, and `towerFloors.js` makes the floors one walks on from it. `towerRooms.js` and `victrola.js` build what one sees, and `towerPaint.js` lights it, with the light of `machinery/lamplit.js` that the Hotel Denny has too. `machine.js` is the machine without a screen: the spring, the speed, the arm and the groove. `music.js` turns the recording as fast as the platter turns. `listening.js` puts all of it together, and `records.js` is the list. To add a record, put an mp3 beside the others and a line into the list and the credits.

`node test/check-victrola.mjs` walks up from both streets, looks for things that stick out of the walls, plays a side to its end, lets the spring run down, and checks the files.
