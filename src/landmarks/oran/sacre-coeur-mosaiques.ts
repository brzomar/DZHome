import * as THREE from 'three';
import { rng } from '../../core/math';

/** Emplacements dans la planche (u0, v0, u1, v1), v vers le haut. */
export const MOSAIQUE = [0, 0.5, 1, 1] as const, TYMPAN = [0, 0.25, 0.5, 0.5] as const, ROSE = [0.5, 0.25, 0.75, 0.5] as const, PORTAIL = [0, 0.25 - 600 / 4080, 0.5, 0.25] as const;
type C = CanvasRenderingContext2D;
const TOUR = Math.PI * 2, BLEU = '#3b86bd', BLEU2 = '#8cc3e0', FOND = '#efe4d2', IVOIRE = '#f3ede0', OR = '#c99a45', NUIT = '#26355f', VERT = '#5f8f68', LILAS = '#6a5aa0', BORD = '#8c3a30';
const rond = (c: C, x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TOUR); c.fill(); };
const oval = (c: C, x: number, y: number, rx: number, ry: number, f: string, a = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TOUR); c.fill(); };
const forme = (c: C, f: string, p: number[][]) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const trait = (c: C, s: string, w: number, p: number[][]) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const fleuron = (c: C, x: number, y: number, r: number, f = OR) => { for (let i = 0; i < 4; i++) rond(c, x + Math.cos((i * Math.PI) / 2) * r, y + Math.sin((i * Math.PI) / 2) * r, r * 0.62, f); };
/** Aile en éventail de plumes, ouverte du côté k. */
const aile = (c: C, x: number, y: number, k: number, l: number, f: string, g: string) => { for (let i = 0; i < 6; i++) { const a = -1.15 + i * 0.3; oval(c, x + k * Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, l * 0.5, l * 0.12, i % 2 ? f : g, k > 0 ? a : -a); } };

/** Symboles des quatre médaillons, dessinés dans un cercle de rayon 100. */
const sujets: ((c: C) => void)[] = [
  (c) => { aile(c, 8, -8, 1, 74, BLEU2, BLEU); oval(c, 4, 22, 58, 26, '#e3cfa4'); for (const x of [-38, -20, 30, 46]) c.fillRect(x, 30, 12, 38); rond(c, -42, -6, 32, '#b98a4c'); rond(c, -46, -4, 20, '#ecdcb6'); for (const x of [-54, -40]) rond(c, x, -8, 3, NUIT); trait(c, '#b98a4c', 7, [[58, 16], [76, -4], [70, -22]]); c.fillStyle = VERT; c.fillRect(-72, 66, 144, 9); }, // lion
  (c) => { aile(c, -14, -14, -1, 58, BLEU2, '#a9cfdf'); aile(c, 14, -14, 1, 58, BLEU2, '#a9cfdf'); forme(c, IVOIRE, [[-20, -26], [20, -26], [40, 74], [-34, 74]]); trait(c, '#c9b48c', 4, [[-6, -20], [-14, 70]]); trait(c, '#c9b48c', 4, [[10, -16], [18, 70]]); rond(c, 0, -46, 25, '#7fb7a4'); rond(c, 0, -44, 15, '#e0b48c'); oval(c, 0, -55, 16, 8, '#4a3428'); c.fillStyle = '#6f9f94'; c.fillRect(8, -10, 28, 36); }, // ange
  (c) => { aile(c, -8, -8, -1, 74, BLEU, BLEU2); aile(c, 8, -8, 1, 74, BLEU, BLEU2); oval(c, 0, 14, 24, 46, '#5c93bd'); for (let i = 0; i < 9; i++) oval(c, -10 + (i % 3) * 10, 0 + Math.floor(i / 3) * 15, 4, 6, '#a9cfdf'); forme(c, '#41719a', [[-12, 50], [12, 50], [20, 64], [-20, 64]]); rond(c, 0, -46, 25, '#c65b4a'); rond(c, 0, -42, 15, IVOIRE); forme(c, OR, [[-4, -40], [16, -36], [-2, -30]]); c.fillStyle = '#4fa08c'; c.fillRect(-52, 58, 104, 13); }, // aigle
  (c) => { aile(c, 8, -8, 1, 72, BLEU2, BLEU); oval(c, 6, 20, 56, 28, '#e9ddc6'); for (const x of [-34, -16, 28, 44]) c.fillRect(x, 30, 12, 38); rond(c, -42, -10, 29, '#c65b4a'); oval(c, -44, -4, 17, 21, '#e9ddc6'); for (const k of [-1, 1]) trait(c, '#8d7350', 6, [[-44 + k * 12, -20], [-44 + k * 24, -30], [-44 + k * 18, -42]]); for (const x of [-52, -37]) rond(c, x, -8, 3, NUIT); c.fillStyle = VERT; c.fillRect(-72, 66, 144, 9); }, // bœuf ailé
];

