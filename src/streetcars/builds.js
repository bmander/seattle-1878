// The model, the book and the voice of each kind of car.
import { buildCable } from "./cableModel.js";
import { pages as electricPages } from "./electricBook.js";
import { buildElectric } from "./electricModel.js";
import { sounds as electricSounds } from "./electricSound.js";

const silent = () => ({ update() {}, strike() {} });
const page = (spec) => [["title", "Title page", `<p>${spec.name}</p>`]];
export const builds = {
  cable: { build: buildCable, pages: page, sounds: silent },
  electric: { build: buildElectric, pages: electricPages, sounds: electricSounds },
};
