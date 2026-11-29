"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const loading = () => <div className="py-20 text-center text-sm text-faint">Loading 3D model…</div>;
const Viewer = dynamic(() => import("./Viewer"), { ssr: false, loading });
const OpenSimArm = dynamic(() => import("./OpenSimArm"), { ssr: false, loading });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Shows a static fallback until the visitor asks for the 3D view; never loads three.js without WebGL. */
export default function Lazy3D({ kind, fallback }: { kind: "rocket" | "arm" | "opensim"; fallback: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const [gl, setGl] = useState(true);
  useEffect(() => setGl(hasWebGL()), []);
  if (on && gl) return kind === "opensim" ? <OpenSimArm /> : <Viewer kind={kind} />;
  return (
    <div className="relative">
      {fallback}
      {gl && (
        <button
          type="button"
          onClick={() => setOn(true)}
          className="absolute bottom-3 right-3 rounded-[3px] bg-fg text-bg px-3 py-2 text-sm font-medium hover:opacity-85"
        >
          View in 3D
        </button>
      )}
    </div>
  );
}