/** Rinceau : tige ondulante, feuilles vertes et fleurs mauves, le long de l'arc. */
function rinceau(c: C, R: number, a0: number, a1: number, m: number) {
  const n = Math.max(2, Math.round((Math.abs(a1 - a0) * R) / (m * 0.62)));
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / n; c.save(); c.rotate(Math.PI / 2 - a); c.translate(0, -R);
    for (const k of [-1, 1]) { trait(c, VERT, m * 0.045, [[-m * 0.3, 0], [0, k * m * 0.18], [m * 0.3, 0]]); oval(c, k * m * 0.2, -m * 0.42, m * 0.13, m * 0.05, VERT, k * 0.7); oval(c, k * m * 0.2, m * 0.42, m * 0.13, m * 0.05, VERT, -k * 0.7); oval(c, k * m * 0.13, 0, m * 0.05, m * 0.16, LILAS, k * 0.4); const y = k * m * 0.36; for (let j = 0; j < 6; j++) rond(c, Math.cos(j * 1.047) * m * 0.1, y + Math.sin(j * 1.047) * m * 0.1, m * 0.06, NUIT); rond(c, 0, y, m * 0.075, '#d9869a'); rond(c, 0, y, m * 0.03, OR); }
    c.restore();
  }
}

function grandArc(c: C) {
  const m = 2048 / 22, R = 9.29 * m; c.save(); c.beginPath(); c.rect(0, 0, 2048, 1024); c.clip(); c.translate(1024, 1024); c.fillStyle = FOND; c.fillRect(-1024, -1024, 2048, 1024);
  const pos = [[161, 0], [126, 1], [54, 2], [19, 3]].map(([d, i]) => ({ a: (d * Math.PI) / 180, i })), anneau = (r: number, w: number, s: string) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, Math.PI, TOUR); c.stroke(); };
  for (const r of [7.86, 10.72]) for (let i = 0, n = r > 9 ? 44 : 32; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI; fleuron(c, Math.cos(a) * r * m, -Math.sin(a) * r * m, 0.055 * m); }
  anneau(R, 2.24 * m, BLEU); anneau(R, 1.56 * m, '#dfe4ef'); for (const r of [8.32, 10.26]) anneau(r * m, 0.05 * m, IVOIRE);
  const bornes = [Math.PI - 0.045, ...pos.slice(0, 2).map((p) => p.a), Math.PI / 2, ...pos.slice(2).map((p) => p.a), 0.045];
  for (let i = 0; i < bornes.length - 1; i++) { const debut = i ? 0.17 : 0, fin = i < bornes.length - 2 ? 0.17 : 0; rinceau(c, R, bornes[i] - debut, bornes[i + 1] + fin, m); }
  for (const { a, i } of pos) {
    c.save(); c.translate(Math.cos(a) * R, -Math.sin(a) * R); rond(c, 0, 0, 1.42 * m, BLEU); c.strokeStyle = IVOIRE; c.lineWidth = 0.05 * m; c.beginPath(); c.arc(0, 0, 1.3 * m, 0, TOUR); c.stroke(); rond(c, 0, 0, 1.17 * m, IVOIRE); rond(c, 0, 0, 1.06 * m, BORD); rond(c, 0, 0, 1.02 * m, '#cfd8d6'); c.shadowColor = '#3a2a22'; c.shadowBlur = 5;
    c.scale(m / 100, m / 100); sujets[i](c); c.restore();
  }
  // Mandorle du sommet et ses deux anges.
  c.translate(0, -R); c.shadowColor = '#3a2a22'; c.shadowBlur = 4;
  for (const k of [-1, 1]) { c.save(); c.translate(k * 1.95 * m, 0.22 * m); c.rotate(k * 0.22); c.scale((k * m) / 100, m / 100); aile(c, 6, -12, 1, 74, '#c98a9a', '#b06f86'); forme(c, '#dba445', [[-16, -22], [14, -22], [44, 66], [2, 72]]); trait(c, '#a8742c', 4, [[2, -14], [24, 66]]); trait(c, '#e0b48c', 9, [[-10, -10], [-44, -22]]); rond(c, -2, -40, 20, OR); rond(c, -2, -38, 13, '#e0b48c'); c.restore(); }
  oval(c, 0, 0, 1.5 * m, 1.64 * m, BLEU); c.strokeStyle = IVOIRE; c.lineWidth = 0.05 * m; c.beginPath(); c.ellipse(0, 0, 1.37 * m, 1.51 * m, 0, 0, TOUR); c.stroke(); oval(c, 0, 0, 1.24 * m, 1.4 * m, IVOIRE); oval(c, 0, 0, 1.12 * m, 1.29 * m, BORD); oval(c, 0, 0, 1.08 * m, 1.25 * m, '#dfd0ab');
  c.scale(m / 100, m / 100); c.fillStyle = '#c8b083'; c.fillRect(-52, 0, 104, 88); forme(c, IVOIRE, [[-30, -48], [30, -48], [46, 20], [40, 98], [-40, 98], [-46, 20]]); forme(c, '#b34a45', [[-34, 30], [30, -44], [44, -30], [38, 26], [-6, 62]]); for (const x of [-22, 0, 22]) trait(c, '#cbbd9d', 4, [[x * 0.8, 50], [x, 96]]); trait(c, '#ddb08a', 10, [[-30, -18], [-40, -44]]); c.fillStyle = BLEU; c.fillRect(24, -28, 26, 34); rond(c, 0, -76, 32, OR); rond(c, 0, -76, 27, '#ead79c'); oval(c, 0, -72, 21, 24, '#6d4a33'); oval(c, 0, -74, 13, 17, '#e0b48c'); oval(c, 0, -61, 11, 8, '#6d4a33');
  c.restore();
}

