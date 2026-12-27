// The machine of each kind of car, without drawing or sound.
import * as cable from "./cable.js";
import * as electric from "./electric.js";
import * as horse from "./horse.js";

export const machines = {
  cable: { Car: cable.CableCar, ...cable },
  electric: { Car: electric.ElectricCar, ...electric },
  horse: { Car: horse.HorseCar, ...horse },
};
export const makeMachine = (spec, route) => new machines[spec.kind].Car(spec, route);
