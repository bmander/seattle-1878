// What can be worked on the pile driver, by the place where one stands for it. As in
// mill/millControls.js, the scow, the panel, the book and the tests all read this list.
// Values live in Driver.ctl under the id. What is pressed once goes through Driver.act.
const whistle = { id: "whistle", name: "Whistle", keys: ["Space"], kind: "hold", does: "Sounds the whistle on the boiler for as long as you hold it." };
export const controls = {
  fire: [
    { id: "coal", name: "Coal", keys: ["F"], kind: "press", does: "Puts a shovelful of coal on the fire. It is on the account." },
    { id: "damper", name: "Damper", keys: ["K"], kind: "switch", does: "Opens the stack. Shut it to hold the fire quiet." },
    { id: "feed", name: "Feed pump", keys: ["I"], kind: "switch", does: "A little steam pump that puts fresh water from the cask into the boiler." },
    whistle,
    { id: "gauge", name: "Steam gauge", keys: [], kind: "read", does: "Pounds of steam. The valve lifts at ninety." },
    { id: "glass", name: "Water glass", keys: [], kind: "read", does: "Shows the water over the tubes. Never let it out of sight." },
  ],
  engine: [
    { id: "throttle", name: "Throttle", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.5, does: "Steam to the hoisting engine. It turns the drum and the winch heads." },
    { id: "friction", name: "Friction lever", keys: ["Space"], kind: "hold", does: "Hold it, and the drum takes up the line and the hammer rises. Let go, and the hammer falls." },
    { id: "dogs", name: "Hammer dogs", keys: ["G"], kind: "switch", does: "Iron pins high in the leads. They catch the hammer and hold it while a pile comes in under it." },
  ],
  lines: [
    { id: "ahead", name: "Haul ahead", keys: ["↑"], kind: "hold", does: "Winds in the bow lines. The scow goes ahead, toward the town." },
    { id: "astern", name: "Haul astern", keys: ["↓"], kind: "hold", does: "Winds in the stern lines. The scow goes back, toward the bay." },
    { id: "port", name: "Haul to port", keys: ["←"], kind: "hold", does: "Winds in the lines on the left. The scow goes north." },
    { id: "starboard", name: "Haul to starboard", keys: ["→"], kind: "hold", does: "Winds in the lines on the right. The scow goes south." },
    { id: "fast", name: "Make fast", keys: ["B"], kind: "switch", does: "Takes a turn round the bitts with all the lines, and the scow stays where it is. Again, and it is loose." },
    { id: "take", name: "Take on a pile", keys: ["L"], kind: "press", does: "Hooks a pile in the boom and hangs it alongside. There is room for four." },
    { id: "pitch", name: "Pile line", keys: ["O"], kind: "hold", does: "Hoists a pile by its butt up into the leads, for as long as you hold it. Then it goes down to the ground." },
    { id: "ring", name: "Pile ring", keys: ["R"], kind: "press", does: "Drives an iron band over the head of the pile, so that the hammer does not split it." },
  ],
};
// Common to all three places.
const common = [
  { id: "crew", name: "Crew works here", keys: ["Y"], kind: "switch", does: "Gives this place back to the crew, or takes it from them. Whoever stands in for a man need not pay him." },
];
export const controlsAt = (id) => [...controls[id], ...common];
