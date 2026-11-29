# OpenSim workflow (biomechanics page)

Nothing in this folder has been run yet. The results on the biomechanics page stay marked pending until it has.

1. Install OpenSim's Python bindings: `conda create -n opensim -c opensim-org opensim python=3.11`.
2. Find `arm26.osim` (OpenSim install → `Models/Arm26/`).
3. Run `python tools/opensim/triceps_lengths.py --model <path>/arm26.osim`.
4. In the OpenSim GUI, open the same model and save screenshots of the arm at a few shoulder angles (0°, 90°, 150°) into `public/images/biomechanics/`.
5. Commit the CSV and screenshots. The page then switches from the geometric sketch to real model output.

Personalisation: scaling the model to your own arm needs your measured segment lengths. Until that's done, describe results as coming from the reference (generic) model.
