# The bicycle and the telegraph messenger

## The bicycle at Second and Cherry

A bicycle leans at the southwest corner of Second and Cherry in every year of the timeline, whether or not one carries a telegram. E takes it by the bar, E again gets on, and B leans it at the side of the street.

| From | Machine | What it can do |
| --- | --- | --- |
| 1851 | A hobby horse, which one pushes along with the feet | The slowest. A cord pulls a block against the rear tyre |
| 1869 | A velocipede, with cranks on the front wheel and iron tyres | Heavy, and hard to stop |
| 14 November 1879 | A high wheel of 52 inches | Quick. The brake and the feet together throw the rider over the bar |
| 1887 | A Rudge safety, with a chain and solid tyres | As described below |
| 1892 | A safety with air in its tyres | The fastest, and the best grip |

| Until | What it leans against |
| --- | --- |
| End of 1866 | A fir, left when the others fell |
| October 1879 | The picket fence of the lot |
| 6 June 1889 | The house of the telegraph and the telephone |
| November 1890 | What the fire left of that house: a stump of brick and some charred posts. From March 1890, when Second Street is raised, it stands behind the new walk |
| 1893 | The Bailey Block |

**It does not travel through time.** Whoever leads it or sits on it stays on that day, and the slider, the ribbon, the map and the links say so. The hours of the day are free, and midnight may pass. Lean it somewhere first, and then go. It is gone from that place afterwards, there and back too, and the one of the new date waits at Second and Cherry. A photograph is no journey: the bicycle stays where one left it, and is not in the picture. Nor is it one when days pass over the work on the Miller house.

## Telegrams

