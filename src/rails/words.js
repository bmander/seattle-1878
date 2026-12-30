// What comes of throwing a switch, and why a turntable does not turn. No drawing here.
export const thrown = (why, to) => (why ? "There is something standing on the switch." : `Set for ${to}.`);
export const refusals = {
  turning: "It is turning already.", off: "She has to stand on the turntable, with all her wheels on it.",
  cars: "Something stands half on the table. All of it has to be on, or off.", occupied: "Something stands half on the table. All of it has to be on, or off.",
  moving: "Bring her to a stand first.", nowhere: "No other track comes to the table.", there: "It lies there already.",
};
