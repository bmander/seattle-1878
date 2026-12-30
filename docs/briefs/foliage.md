# Trees and brush from the photographs

Three sessions, one part each. The aim: whoever stands in the scene, in any part of the town and in any year from 1851 to 1903, sees the trees, orchards, hedges, brush, stumps and dead trunks that the photographs of that place and time show, and bare ground where they show none.

Of the 212 dated photographs about 125 are named by no record of plants. The town of 1878 is planted almost wholly by rule (`seattle/builders/foliage.py` says so at its head), and so are the yards of later houses. The evidence is there and nobody has read it for what grew.

## Read first

`docs/ERAS.md`, from "What grew and stood in the yards", `data/later/ground/README.md`, `docs/precision.md`, and "A photograph beside the model" in `docs/development.md`. Good records to follow: `yards-horton.json`, `yards-court-house.json`, `yards-north.json`, `yards-day-school.json`.

## What counts as support

- A plant of a record is one that a photograph shows. Its foot, height and width are read from the picture through the camera. A mass whose single trees cannot be told apart may be filled to its outline: say so in `guessed`.
- Absence is evidence too. Where a photograph shows open ground, record it as `bare`, so that no rule plants there. A tree that a photograph looks straight through is wrong in that year.
- Two photographs of one spot give a history: planted, grown, felled. Date a plant by the pictures that show it and those that show the place without it, with `built`, `gone` and `start` by the rules of `ERAS.md`. A grown tree is a second record that takes over from the young one, as in `yards-horton.json`.
- Name what is not known in `guessed`: the kind, the depth, the years. Give the species only if the picture or a written source tells it. A bare crown in winter is a leafy tree and not a snag.
- Where no photograph looks, leave the rule alone. Never plant to fill a gap or to raise a count. Many of the photographs show streets, wharves or ruins with nothing growing. Then that is the finding, and a line in your table is enough.
- Foliage reaches the picture last. If a tree does not fit, first ask whether the camera, the ground or a house is off, and say so in your report. Do not solve cameras anew and do not move buildings in this work.

## The parts

Each photograph is in one part only, by when it was taken and where it looks. The first list of each part has those that no plant record names, the second those that some record names: look whether they hold more.

### early: the whole town before 1884

To do: AF AE DE AX DF AV BM AH AG AZ BH BI BJ BA AD AJ P X BP BO AR AB BL AP D AM AK Y BK AI AO L BR HS B E AN AW K M Q G W F BT S A C H R O T AS AT N IB AL J EO BS AQ Z I

Look again: V AY AC BB CA AU BC IA BE BZ

Records of the later ground are drawn from 1878.45 on only (`FROM` in `src/later/ground/plan.js`). What stood before comes from the bake (`foliage.py`, `trees.py`, `data/trees.json`, `data/firs.json`, the hand-made planting of the other builders) and from the first forest (`src/first/woods.js`), with its dates in `seattle/chronology.py`. So this part first needs a way to plant what a photograph shows, with its years, before 1878: a data file of its own in the form of the `plants` and `bare` records, read by the bake, which takes the rule's plants out of ground that a photograph shows. Work it out on one photograph, then do the rest. `trees.py` can already check planted trees against the masses of foliage outlined in F, S, V, W, G and AY. The views from Denny Hill (BI, BO, BP) and of the university (BJ, AB) show the edge of the forest, which `woods.js` guesses.

This part owns those files. The other two do not change them.

### north: from 1884 on, north of y = -250, with the lakes, Fremont, Ballard and Madison Park

To do: AA GV CK GU CJ BV IN IM GM DC DI JG JP DM DG JO DK JC GE JQ JE DL JF JH JK FL GF

Look again: BU U CO CI EJ CP CN CB BY BQ CU BD DH CT BF BG DB DJ DD JD FK FJ FI FH CY IE

Districts pike, belltown, queen-anne, lake-union, denny-east, university, capitol-hill, madison and north-shore of `data/later/districts.json`, and what the waterfront has north of y = -90.

