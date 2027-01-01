import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { archBand, at, horseshoe, plate, rect, shift, type Builder, type MatKey, type P2 } from '../kit';
import type { Site } from '../site';
import { METRES, peaux, type Peau } from './sacre-coeur-matieres';

const PI = Math.PI, SOL = -2.7;
type M4 = THREE.Matrix4;
const demi = (r: number, y: number, k = 1, n = 32): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = PI - (PI * i) / n; return [Math.cos(t) * r, y + Math.sin(t) * r * k]; });
const rond = (r: number, x: number, y: number, n = 32): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i * 2 * PI) / n) * r, y + Math.sin((i * 2 * PI) / n) * r]);

/**
 * Corps de la cathédrale derrière sa façade, d'après une visite filmée en 2024 : bas-côtés rayés de brique, lunettes en retrait,
 * transept carré à corniche débordante, chœur écaillé à deux rangs de baies, coupole patinée et abside. `F` : repère du parvis.
 */
export function vaisseau(s: Site, det: Builder, F: M4) {
  const b = s.b, pieces: Record<Peau, THREE.BufferGeometry[]> = { crepi: [], ecaille: [], patine: [], verre: [] };
  const M = (m: M4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap));
  /** Pièce en matière peinte ; l'image suit la façade, les filets de brique restent donc de niveau tout autour. */
  const peau = (k: Peau, geo: THREE.BufferGeometry, m: M4, uv = false) => {
    let g = geo.index ? geo.toNonIndexed() : geo; if (!g.getAttribute('normal')) g.computeVertexNormals(); const t = METRES[k];
    if (!uv) { const p = g.getAttribute('position'), n = g.getAttribute('normal'), a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); a[i * 2] = (x > z && x > y ? p.getZ(i) : p.getX(i)) / t; a[i * 2 + 1] = (y > x && y > z ? p.getZ(i) : p.getY(i)) / t; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
    g = g.applyMatrix4(m); pieces[k].push(g);
  };
  const box = (o: Builder, m: M4, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => o.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  const arc = (w: number, y0: number, sp: number, x = 0) => shift(horseshoe(w, y0, sp, 1.001), x);
  /** Berceau de béton dont l'axe suit z, de z0 à z1. */
  const berceau = (r: number, y: number, k: number, z0: number, z1: number, m: M4) => { const g = new THREE.CylinderGeometry(r, r, z1 - z0, 32, 1, false, -PI / 2, PI).rotateX(-PI / 2), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getY(i) * (z1 - z0)) / 6, (uv.getX(i) * r * PI) / 6); peau('patine', g.scale(1, k, 1).translate(0, y, (z0 + z1) / 2), m, true); };
  /** Baie : verre en retrait, archivolte de brique et appui de pierre. Rend le contour à percer dans le mur. */
  const baie = (m: M4, x: number, y: number, w: number, sp: number, z = 0, bande = 0.2, mat: MatKey = 'brique') => {
    const c = arc(w, y, sp, x); peau('verre', plate(arc(w + 0.04, y - 0.02, sp, x), [], z - 0.44, z - 0.36), m);
    if (bande) b.add(mat, archBand(arc(w + bande * 2, sp, sp, x), arc(w, sp, sp, x), z, z + 0.1), m, false); box(b, m, 'pierreBlonde', w + 0.34, 0.14, 0.34, x, y - 0.07, z + 0.06); return c;
  };
  /** Corniche droite : larmier, rang de brique et modillons. */
  const corniche = (m: M4, l: number, y: number, e = 0.55, z = 0) => {
    box(b, m, 'betonSombre', l, 0.2, e + 0.3, 0, y + 0.1, z + e / 2 - 0.1); box(b, m, 'betonSombre', l - 0.1, 0.12, e * 0.6 + 0.3, 0, y - 0.06, z + e * 0.3 - 0.1); box(b, m, 'brique', l - 0.2, 0.09, 0.16, 0, y - 0.5, z + 0.04);
    const n = Math.round(l / 0.55); for (let i = 0; i < n; i++) box(det, m, 'betonSombre', 0.18, 0.28, e * 0.55 + 0.05, (i - (n - 1) / 2) * (l / n), y - 0.25, z + (e * 0.55) / 2);
  };
  const face = (k: number, x: number, z: number) => M(F, k * x, 0, z, (k * PI) / 2);
  const noyau = (w: number, h: number, d: number, x: number, z: number) => box(b, F, 'pierreBlanche', w, h - SOL, d, x, (h + SOL) / 2, z, true);

  // --- Bas-côtés : murs rayés, triplets, lunettes en retrait sous leurs berceaux -----------------------
  const X = 15, HB = 9.3;
  noyau(X * 2 - 1, HB, 22.45, 0, -16.875); for (const k of [-1, 1]) noyau(2.9, HB, 0.5, k * 13.05, -5.45); // s'arrête derrière les portes du porche (z = -5,6)
  for (const k of [-1, 1]) {
    for (const [zc, l] of [[-7.6, 5], [-14.6, 9], [-23.6, 9]] as const) {
      const f = face(k, X, zc), grand = l > 6, trous = grand ? [baie(f, 0, 3.9, 1.25, 7), baie(f, -1.75, 3.9, 1.05, 5.9), baie(f, 1.75, 3.9, 1.05, 5.9)] : [baie(f, k * -0.6, 4.2, 0.95, 6)];
      peau('crepi', plate(rect(-l / 2, SOL + 0.95, l / 2, HB), trous, -0.5, 0), f); corniche(f, l, HB);
      if (grand) { for (const x of [-0.88, 0.88]) det.add('betonSombre', new THREE.CylinderGeometry(0.09, 0.11, 2, 10).translate(x, 4.95, 0.1), f, false); for (const x of [-3, 0, 3]) { box(det, f, 'toileNoire', 0.9, 0.42, 0.02, x, -1.1, 0.01); box(det, f, 'betonSombre', 1.1, 0.1, 0.1, x, -1.37, 0.05); }
        const lun = demi(4.5, HB), oc = rond(0.95, 0, 11.1); peau('crepi', plate(lun, [oc], -1.35, -0.95), f); peau('verre', plate(rond(0.97, 0, 11.1), [], -1.3, -1.25), f);
        b.add('brique', plate(rond(1.2, 0, 11.1), [oc], -0.95, -0.84), f, false); b.add('betonSombre', archBand(demi(4.92, HB), demi(4.46, HB), -1.45, -0.62), f, false); b.add('brique', archBand(demi(4.3, HB), demi(4.2, HB), -0.96, -0.91), f, false); berceau(4.78, HB, 1, -13.5, -1.4, f); }
    }
    for (const z of [-5.45, -10.1, -19.1, -27.75]) { const f = face(k, X, z); peau('crepi', new THREE.BoxGeometry(0.95, HB - SOL - 0.6, 0.34).translate(0, (HB + SOL) / 2 - 0.1, 0.12), f); box(b, f, 'betonSombre', 1.15, 0.22, 0.5, 0, HB - 0.55, 0.15); box(b, f, 'granit', 1.1, 1.05, 0.5, 0, SOL + 0.52, 0.12); if (z < -6) det.add('zinc', new THREE.CylinderGeometry(0.06, 0.06, HB - SOL, 8).translate(0.66, (HB + SOL) / 2, 0.08), f, false); }
    box(b, M(F, k * X, 0, -16.6), 'granit', 0.5, 1, 23, 0, SOL + 0.5, 0, true);
  }
  berceau(6.6, HB, 1.13, -37, -5.6, F); // la nef, plus haute

  // --- Transept : bloc carré, arêtes rouges et large corniche plate -----------------------------------
  const XT = 19, HT = 13.5, ZT = -32.6; noyau(XT * 2 - 1, HT, 8, 0, ZT);
  for (const k of [-1, 1]) {
    const f = face(k, XT, ZT), t = [baie(f, 0, 3.7, 1.9, 8.3, 0, 0.26), baie(f, -2.25, 3.7, 1.35, 6.9, 0, 0.24), baie(f, 2.25, 3.7, 1.35, 6.9, 0, 0.24)];
    peau('crepi', plate(rect(-4.5, 0.4, 4.5, HT), t, -0.5, 0), f); for (const x of [-1.22, 1.22]) b.add('betonSombre', new THREE.CylinderGeometry(0.12, 0.14, 3.1, 12).translate(x, 5.25, 0.08), f, false);
    const sous = [-1.5, 0, 1.5].map((x) => baie(f, x, -1.5, 0.75, -0.55, 0.12, 0.14)); b.add('briqueJaune', plate(rect(-4.62, SOL, 4.62, 0.4), sous, -0.5, 0.12), f); box(b, f, 'pierreBlonde', 9.4, 0.16, 0.32, 0, 0.44, 0.06);
    b.add('brique', archBand(demi(3.9, 8.05), demi(3.76, 8.05), 0, 0.06), f, false);
    for (const [m, l] of [[f, 9], [M(F, k * 17, 0, ZT + 4.5), 4], [M(F, k * 17, 0, ZT - 4.5, PI), 4]] as const) {
      if (l < 9) { peau('crepi', plate(rect(-2, 0.4, 2, HT), [], -0.5, 0), m); b.add('briqueJaune', plate(rect(-2, SOL, 2.1, 0.4), [], -0.5, 0.1), m); }
      for (const c of [-1, 1]) for (const d of [0.12, 0.62]) box(b, m, 'brique', 0.12, HT - 1, 0.07, c * (l / 2 - d), (HT - 0.2) / 2, 0.02);
      box(b, m, 'brique', l, 0.12, 0.08, 0, HT - 0.95, 0.02);
    }
    // Dalle de béton brun, très débordante, sur son tasseau.
    peau('patine', new THREE.BoxGeometry(5.6, 0.34, 11).translate(k * 17.15, HT + 0.17, ZT), F); peau('patine', new THREE.BoxGeometry(4.9, 0.24, 9.9).translate(k * 17, HT - 0.1, ZT), F); box(b, F, 'betonSombre', 5.1, 0.06, 10.4, k * 17.1, HT + 0.36, ZT);
    for (let i = 0; i < 14; i++) box(det, f, 'betonSombre', 0.2, 0.26, 0.6, -4.2 + i * 0.646, HT - 0.33, 0.28);
  }
  berceau(4.7, 11, 1.12, -14.4, 14.4, M(F, 0, 0, ZT, PI / 2)); for (const k of [-1, 1]) peau('crepi', plate(demi(4.4, 11, 1.1), [], -0.2, 0), face(k, 14.2, ZT));

  // --- Chœur : plan à pans coupés, deux rangs de baies, enduit qui s'écaille -----------------------------
  const HC = 11.5, plan = (e: number): P2[] => [[-16.5 - e, 36.9], [-16.5 - e, 47.6 + e * 0.4], [-13.3 - e * 0.4, 51 + e], [13.3 + e * 0.4, 51 + e], [16.5 + e, 47.6 + e * 0.4], [16.5 + e, 36.9]];
  const prisme = (e: number, y0: number, y1: number) => plate(plan(e), [], y0, y1).rotateX(-PI / 2);
  b.add('pierreBlanche', prisme(-0.5, SOL, HC), F, true); b.add('ocreRouge', prisme(0.14, SOL, SOL + 1.35), F, false); b.add('betonSombre', prisme(0.2, SOL + 1.35, SOL + 1.47), F, false); b.add('betonSombre', prisme(0.75, HC + 0.1, HC + 0.38), F, false); b.add('betonSombre', prisme(0.35, HC - 0.12, HC + 0.1), F, false); b.add('betonSombre', prisme(0.12, 4.5, 4.66), F, false);
  for (const k of [-1, 1]) for (const [x, z, cap, l, cols] of [[16.5, -42.3, PI / 2, 10.7, [-3.4, 0, 3.4]], [14.9, -49.3, Math.atan2(3.4, -3.2), 4.67, [0]], [10.3, -51, PI, 6.2, [0]]] as const) {
    const m = M(F, k * x, 0, z, k * cap), t = cols.flatMap((c) => [baie(m, c, 0.5, 1.15, 2.6, 0, 0.22, 'betonSombre'), baie(m, c, 5.8, 1.35, 8.5, 0, 0.24, 'betonSombre')]); peau('ecaille', plate(rect(-l / 2, SOL, l / 2, HC), t, -0.5, 0), m);
    for (const c of [-1, 1]) peau('ecaille', new THREE.BoxGeometry(0.55, HC - SOL - 1.47, 0.2).translate(c * (l / 2 - 0.26), (HC + SOL + 1.47) / 2, 0.06), m);
    for (let i = 0, n = Math.round(l / 0.6); i < n; i++) box(det, m, 'betonSombre', 0.22, 0.28, 0.4, (i - (n - 1) / 2) * (l / n), HC - 0.26, 0.2);
  }
  // Pignons surbaissés au-dessus du chœur, percés d'une baie, puis la souche de la coupole.
  const ZD = -42.1;
  for (const [cap, p, r] of [[PI / 2, 13.9, 5.4], [-PI / 2, 13.9, 5.4]] as const) { const m = M(F, 0, 0, ZD, cap).multiply(at(0, 0, p)), y = HC + 0.35, c = demi(r, y, 0.72); peau('ecaille', plate(c, [baie(m, 0, y + 0.5, 1.5, y + 1.7, 0, 0.26, 'betonSombre'), baie(m, -2, y + 0.5, 0.9, y + 1, 0, 0.2, 'betonSombre'), baie(m, 2, y + 0.5, 0.9, y + 1, 0, 0.2, 'betonSombre')], -0.5, 0), m); b.add('betonSombre', archBand(demi(r + 0.35, y, 0.74), demi(r - 0.05, y, 0.72), -0.5, 0.5), m, false); berceau(r + 0.1, y, 0.73, -p, -0.55, m); }
  const oct = (r: number, h: number, y: number) => new THREE.CylinderGeometry(r, r, h, 8).rotateY(PI / 8).translate(0, y + h / 2, 0), D = M(F, 0, 0, ZD);
  peau('ecaille', oct(7.35, 5.3, HC), D); b.add('betonSombre', oct(7.9, 0.28, HC + 5.3), D, false); b.add('betonSombre', oct(7.55, 0.2, HC + 5.12), D, false);

  // --- Coupole : tambour à seize baies sous voussures, calotte patinée, lanternon -------------------------
  const RT = 6, YT = HC + 5.58, HD = 3.5, w = RT * Math.tan(PI / 16);
  for (let i = 0; i < 16; i++) {
    const m = M(D, 0, 0, 0, (i * PI) / 8).multiply(at(0, 0, RT)), sp = YT + 2.1, c = baie(m, 0, YT + 0.55, 1.1, sp, 0, 0);
    peau('patine', plate(rect(-w, YT, w, YT + HD), [c], -0.6, 0), m); peau('patine', archBand(arc(1.9, sp, sp), arc(1.1, sp, sp), 0, 0.5), m); b.add('betonSombre', archBand(arc(2.06, sp, sp), arc(1.9, sp, sp), 0, 0.58), m, false);
    for (const k of [-1, 1]) { box(det, m, 'betonSombre', 0.36, 0.2, 0.5, k * 0.78, sp - 0.1, 0.22); det.add('betonSombre', new THREE.CylinderGeometry(0.11, 0.13, 1.45, 10).translate(k * 0.78, YT + 1.27, 0.24), m, false); }
  }
  const anneau = (r: number, h: number, y: number) => b.add('betonSombre', new THREE.CylinderGeometry(r, r, h, 48).translate(0, y + h / 2, 0), D, false); anneau(6.55, 0.24, YT + HD); anneau(6.35, 0.3, YT + HD + 0.24); anneau(6.45, 0.18, YT + 0.02);
  const calotte = (r: number, k: number, tour: number, y: number, m: M4) => { const g = new THREE.SphereGeometry(r, tour > 4 ? 56 : 32, 20, PI, tour, 0, PI / 2), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.round((tour * r) / 6) * uv.getX(i), (uv.getY(i) * r * PI) / 6); peau('patine', g.scale(1, k, 1).translate(0, y, 0), m, true); };
  calotte(6.15, 0.92, PI * 2, YT + HD + 0.5, D);
  { const y = YT + HD + 0.5 + 6.15 * 0.92 - 0.1; peau('patine', new THREE.CylinderGeometry(0.62, 0.8, 0.35, 16).translate(0, y + 0.1, 0), D); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; det.add('betonSombre', new THREE.CylinderGeometry(0.07, 0.07, 0.85, 8).translate(Math.cos(a) * 0.42, y + 0.68, Math.sin(a) * 0.42), D, false); } b.add('toileNoire', new THREE.CylinderGeometry(0.32, 0.32, 0.85, 12).translate(0, y + 0.68, 0), D, false); b.add('betonSombre', new THREE.CylinderGeometry(0.64, 0.64, 0.12, 16).translate(0, y + 1.16, 0), D, false); calotte(0.6, 1, PI * 2, y + 1.2, D); b.add('pierreBlonde', new THREE.SphereGeometry(0.14, 10, 8).translate(0, y + 1.9, 0), D, false); }

  // --- Abside : grand demi-cylindre et son cul-de-four -----------------------------------------------------
  const RA = 7.5, A = M(F, 0, 0, -51), n = 15, da = PI / n, wa = RA * Math.tan(da / 2);
  for (let i = 0; i < n; i++) {
    const a = PI / 2 + (i + 0.5) * da, m = M(A, 0, 0, 0, a);
    if (i % 3 === 1) { const f = m.clone().multiply(at(0, 0, RA * Math.cos(da / 2) + 0.02)); peau('ecaille', plate(rect(-wa, SOL, wa, HC), [baie(f, 0, 3.4, 0.95, 7.4, 0, 0.2, 'betonSombre'), baie(f, 0, -1, 0.7, 0.2, 0, 0.14, 'betonSombre')], -0.5, 0), f); continue; }
    const g = new THREE.CylinderGeometry(RA, RA, HC - SOL, 5, 1, true, a - da / 2, da), uv = g.getAttribute('uv'); for (let q = 0; q < uv.count; q++) uv.setXY(q, ((i + uv.getX(q)) * da * RA) / METRES.ecaille, (SOL + uv.getY(q) * (HC - SOL)) / METRES.ecaille); peau('ecaille', g.translate(0, (HC + SOL) / 2, 0), m.clone().multiply(at(0, 0, 0, -a)), true);
  }
  b.solide(new THREE.CylinderGeometry(RA - 0.1, RA - 0.1, HC - SOL, 20, 1, false, PI / 2, PI).translate(0, (HC + SOL) / 2, 0), A);
  for (const [r, h, y, mat] of [[RA + 0.14, 1.35, SOL, 'ocreRouge'], [RA + 0.2, 0.12, SOL + 1.35, 'betonSombre'], [RA + 0.12, 0.16, 4.5, 'betonSombre'], [RA + 0.35, 0.22, HC - 0.12, 'betonSombre'], [RA + 0.75, 0.28, HC + 0.1, 'betonSombre']] as const) b.add(mat, new THREE.CylinderGeometry(r, r, h, 40, 1, false, PI / 2, PI).translate(0, y + h / 2, 0), A, false);
  { const g = new THREE.SphereGeometry(RA + 0.2, 40, 18, PI, PI, 0, PI / 2), uv = g.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4); peau('patine', g.scale(1, 0.66, 1).translate(0, HC + 0.38, 0), A, true); }

  const mats = peaux(); for (const k of Object.keys(pieces) as Peau[]) { const m = new THREE.Mesh(mergeGeometries(pieces[k]), mats[k]); m.castShadow = k !== 'verre'; m.receiveShadow = true; s.extra.add(m); }
}

