import * as THREE from 'three';
import { rng } from '../core/math';
import type { Fleurie } from '../world/fleurir';
import { archBand, at, type Builder, hip, horseshoe, type MatKey, type P2, pan, plate, rect } from './kit';
import type { Site } from './site';

type M4 = THREE.Matrix4;
const PI = Math.PI;
const boite = (b: Builder, m: M4 | undefined, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
const barre = (b: Builder, m: M4 | undefined, mat: MatKey, p: number[], q: number[], r: number, n = 5) => {
  const a = new THREE.Vector3(...(p as [number, number, number])), c = new THREE.Vector3(...(q as [number, number, number])), d = c.clone().sub(a), l = d.length();
  b.add(mat, new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2), m, false);
};

/** Ruelle ouverte, montée, passage couvert et cour : repères locaux de la mosquée. Le visiteur part du nord, minaret dans l'axe. */
export const RUELLE = { depart: [-30, -41] as P2, cap: 0.476 };

/** Rang de tuiles rondes en bord de toit, de x0 à x1, au ras de z. */
function egout(b: Builder, m: M4 | undefined, x0: number, x1: number, y: number, z: number, mat: MatKey = 'tuile', l = 0.42) {
  const n = Math.round((x1 - x0) / 0.24), e = (x1 - x0) / n;
  for (let i = 0; i < n; i++) b.add(mat, new THREE.CylinderGeometry(0.1, 0.115, l, 6, 1, true, -PI / 2, PI).rotateX(PI / 2 + 0.22).translate(x0 + (i + 0.5) * e, y, z), m, false);
}

/** Plaque d'enduit tombée : la pierre apparaît, bords irréguliers. */
function ecaille(b: Builder, m: M4, x: number, y: number, w: number, h: number, graine: number, mat: MatKey = 'moellon') {
  // Contour rongé : trois ondulations et un peu de hasard ; l'enduit gris déborde de la pierre, puis l'enduit cassé fait une lèvre.
  const r = rng(graine), n = 34, [p, q, s] = [r() * 6, r() * 6, r() * 6], bord = Array.from({ length: n }, (_, i) => { const a = (-i / n) * PI * 2; return 0.8 + 0.13 * Math.sin(a * 2 + p) + 0.09 * Math.sin(a * 5 + q) + 0.05 * Math.sin(a * 9 + s) + r() * 0.07; });
  const forme = (k: number): P2[] => bord.map((l, i) => { const a = (-i / n) * PI * 2; return [x + Math.cos(a) * w * 0.5 * l * k, Math.max(0.01, y + Math.sin(a) * h * 0.5 * l * k)]; });
  b.add('enduitGris', plate(forme(1.16), [], 0, 0.006), m, false); b.add(mat, plate(forme(1), [], 0, 0.014), m, false);
}

function fenetre(b: Builder, m: M4, x: number, y: number, w: number, h: number, o: { volet?: MatKey; tuiles?: boolean; grille?: boolean; clos?: boolean } = {}) {
  const v = o.volet ?? 'bois'; boite(b, m, 'brun', w, h, 0.03, x, y + h / 2, 0.012);
  for (const k of [-1, 1]) boite(b, m, 'chaux', 0.09, h + 0.18, 0.1, x + k * (w / 2 + 0.045), y + h / 2, 0.05);
  boite(b, m, 'chaux', w + 0.3, 0.09, 0.2, x, y - 0.045, 0.09); boite(b, m, 'chaux', w + 0.18, 0.1, 0.1, x, y + h + 0.05, 0.05);
  if (o.clos !== false) for (const k of [-1, 1]) { const c = x + (k * w) / 4; boite(b, m, v, w / 2 - 0.03, h - 0.04, 0.035, c, y + h / 2, 0.045); for (let i = 0; i < 3; i++) boite(b, m, v, w / 2 - 0.05, 0.07, 0.025, c, y + h * (0.18 + i * 0.32), 0.072); }
  else { boite(b, m, 'carreau', w - 0.1, h - 0.1, 0.02, x, y + h / 2, 0.035); boite(b, m, v, 0.05, h, 0.04, x, y + h / 2, 0.05); boite(b, m, v, w, 0.05, 0.04, x, y + h * 0.62, 0.05); }
  if (o.grille) { for (let i = 0; i < 6; i++) boite(b, m, 'fer', 0.018, h, 0.018, x - w / 2 + ((i + 0.5) * w) / 6, y + h / 2, 0.12); for (const k of [0.2, 0.8]) boite(b, m, 'fer', w, 0.02, 0.02, x, y + h * k, 0.12); }
  if (o.tuiles) { pan(b, 'tuile', m, [[x - w / 2 - 0.25, y + h + 0.16, 0.4], [x + w / 2 + 0.25, y + h + 0.16, 0.4], [x + w / 2 + 0.25, y + h + 0.38, 0], [x - w / 2 - 0.25, y + h + 0.38, 0]]); egout(b, m, x - w / 2 - 0.25, x + w / 2 + 0.25, y + h + 0.19, 0.24); boite(b, m, 'bois', w + 0.4, 0.05, 0.3, x, y + h + 0.13, 0.15); }
}

