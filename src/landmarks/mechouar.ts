import * as THREE from 'three';
import { arcade, at, banc, fontaine, gable, hip, horseshoe, lampadaire, merlons, minaretCarre, plate, porteArc, rect, shift } from './kit';
import { Site, type Zone } from './site';
import type { LandmarkFactory } from './types';

const X = 64, Z0 = -58, Z1 = 62, T = 1.7;

export const mechouar: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b;
  // --- Remparts de pisé crénelés ----------------------------------------
  const mur = (ax: number, az: number, bx: number, bz: number, h: number) => {
    const L = Math.hypot(bx - ax, bz - az), y = Math.min(s.sol(ax, az), s.sol(bx, bz), 0), m = at(ax, 0, az, -Math.atan2(bz - az, bx - ax));
    b.add('pise', new THREE.BoxGeometry(L, h - y + 1.5, T).translate(L / 2, (h + y - 1.5) / 2, 0), m);
    b.add('pise', new THREE.BoxGeometry(L, 0.35, T + 0.25).translate(L / 2, h - 0.5, 0), m, false);
    merlons(b, m, 'pise', 0, L, h, 0.45, 1.1, 1.15, 0.6);
  };
  const tour = (x: number, z: number, w: number, h: number) => {
    b.box('pise', w, h + 2, w, x, h / 2 - 1, z); b.box('pise', w + 0.3, 0.4, w + 0.3, x, h - 0.4, z, false);
    for (let k = 0; k < 4; k++) merlons(b, at(x, 0, z).multiply(new THREE.Matrix4().makeRotationY((k * Math.PI) / 2)), 'pise', -w / 2, w / 2, h, w / 2 - 0.3, 1.05, 1.1, 0.6);
  };
  mur(-X, Z0, -13, Z0, 9.5); mur(13, Z0, X, Z0, 9.5); mur(-X, Z1, X, Z1, 8.5); mur(-X, Z0, -X, Z1, 9); mur(X, Z0, X, Z1, 9);
  for (const x of [-X, X]) tour(x, Z0, 6, 11.5);
  for (const x of [-X, -32, 0, 32, X]) tour(x, Z1, 5.4, 10.5);
  for (const x of [-X, X]) for (const z of [-18, 22]) tour(x, z, 5.4, 11);

  // Avant-corps et ses deux grosses tours rondes.
  const zt = Z0 - 5;
  for (const k of [-1, 1]) {
    b.add('pise', new THREE.CylinderGeometry(5.2, 5.6, 14.5, 32).translate(k * 9.6, 5.75, zt));
    b.add('pise', new THREE.CylinderGeometry(5.45, 5.45, 0.45, 32).translate(k * 9.6, 12.3, zt), undefined, false);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; merlons(b, at(k * 9.6, 0, zt).multiply(new THREE.Matrix4().makeRotationY(a)), 'pise', -0.6, 0.6, 13, 4.85, 1.1, 1.15, 0.55); }
    b.box('pise', 1.7, 12, 8, k * 12.2, 5, Z0 - 2);
  }
  const g = at(0, 0, zt - 1.4, Math.PI), po = horseshoe(4.4, -0.05, 3.6, 1.12);
  b.add('brique', plate(rect(-4.6, -1.2, 4.6, 11.2).map(([x, y]) => [x, y]), [shift(po, 0)], -3.4, 0), g);
  b.add('pierre', plate(rect(-4, 0, 4, 8), [horseshoe(5, 0, 3.7, 1.12)], 0, 0.16), g, false);
  b.add('zellige', plate(rect(-3.7, 8.3, 3.7, 9.5), [], 0, 0.1), g, false);
  merlons(b, g, 'pise', -4.6, 4.6, 11.2, -0.5, 1.1, 1.15, 0.6);
  for (const k of [-1, 1]) b.box('pise', 1.2, 8.8, 5, k * 4.6, 3.4, Z0 - 0.4);

  // --- Mosquée ancienne : seul le minaret a survécu ---------------------
  minaretCarre(b, at(-36, 0, -22), { w: 5.4, h: 20.5, bas: 8, mat: 'brique', panneau: [9.2, 15.8], frise: [16.5, 18.6], arcs: 4, lanterne: 4, zellige: true, ceramique: true });
  b.box('chaux', 18, 6.6, 15, -48, 1.8, -20); for (let i = 0; i < 4; i++) gable(b, undefined, -57 + i * 4.5, -52.5 + i * 4.5, -27.5, -12.5, 5.1, 1.5, 'z');
  for (const x of [-54, -48, -42]) porteArc(b, at(0, 0, -12.5), x, 0, 1.9, 2, 0.02, { cadre: 'creme' });

  // --- Palais : patio, bassin et pavillon --------------------------------
  const P0 = 6, P1 = 42, w = 13;
  b.box('dalle', w * 2 + 10, 0.4, P1 - P0 + 14, 0, 0, (P0 + P1) / 2 + 3);
  for (const k of [-1, 1]) {
    const m = k > 0 ? at(w, 0, P0, -Math.PI / 2) : at(-w, 0, P1, Math.PI / 2), L = P1 - P0;
    arcade(b, m, 'stuc', 0, L, 11, { y0: 0.2, spring: 2.55, top: 5, z: 0, t: 0.42, pile: 0.62, colonnes: 0.14 });
    // Galerie : mur du fond, plinthe de zellige, plafond de bois et toit.
    b.add('chaux', new THREE.BoxGeometry(L, 6.4, 0.5).translate(L / 2, 2.2, -4.2), m); b.add('rosace', new THREE.BoxGeometry(L, 2.1, 0.06).translate(L / 2, 1.25, -3.92), m, false); b.add('creme', new THREE.BoxGeometry(L, 0.12, 0.12).translate(L / 2, 2.36, -3.92), m, false);
    for (let i = 0; i < 4; i++) porteArc(b, m, 4.5 + i * 9, 0.2, 1.6, 1.9, -3.92, {});
    b.add('bois', new THREE.BoxGeometry(L, 0.12, 4.4).translate(L / 2, 5, -2.1), m, false);
    gable(b, m, 0, L, -4.5, 0.2, 5.1, 1.3, 'x');
  }
  // Pavillon à étage, au fond du bassin.
  const f = at(0, 0, P1, Math.PI);
  arcade(b, f, 'stuc', -w, w, 5, { y0: 0.2, spring: 2.9, top: 5.4, z: 0, t: 0.5, pile: 1.2, lobes: 11, colonnes: 0.17 });
  b.box('chaux', w * 2, 10, 5, 0, 4.2, P1 + 6.6); b.box('chaux', w * 2, 4, 4.4, 0, 7.2, P1 + 2.4);
  b.add('rosace', new THREE.BoxGeometry(w * 2, 2.1, 0.06).translate(0, 1.25, -4.07), f, false); b.add('creme', new THREE.BoxGeometry(w * 2, 0.12, 0.12).translate(0, 2.36, -4.07), f, false); b.box('bois', w * 2, 0.12, 4.2, 0, 5.15, P1 + 2.1, false);
  porteArc(b, f, 0, 0.2, 2.6, 2.6, -4.08, { lobes: 11 });
  for (const x of [-8, 0, 8]) for (const o of [-1, 0, 1]) {
    b.add('fer', plate(shift(horseshoe(0.7, 6.9, 8), x + o * 0.95), [], 0.2, 0.24), f, false);
    b.add('creme', plate(shift(rect(-0.47, 6.6, 0.47, 8.75), x + o * 0.95), [shift(horseshoe(0.7, 6.9, 8), x + o * 0.95)], 0.2, 0.3), f, false);
  }
  hip(b, undefined, -w, w, P1 + 0.2, P1 + 9.1, 9.2, 2.2); hip(b, undefined, -3.4, 3.4, P1 + 1.2, P1 + 8, 10.6, 2.6);
  // Entrée du palais, côté nord.
  const e = at(0, 0, P0, Math.PI);
  for (const k of [-1, 1]) b.add('chaux', new THREE.BoxGeometry(w + 2.7, 6.6, 0.6).translate(k * (w / 2 + 3.15), 2.2, 0), e);
  for (const k of [-1, 1]) { b.add('rosace', new THREE.BoxGeometry(w + 2.7, 1.9, 0.06).translate(k * (w / 2 + 3.15), 1.1, 0.32), e, false); b.add('creme', new THREE.BoxGeometry(w + 2.7, 0.12, 0.12).translate(k * (w / 2 + 3.15), 2.1, 0.33), e, false); }
  arcade(b, e, 'stuc', -2, 2, 1, { y0: 0, spring: 2.8, top: 6.4, z: 0.05, t: 0.9, pile: 1.2 });
  b.add('zellige', new THREE.BoxGeometry(5.2, 0.7, 0.14).translate(0, 6, 0.5), e, false);
  merlons(b, e, 'chaux', -w - 4.4, w + 4.4, 5.5, 0, 0.8, 0.8, 0.35);
  // Long bassin bordé de zellige, pelouses et orangers.
  const bx = 2.6, z0 = P0 + 6, z1 = P1 - 5;
  for (const [ww, d, x, z] of [[0.45, z1 - z0 + 0.9, -bx - 0.22, (z0 + z1) / 2], [0.45, z1 - z0 + 0.9, bx + 0.22, (z0 + z1) / 2], [bx * 2, 0.45, 0, z0 - 0.22], [bx * 2, 0.45, 0, z1 + 0.22]]) b.box('zellige', ww, 0.5, d, x, 0.42, z);
  b.box('eau', bx * 2, 0.05, z1 - z0, 0, 0.5, (z0 + z1) / 2, false); fontaine(b, undefined, 0, z0 - 2.8, 0.9, 0.2);
  for (const k of [-1, 1]) for (const [a, c] of [[z0, 22.6], [25.4, z1]]) b.box('gazon', 5.4, 0.16, c - a, k * 7.1, 0.24, (a + c) / 2, false);

  // --- Jardins et esplanade ----------------------------------------------
  s.pave('dalle', [-5, Z0 - 6, 5, P0]); s.pave('dalle', [-46, -85, 46, Z0 - 4]); s.pave('dalle', [-60, -6, 60, 1], 0.09);
  for (const k of [-1, 1]) s.parterre(k < 0 ? [-43, -80, -20, -65] : [20, -80, 43, -65]);
  const y = (x: number, z: number) => s.sol(x, z) + 0.05;
  const arbres: [number, number, 'palmier' | 'feuillu' | 'oranger' | 'cypres' | 'olive', number?][] = [];
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) arbres.push([k * (23 + i * 8.5), -72.5, 'palmier', 1 + (i % 2) * 0.12]);
    for (let i = 0; i < 4; i++) arbres.push([k * 9.5, -46 + i * 11, 'cypres', 0.8]);
    for (const z of [14.5, 19.5, 28, 34]) arbres.push([k * 7.1, z, 'oranger', 1.1]);
    for (const [x, z] of [[24, -40], [36, -34], [50, -44], [66, -36], [28, 14], [40, 24], [56, 14], [70, 30], [32, 44], [52, 46], [72, 50], [70, -4]]) arbres.push([k * x, z + (k > 0 ? 0 : 4), x % 4 ? 'olive' : 'feuillu', 0.95]);
    for (const z of [-82]) lampadaire(b, undefined, k * 12, z, y(k * 12, z)); for (const z of [-40, -20]) lampadaire(b, undefined, k * 6.4, z);
    for (const z of [-76, -69]) banc(b, undefined, k * 18, z, Math.PI / 2, y(k * 16, z));
  }
  const zones: Zone[] = [[-X - 4, Z0 - 4, X + 4, Z0 + 3], [-X - 4, Z1 - 3, X + 4, Z1 + 4], [-X - 4, Z0, -X + 4, Z1], [X - 4, Z0, X + 4, Z1], [-15, Z0 - 13, 15, Z0], [-58, -28, -32, -11], [-w - 5, P0 - 1, w + 5, P1 + 10]];
  return s.finish({
    zones, libres: [[-X, Z0, X, Z1], [-47, -86, 47, Z0]],
    arbres: arbres.filter(([x, z]) => Math.abs(x) < X - 5 && !(x > -61 && x < -30 && z > -30 && z < -8)), focus: [0, 10, Z0], decor: { soir: { sobre: true, sol: 0.1, feuilles: [[-46, -85, 46, -64], [-60, -6, 60, 1]] } },
    plan: [[[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]], [[-w, P0], [w, P0], [w, P1 + 9], [-w, P1 + 9]], [[-39, -25], [-33, -25], [-33, -19], [-39, -19]]],
  });
};
