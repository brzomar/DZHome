import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise2, rng } from '../../core/math';
import type { Toile } from './marche-plan';

const image = (w: number, h: number, dessin: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; dessin(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const TEINTES: Record<Toile, string> = { rose: '#e61c74', rouge: '#b3161f', orange: '#cf4a18', jaune: '#dca31c' };
let usure: THREE.Texture | undefined;
/** Plis de stockage, poussière et coulures : en gris, multipliés par la teinte de la toile. */
const toileUsee = () => (usure ??= image(512, 512, (c) => {
  const r = rng(41); c.fillStyle = '#cfcfcf'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, R = 20 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, R), s = r() < 0.5; g.addColorStop(0, s ? 'rgb(70 50 45 / .34)' : 'rgb(255 255 255 / .4)'); g.addColorStop(1, 'rgb(120 100 90 / 0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); }
  for (const k of [128, 256, 384]) { c.fillStyle = 'rgb(50 30 30 / .4)'; c.fillRect(k, 0, 2, 512); c.fillRect(0, k, 512, 2); c.fillStyle = 'rgb(255 255 255 / .6)'; c.fillRect(k + 2, 0, 2, 512); c.fillRect(0, k + 2, 512, 2); }
  for (let i = 0; i < 160; i++) { c.strokeStyle = r() < 0.5 ? 'rgb(255 255 255 / .38)' : 'rgb(50 20 30 / .3)'; c.lineWidth = 1 + r() * 2; const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - 0.5) * 90, y + r() * 60, x + (r() - 0.5) * 60, y + 40 + r() * 110); c.stroke(); }
}));

interface Pan { m: THREE.Matrix4; teinte: Toile; l: number; av: number; ar: number; yA: number; yR: number; graine: number }
/** Bâches de plastique tendues entre quatre poteaux : ventre creusé, plis rayonnant des attaches, bord qui pend. La lumière les traverse. */
export function bache(groupe: THREE.Group, ...pans: [Pan, ...Pan[]]) {
  const geos = pans.map(({ m, l, av, ar, yA, yR, graine }) => {
    const nx = 44, nz = 24, pos: number[] = [], uv: number[] = [], ix: number[] = [], L = av - ar;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, pend = j > nz - 3, v = Math.min(1, j / (nz - 2)), n = noise2(u * 3.2 + graine * 7, v * 2.4, 5), coin = Math.min(Math.hypot(u, 1 - v), Math.hypot(1 - u, 1 - v), Math.hypot(u, v), Math.hypot(1 - u, v));
      // Plis tirés depuis les attaches, plus marqués près des coins.
      const a = Math.atan2(1 - v + 0.05, Math.min(u, 1 - u) + 0.05), pli = Math.sin(a * 17 + graine) * 0.05 * Math.exp(-coin * 2.4) + Math.sin(u * 34 + v * 7 + n * 9) * 0.014 + Math.abs(Math.sin(u * 9 + v * 13 + n * 5)) * 0.02;
      const ventre = Math.sin(Math.PI * u) * (0.1 + 0.2 * Math.sin(Math.PI * v)) + Math.sin(Math.PI * v) * 0.05, retombe = pend ? (j - (nz - 2)) * (0.1 + 0.07 * noise2(u * 5 + graine, 3.1, 9)) : 0;
      pos.push((u - 0.5) * l + n * 0.03, yR + (yA - yR) * v - ventre + pli + n * 0.03 - retombe, ar + L * v + (pend ? 0.02 + Math.sin(u * 26 + graine) * 0.03 : 0)); uv.push((u * l) / 3 + graine * 0.31, (v * L + (pend ? 0.15 : 0)) / 3 + graine * 0.17);
      if (i < nx && j < nz) { const o = j * (nx + 1) + i, c = o + nx + 1; ix.push(o, c, o + 1, o + 1, c, c + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.applyMatrix4(m); g.computeVertexNormals(); return g;
  }), t = TEINTES[pans[0].teinte], map = toileUsee();
  const o = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color: t, map, bumpMap: map, bumpScale: 4, side: THREE.DoubleSide, roughness: 0.42, emissive: t, emissiveMap: map, emissiveIntensity: 0.18 })); o.castShadow = o.receiveShadow = true; o.name = 'bache'; groupe.add(o);
}

