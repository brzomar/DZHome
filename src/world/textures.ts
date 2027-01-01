import * as THREE from 'three';
import { rng } from '../core/math';
import { anisotropie, finesse, toile } from '../core/toile';

type Draw = (c: CanvasRenderingContext2D, b: CanvasRenderingContext2D, s: number, r: () => number) => void;

/** Dessine ensemble la couleur et le relief d'une matière répétable. */
function pair(size: number, seed: number, draw: Draw) {
  const cc = toile(size), bc = toile(size);
  const c = cc.getContext('2d')!, b = bc.getContext('2d')!;
  draw(c, b, size, rng(seed));
  const tex = (cv: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropie();
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: tex(cc, true), bumpMap: tex(bc, false) };
}

const hsl = (h: number, s: number, l: number, a = 1) => `hsl(${h} ${s}% ${l}% / ${a})`;

function speckle(ctx: CanvasRenderingContext2D, s: number, r: () => number, n: number, alpha: number, max = 2.5) {
  // Seize teintes préparées : analyser une couleur par grain coûtait l'essentiel du temps.
  const teintes = Array.from({ length: 16 }, (_, i) => `rgb(${i < 8 ? '255 240 210' : '50 25 10'} / ${(alpha * ((i % 8) + 0.5)) / 8})`);
  n *= finesse.textures ** 2;
  for (let i = 0; i < n; i++) {
    const clair = r() > 0.5 ? 0 : 8;
    ctx.fillStyle = teintes[clair + Math.floor(r() * 8)];
    const d = 0.5 + r() * max;
    ctx.fillRect(r() * s, r() * s, d, d);
  }
}

function blotches(ctx: CanvasRenderingContext2D, s: number, r: () => number, n: number, color: (r: () => number) => string, min: number, max: number, pur = false) {
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, d = min + r() * (max - min);
    const col = color(r);
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
      if (x + ox + d < 0 || x + ox - d > s || y + oy + d < 0 || y + oy - d > s) continue;
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, d);
      g.addColorStop(0, col); g.addColorStop(1, pur ? col.replace(/\/.*\)/, '/ 0)') : 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(x + ox - d, y + oy - d, d * 2, d * 2);
    }
  }
}

/** Pierre de taille ocre du minaret, assises irrégulières. */
export const stoneTex = () => pair(1024, 11, (c, b, s, r) => {
  c.fillStyle = hsl(26, 30, 38); c.fillRect(0, 0, s, s);
  b.fillStyle = '#303030'; b.fillRect(0, 0, s, s);
  const rows = 14, h = s / rows;
  for (let j = 0; j < rows; j++) {
    let x = -r() * 60;
    const first = x;
    while (x < s + first) {
      let w = 60 + r() * 95;
      if (x + w > s + first - 45) w = s + first - x;
      const l = 50 + r() * 15, hue = 29 + r() * 8;
      for (const o of [0, s]) {
        c.fillStyle = hsl(hue, 29 + r() * 9, l);
        c.fillRect(x + o + 1.5, j * h + 1.5, w - 3, h - 3);
        const g = 150 + r() * 80;
        b.fillStyle = `rgb(${g} ${g} ${g})`;
        b.fillRect(x + o + 2.5, j * h + 2.5, w - 5, h - 5);
      }
      x += w;
    }
  }
  blotches(c, s, r, 60, (q) => hsl(q() > 0.5 ? 20 : 36, 40, q() > 0.5 ? 30 : 68, 0.16), 40, 170);
  speckle(c, s, r, 26000, 0.28);
  speckle(b, s, r, 22000, 0.5, 4);
});

/** Pisé des remparts : lits horizontaux et trous de boulin. */
export const piseTex = () => pair(1024, 23, (c, b, s, r) => {
  c.fillStyle = hsl(31, 32, 53); c.fillRect(0, 0, s, s);
  b.fillStyle = '#a0a0a0'; b.fillRect(0, 0, s, s);
  const rows = 6, h = s / rows;
  for (let j = 0; j < rows; j++) {
    c.fillStyle = hsl(28 + r() * 8, 32, 49 + r() * 11, 0.7); c.fillRect(0, j * h, s, h);
    for (let k = 0; k < 9; k++) {
      c.fillStyle = hsl(26, 38, 40 + r() * 24, 0.2); c.fillRect(0, j * h + r() * h, s, 2 + r() * 12);
    }
    b.fillStyle = 'rgb(40 40 40 / .75)'; b.fillRect(0, j * h, s, 5);
    c.fillStyle = hsl(20, 40, 24, 0.35); c.fillRect(0, j * h, s, 4);
  }
  blotches(c, s, r, 80, (q) => hsl(q() > 0.4 ? 24 : 38, 38, q() > 0.5 ? 32 : 66, 0.22), 30, 150);
  blotches(b, s, r, 160, (q) => (q() > 0.5 ? 'rgb(30 30 30 / .5)' : 'rgb(240 240 240 / .35)'), 8, 60);
  for (let j = 0; j < rows; j++) for (let i = 0; i < 5; i++) {
    const x = (i + 0.5) * s / 5 + (r() - 0.5) * 14, y = j * h + 6;
    c.fillStyle = hsl(20, 45, 11); c.fillRect(x, y, 17, 20);
    b.fillStyle = '#000'; b.fillRect(x, y, 17, 20);
  }
  speckle(c, s, r, 30000, 0.3, 3.5);
  speckle(b, s, r, 26000, 0.28, 5);
});

export const brickTex = () => pair(512, 31, (c, b, s, r) => {
  c.fillStyle = hsl(22, 22, 52); c.fillRect(0, 0, s, s);
  b.fillStyle = '#333'; b.fillRect(0, 0, s, s);
  const rows = 16, cols = 8, h = s / rows, w = s / cols;
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) {
    const x = i * w + (j % 2) * w / 2;
    c.fillStyle = hsl(16 + r() * 9, 38, 44 + r() * 14); c.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3);
    b.fillStyle = '#c8c8c8'; b.fillRect(x + 2, j * h + 2, w - 4, h - 4);
  }
  speckle(c, s, r, 9000, 0.25);
});

/** Panneau sculpté d'arabesques pour le portail. */
export const carvedTex = () => pair(1024, 47, (c, b, s, r) => {
  c.fillStyle = hsl(28, 44, 50); c.fillRect(0, 0, s, s);
  b.fillStyle = '#444'; b.fillRect(0, 0, s, s);
  const n = 8, q = s / n;
  const curl = (ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, col: string, lw: number) => {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.04) {
      const a = t * Math.PI * 3.2 * dir, d = (1 - t) * q * 0.46;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      ctx.save(); ctx.translate(x, y); ctx.rotate((k / 5) * Math.PI * 2 * dir);
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(q * 0.33, 0, q * 0.12, q * 0.045, 0.5, 0, 7); ctx.fill(); ctx.restore();
    }
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * q, y = (j + 0.5) * q, d = (i + j) % 2 ? 1 : -1;
    curl(c, x + 2, y + 3, d, hsl(20, 45, 27), 10);
    curl(c, x, y, d, hsl(33, 50, 63), 8);
    curl(b, x, y, d, '#eee', 9);
  }
  blotches(c, s, r, 40, () => hsl(24, 40, 32, 0.25), 40, 140);
  speckle(c, s, r, 16000, 0.25);
});

