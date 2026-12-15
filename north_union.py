"""Union Street just north of the university. Distances in survey metres."""

from math import ceil
from random import Random
from residences import Front, N, E, W, shell
from fit_union import solve, sheds
from middle_distance import tree


def kitchen(f, w, d, z, top, paint):
    # A low roof crosses the north wall below the visible attic sash.
    t = f.t
    f.start()
    f.block(0, d / 2, w, d)
    e = top - 0.64
    f.b(paint, 0, d / 2, z - 2, w, d, e - z + 2, 20)
    f.face(
        15,
        (-w / 2 - 0.22, -0.26, e),
        (w / 2 + 0.22, -0.26, e),
        (w / 2 + 0.22, d, top),
        (-w / 2 - 0.22, d, top),
    )
    f.b(4, 0, -0.211, e - 0.13, w + 0.5, 0.119, 0.132)
    for s in [-1, 1]:
        x = s * w / 2
        f.face(paint, (x, 0, e - 0.01), (x, d, e - 0.01), (x, d, top))
        a = x + 0.17 * s
        f.face(4, (a, -0.23, e), (a, d, top), (a, d, top - 0.16), (a, -0.23, e - 0.16))
        f.b(4, x, -0.025, z, 0.13, 0.08, e - z - 0.08)
    f.window(-0.54, z + 0.9, 1.24, 1.07, int(paint == 2), cols=3, hood=False)
    f.start(1)
    f.b(16, 0, -0.054, z - 0.18, w + 0.03, 0.123, 0.2)
    f.b(4, 0, -0.097, z + 0.01, w + 0.12, 0.17, 0.082)
    # A stave barrel sits below the drip edge. Keep the side passage open.
    u = w / 2 - 0.48
    b = t.land(*f.xy(u, -0.43))
    f.line(22, (u, -0.43, b - 0.06), (u, -0.43, b + 0.48), 0.302, 0.356, 14)
    f.line(22, (u, -0.43, b + 0.48), (u, -0.43, b + 0.92), 0.356, 0.31, 14)
    f.line(5, (u, -0.43, b + 0.918), (u, -0.43, b + 0.922), 0.284, None, 14)
    for h, r in [(0.12, 0.333), (0.37, 0.358), (0.63, 0.355), (0.81, 0.334)]:
        f.line(16, (u, -0.43, b + h), (u, -0.43, b + h + 0.043), r, None, 14)
    f.block(u, -0.43, 0.57, 0.57)
    door = f.offset(w / 2, d / 2, E)
    door.start()
    door.b(5, 0, -0.052, z, 1.06, 0.114, 2.08)
    door.start(1)
    for j in range(6):
        door.b(22, (j - 2.5) * 0.155, -0.13, z, 0.15, 0.069, 2.01, 19 + j % 3)
    for h in [0.25, 1.69]:
        door.b(16, 0, -0.18, z + h, 0.905, 0.07, 0.117)
    door.line(16, (-0.37, -0.18, z + 0.34), (0.37, -0.18, z + 1.76), 0.056, None, 4)
    door.steps(0, 0, z, 1.19)


