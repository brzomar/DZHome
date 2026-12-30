import * as THREE from 'three';
import { rng } from '../core/math';

const toile = (l: number, h: number) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return c.getContext('2d')!; };
const rond = (c: CanvasRenderingContext2D, x: number, y: number, r: number, arrets: [number, string][]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [k, t] of arrets) g.addColorStop(k, t); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

/** Huit intérieurs éclairés vus de la rue, sans personne : quatre logements, puis quatre vitrines. */
function fenetres() {
  const c = toile(512, 256), r = rng(77), T = 128;
  for (let k = 0; k < 8; k++) {
    const x = (k % 4) * T, y = Math.floor(k / 4) * T; c.save(); c.beginPath(); c.rect(x, y, T, T); c.clip();
    c.fillStyle = k < 4 ? '#6e6a62' : '#8d887c'; c.fillRect(x, y, T, T);
    rond(c, x + T * (0.35 + r() * 0.3), y + T * 0.2, T * 0.85, [[0, 'rgba(255,250,235,1)'], [0.35, 'rgba(235,222,195,.75)'], [1, 'rgba(60,52,44,0)']]);
    c.fillStyle = 'rgba(30,24,20,.5)'; c.fillRect(x, y + T * 0.88, T, T * 0.12);
    if (k < 4) { // rideaux tirés à moitié, meuble bas
      for (const g of k === 3 ? [0, 1] : [k % 2]) for (let i = 0, n = 7 + k; i < n; i++) { const w = (T * (0.2 + k * 0.05)) / n; c.fillStyle = i % 2 ? 'rgba(214,200,176,.92)' : 'rgba(158,144,122,.92)'; c.fillRect(g ? x + T - (i + 1) * w : x + i * w, y, w + 0.5, T); }
      c.fillStyle = 'rgba(38,28,22,.75)'; c.fillRect(x + T * 0.4, y + T * 0.7, T * 0.3, T * 0.3); c.fillRect(x + T * 0.5, y + T * 0.42, T * 0.13, T * 0.17);
    } else { // étagères garnies et comptoir
      for (let j = 0; j < 3; j++) { const e = y + T * (0.32 + j * 0.19); c.fillStyle = 'rgba(52,38,28,.85)'; c.fillRect(x + 6, e, T - 12, 3); for (let a = x + 9; a < x + T - 14;) { const w = 4 + r() * 8, h = 6 + r() * 12; if (r() > 0.2) { c.fillStyle = `hsla(${[18, 38, 150, 205][Math.floor(r() * 4)]},${25 + r() * 30}%,${28 + r() * 35}%,.9)`; c.fillRect(a, e - h, w, h); } a += w + 2; } }
      c.fillStyle = 'rgba(44,32,25,.9)'; c.fillRect(x + T * 0.1, y + T * 0.8, T * 0.55, T * 0.2);
      for (let i = 0; i < 3; i++) rond(c, x + T * (0.2 + i * 0.3), y + T * 0.08, T * 0.12, [[0, 'rgba(255,255,248,1)'], [0.4, 'rgba(255,238,200,.7)'], [1, 'rgba(255,220,160,0)']]);
    }
    c.restore();
  }
  return c.canvas;
}
function halo() { const c = toile(128, 128); rond(c, 64, 64, 64, [[0, 'rgba(255,255,255,1)'], [0.08, 'rgba(255,244,220,.75)'], [0.25, 'rgba(255,215,160,.24)'], [0.55, 'rgba(255,190,120,.07)'], [1, 'rgba(255,170,90,0)']]); return c.canvas; }
/** Ombre douce sous les pieds. */
function pied() { const c = toile(128, 128); rond(c, 64, 64, 64, [[0, 'rgba(34,14,20,.85)'], [0.25, 'rgba(34,14,20,.62)'], [0.5, 'rgba(34,14,20,.25)'], [0.75, 'rgba(34,14,20,.07)'], [1, 'rgba(34,14,20,0)']]); return c.canvas; }

const faits = new Map<string, THREE.Texture>();
export function canvasTex(nom: 'fenetres' | 'halo' | 'pied') {
  if (!faits.has(nom)) { const t = new THREE.CanvasTexture({ fenetres, halo, pied }[nom]()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; faits.set(nom, t); }
  return faits.get(nom)!;
}
