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

/** Tout l'accès tient sur une ligne droite, face au levant : ruelle en pente, porte verte, passage, cour. Hauteurs au-dessus du terrain. */
const AXE = -16, OUEST = -40, H_PORTE = 1.255;
export const H_COUR = H_PORTE + 0.3, H_MOSQUEE = H_COUR + 1.245;
/** Le même chantier, posé plus haut ou plus bas. */
function etage(b: Builder, y: number): Builder {
  const T = new THREE.Matrix4().makeTranslation(0, y, 0), e = Object.create(b) as Builder, pose = (m?: M4) => (m ? T.clone().multiply(m) : T);
  e.add = (mat, g, m, solid, keep) => { b.add(mat, g, pose(m), solid, keep); return e; }; e.solide = (g, m) => { b.solide(g, pose(m)); return e; };
  return e;
}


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
  boite(b, m, mur, w, h + 1.2, d, w / 2, (h - 1.2) / 2, -d / 2 - retrait, true);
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
 * Le quartier d'El Eubbad, d'après une promenade filmée : une ruelle qui monte tout droit entre deux maisons ocre puis des murs blancs,
 * porte verte à guichet, passage couvert, et la cour de marbre gris au pied du porche.
 */
export function quartier(s: Site) {
  // Le site est calé sur le sol de la mosquée, plus haut que la rue : `b` part du terrain, `p` du seuil de la porte verte, `c` de la cour.
  const b = etage(s.b, -H_MOSQUEE), p = etage(b, H_PORTE), c = etage(b, H_COUR), fleurs: (Omit<Fleurie, 'p'> & { p: [number, number, number] })[] = [];
  const A = at(OUEST, 0, AXE, PI / 2), LG = 15.9, D = 2.15, sol = (w: number) => 0.05 + Math.max(0, Math.min(1, w / LG)) * (H_PORTE + 0.05);
  // Façades le long de la ruelle : `w` part du bas, x suit la façade, à la hauteur de la pente en son milieu.
  const gauche = (w: number, y = 0) => A.clone().multiply(at(D, y, w, -PI / 2)), droite = (w: number, y = 0) => A.clone().multiply(at(-D, y, w, PI / 2));
  s.pave('paveGris', [-49, -27, -39.8, 22], 0.05); b.box('paveGris', 1.2, 0.3, D * 2, OUEST + 0.2, -0.1, AXE);

  // --- Ruelle en pente, rigole de pavés au milieu ------------------------------------------------
  b.add('paveGris', plate([[0, -1], [0, sol(0)], [LG, sol(LG)], [LG, -1]], [], -D - 0.1, D + 0.1), at(OUEST, 0, AXE));
  { const r = rng(21), k = Math.atan2(sol(LG) - sol(0), LG); for (let w = 0.2; w < LG - 1.9; w += 0.36) for (const u of [-0.24, 0, 0.24]) b.add('granit', new THREE.BoxGeometry(0.21, 0.07, 0.31).rotateY((r() - 0.5) * 0.18).rotateX(-k + (r() - 0.5) * 0.05).translate(u + (r() - 0.5) * 0.04, sol(w) + r() * 0.012, w), A, false); }

  // --- Deux maisons ocre sous leurs tuiles ----------------------------------------------------------
  const g = gauche(0.3), d = droite(6.5); maison(b, g, 10.2, 6.6, 5.6, 'murSafran', 'tuile'); maison(b, d, 6, 6.1, 5.3, 'murSafran', 'tuile');
  ecaille(b, g, 0.9, 0.6, 2.4, 1.3, 3); ecaille(b, g, 6.2, 0.95, 1.7, 0.9, 4); boite(b, g, 'fer', 0.34, 0.3, 0.03, 8.9, 1.3, 0.02); boite(b, g, 'fer', 0.08, 5.1, 0.08, 10, 2.9, 0.06);
  fenetre(b, g, 2.2, 3.1, 0.9, 1.25, { tuiles: true }); fenetre(b, g, 5.2, 3.2, 0.75, 0.95, { tuiles: true }); fenetre(b, g, 8.4, 3.1, 0.9, 1.25, { tuiles: true }); { const y = sol(4.1); porte(b, g.clone().multiply(at(0, y, 0)), 3.8, 1.05, 2.15, 'bleuPorte'); }
  fenetre(b, d, 1.5, 3.2, 0.95, 1.35, { tuiles: true }); fenetre(b, d, 4.3, 3.2, 0.95, 1.35, { tuiles: true }); boite(b, d, 'enduitGris', 0.42, 0.62, 0.16, 2.9, 2.6, 0.08); boite(b, d, 'brun', 0.6, 0.62, 0.03, 1.4, 1.4, 0.02); boite(b, d, 'fer', 0.66, 0.05, 0.05, 1.4, 1.73, 0.04); for (let i = 0; i < 4; i++) boite(b, d, 'fer', 0.02, 0.6, 0.02, 1.18 + i * 0.15, 1.4, 0.05);
  // Soubassement de moellons, mis à nu du côté de la rue ; façades sur la rue du bas.
  b.add('moellon', plate([[3.4, -0.5], [3.3, 0.5], [3.7, 1.1], [4.1, 1.3], [4.5, 1.9], [5.1, 2], [5.5, 2.4], [6.06, 2.45], [6.06, -0.5]], [], 0, 0.09), d);
  { const n = at(OUEST + 0.3, 0, AXE - D - 6.6, -PI / 2), q = at(OUEST + 0.5, 0, AXE + D, -PI / 2); ecaille(b, n, 5.4, 0.5, 2.2, 1.3, 9); porte(b, n, 2, 1.05, 2.15, 'bleuPorte'); for (const x of [1.4, 4.9]) fenetre(b, n, x, 3, 0.95, 1.25, { tuiles: true }); fenetre(b, q, 1.7, 3, 0.95, 1.3, { tuiles: true }); fenetre(b, q, 4.4, 3, 0.95, 1.3, { tuiles: true }); ecaille(b, q, 4.4, 0.5, 2, 1.1, 15); }

  // --- À droite : escalier de pierre et vigne, puis mur lépreux, minaret au-dessus ---------------------
  const e = droite(9.8); { const y = sol(8.2) - 0.05; for (let i = 0; i < 5; i++) boite(b, e, i % 2 ? 'gres' : 'granit', 2.6, y + 0.2 * (i + 1), 0.4, 1.7, (y + 0.2 * (i + 1)) / 2, -0.2 - i * 0.38, true); boite(b, e, 'granit', 3.3, y + 1, 0.8, 1.65, (y + 1) / 2, -2.2, true); boite(b, e, 'moellon', 3.4, 5, 0.5, 1.65, 2.4, -2.5, true); boite(b, e, 'chaux', 3.5, 0.12, 0.62, 1.65, 4.94, -2.5); porte(b, e.clone().multiply(at(0, y + 1, -2.25)), 1.7, 0.95, 2, 'fonte'); }
  const zs = AXE + D + 0.1; muret(b, [[-33.4, zs + 2.4, 3.4], [-30.3, zs + 2.4, 3.4], [-30.2, zs, 2.7], [-28.4, zs, 2.95], [-26, zs, 3.5], [-23.9, zs, 4.2]]);
  { const q = droite(LG - 0.3).multiply(at(0, 0, 0.12)); ecaille(b, q, 3.6, 1.5, 2, 1, 12); ecaille(b, q, 1.5, 2.6, 0.8, 0.55, 13); }
  { const q = droite(13.6, sol(12.6)); boite(b, q, 'brique', 1.7, 1, 0.42, 1, 0.3, 0.12, true); boite(b, q, 'gres', 1.8, 0.07, 0.52, 1, 0.83, 0.12); }

  // --- À gauche : maison blanche à balcon et auvent de fer ------------------------------------------------
  const r = gauche(10.5), rm = (w: number) => r.clone().multiply(at(0, sol(w), 0)); maison(b, r, 5.4, 6.2, 6.9, 'chaux', 'terrasse'); boite(b, r, 'enduitGris', 5.4, 1.5, 0.03, 2.7, 1, 0.01);
  porte(b, rm(14.6), 4.2, 1.1, 2.2, 'bois'); auventFer(b, rm(14.6), 4.2, 2.75, 1.7); fenetre(b, rm(12), 1.5, 1.15, 0.9, 1.2, { grille: true, clos: false }); fenetre(b, rm(14.6), 4.2, 3.7, 0.85, 1.25);
  { const m = rm(14.6); boite(b, m, 'chaux', 2.1, 0.14, 0.75, 1.55, 3.3, 0.37); fenetre(b, m, 1.55, 3.4, 1, 1.85, { clos: false }); for (let i = 0; i < 17; i++) boite(b, m, 'fer', 0.018, 0.9, 0.018, 0.55 + i * 0.125, 3.82, 0.71); for (const y of [3.4, 4.27]) boite(b, m, 'fer', 2.05, 0.03, 0.03, 1.55, y, 0.71); for (const k of [0.53, 2.57]) boite(b, m, 'fer', 0.03, 0.03, 0.7, k, 4.27, 0.37); }
  lanterne(b, d, 5.6, 3.1);

  // --- Poteau et fils ------------------------------------------------------------------------------------
  { const px = -33.38, pz = zs + 0.12; b.add('mat', new THREE.CylinderGeometry(0.07, 0.11, 8.4, 8).translate(px, 4.4, pz), undefined, false); b.solide(new THREE.CylinderGeometry(0.14, 0.14, 3, 6).translate(px, 1.9, pz)); for (const y of [7.6, 8.1]) b.add('chaux', new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8).translate(px - 0.1, y, pz), undefined, false); // isolateurs
    const fil = (q: number[], y: number, f: number) => { const o = [px, y, pz]; let a = o; for (let i = 1; i <= 7; i++) { const t = i / 7, n = o.map((v, j) => v + (q[j] - v) * t - (j === 1 ? f * 4 * t * (1 - t) : 0)); barre(b, undefined, 'fer', a, n, 0.011, 3); a = n; } };
    fil([-38.6, 5.4, -18.2], 8.1, 0.35); fil([-28, 7, -18.2], 8.1, 0.3); fil([-24.1, 6, -13.6], 7.6, 0.5); fil([-48.5, 7.6, -14.4], 8.1, 0.6); }

  // Murs de jardin : la rue du bas reste close, l'accès n'a qu'une entrée.
  muret(b, [[-39.4, -7.9, 2.6], [-39.7, 6, 2.5], [-39.6, 22.4, 2.5]]); muret(b, [[-39.6, -24.6, 2.6], [-39.7, -27.4, 2.5]]);

  // --- Porte verte et passage couvert ---------------------------------------------------------------
  const P = at(-24, 0, AXE, -PI / 2), gu = { w: 1.75, h: 2.45 }, pw = 2.5, ph = 3.15;
  p.add('chaux', plate([[-3.5, -0.8], [-3.5, 5], [2.7, 5], [2.7, -0.8], [pw / 2, -0.8], [pw / 2, ph], [-pw / 2, ph], [-pw / 2, -0.8]], [], -0.45, 0), P); porteVerte(p, P.clone().multiply(at(0, 0, -0.14)), pw, ph, gu);
  boite(p, P, 'fonte', 0.07, 2.36, 1.6, -0.93, 1.26, -1.1); for (let i = 0; i < 6; i++) for (const y of [0.3, 1.2, 2.2]) p.add('laiton', new THREE.SphereGeometry(0.03, 6, 4).translate(-0.89, y, -0.45 - i * 0.26), P, false); // guichet rabattu
  boite(p, P, 'gres', pw, 0.12, 0.5, 0, 0.06, -0.2, true); { const r = rng(5); for (let i = 0; i < 13; i++) for (let j = 0; j < 8; j++) boite(p, P, i > 7 ? 'paveJaune' : 'ocreRouge', 0.185, 0.03 + r() * 0.008, 0.185, -1.2 + i * 0.2, 0.07, 0.2 + j * 0.2); } lanterne(p, P, 1.9, 3.5);
  for (const [z0, z1] of [[-19.5, -17.7], [-14.3, -12]]) p.box('chaux', 6.4, 5.6, z1 - z0, -20.45, 2.2, (z0 + z1) / 2);
  p.box('chaux', 6.2, 1.4, 3.6, -20.4, 4.15, -16); p.box('enduitGris', 6.9, 0.06, 7.4, -20.4, 5.02, -15.75, false); p.box('paveRose', 6.5, 0.1, 3.4, -20.4, 0.05, -16);
  for (let x = -23; x < -17.4; x += 0.95) p.box('chaux', 0.2, 0.2, 3.4, x, 3.36, -16, false);
  { const n = at(-21.6, 0, -17.7), q = at(-19, 0, -14.3, PI); p.add('brun', plate(rect(-0.6, 0.1, 0.6, 2.35), [], 0, 0.05), n, false); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) p.add('fer', new THREE.SphereGeometry(0.022, 5, 3).translate(-0.42 + i * 0.28, 0.35 + j * 0.3, 0.05), n, false); boite(p, n, 'blanc', 0.42, 0.3, 0.015, 0, 1.95, 0.065); boite(p, q, 'brun', 0.5, 1.5, 0.04, 0, 1.8, 0.02); lanterne(p, at(-20.4, 0, -14.3, PI), 0, 2.75); }
  const F = at(-17.2, 0, -16, PI / 2), arc = horseshoe(2.9, 0, 1.85, 1.04); p.add('chaux', plate([[-4, -0.8], [-4, 5], [3.5, 5], [3.5, -0.8], [1.45, -0.8], ...arc.slice().reverse(), [-1.45, -0.8]], [], -0.4, 0), F);
  p.box('marbreGris', 1.1, 0.24, 3.4, -17.65, 0.12, AXE); p.box('marbreGris', 0.75, 0.385, 3.4, -17.35, 0.192, AXE); b.box('chaux', 7.2, H_PORTE + 1.2, 7.4, -20.6, (H_PORTE - 1.2) / 2, -15.75);
  for (const [m, w0, w1] of [[P, -3.6, 2.7], [F, -4, 3.6]] as [M4, number, number][]) { boite(p, m, 'chaux', w1 - w0 + 0.1, 0.1, 0.6, (w0 + w1) / 2, 5.02, -0.1); egout(p, m, w0, w1, 5.12, 0.08, 'vernis'); }

  // --- Cour au pied du porche : marbre gris, hauts murs blancs, auvent de tuiles vertes --------------
  c.box('dalleMarbre', 28.6, 0.5, 10, -2.9, -0.165, -14.6); b.box('chaux', 28.9, H_COUR + 1, 10.4, -2.9, (H_COUR - 1.3) / 2, -14.7);
  b.box('chaux', 11.8, H_COUR + 1, 3.7, -11.05, (H_COUR - 1.3) / 2, -11.05); b.box('chaux', 6.4, H_COUR + 1, 3.5, 8.3, (H_COUR - 1.3) / 2, -10.9); b.box('chaux', 4.7, H_COUR + 1, 2.9, -4, (H_COUR - 1.3) / 2, -20.95); b.box('chaux', 3, H_COUR + 1, 3.6, 13, (H_COUR - 1.3) / 2, -16.1);
  // Premières marches de faïence, en avant de l'arc, entre deux rampes blanches ; les suivantes montent sous la voûte.
  for (let i = 0; i < 8; i++) { const h = 0.1556 * (i + 1), z = -14.09 + i * 0.311; c.box('semis', 5.3, h, 0.33, 0, h / 2, z + 0.165); c.box('marbreGris', 5.3, 0.03, 0.35, 0, h + 0.004, z + 0.165, false); }
  for (const k of [-1, 1]) { c.add('chaux', plate([[-14.5, 0], [-14.5, 0.62], [-14.1, 0.72], [-11.6, 1.98], [-11.6, 0]], [], -0.2, 0.2).rotateY(-PI / 2).translate(k * 2.85, 0, 0), undefined, true); barre(c, undefined, 'marbreGris', [k * 2.85, 0.7, -14.5], [k * 2.85, 2, -11.6], 0.2, 10); }
  c.box('chaux', 11.9, 8.6, 3.8, -11.05, 3.4, -11.05); c.box('chaux', 12.1, 0.12, 4, -11.05, 7.72, -11.05, false); c.box('chaux', 6.5, 7.4, 3.6, 8.3, 2.8, -10.9); c.box('chaux', 6.7, 0.12, 3.8, 8.3, 6.52, -10.9, false);
  { const m = at(-5.1, 0, -12.95, PI); for (const x of [2.6, 6.4]) { boite(c, m, 'brun', 0.42, 0.62, 0.02, x, 4.4, 0.005); for (const k of [-1, 1]) boite(c, m, 'chaux', 0.07, 0.76, 0.07, x + k * 0.245, 4.4, 0.03); for (const k of [-1, 1]) boite(c, m, 'chaux', 0.56, 0.07, 0.07, x, 4.4 + k * 0.345, 0.03); } boite(c, m, 'chaux', 11.9, 0.1, 0.07, 5.95, 5.9, 0.03);
    for (const x of [0.7, 4.3]) c.add('gres', plate([[-0.26, 0], [-0.26, 0.75], [-0.14, 0.98], [0.14, 0.98], [0.26, 0.75], [0.26, 0]], [], 0, 0.09), m.clone().multiply(at(x, 0.08, 0)), false); egout(c, m, 0, 11.9, 7.8, 0.05); egout(c, at(11.5, 0, -12.7, PI), 0, 6.4, 6.6, 0.05); lanterne(c, m, 9.4, 3.2); lanterne(c, at(11.5, 0, -12.7, PI), 4.6, 3); }
  // Mur bas du nord, sous deux rangs de tuiles ; derrière, un jardin et des maisons.
  for (const [x0, x1] of [[-17.3, -6.4], [-1.6, 11.6]]) { c.box('chaux', x1 - x0, 4.4, 0.45, (x0 + x1) / 2, 1.4, -19.7); c.box('chaux', x1 - x0, 0.1, 0.66, (x0 + x1) / 2, 3.62, -19.7, false); for (const k of [1, -1]) egout(c, at(0, 0, -19.7, k > 0 ? 0 : PI), k > 0 ? x0 : -x1, k > 0 ? x1 : -x0, 3.74, 0.15, 'tuile'); }
  boite(c, at(-12.8, 0, -19.47), 'brun', 0.34, 0.5, 0.02, 0, 2.5, 0.01);
  c.box('chaux', 4.8, 6, 3, -4, 2, -20.95); c.box('chaux', 5, 0.1, 3.2, -4, 5.03, -20.95, false); egout(c, at(-4, 0, -19.45), -2.5, 2.5, 5.14, 0.08, 'vernis');
  const V = at(-4, 0, -19.45); porteVerte(c, V.clone().multiply(at(0, 0.1, 0.12)), 1.9, 2.75); c.add('chaux', plate([[-1.15, 0], [-1.15, 3], [1.15, 3], [1.15, 0], [0.95, 0], [0.95, 2.85], [-0.95, 2.85], [-0.95, 0]], [], 0, 0.16), V, false);
  { const y = 3.5, L = 1.75, a = 1.75; pan(c, 'vernis', V, [[-L, y, a], [L, y, a], [L, y + 0.85, 0], [-L, y + 0.85, 0]]); pan(c, 'bois', V, [[L, y - 0.03, a], [-L, y - 0.03, a], [-L, y + 0.82, 0], [L, y + 0.82, 0]]); boite(c, V, 'fonte', L * 2, 0.16, 0.08, 0, y - 0.1, a - 0.06); egout(c, V, -L, L, y + 0.05, a - 0.06, 'jaune', 0.3); egout(c, V, -L, L, y + 0.2, a - 0.36, 'vernis', 0.3);
    for (const k of [-1, 1]) { barre(c, V, 'jaune', [k * L, y + 0.89, 0], [k * L, y + 0.05, a], 0.05, 7); barre(c, V, 'fonte', [k * (L - 0.15), 1.9, 0.04], [k * (L - 0.15), y - 0.1, a - 0.15], 0.055, 6); boite(c, V, 'fonte', 0.1, 0.12, a, k * (L - 0.15), y - 0.1, a / 2); }
    for (let i = 0; i < 9; i++) boite(c, V, 'bois', 0.09, 0.09, a - 0.1, -1.5 + i * 0.375, y + 0.02, a / 2 - 0.05); }
  for (const x of [-7.4, 2.4]) lanterne(c, at(0, 0, -19.47), x, 2.9);
  // Au levant, un porche voûté ferme la cour.
  const E = at(11.5, 0, -16.1, -PI / 2), ae = horseshoe(2.5, 0, 1.9, 1.06); c.add('chaux', plate([[-3.7, -0.8], [-3.7, 5], [3.7, 5], [3.7, -0.8], [1.25, -0.8], ...ae.slice().reverse(), [-1.25, -0.8]], [], -0.4, 0), E); c.add('chaux', archBand(horseshoe(2.86, 0, 1.9, 1.06), ae, 0, 0.09), E, false); egout(c, E, -3.7, 3.7, 5.1, 0.06, 'vernis');
  for (const k of [-1, 1]) boite(c, E, 'chaux', 0.4, 5.2, 2.4, k * 1.62, 2.2, -1.5, true); boite(c, E, 'chaux', 3.6, 1.3, 2.4, 0, 4.1, -1.5); boite(c, E, 'chaux', 3.4, 5.4, 0.3, 0, 2.2, -2.8, true); porte(c, E.clone().multiply(at(0, 0.08, -2.64)), 0, 1.5, 2.5, 'bois', true); boite(c, E, 'dalleMarbre', 2.9, 0.4, 2.6, 0, -0.115, -1.4, true);
  // Un oranger dans son carré de terre, et des bougainvillées par-dessus les murs.
  c.box('gazon', 3.2, 0.3, 2.8, 9.2, 0.04, -17.8); for (const [w, d, x, z] of [[3.5, 0.3, 9.2, -19.2], [3.5, 0.3, 9.2, -16.4], [0.3, 2.8, 7.6, -17.8], [0.3, 2.8, 10.8, -17.8]]) c.box('marbre', w, 0.36, d, x, 0.18, z);
  const mur2 = at(1, 0, -21.8); maison(b, mur2, 10.4, 7.4, 4.6, 'chaux', 'tuile'); fenetre(b, at(1, 0, -21.8), 2.6, 2.9, 0.85, 1.1); fenetre(b, at(1, 0, -21.8), 7.6, 2.9, 0.85, 1.1);
  muret(b, [[-24, -42, 2.4], [-8, -41.6, 2.4], [13, -41.6, 2.4]]); b.solide(new THREE.BoxGeometry(38, 4, 0.3).translate(-5, 2, -42));
  const fleur = (h0: number, m: M4, x: number, y: number, z: number, h: number, genre: Fleurie['genre'], graine: number) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(m), n = new THREE.Vector3(x, y, z + 1).applyMatrix4(m); fleurs.push({ p: [v.x, v.y + h0 - H_MOSQUEE, v.z], cap: Math.atan2(n.x - v.x, n.z - v.z), h, genre, graine }); };
  fleur(0, e, 2.6, 0.2, -1.9, 4.6, 'mur', 3); fleur(0, r, 2.95, sol(12.8), 0.05, 4.2, 'mur', 4); fleur(H_COUR, at(0, 0, -19.47), 5.2, 0.1, 0, 3.9, 'mur', 6); fleur(H_COUR, at(-16.8, 0, -19.47), 1.2, 0.1, 0.5, 0.8, 'pot', 2); fleur(H_COUR, at(0, 0, -19.47), -1.1, 0.1, 0.5, 0.8, 'pot', 5);
  fleur(0, r, 1, sol(14.6) + 3.38, 0.5, 0.5, 'jardiniere', 2); fleur(0, r, 2.1, sol(14.6) + 3.38, 0.5, 0.5, 'jardiniere', 3);
  const rect4 = (m: M4, w: number, dd: number): [number, number][] => [[0, 0], [w, 0], [w, -dd], [0, -dd]].map(([x, z]) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(m); return [v.x, v.z]; });
  return { fleurs, plan: [rect4(g, 10.2, 6.6), rect4(r, 5.4, 6.2), rect4(d, 6, 6.1), rect4(mur2, 10.4, 7.4), [[-24, -19.5], [-17.2, -19.5], [-17.2, -12], [-24, -12]] as [number, number][]] };
}