def cottage(t, i, dims):
    x, y, p = t.CP[i]
    w, r, d = dims
    west = i == 160
    e = p - r
    z = -14.48 if west else -13.99
    paint = 1 if west else 2
    n, l, s, right = shell(Front(t, x, y, N), w, d, z, e, p, paint, 4)
    n.window(
        0,
        e + 0.08,
        0.819 if west else 0.91,
        1.48 if west else 1.79,
        cols=3,
        rows=4,
        hood=False,
    )
    # X shows the west wall, Y resolves the sash above the lean-to.
    kitchen(
        n.offset(0.13 if west else -0.22, -3.32 if west else -4.06),
        w - 0.86,
        3.32 if west else 4.06,
        z - 0.13,
        e - 0.21,
        paint,
    )
    for u in [-2.42, 0.88] if west else [-2.51, 0.03, 2.62]:
        l.window(u, z + 0.68, 0.79, 1.66, int(u > 0.7 and west), cols=3)
    for u in [-2.47, 0.14, 2.43] if west else [-1.54, 2.17]:
        right.window(u, z + 0.67, 0.8, 1.68, int(u < 0 and not west), cols=3)
    s.window(
        0, e + 0.09, 0.78, 1.43 if west else 1.63, int(not west), cols=3, hood=False
    )
    if west:
        s.door(-1.42, z, glass=True)
        for u in [0.28, 1.69]:
            s.window(u, z + 0.68, 0.77, 1.65, int(u < 1), cols=3)
        s.steps(-1.42, 0, z, 1.51)
        # Small bracketed weather hood over the shallow stoop.
        s.start(1)
        s.face(
            15,
            (-2.4, 0, z + 2.97),
            (-0.44, 0, z + 2.97),
            (-0.44, -0.85, z + 2.59),
            (-2.4, -0.85, z + 2.59),
        )
        s.b(4, -1.42, -0.79, z + 2.45, 1.96, 0.105, 0.15)
        for u in [-2.26, -0.58]:
            s.line(4, (u, 0, z + 2.9), (u, -0.77, z + 2.52), 0.084, None, 4)
            s.line(4, (u, 0, z + 2.03), (u, -0.72, z + 2.53), 0.06, None, 4)
    else:
        s.door(0, z)
        for u in [-1.84, 1.84]:
            s.window(u, z + 0.7, 0.808, 1.64, int(u > 0), cols=3)
        s.gallery(0, z, w - 0.3, 1.016, 2.59, 3)
    n.flue(0.42 if west else -0.39, d * 0.67, p + 0.58)
    return x - 1.42 if west else x


def barn(t, ridge, w, d, rise, angle, large=False, low=False):
    x, y, p = ridge
    f = Front(t, x, y, angle)
    z = t.land(*f.xy(0, d / 2)) + 0.11
    e = p - rise
    f.block(0, d / 2, w, d, True)
    f.b(22, 0, d / 2, z - 1, w, d, e - z + 1, 19)
    for side in [-1, 1]:
        a = side * (w / 2 + 0.23)
        f.face(
            15,
            (0, -0.24, p),
            (0, d + 0.24, p),
            (a, d + 0.24, e - 0.1),
            (a, -0.24, e - 0.1),
        )
        f.b(16, a, d / 2, e - 0.22, 0.109, d + 0.51, 0.124)
    walls = [
        f,
        f.offset(w / 2, d / 2, E),
        f.offset(0, d, N),
        f.offset(-w / 2, d / 2, W),
    ]
    for i, q in enumerate(walls):
        length = d if i % 2 else w
        q.start()
        if not i % 2:
            q.face(22, (-w / 2, 0, e), (w / 2, 0, e), (0, 0, p), ao=20)
            for a in [-w / 2 - 0.23, w / 2 + 0.23]:
                q.line(16, (a, -0.22, e - 0.15), (0, -0.22, p - 0.07), 0.087, None, 4)
        q.start(1)
        count = ceil(length / 0.32)
        for k in range(count):
            a = length * ((k + 0.5) / count - 0.5)
            h = e if i % 2 else e + rise * (1 - abs(a) * 2 / w)
            q.b(
                22,
                a,
                -0.029,
                z - 0.38,
                length / count - 0.008,
                0.076,
                h - z + 0.36,
                15 + (k * 31 + i * 7) % 10,
            )
            q.b(
                23,
                a - 0.5 * length / count,
                -0.071,
                z - 0.38,
                0.046,
                0.071,
                h - z + 0.33,
                19,
            )
        q.b(16, 0, -0.084, z - 0.05, length, 0.075, 0.178)
    # Keep the tall plank end closed toward Y. Doors open into the yard.
    door = walls[0 if low else 2 if large else 3]
    door.start()
    width = 1.13 if low else 2.74 if large else 1.99
    high = 1.79 if low else 2.88 if large else 2.04
    door.b(5, 0, -0.13, z, width + 0.2, 0.1, high + 0.1)
    door.start(1)
    for side in [-1, 1]:
        u = side * width / 4
        for k in range(6):
            door.b(
                22,
                u + (k - 2.5) * width / 12,
                -0.18,
                z,
                width / 12 - 0.012,
                0.053,
                high,
                13 + k % 4,
            )
        for h in [0.23, high - 0.38]:
            door.b(20, u, -0.226, z + h, width * 0.48, 0.06, 0.128)
            door.b(5, u * 1.56, -0.263, z + h + 0.04, 0.52, 0.035, 0.044)
        door.line(
            20,
            (1.92 * u, -0.224, z + 0.28),
            (0.11 * u, -0.224, z + high - 0.31),
            0.077,
            None,
            4,
        )
    if large:
        door.window(0, z + 3.52, 1.08, 1.44, 0, 22, 16, 3, 4, False)
        walls[1].window(-1.54, z + 1.42, 0.89, 0.88, 0, 22, 16, 3, 2, False)


