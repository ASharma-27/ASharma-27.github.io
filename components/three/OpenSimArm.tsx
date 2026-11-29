"use client";

/**
 * Interactive view of the OpenSim Arm26 model. Everything drawn here comes from
 * OpenSim: the bone meshes are the model's own geometry, and for each pose the
 * bone transforms and muscle paths were computed by tools/opensim/arm26_analysis.py.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type MeshData = { file: string; frame: string; positions: number[]; indices: number[] };
type Pose = { shoulder: number; elbow: number; frames: Record<string, number[]>; paths: Record<string, number[][]>; fiber_norm: Record<string, number> };
type Data = { poses: Pose[]; muscles: string[] };

export const MUSCLE_INFO: Record<string, { label: string; color: string; note: string }> = {
  TRIlong: { label: "Triceps, long head", color: "#2f4fd6", note: "Crosses the shoulder and the elbow, so its length depends on both." },
  TRIlat: { label: "Triceps, lateral head", color: "#e07a3f", note: "Crosses the elbow only: shoulder position doesn't change its length." },
  TRImed: { label: "Triceps, medial head", color: "#c9a227", note: "Crosses the elbow only, deep to the other two heads." },
  BIClong: { label: "Biceps, long head", color: "#b0413e", note: "Elbow flexor; also crosses the shoulder." },
  BICshort: { label: "Biceps, short head", color: "#d9706c", note: "Elbow flexor; also crosses the shoulder." },
  BRA: { label: "Brachialis", color: "#7a4a8c", note: "Pure elbow flexor, under the biceps." },
};

const SH = Array.from({ length: 13 }, (_, i) => i * 15);
const EL = Array.from({ length: 14 }, (_, i) => i * 10);

function toMatrix(f: number[]) {
  const m = new THREE.Matrix4();
  m.set(f[0], f[1], f[2], f[9], f[3], f[4], f[5], f[10], f[6], f[7], f[8], f[11], 0, 0, 0, 1);
  return m;
}

export default function OpenSimArm() {
  const host = useRef<HTMLDivElement>(null);
  const three = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    groups: Record<string, THREE.Group>;
    muscles: THREE.Group;
  } | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [si, setSi] = useState(6); // 90°
  const [ei, setEi] = useState(9); // 90°
  const [on, setOn] = useState<Record<string, boolean>>({ bones: true, TRIlong: true, TRIlat: true, TRImed: true, BIClong: false, BICshort: false, BRA: false });
  const [sel, setSel] = useState<string>("TRIlong");

  const pose = useMemo(() => data?.poses.find((p) => p.shoulder === SH[si] && p.elbow === EL[ei]) ?? null, [data, si, ei]);

  // Scene set-up and bone meshes
  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const size = () => {
      const w = el.clientWidth;
      return [w, Math.round(w * (w < 600 ? 1.1 : 0.72))] as const;
    };
    const [w, h] = size();
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, w / h, 0.01, 20);
    camera.position.set(1.0, 1.12, 1.5);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a80, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(2, 3, 3);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 0.7);
    rim.position.set(-2, 1, -2);
    scene.add(rim);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.07, 0.86, 0.12);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 0.4;
    controls.maxDistance = 3;
    const groups: Record<string, THREE.Group> = {};
    for (const n of ["base", "r_humerus", "r_ulna_radius_hand"]) {
      const g = new THREE.Group();
      g.matrixAutoUpdate = false;
      g.userData.kind = "bone";
      scene.add(g);
      groups[n] = g;
    }
    const muscles = new THREE.Group();
    scene.add(muscles);
    three.current = { scene, camera, renderer, groups, muscles };

    let cancelled = false;
    Promise.all([fetch("/models/arm26/meshes.json").then((r) => r.json()), fetch("/data/opensim_arm26.json").then((r) => r.json())])
      .then(([meshes, d]: [MeshData[], Data]) => {
        if (cancelled) return;
        const boneMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.62, metalness: 0.02 });
        for (const m of meshes) {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.Float32BufferAttribute(m.positions, 3));
          geo.setIndex(m.indices);
          geo.computeVertexNormals();
          const mesh = new THREE.Mesh(geo, boneMat);
          mesh.userData.file = m.file;
          groups[m.frame]?.add(mesh);
        }
        setData(d);
        setReady(true);
      })
      .catch(() => setError(true));

    // Click to select a muscle
    const ray = new THREE.Raycaster();
    const onClick = (ev: MouseEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      const v = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(v, camera);
      const hit = ray.intersectObjects(muscles.children, false)[0];
      if (hit?.object.userData.muscle) setSel(hit.object.userData.muscle);
    };
    renderer.domElement.addEventListener("click", onClick);

    let raf = 0;
    const loop = () => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();
    const onResize = () => {
      const [w2, h2] = size();
      renderer.setSize(w2, h2);
      camera.aspect = w2 / h2;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("click", onClick);
      controls.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  // Pose, visibility and muscle paths
  useEffect(() => {
    const t = three.current;
    if (!t || !pose) return;
    for (const [n, g] of Object.entries(t.groups)) {
      if (pose.frames[n]) g.matrix.copy(toMatrix(pose.frames[n]));
      g.visible = on.bones;
    }
    for (const c of [...t.muscles.children]) {
      t.muscles.remove(c);
      (c as THREE.Mesh).geometry.dispose();
    }
    for (const [name, pts] of Object.entries(pose.paths)) {
      if (!on[name]) continue;
      const path = new THREE.CurvePath<THREE.Vector3>();
      for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i]), new THREE.Vector3(...pts[i + 1])));
      const selected = name === sel;
      const geo = new THREE.TubeGeometry(path, 24 * (pts.length - 1), selected ? 0.0085 : 0.0065, 12, false);
      const mat = new THREE.MeshStandardMaterial({
        color: MUSCLE_INFO[name].color,
        roughness: 0.5,
        emissive: selected ? MUSCLE_INFO[name].color : "#000000",
        emissiveIntensity: selected ? 0.35 : 0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.muscle = name;
      t.muscles.add(mesh);
    }
  }, [pose, on, sel]);

  const info = MUSCLE_INFO[sel];
  return (
    <div>
      <div className="relative">
        <div ref={host} className="w-full cursor-grab active:cursor-grabbing" aria-label="Interactive 3D OpenSim arm model" />
        {!ready && !error && <div className="absolute inset-0 grid place-items-center text-sm text-faint">Loading the OpenSim model…</div>}
        {error && <div className="absolute inset-0 grid place-items-center text-sm text-faint">The model files couldn&apos;t be loaded.</div>}
        {pose && info && (
          <div className="absolute left-3 top-3 max-w-[15rem] rounded-[3px] border border-line bg-bg/85 backdrop-blur px-3 py-2 text-xs">
            <div className="font-medium" style={{ color: info.color }}>{info.label}</div>
            <div className="mt-1 text-muted">{info.note}</div>
            <div className="mt-2 font-mono">
              fibre length / optimal: <span className="text-fg">{pose.fiber_norm[sel].toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
        <label>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Shoulder flexion {SH[si]}°</span>
          <input type="range" min={0} max={SH.length - 1} value={si} onChange={(e) => setSi(+e.target.value)} className="mt-2 w-full" />
        </label>
        <label>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Elbow flexion {EL[ei]}°</span>
          <input type="range" min={0} max={EL.length - 1} value={ei} onChange={(e) => setEi(+e.target.value)} className="mt-2 w-full" />
        </label>
        <div className="sm:col-span-2 flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={on.bones}
            onClick={() => setOn((o) => ({ ...o, bones: !o.bones }))}
            className={`rounded-[3px] border px-2.5 py-1.5 inline-flex items-center gap-2 ${on.bones ? "border-fg" : "border-line text-faint"}`}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#e8e2d4]" style={{ opacity: on.bones ? 1 : 0.3 }} />
            Bones
          </button>
          {Object.entries(MUSCLE_INFO).map(([k, m]) => (
            <button
              key={k}
              type="button"
              aria-pressed={on[k]}
              onClick={() => {
                if (on[k] && sel !== k) setSel(k);
                else {
                  setOn((o) => ({ ...o, [k]: !o[k] }));
                  if (!on[k]) setSel(k);
                }
              }}
              className={`rounded-[3px] border px-2.5 py-1.5 inline-flex items-center gap-2 ${on[k] ? (sel === k ? "border-fg bg-panel" : "border-faint") : "border-line text-faint"}`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color, opacity: on[k] ? 1 : 0.3 }} />
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs text-faint">Drag to rotate · scroll or pinch to zoom · click a muscle, or its button, to select it; click a selected button to hide it.</p>
    </div>
  );
}
