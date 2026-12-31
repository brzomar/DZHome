import * as THREE from 'three';
import { archBand, at, type Builder, hip, horseshoe, type MatKey, type P2, pan, plate, rect, ribs, shift } from './kit';
import { drapeauAlgerien } from './oran/outils';
import type { Site } from './site';

type M4 = THREE.Matrix4;
const PI = Math.PI;
/** Le palais d'El Mechouar, d'après une visite filmée : corps d'entrée de pisé, patio à bassin en croix, salle d'apparat. Repère du monument. */
export const PALAIS = {
  /** Nu de la façade, fond du corps d'entrée, colonnades nord et sud, mur puis fond de la salle d'apparat. */
  zf: 6, zc: 14, n0: 17.4, n1: 43, zs: 46.5, z1: 56.5,
  /** Demi-largeurs : bassin, jardins, colonnades, murs des galeries, façade. */
  bx: 2.6, jx: 11.7, cx: 13, gx: 17, fx: 17.6,
  /** Niveau du sol, naissance des arcs, haut des colonnades. */
  sol: 0.2, arc: 3.15, haut: 5.75,
};
/** Hauteur du lambris de zellige. */
const LAMBRIS = 1.62;
const boite = (b: Builder, m: M4 | undefined, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);

/** Panneau posé au sol, percé d'une porte en arc outrepassé. */
const perce = (x0: number, x1: number, haut: number, w: number, arc: number, x = 0): P2[] => [[x0, 0], ...shift(horseshoe(w, 0, arc, 1.12), x), [x1, 0], [x1, haut], [x0, haut]];

/** Lambris de zellige et sa frise à redents, puis bandeau de stuc ; le long de x, contre le mur en z. */
export function lambris(b: Builder, m: M4 | undefined, x0: number, x1: number, y: number, z: number, o: { stuc?: number; h?: number } = {}) {
  const L = x1 - x0, x = (x0 + x1) / 2, h = o.h ?? LAMBRIS;
  if (L < 0.05) return;
  b.add('rosace', new THREE.PlaneGeometry(L, h).translate(x, y + h / 2, z + 0.03), m, false);
  const f = new THREE.PlaneGeometry(L, 0.26), uv = f.getAttribute('uv');
  for (let i = 0; i < 4; i++) uv.setX(i, (uv.getX(i) * L) / 0.3);
  b.add('frise', f.translate(x, y + h + 0.13, z + 0.035), m, false, true);
  if (o.stuc) { b.add('gypse', new THREE.PlaneGeometry(L, o.stuc).translate(x, y + h + 0.26 + o.stuc / 2, z + 0.03), m, false); boite(b, m, 'chaux', L, 0.06, 0.07, x, y + h + 0.29 + o.stuc, z + 0.03); }
}

/** Colonne de marbre gris à chapiteau cubique ciselé, coiffée de ses corbeaux de plâtre en encorbellement. */
export function colonne(b: Builder, m: M4, x: number, y0: number, y1: number, z: number, r = 0.13, corbeau = 0.6, t = 0.42) {
  const fut = y1 - 1.02, cyl = (mat: MatKey, a: number, c: number, y: number, h: number, n = 14) => b.add(mat, new THREE.CylinderGeometry(a, c, h, n).translate(x, y + h / 2, z), m, false);
  boite(b, m, 'marbreGris', r * 3, 0.09, r * 3, x, y0 + 0.045, z); cyl('marbreGris', r * 1.12, r * 1.42, y0 + 0.09, 0.1);
  cyl('marbreGris', r * 0.93, r, y0 + 0.19, fut - y0 - 0.19);
  cyl('chaux', r * 1.3, r * 1.02, fut, 0.24, 10); boite(b, m, 'gypse', r * 3, 0.24, r * 3, x, fut + 0.36, z); boite(b, m, 'chaux', r * 3.4, 0.06, r * 3.4, x, fut + 0.51, z);
  for (let i = 0; i < 3; i++) { const u = (i + 1) / 3, w = r * 3 + (corbeau - r * 3) * u, d = Math.min(t, r * 3 + (t - r * 3) * u); boite(b, m, i ? 'chaux' : 'gypse', w, 0.17, d, x, fut + 0.54 + i * 0.16 + 0.085, z); }
  b.solide(new THREE.BoxGeometry(r * 3, fut - y0, r * 3).translate(x, (y0 + fut) / 2, z), m);
}