def corner(t):
    # Compact gable with paired round vents in X, about (673,440).
    n, l, s, r = shell(
        Front(t, -100.21, 201.45, N), 5.83, 5.49, -15.74, -12.22, -9.86, 2
    )
    for u in [-0.76, 0.76]:
        n.start()
        n.line(4, (u, -0.03, -11.37), (u, -0.095, -11.37), 0.229, None, 12)
        n.line(5, (u, -0.098, -11.37), (u, -0.102, -11.37), 0.17, None, 12)
    for q in [n, l, s, r]:
        for u in [-1.29, 1.29]:
            if q == r and u > 0:
                q.door(u, -15.74)
                q.steps(u, 0, -15.74, 1.42)
            else:
                q.window(u, -15, 0.79, 1.96, int(u > 0 and q == s), cols=3)
    s.window(0, -12, 0.75, 1.26, hood=False)
    n.flue(0.28, 3.17, -9.14)


def build(t):
    first = len(t.footprints)
    dims = solve()
    a, b = [cottage(t, i, dims[i]) for i in (160, 161)]
    corner(t)
    ridges = sheds()
    barn(t, ridges["barn"], 4.41, 6.57, 2.15, N, True)
    barn(t, ridges["middle"], 4.32, 5.45, 1.61, E)
    barn(t, ridges["west"], 3.92, 5.18, 1.55, E)
    barn(t, ridges["east"], 4.63, 5.04, 1.63, N)
    # Small low gable on the far side of the road in X. The roof
    # boards project 24 cm beyond the end wall in the local frame.
    from fit_crossing import solve as fit_gable
    peak, w, d, h, residual = fit_gable()
    assert residual < 1.0
    ridges["crossing"] = peak
    barn(t, peak - [0, .24, 0], w, d, h, N, low=True)
    t.rotate()
    t.chunk()
    return dict(
        first=first,
        count=len(t.footprints) - first,
        ridges={k: list(v) for k, v in ridges.items()},
        gates=[a, b],
    )


