"""
Triceps, biceps and brachialis across shoulder and elbow angles, computed with
OpenSim on the published Arm26 model.

    pip install opensim==4.6.*        # official OpenSim Python wheel
    python tools/opensim/arm26_analysis.py

The model (arm26.osim) and its bone meshes are downloaded from the
opensim-org/opensim-models repository (Apache-2.0) into tools/opensim/models/
on first run. Arm26 is a two-degree-of-freedom model (shoulder elevation, elbow
flexion) with six muscles, derived from the upper-extremity model of
Holzbaur, Murray and Delp (2005).

Writes
  public/data/opensim_arm26.json   curves for the page's graphs, and a grid of
                                   poses (bone transforms + muscle paths) for
                                   the interactive 3D view
  public/models/arm26/meshes.json  bone meshes, as used by OpenSim
"""
import json
import math
import pathlib
import urllib.request
import xml.etree.ElementTree as ET

import opensim as osim

ROOT = pathlib.Path(__file__).resolve().parents[2]
MODELS = pathlib.Path(__file__).resolve().parent / "models"
RAW = "https://raw.githubusercontent.com/opensim-org/opensim-models/master"
MUSCLES = ["TRIlong", "TRIlat", "TRImed", "BIClong", "BICshort", "BRA"]
SKIP_MESHES = {"ground_skull.vtp", "ground_jaw.vtp"}


def fetch(rel: str) -> pathlib.Path:
    dest = MODELS / rel
    if not dest.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(f"{RAW}/{rel}", dest)
    return dest


def read_vtp(path: pathlib.Path):
    """Points and triangles from an ASCII VTK PolyData file."""
    root = ET.parse(path).getroot()
    pts = [float(v) for v in root.find(".//Points/DataArray").text.split()]
    polys = root.find(".//Polys")
    conn = [int(v) for v in polys.find("DataArray[@Name='connectivity']").text.split()]
    offs = [int(v) for v in polys.find("DataArray[@Name='offsets']").text.split()]
    tris, start = [], 0
    for end in offs:
        poly = conn[start:end]
        for k in range(1, len(poly) - 1):  # fan-triangulate
            tris += [poly[0], poly[k], poly[k + 1]]
        start = end
    return [round(v, 4) for v in pts], tris


def frame_pose(frame, s):
    T = frame.getTransformInGround(s)
    R, p = T.R(), T.p()
    return [round(R.get(i, j), 5) for i in range(3) for j in range(3)] + [round(p.get(i), 5) for i in range(3)]


# region: measure
def measure(model, s, muscle_names):
    """Muscle-tendon length, normalised fibre length at full activation, and moment arms."""
    for name in muscle_names:
        model.getMuscles().get(name).setActivation(s, 1.0)
    model.realizePosition(s)
    model.equilibrateMuscles(s)
    model.realizeVelocity(s)
    elbow = model.getCoordinateSet().get("r_elbow_flex")
    shoulder = model.getCoordinateSet().get("r_shoulder_elev")
    out = {}
    for name in muscle_names:
        m = model.getMuscles().get(name)
        out[name] = {
            "mtu": m.getLength(s),                                  # muscle-tendon unit length (m)
            "fiber_norm": m.getNormalizedFiberLength(s),            # fibre length / optimal fibre length
            "ma_elbow": m.computeMomentArm(s, elbow),               # moment arm about the elbow (m)
            "ma_shoulder": m.computeMomentArm(s, shoulder),         # moment arm about the shoulder (m)
        }
    return out
# endregion: measure


def main():
    model_path = fetch("Models/Arm26/arm26.osim")
    osim.ModelVisualizer.addDirToGeometrySearchPaths(str(MODELS / "Geometry"))
    model = osim.Model(str(model_path))
    meshes = []
    for comp in model.getComponentsList():
        if comp.getConcreteClassName() == "Mesh":
            mesh = osim.Mesh.safeDownCast(comp)
            if mesh.get_mesh_file() not in SKIP_MESHES:
                fetch(f"Geometry/{mesh.get_mesh_file()}")
                meshes.append((mesh.get_mesh_file(), mesh.getFrame().getName()))
    s = model.initSystem()
    cs = model.getCoordinateSet()
    sh, el = cs.get("r_shoulder_elev"), cs.get("r_elbow_flex")

    def set_pose(sd, ed):
        sh.setValue(s, math.radians(sd), False)
        el.setValue(s, math.radians(ed), True)

    rd = lambda x, n=5: round(x, n)

    # region: sweep
    # Curves for the graphs: elbow sweeps at three shoulder angles, and a shoulder sweep at 90° elbow flexion.
    elbow_sweeps = {}
    for sd in (0, 90, 180):
        rows = []
        for ed in range(0, 131, 5):
            set_pose(sd, ed)
            rows.append({"elbow": ed, **{k: {q: rd(v) for q, v in d.items()} for k, d in measure(model, s, MUSCLES).items()}})
        elbow_sweeps[sd] = rows
    shoulder_sweep = []
    for sd in range(-30, 181, 5):
        set_pose(sd, 90)
        shoulder_sweep.append({"shoulder": sd, **{k: {q: rd(v) for q, v in d.items()} for k, d in measure(model, s, MUSCLES).items()}})
    # endregion: sweep

    # Grid of poses for the 3D view: bone transforms and muscle paths in ground coordinates.
    frames = {b.getName(): b for b in model.getBodySet()}
    poses = []
    for sd in range(0, 181, 15):
        for ed in range(0, 131, 10):
            set_pose(sd, ed)
            m = measure(model, s, MUSCLES)
            paths = {}
            for name in MUSCLES:
                gp = model.getMuscles().get(name).getGeometryPath()
                cur = gp.getCurrentPath(s)
                paths[name] = [[rd(cur.get(i).getLocationInGround(s).get(j), 4) for j in range(3)] for i in range(cur.getSize())]
            poses.append({
                "shoulder": sd, "elbow": ed,
                "frames": {n: frame_pose(f, s) for n, f in frames.items()},
                "paths": paths,
                "fiber_norm": {k: rd(v["fiber_norm"], 3) for k, v in m.items()},
            })

    params = {}
    for name in MUSCLES:
        mu = model.getMuscles().get(name)
        params[name] = {"optimal_fiber_length": mu.getOptimalFiberLength(), "tendon_slack_length": mu.getTendonSlackLength(),
                        "max_isometric_force": mu.getMaxIsometricForce()}

    out = {
        "model": "Arm26 (opensim-models), OpenSim " + osim.GetVersion(),
        "muscles": MUSCLES,
        "params": params,
        "elbow_sweeps": elbow_sweeps,
        "shoulder_sweep": shoulder_sweep,
        "poses": poses,
    }
    (ROOT / "public/data/opensim_arm26.json").write_text(json.dumps(out, separators=(",", ":")))

    mesh_out = []
    for f, frame in meshes:
        pts, tris = read_vtp(MODELS / "Geometry" / f)
        mesh_out.append({"file": f, "frame": frame, "positions": pts, "indices": tris})
    dest = ROOT / "public/models/arm26/meshes.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(mesh_out, separators=(",", ":")))
    print("wrote", len(poses), "poses and", len(mesh_out), "meshes")


if __name__ == "__main__":
    main()
