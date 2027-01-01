import * as THREE from 'three';
import { rng, smoothstep } from '../../core/math';
import { anisotropie, finesse } from '../../core/toile';

/** Nuage répétable de `n` cases par côté, entre 0 et 1. */
function nuage(n: number, graine: number) {
  const r = rng(graine), g = Float32Array.from({ length: n * n }, () => r());
  return (u: number, v: number) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = smoothstep(0, 1, x - i), b = smoothstep(0, 1, y - j), p = (X: number, Y: number) => g[(((Y % n) + n) % n) * n + (((X % n) + n) % n)]; return (p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b; };
}
type Pixel = [number, number, number, number]; // rouge, vert, bleu, relief (0 à 255)
/** Peint une matière répétable, point par point, avec son relief ; `v` monte. */
function matiere(peindre: (u: number, v: number, o: Pixel) => void, relief: number, roughness = 0.95) {
  const n = Math.round(1024 * finesse.textures), d = new Uint8ClampedArray(n * n * 4), h = new Uint8ClampedArray(n * n * 4), o: Pixel = [0, 0, 0, 0];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 4; peindre((i + 0.5) / n, 1 - (j + 0.5) / n, o); d[q] = o[0]; d[q + 1] = o[1]; d[q + 2] = o[2]; h[q] = h[q + 1] = h[q + 2] = o[3]; d[q + 3] = h[q + 3] = 255; }
  const t = (x: Uint8ClampedArray, couleur: boolean) => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d')!.putImageData(new ImageData(x as Uint8ClampedArray<ArrayBuffer>, n, n), 0, 0); const r = new THREE.CanvasTexture(c); r.wrapS = r.wrapT = THREE.RepeatWrapping; r.anisotropy = anisotropie(); if (couleur) r.colorSpace = THREE.SRGBColorSpace; return r; };
  const m = new THREE.MeshStandardMaterial({ map: t(d, true), bumpMap: t(h, false), bumpScale: relief, roughness, envMapIntensity: 0.5 }); m.userData.faience = true; return m;
}
const meler = (o: Pixel, r: number, v: number, b: number, k: number) => { o[0] += (r - o[0]) * k; o[1] += (v - o[1]) * k; o[2] += (b - o[2]) * k; };

/** Côté, en mètres, couvert par chaque image. */
export const METRES = { crepi: 4.32, ecaille: 7, patine: 6, verre: 2 } as const;
export type Peau = keyof typeof METRES;

/** Matières relevées sur la vidéo : crépi rayé de doubles rangs de brique, enduit qui s'écaille, béton patiné des coupoles, claires-voies des fenêtres. */
export function peaux(): Record<Peau, THREE.MeshStandardMaterial> {
  const a = nuage(5, 11), b = nuage(17, 12), c = nuage(61, 13), g = nuage(211, 14), coul = nuage(37, 15), r = rng(9), tons = Float32Array.from({ length: 512 }, () => r());
  /** Coulures : bruit étiré vers le bas. */
  const coulure = (u: number, v: number) => smoothstep(0.5, 0.85, coul(u, v * 0.108) * 0.65 + b(u, v * 0.2) * 0.35);
  const base = (o: Pixel, u: number, v: number, R: number, V: number, B: number) => { const k = 0.86 + a(u, v) * 0.12 + b(u, v) * 0.1 + (g(u, v) - 0.5) * 0.1; o[0] = R * k; o[1] = V * k; o[2] = B * k; o[3] = 130 + (g(u, v) - 0.5) * 60 + (c(u, v) - 0.5) * 30; };
  const crepi = matiere((u, v, o) => {
    base(o, u, v, 226, 212, 183); meler(o, 176, 142, 92, smoothstep(0.55, 0.9, a(u + 0.3, v) * 0.6 + b(v, u) * 0.4) * 0.5); meler(o, 128, 116, 100, coulure(u, v) * 0.4);
    // Quatre doubles filets ; chaque rang est fait de briques, avec leurs joints.
    const y = ((v * 4.32) % 1.08) + (c(u, v) - 0.5) * 0.006, rang = y > 0.4 && y < 0.475 ? 1 : y > 0.53 && y < 0.605 ? 2 : 0;
    if (rang) { const e = Math.floor(v * 4) * 2 + rang, x = (u * 18 + (rang === 2 ? 0.5 : 0)) % 18, f = x - Math.floor(x), t = tons[(Math.floor(x) + e * 31) % 512], bordure = Math.min(f, 1 - f) * 0.24, joint = smoothstep(0.004, 0.009, bordure), k = 0.78 + t * 0.34 + (g(u, v) - 0.5) * 0.25; meler(o, 158 * k, 78 * k, 56 * k, joint * 0.95); if (t > 0.9) meler(o, 205, 180, 146, 0.45); o[3] = 90 + joint * 100; }
  }, 2.2);
  const ecaille = matiere((u, v, o) => {
    base(o, u, v, 222, 206, 172); const p = a(u, v) * 0.5 + b(u, v) * 0.33 + c(u, v) * 0.17, q = a(v + 0.4, u) * 0.5 + b(v, u + 0.2) * 0.33 + c(v, u) * 0.17, s = smoothstep(0.58, 0.615, p), w = smoothstep(0.66, 0.68, q);
    meler(o, 205, 178, 122, s * 0.6); meler(o, 158, 148, 132, w * 0.7); o[3] += -38 * s - 45 * w; const lis = Math.max(1 - Math.abs(p - 0.597) / 0.01, 1 - Math.abs(q - 0.67) / 0.01); if (lis > 0) meler(o, 92, 78, 62, lis * 0.22); meler(o, 104, 94, 82, coulure(u, v) * 0.45);
  }, 1.3);
  const patine = matiere((u, v, o) => {
    base(o, u, v, 168, 148, 116); const p = a(u, v) * 0.45 + b(u, v) * 0.35 + c(u, v) * 0.2; meler(o, 196, 172, 128, smoothstep(0.5, 0.68, p) * 0.65); meler(o, 98, 92, 82, smoothstep(0.52, 0.7, b(v, u) * 0.5 + c(v, u) * 0.5) * 0.4); meler(o, 84, 78, 70, coulure(u, v) * 0.45);
    const l = smoothstep(0.66, 0.72, c(u + 0.5, v) * 0.6 + g(u, v) * 0.4); meler(o, 184, 176, 142, l * 0.3); const fissure = Math.abs(a(u, v) * 0.6 + b(u, v) * 0.4 - 0.47); if (fissure < 0.004) { meler(o, 58, 50, 42, 0.6); o[3] -= 60; }
  }, 2.4);
  const verre = matiere((u, v, o) => { // claire-voie de béton, dalles de verre éteintes, vues du dehors
    const x = (u * 10) % 1, y = (v * 10) % 1, d = Math.min(x, 1 - x, y, 1 - y), t = tons[(Math.floor(u * 10) * 23 + Math.floor(v * 10) * 57) % 512], k = 0.75 + (g(u, v) - 0.5) * 0.5; base(o, u, v, 118, 108, 94); const dedans = smoothstep(0.1, 0.15, d);
    const [R, V, B] = t < 0.45 ? [38, 52, 82] : t < 0.62 ? [66, 88, 104] : t < 0.76 ? [92, 46, 38] : t < 0.88 ? [108, 84, 44] : [36, 66, 56]; meler(o, R * k, V * k, B * k, dedans); o[3] = 190 - dedans * 130;
  }, 3, 0.55);
  return { crepi, ecaille, patine, verre };
}
