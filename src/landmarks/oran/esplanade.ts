import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { at, rocher, type Builder, type MatKey, type P2 } from '../kit';
import type { Site, Zone } from '../site';
import type { Kind } from '../../world/vegetation';
import { auto } from './auto';
import { boule, TOUR, v3 } from './outils';

/** Hauteur de la rue de l'hôtel de ville au-dessus de la place. */
export const HAUT = 1.65;
type M4 = THREE.Matrix4;
type Lueur = 'neonRouge' | 'neonVert' | 'neonBlanc';
interface Outils {
  det: Builder; r: () => number;
  arbres: [number, number, Kind, number?, number?][];


}

/** Contour aux angles arrondis ; `q` : rayon de chaque angle. */
function arrondi(p: P2[], q = 2): P2[] {
  return p.flatMap(([x, z], i): P2[] => {
    const [ax, az] = p[(i + p.length - 1) % p.length], [bx, bz] = p[(i + 1) % p.length], la = Math.hypot(ax - x, az - z), lb = Math.hypot(bx - x, bz - z), d = Math.min(q, la * 0.45, lb * 0.45);
    const a: P2 = [x + ((ax - x) / la) * d, z + ((az - z) / la) * d], b: P2 = [x + ((bx - x) / lb) * d, z + ((bz - z) / lb) * d];
    return [0, 0.25, 0.5, 0.75, 1].map((t): P2 => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * x + t * t * b[0], u * u * a[1] + 2 * u * t * z + t * t * b[1]]; });
  });
}