/** Colonnade de stuc ciselé : arcs outrepassés blanchis, bandeau et corniche. `piles` : colonnes, simples ou jumelées. */
export function portique(b: Builder, m: M4, x0: number, x1: number, baies: { x: number; w: number }[], piles: { x: number; w: number; deux?: boolean }[], o: { y0: number; arc: number; haut: number; t?: number }) {
  const t = o.t ?? 0.42, a = (w: number): P2[] => horseshoe(w, o.arc, o.arc, 1.12).slice(1, -1);
  const pts: P2[] = [[x0, o.arc], ...baies.flatMap((c) => shift(a(c.w), c.x)), [x1, o.arc], [x1, o.haut], [x0, o.haut]];
  b.add('gypse', plate(pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-4), [], -t / 2, t / 2), m);
  for (const c of baies) {
    b.add('chaux', archBand(shift(a(c.w), c.x), shift(a(c.w - 0.12), c.x), -t / 2 - 0.012, t / 2 + 0.012), m, false);
    for (const k of [-1, 1]) b.add('stuc', archBand(shift(a(c.w + 0.3), c.x), shift(a(c.w), c.x), k > 0 ? t / 2 : -t / 2 - 0.035, k > 0 ? t / 2 + 0.035 : -t / 2), m, false);
  }
  for (const k of [-1, 1]) for (const [y, h] of [[o.haut - 0.09, 0.18], [o.haut - 0.55, 0.05]]) boite(b, m, 'chaux', x1 - x0, h, 0.05, (x0 + x1) / 2, y, k * (t / 2 + 0.02));
  for (const p of piles) for (const e of p.deux ? [-p.w / 4 - 0.02, p.w / 4 + 0.02] : [0]) colonne(b, m, p.x + e, o.y0, o.arc, 0, p.deux ? 0.12 : 0.13, p.deux ? p.w / 2 : p.w, t);
}

/** Avant-toit de tuiles sur modillons de bois : bord bas en `zb`, appui en `zh`. */
function auvent(b: Builder, m: M4 | undefined, x0: number, x1: number, zb: number, yb: number, zh: number, yh: number, pas = 0.46) {
  pan(b, 'tuilePale', m, [[x0, yb, zb], [x1, yb, zb], [x1, yh, zh], [x0, yh, zh]]);
  boite(b, m, 'brun', x1 - x0, 0.09, 0.07, (x0 + x1) / 2, yb - 0.07, zb - 0.04);
  const n = Math.max(2, Math.round((x1 - x0) / pas)), av = Math.min(0.75, zb - zh);
  for (let i = 0; i <= n; i++) boite(b, m, 'brun', 0.1, 0.13, av, x0 + 0.08 + ((x1 - x0 - 0.16) * i) / n, yb - 0.1, zb - av / 2 - 0.05);
}

