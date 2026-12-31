// What stands in each cab, in the order a hand would look for it, and the key
// that works it. The cab, the panel, the manual and the tests all read this list.
// id is also the name of the part that can be clicked in the cab (engineModel.js),
// unless it is apart. rate is how fast a key moves a slide, in its range a second.
// The crew has charge of some until a hand is put to one. head stands on the panel
// beside the name of the engine. An engine that is worked by hand alone has no panel and no keys: there
// one takes hold of the things themselves, and what is apart is done on the ground.
const plain = {
  throttle: "Lets steam from the dome to the cylinders. Draw it toward you to open.",
  reverse: "Sets the valve gear. Push it up for ahead, pull it down for astern, and toward the middle to cut the steam off earlier in the stroke.",
  brake: "Pull it down, and shoes press on the driving wheels. Push it up to let go. The cars have brakemen, who go by the whistle.",
  whistle: "One short pull, and the brakemen wind down the brakes of the cars. Two, and they let them off.",
  fuel: "Take an armful, and put it in at the fire door.",
  match: "Take one, and hold it to the wood in the firebox.",
};
// Why a cold boiler does not get on, see light() and stays in locomotive.js.
export const coldly = {
  burns: "It burns already.", doorShut: "Open the fire door first.", noWood: "Lay the fire first, five armfuls of wood.",
  noFire: "Nothing burns under the boiler yet.", doorOpen: "Shut the fire door first, or the draught goes over the fire.", damperShut: "Open the damper first. The fire gets no air.", thinFire: "The fire is low. Put on more wood first.",
};
export function cabControls(spec) {
  const all = every(spec);
  return spec.byHand ? all.filter((c) => !c.apart).map((c) => ({ ...c, keys: [], does: plain[c.id] ?? c.does })) : all;
}
function every(spec) {
  const pump = (f) => f.kind === "pump";
  return [
    { id: "throttle", name: "Throttle", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.45, does: "Lets steam from the dome to the cylinders. Pull it out to open." },
    { id: "reverse", name: "Johnson bar", keys: ["←", "→"], kind: "slide", range: [-1, 1], rate: 0.75, does: "Sets the valve gear. Forward for ahead, back for astern, and toward the middle to cut the steam off earlier in the stroke." },
    { id: "brake", name: spec.lever ? "Brake lever" : "Brake wheel", keys: ["B", "V"], kind: "slide", range: [0, 1], rate: 0.8, does: `${spec.brake}. B puts it on, V takes it off. It holds the engine only. The cars have brakemen.` },
    { id: "whistle", name: "Whistle cord", keys: ["Space"], kind: "hold", does: "Sounds for as long as you hold it. The brakemen listen for it." },
    { id: "bell", name: "Bell rope", keys: ["N"], kind: "switch", does: "Rings the bell. Ring before you start and all through the streets." },
    { id: "cocks", name: "Cylinder cocks", keys: ["C"], kind: "switch", does: "Let water out of the cylinders. Open them before every start from cold." },
    { id: "sand", name: "Sand lever", keys: ["G"], kind: "switch", does: "Runs sand on the rail in front of the drivers when they slip." },
    ...spec.feeds.map((f, i) => ({
      id: "feed" + i, name: f.name, keys: [f.key], kind: "switch", crew: true,
      does: pump(f) ? "Feeds water to the boiler from the stroke of the crosshead. It does nothing while she stands." : "Feeds water to the boiler by a jet of live steam, moving or standing.",
    })),
    { id: "blower", name: "Blower", keys: ["L"], kind: "switch", crew: true, does: "Sends a jet of steam up the stack to draw the fire while she stands." },
    { id: "damper", name: "Damper", keys: ["K"], kind: "switch", crew: true, does: "Lets air in under the grate. Shut it to hold her quiet." },
    { id: "door", name: "Fire door", keys: ["O"], kind: "switch", crew: true, does: "Open it to fire, and shut it again. Cold air over the fire loses steam." },
    { id: "fuel", name: spec.fuel.name === "coal" ? "Coal" : "Cordwood", keys: ["F"], kind: "press", crew: true, does: `Puts one ${spec.fuel.word} on the fire. The door has to be open.${spec.fuel.name === "coal" ? " Or click the coal to fill the scoop, and then the fire door." : ""}` },
    ...(spec.byHand ? [{ id: "match", name: "Matches", keys: [], kind: "press", crew: true, does: "" }] : []),
    { id: "gauge", name: "Steam gauge", keys: [], kind: "read", does: "Pounds of steam. The red arc begins where the safety valve lifts." },
    { id: "glass", name: "Water glass", keys: [], kind: "read", does: "Shows the water over the crown of the firebox. Never let it out of sight." },
    { id: "tryCocks", name: "Gauge cocks", keys: [], kind: "read", does: "Three taps to prove the glass: steam at the top, water at the bottom." },
    { id: "manual", name: "Rule book", keys: ["U"], kind: "press", head: true, does: "Lies on the table on the fireman’s side." },
    { id: "lamp", name: "Headlamp", keys: ["X"], kind: "switch", apart: true, does: "Oil lamp with a reflector, before the stack." },
    { id: "fireman", name: "Fireman", keys: ["Y"], kind: "switch", apart: true, does: "Keeps the fire and the water for you. Send them to the seat to do it yourself." },
    { id: "pin", name: "Coupling pin", keys: ["Q"], kind: "press", apart: true, does: "Leaves the cars standing. Only at a stand. Back up gently to couple again." },
    { id: "drop", name: "Drop the last car", keys: ["Z"], kind: "press", apart: true, does: "Pulls the pin before the car at the far end and leaves that one standing. Only at a stand." },
    { id: "switch", name: "Throw the switch", keys: ["T"], kind: "press", apart: true, does: "Signs to the switchman to throw the next switch, ahead or behind as the Johnson bar points. Not while anything stands on it." },
    { id: "table", name: "Turn the table", keys: ["R"], kind: "press", apart: true, does: "The crew walks the turntable round to the next track, or half round if there is no other. The engine has to stand on it alone and still." },
  ];
}