This part also owns how later plants are drawn: `PLANTS` in `src/later/ground/bake.js`, the leaves in `src/later/ground/shader.js`, and the cards. The sorts are tree, street, shrub, fir, snag and stump. If the photographs show shapes that these cannot give, such as a Lombardy poplar or a willow, add a sort that the pictures of more than one place need. Phones have few textures and constants to spare (pull request bmander/seattle-1878#176 is about that): use the sheet that is there. Tell the other two sessions when a new sort is on your branch.

### south: from 1884 on, south of there, to South Seattle, with Leschi

To do: EB ED IQ JX JT DU JW CS DX JU DY CC EA BW EC DZ HM BN HL EE HK CV CW JS DO DQ EI JM JL EZ EV FB EY KE ER KC EQ GY FE KF ES EW KD KB EK ET KA KG FF

Look again: BX EG EF CH CG CE EH CD CF DV DW GA CQ CL CM EX EU CX DS DR DT HC DA CZ DN CR DP HD EP FG FA GI EN EL FD EM FC

Districts pioneer-square, tideflats, commercial, first-hill, yesler-terrace, jackson, beacon, central and south-central. About half of these are streets of the business district, quickly looked through. The gardens of First Hill, the slopes of Beacon Hill and the yards about Jackson are where the trees are. IQ shows firs set up along Front Street for the Fourth of July: a decoration of some days, not a planting.

### Where parts meet

A panorama sees far beyond its part. A plant belongs to the part whose ground and years it stands in. If your picture shows something on the ground of another part, send that session one message with the letter of the photograph, the pixels and the point in the scene, or put it in your report. A tree of 1878 that still stood in 1885 stays with **early**, which gives it an end. If the later records already hold it, whoever comes second leaves out the double.

## The work

1. **Set up.** `python3 -m seattle.town` and `npm run build`, about seven minutes, in the background while you look at the scans. `python3 -m seattle.tools.merge_records install`, once.
2. **Look at every photograph of your part.** Open the scan and list what grows in it: where, how large, how sure. Put the list first into your page as a table, one line for each photograph, also for those with nothing. It decides the order: the plants that fill the most of the pictures and stand where people walk come first.
3. **Measure and record.** `node test/photo-desk.mjs &`, then `python3 -m seattle.tools.photo_desk`: `scan` enlarges, `at` gives the point behind a pixel, `compare` puts scan above model. Check one plant against every other photograph that sees its place.
4. **Compare again** from the camera (`?photo=XX`), and from the street: nothing in a house, in a street, afloat or in the water.
5. **Write** `docs/research/foliage-<part>.md`: the table, what was measured, what is a guess, what is open. The lead adds it to the lists of chapters.

## Working beside others

- Other sessions of the same owner work on this repository now, on cameras, streets, the opera house and some houses. Change only plants, bare ground and what draws them.
- New records go into files of your own, `data/later/ground/yards-foliage-<part>.json`, or for **early** the file that it makes. Correct an existing record in its own line of its own file, and do not sort or reformat a shared file. Ids: **early** `WA0001` on, **north** `WB0001` on, **south** `WC0001` on.
- Leave `README.md`, `docs/research/README.md`, `docs/later-town.md`, `src/survey/chapters.js` and this brief to the lead.
- Do not add photographs to the scene. Name good ones in your report.
- The picture has a limit of triangles, and `node test/check-ground.mjs` prints the most in view and the number of plants. Note both before and after.
- Commit and push after each group of photographs, in a state that builds. Only what is pushed counts.
- Before the report: bake if `data/` or `seattle/` changed, `npm run build`, `npm test`. Never weaken a test. If a check failed before your work as well, show that and leave it.
- Do not open a pull request and do not merge into `main`. The lead session merges the three branches.
- Report to the lead with one message when you are done or stuck: how many photographs were read, how many plants and open places came of it, what was removed, what fails, what the owner should decide.