/** Détail de sol en niveaux de gris, multiplié par la couleur du relief. */
export const groundTex = () => pair(1024, 59, (c, b, s, r) => {
  c.fillStyle = '#cfcfcf'; c.fillRect(0, 0, s, s);
  b.fillStyle = '#808080'; b.fillRect(0, 0, s, s);
  blotches(c, s, r, 220, (q) => (q() > 0.5 ? 'rgb(255 250 235 / .3)' : 'rgb(95 85 65 / .28)'), 12, 90);
  for (let i = 0; i < 15000; i++) {
    const x = r() * s, y = r() * s, a = r() * 6.3, l = 4 + r() * 13, v = r();
    c.strokeStyle = v > 0.5 ? 'rgb(255 250 220 / .3)' : 'rgb(70 65 45 / .26)';
    c.lineWidth = 1 + r();
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  for (let i = 0; i < 480; i++) {
    const x = r() * s, y = r() * s, d = 1.5 + r() * 4.5;
    c.fillStyle = 'rgb(80 70 55 / .5)'; c.beginPath(); c.arc(x + 1, y + 1.5, d, 0, 7); c.fill();
    c.fillStyle = `rgb(235 228 212 / ${0.5 + r() * 0.4})`; c.beginPath(); c.arc(x, y, d, 0, 7); c.fill();
    b.fillStyle = '#fff'; b.beginPath(); b.arc(x, y, d, 0, 7); b.fill();
  }
  speckle(b, s, r, 20000, 0.5, 4);
});

export const asphaltTex = () => pair(512, 67, (c, b, s, r) => {
  c.fillStyle = '#5f5d5a'; c.fillRect(0, 0, s, s);
  b.fillStyle = '#808080'; b.fillRect(0, 0, s, s);
  blotches(c, s, r, 50, (q) => (q() > 0.5 ? 'rgb(150 140 125 / .16)' : 'rgb(30 30 32 / .22)'), 20, 110);
  speckle(c, s, r, 26000, 0.32, 1.8);
  speckle(b, s, r, 20000, 0.8, 2.5);
  c.strokeStyle = 'rgb(35 34 34 / .55)'; c.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) {
    let x = r() * s, y = r() * s; c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 14; k++) { x += (r() - 0.5) * 34; y += r() * 18; c.lineTo(x, y); }
    c.stroke();
  }
});

/** Grappe de feuilles sur fond transparent. */
export function leafTex(kind: 'olive' | 'cypres' | 'pin' | 'feuillu' | 'palmier' | 'washingtonia' | 'oranger' | 'buisson', fin = false) {
  if (kind === 'palmier') return frondTex(); if (kind === 'washingtonia') return eventailTex();
  const s = 256, cv = document.createElement('canvas');
  cv.width = cv.height = fin ? s * 2 : s;
  const c = cv.getContext('2d')!, r = rng(kind.length * 97), petit = fin ? 0.62 : 1; if (fin) c.scale(2, 2);
  if (kind === 'buisson') kind = 'feuillu';
  const broad = kind === 'olive' || kind === 'feuillu' || kind === 'oranger', n = Math.round((broad ? 210 : 420) * (fin ? 1.7 : 1));
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * s * 0.43;
    const x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d;
    c.save(); c.translate(x, y); c.scale(petit, petit);
    c.rotate(kind === 'cypres' ? -Math.PI / 2 + (r() - 0.5) * 1.1 : a + (r() - 0.5) * 2);
    const l = 34 + (i / n) * 24 + r() * 10;
    c.fillStyle = kind === 'feuillu' ? hsl(88 + r() * 16, 38, l - 11) : kind === 'oranger' ? (i > n * 0.9 ? hsl(28, 88, 52) : hsl(105 + r() * 14, 38, l - 14)) : kind === 'olive' ? hsl(72 + r() * 22, 20 + r() * 12, l) : kind === 'pin' ? hsl(82 + r() * 18, 32, l - 5) : hsl(100 + r() * 24, 28, l - 11);
    c.beginPath();
    if (kind === 'oranger' && i > n * 0.9) c.arc(0, 0, 11, 0, 7); else if (kind === 'feuillu' || kind === 'oranger') c.ellipse(0, 0, 13 + r() * 6, 8, 0, 0, 7); else if (kind === 'olive') c.ellipse(0, 0, 15 + r() * 6, 4.4, 0, 0, 7); else c.ellipse(0, 0, 15 + r() * 8, 2.5, 0, 0, 7);
    c.fill(); c.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Palme pennée : longues folioles fines, effilées, de longueur et de teinte inégales, sur une nervure claire. */
let palme: THREE.CanvasTexture | undefined;
let eventail: THREE.CanvasTexture | undefined;
/** Feuille de Washingtonia : éventail de segments soudés jusqu'à mi-longueur, pointes fendues et fils blancs qui s'en détachent. Bande pleine en bas pour le pétiole. */
function eventailTex() {
  if (eventail) return eventail;
  const W = 1024, cv = document.createElement('canvas'); cv.width = cv.height = W; const c = cv.getContext('2d')!, r = rng(31), n = 34, X = W / 2, Y = W * 0.68, R = W * 0.47, H = 1.3;
  c.fillStyle = 'rgba(88,112,52,.004)'; c.fillRect(0, 0, W, W);
  const P = (a: number, d: number): [number, number] => [X + Math.sin(a) * d * R, Y - Math.cos(a) * d * R * H];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * 4.1, e = 4.1 / n / 2, l = (0.9 + r() * 0.1) * (1 - Math.abs(a) * 0.09), pl = (r() - 0.5) * 0.05, t = 84 + r() * 16, lu = 24 + r() * 8, g = c.createRadialGradient(X, Y, R * 0.05, X, Y, R * H);
    g.addColorStop(0, hsl(t - 14, 42, lu + 12)); g.addColorStop(0.35, hsl(t, 46, lu)); g.addColorStop(0.75, hsl(t, 44, lu + 5)); g.addColorStop(1, hsl(t - 30, 46, lu + 20));
    c.fillStyle = g; c.beginPath(); c.moveTo(...P(a, 0)); c.lineTo(...P(a - e * 1.04, 0.36)); c.quadraticCurveTo(...P(a - e * 0.56, l * 0.7), ...P(a + pl - e * 0.14, l)); c.lineTo(...P(a + pl, l * 0.93)); c.lineTo(...P(a + pl + e * 0.14, l)); c.quadraticCurveTo(...P(a + e * 0.56, l * 0.7), ...P(a + e * 1.04, 0.36)); c.closePath(); c.fill();
    // Un pli sur deux est à l'ombre ; nervure claire au milieu.
    c.fillStyle = 'rgba(14,26,6,.3)'; c.beginPath(); c.moveTo(...P(a, 0)); c.lineTo(...P(a, l * 0.92)); c.lineTo(...P(a + e, 0.36)); c.closePath(); c.fill(); c.strokeStyle = hsl(70, 40, 48); c.lineWidth = 2.2; c.beginPath(); c.moveTo(...P(a, 0.03)); c.lineTo(...P(a + pl, l * 0.9)); c.stroke();
    if (r() < 0.7) { c.strokeStyle = 'rgba(214,204,168,.9)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(...P(a + e, 0.55)); c.quadraticCurveTo(...P(a + e + (r() - 0.5) * 0.14, 0.7), ...P(a + e + (r() - 0.5) * 0.2, 0.78 + r() * 0.12)); c.stroke(); }
  }
  c.fillStyle = hsl(62, 40, 38); c.fillRect(W * 0.4, W * 0.955, W * 0.2, W * 0.045);
  eventail = new THREE.CanvasTexture(cv); eventail.colorSpace = THREE.SRGBColorSpace; eventail.anisotropy = 8; return eventail;
}
function frondTex() {
  if (palme) return palme;
  const W = 512, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!, r = rng(9), n = 74;
  // Fond de la couleur des feuilles, invisible : évite un liseré noir autour des folioles vues de loin.
  c.fillStyle = 'rgba(92,112,44,.004)'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const k = i / n, y = H * 0.9 - k * H * 0.84 + r() * 6, l = W * 0.47 * Math.min(1, 0.45 + k * 3.2) * Math.pow(1 - k, 0.42) * (0.82 + r() * 0.2) + 8, haut = l * (0.3 + k * 0.75) + r() * 14, e = 5.6 - k * 1.8;
    if (r() < 0.035) continue;
    const g = c.createLinearGradient(W / 2, 0, W / 2 + s * l, 0), t = 82 + r() * 20, lu = 21 + r() * 13; g.addColorStop(0, hsl(t + 6, 50, lu - 3)); g.addColorStop(0.65, hsl(t, 54, lu + 6)); g.addColorStop(1, hsl(t - 22, 60, lu + 16)); c.fillStyle = g;
    const x = W / 2 + s * l, m = W / 2 + s * l * 0.5; // lame : large au tiers, pointue au bout, qui retombe un peu
    c.beginPath(); c.moveTo(W / 2, y - e * 0.7); c.quadraticCurveTo(m, y - haut * 0.62 - e, x, y - haut); c.quadraticCurveTo(m, y - haut * 0.62 + e, W / 2, y + e * 0.7); c.fill();
  }
  const g = c.createLinearGradient(0, H, 0, 0); g.addColorStop(0, hsl(44, 38, 44)); g.addColorStop(0.35, hsl(58, 42, 46)); g.addColorStop(1, hsl(70, 40, 40)); c.fillStyle = g;
  c.beginPath(); c.moveTo(W / 2 - 13, H); c.lineTo(W / 2 - 2, 10); c.lineTo(W / 2 + 2, 10); c.lineTo(W / 2 + 13, H); c.fill();
  palme = new THREE.CanvasTexture(cv); palme.colorSpace = THREE.SRGBColorSpace; palme.anisotropy = 8; return palme;
}

