# Work the telephone exchange

Seattle had its first telephones on 7 March 1883. The exchange stood at the southwest corner of Second and Cherry, in one house with the Western Union. On the slider it is there from the spring of 1883 to the spring of 1888. The door on Second Street is open. Walk up to the board, and you sit down before it with the panel at hand, or open [the switchboard](http://127.0.0.1:3000/?station=exchange), a link that opens in the summer of 1883.

The operator has the board until you touch something. Y gives it back, and so does walking away. A subscriber turns the crank, and on the board the shutter of the line falls. Put the rear plug of a free pair into the jack with that number, lower the cam lever, and ask for the number. Then the front plug goes into the line that is wanted, if nobody else is in it. Hold the ringing key, wait until somebody answers, and raise the cam lever so that they can hear each other well. When they have done, the ring-off drop of the pair falls, and the plugs come out. Every plug, lever, key and shutter can be taken by hand. The keys Q, space, J, R, V, X and Z do the same from the keyboard. The full stop and the comma set how often somebody calls. Those who wait too long become impolite, and then they give up.

At the counter by the window the Western Union hands out telegrams. [Telegraph messenger](telegraph.md) is about that.

Two books are at hand. U opens the instructions for this board, with the list of subscribers. K opens the one that lies on the small table: what was printed at the time for operators and subscribers.

The four books from which it was taken stand on a shelf at the west wall, as they were scanned, from cover to cover. O leads there, or [this link](http://127.0.0.1:3000/?station=books). Click a book or press 1 to 4 to take it down. Draw a leaf over with the mouse or the finger, or click a page, or use the arrow keys. C opens the contents, + and − bring the page closer, and Escape puts the book back. It opens again where you left it. In the rules on the table a button under each piece leads to the page it came from.

| | |
| --- | --- |
| Known | The place, from [Polk's directory of 1887](https://archive.org/details/cihm_15967): "Sunset Telephone Co, Harry Morton manager, s w cor 2d and Cherry", with the Western Union at the same corner, 140 subscribers, an operator by day, one by night, and a repairer. The outline of the house, two storeys of wood with a flat roof, from the Sanborn maps of 1884 and 1888. That of 1884 letters the corner room "W.U. TEL. OFF.", that of 1888 has a barber in it. The corner burned on 6 June 1889 |
| Read | From [HistoryLink](https://www.historylink.org/File/875): the day of the opening, the first operator, Miss Harriett Hanson, the names of the first subscribers, and the four that were called for most. The essay counts ninety names and prints 89. [PCAD](https://pcad.lib.washington.edu/building/18108) says that the company rented its office from the Western Union |
| In doubt | HistoryLink puts the exchange on the southeast corner. Both maps have only a dwelling there, so we follow the directory. We have the place for 1887 and let the exchange open in the same room, which nothing contradicts. It is gone from there by April 1888. Where it went we do not know |
| Our estimate | Which board it was. Ours is the "Standard" board of the Western Electric Company for a hundred lines, which [Poole](https://archive.org/details/practicalteleph03poolgoog) describes and draws in 1891: a hundred drops in rows of ten, a hundred jacks in rows of twenty, ten pairs of cords, ten cam levers, twenty keys, and ten ring-off drops. A manager from Brooklyn said in 1889 that his exchange had changed to the "so-called Western Electric standard" in 1882, in sections of a hundred wires, so it could be had a year before Seattle opened. All its measures are ours. So are the room and all that stands in it, the lamps, the windows, the door, the paint, the signs, the numbers of the lines, and the rack on the roof. The wires that led away from the rack are not drawn. For 140 subscribers a second board was needed, and it is not shown |
| Invented | Every word on the wires. Nobody wrote down what the people on the list said. The calls of a whole day come within an hour |

We found no handbook of the Seattle exchange. The book on the table has pages that others printed for the same work, in their own words: T. D. Lockwood's [Practical Information for Telephonists](https://archive.org/details/practicalinform00lockgoog), New York 1882, the [rules of the Victoria and Esquimalt Telephone Company](https://archive.org/details/cihm_16351) of 1881, the nearest exchange whose rules we found, the [meeting of the National Telephone Exchange Association](https://archive.org/details/meetingnational00assogoog) at Minneapolis in 1889, where the managers argue about "Hello" and about what an operator should say, and Poole's page on the board. The text was compared with the pictures of the pages, and [...] marks what is left out.

The books on the shelf are the scans of the [Internet Archive](https://archive.org/):

| Book | Scan |
| --- | --- |
| Lockwood, Practical Information for Telephonists, New York 1882 | [Harvard, by Google](https://archive.org/details/practicalinform00lockgoog), 202 pictures |
| Victoria and Esquimalt Telephone Company, rules and stations, 1881 | [Microfiche of the Canadian Institute for Historical Microreproductions](https://archive.org/details/cihm_16351), 32 pictures |
| Poole, The Practical Telephone Handbook, London 1891 | [Wisconsin, by Google](https://archive.org/details/practicalteleph03poolgoog), 316 pictures |
| National Telephone Exchange Association, the six meetings of 1885 to 1890 in one volume | [Michigan, by Google](https://archive.org/details/meetingnational00assogoog), 890 pictures |

They are long out of copyright. Google asks that its scans be used without commerce and that its mark stay on them, and it does. Only the page with Google's own notice is left out. The stamps, the labels of the libraries and the fingers of the scanner are in the pictures, as they are in the scans. The microfiche is cut to its page. Nobody told us that these books were in Seattle. Poole and the last meetings are even younger than the exchange in this room. The shelf, its place, the cloth and the letters on the spines are ours, and so is the cover of a book whose cover was not scanned.

`python3 -m seattle.books` fetches the scans and makes the pictures in `public/books/`. It needs `curl` and `pdftoppm`. `src/exchange/scans.js` knows the four books, which picture has which page number, and the contents. `src/exchange/scanBook.js` is the book that one leafs through.

`src/exchange/exchangePlan.js` holds the place of everything in metres from the middle of the house, s to the east and l to the north. The house from outside is `src/later/landmarks/telephone-exchange.js`, a hollow model of the later town with the record LB0038. `exchangeFront.js` adds what belongs to some years only: signs and rack while the exchange was there, and a shut door before and after it. `exchangeFloors.js` lets one walk in.

`exchangeWorks.js` is the exchange without a screen: lines, drops, pairs, callers with their patience, and the operator, who uses the same plugs as the visitor. `subscribers.js` has the list and `exchangeWords.js` the talk. `exchangeModel.js` puts the inside together from the room, the board, the cords and the furniture. The cords hang by their weights and are drawn anew when a plug moves. `exchangePaint.js` has the gas light, and `exchangeShade.js` the shadows. `operating.js` holds the panel and the hands, `exchangeFloors.js` the floor, which sinks a little at the chair for whoever sits there, and `exchangeControls.js` the list of controls.

The sounds are computed by `exchangeVoice.js` and placed by `exchangeSound.js`. In the ear one hears the tune of a voice through the wire but no words, and the words stand on the screen. The sounder on the table of the Western Union clicks in American Morse. Levels and pitches are estimates.

`node test/check-exchange.mjs` works the board for hours without a screen, and `node test/check-exchange-room.mjs` walks in from Second Street, looks for every plug, and checks the books and the voice.
