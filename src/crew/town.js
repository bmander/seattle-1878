// The files of 1878 as numbers for the graphics card, see ../meshes.js.
import { readHill, readMeshes } from "../meshes.js";

export const meshes = (bytes) => readMeshes(bytes);
export const hill = (bytes) => readHill(bytes);