function tympan(c: C) {
  const m = 1024 / 9.6; c.save(); c.translate(0, 1024); c.beginPath(); c.rect(0, 0, 1024, 512); c.clip(); c.translate(512, 512);
  rond(c, 0, 0, 4.8 * m, '#5d544c'); c.save(); c.beginPath(); c.arc(0, 0, 4.66 * m, Math.PI, TOUR); c.clip(); c.fillStyle = '#d9b665'; c.fillRect(-512, -512, 1024, 512);
  const case_ = (x: number, y: number, a: number, i: number) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = i % 2 ? '#efe2c4' : '#d8ad4c'; c.fillRect(-17, -17, 34, 34); c.strokeStyle = '#8f5a34'; c.lineWidth = 2; c.strokeRect(-17, -17, 34, 34); if (i % 2) fleuron(c, 0, 0, 6, BORD); else rond(c, 0, 0, 7, '#a9562f'); c.restore(); };
  for (const k of [-1, 1]) {
    // Paon sur fond d'écailles grises.
    c.fillStyle = '#b9b2ab'; c.beginPath(); c.moveTo(k * 4 * m, -0.45 * m); c.arc(0, 0, 4 * m, k > 0 ? -0.12 : Math.PI + 0.12, k > 0 ? -0.86 : Math.PI + 0.86, k > 0); c.lineTo(k * 2.35 * m, -0.45 * m); c.fill();
    c.save(); c.translate(k * 3.12 * m, -1.05 * m); c.scale(-k, 1); for (let i = 0; i < 5; i++) oval(c, -26 - i * 5, 2 + i * 7, 32, 8, ['#a9657a', '#6f93b0', '#c08a98', '#7fa79a', '#8a6fa0'][i], -0.35 - i * 0.1); oval(c, 0, 14, 21, 27, IVOIRE); trait(c, IVOIRE, 13, [[4, 0], [10, -26], [6, -44]]); rond(c, 7, -48, 10, IVOIRE); forme(c, OR, [[14, -51], [28, -46], [14, -43]]); for (const d of [-5, 0, 5]) trait(c, '#6f93b0', 2, [[6, -57], [6 + d, -68]]); for (const x of [-4, 8]) trait(c, '#8f7350', 4, [[x, 38], [x, 56]]); c.restore();
    for (let i = 0; i < 7; i++) case_(k * (1.35 + i * 0.34) * m, -0.22 * m, 0, i + 1);
  }
  for (let i = 0; i < 34; i++) { const a = Math.PI + ((i + 0.5) / 34) * Math.PI; case_(Math.cos(a) * 4.42 * m, Math.sin(a) * 4.42 * m, a, i); }
  for (let i = 0; i < 44; i++) { const a = (i / 44) * TOUR; case_(Math.cos(a) * 2.98 * m, -2.25 * m + Math.sin(a) * 2.98 * m, a, i); }
  c.restore(); rond(c, 0, -2.25 * m, 2.6 * m, '#5d544c'); c.restore();
}

