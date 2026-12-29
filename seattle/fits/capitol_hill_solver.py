"""The solver behind fit_capitol_hill.py: several photographs that share buildings, solved together.

A mark is (letter, building, corner, place, (u, v), held). The place is a function of the sizes and gives x, y and z
in metres of the walk. A pixel may have None for the half that the picture does not give. Marks that are held take no
part and only test the result. `also` takes the cameras and the sizes and gives further misses, each in units of its own doubt. Every building may stand beside its place on the map by about `STRAY` metres, the same
in all photographs. A building that no map has gets its place from the sizes and a stray of nothing.
"""

import numpy as np
from scipy.optimize import least_squares

from seattle.free_camera import project

STRAY = 0.6


class Fit:
    def __init__(self, cameras, sizes, marks, scans, stray=None, lens=None, also=None):
        self.cameras, self.guess, self.marks, self.scans = cameras, sizes, marks, scans
        self.stray, self.lens, self.also = stray or {}, lens or {}, also
        self.letters, self.names = list(cameras), list(sizes)
        self.houses = list(dict.fromkeys(m[1] for m in marks))

    def split(self, q):
        n, m = 7 * len(self.letters), len(self.names)
        cams = {k: q[7 * i : 7 * i + 7] * [1, 1, 1, 1, 1, 1, 1000] for i, k in enumerate(self.letters)}
        return cams, dict(zip(self.names, q[n : n + m])), dict(zip(self.houses, q[n + m :].reshape(-1, 2)))

    def place(self, mark, sizes, moves):
        return np.array(mark[3](sizes), float) + [*moves[mark[1]], 0]

    def misses(self, q, held=False):
        """Pixels at 900 wide, across and down, for every mark that is in the fit, or for those kept out."""
        cams, sizes, moves = self.split(q)
        out = []
        for m in self.marks:
            if bool(m[5]) != held:
                continue
            size = self.scans[m[0]]
            seen = project(cams[m[0]], self.place(m, sizes, moves), size)[0]
            out.append([0 if w is None else (s - w) * 900 / size[0] for s, w in zip(seen, m[4])])
        return np.array(out).reshape(-1, 2)

    def errors(self, q):
        views, sizes, moves = self.split(q)
        cams = q[: 7 * len(self.letters)].reshape(-1, 7)
        soft = [(sizes[k] - a) / b for k, (a, b) in self.guess.items()]
        soft += [d / self.stray.get(h, STRAY) for h, move in moves.items() for d in move]
        for k, p in zip(self.letters, cams):
            soft.append(p[5] / 0.02)  # roll
            if k in self.lens:
                soft.append((p[6] * 1000 - self.lens[k][0]) / self.lens[k][1])
        if self.also:
            soft += self.also(views, sizes)
        return np.r_[self.misses(q).ravel() / 1.5, soft]

    def solve(self):
        start = np.r_[
            np.concatenate([np.array(p, float) / [1, 1, 1, 1, 1, 1, 1000] for p in self.cameras.values()]),
            [a for a, _ in self.guess.values()],
            np.zeros(2 * len(self.houses)),
        ]
        self.found = least_squares(self.errors, start, loss='soft_l1', f_scale=2, x_scale='jac', max_nfev=600)
        q, j = self.found.x, self.found.jac
        self.q, self.dev = q, np.sqrt(np.abs(np.diag(np.linalg.pinv(j.T @ j))))
        self.cams, self.sizes, self.moves = self.split(q)
        return self

    def report(self):
        for i, k in enumerate(self.letters):
            p, d = self.cams[k], self.dev[7 * i : 7 * i + 7]
            wide = np.degrees(2 * np.arctan(self.scans[k][0] / 2 / p[6]))
            print(f'{k} at {p[:3].round(1)} ± {d[:3].round(1)}, yaw {np.degrees(p[3]):.1f} tilt {np.degrees(p[4]):.1f} roll {np.degrees(p[5]):.1f}, lens {wide:.1f}')
            for held in (False, True):
                some = [m for m in self.marks if bool(m[5]) == held]
                miss = [(float(np.hypot(*e)), f'{m[1]} {m[2]}', e.round(1).tolist()) for m, e in zip(some, self.misses(self.q, held)) if m[0] == k]
                if miss:
                    size = [a for a, *_ in miss]
                    print(f"   {'held back' if held else 'fitted'}: {len(miss)}, middle {np.median(size):.1f}, rms {np.sqrt(np.mean(np.square(size))):.1f} px at 900 wide")
                    for a, name, e in sorted(miss, reverse=True)[: None if held else 9]:
                        print(f'      {a:5.1f}  {name} {e}')
        first = 7 * len(self.letters)
        print('   ' + ', '.join(f'{k} {v:.2f}±{d:.2f}' for (k, v), d in zip(self.sizes.items(), self.dev[first:])))
        print('   ' + ', '.join(f'{h} {m.round(1).tolist()}' for h, m in self.moves.items()))
