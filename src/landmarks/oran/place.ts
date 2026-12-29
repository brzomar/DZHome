import * as THREE from 'three';
import { arcade, archBand, at, banc, horseshoe, plate, rect, shift, type Builder, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { peinture } from './outils';

/** Lion de bronze assis, tourné vers +z. */
function lion(b: Builder, m: THREE.Matrix4) {
  const p = (g: THREE.BufferGeometry) => b.add('lion', g, m, false), o = (rx: number, ry: number, rz: number, x: number, y: number, z: number, rot = 0) => p(new THREE.SphereGeometry(1, 18, 14).scale(rx, ry, rz).rotateX(rot).translate(x, y, z));
  o(0.52, 1.05, 0.6, 0, 1.25, -0.15, 0.35); o(0.5, 0.78, 0.5, 0, 1.75, 0.3, 0.1);
  for (const k of [-1, 1]) { o(0.34, 0.6, 0.72, k * 0.42, 0.55, -0.55); o(0.17, 0.13, 0.45, k * 0.5, 0.13, 0.15); p(new THREE.CylinderGeometry(0.17, 0.14, 1.5, 10).translate(k * 0.28, 0.75, 0.62)); o(0.19, 0.13, 0.3, k * 0.28, 0.13, 0.78); o(0.12, 0.14, 0.07, k * 0.3, 2.95, 0.42); }
  // Crinière en mèches, puis tête et museau.
  o(0.56, 0.66, 0.5, 0, 2.38, 0.16); o(0.6, 0.7, 0.42, 0, 1.95, 0.32);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 15; i++) { // mèches couchées vers l'arrière et vers le bas
    const a = ((i + (j % 2) / 2) / 15) * Math.PI * 2, r = 0.4 + j * 0.07, e = new THREE.Vector3(Math.cos(a), Math.sin(a) - 0.9, -1.2 - j * 0.3).normalize();
    p(new THREE.ConeGeometry(0.16, 0.44, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), e)).translate(Math.cos(a) * r, 2.42 + Math.sin(a) * r * 1.1, 0.46 - j * 0.19));
  }
  o(0.38, 0.42, 0.42, 0, 2.52, 0.58); o(0.22, 0.2, 0.28, 0, 2.38, 0.95); o(0.1, 0.07, 0.07, 0, 2.5, 1.2); for (let i = 0; i < 12; i++) p(new THREE.ConeGeometry(0.13, 0.6, 5).rotateX(Math.PI + 0.25).translate((i % 4 - 1.5) * 0.24, 2 - Math.floor(i / 4) * 0.24, 0.78 - Math.floor(i / 4) * 0.05)); for (const k of [-1, 1]) o(0.05, 0.05, 0.04, k * 0.15, 2.62, 0.95);
  p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.3, 0.2, -1.1], [0.85, 0.12, -0.9], [1, 0.12, -0.2], [0.85, 0.16, 0.4]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 18, 0.08, 7)); o(0.14, 0.12, 0.24, 0.83, 0.17, 0.5);
  b.add('lion', new THREE.BoxGeometry(1.5, 0.16, 2.9).translate(0, 0, -0.1), m); b.solide(new THREE.BoxGeometry(1.2, 2.8, 2).translate(0, 1.4, 0), m);
}

