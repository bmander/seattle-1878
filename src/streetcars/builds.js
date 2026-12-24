// The model, the book and the voice of each kind of car.
import { engineMaterial, shop } from "../machinery/workshop.js";
import { buildElectric } from "./electricModel.js";
import * as T from "three";

const silent = () => ({ update() {}, strike() {} });
const page = (spec) => [["title", "Title page", `<p>${spec.name}</p>`]];
export const builds = {
  cable: { build: buildElectric, pages: page, sounds: silent },
  electric: { build: buildElectric, pages: page, sounds: silent },
};
