import * as THREE from 'three';
import { arcade, archBand, at, balustrade, banc, column, horseshoe, plate, porteArc, rect, rocher, shift, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';

export const santaCruz: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b;
  s.pave('dalle', [-34, -28.5, 41, 12], 0.08); s.pave('dalle', [-34, 12, 27, 30], 0.08); s.pave('tomette', [-13, -16, 13, 8], 0.12);
  balustrade(b, undefined, -34, -28.5, 41, -28.5); balustrade(b, undefined, -34, 10, -34, -28.5); balustrade(b, undefined, 41, -28.5, 41, 12); balustrade(b, undefined, 28, 12, 41, 12);

  // --- Cloître : trois galeries ouvertes sur la cour et sur la mer ----------
  arcade(b, undefined, 'creme', -13, 13, 7, { y0: 0, spring: 1.9, top: 4.4, z: -16, t: 0.5, pile: 1.1, swell: 1.001 });
  arcade(b, undefined, 'creme', -17, 17, 9, { y0: 0, spring: 1.9, top: 4.4, z: -20, t: 0.5, pile: 1.1, swell: 1.001 });
  for (const k of [-1, 1]) {
    arcade(b, at(k * 13, 0, 8, Math.PI / 2), 'creme', 0, 24, 6, { y0: 0, spring: 1.9, top: 4.4, z: 0, t: 0.5, pile: 1.1, swell: 1.001 });
    if (k < 0) arcade(b, at(-17, 0, 8, Math.PI / 2), 'creme', 0, 28, 7, { y0: 0, spring: 1.9, top: 4.4, z: 0, t: 0.5, pile: 1.1, swell: 1.001 });
    b.box('creme', 5, 0.4, 28.5, k * 15, 4.5, -6); b.box('chaux', 5.4, 0.16, 28.9, k * 15, 4.76, -6, false);
    b.box('creme', 4.5, 4.4, 0.5, k * 15, 2.2, 8); for (const x of [-7.5, 7.5]) banc(b, undefined, x, -9 + k * 5, Math.PI / 2, 0.1);
  }
  b.box('creme', 26, 0.4, 4.5, 0, 4.5, -18); b.box('chaux', 26, 0.16, 4.9, 0, 4.76, -18, false); b.box('creme', 0.5, 4.4, 28, 17, 2.2, -6);
  b.add('roche', new THREE.CylinderGeometry(2.3, 2.6, 0.55, 20).translate(0, 0.27, -11.5));

  // --- Tour de la Vierge ----------------------------------------------------
  const T = at(0, 0, -23.6), brique = 'briqueJaune' as const, passage = horseshoe(2.4, -0.3, 2.6, 1.001);
  for (let k = 0; k < 4; k++) {
    const f = T.clone().multiply(new THREE.Matrix4().makeRotationY((k * Math.PI) / 2));
    const bas: P2[] = [[-3, -0.3], ...passage, [3, -0.3], [3, 6.2], [-3, 6.2]];
    b.add(brique, plate(bas, [], 2.3, 3), f);
    b.add('creme', archBand(horseshoe(2.8, 0, 2.6, 1.001), horseshoe(2.4, 0, 2.6, 1.001), 3, 3.1), f, false);
    const l = [shift(horseshoe(0.95, 7.6, 12.2, 1.001), -0.75), shift(horseshoe(0.95, 7.6, 12.2, 1.001), 0.75)];
    b.add(brique, plate(rect(-2.4, 6.2, 2.4, 14.6), l, 1.9, 2.4), f, false);
    for (const [y, w] of [[6.2, 6.4], [7.1, 5.3], [14.6, 5.5], [15.1, 5.1]]) b.add('creme', new THREE.BoxGeometry(w, 0.28, 0.5).translate(0, y, w / 2 - 0.25), f, false);
    // Contreforts d'angle et pinacles, puis arcs montant vers la statue.
    b.add(brique, new THREE.BoxGeometry(0.9, 8.6, 0.9).translate(2.35, 10.5, 2.35), f, false); b.add('creme', new THREE.BoxGeometry(1.05, 2.4, 1.05).translate(2.2, 16.2, 2.2), f, false); b.add('creme', new THREE.ConeGeometry(0.72, 0.8, 4).rotateY(Math.PI / 4).translate(2.2, 17.8, 2.2), f, false);
    b.add('creme', plate([[2.5, 15.2], [2.3, 17.4], [1.7, 19.2], [0.7, 20.6], [0, 20.8], [0, 20], [0.5, 19.8], [1.2, 18.6], [1.6, 17], [1.7, 15.2]], [], -0.4, 0.4), f.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4)), false);
  }
  b.add('creme', new THREE.BoxGeometry(5.6, 0.3, 5.6).translate(0, 6.1, 0), T); b.add('creme', new THREE.BoxGeometry(5, 0.3, 5).translate(0, 15, 0), T, false);
  b.add('creme', new THREE.CylinderGeometry(0.95, 1.15, 0.9, 16).translate(0, 21.1, 0), T, false);
  const robe = new THREE.LatheGeometry([[0, 0], [0.92, 0], [0.86, 0.6], [0.7, 1.7], [0.6, 2.5], [0.66, 3.1], [0.5, 3.5], [0.2, 3.7], [0.17, 3.85]].map(([r, y]) => new THREE.Vector2(r, y)), 18).scale(1, 1, 0.8);
  b.add('chaux', robe.translate(0, 21.5, 0), T, false); b.add('chaux', new THREE.SphereGeometry(0.33, 16, 12).scale(1, 1.2, 1).translate(0, 25.55, 0), T, false);
  b.add('chaux', new THREE.SphereGeometry(0.42, 16, 10, 0, 6.3, 0, 1.9).scale(1, 1.35, 1.05).translate(0, 25.55, 0.06), T, false);
  for (const k of [-1, 1]) b.add('chaux', new THREE.CylinderGeometry(0.13, 0.2, 1.5, 8).rotateZ(k * 0.62).translate(k * 0.86, 23.9, -0.2), T, false);

  // --- Basilique à coupole --------------------------------------------------
  const B = at(28, 0, -7), R = 7.6;
  b.add('creme', new THREE.BoxGeometry(19, 5, 21).translate(0, 2.3, 0), B); b.add('chaux', new THREE.BoxGeometry(19.5, 0.22, 21.5).translate(0, 4.9, 0), B, false);
  b.add('creme', new THREE.CylinderGeometry(R, R + 0.4, 3.6, 40).translate(0, 6.6, 0), B, false);
  const N = 20;
  for (let i = 0; i < N; i++) {
    const f = B.clone().multiply(at(0, 0, 0, (i / N) * Math.PI * 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, R + 0.02));
    b.add('fer', plate(horseshoe(1.05, 5.8, 7.2, 1.001), [], 0.02, 0.06), f, false); b.add('creme', archBand(horseshoe(1.5, 5.5, 7.2, 1.001), horseshoe(1.05, 5.5, 7.2, 1.001), 0.06, 0.42), f, false);
    b.add('chaux', new THREE.CylinderGeometry(1.28, 1.28, 0.6, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 8.6, 0.25), f, false);
  }
  b.add('chaux', new THREE.SphereGeometry(R + 0.65, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1).translate(0, 8.5, 0), B, false);
  b.add('chaux', new THREE.SphereGeometry(0.5, 14, 10).translate(0, 14.7, 0), B, false); b.add('chaux', new THREE.BoxGeometry(0.22, 2, 0.22).translate(0, 16, 0), B, false); b.add('chaux', new THREE.BoxGeometry(1.2, 0.22, 0.22).translate(0, 16.4, 0), B, false);
  porteArc(b, B.clone().multiply(at(0, 0, 10.5)), 0, 0, 2.4, 2.4, 0.02, { cadre: 'chaux', h: 4.4 });
  for (const x of [-6, 6]) { b.add('fer', plate(shift(horseshoe(1.3, 1.6, 2.8, 1.001), x), [], 10.5, 10.54), B, false); column(b, B, x > 0 ? 2.6 : -2.6, 0, 3.6, 11, 0.16); }

  // --- Fort espagnol, sur le pic --------------------------------------------
  const fx = -17, fz = 100, fy = s.sol(fx, fz), F = at(fx, fy, fz), H = 8;
  const tour: P2[] = [[-2, -15], [-13, -15], [-21, -20], [-16, -8], [-16, 9], [-21, 20], [-9, 15], [9, 15], [21, 20], [16, 9], [16, -8], [21, -20], [13, -15], [2, -15]];
  for (let i = 0; i < tour.length - 1; i++) {
    const [ax, az] = tour[i], [bx, bz] = tour[i + 1], L = Math.hypot(bx - ax, bz - az), f = F.clone().multiply(at(ax, 0, az, -Math.atan2(bz - az, bx - ax)));
    b.add('pierre', plate([[-0.8, -14], [L + 0.8, -14], [L + 0.8, H], [-0.8, H]], [], -1, 1), f);
    b.add('pierre', plate([[-0.8, -14], [L + 0.8, -14], [L + 0.8, -1], [-0.8, -1]], [], -2, 0), f, false);
    b.add('pierre', new THREE.BoxGeometry(L + 1.6, 0.4, 2.4).translate(L / 2, H - 1.6, 0), f, false);
  }
  b.add('pierre', plate([[-2.4, 0], ...horseshoe(3.2, 0, 2.8, 1.001), [2.4, 0], [2.4, H], [-2.4, H]], [], -1.2, 1.2), F.clone().multiply(at(0, 0, -15)));
  for (const [w, h, d, x, z] of [[11, 11, 9, 8, 7], [8, 9, 12, -10, 3], [6, 13.5, 6, 11, -3]]) { b.add('pierre', new THREE.BoxGeometry(w, h, d).translate(x, h / 2 - 0.3, z), F); b.add('pierre', new THREE.BoxGeometry(w + 0.5, 0.4, d + 0.5).translate(x, h - 1.2, z), F, false); for (let i = -1; i <= 1; i++) b.add('fer', new THREE.BoxGeometry(0.5, 0.9, 0.06).translate(x + i * w * 0.28, h * 0.6, z - d / 2 - 0.02), F, false); }
  s.pave('dalle', [fx - 13, fz - 14, fx + 13, fz + 13], 0.12);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 25 + (i % 5) * 4, x = fx + Math.sin(a) * r, z = fz + Math.cos(a) * r; if (z < fz - 8 && Math.abs(x - fx) < 22) continue; const k = 1 + (i % 4) * 0.6; b.add('roche', rocher(k * 1.4, k, k * 1.2, i + 400, 2), at(x, s.sol(x, z), z, i)); }

  return s.finish({
    zones: [[-35, -30, 42, 31], [fx - 23, fz - 22, fx + 23, fz + 23]], arbres: [[-28, 20, 'pin', 1], [-30, 4, 'pin', 0.9], [36, 22, 'pin', 1.05], [22, 25, 'palmier', 0.9]],
    focus: [0, 15, -23.6],
    plan: [[[-17, -20], [17, -20], [17, 8], [-17, 8]], [[18.5, -17.5], [37.5, -17.5], [37.5, 3.5], [18.5, 3.5]], tour.map(([x, z]) => [x + fx, z + fz])],
  });
};
