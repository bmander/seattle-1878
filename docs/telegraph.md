# Telegraph messenger

The Western Union had its office at the southwest corner of Second and Cherry, in one room with the [telephone exchange](telephone-exchange.md). From the beginning of 1887 to the spring of 1888 its counter has telegrams for people in town. Walk in from Second Street, or open [the counter](http://127.0.0.1:3000/?station=telegraph), a link that opens in the spring of 1887.

E at the counter asks for a telegram. The envelope goes into the inventory, and a card at the left shows the address with an arrow and the distance. A bicycle leans at the wall beside the door. E takes it, E again gets on, and B leans it at the side of the street. At the address E hands over the envelope and gets a signed sheet. The counter pays two cents for the sheet. One telegram goes at a time. All sixteen addresses come once before any comes again.

## Bicycle controls

E takes the bicycle by the bar, and E again gets astride it, with both feet on the street. A cross appears with a button in its middle. Hold the button, drag it to where the ride is to begin, and let go. That pushes off and puts the feet on the pedals. From then on the pointer rides without a button held down.

| Place of the pointer | |
| --- | --- |
| To the sides of the cross | The angle of the handlebar |
| Above it | The torque on the pedals, at most 69 N m |
| Below it | The torque against the pedals. At a stand, a push backward |

In the middle the bar is straight and the feet are idle. On a touch screen the ring moves by as much as the finger does, and stays where it is when the finger is lifted. Space, or the button in the panel, presses the brake lever. Shift and the arrow keys look around.

E gets off at any time. Up to 1.2 m/s one steps off and has the bicycle by the bar. Beyond that one jumps, and it goes on alone until it falls or runs into something. It lies there until somebody fetches it, and a new telegram does not bring it back. After a fall the button is there again.

## Inventory

The bag at the top of the page, or I, opens it. It holds the telegram or the signed sheet, and the cents. The browser keeps them between visits, in `localStorage` alone. `src/inventory.js` is not tied to the telegraph: `trade()` takes one thing, puts another and pays in one step, and any other place can use it.

## Sources

| | |
| --- | --- |
| Known | The office, from [Polk's directory of 1887](https://archive.org/details/cihm_15967): "Western Union Telegraph Co, George D Snow manager, s w cor 2d and Cherry". The Sanborn map of 1884 letters the same room "W.U. TEL. OFF." The directory also names two messengers, John O'Brien and Harry Thornton, and every person and address on our envelopes |
| Read | The bicycle, in the [Rudge catalogue of 1887](https://archive.org/details/rudge-bicycles-1887) of Stoddard, Lovering & Co. in Boston: the Bicyclette, $140, with two wheels of 30 inches, solid rubber tyres of 7/8 inch, 40 direct spokes in each, cranks of up to 6 inches, a chain to the rear wheel and a spoon brake on the front tyre. Its shape is traced from the engraving there, and so are the slope of the steering head, 15.6° from the vertical, and its trail of 83 mm, on which the balance depends. The engraving is also in the [Scientific American](https://archive.org/details/sim_scientific-american_1887-06-25_56_26) of 25 June 1887. The pay of two cents a message is that of [messenger boys paid by the piece](https://exeterhistory.blogspot.com/2015/03/the-messenger-boy.html). [Boys of the American District Telegraph](https://archive.org/details/reportcommittee02labogoog) told the Senate of about four dollars a week for days of ten hours, which is of the same order |
| In doubt | Whether anybody rode such a machine in Seattle in 1887. It was on sale in the country. At the [races of July 1888](https://www.historylink.org/File/3532) Seattle rode high wheels. Whether the office paid by the piece, and in cents, which were scarce on the Pacific coast, we do not know either |
| Our estimate | The weight of the machine, 23 kg, and its gear of 54 inches, from others of its kind. How the masses of machine and rider lie, how firmly the hands hold the bar, how strong the first push is, how far one runs after a jump, what a rider of 55 kg can do with legs and brake, and how solid rubber holds on planks and dirt |
| Invented | That the messengers of Seattle rode at all, that these people had a telegram, who signs for it, and the numbers of the messages |

The rider, the clerk and a lamp for the night are not modelled.

## Bicycle mechanics

Nothing keeps the bicycle upright but the rider. Lean and steer follow the equations of Carvallo and Whipple, in the form of [Meijaard, Papadopoulos, Ruina and Schwab](https://doi.org/10.1098/rspa.2007.1857). `balance.js` makes them from the sizes and masses, and with the bicycle of that paper it gives the numbers of the paper. `bicycle.js` puts the rest around them, without a screen.

* **Balance.** A bar turned to the left tips the machine to the right. So a bend to the left begins with a turn to the right, and then the bar follows the lean. With loose hands the machine would find its balance by itself between about 4 and 5.3 m/s. Without a rider it is lighter and lower, and rolls on by itself above about 3 m/s, in a slow curve, until it has lost that pace.
* **Hands.** They hold the bar like a spring of 40 N m for a radian, so the front wheel still gives way a little to the side of a fall. With a stiffer hold it is harder to stay up.
* **Foot.** Below 1 m/s a foot goes to the street, and above 1.6 m/s it leaves it. The first push from a stand gives 1.8 m/s on the level, and less up a hill.
* **Pedals.** There is no freewheel. The pedals turn with the rear wheel, 4.31 m for a turn. The torque comes and goes with the angle of the cranks. The most is 100 N on the ground and 260 watts, for about 45 seconds. What stays below 58 N and 110 watts costs no breath. Above 125 turns a minute the feet leave the pedals for the rests, and come back below 90.
* **Braking.** The legs hold back with 50 N at a walk, and with less the faster they go round, until nothing is left at 125 turns. The spoon gives 80 N. Together that holds the machine on a 13 % street at a walking pace. On such a street it runs away once it is fast, and the spoon alone cannot hold it on more than about 12 %.
* **Tyres.** They hold 0.39 of the weight, for bend and brake together. If a bend needs more, they slide and hold less still, and the machine goes down unless the bar comes back in time.
* **Flight.** Each wheel has its own height and speed upward. If the street falls away faster than the wheel can fall, it leaves the ground. In the air it neither drives, brakes nor steers, and a lean goes on as it began. A landing at more than 3 m/s ends in a fall, which is a drop of about half a metre.
* **Edges.** A rise of up to 16 cm costs speed. A higher one stops the wheel, and at a good pace also the rider.

A fall costs a few seconds and nothing else.

## Code

`src/telegraph/telegraphPlan.js` has the places, the dates and the pay, `addresses.js` the people, `round.js` the way of a telegram through the inventory, `barGrip.js` the hand on the screen, `bicycleModel.js` the machine and `bicycleSound.js` its sounds. `messenger.js` is the place itself. `node test/check-telegraph.mjs` tries the forces and the balance, looks for a way on foot to every door, and carries one telegram to Frye's Opera House, down Cherry Street with a rider who sees everything a fifth of a second late (`test/kit/cyclist.mjs`).
