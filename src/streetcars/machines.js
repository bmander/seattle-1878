// The machine of each kind of car, without drawing or sound.
import * as electric from "./electric.js";
import * as standin from "./standin.js";

export const machines = {
  cable: { Car: standin.StandIn, ...standin },
  electric: { Car: electric.ElectricCar, ...electric },
};
export const makeMachine = (spec, route) => new machines[spec.kind].Car(spec, route);