function porte(b: Builder, m: M4, x: number, w: number, h: number, mat: MatKey = 'bois', arc = false) {
  const p = arc ? horseshoe(w, 0, h - w / 2, 1.06) : rect(-w / 2, 0, w / 2, h), T = m.clone().multiply(at(x, 0, 0));
  b.add(mat, plate(p, [], 0.01, 0.04), T, false); b.add('chaux', arc ? archBand(horseshoe(w + 0.28, 0, h - w / 2, 1.06), p, 0, 0.1) : plate([[-w / 2 - 0.14, 0], [-w / 2 - 0.14, h + 0.14], [w / 2 + 0.14, h + 0.14], [w / 2 + 0.14, 0], [w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]], [], 0, 0.1), T, false);
  for (let i = 0; i < 4; i++) boite(b, T, mat, w * 0.82, 0.08, 0.03, 0, 0.3 + (i * (h - 0.8)) / 3, 0.055); boite(b, T, 'laiton', 0.1, 0.1, 0.05, w * 0.32, 1.05, 0.07); boite(b, T, 'gres', w + 0.4, 0.14, 0.34, 0, 0.07, 0.17, true);
}

/** Lanterne de fer forgé sur potence. */
function lanterne(b: Builder, m: M4, x: number, y: number, z = 0) {
  boite(b, m, 'fer', 0.05, 0.4, 0.03, x, y, z + 0.015); barre(b, m, 'fer', [x, y + 0.14, z], [x, y + 0.2, z + 0.5], 0.016); barre(b, m, 'fer', [x, y - 0.14, z], [x, y + 0.17, z + 0.34], 0.012);
  b.add('fer', new THREE.ConeGeometry(0.15, 0.16, 6).translate(x, y + 0.1, z + 0.5), m, false); b.add('lampe', new THREE.CylinderGeometry(0.1, 0.07, 0.24, 6).translate(x, y - 0.1, z + 0.5), m, false); b.add('fer', new THREE.CylinderGeometry(0.075, 0.04, 0.05, 6).translate(x, y - 0.245, z + 0.5), m, false);
}

/** Auvent de fer forgé, à barreaux serrés, au-dessus d'une porte ou d'une échoppe. */
function auventFer(b: Builder, m: M4, x: number, y: number, w: number, s = 0.85) {
  for (const k of [0, 1]) barre(b, m, 'fer', [x - w / 2, y + (1 - k) * 0.42, 0.02 + k * s], [x + w / 2, y + (1 - k) * 0.42, 0.02 + k * s], 0.022);
  const n = Math.round(w / 0.13); for (let i = 0; i <= n; i++) { const u = x - w / 2 + (i * w) / n; barre(b, m, 'fer', [u, y + 0.42, 0.02], [u, y, s], 0.009, 4); barre(b, m, 'fer', [u, y, s], [u, y - 0.16, s], 0.009, 4); }
  for (const k of [-1, 1]) barre(b, m, 'fer', [x + (k * w) / 2, y - 0.45, 0.02], [x + (k * w) / 2, y, s], 0.018);
}

/** Corps de maison : façade en z = 0 tournée vers +z, de x = 0 à w, profonde de d. */
function maison(b: Builder, m: M4, w: number, d: number, h: number, mur: MatKey, toit: 'tuile' | 'terrasse', retrait = 0) {
  boite(b, m, mur, w, h + 1, d, w / 2, (h - 1) / 2, -d / 2 - retrait, true);
  if (toit === 'tuile') { boite(b, m, mur, w + 0.16, 0.12, d + 0.16, w / 2, h - 0.1, -d / 2); boite(b, m, mur, w + 0.36, 0.1, d + 0.36, w / 2, h + 0.01, -d / 2); hip(b, m, 0, w, -d, 0, h + 0.24, Math.min(w, d) * 0.2, 'tuile', 0.42); egout(b, m, -0.4, w + 0.4, h + 0.17, 0.36); }
  else { for (const [a, c, x, z] of [[w + 0.1, 0.24, w / 2, -0.07], [w + 0.1, 0.24, w / 2, -d + 0.07], [0.24, d, 0.07, -d / 2], [0.24, d, w - 0.07, -d / 2]]) { boite(b, m, mur, a, 0.7, c, x, h + 0.33, z - retrait); boite(b, m, 'chaux', a + 0.06, 0.07, c + 0.08, x, h + 0.7, z - retrait); } boite(b, m, 'enduitGris', w - 0.4, 0.05, d - 0.4, w / 2, h + 0.03, -d / 2 - retrait); }
}