/** Pavés irréguliers des ruelles. */
export const cobbleTex = () => pair(512, 71, (c, b, s, r) => {
  c.fillStyle = hsl(34, 12, 40); c.fillRect(0, 0, s, s); b.fillStyle = '#222'; b.fillRect(0, 0, s, s);
  const n = 16, q = s / n;
  for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
    const x = i * q + (j % 2) * q / 2, l = 52 + r() * 14;
    c.fillStyle = hsl(32 + r() * 8, 13, l); c.beginPath(); c.roundRect(x + 1.5, j * q + 1.5, q - 3, q - 3, 6); c.fill();
    b.fillStyle = '#ccc'; b.beginPath(); b.roundRect(x + 2, j * q + 2, q - 4, q - 4, 8); b.fill();
  }
  speckle(c, s, r, 12000, 0.25);
});

/** Moellons bruts noyés dans un mortier de sable. */
export const rubbleTex = (bleu = false) => pair(1024, 137, (c, b, s, r) => {
  c.fillStyle = bleu ? hsl(38, 14, 66) : hsl(29, 36, 55); c.fillRect(0, 0, s, s); b.fillStyle = '#555'; b.fillRect(0, 0, s, s);
  const rang = 32;
  for (let j = 0; j < rang; j++) for (let x = r() * 20; x < s - 6;) {
    const w = 20 + r() * 42, h = 17 + r() * 13, y = (j + 0.5) * (s / rang) + (r() - 0.5) * 20, cote = 7, pts: [number, number][] = [];
    for (let k = 0; k < cote; k++) { const a = (k / cote) * 6.283, q = 0.8 + r() * 0.24; pts.push([Math.cos(a) * w * 0.52 * q, Math.sin(a) * h * 0.6 * q]); }
    const teinte = bleu ? hsl(205 + r() * 14, 9 + r() * 10, 52 + r() * 16) : hsl(22 + r() * 11, 32 + r() * 16, 45 + r() * 15), g = 140 + r() * 100;
    for (const ox of [0, s, -s]) for (const oy of [0, s, -s]) {
      if (x + w / 2 + ox < -40 || x + ox > s + 40 || y + oy < -30 || y + oy > s + 30) continue;
      for (const [q, t] of [[c, teinte], [b, `rgb(${g} ${g} ${g})`]] as const) { q.fillStyle = t; q.beginPath(); pts.forEach(([px, py]) => q.lineTo(x + w / 2 + ox + px, y + oy + py)); q.fill(); }
    }
    x += w + 2;
  }
  blotches(c, s, r, 50, (q) => hsl(q() > 0.5 ? 22 : 36, 38, q() > 0.5 ? 32 : 70, 0.2), 50, 190);
  speckle(c, s, r, 26000, 0.3); speckle(b, s, r, 18000, 0.5, 4);
});

/** Enduit à la chaux, légèrement taché. */
export const plasterTex = () => pair(512, 73, (c, b, s, r) => {
  c.fillStyle = '#efe9de'; c.fillRect(0, 0, s, s); b.fillStyle = '#808080'; b.fillRect(0, 0, s, s);
  blotches(c, s, r, 60, (q) => (q() > 0.5 ? 'rgb(255 252 244 / .4)' : 'rgb(190 170 140 / .07)'), 60, 200, true);
  blotches(b, s, r, 160, (q) => (q() > 0.5 ? 'rgb(255 255 255 / .25)' : 'rgb(0 0 0 / .22)'), 6, 50, true);
  speckle(c, s, r, 5000, 0.1);
});

/** Tuiles canal : rangs verticaux arrondis. */
export const tileTex = (green = false) => pair(512, 79, (c, b, s, r) => {
  const n = 12, m = 9, w = s / n, h = s / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const l = (green ? 27 : 47) + r() * 13, H = green ? 145 + r() * 12 : 17 + r() * 10, S = green ? 38 : 36;
    const g = c.createLinearGradient(i * w, 0, (i + 1) * w, 0), k = b.createLinearGradient(i * w, 0, (i + 1) * w, 0);
    g.addColorStop(0, hsl(H, S, l * 0.42)); g.addColorStop(0.5, hsl(H, S, l * 1.1)); g.addColorStop(1, hsl(H, S, l * 0.42));
    k.addColorStop(0, '#000'); k.addColorStop(0.5, '#fff'); k.addColorStop(1, '#000');
    c.fillStyle = g; c.fillRect(i * w, j * h, w, h); b.fillStyle = k; b.fillRect(i * w, j * h, w, h);
    c.fillStyle = 'rgb(20 10 5 / .4)'; c.fillRect(i * w, j * h, w, 4);
  }
  speckle(c, s, r, 7000, 0.3);
});

/** Zellige : étoiles à huit branches vertes, bleues, miel et blanches. */
export const zelligeTex = () => pair(1024, 83, (c, b, s) => {
  c.fillStyle = '#efe8d6'; c.fillRect(0, 0, s, s); b.fillStyle = '#b0b0b0'; b.fillRect(0, 0, s, s);
  const n = 8, q = s / n, cols = ['#1f6f63', '#24427c', '#b9803a', '#2f8a7a'];
  const star = (k: CanvasRenderingContext2D, x: number, y: number, R: number, f: string) => {
    k.fillStyle = f; k.beginPath();
    for (let a = 0; a < 16; a++) { const d = a % 2 ? R * 0.72 : R, t = (a * Math.PI) / 8; k.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d); }
    k.closePath(); k.fill();
  };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = i * q, y = j * q, m = (i % n) + (j % n);
    star(c, x, y, q * 0.44, cols[m % 4]); star(c, x, y, q * 0.24, '#efe8d6'); star(c, x, y, q * 0.13, cols[(m + 2) % 4]);
    star(b, x, y, q * 0.44, '#fff');
    c.save(); c.translate(x + q / 2, y + q / 2); c.rotate(Math.PI / 4); c.fillStyle = cols[(m + 1) % 4]; c.fillRect(-q * 0.14, -q * 0.14, q * 0.28, q * 0.28); c.restore();
  }
});

