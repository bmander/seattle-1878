// The machine of each kind of car, without drawing or sound.
import * as standin from "./standin.js";

export const machines = {
  cable: { Car: standin.StandIn, ...standin },
  electric: { Car: standin.StandIn, ...standin },
};
export const makeMachine = (spec, route) => new machines[spec.kind].Car(spec, route);
