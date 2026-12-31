import * as THREE from 'three';
import { arcade, archBand, at, Builder, gable, hip, horseshoe, type MatKey, merlons, type P2, pan, plate, pointed, rect, ribs, sebka, shift } from './kit';
import { H_COUR, H_MOSQUEE, quartier } from './eubbad';
import { BAIES, baie as arcSalle, nefs, OMBRE } from '../interiors/nefs';
import { Site } from './site';
import type { LandmarkFactory } from './types';

type M4 = THREE.Matrix4;
const PI = Math.PI, SEUIL = 6.6;
const boite = (b: Builder, m: M4 | undefined, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);

/** Corniche blanche à consoles serrées, sous un rang de tuiles ; le mur est en z = 0, la saillie vers +z. */
function corniche(b: Builder, m: M4 | undefined, x0: number, x1: number, y: number, o: { h?: number; s?: number; tuile?: MatKey; pas?: number } = {}) {
  const h = o.h ?? 0.62, s = o.s ?? 0.5, n = Math.round((x1 - x0) / (o.pas ?? 0.34)), e = (x1 - x0) / n, L = x1 - x0, cx = (x0 + x1) / 2;
  const profil: P2[] = [[0, 0], [0, h], [s, h], [s, h * 0.8], [s * 0.72, h * 0.62], [s * 0.62, h * 0.4], [s * 0.26, h * 0.22], [s * 0.2, 0]];
  for (let i = 0; i <= n; i++) b.add('chaux', plate(profil, [], -e * 0.24, e * 0.24).rotateY(-PI / 2).translate(x0 + i * e, y, 0), m, false);
  boite(b, m, 'chaux', L, 0.1, s + 0.1, cx, y + h + 0.05, s / 2); boite(b, m, 'chaux', L, 0.08, 0.1, cx, y - 0.04, 0.04);
  pan(b, o.tuile ?? 'vernis', m, [[x0 - 0.1, y + h + 0.1, s + 0.22], [x1 + 0.1, y + h + 0.1, s + 0.22], [x1 + 0.1, y + h + 0.45, -0.25], [x0 - 0.1, y + h + 0.45, -0.25]]);
}

