// The model, the book and the voice of each kind of car.
import { pages as cablePages } from "./cableBook.js";
import { buildCable } from "./cableModel.js";
import { sounds as cableSounds } from "./cableSound.js";
import { buildElectric } from "./electricModel.js";

const silent = () => ({ update() {}, strike() {} });
const page = (spec) => [["title", "Title page", `<p>${spec.name}</p>`]];
export const builds = {
  cable: { build: buildCable, pages: cablePages, sounds: cableSounds },
  electric: { build: buildElectric, pages: page, sounds: silent },
};
