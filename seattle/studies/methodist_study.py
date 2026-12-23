"""Estimate a local camera for Seattle Public Library 15012 (Curtis copy).

Run with NumPy and SciPy. Pixel picks refer to public/survey/methodist/2216.jpg
at 1050 x 856. This is a registration to the reconstruction. The architectural
dimensions and parsonage positions are hypotheses, not new Viewfinder points.
"""
from math import atan, cos, degrees, sin

import numpy as np
from scipy.optimize import least_squares


def observations():
    # X, Y, Z in the walking scene, then image u, v and approximate
    # uncertainty (pixels). Allow for the projecting eaves and stair.
    x, y = -200.513, -445.407  # Viewfinder 332
    half, top = 1.48, -27.91
    # Front edge taken from the baked S218 footprint.
    front = -202.38268
    return [
        (x, y, -19.99, 683, 27, 6),  # finial
        (x, y, top, 684, 250, 9),
        (x-half, y+half, top, 705, 255, 6),
        (x+half, y+half, top, 625, 257, 6),
        (x-half, y-half, top, 749, 260, 6),
        (x-half, y+half, top-2.73, 704, 330, 8),
        (front, y, -31.08, 737, 341, 7),  # gable and west front
        (front, y+3.84, -33.45, 681, 420, 6),
        (front, y+3.84, -37.62, 681, 547, 7),
        (front, y, -37.62, 729, 543, 5),
        (-199.89, -430.21, -29.33, 496, 234, 9),  # S497 roof and porch
        (-199.57, -426.95, -32.81, 422, 367, 10),
        (-201.39, -425.37, -33.13, 435, 433, 12),
        (-201.39, -425.37, -35.76, 435, 544, 12),
        (-209.5, -422.4, -38.0, 704, 648, 15),  # street corner
    ]


def residuals(camera):
    x, y, z, yaw, pitch, focal, centre = camera
    errors = []
    for X, Y, Z, u, v, uncertainty in observations():
        along = (X-x)*cos(yaw) + (Y-y)*sin(yaw)
        right = (X-x)*sin(yaw) - (Y-y)*cos(yaw)
        up = (Z-z)*cos(pitch) - along*sin(pitch)
        depth = along*cos(pitch) + (Z-z)*sin(pitch)
        errors.extend([(525 + right*focal/depth - u)/uncertainty,
                       (centre - up*focal/depth - v)/uncertainty])
    # A near-level camera with possible vertical lens shift or print crop.
    return errors + [(pitch-.07)/.045, (focal-1440)/350, (centre-525)/125, (z+36.5)/1.3]


if __name__ == "__main__":
    fit = least_squares(residuals, [-229, -401, -36.5, -1.12, .07, 1440, 525])
    if not fit.success:
        raise RuntimeError(fit.message)
    x, y, z, yaw, pitch, focal, centre = fit.x
    print("Camera position (m)", x, y, z)
    print("Yaw from east, pitch, horizontal field (degrees)",
          degrees(yaw), degrees(pitch), degrees(2*atan(525/focal)))
    print("Vertical principal point (px)", centre)
    weights = np.array([row[-1] for row in observations()])
    offsets = fit.fun[:-4].reshape(-1, 2) * weights[:, None]
    print("Image offsets by pick (px)\n", offsets.round(1))
    print("Median radial offset (px)", np.median(np.linalg.norm(offsets, axis=1)))
