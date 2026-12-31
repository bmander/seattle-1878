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
// The share that is done of something of which more can still turn up.
export const countdown = (most = 1) => (left) => 1 - left / (most = Math.max(most, left));

// tell(share, text) hears how far a visit is, whenever that changes. Neither the ring nor the
// stages go back.
export function stages(tell) {
  let now = 0, share = 0, words = STAGES.files[1], told = null;
  const shaders = countdown(), pieces = countdown();
  function show(text) {
    if (told === share + text) return;
    told = share + text;
    tell(share, text);
  }
  // What goes on now, how much of it is done, and words that hold for this one time.
  function doing(name, part = 0, text = null) {
    const at = names.indexOf(name);
    if (at < now) return;
    if (at > now) words = STAGES[name][1];
    now = at;
    const before = names.slice(0, at).reduce((sum, other) => sum + STAGES[other][0], 0);
    share = Math.max(share, (before + STAGES[name][0] * part) / all);
    show(text ?? words);
  }
  return {
    doing,
    // Other words for the same stage, until the next: a text, or the name of a stage that has them.
    says: (text) => show(words = STAGES[text]?.[1] ?? text),
    // How much the graphics card still has to do before the first picture.
    card: (left) => doing("card", shaders(left)),
    // The town around the open scene. Its parts come in another order in another year.
    town({ raised, grown, furnished, ready, left }) {
      const part = 0.1 * raised + 0.25 * grown + 0.45 * (grown ? pieces(left) : 0) + 0.1 * furnished + 0.1 * ready;
      doing("town", part, grown && left ? `Streets and houses, ${left} to go` : null);
    },
  };
}
