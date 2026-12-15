"""The gardens below University Street. Dimensions in metres in the town grid."""

from math import pi, cos, sin, tan, radians, hypot
from random import Random

# Full scan coordinates, top-left origin. Y is an assumed lot line or depth.
# These are monocular constraints, never counted as solved control points.
readings = {
    "valley": ("V", 1485, 476, 119),
    "second": ("V", 2150, 497, 111),
    "cottage": ("V", 2225, 533, 70),
    "spring": ("V", 2093, 408, -106),
    "west": ("W", 100, 543, 95),
    "white": ("W", 365, 529, 26),
    "twin": ("W", 432, 528, 80),
    "small": ("W", 669, 661, 207),
    "crown": ("W", 753, 426, 113),
    "elm": ("V", 1950, 327, -58),
}


def rays(photos):
    result = {}
    for label, (letter, u, v, y) in readings.items():
        p = next(p for p in photos if p["letter"] == letter)
        width, height = {"V": (2568, 1438), "W": (2543, 1438)}[letter]
        f = width / (2 * tan(radians(p["fov"] / 2)))
        d = [
            sum(q * a for q, a in zip((u - width / 2, height / 2 - v, f), axis))
            for axis in zip(*p["axes"])
        ]
        result[label] = tuple(
            b + (y - p["cam"][1]) * a / d[1] for a, b in zip(d, p["cam"])
        )
    return result


def tree(t, x, y, h, variant, spread, conifer=False):
    z = t.land(x, y) - 0.18
    t.chunk()
    if h > 2.7:
        radius = min(0.29, h * 0.015)
        t.pole(
            39,
            (x, y, z - 0.3),
            (x, y, z + h * (0.9 if conifer else 0.57)),
            radius,
            0.026,
            5,
        )
        if h > 7:
            t.block(x, y, radius * 1.8, radius * 1.8)
    # Fixed planes with different silhouettes meet at a common trunk.
    for j in range(3 if h > 3 else 2):
        a = x * 0.71 - y * 0.29 + j * pi / (3 if h > 3 else 2)
        w = h * spread * (1 + 0.085 * sin(a * 7))
        dx, dy = cos(a) * w, sin(a) * w
        top = z + h * (1 - 0.053 * j)
        t.face(
            52 if conifer else 53,
            (x - dx, y - dy, z),
            (x + dx, y + dy, z),
            (x + dx, y + dy, top),
            (x - dx, y - dy, top),
            uv=True,
            ao=(variant + j * 3) % 8,
        )
    if not conifer and h > 4:
        t.chunk(x, y, 1)
        for j in range(5):
            a = j * 2.4 + variant
            t.pole(
                39,
                (x, y, z + 0.25 * h),
                (
                    x + 0.43 * w * cos(a),
                    y + 0.43 * w * sin(a),
                    z + h * (0.48 + 0.034 * j),
                ),
                h * 0.007,
                0.016,
                4,
            )
    t.chunk()