/** Minaret de brique : arc aveugle, réseau losangé en relief, frise d'étoiles de faïence, merlons et lanternon. */
function minaret(b: Builder, m: M4, w: number, h: number) {
  const W = w / 2, R = 0.2, x = W - 0.62, n0 = 9.3, n1 = h - 3.3, B: MatKey = 'briqueOcre';
  b.add(B, new THREE.BoxGeometry(w - R * 2, h, w - R * 2).translate(0, h / 2, 0), m, false);
  for (let k = 0; k < 4; k++) {
    const f = m.clone().multiply(at(0, 0, 0, (k * PI) / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, W));
    const net = rect(-x, n0, x, n1), bas = rect(-x, 4.3, x, 8.6);
    b.add(B, plate(rect(-W, 0, W, h), [net, bas], -R, 0), f);
    // Arc aveugle à festons, dans un cadre, autour d'un fenestron.
    b.add(B, plate([[-x, 4.3], ...pointed(x * 1.7, 4.3, 6, 11, 0.62), [x, 4.3], [x, 8.6], [-x, 8.6]], [], -R, -0.06), f, false);
    const a = pointed(x * 1.05, 4.55, 5.9, 9, 0.62), c = pointed(x * 0.86, 4.55, 5.9, 0, 0.62);
    b.add(B, archBand(a, c, -R, -0.1), f, false); b.add('turquoise', archBand(pointed(x * 1.72, 6, 6, 11, 0.62).slice(1, -1), pointed(x * 1.64, 6, 6, 11, 0.62).slice(1, -1), -0.07, -0.05), f, false);
    b.add('brun', plate(horseshoe(0.5, 5, 5.7, 1.12), [], -R, -R + 0.02), f, false); b.add('creme', archBand(horseshoe(0.7, 5, 5.7, 1.12), horseshoe(0.5, 5, 5.7, 1.12), -R, -0.1), f, false);
    // Réseau de brique, porté par de petits arcs lobés.
    const cw = (x * 2) / 5, ry = n0 + 1.25;
    sebka(b, f, { x0: -x + 0.03, x1: x - 0.03, y0: ry, y1: n1 - 0.05 }, () => true, 0, cw, cw * 1.42, false, B);
    b.add(B, plate(rect(-x, n0, x, ry + 0.12), Array.from({ length: 5 }, (_, i) => shift(pointed(cw * 0.76, n0 + 0.02, n0 + 0.55, 5), -x + (i + 0.5) * cw)), -R, -0.05), f, false);
    for (const [y0, y1] of [[n0, n1], [4.3, 8.6]]) b.add(B, plate(rect(-x - 0.12, y0 - 0.12, x + 0.12, y1 + 0.12), [rect(-x, y0, x, y1)], 0, 0.06), f, false);
    // Couronnement de faïence étoilée.
    b.add('mosaique', new THREE.PlaneGeometry(w - 0.1, 2.05).translate(0, 1.025, 0), f.clone().multiply(new THREE.Matrix4().makeTranslation(0, h - 2.55, 0.03)), false);
    for (const y of [h - 2.65, h - 0.42]) { boite(b, f, 'creme', w + 0.14, 0.09, 0.14, 0, y, 0.02); boite(b, f, 'turquoise', w + 0.06, 0.12, 0.08, 0, y + (y < h - 1 ? -0.1 : 0.1), 0.02); }
    boite(b, f, B, w + 0.2, 0.22, 0.2, 0, h - 0.1, 0);
    merlons(b, f, 'mosaique', -W, W, h, -0.22, 0.72, 0.95, 0.4);
  }
  // Lanternon tapissé de faïence, et ses boules vertes.
  const l = 3.9, q = w * 0.43;
  b.add(B, new THREE.BoxGeometry(q, l, q).translate(0, h + l / 2, 0), m, false);
  for (let k = 0; k < 4; k++) {
    const f = m.clone().multiply(at(0, 0, 0, (k * PI) / 2)).multiply(new THREE.Matrix4().makeTranslation(0, h, q / 2)), a = pointed(q * 0.46, 0.9, 2, 7, 0.62);
    b.add('arabesque', plate(rect(-q * 0.42, 0.6, q * 0.42, l - 0.55), [a], 0, 0.05), f, false); b.add('brun', plate(a, [], 0, 0.015), f, false);
    b.add('turquoise', plate(rect(-q * 0.46, 0.5, q * 0.46, l - 0.45), [rect(-q * 0.42, 0.6, q * 0.42, l - 0.55)], 0, 0.07), f, false);
    boite(b, f, 'creme', q + 0.18, 0.12, 0.14, 0, l, 0); merlons(b, f, 'mosaique', -q / 2, q / 2, l + 0.05, -0.12, 0.36, 0.42, 0.22);
  }
  b.add('chaux', new THREE.SphereGeometry(q * 0.36, 20, 10, 0, 7, 0, 1.6).translate(0, h + l, 0), m, false);
  b.add('laiton', new THREE.CylinderGeometry(0.045, 0.045, 2.2, 8).translate(0, h + l + q * 0.36 + 1, 0), m, false);
  for (const [y, r] of [[0.3, 0.3], [0.88, 0.22], [1.34, 0.15]]) b.add('turquoise', new THREE.SphereGeometry(r, 16, 12).translate(0, h + l + q * 0.36 + y, 0), m, false);
}

