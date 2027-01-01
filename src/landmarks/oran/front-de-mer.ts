import * as THREE from 'three';
import { rng } from '../../core/math';
import { at, Builder, plate, rect, rocher, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import type { Fenetre } from '../soir';
import { mouettes } from './mouettes';
import { auto } from './auto';
import { passer } from './faience';
import { port } from './port';
import { square } from './square';
import { bancFonte, boule, peinture, v3 } from './outils';

export const frontDeMer: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, det = new Builder(mats), r = rng(88), M = hm.city.relief.mer! - s.ground, L = 150;
  type M4 = THREE.Matrix4;
  const box = (o: Builder, m: M4 | undefined, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => o.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);

  const fenetres: Fenetre[] = [], lampes: [number, number, number][] = [], ombres: [number, number, number, number][] = [], feux: [number, number, number, number][] = [];

  // --- La promenade : dalles gris sombre rayées de jaune, au bord du talus -----------
  const ZB = -10.6, X0 = -62, X1 = 98; // ligne du garde-corps, puis bouts du quartier modelé
  box(b, undefined, 'dalleQuai', L * 2, 0.9, 16.2, 0, -0.35, -2.8, true);
  for (let i = -41; i <= 41; i++) { box(b, undefined, 'dalleOcre', 1.2, 0.012, 10.2, i * 3.6, 0.1, -4.7); box(b, undefined, 'dalleOcre', 1.2, 0.012, 3.9, i * 3.6, 0.1, 3.25); } // deux dalles de large, calées sur les joints
  box(b, undefined, 'granit', L * 2, 0.05, 0.55, 0, 0.09, 0.85); for (let x = X0 + 2; x < X1; x += 0.24) for (const z of [0.68, 0.85, 1.02]) box(det, undefined, 'betonSombre', 0.1, 0.02, 0.07, x, 0.122, z); // bande podotactile
  box(b, undefined, 'beton', L * 2, 0.7, 0.5, 0, -0.35, ZB - 0.4); box(b, undefined, 'betonSombre', L * 2, 9, 0.5, 0, -5, ZB - 0.1);
  // Trottoir d'en face, du même dallage ; la rue de l'est le coupe.
  for (const [x0, x1] of [[-64, -37.4], [-28.6, 100]]) { s.pave('dalleQuai', [x0, 14.7, x1, 19], 0.07); for (let x = Math.ceil(x0 / 3.6 + 0.2) * 3.6; x < x1 - 0.6; x += 3.6) s.pave('dalleOcre', [x - 0.6, 15, x + 0.6, 18.6], 0.082); }

  // Garde-corps sombre, ajouré de longues ouvertures arrondies ; un panneau plein tous les dix mètres.
  b.solide(new THREE.BoxGeometry(L * 2, 1.7, 0.4).translate(0, 0.9, ZB));
  const fente = (x: number, n: number): P2[] => { const w = 0.118, y0 = 0.36, y1 = 0.92, p: P2[] = []; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; p.push([x + Math.cos(a) * w, y0 + Math.sin(a) * w]); } for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([x + Math.cos(a) * w, y1 + Math.sin(a) * w]); } return p; };
  const pasG = 10.8, nG = 22, ajour = (n: number) => { const l = pasG - 2.4, o: P2[][] = []; for (let i = 0; i < nG; i++) o.push(fente(((i + 0.5) / nG - 0.5) * l, n)); return plate(rect(-l / 2, 0.1, l / 2, 1.1), o, -0.055, 0.055); };
  const finG = ajour(5), loinG = ajour(1);
  for (let i = -14; i <= 13; i++) {
    const x = i * pasG, c = x + pasG / 2, proche = c > X0 - 6 && c < X1 + 6;
    b.add('balustre', (proche ? finG : loinG).clone(), at(c, 0, ZB), false);
    box(b, undefined, 'balustre', 2.4, 1.02, 0.34, x, 0.6, ZB); for (const k of [-1, 1]) box(b, undefined, 'balustre', 0.26, 1.1, 0.46, x + k * 1.2, 0.62, ZB);
    if (proche) { for (let q = 0; q <= nG; q++) det.add('enduitGris', new THREE.CylinderGeometry(0.024, 0.024, 0.02, 6).rotateX(Math.PI / 2).translate(c + (q / nG - 0.5) * (pasG - 2.4), 0.66, ZB + 0.06), undefined, false); ombres.push([x, ZB + 0.3, 3, 0.9]); }
  }
  box(b, undefined, 'balustre', L * 2, 0.13, 0.5, 0, 1.17, ZB); box(b, undefined, 'balustre', L * 2, 0.06, 0.36, 0, 1.08, ZB); box(b, undefined, 'balustre', L * 2, 0.16, 0.34, 0, 0.16, ZB);
  /** Affiche peinte : la baie le jour, la ville la nuit, ou un palmier. */
  const affiche = (i: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
    const g = c.createLinearGradient(0, 0, 0, H), [haut, bas, encre] = [['#b8322a', '#d9772e', '#ffe9a8'], ['#101c2e', '#2f4a5e', '#f3d27a'], ['#1d6fa5', '#8fc7d8', '#ffffff']][((i % 3) + 3) % 3]; g.addColorStop(0, haut); g.addColorStop(1, bas); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = encre; c.globalAlpha = 0.9; c.beginPath(); c.arc(W * 0.68, H * 0.3, Math.min(W, H) * 0.13, 0, 7); c.fill(); c.globalAlpha = 0.55; c.fillStyle = '#14262f'; c.beginPath(); c.moveTo(0, H * 0.72); c.lineTo(W * 0.3, H * 0.5); c.lineTo(W * 0.42, H * 0.47); c.lineTo(W * 0.75, H * 0.66); c.lineTo(W, H * 0.7); c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.globalAlpha = 1;
    const t = Math.min(W * 0.26, H * 0.3); c.fillStyle = encre; c.textAlign = 'center'; c.font = `700 ${t}px "Reem Kufi", sans-serif`; c.fillText('ORAN', W / 2, H * 0.84); c.font = `700 ${t * 0.62}px "Reem Kufi", sans-serif`; c.fillText('وهران', W * 0.3, H * 0.26); c.strokeStyle = encre; c.lineWidth = Math.max(2, W * 0.014); c.strokeRect(W * 0.03, H * 0.03, W * 0.94, H * 0.94);
  };
  for (const i of [-4, -2, 1, 3, 5, 7]) peinture(s, at(i * pasG, 0.62, ZB + 0.18), 2, 0.84, (c, W, H) => { affiche(i)(c, W, H); passer(c, W, H, i + 20); }, { px: 190 });

  // Palmiers au tronc blanchi dans leur grille de fonte, bancs noirs tournés vers la mer.
  const arbres: [number, number, 'palmier' | 'feuillu', number][] = [];
  /** Chaux passée au balai sur l'écorce : épaisse au pied, effrangée en haut. */
  const chaux = (e: number, x: number, z: number) => { const g = new THREE.CylinderGeometry(0.285 * e, 0.34 * e, 2.1, 40, 8, true), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.03 * Math.sin(a * 5 + y * 9 + x) + 0.02 * Math.sin(a * 11 - y * 17) + (y < -0.8 ? (-0.8 - y) * 0.5 : 0); p.setXYZ(i, p.getX(i) * k, y > 1.04 ? y + 0.05 * Math.sin(a * 3 + x) + 0.025 * Math.sin(a * 7 + z) + 0.018 * Math.sin(a * 19) : y, p.getZ(i) * k); } g.computeVertexNormals(); return g.translate(x, 1.1, z); };
  /** Palmier : son pied chaulé, puis une grille de fonte ou une couronne de galets peints. */
  const palmier = (x: number, z: number, e: number, grille: boolean) => {
    arbres.push([x, z, 'palmier', e]); b.add('chaule', chaux(e, x, z), undefined, false); ombres.push([x, z, 3 * e, 3 * e]);
    if (!grille) { b.add('blanc', cyl(0.8, 0.95, 0.07, x, 0.07, z, 14), undefined, false); return; }
    box(b, undefined, 'fonteNoire', 1.7, 0.05, 1.7, x, 0.1, z); box(b, undefined, 'brun', 1.05, 0.06, 1.05, x, 0.105, z); if (x < X0 || x > X1) return;
    for (let q = 0; q < 20; q++) { const a = (q / 20) * Math.PI * 2; det.add('fonteNoire', new THREE.BoxGeometry(0.05, 0.012, 0.24), at(x + Math.sin(a) * 0.68, 0.13, z + Math.cos(a) * 0.68, a), false); }
  };
  for (let i = 0; i < 9; i++) arbres.push([-70 + i * 19 + (i % 3) * 4, -25 - (i % 2) * 3, 'palmier', 0.85 + (i % 3) * 0.12]); // au pied du talus
  for (let i = -18; i <= 18; i++) {
    const x = i * 8 + 2; palmier(x, 3.2, i % 4 === 2 ? 1.5 : 1.08 + r() * 0.2, true); if (x < X0 || x > X1) continue;
    if (i % 2 === 0) { bancFonte(b, det, at(x + 2, 0.1, 2.4, Math.PI), 'fonteNoire'); ombres.push([x + 2, 2.4, 3.1, 1.9]); }
  }
  /** Fût de fonte fait au tour : socle mouluré, base galbée, bagues, puis colonne effilée. */
  const fut = new THREE.LatheGeometry([[0.37, 0], [0.37, 0.09], [0.33, 0.13], [0.34, 0.2], [0.31, 0.27], [0.255, 0.33], [0.265, 0.38], [0.235, 0.45], [0.225, 0.6], [0.212, 0.9], [0.196, 1.14], [0.225, 1.2], [0.232, 1.25], [0.2, 1.31], [0.15, 1.37], [0.132, 1.5], [0.152, 1.54], [0.152, 1.58], [0.125, 1.64], [0.118, 2.2], [0.128, 2.28], [0.16, 2.38], [0.166, 2.46], [0.135, 2.56], [0.108, 2.62], [0.1, 2.8], [0.082, 5.7], [0.11, 5.76], [0.11, 5.84], [0.078, 5.92], [0.066, 7.5], [0.09, 7.55], [0.09, 7.62], [0.055, 7.72], [0.07, 7.82], [0.03, 8.02], [0, 8.1]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const lampadaire = (x: number, z: number, cap: number) => {
    ombres.push([x, z, 2, 2]); const m = at(x, 0.1, z, cap), n: MatKey = 'fonteNoire', p = (mat: MatKey, g: THREE.BufferGeometry, solide = false) => (solide ? b : det).add(mat, g, m, solide);
    b.add(n, fut.clone(), m, false); b.solide(new THREE.BoxGeometry(0.6, 2.4, 0.6).translate(0, 1.2, 0), m);
    for (let q = 0; q < 12; q++) { const a = (q / 12) * Math.PI * 2; p(n, new THREE.CapsuleGeometry(0.016, 0.62, 3, 6).rotateZ(0.055).translate(0.222, 0.83, 0).rotateY(a)); p(n, new THREE.CapsuleGeometry(0.01, 2.6, 2, 5).rotateZ(0.006).translate(0.092, 4.1, 0).rotateY(a)); } for (let q = 0; q < 4; q++) p(n, cyl(0.018, 0.018, 0.03, Math.cos(q * 1.571 + 0.785) * 0.3, 0.1, Math.sin(q * 1.571 + 0.785) * 0.3, 6));
    
    for (const [k, y, l] of [[1, 7.2, 1.9], [-1, 6.3, 1.4]]) { b.add(n, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, y - 0.9, 0), v3(0, y - 0.35, k * l * 0.35), v3(0, y, k * l * 0.75), v3(0, y - 0.08, k * l)]), 20, 0.042, 10), m, false); p(n, new THREE.TorusGeometry(0.22, 0.02, 8, 26).rotateY(Math.PI / 2).translate(0, y - 0.55, k * 0.42)); b.add(n, boule(0.22, 0.1, 0.44, 0, y - 0.1, k * (l + 0.25), 0, 20), m, false); b.add('lampe', boule(0.16, 0.05, 0.32, 0, y - 0.175, k * (l + 0.25), 0, 16), m, false); const t = v3(0, y - 0.28, k * (l + 0.25)).applyMatrix4(m); lampes.push([t.x, t.y, t.z]); }
  };
  for (let i = -3; i <= 5; i++) lampadaire(i * 16 + 6, 3.2, Math.PI);
  // Affiches sur les lampadaires, comme celles qui pavoisent le boulevard.
  for (const i of [-2, 0, 2, 4]) peinture(s, at(i * 16 + 6.62, 4.3, 3.2, Math.PI / 2), 0.95, 1.5, (c, W, H) => { affiche(i)(c, W, H); passer(c, W, H, i + 9); }, { px: 190 });

  // Corbeilles de béton moulé, bouches d'égout et plaques de fonte.
  for (const x of [-25, -6, 15, 38, 52, 80]) { b.add('beton', cyl(0.36, 0.27, 0.86, x, 0.1, 4.6, 16), undefined, true); det.add('beton', new THREE.TorusGeometry(0.34, 0.05, 6, 18).rotateX(Math.PI / 2).translate(x, 0.95, 4.6), undefined, false); det.add('fonteNoire', cyl(0.3, 0.3, 0.01, x, 0.955, 4.6, 14), undefined, false); for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2; det.add('betonSombre', new THREE.BoxGeometry(0.2, 0.34, 0.03), at(x + Math.sin(a) * 0.32, 0.55, 4.6 + Math.cos(a) * 0.32, a), false); } ombres.push([x, 4.6, 1.3, 1.3]); }
  for (const x of [-46, -14, 18, 50, 82]) { box(det, undefined, 'fer', 0.9, 0.02, 0.4, x, 0.135, 5.75); for (let q = 0; q < 7; q++) box(det, undefined, 'fonteNoire', 0.05, 0.022, 0.32, x - 0.36 + q * 0.12, 0.137, 5.75); det.add('fer', cyl(0.36, 0.36, 0.02, x + 11, 0.125, 8.3, 20), undefined, false); det.add('fonteNoire', new THREE.TorusGeometry(0.33, 0.012, 4, 20).rotateX(Math.PI / 2).translate(x + 11, 0.145, 8.3), undefined, false); }
  ombres.push([25, 18.7, 28, 2.2], [50, 18.7, 25, 2.2], [73, 18.7, 24, 2.2], [92, 18.7, 17, 2.2], [-50.4, 18.7, 23, 2.2]);
  // Voitures garées le long des façades.
  for (const [i, x] of [15.5, 21, 26.3, 33.2, 38.6, 52.4, 57.9, 65, 70.6, 79.3, 84.8].entries()) { auto(b, at(x, 0.1, 13.3, i % 4 === 2 ? Math.PI : 0), i); ombres.push([x, 13.3, 5.2, 2.8]); }

  // Bordures de granit, abaissées aux passages piétons, et caniveaux sombres.
  for (const [z, k] of [[5.42, 1], [14.6, -1]]) for (const [x0, x1, bas] of [[X0, -37.4, 0], [-37.4, -28.6, 2], [-28.6, -4.4, 0], [-4.4, 0.4, 1], [0.4, 42.6, 0], [42.6, 47.4, 1], [47.4, X1, 0]]) { if (bas === 2 && k < 0) continue; const abaisse = bas === 1; box(det, undefined, 'granit', x1 - x0, abaisse ? 0.1 : 0.2, 0.26, (x0 + x1) / 2, abaisse ? 0.07 : 0.1, z); if (!abaisse) box(det, undefined, 'betonSombre', x1 - x0, 0.012, 0.34, (x0 + x1) / 2, 0.118, z + k * 0.31); }

  // Passages piétons : larges bandes blanches, l'un face au square, l'autre face aux immeubles.
  for (const x of [-2, 45]) for (let i = 0; i < 7; i++) s.pave('blanc', [x - 1.8, 6 + i * 1.2, x + 1.8, 6.6 + i * 1.2], 0.13);

  // --- Façades blanches des années trente : volets bleus, pilastres gris, hublots, balcons arrondis ----
  /** Façade en z = 0 tournée vers +z ; rond : côté de l'angle arrondi (-1, 1 ou 0). */
  const deco = (m: M4, w: number, d: number, n: number, mur: MatKey, rond: number, e = 3.2) => {
    const Y0 = 4.6, H = Y0 + n * e, R = 4, clair: MatKey = 'chaux', RET = 0.26, x0 = -w / 2 + (rond < 0 ? R : 0), x1 = w / 2 - (rond > 0 ? R : 0), lg = x1 - x0, xc = (x0 + x1) / 2;
    // Le mur a une épaisseur : chaque baie y est percée, vitrage et store en retrait dans l'embrasure.
    b.solide(new THREE.BoxGeometry(lg, H + 1, d).translate(xc, H / 2 - 0.5, -d / 2), m); box(b, m, mur, lg, H + 1, d - RET, xc, H / 2 - 0.5, -(d + RET) / 2); box(b, m, mur, lg, Y0 + 0.8, RET, xc, (Y0 - 0.2) / 2, -RET / 2);
    { const P = lg / Math.round(lg / 4.2), trous: P2[][] = []; for (let j = 0; j < n; j++) for (let i = 0; i < Math.round(lg / 4.2); i++) { const x = x0 + (i + 0.5) * P, y = Y0 + j * e + 1.6; trous.push(i % 6 === 3 ? Array.from({ length: 24 }, (_, q): P2 => [x + Math.cos((q / 12) * Math.PI) * 0.45, y + Math.sin((q / 12) * Math.PI) * 0.45]) : rect(x - P * 0.31, y - 0.8, x + P * 0.31, y + 0.8)); } b.add(mur, plate(rect(x0, Y0 + 0.3, x1, H + 0.5), trous, -RET, 0), m, false); }
    if (rond) box(b, m, mur, R, H + 1, d - R, rond * (w / 2 - R / 2), H / 2 - 0.5, -(d + R) / 2, true);
    // Commerces : vitrines hautes entre pilastres, sous un auvent de béton.
    const nb = Math.round(lg / 4.2), pas = lg / nb; for (let i = 0; i < nb; i++) { const x = x0 + (i + 0.5) * pas, l = pas - 0.9;
      if ((i * 5 + n) % 7 === 3) { box(b, m, 'rideau', l, 3.5, 0.08, x, 1.8, 0.05); for (let q = 0; q < 14; q++) box(det, m, 'rideau', l, 0.05, 0.05, x, 0.2 + q * 0.24, 0.1); box(b, m, 'voletGris', l + 0.1, 0.34, 0.3, x, 3.55, 0.14); continue; } // fermé : rideau de fer baissé
      box(b, m, 'carreau', l, 3, 0.08, x, 1.6, 0.03); fenetres.push({ m, x, y: 1.6, z: 0.08, l, h: 3, vitrine: true }); box(b, m, 'brun', l + 0.1, 0.55, 0.16, x, 3.42, 0.08); box(b, m, 'brun', 0.07, 3, 0.12, x + l * 0.18, 1.6, 0.08); box(b, m, 'brun', l, 0.07, 0.12, x, 2.55, 0.08); box(b, m, 'granit', l + 0.1, 0.3, 0.16, x, 0.2, 0.08); box(det, m, 'laiton', 0.04, 0.5, 0.06, x + l * 0.24, 1.35, 0.17);
      // De loin en loin, un store vert à lambrequin.
      if ((i + n) % 4 === 1) { const t: MatKey = 'toileVerte'; b.add(t, new THREE.PlaneGeometry(l + 0.3, 1.25, 6, 1).rotateX(-1.05).translate(x, 3.4, 0.66), m, false); for (let q = 0, z = Math.round((l + 0.3) / 0.36); q < z; q++) b.add(t, new THREE.CircleGeometry(0.18, 6, Math.PI, Math.PI).scale(1, 1.25, 1).translate(x + ((q + 0.5) / z - 0.5) * (l + 0.3), 3.08, 1.21), m, false); }
    }
    for (let i = 0; i <= nb; i++) box(b, m, mur, 0.6, 4.2, 0.24, x0 + i * pas, 2, 0.06); box(b, m, clair, lg, 0.3, 1.15, xc, 4.35, 0.5);
    // Balcon filant du premier étage, et pilastres gris montant de fond en comble.
    for (const h of [0.55, 0.95]) box(b, m, 'fonteNoire', lg, 0.045, 0.045, xc, Y0 - 0.1 + h, 1.02); for (let q = 0, k = Math.round(lg / 1.4); q <= k; q++) box(b, m, 'fonteNoire', 0.04, 0.95, 0.04, x0 + 0.03 + (q / k) * (lg - 0.06), Y0 + 0.37, 1.02);
    for (let i = 0; i <= nb; i += 3) box(b, m, 'pilastre', 0.62, H - Y0, 0.3, Math.min(x1 - 0.31, Math.max(x0 + 0.31, x0 + i * pas)), (H + Y0) / 2 + 0.2, 0.1);
    // Travées : une sur trois porte un balcon arrondi, les autres de larges fenêtres.
    // Descentes d'eau, et ce que les habitants ajoutent : climatiseurs, pots de fleurs, paraboles.
    for (const k of [0, nb]) b.add('voletGris', cyl(0.06, 0.06, H - 4.2, x0 + k * pas + (k ? -0.42 : 0.42), 4.4, 0.13, 6), m, false);
    // Façade sur cour, vue depuis la place : fenêtres simples, loggias et bandeaux.
    for (let j = -1; j < n; j++) {
      const y = j < 0 ? 1.2 : Y0 + j * e; box(b, m, clair, lg, 0.12, 0.1, xc, y + 0.3, -d - 0.04);
      for (let i = 0; i < nb; i++) { const x = x0 + (i + 0.5) * pas, loggia = i % 4 === 2, l = loggia ? 2.2 : 1.15, h = loggia ? 2.1 : 1.45, yc = y + (loggia ? 1.4 : 1.65); box(b, m, clair, l + 0.22, h + 0.2, 0.08, x, yc, -d - 0.02); box(b, m, 'carreau', l, h, 0.08, x, yc, -d - 0.05); box(b, m, clair, 0.07, h, 0.08, x, yc, -d - 0.08); if ((i * 7 + j * 3) % 5 < 2) box(b, m, 'voletGris', l, h * 0.45, 0.08, x, yc + h * 0.275, -d - 0.08); if (loggia && j >= 0) { box(b, m, clair, l + 0.5, 0.12, 0.8, x, y + 0.3, -d - 0.4); box(b, m, 'voletGris', l + 0.5, 0.05, 0.05, x, y + 1.2, -d - 0.76); for (let q = 0; q < 9; q++) box(b, m, 'voletGris', 0.03, 0.85, 0.03, x + (q / 8 - 0.5) * (l + 0.44), y + 0.78, -d - 0.76); } }
    }
    for (let j = 0; j < n; j++) {
      const y = Y0 + j * e; box(b, m, clair, lg, 0.14, 0.18, xc, y + 0.62, 0.06);
      for (let i = 0; i < nb; i++) {
        const x = x0 + (i + 0.5) * pas, arrondi = i % 3 === 1, store = (i * 7 + j * 5 + n) % 6;
        // Une colonne de hublots rompt les rangs de fenêtres.
        if (i % 6 === 3) { b.add(clair, new THREE.TorusGeometry(0.5, 0.055, 8, 32).translate(x, y + 1.6, 0.01), m, false); b.add('carreau', new THREE.CircleGeometry(0.46, 28).translate(x, y + 1.6, -0.18), m, false); b.add('voletGris', new THREE.TorusGeometry(0.42, 0.025, 6, 28).translate(x, y + 1.6, -0.165), m, false); box(b, m, 'voletGris', 0.035, 0.86, 0.03, x, y + 1.6, -0.165); continue; }
        const L0 = pas * 0.62, alu: MatKey = (i * 3 + j) % 4 ? 'tolePale' : 'brun'; box(b, m, 'carreau', L0, 1.6, 0.03, x, y + 1.6, -0.2); if (store > 2) fenetres.push({ m, x, y: y + 1.6, z: -0.18, l: L0, h: 1.6, vitrine: false });
        for (const q of [-1, 1]) { box(b, m, alu, 0.06, 1.6, 0.06, x + q * (L0 / 2 - 0.03), y + 1.6, -0.15); box(b, m, alu, L0, 0.06, 0.06, x, y + 1.6 + q * 0.77, -0.15); } box(b, m, alu, 0.08, 1.5, 0.05, x, y + 1.6, -0.15); box(b, m, 'granit', L0 + 0.16, 0.05, 0.4, x, y + 0.785, -0.06); box(b, m, clair, L0 + 0.3, 0.07, 0.12, x, y + 2.46, 0.05);
        const h = (i * 13 + j * 7 + n * 3) % 11, proche = j < 5;
        if (h < 4 && i < nb - 1) { const cx = x + pas / 2, cy = y + 1.15; box(b, m, 'enduitGris', 0.86, 0.6, 0.34, cx, cy, 0.3); b.add('fonteNoire', new THREE.CircleGeometry(0.22, 12).translate(cx - 0.13, cy, 0.475), m, false); if (proche) { for (const q of [0.08, 0.15, 0.22]) det.add('voletGris', new THREE.TorusGeometry(q, 0.008, 4, 12).translate(cx - 0.13, cy, 0.485), m, false); for (const q of [-0.3, 0.3]) box(det, m, 'fer', 0.04, 0.04, 0.4, cx + q, cy - 0.33, 0.25); det.add('voletGris', cyl(0.02, 0.02, 1.1, cx + 0.36, cy - 1.4, 0.13, 5), m, false); } }
        if (arrondi && j && h > 4 && proche) for (let q = 0; q < 3; q++) { const px = x + (q - 1) * 0.62, pz = 1.22 - Math.abs(q - 1) * 0.2; det.add('ocreRouge', cyl(0.13, 0.1, 0.22, px, y + 0.98, pz, 16), m, false); det.add('broussaille', rocher(0.2, 0.24, 0.2, i * 31 + j * 7 + q, 1), m.clone().multiply(at(px, y + 1.36, pz)), false); }
        if (store < 4) { const v: MatKey = store === 2 || (i * 11 + j * 7) % 9 === 0 ? 'storeGris' : 'storeBleu', h = store < 3 ? 1.34 + ((i * 5 + j * 11) % 4) * 0.08 : 0.5 + ((i + j * 3) % 4) * 0.16; box(b, m, v, L0 - 0.1, h, 0.03, x, y + 2.4 - h / 2, -0.09); if (proche) { box(det, m, alu, L0 - 0.08, 0.05, 0.05, x, y + 2.4 - h, -0.09); for (const q of [-1, 1]) box(det, m, alu, 0.04, 1.58, 0.07, x + q * (L0 / 2 - 0.03), y + 1.6, -0.09); } }
        if (arrondi && j) { const c = (r1: number, h: number, yy: number, mat: MatKey, ouvert = false) => b.add(mat, new THREE.CylinderGeometry(r1, r1, h, 30, 1, ouvert, -Math.PI / 2, Math.PI).scale(1, 1, 0.62).translate(x, yy, 0), m, false); c(pas * 0.56, 0.2, y + 0.02, clair); c(pas * 0.55, 0.62, y + 0.4, clair); c(pas * 0.57, 0.06, y + 0.72, clair); c(pas * 0.575, 0.05, y + 0.1, clair);
          // Main courante de fer, sur de petits montants.
          const av = (a: number): [number, number] => [x + Math.sin(a) * pas * 0.55, Math.cos(a) * pas * 0.55 * 0.62]; if (proche) for (let q = 0; q <= 8; q++) { const [u, w] = av((q / 8 - 0.5) * Math.PI); det.add('fonteNoire', cyl(0.012, 0.012, 0.3, u, y + 0.74, w, 6), m, false); } b.add('fonteNoire', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, q) => { const [u, w] = av((q / 12 - 0.5) * Math.PI); return v3(u, y + 1.05, w); })), 26, 0.022, 6), m, false);
          // Linge qui sèche, par endroits.
          if (proche && (i * 7 + j * 3 + n) % 5 === 1) for (let q = 0; q < 4; q++) { const a = (q / 3 - 0.5) * 1.5, [u, w] = av(a), l = 0.34 + ((q * 5 + i) % 3) * 0.1, t: MatKey = (['toileBlanche', 'toileCreme', 'toileBleue', 'toileGrenat'] as MatKey[])[(q * 3 + i + j) % 4], g = new THREE.PlaneGeometry(l, 0.62 + (q % 2) * 0.25, 8, 6), p = g.getAttribute('position'); for (let z = 0; z < p.count; z++) p.setZ(z, Math.sin(p.getX(z) * 17 + q) * 0.022 * (0.6 - p.getY(z))); g.computeVertexNormals(); det.add(t, g, m.clone().multiply(at(u, y + 0.74, w + 0.05, a)), false); } }
        else if (j === n - 1 || (j % 3 === 2 && i % 3 === 0)) { box(b, m, clair, pas * 0.9, 0.16, 0.95, x, y + 0.02, 0.47); for (const h of [0.45, 0.95]) box(b, m, 'fonteNoire', pas * 0.9, 0.05, 0.05, x, y + h, 0.92); for (let q = 0; q <= 6; q++) box(b, m, 'fonteNoire', 0.035, 0.95, 0.035, x + (q / 6 - 0.5) * pas * 0.9, y + 0.5, 0.92); }
      }
    }
    // Câbles courant d'un étage à l'autre, agrafés de travers.
    for (const [y, q] of [[Y0 + 0.42, 1], [Y0 + e + 0.45, 2], [Y0 + 2 * e + 0.4, 3]]) b.add('pneu', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: nb * 2 + 1 }, (_, i) => v3(x0 + (i / (nb * 2)) * lg, y - (i % 2 ? 0.07 + ((i * q) % 3) * 0.03 : 0), 0.2))), nb * 8, 0.011, 4), m, false);
    // Pignons : petites fenêtres de service, l'une au-dessus de l'autre, et leur descente d'eau.
    for (const k of [-1, 1]) { if (n > 12 && k < 0) continue; const coin = k === rond, g = m.clone().multiply(at(k * (w / 2), 0, coin ? -(d + R) / 2 : -d / 2, (k * Math.PI) / 2)); for (let j = 0; j < n; j++) for (const q of coin ? [0] : [-d * 0.24, d * 0.2]) { const y = Y0 + j * e + 1.7; box(b, g, clair, 0.96, 1.16, 0.06, q, y, 0.02); box(b, g, 'granit', 1.1, 0.07, 0.16, q, y - 0.6, 0.06); fenetres.push({ m: g, x: q, y, z: 0.055, l: 0.76, h: 0.96, vitrine: false }); } b.add('voletGris', cyl(0.05, 0.05, H, coin ? 1.2 : d * 0.38, 0.1, 0.08, 6), g, false); }
    // Couronnement : corniche, pilastres montants et attique en retrait.
    box(b, m, clair, lg + 0.4, 0.3, 0.8, xc, H + 0.4, 0.2); for (let i = 0; i <= nb; i++) box(b, m, mur, 0.55, i % 3 === 0 ? 2.4 : 1.5, 0.55, x0 + i * pas, H + (i % 3 === 0 ? 1.4 : 0.95), -0.1); box(b, m, mur, lg, 0.9, 0.3, xc, H + 0.9, -0.15); box(b, m, mur, lg * 0.55, 3, d * 0.6, xc, H + 1.8, -d * 0.45); box(b, m, clair, lg * 0.55 + 0.5, 0.22, d * 0.6 + 0.5, xc, H + 3.35, -d * 0.45);
    for (let i = 0; i < nb; i++) if (i % 2 === 0) { const f = m.clone().multiply(at(x0 + (i + 0.5) * pas, H + 2, -0.5, 0.5)); b.add('enduitGris', new THREE.SphereGeometry(0.55, 12, 4, 0, 6.29, 0, 0.75).rotateX(-1.0).translate(0, 0, -0.35), f, false); b.add('fer', cyl(0.03, 0.03, 1, 0, -0.9, -0.2, 5), f, false); }
    if (rond) { // angle arrondi à balcons filants
      const cx = rond * (w / 2 - R), q = M4rond(m, cx, -R), a0 = rond > 0 ? 0 : -Math.PI / 2, part = (r1: number, h: number, y: number, mat: MatKey, solide = false) => b.add(mat, new THREE.CylinderGeometry(r1, r1, h, 12, 1, false, a0, Math.PI / 2).translate(0, y, 0), q, solide);
      const pans = (y: number, h: number, vitrine: boolean) => { for (let i = 0; i < 4; i++) { const a = a0 + ((i + 0.5) / 4) * (Math.PI / 2), d = R + 0.1; fenetres.push({ m: q.clone().multiply(at(Math.sin(a) * d, 0, Math.cos(a) * d, a)), x: 0, y, z: 0, l: 1.62, h, vitrine }); if (vitrine) b.add('brun', new THREE.BoxGeometry(0.1, h + 0.1, 0.12), q.clone().multiply(at(Math.sin(a - Math.PI / 16) * (d + 0.08), y, Math.cos(a - Math.PI / 16) * (d + 0.08), a - Math.PI / 16)), false); } };
      part(R, H + 1.4, (H + 1.4) / 2 - 0.5, mur, true); part(R + 0.05, 2.9, 1.7, 'carreau'); pans(1.65, 2.8, true); part(R + 0.9, 0.22, 4.25, clair); part(R + 0.4, 0.35, H + 0.9, clair); part(R * 0.7, 3.2, H + 2.4, mur); part(R * 0.76, 0.2, H + 4, clair);
      for (let j = 0; j < n; j++) { const y = Y0 + j * e; part(R + 0.06, 1.7, y + 1.6, 'carreau'); pans(y + 1.6, 1.66, false); for (let i = 0; i <= 4; i++) { const a = a0 + (i / 4) * (Math.PI / 2); b.add(clair, new THREE.BoxGeometry(0.16, 1.7, 0.3), q.clone().multiply(at(Math.sin(a) * (R + 0.08), y + 1.6, Math.cos(a) * (R + 0.08), a)), false); } part(R + 1, 0.2, y + 0.02, clair); part(R + 0.98, 0.5, y + 0.36, clair); part(R + 1.02, 0.07, y + 0.9, 'fonteNoire'); }
    }
  };
  const M4rond = (m: M4, x: number, z: number) => m.clone().multiply(at(x, 0, z));
  const rang = (x: number, w: number, n: number, mur: MatKey, rond: number, d = 8, e?: number) => deco(at(x, 0.05, 18.8, Math.PI), w, d, n, mur, rond, e);
  rang(25, 26, 7, 'murDeco', 1); rang(50, 24, 7, 'murDeco', 0); rang(73, 22, 6, 'murDeco', 0); rang(92, 16, 12, 'murDecoGris', 0, 11, 3);
  // Immeuble blanc et bleu, plus bas, de l'autre côté de la rue de l'est.
  deco(at(-40.2, 0.05, 42, Math.PI / 2), 18, 8, 4, 'murDeco', 0); box(b, undefined, 'storeBleu', 0.2, 0.9, 18, -40.05, 3.9, 42);
  // La tour blanche ferme la perspective : grand pignon nu, petites fenêtres et rayure bleue.
  rang(-50.4, 21, 15, 'murDeco', 0, 13, 3);
  { const g = at(-39.68, 0.05, 25.3, Math.PI / 2), H = 4.6 + 15 * 3, baies = [[-4.6, 0.9], [-2.3, 1.1], [3, 1.1], [5, 0.7]];
    b.add('murDeco', plate(rect(-6.5, 0, 6.5, H + 0.4), Array.from({ length: 15 }, (_, j) => baies.map(([x, l]) => rect(x - l / 2, 5.75 + j * 3, x + l / 2, 6.85 + j * 3))).flat(), -0.24, 0), g, false); box(b, g, 'storeBleu', 1.1, H - 5, 0.12, 0.6, H / 2 + 2.6, 0.05); for (let j = 0; j < 15; j++) { const y = 6.3 + j * 3; box(b, g, 'blanc', 1.1, 0.12, 0.16, 0.6, y + 1.3, 0.08); for (const [x, l] of baies) { const v = (j * 3 + Math.round(x) + 8) % 5; box(b, g, 'carreau', l, 1.1, 0.02, x, y, -0.19); if (v === 2) fenetres.push({ m: g, x, y, z: -0.17, l, h: 1.1, vitrine: false }); for (const q of [-1, 0, 1]) box(b, g, 'tolePale', 0.05, 1.1, 0.05, x + q * (l / 2 - 0.025), y, -0.155); for (const q of [-1, 1]) box(b, g, 'tolePale', l, 0.05, 0.05, x, y + q * 0.525, -0.155); box(b, g, 'granit', l + 0.14, 0.05, 0.34, x, y - 0.565, -0.05); if (v < 2) { const h = v ? 1.04 : 0.5; box(b, g, (j + Math.round(x)) % 3 ? 'storeGris' : 'storeBleu', l - 0.08, h, 0.03, x, y + 0.55 - h / 2, -0.11); } if ((j * 5 + Math.round(x * 2)) % 7 === 0) { box(b, g, 'enduitGris', 0.8, 0.55, 0.32, x, y - 0.95, 0.18); b.add('fonteNoire', new THREE.CircleGeometry(0.2, 16).translate(x - 0.12, y - 0.95, 0.345), g, false); } } } box(b, g, 'murDeco', 5, 4, 6, 0, H + 2.5, -8.2); }
  // Enseigne de la librairie.
  peinture(s, at(33.2, 3.95, 18.5, Math.PI), 4.2, 0.62, (c, W, H) => { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, W, H); c.fillStyle = '#1b2530'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 ${H * 0.56}px "Reem Kufi", sans-serif`; c.fillText('LIBRAIRIE', W * 0.3, H * 0.54); c.fillText('مكتبة', W * 0.76, H * 0.5); passer(c, W, H, 3); }, { px: 128 });

  square(s, det, { palmier, arbres, ombres, fenetres, lampes, banc: (m) => bancFonte(b, det, m, 'fonteNoire') });
  port(s, M, L, feux);

  const vol = mouettes(M + 44); s.extra.add(vol.objet);
  const objets = det.build().group; objets.traverse((o) => { o.castShadow = false; }); s.extra.add(objets);
  return { anime: vol.anime, ...s.finish({
    zones: [[-L, -17, L, 5.3], [X0, 14, 100, 29], [-28, 14, 16, 64], [X0, 28, -38, 52]], libres: [[-215, -40, 260, 5]], arbres, focus: [6, 8, 2],
    plan: [[[X0, ZB], [X1, ZB], [X1, 5.3], [X0, 5.3]], [[-25.4, 19.4], [8, 19.4], [8, 42.6], [-25.4, 42.6]], [[-125, -96], [125, -96], [125, -30], [-125, -30]]],
  }), proches: [{ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 }], decor: { soir: { faces: [{ cap: Math.PI, x: 17, z: 18.85, y: 25, l: 162, h: 50, saillie: 1.75 }], fenetres, lampes, feux, ombres, sol: 0.1, rang: [6, 16, 3.2], vitrines: 18.8, feuilles: [[X0, ZB + 0.5, X1, 0.5], [X0, 1.2, X1, 5.2], [-28, 14.8, X1, 18.4], [-25, 20, 8, 42]] } } };

};
