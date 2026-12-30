// What a visit waits for until the walk answers at once, in its order: the part of the ring that
// each takes, and what stands beside it meanwhile. The bytes are only the first of it.
export const STAGES = {
  files: [20, "Downloading the town"],
  unpack: [5, "Unpacking the town"],
  ground: [10, "Shaping the hills and the bay"],
  houses: [10, "Raising the houses of 1878"],
  card: [15, "Preparing the graphics card"],
  town: [35, "Laying out the town"], // From here on the walk shows.
  rest: [5, "Settling the scene"],
};
const names = Object.keys(STAGES), all = Object.values(STAGES).reduce((sum, [part]) => sum + part, 0);

// tell(share, text) hears how far a visit is. Gives doing(name, share, text): what goes on now, how
// much of it is done, and words of its own for it. Neither the ring nor the stages go back.
export function stages(tell) {
  let now = 0, share = 0;
  return (name, part = 0, text = STAGES[name][1]) => {
    const at = names.indexOf(name), before = names.slice(0, at).reduce((sum, other) => sum + STAGES[other][0], 0);
    if (at < now) return;
    now = at;
    share = Math.max(share, (before + STAGES[name][0] * Math.min(1, Math.max(0, part))) / all);
    tell(share, text);
  };
}