/** Zellige à rosaces de douze branches : étoiles ocre, pétales noirs, tesselles bleues et vertes dans un entrelacs blanc.
 *  Réseau hexagonal ; le carreau contient deux rosaces et mesure √3 × 1 fois leur écart. */
export const rosaceTex = () => {
  const A = 328, L = A * Math.sqrt(3), OCRE = [207, 148, 28], NOIR = [30, 27, 30], BLEU = [96, 124, 208], VERT = [70, 146, 128];
  const t = pair(1024, 131, (c, b, s, r) => {
    c.fillStyle = '#ebe4da'; c.fillRect(0, 0, s, s); b.fillStyle = '#fff'; b.fillRect(0, 0, s, s);
    speckle(c, s, r, 9000, 0.12);
    for (const k of [c, b]) { k.scale(s / L, s / A); k.lineJoin = 'round'; }
    // Points donnés le long de l'axe (r) et en travers (t), depuis le centre de la rosace, à l'angle `a` en degrés.
    const piece = (ox: number, oy: number, a: number, col: number[], pts: number[][]) => {
      const q = (a * Math.PI) / 180, sn = Math.sin(q), cs = Math.cos(q), xy = pts.map(([u, v]) => [ox + u * sn + v * cs, oy + u * cs - v * sn]);
      // Nuance propre à chaque tesselle, identique d'un bord à l'autre du carreau.
      const mx = xy.reduce((n, p) => n + p[0], 0) / xy.length, my = xy.reduce((n, p) => n + p[1], 0) / xy.length, w = (v: number, m: number) => Math.round(((v % m) + m) % m) % Math.round(m);
      const h = Math.sin(w(mx, L) * 12.9898 + w(my, A) * 78.233) * 43758.5453, f = 0.9 + (h - Math.floor(h)) * 0.22;
      for (const k of [c, b]) {
        k.beginPath(); for (const [x, y] of xy) k.lineTo(x, y); k.closePath();
        k.fillStyle = k === c ? `rgb(${col.map((v) => Math.round(v * f)).join(' ')})` : '#c4c4c4'; k.fill();
        k.strokeStyle = k === c ? 'rgb(92 78 66 / .7)' : '#555'; k.lineWidth = 1.3; k.stroke();
      }
    };
    const sym = (demi: number[][]) => [...demi, ...demi.filter(([, v]) => v).reverse().map(([u, v]) => [u, -v])];
    const etoile = (d: number, n: number, R: number, ri: number) => Array.from({ length: n * 2 }, (_, i) => { const q = (i * Math.PI) / n, m = i % 2 ? ri : R; return [d + Math.cos(q) * m, Math.sin(q) * m]; });
    const petale = sym([[45, 0], [62, 11.5], [86, 11.5], [91, 0]]), vert = sym([[100, 0], [106, 12], [117, 12.5], [130, 0]]), bleu = sym([[115, 0], [121, 12], [135, 14.5], [143, 0]]);
    const branche = sym([[82, 0], [92, 3.6], [95, 12.5], [99.5, 6], [108, 7.5], [103, 0]]), grain = sym([[30.5, 3.6], [40, 0]]), demi = sym([[162, 0], [149, 24.5], [145.5, 12.5], [134.5, 12], [144, 0]]);
    const milieu = A / 2, coin = A / Math.sqrt(3), hexagone = Array.from({ length: 6 }, (_, i) => [coin + Math.cos((i * Math.PI) / 3) * 13, Math.sin((i * Math.PI) / 3) * 13]);
    const chevron = [[0, 32.5], [12, 43], [12, 75.5], [0, 69.5], [-12, 75.5], [-12, 43]];
    for (let i = -1; i <= 3; i++) for (let j = -1; j <= 2; j++) {
      const x = (i * L) / 2, y = j * A + (i & 1 ? A / 2 : 0);
      piece(x, y, 0, OCRE, etoile(0, 12, 22, 16));
      for (let a = 0; a < 360; a += 30) { piece(x, y, a, NOIR, petale); piece(x, y, a, VERT, vert); piece(x, y, a + 15, NOIR, grain); piece(x, y, a + 15, NOIR, branche); piece(x, y, a + 15, BLEU, bleu); }
      for (let a = 0; a < 360; a += 60) {
        piece(x, y, a + 30, OCRE, demi); piece(x, y, a + 30, NOIR, hexagone);
        piece(x, y, a, NOIR, etoile(milieu, 8, 17, 12.8));
        for (const k of [1, -1]) piece(x, y, a, NOIR, chevron.map(([u, v]) => [milieu + u, v * k]));
        for (let g = 0; g < 8; g++) { const q = ((g + 0.5) * Math.PI) / 4, cs = Math.cos(q), sn = Math.sin(q); piece(x, y, a, NOIR, [[30, 0], [23.5, 3.4], [23.5, -3.4]].map(([u, v]) => [milieu + u * cs - v * sn, u * sn + v * cs])); }
      }
    }
  });
  for (const m of [t.map, t.bumpMap]) m.repeat.set(1, Math.sqrt(3));
  return t;
};

/** Stuc blanc ciselé. */
export const stuccoTex = () => pair(512, 89, (c, b, s, r) => {
  c.fillStyle = '#cbbb9e'; c.fillRect(0, 0, s, s); b.fillStyle = '#222'; b.fillRect(0, 0, s, s);
  const n = 8, q = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const [k, f] of [[c, '#f2eadb'], [b, '#fff']] as const) {
    k.strokeStyle = f; k.lineWidth = 6; const x = i * q, y = j * q;
    k.beginPath(); k.moveTo(x + q / 2, y); k.lineTo(x + q, y + q / 2); k.lineTo(x + q / 2, y + q); k.lineTo(x, y + q / 2); k.closePath(); k.stroke();
    k.beginPath(); k.arc(x + q / 2, y + q / 2, q * 0.2, 0, 7); k.stroke();
    k.beginPath(); k.arc(x, y, q * 0.24, 0, 7); k.stroke();
  }
  speckle(c, s, r, 5000, 0.2);
});

