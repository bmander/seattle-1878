import { model } from "../later/fleet/models.js";
import { LEAD } from "../later/fleet/streetcars.js";
// What a car is, from its line and its record in data/later/streetcars.json. The
// machines, their models, books and sounds read this and never the records.
const cloths = { front: "#3c4023", yesler: "#4a1a20", madison: "#5a1f1c", james: "#1f3350" };

export function carSpec(line, record) {
  // What a record wants otherwise, the number above all, it wants of the first car.
  const cars = record.cars.map((name, i) => ({ name, ...model(name, i ? null : record.spec).spec }));
  // Horses go before the first car and count with the length.
  const lead = cars[0].team ? LEAD : 0, places = [];
  let back = lead;
  for (const { long, gap = 0.7 } of cars) {
    places.push(back + long / 2);
    back += long + gap;
  }
  const { number } = cars[0], way = line.name.replace(/ line$/i, "");
  return {
    id: record.id, key: record.id, kind: line.kind, number, line, company: line.company, record,
    name: `${way} ${cars.length > 1 ? "train" : "car"}${number ? ` No.\u00a0${number}` : ""}`,
    cloth: line.cloth ?? cloths[line.id] ?? "#26323c",
    // Metres from the front coupler back to the middle of each car, and of the whole train.
    cars, places, lead, length: back - (cars.at(-1).gap ?? 0.7),
    cable: line.cable ?? {}, electric: line.electric ?? {}, horse: line.horse ?? {},
  };
}