export const place1erNovembre: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, P: MatKey = 'pierreBlanche';
  s.pave('dalle', [-49, -44, 49, 47], 0.08);

  // --- Hôtel de ville -------------------------------------------------------
  const V = at(8, 0, -24), box = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, m = V, solide = false) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  box(P, 58, 14.4, 13, 0, 7.2, -8, V, true); box(P, 16, 10.8, 3, 0, 11.9, -0.6); for (const k of [-1, 1]) box(P, 1.4, 6.6, 3, k * 7.3, 3.3, -0.6); for (const k of [-1, 1]) { box(P, 8.4, 15.4, 14.4, k * 25, 7.7, -7.3, V, true); box(P, 1.6, 6, 2.4, k * 7.4, 3, 0, V, true); }
  for (const [y, h, d] of [[1.4, 0.25, 0.3], [6.5, 0.4, 0.5], [7.2, 0.2, 0.35], [12.6, 0.3, 0.4], [14.4, 0.5, 0.9]]) { box(P, 58.4, h, d, 0, y, -1.4); if (y > 2) box(P, 17, h, d, 0, y + (y > 14 ? 2.6 : 0), 1); for (const k of [-1, 1]) box(P, 8.9, h, d, k * 25, y + (y > 14 ? 1 : 0), 0); }
  // Trois arcs de l'entrée, sous un porche au niveau de la dernière marche.
  box('marbre', 13.2, 0.72, 2.6, 0, 0.36, -0.2, V, true);
  b.add(P, plate([[-6.7, 0], ...[-4.2, 0, 4.2].flatMap((x) => shift(horseshoe(3.1, 0, 3.4, 1.001), x)), [6.7, 0], [6.7, 6.6], [-6.7, 6.6]], [], 0.3, 1.1), V); for (const x of [-4.2, 0, 4.2]) { b.add('fer', plate(shift(horseshoe(3.1, 0, 3.4, 1.001), x), [], -0.9, -0.8), V); b.add(P, archBand(shift(horseshoe(3.7, 2.8, 3.4, 1.001), x), shift(horseshoe(3.1, 2.8, 3.4, 1.001), x), 1.1, 1.25), V, false); }
  const fenetre = (x: number, y: number, h: number, z: number, arc = false) => { b.add('carreau', arc ? plate(shift(horseshoe(1.3, y, y + h - 0.65, 1.001), x), [], z, z + 0.04) : plate(rect(x - 0.65, y, x + 0.65, y + h), [], z, z + 0.04), V, false); box(P, 1.9, 0.16, 0.3, x, y + h + (arc ? 0.2 : 0.12), z + 0.1); box(P, 1.8, 0.12, 0.3, x, y - 0.06, z + 0.1); for (const k of [-1, 1]) box(P, 0.2, h, 0.16, x + k * 0.78, y + h / 2, z + 0.06); };
  for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) { const x = k * (10.2 + i * 3.35); fenetre(x, 2, 1.7, -1.48); fenetre(x, 4.4, 1.6, -1.48); fenetre(x, 8, 2.9, -1.48); } fenetre(k * 25, 2.2, 3.2, -0.08, true); fenetre(k * 25, 8, 3.2, -0.08); }
  for (const x of [-4.2, 0, 4.2]) { fenetre(x, 8, 3.4, 0.92); box(P, 2.8, 0.18, 0.9, x, 7.7, 1.4); for (let i = 0; i < 9; i++) box(P, 0.12, 0.7, 0.12, x - 1.2 + i * 0.3, 8.1, 1.75); box(P, 2.8, 0.12, 0.2, x, 8.5, 1.75); }
  for (let i = 0; i < 6; i++) b.add('fer', plate(shift(horseshoe(1, 14.4, 15.2, 1.001), -6 + i * 2.4), [], 0.9, 0.95), V, false);
  // Balustrade du toit, frontons courbes, pavillons d'ardoise.
  for (const k of [-1, 1]) { box(P, 12.5, 0.2, 0.5, k * 14.6, 15.9, -1.6); for (let i = 0; i < 18; i++) box(P, 0.2, 1, 0.2, k * (8.7 + i * 0.7), 15.3, -1.6); b.add('ardoise', new THREE.ConeGeometry(5, 5, 4).rotateY(Math.PI / 4).translate(k * 25, 19, -7.5), V, false); b.add(P, plate([[k * 21, 16], [k * 21.6, 17.4], [k * 23.4, 17.6], [k * 25, 18.6], [k * 26.6, 17.6], [k * 28.4, 17.4], [k * 29, 16]], [], -0.9, 0.1), V, false); }
  b.add(P, plate([[-8, 17.2], [-7.6, 18.6], [-5.4, 19], [-3.2, 19.4], [-2.8, 21.8], [0, 23], [2.8, 21.8], [3.2, 19.4], [5.4, 19], [7.6, 18.6], [8, 17.2]], [], -0.4, 0.8), V, false); b.add('pierreBlonde', new THREE.CylinderGeometry(1.35, 1.35, 0.3, 20).rotateX(Math.PI / 2).translate(0, 20.3, 0.85), V, false);
  for (let i = 0; i < 4; i++) box('marbre', 18 - i * 0.7, 0.18, 3.6 - i * 0.7, 0, 0.09 + i * 0.18, 2.6 - i * 0.35, V, true);
  for (const k of [-1, 1]) { box(P, 2, 1.5, 3.4, k * 9.4, 0.75, 3.2, V, true); lion(b, V.clone().multiply(at(k * 9.4, 1.6, 3.2))); }
  b.add('fer', new THREE.CylinderGeometry(0.06, 0.08, 7, 8).translate(0, 26, 0.2), V, false);
  peinture(s, V.clone().multiply(at(1.75, 28.2, 0.2)), 3.4, 2.27, (c, W, H) => {
    c.fillStyle = '#006233'; c.fillRect(0, 0, W / 2, H); c.fillStyle = '#fff'; c.fillRect(W / 2, 0, W / 2, H); c.fillStyle = '#d21034';
    c.beginPath(); c.arc(W / 2, H / 2, H / 4, 0.6, Math.PI * 2 - 0.6); c.arc(W / 2 + H * 0.05, H / 2, H / 5, Math.PI * 2 - 0.75, 0.75, true); c.fill();
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + (i * Math.PI) / 5, r = H * (i % 2 ? 0.042 : 0.11); c.lineTo(W / 2 + H * 0.12 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } c.fill();
  });

  // --- Théâtre régional Abdelkader Alloula ----------------------------------
  const T = at(-31, 0, 14, Math.PI / 2), O: MatKey = 'pierreBlonde', t = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => box(mat, w, h, d, x, y, z, T, solide);
  t(O, 20, 13.6, 15, 0, 6.8, -10.5, true); t(O, 17, 11, 6, 0, 5.5, -20, true); for (const k of [-1, 1]) t(O, 5, 13.6, 3.6, k * 7.5, 6.8, -1.8, true); t(O, 10, 4.6, 0.8, 0, 4, -0.8); t('beton', 10, 0.3, 3, 0, 5, -1.8);
  for (const x of [-3.2, 0, 3.2]) { t('fer', 2.2, 3.4, 0.1, x, 2.3, -0.36); for (const k of [-1, 1]) t(O, 0.3, 3.7, 0.3, x + k * 1.3, 2.3, -0.3); }
  arcade(b, T, O, -5, 5, 3, { y0: 6.3, spring: 8.9, top: 11.6, z: -0.5, t: 0.7, pile: 0.55, swell: 1.001, solid: false });
  for (const x of [-5, -1.67, 1.67, 5]) for (const k of [-0.22, 0.22]) b.add('rouge', new THREE.CylinderGeometry(0.15, 0.17, 2.4, 10).translate(x + k, 7.5, -0.1), T, false);
  t('carreau', 9.6, 4.6, 0.1, 0, 8.4, -2.9); for (const x of [-3.33, 0, 3.33]) t('vernis', 0.9, 0.7, 0.06, x + 1.66, 11.05, -0.13); t('vernis', 0.9, 0.7, 0.06, -5 + 0.05, 11.05, -0.13);
  for (let i = 0; i < 34; i++) t(O, 0.16, 0.8, 0.16, -4.9 + i * 0.297, 6, 0.1); t(O, 10.2, 0.14, 0.4, 0, 6.45, 0.1);
  for (const k of [-1, 1]) { t('carreau', 1.6, 3, 0.06, k * 7.5, 2.4, 0.03); t('carreau', 1.7, 3.3, 0.06, k * 7.5, 8, 0.03); t(O, 2.4, 0.3, 0.5, k * 7.5, 10, 0.15); t(O, 2.4, 0.3, 0.8, k * 7.5, 6.1, 0.3); b.add('or', new THREE.CylinderGeometry(0.55, 0.55, 0.16, 20).rotateX(Math.PI / 2).translate(k * 7.5, 11, 0.05), T, false); }
  for (const [y, h, d] of [[5.2, 0.4, 0.6], [11.8, 0.3, 0.6], [12.9, 0.5, 1.2], [13.6, 0.3, 0.8]]) t(O, 20.4, h, d, 0, y, 0); for (let i = 0; i < 25; i++) t(O, 0.3, 0.6, 0.6, -9.6 + i * 0.8, 12.4, 0.2);
  for (const k of [-1, 1]) {
    // Campaniles à colonnes et dômes dorés.
    const c = T.clone().multiply(at(k * 7.5, 13.6, -2.4)), a = (mat: MatKey, g: THREE.BufferGeometry) => b.add(mat, g, c, false);
    a(O, new THREE.CylinderGeometry(2.1, 2.3, 1.6, 8).translate(0, 0.8, 0)); for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2 + 0.39; a(O, new THREE.CylinderGeometry(0.24, 0.26, 4, 10).translate(Math.sin(q) * 1.65, 3.6, Math.cos(q) * 1.65)); }
    a(O, new THREE.CylinderGeometry(0.7, 0.7, 4, 8).translate(0, 3.6, 0)); a(O, new THREE.CylinderGeometry(2.4, 2.1, 0.9, 16).translate(0, 6, 0)); a('or', new THREE.SphereGeometry(1.95, 24, 14, 0, 6.3, 0, Math.PI / 2).scale(1, 1.15, 1).translate(0, 6.4, 0)); a(O, new THREE.CylinderGeometry(0.4, 0.5, 0.9, 10).translate(0, 8.9, 0)); a(O, new THREE.ConeGeometry(0.3, 1.1, 10).translate(0, 9.8, 0));
  }
  // Groupe sculpté des muses.
  const muse = (x: number, h: number, y: number) => { const m = T.clone().multiply(at(x, y, -0.4)); b.add(O, new THREE.LatheGeometry([[0.62, 0], [0.55, 0.5], [0.34, 1.2], [0.4, 1.7], [0.14, 1.95]].map(([r, v]) => new THREE.Vector2(r * h, v * h)), 12), m, false); b.add(O, new THREE.SphereGeometry(0.2 * h, 12, 9).translate(0, 2.12 * h, 0), m, false); b.add(O, new THREE.CylinderGeometry(0.07 * h, 0.1 * h, 1 * h, 7).rotateZ(-0.8).translate(0.42 * h, 1.85 * h, 0), m, false); };
  b.add(O, plate([[-4.6, 13.7], [-3, 14.8], [-1.2, 15.6], [1.2, 15.6], [3, 14.8], [4.6, 13.7]], [], -1, 0), T, false); muse(0, 1.35, 15.5); muse(-2, 0.95, 14.9); muse(2, 0.95, 14.9); muse(-3.5, 0.7, 14.2); muse(3.5, 0.7, 14.2);
  for (let i = 0; i < 6; i++) t('marbre', 13 - i * 0.3, 0.16, 3 - i * 0.42, 0, 0.08 + i * 0.1, 1.5 - i * 0.21, true);

  // --- Obélisque, jardins, rails du tramway ---------------------------------
  const cx = 8, cz = 8; for (const [w, h, y] of [[7, 0.3, 0.15], [5.6, 0.3, 0.45], [3.4, 2.6, 1.9], [3.9, 0.3, 3.3]]) b.box('marbre', w, h, w, cx, y, cz);
  b.add('marbre', new THREE.CylinderGeometry(0.62, 1.25, 12, 4).rotateY(Math.PI / 4).translate(cx, 9.4, cz)); b.add('marbre', new THREE.ConeGeometry(0.62, 1, 4).rotateY(Math.PI / 4).translate(cx, 15.9, cz), undefined, false);
  b.add('lion', new THREE.LatheGeometry([[0.5, 0], [0.4, 0.6], [0.26, 1.2], [0.3, 1.6], [0.1, 1.85]].map(([r, h]) => new THREE.Vector2(r, h)), 12).translate(cx, 16.2, cz), undefined, false); b.add('lion', new THREE.SphereGeometry(0.17, 10, 8).translate(cx, 18.2, cz), undefined, false); for (const k of [-1, 1]) b.add('lion', plate([[0, 0], [1.5 * k, 1.3], [1.2 * k, 0.4], [0.7 * k, -0.4]] as P2[], [], -0.04, 0.04), at(cx, 17.4, cz - 0.15), false);
  const arbres: [number, number, 'palmier' | 'oranger', number][] = [];
  for (const k of [-1, 1]) for (const [z0, z1] of [[-9, 4], [12, 24]]) { s.parterre([cx + k * 14 - 6, z0, cx + k * 14 + 6, z1]); arbres.push([cx + k * 14, (z0 + z1) / 2, 'palmier', 1.15], [cx + k * 17.5, z0 + 3, 'oranger', 0.8], [cx + k * 10.5, z1 - 3, 'oranger', 0.8]); banc(b, undefined, cx + k * 5.8, (z0 + z1) / 2, Math.PI / 2, 0.08); }
  arbres.push([-28, 27, 'palmier', 1.2], [-28, 1, 'palmier', 1.15]);
  for (const [x, z] of [[-3, -12], [19, -12], [-3, 27], [30, 27], [38, -6]]) {
    b.add('fonte', new THREE.CylinderGeometry(0.07, 0.15, 5.4, 8).translate(x, 2.7, z)); b.add('lampe', new THREE.SphereGeometry(0.26, 14, 10).translate(x, 5.7, z), undefined, false);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; b.box('fonte', Math.abs(Math.cos(a)) * 0.8 + 0.05, 0.05, Math.abs(Math.sin(a)) * 0.8 + 0.05, x + Math.cos(a) * 0.4, 4.5, z + Math.sin(a) * 0.4, false); b.add('lampe', new THREE.SphereGeometry(0.21, 12, 8).translate(x + Math.cos(a) * 0.8, 4.75, z + Math.sin(a) * 0.8), undefined, false); }
  }
  for (const z of [36, 37.5, 40.5, 42]) b.box('fer', 97, 0.05, 0.09, 0, 0.1, z, false);

  return s.finish({
    zones: [[-54, -44, 38, 47], [38, -26, 47, 47]], arbres, focus: [8, 10, -20],
    plan: [[[-21, -39], [37, -39], [37, -24], [-21, -24]], [[-54, 4], [-31, 4], [-31, 24], [-54, 24]], [[4.5, 4.5], [11.5, 4.5], [11.5, 11.5], [4.5, 11.5]]],
  });
};