The Western Union had its office at the southwest corner of Second and Cherry, in one room with the [telephone exchange](telephone-exchange.md). From the beginning of 1887 to the spring of 1888 its counter has telegrams for people in town. Walk in from Second Street, or open [the counter](http://127.0.0.1:3000/?station=telegraph), a link that opens in the spring of 1887.

E at the counter asks for a telegram. The envelope goes into the inventory, and a card at the left shows the address with an arrow and the distance. The bicycle leans at the wall beside the door. At the address E hands over the envelope and gets a signed sheet. The counter pays two cents for the sheet. One telegram goes at a time. All sixteen addresses come once before any comes again.

## Bicycle controls

E takes the bicycle by the bar, and E again gets astride it, with both feet on the street. A cross appears with a button in its middle. Hold the button, drag it to where the ride is to begin, and let go. That pushes off and puts the feet on the pedals.

Until then W and S scoot the bicycle ahead and back with the feet on the street, a step at a time, and A and D turn it to the left and the right, on the spot or on the way. Backward the bar goes to the other side, so that A still brings the nose to the left. After a stop on the ride the same keys put both feet down again, and the button comes back.

From the push on the pointer rides without a button held down.

| Place of the pointer | |
| --- | --- |
| To the sides of the cross | The angle of the handlebar |
| Above it | The torque on the pedals, at most 69 N m on the safety |
| Below it | The torque against the pedals. At a stand, a push backward |

A white dot shows where the hand has to be to keep the bicycle up, and the ride is to keep it in the ring. It is ahead of time by what the eye, the hand and the page need. That is taken as 0.4 s at first, and then measured from how late the ring follows the dot. A and D, or their buttons, ask for a bend to the left or the right, and the dot then leads into it. *Balance help* in the panel, or the arrows up and down, set how much of the riding is done for the hand. The browser keeps the setting.

| Balance help | |
| --- | --- |
| None | The pointer is the bar and the pedals, as in the table above, and nothing else |
| 35%, at first | The bar goes a part of the way to the dot by itself. Somebody who follows the dot stays up, and somebody who does not falls |
| From about 45% | It stays up by itself. The pointer says more and more where to go, and the dot fades until 60% |
| Full | The pointer only says where to go: a bend to its side, faster above the middle, slower below it down to a stand, and in the middle straight on at the same pace. It does not lean farther than it can hold |

In the middle the bar is straight and the feet are idle. On a touch screen the ring moves by as much as the finger does, and stays where it is when the finger is lifted. Space, or the button in the panel, presses the brake lever. Shift and the arrow keys look around.

E gets off at any time. Up to 1.2 m/s one steps off and has the bicycle by the bar. Beyond that one jumps, and it goes on alone until it falls or runs into something. It lies there until somebody fetches it, and a new telegram does not bring it back. Another date does. After a fall the button is there again.

## Inventory

The bag at the top of the page, or I, opens it. It holds the telegram or the signed sheet, and the cents. The browser keeps them between visits, in `localStorage` alone. `src/inventory.js` is not tied to the telegraph: `trade()` takes one thing, puts another and pays in one step, and any other place can use it.

## Sources

| | |
| --- | --- |
| Known | The office, from [Polk's directory of 1887](https://archive.org/details/cihm_15967): "Western Union Telegraph Co, George D Snow manager, s w cor 2d and Cherry". The Sanborn map of 1884 letters the same room "W.U. TEL. OFF." The directory also names two messengers, John O'Brien and Harry Thornton, and every person and address on our envelopes |
| Read | The bicycle, in the [Rudge catalogue of 1887](https://archive.org/details/rudge-bicycles-1887) of Stoddard, Lovering & Co. in Boston: the Bicyclette, $140, with two wheels of 30 inches, solid rubber tyres of 7/8 inch, 40 direct spokes in each, cranks of up to 6 inches, a chain to the rear wheel and a spoon brake on the front tyre. Its shape is traced from the engraving there, and so are the slope of the steering head, 15.6° from the vertical, and its trail of 83 mm, on which the balance depends. The engraving is also in the [Scientific American](https://archive.org/details/sim_scientific-american_1887-06-25_56_26) of 25 June 1887. The pay of two cents a message is that of [messenger boys paid by the piece](https://exeterhistory.blogspot.com/2015/03/the-messenger-boy.html). [Boys of the American District Telegraph](https://archive.org/details/reportcommittee02labogoog) told the Senate of about four dollars a week for days of ten hours, which is of the same order |
| In doubt | Whether anybody rode such a machine in Seattle in 1887. It was on sale in the country. At the [races of July 1888](https://www.historylink.org/File/3532) Seattle rode high wheels. Whether the office paid by the piece, and in cents, which were scarce on the Pacific coast, we do not know either |
| Known | The first bicycle in the Territory came to Seattle by steamer on 14 November 1879. W. H. Pumphrey showed it in his store, and Jules Lipsky [bought it for his son](https://seattlebikeblog.com/2012/11/14/seattles-first-bicycle). It was a small one for a child. So all that leans here before that day is invented, and that a high wheel stood here from then on is a guess |
| Our estimate | The sizes and weights of the hobby horse, the velocipede, the high wheel and the safety of 1892, after the usual ones of their kinds, and how they roll, hold and brake. When each gives way to the next: the winter of 1868 to 1869, in which the East rode velocipedes, and 1892 for tyres with air. The weight of the Rudge, 23 kg, and its gear of 54 inches, from others of its kind. How the masses of machine and rider lie, how firmly the hands hold the bar, how strong the first push is, how the wheels spring and when they fold, what the legs bear and how far the weight moves, how far one runs after a jump, what a rider of 55 kg can do with legs and brake, and how solid rubber holds on planks and dirt |
| Invented | The fir and the wreck at the corner, and that a bicycle leaned there. That the messengers of Seattle rode at all, that these people had a telegram, who signs for it, and the numbers of the messages |

The rider, the clerk and a lamp for the night are not modelled.

## Bicycle mechanics

The numbers here are those of the safety of 1887. `bicycles.js` has them for all five.

Nothing keeps the bicycle upright but the rider. Lean and steer follow the equations of Carvallo and Whipple, in the form of [Meijaard, Papadopoulos, Ruina and Schwab](https://doi.org/10.1098/rspa.2007.1857). `balance.js` makes them from the sizes and masses, and with the bicycle of that paper it gives the numbers of the paper. `bicycle.js` puts the rest around them, without a screen.

* **Balance.** A bar turned to the left tips the machine to the right. So a bend to the left begins with a turn to the right, and then the bar follows the lean. With loose hands the machine would find its balance by itself between about 4 and 5.3 m/s. Without a rider it is lighter and lower, and rolls on by itself above about 3 m/s, in a slow curve, until it has lost that pace.
* **Hands.** They hold the bar like a spring of 40 N m for a radian, so the front wheel still gives way a little to the side of a fall. With a stiffer hold it is harder to stay up.
* **Foot.** Below 1 m/s a foot goes to the street, and above 1.6 m/s it leaves it. The first push from a stand gives 1.8 m/s on the level, and less up a hill.
* **Pedals.** There is no freewheel. The pedals turn with the rear wheel, 4.31 m for a turn. The torque comes and goes with the angle of the cranks. The most is 100 N on the ground and 260 watts, for about 45 seconds. What stays below 58 N and 110 watts costs no breath. Above 125 turns a minute the feet leave the pedals for the rests, and come back below 90.
* **Braking.** The legs hold back with 50 N at a walk, and with less the faster they go round, until nothing is left at 125 turns. The spoon gives 80 N. Together that holds the machine on a 13 % street at a walking pace. On such a street it runs away once it is fast, and the spoon alone cannot hold it on more than about 12 %.
* **Lengthwise.** Machine and rider are one body that can pitch, on two wheels that spring. The frame and the wheels have the weight and inertia that their parts give, and the rider stands above on his legs. Drive, brake and the weight act where the tyres touch, and the rest follows: a wheel lifts when nothing presses on it any more, and whoever is thrown far enough goes over the bar, or over backward. There is no rule for either. `ride()` takes steps of 2 ms, so the pictures may come as slowly as they like.
* **Brakes and the bar.** On the high wheel a fifth of the weight is enough to lift the rear wheel, and the spoon with the feet goes beyond it. The spoon alone does not. With *Balance help* the guide brakes it gently. None of the other brakes comes near.
* **Tyres.** They hold 0.39 of the weight, for bend and brake together. If a bend needs more, they slide and hold less still, and the machine goes down unless the bar comes back in time.
* **Flight.** If the street falls away faster than a wheel can fall, the wheel leaves the ground. In the air the machine neither drives, brakes nor steers, and turns on as it began. Only the rider can still do something: he moves his weight by up to 30 cm, and the machine turns the other way under him. With *Balance help* the guide does it for him, and before a brink he already sits back.
* **Landing.** There is no height that is too much. The wheels and tyres spring, by 0.6 to 1.2 kN for each centimetre, and lose most of the blow. The legs give way by up to 40 cm and bear four times his weight, and after that he meets the machine. All that presses on the tyres, and tips a machine that leans as much harder. So the higher it was, the less lean is forgiven, and it matters which wheel comes down first. On a slope against him a landing costs pace, and on one that falls away it gives some.
* **Folded wheels.** Above a certain load a wheel folds: a high wheel at 6.5 kN, the safeties at 7.5 and 8.5, and the ash of the older ones only near 20. Nobody can ride on, but another machine waits at the corner. The loads and the springs are estimates. For ash we took the load at which a spoke of an inch buckles.
* **The dot.** `guide.js` turns the bar into the side to which the machine leans, by 1.9 times what holds that lean and more while it still falls. For the dot it first rides the bicycle on in thought, over the time until the hand will be there, with the hand on the dots that it has been shown and has not reached yet. Without that forecast a person could not follow: a simulated hand that is 0.45 s late keeps up with it, and without it falls every time. How late the hand is comes from the time shift at which ring and dot are most alike over the last seconds, between 0.15 and 0.8 s.
* **The help.** Bar, pedals and brake are a mixture, by the setting, of what the hand does and of what somebody would do who knows how to ride and where the hand wants to go. For the bar that needs care: turned to the left, it tips the machine to the right. So the bend that is wanted is the one in which the bar comes to rest at the angle of the hand. In the bend the hand and the help then agree, and to the left is to the left at every setting at which it stays up by itself. The less help, the farther one can lean, and fall.
* **Edges.** A round wheel goes over an edge in an arc, steep at first, and that throws its hub up and holds it back. So a curb costs more pace the higher it is, and at a good pace it throws the rider. Above seven tenths of its radius the wheel cannot climb at all, and the edge is a wall. A wall stops the front wheel, and what the rider had of pace goes into turning over it: below about 4 m/s that only lifts the rear wheel, and on the high wheel 1.3 m/s is enough. A slope of up to one in two is no edge, and only the weight slows him there.
* **After a fall.** Rider and machine slide on with a friction of 0.6, fly if there is a drop, and go on down a bank that is steeper than the friction holds, into the bay too.
* **The ramp at Marion.** The planked slope from the foot of Marion up to Front Street throws the bicycle into the air. Who comes down the hill without the brake flies three metres and more and lands on Front. Behind its brink a bank drops 6 m at about 45 degrees. Whoever rides down it mostly goes over the bar at its foot and slides on, and with enough pace that ends in the bay. With somewhat less it ends on the beach.
* **The bay.** Whoever rides into it, from the beach or off a wharf, rolls over what the tide has laid bare and through 25 cm of water. Where it is deeper he falls in, and is ashore again after some seconds, on the last dry ground with the back to the water. Who gets off on the mud is ashore as well, for [nobody walks there](research/tides.md). With a foot on the street one stops at the line of high tide. `bay(x, y)` of the terrain tells what lies below that line, and `outland.bed` how deep. The lakes are not in it.

The rider travels in time and cannot be hurt. A fall costs some seconds, and at worst the bicycle.

All this has to fit in a small part of a picture. In Node, a picture of riding takes about 25 µs in the middle and makes 12 KB of garbage. Most of that is the ground under the wheels, for which `height()` of `src/city.js` is asked eleven times.

## Code

`src/telegraph/bicycles.js` has the machines with their years, `leaning.js` what they lean against, `rudge.js` and `otherBicycles.js` their drawings, and `when.guard()` in `src/time.js` keeps the date where it is. `telegraphPlan.js` has the places of the errand, the dates and the pay, `addresses.js` the people, `round.js` the way of a telegram through the inventory, `barGrip.js` the hand on the screen, `guide.js` the balance and its dot, `bicycle.js` the mechanics, `bicycleModel.js` the machine in the scene and `bicycleSound.js` its sounds. `messenger.js` is the place itself. `node test/check-bicycles.mjs` rides all five, asks for every quarter of a year what stands at the corner and whether the bar touches it, and tries to take one to another day. `node test/check-telegraph.mjs` tries the forces and the balance, looks for a way on foot to every door, and carries one telegram to Frye's Opera House, down Cherry Street with a rider who sees everything a fifth of a second late (`test/kit/cyclist.mjs`).
