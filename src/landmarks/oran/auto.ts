import * as THREE from 'three';
import type { Builder, MatKey } from '../kit';

const TEINTES: MatKey[] = ['sardine', 'toileNoire', 'blanc', 'blanc', 'bleuPorte', 'rougeUse', 'sardine', 'enduitGris'];
const profil = (p: [number, number][], l: number) => new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: l - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }).translate(0, 0, -l / 2 + 0.05);

/** Petite berline vide, tournée vers +x. `loin` : simple silhouette, sans collision. */
export function auto(b: Builder, m: THREE.Matrix4, i: number, loin = false) {
  const t = TEINTES[i % TEINTES.length], k = i % 3 === 1 ? 0.25 : 0, add = (mat: MatKey, g: THREE.BufferGeometry) => b.add(mat, g, m, false), box = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number) => add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  if (loin) { box(t, 4, 0.65, 1.7, 0, 0.6, 0); box('carreau', 2, 0.5, 1.45, -0.3, 1.15, 0); box(t, 1.7, 0.06, 1.4, -0.3, 1.42, 0); return; }
  add(t, profil([[-1.98, 0.3], [-2.02, 0.62], [-1.92, 0.86], [-1.2, 0.93], [0.95, 0.93], [1.72, 0.8], [1.98, 0.62], [1.98, 0.3], [1.66, 0.27], [1.6, 0.5], [1.35, 0.63], [1.1, 0.63], [0.86, 0.5], [0.8, 0.27], [-0.8, 0.27], [-0.86, 0.5], [-1.1, 0.63], [-1.35, 0.63], [-1.6, 0.5], [-1.66, 0.27]], 1.68));
  add('carreau', profil([[-1.66 - k, 0.9], [-1.28 - k, 1.38 + k * 0.3], [0.1, 1.41 + k * 0.3], [0.86, 0.92]], 1.42));
  add(t, profil([[-1.34 - k, 1.4 + k * 0.3], [-1.2 - k, 1.46 + k * 0.3], [0.02, 1.47 + k * 0.3], [0.14, 1.41 + k * 0.3]], 1.4));
  for (const c of [-1, 1]) {
    box(t, 0.07, 0.5, 0.03, -0.42, 1.18, c * 0.725); box('toileNoire', 0.012, 0.5, 0.01, -0.42, 0.66, c * 0.842); box('toileNoire', 0.12, 0.03, 0.02, -0.3, 0.8, c * 0.85); box(t, 0.14, 0.12, 0.14, 0.62, 0.98, c * 0.86);
    for (const x of [-1.23, 1.23]) { add('toileNoire', new THREE.CylinderGeometry(0.31, 0.31, 0.2, 18).rotateX(Math.PI / 2).translate(x, 0.31, c * 0.74)); add('sardine', new THREE.CylinderGeometry(0.19, 0.19, 0.21, 10).rotateX(Math.PI / 2).translate(x, 0.31, c * 0.745)); }
    box('blanc', 0.1, 0.13, 0.34, 1.95, 0.67, c * 0.6); box('rouge', 0.08, 0.17, 0.26, -2, 0.7, c * 0.66);
  }
  for (const c of [-1, 1]) box('blanc', 0.03, 0.11, 0.48, c * 2.04, 0.48, 0); box('toileNoire', 0.05, 0.14, 0.9, 2.01, 0.6, 0);
  b.solide(new THREE.BoxGeometry(4.1, 1.5, 1.75).translate(0, 0.75, 0), m);
}
