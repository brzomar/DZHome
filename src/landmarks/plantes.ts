import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Longue feuille charnue ou souple : `n` tronçons, creusée en gouttière, bords arrondis jusqu'à la pointe. */
export function lame(n: number, point: (u: number) => [x: number, y: number], large: (u: number) => number, creux: number) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, [o, h] = point(u), w = large(u); pos.push(o, h + creux * w, -w, o, h, -w * 0.45, o, h - creux * w * 0.5, 0, o, h, w * 0.45, o, h + creux * w, w); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const profil = (u: number) => (u < 0.4 ? 0.62 + 0.38 * Math.sin((u / 0.4) * Math.PI / 2) : Math.cos(((u - 0.4) / 0.6) * Math.PI / 2) ** 0.8);

/** Agave de taille `t` : une vingtaine de feuilles épaisses en rosette. */
export const agaveFin = (t: number, n: number) => mergeGeometries(Array.from({ length: 24 }, (_, i) => {
  const e = 0.3 + (i / 24) * 1.05, l = t * (1.25 - (i / 24) * 0.4);
  return lame(n, (u) => [0.04 * t + u * l * Math.cos(e), u * l * Math.sin(e) - u * u * l * (0.12 + 0.08 * Math.sin(i * 7))], (u) => t * 0.125 * profil(u), 0.55).rotateY(-i * 2.4);
}));

/** Touffe de longues feuilles souples, qui retombent. */
export function touffeFine(l: number, q: number, a: number, n: number) {
  const g = lame(n, (u) => { const p = q + u * u * 0.95; return [Math.sin(p) * u * l, Math.cos(p * 0.8) * u * l]; }, (u) => 0.075 * profil(u), 0.4);
  return g.rotateY(a - Math.PI / 2);
}