/** Muret chaulé au faîte arrondi, d'un point à l'autre, avec sa hauteur à chaque bout. */
function muret(b: Builder, pts: [number, number, number][], mat: MatKey = 'chaux', t = 0.42) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0, h0] = pts[i - 1], [x1, z1, h1] = pts[i], l = Math.hypot(x1 - x0, z1 - z0), m = at(x0, 0, z0, -Math.atan2(z1 - z0, x1 - x0));
    b.add(mat, plate([[0, -0.8], [0, h0], [l, h1], [l, -0.8]], [], -t / 2, t / 2), m); barre(b, m, mat, [0, h0, 0], [l, h1, 0], t / 2, 10); b.add(mat, new THREE.CylinderGeometry(t / 2, t / 2, h1 + 0.8, 10).translate(l, (h1 - 0.8) / 2, 0), m); b.add(mat, new THREE.SphereGeometry(t / 2, 10, 6).translate(l, h1, 0), m, false);
  }
}

/** Grande porte de bois vert, cloutée de laiton, au heurtoir en soleil. `trou` : guichet ouvert dans le panneau. */
function porteVerte(b: Builder, m: M4, w: number, h: number, trou?: { w: number; h: number }) {
  const k = trou ? trou.w / 2 : 0;
  b.add('fonte', plate(trou ? [[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0], [k, 0], [k, trou.h], [-k, trou.h], [-k, 0]] : rect(-w / 2, 0, w / 2, h), [], -0.12, 0), m);
  for (const [a, c, x, y] of [[w, 0.12, 0, h - 0.06], [0.12, h, -w / 2 + 0.06, h / 2], [0.12, h, w / 2 - 0.06, h / 2]]) boite(b, m, 'fonte', a, c, 0.05, x, y, 0.02);
  const clou = (x: number, y: number, r = 0.032) => b.add('laiton', new THREE.SphereGeometry(r, 7, 4, 0, PI * 2, 0, PI / 2).rotateX(PI / 2).translate(x, y, 0.045), m, false);
  for (let y = 0.2; y < h; y += 0.27) for (const o of [-1, 1]) { clou(o * (w / 2 - 0.06), y); if (trou && y < trou.h) clou(o * (k + 0.08), y); }
  for (let x = -w / 2 + 0.2; x < w / 2 - 0.1; x += 0.24) { clou(x, h - 0.06); if (trou && Math.abs(x) < k) clou(x, trou.h + 0.09); }
  const y = trou ? (trou.h + h) / 2 + 0.02 : 1.5, x = trou ? 0 : 0.3; b.add('laiton', new THREE.TorusGeometry(0.13, 0.024, 7, 22).translate(x, y, 0.06), m, false); b.add('laiton', new THREE.SphereGeometry(0.055, 10, 7).translate(x, y + 0.02, 0.06), m, false); for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; b.add('laiton', new THREE.ConeGeometry(0.028, 0.08, 4).rotateZ(a - PI / 2).translate(x + Math.cos(a) * 0.18, y + Math.sin(a) * 0.18, 0.05), m, false); }
  if (!trou) { boite(b, m, 'brun', 0.02, h - 0.1, 0.02, 0, h / 2, 0.01); for (let j = 1; j < 5; j++) for (let i = -2; i < 3; i++) clou(i * w * 0.17, (j * h) / 5, 0.026); }
}

/**
 * Le quartier d'El Eubbad, d'après une promenade filmée : ruelle entre deux maisons ocre, montée blanche,
 * porte verte à guichet, passage couvert, puis cour de marbre gris au pied du porche.
 */
