import * as THREE from 'three';
import { rng } from '../../core/math';
import { at, Builder, plate, rect, rocher, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import type { Fenetre } from '../soir';
import { mouettes } from './mouettes';
import { auto } from './auto';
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
  box(b, undefined, 'paveBleu', L * 2, 0.9, 16.2, 0, -0.35, -2.8, true);
  for (let i = -41; i <= 41; i++) { box(b, undefined, 'paveJaune', 1.05, 0.04, 10.2, i * 3.6, 0.09, -4.7); box(b, undefined, 'paveJaune', 1.05, 0.04, 3.9, i * 3.6, 0.09, 3.25); }
  box(b, undefined, 'granit', L * 2, 0.05, 0.55, 0, 0.09, 0.85); for (let x = X0 + 2; x < X1; x += 0.24) for (const z of [0.68, 0.85, 1.02]) box(det, undefined, 'betonSombre', 0.1, 0.02, 0.07, x, 0.122, z); // bande podotactile
  box(b, undefined, 'beton', L * 2, 0.7, 0.5, 0, -0.35, ZB - 0.4); box(b, undefined, 'betonSombre', L * 2, 9, 0.5, 0, -5, ZB - 0.1);
  // Trottoir d'en face, du même dallage ; la rue de l'est le coupe.
  for (const [x0, x1] of [[-64, -37.4], [-28.6, 100]]) { s.pave('paveBleu', [x0, 14.7, x1, 19], 0.07); for (let x = Math.ceil(x0 / 3.6) * 3.6 + 0.6; x < x1 - 0.6; x += 3.6) s.pave('paveJaune', [x - 0.52, 15, x + 0.52, 18.7], 0.085); }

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
  for (const i of [-4, -2, 1, 3, 5, 7]) peinture(s, at(i * pasG, 0.62, ZB + 0.18), 2, 0.84, affiche(i), { px: 150 });

  // Palmiers au tronc blanchi dans leur grille de fonte, bancs noirs tournés vers la mer.
  const arbres: [number, number, 'palmier' | 'feuillu', number][] = [];
  /** Palmier : son pied chaulé, puis une grille de fonte ou une couronne de galets peints. */
  const palmier = (x: number, z: number, e: number, grille: boolean) => {
    arbres.push([x, z, 'palmier', e]); b.add('murDeco', cyl(0.3 * e, 0.345 * e, 2.15, x, 0.06, z, 16), undefined, false); ombres.push([x, z, 3 * e, 3 * e]);
    if (!grille) { b.add('blanc', cyl(0.8, 0.95, 0.07, x, 0.07, z, 14), undefined, false); return; }
    box(b, undefined, 'fer', 1.7, 0.05, 1.7, x, 0.1, z); box(b, undefined, 'brun', 1.05, 0.06, 1.05, x, 0.105, z); if (x < X0 || x > X1) return;
    for (let q = 0; q < 20; q++) { const a = (q / 20) * Math.PI * 2; det.add('toileNoire', new THREE.BoxGeometry(0.05, 0.012, 0.24), at(x + Math.sin(a) * 0.68, 0.13, z + Math.cos(a) * 0.68, a), false); }
  };
  for (let i = 0; i < 9; i++) arbres.push([-70 + i * 19 + (i % 3) * 4, -25 - (i % 2) * 3, 'palmier', 0.85 + (i % 3) * 0.12]); // au pied du talus
  for (let i = -18; i <= 18; i++) {
    const x = i * 8 + 2; palmier(x, 3.2, i % 4 === 2 ? 1.5 : 1.08 + r() * 0.2, true); if (x < X0 || x > X1) continue;
    if (i % 2 === 0) { bancFonte(b, det, at(x + 2, 0.1, 2.4, Math.PI), 'toileNoire'); ombres.push([x + 2, 2.4, 3.1, 1.9]); }
  }
  const lampadaire = (x: number, z: number, cap: number) => {
    ombres.push([x, z, 2, 2]); const m = at(x, 0.1, z, cap), n: MatKey = 'toileNoire', p = (mat: MatKey, g: THREE.BufferGeometry, solide = false) => (solide ? b : det).add(mat, g, m, solide);
    b.add(n, cyl(0.07, 0.11, 6.4, 0, 1.2, 0, 10), m, false); p(n, cyl(0.27, 0.36, 0.35, 0, 0, 0, 8), true); p(n, cyl(0.18, 0.25, 0.95, 0, 0.35, 0, 8), true); p(n, cyl(0.24, 0.2, 0.16, 0, 1.3, 0, 8));
    for (const [y, q] of [[0.38, 0.3], [1.22, 0.23], [1.5, 0.2], [2.7, 0.13], [6.1, 0.11]]) p(n, new THREE.TorusGeometry(q, 0.03, 6, 14).rotateX(Math.PI / 2).translate(0, y, 0)); for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; p(n, boule(0.035, 0.2, 0.035, Math.cos(a) * 0.215, 0.8, Math.sin(a) * 0.215, 0, 6)); }
    p(n, boule(0.12, 0.16, 0.12, 0, 2.4, 0)); p(n, new THREE.ConeGeometry(0.07, 0.35, 8).translate(0, 7.8, 0));
    for (const [k, y, l] of [[1, 7.2, 1.9], [-1, 6.3, 1.4]]) { b.add(n, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, y - 0.9, 0), v3(0, y - 0.35, k * l * 0.35), v3(0, y, k * l * 0.75), v3(0, y - 0.08, k * l)]), 10, 0.045, 6), m, false); p(n, new THREE.TorusGeometry(0.22, 0.025, 5, 14).rotateY(Math.PI / 2).translate(0, y - 0.55, k * 0.42)); b.add(n, boule(0.24, 0.11, 0.46, 0, y - 0.1, k * (l + 0.25)), m, false); b.add('lampe', boule(0.16, 0.05, 0.32, 0, y - 0.2, k * (l + 0.25)), m, false); const t = v3(0, y - 0.28, k * (l + 0.25)).applyMatrix4(m); lampes.push([t.x, t.y, t.z]); }
  };
  for (let i = -3; i <= 5; i++) lampadaire(i * 16 + 6, 3.2, Math.PI);
  // Affiches sur les lampadaires, comme celles qui pavoisent le boulevard.
  for (const i of [-2, 0, 2, 4]) peinture(s, at(i * 16 + 6.62, 4.3, 3.2, Math.PI / 2), 0.95, 1.5, affiche(i), { px: 150 });

  // Corbeilles de béton moulé, bouches d'égout et plaques de fonte.
  for (const x of [-25, -6, 15, 38, 52, 80]) { b.add('beton', cyl(0.36, 0.27, 0.86, x, 0.1, 4.6, 16), undefined, true); det.add('beton', new THREE.TorusGeometry(0.34, 0.05, 6, 18).rotateX(Math.PI / 2).translate(x, 0.95, 4.6), undefined, false); det.add('toileNoire', cyl(0.3, 0.3, 0.01, x, 0.955, 4.6, 14), undefined, false); for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2; det.add('betonSombre', new THREE.BoxGeometry(0.2, 0.34, 0.03), at(x + Math.sin(a) * 0.32, 0.55, 4.6 + Math.cos(a) * 0.32, a), false); } ombres.push([x, 4.6, 1.3, 1.3]); }
  for (const x of [-46, -14, 18, 50, 82]) { box(det, undefined, 'fer', 0.9, 0.02, 0.4, x, 0.135, 5.75); for (let q = 0; q < 7; q++) box(det, undefined, 'toileNoire', 0.05, 0.022, 0.32, x - 0.36 + q * 0.12, 0.137, 5.75); det.add('fer', cyl(0.36, 0.36, 0.02, x + 11, 0.125, 8.3, 20), undefined, false); det.add('toileNoire', new THREE.TorusGeometry(0.33, 0.012, 4, 20).rotateX(Math.PI / 2).translate(x + 11, 0.145, 8.3), undefined, false); }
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
    const Y0 = 4.6, H = Y0 + n * e, R = 4, clair: MatKey = 'blanc', x0 = -w / 2 + (rond < 0 ? R : 0), x1 = w / 2 - (rond > 0 ? R : 0), lg = x1 - x0, xc = (x0 + x1) / 2;
    box(b, m, mur, lg, H + 1, d, xc, H / 2 - 0.5, -d / 2, true); if (rond) box(b, m, mur, R, H + 1, d - R, rond * (w / 2 - R / 2), H / 2 - 0.5, -(d + R) / 2, true);
    // Commerces : vitrines hautes entre pilastres, sous un auvent de béton.
    const nb = Math.round(lg / 4.2), pas = lg / nb; for (let i = 0; i < nb; i++) { const x = x0 + (i + 0.5) * pas, l = pas - 0.9;
      if ((i * 5 + n) % 7 === 3) { box(b, m, 'rideau', l, 3.5, 0.08, x, 1.8, 0.05); for (let q = 0; q < 14; q++) box(det, m, 'rideau', l, 0.05, 0.05, x, 0.2 + q * 0.24, 0.1); box(b, m, 'voletGris', l + 0.1, 0.34, 0.3, x, 3.55, 0.14); continue; } // fermé : rideau de fer baissé
      box(b, m, 'carreau', l, 3, 0.08, x, 1.6, 0.03); fenetres.push({ m, x, y: 1.6, z: 0.08, l, h: 3, vitrine: true }); box(b, m, 'brun', l + 0.1, 0.55, 0.16, x, 3.42, 0.08); box(b, m, 'brun', 0.07, 3, 0.12, x + l * 0.18, 1.6, 0.08); box(b, m, 'brun', l, 0.07, 0.12, x, 2.55, 0.08); box(b, m, 'granit', l + 0.1, 0.3, 0.16, x, 0.2, 0.08); box(det, m, 'laiton', 0.04, 0.5, 0.06, x + l * 0.24, 1.35, 0.17);
      // De loin en loin, un store vert à lambrequin.
      if ((i + n) % 4 === 1) { const t: MatKey = 'toileVerte'; b.add(t, new THREE.PlaneGeometry(l + 0.3, 1.25, 6, 1).rotateX(-1.05).translate(x, 3.4, 0.66), m, false); for (let q = 0, z = Math.round((l + 0.3) / 0.36); q < z; q++) b.add(t, new THREE.CircleGeometry(0.18, 6, Math.PI, Math.PI).scale(1, 1.25, 1).translate(x + ((q + 0.5) / z - 0.5) * (l + 0.3), 3.08, 1.21), m, false); }
    }
    for (let i = 0; i <= nb; i++) box(b, m, mur, 0.6, 4.2, 0.24, x0 + i * pas, 2, 0.06); box(b, m, clair, lg, 0.3, 1.15, xc, 4.35, 0.5);
    // Balcon filant du premier étage, et pilastres gris montant de fond en comble.
    for (const h of [0.55, 0.95]) box(b, m, 'toileNoire', lg, 0.045, 0.045, xc, Y0 - 0.1 + h, 1.02); for (let q = 0, k = Math.round(lg / 1.4); q <= k; q++) box(b, m, 'toileNoire', 0.04, 0.95, 0.04, x0 + 0.03 + (q / k) * (lg - 0.06), Y0 + 0.37, 1.02);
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
        if (i % 6 === 3) { b.add('pilastre', new THREE.CylinderGeometry(0.56, 0.56, 0.14, 20).rotateX(Math.PI / 2).translate(x, y + 1.6, 0.04), m, false); b.add('carreau', new THREE.CylinderGeometry(0.45, 0.45, 0.16, 20).rotateX(Math.PI / 2).translate(x, y + 1.6, 0.05), m, false); continue; }
        box(b, m, 'pilastre', pas * 0.62 + 0.24, 1.84, 0.1, x, y + 1.6, 0.03); box(b, m, 'carreau', pas * 0.62, 1.6, 0.1, x, y + 1.6, 0.06); if (store > 2) fenetres.push({ m, x, y: y + 1.6, z: 0.12, l: pas * 0.62, h: 1.6, vitrine: false }); box(b, m, clair, 0.08, 1.6, 0.1, x, y + 1.6, 0.09);
        const h = (i * 13 + j * 7 + n * 3) % 11, proche = j < 5;
        if (h < 4 && i < nb - 1) { const cx = x + pas / 2, cy = y + 1.15; box(b, m, 'enduitGris', 0.86, 0.6, 0.34, cx, cy, 0.3); b.add('toileNoire', new THREE.CircleGeometry(0.22, 12).translate(cx - 0.13, cy, 0.475), m, false); if (proche) { for (const q of [0.08, 0.15, 0.22]) det.add('voletGris', new THREE.TorusGeometry(q, 0.008, 4, 12).translate(cx - 0.13, cy, 0.485), m, false); for (const q of [-0.3, 0.3]) box(det, m, 'fer', 0.04, 0.04, 0.4, cx + q, cy - 0.33, 0.25); det.add('voletGris', cyl(0.02, 0.02, 1.1, cx + 0.36, cy - 1.4, 0.13, 5), m, false); } }
        if (arrondi && j && h > 4 && proche) for (let q = 0; q < 3; q++) { const px = x + (q - 1) * 0.62, pz = 1.22 - Math.abs(q - 1) * 0.2; det.add('ocreRouge', cyl(0.13, 0.1, 0.22, px, y + 0.98, pz, 8), m, false); det.add(q === 1 ? 'verdure' : 'buis', rocher(0.24, 0.26, 0.22, i * 31 + j * 7 + q, 1), m.clone().multiply(at(px, y + 1.32, pz)), false); }
        if (store < 4) { const v: MatKey = store === 2 ? 'enduitGris' : 'voletBleu', h = store < 3 ? 1.56 : 0.75; box(b, m, v, pas * 0.62, h, 0.1, x, y + 2.4 - h / 2, 0.11); if (proche) for (let q = 1; q < h / 0.26; q++) box(det, m, 'pilastre', pas * 0.62, 0.02, 0.02, x, y + 2.4 - q * 0.26, 0.165); }
        if (arrondi && j) { const c = (r1: number, h: number, yy: number, mat: MatKey, ouvert = false) => b.add(mat, new THREE.CylinderGeometry(r1, r1, h, 14, 1, ouvert, -Math.PI / 2, Math.PI).scale(1, 1, 0.62).translate(x, yy, 0), m, false); c(pas * 0.56, 0.2, y + 0.02, clair); c(pas * 0.55, 0.62, y + 0.4, clair); c(pas * 0.57, 0.08, y + 1.02, 'pilastre'); }
        else if (j === n - 1 || (j % 3 === 2 && i % 3 === 0)) { box(b, m, clair, pas * 0.9, 0.16, 0.95, x, y + 0.02, 0.47); for (const h of [0.45, 0.95]) box(b, m, 'toileNoire', pas * 0.9, 0.05, 0.05, x, y + h, 0.92); for (let q = 0; q <= 6; q++) box(b, m, 'toileNoire', 0.035, 0.95, 0.035, x + (q / 6 - 0.5) * pas * 0.9, y + 0.5, 0.92); }
      }
    }
    // Pignons : petites fenêtres de service, l'une au-dessus de l'autre, et leur descente d'eau.
    for (const k of [-1, 1]) { if (n > 12 && k < 0) continue; const coin = k === rond, g = m.clone().multiply(at(k * (w / 2), 0, coin ? -(d + R) / 2 : -d / 2, (k * Math.PI) / 2)); for (let j = 0; j < n; j++) for (const q of coin ? [0] : [-d * 0.24, d * 0.2]) { const y = Y0 + j * e + 1.7; box(b, g, clair, 0.96, 1.16, 0.06, q, y, 0.02); box(b, g, 'granit', 1.1, 0.07, 0.16, q, y - 0.6, 0.06); fenetres.push({ m: g, x: q, y, z: 0.055, l: 0.76, h: 0.96, vitrine: false }); } b.add('voletGris', cyl(0.05, 0.05, H, coin ? 1.2 : d * 0.38, 0.1, 0.08, 6), g, false); }
    // Couronnement : corniche, pilastres montants et attique en retrait.
    box(b, m, clair, lg + 0.4, 0.3, 0.8, xc, H + 0.4, 0.2); for (let i = 0; i <= nb; i++) box(b, m, mur, 0.55, i % 3 === 0 ? 2.4 : 1.5, 0.55, x0 + i * pas, H + (i % 3 === 0 ? 1.4 : 0.95), -0.1); box(b, m, mur, lg, 0.9, 0.3, xc, H + 0.9, -0.15); box(b, m, mur, lg * 0.55, 3, d * 0.6, xc, H + 1.8, -d * 0.45); box(b, m, clair, lg * 0.55 + 0.5, 0.22, d * 0.6 + 0.5, xc, H + 3.35, -d * 0.45);
    for (let i = 0; i < nb; i++) if (i % 2 === 0) { const f = m.clone().multiply(at(x0 + (i + 0.5) * pas, H + 2, -0.5, 0.5)); b.add('enduitGris', new THREE.SphereGeometry(0.55, 12, 4, 0, 6.29, 0, 0.75).rotateX(-1.0).translate(0, 0, -0.35), f, false); b.add('fer', cyl(0.03, 0.03, 1, 0, -0.9, -0.2, 5), f, false); }
    if (rond) { // angle arrondi à balcons filants
      const cx = rond * (w / 2 - R), q = M4rond(m, cx, -R), a0 = rond > 0 ? 0 : -Math.PI / 2, part = (r1: number, h: number, y: number, mat: MatKey, solide = false) => b.add(mat, new THREE.CylinderGeometry(r1, r1, h, 12, 1, false, a0, Math.PI / 2).translate(0, y, 0), q, solide);
      const pans = (y: number, h: number, vitrine: boolean) => { for (let i = 0; i < 4; i++) { const a = a0 + ((i + 0.5) / 4) * (Math.PI / 2), d = R + 0.1; fenetres.push({ m: q.clone().multiply(at(Math.sin(a) * d, 0, Math.cos(a) * d, a)), x: 0, y, z: 0, l: 1.62, h, vitrine }); if (vitrine) b.add('brun', new THREE.BoxGeometry(0.1, h + 0.1, 0.12), q.clone().multiply(at(Math.sin(a - Math.PI / 16) * (d + 0.08), y, Math.cos(a - Math.PI / 16) * (d + 0.08), a - Math.PI / 16)), false); } };
      part(R, H + 1.4, (H + 1.4) / 2 - 0.5, mur, true); part(R + 0.05, 2.9, 1.7, 'carreau'); pans(1.65, 2.8, true); part(R + 0.9, 0.22, 4.25, clair); part(R + 0.4, 0.35, H + 0.9, clair); part(R * 0.7, 3.2, H + 2.4, mur); part(R * 0.76, 0.2, H + 4, clair);
      for (let j = 0; j < n; j++) { const y = Y0 + j * e; part(R + 0.06, 1.7, y + 1.6, 'carreau'); pans(y + 1.6, 1.66, false); for (let i = 0; i <= 4; i++) { const a = a0 + (i / 4) * (Math.PI / 2); b.add(clair, new THREE.BoxGeometry(0.16, 1.7, 0.3), q.clone().multiply(at(Math.sin(a) * (R + 0.08), y + 1.6, Math.cos(a) * (R + 0.08), a)), false); } part(R + 1, 0.2, y + 0.02, clair); part(R + 0.98, 0.5, y + 0.36, clair); part(R + 1.02, 0.07, y + 0.9, 'toileNoire'); }
    }
  };
  const M4rond = (m: M4, x: number, z: number) => m.clone().multiply(at(x, 0, z));
  const rang = (x: number, w: number, n: number, mur: MatKey, rond: number, d = 8, e?: number) => deco(at(x, 0.05, 18.8, Math.PI), w, d, n, mur, rond, e);
  rang(25, 26, 7, 'murDeco', 1); rang(50, 24, 7, 'murDeco', 0); rang(73, 22, 6, 'murDeco', 0); rang(92, 16, 12, 'murDecoGris', 0, 11, 3);
  // Immeuble blanc et bleu, plus bas, de l'autre côté de la rue de l'est.
  deco(at(-40.2, 0.05, 42, Math.PI / 2), 18, 8, 4, 'murDeco', 0); box(b, undefined, 'voletBleu', 0.2, 0.9, 18, -40.05, 3.9, 42);
  // La tour blanche ferme la perspective : grand pignon nu, petites fenêtres et rayure bleue.
  rang(-50.4, 21, 15, 'murDeco', 0, 13, 3);
  { const g = at(-39.9, 0.05, 25.3, Math.PI / 2), H = 4.6 + 15 * 3; box(b, g, 'voletBleu', 1.1, H - 5, 0.12, 0.6, H / 2 + 2.6, 0.05); for (let j = 0; j < 15; j++) { const y = 6.3 + j * 3; box(b, g, 'blanc', 1.1, 0.12, 0.16, 0.6, y + 1.3, 0.08); for (const [x, l] of [[-4.6, 0.9], [-2.3, 1.1], [3, 1.1], [5, 0.7]]) { box(b, g, 'pilastre', l + 0.16, 1.26, 0.06, x, y, 0.02); box(b, g, (j * 3 + Math.round(x)) % 4 ? 'carreau' : 'voletBleu', l, 1.1, 0.08, x, y, 0.03); } } box(b, g, 'murDeco', 5, 4, 6, 0, H + 2.5, -8); }
  // Enseigne de la librairie.
  peinture(s, at(33.2, 3.95, 18.5, Math.PI), 4.2, 0.62, (c, W, H) => { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, W, H); c.fillStyle = '#1b2530'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 ${H * 0.56}px "Reem Kufi", sans-serif`; c.fillText('LIBRAIRIE', W * 0.3, H * 0.54); c.fillText('مكتبة', W * 0.76, H * 0.5); }, { px: 128 });

  square(s, det, { palmier, arbres, ombres, fenetres, lampes, banc: (m) => bancFonte(b, det, m, 'toileNoire') });
  port(s, M, L, feux);

  const vol = mouettes(M + 44); s.extra.add(vol.objet);
  const objets = det.build().group; objets.traverse((o) => { o.castShadow = false; }); s.extra.add(objets);
  return { anime: vol.anime, ...s.finish({
    zones: [[-L, -17, L, 5.3], [X0, 14, 100, 29], [-28, 14, 16, 64], [X0, 28, -38, 52]], libres: [[-215, -40, 260, 5]], arbres, focus: [6, 8, 2],
    plan: [[[X0, ZB], [X1, ZB], [X1, 5.3], [X0, 5.3]], [[-25.4, 19.4], [8, 19.4], [8, 42.6], [-25.4, 42.6]], [[-125, -96], [125, -96], [125, -30], [-125, -30]]],
  }), proches: [{ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 }], decor: { soir: { faces: [{ cap: Math.PI, x: 17, z: 18.85, y: 25, l: 162, h: 50, saillie: 1.75 }], fenetres, lampes, feux, ombres, sol: 0.1, rang: [6, 16, 3.2], vitrines: 18.8, feuilles: [[X0, ZB + 0.5, X1, 0.5], [X0, 1.2, X1, 5.2], [-28, 14.8, X1, 18.4], [-25, 20, 8, 42]] } } };

};
