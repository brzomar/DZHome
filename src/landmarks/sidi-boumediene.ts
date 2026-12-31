import * as THREE from 'three';
import { arcade, archBand, at, balustrade, banc, fontaine, gable, hip, horseshoe, lampadaire, merlons, minaretCarre, plate, pointed, porteArc, rect, shift } from './kit';
import { Site } from './site';
import type { LandmarkFactory } from './types';

export const sidiBoumediene: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, W = 9.5;
  // --- Mosquée ------------------------------------------------------------
  const mur = (x0: number, z0: number, x1: number, z1: number, h: number) => b.box('creme', x1 - x0, h + 2, z1 - z0, (x0 + x1) / 2, h / 2 - 1, (z0 + z1) / 2);
  mur(-W, 5, W, 20, 6.4); mur(-W, -9, -W + 0.8, 5, 6.4); mur(W - 0.8, -9, W, 5, 6.4); mur(-W, -9, -4.6, -7, 6.4); mur(4.6, -9, W, -7, 6.4);
  for (let i = 0; i < 5; i++) { const x = -W + i * 3.8; if (i !== 2) gable(b, undefined, x, x + 3.8, 5, 20, 6.4, 1.5, 'z', 'vernis', 'creme'); }
  gable(b, undefined, -1.9, 1.9, 5, 14.8, 6.4, 1.5, 'z', 'vernis', 'creme');
  b.box('creme', 5, 2.8, 5, 0, 7.6, 17.4); hip(b, undefined, -2.5, 2.5, 14.9, 19.9, 9, 1.9, 'vernis');
  for (const k of [-1, 1]) gable(b, undefined, k < 0 ? -W : W - 3.4, k < 0 ? -W + 3.4 : W, -8.8, 5, 6.4, 1.1, 'z', 'vernis', 'creme');
  for (const [m, l] of [[at(W, 0, 5, Math.PI / 2), [-12, -7, -2, 3, 8]], [at(-W, 0, 5, -Math.PI / 2), [-8, -3, 2, 7, 12]]] as const) for (const x of l) { b.add('fer', plate(shift(horseshoe(0.7, 3.6, 4.6), x), [], 0, 0.04), m, false); b.add('stuc', plate(shift(rect(-0.6, 3.3, 0.6, 5.4), x), [shift(horseshoe(0.7, 3.6, 4.6), x)], 0, 0.08), m, false); }

  // --- Porche monumental : arc de 7 m dans un cadre de zellige --------------
  const f = at(0, 0, -11.6, Math.PI), a0 = horseshoe(4.6, 0, 4.05, 1.12), a1 = horseshoe(5.4, 0, 4.1, 1.12), a2 = horseshoe(6.1, 0, 4.15, 1.12);
  b.add('ocre', plate(rect(-5, -1.5, 5, 10.6), [shift(a0, 0)], -0.9, 0), f);
  b.add('rosace', plate(rect(-4.4, 0, 4.4, 8.5), [a2], 0, 0.08), f, false);
  b.add('brique', archBand(a2, a1, 0, 0.14), f, false); b.add('chaux', archBand(a1, a0, 0, 0.18), f, false);
  for (let i = 0; i <= 18; i++) { const t = -0.4 + (i / 18) * (Math.PI + 0.8); b.add(i % 2 ? 'turquoise' : 'brique', new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12).rotateX(Math.PI / 2).translate(Math.cos(t) * 3.75, 5.5 + Math.sin(t) * 3.4, 0.12), f, false); }
  b.add('stuc', plate(rect(-4.4, 8.7, 4.4, 9.7), [], 0, 0.1), f, false); b.add('zellige', plate(rect(-4.4, 9.85, 4.4, 10.4), [], 0, 0.1), f, false);
  for (const y of [8.6, 9.77, 10.5]) b.add('chaux', new THREE.BoxGeometry(9.2, 0.14, 0.22).translate(0, y, 0.05), f, false);
  for (let i = 0; i < 22; i++) b.add('chaux', new THREE.BoxGeometry(0.16, 0.36, 0.6).translate(-4.8 + i * 0.457, 10.75, 0.25), f, false);
  hip(b, undefined, -5, 5, -11.6, -6.6, 11, 1.5, 'vernis', 0.7);
  for (const k of [-1, 1]) { b.box('creme', 0.8, 12, 4.6, k * 4.2, 4.6, -8.9); b.add('rosace', new THREE.BoxGeometry(0.06, 2, 3.8).translate(k * 3.77, 2, -8.8), undefined, false); b.add('stuc', new THREE.BoxGeometry(0.06, 4.6, 3.8).translate(k * 3.77, 5.4, -8.8), undefined, false); }
  // Escalier de zellige et vantaux couverts de bronze.
  for (let i = 0; i < 7; i++) b.box('zellige', 7.6, 0.2 * (i + 1), 0.42, 0, 0.1 * (i + 1), -10.6 + i * 0.4);
  b.box('zellige', 7.6, 1.4, 1.4, 0, 0.7, -7.2);
  const p = at(0, 1.4, -6.6, Math.PI);
  // Vantaux de bronze étoilés dans un arc blanchi, au milieu d'un panneau de stuc sculpté.
  const baie = horseshoe(3, 0, 2.8, 1.12), jambe = horseshoe(3.36, 0, 2.8, 1.12), Z = -0.6;
  b.add('chaux', plate(rect(-3.9, -0.3, 3.9, 7.6), [horseshoe(3, -0.01, 2.8, 1.12)], Z - 0.2, 0), p);
  b.add('stucOcre', plate([[-3.75, 1.9], ...horseshoe(3.5, 1.9, 2.8, 1.12), [3.75, 1.9], [3.75, 7.6], [-3.75, 7.6]], [], 0, 0.07), p, false);
  for (const k of [-1, 1]) for (const x of [2.35, 3.2]) b.add('ocre', new THREE.BoxGeometry(0.07, 5.7, 0.06).translate(k * x, 4.75, 0.08), p, false);
  for (const k of [-1, 1]) b.add('ocre', new THREE.BoxGeometry(2, 0.08, 0.07).translate(k * 2.75, 1.92, 0.08), p, false);
  b.add('ocre', archBand(horseshoe(3.62, 1.9, 2.8, 1.12), horseshoe(3.36, 1.9, 2.8, 1.12), 0.02, 0.13), p, false);
  b.add('chaux', archBand(jambe, baie, 0, 0.1), p, false);
  for (const k of [-1, 1]) b.add('chaux', new THREE.BoxGeometry(0.42, 0.2, 0.76).translate(k * 1.6, 2.78, -0.24), p, false);
  b.add('bronze', plate(baie, [], Z - 0.05, Z + 0.06), p);
  b.add('laiton', new THREE.BoxGeometry(0.17, 5.1, 0.05).translate(0, 2.55, Z + 0.07), p, false);
  b.add('fer', new THREE.BoxGeometry(0.025, 5.1, 0.02).translate(0, 2.55, Z + 0.105), p, false);
  const clou = (x: number, y: number) => b.add('laiton', new THREE.SphereGeometry(0.03, 6, 4).translate(x, y, Z + 0.09), p, false);
  for (let j = 0; j < 38; j++) for (const k of [-1, 1]) { clou(k * 0.055, 0.12 + j * 0.13); if (j < 20) clou(k * 1.42, 0.12 + j * 0.13); }
  for (const k of [-1, 1]) { // heurtoirs ajourés
    b.add('fer', new THREE.TorusGeometry(0.17, 0.028, 6, 24).translate(k * 0.34, 2.45, Z + 0.12), p, false);
    b.add('fer', new THREE.TorusGeometry(0.08, 0.02, 6, 16).translate(k * 0.34, 2.45, Z + 0.12), p, false);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.add('fer', new THREE.BoxGeometry(0.1, 0.018, 0.03).rotateZ(a).translate(k * 0.34 + Math.cos(a) * 0.12, 2.45 + Math.sin(a) * 0.12, Z + 0.12), p, false); }
    b.add('fer', new THREE.SphereGeometry(0.045, 8, 6).translate(k * 0.34, 2.24, Z + 0.13), p, false); b.add('fer', new THREE.SphereGeometry(0.05, 8, 6).translate(k * 0.34, 2.66, Z + 0.12), p, false);
  }
  // Petite lanterne pendue sous l'arc.
  b.add('laiton', new THREE.CylinderGeometry(0.1, 0.08, 0.34, 8).translate(0.3, 4.82, -0.25), p, false);
  b.add('laiton', new THREE.ConeGeometry(0.12, 0.16, 8).translate(0.3, 5.05, -0.25), p, false); b.add('lampe', new THREE.CylinderGeometry(0.103, 0.09, 0.14, 8).translate(0.3, 4.82, -0.25), p, false);
  // Voûte à stalactites au-dessus du palier.
  for (let j = 0; j < 5; j++) for (let i = -4; i <= 4; i++) b.add('chaux', new THREE.BoxGeometry(0.62, 0.5, 0.5).translate(i * 0.84 + (j % 2) * 0.4, 5.4 + j * 0.42, 0.2 + j * 0.42), p, false);

  // --- Minaret, à droite en entrant ----------------------------------------
  minaretCarre(b, at(-W - 2.7, 0, -6.5), { w: 5.2, h: 21.6, bas: 8, mat: 'brique', panneau: [9, 16], frise: [16.8, 19.3], arcs: 4, lanterne: 4, zellige: true, ceramique: true });

  // --- Parvis et mausolée en contrebas ---------------------------------------
  s.pave('dalle', [-34, -30, 30, -10]); s.pave('dalle', [-17, -42, 11, -30]);
  const y = (x: number, z: number) => s.sol(x, z) + 0.05;
  b.box('creme', 13, 7, 12, 20.5, 1.5, -19.5); hip(b, undefined, 15.8, 25.2, -24.2, -14.8, 6.6, 3.2, 'vernis'); b.box('creme', 9, 1.8, 9, 20.5, 5.8, -19.5);
  const k = at(14, 0, -19.5, -Math.PI / 2);
  arcade(b, k, 'stuc', -2.6, 2.6, 1, { y0: 0, spring: 2.6, top: 5, z: 0.2, t: 0.4, pile: 2.6, colonnes: 0 }); porteArc(b, k, 0, 0, 2, 2.3, 0.04, { cadre: 'zellige' });
  for (const o of [-1, 1]) b.add('marbre', new THREE.CylinderGeometry(0.17, 0.2, 2.6, 12).translate(o * 1.5, 1.3, 0.75), k, true);
  hip(b, k, -2.6, 2.6, 0, 1.6, 4.9, 0.9, 'vernis', 0.3);

  // --- Médersa --------------------------------------------------------------
  const mx = -30, mz = 2, mw = 9, md = 13, cour = 4.6;
  for (const o of [-1, 1]) { b.box('ocre', mw - cour, 7.6, md * 2, mx + o * (mw + cour) / 2, 1.8, mz); gable(b, undefined, mx + (o < 0 ? -mw : cour), mx + (o < 0 ? -cour : mw), mz - md, mz + md, 5.6, 1.2, 'z', 'vernis', 'ocre'); }
  b.box('ocre', cour * 2, 7.6, 7, mx, 1.8, mz + md - 3.5); b.box('ocre', 7, 3, 7, mx, 6.6, mz + md - 3.5); hip(b, undefined, mx - 3.5, mx + 3.5, mz + md - 7, mz + md, 8.1, 2, 'vernis');
  const n = at(mx, 0, mz - md, Math.PI);
  arcade(b, n, 'ocre', -cour, cour, 1, { y0: 0, spring: 2.9, top: 7, z: -0.3, t: 0.9, pile: 6 }); b.add('rosace', plate(rect(-2.6, -0.3, 2.6, 5.3), [horseshoe(3.7, -0.01, 3, 1.12)], 0.15, 0.24), n, false); b.add('chaux', archBand(horseshoe(3.7, 0, 3, 1.12), horseshoe(3.2, 0, 2.9, 1.1), 0.15, 0.3), n, false); b.add('stuc', plate(rect(-cour, 5.6, cour, 6.8), [], 0.15, 0.24), n, false);
  merlons(b, n, 'ocre', -cour, cour, 7, -0.3, 0.8, 0.8, 0.4);
  for (const o of [-1, 1]) arcade(b, at(mx + o * cour, 0, mz + (o > 0 ? -md + 0.8 : md - 7), o > 0 ? -Math.PI / 2 : Math.PI / 2), 'stuc', 0, md * 2 - 7.8, 5, { y0: 0.1, spring: 2.4, top: 5.4, z: 0.25, t: 0.3, pile: 0.8, colonnes: 0.13 });
  porteArc(b, at(mx, 0, mz + md - 7, Math.PI), 0, 0.1, 2.4, 2.5, 0.02, { lobes: 11, cadre: 'zellige' });
  b.box('dalle', cour * 2, 0.3, md * 2 - 7, mx, -0.05, mz - 3.5); fontaine(b, undefined, mx, mz - 3, 1.1, 0.1);

  // Soutènement au nord et vue sur la plaine.
  for (const [x0, x1] of [[-34, -17], [11, 30]]) balustrade(b, undefined, x0, -30, x1, -30, Math.max(y(x0, -30), y(x1, -30)));
  for (const [x, z] of [[-14, -26], [9, -26], [-14, -39], [8, -39]]) lampadaire(b, undefined, x, z, y(x, z), 4);
  for (const x of [-24, 4]) banc(b, undefined, x, -27, 0, y(x, -27));
  // Contour de l'arc aveugle au nu du mur sud : rappelle le mihrab.
  b.add('creme', plate(pointed(3, 0, 3), [], 0, 0.7), at(0, 0, 20), true);
  return s.finish({
    zones: [[-W - 6, -13, W + 1, 21.5], [13, -26, 28, -12.5], [mx - mw - 1, mz - md - 1, mx + mw + 1, mz + md + 1]], libres: [[-36, -32, 31, -9], [-18, -44, 12, -30], [-22, -12, -8, 20]],
    arbres: [[-18, 24, 'cypres', 1], [-6, 26, 'cypres', 1.15], [6, 26, 'cypres', 1.05], [16, 23, 'cypres', 1.1], [14, 0, 'cypres', 0.95], [18, 9, 'olive', 1.1], [24, 2, 'olive', 1], [-13, -34, 'olive', 0.9], [8, -34, 'olive', 0.95]],
    focus: [0, 9, -8], decor: { soir: { sobre: true, sol: 0.08, feuilles: [[-34, -30, 30, -10]], faces: [{ cap: Math.PI, x: 0, z: -11.6, y: 5.6, l: 12, h: 12, saillie: 1.2 }] } },
    plan: [[[-W, -11], [W, -11], [W, 20], [-W, 20]], [[14, -25.5], [27, -25.5], [27, -13.5], [14, -13.5]], [[mx - mw, mz - md], [mx + mw, mz - md], [mx + mw, mz + md], [mx - mw, mz + md]]],
  });
};
