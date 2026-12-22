"""Read edges off a scan.

    python3 picking.py N 225 20 545 330    an enlarged crop with a labelled grid

Every grid line carries its own native pixel number. snap() moves a rough pick
onto the edge in the print, to a fraction of a pixel.
"""
from functools import lru_cache
from pathlib import Path
import sys

import cv2
import numpy as np

from viewfinder import photos, survey

folder = Path(__file__).resolve().parent/'build/crops'


@lru_cache(8)
def scan(letter):
    return cv2.imread(str(survey/f"{photos[letter]['j']}.jpg"), 0)


def crop(letter, left, top, right, bottom, wide=1300):
    """Part of a scan enlarged, evened out and ruled in native pixels."""
    scale = min(6, wide/(right-left))
    part = cv2.createCLAHE(2.5, (8, 8)).apply(scan(letter)[top:bottom, left:right])
    part = cv2.cvtColor(cv2.resize(part, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC), cv2.COLOR_GRAY2BGR)
    step = next(s for s in (5, 10, 20, 50, 100, 200) if s*scale >= 55)
    sheet = cv2.copyMakeBorder(part, 24, 0, 46, 0, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    for x in range(-(-left//step)*step, right, step):
        at = 46+int((x-left)*scale)
        cv2.line(sheet, (at, 18), (at, len(sheet)), (0, 200, 255), 1)
        cv2.putText(sheet, str(x), (at-14, 15), 0, .45, (0, 0, 200), 1, cv2.LINE_AA)
    for y in range(-(-top//step)*step, bottom, step):
        at = 24+int((y-top)*scale)
        cv2.line(sheet, (40, at), (sheet.shape[1], at), (0, 200, 255), 1)
        cv2.putText(sheet, str(y), (2, at+5), 0, .45, (0, 0, 200), 1, cv2.LINE_AA)
    return sheet


def snap(letter, start, end, reach=5):
    """Move a line onto the edge beside it.

    Looks for the steepest change of tone within reach pixels at many places
    along the line. Returns the two ends, the share of places that agree
    within a pixel, and the scatter of those places in pixels.
    """
    start, end = np.array(start, float), np.array(end, float)
    length = np.linalg.norm(end-start)
    along = (end-start)/length
    across = np.array([-along[1], along[0]])
    t = np.linspace(0, length, int(np.clip(length, 12, 200)))
    d = np.arange(-reach-2, reach+2.01, .25)
    at = start+t[:, None, None]*along+d[None, :, None]*across
    tone = cv2.remap(cv2.GaussianBlur(scan(letter), (0, 0), .8), *at.astype('f4').transpose(2, 0, 1), cv2.INTER_CUBIC).astype(float)
    # Average along the edge, so grain and clapboard ends do not win.
    tone = cv2.blur(tone, (1, max(1, len(t)//12)))
    slope = np.gradient(tone, axis=1)[:, 8:-8]
    d = d[8:-8]
    best = None
    for sign in (1, -1):
        peak = d[np.argmax(sign*slope, axis=1)]
        # The line through two places that most others agree with.
        for i in range(0, len(t), max(1, len(t)//25)):
            for j in range(i+len(t)//3, len(t), max(1, len(t)//25)):
                tilt = (peak[j]-peak[i])/(t[j]-t[i])
                gap = abs(peak[i]+tilt*(t-t[i])-peak)
                score = np.sum((gap < 1)*np.max(sign*slope, axis=1))
                if best is None or score > best[0]:
                    best = score, gap < 1, peak
    _, good, peak = best
    tilt, level = np.polyfit(t[good], peak[good], 1)
    scatter = float(np.std(peak[good]-level-tilt*t[good]))
    return start+level*across, end+(level+tilt*length)*across, float(good.mean()), scatter


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    letter, *box = sys.argv[1:]
    folder.mkdir(parents=True, exist_ok=True)
    out = folder/f"{letter}_{'_'.join(box)}.png"
    cv2.imwrite(str(out), crop(letter, *map(int, box)))
    print(out)
