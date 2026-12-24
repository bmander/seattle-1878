// ?off=depth,size leaves out what makes the walk faster, to compare on one machine.
// docs/development.md lists the names.
const names = new Set((new URLSearchParams(globalThis.location?.search).get("off") ?? "").split(","));
export const off = (name) => names.has(name);
