"""Poles, trees and the slope on Third above Pine, read from photograph CY.

    python3 -m seattle.fits.fit_third_avenue_yards --write    writes yards-third-avenue-1903.json,
    and its three lines in streets.json and railways.json

A foot is where its ray meets the height given here for the ground, a top is read on the upright over it.
The height of Third follows from the width of the plank walk and of the rails, which must be the same
near and far: with rails of standard gauge the street meets Pine at the height it has on the map.
"""
import json
import sys

from seattle.tools.photo_desk import Desk

LIFE = {"built": [1888.27, 1903.4], "start": 1899, "gone": [1903.99, None], "sources": ["photograph CY"]}


def main():
    desk = Desk("CY")

    def foot(u, v, z):
        x, y, _ = desk.at(u, v, z=z)
        return round(float(x), 1), round(float(y), 1)

    def tall(at, z, u, v):
        return round(float(desk.at(u, v, y=at[1])[2]) - z, 1)

    def poles(id, name, arms, why, *feet):
        line, high = [], []
        for u, v, z, u1, v1 in feet:
            p = foot(u, v, z)
            line.append(p)
            high.append(tall(p, z, u1, v1))
        order = sorted(range(len(line)), key=lambda i: line[i][1])
        return {"id": id, "kind": "pole line", "name": name, "line": [line[i] for i in order],
                "high": [high[i] for i in order], "arms": arms, **LIFE, "why": why,
                "guessed": "start, and the height of the ground at the feet, to about 1 m"}

    streets = [
        {"id": "VY0101", "kind": "street", "name": "Third Avenue", "now": "3rd Avenue",
         "line": [[-109.3, 451.5], [-109.3, 470], [-109.2, 495], [-109.1, 519], [-109, 552]], "width": 13, "surface": "dirt",
         "walks": [0, 0], "level": [-10.9, -7.0, -1.5, 3.2, 8.1], "bank": 1.2, "step": 3, **LIFE,
         "why": "In CY men lay rails and a plank walk up a cut of bare earth north of Pine, with a bank on its west side.",
         "guessed": "start, the width, and all of it above y 520"},
        {"id": "VY0102", "kind": "rail", "name": "Rails on Third above Pine", "gauge": "standard",
         "line": [[-109.5, 452], [-109.5, 470], [-109.0, 495], [-108.6, 512]], "level": [-10.8, -6.9, -1.4, 1.9], **LIFE, "start": 1903,
         "why": "Two rails run up the middle of the cut in CY.", "guessed": "their gauge, and where they end"},
        {"id": "VY0103", "kind": "street", "name": "Plank walk on Third", "line": [[-114.6, 455], [-114.3, 495], [-113.9, 519]], "width": 2.1,
         "surface": "plank", "walks": [0, 0], "level": [-10.0, -1.35, 3.35], **LIFE, "start": 1903,
         "why": "A new walk of cross planks between two timbers in CY.", "guessed": "how far it goes up the hill"},
    ]
    out = [
        poles("VY0104", "Poles at the northwest corner of Third and Pine", 2, "Three dark poles stand together at the corner in CY.",
              (1100, 1245, -10.4, 1096, 1000), (1126, 1240, -10.4, 1122, 1035)),
        poles("VY0105", "New poles on the bank of Third", 0, "Pale new poles without arms in CY.",
              (1182, 1268, -5.6, 1181, 1100), (1283, 1350, -1.0, 1276, 1004), (1580, 1390, 4.5, 1570, 1005)),
        poles("VY0106", "Poles on the east side of Third", 1, "Two dark poles by the engine house in CY.",
              (880, 1192, -10.7, 877, 1030), (857, 1283, -8.3, 848, 1050)),
    ]
    for id, name, sort, why, at in (
        ("VY0110", "Poplar behind the engine house", "tree", "A tall poplar hides part of the church window in CY.", [[-84.9, 454.0, 21.0, 6.2]]),
        ("VY0111", "Trees east of the engine house", "tree", "A light leafy tree and darker ones at the left edge of CY.",
         [[-67.5, 466.0, 14.5, 9.5], [-59.5, 463.0, 11.5, 8.0], [-62.0, 474.0, 9.5, 7.0], [-71.0, 473.0, 9.0, 6.0]]),
        ("VY0112", "Fir before the church", "fir", "The tip of a small conifer shows over the roof of the cottage in CY.", [[-77.3, 451.5, 8.8, 5.0]]),
        ("VY0113", "Trees and bushes before the hotel", "tree", "Dark foliage hides the lower corner of the hotel in CY.",
         [[-126.0, 453.5, 9.5, 6.0], [-130.0, 455.5, 6.5, 5.0]]),
        ("VY0114", "Scrub on the bank of Third", "shrub", "Low growth on the bank and on the open lot in CY.",
         [[-119.6, 456, 2.0, 3.0], [-122.5, 457, 2.2, 3.4], [-126, 462, 1.4, 2.4], [-121.3, 474, 0.9, 1.8], [-128, 477, 0.9, 1.8], [-134, 484, 1.0, 2.2],
          [-125, 488, 0.8, 1.6], [-138, 492, 1.0, 2.0], [-130, 497, 0.8, 1.8], [-141, 478, 1.1, 2.4], [-94.5, 487.5, 1.3, 2.0], [-93, 491.0, 0.9, 1.6]]),
    ):
        out.append({"id": id, "kind": "plants", "name": name, "sort": sort, "at": at, **LIFE, "why": why,
                    "guessed": "start, the kind, and how far each stands from the camera"})
    if "--write" in sys.argv:
        for name in ("streets", "railways"):
            path = f"data/later/ground/{name}.json"
            with open(path) as file:
                rows = [r.rstrip(",") for r in file.read().split("\n")[1:-2] if '"id": "VY01' not in r]
            rows += [json.dumps(q) for q in streets if (q["kind"] == "street") == (name == "streets")]
            with open(path, "w") as file:
                file.write("[\n" + ",\n".join(rows) + "\n]\n")
    lines = ",\n".join(json.dumps(q) for q in out)
    if "--write" in sys.argv:
        with open("data/later/ground/yards-third-avenue-1903.json", "w") as file:
            file.write("[\n" + lines + "\n]\n")
    print(lines)


if __name__ == "__main__":
    main()
