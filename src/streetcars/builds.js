// The model, the book and the voice of each kind of car.
import { pages as cablePages } from "./cableBook.js";
import { buildCable } from "./cableModel.js";
import { sounds as cableSounds } from "./cableSound.js";
import { pages as electricPages } from "./electricBook.js";
import { buildElectric } from "./electricModel.js";
import { sounds as electricSounds } from "./electricSound.js";
import { pages as horsePages } from "./horseBook.js";
import { buildHorse } from "./horseModel.js";
import { sounds as horseSounds } from "./horseSound.js";

export const builds = {
  cable: { build: buildCable, pages: cablePages, sounds: cableSounds },
  electric: { build: buildElectric, pages: electricPages, sounds: electricSounds },
  horse: { build: buildHorse, pages: horsePages, sounds: horseSounds },
};