export function quartier(s: Site) {
  const b = s.b, fleurs: (Omit<Fleurie, 'p'> & { p: [number, number, number] })[] = [], [dx, dz] = RUELLE.depart, A = at(dx, 0, dz, RUELLE.cap), B = at(-23.5, 0, -27, -0.284);
  const gauche = (m: M4, u: number, w: number) => m.clone().multiply(at(u, 0, w, -PI / 2)), droite = (m: M4, u: number, w: number) => m.clone().multiply(at(-u, 0, w, PI / 2));
  s.pave('paveGris', [-37, -44, -16, -11], 0.05); s.pave('paveGris', [-16, -44, 13, -41], 0.05);

  // --- Ruelle : deux maisons ocre sous leurs tuiles, minaret dans l'axe ------------------------
  const g = gauche(A, 1.9, 3), d = droite(A, 1.9, 10.5);
  maison(b, g, 10.5, 6.6, 5.3, 'murSafran', 'tuile'); maison(b, d, 5.9, 6.1, 5.7, 'murSafran', 'tuile');
  ecaille(b, g, 0.9, 0.5, 2.4, 1.3, 3); ecaille(b, g, 7.6, 0.35, 1.7, 0.8, 4); boite(b, g, 'fer', 0.34, 0.3, 0.03, 9.3, 0.75, 0.02); fenetre(b, g, 4.8, 3.1, 0.75, 0.95, { tuiles: true }); boite(b, g, 'fer', 0.08, 5.1, 0.08, 10.2, 2.6, 0.06);
  fenetre(b, d, 1.5, 3, 0.95, 1.35, { tuiles: true }); fenetre(b, d, 4.2, 3, 0.95, 1.35, { tuiles: true }); boite(b, d, 'enduitGris', 0.42, 0.62, 0.16, 2.9, 2.2, 0.08); boite(b, d, 'brun', 0.6, 0.62, 0.03, 1.4, 1, 0.02); boite(b, d, 'fer', 0.66, 0.05, 0.05, 1.4, 1.33, 0.04); for (let i = 0; i < 4; i++) boite(b, d, 'fer', 0.02, 0.6, 0.02, 1.18 + i * 0.15, 1, 0.05);
  // Soubassement de moellons, mis à nu du côté de la rue.
  b.add('moellon', plate([[3.4, -0.5], [3.3, 0.5], [3.7, 1.1], [4.1, 1.3], [4.5, 1.9], [5.1, 2], [5.5, 2.4], [5.96, 2.45], [5.96, -0.5]], [], 0, 0.09), d); for (const [m, y] of [[A.clone().multiply(at(-1.9, 0, 4.6, PI)), 0.55], [A.clone().multiply(at(8.5, 0, 3, PI)), 0.5]] as [M4, number][]) ecaille(b, m, 1.4, y, 2.4, 1.4, 9);
  const nf = A.clone().multiply(at(-1.9, 0, 4.6, PI)), ng = A.clone().multiply(at(8.5, 0, 3, PI)); fenetre(b, nf, 3, 3, 0.95, 1.3, { tuiles: true }); porte(b, ng, 3.2, 1.05, 2.15, 'bleuPorte'); fenetre(b, ng, 5.2, 2.9, 0.9, 1.2, { tuiles: true }); fenetre(b, ng, 1.4, 2.9, 0.9, 1.2, { tuiles: true });
  // Rigole de pavés au milieu de la ruelle.
  { const r = rng(21); for (let w = -1.5; w < 14.5; w += 0.36) for (const u of [-0.24, 0, 0.24]) b.add('granit', new THREE.BoxGeometry(0.21, 0.07, 0.31).rotateY((r() - 0.5) * 0.18).rotateX((r() - 0.5) * 0.05).translate(u + (r() - 0.5) * 0.04, 0.05 + r() * 0.012, w), A, false); }
  // Escalier de pierre, treille et poteau, au bout de la maison de droite.
  const e = droite(A, 1.9, 13.6); for (let i = 0; i < 5; i++) boite(b, e, i % 2 ? 'gres' : 'granit', 2.4, 0.2 * (i + 1), 0.4, 1.3, 0.1 * (i + 1), -0.2 - i * 0.38, true); boite(b, e, 'moellon', 3.2, 4.2, 0.5, 1.6, 2, -2.3, true); boite(b, e, 'chaux', 3.3, 0.12, 0.62, 1.6, 4.14, -2.3); porte(b, e.clone().multiply(at(0, 1, -2.05)), 1.3, 0.95, 2, 'fonte'); muret(b, [[-25.7, -28.1, 1.1], [-27.6, -27.1, 2.4], [-29.5, -26, 3.2]], 'moellon');
  { const [px, pz] = [-26.4, -30.4]; b.add('mat', new THREE.CylinderGeometry(0.07, 0.11, 8.4, 8).translate(px, 4.2, pz), undefined, false); b.solide(new THREE.CylinderGeometry(0.14, 0.14, 3, 6).translate(px, 1.5, pz)); for (const y of [7.4, 7.9]) boite(b, undefined, 'mat', 0.9, 0.06, 0.06, px, y, pz);
    const fil = (p: number[], q: number[], f: number) => { let a = p; for (let i = 1; i <= 7; i++) { const t = i / 7, c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - f * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]; barre(b, undefined, 'fer', a, c, 0.011, 3); a = c; } };
    fil([px - 0.4, 7.9, pz], [-23.4, 5.2, -36], 0.35); fil([px + 0.4, 7.9, pz], [-20.2, 5.4, -27], 0.4); fil([px + 0.4, 7.4, pz], [-24.2, 5.1, -19.4], 0.6); fil([px - 0.4, 7.4, pz], [-29.4, 5.6, -20], 0.4); fil([px, 7.9, pz], [-28.6, 5.9, -36], 0.3); }

  // --- Carrefour : maison blanche au pied du minaret, murs lépreux ------------------------------
  const f = at(-20, 0, -29.6, -PI / 2); maison(b, f, 9.3, 10.6, 4.9, 'chaux', 'terrasse'); maison(b, at(-17.4, 0, -28.6, -PI / 2), 5.4, 6.4, 7.5, 'chaux', 'tuile');
  fenetre(b, f, 1.5, 2.9, 0.85, 1.15, { volet: 'bleuPorte', grille: true }); fenetre(b, f, 3.6, 2.9, 0.85, 1.15, { volet: 'bleuPorte', grille: true }); auventFer(b, f, 1.5, 4.15, 1.4); fenetre(b, at(-17.4, 0, -28.6, -PI / 2), 1.5, 5.4, 0.8, 1.1); fenetre(b, at(-17.4, 0, -28.6, -PI / 2), 3.8, 5.4, 0.8, 1.1);
  muret(b, [[-16.4, -33.4, 2.6], [-22, -30.2, 2.6], [-20.25, -29.3, 2.9], [-20.4, -27, 2.2], [-21.2, -24.6, 2.5], [-22.6, -22, 3], [-24, -19.4, 3.7]]);
  { const q = at(-21.2, 0, -24.6, -Math.atan2(2.6, -1.4)).multiply(at(0, 0, 0.21)); ecaille(b, q, 0.9, 0.45, 1.5, 0.9, 12); ecaille(b, q, 2.3, 1.5, 0.7, 0.5, 13); }
  // Rampe de brique basse contre le mur.
  { const r = at(-20.65, 0, -28.9, -PI / 2); boite(b, r, 'brique', 1.7, 0.85, 0.5, 1, 0.42, 0.3, true); boite(b, r, 'gres', 1.8, 0.07, 0.6, 1, 0.88, 0.3); }

  // --- Montée : maisons blanches à auvents de fer, balcon et lanterne ----------------------------
  const r1 = droite(B, 2.1, 6.4), r2 = droite(B, 2.1, 14.5); maison(b, r1, 6.3, 5.6, 5.6, 'chaux', 'terrasse'); maison(b, r2, 8.1, 6, 6.2, 'chaux', 'tuile');
  boite(b, r1, 'enduitGris', 6.3, 0.75, 0.03, 3.15, 0.37, 0.01); boite(b, r2, 'enduitGris', 8.1, 0.75, 0.03, 4.05, 0.37, 0.01);
  porte(b, r1, 4.7, 1.05, 2.2, 'bois'); fenetre(b, r1, 2, 1.2, 0.95, 1.2, { grille: true, clos: false }); auventFer(b, r1, 4.7, 2.75, 1.7); fenetre(b, r1, 1.6, 3.6, 0.85, 1.25); fenetre(b, r1, 4.5, 3.6, 0.85, 1.25); lanterne(b, r1, 3.2, 3.2);
  porte(b, r2, 1.7, 1.1, 2.25, 'bronzeNoir'); porte(b, r2, 6.6, 1.15, 2.3, 'bleuPorte', true); fenetre(b, r2, 4.2, 1.3, 0.9, 1.15, { grille: true, clos: false }); auventFer(b, r2, 1.7, 2.8, 1.8); auventFer(b, r2, 4.2, 2.8, 1.5); for (const x of [1.7, 6.4]) fenetre(b, r2, x, 3.9, 0.85, 1.3); boite(b, r2, 'chaux', 8.1, 0.12, 0.12, 4.05, 3.2, 0.06);
  boite(b, r2, 'chaux', 2.1, 0.14, 0.75, 4.1, 3.35, 0.37); fenetre(b, r2, 4.1, 3.45, 1, 1.85, { clos: false }); for (let i = 0; i < 17; i++) boite(b, r2, 'fer', 0.018, 0.9, 0.018, 3.1 + i * 0.125, 3.87, 0.71); for (const y of [3.45, 4.32]) boite(b, r2, 'fer', 2.05, 0.03, 0.03, 4.1, y, 0.71); for (const k of [3.08, 5.12]) boite(b, r2, 'fer', 0.03, 0.03, 0.7, k, 4.32, 0.37);
  const c = at(-23.4, 0, -13.3, PI); maison(b, c, 7.6, 6, 5, 'chaux', 'terrasse'); porte(b, c, 3, 1.1, 2.2, 'fonte'); auventFer(b, c, 3, 2.75, 1.8); fenetre(b, c, 1.4, 3.2, 0.85, 1.2, { volet: 'bleuPorte' }); fenetre(b, c, 4.6, 3.2, 0.85, 1.2, { volet: 'bleuPorte' });

  // --- Porte verte et passage couvert ---------------------------------------------------------------
  const P = at(-24, 0, -16, -PI / 2), gu = { w: 1.75, h: 2.45 }, pw = 2.5, ph = 3.15;
  b.add('chaux', plate([[-3.5, -0.8], [-3.5, 5], [2.7, 5], [2.7, -0.8], [pw / 2, -0.8], [pw / 2, ph], [-pw / 2, ph], [-pw / 2, -0.8]], [], -0.45, 0), P); porteVerte(b, P.clone().multiply(at(0, 0, -0.14)), pw, ph, gu);
  boite(b, P, 'fonte', 0.07, 2.36, 1.6, -0.93, 1.26, -1.1); for (let i = 0; i < 6; i++) for (const y of [0.3, 1.2, 2.2]) b.add('laiton', new THREE.SphereGeometry(0.03, 6, 4).translate(-0.89, y, -0.45 - i * 0.26), P, false); // guichet rabattu
  boite(b, P, 'gres', pw, 0.12, 0.5, 0, 0.06, -0.2, true); { const r = rng(5); for (let i = 0; i < 13; i++) for (let j = 0; j < 8; j++) boite(b, P, i > 7 ? 'paveJaune' : 'ocreRouge', 0.185, 0.03 + r() * 0.008, 0.185, -1.2 + i * 0.2, 0.07, 0.2 + j * 0.2); } lanterne(b, P, 1.9, 3.5);
  for (const [z0, z1] of [[-19.5, -17.7], [-14.3, -12]]) b.box('chaux', 6.4, 5.6, z1 - z0, -20.45, 2.2, (z0 + z1) / 2);
  b.box('chaux', 6.2, 1.4, 3.6, -20.4, 4.15, -16); b.box('enduitGris', 6.9, 0.06, 7.4, -20.4, 5.02, -15.75, false); b.box('paveRose', 6.5, 0.1, 3.4, -20.4, 0.05, -16);
  for (let x = -23; x < -17.4; x += 0.95) b.box('chaux', 0.2, 0.2, 3.4, x, 3.36, -16, false);
  { const n = at(-21.6, 0, -17.7), q = at(-19, 0, -14.3, PI); b.add('brun', plate(rect(-0.6, 0.1, 0.6, 2.35), [], 0, 0.05), n, false); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) b.add('fer', new THREE.SphereGeometry(0.022, 5, 3).translate(-0.42 + i * 0.28, 0.35 + j * 0.3, 0.05), n, false); boite(b, n, 'blanc', 0.42, 0.3, 0.015, 0, 1.95, 0.065); boite(b, q, 'brun', 0.5, 1.5, 0.04, 0, 1.8, 0.02); lanterne(b, at(-20.4, 0, -14.3, PI), 0, 2.75); }
  const F = at(-17.2, 0, -16, PI / 2), arc = horseshoe(2.9, 0, 1.85, 1.04); b.add('chaux', plate([[-4, -0.8], [-4, 5], [3.5, 5], [3.5, -0.8], [1.45, -0.8], ...arc.slice().reverse(), [-1.45, -0.8]], [], -0.4, 0), F);
  boite(b, F, 'marbreGris', 2.9, 0.14, 0.5, 0, 0.07, 0.05, true);
  for (const [m, w0, w1] of [[P, -3.6, 2.7], [F, -4, 3.6]] as [M4, number, number][]) { boite(b, m, 'chaux', w1 - w0 + 0.1, 0.1, 0.6, (w0 + w1) / 2, 5.02, -0.1); egout(b, m, w0, w1, 5.12, 0.08, 'vernis'); }

  // --- Cour au pied du porche : marbre gris, hauts murs blancs, auvent de tuiles vertes --------------
  b.box('dalleMarbre', 28.6, 0.5, 10, -2.9, -0.165, -14.6);
  b.box('chaux', 11.9, 8.6, 3.8, -11.05, 3.4, -11.05); b.box('chaux', 12.1, 0.12, 4, -11.05, 7.72, -11.05, false); b.box('chaux', 6.5, 7.4, 3.6, 8.3, 2.8, -10.9); b.box('chaux', 6.7, 0.12, 3.8, 8.3, 6.52, -10.9, false);
  { const m = at(-5.1, 0, -12.95, PI); for (const x of [2.6, 6.4]) { boite(b, m, 'brun', 0.42, 0.62, 0.02, x, 4.4, 0.005); for (const k of [-1, 1]) boite(b, m, 'chaux', 0.07, 0.76, 0.07, x + k * 0.245, 4.4, 0.03); for (const k of [-1, 1]) boite(b, m, 'chaux', 0.56, 0.07, 0.07, x, 4.4 + k * 0.345, 0.03); } boite(b, m, 'chaux', 11.9, 0.1, 0.07, 5.95, 5.9, 0.03);
    for (const x of [0.7, 4.3]) b.add('gres', plate([[-0.26, 0], [-0.26, 0.75], [-0.14, 0.98], [0.14, 0.98], [0.26, 0.75], [0.26, 0]], [], 0, 0.09), m.clone().multiply(at(x, 0.08, 0)), false); egout(b, m, 0, 11.9, 7.8, 0.05); egout(b, at(11.5, 0, -12.7, PI), 0, 6.4, 6.6, 0.05); lanterne(b, m, 9.4, 3.2); lanterne(b, at(11.5, 0, -12.7, PI), 4.6, 3); }
  // Mur bas du nord, sous deux rangs de tuiles ; derrière, un jardin et des maisons.
  for (const [x0, x1] of [[-17.3, -6.4], [-1.6, 11.6]]) { b.box('chaux', x1 - x0, 4.4, 0.45, (x0 + x1) / 2, 1.4, -19.7); b.box('chaux', x1 - x0, 0.1, 0.66, (x0 + x1) / 2, 3.62, -19.7, false); for (const k of [1, -1]) egout(b, at(0, 0, -19.7, k > 0 ? 0 : PI), k > 0 ? x0 : -x1, k > 0 ? x1 : -x0, 3.74, 0.15, 'tuile'); }
  boite(b, at(-12.8, 0, -19.47), 'brun', 0.34, 0.5, 0.02, 0, 2.5, 0.01);
  b.box('chaux', 4.8, 6, 3, -4, 2, -20.95); b.box('chaux', 5, 0.1, 3.2, -4, 5.03, -20.95, false); egout(b, at(-4, 0, -19.45), -2.5, 2.5, 5.14, 0.08, 'vernis');
  const V = at(-4, 0, -19.45); porteVerte(b, V.clone().multiply(at(0, 0.1, 0.12)), 1.9, 2.75); b.add('chaux', plate([[-1.15, 0], [-1.15, 3], [1.15, 3], [1.15, 0], [0.95, 0], [0.95, 2.85], [-0.95, 2.85], [-0.95, 0]], [], 0, 0.16), V, false);
  { const y = 3.5, L = 1.75, a = 1.75; pan(b, 'vernis', V, [[-L, y, a], [L, y, a], [L, y + 0.85, 0], [-L, y + 0.85, 0]]); pan(b, 'bois', V, [[L, y - 0.03, a], [-L, y - 0.03, a], [-L, y + 0.82, 0], [L, y + 0.82, 0]]); boite(b, V, 'fonte', L * 2, 0.16, 0.08, 0, y - 0.1, a - 0.06); egout(b, V, -L, L, y + 0.05, a - 0.06, 'jaune', 0.3); egout(b, V, -L, L, y + 0.2, a - 0.36, 'vernis', 0.3);
    for (const k of [-1, 1]) { barre(b, V, 'jaune', [k * L, y + 0.89, 0], [k * L, y + 0.05, a], 0.05, 7); barre(b, V, 'fonte', [k * (L - 0.15), 1.9, 0.04], [k * (L - 0.15), y - 0.1, a - 0.15], 0.055, 6); boite(b, V, 'fonte', 0.1, 0.12, a, k * (L - 0.15), y - 0.1, a / 2); }
    for (let i = 0; i < 9; i++) boite(b, V, 'bois', 0.09, 0.09, a - 0.1, -1.5 + i * 0.375, y + 0.02, a / 2 - 0.05); }
  for (const x of [-7.4, 2.4]) lanterne(b, at(0, 0, -19.47), x, 2.9);
  // Au levant, un porche voûté ferme la cour.
  const E = at(11.5, 0, -16.1, -PI / 2), ae = horseshoe(2.5, 0, 1.9, 1.06); b.add('chaux', plate([[-3.7, -0.8], [-3.7, 5], [3.7, 5], [3.7, -0.8], [1.25, -0.8], ...ae.slice().reverse(), [-1.25, -0.8]], [], -0.4, 0), E); b.add('chaux', archBand(horseshoe(2.86, 0, 1.9, 1.06), ae, 0, 0.09), E, false); egout(b, E, -3.7, 3.7, 5.1, 0.06, 'vernis');
  for (const k of [-1, 1]) boite(b, E, 'chaux', 0.4, 5.2, 2.4, k * 1.62, 2.2, -1.5, true); boite(b, E, 'chaux', 3.6, 1.3, 2.4, 0, 4.1, -1.5); boite(b, E, 'chaux', 3.4, 5.4, 0.3, 0, 2.2, -2.8, true); porte(b, E.clone().multiply(at(0, 0.08, -2.64)), 0, 1.5, 2.5, 'bois', true); boite(b, E, 'dalleMarbre', 2.9, 0.4, 2.6, 0, -0.115, -1.4, true);
  // Un oranger dans son carré de terre, et des bougainvillées par-dessus les murs.
  s.parterre([7.6, -19.2, 10.8, -16.4]);
  const mur2 = at(1, 0, -21.8); maison(b, mur2, 10.4, 7.4, 4.6, 'chaux', 'tuile'); fenetre(b, at(1, 0, -21.8), 2.6, 2.9, 0.85, 1.1); fenetre(b, at(1, 0, -21.8), 7.6, 2.9, 0.85, 1.1);
  muret(b, [[-20.6, -42, 2.4], [-8, -41.6, 2.4], [13, -41.6, 2.4]]); b.solide(new THREE.BoxGeometry(34, 4, 0.3).translate(-4, 2, -42)); muret(b, [[-34.8, -33.2, 2.8], [-38, -33, 2.8]]); maison(b, at(-33.4, 0, -35.4, PI / 2), 6.6, 5, 4.4, 'chaux', 'terrasse'); fenetre(b, at(-33.4, 0, -35.4, PI / 2), 3.2, 1.6, 0.9, 1.2, { volet: 'bleuPorte', grille: true });
  const fleur = (m: M4, x: number, y: number, z: number, h: number, genre: Fleurie['genre'], graine: number) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(m), n = new THREE.Vector3(x, y, z + 1).applyMatrix4(m); fleurs.push({ p: [p.x, p.y, p.z], cap: Math.atan2(n.x - p.x, n.z - p.z), h, genre, graine }); };
  fleur(e, 2.7, 0, -1.9, 4.6, 'mur', 3); fleur(r1, 0.55, 0, 0.05, 4.4, 'mur', 4); fleur(at(0, 0, -19.47), 5.2, 0.1, 0, 3.9, 'mur', 6); fleur(r2, 3.5, 3.43, 0.5, 0.5, 'jardiniere', 2); fleur(r2, 4.7, 3.43, 0.5, 0.5, 'jardiniere', 3); fleur(at(-16.8, 0, -19.47), 1.2, 0.1, 0.5, 0.8, 'pot', 2); fleur(at(0, 0, -19.47), -1.1, 0.1, 0.5, 0.8, 'pot', 5);
  const rect4 = (m: M4, w: number, dd: number): [number, number][] => [[0, 0], [w, 0], [w, -dd], [0, -dd]].map(([x, z]) => { const p = new THREE.Vector3(x, 0, z).applyMatrix4(m); return [p.x, p.z]; });
  return { fleurs, plan: [rect4(g, 10.5, 6.6), rect4(d, 5.9, 6.1), rect4(f, 9.3, 10.6), rect4(r1, 6.3, 5.6), rect4(r2, 8.1, 6), rect4(c, 7.6, 6), rect4(mur2, 10.4, 7.4), [[-24, -19.5], [-17.2, -19.5], [-17.2, -12], [-24, -12]] as [number, number][]] };
}
