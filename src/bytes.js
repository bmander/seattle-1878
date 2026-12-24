import { gunzipSync } from "fflate";

// A file of the walk, unpacked. Some servers have already unpacked it.
export async function bytes(url, signal) {
  const version =
    url === "grounds.bin" ? "third2" : (url.startsWith("coast/") || url==="distance/beacon.gz") ? "yard1" : "";
  const r = await fetch(version ? url + "?v=" + version : url, { signal });
  if (!r.ok) throw Error(url + " missing");
  const a = new Uint8Array(await r.arrayBuffer());
  return a[0] === 31 ? gunzipSync(a) : a;
}