/** Vantail de bronze étoilé, clouté ; `k` : côté. L'axe des gonds est à l'origine. */
function vantail(b: Builder, k: number, baie: P2[]) {
  const T = new THREE.Matrix4().makeTranslation(-k * 1.5, 0, 0), demi = baie.map(([x, y]): P2 => [k * Math.max(0, k * x), y]).filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 1e-4);
  b.add('bronze', plate(demi, [], -0.05, 0.06), T, false); boite(b, T, 'laiton', 0.05, 5.1, 0.05, k * 0.025, 2.55, 0.07);
  b.add('bois', plate(demi, [], -0.08, -0.05), T, false); for (let i = 0; i < 7; i++) boite(b, T, 'brun', 0.62, 0.4, 0.04, k * 0.72, 0.35 + i * 0.56, -0.09); // revers de cèdre à panneaux
  const clou = (x: number, y: number) => b.add('laiton', new THREE.SphereGeometry(0.03, 6, 4).translate(k * x, y, 0.09), T, false);
  for (let j = 0; j < 38; j++) { clou(0.055, 0.12 + j * 0.13); if (j < 20) clou(1.42, 0.12 + j * 0.13); }
  for (const [r, t] of [[0.17, 0.028], [0.08, 0.02]]) b.add('fer', new THREE.TorusGeometry(r, t, 6, 20).translate(k * 0.34, 2.45, 0.12), T, false);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; b.add('fer', new THREE.BoxGeometry(0.1, 0.018, 0.03).rotateZ(a).translate(k * 0.34 + Math.cos(a) * 0.12, 2.45 + Math.sin(a) * 0.12, 0.12), T, false); }
  for (const [y, r] of [[2.24, 0.045], [2.66, 0.05]]) b.add('fer', new THREE.SphereGeometry(r, 8, 6).translate(k * 0.34, y, 0.13), T, false);
}