/** Stuc du Mechouar : khatams entrelacés, rosettes et palmettes en relief clair sur fond ocre. Aucune inscription. */
export const gypseTex = () => pair(1024, 97, (c, b, s, r) => {
  c.fillStyle = '#c9b797'; c.fillRect(0, 0, s, s); b.fillStyle = '#1c1c1c'; b.fillRect(0, 0, s, s);
  speckle(c, s, r, 7000, 0.16);
  const n = 4, q = s / n;
  // Chaque trait est tiré trois fois : ombre portée, corps du relief, arête éclairée.
  const trait = (chemin: (k: CanvasRenderingContext2D) => void, l: number) => {
    for (const [k, dx, dy, f, w] of [[c, 3, 4, '#8f7a5a', l + 2], [c, 0, 0, '#e6d9bf', l], [c, -1, -1.5, '#f5ecd8', l * 0.45], [b, 0, 0, '#a8a8a8', l], [b, 0, 0, '#fff', l * 0.55]] as [CanvasRenderingContext2D, number, number, string, number][]) {
      k.save(); k.translate(dx, dy); k.strokeStyle = f; k.lineWidth = w; k.lineJoin = 'round'; k.lineCap = 'round'; k.beginPath(); chemin(k); k.stroke(); k.restore();
    }
  };
  const poly = (k: CanvasRenderingContext2D, x: number, y: number, R: number, m: number, a0: number) => { for (let i = 0; i <= m; i++) { const a = a0 + (i / m) * Math.PI * 2; k[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * R, y + Math.sin(a) * R); } };
  for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
    const x = (i + 0.5) * q, y = (j + 0.5) * q;
    trait((k) => { poly(k, x, y, q * 0.49, 4, 0); poly(k, x, y, q * 0.49, 4, Math.PI / 4); }, 9);
    trait((k) => { for (let a = 0; a < 8; a++) { const t = (a * Math.PI) / 4, u = t + 0.28, w = t - 0.28; k.moveTo(x, y); k.quadraticCurveTo(x + Math.cos(u) * q * 0.17, y + Math.sin(u) * q * 0.17, x + Math.cos(t) * q * 0.25, y + Math.sin(t) * q * 0.25); k.quadraticCurveTo(x + Math.cos(w) * q * 0.17, y + Math.sin(w) * q * 0.17, x, y); } }, 5);
    trait((k) => { k.moveTo(x + q * 0.055, y); k.arc(x, y, q * 0.055, 0, 7); }, 5);
    // Semis de petites feuilles dans les creux, pour un relief serré.
    trait((k) => { for (let a = 0; a < 16; a++) { const t = ((a + 0.5) * Math.PI) / 8, d = a % 2 ? 0.335 : 0.3, u = x + Math.cos(t) * q * d, v = y + Math.sin(t) * q * d; k.moveTo(u + q * 0.022, v); k.arc(u, v, q * 0.022, 0, 7); } }, 4);
    // Palmettes entre les étoiles.
    const X = i * q, Y = j * q;
    trait((k) => { for (let a = 0; a < 4; a++) { const t = Math.PI / 4 + (a * Math.PI) / 2, ux = Math.cos(t), uy = Math.sin(t); k.moveTo(X, Y); k.bezierCurveTo(X + (ux - uy) * q * 0.15, Y + (uy + ux) * q * 0.15, X + (ux * 1.5 - uy * 0.5) * q * 0.16, Y + (uy * 1.5 + ux * 0.5) * q * 0.16, X + ux * q * 0.13, Y + uy * q * 0.13); k.moveTo(X, Y); k.bezierCurveTo(X + (ux + uy) * q * 0.15, Y + (uy - ux) * q * 0.15, X + (ux * 1.5 + uy * 0.5) * q * 0.16, Y + (uy * 1.5 - ux * 0.5) * q * 0.16, X + ux * q * 0.13, Y + uy * q * 0.13); } }, 5);
    for (const [mx, my, v] of [[x, Y, 0], [X, y, 1]]) trait((k) => { for (const e of [-1, 1]) { k.moveTo(mx + (v ? 0 : e * q * 0.02), my + (v ? e * q * 0.02 : 0)); k.ellipse(mx + (v ? 0 : e * q * 0.075), my + (v ? e * q * 0.075 : 0), v ? q * 0.03 : q * 0.055, v ? q * 0.055 : q * 0.03, 0, 0, 7); } }, 4);
  }
  speckle(c, s, r, 2500, 0.1);
});

/** Petits carreaux en diagonale, noirs et ocre sur blanc, du bassin d'El Mechouar. */
export const quadrilleTex = () => pair(256, 101, (c, b, s) => {
  c.fillStyle = '#ece6d8'; c.fillRect(0, 0, s, s); b.fillStyle = '#777'; b.fillRect(0, 0, s, s);
  const n = 8, q = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) { const f = 1 - ((i * 7 + j * 13) % 5) * 0.03; c.fillStyle = (((i - j + 16) / 2) | 0) % 2 ? `rgb(${196 * f} ${134 * f} ${66 * f})` : `rgb(${40 * f} ${38 * f} ${42 * f})`; c.fillRect(i * q + 2.5, j * q + 2.5, q - 5, q - 5); b.fillStyle = '#fff'; b.fillRect(i * q + 2, j * q + 2, q - 4, q - 4); }
});

/** Frise à redents noirs qui couronne les lambris de zellige, entre deux filets verts. */
export const friseTex = () => pair(256, 103, (c, b, s) => {
  c.fillStyle = '#ece6d8'; c.fillRect(0, 0, s, s); b.fillStyle = '#999'; b.fillRect(0, 0, s, s);
  const p = s / 2, h = s * 0.2;
  c.fillStyle = '#1d1c20';
  for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) { const w = p * (0.94 - k * 0.25); c.fillRect((i + 0.5) * p - w / 2, s * 0.86 - (k + 1) * h * 0.86, w, h * 0.86 + 1); }
  c.fillStyle = '#1f5a48'; c.fillRect(0, 0, s, s * 0.09); c.fillRect(0, s * 0.86, s, s * 0.14);
});

/** Étoile à n branches. */
const astre = (k: CanvasRenderingContext2D, x: number, y: number, R: number, m: number, n: number, f: string, a0 = 0) => { k.fillStyle = f; k.beginPath(); for (let a = 0; a < n * 2; a++) { const d = a % 2 ? R * m : R, t = a0 + (a * Math.PI) / n; k.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d); } k.closePath(); k.fill(); };

/** Faïence découpée du porche de Sidi Boumediene : rinceaux clairs sur bleu nuit, fleurons ocre et verts. */
export const arabesqueTex = () => pair(1024, 109, (c, b, s) => {
  c.fillStyle = '#30415f'; c.fillRect(0, 0, s, s); b.fillStyle = '#777'; b.fillRect(0, 0, s, s);
  const n = 4, q = s / n;
  for (const [k, f, w] of [[c, '#eee7d8', 11], [b, '#fff', 11]] as [CanvasRenderingContext2D, string, number][]) for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
    const x = (i + 0.5) * q, y = (j + 0.5) * q; k.strokeStyle = f; k.lineWidth = w; k.lineCap = 'round';
    for (let a = 0; a < 4; a++) for (const e of [-1, 1]) {
      k.save(); k.translate(x, y); k.rotate((a * Math.PI) / 2); k.scale(e, 1);
      k.beginPath(); k.moveTo(0, q * 0.1); k.bezierCurveTo(q * 0.02, q * 0.32, q * 0.3, q * 0.36, q * 0.32, q * 0.2); k.bezierCurveTo(q * 0.32, q * 0.1, q * 0.18, q * 0.12, q * 0.2, q * 0.21); k.stroke();
      k.fillStyle = f; for (const [u, v, r] of [[0.12, 0.42, 0.6], [0.4, 0.3, 2.2], [0.09, 0.2, 2.6]]) { k.beginPath(); k.ellipse(u * q, v * q, q * 0.065, q * 0.026, r, 0, 7); k.fill(); }
      k.restore();
    }
  }
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { astre(c, i * q, j * q, q * 0.1, 0.6, 8, '#b98238'); astre(c, i * q, j * q, q * 0.045, 0.6, 8, '#eee7d8'); if (i < n && j < n) { astre(c, (i + 0.5) * q, (j + 0.5) * q, q * 0.1, 0.65, 8, '#3c8a78'); astre(c, (i + 0.5) * q, (j + 0.5) * q, q * 0.045, 0.6, 8, '#eee7d8'); } }
});

