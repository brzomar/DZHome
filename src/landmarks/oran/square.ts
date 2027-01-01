import * as THREE from 'three';
import { at, rocher, type Builder, type MatKey } from '../kit';
import type { Site } from '../site';
import type { Fenetre } from '../soir';
import { boule, immeuble, peinture, TOUR, v3 } from './outils';

interface Outils {
  palmier: (x: number, z: number, e: number, grille: boolean) => void;
  arbres: [number, number, 'palmier' | 'feuillu', number][];
  ombres: [number, number, number, number][]; fenetres: Fenetre[]; lampes: [number, number, number][];
  banc: (m: THREE.Matrix4) => void;
}
type C2 = CanvasRenderingContext2D;

const BLEU = '#1d4f9c', CIEL = '#2aa3c4', VERT = '#3f9a72', JAUNE = '#e5b52f', BLANC = '#eef0ea', BRIQUE = '#b4553a';
/** Étoile à n branches. */
const etoile = (c: C2, x: number, y: number, r: number, n: number, creux: number, teinte: string) => { c.fillStyle = teinte; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, q = i % 2 ? r * creux : r; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); c.fill(); };
/** Carreaux de faïence : joints fins et légères différences de cuisson. */
const carreler = (c: C2, W: number, H: number, pas: number) => { for (let y = 0, j = 0; y < H; y += pas, j++) for (let x = 0, i = 0; x < W; x += pas, i++) { c.fillStyle = `rgba(${(i * 7 + j * 13) % 5 < 2 ? '255,255,255' : '20,40,60'},${(((i * 31 + j * 17) % 10) / 10) * 0.07})`; c.fillRect(x, y, pas, pas); } c.strokeStyle = 'rgba(70,80,80,.28)'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= W; x += pas) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y <= H; y += pas) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); };
/** Bordure de petites fleurs bleues sur fond blanc. */
const bordure = (c: C2, x: number, y: number, w: number, h: number) => { c.fillStyle = BLANC; c.fillRect(x, y, w, h); const e = Math.min(w, h), long = w > h, n = Math.max(1, Math.round((long ? w : h) / e)), p = (long ? w : h) / n; for (let i = 0; i < n; i++) { const X = long ? x + (i + 0.5) * p : x + w / 2, Y = long ? y + h / 2 : y + (i + 0.5) * p; etoile(c, X, Y, e * 0.46, 8, 0.5, BLEU); etoile(c, X, Y, e * 0.27, 8, 0.5, CIEL); etoile(c, X, Y, e * 0.11, 6, 0.6, BLANC); } };
/** Tresse brune entre deux filets. */
const tresse = (c: C2, x: number, y: number, w: number, h: number) => { c.fillStyle = BLANC; c.fillRect(x, y, w, h); c.lineWidth = h * 0.2; for (const [t, d] of [[BRIQUE, 0], [BLEU, Math.PI]] as [string, number][]) { c.strokeStyle = t; c.beginPath(); for (let u = 0; u <= w; u += 2) c.lineTo(x + u, y + h / 2 + Math.sin((u / h) * 2.2 + d) * h * 0.28); c.stroke(); } };
/** Rinceau : tige ondulante, volutes et feuilles. */
const rinceau = (c: C2, x: number, y: number, w: number, h: number, encre: string, feuille: string) => {
  const n = Math.max(2, Math.round(w / (h * 0.95))), p = w / n, Y = (u: number) => y + h / 2 + Math.sin((u / p) * Math.PI) * h * 0.2; c.strokeStyle = encre; c.lineCap = 'round'; c.lineWidth = h * 0.07; c.beginPath(); for (let u = 0; u <= w; u += 2) c.lineTo(x + u, Y(u)); c.stroke();
  for (let i = 0; i < n; i++) { const X = x + (i + 0.5) * p, k = i % 2 ? 1 : -1, cy = y + h / 2 + k * h * 0.06; c.lineWidth = h * 0.05; c.beginPath(); for (let a = 0; a < 9; a += 0.25) c.lineTo(X + Math.cos(a * k) * h * 0.028 * (10 - a), cy + Math.sin(a * k) * h * 0.028 * (10 - a)); c.stroke(); for (let q = 0; q < 5; q++) { const a = q * 1.26 + i, fx = X + Math.cos(a) * h * 0.33, fy = cy + Math.sin(a) * h * 0.3; c.fillStyle = q % 2 ? feuille : encre; c.beginPath(); c.ellipse(fx, fy, h * 0.085, h * 0.035, a, 0, 7); c.fill(); } }
};
/** Rosaces à seize branches, polychromes, comme sur le contrefort de la stèle. */
const rosaces = (c: C2, x: number, y: number, w: number, h: number) => {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = BLANC; c.fillRect(x, y, w, h); const n = Math.max(1, Math.round(w / h)), m = Math.max(1, Math.round(h / w)), pw = w / n, ph = h / m, R = Math.min(pw, ph) / 2, T = [BLEU, JAUNE, VERT, BRIQUE];
  for (let i = -1; i <= n; i++) for (let j = -1; j <= m; j++) for (const [dx, dy, k] of [[0.5, 0.5, 1], [0, 0, 0.42]] as [number, number, number][]) { const X = x + (i + dx) * pw, Y = y + (j + dy) * ph, q = R * k; for (let a = 0; a < 16; a++) { const t = (a / 16) * TOUR; c.fillStyle = T[a % 4]; c.beginPath(); c.ellipse(X + Math.cos(t) * q * 0.82, Y + Math.sin(t) * q * 0.82, q * 0.1, q * 0.07, t, 0, 7); c.fill(); c.fillStyle = T[(a + 1) % 4]; c.beginPath(); c.ellipse(X + Math.cos(t) * q * 0.52, Y + Math.sin(t) * q * 0.52, q * 0.15, q * 0.052, t, 0, 7); c.fill(); } etoile(c, X, Y, q * 0.3, 16, 0.55, BLEU); etoile(c, X, Y, q * 0.13, 8, 0.5, BLANC); }
  c.restore();
};

