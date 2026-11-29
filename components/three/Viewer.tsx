"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildArm, buildRocket, type ArmLayers } from "./scenes";

type Props = { kind: "rocket" | "arm" };

export default function Viewer({ kind }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef<{ scene?: THREE.Scene; obj?: THREE.Object3D; render?: () => void }>({});
  const [sh, setSh] = useState(30);
  const [el, setEl] = useState(90);
  const [layers, setLayers] = useState<ArmLayers>({ bones: true, long: true, lateral: true, medial: true });

  useEffect(() => {
    const el0 = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const w = el0.clientWidth;
    const h = Math.round(w * (kind === "rocket" ? 0.9 : 0.75));
    renderer.setSize(w, h);
    el0.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 200);
    if (kind === "rocket") camera.position.set(17, 5, 25);
    else camera.position.set(2.5, 0.5, 8.5);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x888880, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(6, 10, 8);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 0.8);
    rim.position.set(-8, 4, -6);
    scene.add(rim);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = kind === "rocket";
    controls.autoRotateSpeed = 0.8;
    controls.enablePan = false;
    if (kind === "arm") controls.target.set(1.2, -0.3, 0);
    const render = () => renderer.render(scene, camera);
    state.current = { scene, render };
    if (kind === "rocket") {
      const r = buildRocket(4);
      scene.add(r);
      state.current.obj = r;
    }
    let raf = 0;
    const loop = () => {
      controls.update();
      render();
      raf = requestAnimationFrame(loop);
    };
    loop();
    const onResize = () => {
      const w2 = el0.clientWidth;
      const h2 = Math.round(w2 * (kind === "rocket" ? 0.9 : 0.75));
      renderer.setSize(w2, h2);
      camera.aspect = w2 / h2;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      el0.removeChild(renderer.domElement);
    };
  }, [kind]);

  useEffect(() => {
    if (kind !== "arm") return;
    const { scene } = state.current;
    if (!scene) return;
    if (state.current.obj) {
      scene.remove(state.current.obj);
      state.current.obj.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    }
    const arm = buildArm(sh, el, layers);
    scene.add(arm);
    state.current.obj = arm;
  }, [kind, sh, el, layers]);

  return (
    <div>
      <div ref={host} className="w-full cursor-grab active:cursor-grabbing" aria-label={`Interactive 3D ${kind} model`} />
      {kind === "arm" && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
          <label>
            <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Shoulder flexion {sh}°</span>
            <input type="range" min={0} max={180} value={sh} onChange={(e) => setSh(+e.target.value)} className="mt-2 w-full" />
          </label>
          <label>
            <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Elbow flexion {el}°</span>
            <input type="range" min={0} max={145} value={el} onChange={(e) => setEl(+e.target.value)} className="mt-2 w-full" />
          </label>
          <div className="sm:col-span-2 flex flex-wrap gap-2">
            {(
              [
                ["bones", "Bones", "var(--faint)"],
                ["long", "Long head", "#2f4fd6"],
                ["lateral", "Lateral head", "#c0663a"],
                ["medial", "Medial head", "#8a8a84"],
              ] as const
            ).map(([k, label, c]) => (
              <button
                key={k}
                type="button"
                aria-pressed={layers[k]}
                onClick={() => setLayers((l) => ({ ...l, [k]: !l[k] }))}
                className={`rounded-[3px] border px-2.5 py-1.5 inline-flex items-center gap-2 ${layers[k] ? "border-fg" : "border-line text-faint"}`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c, opacity: layers[k] ? 1 : 0.3 }} />
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 text-xs text-faint">Drag to rotate · scroll or pinch to zoom.</p>
    </div>
  );
}
