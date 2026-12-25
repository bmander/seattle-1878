import { gunzipSync } from "fflate";

// Where a file of the walk is. The version keeps an old copy from being used after a change.
export function address(url) {
  const version =
    url === "grounds.bin" ? "third3" : (url.startsWith("coast/") || url==="distance/beacon.gz") ? "yard2" : "";
  return version ? url + "?v=" + version : url;
}
// A file of the walk, unpacked. Some servers have already unpacked it.
export async function bytes(url, signal) {
  // The opening has asked for the first files long ago.
  const early = await globalThis.overture?.take(address(url))?.catch(() => null);
  return unzipped(early ?? await load(url, signal));
}
async function unzipped(a) {
  if (a[0] !== 31) return a;
  // The browser does it beside the page.
  if (globalThis.DecompressionStream) return new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return gunzipSync(a);
}
async function load(url, signal) {
  const r = await fetch(address(url), { signal });
  if (!r.ok) throw Error(url + " missing");
  return new Uint8Array(await r.arrayBuffer());
}
