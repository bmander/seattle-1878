// The balance of a bicycle: how lean and steer go on, each by the other. These are the equations
// of Carvallo and Whipple, of 1897 and 1899, in the form of Meijaard, Papadopoulos, Ruina and
// Schwab, "Linearized dynamics equations for the balance and steer of a bicycle: a benchmark and
// review", Proc. R. Soc. A 463 (2007), appendix A, https://doi.org/10.1098/rspa.2007.1857. Nothing in them knows how to ride. Whoever turns the bar to the
// left falls to the right, and so has to begin a bend to the left with a turn to the right.
const { cos, sin } = Math;

// Bodies that are fixed to each other, as one. Each has a mass, its place x ahead of the rear
// hub and z down from the street, so that what is above it is negative, and its inertia.
export function join(...parts) {
  const m = parts.reduce((a, p) => a + p.m, 0), at = (k) => parts.reduce((a, p) => a + p.m * p[k], 0) / m, x = at("x"), z = at("z");
  const sum = (f) => parts.reduce((a, p) => a + f(p, p.x - x, p.z - z), 0);
  return { m, x, z, xx: sum((p, a, b) => p.xx + p.m * b * b), zz: sum((p, a) => p.zz + p.m * a * a), xz: sum((p, a, b) => p.xz - p.m * a * b) };
}

// base is from hub to hub, trail and tilt those of the steering head, tilt from the vertical.
// Each wheel has a radius r, m, xx across and yy about its axle. body is the frame with the
// rider, and fork all that turns with the bar. The answer has the matrices for [lean, steer]:
// M q″ + v C q′ + (g K0 + v² K2) q = [0, the torque of the hands].
export function whipple({ base: w, trail: c, tilt, rear: R, front: F, body: B, fork: H }) {
  const cs = cos(tilt), sn = sin(tilt), mT = R.m + B.m + H.m + F.m, xT = (B.x * B.m + H.x * H.m + w * F.m) / mT, zT = (-R.r * R.m + B.z * B.m + H.z * H.m - F.r * F.m) / mT;
  const Txx = R.xx + B.xx + H.xx + F.xx + R.m * R.r ** 2 + B.m * B.z ** 2 + H.m * H.z ** 2 + F.m * F.r ** 2;
  const Txz = B.xz + H.xz - B.m * B.x * B.z - H.m * H.x * H.z + F.m * w * F.r;
  const Tzz = R.xx + B.zz + H.zz + F.xx + B.m * B.x ** 2 + H.m * H.x ** 2 + F.m * w ** 2;
  // The front part, about the steering axis.
  const m = H.m + F.m, x = (H.x * H.m + w * F.m) / m, z = (H.z * H.m - F.r * F.m) / m;
  const Axx = H.xx + F.xx + H.m * (H.z - z) ** 2 + F.m * (F.r + z) ** 2;
  const Axz = H.xz - H.m * (H.x - x) * (H.z - z) + F.m * (w - x) * (F.r + z);
  const Azz = H.zz + F.xx + H.m * (H.x - x) ** 2 + F.m * (w - x) ** 2;
  const u = (x - w - c) * cs - z * sn, All = m * u * u + Axx * sn * sn + 2 * Axz * sn * cs + Azz * cs * cs;
  const Alx = -m * u * z + Axx * sn + Axz * cs, Alz = m * u * x + Axz * sn + Azz * cs;
  const mu = (c / w) * cs, SF = F.yy / F.r, ST = R.yy / R.r + SF, SA = m * u + mu * mT * xT, k = cs / w;
  const across = Alx + mu * Txz;
  return {
    mass: mT, x: xT, z: zT, bend: k,
    M: [[Txx, across], [across, All + 2 * mu * Alz + mu * mu * Tzz]],
    C: [[0, mu * ST + SF * cs + Txz * k - mu * mT * zT], [-(mu * ST + SF * cs), Alz * k + mu * (SA + Tzz * k)]],
    K0: [[mT * zT, -SA], [-SA, -SA * sn]],
    K2: [[0, (ST - mT * zT) * k], [0, (SA + SF * sn) * k]],
  };
}
