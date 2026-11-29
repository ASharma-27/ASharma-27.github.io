"""
Muscle lengths of the triceps heads across shoulder and elbow angles,
computed with OpenSim on the published Arm26 model.

Reproducible workflow (run on your own computer; OpenSim was not available
in the environment where this site was built, so no results are committed yet):

    conda create -n opensim -c opensim-org opensim python=3.11
    conda activate opensim
    python tools/opensim/triceps_lengths.py --model path/to/arm26.osim

arm26.osim ships with OpenSim (Models/Arm26/) and is also in the
opensim-models repository. It is a two-degree-of-freedom planar model with six
muscles (TRIlong, TRIlat, TRImed, BIClong, BICshort, BRA), derived from the
upper-extremity model of Holzbaur, Murray and Delp (2005).

Output: public/data/opensim/arm26_muscle_lengths.csv, which the biomechanics
page can plot once it exists. Commit that CSV.
"""
import argparse
import csv
import math
import os

MUSCLES = ["TRIlong", "TRIlat", "TRImed", "BIClong", "BICshort", "BRA"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True, help="path to arm26.osim")
    ap.add_argument("--out", default="public/data/opensim/arm26_muscle_lengths.csv")
    ap.add_argument("--step", type=float, default=5.0, help="angle step in degrees")
    args = ap.parse_args()

    import opensim as osim  # imported here so --help works without OpenSim

    model = osim.Model(args.model)
    state = model.initSystem()
    cs = model.getCoordinateSet()
    shoulder = cs.get("r_shoulder_elev")
    elbow = cs.get("r_elbow_flex")

    def deg_range(c):
        lo, hi = math.degrees(c.getRangeMin()), math.degrees(c.getRangeMax())
        n = int((hi - lo) // args.step) + 1
        return [lo + i * args.step for i in range(n)]

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["shoulder_elev_deg", "elbow_flex_deg"] + [f"{m}_length_m" for m in MUSCLES]
                   + [f"{m}_elbow_moment_arm_m" for m in MUSCLES])
        for s in deg_range(shoulder):
            for e in deg_range(elbow):
                shoulder.setValue(state, math.radians(s), False)
                elbow.setValue(state, math.radians(e), True)  # enforce constraints once
                model.realizePosition(state)
                row = [round(s, 2), round(e, 2)]
                lengths, arms = [], []
                for name in MUSCLES:
                    musc = model.getMuscles().get(name)
                    path = musc.getGeometryPath()
                    lengths.append(path.getLength(state))
                    arms.append(path.computeMomentArm(state, elbow))
                w.writerow(row + lengths + arms)
    print("wrote", args.out)


if __name__ == "__main__":
    main()
