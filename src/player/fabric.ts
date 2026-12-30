import * as THREE from 'three';
import { rng } from '../core/math';
import { anisotropie, finesse, toile } from '../core/toile';

type Ctx = CanvasRenderingContext2D;
export function canvases(w: number, h: number, draw: (c: Ctx, b: Ctx) => void) {
  const a = toile(w, h), b = toile(w, h);
  draw(a.getContext('2d')!, b.getContext('2d')!);
  const t = (cv: HTMLCanvasElement) => { const x = new THREE.CanvasTexture(cv); x.anisotropy = anisotropie(); x.wrapS = x.wrapT = THREE.RepeatWrapping; return x; };
  const map = t(a); map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: t(b) };
}

/** Drap de laine uni, couleur sable : grain fin, presque sans contraste. */
function drap(c: Ctx, b: Ctx, w: number, h: number, base = '#c3a373') {
  const r = rng(5);
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  b.fillStyle = '#808080'; b.fillRect(0, 0, w, h);
  for (let i = 0; i < ((w * h) / 26) * finesse.textures; i++) {
    const x = r() * w, y = r() * h, clair = r() > 0.5;
    c.fillStyle = clair ? 'rgb(232 206 160 / .13)' : 'rgb(84 58 28 / .12)'; c.fillRect(x, y, 1.2, 2 + r() * 4);
    b.fillStyle = clair ? 'rgb(255 255 255 / .07)' : 'rgb(0 0 0 / .07)'; b.fillRect(x, y, 1.2, 2 + r() * 3);
  }
}
const GALON = '#8c6d44', FIL = '#d8bb8a';

/** Galon tressé vertical, ton sur ton. */
function galon(c: Ctx, b: Ctx, x: number, y: number, w: number, h: number) {
  for (const [k, fond, fil] of [[c, GALON, FIL], [b, '#e6e6e6', '#555']] as const) {
    k.fillStyle = fond; k.fillRect(x, y, w, h);
    k.strokeStyle = fil; k.lineWidth = 0.9; k.beginPath();
    for (let q = y; q < y + h - 3; q += 4.5) { k.moveTo(x, q); k.lineTo(x + w / 2, q + 3); k.lineTo(x + w, q); }
    k.stroke();
  }
}

/** Kachabia : plastron brodé jusqu'à la taille, puis galon central. */
export const kachabiaTex = () => canvases(1536, 1536, (c, b) => {
  drap(c, b, 1536, 1536);
  c.scale(1.5, 1.5); b.scale(1.5, 1.5);
  const TAILLE = 392;
  // Les deux bords du tissu se croisent devant : le motif complet est dessiné sur chacun, centré sur le corps.
  for (const X of [16, 1008]) {
    for (const [k, col] of [[c, GALON], [b, '#f2f2f2']] as const) {
      k.strokeStyle = col; k.lineWidth = 1.2;
      for (const m of [-1, 1]) for (let y = 92; y < TAILLE - 8; y += 8) {
        const large = 15 + 7 * Math.abs(Math.sin(((y - 92) / (TAILLE - 100)) * Math.PI * 3));
        k.beginPath();
        for (let x = 11; x < 11 + large; x += 5) { k.moveTo(X + m * x, y); k.quadraticCurveTo(X + m * (x + 5), y + 1, X + m * (x + 5), y + 4); k.quadraticCurveTo(X + m * (x + 5), y + 7, X + m * x, y + 8); }
        k.stroke();
      }
    }
    galon(c, b, X - 9.5, 0, 7, TAILLE); galon(c, b, X + 2.5, 0, 7, TAILLE); galon(c, b, X - 3.5, TAILLE, 7, 632);
    c.fillStyle = 'rgb(58 38 18 / .85)'; c.fillRect(X - 1.2, 90, 2.4, TAILLE - 96); b.fillStyle = '#111'; b.fillRect(X - 1.2, 90, 2.4, TAILLE - 96);
    for (const [k, col] of [[c, GALON], [b, '#fff']] as const) {
      k.fillStyle = col; for (const y of [92, 186, 286, TAILLE - 4]) k.fillRect(X - 12, y, 24, 4);
      k.strokeStyle = col; k.lineWidth = 2.2;
      for (const y of [TAILLE + 12, 1000]) { k.beginPath(); k.moveTo(X, y - 11); k.lineTo(X + 8, y); k.lineTo(X, y + 11); k.lineTo(X - 8, y); k.closePath(); k.stroke(); }
    }
  }
  for (const x of [264, 760]) { c.fillStyle = 'rgb(84 58 28 / .3)'; c.fillRect(x, 330, 1.3, 694); b.fillStyle = '#444'; b.fillRect(x, 330, 1.3, 694); }
  c.fillStyle = 'rgb(84 58 28 / .4)'; c.fillRect(0, 1010, 1024, 1.5); b.fillStyle = '#333'; b.fillRect(0, 1010, 1024, 1.5);
});