/** Bandeau du porche : étoiles brunes et noires semées sur fond ivoire, reliées par un fin réseau. */
export const semisTex = () => pair(512, 113, (c, b, s) => {
  c.fillStyle = '#e4d9c2'; c.fillRect(0, 0, s, s); b.fillStyle = '#fff'; b.fillRect(0, 0, s, s);
  const n = 4, q = s / n;
  c.strokeStyle = '#b89a6c'; c.lineWidth = 3;
  for (let i = -n; i <= n * 2; i++) for (const d of [-1, 1]) { c.beginPath(); c.moveTo((i + 0.5) * q, 0); c.lineTo((i + 0.5) * q + d * s, s); c.stroke(); }
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { astre(c, i * q, j * q, q * 0.26, 0.7, 8, '#2b2a31'); astre(c, i * q, j * q, q * 0.09, 0.7, 8, '#e4d9c2'); astre(b, i * q, j * q, q * 0.26, 0.7, 8, '#888'); astre(c, (i + 0.5) * q, (j + 0.5) * q, q * 0.17, 0.62, 8, '#9a5f34'); for (const [u, v] of [[0.5, 0], [0, 0.5]]) astre(c, (i + u) * q, (j + v) * q, q * 0.07, 0.6, 4, '#456f8f'); }
});

/** Frise du minaret : grande rosace à seize branches par carreau, en faïences vertes, bleues, brunes et ivoire. */
export const mosaiqueTex = () => pair(512, 127, (c, b, s) => {
  c.fillStyle = '#ddd2b8'; c.fillRect(0, 0, s, s); b.fillStyle = '#ccc'; b.fillRect(0, 0, s, s);
  const m = s / 2;
  for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) { astre(c, x, y, s * 0.24, 0.72, 8, '#2f7a66'); astre(c, x, y, s * 0.15, 0.7, 8, '#ddd2b8'); astre(c, x, y, s * 0.09, 0.6, 8, '#8f5a33'); }
  astre(c, m, m, s * 0.47, 0.86, 16, '#8f5a33'); astre(c, m, m, s * 0.42, 0.84, 16, '#ddd2b8');
  for (let a = 0; a < 16; a++) { const t = (a * Math.PI) / 8; for (const [r0, l, w, f] of [[0.31, 0.075, 0.035, a % 2 ? '#2f7a66' : '#33507e'], [0.2, 0.05, 0.024, '#2b2a31']] as [number, number, number, string][]) { c.save(); c.translate(m + Math.cos(t) * r0 * s, m + Math.sin(t) * r0 * s); c.rotate(t); c.fillStyle = f; c.beginPath(); c.moveTo(-l * s, 0); c.lineTo(0, -w * s); c.lineTo(l * s, 0); c.lineTo(0, w * s); c.fill(); c.restore(); } }
  astre(c, m, m, s * 0.13, 0.6, 16, '#b98238'); astre(c, m, m, s * 0.06, 0.6, 8, '#ddd2b8'); astre(b, m, m, s * 0.42, 0.84, 16, '#fff');
});

/** Sol de la médersa : petits carreaux en pointe, noirs, blancs, ocre et verts. */
export const losangeTex = () => pair(512, 131, (c, b, s) => {
  c.fillStyle = '#ddd8cc'; c.fillRect(0, 0, s, s); b.fillStyle = '#999'; b.fillRect(0, 0, s, s);
  const n = 8, q = s / n, cols = ['#24252c', '#c08a3f', '#24252c', '#2f6f5c'];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) for (const [k, f] of [[c, cols[(i + j) % 4]], [b, '#fff']] as [CanvasRenderingContext2D, string][]) { k.fillStyle = f; k.beginPath(); for (const [u, v] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) k.lineTo((i + u * 0.47) * q, (j + v * 0.47) * q); k.fill(); }
});

/** Plafond de Sidi Boumediene : entrelacs épais autour d'étoiles et d'alvéoles creusées. */
export const alveoleTex = () => pair(1024, 139, (c, b, s, r) => {
  c.fillStyle = '#d3cabb'; c.fillRect(0, 0, s, s); b.fillStyle = '#fff'; b.fillRect(0, 0, s, s); speckle(c, s, r, 5000, 0.12);
  const n = 2, q = s / n;
  // Un creux : arête éclairée, ombre franche, puis fond plus clair décalé vers la lumière.
  const creux = (x: number, y: number, p: [number, number][], t: number) => { for (const [k, dx, dy, z, f] of [[c, -3, -3, 1.05, '#efe7d9'], [c, 0, 0, 1, '#786b5a'], [c, 5, 6, 0.74, '#a3957f'], [b, 0, 0, 1, '#555'], [b, 0, 0, 0.8, '#000']] as [CanvasRenderingContext2D, number, number, number, string][]) { k.save(); k.translate(x + dx, y + dy); k.rotate(t); k.scale(z, z); k.fillStyle = f; k.beginPath(); for (const [u, v] of p) k.lineTo(u * q, v * q); k.closePath(); k.fill(); k.restore(); } };
  const etoile = (R: number, m: number, k: number) => Array.from({ length: k * 2 }, (_, i): [number, number] => { const d = i % 2 ? R * m : R, a = (i * Math.PI) / k; return [Math.cos(a) * d, Math.sin(a) * d]; });
  const petale: [number, number][] = [[-0.085, 0], [-0.02, -0.068], [0.055, -0.072], [0.088, 0], [0.055, 0.072], [-0.02, 0.068]], losange: [number, number][] = [[-0.075, 0], [0, -0.05], [0.075, 0], [0, 0.05]];
  for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
    const x = (i + 0.5) * q, y = (j + 0.5) * q;
    creux(x, y, etoile(0.135, 0.66, 8), 0); creux(x + q / 2, y + q / 2, etoile(0.15, 0.62, 8), Math.PI / 8);
    for (let a = 0; a < 8; a++) { const t = ((a + 0.5) * Math.PI) / 4; creux(x + Math.cos(t) * q * 0.225, y + Math.sin(t) * q * 0.225, petale, t); }
    for (let a = 0; a < 8; a++) { const t = (a * Math.PI) / 4, d = a % 2 ? 0.335 : 0.33; creux(x + Math.cos(t) * q * d, y + Math.sin(t) * q * d, losange, t + Math.PI / 2); }
    for (const [u, v, t] of [[0.5, 0, 0], [0, 0.5, Math.PI / 2]]) { creux(x + u * q, y + v * q, etoile(0.105, 0.62, 6), t); for (const e of [-1, 1]) creux(x + u * q + (v ? e * 0.2 * q : 0), y + v * q + (u ? e * 0.2 * q : 0), petale, t); }
  }
});

/** Moquette de la salle : vert profond semé de points, un liseré clair par rang de prière. */
export const moquetteTex = () => pair(512, 149, (c, b, s, r) => {
  c.fillStyle = '#0f5148'; c.fillRect(0, 0, s, s); b.fillStyle = '#808080'; b.fillRect(0, 0, s, s); speckle(c, s, r, 9000, 0.16);
  c.fillStyle = 'rgb(206 222 206 / 0.55)'; for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) c.fillRect(((i + (j % 2) * 0.5) * s) / 14, ((j + 0.5) * s) / 14, 3, 3);
  const y = s * 0.47, h = 30; c.fillStyle = '#d9d1b0'; c.fillRect(0, y, s, h); c.strokeStyle = '#6f6a44'; c.lineWidth = 3; c.strokeRect(-9, y + 4, s + 18, h - 8);
  for (let i = 0; i < 16; i++) { const x = (i * s) / 16; c.beginPath(); c.moveTo(x + 3, y + 21); c.lineTo(x + 3, y + 10); c.lineTo(x + 23, y + 10); c.lineTo(x + 23, y + 20); c.lineTo(x + 12, y + 20); c.lineTo(x + 12, y + 15); c.stroke(); }
});

