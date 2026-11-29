# OpenSim workflow (biomechanics page)

`arm26_analysis.py` runs the published OpenSim Arm26 model and writes everything the biomechanics page shows:

```
pip install opensim==4.6.*
python tools/opensim/arm26_analysis.py
```

- Downloads `arm26.osim` and its bone meshes from opensim-org/opensim-models (Apache-2.0) into `tools/opensim/models/` (git-ignored).
- Writes `public/data/opensim_arm26.json` (graphs, and a grid of poses for the 3D view) and `public/models/arm26/meshes.json` (bone geometry).

Personalisation: scaling the model to your own arm needs measured segment lengths. Until that's done, results are from the generic reference model, and the page says so.