def gardens(t):
    st = t.street
    a, b = t.north["gates"]
    st.walk("Union", 1, -104, -27, 1.36)
    st.boards(*st.edge("Third", 1, 196, 8.59), *st.edge("Union", 1, -104, 8.59), 1.36)
    for x, u in [
        (-104.48, -89.2),
        (-87.7, -80.2),
        (-76.9, -69.3),
        (-69.3, a - 0.88),
        (a + 0.88, -53.58),
        (-51.44, b - 0.89),
        (b + 0.89, -36),
    ]:
        st.rail(
            "Union",
            1,
            x,
            u,
            2 if x >= -69.3 or x < -80 else 22,
            "rail" if -80 <= x < -69.3 else "picket",
            1.09,
        )
    for x in (a, b, -52.51):
        st.boards(*st.edge("Union", 1, x, 9.26), x, 195.67 if x != b else 196.06, 1.16)
    for x in (-69.3, -36):
        st.panel(*st.edge("Union", 1, x), x, 213.42, 22, "rail", 1.17)
    st.panel(-92, 218, -79, 218, 22, "rail")
    st.panel(-68, 221.4, -55.25, 221.4, 22, "rail")
    st.panel(-50.72, 221.4, -37, 221.4, 22, "rail")
    # Across Union, a pale boundary fence and a return running up the slope.
    st.rail("Union", -1, -79, -68)
    st.rail("Union", -1, -65.54, -27)
    st.panel(*st.edge("Union", -1, -27), -27, 143)
    st.panel(*st.edge("Union", -1, -79), -79, 150, 22, "rail")
    t.rotate()
    rng = Random(614)
    # Young fruit trees with undergrowth along the fence and cleared yards.
    for i, (x, y, h) in enumerate(
        [
            (-67, 199, 5.45),
            (-66, 204, 4.74),
            (-67, 209, 5.94),
            (-38.8, 199, 5.69),
            (-39.5, 206, 5.24),
            (-41, 217, 6.14),
            (-82, 198, 7.96),
            (-87, 218, 6.6),
            (-32, 161, 7.53),
            (-50, 167, 3.74),
            (-58, 163, 5.46),
            (-33, 149, 5.27),
            (-48, 144, 6.16),
            (-46, 149, 4.36),
            (-34, 236, 11.9),
            (-27, 239, 9.67),
        ]
    ):
        tree(t, x, y, h, i % 8, 0.42 if i < 14 else 0.205, i >= 14)
        t.garden_shade.append((x, y, h * 0.3))
    for x, y, dx, dy, n in [
        (-63, 196.1, 1.2, 0, 3),
        (-49.25, 210.44, 1.07, 0.08, 4),
        (-59, 208.04, 1.13, -0.06, 4),
        (-60.65, 212, 0.03, 1.03, 6),
        (-44.24, 214, 0.03, 1.15, 5),
        (-43, 196.2, 1.31, 0, 5),
        (-68.45, 198, 0, 1.39, 10),
        (-37, 196, 0, 1.25, 11),
        (-74, 172.4, 1, 0, 6),
        (-64, 173, 1, 0, 12),
        (-49, 173, 1.26, 0, 16),
        (-28, 144, 0.04, 1.23, 19),
        (-64, 220, 1.1, 0, 7),
        (-47, 220, 1.13, 0, 9),
        (-86, 196, 1.08, 0, 5),
    ]:
        for j in range(n):
            if rng.random() < 0.22:
                continue
            u = x + dx * j + rng.uniform(-0.41, 0.41)
            v = y + dy * j + rng.uniform(-0.33, 0.33)
            h = rng.uniform(0.59, 1.81)
            tree(t, u, v, h, rng.randrange(8), rng.uniform(0.64, 0.85))
            t.garden_shade.append((u, v, h * 0.5))
    # Chopped wood, stacked between stakes by the two rear kitchens.
    for x, y in [(-63.51, 206.4), (-43.39, 209.86)]:
        t.chunk(x, y, 2)
        z = t.land(x, y)
        for side in [-1, 1]:
            t.pole(
                22,
                (x, y + 1.11 * side, z - 0.27),
                (x, y + 1.13 * side, z + 1.18),
                0.059,
                None,
                4,
            )
        for k in range(5):
            for j in range(11 - k):
                u = y + (j - 5 + k / 2) * 0.184
                v = z + 0.1 + 0.157 * k
                r = rng.uniform(0.083, 0.106)
                a = x + rng.uniform(0.29, 0.41)
                t.pole(39, (x - 0.36, u, v), (a, u, v), r, None, 6)
                t.pole(20, (a, u, v), (a + 0.011, u, v), 0.91 * r, None, 6)
                t.pole(20, (x - 0.37, u, v), (x - 0.36, u, v), 0.91 * r, None, 6)
    t.chunk()