/** Porte dans son cadre de stuc ciselé, à deux vantaux ; le mur est dans le plan z. */
export function portail(b: Builder, m: M4 | undefined, x: number, y: number, w: number, arc: number, z: number, o: { cadre?: number; ouverte?: boolean; pied?: number } = {}) {
  const c = o.cadre ?? 0.7, a = (l: number) => shift(horseshoe(l, y, y + arc, 1.12), x), top = y + arc + w * 0.62 + c + 0.25, pied = o.pied ?? LAMBRIS + 0.26;
  b.add('gypse', plate([[x - w / 2 - c, y + pied], ...a(w + 0.24).map(([u, v]): P2 => [u, Math.max(v, y + pied)]), [x + w / 2 + c, y + pied], [x + w / 2 + c, top], [x - w / 2 - c, top]].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 1e-4) as P2[], [], z, z + 0.08), m, false);
  b.add('chaux', archBand(a(w + 0.24), a(w), z, z + 0.13), m, false);
  for (const [l, h, u, v] of [[w + c * 2 + 0.1, 0.08, x, top], [0.07, top - y - pied, x - w / 2 - c, (top + y + pied) / 2], [0.07, top - y - pied, x + w / 2 + c, (top + y + pied) / 2]]) boite(b, m, 'chaux', l, h, 0.12, u, v, z + 0.05);
  if (o.ouverte) return;
  b.add('bois', plate(a(w), [], z + 0.01, z + 0.05), m, false);
  boite(b, m, 'brun', 0.05, arc + w * 0.6, 0.05, x, y + (arc + w * 0.6) / 2, z + 0.06);
  // Panneaux étoilés des vantaux.
  for (const k of [-1, 1]) for (let j = 0; j < 4; j++) {
    const r = w * 0.17, cx = x + k * w * 0.25, cy = y + 0.45 + j * r * 2.35;
    if (cy + r > y + arc + w * 0.4) break;
    b.add('brun', ribs([0, PI / 4].map((q) => Array.from({ length: 5 }, (_, i): P2 => [cx + Math.cos(q + (i * PI) / 2) * r, cy + Math.sin(q + (i * PI) / 2) * r])), 0.03, z + 0.05, z + 0.075), m, false);
  }
}

/** Banquette de bois ajouré, à coussin sombre. */
export function banquette(b: Builder, m: M4 | undefined, x: number, y: number, z: number, w = 1.5) {
  boite(b, m, 'or', w, 0.36, 0.44, x, y + 0.2, z); b.solide(new THREE.BoxGeometry(w, 1.2, 0.46).translate(x, y + 0.6, z), m); boite(b, m, 'brun', w + 0.05, 0.1, 0.5, x, y + 0.43, z);
  for (const v of [0.05, 0.36]) boite(b, m, 'bois', w + 0.02, 0.05, 0.46, x, y + v, z);
  const n = Math.round(w / 0.16), l: P2[][] = [];
  for (let i = 0; i < n; i++) { const a = x - w / 2 + (i * w) / n, c = a + w / n; l.push([[a, y + 0.08], [c, y + 0.33]], [[c, y + 0.08], [a, y + 0.33]]); }
  b.add('bois', ribs(l, 0.025, z + 0.21, z + 0.235), m, false);
}

