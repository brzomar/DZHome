import * as THREE from 'three';
import { archBand, at, horseshoe, plate, rect, shift, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { peinture } from './outils';

const PISTE = 14, R = 33, RANGS = 19, PAS = 0.84, H = 0.38, PASSAGE = 2.2;

export const arenes: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b;
  /** Anneau tourné autour de la piste, ouvert côté entrée (+z) ; la face visible est à gauche du trait. */
  const anneau = (mat: MatKey, r0: number, y0: number, r1: number, y1: number, trou = 0, solid = true, seg = 72) => {
    const g = trou ? Math.asin(trou / ((r0 + r1) / 2)) : 0;
    b.add(mat, new THREE.LatheGeometry([new THREE.Vector2(r0, y0), new THREE.Vector2(r1, y1)], seg, g, Math.PI * 2 - 2 * g), undefined, solid);
  };
  s.pave('dalle', [-38, 33, 38, 60], 0.08);
  s.pave('sable', [-17, -17, 17, 34], 0.1, (x, z) => Math.hypot(x, z) < 17.4 || Math.abs(x) < 2.6);

  // --- Barrière de bois, couloir et gradins ---------------------------------
  for (const [r0, r1] of [[PISTE, PISTE + 0.16]]) { anneau('rouge', r0, 1.35, r0, 0, 2, true); anneau('rouge', r1, 0, r1, 1.35, 2, true); anneau('chaux', r1 + 0.05, 1.36, r0 - 0.05, 1.36, 2); }
  const r0 = 16.2; let haut = 1.5;
  anneau('creme', r0, haut, r0, 0, PASSAGE); anneau('beton', r0 + 0.6, haut, r0, haut, PASSAGE);
  for (let i = 0; i < RANGS; i++) {
    const r = r0 + 0.6 + i * PAS, y = haut + H, trou = y < 4.1 ? PASSAGE : 0;
    // Le premier rang au-dessus du passage forme le linteau.
    if (!trou && haut < 4.1) { b.box('creme', PASSAGE * 2 + 0.6, y - 3.7, 0.5, 0, (y + 3.7) / 2, r + 0.25); b.box('beton', PASSAGE * 2 + 0.6, 0.2, R - r, 0, 3.7, (R + r) / 2); }
    anneau(i % 6 === 5 ? 'chaux' : 'pierreBlonde', r, y, r, haut, trou); anneau(i % 6 === 5 ? 'creme' : 'beton', r + PAS, y, r, y, trou);
    if (trou) for (const k of [-1, 1]) b.box('creme', 0.4, y, PAS + 0.02, k * (PASSAGE + 0.2), y / 2, r + PAS / 2 - 0.1);
    haut = y;
  }
  for (const k of [-1, 1]) { b.box('creme', 0.4, 3.8, R - 21, k * (PASSAGE + 0.2), 1.9, (R + 21) / 2); b.box('creme', 0.4, 1.5, 0.8, k * (PASSAGE + 0.2), 0.75, r0 + 0.3); }
  // Escaliers rayonnants, à demi-marches, pour monter facilement.
  for (let k = 0; k < 8; k++) {
    const a = Math.PI / 8 + (k * Math.PI) / 4, m = at(0, 0, 0, a);
    for (let i = 0; i < 4; i++) b.add('chaux', new THREE.BoxGeometry(1.5, 1.5 - i * 0.375, 0.32).translate(0, (1.5 - i * 0.375) / 2, r0 - 0.16 - i * 0.32), m);
    for (let i = 0; i < RANGS; i++) b.add('chaux', new THREE.BoxGeometry(1.5, H / 2, 0.4).translate(0, 1.5 + i * H + H / 4, r0 + 0.6 + i * PAS - 0.2), m);
  }

  // --- Galerie haute en béton et mur extérieur de moellons ------------------
  const sommet = haut, re = r0 + 0.6 + RANGS * PAS;
  anneau('beton', R + 2, sommet, re, sommet); anneau('beton', R + 2, sommet + 1.15, R + 2, sommet); anneau('beton', R + 2.2, sommet - 0.6, R + 2.2, sommet + 1.15); anneau('beton', R + 2.2, sommet + 1.15, R + 2, sommet + 1.15); anneau('beton', R, sommet - 2.4, R + 2.2, sommet - 0.6);
  anneau('pierre', R, -1, R, sommet - 1.4, 5); anneau('brun', R + 0.12, 5, R + 0.12, 5.5, 5, false);
  for (let i = 0; i < 40; i++) {
    const a = ((i + 0.5) / 40) * Math.PI * 2, m = at(0, 0, 0, a), devant = Math.cos(a) > 0.96;
    b.add('beton', plate([[0, sommet - 3.4], [2.1, sommet - 0.7], [0, sommet - 0.7]], [], -0.18, 0.18).rotateY(-Math.PI / 2).translate(0, 0, R), m, false);
    if (devant) continue;
    b.add('fer', new THREE.CircleGeometry(0.62, 20).translate(0, 3.2, R + 0.06), m, false); b.add('pierreBlonde', new THREE.TorusGeometry(0.75, 0.16, 8, 22).translate(0, 3.2, R + 0.05), m, false);
  }

  // --- Pavillon d'entrée ----------------------------------------------------
  const F = at(0, 0, 38.5), w = 11, h = 9.6, porte = horseshoe(4.2, -0.3, 3.1, 1.001);
  b.add('pierreBlonde', plate([[-w, -0.3], ...porte, [w, -0.3], [w, h], [-w, h]] as P2[], [], -0.7, 0), F);
  for (const k of [-1, 1]) { b.box('pierreBlonde', w - 2.4, h, 6.2, k * (w + 2.4) / 2, h / 2, 34.9); b.add('volet', new THREE.BoxGeometry(1.95, 3, 0.1).translate(0.97, 1.5, 0).rotateY(-1.35).translate(-2.05, 0, 0.02).scale(-k, 1, 1), F, false); }
  b.box('pierreBlonde', 5, h - 5.4, 6.2, 0, (h + 5.4) / 2, 34.9);
  b.add('creme', archBand(horseshoe(5.2, 0, 3.1, 1.001), horseshoe(4.2, 0, 3.1, 1.001), 0, 0.16), F, false);
  for (let i = 1; i < 6; i++) { const a = (i * Math.PI) / 6; b.add('fonte', new THREE.BoxGeometry(2.05, 0.09, 0.08).translate(1.02, 0, 0).rotateZ(a).translate(0, 3.1, -0.3), F, false); } b.add('fonte', new THREE.BoxGeometry(4.2, 0.12, 0.1).translate(0, 3.1, -0.3), F, false);
  for (const [y, e] of [[5.6, 0.25], [h, 0.6], [0.7, 0.14]]) for (const k of [-1, 1]) b.add('creme', new THREE.BoxGeometry(y > 5 ? w : w - 2.6, 0.32, e * 2).translate(k * (y > 5 ? w / 2 : (w + 2.6) / 2), y, 0), F, false);
  for (const k of [-1, 1]) for (const [y, fh] of [[1.6, 2.6], [6.3, 2.2]]) for (const x of [4.6, 7, 9.4]) {
    b.add('fonte', plate(shift(rect(-0.62, y, 0.62, y + fh), k * x), [], 0, 0.07), F, false); b.add('creme', plate(rect(k * x - 0.82, y - 0.2, k * x + 0.82, y + fh + 0.2), [rect(k * x - 0.62, y, k * x + 0.62, y + fh)], 0, 0.14), F, false);
    for (let q = 0; q < 9; q++) b.add('fer', new THREE.BoxGeometry(1.1, 0.04, 0.03).translate(k * x, y + 0.2 + q * (fh - 0.3) / 9, 0.08), F, false);
  }
  peinture(s, F.clone().multiply(at(0, 7.4, 0.06)), 6, 1.5, (c, W, Hh) => {
    c.fillStyle = '#f2e6c9'; c.fillRect(0, 0, W, Hh); c.strokeStyle = '#1f5f8c'; c.lineWidth = 14; c.strokeRect(12, 12, W - 24, Hh - 24); c.strokeStyle = '#d99a2b'; c.lineWidth = 5; c.strokeRect(30, 30, W - 60, Hh - 60);
    c.fillStyle = '#1f4f7c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 78px "Figtree Variable", sans-serif'; c.fillText('NOUVELLES ARÈNES', W / 2, Hh / 2 + 4, W - 100);
    c.strokeStyle = 'rgb(80 70 50 / .35)'; c.lineWidth = 2; for (let x = 0; x < W; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hh); c.stroke(); } for (let y = 0; y < Hh; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  });
  const cercle = (r: number): P2[] => Array.from({ length: 28 }, (_, i) => [Math.sin(i * Math.PI / 14) * r, Math.cos(i * Math.PI / 14) * r]);
  return s.finish({
    zones: [[-37, -37, 37, 60]], arbres: [[-18, 47, 'palmier', 1.15], [20, 47, 'palmier', 1.1], [-29, 43, 'feuillu', 0.8], [30, 43, 'feuillu', 0.85]],
    focus: [0, 6, 20], plan: [cercle(R + 2), cercle(PISTE)],
  });
};
