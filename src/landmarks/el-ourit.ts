import * as THREE from 'three';
import { hash2, noise2 } from '../core/math';
import { OURIT, ouritAxis } from '../world/heightmap';
import { at, balustrade, banc, gable, plate, rect, rocher, shift, type P2 } from './kit';
import { Site, type Zone } from './site';
import type { LandmarkFactory } from './types';

/** Nappe verticale déformée : rideau de travertin ou d'eau. */
function rideau(w: number, h: number, bombe: number, seed: number, creux: number) {
  const g = new THREE.PlaneGeometry(w, h, Math.ceil(w * 2), Math.ceil(h * 1.5)), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = Math.min(1, Math.max(0, p.getY(i) / h + 0.5)), u = (x / w) * 2;
    p.setXYZ(i, x * (1 + (1 - y) * 0.16), y * h, (1 - y) ** 1.4 * bombe - u * u * bombe * 0.8 + noise2(x * 1.3, seed, 3) * creux * (1.3 - y) + noise2(x * 0.7, y * h * 0.5, seed) * creux * 0.7);
  }
  g.computeVertexNormals();
  return g;
}

export const elOurit: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, [px, pz] = place.position;
  const axe = (z: number) => ouritAxis(z + pz) - px, sol = (z: number, d = 0) => s.sol(axe(z) + d, z);
  const zones: Zone[] = [];
  // --- Sept cascades en gradins ------------------------------------------------
  OURIT.marches.forEach((m, i) => {
    const z = m - pz, x = axe(z), bas = sol(z - 7) - 0.3, haut = sol(z + 7) + 0.5, h = haut - bas, w = 8.5 - (i % 3) * 1.1, dz = z - 5.2;
    b.add('travertin', rideau(w + 9, h + 0.6, 4.4, i + 1, 1.5).rotateY(Math.PI), at(x, bas - 0.4, dz + 1.3));
    b.box('travertin', w + 1, 2.4, 9, x, haut - 1.35, dz + 5.6);
    for (const k of [-1, 1]) for (const [o, r] of [[0.5, 2.6], [0.72, 3.1]]) b.add('travertin', rocher(r, 1.9, r * 1.3, i * 7 + r + k, 2), at(x + k * (w * o + 1.6), haut - 1.2 + o * 0.6, dz + 2.6 + r * 0.5));
    for (const [k, l] of i % 2 ? [[0, w * 0.75]] : [[-w * 0.27, w * 0.4], [w * 0.29, w * 0.3]]) {
      b.add('chute', rideau(l, h, 4.4, i + 1, 0.5).rotateY(Math.PI), at(x + k, bas, dz + 0.75), false);
      b.add('chute', rideau(l * 0.8, h * 0.98, 4.6, i + 9, 0.7).rotateY(Math.PI), at(x + k, bas, dz + 0.45), false);
    }
    b.box('eau', w * 0.8, 0.06, 10, x, haut - 0.1, dz + 5.4, false);
    // Vasque au pied de la chute.
    b.add('eau', new THREE.CylinderGeometry(1, 1, 0.08, 28).scale(w * 0.72, 1, 4.6).translate(x, bas + 0.62, dz - 5.4), undefined, false);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, r = 0.5 + hash2(k, i, 7) * 0.9; if (Math.cos(a) > 0.45) continue; b.add('travertin', rocher(r * 1.2, r * 0.7, r, k + i * 20, 1), at(x + Math.sin(a) * w * 0.76, bas + 0.4, dz - 5.4 + Math.cos(a) * 4.9)); }
    // Escalier de pierre le long de la chute, avec garde-corps.
    const sx = axe(z) - w / 2 - 6.2, z0 = z - 9.5, z1 = z + 8.5, y0 = s.sol(sx, z0) + 0.03, y1 = Math.max(s.sol(sx, z1), haut - 0.3) + 0.03, n = Math.max(1, Math.ceil((y1 - y0) / 0.24));
    for (let k = 0; k < n; k++) { const zz = z0 + ((z1 - z0) * (k + 0.5)) / n, yy = y0 + ((y1 - y0) * (k + 1)) / n; b.box('pierre', 2, 1.4, (z1 - z0) / n + 0.02, sx, yy - 0.7, zz); }
    const L = Math.hypot(z1 - z0, y1 - y0), q = at(sx + 1, y0, z0, -Math.PI / 2).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(y1 - y0, z1 - z0)));
    b.add('fer', new THREE.BoxGeometry(L, 0.05, 0.05).translate(L / 2, 1.05, 0), q, false); for (let k = 0; k <= 8; k++) b.add('fer', new THREE.BoxGeometry(0.05, 1.1, 0.05).translate((k * L) / 8, 0.5, 0), q, false);
    zones.push([x - w - 4, z - 11, x + w + 1, z + 8]);
  });
  // --- Ruisseau --------------------------------------------------------------------
  for (let z = -30; z < 235; z += 3) {
    if (OURIT.marches.some((m) => Math.abs(m - pz - z - 2) < 8)) continue;
    const g = new THREE.PlaneGeometry(1, 1, 4, 2).rotateX(-Math.PI / 2), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const zz = z + (p.getZ(i) + 0.5) * 3.1, w = 3.4 + noise2(zz / 9, 2, 5) * 1.1, xx = axe(zz) + p.getX(i) * w; p.setXYZ(i, xx, s.sol(xx, zz) + 0.16, zz); }
    g.computeVertexNormals(); b.add('eau', g, undefined, false);
    if (hash2(z, 3) > 0.35) { const k = hash2(z, 4) > 0.5 ? 1 : -1, r = 0.35 + hash2(z, 5) * 0.8, x = axe(z) + k * (2.3 + hash2(z, 6) * 2.4); b.add('roche', rocher(r * 1.3, r, r * 1.1, z + 300, 1), at(x, s.sol(x, z) + r * 0.2, z)); }
  }
  // --- Parois : gros rochers rouges et ocre --------------------------------------------
  for (let i = 0; i < 84; i++) {
    const z = 60 + hash2(i, 1, 5) * 200, k = i % 2 ? 1 : -1, d = 24 + hash2(i, 2, 5) * 25, x = axe(z) + k * d, r = 3.5 + hash2(i, 3, 5) * 6;
    if (Math.abs(z - (596 - pz)) < 9 && d > 34) continue;
    b.add(hash2(i, 4) > 0.4 ? 'travertin' : 'roche', rocher(r, r * (0.8 + hash2(i, 5) * 0.8), r * 1.25, i + 40, 3), at(x, s.sol(x, z) - r * 0.1, z, hash2(i, 6) * 6));
  }

  // --- Viaduc ferroviaire en arc ---------------------------------------------------------
  const vz = 596 - pz, vx = axe(vz), tab = Math.min(s.sol(vx - 62, vz), s.sol(vx + 62, vz)) + 1.5, S = 40, f = at(vx, tab, vz);
  const arcY = (x: number, e = 0) => -3.4 - e - 21 * (x / S) ** 2;
  const barre = (ax: number, ay: number, bx: number, by: number, z: number, t = 0.28) => { const L = Math.hypot(bx - ax, by - ay); b.add('fer', new THREE.BoxGeometry(L, t, t).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, z), f, false); };
  b.add('fer', new THREE.BoxGeometry(S * 2 + 6, 0.9, 5).translate(0, -0.75, 0), f); b.add('pierre', new THREE.BoxGeometry(S * 2 + 52, 0.3, 4.6).translate(0, -0.15, 0), f);
  const N = 16, st = (S * 2) / N;
  for (const z of [-2, 2]) {
    for (let i = 0; i < N; i++) {
      const a = -S + i * st, c = a + st;
      barre(a, arcY(a), c, arcY(c), z, 0.42); barre(a, arcY(a, 1.9), c, arcY(c, 1.9), z, 0.42);
      barre(a, arcY(a, i % 2 ? 0 : 1.9), c, arcY(c, i % 2 ? 1.9 : 0), z, 0.18); barre(a, arcY(a, 1.9), a, arcY(a) < -1.4 ? -1 : arcY(a), z, 0.22);
      if (i % 2 === 0 && arcY(a) < -7) barre(a, arcY(a), c, -1.2, z, 0.12);
    }
    b.add('fer', new THREE.BoxGeometry(S * 2 + 52, 0.07, 0.07).translate(0, 1.15, z * 1.12), f, false); for (let x = -S - 24; x <= S + 24; x += 2.6) b.add('fer', new THREE.BoxGeometry(0.06, 1.2, 0.06).translate(x, 0.55, z * 1.12), f, false);
    b.solide(new THREE.BoxGeometry(S * 2 + 52, 2.4, 0.2).translate(0, 1.2, z * 1.12), f);
  }
  for (let i = 0; i <= N; i++) { const x = -S + i * st; b.add('fer', new THREE.BoxGeometry(0.2, 0.2, 4).translate(x, arcY(x, 1.9), 0), f, false); }
  for (const z of [-0.72, 0.72]) b.add('fer', new THREE.BoxGeometry(S * 2 + 52, 0.14, 0.08).translate(0, 0.14, z), f, false); for (let x = -S - 25; x < S + 25; x += 0.75) b.add('bois', new THREE.BoxGeometry(0.24, 0.1, 2.4).translate(x, 0.04, 0), f, false);
  for (const k of [-1, 1]) { b.add('pierre', new THREE.BoxGeometry(8, 34, 7).translate(k * (S + 3.8), -17.9, 0), f); b.add('pierre', new THREE.BoxGeometry(8.6, 0.6, 7.6).translate(k * (S + 3.8), -1.4, 0), f, false); b.add('pierre', new THREE.BoxGeometry(20, 14, 5).translate(k * (S + 16), -7.6, 0), f); }

  // --- Terrasse et café aux piliers de béton ------------------------------------------------
  b.box('dalle', 25, 2.4, 24, -1.5, -1, 0);
  balustrade(b, undefined, 11, -12, 11, 12, 0.2); balustrade(b, undefined, -14, 12, 11, 12, 0.2); balustrade(b, undefined, 4, -12, 11, -12, 0.2);
  b.box('pierre', 6, 4.2, 14, -10.5, 2.1, 3); gable(b, undefined, -14, -2.4, -5, 11, 4.2, 1.8, 'z', 'tuile', 'pierre');
  for (const z of [-4, 0, 4, 8, 10.4]) b.box('marbre', 0.42, 4.1, 0.42, -3, 2.2, z); b.box('bois', 5, 0.14, 15.4, -5, 4.1, 3, false);
  const c = at(-7.5, 0.2, 3, Math.PI / 2);
  for (const x of [-4.5, 0, 4.5]) { const o: P2[] = shift(rect(-1.1, x ? 0.9 : 0, 1.1, 2.8), x); b.add(x ? 'vitre' : 'bois', plate(o, [], 0, 0.06), c, false); }
  for (const [x, z] of [[3, -6], [6.5, -1], [3, 4], [7, 8]]) { b.add('marbre', new THREE.CylinderGeometry(0.55, 0.55, 0.06, 18).translate(x, 0.98, z)); b.add('fer', new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8).translate(x, 0.6, z), undefined, false); for (const k of [-1, 1]) b.box('bois', 0.45, 0.45, 0.45, x + k * 0.95, 0.42, z); }
  banc(b, undefined, 0, 10.6, 0, 0.2);
  s.pave('dalle', [-24, -38, -6, -11]);
  return s.finish({
    zones: [...zones, [-15, -13, 12, 18], [vx - 72, vz - 5, vx + 72, vz + 5]], libres: [[-25, -39, -5, -11], [12, -34, 42, 64]],
    arbres: [[-20, 16, 'feuillu', 1.1], [-19, 2, 'feuillu', 1], [16, -14, 'feuillu', 1], [-3, -18, 'feuillu', 0.9]],
    focus: [axe(100), 30, 100],
    plan: [Array.from({ length: 30 }, (_, i) => i * 9 - 24).flatMap((z, i, a) => [[axe(z) - 3, z] as P2].concat(i === a.length - 1 ? a.slice().reverse().map((q): P2 => [axe(q) + 3, q]) : [])), [[vx - 64, vz - 2.5], [vx + 64, vz - 2.5], [vx + 64, vz + 2.5], [vx - 64, vz + 2.5]]],
  });
};
