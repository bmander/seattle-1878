"""The scenery of the studio where E. M. Sammis photographed Chief Seattle, from four portraits.

The same wall, rail, skirting, curtain, carpet and pedestal stand behind Chief Seattle, David
Maynard and two women whose names are not known. Each picture has its own camera, and the pedestal
stands elsewhere in each. The sizes of the wall and of the pedestal are the same in all four.

    python3 -m seattle.fits.fit_studio            shows the fit
    python3 -m seattle.fits.fit_studio --write    stores it in data/studio.json

x runs to the right along the wall, y through the wall away from the camera, z up from the floor.
Nothing in the pictures has a known length. The scale comes from the sitters: their eyes are 63 mm
apart in the middle of grown people, and those of the two who stand are at a usual height. All four
pictures are cartes de visite, so they are taken to be made with one lens, cut a little differently.
"""
import json, sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

OUT = Path(__file__).resolve().parents[2] / "data/studio.json"
EYES = 0.063

# Points on the scans, in pixels. The lines are on the wall: the edges of the rail and the skirting.
# Corners of the pedestal: n the near one, r the one to its right, at the top and the foot of the
# border above (t, b), at the top of the border below (c) and at the floor (f).
# feet is on the floor below the eyes, and lean says how far the eyes are behind or before it.
VIEWS = {
    "seattle": dict(size=(570, 875), who="Chief Seattle", scan="pauldorpat.com, 2011",
        rail_top=[(100, 308), (230, 310), (440, 312.5)], rail_foot=[(150, 351), (220, 352.5), (470, 354)],
        skirting=[(430, 592.5), (540, 592)], floor=[(445, 665), (560, 664)],
        corners=dict(nt=(113, 425), rt=(156, 402), nb=(114, 470), rb=(157, 443), nf=(116, 765)),
        eyes=[(324, 241), (356.5, 241)], feet=(276, 815), lean=0.25),
    "maynard": dict(size=(480, 700), who="David S. Maynard", scan="MOHAI 7051",
        rail_top=[(24, 320), (38, 320)], rail_foot=[(24, 349), (40, 349)],
        skirting=[(190, 534), (215, 533), (335, 527), (455, 519)], floor=[(190, 588), (232, 586), (335, 580), (440, 576)],
        corners=dict(nt=(70, 412), rt=(179, 397), nb=(70, 451), rb=(182, 432), nc=(70, 641), rc=(188, 621), nf=(72, 681), rf=(191, 651)),
        eyes=[(263.5, 106), (291.5, 105)], feet=(262, 655), lean=0.0, stands=1.60),
    "woman_seated": dict(size=(384, 600), who="a woman, seated", scan="UW POR850",
        rail_top=[(35, 195), (95, 192), (140, 190), (245, 185), (286, 183.5)], rail_foot=[(55, 223), (105, 221.5), (145, 219.5), (270, 214), (300, 212.5)],
        skirting=[(303, 367), (360, 360.5)], floor=[(335, 409), (383, 406)],
        corners=dict(rt=(87, 256), nb=(29, 304), rb=(90, 283.5), nf=(39, 470)),
        eyes=[(180, 136), (195.5, 134.5)], feet=(190, 520), lean=0.25, turned=0.95),
    "woman_standing": dict(size=(366, 600), who="a woman, standing", scan="UW POR851",
        rail_top=[(35, 238), (90, 238), (275, 237.5), (292, 237)], rail_foot=[(50, 266), (115, 268), (300, 270)],
        skirting=[], floor=[],
        corners=dict(rt=(88, 297), nb=(26, 344), rb=(87, 323), nc=(26, 524), nf=(27, 550)),
        eyes=[(168, 87), (189, 86.5)], feet=(175, 566), lean=0.0, stands=1.48),
}
SHARED = ["rail_top", "rail_foot", "skirting", "wide", "high", "border", "base", "lens"]
FIRST = [0.95, 0.82, 0.24, 0.42, 0.80, 0.11, 0.11, np.log(2.0)]
OWN = ["x", "y", "z", "yaw", "pitch", "roll", "lens", "px", "py", "turn"]
LENS, LOOSE, CUT = 2.0, 0.25, 0.06  # length of the lens in heights of the picture, how far it may be off, and one picture from another (shares)


def axes(yaw, pitch, roll):
    look = np.array([np.sin(yaw) * np.cos(pitch), np.cos(yaw) * np.cos(pitch), np.sin(pitch)])
    right = np.cross(look, [0, 0, 1]); right /= np.linalg.norm(right)
    up = np.cross(right, look)
    c, s = np.cos(roll), np.sin(roll)
    return c * right + s * up, c * up - s * right, look


def camera(view, own):
    w, h = view["size"]
    return dict(at=own[:3], axes=axes(*own[3:6]), f=np.exp(own[6]) * h, mid=(w / 2, h / 2))


def ray(cam, p):
    r, u, l = cam["axes"]
    d = l + r * (p[0] - cam["mid"][0]) / cam["f"] - u * (p[1] - cam["mid"][1]) / cam["f"]
    return d


