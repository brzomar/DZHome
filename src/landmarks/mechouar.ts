import * as THREE from 'three';
import { at, banc, gable, horseshoe, lampadaire, merlons, minaretCarre, plate, porteArc, rect, shift } from './kit';
import { PALAIS, palais } from './palais';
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

  // --- Palais, d'après une visite filmée ------------------------------------
  const pal = palais(s), P0 = PALAIS.zf;

  // --- Jardins et esplanade ----------------------------------------------
  s.pave('dalle', [-5, Z0 - 6, 5, P0]); s.pave('dalle', [-46, -85, 46, Z0 - 4]); s.pave('dalle', [-60, -6, 60, 1], 0.09);
  for (const k of [-1, 1]) { s.parterre(k < 0 ? [-43, -80, -20, -65] : [20, -80, 43, -65]); s.parterre(k < 0 ? [-17, -14, -5.8, -7] : [5.8, -14, 17, -7]); s.parterre(k < 0 ? [-10.9, 1.6, -5.8, 5.4] : [5.8, 1.6, 10.9, 5.4]); }
  const y = (x: number, z: number) => s.sol(x, z) + 0.05;
  const arbres: [number, number, 'palmier' | 'feuillu' | 'oranger' | 'cypres' | 'olive', number?][] = [];
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) arbres.push([k * (23 + i * 8.5), -72.5, 'palmier', 1 + (i % 2) * 0.12]);
    for (let i = 0; i < 4; i++) arbres.push([k * 9.5, -46 + i * 11, 'cypres', 0.8]);
    for (const [x, z, t] of [[8.2, -11.5, 0.9], [12.5, -9.5, 0.7]]) arbres.push([k * x, z, 'oranger', t]);
    for (const [x, z] of [[24, -40], [36, -34], [50, -44], [66, -36], [28, 14], [40, 24], [56, 14], [70, 30], [32, 44], [52, 46], [72, 50], [70, -4]]) arbres.push([k * x, z + (k > 0 ? 0 : 4), x % 4 ? 'olive' : 'feuillu', 0.95]);
    for (const z of [-82]) lampadaire(b, undefined, k * 12, z, y(k * 12, z)); for (const z of [-40, -20]) lampadaire(b, undefined, k * 6.4, z);
    for (const z of [-76, -69]) banc(b, undefined, k * 18, z, Math.PI / 2, y(k * 16, z));
  }
  const zones: Zone[] = [[-X - 4, Z0 - 4, X + 4, Z0 + 3], [-X - 4, Z1 - 3, X + 4, Z1 + 4], [-X - 4, Z0, -X + 4, Z1], [X - 4, Z0, X + 4, Z1], [-15, Z0 - 13, 15, Z0], [-58, -28, -32, -11], [-22.5, P0 - 2, 22.5, PALAIS.z1 + 1]];
  return s.finish({
    zones, libres: [[-X, Z0, X, Z1], [-47, -86, 47, Z0]],
    arbres: [...arbres.filter(([x, z]) => Math.abs(x) < X - 5 && !(x > -61 && x < -30 && z > -30 && z < -8)), ...pal.arbres], portes: [pal.porte], focus: [0, 10, Z0], decor: { soir: { sobre: true, sol: 0.1, feuilles: [[-46, -85, 46, -64], [-60, -6, 60, 1]] } },
    plan: [[[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]], pal.contour, [[-39, -25], [-33, -25], [-33, -19], [-39, -19]]],
  });
};