/** Dalles de marbre gris veiné, posées en damier irrégulier. */
export const dalleMarbreTex = () => pair(1024, 107, (c, b, s, r) => {
  c.fillStyle = '#8f8f8d'; c.fillRect(0, 0, s, s); b.fillStyle = '#555'; b.fillRect(0, 0, s, s);
  const n = 8, q = s / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const l = 66 + r() * 17, x = i * q, y = j * q;
    c.save(); c.beginPath(); c.rect(x + 1.5, y + 1.5, q - 3, q - 3); c.clip();
    c.fillStyle = hsl(210, 4, l); c.fillRect(x, y, q, q);
    for (let v = 0; v < 5; v++) { c.strokeStyle = hsl(210, 5, l - 6 - r() * 12, 0.45); c.lineWidth = 1 + r() * 3; c.beginPath(); let vx = x + r() * q, vy = y - 5; c.moveTo(vx, vy); while (vy < y + q + 5) { vx += (r() - 0.35) * 26; vy += 12 + r() * 14; c.lineTo(vx, vy); } c.stroke(); }
    c.restore(); b.fillStyle = '#eee'; b.fillRect(x + 2, y + 2, q - 4, q - 4);
  }
});

/** Bois sombre clouté des portes. */
export const woodTex = () => pair(512, 97, (c, b, s, r) => {
  c.fillStyle = hsl(9, 42, 24); c.fillRect(0, 0, s, s); b.fillStyle = '#777'; b.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) { c.fillStyle = hsl(8 + r() * 12, 40, 14 + r() * 20, 0.35); c.fillRect(r() * s, 0, 1 + r() * 4, s); }
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgb(15 5 0 / .7)'; c.fillRect((i * s) / 6, 0, 4, s); b.fillStyle = '#000'; b.fillRect((i * s) / 6, 0, 5, s); }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) { const x = (i + 0.5) * s / 12, y = (j + 0.5) * s / 8; c.fillStyle = hsl(30, 22, 38); c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); b.fillStyle = '#fff'; b.beginPath(); b.arc(x, y, 6, 0, 7); b.fill(); }
});

/** Bronze ajouré d'étoiles à seize branches, patiné de vert. Une étoile au centre, une autre aux coins. */
export const bronzeTex = () => pair(1024, 131, (c, b, s, r) => {
  c.fillStyle = '#5b5f4f'; c.fillRect(0, 0, s, s); b.fillStyle = '#3c3c3c'; b.fillRect(0, 0, s, s);
  blotches(c, s, r, 30, () => 'rgb(112 150 134 / .5)', 50, 190); blotches(c, s, r, 14, () => 'rgb(120 84 48 / .4)', 40, 140);
  speckle(c, s, r, 16000, 0.3, 3); speckle(b, s, r, 16000, 0.4, 3);
  const trace = (l: number, dessin: (x: CanvasRenderingContext2D) => void) => { for (const [x, t, w] of [[c, '#24271f', l + 4], [c, '#8f9a82', l], [c, '#c3c8a6', l * 0.3], [b, '#000', l + 6], [b, '#fff', l]] as const) { x.strokeStyle = t; x.lineWidth = w; x.beginPath(); dessin(x); x.stroke(); } };
  const n = 16, R = s * 0.354;
  for (const [cx, cy] of [[0, 0], [s, 0], [0, s], [s, s], [s / 2, s / 2]]) {
    const P = (k: number, q: number): [number, number] => { const a = (k / n) * Math.PI * 2; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; };
    // Pétales allongés autour d'un cœur étoilé, puis entrelacs jusqu'à la rosace voisine.
    trace(9, (x) => { for (let k = 0; k < n; k++) { x.moveTo(...P(k, R * 0.28)); x.lineTo(...P(k + 0.42, R * 0.44)); x.lineTo(...P(k + 0.42, R * 0.74)); x.lineTo(...P(k, R * 0.93)); x.lineTo(...P(k - 0.42, R * 0.74)); x.lineTo(...P(k - 0.42, R * 0.44)); x.closePath(); } });
    trace(7, (x) => { for (let k = 0; k < n; k++) { x.moveTo(...P(k, R * 0.26)); x.lineTo(...P(k + 0.5, R * 0.13)); x.lineTo(...P(k + 1, R * 0.26)); } });
    trace(8, (x) => { for (let k = 0; k < n; k++) { x.moveTo(...P(k, R * 0.93)); x.lineTo(...P(k + 0.5, R * 0.8)); x.lineTo(...P(k + 1, R * 0.93)); x.lineTo(...P(k + 0.5, R * 1.08)); x.closePath(); } });
  }
  // Petites étoiles dans les vides, au milieu des côtés.
  for (const [cx, cy] of [[s / 2, 0], [s / 2, s], [0, s / 2], [s, s / 2]]) for (const q of [60, 118]) trace(7, (x) => { for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI * 2, l = k % 2 ? q * 0.62 : q; x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * l, cy + Math.sin(a) * l); } });
});

/** Grand tapis rouge à bordure claire et médaillon, d'après ceux de la Grande Mosquée. */
export const carpetTex = () => pair(512, 101, (c, b, s, r) => {
  // L'image couvre un tapis de 4 m sur 6,75 m : e compense l'étirement en longueur.
  const e = 4 / 6.75;
  c.fillStyle = '#a89a83'; c.fillRect(0, 0, s, s); b.fillStyle = '#808080'; b.fillRect(0, 0, s, s);
  const cadre = (d: number, t: string) => { c.fillStyle = t; c.fillRect(d, d * e, s - 2 * d, s - 2 * d * e); };
  const teintes = ['#8f2030', '#31485e', '#b98a4a', '#5d6a55'];
  const los = (x: number, y: number, a: number, t: string) => { c.fillStyle = t; c.beginPath(); c.moveTo(x, y - a * e); c.lineTo(x + a, y); c.lineTo(x, y + a * e); c.lineTo(x - a, y); c.fill(); };
  cadre(8, '#6e1523'); cadre(14, '#c4b69b');
  for (let k = 0; k < 4; k++) for (let i = 0; i < (k < 2 ? 15 : 25); i++) {
    const n = k < 2 ? 15 : 25, q = ((i + 0.5) / n) * (s - 80) + 40, [x, y] = k === 0 ? [q, 38 * e] : k === 1 ? [q, s - 38 * e] : k === 2 ? [38, q] : [s - 38, q];
    los(x, y, 15, teintes[i % 4]); los(x, y, 8, '#d8cbb0'); los(x, y, 4, teintes[(i + 1) % 4]);
  }
  cadre(62, '#31485e'); cadre(67, '#c4b69b'); cadre(76, '#8f2030'); cadre(80, '#9c1027');
  // Médaillon gris perle à contour dentelé.
  for (const [a, t] of [[92, '#c0b196'], [82, '#8b8f86'], [58, '#a89a83'], [34, '#9c1027'], [18, '#c0b196']] as const) {
    c.fillStyle = t; c.beginPath();
    for (let i = 0; i < 48; i++) { const w = (i / 48) * Math.PI * 2, q = a * (1 + 0.13 * Math.cos(w * 12)) * (0.82 + 0.18 * Math.cos(w * 4)); c.lineTo(s / 2 + Math.cos(w) * q * 0.72, s / 2 + Math.sin(w) * q * e * 1.25); }
    c.fill();
  }
  speckle(c, s, r, 24000, 0.22, 2); speckle(b, s, r, 24000, 0.7, 2);
});

