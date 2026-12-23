"""North gables, Union Street. Pixels are measured on the complete scans."""

import numpy as np
from scipy.optimize import least_squares
from seattle.fits.fit_denny import points
from seattle.viewfinder import photos, project

WIDTH = {"X": 1600, "Y": 1200, "U": 2342}
# Visible peak, left & right eaves, then the opposite end of the ridge
# if unobscured. U is later and used only for the surviving roof outline.
PICKS = {
    160: {
        "X": ((340, 429), (319, 457), (360, 460), (389, 426)),
        "Y": ((384, 523), (334, 570), (433, 577), (410, 521)),
        "U": ((954, 795), (917, 830), (992, 831), None),
    },
    161: {
        "X": ((254, 423), (229, 457), (278, 456), (307, 421)),
        "Y": ((193, 505), (139, 562), (244, 568), (228, 506)),
        "U": ((827, 786), (791, 825), (866, 825), None),
    },
}


def solve():
    fits = {}
    for i, views in PICKS.items():

        def residual(params):
            w, rise, depth = params
            errors = []
            for label, (peak, left, right, end) in views.items():
                # Compare local roof vectors. Absolute image registration at the
                # control can differ by several pixels between exposures.
                def delta(offset):
                    return (
                        (project(label, points[i] + offset, 900) - project(label, points[i], 900))
                        * WIDTH[label]
                        / 900
                    )

                for side, pick in [(1, left), (-1, right)]:
                    errors.append(
                        delta([side * (w / 2 + 0.32), 0, -rise - 0.13])
                        - (np.subtract(pick, peak))
                    )
                if end:
                    errors.append(delta([0, -depth - 0.53, 0]) - np.subtract(end, peak))
            return np.array(errors).ravel()

        fit = least_squares(residual, [6.0, 3.0, 8.0], loss="soft_l1", f_scale=3)
        fits[i] = tuple(fit.x)
        if __name__ == "__main__":
            print(
                i,
                "wall width, rise, length (m)",
                fit.x.round(2),
                "local RMS per axis (px)",
                round(np.sqrt(np.mean(fit.fun**2)), 2),
            )
    return fits


# Other ridge marks in Y lack stereo correspondences. Keep their assumed
# depths explicit, independent of the two Viewfinder control points.
SHEDS = {
    "barn": (635, 523, 217),
    "east": (225, 592, 234.35),
    "middle": (287, 574, 226),
    "west": (438, 586, 226),
}


def sheds():
    result = {}
    p = photos["Y"]
    for name, (u, v, y) in SHEDS.items():
        ray = (
            np.array(
                [u - 600, 600 / p["aspect"] - v, 600 / np.tan(np.radians(p["fov"] / 2))]
            )
            @ p["axes"]
        )
        result[name] = np.array(p["cam"]) + ray * ((y - p["cam"][1]) / ray[1])
    return result


if __name__ == "__main__":
    solve()
    for k, v in sheds().items():
        print(k, v.round(2))