/** Abords : trottoir, bande d'herbe, ficus taillés au tronc chaulé, galerie de brique et lampadaires courbes. */
export function abords(s: Site, det: Builder, arbres: [number, number, 'feuillu' | 'palmier' | 'oranger' | 'buisson', number, number?][]) {
  const b = s.b, cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);
  s.pave('paveGris', [-32, -66, 32, -4], 0.08, (x, z) => Math.abs(x) > 13 || z > -5 || z < -50);
  for (const k of [-1, 1]) for (const [z0, z1] of [[-25, -6.5], [-62, -41]]) {
    parterre(s, [[k * 20.4, z0], [k * 20.4, z1], [k * 24.2, z1], [k * 24.2, z0]], 0.16, 1);
    for (let z = z0 + 2.6; z < z1 - 1; z += 6.2) { const t = 0.74 + ((z * 7.3) % 1) * 0.06; arbres.push([k * 22.3, z, 'feuillu', t, s.sol(k * 22.3, z) + 0.12]); b.add('blanc', cyl(0.19, 0.24, 1.25, k * 22.3, s.sol(k * 22.3, z) + 0.1, z), undefined, false); }
  }
  // Galerie de brique, à l'est : piles à gros chapiteau cubique de béton, arcs et dalle plate.
  const G = at(28.6, 0, -33, -PI / 2), L = 40, N = 10, p = L / N, trous = Array.from({ length: N }, (_, i) => shift(horseshoe(p - 0.75, 0.1, 2.75, 1.001), (i + 0.5) * p - L / 2));
  const haut = plate([[-L / 2, 2.75], ...trous.flatMap((t) => t.slice(1, -1)), [L / 2, 2.75], [L / 2, 5.2], [-L / 2, 5.2]], [], -0.6, 0); b.add('briqueJaune', haut, G, false);
  for (let i = 0; i <= N; i++) { const x = i * p - L / 2; b.add('briqueJaune', new THREE.BoxGeometry(0.6, 2.2, 0.6).translate(x, 1.1, -0.3), G, true); b.add('beton', new THREE.BoxGeometry(0.86, 0.62, 0.86).translate(x, 2.45, -0.3), G, false); b.add('betonSombre', new THREE.BoxGeometry(0.72, 0.3, 0.72).translate(x, 0.2, -0.3), G, false); }
  for (const t of trous) { const x = (t[0][0] + t[t.length - 1][0]) / 2; b.add('brique', archBand(shift(horseshoe(p - 0.35, 2.75, 2.75, 1.001), x), shift(horseshoe(p - 0.75, 2.75, 2.75, 1.001), x), 0, 0.05), G, false); }
  b.add('murBeige', new THREE.BoxGeometry(L + 0.6, 5.2, 0.35).translate(0, 2.6, -3.6), G, true); b.add('beton', new THREE.BoxGeometry(L + 1, 0.3, 4.6).translate(0, 5.35, -1.75), G, false); b.add('betonSombre', new THREE.BoxGeometry(L + 1.2, 0.12, 0.3).translate(0, 5.5, 0.45), G, false);
  for (let i = 0; i < N; i++) { const x = (i + 0.5) * p - L / 2; det.add('volet', plate(rect(x - 0.5, 0.1, x + 0.5, 2.5), [], -3.42, -3.36), G, false); }
  // Lampadaires à crosse.
  for (const k of [-1, 1]) for (const z of [-9, -29, -49, -64]) {
    const x = k * 26.2, y = s.sol(x, z), c = new THREE.CatmullRomCurve3([[0, 0.7], [0, 5.6], [-0.15, 6.7], [-0.8, 7.35], [-1.7, 7.45]].map(([u, v]) => new THREE.Vector3(x + k * u, y + v, z)));
    b.add('zinc', cyl(0.1, 0.13, 0.8, x, y, z), undefined, true); det.add('zinc', new THREE.TubeGeometry(c, 26, 0.055, 8), undefined, false); det.add('zinc', new THREE.BoxGeometry(0.62, 0.1, 0.24).translate(x - k * 1.9, y + 7.44, z), undefined, false); det.add('lampe', new THREE.BoxGeometry(0.46, 0.03, 0.17).translate(x - k * 1.9, y + 7.38, z), undefined, false);
  }
}

