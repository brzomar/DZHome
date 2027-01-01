import * as THREE from 'three';
import { rng } from '../core/math';

type C = CanvasRenderingContext2D;
const TOUR = Math.PI * 2;
function image(w: number, h: number, dessin: (c: C, w: number, h: number) => void, repete = false) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; dessin(cv.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Places dans la planche des vitraux (u0, v0, u1, v1). */
export const BLEU = [0, 0.5, 0.5, 1] as const, VIF = [0.5, 0.5, 1, 1] as const, OCULUS = [0, 0, 0.5, 0.5] as const, ROSE = [0.5, 0, 1, 0.5] as const;

/** Vitraux de dalles de verre, vus à contre-jour : petits carrés bleus, lancettes multicolores, oculus clair à croisillons et rosace d'or. */
export const vitraux = () => image(2048, 2048, (c) => {
  const r = rng(61), un = (l: string[]) => l[Math.floor(r() * l.length)], fond = '#1a2028';
  c.fillStyle = fond; c.fillRect(0, 0, 2048, 2048);
  /** Carré de verre éclairé, plus clair au cœur, avec ses bulles. */
  const verre = (x: number, y: number, w: number, h: number, f: string) => {
    c.fillStyle = f; c.fillRect(x, y, w, h); const g = c.createRadialGradient(x + w * (0.3 + r() * 0.4), y + h * (0.3 + r() * 0.4), 0, x + w / 2, y + h / 2, w * 0.8); g.addColorStop(0, `rgb(255 255 255 / ${0.1 + r() * 0.35})`); g.addColorStop(1, 'rgb(0 0 20 / .28)'); c.fillStyle = g; c.fillRect(x, y, w, h);
  };
  const carres = (X: number, Y: number, n: number, ton: (i: number, j: number) => string) => { const s = 1024 / n, e = s * 0.13; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) verre(X + i * s + e, Y + j * s + e, s - e * 2, s - e * 2, ton(i, j)); };
  const bleus = ['#2450d8', '#3f7df0', '#1b36a8', '#57a8f2', '#4b3fc4', '#7fc6f5', '#2c62e0'], vifs = ['#d8402c', '#f0b73a', '#2f9a58', '#f5e2a0', '#3567cf', '#e57f2c', '#f8f0d2', '#1f7a6a'];
  // Bleu dominant, semé de croix jaunes et rouges.
  carres(0, 0, 14, (i, j) => { const u = ((i % 5) + 5) % 5, v = ((j % 6) + 6) % 6, croix = (u === 2 && v > 1 && v < 5) || (v === 3 && u > 0 && u < 4); return croix ? (u === 2 && v === 3 ? '#f4d257' : un(['#e9a53a', '#d2472f', '#f2c95a'])) : un(bleus); });
  carres(1024, 0, 14, (i, j) => (i % 5 === 2 ? un(['#f5efd0', '#f5e2a0']) : (i + j) % 4 === 0 ? un(['#d8402c', '#e57f2c']) : un(vifs)));
  // Oculus : croisillons et grand carré, verre presque blanc.
  carres(0, 1024, 13, (i, j) => { const a = Math.abs(i - 6), b = Math.abs(j - 6), m = Math.max(a, b); return m === 3 ? un(['#a9c4dd', '#8fb0d2']) : a === 0 || b === 0 ? '#ffffff' : un(['#f1f5f8', '#e3ecf3', '#fbfbf6', '#d5e2ee']); });
  // Rosace : roue d'or à huit rayons, lobes rouges et bleus.
  c.save(); c.translate(1536, 1536); const coin = (r0: number, r1: number, a0: number, a1: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, r1, a0, a1); c.arc(0, 0, r0, a1, a0, true); c.fill(); };
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TOUR, d = TOUR / 16; coin(190, 318, a + 0.03, a + d - 0.03, i % 2 ? '#f6a81c' : '#fbd04a'); coin(70, 176, a + 0.05, a + d - 0.05, i % 2 ? '#ffe98a' : '#f39a1a'); c.fillStyle = i % 2 ? '#c93a22' : '#3a5fb8'; c.beginPath(); c.arc(Math.cos(a + d / 2) * 404, Math.sin(a + d / 2) * 404, 62, 0, TOUR); c.fill(); c.fillStyle = '#fbe39a'; c.beginPath(); c.arc(Math.cos(a + d / 2) * 404, Math.sin(a + d / 2) * 404, 26, 0, TOUR); c.fill(); }
  c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(0, 0, 56, 0, TOUR); c.fill(); c.restore();
});

/** Béton lavé des piliers : gravillons bruns, gris et blonds dans un mortier sombre. */
export const gravier = () => image(512, 512, (c) => {
  const r = rng(77); c.fillStyle = '#5b5040'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 15000; i++) { const x = r() * 512, y = r() * 512, e = 1 + r() * 2.6, l = 26 + r() * r() * 46; c.fillStyle = `hsl(${30 + r() * 12} ${8 + r() * 16}% ${l}%)`; for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) { if (x + a < -5 || x + a > 517 || y + b < -5 || y + b > 517) continue; c.beginPath(); c.ellipse(x + a, y + b, e, e * (0.6 + r() * 0.4), r() * 3, 0, TOUR); c.fill(); } }
}, true);