/** Damier de dalles claires et rosées. */
export const pavingTex = (check: boolean) => pair(512, 103, (c, b, s, r) => {
  const n = 8, q = s / n; b.fillStyle = '#999'; b.fillRect(0, 0, s, s);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    c.fillStyle = check && (i + j) % 2 ? hsl(12, 24, 58 + r() * 6) : hsl(40, 16, 78 + r() * 7); c.fillRect(i * q, j * q, q, q);
    c.strokeStyle = 'rgb(90 75 60 / .5)'; c.lineWidth = 2; c.strokeRect(i * q, j * q, q, q);
    b.strokeStyle = '#000'; b.lineWidth = 3; b.strokeRect(i * q, j * q, q, q);
  }
   speckle(c, s, r, 6000, 0.16);
});

/** Calcaire : strates, coulures et fissures. */
export const rockTex = () => pair(1024, 107, (c, b, s, r) => {
  c.fillStyle = '#b49a80'; c.fillRect(0, 0, s, s); b.fillStyle = '#777'; b.fillRect(0, 0, s, s);
  blotches(c, s, r, 160, (q) => (q() > 0.55 ? 'rgb(226 208 182 / .35)' : q() > 0.5 ? 'rgb(150 82 50 / .3)' : 'rgb(80 68 58 / .3)'), 20, 170, true);
  blotches(b, s, r, 420, (q) => (q() > 0.5 ? 'rgb(255 255 255 / .4)' : 'rgb(0 0 0 / .4)'), 8, 70, true);
  for (let i = 0; i < 90; i++) { const x = r() * s, y = r() * s, l = 40 + r() * 200; c.fillStyle = 'rgb(60 46 36 / .16)'; c.fillRect(x, y, 2 + r() * 7, l); }
  speckle(c, s, r, 26000, 0.32, 4); speckle(b, s, r, 26000, 0.5, 5);
});

/** Filets d'eau verticaux, sur fond transparent. */
export function fallTex() {
  const cv = toile(512);
  const c = cv.getContext('2d')!, r = rng(113);
  c.fillStyle = 'rgb(205 226 230 / .3)'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) { const x = r() * 512, y = r() * 512, l = 60 + r() * 260, a = r() * 0.5; for (const o of [0, -512]) { const g = c.createLinearGradient(0, y + o, 0, y + o + l); g.addColorStop(0, 'transparent'); g.addColorStop(0.5, `rgb(255 255 255 / ${a})`); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(x, y + o, 2 + r() * 7, l); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Bouillon d'écume : tache blanche aux bords effilochés. */
export function foamTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d')!, r = rng(127);
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 78, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, q = 12 + r() * 32, g = c.createRadialGradient(x, y, 0, x, y, q);
    g.addColorStop(0, `rgb(250 253 252 / ${0.32 * (1 - d / 110)})`); g.addColorStop(1, 'rgb(250 253 252 / 0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Relief de vaguelettes pour les bassins. */
export const rippleTex = () => pair(512, 109, (_c, b, s, r) => {
  b.fillStyle = '#808080'; b.fillRect(0, 0, s, s);
  blotches(b, s, r, 260, (q) => (q() > 0.5 ? 'rgb(255 255 255 / .3)' : 'rgb(0 0 0 / .3)'), 14, 60, true);
}).bumpMap;

/** Travées de façade : 4 x 4 cases (fenêtres, murs, rez-de-chaussée, corniches) et leurs lumières. */
export function facadeTex() {
  const S = 1024, q = 256, mk = () => toile(S);
  const a = mk(), l = mk(), c = a.getContext('2d')!, e = l.getContext('2d')!, r = rng(131);
  c.fillStyle = '#f3eee4'; c.fillRect(0, 0, S, S); e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  blotches(c, S, r, 120, (k) => (k() > 0.5 ? 'rgb(255 255 250 / .3)' : 'rgb(160 138 108 / .07)'), 30, 140, true);
  speckle(c, S, r, 16000, 0.12);
  const shut = ['#38685c', '#3f6485', '#7a4a2e', '#8d8f86'];
  for (let i = 0; i < 4; i++) {
    const x = i * q;
    // Fenêtre à volets, ou arc géminé pour la dernière case.
    c.fillStyle = 'rgb(90 70 50 / .35)'; c.fillRect(x + 56, 62, 148, 142);
    c.fillStyle = '#e6dccb'; c.fillRect(x + 52, 56, 152, 8); c.fillRect(x + 46, 200, 164, 11);
    c.fillStyle = '#1f2a30'; c.fillRect(x + 88, 66, 80, 134);
    if (i !== 3) for (const o of [56, 168]) { c.fillStyle = shut[i]; c.fillRect(x + o, 64, 32, 138); c.fillStyle = 'rgb(0 0 0 / .28)'; for (let y = 70; y < 198; y += 8) c.fillRect(x + o + 4, y, 24, 3); }
    else { c.fillStyle = '#f3eee4'; c.fillRect(x + 52, 50, 152, 156); c.fillStyle = '#1f2a30'; for (const o of [96, 160]) { c.beginPath(); c.arc(x + o, 104, 25, 0, 7); c.fill(); c.fillRect(x + o - 21, 104, 42, 92); } }
    c.strokeStyle = 'rgb(230 225 215 / .8)'; c.lineWidth = 4; if (i !== 3) { c.beginPath(); c.moveTo(x + 128, 66); c.lineTo(x + 128, 200); c.moveTo(x + 88, 118); c.lineTo(x + 168, 118); c.stroke(); }
    if (i % 2 === 0) { e.fillStyle = i ? '#ffb765' : '#ffd08a'; e.fillRect(x + 88, 66, 80, 134); e.fillStyle = '#000'; e.fillRect(x + 126, 66, 4, 134); e.fillRect(x + 88, 116, 80, 4); }
    // Rez-de-chaussée : porte cintrée, portail, rideau de boutique, vitrine.
    const y = q * 2;
    if (i === 0) { c.fillStyle = '#d9ccb4'; c.beginPath(); c.arc(x + 128, y + 104, 62, 0, 7); c.fill(); c.fillRect(x + 70, y + 104, 116, 152); c.fillStyle = '#5c3420'; c.beginPath(); c.arc(x + 128, y + 106, 48, 0, 7); c.fill(); c.fillRect(x + 84, y + 106, 88, 150); c.fillStyle = 'rgb(20 8 2 / .6)'; c.fillRect(x + 126, y + 62, 4, 194); }
    if (i === 1) { c.fillStyle = '#2f5d54'; c.fillRect(x + 66, y + 52, 124, 204); c.fillStyle = 'rgb(255 255 255 / .1)'; for (let k = 0; k < 6; k++) c.fillRect(x + 76, y + 64 + k * 32, 104, 22); }
    if (i === 2) { c.fillStyle = '#8b9296'; c.fillRect(x + 22, y + 60, 212, 196); c.fillStyle = 'rgb(20 25 30 / .35)'; for (let k = 0; k < 24; k++) c.fillRect(x + 22, y + 62 + k * 8, 212, 3); c.fillStyle = '#a5472f'; c.fillRect(x + 14, y + 24, 228, 34); }
    if (i === 3) { c.fillStyle = '#26333a'; c.fillRect(x + 22, y + 66, 212, 190); c.fillStyle = '#c9b48d'; for (let k = 0; k < 9; k++) c.fillRect(x + 34 + (k % 3) * 66, y + 92 + Math.floor(k / 3) * 52, 44, 28); c.fillStyle = '#2f6f63'; c.fillRect(x + 14, y + 26, 228, 38); e.fillStyle = '#ffc67c'; e.fillRect(x + 22, y + 66, 212, 190); }
    // Corniche.
    c.fillStyle = 'rgb(70 50 30 / .3)'; c.fillRect(x, q * 3 + 90, q, 10); c.fillStyle = '#fffaf0'; c.fillRect(x, q * 3 + 60, q, 30);
  }
  const tex = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tex(a), emissiveMap: tex(l) };
}