/** Vasque de marbre à godrons, sur un court pied. */
export function vasque(b: Builder, m: M4 | undefined, x: number, y: number, z: number, r: number, pied = 0.2) {
  const n = 12, pos: number[] = [], idx: number[] = [], P: [number, number][] = [[0.16, 0], [0.55, 0.12], [0.92, 0.3], [1, 0.36], [0.92, 0.35], [0.5, 0.19], [0, 0.13]], N = n * 6;
  P.forEach(([a, h], j) => { for (let i = 0; i <= N; i++) { const t = (i / N) * PI * 2, f = 1 - (1 - Math.abs(Math.cos((t * n) / 2))) * 0.16 * a; pos.push(Math.cos(t) * a * r * f, h * r, Math.sin(t) * a * r * f); if (j && i < N) { const o = (j - 1) * (N + 1) + i, q = o + N + 1; idx.push(o, q, o + 1, o + 1, q, q + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  b.add('chaux', g.translate(x, y + pied, z), m, false); b.add('chaux', new THREE.CylinderGeometry(r * 0.16, r * 0.3, pied + 0.02, 14).translate(x, y + pied / 2, z), m, false);
  b.add('laiton', new THREE.CylinderGeometry(0.02, 0.03, 0.12, 8).translate(x, y + pied + r * 0.16, z), m, false);
}

/** Élève le palais et rend ses orangers. */
export function palais(s: Site) {
  const b = s.b, { zf, zc, n0, n1, zs, z1, bx, jx, cx, gx, fx, sol, arc, haut } = PALAIS, H = 9.4;
  const F = at(0, 0, zf, PI), arbres: [number, number, 'oranger', number][] = [];

  // --- Corps d'entrée de pisé, sous un grand toit de tuiles ------------------
  const pe = horseshoe(2.3, -0.4, 2.75, 1.12), hx = 4.6, hh = 4.7;
  b.add('ocre', plate(rect(-fx, -1.6, fx, H), [pe], -0.6, 0), F);
  b.add('ocre', plate(rect(-fx, -1.6, fx, H), [horseshoe(2.6, -0.4, 2.7, 1.12)], -0.5, 0), at(0, 0, zc - 0.5, PI));
  for (const k of [-1, 1]) {
    b.box('ocre', 0.6, H + 1.6, zc - zf, k * (fx - 0.3), H / 2 - 0.8, (zf + zc) / 2);
    b.box('chaux', 0.4, hh + 1, zc - zf - 1, k * (hx + 0.2), hh / 2, (zf + zc) / 2);
    // Contrefort en glacis, sur les flancs.
    b.add('ocre', plate([[0, -1.6], [0, 7.2], [0.6, 7.2], [4.6, -1.6]], [], -1.8, 0), k > 0 ? at(fx, 0, zf + 1.9) : at(-fx, 0, zf + 0.1, PI));
  }
  hip(b, undefined, -fx, fx, zf, zc + 0.2, H + 0.12, 2.7, 'tuilePale', 0.75);
  for (let i = 0; i <= 74; i++) boite(b, F, 'brun', 0.12, 0.16, 0.7, -fx - 0.3 + (i * (fx * 2 + 0.6)) / 74, H - 0.14, 0.35);
  boite(b, F, 'brun', fx * 2 + 1.4, 0.08, 0.06, 0, H - 0.05, 0.72);

  // Soubassement de zellige, interrompu par les portes.
  for (const k of [-1, 1]) for (const [a, c] of [[3.35, 11.15], [13.85, fx]]) {
    const L = c - a, x = k * ((a + c) / 2);
    boite(b, F, 'zellige', L, 1.75, 0.05, x, 0.55, 0.03); boite(b, F, 'cobalt', L, 0.09, 0.07, x, 1.46, 0.03); boite(b, F, 'creme', L, 0.07, 0.1, x, 1.54, 0.04);
  }
  // Portes latérales sous leur auvent, fenestrons et niches.
  for (const k of [-1, 1]) {
    const x = k * 12.5, a = (w: number) => shift(horseshoe(w, 0, 2.55, 1.08), x);
    b.add('chaux', plate(perce(x - 1.35, x + 1.35, 4.5, 2, 2.55, x), [], 0, 0.1), F, false); b.add('creme', archBand(a(2), a(1.8), 0, 0.14), F, false); b.add('brun', plate(a(1.8), [], 0.01, 0.04), F, false);
    for (const o of [-0.45, 0, 0.45]) boite(b, F, 'bois', 0.05, 2.7, 0.03, x + o, 1.4, 0.05);
    auvent(b, F, x - 1.85, x + 1.85, 1.15, 4.95, 0, 5.4, 0.3); boite(b, F, 'brun', 3.4, 0.5, 0.35, x, 4.62, 0.18);
    for (const [u, y, w] of [[4.2, 7.2, 0.5], [7.6, 6.75, 0.72]]) {
      const n = shift(horseshoe(w, y, y + 0.75, 1.08), k * u);
      b.add('chaux', plate(shift(rect(-w * 0.8, y - 0.18, w * 0.8, y + 1.55), k * u), [n], 0, 0.05), F, false); b.add('fer', plate(n, [], 0.005, 0.02), F, false);
      const l: P2[][] = []; for (let i = -2; i <= 2; i++) l.push([[k * u + i * w * 0.2, y], [k * u + i * w * 0.2, y + 0.75 + w * 0.3]]); for (let j = 1; j < 6; j++) l.push([[k * u - w / 2, y + j * 0.15], [k * u + w / 2, y + j * 0.15]]);
      b.add('chaux', ribs(l, 0.035, 0.02, 0.05), F, false);
    }
    // Drapeaux au repos, de part et d'autre du porche.
    b.add('chaux', new THREE.CylinderGeometry(0.035, 0.05, 7.4, 10).translate(k * 4.6, 3.7, zf - 2.2)); b.add('or', new THREE.SphereGeometry(0.08, 10, 8).translate(k * 4.6, 7.45, zf - 2.2), undefined, false);
    drapeauAlgerien(s, at(k * 4.6 - 0.02, 6.6, zf - 2.2, PI).multiply(new THREE.Matrix4().makeTranslation(0.88, 0, 0)), 1.7, 0.16);
  }

  // Porche de stuc ciselé sur colonnes jumelées, coiffé de son auvent.
  const Q = at(0, 0, zf - 1.25, PI), pt = 0.55, grand = (w: number) => horseshoe(w, 3, 3.02, 1.14).slice(1, -1);
  b.add('gypse', plate([[-3.25, 3], ...grand(3.7), [3.25, 3], [3.25, 6.7], [-3.25, 6.7]], [], -pt, 0), Q);
  b.add('chaux', archBand(grand(3.7), grand(3.52), -pt - 0.01, 0.05), Q, false); b.add('stuc', archBand(grand(4.25), grand(3.7), 0, 0.05), Q, false);
  for (const y of [5.98, 6.62]) boite(b, Q, 'chaux', 6.5, 0.07, 0.06, 0, y, 0.03);
  for (const k of [-1, 1]) {
    boite(b, Q, 'chaux', 0.07, 3.6, 0.06, k * 3.2, 4.8, 0.03); boite(b, Q, 'chaux', 0.07, 3, 0.06, k * 2.5, 4.5, 0.03);
    b.add('gypse', new THREE.BoxGeometry(0.5, 3.7, 0.85).translate(k * 3, 4.85, -pt - 0.4), Q); for (const e of [2.12, 2.92]) colonne(b, Q, k * e, 0.02, 3, -pt / 2, 0.12, 0.72, pt);
  }
  boite(b, F, 'bois', 5.6, 0.1, 0.8, 0, 6.4, 0.45);
  auvent(b, Q, -3.75, 3.75, 0.55, 6.95, -1.2, 7.6, 0.34);
  // Encadrement de la porte, dans l'ombre du porche.
  b.add('gypse', plate(perce(-2.75, 2.75, 6.35, 2.9, 2.8), [], 0, 0.07), F, false); b.add('chaux', archBand(horseshoe(2.9, 0, 2.8, 1.12), horseshoe(2.3, 0, 2.75, 1.12), 0, 0.12), F, false);
  for (const k of [-1, 1]) boite(b, F, 'rosace', 1.2, 1.5, 0.03, k * 2.12, 0.75, 0.09);
  b.box('dalleMarbre', 7.4, 0.24, 2.4, 0, 0, zf - 0.9);

  // --- Vestibule traversant : stuc, zellige et plafond peint --------------------
  b.box('chaux', hx * 2 + 0.8, 0.9, zc - zf - 1, 0, -0.45 + 0.2 - 0.02, (zf + zc) / 2);
  b.add('rosace', new THREE.PlaneGeometry(hx * 2, zc - zf).rotateX(-PI / 2).translate(0, sol + 0.004, (zf + zc) / 2), undefined, false);
  b.box('boisRouge', hx * 2, 0.12, zc - zf - 1, 0, hh + 0.06, (zf + zc) / 2 + 0.05);
  for (let i = 0; i <= 8; i++) b.box('brun', hx * 2, 0.12, 0.1, 0, hh - 0.06, zf + 0.75 + i * 0.81, false);
  for (const k of [-1, 1]) {
    const L = zc - zf - 1.1, m = k > 0 ? at(hx, 0, zf + 0.6, -PI / 2) : at(-hx, 0, zc - 0.5, PI / 2);
    lambris(b, m, 0, L, sol, 0); b.add('gypse', new THREE.PlaneGeometry(L, hh - 2.1).translate(L / 2, (hh + 2.1) / 2, 0.02), m, false); banquette(b, m, L / 2, sol, 0.4, 2);
    // Retours de part et d'autre des deux portes, vantaux rabattus.
    for (const [w, r] of [[at(0, 0, zf + 0.6), 1.15], [at(0, 0, zc - 0.5, PI), 1.3]] as [M4, number][]) { const x0 = k > 0 ? r : -hx, x1 = k > 0 ? hx : -r; lambris(b, w, x0, x1, sol, 0); b.add('gypse', plate(rect(x0, 2.1, x1, hh), [], 0, 0.02), w, false); }
    b.add('bois', new THREE.BoxGeometry(0.07, 3.1, 1.05).rotateY(k * 0.12).translate(k * 1.32, sol + 1.6, zc - 1.1), undefined, false);
  }
  b.add('laiton', new THREE.CylinderGeometry(0.012, 0.012, 1.1, 5).translate(0, hh - 0.6, 10), undefined, false); b.add('laiton', new THREE.ConeGeometry(0.2, 0.16, 8).translate(0, hh - 1.1, 10), undefined, false); b.add('lampe', new THREE.CylinderGeometry(0.15, 0.1, 0.3, 8).translate(0, hh - 1.33, 10), undefined, false);

  // --- Patio : sols de marbre, bassin en croix et jardins ------------------------
  const p0 = n0 + 0.75, p1 = n1 - 0.75, zm = (p0 + p1) / 2, br = 1.35;
  const dalle = (x0: number, a0: number, x1: number, a1: number) => b.box('dalleMarbre', x1 - x0, 0.9, a1 - a0, (x0 + x1) / 2, sol - 0.45, (a0 + a1) / 2);
  dalle(-gx, zc, gx, p0); dalle(-gx, p1, gx, zs); for (const k of [-1, 1]) dalle(k > 0 ? jx : -gx, p0, k > 0 ? gx : -jx, p1);
  const EAU = 0.06;
  b.box('quadrille', bx * 2, 0.06, p1 - p0, 0, -0.5, zm, false);
  b.box('eau', bx * 2, 0.05, p1 - p0, 0, EAU, zm, false); for (const k of [-1, 1]) b.box('eau', jx - bx, 0.05, br * 2, k * (bx + jx) / 2, EAU, zm, false);
  // Filets de zellige au ras du sol, le long des colonnes et du bassin.
  for (const [w, d, x, z] of [[cx * 2, 0.34, 0, p0 - 0.2], [cx * 2, 0.34, 0, p1 + 0.2], [0.34, p1 - p0, -jx - 0.2, zm], [0.34, p1 - p0, jx + 0.2, zm]]) b.box('zellige', w, 0.02, d, x, sol + 0.006, z, false);
  const mu = 0.52, cop = 0.72; // largeur et niveau des margelles
  for (const kx of [-1, 1]) for (const kz of [-1, 1]) {
    const z0 = kz < 0 ? p0 : p1, zi = zm + kz * br, L = Math.abs(zi - z0), zc0 = (z0 + zi) / 2, W = jx - bx;
    b.box('quadrille', mu, cop + 0.5, L, kx * (bx + mu / 2), (cop - 0.5) / 2, zc0); b.box('marbreGris', mu + 0.05, 0.06, L + 0.04, kx * (bx + mu / 2), cop + 0.03, zc0, false);
    b.box('quadrille', W - mu, cop + 0.5, mu, kx * (bx + mu + (W - mu) / 2), (cop - 0.5) / 2, zi + kz * mu / 2); b.box('marbreGris', W - mu, 0.06, mu + 0.05, kx * (bx + mu + (W - mu) / 2), cop + 0.03, zi + kz * mu / 2, false);
    // Côté galerie d'entrée, la margelle se termine par une joue de marbre.
    b.box('quadrille', W - mu, 0.5, 0.2, kx * (bx + mu + (W - mu) / 2), 0.12, z0 - kz * 0.1); b.box('marbreGris', W - mu, 0.05, 0.24, kx * (bx + mu + (W - mu) / 2), 0.395, z0 - kz * 0.1, false);
    // Pelouse en pente douce, de la margelle vers la galerie.
    const xa = bx + mu, xb = jx, za = Math.min(z0 - kz * 0.2, zi + kz * mu), zb = Math.max(z0 - kz * 0.2, zi + kz * mu), n = 6, v: number[] = [], id: number[] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, x = xa + (xb - xa) * u, z = za + (zb - za) * (j / n), dz = Math.min(1, Math.abs(z - z0) / 3); v.push(kx * x, sol + 0.03 + (0.44 * (1 - u) + 0.05 * Math.sin(x * 1.7 + z)) * (0.35 + 0.65 * dz) * (1 - u * u * 0.6), z); if (i < n && j < n) { const o = j * (n + 1) + i, q = o + n + 1; id.push(...(kx > 0 ? [o, q, o + 1, o + 1, q, q + 1] : [o, o + 1, q, o + 1, q + 1, q])); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); b.add('gazon', g);
    // Le visiteur ne tombe pas dans l'eau.
    b.solide(new THREE.BoxGeometry(0.1, 1.5, L).translate(kx * (bx + 0.05), 0.75, zc0)); b.solide(new THREE.BoxGeometry(W, 1.5, 0.1).translate(kx * (bx + W / 2), 0.75, zi + kz * 0.05));
    for (const [x, z, t] of [[7.6, z0 - kz * 2.5, 1.45], [6.4, zi + kz * 2.7, 1.2], [9.8, zc0 + kz * 0.4, 0.95]]) arbres.push([kx * x, z, 'oranger', t]);
  }
  for (const z of [p0 - 0.05, p1 + 0.05]) b.solide(new THREE.BoxGeometry(bx * 2, 1.5, 0.1).translate(0, 0.75, z)); for (const k of [-1, 1]) b.solide(new THREE.BoxGeometry(0.1, 1.5, br * 2).translate(k * (jx + 0.05), 0.75, zm));
  vasque(b, undefined, 0, EAU, zm, 0.55, 0.3);

  // --- Galeries ------------------------------------------------------------------
  const LG = n1 - n0, nb = 8, pas = LG / nb, o = { y0: sol, arc, haut };
  for (const k of [-1, 1]) {
    const m = k > 0 ? at(cx, 0, n0, -PI / 2) : at(-cx, 0, n1, PI / 2);
    portique(b, m, 0, LG, Array.from({ length: nb }, (_, i) => ({ x: (i + 0.5) * pas, w: pas - 0.72 })), Array.from({ length: nb - 1 }, (_, i) => ({ x: (i + 1) * pas, w: 0.66 })), o);
    // Mur du fond, sur toute la profondeur, du vestibule à la salle d'apparat.
    const M = k > 0 ? at(gx, 0, zc, -PI / 2) : at(-gx, 0, zs, PI / 2), L = zs - zc;
    b.add('chaux', new THREE.BoxGeometry(L, 7, 0.6).translate(L / 2, 2.3, -0.3), M); b.add('ocre', new THREE.BoxGeometry(L, 8.2, 0.12).translate(L / 2, 2.6, -0.66), M); boite(b, M, 'ocre', L, 1.4, 0.6, L / 2, 6.45, -0.3);
    let x = 0; for (const c of [6.2, L / 2, L - 6.2]) { lambris(b, M, x, c - 0.85, sol, 0, { stuc: 0.55 }); portail(b, M, c, sol, 1.5, 2, 0.02); x = c + 0.85; } lambris(b, M, x, L, sol, 0, { stuc: 0.55 });
    boite(b, M, 'gypse', L, 0.55, 0.06, L / 2, haut - 0.55, 0.03); for (const c of [11.2, L - 11.2]) banquette(b, M, c, sol, 0.36);
    boite(b, M, 'boisRouge', L, 0.1, 4.2, L / 2, haut - 0.22, 2.05);
    for (let i = 1; i < 26; i++) boite(b, M, 'brun', 0.1, 0.12, 4, (i * L) / 26, haut - 0.32, 2);
    auvent(b, M, 0, L, gx - cx + 0.75, haut + 0.12, -0.75, haut + 1.75);
  }
  // Portiques nord et sud : grand arc central sur colonnes jumelées.
  const baies = [0, ...[-1, 1].flatMap((k) => [4.15, 7.6, 11.05].map((x) => k * x))].sort((p, q) => p - q).map((x) => ({ x, w: x ? 2.72 : 3 }));
  const piles = [-1, 1].flatMap((k) => [{ x: k * 2.14, w: 1.2, deux: true }, { x: k * 5.88, w: 0.66 }, { x: k * 9.33, w: 0.66 }, { x: k * 12.8, w: 0.72 }]);
  for (const [m, M, prof] of [[at(0, 0, n0), at(0, 0, zc), n0 - zc], [at(0, 0, n1, PI), at(0, 0, zs, PI), zs - n1]] as [M4, M4, number][]) {
    portique(b, m, -cx - 0.2, cx + 0.2, baies, piles, o);
    boite(b, M, 'boisRouge', gx * 2, 0.1, prof, 0, haut - 0.23, prof / 2); boite(b, M, 'gypse', gx * 2, 0.55, 0.06, 0, haut - 0.55, 0.05);
    auvent(b, M, -gx, gx, prof + 0.75, haut + 0.12, 0, haut + 1.4);
    for (const k of [-1, 1]) lambris(b, M, k > 0 ? 1.95 : -gx, k > 0 ? gx : -1.95, sol, 0.02, { stuc: 0.55 });
    b.add('chaux', plate(perce(-gx, gx, haut, 2.6, 2.7), [], 0, 0.015), M, false);
    for (const k of [-1, 1]) for (const x of [6, 11.5]) banquette(b, M, k * x, sol, 0.4);
  }
  portail(b, at(0, 0, zc), 0, sol, 2.6, 2.5, 0.03, { ouverte: true });

  // --- Étage du corps d'entrée : loggia à trois baies --------------------------------
  const E = at(0, 0, zc), y1 = haut + 1.35;
  b.box('ocre', 5.4, H - y1 + 0.5, 1.5, 0, (H + y1 + 0.5) / 2 - 0.1, zc + 0.7, false);
  hip(b, undefined, -2.7, 2.7, zc - 1.6, zc + 1.45, H + 0.42, 1.15, 'tuilePale', 0.45);
  for (let i = -1; i <= 1; i++) {
    const a = shift(horseshoe(0.86, y1 + 0.75, y1 + 1.55, 1.12), i * 1.18); b.add('boisRouge', plate(a, [], 1.46, 1.48), E, false);
    b.add('chaux', plate(shift(rect(-0.57, y1 + 0.6, 0.57, y1 + 2.35), i * 1.18), [a], 1.45, 1.52), E, false);
    const l: P2[][] = []; for (let j = -3; j <= 3; j++) l.push([[i * 1.18 + j * 0.13, y1 + 0.75], [i * 1.18 + j * 0.13, y1 + 1.9]]); for (let j = 1; j < 9; j++) l.push([[i * 1.18 - 0.43, y1 + 0.75 + j * 0.13], [i * 1.18 + 0.43, y1 + 0.75 + j * 0.13]]);
    b.add('brun', ribs(l, 0.035, 1.47, 1.5), E, false);
  }
  for (const k of [-1, 1]) for (const x of [6, 12.4]) { const a = shift(horseshoe(0.5, y1 + 0.7, y1 + 1.35, 1.12), k * x); b.add('fer', plate(a, [], 0, 0.02), E, false); b.add('chaux', archBand(shift(horseshoe(0.68, y1 + 0.7, y1 + 1.35, 1.12), k * x), a, 0, 0.05), E, false); }

  // --- Salle d'apparat : la porte s'ouvre sur une scène intérieure ---------------------
  const Hs = haut + 1.8;
  b.box('ocre', cx * 2 + 1, Hs + 1.6, z1 - zs, 0, Hs / 2 - 0.8, (zs + z1) / 2);
  hip(b, undefined, -cx - 0.5, cx + 0.5, zs + 0.1, z1, Hs + 0.05, 2.9, 'tuilePale', 0.6);
  for (const k of [-1, 1]) b.box('ocre', gx - cx + 0.7, haut + 2.6, z1 - zs - 2, k * (cx + gx + 0.7) / 2, haut / 2 - 0.3, (zs + z1) / 2 - 1);
  portail(b, at(0, 0, zs, PI), 0, sol, 2.4, 2.5, 0.04);
  return { arbres, porte: { x: 0, y: sol, z: zs - 0.75, cap: PI }, contour: [[-fx, zf], [fx, zf], [fx, z1], [-fx, z1]] as P2[] };
}