/** Carreaux des stalles et des lambris, par quatre : croix claire sur gris-bleu, étoile rouge, rosace ocre et galets. */
export const carreaux = () => image(1024, 1024, (c) => {
  const r = rng(19), C4: [number, number][] = [[0, 0], [512, 0], [0, 512], [512, 512]];
  C4.forEach(([X, Y], k) => {
    c.save(); c.translate(X, Y); c.beginPath(); c.rect(0, 0, 512, 512); c.clip(); c.fillStyle = k === 0 ? '#5d6873' : '#d8c6a6'; c.fillRect(0, 0, 512, 512); c.translate(256, 256);
    if (k === 0) { c.fillStyle = '#d9cfae'; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(-38, 42, 76, 86); } c.fillStyle = '#7b6a4c'; c.fillRect(-36, -36, 72, 72); c.fillStyle = '#c9a65e'; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.arc(0, 18, 11, 0, TOUR); c.fill(); } }
    else if (k === 3) { c.fillStyle = '#8d8778'; c.fillRect(-256, -256, 512, 512); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { c.fillStyle = `hsl(${32 + r() * 14} ${18 + r() * 22}% ${52 + r() * 28}%)`; c.beginPath(); c.ellipse(-228 + i * 57 + r() * 8, -228 + j * 57 + r() * 8, 20 + r() * 4, 17 + r() * 5, r() * 3, 0, TOUR); c.fill(); } }
    else { c.strokeStyle = '#8a3b2a'; c.lineWidth = 16; c.strokeRect(-226, -226, 452, 452); c.strokeStyle = '#3f6a58'; c.lineWidth = 8; c.strokeRect(-200, -200, 400, 400); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillStyle = (k === 1) === (i % 2 > 0) ? '#a8432c' : '#46667c'; c.beginPath(); c.moveTo(0, 20); c.quadraticCurveTo(58, 92, 0, 172); c.quadraticCurveTo(-58, 92, 0, 20); c.fill(); } c.fillStyle = '#caa04a'; c.beginPath(); c.arc(0, 0, 38, 0, TOUR); c.fill(); c.fillStyle = '#6e3222'; c.beginPath(); c.arc(0, 0, 16, 0, TOUR); c.fill(); }
    c.restore();
  });
  for (let i = 0; i < 16000; i++) { c.fillStyle = r() > 0.5 ? 'rgb(255 250 235 / .07)' : 'rgb(40 30 20 / .08)'; c.fillRect(r() * 1024, r() * 1024, 3, 3); }
});

/** Livres rangés, penchés ou couchés : reliures fatiguées, étiquettes et tranches, sur six tablettes. */
export const livres = () => image(2048, 2048, (c) => {
  const r = rng(83), tons = ['#d9cba8', '#cdbd97', '#b9a27a', '#e2d8bd', '#2c6a48', '#2f7d4a', '#8b2f2a', '#a83a34', '#24343f', '#1e2428', '#3c5a74', '#6a4a30', '#c8a24a', '#5b3a56', '#e6dfcd', '#7f9a8a'], N = 6, H = 2048 / N;
  c.fillStyle = '#1b110d'; c.fillRect(0, 0, 2048, 2048);
  for (let j = 0; j < N; j++) for (let k = 0; k < 3; k++) {
    const bas = (j + 1) * H - 24, x0 = k * 683 + 14, x1 = (k + 1) * 683 - 14, serie = r() > 0.55 ? tons[Math.floor(r() * tons.length)] : '', fin = x1 - (r() > 0.6 ? r() * 190 : 0); let x = x0;
    const o = c.createLinearGradient(0, bas - H + 24, 0, bas); o.addColorStop(0, '#0d0806'); o.addColorStop(1, '#2a1a12'); c.fillStyle = o; c.fillRect(x0, bas - H + 24, x1 - x0, H - 24);
    const pente = r() > 0.7 ? 0.1 + r() * 0.12 : 0;
    while (x < fin) {
      const w = 13 + r() * 26, h = (serie ? 236 : 190 + r() * 78), t = serie && r() > 0.12 ? serie : tons[Math.floor(r() * tons.length)]; if (x + w > fin) break; c.save(); c.translate(x, bas); if (pente) c.rotate(pente * (x - x0) / (fin - x0));
      c.fillStyle = t; c.fillRect(0, -h, w, h); const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgb(0 0 0 / .42)'); g.addColorStop(0.35, 'rgb(255 255 255 / .16)'); g.addColorStop(1, 'rgb(0 0 0 / .5)'); c.fillStyle = g; c.fillRect(0, -h, w, h);
      if (r() > 0.35) { c.fillStyle = 'rgb(238 228 200 / .8)'; c.fillRect(2, -h * (0.24 + r() * 0.04), w - 4, 24); } if (r() > 0.5) { c.fillStyle = 'rgb(214 176 96 / .75)'; c.fillRect(2, -h * 0.86, w - 4, 4); c.fillRect(2, -h * 0.72, w - 4, 4); c.fillRect(w / 2 - 2, -h * 0.68, 4, h * 0.26); }
      c.restore(); x += w + 0.8;
    }
    c.fillStyle = '#57281a'; c.fillRect(k * 683, bas, 683, 24); c.fillStyle = 'rgb(255 190 140 / .25)'; c.fillRect(k * 683, bas, 683, 4); c.fillStyle = '#4b2116'; c.fillRect(k * 683 - 14, bas - H + 24, 28, H);
  }
});