function rose(c: C) {
  const P = '#a3947c'; c.save(); c.translate(1280, 1280); c.beginPath(); c.rect(-256, -256, 512, 512); c.clip(); c.fillStyle = '#1f2c4a'; c.fillRect(-256, -256, 512, 512); c.strokeStyle = P;
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TOUR; rond(c, Math.cos(a) * 213, Math.sin(a) * 213, 17, '#3d66a8'); c.lineWidth = 9; c.beginPath(); c.arc(Math.cos(a) * 218, Math.sin(a) * 218, 21, 0, TOUR); c.stroke(); }
  c.lineWidth = 24; c.beginPath(); c.arc(0, 0, 246, 0, TOUR); c.stroke(); c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 186, 0, TOUR); c.stroke();
  for (const [t, r] of [[0, 182], [Math.PI / 4, 182], [Math.PI / 4, 136], [0, 118]]) { trait(c, P, 11, [0, 1, 2, 3, 4].map((i) => [Math.cos(t + (i * Math.PI) / 2) * r, Math.sin(t + (i * Math.PI) / 2) * r])); }
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; trait(c, P, 10, [[Math.cos(a) * 44, Math.sin(a) * 44], [Math.cos(a) * 186, Math.sin(a) * 186]]); }
  c.lineWidth = 10; for (const k of [30, 62]) c.strokeRect(-k, -k, k * 2, k * 2); for (const k of [-30, 30]) { trait(c, P, 9, [[k, -96], [k, 96]]); trait(c, P, 9, [[-96, k], [96, k]]); }
  c.restore();
}

/** Écoinçons bleus des trois portes et frise au nom de la bibliothèque. */
function portail(c: C) {
  const m = 1024 / 10.2, Y0 = 1536, bas = 3 * m, y = (h: number) => Y0 + bas - (h - 3.6) * m; c.save(); c.beginPath(); c.rect(0, Y0, 1024, bas + 2); c.clip();
  c.fillStyle = '#b98b4e'; c.fillRect(0, Y0, 1024, bas + 2); c.fillStyle = BLEU; c.fillRect(0, y(5.65), 1024, y(3.6) - y(5.65)); for (let i = 0; i < 64; i++) { fleuron(c, 8 + i * 16, y(5.54), 3, IVOIRE); }
  for (const x of [-3.2, 0, 3.2]) for (const [r, w, f] of [[1.86, 0.42, '#dfe6e2'], [1.95, 0.05, NUIT], [1.72, 0.05, NUIT]] as [number, number, string][]) { c.strokeStyle = f; c.lineWidth = w * m; c.beginPath(); c.arc(512 + x * m, y(3.6), r * m, Math.PI, TOUR); c.stroke(); }
  for (const x of [-4.72, -1.6, 1.6, 4.72]) { const X = 512 + x * m, V = y(5.22); rond(c, X, V, 0.4 * m, '#e2d59a'); rond(c, X, V, 0.33 * m, NUIT); rond(c, X, V, 0.29 * m, '#e2d59a'); c.fillStyle = NUIT; for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.fillRect(X + a * 10 - 6, V + d * 10 - 6, 12, 12); }
  // Cartouches de faïence claire.
  for (let i = 0; i < 15; i++) { const X = 14 + i * 67; if (i % 2) { for (let j = 0; j < 9; j++) { c.fillStyle = (j + i) % 2 ? BORD : IVOIRE; c.fillRect(X + 12 + (j % 3) * 13, y(6.42) + Math.floor(j / 3) * 13, 12, 12); } } else { c.fillStyle = BORD; c.fillRect(X - 2, y(6.46), 64, 48); c.fillStyle = '#ede3d0'; c.fillRect(X + 2, y(6.42), 56, 40); } }
  c.fillStyle = '#3a2c24'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.font = '700 54px "Segoe UI", "Noto Kufi Arabic", "Geeza Pro", Tahoma, sans-serif'; const k = 'ـ'.repeat(5); c.fillText(`م${k}ك${k}ت${k}ب${k}ة`, 512, y(6.24), 400);
  c.restore();
}

export function fresque() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 2048; const c = cv.getContext('2d')!, r = rng(29);
  c.fillStyle = '#b98b4e'; c.fillRect(0, 0, 2048, 2048); c.lineJoin = 'round'; c.lineCap = 'round'; grandArc(c); tympan(c); rose(c); portail(c);
  // Grain des tesselles.
  for (let i = 0; i < 26000; i++) { c.fillStyle = r() > 0.5 ? 'rgb(255 250 235 / 0.13)' : 'rgb(60 40 25 / 0.1)'; c.fillRect(Math.floor(r() * 512) * 4, Math.floor(r() * 460) * 4, 4, 4); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
