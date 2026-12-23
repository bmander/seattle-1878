# The bank on Commercial Street

[Open the draft](http://127.0.0.1:3000/fit.html?site=S138&photo=AO). It fits AO and M with 13 picks, 24.06 → 15.87 px, and checks N and O with 3 picks, 10.30 → 5.03 px, in native pixels. The other shop fronts that had drafts here are now measured in `data/buildings/`.

The trim recess reaches its 0.33 m bound. The checks cover only the distant cornice. The three arches in AO still have appreciable errors. One window on the south return comes from intersecting image rays in AO with the assumed wall plane and is excluded from scoring. The footprint, the landing at control 82, the two walk phases, street profile and camera poses remain fixed.

In the east arcade, AK and AM have identical optical centers. They give a useful view of the earlier awning but no second baseline for its projection into the road. Individual post matches to the later arcade in M are uncertain, so the posts stay as drawn. The fitter warns when enabled measurements share a camera position, including across the fit/check split.

Run `python3 -m seattle.town` to regenerate `public/survey/architecture.json` and `public/survey/storefronts.json` together. The latter holds the compressed window on the return. `npm run build` writes the importable fit to `dist/survey/S138-fit.json`. The observations are in `fit_storefronts.py`.
