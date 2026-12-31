import { massifs } from './massifs';
import * as THREE from 'three';
import { rng } from '../../core/math';
import { archBand, at, banc, Builder, hip, horseshoe, plate, rect, shift, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { fresque, MOSAIQUE, PORTAIL, ROSE, TYMPAN } from './sacre-coeur-mosaiques';

/** Hauteur du parvis, naissance du grand arc, naissance des portes latérales. */
const Y = 2.7, S = 8.6, B: MatKey = 'briqueJaune';
const TOUR = Math.PI * 2;
/** Demi-cercle parcouru de gauche à droite. */
const demi = (r: number, y: number, n = 40, a = Math.PI, c = 0): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((c - a) * i) / n; return [Math.cos(t) * r, y + Math.sin(t) * r]; });
const cercle = (r: number, x: number, y: number, n = 32): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i * TOUR) / n) * r, y + Math.sin((i * TOUR) / n) * r]);

export const sacreCoeur: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, det = new Builder(mats), F = at(0, Y, 0);
  type M4 = THREE.Matrix4;
  const M = (m: M4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap));
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);
  // Les petites pièces (det) ne se dessinent que pendant la visite du lieu.
  const box = (o: Builder, m: M4, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => o.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  s.pave('paveRose', [-32, -4, 32, 60], 0.08);

  // --- Grand escalier : il déborde sur les côtés, comme vu du ciel -------------------
  box(b, F, 'granit', 36.6, Y, 8.6, 0, -Y / 2, -1.3, true);
  for (let i = 0; i < 17; i++) { const h = Y - (i + 1) * 0.15, z1 = 3 + (i + 1) * 0.36, l = 36.6 + (i + 1) * 0.68; b.box('betonSombre', l, h, z1, 0, h / 2, z1 / 2); b.box('granit', l + 0.06, 0.045, z1 + 0.03, 0, h - 0.02, z1 / 2 + 0.015, false); }

  // --- Façade : trois ressauts de brique autour du porche ----------------------------
  /** Contour d'un mur percé du grand arc, et des deux portes latérales si demandé. */
  const mur = (jambe: number, r: number, cote: boolean, haut: number): P2[] => {
    const porte = (x: number) => shift(horseshoe(2.6, 0, 4.9, 1.001), x), e = Math.acos((14.4 - S) / haut);
    return [[-11.8, 0], ...(cote ? porte(-9.3) : []), [-jambe, 0], [-jambe, S - 0.05], ...demi(r, S), [jambe, S - 0.05], [jambe, 0], ...(cote ? porte(9.3) : []), [11.8, 0], [11.8, 14.4], ...demi(haut, S, 40, Math.PI / 2 - e, Math.PI / 2 + e), [-11.8, 14.4]];
  };
  b.add(B, plate(mur(7.1, 5.9, true, 11.6), [], -1.1, 0), F);
  b.add(B, plate(mur(6.1, 5.1, true, 11.4), [], -3, -1.1), F);
  b.add(B, plate(mur(5.1, 5.1, false, 11.2), [], -5.6, -3), F);
  // Voussures, filets rouges et couronnement de pierre.
  const arc = (r1: number, r0: number, z0: number, z1: number, mat: MatKey) => b.add(mat, archBand(demi(r1, S), demi(r0, S), z0, z1), F, false);
  arc(7.5, 5.9, 0, 0.1, B); arc(7.62, 7.5, 0, 0.12, 'brique'); arc(11.08, 10.96, 0, 0.12, 'brique'); arc(5.1, 4.95, -1.5, -1.05, B);
  { const e = Math.acos(5.8 / 11.6), a = demi(11.98, S, 40, Math.PI / 2 + e, Math.PI / 2 - e), c = demi(11.55, S, 40, Math.PI / 2 + e, Math.PI / 2 - e); b.add('granit', archBand(a, c, -1.4, 0.3), F, false); b.add('zinc', archBand(demi(11.62, S, 40, Math.PI / 2 + e, Math.PI / 2 - e), demi(11.1, S, 40, Math.PI / 2 + e, Math.PI / 2 - e), -5.7, -1.4), F, false); for (const k of [-1, 1]) box(b, F, 'granit', 2, 0.32, 1.7, k * 10.95, 14.52, -0.55); }
  // Corniche à corbeaux, à la naissance de l'arc.
  for (const k of [-1, 1]) {
    box(b, F, 'pierreBlonde', 4.7, 0.24, 0.75, k * 9.5, S - 0.02, 0.35); box(b, F, 'pierreBlonde', 4.7, 0.14, 0.3, k * 9.5, S - 0.62, 0.13);
    for (let i = 0; i < 11; i++) box(det, F, 'pierreBlonde', 0.2, 0.36, 0.5, k * (7.42 + i * 0.42), S - 0.32, 0.25);
    b.add(B, archBand(shift(horseshoe(3.4, 4.9, 4.9, 1.001), k * 9.3), shift(horseshoe(2.6, 4.9, 4.9, 1.001), k * 9.3), 0, 0.08), F, false);
  }
  /** Colonne de marbre à chapiteau sculpté et tailloir. */
  const colonne = (o: Builder, m: M4, x: number, z: number, h: number, r: number) => {
    o.add('marbre', cyl(r * 0.94, r, h * 0.78, x, h * 0.03, z, 16), m, o === b); o.add('marbre', cyl(r * 1.12, r * 1.4, h * 0.05, x, 0, z, 16), m, false); o.add('marbre', new THREE.TorusGeometry(r * 1.02, r * 0.14, 6, 16).rotateX(Math.PI / 2).translate(x, h * 0.8, z), m, false);
    o.add('pierreBlonde', cyl(r * 1.5, r * 0.95, h * 0.1, x, h * 0.8, z, 8), m, false); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (TOUR / 8); det.add('marbre', new THREE.SphereGeometry(r * 0.3, 6, 5).scale(1, 1.7, 1).translate(x + Math.cos(a) * r * 1.15, h * 0.86, z + Math.sin(a) * r * 1.15), m, false); }
    box(o, m, 'pierreBlonde', r * 3, h * 0.05, r * 3, x, h * 0.925, z); box(o, m, 'pierreBlonde', r * 3.4, h * 0.05, r * 3.4, x, h * 0.975, z);
  };
  for (const k of [-1, 1]) { colonne(b, F, k * 6.5, -0.05, S, 0.42); colonne(b, F, k * 5.6, -1.6, S, 0.36); box(b, F, 'pierreBlonde', 1.3, 0.3, 1.5, k * 6.55, S - 0.1, -0.35); }

  // --- Fond du porche : trois portes bleues, inscription, tympan et rosace -----------
  const portes = [-3.2, 0, 3.2], Z = -5;
  b.add(B, plate([[-5.2, 0], ...portes.flatMap((x) => shift(horseshoe(2.2, 0, 3.6, 1.001), x)), [5.2, 0], [5.2, 14], [-5.2, 14]], [], Z - 0.6, Z), F);
  for (const x of portes) {
    b.add(B, archBand(shift(horseshoe(2.96, 3.6, 3.6, 1.001), x), shift(horseshoe(2.2, 3.6, 3.6, 1.001), x), Z, Z + 0.14), F, false);
    b.add('bleuPorte', plate(shift(horseshoe(2.2, 0, 3.6, 1.001), x), [], Z - 0.6, Z - 0.5), F); box(det, F, 'granit', 2.2, 0.14, 0.12, x, 3.5, Z - 0.45); b.add('fer', plate(shift(horseshoe(2, 3.6, 3.6, 1.001), x), [], Z - 0.5, Z - 0.47), F, false); box(det, F, 'fer', 0.05, 3.4, 0.05, x, 1.7, Z - 0.48);
    for (const k of [-0.53, 0.53]) for (const [y, h] of [[0.55, 0.75], [1.5, 0.75], [2.65, 1.15]]) det.add('bleuPorte', plate(rect(x + k - 0.4, y - h / 2, x + k + 0.4, y + h / 2), [rect(x + k - 0.31, y - h / 2 + 0.09, x + k + 0.31, y + h / 2 - 0.09)], Z - 0.5, Z - 0.45), F, false).add('bleuPorte', plate([[x + k - 0.18, y], [x + k, y - 0.22], [x + k + 0.18, y], [x + k, y + 0.22]], [], Z - 0.5, Z - 0.46), F, false);
  }
  for (const x of [-4.75, -1.6, 1.6, 4.75]) colonne(b, F, x, Z + 0.32, 3.65, 0.17);
  for (const [y, h] of [[5.72, 0.14], [6.62, 0.14], [7.42, 0.2]]) box(b, F, B, 10.2, h, 0.24, 0, y, Z + 0.1);
  // Portes latérales, plus petites, au fond de leur passage.
  for (const k of [-1, 1]) {
    const L = M(F, k * 9.3, 0, -3); b.add(B, plate(rect(-1.5, 0, 1.5, 6.4), [], -0.1, 0.02), L); b.add('bleuPorte', plate(horseshoe(1.5, 0, 2.9, 1.001), [], 0.02, 0.08), L, false); b.add(B, archBand(horseshoe(2.1, 0, 2.9, 1.001), horseshoe(1.5, 0, 2.9, 1.001), 0.02, 0.3), L, false);
    box(det, L, 'fer', 0.04, 3.5, 0.04, 0, 1.75, 0.09); for (const c of [-1.08, 1.08]) colonne(det, L, c, 0.35, 3, 0.13);
  }
  // Lanternes pendues dans le porche et sous les passages latéraux.
  for (const [x, y, z] of [[-3.2, 6.4, -2.6], [3.2, 6.4, -2.6], [-9.3, 4.3, -1.6], [9.3, 4.3, -1.6]]) { det.add('lampe', cyl(0.2, 0.13, 0.46, x, y, z, 6), F, false); det.add('toileNoire', cyl(0.04, 0.25, 0.18, x, y + 0.46, z, 6), F, false); box(det, F, 'toileNoire', 0.025, Math.abs(x) > 5 ? 0.6 : 6, 0.025, x, y + (Math.abs(x) > 5 ? 0.9 : 3.6), z); }
  // Voûte du porche, peinte d'un treillis rouge.
  for (let i = 0; i < 14; i++) for (const k of [-1, 1]) {
    const pts = Array.from({ length: 7 }, (_, j) => { const a = ((i + (k > 0 ? j / 3 : 2 - j / 3)) / 16) * Math.PI; return new THREE.Vector3(Math.cos(a) * 5.06, S + Math.sin(a) * 5.06, -4.95 + (j / 6) * 1.9); });
    det.add('brique', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.055, 4), F, false);
  }
  { const g = new THREE.CylinderGeometry(5.09, 5.09, 1.95, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), ix = g.index!.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.deleteAttribute('normal'); b.add('pierreBlanche', g.translate(0, S, -4), F, false); }

  // Décors peints : une seule planche pour l'arc, le tympan, la rosace et le portail.
  const planche = new THREE.MeshStandardMaterial({ map: fresque(), roughness: 0.55 });
  const peint = (pts: P2[], trous: P2[][], [x0, y0, x1, y1]: number[], [u0, v0, u1, v1]: readonly number[], z: number) => {
    const forme = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); forme.holes.push(...trous.map((t) => new THREE.Path(t.map((p) => new THREE.Vector2(...p)))));
    const g = new THREE.ShapeGeometry(forme), p = g.getAttribute('position'), uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, u0 + ((p.getX(i) - x0) / (x1 - x0)) * (u1 - u0), v0 + ((p.getY(i) - y0) / (y1 - y0)) * (v1 - v0));
    const m = new THREE.Mesh(g, planche); m.applyMatrix4(M(F, 0, 0, z)); m.receiveShadow = true; s.extra.add(m);
  };
  peint([...demi(10.96, S, 72), ...demi(7.62, S, 72).reverse()], [], [-11, S, 11, S + 11], MOSAIQUE, 0.05);
  peint(demi(4.8, 7.6, 48), [], [-4.8, 7.6, 4.8, 12.4], TYMPAN, Z + 0.03);
  peint(cercle(1.85, 0, 9.85, 40), [], [-1.85, 8, 1.85, 11.7], ROSE, Z + 0.06);
  b.add(B, plate(cercle(2.5, 0, 9.85, 44), [cercle(1.82, 0, 9.85, 44)], Z, Z + 0.32), F, false);
  peint([[-5.1, 3.7], ...portes.flatMap((x) => demi(1.5, 3.6, 16).map(([a, c]): P2 => [a + x, Math.max(3.7, c)])), [5.1, 3.7], [5.1, 6.55], [-5.1, 6.55]], [], [-5.1, 3.6, 5.1, 6.6], PORTAIL, Z + 0.05);

  // --- Clochers carrés ---------------------------------------------------------------
  const W = 6.2, H = 25;
  for (const k of [-1, 1]) {
    const T = M(F, k * 14.9, 0, -2.1);
    b.add(B, new THREE.BoxGeometry(W, 17.2 + Y, W).translate(0, (17.2 - Y) / 2, 0), T);
    b.add('fer', new THREE.BoxGeometry(4.2, 7.4, 4.2).translate(0, 20.8, 0), T, false);
    box(b, T, 'pierreBlonde', W + 0.3, 0.5, W + 0.3, 0, 0.25, 0);
    for (let j = 0; j < 4; j++) {
      const f = M(M(T, 0, 0, 0, (j * Math.PI) / 2), 0, 0, W / 2), interieur = j === (k > 0 ? 3 : 1);
      if (j !== 2 && !interieur) {
        // Panneau d'enduit clair rayé de doubles filets de brique.
        const fentes = [5.2, 10.1].map((y) => horseshoe(0.5, y, y + 2.3, 1.001));
        b.add('pierreBlanche', plate(rect(-1.65, 0.9, 1.65, 16.7), fentes, 0, 0.05), f, false);
        for (let i = 0; i <= 13; i++) { const y = 0.9 + (i * 14.6) / 13, coupe = fentes.some((h) => y > h[0][1] - 0.2 && y < h[0][1] + 2.65); for (const d of [0, 0.17]) for (const c of coupe ? [-1, 1] : [0]) box(b, f, 'brique', coupe ? 1.3 : 3.3, 0.075, 0.05, c, y + d, 0.06); }
        for (const y of [5.2, 10.1]) { b.add('toileNoire', plate(horseshoe(0.5, y, y + 2.3, 1.001), [], 0, 0.02), f, false); b.add('brique', archBand(horseshoe(0.98, y + 2.3, y + 2.3, 1.001), horseshoe(0.5, y + 2.3, y + 2.3, 1.001), 0.04, 0.12), f, false); box(b, f, 'pierreBlonde', 0.8, 0.14, 0.24, 0, y - 0.07, 0.1); }
        // Cartouche au croisillon, sous le beffroi.
        b.add('brique', plate(rect(-1.65, 15.75, 1.65, 16.7), [rect(-1.52, 15.88, 1.52, 16.57)], 0.05, 0.1), f, false); for (const a of [-1, 1]) b.add('brique', new THREE.BoxGeometry(0.95, 0.07, 0.05).rotateZ(a * 0.62).translate(0, 16.22, 0.07), f, false);
      }
      // Beffroi : grande baie à abat-sons, trois petites baies au-dessus.
      const baie = horseshoe(2.3, 17.7, 20.6, 1.001), petites = [-0.92, 0, 0.92].map((x) => shift(horseshoe(0.6, 22.6, 23.3, 1.001), x));
      b.add(B, plate(rect(-W / 2, 17.2, W / 2, H), [baie, ...petites], -0.75, 0), f, false);
      b.add('pierreBlanche', plate(rect(-1.65, 20.7, 1.65, 22.2), [], 0, 0.04), f, false); b.add(B, archBand(horseshoe(3.1, 20.6, 20.6, 1.001), horseshoe(2.3, 20.6, 20.6, 1.001), 0, 0.12), f, false);
      b.add('brique', archBand(horseshoe(3.24, 20.6, 20.6, 1.001), horseshoe(3.1, 20.6, 20.6, 1.001), 0, 0.1), f, false); for (const c of [-1.42, 1.42]) box(b, f, 'pierreBlonde', 0.6, 0.2, 0.3, c, 20.5, 0.08); box(b, f, 'pierreBlonde', 3.3, 0.2, 0.3, 0, 17.55, 0.1);
      for (let q = 0; q < 9; q++) b.add('beton', new THREE.BoxGeometry(2.26, 0.06, 0.55).rotateX(0.65).translate(0, 17.95 + q * 0.38, -0.32), f, false);
      for (const x of [-0.92, 0, 0.92]) { b.add(B, archBand(shift(horseshoe(0.9, 23.3, 23.3, 1.001), x), shift(horseshoe(0.6, 23.3, 23.3, 1.001), x), 0, 0.09), f, false); for (const y of [22.8, 23.1]) b.add('beton', new THREE.BoxGeometry(0.6, 0.05, 0.3).rotateX(0.65).translate(x, y, -0.25), f, false); }
      box(b, f, 'brique', 3, 0.08, 0.1, 0, 24.05, 0.04);
      // Corniche à modillons.
      for (let q = 0; q < 12; q++) box(b, f, B, 0.26, 0.45, 0.32, -W / 2 + 0.26 + q * 0.516, H - 0.22, 0.16); box(b, f, B, W + 0.7, 0.16, 0.4, 0, H + 0.06, 0.16); box(b, f, 'granit', W + 1.1, 0.2, 0.6, 0, H + 0.24, 0.26);
    }
    hip(b, T, -3.35, 3.35, -3.35, 3.35, H + 0.5, 3.7, 'tuile', 0.25);
    box(b, T, 'pierreBlonde', 0.7, 0.3, 0.7, 0, H + 4.2, 0); box(b, T, 'pierreBlonde', 0.28, 1.2, 0.28, 0, H + 4.9, 0); box(b, T, 'pierreBlonde', 0.95, 0.28, 0.28, 0, H + 5.05, 0);
  }

  // --- Vaisseau : murs clairs, voûtes de béton et coupole ----------------------------
  const X = 15, N = 'pierreBlanche' as MatKey, V: MatKey = 'zinc';
  box(b, F, N, X * 2, 11 + Y, 40.5, 0, (11 - Y) / 2, -26.25, true);
  const voute = (r: number, l: number, h: number) => new THREE.CylinderGeometry(r, r, l, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, h / r, 1);
  b.add(V, voute(6.6, 36, 6), M(F, 0, 10.9, -23.6), false);
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
    const f = M(F, k * X, 0, -11 - i * 10.1, (k * Math.PI) / 2), lun = demi(4.95, 0, 24).map(([x, y]): P2 => [x, 10.9 + y * 0.72]);
    b.add(V, voute(5.05, 9.4, 3.75), M(f, 0, 10.9, -4.75), false); b.add(N, plate(lun, [], -0.1, 0.12), f, false); b.add('sable', archBand(demi(5.05, 0, 24).map(([x, y]): P2 => [x, 10.9 + y * 0.74]), lun, -0.1, 0.35), f, false);
    b.add('cobalt', plate(cercle(0.95, 0, 12, 24), [], 0.12, 0.15), f, false); b.add(B, plate(cercle(1.35, 0, 12, 24), [cercle(0.95, 0, 12, 24)], 0.12, 0.3), f, false);
    for (const [x, h] of [[-1.5, 2.3], [0, 3.2], [1.5, 2.3]]) { b.add('cobalt', plate(shift(horseshoe(0.95, 4.6, 4.6 + h, 1.001), x), [], 0, 0.05), f, false); b.add(B, archBand(shift(horseshoe(1.35, 4.6, 4.6 + h, 1.001), x), shift(horseshoe(0.95, 4.6, 4.6 + h, 1.001), x), 0, 0.16), f, false); }
    for (const y of [1.6, 3.4, 9.7]) box(b, f, 'sable', 10.1, 0.12, 0.12, 0, y, 0.03); box(b, f, B, 0.7, 11, 0.4, -5.05, 5.5, 0.1);
  }
  for (const k of [-1, 1]) for (let i = 0; i < 8; i++) { const z = -9 - i * 4.4; b.box('buis', 2, 1.3, 4.2, k * 18.4, s.sol(k * 18.4, z) + 0.6, z); }
  const D = M(F, 0, 0, -44.5); // croisée et coupole
  box(b, D, N, 14, 17.4, 12, 0, 8.7, 0.5); box(b, D, 'sable', 14.4, 0.3, 12.4, 0, 17.4, 0.5); b.add(N, cyl(5.6, 5.6, 3.6, 0, 17.4, 0, 32), D, false); b.add('sable', cyl(6, 6, 0.3, 0, 21, 0, 32), D, false); b.add('granit', new THREE.SphereGeometry(5.7, 32, 12, 0, TOUR, 0, Math.PI / 2).translate(0, 21.3, 0), D, false);
  for (let i = 0; i < 16; i++) { const f = M(D, 0, 0, 0, (i * TOUR) / 16).multiply(at(0, 0, 5.58)); b.add('cobalt', plate(horseshoe(0.95, 18.2, 19.7, 1.001), [], 0, 0.06), f, false); b.add('sable', archBand(horseshoe(1.4, 18.2, 19.7, 1.001), horseshoe(0.95, 18.2, 19.7, 1.001), 0, 0.16), f, false); }
  b.add(N, cyl(0.7, 0.8, 1.2, 0, 26.9, 0, 10), D, false); b.add('granit', new THREE.SphereGeometry(0.85, 12, 6, 0, TOUR, 0, Math.PI / 2).translate(0, 28.1, 0), D, false);
  b.add(N, new THREE.CylinderGeometry(7.5, 7.5, 12 + Y, 28, 1, false, Math.PI / 2, Math.PI).translate(0, (12 - Y) / 2, -47), F); b.add(V, new THREE.SphereGeometry(7.7, 28, 8, 0, TOUR, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, 12, -47), F, false);

  // --- Grille du parvis, ouverte au milieu ------------------------------------------
  const grille = (x0: number, x1: number, z: number, m = F) => {
    const w = x1 - x0, n = Math.round(w / 0.26); for (const y of [0.22, 1.42]) box(det, m, 'toileNoire', w, 0.06, 0.05, (x0 + x1) / 2, y, z);
    for (let i = 0; i <= n; i++) { const x = x0 + (w * i) / n, gros = i % 9 === 0 || i === n; box(det, m, 'toileNoire', gros ? 0.09 : 0.035, gros ? 1.85 : 1.6, gros ? 0.09 : 0.035, x, gros ? 0.92 : 0.8, z); if (!gros) det.add('toileNoire', new THREE.ConeGeometry(0.045, 0.16, 4).translate(x, 1.68, z), m, false); }
    b.solide(new THREE.BoxGeometry(w, 1.8, 0.12).translate((x0 + x1) / 2, 0.9, z), m);
  };
  for (const k of [-1, 1]) { grille(k > 0 ? 3 : -11.9, k > 0 ? 11.9 : -3, 2.3); grille(0, 1.7, 0, M(F, k * 3, 0, 2.3, k > 0 ? 0.5 + Math.PI / 2 : Math.PI / 2 - 0.5).multiply(at(0, 0, 0))); grille(-2.3, -1, 0, M(F, k * 11.9, 0, 0, Math.PI / 2)); }

  // --- Esplanade : pelouses, palmiers et lanternes ------------------------------------
  const lanterne = (x: number, z: number, y = s.sol(x, z)) => {
    const m = at(x, y, z), p = (mat: MatKey, g: THREE.BufferGeometry, solide = false) => (solide ? b : det).add(mat, g, m, solide);
    p('toileNoire', cyl(0.2, 0.3, 0.8, 0, 0, 0, 8), true); p('toileNoire', cyl(0.06, 0.1, 3.2, 0, 0.8, 0, 8)); p('toileNoire', new THREE.TorusGeometry(0.1, 0.04, 6, 10).rotateX(Math.PI / 2).translate(0, 1.7, 0));
    for (const a of [-1, 1]) { p('toileNoire', new THREE.TorusGeometry(0.34, 0.03, 5, 14, Math.PI).translate(a * 0.34, 3.6, 0)); p('lampe', cyl(0.24, 0.14, 0.46, a * 0.68, 3.06, 0, 6)); p('toileNoire', cyl(0.07, 0.29, 0.2, a * 0.68, 3.52, 0, 6)); p('toileNoire', cyl(0.13, 0.08, 0.12, a * 0.68, 3.72, 0, 6)); }
    p('toileNoire', new THREE.SphereGeometry(0.11, 8, 6).translate(0, 4.08, 0));
  };
  const r = rng(47), arbres: [number, number, 'palmier' | 'oranger' | 'buisson', number][] = [];
  for (const k of [-1, 1]) {
    s.parterre([k * 17.5 - 9.5, 23, k * 17.5 + 9.5, 37]); s.parterre([k * 17.5 - 9.5, 42, k * 17.5 + 9.5, 56]);
    for (const z of [25.5, 44.5]) arbres.push([k * 11, z, 'palmier', 1.2]); arbres.push([k * 24.5, 34, 'palmier', 1.1]);
    for (const z of [2, 7.5, 13]) arbres.push([k * (28.5 + r()), z, 'oranger', 1.25 + r() * 0.2]); for (const [x, z] of [[9.6, 34.8], [12.4, 35.4], [24.8, 25], [25.2, 27.8], [9.8, 53.6], [12.6, 54.2], [24.6, 43.8], [17.5, 30]]) arbres.push([k * x, z, 'buisson', 0.55 + r() * 0.3]); for (const z of [29, 49, 53]) arbres.push([k * (22 + r() * 3), z, 'oranger', 0.9]);
    for (const z of [26, 47, 52]) banc(b, undefined, k * 6.9, z, (-k * Math.PI) / 2, 0.08);
    for (const [x, z] of [[24.6, 11.5], [7.2, 21.5], [7.2, 39.5]]) lanterne(k * x, z);
  }
  // Massifs : une haie basse le long des bordures, piquée de géraniums et de lauriers roses.
  const fleurs: [number, number, number][] = [];
  for (const k of [-1, 1]) for (const z0 of [23, 42]) {
    const x0 = k * 17.5 - 9.5;
    for (let i = 0; i < 19; i++) for (const c of [0, 1]) { const x = x0 + 0.95 + i * 0.95, z = z0 + (c ? 12.9 : 1.1); if (arbres.some((a) => a[2] !== 'buisson' && Math.hypot(a[0] - x, a[1] - z) < 1.3)) continue; arbres.push([x, z, 'buisson', 0.36 + r() * 0.12]); fleurs.push([x, z, 1]); }
    // Au milieu de chaque pelouse, une corbeille ronde.
    for (let i = 0; i < 7; i++) { const a = i * 1.05, d = i ? 1.25 : 0; arbres.push([k * 17.5 + Math.cos(a) * d, z0 + 9.6 + Math.sin(a) * d, 'buisson', i ? 0.34 : 0.55]); fleurs.push([k * 17.5 + Math.cos(a) * d, z0 + 9.6 + Math.sin(a) * d, i ? 1.1 : 1.7]); }
  }
  const objets = det.build().group; objets.traverse((o) => { o.castShadow = false; }); objets.add(massifs(fleurs, (x, z) => s.sol(x, z))); s.extra.add(objets);
  return { ...s.finish({
    zones: [[-32, -56, 32, 60]], arbres, focus: [0, 14, 0], portes: [{ x: 0, y: Y, z: -2.6, cap: 0 }],
    plan: [[[-18, -46], [18, -46], [18, 1], [-18, 1]], [[-19, 1], [19, 1], [24, 9.2], [-24, 9.2]]],
  }), decor: { soir: { sobre: true, perron: Y, sol: 0.09, feuilles: [[-31, 10, 31, 58]], faces: [{ cap: 0, x: 0, z: 0, y: 15, l: 38, h: 31, saillie: 1.9 }] } }, proches: [{ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 }] };
};