/** Le square du bout de la promenade : pelouse à bordure rouge, stèle de faïence, immeuble à rotonde. */
export function square(s: Site, det: Builder, o: Outils) {
  const b = s.b, X0 = -25.4, X1 = 8, Z0 = 19.4, Z1 = 42.6;
  const box = (d: Builder, m: THREE.Matrix4 | undefined, mat: MatKey, w: number, h: number, p: number, x: number, y: number, z: number, solide = false) => d.add(mat, new THREE.BoxGeometry(w, h, p).translate(x, y, z), m, solide);
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);

  // --- Pelouse usée autour du monument, allées grises rayées de jaune ---------
  s.pave('gazon', [X0, Z0, X1, Z1], 0.13);
  for (const [x, z, w, d] of [[(X0 + X1) / 2, Z0, X1 - X0, 0.28], [(X0 + X1) / 2, Z1, X1 - X0, 0.28], [X0, (Z0 + Z1) / 2, 0.28, Z1 - Z0], [X1, (Z0 + Z1) / 2, 0.28, Z1 - Z0]]) box(b, undefined, 'rougeUse', w, 0.34, d, x, 0.05, z, true);
  s.pave('paveBleu', [X0 - 3.2, 19, X0, 49.9], 0.07); s.pave('paveBleu', [X0, Z1, 13, 49.9], 0.07); s.pave('paveBleu', [X1, 19, 13, Z1], 0.07);
  for (let z = 22; z < 49; z += 3.6) s.pave('paveJaune', [X1 + 0.5, z, 12, z + 1.05], 0.085); for (let x = X0 + 1; x < X1; x += 3.6) s.pave('paveJaune', [x, Z1 + 0.6, x + 1.05, 49.4], 0.085);
  const terre = (x: number, z: number, rx: number, rz: number, q: number) => { const f = new THREE.Shape(); for (let i = 0; i <= 26; i++) { const a = (i / 26) * TOUR, k = 1 + Math.sin(a * 3 + q) * 0.14 + Math.sin(a * 7 + q * 2) * 0.09; f[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, -z + Math.sin(a) * rz * k); } det.add('sable', new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2).translate(0, 0.145 + q * 0.002, 0), undefined, false); };
  terre(-8.6, 30.6, 9.4, 4.9, 1); terre(1.6, 24.6, 3.4, 1.5, 2); terre(-19, 25.2, 2.6, 1.2, 3); terre(3.4, 37.6, 2.4, 2.8, 4);

  // --- La stèle : socle clair à bord rouge, long soubassement, contrefort puis haute dalle -------
  const m = at(-8.5, 0, 31), dalle = (w: number, h: number, d: number, x: number, y: number, z: number, mat: MatKey = 'zellige') => box(b, m, mat, w, h, d, x, y + h / 2, z, true);
  box(b, m, 'rougeUse', 15, 0.62, 7.4, 0, 0.2, 0, true); box(b, m, 'dallePale', 14.9, 0.05, 7.3, 0, 0.52, 0, true); box(b, m, 'dallePale', 3, 0.3, 1, -3, 0.2, -4.1, true); o.ombres.push([-8.5, 31, 17, 9.4]);
  const Y = 0.54; dalle(9.4, 2.25, 2.5, -0.2, Y, 0); dalle(1.5, 0.95, 2.5, 5.2, Y, 0); dalle(9.9, 0.55, 3, -0.2, Y, 0); box(b, m, 'blanc', 9.92, 0.03, 3.02, -0.2, Y + 0.56, 0); dalle(3.7, 10.6, 1.9, -0.9, Y, 0); dalle(1.25, 7.5, 1.6, 1.55, Y, 0);
  for (const [w, d, x, y] of [[9.5, 2.6, -0.2, 2.25], [1.6, 2.6, 5.2, 0.95], [3.8, 2, -0.9, 10.6], [1.35, 1.7, 1.6, 7.5]]) box(b, m, 'blanc', w, 0.07, d, x, Y + y + 0.03, 0);
  /** Panneau peint : face 'n' (route), 's', 'e' ou 'o' ; u, v : milieu du panneau ; p : distance à l'axe. */
  const face = (f: 'n' | 's' | 'e' | 'o', u: number, v: number, p: number, w: number, h: number, dessin: (c: C2, W: number, H: number) => void, px = 110) => { const k = { n: [u, -p, Math.PI], s: [u, p, 0], e: [p, u, Math.PI / 2], o: [p, u, -Math.PI / 2] }[f]; peinture(s, m.clone().multiply(at(k[0], Y + v, k[1], k[2])), w, h, dessin, { px }); };
  const frise = (c: C2, W: number, H: number) => { bordure(c, 0, 0, W, H * 0.2); tresse(c, 0, H * 0.2, W, H * 0.07); c.fillStyle = BLANC; c.fillRect(0, H * 0.27, W, H * 0.42); rinceau(c, W * 0.01, H * 0.29, W * 0.98, H * 0.38, '#173a6b', CIEL); tresse(c, 0, H * 0.69, W, H * 0.07); bordure(c, 0, H * 0.76, W, H * 0.24); carreler(c, W, H, H / 11); };
  const bas = (c: C2, W: number, H: number) => { rosaces(c, 0, 0, W, H); carreler(c, W, H, H / 4); };
  for (const f of ['n', 's'] as const) { face(f, -0.2, 1.4, 1.26, 9.4, 1.7, frise); face(f, -0.2, 0.275, 1.51, 9.9, 0.55, bas); face(f, 5.2, 0.475, 1.26, 1.5, 0.95, bas); }
  face('e', 0, 1.4, 4.51, 2.5, 1.7, (c, W, H) => { frise(c, W, H); c.fillStyle = '#9fc4e6'; c.fillRect(0, H * 0.27, W, H * 0.42); rinceau(c, W * 0.03, H * 0.29, W * 0.94, H * 0.38, BLEU, BLANC); carreler(c, W, H, H / 11); }); face('o', 0, 1.4, -4.91, 2.5, 1.7, frise); face('e', 0, 0.475, 5.96, 2.5, 0.95, bas); face('o', 0, 0.275, -5.16, 3, 0.55, bas);
  // Grandes faces : réseau d'étoiles vertes et brique, panneau doré au centre, bandeau violet en tête.
  const reseau = (c: C2, W: number, H: number) => {
    c.fillStyle = '#dfe7df'; c.fillRect(0, 0, W, H); const p = W / 9; for (let j = 0; j * p < H + p; j++) for (let i = 0; i <= 9; i++) { const x = (i + (j % 2) / 2) * p, y = j * p; etoile(c, x, y, p * 0.5, 8, 0.62, j % 3 ? '#62a98c' : '#c98a5c'); etoile(c, x, y, p * 0.24, 8, 0.6, j % 2 ? '#f0ead6' : '#3f86a8'); }
    const g = [W * 0.34, H * 0.26, W * 0.32, H * 0.4]; c.fillStyle = JAUNE; c.fillRect(g[0], g[1], g[2], g[3]); c.strokeStyle = VERT; c.lineWidth = W * 0.016; c.strokeRect(g[0], g[1], g[2], g[3]); for (let i = 0; i < 4; i++) { etoile(c, W / 2, g[1] + (i + 0.5) * g[3] / 4, W * 0.11, 10, 0.5, '#a8702a'); etoile(c, W / 2, g[1] + (i + 0.5) * g[3] / 4, W * 0.05, 8, 0.5, BLANC); }
    c.fillStyle = '#8b87c0'; c.fillRect(0, 0, W, H * 0.11); rinceau(c, 0, H * 0.015, W, H * 0.08, '#dcdcf2', '#4d4b96'); for (const x of [0, W * 0.94]) bordure(c, x, 0, W * 0.06, H); carreler(c, W, H, W / 18);
  };
  face('n', -0.9, 6.42, 0.96, 3.7, 8.3, reseau, 96); face('s', -0.9, 6.42, 0.96, 3.7, 8.3, reseau, 96);
  const cartouche = (c: C2, W: number, H: number) => { c.fillStyle = '#1387b8'; c.fillRect(0, 0, W, H); const bosse = (k: number, t: string) => { c.fillStyle = t; for (const [x, y, r] of [[0.5, 0.5, 0.2], [0.5, 0.3, 0.15], [0.5, 0.7, 0.15], [0.28, 0.5, 0.13], [0.72, 0.5, 0.13], [0.5, 0.17, 0.08], [0.5, 0.83, 0.08]]) { c.beginPath(); c.arc(x * W, y * H, r * W * k, 0, 7); c.fill(); } }; bosse(1.25, '#57c3d8'); bosse(1, '#f0c531'); for (const y of [0.3, 0.5, 0.7]) etoile(c, W / 2, H * y, W * 0.11, 8, 0.45, y === 0.5 ? BRIQUE : VERT); for (const [x, y] of [[0.14, 0.1], [0.86, 0.1], [0.14, 0.9], [0.86, 0.9]]) etoile(c, W * x, H * y, W * 0.12, 8, 0.5, '#57c3d8'); bordure(c, 0, 0, W * 0.09, H); bordure(c, W * 0.91, 0, W * 0.09, H); carreler(c, W, H, W / 10); };
  face('e', 0, 9.05, 0.96, 1.9, 3.1, cartouche); face('o', 0, 9.05, -2.76, 1.9, 3.1, cartouche); face('o', 0, 4.85, -2.76, 1.9, 5.3, rosacesEncadrees);
  face('e', 0, 4.87, 2.185, 1.6, 5.26, rosacesEncadrees); for (const f of ['n', 's'] as const) face(f, 1.56, 4.87, 0.81, 1.24, 5.26, (c, W, H) => { bordure(c, 0, 0, W, H); c.fillStyle = '#e2b23a'; c.fillRect(W * 0.24, 0, W * 0.52, H); c.save(); c.translate(W / 2, 0); c.rotate(Math.PI / 2); rinceau(c, H * 0.01, -W * 0.22, H * 0.98, W * 0.44, '#6d4312', '#a8702a'); c.restore(); bordure(c, 0, 0, W * 0.24, H); bordure(c, W * 0.76, 0, W * 0.24, H); carreler(c, W, H, W / 7); });
  function rosacesEncadrees(c: C2, W: number, H: number) { bordure(c, 0, 0, W, W * 0.17); bordure(c, 0, H - W * 0.17, W, W * 0.17); bordure(c, 0, 0, W * 0.17, H); bordure(c, W * 0.83, 0, W * 0.17, H); rosaces(c, W * 0.17, W * 0.17, W * 0.66, H - W * 0.34); carreler(c, W, H, W / 10); }

  // --- Palmiers, bancs et lanternes ----------------------------------------
  for (const [x, z, e] of [[-24, 17.6, 1.35], [-15.5, 17.6, 1.2], [-8, 17.6, 1.4], [5.4, 17.6, 1.25], [-22.5, 40.6, 1.15], [-15.6, 39.8, 1.25], [-3.4, 40.8, 1.1], [5.6, 33, 1.2]]) o.palmier(x, z, e, false);
  for (const x of [-19.8, -11.6]) { o.banc(at(x, 0.08, 17.9, Math.PI)); o.ombres.push([x, 17.9, 3.1, 1.9]); }
  for (const [x, z] of [[1.6, 17.5], [-28, 30], [-12, 43.9], [9.2, 40]]) {
    const f = at(x, 0.08, z), n: MatKey = 'toileNoire'; for (const [r0, r1, h, y] of [[0.3, 0.36, 0.2, 0], [0.2, 0.28, 0.7, 0.2], [0.13, 0.18, 0.5, 0.9], [0.06, 0.1, 2.9, 1.4]]) b.add(n, cyl(r0, r1, h, 0, y, 0, 10), f, false); b.solide(new THREE.BoxGeometry(0.5, 2, 0.5).translate(0, 1, 0), f); det.add(n, boule(0.19, 0.1, 0.19, 0, 0.92, 0), f, false); det.add(n, boule(0.14, 0.12, 0.14, 0, 4.25, 0), f, false); o.ombres.push([x, z, 1.8, 1.8]);
    for (const k of [-1, 1]) { b.add(n, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 3.5, 0), v3(k * 0.35, 3.45, 0), v3(k * 0.6, 3.65, 0), v3(k * 0.62, 3.95, 0)]), 8, 0.03, 5), f, false); b.add('lampe', cyl(0.2, 0.12, 0.38, k * 0.62, 4, 0, 6), f, false); b.add(n, new THREE.ConeGeometry(0.25, 0.22, 6).translate(k * 0.62, 4.49, 0), f, false); det.add(n, cyl(0.13, 0.05, 0.07, k * 0.62, 3.93, 0, 6), f, false); }
    o.lampes.push([x, 4.1, z]);
  }
  // Ficus taillés en table au coin de la rue, derrière des barrières.
  for (const [i, x, z] of [[0, 10.4, 44.5], [1, 6.2, 47.2], [2, 10.6, 48.8]]) { b.add('bois', cyl(0.16, 0.22, 2.3, x, 0, z, 8), undefined, true); b.add('buis', rocher(2.5, 0.95, 2.1, 400 + i, 2), at(x, 3, z), false); b.add('buis', rocher(1.7, 0.7, 1.6, 410 + i, 2), at(x + 0.5, 3.5, z - 0.3), false); o.ombres.push([x, z, 4.4, 4.2]); }
  for (let i = 0; i < 4; i++) { const g = at(-0.6 - i * 2.5, 0.07, 46.9, (i % 2 ? 1 : -1) * 0.05); for (const [w, h, x, y] of [[2.2, 0.04, 0, 1.05], [2.2, 0.04, 0, 0.2], [0.04, 1.05, -1.1, 0.53], [0.04, 1.05, 1.1, 0.53]]) box(det, g, 'sardine', w, h, 0.04, x, y, 0); for (let q = 1; q < 13; q++) box(det, g, 'sardine', 0.018, 0.84, 0.018, -1.1 + (q / 13) * 2.2, 0.62, 0); for (const x of [-0.8, 0.8]) box(det, g, 'sardine', 0.05, 0.03, 0.6, x, 0.02, 0); b.solide(new THREE.BoxGeometry(2.2, 1.1, 0.1).translate(0, 0.55, 0), g); }

  // --- L'immeuble blanc à rotonde, et son voisin plus orné côté est ----------
  const rue = (f: THREE.Matrix4, w: number, d: number, etages: number, mur: MatKey) => {
    immeuble(b, f, { w, d, mur, etages, volets: 'enduitGris', cadre: 'blanc', balcons: 'tous', pas: 2.9, haut: 3.5, y0: 4.4 }); const n = Math.round(w / 2.9), p = w / n;
    for (const j of [0, etages - 1]) { box(b, f, 'blanc', w, 0.16, 1, 0, 4.55 + j * 3.5, 0.5); box(b, f, 'fer', w, 0.05, 0.05, 0, 5.55 + j * 3.5, 0.96); } for (let i = 0; i < n; i++) { for (let j = 0; j < etages; j++) if ((i * 5 + j * 3) % 4 === 1) o.fenetres.push({ m: f, x: -w / 2 + (i + 0.5) * p, y: 5.75 + j * 3.5, z: 0.06, l: 1, h: 2.1, vitrine: false }); box(det, f, 'blanc', 0.24, 0.5, 0.5, -w / 2 + i * p, 4.2, 0.25); }
    for (let i = 0, k = Math.round(w / 4.4); i < k; i++) { const x = -w / 2 + ((i + 0.5) * w) / k, l = w / k - 1.3; if (i % 3 !== 1) o.fenetres.push({ m: f, x, y: 1.5, z: 0.09, l, h: 2.5, vitrine: true }); box(b, f, 'brun', 0.07, 2.5, 0.1, x, 1.5, 0.1); }
    for (let i = 0; i <= Math.round(w / 7); i++) box(b, f, 'blanc', 0.5, etages * 3.5 + 0.5, 0.18, -w / 2 + 0.25 + (i / Math.round(w / 7)) * (w - 0.5), 4.4 + etages * 1.75, 0.06); box(b, f, 'blanc', w + 0.3, 0.25, 0.6, 0, 4.4, 0.25); box(b, f, 'zinc', w - 3, 1.5, d - 3, 0, 5.3 + etages * 3.5, -d / 2);
  };
  rue(at(-14.2, 0.05, 50, Math.PI), 27.6, 11.5, 4, 'murDeco'); rue(at(13, 0.05, 37.4, -Math.PI / 2), 21, 9, 5, 'pierreBlanche');
  // Rotonde d'angle : balcons ronds à chaque étage, corniche et attique bombé.
  const g = at(-0.4, 0.05, 53.6), R = 4, H = 4.4 + 4 * 3.5 + 1.1, rond = (r: number, h: number, y: number, mat: MatKey, solide = false) => b.add(mat, new THREE.CylinderGeometry(r, r, h, 28).translate(0, y + h / 2, 0), g, solide); rond(R, H, 0, 'murDeco', true); rond(R + 0.4, 0.3, H, 'blanc'); rond(R - 0.1, 1, H + 0.3, 'murDeco'); rond(R + 0.1, 0.16, H + 1.3, 'blanc'); rond(R + 0.3, 0.25, 4.3, 'blanc');
  for (let i = 0; i < 6; i++) { const a = Math.PI + (i - 2.5) * 0.52 - 0.3, f = g.clone().multiply(at(Math.sin(a) * (R - 0.02), 0, Math.cos(a) * (R - 0.02), a)); box(b, f, 'carreau', 1.3, 2.5, 0.08, 0, 1.9, 0.02); o.fenetres.push({ m: f, x: 0, y: 1.9, z: 0.07, l: 1.3, h: 2.5, vitrine: true }); for (let j = 0; j < 4; j++) { const y = 4.4 + j * 3.5 + 1.35; box(b, f, 'blanc', 1.5, 2.6, 0.07, 0, y, 0); box(b, f, (i + j) % 3 ? 'carreau' : 'enduitGris', 1.1, 2.3, 0.08, 0, y, 0.03); box(b, f, 'blanc', 0.07, 2.3, 0.1, 0, y, 0.04); if ((i + j) % 3) o.fenetres.push({ m: f, x: 0, y, z: 0.09, l: 1.1, h: 2.3, vitrine: false }); } }
  for (let j = 0; j < 4; j++) { const y = 4.4 + j * 3.5; rond(R + 0.85, 0.15, y, 'blanc'); b.add('fer', new THREE.TorusGeometry(R + 0.8, 0.03, 5, 40).rotateX(Math.PI / 2).translate(0, y + 1.1, 0), g, false); b.add('fer', new THREE.TorusGeometry(R + 0.8, 0.02, 4, 40).rotateX(Math.PI / 2).translate(0, y + 0.3, 0), g, false); for (let i = 0; i < 60; i++) { const a = (i / 60) * TOUR; if (Math.cos(a) > 0.35) continue; b.add('fer', new THREE.BoxGeometry(0.025, 0.95, 0.025).translate(Math.sin(a) * (R + 0.8), y + 0.63, Math.cos(a) * (R + 0.8)), g, false); } }
  o.ombres.push([-14, 49.8, 29, 2.2], [12.8, 37.4, 2.2, 22]);
}
