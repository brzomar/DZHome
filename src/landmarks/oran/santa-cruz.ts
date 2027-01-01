import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { agaveFin, parterre, penombre } from '../plantes';
import { rng } from '../../core/math';
import { archBand, at, banc, Builder, horseshoe, paroi, plate, porteArc, rect, rocher, shift, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { auto } from './auto';
import { fort } from './fort-santa-cruz';
import { mouettes } from './mouettes';
import { boule, fuseau, TOUR, v3 } from './outils';
import { rade } from './rade';

/**
 * Le sanctuaire tel que filmé par drone : cloître carré adossé au mur de soutènement du parking, tour élancée
 * sur sa terrasse ronde, basilique ivoire, et le fort espagnol au-dessus.
 * Niveaux : cour 0, toits-terrasses `Y`, parking `P`, terrasse de la tour `BAS`.
 */
const Y = 4.8, P = 10.05, BAS = -2.4, M0: MatKey = 'ivoire';

export const santaCruz: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, det = new Builder(mats), r = rng(73);
  type M4 = THREE.Matrix4;
  const M = (m: M4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap)), I = at(0, 0, 0);
  const box = (o: Builder, m: M4, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = o === b) => o.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  /** Boîte donnée par ses faces. */
  const bloc = (mat: MatKey, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solide = true) => box(b, I, mat, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, solide);

  /** Garde-corps blanc à poteaux et deux lisses, posé sur le terrain ou à hauteur fixe. */
  const garde = (x0: number, z0: number, x1: number, z1: number, y?: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)), cap = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = y ?? s.sol(x, z); box(det, at(x, h, z, cap), 'blanc', 0.2, 1.1, 0.2, 0, 0.55, 0); box(det, at(x, h, z, cap), 'blanc', 0.27, 0.07, 0.27, 0, 1.12, 0);
      if (i < n) { const u = x + (x1 - x0) / n, w = z + (z1 - z0) / n, h1 = y ?? s.sol(u, w), l = L / n; for (const k of [0.45, 0.88]) det.add('blanc', new THREE.BoxGeometry(Math.hypot(l, h1 - h), 0.11, 0.1).rotateZ(Math.atan2(h1 - h, l)).translate(l / 2, k + (h1 - h) / 2, 0), at(x, h, z, cap), false); b.solide(new THREE.BoxGeometry(l, 1.7, 0.16).translate(l / 2, 0.85 + (h1 - h) / 2, 0), at(x, h, z, cap)); }
    }
  };
  /** Mur d'arcs ou de fenêtres cintrées, le long de x : [centre, largeur, naissance, appui]. */
  type Baie = [number, number, number, number?];
  const mur = (m: M4, x0: number, x1: number, baies: Baie[], z: number, e = 0.5, haut = Y, mat = M0) => {
    const portes = baies.filter((p) => !p[3]), jours = baies.filter((p) => p[3]);
    b.add(mat, plate([[x0, 0], ...portes.flatMap(([x, w, n]) => shift(horseshoe(w, 0, n, 1.001), x)), [x1, 0], [x1, haut], [x0, haut]] as P2[], jours.map(([x, w, n, a]) => shift(horseshoe(w, a!, n, 1.001), x)), z - e / 2, z + e / 2), m);
    for (const [x, w, n, a] of baies) for (const k of [-1, 1]) b.add('pierreBlanche', archBand(shift(horseshoe(w + 0.34, a ?? 0, n, 1.001), x), shift(horseshoe(w, a ?? 0, n, 1.001), x), k > 0 ? e / 2 : -e / 2 - 0.05, k > 0 ? e / 2 + 0.05 : -e / 2), M(m, 0, 0, z), false);
  };

  // --- Cloître : quatre galeries autour de la cour, sous un toit-terrasse ------------------
  bloc('murVieux', -17.2, 17.2, -3.4, 0, -20.2, 12); bloc('dalleCuite', -16.9, 16.9, 0, 0.12, -19.9, 12);
  const N3: Baie[] = [[-11.05, 3, 2.1], [-7.3, 3.4, 2.1]], S3 = N3.map(([x, w, n]): Baie => [-x, w, n]).reverse();
  mur(I, -13.25, 13.25, [...N3, [-4.15, 1.3, 2], [0, 3.8, 2.5], [4.15, 1.3, 2], ...S3], -16);
  mur(I, -17.25, 17.25, [[-14.6, 1.5, 2.2, 1], [-11.4, 1.5, 2.2, 1], [-7.3, 1.9, 2.1], [-4.4, 1.1, 2.2, 1], [0, 2.8, 2.5], [4.4, 1.1, 2.2, 1], [7.3, 1.9, 2.1], [11.4, 1.5, 2.2, 1], [14.6, 1.5, 2.2, 1]], -20);
  mur(I, -13.25, 13.25, [-11.15, -6.7, -2.25, 2.25, 6.7, 11.15].map((x): Baie => [x, 3.2, 2.1]), 8);
  const cinq = [2.7, 7.3, 11.9, 16.5, 21.1];
  for (const k of [-1, 1]) {
    mur(at(k * 13, 0, 8, Math.PI / 2), 0, 24, cinq.map((x): Baie => [x, 3.3, 2.1]), 0);
    // À l'ouest, des fenêtres sur la mer ; à l'est, la porte vers la basilique.
    mur(at(k * 17, 0, 12, Math.PI / 2), 0, 32, k < 0 ? [11.3, 15.9, 20.5, 25.1].map((x): Baie => [x, 2.2, 2, 0.95]) : [[2, 2.6, 2.1]], 0);
    bloc(M0, k > 0 ? 12.75 : -17.25, k > 0 ? 17.25 : -12.75, Y - 0.35, Y - 0.04, -20.25, 12);
    bloc('toitBrun', k > 0 ? 13.2 : -16.8, k > 0 ? 16.8 : -13.2, Y - 0.05, Y, -19.8, 12);
    for (const z of [5.3, 0.7, -3.9, -8.5, -13.1]) { box(det, I, 'lampe', 0.3, 0.34, 0.3, k * 15, Y - 0.78, z); box(det, I, 'toileNoire', 0.36, 0.05, 0.36, k * 15, Y - 0.58, z); box(det, I, 'toileNoire', 0.03, 0.22, 0.03, k * 15, Y - 0.47, z); }
    for (const z of [-9, 1]) banc(b, undefined, k * 11.8, z, (-k * Math.PI) / 2, 0.12);
  }
  bloc(M0, -12.8, 12.8, Y - 0.35, Y - 0.04, -20.25, -15.75); bloc('toitBrun', -13.2, 13.2, Y - 0.05, Y, -19.8, -16.2);
  // Côté parking, l'escalier de la cour s'ouvre dans le toit, contre le grand mur.
  const TX0 = -10.3, TX1 = -5, TZ = 10.2;
  for (const [x0, x1, z0, z1] of [[-12.8, 12.8, 7.75, TZ], [-12.8, TX0, TZ, 12], [TX1, 12.8, TZ, 12]]) { bloc(M0, x0, x1, Y - 0.35, Y - 0.04, z0, z1); bloc('toitBrun', x0 - 0.4, x1 + (x1 > 0 ? 0.4 : 0), Y - 0.05, Y, Math.max(z0, 8.2), z1); }
  { const n = 27, h = (Y - 0.12) / n; for (let i = 0; i < n; i++) { const y = Y - (i + 1) * h, x = TX0 + i * 0.3; bloc(M0, x, x + 0.3, 0, y + 0.0, TZ + 0.25, 12); bloc('marbreRouge', x - 0.02, x + 0.3, y, y + 0.035, TZ + 0.25, 12, false); } }
  b.add(M0, plate([[TX0, 0], [TX0 + 8.2, 0], [TX0 + 8.2, 1.1], [TX0 + 0.3, Y + 0.02], [TX0, Y + 0.02]], [], TZ, TZ + 0.25), I); garde(TX0 + 0.2, TZ + 0.1, TX1, TZ + 0.1, Y); garde(TX1, TZ + 0.1, TX1, 11.9, Y);
  /** Parapet plein à couronnement de pierre claire. */
  const parapet = (x0: number, z0: number, x1: number, z1: number, y = Y, mat: MatKey = M0, h = 0.8) => { const d = 0.42; bloc(mat, Math.min(x0, x1) - d / 2, Math.max(x0, x1) + d / 2, y - 0.1, y + h, Math.min(z0, z1) - d / 2, Math.max(z0, z1) + d / 2); bloc('pierreBlanche', Math.min(x0, x1) - d / 2 - 0.07, Math.max(x0, x1) + d / 2 + 0.07, y + h, y + h + 0.1, Math.min(z0, z1) - d / 2 - 0.07, Math.max(z0, z1) + d / 2 + 0.07, false); b.solide(new THREE.BoxGeometry(Math.abs(x1 - x0) + 0.3, 1.7, Math.abs(z1 - z0) + 0.3).translate((x0 + x1) / 2, y + 0.85, (z0 + z1) / 2)); };
  parapet(-13, -16, 13, -16); parapet(-13, 8, 13, 8); for (const k of [-1, 1]) { parapet(k * 13, -16, k * 13, 8); parapet(k * 17, -20, k * 3.5, -20); } parapet(17, -20, 17, 12); parapet(-17, -20, -17, 0); parapet(-17, 2.9, -17, 3.2);

  // --- Parking : grand mur de soutènement, rambarde blanche, escalier de brique ---------------
  const EX0 = -20, EX1 = -17.4, NE = 30, he = (P - Y) / NE, me = 0.3, ez = (i: number) => 12 - i * me;
  bloc('murVieux', -17.2, 17.2, -1, P - 0.35, 12, 21); bloc('moellon', -34, -17.2, -1, P - 0.35, 12, 21); bloc('moellon', 17.2, 38, -1, P - 0.35, 12, 21);
  bloc('murBeige', -34, 38, P - 0.35, P - 0.02, 11.9, 21); bloc('bitume', -34, 38, P - 0.02, P, 12.2, 21); s.pave('bitume', [-34, 20.8, 38, 35], 0.05);
  // Contreforts et reprises de maçonnerie du grand mur.
  for (const x of [22.5, 30.5, 37.4]) bloc('moellon', x - 0.6, x + 0.6, -1, P - 1.4, 11.3, 12); for (let i = 0; i < 9; i++) { const x = -15 + i * 3.7 + r(), y = Y + 1.2 + r() * 2.8, w = 1 + r() * 1.6; bloc('betonSombre', x - w / 2, x + w / 2, y, y + 0.5 + r() * 0.8, 11.97, 12, false); }
  garde(-34, 12.5, EX0, 12.5, P); garde(EX1, 12.5, 38, 12.5, P); garde(38, 12.5, 38, 34.5, P); garde(-34, 34.5, -34, 24.6, P); garde(-34, 19.4, -34, 12.5, P);
  for (let i = 0; i < NE; i++) bloc('marbreRouge', EX0, EX1, -1, P - (i + 1) * he, ez(i + 1), ez(i));
  bloc('moellon', -20.9, EX1, -1, Y, -0.6, 3); bloc('tomette', EX0, -17, Y - 0.04, Y + 0.02, -0.2, 3);
  // Deux murs rampants de brique, et le pavillon aux arcs blancs où l'escalier aboutit.
  for (const [x, y0] of [[-20.45, -1], [-17.35, Y]]) b.add('briqueJaune', plate([[-12.5, y0], [-3, y0], [-3, Y + 1.15], [-3.4, Y + 1.15], [-12, P + 1.1], [-12.5, P + 1.1]], [], -0.22, 0.22), at(x, 0, 0, Math.PI / 2));
  { const pz = -0.4, ph = 3.1;
    b.add('briqueJaune', plate(rect(-20.9, Y, -16.7, Y + ph), [-19.75, -18].map((x) => shift(horseshoe(1.25, Y + 0.9, Y + 1.8, 1.001), x)), pz - 0.2, pz + 0.2), I); for (const x of [-19.75, -18]) b.add('blanc', archBand(shift(horseshoe(1.75, Y + 0.75, Y + 1.8, 1.001), x), shift(horseshoe(1.25, Y + 0.75, Y + 1.8, 1.001), x), pz - 0.32, pz + 0.24), I, false); box(b, I, 'blanc', 3.6, 0.16, 0.6, -18.88, Y + 0.83, pz, false);
    b.add('briqueJaune', plate([[-3.2, Y], ...shift(horseshoe(1.9, Y, Y + 1.7, 1.001), -1.35), [0.2, Y], [0.2, Y + ph], [-3.2, Y + ph]] as P2[], [], -0.2, 0.2), at(-16.9, 0, 0, Math.PI / 2)); b.add('blanc', archBand(shift(horseshoe(2.3, Y, Y + 1.7, 1.001), -1.35), shift(horseshoe(1.9, Y, Y + 1.7, 1.001), -1.35), 0.2, 0.28), at(-16.9, 0, 0, Math.PI / 2), false);
    bloc('briqueJaune', -20.9, -20.5, Y, Y + ph, -0.6, 3.2); bloc(M0, -21.1, -16.6, Y + ph, Y + ph + 0.25, -0.7, 3.3); parapet(-20.9, -0.5, -16.8, -0.5, Y + ph + 0.2, 'briqueJaune', 0.4); }

  // --- Voitures, poteaux et câbles du parking --------------------------------------------
  for (let i = 0; i < 11; i++) auto(b, at(-9 + i * 2.75 + r() * 0.3 + (i > 3 ? 9 : 0), P, 31.4 + r() * 0.5, Math.PI / 2 + (r() - 0.5) * 0.06 + (i % 4 ? 0 : Math.PI)), i + 1); for (let i = 0; i < 4; i++) auto(b, at(-31 + i * 2.8, P, 30.8 + r() * 0.5, Math.PI / 2), i + 4);
  const poteaux = [[-33, 15], [-12, 13.6], [14, 13.6], [37, 15.5]].map(([x, z]) => { b.add('beton', new THREE.CylinderGeometry(0.11, 0.2, 9, 10).translate(0, 4.5, 0), at(x, P, z)); box(det, at(x, P, z), 'fer', 0.08, 0.08, 1.5, 0, 8.8, 0.6); box(det, at(x, P, z), 'zinc', 0.28, 0.12, 0.6, 0, 8.78, 1.45); return v3(x, P + 8.5, z); });
  for (let i = 0; i < 3; i++) for (const k of [0, 0.35]) { const a = poteaux[i], c = poteaux[i + 1], m = a.clone().lerp(c, 0.5); m.y -= 1.1 + k; det.add('toileNoire', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a.clone().setY(a.y - k), m, c.clone().setY(c.y - k)), 18, 0.02, 4), I, false); }

  // --- Terrasse ronde au pied de la tour, perrons et chemin de la basilique -------------------
  const rond = Array.from({ length: 15 }, (_, i): P2 => { const a = Math.PI * (1.0 - i / 14) ; return [Math.cos(a) * 13.5, -24.4 - Math.sin(a) * 12]; });
  const bord: P2[] = [[-17, -20.3], ...rond, [20, -27.6], [29, -28.4], [36.6, -27], [37.6, -20], [37.4, -14]];
  const dedans = (x: number, z: number) => z > -19.6 ? false : Math.abs(x) < 13 ? z > -24.6 - Math.sqrt(Math.max(0, 1 - (x / 13.3) ** 2)) * 11.8 : x < 0 ? x > -16 && z > -24 : z > -27.2;
  s.pave('terreBattue', [-17, -37, 37.4, -17.4], 0.06, (x, z) => dedans(x, z) || (x > 17 && z >= -19.6));
  for (let i = 0; i < bord.length - 1; i++) {
    const [x0, z0] = bord[i], [x1, z1] = bord[i + 1], L = Math.hypot(x1 - x0, z1 - z0), y = Math.max(s.sol(x0, z0), s.sol(x1, z1), BAS), m = at(x0, y, z0, -Math.atan2(z1 - z0, x1 - x0));
    b.add('moellon', new THREE.BoxGeometry(L + 0.45, 7.2, 0.55).translate(L / 2, -2.75, 0), m); b.add('pierreBlonde', new THREE.BoxGeometry(L + 0.5, 0.12, 0.7).translate(L / 2, 0.9, 0), m, false); b.solide(new THREE.BoxGeometry(L + 0.3, 1.9, 0.5).translate(L / 2, 0.95, 0), m);
  }
  for (const k of [-1, 1]) {
    const x0 = k * 6, x1 = k * 8.7, n = 14, h = (0.12 - BAS) / n; bloc('pierreBlonde', Math.min(x0, x1), Math.max(x0, x1), -3.2, 0.12, -22.1, -20.2);
    for (let i = 0; i < n; i++) { const a = k * (8.7 + i * 0.3), c = k * (9 + i * 0.3); bloc('pierreBlonde', Math.min(a, c), Math.max(a, c), -3.2, 0.12 - (i + 1) * h, -22.1, -20.2); }
    garde(x0, -22, x1, -22, 0.12); garde(x0, -22, x0, -20.3, 0.12);
    { const m = at(k * 8.7, 0.12, -22, k > 0 ? 0 : Math.PI); for (const q of [0.45, 0.88]) det.add('blanc', new THREE.BoxGeometry(4.9, 0.1, 0.1).rotateZ(-0.541).translate(2.1, q - 1.26, 0), m, false); for (const q of [1.4, 2.8, 4.2]) box(det, m, 'blanc', 0.18, 1.1, 0.18, q, 0.55 - q * 0.6, 0); b.solide(new THREE.BoxGeometry(4.9, 1.5, 0.14).rotateZ(-0.541).translate(2.1, -0.5, 0), m); }
  }

  // --- Tour de la Vierge : souche à grands arcs, étage des cloches, lanterne à arcs-boutants ----------
  const T = at(0, 0, -23.55), G: MatKey = 'pierreTour', A = Math.PI / 2, E1 = 7.3, E2 = 13.2, baie = (w: number) => horseshoe(w, 0.12, 4.1, 1.001);
  /** Tronc carré à profil courbe : [demi-largeur, hauteur]. */
  const carre = (p: P2[], n = 4) => { const g = new THREE.LatheGeometry(p.map(([w, y]) => new THREE.Vector2(w / Math.cos(Math.PI / n), y)), n).rotateY(Math.PI / n).toNonIndexed(); g.computeVertexNormals(); return g; };
  for (let j = 0; j < 4; j++) {
    const f = M(T, 0, 0, 0, j * A), c = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, sol = false) => box(b, f, mat, w, h, d, x, y, z, sol);
    b.add(G, plate(rect(-3.05, -3.4, 3.05, E1), [baie(2.7)], 2.3, 3.05), f); b.add(G, archBand(horseshoe(3.5, 4.1, 4.1, 1.001), horseshoe(2.7, 4.1, 4.1, 1.001), 3.05, 3.2), f, false); b.add('murSafranPale', plate(rect(-2.3, 0.1, 2.3, E1), [baie(2.72)], 2.26, 2.3), f, false);
    for (const k of [-1, 1]) { c(G, 0.55, 0.24, 0.28, k * 1.62, 4.06, 3.14); c(G, 0.34, 3.9, 0.14, k * 1.56, 2, 3.1); }
    // Côté vide, un appui plein ferme l'arc ; côté cloître, on passe.
    if (j) { c(G, 2.9, 1.0, 0.5, 0, 0.55, 2.72, true); c('pierreBlonde', 3, 0.1, 0.62, 0, 1.09, 2.72); for (const x of [-0.7, 0.7]) c('toileNoire', 0.24, 0.3, 0.02, x, -0.35, 3.06); b.solide(new THREE.BoxGeometry(2.9, 2, 0.3).translate(0, 1, 2.7), f); }
    // Petite frise aveugle, puis deux longues baies jumelles et leur colonnette.
    c('pierreBlonde', 2.5, 0.42, 0.06, 0, 6.55, 3.07); for (let i = 0; i < 9; i++) c(G, 0.1, 0.42, 0.12, -1.16 + i * 0.29, 6.55, 3.08);
    const baies = [-0.76, 0.76].map((x) => shift(horseshoe(1.06, 8.25, 11.15, 1.001), x));
    b.add(G, plate(rect(-2.5, E1, 2.5, E2), baies, 1.8, 2.5), f, false); b.add('murSafran', plate(rect(-1.8, E1, 1.8, E2), baies, 1.72, 1.8), f, false);
    for (const x of [-0.76, 0.76]) b.add('pierreBlonde', archBand(shift(horseshoe(1.4, 8.25, 11.15, 1.001), x), shift(horseshoe(1.06, 8.25, 11.15, 1.001), x), 2.5, 2.62), f, false);
    b.add('pierreBlonde', new THREE.CylinderGeometry(0.13, 0.16, 2.9, 10).translate(0, 9.7, 2.58), f, false); c('pierreBlonde', 0.46, 0.22, 0.34, 0, 11.2, 2.56); c(G, 3.3, 0.22, 0.4, 0, 8.14, 2.6);
    // Contreforts d'angle en retraits successifs, coiffés d'un glacis.
    for (const [w, y0, y1, e] of [[1.55, -3.4, 4.9, 2.95], [1.35, 4.9, E1, 2.86], [1.2, E1, 10.1, 2.58], [0.98, 10.1, 12.6, 2.46]]) { b.add(G, new THREE.BoxGeometry(w, y1 - y0, w).translate(e, (y0 + y1) / 2, e), f, y0 < 0); b.add(G, carre([[w / 2 + 0.06, 0], [w / 2 + 0.06, 0.12], [w / 2 - 0.1, 0.55], [0, 0.55]]).translate(e, y1, e), f, false); }
    for (const [y, w, h] of [[E1 - 0.12, 6.7, 0.24], [E1 + 0.12, 6.2, 0.24], [E2 - 0.55, 5.5, 0.16], [E2 - 0.05, 5.9, 0.2], [E2 + 0.15, 6.3, 0.22]]) c(G, w, h, 0.6, 0, y, w / 2 - 0.3);
    for (let i = 0; i < 11; i++) c(G, 0.24, 0.26, 0.34, -2.35 + i * 0.47, E2 - 0.28, 2.66);
    // Attique percé de petits jours, pinacles d'angle à calotte.
    b.add(G, plate(rect(-2.3, E2 + 0.25, 2.3, E2 + 1.35), Array.from({ length: 5 }, (_, i) => rect(-1.66 + i * 0.77, E2 + 0.45, -1.42 + i * 0.77, E2 + 0.72)), 2.22, 2.5), f, false); c('pierreBlonde', 4.5, 0.14, 0.42, 0, E2 + 1.42, 2.36);
    b.add(G, new THREE.BoxGeometry(0.95, 2.5, 0.95).translate(2.42, E2 + 1.5, 2.42), f, false); b.add('pierreBlonde', carre([[0.55, 0], [0.55, 0.14], [0.46, 0.2]]).translate(2.42, E2 + 2.72, 2.42), f, false); b.add('pierreBlonde', new THREE.SphereGeometry(0.44, 14, 8, 0, 6.3, 0, 1.6).scale(1, 0.95, 1).translate(2.42, E2 + 2.9, 2.42), f, false);
    // Arc-boutant en quart de cercle, du pinacle au sommet de la lanterne.
    { const o: P2[] = [], n: P2[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * A; o.push([1.2 + Math.cos(a) * 2.35, E2 + 2.2 + Math.sin(a) * 2.35]); n.unshift([1.2 + Math.cos(a) * 1.72, E2 + 1.9 + Math.sin(a) * 1.95]); } b.add(G, plate([...o, ...n], [], -0.24, 0.24), M(f, 0, 0, 0, Math.PI / 4), false); }
    // Baies de la lanterne.
    b.add('brun', plate(horseshoe(0.86, E2 + 1.3, E2 + 2.9, 1.001), [], 1.5, 1.62), f, false); b.add('pierreBlonde', archBand(horseshoe(1.2, E2 + 1.3, E2 + 2.9, 1.001), horseshoe(0.86, E2 + 1.3, E2 + 2.9, 1.001), 1.45, 1.72), f, false);
  }
  box(b, T, 'dalleCuite', 5.4, 3.5, 7.2, 0, -1.63, 0.6); box(b, T, G, 5.6, 0.3, 5.6, 0, E1 - 0.1, 0); box(b, T, G, 5, 0.3, 5, 0, E2 + 0.1, 0, false);
  b.add('bronze', new THREE.LatheGeometry([[0, 1.5], [0.35, 1.45], [0.5, 0.9], [0.62, 0.35], [0.85, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 20).translate(0, 9.2, 0), T, false); box(b, T, 'bois', 3.6, 0.25, 0.25, 0, 10.8, 0, false);
  const LA = E2 + 4.75; b.add(G, carre([[1.66, E2 + 0.2], [1.6, E2 + 2.6], [1.38, E2 + 4.3], [1.34, LA - 0.15], [1.52, LA - 0.1], [1.52, LA + 0.2], [0, LA + 0.2]], 8), T, false);
  // La statue regarde la ville, à l'est.
  const V = M(T, 0, LA + 0.2, 0, A), vierge = (g: THREE.BufferGeometry) => b.add('blanc', g.scale(1.06, 1.06, 1.06), V, false);
  vierge(new THREE.CylinderGeometry(0.95, 1.1, 0.3, 28).translate(0, 0.15, 0)); vierge(new THREE.CylinderGeometry(0.78, 0.9, 0.3, 28).translate(0, 0.42, 0)); vierge(boule(0.74, 0.3, 0.7, 0, 0.6, 0, 0, 18));
  vierge(fuseau([[0, 0.5, 0, 0.8, 0.7], [0, 1.4, 0.04, 0.69, 0.6], [0, 2.7, 0, 0.6, 0.48], [0, 3.6, 0, 0.68, 0.44], [0, 4.15, 0, 0.52, 0.36], [0, 4.4, 0.02, 0.17, 0.17], [0, 4.65, 0.04, 0.14, 0.14]], 30, 6));
  vierge(fuseau([[0, 5.28, -0.02, 0.08, 0.08], [0, 5.12, -0.05, 0.3, 0.32], [0, 4.7, -0.1, 0.36, 0.32], [0, 4.2, -0.14, 0.6, 0.36], [0, 3.3, -0.16, 0.8, 0.4], [0, 2.1, -0.2, 0.76, 0.4], [0, 1.1, -0.26, 0.6, 0.32], [0, 0.7, -0.28, 0.4, 0.2]], 28, 5));
  vierge(boule(0.24, 0.33, 0.27, 0, 4.86, 0.1, 0, 20)); vierge(new THREE.TorusGeometry(0.25, 0.045, 8, 24).rotateX(A).translate(0, 5.2, -0.02)); for (let i = 0; i < 10; i++) { const a = (i / 10) * TOUR; vierge(new THREE.ConeGeometry(0.05, 0.26, 6).translate(Math.cos(a) * 0.25, 5.34, Math.sin(a) * 0.25 - 0.02)); }
  for (const k of [-1, 1]) { vierge(fuseau([[k * 0.58, 3.95, 0, 0.2, 0.2], [k * 0.86, 3.2, 0.1, 0.19, 0.22], [k * 0.94, 2.65, 0.4, 0.13, 0.15], [k * 1.02, 2.4, 0.7, 0.08, 0.06]], 16, 5)); vierge(fuseau([[k * 0.86, 3.1, 0, 0.12, 0.22], [k * 0.96, 2.2, 0.08, 0.1, 0.26], [k * 0.84, 1.4, 0, 0.04, 0.1]], 12, 4)); }
  for (let i = -4; i <= 4; i++) vierge(fuseau([[i * 0.075, 3.1, 0.43 - Math.abs(i) * 0.012, 0.03, 0.035], [i * 0.115, 1.8, 0.56 - Math.abs(i) * 0.03, 0.05, 0.06], [i * 0.155, 0.6, 0.68 - Math.abs(i) * 0.05, 0.075, 0.08]], 8, 4)); vierge(new THREE.TorusGeometry(0.52, 0.045, 6, 26).scale(1.14, 0.82, 1).rotateX(A).translate(0, 3.15, 0.0));
  det.add('fer', new THREE.CylinderGeometry(0.015, 0.02, 1.1, 5).translate(0, 6.1, 0), V, false);

  // --- Basilique : volumes ivoire à parapets, coupole sur tambour bas, abside ronde ------------------
  const B = at(28, 0, -7), R = 6.5, NB = 22, TD = 7;
  /** Volume à toit plat, assis dans la pente, bordé d'un parapet. */
  const corps = (x0: number, x1: number, z0: number, z1: number, h: number) => { const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2; box(b, B, M0, w, h + 3, d, x, (h - 3) / 2, z); box(b, B, 'sable', w - 0.6, 0.06, d - 0.6, x, h + 0.02, z, false); for (const k of [-1, 1]) { box(b, B, M0, w, 0.7, 0.4, x, h + 0.3, z + k * (d / 2 - 0.2), false); box(b, B, M0, 0.4, 0.7, d, x + k * (w / 2 - 0.2), h + 0.3, z, false); box(b, B, 'pierreBlanche', w + 0.12, 0.1, 0.54, x, h + 0.69, z + k * (d / 2 - 0.2), false); box(b, B, 'pierreBlanche', 0.54, 0.1, d + 0.12, x + k * (w / 2 - 0.2), h + 0.69, z, false); } };
  corps(-8.2, 7.4, -8, 10, TD); corps(7.2, 10, -6.5, 7, 5.2); corps(-10.9, -8, -8.5, 8, 5.9); corps(2.6, 9, -12.2, -7.8, 5.6); corps(-9.6, -3.4, -12.4, -7.8, 5.9);
  box(b, B, 'moellon', 6.7, 2.4, 4.7, 5.8, BAS + 0.9, -10.05); box(b, B, 'moellon', 6.5, 2.4, 4.9, -6.5, BAS + 0.9, -10.1);
  /** Fenêtre cintrée dans son cadre, sur le plan z = 0. */
  const jour = (m: M4, w: number, y0: number, n: number) => { b.add('carreau', plate(horseshoe(w, y0, n, 1.001), [], 0.005, 0.03), m, false); b.add('pierreBlanche', archBand(horseshoe(w + 0.26, y0 - 0.1, n, 1.001), horseshoe(w, y0 - 0.1, n, 1.001), 0, 0.12), m, false); box(det, m, 'pierreBlanche', 0.05, n - y0 + w / 2, 0.05, 0, (y0 + n + w / 2) / 2, 0.05); box(det, m, 'pierreBlanche', w + 0.4, 0.1, 0.22, 0, y0 - 0.08, 0.08); };
  for (let i = 0; i < 5; i++) jour(M(B, -8.7 + i * 1.1, 0, -12.4, Math.PI), 0.6, 3.5, 4.5); for (const x of [4, 5, 7.2]) jour(M(B, x, 0, -12.2, Math.PI), 0.55, 3, 4.1); for (const x of [4.5, 7]) jour(M(B, x, 0, -12.2, Math.PI), 0.6, 0.4, 1.5);
  for (let i = 0; i < 6; i++) jour(M(B, 10, 0, -4.6 + i * 1.9, A), 0.6, 2.6, 3.8);
  // Abside : cylindre à couronne de petites fenêtres, coiffé d'un cône très plat au bord festonné.
  const AB = M(B, -0.3, 0, -9.4), ra = 4.5; b.add(M0, new THREE.CylinderGeometry(ra, ra, 9, 56).translate(0, 1.5, 0), AB); b.add('moellon', new THREE.CylinderGeometry(ra + 0.12, ra + 0.25, 2.4, 40).translate(0, BAS + 0.9, 0), AB);
  for (let i = 0; i < 13; i++) { const a = Math.PI + (i - 6) * 0.235, f = M(AB, 0, 0, 0, a), q = M(f, 0, 0, ra - 0.02); jour(q, 0.56, 4.05, 4.85); }
  /** Calotte ou cône dont le bord ondule au-dessus de `n` baies. */
  const calotte = (m: M4, rayon: number, baies: number, y0: number, profil: (p: number) => number, onde: number, creux: number) => {
    const n = baies * 8, k = 22, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= k; i++) for (let j = 0; j <= n; j++) { const t = i / k, a = (j / n) * TOUR, q = Math.sin(t * (Math.PI / 2)) * rayon; pos.push(Math.sin(a) * q, y0 + profil(t) + Math.cos(a * baies) * onde * Math.max(0, (t - 0.72) / 0.28) ** 1.5, Math.cos(a) * q); if (i < k && j < n) { const o = i * (n + 1) + j; idx.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } }
    const base = pos.length / 3; for (let j = 0; j <= n; j++) { const a = (j / n) * TOUR, y = y0 + Math.cos(a * baies) * onde - 0.14; pos.push(Math.sin(a) * (rayon - 0.03), y, Math.cos(a) * (rayon - 0.03), Math.sin(a) * creux, y, Math.cos(a) * creux); if (j < n) { const o = base + j * 2, h = k * (n + 1) + j; idx.push(h, o, h + 1, h + 1, o, o + 2, o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add('pierreBlanche', g, m, false);
  };
  calotte(AB, ra + 0.4, 26, 5.72, (t) => Math.cos(t * (Math.PI / 2)) * 1.05, 0.1, ra - 0.1);
  const D = M(B, -0.4, 0, 1); b.add(M0, new THREE.CylinderGeometry(R + 0.55, R + 0.65, 0.5, 56).translate(0, TD + 0.28, 0), D, false); b.add('brun', new THREE.CylinderGeometry(R - 0.5, R - 0.5, 2.4, 40, 1, true).translate(0, TD + 1.5, 0), D, false);
  for (let i = 0; i < NB; i++) {
    const w = 2 * R * Math.tan(Math.PI / NB) + 0.03, f = M(D, 0, 0, 0, (i / NB) * TOUR), a = horseshoe(0.98, TD + 0.75, TD + 1.75, 1.001);
    b.add(M0, plate(rect(-w / 2, TD + 0.4, w / 2, TD + 2.75), [a], R - 0.45, R), f, false); b.add('carreau', plate(a, [], R - 0.36, R - 0.32), f, false); b.add('pierreBlanche', archBand(horseshoe(1.22, TD + 0.75, TD + 1.75, 1.001), a, R, R + 0.05), f, false); for (const y of [TD + 1.15, TD + 1.65]) box(det, f, M0, 0.98, 0.05, 0.05, 0, y, R - 0.29); box(det, f, M0, 0.05, 1.5, 0.05, 0, TD + 1.5, R - 0.29);
  }
  calotte(D, R + 0.5, NB, TD + 2.62, (t) => Math.cos(t * (Math.PI / 2)) * (R + 0.5) * 0.8, 0.12, R - 0.3);
  { const h = TD + 2.5 + (R + 0.5) * 0.8; b.add('pierreBlanche', carre([[0.5, h], [0.44, h + 0.4], [0.26, h + 0.65], [0, h + 0.65]]), D, false); box(b, D, 'pierreBlanche', 0.2, 1.4, 0.2, 0, h + 1.25, 0, false); box(b, D, 'pierreBlanche', 0.9, 0.2, 0.2, 0, h + 1.5, 0, false); }
  porteArc(b, M(B, -0.4, 0, 10), 0, 0, 2.4, 2.5, 0.02, { cadre: M0, h: 4.4 }); for (const x of [-6, -4, 3.2, 5.2]) jour(M(B, x, 0, 10), 0.95, 1.5, 2.9); for (let i = 0; i < 7; i++) jour(M(B, -6.9 + i * 2.17, 0, 10), 0.6, 4.9, 5.8);
  // Passage entre la basilique et le grand mur.
  s.pave('dalle', [17.2, -1, 37.8, 12], 0.07); garde(37.7, -0.2, 37.7, 11.8);

  // --- Falaise derrière les voitures, pins, agaves du versant ------------------------------------
  const haut = (x: number, q: number) => 3.4 + Math.sin(x * 0.31 + q) * 0.9 + Math.sin(x * 0.83 + q * 2) * 0.5;
  for (const [x, l, q] of [[-36.5, 42.3, 1], [14.6, 25, 4]]) b.add('falaise', paroi(l, (u) => haut(u, q) * Math.min(1, 0.35 + Math.min(u, l - u) * 0.3), 3.2, 40 + q, 0.55, 0.8), at(x, P - 0.5, 35.4)); b.solide(new THREE.BoxGeometry(42, 3, 0.4).translate(-15.5, P + 1.5, 34.9)); b.solide(new THREE.BoxGeometry(24, 3, 0.4).translate(26.6, P + 1.5, 34.9));
  const agaves: { x: number; z: number; a: number; t: number; dur: boolean }[] = [];
  const agave = (x: number, z: number, t: number, dur = false) => {
    const p: number[] = []; for (let i = 0; i < 20; i++) {
      const a = i * 2.4, e = 0.35 + (i / 20) * 0.95, l = t * (1.25 - (i / 20) * 0.35), w = t * 0.13, c = Math.cos(a), d = Math.sin(a), q = (u: number, k: number, creux: number) => { const h = u * l * Math.sin(e) - u * u * l * 0.16, o = u * l * Math.cos(e); p.push(c * o - d * k, h + creux, d * o + c * k); };
      for (const [u0, w0, u1, w1] of [[0.05, 0.7, 0.45, 1], [0.45, 1, 0.8, 0.55], [0.8, 0.55, 1, 0]]) for (const k of [-1, 1]) { q(u0, 0, -0.04 * t); q(u1, 0, -0.04 * t * (w1 ? 1 : 0)); q(u1, k * w * w1, 0); q(u0, 0, -0.04 * t); q(u1, k * w * w1, 0); q(u0, k * w * w0, 0); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const a = r() * 6, m = at(x, s.sol(x, z) + 0.05, z, a); agaves.push({ x, z, a, t, dur }); det.add('agave', g, m, false);
  };
  const { pres } = fort(s, det, 40);
  // Le versant sous le fort est semé d'agaves bleutés, par plaques, loin du sentier.
  for (let i = 0, n = 0; i < 400 && n < 52; i++) { const x = -32 + r() * 62, z = 39 + r() * 40, d = pres(x, z); if (d < 2.7 || Math.sin(x * 0.19 + z * 0.13) + r() * 1.4 < 0.5 || hm.slope(x - 215, z - 20) > 1.3) continue; agave(x, z, 0.7 + r() * 0.9); n++; }
  for (const [x, z, t] of [[-15.4, -22.6, 0.9], [22, -25.6, 1.2], [25.5, -26.4, 1], [34.6, -24.6, 1.3], [36, 9.6, 1]]) agave(x, z, t, true);
  for (let i = 0; i < 26; i++) { const x = -33 + r() * 66, z = 40 + r() * 38; if (pres(x, z) < 3) continue; const t = 0.5 + r() * 1.1; b.add('falaise', rocher(t, t * 0.7, t * 0.9, i + 600, 2), at(x, s.sol(x, z) + t * 0.1, z, i), false); }
  // Câbles, pierres et détritus laissent place à deux bancs face au large.
  banc(b, undefined, -8.6, -32, -2.6, BAS + 0.06); banc(b, undefined, 8.6, -32, 2.6, BAS + 0.06);
  const plantes = agaves.map((p) => ({ ...p, y: s.sol(p.x, p.z) }));
  const objets = det.build().group; objets.traverse((o) => { o.castShadow = false; }); s.extra.add(objets);
  const vol = mouettes(24, 8, [-30, -55, 40, 5], 71); s.extra.add(vol.objet); rade(s, hm.city.relief.mer! - s.ground);
  return { anime: vol.anime, ...s.finish({
    zones: [[-21.5, -37.4, 39, 20], [-34.5, 11.5, 39, 36.5], [-40, 81, 11, 119], [-37, 36.5, 34, 84]],
    arbres: [[-25, 6, 'pin', 1.1], [-29, 0, 'pin', 1.2], [-24, -6, 'pin', 1], [-30, -9, 'pin', 1.15], [-22.5, -14, 'pin', 0.95], [-27, -18, 'pin', 1.1], [-22, -24, 'pin', 0.9], [-31, -26, 'pin', 1], [-25, -31, 'pin', 1], [41.5, -6, 'pin', 1], [41, 4, 'pin', 0.9], [-36, 8, 'pin', 1], [35.2, -23.4, 'palmier', 1.15], [31, -24.8, 'palmier', 0.85]],
    focus: [0, 16, -23.5],
    plan: [[[-17, -20], [17, -20], [17, 12], [-17, 12]], [[-13, -16], [13, -16], [13, 8], [-13, 8]], [[19, -17.5], [37.5, -17.5], [37.5, 3], [19, 3]], [[-38, 92], [9, 92], [9, 116], [-38, 116]]],
  }), decor: { heure: 15.4, clair: [Math.PI + 0.4, 0.62], tiges: true, fines: [{ cle: 'agave', geo: (n) => mergeGeometries(plantes.map(({ x, y, z, a, t, dur }, i) => agaveFin(t, dur ? n : Math.max(2, Math.ceil(n / 2)), i + 1, !dur).applyMatrix4(at(x, y + (dur ? 0.1 : -0.02), z, a)))), pied: () => mergeGeometries([false, true].map((d) => penombre(plantes.filter((p) => p.dur === d).map(({ x, z, t }) => ({ x, z, r: t * 1.2 })), (x, z) => s.sol(x, z) + (d ? 0.1 : 0.05)))), sol: () => mergeGeometries(plantes.filter((p) => p.dur).map(({ x, y, z, t }, i) => parterre(0.5 * t, x, y + 0.02, z, i))) }], soir: { sobre: true, sol: 0.09, feuilles: [[-32, 21.5, 37, 30]] } }, proches: [{ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 }] };
};