/** La place telle que filmée en 2024 : rue haute et larges marches, terrasses à garde-corps, pelouses courbes, mâts et palmiers enrubannés de lumière. */
export function esplanade(s: Site, o: Outils) {
  const { b, extra } = s, { det, r, arbres } = o, I = at(0, 0, 0);
  const box = (d: Builder, m: M4, mat: MatKey, w: number, h: number, p: number, x: number, y: number, z: number, solide = false) => d.add(mat, new THREE.BoxGeometry(w, h, p).translate(x, y, z), m, solide);
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);
  const barre = (m: M4, mat: MatKey, a: [number, number], c: [number, number], e: number) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); det.add(mat, new THREE.BoxGeometry(l, e, e).rotateZ(Math.atan2(c[1] - a[1], c[0] - a[0])).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0), m, false); };
  const surface = (mat: MatKey, p: P2[], y: number) => b.add(mat, new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0), undefined, false);

  // --- Rue haute, trottoir et terrasses de part et d'autre des marches ---------------
  const X0 = -21.5, X1 = 35.6, BORD = -7, G0 = -8, G1 = 23;
  const massif = ([x0, z0, x1, z1]: Zone, sol: MatKey) => { const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2; box(b, I, 'granit', w, HAUT + 0.3, d, x, HAUT / 2 - 0.2, z, true); box(b, I, sol, w, 0.05, d, x, HAUT - 0.025, z, true); };
  massif([X0, -40, X1, BORD], 'paveGris'); massif([X1, -40, 37.6, -24.2], 'paveGris');
  const TERRASSES: Zone[] = [[X0, BORD, G0 - 2.6, -2.6], [G1 + 2.6, BORD, 33.2, 3]];
  for (const t of TERRASSES) massif(t, 'paveGris');
  box(b, I, 'bitume', X1 - X0, 0.04, 4.6, (X0 + X1) / 2, HAUT + 0.01, -12.3);
  for (const z of [-14.7, -9.9]) for (let x = X0 + 0.75, i = 0; x < X1; x += 1.5, i++) box(b, I, i % 2 ? 'rougeUse' : 'blanc', 1.5, 0.14, 0.2, x, HAUT + 0.06, z, true);
  for (let i = 0; i < 9; i++) box(b, I, 'blanc', 0.5, 0.02, 4.2, 4 + i, HAUT + 0.035, -12.3);
  // La rue redescend vers l'est, jusqu'au niveau de la ville.
  { const fin = -30.6, pente = (z0: number, z1: number, mat: MatKey, dy: number) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[X0, -0.3], [X0, HAUT + dy], [fin, 0.09 + dy], [fin, -0.3]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0); b.add(mat, g, undefined, true); };
    pente(-17, BORD, 'granit', 0); pente(-14.6, -10, 'bitume', 0.03); box(b, I, 'bitume', 5.4, 0.06, 4.6, fin - 2.6, 0.09, -12.3); }
  for (const [x, i] of [[-13.5, 0], [-2.8, 2], [18.2, 4], [26.5, 1]]) auto(b, at(x, HAUT, -13.3, x > 0 ? Math.PI : 0), i);

  // --- Grand escalier : quatre marches, un palier, puis sept marches ------------------
  const N = 11, h = HAUT / N, larg = G1 - G0, xm = (G0 + G1) / 2, profond = (i: number) => (N - 1 - i) * 0.42 + (i < 4 ? 1.3 : 0), pied = BORD + profond(0) + 0.42;
  for (let i = 0; i < N; i++) { const d = profond(i) + 0.42, y = h * (i + 1); box(b, I, 'dallePale', larg, h, d, xm, y - h / 2, BORD + d / 2, true); box(b, I, 'granit', larg, 0.045, 0.06, xm, y - 0.018, BORD + d); }
  // Rampants de pierre claire, puis mains courantes le long des marches.
  for (const [x0, x1] of [[G0 - 2.6, G0], [G1, G1 + 2.6]]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-BORD, 0], [-BORD, HAUT + 0.55], [-BORD - 0.7, HAUT + 0.55], [-pied - 0.1, 0.75], [-pied - 0.1, 0]].map(([z, y]) => new THREE.Vector2(z, y))), { depth: x1 - x0, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0, 0, 0); b.add('dallePale', g, undefined, true); }
  /** Garde-corps d'acier : poteaux, lisse large et rayons partant du pied de chaque panneau. */
  const garde = (ax: number, az: number, bx: number, bz: number, y = HAUT) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.9)), p = L / n, m = at(ax, y, az, -Math.atan2(bz - az, bx - ax));
    box(b, m, 'mat', L + 0.1, 0.09, 0.11, L / 2, 1.06, 0); box(det, m, 'mat', L, 0.04, 0.04, L / 2, 0.92, 0); box(det, m, 'mat', L, 0.04, 0.04, L / 2, 0.12, 0); b.solide(new THREE.BoxGeometry(L, 1.3, 0.12).translate(L / 2, 0.65, 0), m);
    for (let i = 0; i <= n; i++) box(det, m, 'mat', 0.08, 1.04, 0.08, i * p, 0.52, 0);
    for (let i = 0; i < n; i++) for (const [u, v] of [[0.04, 0.4], [0.04, 0.7], [0.18, 0.92], [0.5, 0.92], [0.82, 0.92], [0.96, 0.7], [0.96, 0.4]] as P2[]) barre(m, 'mat', [(i + 0.5) * p, 0.12], [(i + u) * p, v], 0.022);
  };
  const [est, ouest] = TERRASSES;
  garde(est[0] + 0.15, est[3] - 0.15, est[2] - 0.1, est[3] - 0.15); garde(est[0] + 0.15, BORD, est[0] + 0.15, est[3] - 0.15); garde(ouest[0] + 0.1, ouest[3] - 0.15, ouest[2] - 0.15, ouest[3] - 0.15); garde(ouest[0] + 0.1, pied, ouest[0] + 0.1, ouest[3] - 0.15); garde(ouest[2] - 0.15, BORD, ouest[2] - 0.15, ouest[3] - 0.15);
  garde(ouest[2] - 0.15, BORD - 0.15, X1 - 0.15, BORD - 0.15); garde(X1 - 0.15, -24, X1 - 0.15, BORD - 0.15); garde(X0 + 0.15, -23.5, X0 + 0.15, -17);
  for (const x of [G0 + 0.12, G1 - 0.12]) {
    const P = ([[pied - 0.1, 0], [pied - 1.3, h * 4], [BORD + 2.9, h * 4], [BORD, HAUT]] as P2[]), m = at(x, 0, 0, Math.PI / 2); // x du repère = -z
    for (const e of [0.55, 1]) for (let i = 0; i < 3; i++) barre(m, 'mat', [-P[i][0], P[i][1] + e], [-P[i + 1][0], P[i + 1][1] + e], e > 0.9 ? 0.065 : 0.035);
    for (const [z, y] of P) box(det, I, 'mat', 0.06, 1, 0.06, x, y + 0.5, z);
  }
  // Barrières blanches au bord de la rue, de part et d'autre du passage.
  for (const [x0, x1] of [[G0, 2.4], [13.6, G1]]) { const n = Math.round((x1 - x0) / 2), p = (x1 - x0) / n; for (let i = 0; i < n; i++) { const m = at(x0 + (i + 0.5) * p, HAUT, -9.3); for (const y of [0.3, 0.9]) box(det, m, 'blanc', p - 0.1, 0.06, 0.06, 0, y, 0); for (const k of [-1, 1]) { box(det, m, 'blanc', 0.07, 0.95, 0.07, k * (p / 2 - 0.08), 0.47, 0); barre(m, 'blanc', [k * (p / 2 - 0.1), 0.3], [-k * (p / 2 - 0.1), 0.9], 0.035); } } b.solide(new THREE.BoxGeometry(x1 - x0, 1, 0.1).translate((x0 + x1) / 2, HAUT + 0.5, -9.3)); }

  // --- Dalle claire autour du monument, pelouses courbes bordées de granit -----------
  s.pave('dallePale', [-13, -1.2, 24, 18.4], 0.1);
  const muret = (p: P2[], haut: number, e: number, y = 0) => p.forEach(([x, z], i) => { const [x2, z2] = p[(i + 1) % p.length], l = Math.hypot(x2 - x, z2 - z); if (l < 0.01) return; const m = at((x + x2) / 2, y, (z + z2) / 2, -Math.atan2(z2 - z, x2 - x)); box(b, m, 'granit', l + e * 0.45, haut + 0.3, e, 0, haut / 2 - 0.15, 0, true); box(b, m, 'dallePale', l + e * 0.5, 0.08, e + 0.1, 0, haut + 0.02, 0); });
  const PELOUSES: P2[][] = [
    [[-27.5, 1.2], [-15, 1.2], [-13.4, 8], [-16, 16.4], [-27.5, 16.4]], // grands palmiers et ficus, à l'est
    [[26, 5.2], [32, 5.2], [32, 16.4], [24.6, 16.4]],
    [[-27.5, 20], [-3, 20], [3, 23.5], [3, 28], [-4, 30.4], [-27.5, 29]], [[-27.5, 33], [-5, 34], [2.6, 32.6], [2.6, 38.4], [-27.5, 38.4]],
    [[13, 23.5], [19, 20], [32, 20], [32, 28], [13, 28]], [[13.4, 34.6], [32, 34.6], [32, 38.4], [13.4, 38.4]],
  ].map((p) => arrondi(p as P2[], 3));
  for (const p of PELOUSES) { surface('gazon', p, 0.4); muret(p, 0.5, 0.42); }
  surface('ocreRouge', arrondi([[-26, 22], [-15, 21.6], [-13, 26], [-24, 27.4]], 3), 0.415); // terre rouge mise à nu
  // Murets en chicane au milieu des pelouses, où l'on s'assoit.
  for (const p of [[[-12, 23], [-7, 24.4], [-2, 23.6]], [[17, 24.4], [22, 23.6], [25, 25.4], [29, 25]]] as P2[][]) for (let i = 0; i < p.length - 1; i++) { const [x, z] = p[i], [x2, z2] = p[i + 1], m = at((x + x2) / 2, 0.38, (z + z2) / 2, -Math.atan2(z2 - z, x2 - x)); box(b, m, 'dallePale', Math.hypot(x2 - x, z2 - z) + 0.3, 0.3, 0.5, 0, 0.12, 0, true); }

  // --- Mâts à trois bras, bagues lumineuses et guirlandes de globes -------------------
  /** Cordon lumineux enroulé autour d'un fût. */
  const cordon = (x: number, z: number, y0: number, y1: number, ray: number, t: Lueur) => { const n = Math.round((y1 - y0) / 0.13); det.add(t, mergeGeometries(Array.from({ length: n }, (_, i) => new THREE.TorusGeometry(ray, 0.034, 5, 14).rotateX(Math.PI / 2 + 0.12).translate(x, y0 + i * 0.13, z))), undefined, false); };
  const T: Lueur[] = ['neonVert', 'neonRouge', 'neonBlanc'];
  const MATS: [number, number, number][] = [[-6, 2.4, 0], [22, 2.4, 0], [1.4, 18.6, 0], [14.6, 18.6, 0], [1.2, 31, 0], [14.8, 31.4, 0], [-18, 18.4, 0], [30.4, 18.4, 0], [-14, -4.4, HAUT], [29.4, -5.6, HAUT], [-26, 31, 0]];
  MATS.forEach(([x, z, y], i) => {
    const m = at(x, y, z, [0.4, 2.7, 1.9][i % 3]); b.add('mat', cyl(0.07, 0.15, 8, 0, 0, 0), m, true); b.add('mat', cyl(0.24, 0.27, 0.35, 0, 0, 0, 12), m, false); b.add('mat', cyl(0.085, 0.085, 0.9, 0, 7.6, 0), m, false);
    for (const [a, yb, l] of [[0, 7.5, 1.7], [2.3, 7.9, 1.25], [-2.1, 7, 1.5]]) { const q = m.clone().multiply(at(0, 0, 0, a)); b.add('mat', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(0, yb - 1, 0), v3(l * 0.4, yb, 0), v3(l, yb + 0.12, 0)), 8, 0.042, 6), q, false); b.add('toileNoire', boule(0.42, 0.1, 0.25, l + 0.25, yb + 0.15, 0), q, false); b.add('lampe', boule(0.31, 0.05, 0.18, l + 0.25, yb + 0.07, 0), q, false); }
    cordon(x, z, y + 4, y + 5.5, 0.14, T[i % 3]);
  });
  // Jardinières octogonales au pied des deux mâts de l'esplanade.
  for (const [x, z] of MATS.slice(0, 2)) { const p = Array.from({ length: 8 }, (_, i): P2 => [x + Math.sin((i + 0.5) * TOUR / 8) * 1.45, z + Math.cos((i + 0.5) * TOUR / 8) * 1.45]).reverse(); surface('dallePale', p, 0.5); muret(p, 0.55, 0.3); }
  const GLOBES: MatKey[] = ['neonRouge', 'lampe', 'neonVert', 'lampe'];
  for (const [i, j] of [[0, 2], [1, 3], [8, 0], [9, 1], [2, 6], [3, 7], [2, 4], [3, 5]]) {
    const [x, z, y] = MATS[i], [x2, z2, y2] = MATS[j], c = new THREE.QuadraticBezierCurve3(v3(x, y + 6.4, z), v3((x + x2) / 2, (y + y2) / 2 + 4.7, (z + z2) / 2), v3(x2, y2 + 6.4, z2)), n = Math.round(c.getLength() / 2.1);
    b.add('toileNoire', new THREE.TubeGeometry(c, 16, 0.014, 4), undefined, false);
    for (let q = 1; q < n; q++) { const p = c.getPoint(q / n); det.add('toileNoire', cyl(0.05, 0.07, 0.1, p.x, p.y - 0.09, p.z, 6), undefined, false); det.add(GLOBES[(q + i) % 4], boule(0.21, 0.21, 0.21, p.x, p.y - 0.28, p.z, 0, 12), undefined, false); }
  }

  // --- Arbres : palmiers au pied blanchi, grands ficus sombres, ficus taillés en table --
  const palmier = (x: number, z: number, e: number, t?: Lueur) => { arbres.push([x, z, 'palmier', e, 0.38]); b.add('chaux', cyl(0.33 * e, 0.38 * e, 1.5, x, 0.38, z, 14), undefined, false); if (t) cordon(x, z, 0.38 + 5.2 * e, 0.38 + 6.4 * e, 0.34 * e, t); };
  for (const [x, z, e, t] of [[-16.6, 4.6, 1.15, 'neonRouge'], [-18.2, 7, 1.3], [-25.4, 3, 1.25, 'neonBlanc'], [30.6, 7, 1.1, 'neonVert'], [-9, 27.8, 1.25, 'neonRouge'], [20.5, 26.6, 1.15, 'neonBlanc'], [30, 21.6, 1.3, 'neonRouge'], [-3, 36.4, 1.2, 'neonVert'], [17.6, 36.5, 1.25, 'neonRouge'], [-25.6, 21.4, 1.35]] as [number, number, number, Lueur?][]) palmier(x, z, e, t);
  for (const [x, z, e] of [[-24, 12.4, 1.75], [-19.6, 36.2, 1.9], [-11.6, 36.4, 1.7], [-25.6, 35.6, 1.6], [28.4, 36.5, 1.7], [23, 36.6, 1.5]]) arbres.push([x, z, 'feuillu', e, 0.38]);
  for (const [x, z, e] of [[24, 21.8, 0.75], [-20, 27.6, 0.8], [29.4, 13.8, 0.85]]) arbres.push([x, z, 'feuillu', e, 0.38]);
  for (const [i, x, z] of [[0, -17.4, 13], [1, -21, 23.4], [2, -14.4, 23.6], [3, 27, 9.4]]) { // troncs blanchis et tête aplatie
    b.add('chaux', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(x, 0.3, z), v3(x + 0.18, 1, z), v3(x - 0.12, 1.7, z + 0.1), v3(x + 0.1, 2.7, z)]), 10, 0.2, 8), undefined, true); for (const k of [-1, 1]) b.add('chaux', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(x, 1.5, z), v3(x + k * 0.5, 2, z), v3(x + k * 1.2, 3, z + k * 0.4)), 6, 0.1, 6), undefined, false);
    b.add('buis', rocher(1.9, 0.5, 1.6, 500 + i, 2), at(x, 3.2, z), false); // cœur d'ombre, caché sous le feuillage
    for (let k = 0; k < 8; k++) { const a = (k / 7) * TOUR, d = k === 7 ? 0 : 1.55; arbres.push([x + Math.cos(a) * d, z + Math.sin(a) * d * 0.85, 'buisson', k === 7 ? 1.35 : 1.15, k === 7 ? 2.95 : 2.55]); }
  }
  for (const [x, z] of [[-22.6, 2.6], [-14.6, 10.6], [-5, 21.8], [1, 26.4], [-11, 29], [-17, 21.4], [0.6, 37], [-9, 35.6], [14.8, 26.6], [18.4, 21.6], [27, 26.6], [15, 36.4], [25.8, 7], [25.9, 14.8], [31, 36]]) arbres.push([x, z, 'buisson', 0.45 + r() * 0.3, 0.38]);
  const souples: [number, number, number, number, number][] = []; for (const [x, z] of [[-24, 7.4], [-8, 21.6], [16.8, 22], [31, 11]]) for (let i = 0; i < 13; i++) souples.push([x, z, 1.1 + r() * 0.9, 0.25 + r() * 0.75, r() * TOUR]); // touffes à longues feuilles
  const herbes = new THREE.Mesh(mergeGeometries(souples.map(([x, z, l, q, a]) => { const g = new THREE.BufferGeometry(), w = 0.13; g.setAttribute('position', new THREE.Float32BufferAttribute([-0.03, 0, 0, 0.03, 0, 0, w, l * 0.6, 0.1, -0.03, 0, 0, w, l * 0.6, 0.1, -w, l * 0.6, 0.1, -w, l * 0.6, 0.1, w, l * 0.6, 0.1, 0, l, 0.42], 3)); g.rotateX(q).rotateY(a).translate(x, 0.4, z); g.computeVertexNormals(); return g; })), new THREE.MeshStandardMaterial({ color: '#5d8a3a', side: THREE.DoubleSide, roughness: 0.8 }));
  herbes.castShadow = true; herbes.name = 'touffes'; extra.add(herbes);

  // --- Longue pergola de bois, et bancs de granit ------------------------------------
  { const m = at(23.4, 0, 31.3), L = 13.6; for (let i = 0; i < 6; i++) for (const z of [-1.35, 1.35]) box(b, m, 'boisRouge', 0.17, 2.75, 0.17, -L / 2 + 0.3 + (i * (L - 0.6)) / 5, 1.4, z, true); for (const z of [-1.35, 1.35]) box(b, m, 'boisRouge', L + 0.6, 0.2, 0.12, 0, 2.85, z); for (let i = 0; i < 24; i++) box(b, m, 'boisRouge', 0.08, 0.14, 3.5, -L / 2 + (i * L) / 23, 3.02, 0); }
  const banc = (x: number, z: number, cap = 0, y = 0) => { const m = at(x, y, z, cap); box(b, m, 'granit', 2, 0.16, 0.62, 0, 0.45, 0, true); for (const k of [-1, 1]) box(b, m, 'granit', 0.32, 0.42, 0.52, k * 0.7, 0.2, 0, true); };
  for (const [x, z, c] of [[-1.4, 5, 1.57], [17.4, 5, 1.57], [-1.4, 13.4, 1.57], [17.4, 13.4, 1.57], [20, 30.4, 0], [26.4, 32.2, 0]]) banc(x, z, c); banc(31.6, -2, 1.57, HAUT); banc(27.6, 1.6, 0, HAUT); banc(-17, -4, 0, HAUT);

  // --- Bornes noires par trois aux angles du monument, reliées de chaînes -------------
  for (let k = 0; k < 4; k++) {
    const q = [-0.3, 0, 0.3].map((d) => { const a = Math.PI / 4 + (k * Math.PI) / 2 + d, p = v3(8 + Math.sin(a) * 5.9, 0, 9 + Math.cos(a) * 5.9); for (const g of [cyl(0.1, 0.14, 0.7, p.x, 0.08, p.z), cyl(0.15, 0.17, 0.12, p.x, 0.08, p.z), boule(0.12, 0.13, 0.12, p.x, 0.88, p.z)]) det.add('toileNoire', g, undefined, false); b.solide(cyl(0.14, 0.14, 0.9, p.x, 0, p.z, 6)); return p; });
    for (let i = 0; i < 2; i++) det.add('blanc', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(q[i].x, 0.72, q[i].z), v3((q[i].x + q[i + 1].x) / 2, 0.25, (q[i].z + q[i + 1].z) / 2), v3(q[i + 1].x, 0.72, q[i + 1].z)), 8, 0.022, 4), undefined, false);
  }
  return { souples, marches: [[G0, BORD], [G1, BORD], [G1, pied], [G0, pied]] as P2[], pelouses: PELOUSES };
}
