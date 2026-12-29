import * as THREE from 'three';
import { archBand, arcade, at, banc, column, gable, hip, horseshoe, plate, rect, shift, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';

const Y = 2.7, B: MatKey = 'briqueJaune';
const rond = (r: number, x: number, y: number, n = 28): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i * Math.PI * 2) / n) * r, y + Math.sin((i * Math.PI * 2) / n) * r]);

export const sacreCoeur: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b;
  s.pave('dalle', [-32, 0, 32, 60], 0.08);
  // --- Parvis et grand escalier ---------------------------------------------
  b.box('marbre', 38, Y, 6.4, 0, Y / 2, 3); for (let i = 0; i < 17; i++) b.box('marbre', 38, Y - (i + 1) * 0.15, 0.37, 0, (Y - (i + 1) * 0.15) / 2, 6.38 + i * 0.36);
  for (const x of [-19.4, 19.4]) { b.box('pierreBlonde', 1, Y + 0.9, 12.6, x, (Y + 0.9) / 2, 6.1); b.box('marbre', 1.3, 0.2, 12.9, x, Y + 1, 6.1, false); }
  for (const x of [-9, 9]) for (let i = 0; i < 6; i++) { const z = 6.5 + i * 1.15, y = Y - Math.max(0, (z - 6.2) / 0.36) * 0.15; b.box('fer', 0.05, 1, 0.05, x, y + 0.5, z); if (i < 5) b.add('fer', new THREE.BoxGeometry(0.06, 0.06, 1.25).rotateX(0.395).translate(x, y + 0.77, z + 0.57), undefined, false); }

  // --- Corps central : grand arc de mosaïque --------------------------------
  const F = at(0, Y, 0), S = 11.4, R = 9.3, arc = (r: number) => horseshoe(r * 2, 0, S, 1.001);
  b.add(B, plate(arc(R + 0.5), [], -2, -0.9), F); // fond
  b.add(B, archBand(arc(R + 0.5), arc(8.9), -2, 0.35), F, false); b.add('cobalt', archBand(arc(8.9), arc(7.2), -1, 0.1), F, false); b.add('creme', archBand(arc(7.2), arc(6.9), -1, 0.35), F, false);
  b.add(B, archBand(arc(6.9), arc(6.1), -1, 0), F, false); b.add('rouge', archBand(arc(6.1), arc(5.8), -1, -0.15), F, false); b.add(B, archBand(arc(5.8), arc(5), -1, -0.4), F, false); b.add('creme', archBand(arc(5), arc(4.8), -1, -0.45), F, false);
  b.add('marbre', archBand(arc(R + 1), arc(R + 0.5), -2.2, 0.55), F, false);
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI, bas = i === 0 || i === 14, m = F.clone().multiply(at(Math.cos(a) * 8.05, S + Math.sin(a) * 8.05 - (bas ? 0.2 : 0), 0.1)), grand = i % 2 === 1;
    b.add('laiton', new THREE.TorusGeometry(grand ? 0.68 : 0.36, 0.08, 6, 24).translate(0, 0, 0.04), m, false); b.add(grand ? 'turquoise' : 'creme', new THREE.CircleGeometry(grand ? 0.62 : 0.3, 22).translate(0, 0, 0.03), m, false); if (grand) b.add('creme', new THREE.CircleGeometry(0.3, 5).translate(0, 0, 0.05), m, false);
  }
  for (const k of [-1, 1]) for (let j = 0; j < 7; j++) { const m = F.clone().multiply(at(k * 8.05, 1.6 + j * 1.35, 0.1)); b.add('laiton', plate([[0, -0.5], [0.42, 0], [0, 0.5], [-0.42, 0]], [], 0, 0.05), m, false); b.add('turquoise', plate([[0, -0.32], [0.27, 0], [0, 0.32], [-0.27, 0]], [], 0.05, 0.07), m, false); }
  // Rosace.
  const ros = F.clone().multiply(at(0, S + 1, -0.9)); b.add('cobalt', new THREE.CircleGeometry(2.2, 40).translate(0, 0, 0.05), ros, false); b.add('creme', new THREE.TorusGeometry(2.3, 0.24, 10, 44).translate(0, 0, 0.1), ros, false); b.add('creme', new THREE.TorusGeometry(0.6, 0.12, 8, 24).translate(0, 0, 0.12), ros, false);
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; b.add('creme', new THREE.BoxGeometry(1.5, 0.12, 0.14).translate(1.35, 0, 0.1).rotateZ(a), ros, false); b.add('creme', new THREE.TorusGeometry(0.42, 0.06, 6, 16).translate(Math.cos(a + 0.26) * 1.78, Math.sin(a + 0.26) * 1.78, 0.1), ros, false); }
  // Trois portes bleues sous de petits arcs, colonnes jumelées, frise au-dessus.
  b.add('creme', plate([[-4.8, 0], ...[-3.1, 0, 3.1].flatMap((x) => shift(horseshoe(2.1, 0, 3.2, 1.001), x)), [4.8, 0], [4.8, 6.4], [-4.8, 6.4]] as P2[], [], -0.9, -0.3), F);
  for (const x of [-3.1, 0, 3.1]) {
    b.add('azur', plate(shift(horseshoe(2.1, 0, 3.2, 1.001), x), [], -0.88, -0.78), F, false); b.add(B, archBand(shift(horseshoe(2.7, 3.2, 3.2, 1.001), x), shift(horseshoe(2.1, 3.2, 3.2, 1.001), x), -0.3, -0.2), F, false);
    for (const k of [-0.5, 0.5]) for (const y of [0.9, 2.3]) b.add('cobalt', plate(rect(x + k - 0.34, y - 0.5, x + k + 0.34, y + 0.5), [rect(x + k - 0.27, y - 0.43, x + k + 0.27, y + 0.43)], -0.78, -0.74), F, false); b.add('fer', new THREE.BoxGeometry(0.03, 3.2, 0.03).translate(x, 1.6, -0.77), F, false);
  }
  for (const x of [-4.65, -1.55, 1.55, 4.65]) for (const k of [-0.2, 0.2]) column(b, F, x + k, 0, 3.2, 0, 0.14);
  for (let i = 0; i < 9; i++) b.add(i % 2 ? 'turquoise' : 'cobalt', plate(rect(-4.5 + i, 5.2, -3.6 + i, 6.1), [], -0.3, -0.24), F, false);

  // --- Tours carrées --------------------------------------------------------
  for (const k of [-1, 1]) {
    const T = F.clone().multiply(at(k * 14.2, 0, -3.4)), w = 7.6, h = 27;
    b.add(B, new THREE.BoxGeometry(w, 21 + Y, w).translate(0, (21 - Y) / 2, 0), T);
    for (let j = 0; j < 4; j++) {
      const f = T.clone().multiply(at(0, 0, 0, (j * Math.PI) / 2)).multiply(at(0, 0, w / 2));
      for (const [y, mat] of [[6, 'creme'], [6.7, 'rouge'], [7.4, 'creme'], [13, 'creme'], [13.7, 'rouge'], [14.4, 'creme'], [20, 'creme'], [20.7, 'rouge']] as [number, MatKey][]) b.add(mat, new THREE.BoxGeometry(w + 0.1, 0.4, 0.12).translate(0, y, 0), f, false);
      for (const y of [8.5, 15.3]) for (const x of [-1.5, 0, 1.5]) { b.add('fer', plate(shift(horseshoe(0.62, y, y + 3.1, 1.001), x), [], 0, 0.03), f, false); b.add('creme', archBand(shift(horseshoe(0.95, y, y + 3.1, 1.001), x), shift(horseshoe(0.62, y, y + 3.1, 1.001), x), 0, 0.1), f, false); }
      // Beffroi : baies à abat-sons.
      const baies = [-1.7, 1.7].map((x) => shift(horseshoe(2, 21.8, 24.6, 1.001), x)); b.add(B, plate(rect(-w / 2, 20.9, w / 2, h), baies, -0.7, 0), f, false);
      for (const x of [-1.7, 1.7]) { for (let q = 0; q < 8; q++) b.add('volet', new THREE.BoxGeometry(1.9, 0.05, 0.4).rotateX(0.7).translate(x, 22.1 + q * 0.42, -0.35), f, false); b.add('creme', archBand(shift(horseshoe(2.5, 24.6, 24.6, 1.001), x), shift(horseshoe(2, 24.6, 24.6, 1.001), x), 0, 0.12), f, false); }
      b.add('creme', new THREE.BoxGeometry(w + 0.7, 0.45, 0.6).translate(0, h, 0.05), f, false); for (let q = 0; q < 9; q++) b.add('creme', new THREE.BoxGeometry(0.35, 0.5, 0.4).translate(-3.4 + q * 0.85, h - 0.45, 0.1), f, false);
    }
    b.add('fer', new THREE.BoxGeometry(5.6, 5.8, 5.6).translate(0, 23.9, 0), T, false);
    hip(b, T, -4.2, 4.2, -4.2, 4.2, h + 0.2, 3, 'tuile', 0.2); b.add('creme', new THREE.BoxGeometry(0.16, 2, 0.16).translate(0, h + 4, 0), T, false); b.add('creme', new THREE.BoxGeometry(1.1, 0.16, 0.16).translate(0, h + 4.4, 0), T, false);
    // Porte latérale au pied de la tour.
    const p = T.clone().multiply(at(0, 0, w / 2)); b.add('azur', plate(horseshoe(2, 0, 2.7, 1.001), [], 0, 0.05), p, false); b.add('creme', archBand(horseshoe(2.9, 0, 2.7, 1.001), horseshoe(2, 0, 2.7, 1.001), 0, 0.2), p, false); for (const c of [-1.3, 1.3]) column(b, p, c, 0, 2.7, 0.3, 0.13);
  }

  // --- Nef, bas-côtés, transept et chevet -----------------------------------
  b.box(B, 19, 17, 44, 0, 8.5, -24); gable(b, undefined, -9.8, 9.8, -46, -2, 17, 4.2, 'z', 'tuile', B); b.box(B, 33, 9.5, 36, 0, 4.75, -25.5); for (const k of [-1, 1]) b.add('tuile', new THREE.BoxGeometry(7.6, 0.2, 36.4).rotateZ(-k * 0.28).translate(k * 13.1, 10.6, -25.5), undefined, false);
  b.box(B, 38, 15, 12, 0, 7.5, -34); gable(b, undefined, -19.4, 19.4, -40.3, -27.7, 15, 3.6, 'x', 'tuile', B);
  b.add(B, new THREE.CylinderGeometry(8, 8, 13, 28, 1, false, Math.PI / 2, Math.PI).translate(0, 6.5, -46)); b.add('tuile', new THREE.ConeGeometry(8.5, 3.6, 28).translate(0, 14.8, -46), undefined, false);
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) for (const [x, y, w] of [[16.55, 3.6, 1.5], [9.55, 12.4, 1.3]]) { const f = at(k * x, 0, -11.5 - i * 4.4, (k * Math.PI) / 2); b.add('cobalt', plate(horseshoe(w, y, y + 2.4, 1.001), [], 0, 0.04), f, false); b.add('creme', archBand(horseshoe(w + 0.5, y, y + 2.4, 1.001), horseshoe(w, y, y + 2.4, 1.001), 0, 0.14), f, false); }
  for (const k of [-1, 1]) b.add('cobalt', plate(rond(2.2, 0, 9.6), [], 0, 0.05), at(k * 19.05, 0, -34, (k * Math.PI) / 2), false);
  arcade(b, at(0, 0, 0), 'creme', -9, 9, 12, { y0: 15, spring: 15.7, top: 16.6, z: -46.2, t: 0.2, pile: 0.4, solid: false, swell: 1.001 });

  // --- Jardins du parvis ----------------------------------------------------
  const arbres: [number, number, 'palmier' | 'oranger', number][] = [];
  for (const k of [-1, 1]) { s.parterre([k * 21 - 7, 20, k * 21 + 7, 32]); s.parterre([k * 21 - 7, 38, k * 21 + 7, 50]); for (const z of [26, 44]) arbres.push([k * 21, z, 'palmier', 1.15], [k * 16.5, z, 'oranger', 0.8], [k * 25.5, z, 'oranger', 0.8]); banc(b, undefined, k * 12.4, 26, (-k * Math.PI) / 2, 0.08); banc(b, undefined, k * 12.4, 44, (-k * Math.PI) / 2, 0.08); }
  return s.finish({
    zones: [[-32, -56, 32, 60]], arbres, focus: [0, 14, 0], portes: [{ x: 0, y: Y, z: 0.6, cap: 0 }],
    plan: [[[-18, -46], [18, -46], [18, 0], [-18, 0]], [[-19, 0], [19, 0], [19, 12.5], [-19, 12.5]]],
  });
};
