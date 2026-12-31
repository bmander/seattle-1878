# The sundial over all photographs: the brief of six sessions

Each session has one part, N in the following:

- Part 1: A B C D E F G H I J K L M N O P Q R S AY T U CO CP GU GV V W BT X BO BP Y Z AA CJ
- Part 2: AB BL AC AD AE AF AG BH BI BJ AH AI AJ AK AM AL AT AN AO AP AQ BS AR AS AU AV AW AX AZ BA BB IB BC BD BF BG
- Part 3: BK BM BN BQ BR BV BW BX BY BZ CA CB CC CD CE CF CG CH CI CK CL CM CN CQ CR CS CT CU CV CW CX CY CZ DA DB DC
- Part 4: GE DD GF DE DF DG DH DI DJ DK DL DM DN DO DP DQ DR DS DT DU DV DW DX DY DZ EA EB EC ED EE EF EG EH EI EJ EK
- Part 5: EL EM EN EP EQ ER ES ET EU EV EY FB GI EW EX EZ FA FC FD FE FF FG FH FI FJ FK FL HS IE IM IN HC HD GA HK HL
- Part 6: HM GM IA JK JL JM JO JP JQ JS JT JU JW JX KA KB KC KD KE KF KG JC JE JF JG JH GY IQ LA LB LC LD KH

GOAL: for each of them, find the hour and the days on which it was taken from its shadows, where that can be done honestly, and say why not where it cannot. Most will have to be rejected (overcast sky, too far away, no modelled building with a readable shadow). Few sound answers are worth more than many doubtful ones.

SET UP (about 15 minutes, run it in the background and triage scans meanwhile): you should be on a checkout of branch claude/charming-mayer-1cy7bp, on your own branch claude/sundial-part-N. If docs/sundial.md is missing, fetch and merge origin/claude/charming-mayer-1cy7bp. If node_modules is missing run `npm ci` and `pip install -r requirements.txt`. Then `python3 -m seattle.town` (3 min) and after it `npm run build` (up to 10 min). Both are needed before the tool runs. If the build ends with an error, fix that first: the tool would still run, on stale files.

READ FIRST: docs/sundial.md, the head of seattle/tools/sundial.py, and data/sundials/EO.json as the model of a good one (BE, BU, JD show harder cases). `python3 -m seattle.tools.photo_desk scan LETTER out.png l t r b` shows a piece of a scan with its pixel grid. It works without the desk server. Pixels are those of the full scan.

TRIAGE: look at each scan yourself, whole and then enlarged. A photograph is worth trying if
- the sun was out: shadows with hard edges, one side of buildings plainly brighter than the other,
- something that throws a shadow, and the face it falls on, are in the model and close enough that the shadow is many pixels wide (EO is at 25 m; BE at 300 m was barely enough). Good ones: a tower, bay, porch roof, eave or neighbouring building on a wall; the shadow of a building on a street. Posts and rails that the model lacks can be given by hand, see `posts`,
- there are edges of two kinds, one that tells the bearing of the sun and one that tells its height.

FOR EACH CANDIDATE:
1. Paint the strokes from the scan alone: both sides of each edge, close to it but not on it, on plain wall and not on windows. Find the ids of the buildings from data/later/records, data/chronology/seen.json or the first output of the tool.
2. COMMIT the strokes BEFORE the first run. The point is that the answer cannot steer them.
3. Run `python3 -m seattle.tools.sundial LETTER` (up to a minute; two or three at a time are fine) and LOOK at build/sundials/LETTER.png.
4. Afterwards strokes may be changed only for a reason that you can see in the scan or the model: a stroke that landed on another face than meant, a part that the model has wrong, a dark patch that was no shadow. Never because the answer is unlikely or differs from data/chronology/cameras.json. Keep the first answer in the log and say what was changed and why.

JUDGE IT:
- `sound`: agrees 90% or more, edges of both kinds, no single stroke whose removal moves the hour by more than half an hour, the outline of the model lies on the scan within about 3 pixels there, and the picture shows shadows in the right place that you did not paint.
- `hour only`: the hour holds but the days do not. `weak`: something came out that you would not rely on. `rejected`: not tried or no answer, with the reason.
- An answer at the edge of the possible sky (solstice, sunrise or sunset) needs a check by direct geometry: from a corner and its shadow in the scan, with the face as a plane, see docs/research/city-hall.md under EO.
- Then compare with what is known otherwise: `taken` and `why` in cameras.json, leaves, snow, and photographs from the same tripod, which must agree. A photograph whose real date is documented is a valuable test of the tool: report it plainly, above all if the tool fails. Contradictions are findings. Do not smooth them over.

RECORD: docs/research/sundials/part-N.json, one object with a key for EVERY letter of your list, for example
{"EO": {"verdict": "sound", "hour": 12.0, "hours": [11.8, 12.15], "days": "Nov 23 to Jan 18", "dec": [-23.4, -21], "agrees": 0.94, "first": null, "shadows": "what throws which shadow on what", "against": "how it compares with cameras.json and other evidence", "note": "doubts"}, "XX": {"verdict": "rejected", "why": "overcast"}}
hours and dec are the bounds of nine tenths. `first` holds the answer of the first run if strokes were changed, and what was changed. Keep data/sundials/LETTER.json for sound, hour only and weak answers, with a `note` in the weak ones, and delete it for rejected ones.

LIMITS: change only data/sundials/ and your own log. Do NOT edit cameras.json, the tool, the model or any other file, since six sessions work at once and the results are reviewed together. If you find a fault in the tool or the model, describe it under the key "faults" of your log. No pull request, no merge, no push to any branch but claude/sundial-part-N, no other sessions. Do not ask questions in chat, nobody is watching: decide and write down why. Commit and push often, so that nothing is lost.

At the end run `node test/check-sundial.mjs`, push, and close with a short summary: how many of each verdict, the sound answers with hour and days, contradictions and faults. If you have the send_message tool, also send that summary to session session_01WATBq7gBmWPpz4NhvDauJN.
