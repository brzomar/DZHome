import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../../core/math';
import { archBand, at, horseshoe, plate, rect, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { peinture } from './outils';

const TOUR = Math.PI * 2;
/** Rayons : piste, premier gradin, gradins de béton ajoutés, mur de moellons, façade et rive haute. */
const PISTE = 15.4, R0 = 17.4, PAS = 0.84, BAS = 12, H = 0.42, HAUT = 8, HH = 0.66, R = 33, RF = 33.7, PASSAGE = 2.2;
const RC = R0 + 0.6 + BAS * PAS, YC = 1.5 + BAS * H, RB = RC + 1.6, YB = YC + 1.6, RIVE = RB + HAUT * PAS, YR = YB + HAUT * HH, MUR = 8.9;

export const arenes: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, r = rng(47);
  /** Portion d'anneau autour de la piste, l'angle 0 étant l'entrée (+z) ; la face visible est à gauche du trait. */
  const arc = (mat: MatKey, r0: number, y0: number, r1: number, y1: number, a0: number, a1: number, solid = true, pas = TOUR / 72) => {
    const n = Math.max(1, Math.round((a1 - a0) / pas));
    b.add(mat, new THREE.LatheGeometry([new THREE.Vector2(r0, y0), new THREE.Vector2(r1, y1)], n, a0, a1 - a0), undefined, solid);
  };
  /** Anneau complet, ouvert de `trou` de part et d'autre de l'entrée. */
  const anneau = (mat: MatKey, r0: number, y0: number, r1: number, y1: number, trou = 0, solid = true, pas?: number) => {
    const g = trou ? Math.asin(trou / ((r0 + r1) / 2)) : 0;
    arc(mat, r0, y0, r1, y1, g, TOUR - g, solid, pas);
  };
  const bloc = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, m?: THREE.Matrix4, solid = false) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solid);

  // --- Sols : sable de la piste, trottoir dallé et rue ------------------------------
  const COUR = 48;
  s.pave('piste', [-18, -18, 18, 34], 0.1, (x, z) => Math.hypot(x, z) < 18.4 || Math.abs(x) < 2.6);
  const couronne = (q1: number, a0: number, a1: number) => { // dallage en anneau, drapé sur le terrain
    const g = new THREE.RingGeometry(32, q1, Math.round((a1 - a0) / 0.05), 8, a0 - Math.PI / 2, a1 - a0).rotateX(-Math.PI / 2), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, s.sol(p.getX(i), p.getZ(i)) + 0.1);
    g.computeVertexNormals(); b.add('dallePale', g, undefined, false);
  };
  couronne(COUR, -0.92, 0.92); couronne(39, 0.92, TOUR - 0.92);
  s.pave('bitume', [-38, 26, 38, 60], 0.05, (x, z) => Math.hypot(x, z) > COUR - 1.4);
  for (let i = 0; i < 44; i++) { const a = -0.88 + (i + 0.5) * 0.04, x = Math.sin(a) * COUR, z = Math.cos(a) * COUR; if (Math.abs(x) < 38) b.add(i % 2 ? 'rougeUse' : 'blanc', new THREE.BoxGeometry(1.93, 0.36, 0.28), at(x, s.sol(x, z) + 0.05, z, a), false); }

  // --- Barrière blanche, refuges et gradins d'origine -------------------------------
  anneau('blanc', PISTE, 1.4, PISTE, 0, 2); anneau('blanc', PISTE + 0.16, 0, PISTE + 0.16, 1.4, 2); anneau('enduitGris', PISTE + 0.2, 1.41, PISTE - 0.04, 1.41, 2);
  for (let i = 0; i < 32; i++) { // panneaux et portillons
    const a = ((i + 0.5) / 32) * TOUR, m = at(0, 0, 0, a); if (Math.cos(a) > 0.98) continue;
    bloc('enduitGris', 0.09, 1.36, 0.04, 1.5, 0.7, PISTE - 0.02, m);
    if (i % 8 === 4) { bloc('toileNoire', 0.95, 1.3, 0.04, 0, 0.65, PISTE - 0.02, m); for (const k of [-1, 1]) bloc('blanc', 0.14, 1.75, 0.2, k * 0.55, 0.87, PISTE - 0.06, m); }
  }
  let haut = 1.5;
  anneau('blanc', R0, haut, R0, 0, PASSAGE); anneau('beton', R0 + 0.6, haut, R0, haut, PASSAGE);
  for (let i = 0; i < BAS; i++) {
    const q = R0 + 0.6 + i * PAS, y = haut + H, trou = y < 4.1 ? PASSAGE : 0;
    if (!trou && haut < 4.1) { b.box('creme', PASSAGE * 2 + 0.6, y - 3.7, 0.5, 0, (y + 3.7) / 2, q + 0.25); b.box('beton', PASSAGE * 2 + 0.6, 0.2, R - q, 0, 3.7, (R + q) / 2); }
    // Secteurs repeints, visibles sur la vue aérienne : gradins blanchis, puis rougis.
    const g = trou ? Math.asin(trou / q) : 0, parts: [MatKey, MatKey, number, number][] = i < 6
      ? [['betonSombre', 'enduitGris', g, 3.4], ['beton', 'blanc', 3.4, 4.9], ['ocreRouge', 'gradinRouge', 4.9, 5.75], ['betonSombre', 'enduitGris', 5.75, TOUR - g]]
      : [['betonSombre', 'enduitGris', g, TOUR - g]];
    for (const [marche, siege, a0, a1] of parts) { arc(marche, q, y, q, haut, a0, a1); arc(siege, q + PAS, y, q, y, a0, a1); }
    if (trou) for (const k of [-1, 1]) b.box('creme', 0.4, y, PAS + 0.02, k * (PASSAGE + 0.2), y / 2, q + PAS / 2);
    haut = y;
  }
  for (const k of [-1, 1]) { b.box('creme', 0.4, 3.8, R - 22, k * (PASSAGE + 0.2), 1.9, (R + 22) / 2); b.box('creme', 0.4, 1.5, 0.8, k * (PASSAGE + 0.2), 0.75, R0 + 0.3); }

  // --- Galerie, bandeau peint et gradins de béton en surplomb -----------------------
  anneau('beton', RB, YC, RC, YC);
  for (const [t, a0, a1] of [['bandeVerte', 0, 2.5], ['rouge', 2.5, 4], ['bandeVerte', 4, TOUR]] as [MatKey, number, number][]) { arc(t, RB, YB - 0.2, RB, YC, a0, a1); arc('blanc', RB, YB, RB, YB - 0.2, a0, a1); }
  for (let i = 0; i < HAUT; i++) {
    const q = RB + i * PAS, y = YB + i * HH;
    anneau('enduitGris', q + PAS, y, q, y); if (i < HAUT - 1) anneau('betonSombre', q + PAS, y + HH, q + PAS, y);
  }
  const Y = YR - HH, FIN = TOUR / 44, r2 = RIVE + 0.35, sous = (q: number) => YB - HH - 0.24 + ((q - RB) * HH) / PAS;
  anneau('beton', RIVE, Y + 1, RIVE, Y); anneau('beton', r2, Y + 1, RIVE, Y + 1, 0, true, FIN); anneau('beton', r2, Y - 0.24, r2, Y + 1, 0, true, FIN); anneau('betonSombre', RIVE, Y - 0.24, r2, Y - 0.24, 0, true, FIN);
  for (let i = 0; i < HAUT; i++) { const q = RB + i * PAS + 0.14, y = YB + i * HH - 0.24; anneau('betonSombre', q, y, q + PAS, y, 0, false, FIN); if (i) anneau('betonSombre', q, y - HH, q, y, 0, false, FIN); }

  // Escaliers rayonnants à demi-marches, jusqu'au dernier rang, et bouches d'accès.
  for (let k = 0; k < 8; k++) {
    const m = at(0, 0, 0, Math.PI / 8 + (k * Math.PI) / 4), marche = (y0: number, h: number, d: number, z: number) => bloc('chaux', 1.4, h, d, 0, y0 + h / 2, z, m, true);
    // Les deux premières marches débordent : le couloir est étroit, on les aborde de côté.
    for (let i = 0; i < 3; i++) marche(0, 1.5 - i * 0.3, 0.26, R0 - 0.13 - i * 0.26);
    for (const [l, h, d] of [[2.4, 0.6, 1.04], [3.4, 0.3, 1.3]]) bloc('chaux', l, h, d, 0, h / 2, R0 - d / 2, m, true);
    for (let i = 0; i < BAS; i++) marche(1.5 + i * H, H / 2, 0.4, R0 + 0.6 + i * PAS - 0.2);
    for (let i = 0; i < 4; i++) marche(YC, 1.6 - (i + 1) * 0.32, 0.32, RB - 0.16 - i * 0.32);
    for (let i = 1; i < HAUT; i++) marche(YB + (i - 1) * HH, HH / 2, 0.4, RB + i * PAS - 0.2);
  }
  for (const [a, t] of [[0.95, 'creme'], [2.1, 'creme'], [Math.PI, 'creme'], [4.3, 'murCitron'], [5.35, 'creme']] as [number, MatKey][]) {
    const m = at(0, 0, 0, a), y = 3.6, z = 23.6;
    for (const k of [-1, 1]) bloc(t, 0.25, 2.5, 2.7, k * 1.05, y + 1.05, z + 1.35, m, true); bloc(t, 2.35, 0.2, 2.8, 0, y + 2.35, z + 1.35, m, true); bloc('toileNoire', 1.9, 2.2, 0.1, 0, y + 1.1, z + 0.5, m, true);
  }

  // --- Mur circulaire de moellons, oculi et consoles de béton -----------------------
  const mur = new THREE.LatheGeometry([new THREE.Vector2(R + 0.25, -1), new THREE.Vector2(R, MUR - 0.35)], 96, 0.09, TOUR - 0.18), uv = mur.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 44, uv.getY(i) * 2);
  b.add('moellon', mur, undefined, true, true);
  const cordon = (mat: MatKey, y: number, h: number, e: number) => { anneau(mat, R + e, y, R + e, y + h, 5, false); anneau(mat, R + e, y + h, R, y + h, 5, false); anneau(mat, R, y, R + e, y, 5, false); };
  cordon('moellon', 5.4, 0.16, 0.24); cordon('sable', MUR - 0.4, 0.4, 0.2); anneau('beton', R + 0.2, MUR, RB, MUR, 0, false);
  for (let i = 0; i < 44; i++) {
    const m = at(0, 0, 0, (i + 0.5) * FIN);
    b.add('beton', plate([[R - 1.2, sous(R - 1.2) + 0.1], [R - 0.55, MUR], [R + 0.15, MUR], [R + 0.3, MUR + 0.45], [r2 - 0.12, Y - 0.55], [r2 - 0.12, Y - 0.1], [RIVE - 0.3, Y - 0.2]], [], -0.19, 0.19).rotateY(-Math.PI / 2), m, false);
    bloc('beton', 0.46, 1.2, 0.5, 0, MUR + 0.5, R - 0.2, m);
  }
  // Pan maçonné au-dessus de l'entrée, entre deux consoles : une travée, dans l'axe de la porte.
  for (const [q0, y0, q1, y1] of [[R + 0.12, MUR, R + 0.12, sous(R) - 0.15], [R + 0.12, sous(R) - 0.15, RIVE + 0.1, Y - 0.4]]) b.add('sable', new THREE.LatheGeometry([new THREE.Vector2(q0, y0), new THREE.Vector2(q1, y1)], 1, -FIN / 2, FIN), undefined, false);
  for (let i = 0; i < 54; i++) {
    const a = ((i + 0.5) / 54) * TOUR; if (Math.cos(a) > 0.957) continue;
    const m = at(0, 0, 0, a);
    b.add('toileNoire', new THREE.CircleGeometry(0.56, 24).translate(0, 6.95, R + 0.1), m, false); b.add('moellon', new THREE.TorusGeometry(0.62, 0.09, 6, 24).translate(0, 6.95, R + 0.09), m, false);
    for (const t of [-0.26, 0, 0.26]) { bloc('fer', 0.03, 0.98, 0.03, t, 6.95, R + 0.13, m); bloc('fer', 0.98, 0.03, 0.03, 0, 6.95 + t, R + 0.13, m); }
  }
  // Portail latéral à encadrement mauve, petite porte jaune et baie murée.
  { const m = at(0, 0, R + 0.2, 0).premultiply(at(0, 0, 0, 0.98)), e = horseshoe(4, -0.2, 3, 1.001), p = horseshoe(2.7, -0.2, 3, 1.001);
    b.add('roseVif', archBand(e, p, -0.3, 0.16), m, false); b.add('fonte', plate(p, [], -0.1, 0.02), m, false); for (let i = -4; i < 5; i++) bloc('fer', 0.04, 3, 0.05, i * 0.3, 1.5, 0.04, m); bloc('roseVif', 0.5, 0.75, 0.24, 0, 4.7, 0.1, m); }
  { const m = at(0, 0, R + 0.2, 0).premultiply(at(0, 0, 0, 0.3)); b.add('murCitron', plate([[-0.85, -0.2], [-0.85, 2.7], [0.85, 2.7], [0.85, -0.2]], [rect(-0.5, -0.1, 0.5, 2.2)], -0.2, 0.12), m, false); bloc('toileNoire', 1, 2.3, 0.05, 0, 1.05, 0.02, m); bloc('fonte', 0.45, 2.2, 0.05, -0.27, 1.1, 0.06, m); }
  bloc('sable', 1.1, 2.3, 0.08, 0, 1.1, R + 0.24, at(0, 0, 0, -0.3));

  // --- Façade jaune et rose, cintrée comme le mur -----------------------------------
  /** Enroule une pièce dessinée à plat (x le long du mur, z vers la rue). */
  const cintre = (mat: MatKey, geo: THREE.BufferGeometry, solid = false) => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) / RF, q = RF + p.getZ(i); p.setXYZ(i, Math.sin(a) * q, p.getY(i), Math.cos(a) * q); }
    g.computeVertexNormals(); b.add(mat, g, undefined, solid);
  };
  const boite = (mat: MatKey, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid = false) => cintre(mat, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, Math.max(1, Math.ceil((x1 - x0) / 1.7)), 1, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), solid);
  const ETAGE = 3.62, CORN = 7, L = 8.75;
  const fen = (x: number, y: number): P2[] => rect(x - 0.62, y, x + 0.62, y + 2.05);
  for (const k of [-1, 1]) {
    for (const [mat, y0, y1, y] of [['murCitron', 0, ETAGE, 1], ['murSafran', ETAGE, CORN, 4.35]] as [MatKey, number, number, number][]) {
      const rose: MatKey = y0 ? 'roseVif' : 'rosePale';
      for (const [x0, x1, x] of [[1.75, 5.25, 3.7], [5.25, L, 7.1]]) {
        cintre(mat, plate(rect(Math.min(k * x0, k * x1), y0, Math.max(k * x0, k * x1), y1), [fen(k * x, y)], -0.8, 0), true);
        const c = k * x, f0 = y0 ? 0.24 : 0.2; cintre(rose, plate(rect(c - 0.62 - f0, y - 0.2, c + 0.62 + f0, y + 2.05 + f0), [fen(c, y)], -0.2, 0.09));
        boite(rose, c - 0.95, c + 0.95, y - 0.22, y - 0.08, 0, 0.18); boite('carreau', c - 0.62, c + 0.62, y, y + 2.05, -0.4, -0.3);
        if (y0) { for (let i = 0; i < 5; i++) boite('brun', c - 0.5 + i * 0.25 - 0.02, c - 0.48 + i * 0.25 + 0.02, y, y + 2.05, -0.14, -0.1); for (let i = 1; i < 6; i++) boite('brun', c - 0.62, c + 0.62, y + i * 0.34 - 0.02, y + i * 0.34 + 0.02, -0.14, -0.1); }
        else for (let i = -3; i < 7; i++) for (const d of [-1, 1]) { // grille à losanges
          const y2 = y + i * 0.34, pts: P2[] = [], n = 8; for (let q = 0; q <= n; q++) { const t = q / n, v = y2 + t * 1.24; if (v >= y && v <= y + 2.05) pts.push([c + d * (t - 0.5) * 1.24, v]); }
          if (pts.length > 1) { const [p, q] = [pts[0], pts[pts.length - 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); cintre('beton', new THREE.BoxGeometry(l, 0.03, 0.03).rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.12)); }
        }
      }
      // Chaînes de refend, une assise sur deux en saillie.
      for (const [x, w, e] of [[1.95, 0.62, 0.14], [5.28, 0.46, 0.1], [L - 0.22, 0.5, 0.1]]) {
        boite(rose, k * x - w / 2, k * x + w / 2, y0, y1, -0.05, e); const n = 9, h = (y1 - y0) / n;
        for (let i = 0; i < n; i++) boite(rose, k * x - w / 2 - 0.02, k * x + w / 2 + 0.02, y0 + i * h + 0.025, y0 + (i + 1) * h - 0.025, -0.05, e + 0.05);
      }
    }
    boite('rosePale', Math.min(k * 1.6, k * (L + 0.12)), Math.max(k * 1.6, k * (L + 0.12)), -0.4, 0.72, -0.2, 0.22, true);
    // Attique : panneaux jaunes au centre, moellons au-delà.
    boite('murSafran', Math.min(k * 1.7, k * 5.3), Math.max(k * 1.7, k * 5.3), CORN, MUR - 0.1, -0.8, 0); for (const [x, w] of [[1.95, 0.5], [5.28, 0.46]]) for (let i = 0; i < 5; i++) boite('roseVif', k * x - w / 2, k * x + w / 2, CORN + 0.2 + i * 0.33, CORN + 0.49 + i * 0.33, -0.05, 0.12);
  }
  boite('murSafran', -1.75, 1.75, CORN, MUR - 0.1, -0.8, 0);
  boite('rosePale', -L - 0.15, L + 0.15, ETAGE - 0.16, ETAGE, -0.1, 0.26); boite('roseVif', -L - 0.2, L + 0.2, ETAGE, ETAGE + 0.12, -0.1, 0.34);
  boite('roseVif', -L - 0.15, L + 0.15, CORN - 0.16, CORN, -0.1, 0.26); boite('roseVif', -L - 0.25, L + 0.25, CORN, CORN + 0.14, -0.7, 0.42);
  boite('roseVif', -5.6, 5.6, MUR - 0.24, MUR - 0.1, -0.7, 0.26); boite('roseVif', -5.7, 5.7, MUR - 0.1, MUR + 0.04, -0.7, 0.38);
  // Travée d'entrée : porte de fer, grand arc grillagé et clef.
  const YA = 4.55, baie = horseshoe(2.95, ETAGE + 0.12, YA, 1.001);
  cintre('murSafran', plate(rect(-1.75, ETAGE, 1.75, CORN), [horseshoe(2.95, ETAGE + 0.02, YA, 1.001)], -0.8, 0), true); b.box('rosePale', 3.6, 0.36, 0.9, 0, 3.47, RF - 0.42);
  for (const k of [-1, 1]) b.box('rosePale', 0.5, 3.4, 1.4, k * 1.76, 1.7, RF - 0.75); cintre('roseVif', plate([[-0.2, 6.02], [-0.32, CORN - 0.1], [0.32, CORN - 0.1], [0.2, 6.02]], [], 0, 0.14));
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const y = 4.1 + i * 0.72, x = y < YA ? 1.5 : Math.sqrt(Math.max(0, 2.3 - (y - YA) ** 2)); boite('roseVif', Math.min(k * x, k * 1.7), Math.max(k * x, k * 1.7), y, y + 0.03, 0, 0.012); }
  cintre('carreau', plate(baie, [], -0.62, -0.55)); for (let i = -6; i < 7; i++) { const x = i * 0.225, h = Math.sqrt(1.475 ** 2 - x * x) + YA - ETAGE - 0.12; boite('brun', x - 0.025, x + 0.025, ETAGE + 0.1, ETAGE + 0.1 + h, -0.3, -0.25); }
  boite('brun', -1.47, 1.47, ETAGE + 0.1, ETAGE + 0.72, -0.27, -0.22); for (const y of [0.75, 1.15, 1.55, 1.95]) { const h = ETAGE + y, x = h < YA ? 1.47 : Math.sqrt(1.475 ** 2 - (h - YA) ** 2); boite('brun', -x, x, h, h + 0.05, -0.31, -0.24); }
  // Vantaux de fer forgé, repliés contre les piédroits.
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = 256; cv.height = 560; c.fillStyle = '#16332d'; c.fillRect(0, 0, 256, 560); c.strokeStyle = '#41695d'; c.lineCap = 'round';
  c.lineWidth = 9; c.strokeRect(10, 10, 236, 540); for (const y of [90, 250, 420]) { c.beginPath(); c.moveTo(10, y); c.lineTo(246, y); c.stroke(); }
  c.lineWidth = 5; for (let x = 34; x < 240; x += 24) { c.beginPath(); c.moveTo(x, 10); c.lineTo(x, 550); c.stroke(); } c.lineWidth = 7; for (const y of [50, 170, 335, 485]) for (const k of [-1, 1]) for (const [q, d] of [[36, 0], [76, 26]]) { c.beginPath(); c.arc(128 + k * q, y - d, 21, 0, 5); c.stroke(); c.beginPath(); c.arc(128 + k * q, y + d, 21, 2, 7); c.stroke(); }
  const fer = new THREE.CanvasTexture(cv); fer.colorSpace = THREE.SRGBColorSpace; fer.anisotropy = 8;
  for (const [k, a] of [[-1, 1.12], [1, 1.4]]) { const g = new THREE.Mesh(new THREE.BoxGeometry(1.48, 3.25, 0.07).translate(-k * 0.74, 1.63, 0), new THREE.MeshStandardMaterial({ map: fer, roughness: 0.6, metalness: 0.25 })); g.applyMatrix4(at(k * 1.49, 0, RF - 0.5, -k * a)); g.castShadow = true; s.extra.add(g); }

  // Mosaïque « Nouvelles Arènes » : lettres grises, volutes ocre.
  peinture(s, at(0, (CORN + MUR) / 2 + 0.03, RF + 0.05), 3.3, 1.32, (q, W, Hh) => {
    q.fillStyle = '#d9c8a2'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#c1924f'; q.beginPath(); q.roundRect(14, 14, W - 28, Hh - 28, 40); q.fill(); q.fillStyle = '#e4dcc6'; q.beginPath(); q.roundRect(34, 52, W - 68, Hh - 104, 60); q.fill();
    q.strokeStyle = '#7f8790'; q.lineWidth = 6; q.stroke(); q.strokeStyle = '#ead9ae'; q.lineWidth = 7; for (const x of [0.16, 0.34, 0.5, 0.66, 0.84]) for (const y of [32, Hh - 32]) for (const k of [-1, 1]) { q.beginPath(); q.arc(W * x + k * 17, y, 12, 0, 5.2); q.stroke(); }
    q.strokeStyle = '#c1924f'; for (const k of [-1, 1]) { const x = W / 2 + k * (W / 2 - 62); q.beginPath(); q.arc(x, Hh / 2, 22, 0, 5.4); q.stroke(); q.beginPath(); q.arc(x + k * 4, Hh / 2 - 38, 13, 0, 5); q.stroke(); q.beginPath(); q.arc(x + k * 4, Hh / 2 + 38, 13, 1, 6); q.stroke(); }
    q.textAlign = 'center'; q.font = `800 ${Hh * 0.3}px "Josefin Sans Variable", "Figtree Variable", sans-serif`; const t = 'NOUVELLES ARÈNES'; q.save(); q.translate(W / 2, Hh * 0.6); q.scale((W * 0.7) / q.measureText(t).width, 1.15); q.fillStyle = '#59626d'; q.fillText(t, 0, 0); q.restore();
    q.strokeStyle = 'rgb(90 80 60 / .3)'; q.lineWidth = 1; for (let x = 0; x < W; x += 9) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, Hh); q.stroke(); } for (let y = 0; y < Hh; y += 9) { q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); }
  }, { px: 260 });
  boite('roseVif', -1.75, 1.75, CORN + 0.14, CORN + 0.22, 0, 0.1);
  // Lanternes de fer de part et d'autre de la porte et aux angles de la façade.
  for (const k of [-1, 1]) for (const [x, y] of [[2.45, 2.75], [L - 0.95, 2.75]]) { boite('fer', k * x - 0.02, k * x + 0.02, y + 0.42, y + 0.46, 0, 0.42); boite('lampe', k * x - 0.12, k * x + 0.12, y, y + 0.34, 0.28, 0.52); boite('fer', k * x - 0.17, k * x + 0.17, y + 0.34, y + 0.42, 0.23, 0.57); }
  // Drapeau au-dessus de la porte.
  const hampe = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, 3.7, RF + 0.1), new THREE.Vector3(0.12, 5.5, RF + 0.95)]); b.add('blanc', new THREE.TubeGeometry(hampe, 2, 0.025, 6), undefined, false);
  peinture(s, at(0.66, 5.1, RF + 0.92, -0.12), 1.05, 0.7, (q, W, Hh) => {
    q.fillStyle = '#006633'; q.fillRect(0, 0, W / 2, Hh); q.fillStyle = '#fff'; q.fillRect(W / 2, 0, W / 2, Hh); const u = Hh / 2, x = W / 2, y = Hh / 2;
    q.fillStyle = '#d21034'; q.beginPath(); q.arc(x, y, u / 2, 0.66, TOUR - 0.66); q.arc(x + u * 0.125, y, u * 0.4, TOUR - 0.86, 0.86, true); q.fill();
    q.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + (i * Math.PI) / 5, d = i % 2 ? u * 0.096 : u * 0.25; q.lineTo(x + u * 0.2 + Math.cos(a) * d, y + Math.sin(a) * d); } q.fill();
  }, { px: 240 });

  // --- Trottoir : palmiers en pot, potelets, bornes et poteau électrique ------------
  const palmes: THREE.BufferGeometry[] = [];
  for (const a of [-0.5, -0.31, -0.19, 0.2, 0.34, 0.5, 0.64]) {
    const x = Math.sin(a) * 42.6, z = Math.cos(a) * 42.6, y = s.sol(x, z) + 0.08, m = at(x, y, z, a);
    b.add('rosePale', new THREE.LatheGeometry([[0.4, 0], [0.62, 0.32], [0.66, 0.42], [0.56, 0.42], [0.5, 0.34], [0, 0.34]].map(([u, v]) => new THREE.Vector2(u, v)), 18), m); b.add('brun', new THREE.ConeGeometry(0.2, 0.7, 7).translate(0, 0.6, 0), m, false);
    for (let i = 0; i < 15; i++) { // feuille en éventail au bout d'un pétiole
      const c0 = i * 2.4 + r(), pente = 0.35 + ((i % 5) / 5) * 0.95, l = 0.55 + r() * 0.35, e = 0.62 + r() * 0.16, pos: number[] = [];
      for (let k = 0; k < 9; k++) { const t = (k - 4) * 0.27, w = 0.075; pos.push(0, l, 0, Math.sin(t - w) * e * 0.6, l + Math.cos(t - w) * e * 0.6, 0.03, Math.sin(t) * e, l + Math.cos(t) * e * 0.92, 0.12, 0, l, 0, Math.sin(t) * e, l + Math.cos(t) * e * 0.92, 0.12, Math.sin(t + w) * e * 0.6, l + Math.cos(t + w) * e * 0.6, 0.03); }
      pos.push(-0.015, 0, 0, 0.015, 0, 0, 0, l, 0);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.rotateX(pente).rotateY(c0).translate(0, 0.75, 0); g.computeVertexNormals(); palmes.push(g.applyMatrix4(m));
    }
  }
  const feuilles = new THREE.Mesh(mergeGeometries(palmes), new THREE.MeshStandardMaterial({ color: '#5f8a3c', side: THREE.DoubleSide, roughness: 0.8 })); feuilles.castShadow = feuilles.receiveShadow = true; s.extra.add(feuilles);
  const potelet = (a: number, q: number) => { const x = Math.sin(a) * q, z = Math.cos(a) * q, y = s.sol(x, z); for (const [t, y0, h] of [['toileRouge', 0, 0.4], ['blanc', 0.4, 0.5], ['toileRouge', 0.9, 0.15]] as [MatKey, number, number][]) b.add(t, new THREE.CylinderGeometry(0.04, 0.04, h, 8).translate(x, y + y0 + h / 2, z), undefined, false); return new THREE.Vector3(x, y + 0.92, z); };
  for (const k of [-1, 1]) { const p = [0.13, 0.25, 0.37, 0.49].map((a) => potelet(k * a, 40.6)); for (let i = 1; i < p.length; i++) { const u = p[i - 1], v = p[i], w = u.clone().lerp(v, 0.5).setY(u.y - 0.3); b.add('fer', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([u, w, v]), 8, 0.012, 4), undefined, false); } }
  for (const a of [-0.075, 0.12]) { const x = Math.sin(a) * 46.6, z = Math.cos(a) * 46.6; b.add('rougeUse', new THREE.CylinderGeometry(0.17, 0.2, 0.35, 10).translate(x, s.sol(x, z) + 0.22, z)); b.add('blanc', new THREE.CylinderGeometry(0.09, 0.13, 0.6, 10).translate(x, s.sol(x, z) + 0.65, z), undefined, false); }
  { const a = -0.17, x = Math.sin(a) * 46.4, z = Math.cos(a) * 46.4, y = s.sol(x, z); b.add('beton', new THREE.CylinderGeometry(0.1, 0.17, 9.4, 8).translate(x, y + 4.7, z)); for (const h of [7.6, 8.4]) b.add('fer', new THREE.BoxGeometry(0.9, 0.07, 0.07).translate(x, y + h, z), undefined, false); b.box('fer', 0.3, 0.5, 0.3, x + 0.25, y + 7.2, z, false);
    for (const [k, h, d] of [[-1, 8.4, 0.35], [-1, 7.6, -0.35], [1, 8.4, 0.35], [1, 7.6, -0.35]]) b.add('fer', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x + d, y + h, z), new THREE.Vector3(x + k * 17, y + h - 0.7, z - 1), new THREE.Vector3(x + k * 34, y + h + 0.2, z - 4)]), 14, 0.02, 4), undefined, false); }

  const cercle = (q: number): P2[] => Array.from({ length: 36 }, (_, i) => [Math.sin((i * Math.PI) / 18) * q, Math.cos((i * Math.PI) / 18) * q]);
  return { ...s.finish({
    zones: [[-38, -38, 38, 60]], arbres: [[36, 32, 'feuillu', 0.8]],
    focus: [0, 6, 20], plan: [cercle(RIVE), cercle(PISTE)],
  }), decor: { soir: { sobre: true, sol: 0.11, feuilles: [[-34, 36, 34, 47]], faces: [{ cap: 0, x: 0, z: 33.1, y: 4.7, l: 19, h: 10, saillie: 1.7 }] } } };
};
