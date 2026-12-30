// ?off=depth,size leaves out what makes the walk faster, to compare on one machine.
// docs/development.md lists the names.
const asked = new URLSearchParams(globalThis.location?.search), names = (key) => new Set((asked.get(key) ?? "").split(","));
const without = names("off"), added = names("on");
export const off = (name) => without.has(name);
// ?on=order tries what is not known to make it faster everywhere.
export const on = (name) => added.has(name);