def build(t, house, cap):
    N, S, E, W = pi, 0, pi / 2, -pi / 2
    B, F = t.box, t.face
    rng = Random(7719)
    U = rng.uniform
    R = rays(t.survey["photos"])
    first = len(t.footprints)

    def home(anchor, w, d, rise, a, n, paint, porch=0, hip=False):
        x, y, p = (
            t.CP[anchor]
            if isinstance(anchor, int)
            else R[anchor]
            if isinstance(anchor, str)
            else anchor
        )
        X, Y = x - d * sin(a) / 2, y + d * cos(a) / 2
        grade = t.land(X, Y)
        z = max(grade + 0.46, p - rise - n * 3.95)
        house(
            x,
            y,
            p,
            w,
            d,
            z,
            rise,
            a,
            n,
            color=paint,
            porch=porch,
            hip=hip,
            flue=False,
            trim=1 if paint != 1 else 4,
        )
        t.rotate(x, y, a)
        cap(x + w * 0.093, y + d * 0.68, p + U(0.56, 1.16), 0.56)
        if porch:
            # Keep the stair inside the gate on the narrow Second Avenue lots.
            t.chunk(x, y, 1)
            for side in [-1, 1]:
                width = (w - 2.13) * 0.5
                u = x + side * (0.99 + width * 0.5)
                for v in (0.14, 0.89):
                    B(4, u, y - porch + 0.13, z + v, width, 0.098, 0.087)
                B(4, x + side * 0.99, y - porch + 0.13, z, 0.115, 0.119, 1.06)
                t.chunk(x, y, 2)
                nrails = round(width / 0.173)
                for j in range(nrails):
                    B(
                        4,
                        u + width * ((j + 0.5) / nrails - 0.5),
                        y - porch + 0.13,
                        z + 0.17,
                        0.039,
                        0.049,
                        0.72,
                    )
                t.chunk(x, y, 1)
            entry = t.land(*t.transform(x, y - porch))
            available = (
                max(0.12, x + 202.31 - porch)
                if a == W and -201 < x < -190 and y > 66
                else 1.63
            )
            steps = max(1, min(6, round((z - entry) / 0.182)))
            run = min(0.286, available / steps)
            for j in range(steps):
                B(
                    22,
                    x,
                    y - porch - (j + 0.5) * run,
                    z - (j + 2) * 0.18,
                    1.94,
                    run + 0.015,
                    0.18,
                )
            t.chunk()
        # Raking shadow under the projecting fascias and a narrow water table.
        for j in [-1, 1]:
            B(
                5,
                x + j * (w / 2 + 0.105),
                y + d * 0.5,
                p - rise - 0.16,
                0.214,
                d + 0.03,
                0.134,
            )
            B(4, x + j * w / 2, y + d * 0.5, z - 0.08, 0.076, d + 0.09, 0.147)
        t.rotate()

    # Two controls not previously represented. 296 is known here only from AC.
    home(296, 6.8, 10.4, 2.43, W, 1, 2, 1.23)
    home(295, 8.64, 11.6, 2.82, N, 2, 1, 1.42)
    home("valley", 7.2, 9.56, 3.72, N, 1, 2, 1.41)
    home("second", 8.83, 12.3, 3.16, W, 2, 1, 1.05)
    home("cottage", 7.12, 10.6, 2.52, W, 1, 24, 1.12)
    home("spring", 8.6, 10.3, 2.8, N, 2, 2)
    home("west", 8.7, 10.5, 3.64, N, 1, 24, 1.58)
    home("white", 8.82, 12.37, 3.36, N, 2, 1, 1.84)
    home("twin", 8.48, 11.46, 3.96, N, 2, 2, 1.36)
    home("small", 4.88, 7.95, 3.08, N, 1, 1)
    count = len(t.footprints) - first
    # Break up the long blank banks of the two churches with a row of
    # pointed sash windows and an open belfry on each side of the tower.
    for i, sign in [(315, -1), (336, 1)]:
        x, y, p = t.CP[i]
        z = p - 22.2
        for side in (-1, 1):
            for j in range(5):
                u = x - sign * (1.48 + 2.96 * j)
                v = y + side * 5.56

                def lancet(m, r, b, h, offset):
                    f = v + side * offset
                    F(
                        m,
                        (u - r, f, b),
                        (u + r, f, b),
                        (u + r, f, b + h),
                        (u - r, f, b + h),
                        uv=True,
                    )
                    F(m, (u - r, f, b + h), (u + r, f, b + h), (u, f, b + h + r * 1.39))

                lancet(5, 0.87, z + 1.17, 2.93, 0)
                lancet(7, 0.69, z + 1.32, 2.69, 0.025)
                B(4, u, v + side * 0.067, z + 1.25, 0.086, 0.096, 3.74)
                B(4, u, v + side * 0.075, z + 1.06, 2, 0.165, 0.16)
            for j in (-1, 0, 1):
                B(5, x + 0.59 * j, y + side * 1.43, p - 11.93, 0.39, 0.074, 1.31)
            B(1, x - 7.28 * sign, y + side * 5.83, p - 16.58, 16.63, 0.18, 0.24)
    # Boardwalks descend on both sides, with breaks at crossings.
    for side in (-1, 1):
        t.street.walk("Second", side, -28, 43)
        t.street.walk("Second", side, -119, -51)
    t.street.walk("University", 1, -296, -225, 1.27)
    t.street.walk("University", 1, -201, -127, 1.27)
    # Short lengths of fence with deliberate gaps at the gates.
    for side, lo, hi in [
        (1, 67, 69),
        (1, 71, 109.8),
        (1, 112, 127),
        (1, 143, 151),
        (1, 153, 164),
        (-1, 73, 101),
        (-1, 103, 113),
        (-1, 115, 145),
        (-1, 2, 28),
        (-1, 30, 41),
        (1, 1, 24.7),
        (1, 27.3, 42),
        (1, -83, -73),
        (1, -70, -53),
    ]:
        t.street.rail(
            "Second", side, lo, hi, 2 if lo > 0 else 22, "picket" if lo > 0 else "rail"
        )
    for args in [
        (-201, 126, -166, 126),
        (-201, 92, -169, 92),
        (-224, 102, -255, 102),
        (-224, 123, -249, 123),
        (-202, 5, -175, 5),
        (-169, -21, -169, 4),
        (-260, -26, -260, 3),
        (-244, 165, -268, 165),
    ]:
        t.street.panel(*args, 22, "rail")
    t.rotate()
    t.chunk()
    trees = []

    def free(x, y, r):
        if -147 < x and -92 < y < 58:
            return False
        if -71 < x and -111 < y < 115:
            return False
        for (a, b), (u, v), w in t.roads:
            dx = u - a
            dy = v - b
            f = max(0, min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)))
            if hypot(x - a - dx * f, y - b - dy * f) < w + max(0.8, r * 0.32):
                return False
        for a, b, w, d, angle in t.footprints:
            dx = x - a
            dy = y - b
            if (
                abs(dx * cos(angle) + dy * sin(angle)) < w / 2 + r
                and abs(dy * cos(angle) - dx * sin(angle)) < d / 2 + r
            ):
                return False
        return all(hypot(x - u, y - v) > 0.75 * (r + r2) for u, v, r2 in trees)

    def plant(x, y, h, spread, fir=False):
        # The yard between the barn and the photographer is clear in Y.
        # Keep the volunteer growth below the eaves in that sightline.
        if 218 < y < 286 and abs(x - (-75.36 - 0.14 * (y - 217))) < 8.4:
            h = min(h, 1.35 + 0.19 * h)
        tree(t, x, y, h, rng.randrange(8), spread, fir)
        trees.append((x, y, h * spread * 0.64))

    for name in ["crown", "elm"]:
        x, y, z = R[name]
        assert free(x, y, 1.5), name
        plant(x, y, z - t.land(x, y) + 0.35, 0.283 if name == "crown" else 0.405)
    # Orchard rows set across the slope. Leave the cleared fields open.
    for a, b, n, m in [
        (-284, 126, 4, 2),
        (-188, 81, 5, 3),
        (-180, 142, 5, 3),
        (-278, -84, 3, 5),
        (-250, 123, 4, 3),
        (-190, -50, 5, 3),
        (-169, 39, 4, 3),
        (-161, -177, 3, 4),
    ]:
        for i in range(n):
            for j in range(m):
                x = a + i * 5.59 + U(-0.8, 0.8)
                y = b - j * 5.2 + U(-0.71, 0.71)
                if free(x, y, 1.9) and rng.random() > 0.16:
                    plant(x, y, U(3.54, 6.8), U(0.44, 0.65))
    # Uneven groups of volunteer trees and low scrub around the back fences.
    for a, b, r, h, n in [
        (-193, 128, 12, 10, 7),
        (-278, 103, 11, 9, 7),
        (-248, 75, 10, 9, 5),
        (-262, 33, 11, 15, 9),
        (-248, -5, 11, 12, 7),
        (-178, -16, 15, 12, 10),
        (-155, -18, 11, 10, 6),
        (-189, 5, 8, 8, 4),
        (-278, -26, 15, 14, 8),
        (-187, -80, 9, 8, 4),
        (-170, -115, 9, 13, 4),
        (-246, -173, 11, 11, 6),
        (-270, -110, 14, 12, 9),
        (-146, 134, 11, 10, 7),
        (-256, 148, 8, 8, 5),
        (-167, 209, 13, 9, 6),
        (-269, 210, 12, 8, 5),
        (-187, 267, 9, 7, 4),
        (-287, 239, 11, 9, 5),
        (-218, 338, 9, 7, 4),
        (-87, 138, 10, 6, 6),
        (-79, 228, 9, 7, 5),
        (-55, 193, 12, 6, 4),
        (-129, 258, 9, 7, 4),
        (-168, 260, 11, 6, 6),
        (-233, 217, 11, 9, 5),
        (-254, 254, 13, 9, 5),
        (-179, 310, 6, 5, 4),
        (-84, 273, 7, 6, 4),
        (-193, 347, 9, 5, 6),
        (-276, 307, 7, 6, 5),
        (-168, 346, 11, 6, 5),
        (-75, 355, 13, 7, 5),
        (-281, 364, 9, 8, 5),
    ]:
        for j in range(n * 3):
            x = a + U(-r, r)
            y = b + U(-r, r)
            if j < n:
                fir = rng.random() < 0.18
                if free(x, y, 2.23):
                    plant(
                        x,
                        y,
                        U(0.68, 1.24) * h * (1.25 if fir else 1),
                        0.203 if fir else U(0.32, 0.52),
                        fir,
                    )
            elif free(x, y, 0.67):
                plant(x, y, U(0.81, 2.56), U(0.64, 1.02))
    t.chunk()
    # Low growth at the ends of the gardens, in short broken runs.
    for X, Y, n in [
        (-193, 284, 12),
        (-193, 244, 9),
        (-156, 275, 9),
        (-250, 167, 10),
        (-191, 126, 12),
        (-238, 120, 10),
        (-178, 43, 10),
        (-198, 200, 9),
        (-99, 251, 8),
        (-248, 381, 13),
        (-159, 342, 15),
    ]:
        for j in range(n):
            a, b = X + j * 1.14, Y + U(-0.66, 0.66)
            if free(a, b, 0.54):
                plant(a, b, U(0.92, 2.57), U(0.59, 0.93))
    # Retain tree root contact shadows alongside footprint shadows.
    t.garden_shade = trees
    t.slope = dict(
        first=first,
        homes=count,
        sheds=len(t.footprints) - first - count,
        plants=len(trees),
        rays=R,
    )
    print(t.slope, flush=True)
