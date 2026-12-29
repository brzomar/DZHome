import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface Passant { x: number; z: number; cap: number; femme?: boolean; haut: string; bas: string; tete?: string; geste?: 'choisir' | 'porter' | 'croiser'; taille?: number }
type V = [number, number, number];
const PEAU = '#b98260', HAUT = new THREE.Vector3(0, 1, 0);

/** Silhouettes immobiles des clients et marchands, réunies en un seul maillage. */
export function passants(liste: Passant[]) {
  const geos: THREE.BufferGeometry[] = [];
  for (const p of liste) {
    const pose = new THREE.Matrix4().makeRotationY(p.cap).scale(new THREE.Vector3().setScalar(p.taille ?? 1)).setPosition(p.x, 0.06, p.z);
    const add = (couleur: string, g: THREE.BufferGeometry) => {
      const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(couleur), n = q.getAttribute('position').count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
      q.deleteAttribute('uv'); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(q.applyMatrix4(pose));
    };
    const boule = (c: string, [x, y, z]: V, [a, b, d]: V, n = 12) => add(c, new THREE.SphereGeometry(1, n, Math.round(n * 0.75)).scale(a, b, d).translate(x, y, z));
    const os = (c: string, a: V, b: V, r0: number, r1: number) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
      add(c, new THREE.CylinderGeometry(r1, r0, d.length(), 9).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(HAUT, d.clone().normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); boule(c, b, [r1, r1, r1], 8);
    };
    const tour = (c: string, pts: [number, number][], sz: number) => add(c, new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 16).scale(1, 1, sz));
    if (p.femme) {
      tour(p.bas, [[0.27, 0.03], [0.25, 0.3], [0.2, 0.8], [0.185, 1.02], [0.2, 1.22], [0.19, 1.36], [0.09, 1.44], [0, 1.45]], 0.78);
      boule(PEAU, [0, 1.56, 0.03], [0.083, 0.11, 0.09]); boule(p.tete ?? '#e6dccb', [0, 1.575, -0.018], [0.112, 0.133, 0.112]);
      tour(p.tete ?? '#e6dccb', [[0.245, 1.17], [0.235, 1.3], [0.17, 1.42], [0.1, 1.53]], 0.92);
    } else {
      for (const k of [-1, 1]) { os(p.bas, [k * 0.095, 0.9, 0], [k * 0.105, 0.48, 0.015], 0.095, 0.072); os(p.bas, [k * 0.105, 0.48, 0.015], [k * 0.11, 0.09, -0.01], 0.072, 0.058); boule('#2b2724', [k * 0.115, 0.05, 0.045], [0.055, 0.05, 0.125], 8); }
      tour(p.haut, [[0.0, 0.84], [0.165, 0.85], [0.175, 1.0], [0.2, 1.22], [0.205, 1.34], [0.14, 1.43], [0.06, 1.47]], 0.64);
      os(PEAU, [0, 1.42, 0], [0, 1.53, 0.01], 0.048, 0.045); boule(PEAU, [0, 1.62, 0.015], [0.083, 0.115, 0.098]); boule(PEAU, [0, 1.6, 0.112], [0.014, 0.022, 0.018], 6);
      if (p.tete) add(p.tete, new THREE.CylinderGeometry(0.083, 0.094, 0.085, 14).translate(0, 1.705, -0.004)); else add('#2a211c', new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, 1.45).scale(0.092, 0.113, 0.108).rotateX(-0.42).translate(0, 1.635, -0.004));
    }
    for (const k of [-1, 1]) {
      const manche = p.femme ? p.bas : p.haut, avance = p.geste === 'croiser' || (p.geste === 'choisir' && k > 0), e: V = [k * 0.2, 1.36, 0], c: V = avance ? [k * 0.27, 1.12, 0.1] : [k * 0.255, 1.09, -0.02];
      const m: V = p.geste === 'croiser' ? [-k * 0.08, 1.12, 0.24] : avance ? [k * 0.17, 1.03, 0.36] : [k * 0.25, 0.84, 0.05];
      os(manche, e, c, 0.062, 0.05); os(p.femme || k > 0 ? manche : PEAU, c, m, 0.048, 0.035); boule(PEAU, [m[0], m[1], m[2] + 0.03], [0.036, 0.04, 0.05], 8);
      if (p.geste === 'porter' && k > 0) { add('#c9403a', new THREE.SphereGeometry(1, 9, 7).scale(0.13, 0.17, 0.09).translate(m[0] + 0.02, 0.6, m[2])); os('#c9403a', [m[0], 0.72, m[2]], [m[0], 0.83, m[2]], 0.035, 0.012); }
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
