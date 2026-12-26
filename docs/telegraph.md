# Telegraph messenger

The Western Union had its office at the southwest corner of Second and Cherry, in one room with the [telephone exchange](telephone-exchange.md). From the beginning of 1887 to the spring of 1888 its counter has telegrams for people in town. Walk in from Second Street, or open [the counter](http://127.0.0.1:3000/?station=telegraph), a link that opens in the spring of 1887.

E at the counter asks for a telegram. The envelope goes into the inventory, and a card at the left shows the address with an arrow and the distance. A bicycle leans at the wall beside the door. E takes it, E again gets on, and B leans it at the side of the street. At the address E hands over the envelope and gets a signed sheet. The counter pays two cents for the sheet. One telegram goes at a time. All sixteen addresses come once before any comes again.

## Bicycle controls

| Key | |
| --- | --- |
| W | Pedalling |
| Shift | The whole weight on the pedals, with W |
| S | Legs against the pedals. At a stand, a push backward |
| Space | The spoon brake on the front tyre |
| A, D | The handlebar |
| E | On and off, at a walking pace |

## Inventory

The bag at the top of the page, or I, opens it. It holds the telegram or the signed sheet, and the cents. The browser keeps them between visits, in `localStorage` alone. `src/inventory.js` is not tied to the telegraph: `trade()` takes one thing, puts another and pays in one step, and any other place can use it.

## Sources

| | |
| --- | --- |
| Known | The office, from [Polk's directory of 1887](https://archive.org/details/cihm_15967): "Western Union Telegraph Co, George D Snow manager, s w cor 2d and Cherry". The Sanborn map of 1884 letters the same room "W.U. TEL. OFF." The directory also names two messengers, John O'Brien and Harry Thornton, and every person and address on our envelopes |
| Read | The bicycle, in the [Rudge catalogue of 1887](https://archive.org/details/rudge-bicycles-1887) of Stoddard, Lovering & Co. in Boston: the Bicyclette, $140, with two wheels of 30 inches, solid rubber tyres of 7/8 inch, 40 direct spokes in each, cranks of up to 6 inches, a chain to the rear wheel and a spoon brake on the front tyre. Its shape is traced from the engraving there, which [Scientific American](https://archive.org/details/sim_scientific-american_1887-06-25_56_26) also has on 25 June 1887. The pay of two cents a message is that of [messenger boys paid by the piece](https://exeterhistory.blogspot.com/2015/03/the-messenger-boy.html). [Boys of the American District Telegraph](https://archive.org/details/reportcommittee02labogoog) told the Senate of about four dollars a week for days of ten hours, which is of the same order |
| In doubt | Whether anybody rode such a machine in Seattle in 1887. It was on sale in the country. At the [races of July 1888](https://www.historylink.org/File/3532) Seattle rode high wheels. Whether the office paid by the piece, and in cents, which were scarce on the Pacific coast, we do not know either |
| Our estimate | The weight of the machine, 23 kg, and its gear of 54 inches, from others of its kind. What a rider of 55 kg can do with legs and brake, and how solid rubber holds on planks and dirt |
| Invented | That the messengers of Seattle rode at all, that these people had a telegram, who signs for it, and the numbers of the messages |

The rider, the clerk and a lamp for the night are not modelled.

## Bicycle mechanics

`bicycle.js` moves the machine by forces, without a screen.

* **Pedals.** There is no freewheel. The pedals turn with the rear wheel, 4.31 m for a turn. Pedalling gives 58 N on the ground at ease and 100 N with the whole weight, up to 110 and 260 watts. Above 125 turns a minute the feet leave the pedals for the rests, and come back below 90.
* **Braking.** The legs hold back with 50 N at a walk, and with less the faster they go round, until nothing is left at 125 turns. The spoon gives 80 N. Together that holds the machine on a 13 % street at a walking pace. On such a street it runs away once it is fast, and the spoon alone cannot hold it on more than about 12 %.
* **Bends.** The tyres hold 0.39 of the weight, for bend and brake together. If the bar asks for more, the machine drifts to the outside. Straightening up catches it, and after about a second it lies down.
* **Flight.** Each wheel has its own height and speed upward. If the street falls away faster than the wheel can fall, it leaves the ground. In the air it neither drives, brakes nor steers. A landing at more than 3 m/s ends in a fall, which is a drop of about half a metre.
* **Edges.** A rise of up to 16 cm costs speed. A higher one stops the wheel, and at a good pace also the rider.

A fall costs a few seconds and nothing else.

## Code

`src/telegraph/telegraphPlan.js` has the places, the dates and the pay, `addresses.js` the people, `round.js` the way of a telegram through the inventory, `bicycleModel.js` the machine and `bicycleSound.js` its sounds. `messenger.js` is the place itself. `node test/check-telegraph.mjs` tries the forces, looks for a way on foot to every door, and rides one errand to Frye's Opera House and back.