/** Vitre bombée d'un comptoir réfrigéré. */
let verre: THREE.MeshStandardMaterial | undefined;
export function vitrine(groupe: THREE.Group, m: THREE.Matrix4, l: number, p: number) {
  verre ??= Object.assign(new THREE.MeshStandardMaterial({ color: '#dfeaea', transparent: true, opacity: 0.16, roughness: 0.06, depthWrite: false, side: THREE.DoubleSide }), {});
  const z = p * 0.39, arc = new THREE.Shape([[z, 0.76], [z + 0.02, 0.92], [z - 0.06, 1.1], [z - 0.24, 1.24], [-z * 0.8, 1.28]].map(([a, b]) => new THREE.Vector2(a, b))).getPoints(), pos: number[] = [], ix: number[] = [];
  arc.forEach((q, i) => { pos.push(-l / 2, q.y, q.x, l / 2, q.y, q.x); if (i < arc.length - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.applyMatrix4(m); g.computeVertexNormals(); const o = new THREE.Mesh(g, verre); o.name = 'vitrine'; groupe.add(o);
}

/** Crasse, rigole, flaques et papiers collés au bitume, sur toute la rue. */
export function salir(groupe: THREE.Group, x0: number, x1: number, demi: number) {
  const W = 2048, H = 1024, N = 4, l = (x1 - x0) / N, k = W / l;
  const crasse = image(W, H, (c) => {
    const r = rng(83), tache = (x: number, y: number, R: number, t: string, a: number, e = 1) => { c.save(); c.translate(x, y); c.scale(1, e); const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgb(${t} / ${a})`); g.addColorStop(0.6, `rgb(${t} / ${a * 0.55})`); g.addColorStop(1, `rgb(${t} / 0)`); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.restore(); };
    for (let i = 0; i < 150; i++) tache(r() * W, r() * H, 30 + r() * 150, r() < 0.7 ? '22 18 15' : '120 100 78', 0.08 + r() * 0.16, 0.4 + r() * 0.5);
    for (const y of [0, H]) { const g = c.createLinearGradient(0, y, 0, y ? H - 90 : 90); g.addColorStop(0, 'rgb(15 12 10 / .6)'); g.addColorStop(1, 'rgb(15 12 10 / 0)'); c.fillStyle = g; c.fillRect(0, y ? H - 90 : 0, W, 90); }
    // Rigole au milieu du passage, rapiéçages et fissures.
    const yr = H * 0.34; c.strokeStyle = 'rgb(12 10 9 / .75)'; c.lineWidth = 7; c.beginPath(); for (let x = 0; x <= W; x += 32) c.lineTo(x, yr + (x % W ? (r() - 0.5) * 7 : 0)); c.stroke(); c.strokeStyle = 'rgb(135 120 100 / .35)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= W; x += 32) c.lineTo(x, yr + 8 + (x % W ? (r() - 0.5) * 6 : 0)); c.stroke();
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgb(${i % 2 ? '28 25 23' : '130 120 105'} / .3)`; c.fillRect(r() * W * 0.85, r() * H * 0.8, 120 + r() * 200, 60 + r() * 120); }
    for (let i = 0; i < 26; i++) { let x = r() * W, y = r() * H, a = r() * 6.3; c.strokeStyle = 'rgb(10 8 7 / .5)'; c.lineWidth = 1 + r() * 1.6; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 9; j++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 24; y += Math.sin(a) * 24; c.lineTo(x, y); } c.stroke(); }
    // Grille d'égout.
    c.save(); c.translate(W * 0.62, yr - 26); c.fillStyle = 'rgb(48 44 40)'; c.fillRect(0, 0, 0.6 * k, 0.42 * k); c.fillStyle = 'rgb(6 5 5)'; for (let i = 0; i < 7; i++) c.fillRect(5 + i * 0.083 * k, 5, 0.045 * k, 0.42 * k - 10); c.restore();
    for (let i = 0; i < 260; i++) tache(r() * W, r() * H, 1.5 + r() * 4, r() < 0.5 ? '12 10 9' : '190 180 165', 0.75);
    // Papiers, épluchures, feuilles écrasées.
    for (let i = 0; i < 130; i++) { c.save(); c.translate(r() * W, H * 0.16 + r() * H * 0.5); c.rotate(r() * 6.3); c.fillStyle = ['#cfc9ba', '#dcd8cc', '#d99aae', '#8f7a52', '#5d7a34', '#7d9a44', '#b6672a', '#e4e2da'][i % 8]; c.globalAlpha = 0.65 + r() * 0.3; const a = 2.5 + r() * 8, b = 2 + r() * 6; c.beginPath(); for (let j = 0; j < 7; j++) { const t = (j / 7) * 6.3, q = 0.7 + r() * 0.5; c.lineTo(Math.cos(t) * a * q, Math.sin(t) * b * q); } c.fill(); c.restore(); }
  });
  const eau = image(W / 2, H / 2, (c) => {
    const r = rng(29); c.filter = 'blur(5px)'; c.fillStyle = 'rgb(20 19 18 / .4)'; for (let i = 0; i < 13; i++) { let x = r() * W * 0.45 + 20, y = H * 0.17 + (r() - 0.5) * 80; for (let j = 0; j < 12; j++) { c.beginPath(); c.ellipse(x, y, 6 + r() * 13, 3 + r() * 6, r(), 0, 7); c.fill(); x += 7 + r() * 9; y += (r() - 0.45) * 12; } }
  });
  const nappe = (map: THREE.Texture, y: number, rugueux: number, ordre: number) => {
    const g = mergeGeometries(Array.from({ length: N }, (_, i) => { const p = new THREE.PlaneGeometry(l, demi * 2).rotateX(-Math.PI / 2).translate(x0 + (i + 0.5) * l, y, 0), u = p.getAttribute('uv'); if (i % 2) for (let j = 0; j < u.count; j++) u.setX(j, 1 - u.getX(j)); return p; }));
    const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: rugueux, polygonOffset: true, polygonOffsetFactor: -5 - ordre, polygonOffsetUnits: -5 - ordre })); o.receiveShadow = true; o.renderOrder = ordre; o.name = 'sol-use'; groupe.add(o); return o;
  };
  nappe(crasse, 0.083, 0.92, 1); return nappe(eau, 0.085, 0.1, 2);
}
