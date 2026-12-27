// The first ten digits of the SHA-256 of some bytes, in the build and in the service worker.
export async function hashOf(data) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return [...digest.subarray(0, 5)].map((v) => v.toString(16).padStart(2, "0")).join("");
}
