import { gunzipSync } from "fflate";

// Where a file of the walk is. The version keeps an old copy from being used after a change.
// One for all that build.mjs packs, since a change to repack.js changes all of it.
export function address(url) {
  const version =
    /^(grounds\.bin|(coast|distance|first)\/.*(bin|gz))$/.test(url) ? "yard7" : "";
  return version ? url + "?v=" + version : url;
}
// A file of the walk, unpacked. Some servers have already unpacked it.
export async function bytes(url, signal) {
  return unzipped(await packed(url, signal));
}
// The same as it was sent, for somebody else to unpack.
export async function packed(url, signal, priority) {
  return await early(url) ?? load(url, signal, priority);
}
// The entry has asked for the first files long ago. Null for one that it has not.
export const early = async (url) => await globalThis.overture?.take(address(url))?.catch(() => null) ?? null;
export async function unzipped(a) {
  if (a[0] !== 31) return a;
  // The browser does it beside the page.
  if (globalThis.DecompressionStream) return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return gunzipSync(a);
}
async function load(url, signal, priority) {
  const r = await fetch(address(url), { signal, priority });
  if (!r.ok) throw Error(url + " missing");
  return new Uint8Array(await r.arrayBuffer());
}
// A picture of the walk. The browser unpacks it beside the page as well.
export const picture = async (url) => createImageBitmap(new Blob([await bytes(url)]), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
