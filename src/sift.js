import { when } from "./time.js";

// While the years glide past, all is drawn that is there, and the shader chooses.
export const gliding = () => when.now !== when.goal;