/** Drap seul, pour les manches ; `capuche` ajoute le galon dorsal et l'ourlet. */
export const drapTex = (capuche = false) => canvases(512, 512, (c, b) => {
  drap(c, b, 512, 512);
  if (!capuche) return;
  for (const x of [249.5, 256.5]) galon(c, b, x, 0, 6, 235);
  c.fillStyle = 'rgb(84 58 28 / .55)'; b.fillStyle = '#222'; for (const y of [12, 446]) { c.fillRect(0, y, 512, 2.5); b.fillRect(0, y, 512, 2.5); }
  c.fillStyle = 'rgb(84 58 28 / .5)'; c.fillRect(255.3, 235, 1.4, 277); b.fillStyle = '#222'; b.fillRect(255.3, 235, 1.4, 277);
});

/** Chèche : voile de coton blanc, trame légère. */
export const checheTex = () => canvases(256, 256, (c, b) => {
  const r = rng(9);
  c.fillStyle = '#f0eee8'; c.fillRect(0, 0, 256, 256); b.fillStyle = '#808080'; b.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) { b.fillStyle = `rgb(${r() > 0.5 ? '255 255 255' : '0 0 0'} / .18)`; b.fillRect(0, i, 256, 1); b.fillRect(i, 0, 1, 256); }
});

/** Haïk m'rama : blanc cassé, bandes satinées et bord frangé. */
export const haikTex = (lace: boolean) => canvases(1024, 1024, (c, b) => {
  const r = rng(17);
  c.fillStyle = '#f1ead9'; c.fillRect(0, 0, 1024, 1024);
  b.fillStyle = '#808080'; b.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 1024; i += 2) { b.fillStyle = `rgb(${r() > 0.5 ? '255 255 255' : '0 0 0'} / .1)`; b.fillRect(0, i, 1024, 1); b.fillRect(i, 0, 1, 1024); }
  for (const y of [250, 262, 520, 532, 770, 782]) { c.fillStyle = '#fffaf0'; c.fillRect(0, y, 1024, 7); c.fillStyle = 'rgb(196 180 146 / .35)'; c.fillRect(0, y + 7, 1024, 1.5); }
  if (lace) for (let x = 0; x < 1024; x += 16) {
    c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(x + 8, 1004, 8, 0, 7); c.fill();
    c.fillStyle = 'rgb(170 152 118 / .6)'; c.beginPath(); c.arc(x + 8, 1004, 3, 0, 7); c.fill();
    b.fillStyle = '#fff'; b.beginPath(); b.arc(x + 8, 1004, 8, 0, 7); b.fill();
  }
});

/** Aadjar : voilette de tissu fin bordée de dentelle ajourée. */
export function aadjarTex() {
  const s = 512, cv = toile(s);
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fbf9f3'; c.fillRect(0, 0, s, 380);
  c.fillStyle = '#e9e3d3'; c.fillRect(0, 0, s, 12);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 17; i++) {
    const x = (i + (j % 2 ? 0.5 : 0)) * 32, y = 388 + j * 34;
    c.strokeStyle = '#fbf9f3'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, 17, 0, 7); c.stroke();
    c.fillStyle = '#fbf9f3'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
  }
  c.fillStyle = 'rgb(160 145 115 / .5)';
  for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(i * 32 + 16, 350, 5, 0, 7); c.fill(); }
  c.globalCompositeOperation = 'destination-in';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(s, 0); c.lineTo(s, 400); c.quadraticCurveTo(s * 0.9, s * 0.97, s / 2, s); c.quadraticCurveTo(s * 0.1, s * 0.97, 0, 400); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropie();
  return t;
}

/** Pilosité peinte sur la sphère de la tête ; `cover` donne la densité selon la direction. */
export function hairTex(color: string, cover: (x: number, y: number, z: number) => number) {
  const w = 1024 * finesse.textures, h = 512 * finesse.textures, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!, img = c.createImageData(w, h), base = new THREE.Color(color).convertLinearToSRGB(), r = rng(3);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i / w) * Math.PI * 2, t = (j / h) * Math.PI, q = Math.sin(t), o = (j * w + i) * 4;
    const n = r(), k = 0.75 + n * 0.55;
    img.data[o] = base.r * 255 * k; img.data[o + 1] = base.g * 255 * k; img.data[o + 2] = base.b * 255 * k;
    img.data[o + 3] = 255 * Math.min(1, Math.max(0, cover(-Math.cos(u) * q, Math.cos(t), Math.sin(u) * q) + (n - 0.5) * 0.25));
  }
  c.putImageData(img, 0, 0);
  const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = anisotropie();
  return x;
}
