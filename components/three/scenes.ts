/**
 * Three.js scene builders. Loaded only when a visitor asks for the 3D view.
 *
 * Both models are ILLUSTRATIVE: the rocket is an exterior approximation drawn
 * from photographs (proportions estimated, not measured); the arm uses the
 * same assumed geometry as the 2-D sketch, not OpenSim or a scanned anatomy.
 */
import * as THREE from "three";
import { armGeometry } from "@/lib/num/arm";

const mat = (color: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.02, ...opts });

/** Rocket: white ogive nose, kraft body tube, four balsa fins, launch lug, motor nozzle. Units: body diameters. */
export function buildRocket(fins = 4): THREE.Group {
  const g = new THREE.Group();
  const R = 0.5;
  const bodyLen = 11;
  // Body tube
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, bodyLen, 64, 1, true), mat(0xb08a5b, { roughness: 0.9 }));
  body.position.y = bodyLen / 2;
  g.add(body);
  // Tangent ogive nose cone (lathe), length 4.2 calibres
  const L = 4.2;
  const rho = (R * R + L * L) / (2 * R);
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 48; i++) {
    const h = (L * i) / 48; // distance from the base of the nose
    pts.push(new THREE.Vector2(Math.max(Math.sqrt(rho * rho - h * h) + R - rho, 0.0001), h));
  }
  const nose = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), mat(0xf2f2ee, { roughness: 0.45 }));
  nose.position.y = bodyLen;
  g.add(nose);
  // Fins: swept trapezoid
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1.7, -0.6);
  shape.lineTo(1.7, 1.4);
  shape.lineTo(0, 3.2);
  shape.lineTo(0, 0);
  const finGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
  finGeo.translate(0, 0, -0.03);
  for (let k = 0; k < fins; k++) {
    const f = new THREE.Mesh(finGeo, mat(0xe3d3b0, { roughness: 0.95 }));
    const a = (2 * Math.PI * k) / fins;
    f.position.set(R * Math.cos(a), 0.2, R * Math.sin(a));
    f.rotation.y = -a;
    g.add(f);
  }
  // Launch lug
  const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 16), mat(0xd9c7a0));
  lug.position.set(R * Math.cos(Math.PI / fins) + 0.07, 4.2, R * Math.sin(Math.PI / fins) + 0.07);
  g.add(lug);
  // Motor nozzle
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.35, 32), mat(0x6b6b66));
  nozzle.position.y = -0.1;
  g.add(nozzle);
  g.position.y = -(bodyLen + L) / 2;
  return g;
}

export type ArmLayers = { bones: boolean; long: boolean; lateral: boolean; medial: boolean };

const HEAD_COLORS = { long: 0x2f4fd6, lateral: 0xc0663a, medial: 0x8a8a84 };

/** Arm at given shoulder/elbow flexion. Units: decimetres (geometry is in metres × 10). */
export function buildArm(shoulderDeg: number, elbowDeg: number, layers: ArmLayers): THREE.Group {
  const g = new THREE.Group();
  const k = 10;
  const geo = armGeometry(shoulderDeg, elbowDeg);
  const v3 = (p: [number, number], z = 0) => new THREE.Vector3(p[0] * k, p[1] * k, z);
  const bone = mat(0xe9e4d8, { roughness: 0.6 });

  const seg = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(d.length() - 2 * r, 0.01), 8, 24), m);
    mesh.position.copy(a).addScaledVector(d, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return mesh;
  };

  if (layers.bones) {
    // scapula: a thin plate behind the shoulder
    const scap = new THREE.Shape();
    scap.moveTo(0.2, 0.4);
    scap.lineTo(-1.1, 0.9);
    scap.lineTo(-0.9, -1.2);
    scap.lineTo(-0.1, -0.35);
    scap.lineTo(0.2, 0.4);
    const sg = new THREE.ExtrudeGeometry(scap, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
    const sm = new THREE.Mesh(sg, bone);
    sm.position.z = -0.25;
    g.add(sm);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 16), bone);
    g.add(head);
    g.add(seg(v3(geo.shoulder), v3(geo.elbow), 0.13, bone));
    const ulnaEnd = v3(geo.wrist, 0.08);
    const radEnd = v3(geo.wrist, -0.08);
    g.add(seg(v3(geo.elbow, 0.08), ulnaEnd, 0.08, bone));
    g.add(seg(v3(geo.elbow, -0.08), radEnd, 0.07, bone));
    const olec = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 12), bone);
    olec.position.copy(v3(geo.insertion));
    g.add(olec);
  }

  const zOff = { long: 0.0, lateral: 0.14, medial: -0.12 } as const;
  (["long", "lateral", "medial"] as const).forEach((h) => {
    if (!layers[h]) return;
    const o = v3(geo.origins[h], zOff[h]);
    const ins = v3(geo.insertion, 0);
    const mid = o.clone().lerp(ins, 0.5);
    // bulge the belly posteriorly, away from the humerus
    const back = new THREE.Vector3(geo.insertion[0] - geo.elbow[0], geo.insertion[1] - geo.elbow[1], 0).normalize();
    mid.addScaledVector(back, h === "long" ? 0.42 : 0.3);
    const curve = new THREE.CatmullRomCurve3([o, o.clone().lerp(mid, 0.5).addScaledVector(back, 0.1), mid, ins]);
    const radius = (t: number) => 0.05 + 0.16 * Math.sin(Math.PI * t) ** 1.2;
    const tube = new THREE.TubeGeometry(curve, 48, 1, 16, false);
    // taper the tube
    const pos = tube.attributes.position as THREE.BufferAttribute;
    const segs = 48;
    const radial = 16;
    for (let i = 0; i <= segs; i++) {
      const c = curve.getPointAt(i / segs);
      for (let j = 0; j <= radial; j++) {
        const idx = i * (radial + 1) + j;
        const p = new THREE.Vector3().fromBufferAttribute(pos, idx).sub(c).multiplyScalar(radius(i / segs)).add(c);
        pos.setXYZ(idx, p.x, p.y, p.z);
      }
    }
    tube.computeVertexNormals();
    g.add(new THREE.Mesh(tube, mat(HEAD_COLORS[h], { roughness: 0.55, transparent: true, opacity: 0.92 })));
  });
  g.position.set(0, 1.2, 0);
  return g;
}
