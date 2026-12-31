import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { agaveFin, parterre, penombre } from '../plantes';
import { rng } from '../../core/math';
import { archBand, at, banc, Builder, horseshoe, plate, porteArc, rect, rocher, shift, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { mouettes } from './mouettes';
import { boule, fuseau, TOUR, v3 } from './outils';

/** Niveau des toits-terrasses, où monte l'escalier du cloître. */
const Y = 4.8, M0: MatKey = 'murPeche';

export const santaCruz: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, det = new Builder(mats), r = rng(73);
  type M4 = THREE.Matrix4;
  const M = (m: M4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap)), I = at(0, 0, 0);
  const box = (o: Builder, m: M4, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = o === b) => o.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  s.pave('dalle', [-34, -33, 37.6, 9], 0.08); s.pave('dalle', [37.6, 2.4, 41, 9], 0.08); s.pave('bitume', [-34, 9, 41, 12], 0.08); s.pave('bitume', [-34, 12, 27, 30], 0.08); s.pave('tomette', [-13, -16, 13, 9], 0.12);

  /** Garde-corps blanc à poteaux et deux lisses, posé sur le terrain ou à hauteur fixe. */
  const garde = (x0: number, z0: number, x1: number, z1: number, y?: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)), cap = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = y ?? s.sol(x, z); box(det, at(x, h, z, cap), 'blanc', 0.2, 1.1, 0.2, 0, 0.55, 0); box(det, at(x, h, z, cap), 'blanc', 0.27, 0.07, 0.27, 0, 1.12, 0);
      if (i < n) { const u = x + (x1 - x0) / n, w = z + (z1 - z0) / n, h1 = y ?? s.sol(u, w), l = L / n; for (const k of [0.45, 0.88]) det.add('blanc', new THREE.BoxGeometry(Math.hypot(l, h1 - h), 0.11, 0.1).rotateZ(Math.atan2(h1 - h, l)).translate(l / 2, k + (h1 - h) / 2, 0), at(x, h, z, cap), false); b.solide(new THREE.BoxGeometry(l, 1.2, 0.14).translate(l / 2, 0.6 + (h1 - h) / 2, 0), at(x, h, z, cap)); }
    }
  };
  // La terrasse s'arrête avant la pente : à l'est, la barrière rejoint les murs de la basilique, sans recoin derrière.
  garde(-34, -33, 37.4, -33); garde(-34, 10, -34, -33); garde(37.4, -33, 37.4, -17.4); garde(40.6, 2.4, 41, 2.4); 
  // Au sud, la barrière suit le bord de la falaise et contourne la colline : le pourtour est fermé.
  const tour: P2[] = [[41, 2.4], [41, 12], [39.4, 22], [38, 33], [33.5, 41], [31, 51], [27, 60], [22, 66], [11, 66], [6, 60], [-3, 53], [-20, 47], [-30, 38], [-34, 28], [-34, 10]];
  for (let i = 0; i < tour.length - 1; i++) garde(...tour[i], ...tour[i + 1]);

  // --- Cloître : trois galeries sous un toit-terrasse ---------------------------------
  /** Mur percé d'arcs : [centre, largeur, naissance]. */
  const mur = (m: M4, x0: number, x1: number, baies: [number, number, number][], z: number, e = 0.5, haut = Y) => b.add(M0, plate([[x0, 0], ...baies.flatMap(([x, w, n]) => shift(horseshoe(w, 0, n, 1.001), x)), [x1, 0], [x1, haut], [x0, haut]] as P2[], [], z - e / 2, z + e / 2), m);
  const grandes: [number, number, number][] = [[-11.05, 3, 2.1], [-7.3, 3.4, 2.1]], miroir = grandes.map(([x, w, n]): [number, number, number] => [-x, w, n]).reverse();
  mur(I, -13.25, 13.25, [...grandes, [-4.15, 1.3, 2], [0, 3.8, 2.5], [4.15, 1.3, 2], ...miroir], -16);
  mur(I, -17, -5, grandes, -20); mur(I, 5, 17, miroir, -20);
  // Les deux arches du bout ouvrent sur la terrasse nord ; les autres gardent leur barrière.
  for (const [x, w] of [grandes[1], miroir[0]]) garde(x - w / 2, -20, x + w / 2, -20, 0);
  for (const k of [-1, 1]) {
    const m = at(k * 13, 0, 9, Math.PI / 2), arcs = [2.7, 7.3, 11.9, 16.5, 21.1].map((x): [number, number, number] => [x, 3.3, 2.1]); mur(m, 0, 25, arcs, 0);
    if (k < 0) mur(at(-17, 0, 9, Math.PI / 2), 0, 29, [...arcs, [26.4, 2.6, 2.1]], 0); else box(b, I, M0, 0.5, Y, 29, 17, Y / 2, -5.5);
    if (k > 0) box(b, I, M0, 1.5, Y + 0.6, 21, 17.9, (Y + 0.6) / 2, -7); // cloître et basilique se touchent
    box(b, I, M0, 4.5, Y, 0.5, k * 15, Y / 2, 9);
    // Toit-terrasse en carreaux de terre cuite, entre deux parapets.
    box(b, I, M0, 4.5, 0.35, 29.5, k * 15, Y - 0.2, -5.5); box(b, I, 'tomette', 3.5, 0.08, 28.6, k * 15, Y, -5.4, false);
    box(b, I, M0, 0.5, 0.75, 25, k * 13, Y + 0.3, -3.75); box(b, I, M0, 0.5, 0.75, 29.5, k * 17, Y + 0.3, -5.5); box(b, I, M0, 4.5, 0.75, 0.5, k * 15, Y + 0.3, 9);
    box(b, I, M0, 11, 0.35, 4, k * 7.5, Y - 0.2, -18); box(b, I, 'tomette', 11.2, 0.08, 3.6, k * 7.4, Y, -18, false); box(b, I, M0, 12, 0.75, 0.5, k * 11, Y + 0.3, -20);
    for (const z of [-9, 1]) banc(b, undefined, k * 11.8, z, (-k * Math.PI) / 2, 0.12);
    // Une lanterne sous la galerie, face à chaque arche.
    for (const z of [6.3, 1.7, -2.9, -7.5, -12.1]) { box(det, I, 'lampe', 0.3, 0.34, 0.3, k * 15, Y - 0.78, z); box(det, I, 'toileNoire', 0.36, 0.05, 0.36, k * 15, Y - 0.58, z); box(det, I, 'toileNoire', 0.03, 0.22, 0.03, k * 15, Y - 0.47, z); }
  }
  box(b, I, M0, 26.5, 0.75, 0.5, 0, Y + 0.3, -16);
  // Podium rond puis escalier droit, sous la grande arcade.
  for (const [q, h] of [[3.1, 0.17], [2.6, 0.34]]) b.add('marbreRouge', new THREE.CylinderGeometry(q, q, h, 32).translate(0, h / 2 + 0.06, -14.1));
  const N = 26, mz = 0.31, hy = (Y - 0.4) / N;
  for (let i = 0; i < N; i++) { const h = 0.4 + (i + 1) * hy, z = -14.6 - i * mz, d = -22.8 - z; box(b, I, M0, 3.5, h, -d, 0, h / 2, z + d / 2); box(det, I, 'marbreRouge', 3.5, 0.04, mz + 0.03, 0, h, z - mz / 2 + 0.015); }
  for (const k of [-1, 1]) { box(b, I, M0, 0.3, Y, 6.8, k * 1.9, Y / 2, -19.4); garde(k * 1.9, -16.4, k * 1.9, -22.7, Y); }
  // Soubassement de la tour, au niveau des toits.
  box(b, I, M0, 13, Y, 13.5, 0, Y / 2 - 0.02, -29.6); for (const k of [-1, 1]) box(b, I, M0, 3, Y, 13, k * 3.5, Y / 2 - 0.02, -26.2); box(b, I, M0, 4.2, Y, 9.9, 0, Y / 2 - 0.02, -27.7);
  box(b, I, 'tomette', 9.6, 0.06, 9.7, 0, Y, -27.7, false); for (const k of [-1, 1]) { box(b, I, 'tomette', 2.9, 0.06, 2.8, k * 3.45, Y, -21.5, false); garde(k * 4.8, -20.3, k * 4.8, -23.1, Y); garde(k * 4.8, -23.1, k * 6.3, -23.1, Y); garde(k * 6.3, -23.1, k * 6.3, -36.1, Y); } garde(-6.3, -36.1, 6.3, -36.1, Y); box(b, I, 'tomette', 12.8, 0.05, 13.2, 0, Y, -29.65, false);

  // --- Tour de la Vierge ----------------------------------------------------------------
  const T = at(0, Y, -28.6), G: MatKey = 'gres', A = Math.PI / 2, passage = horseshoe(2.3, 0, 1.75, 1.001);
  /** Tronc carré à profil courbe : [demi-largeur, hauteur]. */
  const carre = (p: P2[]) => { const g = new THREE.LatheGeometry(p.map(([w, y]) => new THREE.Vector2(w * Math.SQRT2, y)), 4).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return g; };
  for (let j = 0; j < 4; j++) {
    const f = M(T, 0, 0, 0, j * A), c = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number) => box(b, f, mat, w, h, d, x, y, z, false);
    b.add(G, plate([[-2.95, 0], ...passage, [2.95, 0], [2.95, 4.3], [-2.95, 4.3]] as P2[], [], 2.2, 2.95), f); b.add(G, archBand(horseshoe(3.1, 1.75, 1.75, 1.001), horseshoe(2.3, 1.75, 1.75, 1.001), 2.95, 3.08), f, false);
    for (const k of [-1, 1]) c(G, 0.5, 0.22, 0.24, k * 1.4, 1.72, 3.02);
    // Étage des cloches : deux longues baies jumelles et leur colonnette.
    const baies = [-0.72, 0.72].map((x) => shift(horseshoe(0.98, 5.4, 10.3, 1.001), x));
    b.add(G, plate(rect(-2.45, 4.3, 2.45, 13), baies, 1.75, 2.45), f, false);
    for (const x of [-0.72, 0.72]) b.add(G, archBand(shift(horseshoe(1.36, 10.3, 10.3, 1.001), x), shift(horseshoe(0.98, 10.3, 10.3, 1.001), x), 2.45, 2.6), f, false);
    b.add('pierreBlonde', new THREE.CylinderGeometry(0.13, 0.15, 4.7, 8).translate(0, 7.8, 2.5), f, false); c(G, 0.5, 0.24, 0.3, 0, 10.25, 2.5); c(G, 3.1, 0.24, 0.35, 0, 5.3, 2.52); c(G, 3.1, 0.12, 0.12, 0, 11.5, 2.48);
    // Contreforts d'angle en retraits successifs.
    for (const [w, y0, y1, e] of [[1.25, 0, 4.1, 2.62], [1.1, 4.3, 7.4, 2.42], [0.95, 7.4, 10.4, 2.36], [0.82, 10.4, 12.9, 2.3]]) { b.add(G, new THREE.BoxGeometry(w, y1 - y0, w).translate(e, (y0 + y1) / 2, e), f, y0 === 0); b.add(G, carre([[w / 2 + 0.05, 0], [w / 2 + 0.05, 0.1], [w / 2 - 0.12, 0.42], [0, 0.42]]).translate(e, y1, e), f, false); }
    for (const [y, w, h] of [[4.2, 6.5, 0.3], [4.5, 5.9, 0.2], [12.75, 5.5, 0.22], [13, 6.1, 0.32]]) c(G, w, h, 0.6, 0, y, w / 2 - 0.3);
    for (let i = 0; i < 9; i++) c(G, 0.26, 0.3, 0.3, -2.2 + i * 0.55, 12.5, 2.55);
    // Attique, pinacles d'angle et baie de la lanterne.
    c(G, 4.6, 1.25, 0.4, 0, 13.7, 2.3); c(G, 4.9, 0.18, 0.55, 0, 14.35, 2.3); c('pierreBlonde', 2.6, 0.6, 0.06, 0, 13.72, 2.51);
    b.add(G, new THREE.BoxGeometry(0.95, 3, 0.95).translate(2.22, 14.6, 2.22), f, false); b.add(G, carre([[0.58, 0], [0.58, 0.16], [0.42, 0.4], [0.16, 0.95], [0, 1]]).translate(2.22, 16.05, 2.22), f, false);
    b.add('brun', plate(horseshoe(1.05, 14.45, 15.4, 1.001), [], 1.86, 1.98), f, false); b.add(G, archBand(horseshoe(1.6, 14.4, 15.4, 1.001), horseshoe(1.05, 14.4, 15.4, 1.001), 1.7, 2.12), f, false);
    b.add(G, plate([[2.75, 14.4], [2.7, 15.6], [2.35, 16.8], [1.75, 17.7], [1.15, 18.15], [0.9, 18.15], [0.9, 14.4]], [], -0.2, 0.2), M(f, 0, 0, 0, Math.PI / 4), false);
  }
  box(b, T, G, 5.6, 0.3, 5.6, 0, 4.15, 0); box(b, T, G, 5, 0.3, 5, 0, 13, 0, false);
  b.add('bronze', new THREE.LatheGeometry([[0, 1.5], [0.35, 1.45], [0.5, 0.9], [0.62, 0.35], [0.85, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 16).translate(0, 8.4, 0), T, false); box(b, T, 'bois', 4, 0.25, 0.25, 0, 10, 0, false);
  b.add(G, carre([[1.9, 14.3], [1.86, 15.3], [1.62, 16.4], [1.18, 17.4], [0.86, 18], [1, 18.05], [1, 18.4], [0, 18.4]]), T, false);
  // La statue regarde la ville, à l'est.
  const V = M(T, 0, 18.4, 0, A), vierge = (g: THREE.BufferGeometry) => b.add('blanc', g, V, false);
  vierge(new THREE.CylinderGeometry(0.85, 1, 0.45, 20).translate(0, 0.22, 0)); vierge(boule(0.8, 0.35, 0.75, 0, 0.5, 0));
  vierge(fuseau([[0, 0.4, 0, 0.82, 0.72], [0, 1.4, 0.04, 0.7, 0.6], [0, 2.7, 0, 0.62, 0.48], [0, 3.6, 0, 0.7, 0.44], [0, 4.15, 0, 0.52, 0.36], [0, 4.4, 0.02, 0.17, 0.17], [0, 4.65, 0.04, 0.14, 0.14]], 18, 4));
  vierge(fuseau([[0, 5.28, -0.02, 0.08, 0.08], [0, 5.12, -0.05, 0.3, 0.32], [0, 4.7, -0.1, 0.38, 0.32], [0, 4.2, -0.14, 0.6, 0.36], [0, 3.3, -0.16, 0.82, 0.4], [0, 2.1, -0.2, 0.78, 0.4], [0, 1.1, -0.26, 0.6, 0.32], [0, 0.7, -0.28, 0.4, 0.2]], 16, 3));
  vierge(boule(0.25, 0.33, 0.27, 0, 4.86, 0.1, 0, 14)); for (let i = 0; i < 9; i++) { const a = (i / 9) * TOUR; vierge(new THREE.ConeGeometry(0.06, 0.24, 5).translate(Math.cos(a) * 0.24, 5.3, Math.sin(a) * 0.24 - 0.02)); }
  for (const k of [-1, 1]) { vierge(fuseau([[k * 0.58, 3.95, 0, 0.2, 0.2], [k * 0.86, 3.2, 0.1, 0.19, 0.22], [k * 0.92, 2.65, 0.42, 0.13, 0.15], [k * 0.95, 2.45, 0.74, 0.07, 0.06]], 10, 3)); vierge(fuseau([[k * 0.86, 3.1, 0, 0.12, 0.2], [k * 0.92, 2.2, 0.08, 0.1, 0.24], [k * 0.8, 1.5, 0, 0.04, 0.1]], 8, 2)); }
  for (let i = -2; i <= 2; i++) vierge(fuseau([[i * 0.13, 3.1, 0.42, 0.04, 0.04], [i * 0.2, 1.8, 0.54, 0.07, 0.07], [i * 0.27, 0.5, 0.66 - Math.abs(i) * 0.08, 0.1, 0.09]], 6, 2));

  // --- Basilique : toits plats à parapets, coupole au bord festonné --------------------
  const B = at(28, 0, -7), R = 7.4, NB = 22, sol = 'sable' as MatKey;
  const corps = (w: number, d: number, h: number, x: number, z: number) => { box(b, B, M0, w, h, d, x, h / 2 - 0.3, z); box(b, B, sol, w - 0.6, 0.06, d - 0.6, x, h - 0.28, z, false); for (const k of [-1, 1]) { box(b, B, M0, w, 0.6, 0.4, x, h - 0.1, z + k * (d / 2 - 0.2), false); box(b, B, M0, 0.4, 0.6, d, x + k * (w / 2 - 0.2), h - 0.1, z, false); } };
  box(b, I, M0, 2.96, 4, 16.96, 38.9, -2.1, -6); box(b, I, M0, 12.96, 2, 13.46, 0, -1, -29.6); // assises dans la pente
  corps(19, 21, 5, 0, 0); corps(3, 17, 4, 10.9, 1); corps(9, 4, 5.7, -4.6, -8.6); box(b, B, M0, 0.4, 0.6, 21, -8.2, 4.9, 0, false); box(b, B, M0, 8, 0.6, 0.4, 5.4, 4.9, 8, false);
  b.add(M0, new THREE.CylinderGeometry(R + 0.75, R + 0.85, 0.8, 12).translate(0, 5.05, 0.4), B, false); b.add(M0, new THREE.CylinderGeometry(R + 0.3, R + 0.4, 0.5, 48).translate(0, 5.65, 0.4), B, false);
  const D = M(B, 0, 0, 0.4); b.add('brun', new THREE.CylinderGeometry(R - 0.5, R - 0.5, 3.2, 40, 1, true).translate(0, 7.2, 0), D, false);
  for (let i = 0; i < NB; i++) {
    const w = 2 * R * Math.tan(Math.PI / NB) + 0.03, f = M(D, 0, 0, 0, (i / NB) * TOUR), a = horseshoe(1.12, 6.1, 7.75, 1.001);
    b.add(M0, plate(rect(-w / 2, 5.7, w / 2, 9), [a], R - 0.5, R), f, false); b.add('carreau', plate(a, [], R - 0.42, R - 0.38), f, false); for (const y of [6.7, 7.3]) box(det, f, M0, 1.1, 0.05, 0.05, 0, y, R - 0.34); box(det, f, M0, 0.05, 2.1, 0.05, 0, 7.1, R - 0.34);
  }
  { // Calotte : le bord ondule au-dessus de chaque baie.
    const n = NB * 8, k = 18, pos: number[] = [], idx: number[] = [], rayon = R + 0.62;
    for (let i = 0; i <= k; i++) for (let j = 0; j <= n; j++) { const t = i / k, a = (j / n) * TOUR, p = t * (Math.PI / 2), q = Math.sin(p) * rayon, onde = Math.cos(a * NB) * 0.17 * Math.max(0, (t - 0.72) / 0.28) ** 1.5; pos.push(Math.sin(a) * q, 8.75 + Math.cos(p) * rayon * 0.82 + onde, Math.cos(a) * q); if (i < k && j < n) { const o = i * (n + 1) + j; idx.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } }
    const base = pos.length / 3; for (let j = 0; j <= n; j++) { const a = (j / n) * TOUR, y = 8.75 + Math.cos(a * NB) * 0.17 - 0.16; pos.push(Math.sin(a) * (rayon - 0.03), y, Math.cos(a) * (rayon - 0.03), Math.sin(a) * (R - 0.3), y, Math.cos(a) * (R - 0.3)); if (j < n) { const o = base + j * 2, h = k * (n + 1) + j; idx.push(h, o, h + 1, h + 1, o, o + 2, o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add('pierreBlanche', g, D, false);
  }
  b.add('pierreBlanche', carre([[0.55, 14.6], [0.5, 15.1], [0.3, 15.4], [0, 15.4]]), D, false); box(b, D, 'pierreBlanche', 0.24, 1.7, 0.24, 0, 16.1, 0, false); box(b, D, 'pierreBlanche', 1.1, 0.24, 0.24, 0, 16.4, 0, false);
  porteArc(b, M(B, 0, 0, 10.5), 0, 0, 2.4, 2.4, 0.02, { cadre: M0, h: 4.2 }); for (const x of [-6.2, -4.2, 4.2, 6.2]) { b.add('carreau', plate(shift(horseshoe(1, 1.5, 2.9, 1.001), x), [], 10.5, 10.54), B, false); b.add(M0, archBand(shift(horseshoe(1.5, 1.5, 2.9, 1.001), x), shift(horseshoe(1, 1.5, 2.9, 1.001), x), 10.5, 10.68), B, false); }

  // --- Sentier de pierres bleutées, agaves et broussailles -----------------------------
  const NS = 24, trace = new THREE.CatmullRomCurve3([[12, 28], [23, 44], [17, 58]].map(([x, z]) => v3(x, 0, z))), pts = trace.getSpacedPoints(NS), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const bord = (i: number, l: number): [number, number] => { const d = trace.getTangentAt(i / NS), p = pts[i]; return [p.x - d.z * l, p.z + d.x * l]; };
  for (let i = 0; i <= NS; i++) for (let j = 0; j <= 4; j++) { const [x, z] = bord(i, (j / 4 - 0.5) * 3.6); pos.push(x, s.sol(x, z) + 0.13, z); uv.push(x / 7, z / 7); if (i < NS && j < 4) { const a = i * 5 + j; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.getAttribute('normal').getY(12) < 0) { g.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]])); g.computeVertexNormals(); } const m = new THREE.Mesh(g, mats.opus); m.receiveShadow = true; s.extra.add(m); }
  // Au bout, une petite place de pierre et son banc, face au sanctuaire et à la baie.
  s.pave('opus', [13, 56, 21, 64], 0.14); banc(b, undefined, 17, 62.6, Math.PI, s.sol(17, 62.6) + 0.1);
  /** Une plante tombée sur le sentier passe sur son bord, du côté où elle penchait. */
  const aCote = (x: number, z: number): [number, number] => {
    let i = 0; pts.forEach((p, k) => { if (Math.hypot(p.x - x, p.z - z) < Math.hypot(pts[i].x - x, pts[i].z - z)) i = k; }); const d = trace.getTangentAt(i / NS), l = (z - pts[i].z) * d.x - (x - pts[i].x) * d.z;
    return Math.hypot(pts[i].x - x, pts[i].z - z) < 2.8 && Math.abs(l) < 2.6 ? bord(i, l < 0 ? -3 : 3) : [x, z];
  };
  const agaves: { x: number; z: number; a: number; t: number; dur: boolean }[] = [];
  const agave = (x: number, z: number, t: number, dur = false) => {
    const p: number[] = []; for (let i = 0; i < 20; i++) {
      const a = i * 2.4, e = 0.35 + (i / 20) * 0.95, l = t * (1.25 - (i / 20) * 0.35), w = t * 0.13, c = Math.cos(a), d = Math.sin(a), q = (u: number, k: number, creux: number) => { const h = u * l * Math.sin(e) - u * u * l * 0.16, o = u * l * Math.cos(e); p.push(c * o - d * k, h + creux, d * o + c * k); };
      for (const [u0, w0, u1, w1] of [[0.05, 0.7, 0.45, 1], [0.45, 1, 0.8, 0.55], [0.8, 0.55, 1, 0]]) for (const k of [-1, 1]) { q(u0, 0, -0.04 * t); q(u1, 0, -0.04 * t * (w1 ? 1 : 0)); q(u1, k * w * w1, 0); q(u0, 0, -0.04 * t); q(u1, k * w * w1, 0); q(u0, k * w * w0, 0); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const a = r() * 6, m = at(x, s.sol(x, z) + 0.05, z, a); agaves.push({ x, z, a, t, dur }); det.add('agave', g, m, false);
  };
  const buisson = (x: number, z: number, t: number) => { for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(); det.add('broussaille', rocher(t * (0.5 + r() * 0.4), t * (0.45 + r() * 0.4), t * (0.5 + r() * 0.4), Math.floor(r() * 900), 1), at(x + Math.cos(a) * t * 0.5, s.sol(x, z) + t * 0.2, z + Math.sin(a) * t * 0.5), false); } };
  for (let i = 3; i < 20; i += 2) for (const k of [-1, 1]) { const [x, z] = bord(i, k * (2.9 + r() * 1.6)); if (z < 31 && x < 28) continue; if (r() < 0.55) agave(x, z, 0.9 + r() * 0.7); else buisson(x, z, 0.8 + r() * 0.7); if (r() < 0.4) b.add('roche', rocher(0.5, 0.35, 0.45, i + 600, 1), at(x + k, s.sol(x + k, z + 1) + 0.05, z + 1, i), false); }
  for (const x of [-31, -26, -21.5, -17, -12.5, -8, 15, 19.5, 24]) { agave(...aCote(x + r() * 2, 32 + r() * 2.5), 1 + r() * 0.8); buisson(...aCote(x + 2 + r(), 32.5 + r() * 2), 1 + r() * 0.5); }
  for (const [x, z, t] of [[-15, 11.5, 1.5], [-17.6, 12, 1.2], [15, 11.6, 1.6], [17.5, 11.4, 1.1], [30, 13.5, 1.3], [-20, -4, 1.1]]) agave(x, z, t, true);
  const plantes = agaves.map((p) => ({ ...p, y: s.sol(p.x, p.z) }));
  const objets = det.build().group; objets.traverse((o) => { o.castShadow = false; }); s.extra.add(objets);
  const vol = mouettes(24, 8, [-30, -55, 40, 5], 71); s.extra.add(vol.objet);
  return { anime: vol.anime, ...s.finish({
    zones: [[-35, -37, 42, 31], [11, 54, 23, 66]],
    arbres: [[-29, 21, 'pin', 1], [-24, 25, 'pin', 0.85], [-30, 13, 'pin', 1.05], [-24.5, 15, 'pin', 0.9], [-29, 3, 'pin', 0.95], [-24, -3, 'pin', 0.8], [36, 22, 'pin', 1.05], [25.5, 27, 'palmier', 1.1], [38.5, 9.5, 'palmier', 0.9]],
    focus: [0, 19, -28.6],
    plan: [[[-17, -20], [17, -20], [17, 9], [-17, 9]], [[18.5, -17.5], [37.5, -17.5], [37.5, 3.5], [18.5, 3.5]]],
  }), decor: { tiges: true, fines: [{ cle: 'agave', geo: (n) => mergeGeometries(plantes.map(({ x, y, z, a, t, dur }, i) => agaveFin(t, n, i + 1, !dur).applyMatrix4(at(x, y + (dur ? 0.1 : -0.02), z, a)))), pied: () => mergeGeometries([false, true].map((d) => penombre(plantes.filter((p) => p.dur === d).map(({ x, z, t }) => ({ x, z, r: t * 1.2 })), (x, z) => s.sol(x, z) + (d ? 0.1 : 0.05)))), sol: () => mergeGeometries(plantes.filter((p) => p.dur).map(({ x, y, z, t }, i) => parterre(0.5 * t, x, y + 0.02, z, i))) }], soir: { sobre: true, sol: 0.09, feuilles: [[-32, 10, 38, 29]] } }, proches: [{ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 }] };
};
