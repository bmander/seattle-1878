# Seattle Gas Light works · Gas Cove

[Walk onto the approach](http://127.0.0.1:3000/?place=gasworks) or [see the map, photographs and period reports](../../public/survey/gasworks/index.html). From Washington, cross the plank bridge and follow the east bank to the beach. The gas works stand farther east around the head of the cove, near Fifth and Jackson. The large building beside the creek in Glover’s drawing stands separately.

[No. 17 on Glover’s view](https://www.loc.gov/item/75696660/) supplies the arrangement of roofs and projecting wharf. [King Street, AS](http://127.0.0.1:3000/?photo=AS&mark=gasworks&split=1) constrains their apparent spacing, with its corrected camera to about 3 m across the view. [Beacon Hill, AU](http://127.0.0.1:3000/?photo=AU&mark=gasworks&split=1) is a check on the general location of the piled landing. The structures in the two photographs cannot all be matched confidently. The 1888 Sanborn buildings belong to a later plant.

S450 is one estimated site. The model in `gasworks.py` uses a 14.4 m polygonal enclosure, a wharf 2.05 m above the modeled tide, and a chimney rising 9.7 m above the deck. No Viewfinder control fixes those dimensions. The shore and walking surface share a two-metre grid whose outer rim joins the Beacon Hill mesh. Run `python3 -m seattle.tools.beacon` and `python3 -m seattle.town` when changing the shore.