/** Pelouse aux angles arrondis (rayon `r`), surélevée derrière un muret de granit de hauteur `h`. */
export function parterre(s: Site, coins: P2[], h: number, r: number) {
  const pts: P2[] = [], n = coins.length; coins.forEach((c, i) => { // angles arrondis par une courbe
    const a = coins[(i + n - 1) % n], d = coins[(i + 1) % n], la = Math.hypot(a[0] - c[0], a[1] - c[1]), ld = Math.hypot(d[0] - c[0], d[1] - c[1]), p: P2 = [c[0] + ((a[0] - c[0]) * r) / la, c[1] + ((a[1] - c[1]) * r) / la], q: P2 = [c[0] + ((d[0] - c[0]) * r) / ld, c[1] + ((d[1] - c[1]) * r) / ld];
    for (let j = 0; j <= 8; j++) { const t = j / 8, u = 1 - t; pts.push([u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]]); }
  });
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length, y = s.sol(cx, cz), retrait = (e: number): P2[] => pts.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x + ((cx - x) * e) / l, -(z + ((cz - z) * e) / l)]; });
  const plan = (o: P2[], t: P2[][], y0: number, y1: number) => plate(o, t, y0, y1).rotateX(-PI / 2).translate(0, y, 0);
  s.b.add('granit', plan(retrait(0), [retrait(0.34)], -0.2, h), undefined, true); s.b.add('dallePale', plan(retrait(-0.05), [retrait(0.4)], h, h + 0.06), undefined, false); s.b.solide(plan(retrait(0.3), [], -0.1, h - 0.02));
  const g = new THREE.ShapeGeometry(new THREE.Shape(retrait(0.33).map(([a, c]) => new THREE.Vector2(a, c)))).rotateX(-PI / 2).translate(0, y + h - 0.02, 0), m = new THREE.Mesh(g, s.mats.gazon); m.receiveShadow = true; s.extra.add(m); return y + h;
}
