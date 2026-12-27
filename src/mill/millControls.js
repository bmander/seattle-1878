// What can be worked in the mill, by the place where one stands for it. As in
// cabControls.js, the machines, the panel, the book and the tests all read this list.
// id is also the name of the part that can be clicked (its grab), unless it is apart.
// kind: slide (a value in range, rate is how fast a key moves it), dial (one of the
// steps), switch (on or off), hold (as long as it is held), press (done once, through
// Mill.act), read (looked at). Values live in Mill.ctl under the id.
const inches = (v) => `${v} in`;
export const thicknesses = [1, 1.5, 2, 3, 4, 6, 8, 10, 12];
export const widths = [2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24];
export const lengths = [8, 10, 12, 14, 16, 18, 20, 22, 24];

const whistle = { id: "whistle", name: "Whistle cord", keys: ["Space"], kind: "hold", does: "Sounds the mill whistle for as long as you hold it." };
export const millControls = {
  fire: [
    { id: "door", name: "Fire door", keys: ["O"], kind: "switch", does: "Open it to fire, and shut it again. Cold air over the fire loses steam." },
    { id: "fuel", name: "Slabs", keys: ["F"], kind: "press", does: "Puts an armful of slabs and edgings on the fire. The door has to be open. The saws make the fuel." },
    { id: "damper", name: "Damper", keys: ["K"], kind: "switch", does: "Opens the flue to the chimney. Shut it to hold the fire quiet." },
    { id: "feed", name: "Feed pump", keys: ["I"], kind: "switch", does: "A little steam pump that puts water into the boiler." },
    whistle,
    { id: "gauge", name: "Steam gauge", keys: [], kind: "read", does: "Pounds of steam. The red arc begins where the safety valve lifts." },
    { id: "glass", name: "Water glass", keys: [], kind: "read", does: "Shows the water over the flues. Never let it out of sight." },
    { id: "tryCocks", name: "Gauge cocks", keys: [], kind: "read", does: "Three taps to prove the glass: steam at the top, water at the bottom." },
  ],
  engine: [
    { id: "throttle", name: "Stop valve", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.4, does: "Lets steam from the boiler to the governor and the cylinder." },
    { id: "cocks", name: "Cylinder cocks", keys: ["C"], kind: "switch", does: "Let water out of the cylinder. Open them before every start from cold." },
    { id: "bar", name: "Barring lever", keys: ["B"], kind: "hold", does: "Turns the fly wheel by hand. An engine with one cylinder can stop on its dead centre, and steam will not move it from there." },
    { id: "belt", name: "Belt shifter", keys: ["L"], kind: "switch", does: "Throws the main belt from the loose pulley to the fast one. It turns the saw, the carriage and the log chain." },
    { id: "governor", name: "Governor", keys: ["G"], kind: "switch", does: "Two flying balls that close the valve as the engine gathers speed. Never run without it." },
    { id: "oil", name: "Oil can", keys: ["J"], kind: "press", does: "Goes round the bearings, the guides and the crank pin." },
    whistle,
  ],
  finish: [
    { id: "throttle2", name: "Stop valve", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.5, does: "Lets steam to the finishing engine. It turns the edger, the rolls, the swing saw and the planer." },
    { id: "cocks2", name: "Cylinder cocks", keys: ["C"], kind: "switch", does: "Let water out of the cylinder. Open them before every start from cold." },
    { id: "bar2", name: "Pull the wheel", keys: ["B"], kind: "hold", does: "Pulls the fly wheel round by its rim, off the dead centre." },
  ],
  logs: [
    { id: "pick", name: "Pike pole", keys: ["N"], kind: "press", does: "Brings the next log of the boom to the foot of the slip." },
    { id: "hook", name: "Chain hooks", keys: ["F"], kind: "press", does: "Hooks the log at the foot of the slip to both chains." },
    { id: "haul", name: "Haul lever", keys: ["L"], kind: "switch", does: "Runs the endless chains and draws the log up to the deck beside the saw. The main engine has to turn." },
  ],
  saw: [
    { id: "carriage", name: "Carriage lever", keys: ["↑", "↓"], kind: "slide", range: [-1, 1], rate: 1.1, detent: true, does: "Forward feeds the log to the saw, back runs the carriage home. The farther, the faster. Listen to the engine." },
    { id: "thick", name: "Set gauge", keys: ["←", "→"], kind: "dial", steps: thicknesses, unit: inches, does: "How thick the next board shall be." },
    { id: "set", name: "Set lever", keys: ["V"], kind: "press", does: "Moves the log toward the saw by the thickness on the gauge." },
    { id: "back", name: "Knees back", keys: ["B"], kind: "hold", does: "Draws the knees back from the saw, to make room for a log or to take a thinner slab." },
    { id: "dogs", name: "Dogs", keys: ["G"], kind: "switch", does: "Iron teeth that hold the log to the knees. Never cut without them." },
    { id: "load", name: "Log stop", keys: ["F"], kind: "press", does: "Lets the first log of the deck roll onto the carriage. The carriage has to be home." },
    { id: "turn", name: "Cant hook", keys: ["T"], kind: "press", does: "Turns the log a quarter over. The dogs have to be out." },
    { id: "upper", name: "Upper saw", keys: ["J"], kind: "switch", does: "Tightens the belt of the upper saw, for logs that are deeper than the lower one can reach." },
  ],
  edger: [
    { id: "width", name: "Edger gauge", keys: ["←", "→"], kind: "dial", steps: widths, unit: inches, does: "How wide the board shall be between the two saws." },
    { id: "edge", name: "Feed lever", keys: ["F"], kind: "press", does: "Drops the feed rolls on the board and runs it through." },
    { id: "again", name: "Send it back", keys: ["R"], kind: "press", apart: true, does: "What the edger left over comes back before the saws, to be ripped again." },
    { id: "scrap", name: "Scrap it", keys: ["C"], kind: "press", apart: true, does: "What the edger left over goes to the slabs." },
  ],
  trim: [
    { id: "length", name: "Length stop", keys: ["←", "→"], kind: "dial", steps: lengths, unit: (v) => `${v} ft`, does: "How long the board shall be." },
    { id: "run", name: "Rolls", keys: ["F"], kind: "press", does: "Runs the board on, first to the saw to square its end, then to the stop." },
    { id: "pull", name: "Swing saw", keys: ["C"], kind: "press", does: "Pulls the hanging saw across the board." },
    { id: "dress", name: "Planer", keys: ["J"], kind: "switch", apart: true, does: "Sends the boards through the planer on their way to the pile." },
  ],
};
// At every place.
export const everywhere = [
  { id: "manual", name: "Mill book", keys: ["U"], kind: "press", head: true, apart: true, does: "What a hand in this mill has to know." },
  { id: "bill", name: "House order", keys: ["P"], kind: "press", head: true, apart: true, does: "A bill of lumber for a whole house. Take it, and the mill saws for all its sizes at once." },
  { id: "crew", name: "Crew", keys: ["Y"], kind: "switch", apart: true, does: "The hand who has this place works it until you touch something. Give it back whenever you like." },
];
export const controlsAt = (station) => [...millControls[station], ...everywhere];
