import * as THREE from 'three';
import { hash2, noise2, smoothstep } from '../core/math';
import { OURIT, ouritAxis } from '../world/heightmap';
import { at, balustrade, banc, gable, paroi, plate, rect, rocher, shift, type P2 } from './kit';
import { Site, type Zone } from './site';
import type { Kind } from '../world/vegetation';
import type { LandmarkFactory } from './types';

/** Nappe d'eau : glisse sur la corniche, décolle, puis s'évase en tombant. UV suivant la chute. */
function nappe(w: number, h: number, elan: number, seed: number) {
  const nx = Math.ceil(w * 4), ny = Math.ceil(h * 2), avant = 4, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny + avant; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx - 0.5, t = Math.max(0, j - avant) / ny, sec = Math.max(0, avant - j) / avant;
    const bord = 1 + t * 0.3 + noise2(t * 5, seed + Math.sign(u) * 3, 6) * 0.14 * Math.abs(u) * 2;
    pos.push(u * w * bord, h * (1 - t) - sec * 0.35, sec * 2.6 - Math.sqrt(t) * elan + noise2(u * w * 1.6, t * h * 0.35, seed) * 0.35 * (0.2 + t));
    uv.push((u * w) / 4 + seed * 0.37, -(t * h - sec * 2.6) / 5);
    if (i < nx && j < ny + avant) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export const elOurit: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, [px, pz] = place.position;
  const axe = (z: number) => ouritAxis(z + pz) - px, sol = (z: number, d = 0) => s.sol(axe(z) + d, z);
  const zones: Zone[] = [];
  const vz = OURIT.marches[3] + 12 - pz;
  const arbres: [number, number, Kind, number?, number?][] = [];
  const buisson = (x: number, z: number, t: number, y?: number) => arbres.push([x, z, 'buisson', t, y]);
  /** Chute double épaisseur, avec son bouillon d'écume. */
  const chute = (x: number, z: number, bas: number, h: number, w: number, seed: number) => {
    for (const [k, e] of [[1, 1.5], [0.82, 1.9], [0.5, 2.15]]) b.add('chute', nappe(w * k, h, e, seed + k * 9), at(x, bas, z), false, true);
    for (let k = 0; k < 5; k++) b.add('ecume', new THREE.PlaneGeometry(w * 1.5, 2.6).translate((hash2(k, seed) - 0.5) * w * 0.7, 0.7, 0), at(x, bas, z - 2.2 - k * 0.35, (k - 2) * 0.22), false, true);
    b.add('ecume', new THREE.PlaneGeometry(w * 2.6, 6.5).rotateX(-Math.PI / 2), at(x, bas + 0.09, z - 3), false, true);
  };

  // --- Grande cascade : corniche sombre, deux chutes jumelles et bassin vert --------------------
  const { bassin } = OURIT, bx = bassin.x - px, bz = bassin.z - pz, eau = bassin.eau - s.ground;
  const m0 = OURIT.marches[0] - pz, front = m0 - 6, cy = sol(m0 + 8) + 0.7, cx = 36;
  const corniche = (x: number) => cy - eau + 1.2 + noise2(x / 7, 3, 8) * 0.5 + smoothstep(16, 26, Math.abs(x - 29)) * 0.8;
  b.add('humide', paroi(66, corniche, 15, 5, 0.8, 0.9), at(7, eau - 1.2, front));
  b.box('eau', 9, 0.1, 13, cx, cy + 0.12, front + 8.6, false);
  chute(cx + 2.9, front - 0.4, eau, cy - eau + 0.25, 2.5, 2); chute(cx - 1.9, front - 0.7, eau, cy - eau + 0.25, 3.7, 5);
  // Lèvre rocheuse qui sépare les deux chutes, et gros bloc tombé à leur pied.
  b.add('humide', rocher(0.8, 1, 1.9, 3, 2), at(cx + 0.75, cy + 0.1, front + 0.4)); b.add('roche', rocher(3.1, 2.7, 2.6, 21, 3), at(cx + 3.6, eau + 1, front - 5.4));
  b.add('bassin', new THREE.CircleGeometry(1.14, 48).rotateX(-Math.PI / 2).scale(bassin.rx, 1, bassin.rz).translate(bx, eau, bz), undefined, false);
  for (let k = 0; k < 74; k++) {
    const a = (k / 74) * Math.PI * 2, c = Math.cos(a), r = 0.5 + hash2(k, 1, 7) ** 2 * 1.7, e = 1 + hash2(k, 2, 7) * 0.2;
    if (c > 0.55) continue; // le fond du bassin touche la paroi
    const x = bx + Math.sin(a) * bassin.rx * e, z = bz + c * bassin.rz * e;
    b.add(k % 5 ? 'roche' : 'travertin', rocher(r * 1.3, r * 0.75, r, k + 60, 1), at(x, Math.max(eau - 0.1, s.sol(x, z)) + r * 0.1, z, k));
    if (c > -0.35) buisson(x + Math.sin(a) * 2.6, z + c * 2.4, 0.7 + hash2(k, 4, 7) * 0.7);
  }
  // Verdure accrochée à la paroi et sur la corniche.
  for (let k = 0; k < 46; k++) { const x = 13 + hash2(k, 1, 9) * 56, v = hash2(k, 2, 9); if (Math.abs(x - cx) < 6.5) continue; const top = k % 3 > 0; buisson(x, front + (top ? 1.5 + v * 8 : -0.6), top ? 0.8 + v * 0.8 : 0.5 + v * 0.5, top ? corniche(x - 7) + eau - 1.3 : eau + 1 + v * (cy - eau - 2)); }
  zones.push([7, 20, 74, m0 + 9]);

  // --- Falaise orange, à droite du bassin ----------------------------------------------------------
  const cret = (u: number) => 2 + smoothstep(0, 9, u) * 22 + Math.round(noise2(u / 5, 1, 12) * 2.4) * 1.6 + smoothstep(22, 40, u) * 6;
  b.add('falaise', paroi(50, cret, 28, 9, 1.5), at(5, -3, 25, -1.389));
  for (let k = 0; k < 40; k++) { const u = 3 + hash2(k, 1, 15) * 44, v = hash2(k, 2, 15), top = k % 2 > 0; buisson(5 + u * 0.18 + (top ? -2 - v * 9 : 0.4), 25 + u * 0.98, top ? 1 + v * 0.8 : 0.55 + v * 0.6, top ? cret(u) - 3.2 : cret(u) * (0.25 + v * 0.65) - 3); }

  // --- Café sur piliers de béton, à gauche des chutes ----------------------------------------------------
  const kx = 60, kz = 42, ky = eau + 7.6;
  b.box('creme', 15, 0.55, 10, kx, ky, kz); b.box('creme', 15.4, 0.3, 10.4, kx, ky + 0.35, kz, false);
  for (let i = 0; i < 6; i++) for (const z of [-4.5, 0, 4.5]) { const x = kx - 7 + i * 2.8, y = s.sol(x, kz + z) - 0.6; b.box('creme', 0.55, ky - y, 0.55, x, (ky + y) / 2, kz + z); }
  for (const [x0, z0, x1, z1] of [[-7.3, -4.9, 7.3, -4.9], [-7.3, 4.9, -7.3, -4.9]]) balustrade(b, undefined, kx + x0, kz + z0, kx + x1, kz + z1, ky + 0.5);
  b.box('bois', 6.4, 2.5, 4.4, kx - 3.4, ky + 1.75, kz + 1.8); b.box('vitre', 4.6, 1.2, 0.1, kx - 3.4, ky + 2, kz - 0.42, false); b.add('tuile', new THREE.BoxGeometry(7.6, 0.16, 6).rotateX(-0.12).translate(kx - 3.4, ky + 3.3, kz + 1.4), undefined, false);
  for (const [x, z, c] of [[3, -2.6, 'rouge'], [5.6, 1.4, 'chaux'], [-5.4, -2.9, 'rouge']] as const) { b.add('fer', new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6).translate(kx + x, ky + 1.7, kz + z), undefined, false); b.add(c, new THREE.ConeGeometry(1.5, 0.6, 8).translate(kx + x, ky + 2.9, kz + z), undefined, false); b.add('marbre', new THREE.CylinderGeometry(0.5, 0.5, 0.06, 14).translate(kx + x, ky + 1.2, kz + z), undefined, false); }

  // --- Les six cascades du haut, plus modestes -----------------------------------------------------------------
  OURIT.marches.slice(1).forEach((m, i) => {
    const z = m - pz, x = axe(z), bas = sol(z - 7) - 0.2, haut = sol(z + 7) + 0.5, h = haut - bas, zf = z - 5, w = 3.4 - (i % 3) * 0.5;
    b.add('humide', paroi(32, (u) => h + 1 + noise2(u / 5, i, 8) * 0.8 + smoothstep(6, 15, Math.abs(u - 16)) * 2.5, 13, i + 30, 0.8), at(x - 16, bas - 1, zf));
    b.box('eau', w * 2, 0.1, 11, x, haut + 0.05, zf + 7.4, false);
    if (i % 2) chute(x, zf - 0.4, bas + 0.3, h, w + 0.6, i + 20); else { chute(x + 2, zf - 0.4, bas + 0.3, h, w * 0.7, i + 20); chute(x - 1.6, zf - 0.6, bas + 0.3, h, w, i + 28); }
    b.add('eau', new THREE.CylinderGeometry(1, 1, 0.08, 28).scale(6.5, 1, 4.4).translate(x, bas + 0.35, zf - 4), undefined, false);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, r = 0.5 + hash2(k, i, 7) * 0.9; if (Math.cos(a) > 0.45) continue; b.add('roche', rocher(r * 1.2, r * 0.7, r, k + i * 20, 1), at(x + Math.sin(a) * 6.8, bas + 0.2, zf - 4 + Math.cos(a) * 4.7)); }
    for (let k = 0; k < 12; k++) { const d = (k % 2 ? 1 : -1) * (5 + hash2(k, i, 17) * 11); buisson(x + d, zf + 1.4 + hash2(k, i, 18) * 4, 0.8 + hash2(k, i, 19) * 0.8, haut + 0.2); }
    zones.push([x - 17, z - 11, x + 17, z + 8]);
  });

  // --- Ruisseau --------------------------------------------------------------------
  for (let z = -30; z < 235; z += 3) {
    if (z > bz - bassin.rz - 2 && z < m0 + 7) continue;
    if (OURIT.marches.some((m) => Math.abs(m - pz - z - 2) < 8)) continue;
    const g = new THREE.PlaneGeometry(1, 1, 4, 2).rotateX(-Math.PI / 2), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const zz = z + (p.getZ(i) + 0.5) * 3.1, w = 3.4 + noise2(zz / 9, 2, 5) * 1.1, xx = axe(zz) + p.getX(i) * w; p.setXYZ(i, xx, s.sol(xx, zz) + 0.16, zz); }
    g.computeVertexNormals(); b.add('eau', g, undefined, false);
    if (hash2(z, 3) > 0.35) { const k = hash2(z, 4) > 0.5 ? 1 : -1, r = 0.35 + hash2(z, 5) * 0.8, x = axe(z) + k * (2.3 + hash2(z, 6) * 2.4); b.add('roche', rocher(r * 1.3, r, r * 1.1, z + 300, 1), at(x, s.sol(x, z) + r * 0.2, z)); }
  }

  // --- Versants : bancs de falaise au-dessus d'un maquis dense --------------------------------------------
  for (let i = 0; i < 14; i++) {
    const k = i % 2 ? 1 : -1, z = 74 + i * 11, d = 30 + hash2(i, 2, 5) * 14, x = axe(z) + k * d, L = 24 + hash2(i, 3, 5) * 12, H = 8 + hash2(i, 5, 5) * 8;
    if (Math.abs(z - vz) < 16) continue;
    const u0 = k < 0 ? z - L / 2 : z + L / 2, y = Math.min(s.sol(x, z - L / 2), s.sol(x, z), s.sol(x, z + L / 2)) - 1;
    b.add('falaise', paroi(L, (u) => H * (0.45 + 0.55 * Math.sin((u / L) * Math.PI) ** 0.5) + Math.round(noise2(u / 5, i, 6) * 2) + 1, 16, i + 50, 1.2, 1.4), at(x, y, u0, (k * Math.PI) / 2), false);
  }
  for (let i = 0; i < 520; i++) {
    const z = 18 + hash2(i, 1, 21) * 215, x = axe(z) + (hash2(i, 2, 21) - 0.5) * 130;
    if (x < 14 && z < 72 || Math.abs(x - axe(z)) < (z > m0 ? 6 : 20) || (z < m0 + 6 && z > 24 && x < 70) || Math.abs(z - vz) < 6) continue;
    buisson(x, z, 1 + hash2(i, 3, 21) * 1.5);
  }

  // --- Viaduc ferroviaire en arc ---------------------------------------------------------
  const vx = axe(vz), tab = sol(vz) + 31, S = 40, f = at(vx, tab, vz);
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
  balustrade(b, undefined, 11, -12, 11, 3, 0.2); balustrade(b, undefined, -14, 12, 11, 12, 0.2); balustrade(b, undefined, 4, -12, 11, -12, 0.2);
  b.box('pierre', 6, 4.2, 14, -10.5, 2.1, 3); gable(b, undefined, -14, -2.4, -5, 11, 4.2, 1.8, 'z', 'tuile', 'pierre');
  for (const z of [-4, 0, 4, 8, 10.4]) b.box('marbre', 0.42, 4.1, 0.42, -3, 2.2, z); b.box('bois', 5, 0.14, 15.4, -5, 4.1, 3, false);
  const c = at(-7.5, 0.2, 3, Math.PI / 2);
  for (const x of [-4.5, 0, 4.5]) { const o: P2[] = shift(rect(-1.1, x ? 0.9 : 0, 1.1, 2.8), x); b.add(x ? 'vitre' : 'bois', plate(o, [], 0, 0.06), c, false); }
  for (const [x, z] of [[3, -6], [6.5, -1], [3, 4], [7, 8]]) { b.add('marbre', new THREE.CylinderGeometry(0.55, 0.55, 0.06, 18).translate(x, 0.98, z)); b.add('fer', new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8).translate(x, 0.6, z), undefined, false); for (const k of [-1, 1]) b.box('bois', 0.45, 0.45, 0.45, x + k * 0.95, 0.42, z); }
  banc(b, undefined, 0, 10.6, 0, 0.2);
  // Belvédère face aux grandes chutes : garde-corps fin pour ne pas cacher le bassin, marches vers la pelouse.
  b.box('dalle', 26, 2.4, 9.4, 24, -1, 7.7); b.box('creme', 26.1, 2.3, 0.3, 24, -1.02, 12.45, false);
  const garde = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), q = at(x0, 0.2, z0, -Math.atan2(z1 - z0, x1 - x0));
    for (const y of [0.12, 1]) b.add('fer', new THREE.BoxGeometry(L, 0.05, 0.05).translate(L / 2, y, 0), q, false);
    for (let k = 0; k <= L / 0.9; k++) b.add('fer', new THREE.BoxGeometry(0.04, 1, 0.04).translate(k * 0.9, 0.5, 0), q, false);
    b.solide(new THREE.BoxGeometry(L, 1.6, 0.12).translate(L / 2, 0.8, 0), q);
  };
  garde(11, 12.3, 36.9, 12.3); garde(36.9, 12.3, 36.9, 3.1); garde(30, 3.1, 36.9, 3.1); garde(11, 3.1, 22, 3.1);
  for (let k = 1; k <= 9; k++) b.box('dalle', 8, 1.4, 0.42, 26, 0.2 - k * 0.2 - 0.7, 3 - k * 0.4 + 0.2);
  banc(b, undefined, 16, 5, 0, 0.2); banc(b, undefined, 33, 5, 0, 0.2);
  s.pave('dalle', [-24, -38, -6, -11]);
  // Rideau d'arbres vers la route et la ville : le site est en pleine nature.
  for (let i = 0; i < 60; i++) {
    const h = hash2(i, 1, 33), v = hash2(i, 2, 33), t = 0.8 + hash2(i, 3, 33) * 0.6, kind: Kind = i % 5 === 0 ? 'cypres' : i % 3 ? 'olive' : 'feuillu';
    if (i < 18) arbres.push([-37 + h * 9, -48 + v * 56, kind, t]); else arbres.push([-34 + ((i - 18 + h) / 42) * 110, -100 + v * 30, kind, t]);
  }
  return s.finish({
    zones: [...zones, [-15, -13, 12, 18], [11, -2, 38, 14], [vx - 72, vz - 5, vx + 72, vz + 5]], libres: [[-25, -39, -5, -11], [12, -34, 42, 64]],
    arbres: [...arbres, [-20, 16, 'feuillu', 1.1], [-19, 2, 'feuillu', 1], [16, -14, 'feuillu', 1], [-3, -18, 'feuillu', 0.9]],
    focus: [axe(100), 30, 100], decor: { soir: { sobre: true, sol: 0.08, feuilles: [[-23, -38, -7, -11], [11, -2, 38, 13]] } },
    plan: [Array.from({ length: 30 }, (_, i) => i * 9 - 24).flatMap((z, i, a) => [[axe(z) - 3, z] as P2].concat(i === a.length - 1 ? a.slice().reverse().map((q): P2 => [axe(q) + 3, q]) : [])), [[vx - 64, vz - 2.5], [vx + 64, vz - 2.5], [vx + 64, vz + 2.5], [vx - 64, vz + 2.5]]],
  });
};