def shown(cam, q):
    r, u, l = cam["axes"]; d = np.asarray(q) - cam["at"]; k = cam["f"] / (d @ l)
    return np.array([cam["mid"][0] + k * (d @ r), cam["mid"][1] - k * (d @ u)])


def on(cam, p, axis, value):
    """Where the line of sight through a point of the scan meets a plane, and its scale there."""
    d = ray(cam, p); k = (value - cam["at"][axis]) / d[axis]
    return cam["at"] + k * d, cam["f"] / k


def corner(view, cam, own, shape, name):
    px, py, turn = own[7:10]; q = np.array([px, py])
    if name[0] == "r": q = q + shape["wide"] * np.array([np.cos(turn), np.sin(turn)])
    z = dict(t=shape["high"], b=shape["high"] - shape["border"], c=shape["base"], f=0)[name[1]]
    return shown(cam, [*q, z])


def split(v):
    shape = dict(zip(SHARED, v[:len(SHARED)])); own = v[len(SHARED):].reshape(len(VIEWS), len(OWN))
    return shape, own


def misses(v, priors=True):
    shape, all_ = split(v); out = []; mine = {}
    for (name, view), own in zip(VIEWS.items(), all_):
        cam = camera(view, own); e = []
        k = 1000 / view["size"][1]  # misses in thousandths of the height
        for line, z in [("rail_top", shape["rail_top"]), ("rail_foot", shape["rail_foot"]), ("skirting", shape["skirting"]), ("floor", 0)]:
            for p in view[line]:
                q, s = on(cam, p, 1, 0); e.append((q[2] - z) * s * k)
        for c, p in view["corners"].items():
            e += list((corner(view, cam, own, shape, c) - p) * k)
        mine[name] = np.array(e); out += e
        if priors:
            foot, _ = on(cam, view["feet"], 2, 0)
            a, b = (on(cam, p, 1, foot[1] + view["lean"])[0] for p in view["eyes"])
            out += [(np.linalg.norm(a - b) / EYES / view.get("turned", 1) - 1) / 0.07, (own[6] - shape["lens"]) / CUT, own[5] / 0.03, own[4] / 0.12]
            if "stands" in view: out.append((a[2] - view["stands"]) / 0.07)
    if priors: out.append((shape["lens"] - np.log(LENS)) / LOOSE)
    return out if priors else mine


def fit():
    best = None
    for far in (2.5, 3.5, 4.5):
        start = list(FIRST)
        for name in VIEWS:
            start += [0.5, -far, 1.15, 0, -0.1, 0, np.log(LENS), -0.4, -0.9, 0.1 if name == "seattle" else 0.6]
        got = least_squares(misses, start, x_scale="jac", loss="soft_l1", f_scale=3, max_nfev=2000)
        if best is None or got.cost < best.cost: best = got
    return best


def main():
    got = fit(); shape, all_ = split(got.x)
    spread = np.sqrt(np.clip(np.diag(np.linalg.pinv(got.jac.T @ got.jac)), 0, None))
    each = misses(got.x, False)
    print({k: f"{v:.3f} ± {s:.3f}" for (k, v), s in zip(shape.items(), spread)})
    record = dict(about="The scenery of the studio of E. M. Sammis, by seattle/fits/fit_studio.py, in metres. x to the right along the wall, y through it, away from the camera, z up from the floor.",
                  shape={k: round(float(v), 3) for k, v in shape.items() if k != "lens"}, views={})
    for (name, view), own in zip(VIEWS.items(), all_):
        cam = camera(view, own); foot, _ = on(cam, view["feet"], 2, 0)
        a, b = (on(cam, p, 1, foot[1] + view["lean"])[0] for p in view["eyes"])
        rms = float(np.sqrt(np.mean(each[name] ** 2)))
        print(f"{name:15s} rms {rms:4.1f}/1000  at {own[:3].round(2)} yaw {np.degrees(own[3]):5.1f} pitch {np.degrees(own[4]):5.1f} roll {np.degrees(own[5]):4.1f} lens {np.exp(own[6]):.2f}"
              f"  pedestal {own[7:9].round(2)} turn {np.degrees(own[9]):.0f}  feet {foot[:2].round(2)} eyes {a[2]:.2f} apart {np.linalg.norm(a - b) * 1000:.0f} mm")
        record["views"][name] = dict(who=view["who"], scan=view["scan"], size=view["size"], camera=[round(float(q), 4) for q in own[:6]],
            lens=round(float(np.exp(own[6])), 3), pedestal=[round(float(q), 3) for q in own[7:10]], feet=[round(float(q), 3) for q in foot[:2]],
            eyes=round(float(a[2]), 3), rms=round(rms, 1))
    if "--write" in sys.argv:
        OUT.write_text(json.dumps(record, indent=1, ensure_ascii=False) + "\n"); print("wrote", OUT)
    return got


if __name__ == "__main__":
    main()