export const sidiBoumediene: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats, H_MOSQUEE), b = s.b, W = 9.5, N = 1.4; // N : niveau de la cour, en haut des marches
  const mur = (mat: MatKey, x0: number, z0: number, x1: number, z1: number, h: number, y = -1 - H_MOSQUEE) => b.box(mat, x1 - x0, h - y, z1 - z0, (x0 + x1) / 2, (h + y) / 2, (z0 + z1) / 2);

  // --- Mosquée : murs chaulés, cinq nefs sous tuiles roses ----------------------
  // La salle de prière est bâtie dessous, sur place : murs minces, toits, et cinq arcs ouverts sur la cour.
  for (const k of [-1, 1]) mur('chaux', k > 0 ? 1.2 : -W, 20.3, k > 0 ? W : -1.2, 20.4, 8.55); mur('chaux', -1.2, 20.3, 1.2, 20.4, 8.55, 5.4); for (const k of [-1, 1]) mur('chaux', k > 0 ? W - 0.1 : -W, 6.2, k > 0 ? W : -W + 0.1, 20.4, 8.55);
  for (const k of [-1, 1]) { mur('chaux', k > 0 ? W - 0.6 : -W, -9, k > 0 ? W : -W + 0.6, 6.2, 7.2); mur('chaux', k > 0 ? 4.6 : -W, -9, k > 0 ? W : -4.6, -8.2, 7.2); }
  for (let i = 0; i < 5; i++) { const x = -W + i * 3.8; gable(b, undefined, x, x + 3.8, 6.2, 20.4, 8.55, 1.25, 'z', 'tuilePale', 'chaux'); }
  mur('chaux', -W, 6.1, W, 6.35, 10.05, 6.05); b.box('tuilePale', W * 2 + 0.3, 0.2, 0.9, 0, 10.15, 6.35, false);
  for (const x of [-6.4, -3.2, 0, 3.2, 6.4]) { const m = at(0, 0, 6.1, PI), a = shift(horseshoe(0.55, 8.65, 9.1, 1.12), x); b.add('brun', plate(a, [], 0, 0.03), m, false); b.add('chaux', archBand(shift(horseshoe(0.75, 8.65, 9.1, 1.12), x), a, 0, 0.07), m, false); }
  for (const k of [-1, 1]) { b.box('tuilePale', 0.95, 0.2, 14.6, k * (W - 0.3), 7.3, -1.7, false); b.box('tuilePale', W - 4.6, 0.2, 1.1, k * (W + 4.8) / 2, 7.3, -8.6, false); }
  for (const [w, d, x, z] of [[4.8, 0.1, 0, 15.45], [4.8, 0.1, 0, 20.15], [0.1, 4.8, -2.35, 17.8], [0.1, 4.8, 2.35, 17.8]]) b.box('chaux', w, 2.8, d, x, 9.8, z, false); hip(b, undefined, -2.4, 2.4, 15.4, 20.2, 11.2, 1.7, 'vernis');
  for (const [m, l] of [[at(W, 0, 6.2, PI / 2), [-12, -8, -4]], [at(-W, 0, 6.2, -PI / 2), [4, 8, 12]]] as [M4, number[]][]) for (const x of l) {
    const a = shift(horseshoe(0.7, 4.6, 5.6, 1.12), x); b.add('brun', plate(a, [], 0, 0.03), m, false); b.add('gypse', plate(shift(rect(-0.62, 4.35, 0.62, 6.4), x), [a], 0, 0.07), m, false);
    b.add('chaux', ribs([-0.18, 0, 0.18].map((o): P2[] => [[x + o, 4.6], [x + o, 5.95]]), 0.04, 0.02, 0.05), m, false);
  }
  b.add('chaux', plate(pointed(3.2, 0, 3.6), [], 1.3, 1.4), at(0, 0, 20.35), true); b.add('chaux', archBand(pointed(3.2, 0, 3.6), pointed(3, 0, 3.6), 0, 1.3), at(0, 0, 20.35), true); // saillie du mihrab

  // --- Porche : arc festonné dans la faïence, bandeau semé d'étoiles, corniche ------
  const f = at(0, 0, -11.6, PI), cyA = 4.26, arcP = (R: number, y0: number) => horseshoe((2 * R) / 1.12, y0, cyA - (R / 1.12) * Math.sqrt(1.12 ** 2 - 1), 1.12), a0 = arcP(2.576, 0), a1 = arcP(2.78, 0);
  b.add('chaux', plate(rect(-5, -1 - H_MOSQUEE, 5, 10.7), [a0], -0.9, 0), f);
  b.add('arabesque', plate([[-4.25, 2.2], ...arcP(3.12, 2.2), [4.25, 2.2], [4.25, 7.75], [-4.25, 7.75]], [], 0, 0.07), f, false); b.add('semis', archBand(arcP(2.98, 2.2), arcP(2.78, 2.2), 0.02, 0.1), f, false);
  for (const k of [-1, 1]) { boite(b, f, 'brique', 0.12, 5.6, 0.12, k * 4.32, 5, 0.05); boite(b, f, 'chaux', 2.1, 0.14, 0.14, k * 3.55, 2.12, 0.05); }
  boite(b, f, 'brique', 8.76, 0.12, 0.12, 0, 7.8, 0.05); 
  // Deux rangs de festons, brique et blanc, puis l'arc lisse.
  b.add('chaux', archBand(a1, a0, 0, 0.16), f, false);
  for (const [n, r, t, mat, z] of [[43, 3.16, 0.15, 'brique', 0.12], [43, 3.08, 0.13, 'chaux', 0.15]] as [number, number, number, MatKey, number][]) for (let i = 0; i < n; i++) { const q = -0.44 + (i / (n - 1)) * (PI + 0.88); b.add(mat, new THREE.CylinderGeometry(t, t, z, 10).rotateX(PI / 2).translate(Math.cos(q) * r, cyA + Math.sin(q) * r, z / 2), f, false); }
  b.add('semis', plate(rect(-4.25, 8, 4.25, 9.55), [], 0, 0.06), f, false);
  for (const y of [7.94, 9.62]) boite(b, f, 'brique', 8.6, 0.1, 0.1, 0, y, 0.05); for (const k of [-1, 1]) boite(b, f, 'brique', 0.1, 1.7, 0.1, k * 4.3, 8.78, 0.05);
  corniche(b, f, -5, 5, 9.85, { h: 1.05, s: 0.85, tuile: 'tuilePale', pas: 0.36 });
  hip(b, undefined, -5, 5, -11.5, -6.6, 11.2, 1.1, 'tuilePale', 0.1);
  // Intérieur du porche : lambris de chaux, stuc doré, voûte à stalactites.
  for (const k of [-1, 1]) {
    b.box('chaux', 0.8, 12, 5, k * 4.2, 4.6, -9.1); b.add('gypse', new THREE.BoxGeometry(0.06, 5.2, 4.6).translate(k * 3.77, 6, -9), undefined, false);
    b.add('chaux', new THREE.BoxGeometry(0.1, 0.1, 4.6).translate(k * 3.75, 3.4, -9), undefined, false);
  }
  for (let j = 0; j < 6; j++) {
    const u = j / 6, X = 3.62 - u * 2.9, Z = 1.95 - u * 1.6, y = 6.95 + j * 0.34, r = 0.3, nx = Math.max(2, Math.round((X * 2) / 0.56)), nz = Math.max(1, Math.round((Z * 2) / 0.56));
    const dent = (x: number, z: number) => b.add(j % 2 ? 'creme' : 'gypse', new THREE.CylinderGeometry(r, 0.05, 0.46, 6).rotateY(j * 0.5).translate(x, y, -9.05 + z), undefined, false);
    for (let i = 0; i <= nx; i++) for (const e of [-1, 1]) dent(-X + (i * X * 2) / nx, e * Z); for (let i = 1; i < nz; i++) for (const e of [-1, 1]) dent(e * X, -Z + (i * Z * 2) / nz);
  }
  b.box('creme', 7.6, 0.2, 4.6, 0, 9.05, -9.1, false);
  // Escalier de faïence, seuils de marbre.
  for (let i = 0; i < 9; i++) { const h = (N / 9) * (i + 1), z = -11.41 + i * 0.378; b.box('semis', i < 3 ? 5.6 : 7.6, h + 0.4, 0.4, 0, h / 2 - 0.2, z); b.box('marbreGris', i < 3 ? 5.6 : 7.6, 0.03, 0.42, 0, h + 0.004, z, false); }
  b.box('dalleMarbre', 7.6, 1.4, 3.2, 0, 0.7, -6.6);

  // --- Vantaux de bronze : ils s'ouvrent à l'approche ---------------------------------
  const p = at(0, N, -6.6, PI), Z = -0.6, baie = horseshoe(3, 0, 2.8, 1.12), jambe = horseshoe(3.36, 0, 2.8, 1.12);
  b.add('chaux', plate(rect(-4.6, -0.3, 4.6, 8.4), [horseshoe(3, -0.01, 2.8, 1.12)], -1.6, 0), p);
  b.add('gypse', plate([[-3.75, 1.9], ...horseshoe(3.5, 1.9, 2.8, 1.12), [3.75, 1.9], [3.75, 7.6], [-3.75, 7.6]], [], 0, 0.07), p, false);
  for (const k of [-1, 1]) { for (const x of [2.35, 3.2]) boite(b, p, 'creme', 0.07, 5.7, 0.06, k * x, 4.75, 0.08); boite(b, p, 'creme', 2, 0.08, 0.07, k * 2.75, 1.92, 0.08); boite(b, p, 'chaux', 0.42, 0.2, 0.76, k * 1.6, 2.78, -0.24); }
  b.add('creme', archBand(horseshoe(3.62, 1.9, 2.8, 1.12), horseshoe(3.36, 1.9, 2.8, 1.12), 0.02, 0.13), p, false); b.add('chaux', archBand(jambe, baie, 0, 0.1), p, false);
  b.add('laiton', new THREE.CylinderGeometry(0.1, 0.08, 0.34, 8).translate(0, 4.82, 0.5), p, false); b.add('laiton', new THREE.CylinderGeometry(0.012, 0.012, 2.6, 5).translate(0, 6.3, 0.5), p, false); b.add('laiton', new THREE.ConeGeometry(0.12, 0.16, 8).translate(0, 5.05, 0.5), p, false); b.add('lampe', new THREE.CylinderGeometry(0.103, 0.09, 0.14, 8).translate(0, 4.82, 0.5), p, false);
  const battants = [-1, 1].map((k) => { const v = new Builder(mats); vantail(v, k, baie); const { group } = v.build(); group.applyMatrix4(p.clone().multiply(new THREE.Matrix4().makeTranslation(k * 1.5, 0, Z))); s.extra.add(group); return { group, k, cap: group.rotation.y }; });

  // --- Cour : arcades blanches, consoles, tuiles vertes et vasque d'onyx -----------------
  const C = 5.2, z0 = -5, z1 = 5.2, H = 6.05;
  b.box('losange', W * 2 - 1, 1.4, 14.85, 0, N - 0.7, -0.775);
  const arcs = { y0: N, spring: N + 2.35, top: H + 1.2, z: 0, t: 0.55, pile: 0.85, swell: 1.12 };
  for (const [m, x0, x1] of [[at(C, 0, z0, -PI / 2), 0, z1 - z0], [at(-C, 0, z1, PI / 2), 0, z1 - z0], [at(0, 0, z1, PI), -C, C]] as [M4, number, number][]) {
    const trous = arcade(b, m, 'chaux', x0, x1, 3, arcs);
    for (const h of trous) { const mx = (h[0][0] + h[h.length - 1][0]) / 2, w = h[h.length - 1][0] - h[0][0], a = (l: number) => shift(horseshoe(l, arcs.spring, arcs.spring, 1.12).slice(1, -1), mx); b.add('chaux', archBand(a(w + 0.2), a(w), 0.275, 0.33), m, false); for (const k of [-1, 1]) boite(b, m, 'chaux', 0.3, 0.12, 0.68, mx + k * (w / 2 + 0.08), arcs.spring - 0.08, 0); }
    for (const i of [1, 2]) boite(b, m, 'chaux', 0.4, H - N, 0.2, x0 + (i * (x1 - x0)) / 3, (H + N) / 2, 0.36);
    corniche(b, m.clone().multiply(at(0, 0, 0.28)), x0, x1, H - 0.1, { tuile: 'tuilePale' });
  }
  for (const [u, v, y] of [[-C, -2.1, H - 0.1], [2.1, C, H - 0.1], [-2.1, 2.1, 6.75]]) corniche(b, at(0, 0, z0), u, v, y, { tuile: 'tuilePale' }); for (const k of [-1, 1]) b.box('chaux', 0.4, 6.75 - N, 0.36, k * 2.1, (6.75 + N) / 2, z0 + 0.18, false);
  // Second mur blanc en retrait, sous son rang de tuiles.
  for (const k of [-1, 1]) { b.box('chaux', 0.3, 1.3, 11.2, k * (C + 0.45), 7.85, 0.55, false); b.box('tuilePale', 0.6, 0.16, 11.4, k * (C + 0.45), 8.56, 0.55, false); } b.box('chaux', C * 2 + 1, 1.3, 0.3, 0, 7.85, z0 - 0.4, false); b.box('tuilePale', C * 2 + 1.2, 0.16, 0.6, 0, 8.56, z0 - 0.4, false);
  // De part et d'autre de l'entrée : arcs tendus de rideaux grenat et jaune pâle, garde-corps de bois.
  for (const k of [-1, 1]) {
    const m = at(k * 3.6, 0, z0), w = 1.9, sp = N + 2.35, R = (w / 2) * 1.12, cy = sp + Math.sqrt(R * R - (w / 2) ** 2), pied = N + 1.25, a = (l: number) => horseshoe(l, pied, sp, 1.12);
    b.add('brun', plate(a(w), [], 0.02, 0.03), m, false); b.add('chaux', archBand(a(w + 0.24), a(w), 0, 0.2), m, false);
    for (let i = 0; i < 26; i++) { const x = -0.98 + i * 0.0785, lim = Math.abs(x) < w / 2 ? pied : cy - Math.sqrt(Math.max(0, R * R - x * x)), h = cy + Math.sqrt(Math.max(0, R * R - x * x)) - 0.1; b.add(Math.abs(x) < 0.55 ? 'toileGrenat' : 'toileCreme', new THREE.CylinderGeometry(0.05, 0.05, h - lim, 6, 1, true).scale(1, 1, 0.6 + (i % 3) * 0.3).translate(x, (h + lim) / 2, 0.07), m, false); }
    for (const [y, h] of [[pied + 0.02, 0.08], [pied + 0.4, 0.08]]) boite(b, m, 'bois', w + 0.3, h, 0.1, 0, y, 0.26); for (let i = 0; i < 13; i++) boite(b, m, 'bois', 0.05, 0.34, 0.05, -w / 2 + (i * w) / 12, pied + 0.21, 0.26);
  } b.add('chaux', plate([[-W, N], ...horseshoe(3, N, N + 2.8, 1.12), [W, N], [W, H + 1.2], [-W, H + 1.2]], [], 0, 0.02), at(0, 0, z0), false);
  for (const k of [-1, 1]) {
    // Galeries latérales, plafonnées de bois, sous une terrasse de terre cuite.
    b.box('bois', W - C - 0.6, 0.1, z1 - z0 + 1, k * (W + C - 0.3) / 2, H - 0.3, 0.1, false); b.box('tomette', W - C + 0.3, 0.16, z1 - z0 + 4.4, k * (W + C) / 2, H + 1.12, -1.4, false);
    const m = k > 0 ? at(W - 0.6, 0, z0, -PI / 2) : at(-W + 0.6, 0, z1 + 1, PI / 2); const L = z1 - z0 + 1;
    // Bas-côtés ouverts sur la cour : moquette verte, mur crème et étagère rouge.
    b.add('moquette', new THREE.PlaneGeometry(W - C - 0.35, L).rotateX(-PI / 2).translate(k * (W + C - 0.05) / 2, N + 0.02, (z0 + z1 + 1) / 2), undefined, false);
    boite(b, m, 'chaux', L + 0.6, 6, 0.2, L / 2, N + 2.5, -0.3); b.add('murBeige', new THREE.PlaneGeometry(L, H - N - 1.7).translate(L / 2, (H + N + 1.1) / 2, 0.012), m, false); boite(b, m, 'boisRouge', L - 0.3, 0.05, 0.26, L / 2, N + 1.42, 0.13); boite(b, m, 'boisRouge', L - 0.3, 0.16, 0.03, L / 2, N + 1.36, 0.25);
    for (let x = 0.7; x < L; x += 1.3) b.add('boisRouge', plate([[0, 0], [0.2, 0], [0.16, -0.1], [0, -0.26]], [], -0.03, 0.03).rotateY(-PI / 2).translate(x, N + 1.4, 0), m, false);
  }
  // La salle s'ouvre de plain-pied sur la cour et ses galeries, par un arc devant chaque nef.
  const S = at(0, 0, z1 + 1, PI); b.add('chaux', plate([[-W + 0.1, 0], ...BAIES.flatMap(([x, w]) => arcSalle(x, w)), [W - 0.1, 0], [W - 0.1, H - N + 0.1], [-W + 0.1, H - N + 0.1]], [], -0.15, 0), S.clone().multiply(at(0, N, 0))); for (const [x, w] of BAIES) b.add('chaux', archBand(arcSalle(x, w + 0.34), arcSalle(x, w), 0, 0.08), S.clone().multiply(at(0, N, 0)), false); b.box('bois', W * 2 - 1.2, 0.1, 1.2, 0, H - 0.3, z1 + 0.5, false);
  // Fontaine : vasque d'onyx cannelée, entre des banquettes de zellige coiffées de marbre.
  for (let q = 0; q < 4; q++) for (const k of [-1, 1]) { const m = at(0, N, 0, (q * PI) / 2); boite(b, m, 'rosace', 1.12, 0.42, 0.4, k * 0.99, 0.21, 1.35); boite(b, m, 'onyx', 1.16, 0.07, 0.46, k * 0.99, 0.455, 1.35); }
  for (const k of [0, 1]) b.box('marbreGris', k ? 0.5 : 2.6, 0.03, k ? 2.6 : 0.5, 0, N + 0.015, 0, false);
  const po = (mat: MatKey, g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => b.add(mat, g.translate(x, N + y, z), undefined, false);
  po('onyx', new THREE.CylinderGeometry(0.56, 0.5, 0.3, 24), 0, 0.15); for (let i = 0; i < 14; i++) { const q = (i / 14) * PI * 2; po('onyx', new THREE.CylinderGeometry(0.15, 0.12, 0.34, 10), Math.cos(q) * 0.56, 0.17, Math.sin(q) * 0.56); }
  po('eau', new THREE.CylinderGeometry(0.52, 0.52, 0.02, 20), 0, 0.31); for (const [y, r] of [[0.38, 0.2], [0.52, 0.12], [0.63, 0.08]]) po('onyx', new THREE.SphereGeometry(r, 14, 8), 0, y);
  b.solide(new THREE.CylinderGeometry(1.95, 1.95, 1.6, 20).translate(0, N + 0.8, 0));

  minaret(b, at(-W - 2.7, 0, -6.5), 5.2, 21.6); b.box('briqueOcre', 5.2, H_MOSQUEE + 1, 5.2, -W - 2.7, -(H_MOSQUEE + 1) / 2, -6.5);

  // --- Le quartier : ruelle en pente, passage couvert et cour ---------------------------
  const q = quartier(s);
  // Les vantaux s'écartent quand le visiteur monte les marches.
  let ouvert = 0, avant = 0; const [ox, oz] = s.toWorld(0, -6.2);
  const anime = (t: number, v?: THREE.Vector3 | null) => {
    const dt = Math.min(0.1, Math.max(0, t - avant)), but = v && Math.hypot(v.x - ox, v.z - oz) < 5.2 ? 1 : 0; avant = t; ouvert += Math.max(-dt * 0.9, Math.min(dt * 1.1, but - ouvert));
    const u = ouvert * ouvert * (3 - 2 * ouvert); for (const g of battants) g.group.rotation.y = g.cap + g.k * u * 1.42;
  };
  const lieu = s.finish({
    anime,
    zones: [[-W - 6, -13, W + 3, 22]], libres: [[-50, -27, -15, 22], [-20, -30.5, 14, -9], [-22, -12, -8, 20]],
    arbres: [[-18, 24, 'cypres', 1], [-6, 26, 'cypres', 1.15], [6, 26, 'cypres', 1.05], [16, 23, 'cypres', 1.1], [15, 0, 'cypres', 0.95], [19, 9, 'olive', 1.1], [24, 2, 'olive', 1], [22, -14, 'olive', 1.1], [27, -22, 'olive', 0.95], [19, -24, 'cypres', 0.9], [-19, 4, 'olive', 1], [-20, 14, 'olive', 0.9], [-3.6, -25.6, 'feuillu', 0.95], [9.2, -17.8, 'oranger', 1, H_COUR - H_MOSQUEE + 0.15]],
    focus: [0, 9, -8], decor: { soir: { sobre: true, sol: 0.08, feuillesY: H_COUR, feuilles: [[-17, -19.4, 11, -13]], faces: [{ cap: PI, x: 0, z: -11.6, y: 5.6, l: 12, h: 12, saillie: 1.2 }] } },
    plan: [[[-W, -11], [W, -11], [W, 20], [-W, 20]], ...q.plan],
  });
  lieu.group.userData.fleuries = q.fleurs.map((p) => { const v = new THREE.Vector3(...p.p).applyMatrix4(s.monde); return { ...p, p: [v.x, v.y, v.z], cap: p.cap + place.cap }; });
  // Salle de prière : même sol que la cour, mais sa propre lumière.
  const { group, vertices, lampes } = nefs(mats), M = s.monde.clone().multiply(new THREE.Matrix4().makeTranslation(0, N, SEUIL)), inv = M.clone().invert(), v = new THREE.Vector3();
  group.applyMatrix4(M); for (const l of lampes) l.position.applyMatrix4(M); for (let i = 0; i < vertices.length; i += 3) { v.fromArray(vertices, i).applyMatrix4(M).toArray(vertices, i); }
  const tout = new Float32Array(lieu.vertices.length + vertices.length); tout.set(lieu.vertices); tout.set(vertices, lieu.vertices.length); lieu.vertices = tout;
  lieu.salle = { titre: 'Salle de prière', note: 'On y entre déchaussé, en silence', group, lampes, ombre: OMBRE, origine: new THREE.Vector3().setFromMatrixPosition(M), part: (p) => { v.copy(p).applyMatrix4(inv); return Math.abs(v.x) > 9.4 || v.z > 16 || v.y < -1.5 || v.y > 8 ? 0 : Math.min(1, Math.max(0, (v.z + 0.6) / 1.6)); }, versLe: (p) => { v.copy(p).applyMatrix4(inv); return Math.abs(v.x) < 13 && v.z > -19 && v.z < 16; } };
  return lieu;
};
