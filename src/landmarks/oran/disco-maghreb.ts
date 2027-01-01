import * as THREE from 'three';
import { rng } from '../../core/math';
import { fourche, POINTE } from '../../world/fourche';
import { at, lampadaire, plate, rect, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { auto } from './auto';
import { ferronneries, LAME, matieres } from './disco-matieres';
import { Lots } from './patine';
import { bancFonte } from './outils';

/** Pan coupé : demi-largeur et position ; fond de l'immeuble ; hauteur des planchers et du toit. */
const A = 1.95, ZF = 7, B = 10.2, ZB = -21, NIV = [5, 9.1, 13], H = 16.7;
const LONG = Math.hypot(B - A, ZF - ZB), BIAIS = Math.atan2(ZF - ZB, B - A);
/** Dessus du trottoir, pied du mur d'étage, et profondeur des baies. */
const SOL = 0.16, YM = 4.85, TOIT = H + 0.9, CREUX = 0.26;

type M4 = THREE.Matrix4;
type V3 = [number, number, number];

/** Baie à linteau en arc surbaissé. */
const baie = (w: number, y: number, h: number): P2[] => { const f = w * 0.13, p: P2[] = [[-w / 2, y]]; for (let i = 0; i <= 10; i++) { const t = i / 5 - 1; p.push([(t * w) / 2, y + h - f * t * t]); } p.push([w / 2, y]); return p; };
/** Garde la part d'un contour située du côté `s` de la droite x = c. */
const couper = (l: P2[], c: number, s: number): P2[] => l.flatMap((p, i) => { const q = l[(i + 1) % l.length], a = (p[0] - c) * s, b = (q[0] - c) * s, r: P2[] = a >= 0 ? [p] : []; if (a * b < 0) { const t = a / (a - b); r.push([c, p[1] + (q[1] - p[1]) * t]); } return r; });

/** Néon de l'ancienne enseigne : « Disco Maghreb » écrit d'un trait, lettre après lettre. */
const ECRITURE: { x: number; y: number; k: number; traits: P2[][] }[] = [
  { x: -1.02, y: 7.42, k: 0.72, traits: [[[0.15, 0], [0.2, 0.5], [0.3, 1], [0.05, 0.92], [0.35, 1.08], [0.75, 0.75], [0.7, 0.25], [0.3, -0.02], [0.05, 0.1], [0.3, 0.14], [0.8, 0.05], [0.95, 0.5], [0.95, 0.1], [1.1, 0.06], [1.28, 0.52], [1.2, 0.3], [1.36, 0.12], [1.2, 0], [1.12, 0.08], [1.5, 0.1], [1.66, 0.48], [1.8, 0.42], [1.62, 0.44], [1.56, 0.2], [1.68, 0.02], [1.9, 0.12], [2.1, 0.48], [1.98, 0.3], [2.02, 0.04], [2.22, 0.08], [2.28, 0.36], [2.12, 0.5], [2.3, 0.4], [2.6, 0.5]]] },
  { x: -1.16, y: 6.86, k: 0.64, traits: [[[0, 0], [0.15, 0.6], [0.25, 1], [0.35, 0.5], [0.42, 0.12], [0.6, 0.6], [0.75, 1], [0.8, 0.5], [0.86, 0.05], [1, 0.1], [1.3, 0.47], [1.12, 0.38], [1.1, 0.08], [1.28, 0.1], [1.37, 0.48], [1.36, 0.08], [1.5, 0.1], [1.8, 0.47], [1.6, 0.38], [1.6, 0.1], [1.78, 0.12], [1.86, 0.48], [1.8, -0.35], [1.62, -0.45], [1.62, -0.2], [2, 0.12], [2.22, 0.8], [2.12, 1.02], [2.08, 0.5], [2.06, 0], [2.14, 0.4], [2.28, 0.47], [2.3, 0.05], [2.42, 0.1], [2.53, 0.52], [2.58, 0.42], [2.69, 0.45], [2.67, 0.06], [2.78, 0.1], [3, 0.35], [2.9, 0.5], [2.81, 0.25], [2.95, 0.02], [3.12, 0.1], [3.34, 0.8], [3.24, 1.02], [3.2, 0.4], [3.25, 0.03], [3.43, 0.1], [3.42, 0.4], [3.28, 0.42], [3.7, 0.52]]] },
];

export const discoMaghreb: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, r = rng(31), T = matieres(), F3 = ferronneries(), L = new Lots();
  const M = (m: M4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap));
  const p = (m: M4, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, false);
  const q = (m: M4, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, roulis = 0) => L.boite(mat, 1.6, m, w, h, d, x, y, z, roulis);
  const tuyau = (pts: V3[], ep: number, n: number, c = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((e) => new THREE.Vector3(...e))), n, ep, c);
  const tube = (mat: MatKey, pts: V3[], ep: number, m?: M4, n = 12) => b.add(mat, tuyau(pts, ep, n, 4), m, false);
  const panneau = (mat: THREE.Material, m: M4, w: number, h: number) => L.add(mat, new THREE.PlaneGeometry(w, h), m);
  // Repères des trois façades, x le long du mur et z vers la rue. À l'est, x part de l'angle ; à l'ouest, il y revient.
  const F = at(0, 0, ZF), E = at((A + B) / 2, 0, (ZF + ZB) / 2, BIAIS), O = at(-(A + B) / 2, 0, (ZF + ZB) / 2, -BIAIS), XE = -LONG / 2, XO = LONG / 2;
  const prisme = (e: number, bas: number, haut: number) => {
    const k = e * 1.2; // les pans latéraux s'écartent presque perpendiculairement
    return new THREE.ExtrudeGeometry(new THREE.Shape(([[-A - k * 0.75, ZF + e], [A + k * 0.75, ZF + e], [B + k, ZB], [-B - k, ZB]] as P2[]).map(([x, z]) => new THREE.Vector2(x, -z))), { depth: haut - bas, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, bas, 0);
  };
  b.solide(prisme(0, -1, TOIT)); b.add('enduitGris', prisme(-CREUX, -1, TOIT - 0.02), undefined, false);

  // --- Murs d'étage percés de vraies baies, puis leurs salissures ----------------------------
  const niveaux = [NIV[1] - 0.2, NIV[2] - 0.2, H - 0.35];
  const mur = (m: M4, w: number, cle: MatKey, trous: P2[][], sale: THREE.Material, bas = YM) => {
    b.add(cle, plate(rect(-w / 2, bas, w / 2, TOIT), trous, -CREUX, 0), m, false);
    const forme = new THREE.Shape(rect(-w / 2, bas, w / 2, TOIT).map(([x, y]) => new THREE.Vector2(x, y))); forme.holes.push(...trous.map((t) => new THREE.Path(t.map(([x, y]) => new THREE.Vector2(x, y)))));
    const g = new THREE.ShapeGeometry(forme), u = g.getAttribute('uv'); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / w + 0.5, (u.getY(i) - bas) / (TOIT - bas)); L.add(sale, g, m.clone().multiply(at(0, 0, 0.006)));
  };
  const baiesF: P2[][] = [baie(1.55, NIV[0] + 0.05, 3.05), rect(-0.72, NIV[1] + 0.06, 0.72, NIV[1] + 2.95), rect(-0.7, NIV[2] + 0.06, 0.7, NIV[2] + 2.75)];
  const xO = Array.from({ length: 9 }, (_, i) => XO - 2.3 - i * 3.15), xE = [4.9, 7.7, 11, 14.2, 17.4, 20.6, 23.8, 26.9].map((x) => XE + x), lucarne = rect(XE + 1.75, 7.1, XE + 2, 7.95);
  const ouvre = (x: number, y: number, w: number, h: number) => rect(x - w / 2, y, x + w / 2, y + h);
  mur(F, A * 2, 'enduitGris', baiesF, T.mur(A * 2, TOIT - YM, 95, niveaux.map((n) => n - YM), [170, 146, 112], 0.85, 11));
  mur(E, LONG, 'murSafranPale', [lucarne, ...NIV.flatMap((y) => xE.map((x) => ouvre(x, y + 0.35, 1.02, 2.4)))], T.mur(LONG, TOIT - YM, 42, niveaux.map((n) => n - YM), [196, 178, 140], 0.95, 37));
  mur(O, LONG, 'enduitGris', NIV.flatMap((y) => xO.map((x) => ouvre(x, y + 0.12, 1.15, 2.7))), T.mur(LONG, TOIT - YM, 34, niveaux.map((n) => n - YM), [150, 126, 98], 1, 71));
  for (const [m, cle, g] of [[E, 'murSafranPale', 53], [O, 'betonSombre', 97]] as [M4, MatKey, number][]) { b.add(cle, plate(rect(-LONG / 2, -1, LONG / 2, YM), [], -CREUX, 0), m, false); panneau(T.mur(LONG, YM - SOL, 42, [YM - SOL], [126, 108, 84], 1.35, g), M(m, 0, (YM + SOL) / 2, 0.006), LONG, YM - SOL); }
  // Corniches qui font le tour, à trois ressauts, et acrotère.
  for (const y of [NIV[1], NIV[2], H]) { const h = y === H ? 0.06 : 0; for (const [e, y0, y1] of [[0.1, -0.34, -0.22], [0.19 + h, -0.22, -0.1], [0.3 + h * 3, -0.1, 0.02]]) L.add(T.corniche, prisme(e, y + y0, y + y1), undefined, 2.1); }
  L.add(T.corniche, prisme(0.1, TOIT - 0.1, TOIT + 0.06), undefined, 2.1);
  // Chaînage d'angle : léger pilastre de part et d'autre du pan coupé.
  for (const k of [-1, 1]) for (const [a, c] of [[YM, NIV[1] - 0.34], [NIV[1], NIV[2] - 0.34], [NIV[2], H - 0.34]]) p(F, 'enduitGris', 0.3, c - a, 0.05, k * (A - 0.16), (a + c) / 2, 0.012);

  // --- Fenêtres --------------------------------------------------------------------------------
  /** Persienne à lames : bâti et lames inclinées. */
  const persienne = (m: M4, mat: THREE.Material, w: number, h: number) => { for (const k of [-1, 1]) L.boite(mat, 1.3, m, 0.055, h, 0.035, k * (w / 2 - 0.0275), h / 2, 0); for (const y of [0.05, h * 0.5, h - 0.05]) L.boite(mat, 1.3, m, w, 0.1, 0.03, 0, y, 0); const n = Math.round(h / 0.075); for (let i = 1; i < n; i++) L.add(mat, new THREE.BoxGeometry(w - 0.1, 0.055, 0.008).rotateX(0.6).translate(0, (i * h) / n, 0), m, 1.3); };
  const grilles = (mat: THREE.Material, m: M4, w: number, h: number, pas: number, x: number, y: number, z: number, cap = 0) => { const g = new THREE.PlaneGeometry(w, h), u = g.getAttribute('uv'), n = w / pas; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * n); L.add(mat, g, M(m, x, y, z, cap)); };
  const balcon = (m: M4, x: number, y: number, w: number, d: number) => {
    q(m, T.corniche, w + 0.12, 0.09, d + 0.08, x, y + 0.05, d / 2); q(m, T.corniche, w, 0.08, d - 0.04, x, y - 0.03, d / 2); grilles(F3.volutes, m, w, 0.98, 0.66, x, y + 0.6, d); for (const k of [-1, 1]) { grilles(F3.volutes, m, d, 0.98, 0.66, x + (k * w) / 2, y + 0.6, d / 2, Math.PI / 2); q(m, T.fonte, 0.045, 1.04, 0.045, x + (k * w) / 2, y + 0.62, d); }
    q(m, T.fonte, w + 0.06, 0.045, 0.06, x, y + 1.12, d); q(m, T.fonte, w, 0.03, 0.03, x, y + 0.13, d);
  };
  const encadrer = (m: M4, t: P2[], dehors: P2[], ep: number, mat = T.corniche) => L.add(mat, plate(dehors, [t], 0, ep), m, 2.1);
  // Premier étage : arc, double moulure, croisée de bois sombre et grilles de fonte.
  encadrer(F, baiesF[0], baie(1.86, NIV[0] + 0.05, 3.2), 0.07); encadrer(F, baie(1.98, NIV[0] + 0.05, 3.27), baie(2.24, NIV[0] + 0.05, 3.42), 0.045);
  b.add('toileNoire', plate(baiesF[0], [], -CREUX + 0.01, -CREUX + 0.02), F, false);
  for (const x of [-0.73, -0.36, 0.36, 0.73]) q(F, T.boisNoir, 0.09, 2.85, 0.09, x, NIV[0] + 1.45, -0.16); q(F, T.boisNoir, 0.07, 2.95, 0.07, 0, NIV[0] + 1.5, -0.14); for (const y of [0.12, 1.35, 2.28]) q(F, T.boisNoir, 1.5, 0.09, 0.08, 0, NIV[0] + y, -0.14);
  for (let i = 0; i < 9; i++) q(F, T.fonte, 0.024, 2.2, 0.024, -0.66 + i * 0.165, NIV[0] + 1.15, -0.07); for (const [y, h] of [[1.72, 0.42], [0.45, 0.5]]) { grilles(F3.grille, F, 1.46, h, 0.21, 0, NIV[0] + y, -0.06); for (const k of [-1, 1]) q(F, T.fonte, 1.5, 0.028, 0.03, 0, NIV[0] + y + (k * h) / 2, -0.06); }
  // Deuxième : persiennes pâles sous un fond de baie écaillé ; troisième : store blanc à demi tiré, linge bleu au balcon.
  for (const [i, h] of [[1, 2.9], [2, 2.7]]) { const t = baiesF[i], y = NIV[i] + 0.06, w = i === 1 ? 1.44 : 1.4; encadrer(F, t, rect(-w / 2 - 0.16, y, w / 2 + 0.16, y + h + 0.13), 0.06); encadrer(F, rect(-w / 2 - 0.2, y, w / 2 + 0.2, y + h + 0.17), rect(-w / 2 - 0.3, y, w / 2 + 0.3, y + h + 0.28), 0.035); b.add('toileNoire', plate(t, [], -CREUX + 0.01, -CREUX + 0.02), F, false); q(F, i === 1 ? T.boisNoir : T.corniche, w, 0.5, 0.08, 0, y + h - 0.28, -0.17); }
  for (let i = 0; i < 4; i++) persienne(M(F, -0.53 + i * 0.353, NIV[1] + 0.1, -0.12 + (i % 2) * 0.012), T.voletPale, 0.35, 2.32);
  p(F, 'blanc', 1.3, 1.25, 0.04, 0, NIV[2] + 1.66, -0.13); q(F, T.voletPale, 1.38, 0.1, 0.1, 0, NIV[2] + 2.28, -0.12); b.add('carreau', plate(rect(-0.64, NIV[2] + 0.1, 0.64, NIV[2] + 1.1), [], -0.17, -0.16), F, false);
  balcon(F, 0, NIV[1], 2.15, 0.44); balcon(F, 0, NIV[2], 2.05, 0.42);
  b.add('azur', new THREE.PlaneGeometry(1.1, 0.72, 16, 4).translate(0.05, NIV[2] + 0.66, 0.33), F, false); for (const [x, w] of [[-0.3, 0.26], [0.34, 0.3]]) p(F, 'toileBleue', w, 0.5, 0.05, x, NIV[2] + 0.5, 0.24);
  const fenetre = (m: M4, x: number, y: number, w: number, h: number, v: 'ferme' | 'ouvert' | 'store' | 'demi', mat: THREE.Material) => {
    b.add('carreau', plate(ouvre(x, y, w, h), [], -0.2, -0.18), m, false); encadrer(m, ouvre(x, y, w, h), rect(x - w / 2 - 0.13, y - 0.02, x + w / 2 + 0.13, y + h + 0.13), 0.035); q(m, T.corniche, w + 0.36, 0.08, 0.13, x, y - 0.05, 0.05);
    for (const k of [-1, 0, 1]) q(m, T.boisNoir, 0.06, h, 0.05, x + k * (w / 2 - 0.03), y + h / 2, -0.16); q(m, T.boisNoir, w, 0.05, 0.05, x, y + h * 0.72, -0.16);
    if (v === 'store') p(m, 'blanc', w - 0.04, h * 0.7, 0.03, x, y + h * 0.65, -0.1);
    if (v === 'ferme') for (const k of [-1, 1]) persienne(M(m, x + (k * w) / 4, y + 0.02, -0.07), mat, w / 2 - 0.01, h - 0.04);
    if (v === 'ouvert' || v === 'demi') for (const k of [-1, 1]) { const a = v === 'demi' && k > 0 ? 1.15 : 0.22 + r() * 0.3; persienne(M(m, x + k * (w / 2 + 0.03 + Math.cos(a) * w * 0.25), y + 0.02, 0.05 + Math.sin(a) * w * 0.25, -k * a), mat, w / 2, h - 0.04); }
  };
  NIV.forEach((y, j) => {
    xO.forEach((x, i) => { const g = (i * 5 + j * 3) % 7; fenetre(O, x, y + 0.12, 1.15, 2.7, g === 2 ? 'store' : g < 5 ? 'ferme' : 'ouvert', i % 4 === 3 ? T.voletPale : T.voletTaupe); if (j) balcon(O, x, y, 1.7, 0.4); });
    xE.forEach((x, i) => { const g = (i * 3 + j * 5) % 6; fenetre(E, x, y + 0.35, 1.02, 2.4, g === 0 ? 'demi' : g === 4 ? 'ferme' : g === 2 ? 'store' : 'ouvert', T.voletTaupe); });
    // Près de l'angle, à l'est, de simples panneaux aveugles moulurés.
    if (j) encadrer(E, rect(XE + 1.35, y + 0.4, XE + 2.35, y + 2.75), rect(XE + 1.25, y + 0.3, XE + 2.45, y + 2.85), 0.03);
  });
  b.add('toileNoire', plate(lucarne, [], -0.2, -0.19), E, false);

  // --- Balcon filant du premier étage, ses balustres et l'enseigne --------------------------------
  const saillie = 0.85, LO = 11.5, X1 = XO + 0.2, y1 = NIV[0], LF = A * 2 + 0.9;
  for (const [m, l, x, d] of [[F, LF, 0, saillie], [O, LO, X1 - LO / 2, saillie], [E, 1.15, XE + 0.42, 0.74]] as [M4, number, number, number][]) { q(m, T.bordeaux, l, 0.15, d + 0.12, x, y1 - 0.065, (d + 0.12) / 2); q(m, T.bordeauxSain, l + 0.05, 0.045, d + 0.17, x, y1 + 0.03, (d + 0.17) / 2); q(m, T.bordeaux, l - 0.12, 0.17, d - 0.03, x, y1 - 0.225, (d - 0.03) / 2); q(m, T.bordeauxSain, l - 0.3, 0.1, d - 0.2, x, y1 - 0.35, (d - 0.2) / 2); }
  const garde = (m: M4, w: number, x: number, z: number, cap = 0) => { const f = M(m, x, y1 + 0.05, z, cap); grilles(F3.balustres, f, w, 1, 0.5, 0, 0.53, 0); for (const [y, e] of [[0.03, 0.05], [1.05, 0.06]]) q(f, T.fonte, w + 0.04, 0.04, e, 0, y, 0); for (const k of [-1, 1]) q(f, T.fonte, 0.05, 1.08, 0.05, (k * w) / 2, 0.54, 0); };
  garde(F, LF - 0.12, 0, saillie); garde(O, LO, X1 - LO / 2, saillie); garde(E, 1.3, XE + 0.24, 0.74); garde(O, saillie, X1 - LO, saillie / 2, Math.PI / 2); garde(E, 0.74, XE + 0.9, 0.37, Math.PI / 2);
  q(F, T.fonte, 2.74, 1.3, 0.05, -0.42, y1 + 0.7, saillie + 0.06, 0.012); panneau(T.enseigne, M(F, -0.42, y1 + 0.7, saillie + 0.09).multiply(new THREE.Matrix4().makeRotationZ(0.012)), 2.72, 1.28);
  q(O, T.fonte, 8.4, 0.95, 0.05, X1 - 5.1, y1 + 0.56, saillie + 0.05); panneau(T.longue, M(O, X1 - 5.1, y1 + 0.56, saillie + 0.08), 8.3, 0.9);
  for (const x of [X1 - 7.6, X1 - 5.1, X1 - 2.6]) { tube('fer', [[x, y1 + 1.1, saillie], [x, y1 + 1.62, saillie + 0.1], [x, y1 + 1.6, saillie + 0.5]], 0.018, O, 8); b.add('fer', new THREE.ConeGeometry(0.15, 0.16, 12, 1, true).translate(x, y1 + 1.55, saillie + 0.54), O, false); b.add('lampe', new THREE.SphereGeometry(0.075, 8, 6).translate(x, y1 + 1.49, saillie + 0.54), O, false); }
  // Le néon éteint : deux tubes jumeaux sur leurs barres, et des fils qui pendent.
  for (const { x, y, k, traits } of ECRITURE) for (const t of traits) for (const d of [0, 0.026]) L.add(T.fonte, tuyau(t.map(([a, c], i): V3 => [x + (a + c * 0.28) * k + d, y + c * k - d * 0.6, 0.36 + (i % 5) * 0.012 + d]), 0.0125, t.length * 6), F, 0.8);
  for (const [y, a, c] of [[7.02, -1.34, 1.5], [7.66, -1.1, 1.28], [7.35, -1.24, 1.4]]) { q(F, T.fonte, c - a, 0.022, 0.022, (a + c) / 2, y, 0.33); for (const x of [a + 0.14, c - 0.14]) q(F, T.fonte, 0.02, 0.02, 0.34, x, y, 0.17); }
  for (let i = 0; i < 9; i++) { const x = -1.3 + i * 0.33 + r() * 0.1, l = 0.2 + r() * 0.5; tube('toileNoire', [[x, 7.7, 0.3], [x + (r() - 0.5) * 0.2, 7.55 - l * 0.4, 0.3 - r() * 0.15], [x + (r() - 0.5) * 0.35, 7.5 - l, 0.12]], 0.007, F, 8); }

  // --- Entablement effondré : vide noir, caisson jauni, rouleaux, moulures et planches qui pendent ------
  p(F, 'toileNoire', A * 2 + 0.3, 0.62, 0.06, 0, 4.42, 0.02); q(F, T.planche, A * 2 + 0.1, 0.34, 0.34, 0, 3.86, 0.12); q(F, T.moulure, A * 2 + 0.22, 0.09, 0.5, 0, 4.03, 0.24); q(F, T.moulure, A * 2 + 0.34, 0.17, 0.64, 0.02, 4.2, 0.31, 0.01); q(F, T.boisNoir, A * 2 + 0.2, 0.05, 0.56, 0, 4.31, 0.28);
  p(F, 'murSafranPale', 1.06, 0.27, 0.3, -1.36, 4.47, 0.38); L.add(T.bordeaux, new THREE.CylinderGeometry(0.065, 0.065, 2.5, 12).rotateZ(Math.PI / 2).translate(0.5, 4.41, 0.42), F, 1.6); L.add(T.moulure, new THREE.CylinderGeometry(0.045, 0.045, 2.6, 10).rotateZ(Math.PI / 2 + 0.02).translate(0.5, 4.54, 0.34), F, 1.6); q(F, T.moulure, 0.42, 0.34, 0.5, 1.72, 4.43, 0.3, -0.05);
  q(F, T.boisNoir, 1.9, 0.07, 0.09, -1.05, 4.07, 0.57, 0.075); q(F, T.moulure, 1.5, 0.05, 0.06, 0.9, 4.1, 0.6, -0.035); q(F, T.boisNoir, 0.8, 0.06, 0.05, -1.72, 3.98, 0.5, -0.32);
  tube('toileNoire', [[-1.55, 3.72, 0.36], [-0.6, 3.69, 0.42], [0.5, 3.73, 0.4], [1.3, 3.7, 0.34]], 0.045, F, 16);
  for (let i = 0; i < 7; i++) tube('toileNoire', [[-A - 0.1, 3.98 + i * 0.03, 0.5], [-0.9 + r() * 0.5, 3.8 + r() * 0.12, 0.58], [0.7, 3.78 + r() * 0.16, 0.56], [A + 0.25, 3.95 + i * 0.05, 0.42]], 0.009, F, 18);
  // Angle est : la corniche tombée laisse voir la brique creuse et le mortier.
  const gravats = (m: M4, x0: number, x1: number, y: number, h: number, z: number, n: number) => { for (let i = 0; i < n; i++) { const e = 0.022 + r() ** 2 * 0.085, g = new THREE.IcosahedronGeometry(e, 1), a = g.getAttribute('position'); for (let k = 0; k < a.count; k++) { const f = 0.78 + 0.44 * Math.abs(Math.sin(a.getX(k) * 97 + a.getY(k) * 61 + a.getZ(k) * 43 + i)); a.setXYZ(k, a.getX(k) * f * 1.5, a.getY(k) * f, a.getZ(k) * f); } g.computeVertexNormals(); L.add(i % 3 ? T.moulure : T.corniche, g.rotateZ(r() * 3).translate(x0 + r() * (x1 - x0), y + (r() - 0.5) * h, r() * z), m, 1.9); } };
  gravats(E, XE + 0.05, XE + 1.5, 4.35, 0.8, 0.32, 120); gravats(E, XE + 1.3, XE + 3.6, 4.5, 0.34, 0.24, 80); gravats(F, 1.75, 2.15, 4.3, 0.7, 0.4, 36);
  for (let i = 0; i < 5; i++) { const x = XE + 0.95 + i * 0.3, y = 4.5 - (i % 2) * 0.16; b.add('ocreRouge', new THREE.BoxGeometry(0.27, 0.14, 0.2).rotateZ((r() - 0.5) * 0.25).translate(x, y, 0.13), E, false); for (const k of [-1, 0, 1]) for (const l of [-1, 1]) p(E, 'toileNoire', 0.05, 0.04, 0.01, x + k * 0.08, y + l * 0.033, 0.232); }
  p(E, 'toileNoire', 0.5, 0.26, 0.05, XE + 1.25, 4.28, 0.12); q(E, T.corniche, 0.75, 0.13, 0.4, XE + 0.3, 4.86, 0.22, -0.06); q(E, T.corniche, 0.9, 0.1, 0.3, XE + 0.45, 4.72, 0.16, -0.04);
  for (const [e, y0, y2] of [[0.12, 4.62, 4.74], [0.22, 4.74, 4.86], [0.32, 4.86, 4.96]]) q(E, T.corniche, LONG - 3.6, y2 - y0, e, XE + 3.6 + (LONG - 3.6) / 2, (y0 + y2) / 2, e / 2);
  q(E, T.boisNoir, 2.3, 0.09, 0.12, XE + 2.5, 4.2, 0.24, -0.11); q(E, T.moulure, 1.7, 0.06, 0.08, XE + 2.1, 4.02, 0.34, 0.07);
  for (let i = 0; i < 6; i++) tube('toileNoire', [[XE + 0.1, 4.2 - i * 0.07, 0.3], [XE + 1.4, 3.85 + r() * 0.3, 0.45], [XE + 3 + r(), 4 + r() * 0.3, 0.3], [XE + 5.5 + r() * 2, 4.4, 0.05]], 0.01, E, 18);
  for (const [x, y, z, t] of [[XE + 3.5, 4.95, 0.3, 0.34], [XE + 4.15, 4.85, 0.34, 0.42], [XE + 4.7, 4.95, 0.25, 0.28]]) b.add('broussaille', new THREE.IcosahedronGeometry(t, 1).translate(x, y, z), E, false);
  b.add('broussaille', new THREE.IcosahedronGeometry(0.24, 1).translate(-A + 0.15, TOIT + 0.12, -0.2), F, false);

  // --- Rez-de-chaussée : rideau de fer entre les deux piliers peints ------------------------------
  /** Tablier de lames bombées ; `bosses` : bas et haut de la partie enfoncée, qui fait des rouleaux. */
  const tablier = (w: number, h: number, bosses?: [number, number]) => { const n = Math.round(h / LAME) * 3, g = new THREE.PlaneGeometry(w, h, bosses ? 12 : 1, n), a = g.getAttribute('position'); for (let i = 0; i < a.count; i++) { const y = a.getY(i) + h / 2, f = (y / LAME) % 1; let z = 0.015 * Math.sin(Math.min(1, f * 1.1) * Math.PI); if (bosses && y > bosses[0] && y < bosses[1]) { const t = (y - bosses[0]) / (bosses[1] - bosses[0]); z += 0.11 * Math.abs(Math.sin(t * Math.PI * 4)) * (0.75 + 0.25 * Math.cos(a.getX(i) * 2.3)); } a.setZ(i, z); } g.computeVertexNormals(); return g; };
  const nc = Math.round(2.7 / LAME) * LAME, rideauF = T.rideau(1.78, nc, 1);
  L.add(rideauF, tablier(1.78, nc), M(F, 0, 0.56 + nc / 2, 0.02)); q(F, T.bordeauxSain, 1.86, 0.42, 0.07, 0, SOL + 0.2, 0.06); q(F, T.bordeaux, 1.86, 0.05, 0.1, 0, SOL + 0.43, 0.07); panneau(T.chaux, M(F, -0.28, SOL + 0.1, 0.1), 1.1, 0.2);
  for (const k of [-1, 1]) { q(F, T.bordeaux, 0.1, 3.3, 0.16, k * 0.94, SOL + 1.62, 0.1); q(F, T.boisNoir, 0.05, 3.2, 0.06, k * 0.87, SOL + 1.6, 0.17); }
  L.add(T.bordeauxSain, new THREE.ExtrudeGeometry(new THREE.Shape([[0, 3.22], [0.4, 3.3], [0.4, 3.68], [0, 3.68]].map(([z, y]) => new THREE.Vector2(z, y))), { depth: 2, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(1, 0, 0), F, 1.5);
  panneau(T.coffre, M(F, 0, 3.5, 0.405), 1.96, 0.36);
  for (const [k, mot, debut, g] of [[-1, 'DISCO', 0.2, 23], [1, 'MAGHREB', 0.02, 61]] as [number, string, number, number][]) {
    const x = k * (A - 0.47); q(F, T.planche, 1, 3.6, 0.3, x, SOL + 1.76, 0.06); panneau(T.pilier(mot, debut, g, 1, 2.76), M(F, x, SOL + 1.38, 0.216), 1, 2.76);
    for (const [e, w, z] of [[-0.34, 0.25, 0.05], [-0.03, 0.27, 0.035], [0.31, 0.28, 0.055]]) q(F, T.planche, w, 1.02, z, x + e, SOL + 3.22, 0.21 + z / 2); for (const e of [-0.19, 0.14]) q(F, T.boisNoir, 0.035, 1.04, 0.03, x + e, SOL + 3.22, 0.22);
    q(F, T.boisNoir, 0.12, 3.6, 0.2, k * (A + 0.05), SOL + 1.78, 0.02); q(F, T.fonte, 0.03, 0.36, 0.03, x - k * 0.33, 3.25, 0.3);
  }
  // Façade est : rideau enfoncé, coffre brun, sens interdit, puis mur aveugle, portes et climatiseur.
  q(E, T.planche, 0.62, 3.9, 0.16, XE + 0.3, SOL + 1.9, 0.04); q(E, T.boisNoir, 0.14, 3.5, 0.3, XE + 0.7, SOL + 1.75, 0.12);
  const nE = Math.round(2.3 / LAME) * LAME; L.add(T.rideau(2.24, nE, 5), tablier(2.24, nE, [0.5, 1.35]), M(E, XE + 1.82, 0.78 + nE / 2, 0.06)); b.add('beton', plate([[XE + 0.72, -0.1], [XE + 3.05, -0.1], [XE + 3.05, 0.74], [XE + 0.72, 0.8]], [], 0, 0.3), E, false); q(E, T.bordeauxSain, 2.4, 0.36, 0.46, XE + 1.95, 3.34, 0.23, -0.02); q(E, T.bordeaux, 1.1, 0.3, 0.5, XE + 1.2, 3.7, 0.26); q(E, T.boisNoir, 0.16, 3.2, 0.3, XE + 2.95, SOL + 1.6, 0.12);
  const rE = T.rideau(1.9, nE, 9); for (const [x, v] of [[8.2, 'porte'], [11.9, 'rideau'], [16, 'rideau'], [20.5, 'porte'], [24.6, 'rideau']] as [number, string][]) { q(E, T.corniche, 2.2, 0.16, 0.12, XE + x, 2.86, 0.06); for (const k of [-1, 1]) q(E, T.corniche, 0.14, 2.7, 0.08, XE + x + k * 1.03, SOL + 1.3, 0.04); if (v === 'rideau') L.add(rE, tablier(1.9, nE), M(E, XE + x, SOL + 0.25 + nE / 2, 0.03)); else for (const k of [-1, 1]) { q(E, T.boisNoir, 0.92, 2.5, 0.06, XE + x + k * 0.48, SOL + 1.28, 0.03); for (const y of [0.55, 1.5]) q(E, T.boisNoir, 0.62, 0.7, 0.03, XE + x + k * 0.48, SOL + y + 0.1, 0.07); } }
  p(E, 'toileVerte', 1.9, 0.6, 0.12, XE + 16, 3.45, 0.1);
  const disque = at(A + 0.5, 3.02, ZF + 0.5, 0.12); b.add('beton', new THREE.CylinderGeometry(0.376, 0.376, 0.025, 32).rotateX(Math.PI / 2), disque, false); panneau(T.sensInterdit, disque.clone().multiply(at(0, 0, 0.016)), 0.76, 0.76); tube('fer', [[A + 0.5, 3.02, ZF + 0.48], [A + 0.3, 3.05, ZF - 0.1]], 0.022, undefined, 2);
  // Enseigne de l'hôtel, sur deux potences.
  const XH = XE + 3.1, ZH = 1.25; for (const y of [5.15, 7]) { q(E, T.fonte, 0.05, 0.06, ZH - 0.3, XH, y, (ZH - 0.3) / 2); q(E, T.fonte, 0.12, 0.34, 0.03, XH, y, 0.02); } q(E, T.fonte, 0.06, 2.3, 0.06, XH, 6.05, ZH - 0.42); q(E, T.bordeauxSain, 0.13, 2.14, 0.8, XH, 6.08, ZH + 0.02); for (const k of [-1, 1]) panneau(T.hotel, M(E, XH + k * 0.068, 6.08, ZH + 0.02, (k * Math.PI) / 2), 0.76, 2.1);
  tube('toileNoire', [[XE + 0.5, 6.6, 0.02], [XE + 0.9, 6.9, 0.12], [XE + 1.15, 6.7, 0.1], [XE + 0.95, 6.55, 0.1], [XE + 1.3, 7, 0.3], [XE + 4, 8.6, 3], [XE + 9, 9.6, 7.5]], 0.016, E, 40);
  for (const [x, y] of [[XE + 0.5, NIV[1] - 0.7], [XE + 2.9, NIV[2] - 0.6], [XE + 6.2, NIV[1] - 0.5]]) tube('toileNoire', [[x, y, 0.03], [x + 1, y - 0.18, 0.05], [x + 2.3, y + 0.05, 0.03], [x + 4, y + 0.3, 0.03]], 0.008, E, 14);
  tube('toileNoire', [[0.9, 15.4, 0.03], [1.25, 14.6, 0.05], [1.35, 13.4, 0.34], [1.3, 11, 0.04], [0.9, 9.9, 0.05], [1.5, 9.2, 0.34], [1.4, 7.6, 0.04], [1.55, 6.3, 0.05]], 0.009, F, 34);

  // --- Façade ouest : longue suite de rideaux sombres, puis commerces ouverts -----------------------
  const rO = T.rideau(2.6, nc, 13); for (let i = 0; i < 3; i++) { const x = XO - 1.9 - i * 2.9; L.add(rO, tablier(2.6, nc), M(O, x, 0.3 + nc / 2, 0.05)); q(O, T.bordeauxSain, 2.8, 0.5, 0.36, x, 3.3, 0.18); for (const k of [-1, 1]) q(O, T.boisNoir, 0.13, 3.1, 0.16, x + k * 1.38, 1.6, 0.08); q(O, T.boisNoir, 2.8, 0.55, 0.5, x, 3.95, 0.25); }
  q(O, T.moulure, 9, 0.3, 0.16, XO - 4.8, 0.18, 0.12);
  [['rougeUse', 'toileRouge'], ['beton', 'toileBleue'], ['volet', 'toileVerte'], ['toileGrenat', 'toileCreme']].forEach(([a, t], i) => { const x = XO - 11.6 - i * 4; p(O, 'carreau', 3, 2.9, 0.05, x, 1.5, 0.04); p(O, a as MatKey, 3.4, 0.6, 0.12, x, 3.4, 0.1); b.add(t as MatKey, new THREE.PlaneGeometry(3.3, 1.35).rotateX(-Math.PI / 2 + 0.4).translate(x, 2.85, 0.65), O, false); });
  for (const [m, x, y] of [[O, XO - 0.9, 8.3], [O, XO - 3.9, 10.4], [O, XO - 10.2, 6.7], [E, XE + 5.6, 3.7], [E, XE + 13.2, 7.4]] as [M4, number, number][]) { p(m, 'blanc', 0.85, 0.58, 0.34, x, y, 0.24); b.add('ardoise', new THREE.CylinderGeometry(0.21, 0.21, 0.02, 18).rotateX(Math.PI / 2).translate(x - 0.12, y, 0.42), m, false); for (let i = 0; i < 5; i++) b.add('blanc', new THREE.TorusGeometry(0.04 + i * 0.038, 0.004, 4, 18).translate(x - 0.12, y, 0.435), m, false); for (const k of [-1, 1]) p(m, 'fer', 0.04, 0.04, 0.42, x + k * 0.3, y - 0.31, 0.2); }
  /** Parabole : coupelle creuse, bras et tête, tournée vers le ciel du sud-est. */
  const parabole = (m: M4, x: number, y: number, R: number, mat: MatKey) => { const c = M(m, x, y, 0.62, 0.5); b.add(mat, new THREE.LatheGeometry(Array.from({ length: 7 }, (_, i) => new THREE.Vector2((R * i) / 6 + 0.001, R * 0.26 * (i / 6) ** 2)), 22).rotateX(Math.PI / 2 - 0.5), c, false); b.add(mat, new THREE.LatheGeometry(Array.from({ length: 7 }, (_, i) => new THREE.Vector2((R * (6 - i)) / 6 + 0.001, R * 0.26 * ((6 - i) / 6) ** 2 - 0.008)), 22).rotateX(Math.PI / 2 - 0.5), c, false); b.add('fer', tuyau([[0, -R * 0.9, 0.1], [0, -R * 0.5, R * 0.8], [0, 0, R * 1.05]], 0.012, 6, 4), c, false); b.add('blanc', new THREE.CylinderGeometry(0.035, 0.045, 0.1, 10).rotateX(Math.PI / 2).translate(0, 0.02, R), c, false); tube('fer', [[x, y - 0.3, 0], [x, y - 0.24, 0.45], [x, y, 0.6]], 0.02, m, 5); };
  for (const [m, x, y, R, c] of [[O, XO - 0.35, 9.75, 0.42, 'beton'], [O, XO - 0.3, 10.7, 0.3, 'rosePale'], [O, XO - 0.6, 11.5, 0.46, 'beton'], [O, XO - 0.35, 7, 0.3, 'beton'], [O, XO - 6.4, 12.2, 0.44, 'blanc'], [O, XO - 13, H + 1.4, 0.48, 'blanc'], [E, XE + 15.4, H + 1.4, 0.48, 'beton']] as [M4, number, number, number, MatKey][]) parabole(m, x, y, R, c);
  // Fils tendus au-dessus des rues, et leur écarteur.
  for (const [a, z] of [[-1, 8], [-1, 7.35], [-1, 6.6], [1, 8.8], [1, 5.4]] as [number, number][]) tube('fer', [[a * A, z, ZF - 0.6], [a * 8, z - 0.5, ZF + 1.2], [a * 15.5, z + 0.5, ZF + 2.6]], 0.012, undefined, 14); b.box('fer', 0.03, 1.5, 0.03, -5.2, 7, ZF + 0.55, false);

  // --- La cassette ajourée, pendue par deux chaînes à sa potence ----------------------------------
  const CX = -A - 1.28, CZ = ZF + 0.72, CY = 4.18, C = at(CX, CY, CZ, 0.05);
  const rond = (x: number, y: number, R: number, l: number, h: number): P2[] => [[x - l / 2 + R, y - h / 2], [x + l / 2 - R, y - h / 2], [x + l / 2, y - h / 2 + R], [x + l / 2, y + h / 2 - R], [x + l / 2 - R, y + h / 2], [x - l / 2 + R, y + h / 2], [x - l / 2, y + h / 2 - R], [x - l / 2, y - h / 2 + R]];
  const roue = (x: number): P2[] => Array.from({ length: 48 }, (_, i) => { const a = -(i / 48) * Math.PI * 2, q = i % 8 < 2 ? 0.072 : 0.108; return [x + Math.cos(a) * q, 0.08 + Math.sin(a) * q]; });
  const coque = new THREE.Shape(rond(0, 0, 0.055, 1.5, 0.84).map(([x, y]) => new THREE.Vector2(x, y))); const trousC = [roue(-0.38), roue(0.38), rect(-0.13, -0.01, -0.03, 0.17), rect(-0.27, -0.35, -0.21, -0.305), rect(0.16, -0.35, 0.22, -0.305), ...[-0.4, 0.33].map((x) => Array.from({ length: 10 }, (_, i): P2 => [x + Math.cos(i * -0.628) * 0.024, -0.325 + Math.sin(i * -0.628) * 0.024]))].map((t) => new THREE.Path(t.map(([x, y]) => new THREE.Vector2(x, y)))); coque.holes.push(...trousC);
  const gc = new THREE.ExtrudeGeometry(coque, { depth: 0.13, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).translate(0, 0, -0.065), uc = gc.getAttribute('uv'), pc = gc.getAttribute('position'); for (let i = 0; i < uc.count; i++) uc.setXY(i, pc.getX(i) / 1.53 + 0.5, pc.getY(i) / 0.87 + 0.5); L.add(T.cassette, gc, C);
  for (const k of [-1, 1]) q(C, T.moulure, 0.2, 0.05, 0.15, k * 0.58, -0.435, 0);
  for (const k of [-0.53, 0.5]) for (let i = 0; i < 9; i++) b.add('fer', new THREE.TorusGeometry(0.026, 0.0075, 5, 10).scale(0.72, 1.35, 1).rotateY((i % 2) * 1.57 + 0.3).translate(CX + k, CY + 0.47 + i * 0.056, CZ), undefined, false);
  b.box('fer', 1.95, 0.045, 0.045, CX + 0.1, CY + 0.98, CZ, false); tube('fer', [[CX - 0.1, CY + 1, CZ], [-A - 0.62, y1 + 0.78, CZ], [-A - 0.3, y1 + 0.82, CZ]], 0.02, undefined, 8);

  // --- Trottoir en pointe ---------------------------------------------------------------------------
  // Les rives suivent exactement les deux chaussées ; la pointe s'arrondit entre elles, sans jamais mordre dessus.
  const local = ([x, z]: P2): P2 => { const [px, pz] = place.position, cs = Math.cos(place.cap), sn = Math.sin(place.cap); return [(x - px) * cs - (z - pz) * sn, (x - px) * sn + (z - pz) * cs]; };
  const rue = (id: string) => hm.roads.find((x) => x.road.id === id)!, ilot = fourche(rue('disco-sud'), rue('disco-nord'), POINTE);
  const [est, ouest] = ilot.rives.map((l) => l.map(local).filter(([, z]) => z > ZB - 1).reverse()), nez = ilot.arc(POINTE).map(local);
  const brut = [...est, ...nez, ...ouest.reverse()], contour: P2[] = [brut[0]];
  for (let i = 1; i < brut.length; i++) { const [a, z] = brut[i - 1], [x, y] = brut[i], n = Math.ceil(Math.hypot(x - a, y - z) / 0.2); for (let k = 1; k <= n; k++) contour.push([a + ((x - a) * k) / n, z + ((y - z) * k) / n]); }
  const forme = (l: P2[]) => new THREE.Shape(l.map(([x, z]) => new THREE.Vector2(x, -z)));
  b.add('beton', new THREE.ExtrudeGeometry(forme(contour), { depth: 0.595, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, SOL - 0.6, 0));
  const LIGNE = -A - 0.12, dessus = (mat: THREE.Material, l: P2[]) => L.add(mat, new THREE.ShapeGeometry(forme(l)).rotateX(-Math.PI / 2).translate(0, SOL, 0), undefined, 2);
  dessus(T.damier, couper(contour, LIGNE, 1)); dessus(T.lustre, couper(contour, LIGNE, -1));
  // Salissures, découpées au même contour.
  const gs = new THREE.ShapeGeometry(forme(couperZ(contour, 6.6))).rotateX(-Math.PI / 2).translate(0, SOL + 0.004, 0), us = gs.getAttribute('uv'), ps = gs.getAttribute('position'); for (let i = 0; i < us.count; i++) us.setXY(i, (ps.getX(i) + 9) / 18, (17.6 - ps.getZ(i)) / 11); L.add(T.solSale, gs);
  // Bordure : blocs d'environ un mètre, rouges et blancs, écaillés, déchaussés par endroits ou remplacés par du ciment.
  const profil: P2[] = [[-0.17, 0.012], [-0.03, 0.016], [0.012, 0.008], [0.04, -0.03], [0.05, -0.4]];
  const normale = (i: number): P2 => { const [ax, az] = contour[Math.max(0, i - 1)], [bx, bz] = contour[Math.min(contour.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1; return [-(bz - az) / l, (bx - ax) / l]; }, cs = contour.reduce((a, [x, z], i) => { const n = normale(i); return a + Math.sign(x * n[0] + (z - 2) * n[1]); }, 0) > 0 ? 1 : -1;
  for (let i = 0, n = 0; i < contour.length - 1; n++) {
    const f = Math.min(contour.length - 1, i + 4 + Math.floor(r() * 3)), use = r(), mat = use > 0.86 ? T.kerbNu : n % 2 ? T.kerbRouge : T.kerbBlanc, dy = -r() * 0.022 - (use < 0.1 ? 0.035 : 0), de = -r() * 0.014, pos: number[] = [], idx: number[] = [], uv: number[] = [];
    for (let k = i; k <= f; k++) { const [x, z] = contour[k], [nx, nz] = normale(k).map((e) => e * cs); profil.forEach(([e, y], j) => { const u = k === i ? 0.012 : k === f ? -0.012 : 0, [ax, az] = contour[Math.min(contour.length - 1, k + 1)], [bx, bz] = contour[Math.max(0, k - 1)], l = Math.hypot(ax - bx, az - bz) || 1, creve = j > 0 && j < 4 ? (r() - 0.6) * 0.014 : 0; pos.push(x + nx * (e + de + creve) + ((ax - bx) / l) * u, SOL + y + dy + creve, z + nz * (e + de + creve) + ((az - bz) / l) * u); uv.push((k * 0.2) / 0.9, (j * 0.11) / 0.9); }); }
    for (let k = 0; k < f - i; k++) for (let j = 0; j < profil.length - 1; j++) { const a = k * profil.length + j, c = a + profil.length; idx.push(...(cs < 0 ? [a, c, a + 1, a + 1, c, c + 1] : [a, a + 1, c, a + 1, c + 1, c])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); L.add(mat, g); i = f;
  }

  // --- La rue : voitures en stationnement à gauche, cône, placette --------------------------------
  const cote = (k: number, ec: number): [number, number, number] => { const l = rue('disco-nord').pts.map((e) => local(e as P2)); let reste = k; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], d = Math.hypot(bx - ax, bz - az); if (reste < d) { const t = reste / d, ux = (bx - ax) / d, uz = (bz - az) / d; return [ax + (bx - ax) * t + uz * ec, az + (bz - az) * t - ux * ec, Math.atan2(-uz, ux)]; } reste -= d; } return [0, 0, 0]; };
  const loinMur = Math.sign(cote(20, 1)[0] - cote(20, 0)[0]) < 0 ? 1 : -1; // côté opposé à l'immeuble
  ([[17.5, 1.95, 2], [22.6, 2, 1], [27.9, 1.95, 0], [33.3, 2, 6], [39, 1.95, 3]] as [number, number, number][]).forEach(([k, e, t], i) => { const [x, z, cap] = cote(k, e * loinMur); auto(b, at(x, s.sol(x, z) + 0.03, z, cap + (i % 2 ? 0.02 : Math.PI - 0.015)), t); });
  { const [x, z] = cote(12.4, 1.5 * loinMur), y = s.sol(x, z) + 0.03; b.add('rougeUse', new THREE.ConeGeometry(0.14, 0.68, 20).translate(x, y + 0.36, z), undefined, false); b.box('rougeUse', 0.38, 0.04, 0.38, x, y + 0.02, z, false); }
  // Placette dallée devant la pointe, entre les trottoirs.
  s.pave('paveGris', [-26, 9, 26, 37], 0.022);
  const arbres: [number, number, 'feuillu', number][] = [];
  for (const z of [17.5, 22.5, 27.5]) { arbres.push([-23, z, 'feuillu', 0.62]); b.add('granit', new THREE.BoxGeometry(1.7, 0.12, 1.7).translate(-23, s.sol(-23, z) + 0.05, z), undefined, false); b.add('brun', new THREE.BoxGeometry(1.35, 0.13, 1.35).translate(-23, s.sol(-23, z) + 0.05, z), undefined, false); }
  for (const z of [20, 25]) bancFonte(b, b, at(-22.6, s.sol(-22.6, z) + 0.05, z, Math.PI / 2));
  for (const [x, z] of [[-15.5, 11.5], [-17.5, 25], [9.5, 25]]) lampadaire(b, undefined, x, z, s.sol(x, z), 4.2);
  L.poser(s.extra);
  return { ...s.finish({ arbres, zones: [[-12.5, -22, 12.5, 14]], libres: [[-10, 0, 10, 28], [-27.5, 12, -12.5, 32]], focus: [0, 7, ZF], plan: [[[-A, ZF], [A, ZF], [B, ZB], [-B, ZB]]] }), decor: { soir: { sol: 0.09, feuilles: [[-15, 7, 15, 32]], faces: [...[1, -1].map((k) => ({ cap: k * BIAIS, x: (k * (A + B)) / 2, z: (ZF + ZB) / 2, y: 8.7, l: LONG + 1, h: 18.5, saillie: 1.5 })), { cap: 0, x: 0, z: ZF, y: 8.7, l: A * 2 + 1.4, h: 18.5, saillie: 1.5 }] } } };
};
/** Garde la part d'un contour située au-delà de z = c. */
const couperZ = (l: P2[], c: number): P2[] => couper(l.map(([x, z]): P2 => [z, x]), c, 1).map(([z, x]) => [x, z]);
