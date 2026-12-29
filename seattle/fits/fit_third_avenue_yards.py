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
         "line": [[-109.3, 451.5], [-108.9, 470], [-108.8, 495], [-108.6, 519], [-108.5, 552]], "width": 13, "surface": "dirt",
         "trade": [[0, 101, 1899]], "wires": 1904, "walks": [2.1, 0], "crossings": False, "level": [-10.9, -7.0, -1.5, 3.2, 8.1], "bank": 1.2, "step": 3, **LIFE,
         "why": "In CY men lay rails and a plank walk up a cut of bare earth north of Pine, with a bank on its west side.",
         "guessed": "start, the width, and all of it above y 520"},
        {"id": "VY0107", "kind": "street", "name": "Third Street", "now": "3rd Avenue", "line": [[-111.3, 315.8], [-109.3, 444.1]], "width": 20.1, "surface": "dirt", "trade": [[0, 129, 1899]], "walks": [3.0, 3.0], "was": "R-third-15", "level": [-17.3, -10.9], "bank": 1, "step": 4, **LIFE,
         "why": "CY shows ruts and tracks in bare earth between Pike and Pine, and no planks but a crossing.",
         "guessed": "start, and the walks"},
        {"id": "VY0108", "kind": "street", "name": "Pine Street", "now": "Pine Street", "line": [[-13.0, 440.0], [-112.0, 441.6], [-203.0, 443.0]], "width": 20.1, "surface": "dirt", "trade": [[50, 191, 1899]], "wires": 1904, "walks": [3.0, 3.0], "was": "R-pine-7", "level": [-17.1, -10.9, -5.75], "bank": 1, "step": 4, **LIFE,
         "why": "CY shows bare pale earth on Pine at Third.",
         "guessed": "start, and the walks"},
        {"id": "VY0102", "kind": "rail", "name": "Rails on Third above Pine", "gauge": "standard",
         "line": [[-109.5, 452], [-109.5, 470], [-109.0, 495], [-108.6, 512]], "level": [-10.8, -6.9, -1.4, 1.9], **LIFE, "start": 1903,
         "why": "Two rails run up the middle of the cut in CY.", "guessed": "their gauge, and where they end"},
    ]
    out = [
        {"id": "VY0115", "kind": "yard", "name": "Ground behind Engine House No. 2", "outline": [-101.8, 478.5, -86.3, 478.5, -86.3, 488, -101.8, 488], "fade": 2, "step": 1.5,
         "spots": [[-99, 480, -6.7], [-93, 480, -7.0], [-88, 480, -7.2], [-99, 484, -5.3], [-93, 484, -5.4], [-88, 484, -5.9]], **LIFE,
         "why": "In CY the lower windows of the north wall stand free over the ground.", "guessed": "start, and all but the line of the wall"},
        {"id": "VY0116", "kind": "yard", "name": "Ground before the white cottage", "outline": [-92.5, 488, -72, 488, -72, 497, -92.5, 497], "fade": 2, "step": 1.5,
         "spots": [[-89.5, 490.8, -4.2], [-86, 490.8, -4.2], [-80, 490.8, -4.4], [-75, 490.8, -5.0], [-89.5, 494, -3.5], [-80, 494, -3.9]], **LIFE,
         "why": "In CY the ground meets the north wall of the cottage under its windows.", "guessed": "start, and all but the line of the wall"},
        {"id": "VY0118", "kind": "yard", "name": "Site of the Federal Building", "outline": [-103, 98, -57, 98, -57, 181, -103, 181], "fade": 3, "step": 2, "surface": "dirt",
         "spots": [[-99, 102, -16.8], [-85, 102, -15.6], [-61, 102, -14.8], [-99, 140, -17.0], [-80, 140, -16.0], [-61, 140, -14.8], [-99, 177, -17.3], [-80, 177, -16.0], [-61, 177, -15.0]],
         **LIFE, "start": 1902, "sources": ["photograph CY", "Sanborn 1905, volume 2, sheet 135"],
         "why": "In CY the lot between Union Street and Plymouth Church is open ground. The Federal Building was being built there in June 1904.",
         "guessed": "start, and the heights, which follow the streets about it"},
        poles("VY0119", "New poles on Seneca Street and below the University", 0, "Three pale poles without arms climb the slope in CY.",
              (727, 795, -11.2, 722, 763), (739, 772, -8.6, 738, 749), (754, 760, -8.6, 753, 733)),
        {"id": "VY0120", "kind": "bare", "name": "Slope above the houses on Fourth", "outline": [-5, 62, 112, 62, 112, 160, -5, 160], **LIFE,
         "why": "CY looks over this ground, and no firs stand on it. What grows there is given one by one.", "guessed": "start, and the outline at the left edge of the picture"},
        {"id": "VY0124", "kind": "yard", "name": "Lot of the hotel at Third and Pine", "outline": [-155.5, 396, -120.6, 396, -120.6, 432, -155.5, 432], "fade": 1.5, "step": 1.5, "surface": "dirt",
         "spots": [[-120.6, 396, -13.3], [-120.6, 408, -12.6], [-120.6, 416, -12.0], [-120.6, 424, -11.5], [-120.6, 432, -10.6], [-128, 396, -13.0], [-128, 408, -12.2], [-128, 416, -11.6], [-128, 424, -10.9], [-128, 432, -9.9], [-138, 396, -12.5], [-138, 408, -11.5], [-138, 416, -10.8], [-138, 424, -10.0], [-138, 432, -9.4], [-155.5, 396, -11.8], [-155.5, 408, -10.4], [-155.5, 416, -9.5], [-155.5, 424, -8.7], [-155.5, 432, -8.4]], **LIFE,
         "sources": ["MOHAI 1972.5346.28, about 1903", "UW Libraries SEA1176, about 1904"],
         "why": "The hotel meets the walks of both streets in the photographs, with shops in a basement toward the lower end of Third.", "guessed": "start, and the ground behind the hotel"},
        {"id": "VY0125", "kind": "yard", "name": "Lots of Germania Hall and the shops on Second", "outline": [-203.4, -104.2, -194, -104.2, -194, -49.2, -203.4, -49.2], "fade": 0.3, "step": 1.5, "surface": "dirt",
         "spots": [[x, y, z] for x in (-203.4, -201, -199, -196) for y, z in ((-50.2, -31.0), (-60, -30.5), (-68, -30.0), (-76, -29.2), (-86, -28.5), (-96, -28.6), (-103.2, -29.5))], **LIFE,
         "why": "The shops of Second open on the walk without a bank in a photograph of about 1903, UW SEA0770.", "guessed": "start, and the heights, which are those of the walk"},
        {"id": "VY0122", "kind": "yard", "name": "Bare bank behind the houses on Fourth", "outline": [14, 112, 30, 104, 57, 105, 63, 122, 56, 146, 14, 146], "fade": 6, "step": 2, "surface": "dirt",
         "spots": [[15, 104, -9.4], [22, 104, -7.9], [38, 104, -7.4], [50, 104, -6.5], [15, 118, -9.4], [22, 118, -8.4], [38, 118, -7.7], [50, 118, -7], [15, 132, -9], [22, 132, -8.4], [38, 132, -8], [50, 132, -7.6], [15, 146, -9.7], [22, 146, -9.3], [38, 146, -9.3], [50, 146, -9.2]], **LIFE,
         "why": "Pale bare earth shows behind the houses on Fourth in CY.", "guessed": "start, and the heights, which even out the ground of the model"},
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
        ("VY0117", "Trees on the slope of the University", "tree", "Round leafy trees stand close together below the old University in CY, and hide the ground between the portico and Seneca Street.",
         [[4.6, 52, 15.6, 13.8], [1.1, 44, 10.9, 11.6], [5.0, 62, 12.0, 11.3], [-3.0, 40, 6.5, 8.0], [-16.6, 14, 10.5, 9.8], [-23.9, 22, 10.5, 11.1],
          [-28.0, 8, 12.0, 11.4], [-35.4, 26, 14.5, 12.0], [-39.2, 12, 16.0, 12.3], [-45.9, 24, 15.6, 12.0], [-50.1, 14, 14.9, 10.8], [-39.4, 40, 12.3, 10.7],
          [-46.1, 38, 12.1, 10.3], [-29.1, 34, 7.1, 9.5], [-52.1, 4, 9.7, 7.5], [-62.7, -30, 10.3, 8.9]]),
        ("VY0121", "Trees below Fifth Avenue", "tree", "A belt of large dark trees stands above the houses of Fourth in CY, with grass below their feet.",
         [[96.3, 60, 5.4, 11.4], [86.0, 66, 10.3, 11.3], [78.8, 62, 10.6, 12.2], [72.5, 58, 11.3, 11.4], [63.0, 64, 11.4, 10.4], [60.3, 50, 17.1, 12.9], [51.7, 56, 13.6, 11.4],
          [44.4, 62, 11.9, 9.0], [39.6, 56, 4.0, 9.1], [25.4, 56, 5.4, 10.0], [20.1, 46, 8.5, 10.2], [18.8, 30, 15.2, 11.9], [92.9, 14, 8.8, 14.8], [75.0, 16, 9.5, 14.8],
          [73.8, 82, 7.2, 8.7], [49.2, 80, 8.9, 9.6], [92, 84, 9, 10], [83, 80, 10, 10.5], [66, 83, 9.5, 10], [58, 78, 10.5, 11], [41, 78, 8, 9], [32, 74, 7, 8.5]]),
        ("VY0123", "Trees on Third below Union", "street", "A dark clump of tall trees stands over the west walk of Third in CY.", [[-120.8, 150, 18, 9.5], [-121.2, 163, 15.5, 8.5]]),
        ("VY0114", "Scrub on the bank of Third", "shrub", "Low growth on the bank and on the open lot in CY.",
         [[-119.6, 456, 2.0, 3.0], [-122.5, 457, 2.2, 3.4], [-126, 462, 1.4, 2.4], [-121.3, 474, 0.9, 1.8], [-128, 477, 0.9, 1.8], [-134, 484, 1.0, 2.2],
          [-125, 488, 0.8, 1.6], [-138, 492, 1.0, 2.0], [-130, 497, 0.8, 1.8], [-141, 478, 1.1, 2.4], [-94.5, 489.5, 0.6, 1.4]]),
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
