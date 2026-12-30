import * as THREE from 'three';
import { rng } from '../core/math';

const toile = (l: number, h: number) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return c.getContext('2d', { willReadFrequently: true })!; };
const rond = (c: CanvasRenderingContext2D, x: number, y: number, r: number, arrets: [number, string][]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [k, t] of arrets) g.addColorStop(k, t); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

/** Huit pièces vues de la rue, sans personne : quatre logements puis café, pâtisserie, vêtements et librairie. Rangées 0 et 1 : le mur du fond ; rangées 2 et 3 : ce qui se trouve contre la vitre, sur fond transparent. */
function fenetres() {
  const T = 256, c = toile(T * 4, T * 4), r = rng(77);
  const R = (t: string, x: number, y: number, l: number, h: number) => { c.fillStyle = t; c.fillRect(x, y, l, h); };
  const D = (t: string, x: number, y: number, a: number, b = a) => { c.fillStyle = t; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  const lueur = (x: number, y: number, q: number, f = 0.8) => rond(c, x, y, q, [[0, `rgba(255,246,222,${f})`], [0.3, `rgba(255,226,170,${f * 0.4})`], [1, 'rgba(255,200,130,0)']]);
  const un = <X>(l: X[]) => l[Math.floor(r() * l.length)];
  const plante = (x: number, y: number, t: number) => { R('#8a5136', x - t * 0.22, y - t * 0.3, t * 0.44, t * 0.3); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.3, l = t * (0.4 + r() * 0.45); c.strokeStyle = `hsl(${95 + r() * 30},32%,${17 + r() * 16}%)`; c.lineWidth = t * 0.06; c.beginPath(); c.moveTo(x, y - t * 0.28); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y - t * 0.3 + Math.sin(a) * l, x + Math.cos(a) * l, y - t * 0.3 + Math.sin(a) * l * 0.8); c.stroke(); } };
  const rideau = (x: number, l: number, t: string, o: string) => { const n = Math.max(3, Math.round(l / 9)); for (let i = 0; i < n; i++) { const g = c.createLinearGradient(x + (i * l) / n, 0, x + ((i + 1) * l) / n, 0); g.addColorStop(0, o); g.addColorStop(0.45, t); g.addColorStop(1, o); c.fillStyle = g; c.fillRect(x + (i * l) / n, 0, l / n + 0.6, T); } };
  const case_ = (col: number, ran: number, f: () => void) => { c.save(); c.beginPath(); c.rect(col * T, ran * T, T, T); c.clip(); c.translate(col * T, ran * T); f(); c.restore(); };
  const mur = (h: string, b: string) => { const g = c.createLinearGradient(0, 0, 0, T); g.addColorStop(0, h); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, T, T); };
  const fonds = [
    () => { mur('#c9a878', '#8f7250'); R('#5a3f2c', 92, 52, 74, 52); R('#c7b48e', 97, 57, 64, 42); R('#6f8a8c', 97, 80, 64, 19); D('#d9a25a', 142, 70, 7); R('#5b4a44', 30, 172, 150, 62); R('#75615a', 38, 158, 134, 40); for (const x of [48, 110]) R('#a5654a', x, 168, 32, 26); R('#33261f', 212, 120, 3, 110); lueur(213, 112, 74, 1); D('#fff1cf', 213, 110, 17, 12); },
    () => { mur('#cfd0c4', '#8e8b80'); for (let y = 88; y < 160; y += 12) for (let x = 0; x < T; x += 14) R(r() > 0.5 ? '#b9c2ba' : '#a9b5ae', x, y, 13, 11); for (let i = 0; i < 4; i++) { R('#e2dccb', i * 66 - 4, 18, 62, 62); R('#8b7a62', i * 66 + 48, 46, 4, 14); R('#d8d0bd', i * 66 - 4, 170, 62, 86); } R('#4c4138', 0, 160, T, 9); R('#5c5f60', 140, 142, 26, 18); D('#a34e35', 60, 150, 11, 10); lueur(128, 6, 120, 0.9); },
    () => { mur('#aeb2b4', '#77767c'); R('#6b4b35', 150, 36, 92, 220); for (const x of [153, 198]) R('#7d5a40', x, 42, 41, 208); D('#d8b56a', 193, 150, 3); R('#c9bfae', 24, 60, 52, 66); R('#7f9aa6', 28, 64, 44, 58); lueur(60, 190, 80, 0.9); R('#8b5b43', 20, 212, 110, 44); },
    () => { mur('#b98f6a', '#76563f'); R('#4a3122', 40, 158, 172, 76); for (let i = 0; i < 4; i++) R('#5b3d2b', 44 + i * 42, 164, 38, 62); for (let i = 0; i < 6; i++) D(un(['#d9d2c0', '#4f7f86', '#b8643c']), 60 + i * 26, 148, 8, 11); D('#d8c79c', 126, 78, 32); D('#7c6a50', 126, 78, 26); D('#d8c79c', 126, 78, 21); lueur(126, 18, 110, 0.9); },
    () => { mur('#b08a66', '#6a4b36'); for (let y = 96; y < 176; y += 13) for (let x = 0; x < T; x += 26) R(r() > 0.5 ? '#d8cfba' : '#c9bda3', x + (y % 26 ? 0 : 13), y, 25, 12); for (const y of [52, 84]) { R('#3f2a1d', 24, y, 208, 5); for (let x = 30; x < 224; x += 13) if (r() > 0.12) { D('#efe8d8', x, y - 6, 5, 6); } } R('#4d3323', 0, 176, T, 80); R('#7b5a41', 0, 170, T, 9); R('#a8adb0', 96, 128, 66, 42); R('#5b6062', 100, 140, 58, 10); for (const x of [112, 146]) D('#2a2422', x, 160, 5); for (const x of [40, 128, 216]) { R('#241a15', x - 1, 0, 2, 22); lueur(x, 28, 62, 1); } },
    () => { mur('#d9c9a6', '#92785a'); for (const y of [64, 106, 148]) { R('#7a5638', 16, y, 224, 6); for (let x = 26; x < 232; x += 17) D(`hsl(${26 + r() * 10},${52 + r() * 14}%,${38 + r() * 18}%)`, x, y - 8 - r() * 3, 9, 8 + r() * 5); } R('#8a6a4b', 0, 186, T, 70); lueur(70, 4, 90, 1); lueur(186, 4, 90, 1); },
    () => { mur('#cbbfb2', '#887a70'); for (const y of [44, 150]) { R('#5b5552', 14, y, 228, 4); for (let x = 22; x < 234; x += 9 + r() * 5) { const h = 58 + r() * 26; R(un(['#7a3d3a', '#2f4e68', '#d5cbb8', '#8d7f5e', '#3d3b42', '#a96f4a', '#56705f']), x, y + 7, 8 + r() * 4, h); } } lueur(64, 0, 88, 1); lueur(192, 0, 88, 1); },
    () => { mur('#8c6a4c', '#4f3827'); for (let j = 0; j < 6; j++) { const y = 42 + j * 40; R('#3a271a', 0, y, T, 5); for (let x = 3; x < T - 6;) { const l = 5 + r() * 7, h = 22 + r() * 12; if (r() > 0.05) { R(`hsl(${un([8, 22, 38, 205, 215, 150, 45])},${18 + r() * 34}%,${24 + r() * 36}%)`, x, y - h, l, h); R('rgba(240,220,170,.4)', x + 1, y - h + 5, l - 2, 1.5); } x += l + 0.8; } } for (const x of [0, 126, 250]) R('#4a3323', x, 0, 6, T); lueur(128, 0, 130, 0.8); },
  ];
  const devants = [
    () => { rideau(0, 62, '#d3bd98', '#9c8260'); rideau(T - 62, 62, '#d3bd98', '#9c8260'); },
    () => { c.globalAlpha = 0.88; for (let x = 0; x < T; x += 13) { R('#e6dfd0', x, 130, 7, 126); R('#c9bfae', x + 7, 130, 6, 126); } c.globalAlpha = 1; plante(196, 256, 62); },
    () => { c.globalAlpha = 0.72; rideau(0, T, '#e5ddcf', '#b9ac9a'); c.globalAlpha = 1; },
    () => { for (let y = 0; y < 112; y += 9) { R('#c8b79a', 0, y, T, 7); R('#8d7a5e', 0, y + 7, T, 2); } rideau(0, 34, '#9d5a44', '#6d3a2c'); },
    () => { for (const x of [54, 176]) { R('#2b211c', x - 2, 206, 4, 50); D('#4b3527', x, 204, 36, 6); D('#efe8d8', x + 12, 197, 7, 5); D('#efe8d8', x - 14, 197, 7, 5); } plante(236, 256, 92); plante(16, 256, 74); },
    () => { R('#cbb48e', 0, 214, T, 42); R('#a88f69', 0, 214, T, 4); for (let i = 0; i < 6; i++) { const x = 24 + i * 42, h = i % 2 ? 26 : 10; R('#e8e1d2', x - 2, 214 - h, 4, h); D('#efe9dc', x, 214 - h, 19, 4); for (let k = 0; k < 5; k++) D(un(['#7d4a2c', '#d99a4e', '#e9cfa0', '#a8443a', '#5a3322']), x - 12 + k * 6, 208 - h, 4.4, 5.5); } },
    () => { R('#d6ccbd', 0, 230, T, 26); R('#b0a392', 0, 230, T, 3); for (const x of [40, 132, 220]) { R('#c3b7a4', x - 24, 208, 48, 22); for (let k = 0; k < 4; k++) R(un(['#7a3d3a', '#35546e', '#e0d8c8', '#8d7f5e']), x - 17, 200 - k * 8, 34, 7); } for (const x of [86, 176]) { D('#7b4a30', x, 220, 13, 10); c.strokeStyle = '#5c3522'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, 211, 8, Math.PI, 0); c.stroke(); } },
    () => { R('#5b4330', 0, 222, T, 34); for (let i = 0; i < 9; i++) { const x = 10 + i * 27, h = 28 + r() * 10, t = un([12, 30, 205, 150, 44]); R(`hsl(${t},34%,${34 + r() * 22}%)`, x, 222 - h, 21, h); R('rgba(245,232,205,.75)', x + 4, 222 - h + 6, 13, 3); D('rgba(245,232,205,.4)', x + 10, 222 - h * 0.4, 6); } },
  ];
  fonds.forEach((f, k) => case_(k % 4, k >> 2, f)); devants.forEach((f, k) => case_(k % 4, 2 + (k >> 2), f));
  return c.canvas;
}
/** Ombre de contact : franche sous l'objet, fondue sur les bords. */
function contact() { const c = toile(128, 128); rond(c, 64, 64, 64, [[0, 'rgba(20,9,16,.96)'], [0.5, 'rgba(20,9,16,.88)'], [0.72, 'rgba(20,9,16,.46)'], [0.88, 'rgba(20,9,16,.13)'], [1, 'rgba(26,12,20,0)']]); return c.canvas; }
/** Usure du sol, répétable : grandes auréoles et coulées (rouge), petites taches de pas et de gomme (vert). */
function taches() {
  const T = 512, c = toile(T, T), r = rng(431); c.fillStyle = '#000'; c.fillRect(0, 0, T, T); c.globalCompositeOperation = 'lighter';
  const pose = (x: number, y: number, q: number, t: string, f: number, dur: number) => { for (const a of [-T, 0, T]) for (const b of [-T, 0, T]) if (x + a > -q && x + a < T + q && y + b > -q && y + b < T + q) rond(c, x + a, y + b, q, [[0, `rgba(${t},${f})`], [dur, `rgba(${t},${f * 0.8})`], [1, `rgba(${t},0)`]]); };
  for (let i = 0; i < 70; i++) pose(r() * T, r() * T, 24 + r() * 80, '255,0,0', 0.06 + r() * 0.16, 0.45);
  for (let i = 0; i < 190; i++) pose(r() * T, r() * T, 1.6 + r() * 3, '0,255,0', 0.35 + r() * 0.5, 0.7);
  for (let i = 0; i < 26; i++) { const x = r() * T, y = r() * T, a = r() * 7; for (let k = 0; k < 12; k++) pose((x + Math.cos(a) * k * 5 + T) % T, (y + Math.sin(a) * k * 5 + T) % T, 4, '0,255,0', 0.12, 0.3); }
  return c.canvas;
}
function halo() { const c = toile(128, 128); rond(c, 64, 64, 64, [[0, 'rgba(255,255,255,1)'], [0.08, 'rgba(255,244,220,.75)'], [0.25, 'rgba(255,215,160,.24)'], [0.55, 'rgba(255,190,120,.07)'], [1, 'rgba(255,170,90,0)']]); return c.canvas; }
/** Ombre douce sous les pieds. */
function pied() { const c = toile(128, 128); rond(c, 64, 64, 64, [[0, 'rgba(34,14,20,.85)'], [0.25, 'rgba(34,14,20,.62)'], [0.5, 'rgba(34,14,20,.25)'], [0.75, 'rgba(34,14,20,.07)'], [1, 'rgba(34,14,20,0)']]); return c.canvas; }

const faits = new Map<string, THREE.Texture>();
export function canvasTex(nom: 'fenetres' | 'halo' | 'pied' | 'taches' | 'contact') {
  if (!faits.has(nom)) { const t = new THREE.CanvasTexture({ fenetres, halo, pied, taches, contact }[nom]()); if (nom === 'taches') t.wrapS = t.wrapT = THREE.RepeatWrapping; else t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; faits.set(nom, t); }
  return faits.get(nom)!;
}
