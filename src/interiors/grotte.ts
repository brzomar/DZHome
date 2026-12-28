import * as THREE from 'three';
import { hash2, noise2, smoothstep } from '../core/math';
import { at, Builder, rocher, type Materials } from '../landmarks/kit';
import type { Interior } from './types';

const Y = -700, L = 78;
const axe = (z: number) => Math.sin(z / 13) * 5 * smoothstep(4, 20, z);
const base = (z: number) => -9 * smoothstep(5, 27, z);
const demi = (z: number) => (3.4 + 15 * smoothstep(12, 34, z)) * (1 - smoothstep(L - 14, L, z) * 0.93);
const haut = (z: number) => (4.6 + 13.4 * smoothstep(12, 36, z)) * (1 - smoothstep(L - 16, L, z) * 0.85);

/** Plafond au point (x, z), pour y suspendre les stalactites. */
function voute(x: number, z: number) {
  const u = Math.min(1, Math.abs(x - axe(z)) / demi(z));
  return base(z) + haut(z) * Math.max(0, 1 - u ** 2.2) ** 0.62;
}
const fond = (x: number, z: number) => {
  const d = Math.max(0, Math.abs(x - axe(z)) - 2.1);
  return base(z) + Math.min(d * 0.28, 2.6) + noise2(x / 2.3, z / 2.3, 8) * 0.55 * smoothstep(0, 2, d) - 1.5 * smoothstep(3, 6, d) * (1 - smoothstep(9, 12, d)) * smoothstep(30, 36, z);
};

/** Grande salle de Beni Add : parcours éclairé entre les concrétions. */
export function grotte(mats: Materials): Interior {
  const b = new Builder(mats);
  const surface = (nu: number, nv: number, f: (u: number, v: number) => [number, number, number]) => {
    const pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      pos.push(...f(i / nu, j / nv));
      if (i < nu && j < nv) { const a = j * (nu + 1) + i, c = a + nu + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // Sol, puis parois et plafond plissés comme des draperies.
  b.add('travertin', surface(56, 90, (u, v) => { const z = v * L, x = axe(z) + (u * 2 - 1) * demi(z) * 1.08; return [x, fond(x, z), z]; }));
  b.add('grotte', surface(110, 120, (u, v) => {
    const z = v * L, a = Math.PI * (1 - u), k = 1 + noise2(u * 26, z / 5, 31) * 0.07 + noise2(u * 60, z / 9, 32) * 0.045 + noise2(u * 9, z / 7, 33) * 0.09, c = Math.cos(a), sn = Math.sin(a);
    return [axe(z) - c * demi(z) * k * 1.04, base(z) - 1.2 + (haut(z) + 1.2) * sn ** 0.62 * k, z];
  }));
  b.box('grotte', 12, 9, 0.5, 0, 3, -0.2); b.add('jour', new THREE.CircleGeometry(1.7, 20).scale(1, 1.25, 1).translate(0, 1.7, 0.08), undefined, false);

  // Concrétions : fuseaux annelés.
  const fuseau = (r: number, h: number, seed: number) => {
    const g = new THREE.CylinderGeometry(0.05, r, h, 9, Math.max(3, Math.ceil(h * 2.2)), true).translate(0, h / 2, 0), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = Math.min(1, p.getY(i) / h), k = (1 + 0.5 * Math.sin(y * Math.PI) * (seed % 3 ? 0.4 : -0.5)) * (1 + noise2(y * h * 1.8, Math.atan2(p.getX(i), p.getZ(i)) * 1.4 + seed, seed) * 0.32); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); return g;
  };
  for (let i = 0; i < 520; i++) {
    const z = 9 + hash2(i, 1, 3) * (L - 16), x = axe(z) + (hash2(i, 2, 3) * 2 - 1) * demi(z) * 0.86, y = voute(x, z), libre = y - fond(x, z);
    const grappe = 0.5 + noise2(x / 4, z / 4, 12), h = Math.min(libre * 0.52, (0.5 + hash2(i, 3, 3) ** 2.4 * 7) * Math.max(0.25, grappe));
    if (h < 0.3 || (Math.abs(x - axe(z)) < 3 && libre - h < 3.2)) continue;
    b.add(hash2(i, 4) > 0.3 ? 'grotte' : 'travertin', fuseau(0.09 + h * 0.075, h + 0.8, i).rotateX(Math.PI), at(x, y + 0.7, z), false);
  }
  for (let i = 0; i < 170; i++) {
    const z = 17 + hash2(i, 5, 3) * (L - 26), k = hash2(i, 6, 3) > 0.5 ? 1 : -1, x = axe(z) + k * (3.3 + hash2(i, 7, 3) * Math.max(0, demi(z) * 0.8 - 3.3)); if (Math.abs(x - axe(z)) > demi(z) * 0.85) continue;
    const h = 0.4 + hash2(i, 8, 3) ** 2 * 4.2; b.add('grotte', fuseau(0.18 + h * 0.13, h, i + 700), at(x, fond(x, z) - 0.15, z), h > 1.2);
  }
  // Colonnes où stalactite et stalagmite se sont rejointes.
  for (const [x, z, r] of [[-6.5, 38, 0.95], [8, 44, 1.2], [-9, 52, 1.35], [5.5, 57, 0.8], [-4.8, 63, 1], [10.5, 36, 0.7]]) {
    const X = axe(z) + x, y0 = fond(X, z) - 0.3, h = voute(X, z) - y0 + 0.6, g = new THREE.CylinderGeometry(r, r, h, 18, 34, true).translate(0, h / 2, 0), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h, a = Math.atan2(p.getX(i), p.getZ(i)), k = 0.5 + Math.abs(y - 0.45) ** 1.6 * 2.6 + noise2(a * 2.2 + 9, y * h * 0.9, r * 99) * 0.2 + Math.abs(Math.sin(a * 5 + noise2(y * 4, 1, 4))) * 0.13; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); b.add('grotte', g, at(X, y0, z));
  }
  for (let i = 0; i < 40; i++) { const z = 26 + hash2(i, 9) * 40, k = i % 2 ? 1 : -1, r = 0.4 + hash2(i, 10) * 1.1, x = axe(z) + k * (4 + hash2(i, 11) * 9); if (Math.abs(x - axe(z)) < demi(z) * 0.9) b.add('travertin', rocher(r * 1.4, r * 0.7, r, i + 500, 2), at(x, fond(x, z), z)); }

  // Parcours : marches humides, dallage, garde-corps blancs et bornes lumineuses.
  const P1 = 62; let y = 0;
  for (let z = 1; z < P1; z += 0.4) { const t = base(z + 0.2) + 0.1; if (Math.abs(t - y) > 0.17) y = t; b.add('pierre', new THREE.BoxGeometry(3, 0.5, 0.44), at(axe(z), y - 0.25, z, 0), true); }
  const rampe = (k: number) => {
    const pts: THREE.Vector3[] = []; for (let z = 1.2; z <= P1; z += 2) pts.push(new THREE.Vector3(axe(z) + k * 1.5, base(z) + 0.12, z));
    for (const h of [0.55, 1.05]) b.add('chaux', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().setY(p.y + h))), 100, 0.03, 5), undefined, false);
    pts.forEach((p, i) => { b.add('chaux', new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6).translate(p.x, p.y + 0.5, p.z), undefined, false); if (i) { const q = pts[i - 1], l = Math.hypot(p.x - q.x, p.z - q.z); b.solide(new THREE.BoxGeometry(0.08, 2.6, l + 0.1), at((p.x + q.x) / 2, (p.y + q.y) / 2 + 1, (p.z + q.z) / 2, Math.atan2(p.x - q.x, p.z - q.z))); } });
    for (let z = 6; z < P1; z += 9) b.add('lampe', new THREE.SphereGeometry(0.13, 12, 8).translate(axe(z) + k * 1.72, base(z) + 0.35, z), undefined, false);
  };
  rampe(1); rampe(-1);
  b.box('chaux', 3, 1.1, 0.08, axe(P1), base(P1) + 0.65, P1); b.solide(new THREE.BoxGeometry(3.4, 3, 0.2).translate(axe(P1), base(P1) + 1.4, P1));
  for (const k of [-1, 1]) b.add('eau', new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(4.2, 1, 10).translate(axe(46) + k * 9, base(46) + 0.62, 46), undefined, false);

  const { group, vertices } = b.build();
  group.position.y = Y;
  for (let i = 1; i < vertices.length; i += 3) vertices[i] += Y;
  group.traverse((o) => { o.castShadow = false; });
  const feu = (c: string, f: number, x: number, h: number, z: number, d: number) => { const l = new THREE.PointLight(c, f, d, 1.5); l.position.set(axe(z) + x, base(z) + h, z); group.add(l); };
  feu('#dfe9f2', 16, 0, 2, 2, 14); feu('#ffb066', 62, -2, 2.6, 18, 22); feu('#ff9d4f', 167, 7, 1.6, 34, 46); feu('#7db0ff', 173, -9, 2, 43, 46); feu('#ffb978', 205, 8, 2, 54, 50); feu('#7fd0d8', 113, -6, 2, 66, 40);
  return {
    titre: 'Grottes de Beni Add', note: '13 °C toute l’année, marches humides', entrer: 'Entrer dans la grotte', group, vertices,
    arrivee: new THREE.Vector3(axe(3), Y + 0.2, 3), cap: 0, sortie: new THREE.Vector3(0, Y, 1),
    air: { brume: '#120d0c', pres: 10, loin: 95, ciel: '#56607a', sol: '#4a2f1e', force: 0.42, reflets: 0.06 },
  };
}
