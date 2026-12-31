import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { limbe } from '../landmarks/plantes';
import { tube } from './arbres';
import { rng } from '../core/math';

type V3 = [number, number, number];
/** Houppier : milieu, demi-largeur et demi-hauteur, pour un sujet de 2,6 m. */
const C = 1.72, RX = 0.92, RY = 0.84;
/** Nombre de rameaux, feuilles par rameau, longueur d'une feuille, oranges : silhouette lointaine, téléphone, PC. */
const FIN = [[95, 5, 0.26, 14], [320, 8, 0.155, 26], [640, 9, 0.112, 40]];
/** Le houppier taillé en boule n'est jamais un ballon : il bombe par masses. */
const bosse = (x: number, y: number, z: number, g: number) => 1 + 0.07 * Math.sin(x * 4.1 + g) * Math.cos(z * 3.7 + g * 2) + 0.05 * Math.sin(y * 6.3 + x * 2.2 + g) + 0.035 * Math.sin(z * 9.1 + y * 5 + g);

/** Oranger : feuilles vernissées une à une autour d'un cœur sombre, jeunes pousses claires et fruits mûrs. `uv` comme pour les arbustes en volume (plantes.ts). */
export function oranger(fin: number, graine = 3) {
  const [N, F, L, O] = FIN[fin], r = rng(graine * 71 + 5), V = THREE.Vector3, pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], ix: number[] = [], Y = new V(0, 1, 0);
  const met = (p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, c: V3, l: number) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v); col.push(c[0] * l, c[1] * l, c[2] * l); return pos.length / 3 - 1; };
  const boule = (R: number, detail: number, pose: (d: THREE.Vector3) => { p: THREE.Vector3; c: V3; l: number }) => { const g = mergeVertices(new THREE.IcosahedronGeometry(R, detail).deleteAttribute('uv').deleteAttribute('normal')), q = g.getAttribute('position'), o = pos.length / 3; for (let i = 0; i < q.count; i++) { const d = new V().fromBufferAttribute(q, i).normalize(), e = pose(d); met(e.p, d, 2.5, 0, e.c, e.l); } for (let i = 0; i < g.index!.count; i++) ix.push(o + g.index!.getX(i)); };
  // Cœur : l'ombre épaisse que l'on devine entre les feuilles.
  boule(1, fin ? 2 : 1, (d) => { const k = 0.56 * bosse(d.x, d.y, d.z, graine); return { p: new V(d.x * RX * k, C + d.y * RY * k, d.z * RX * k), c: [0.02, 0.044, 0.009], l: 0.6 + 0.6 * Math.max(0, d.y) }; });
  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 1.93, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + (r() - 0.5) * 0.5, d = new V(Math.cos(a) * q, y, Math.sin(a) * q), k = bosse(d.x, d.y, d.z, graine) * (0.85 + r() * 0.17) * (i % 4 ? 1 : 0.74), s = new V(d.x * RX * k, C + d.y * RY * k, d.z * RX * k);
    const pousse = d.y > -0.2 && r() < 0.2, masse = (i % 4 ? 1 : 0.6) * (0.72 + 0.36 * Math.sin(d.x * 5 + graine) * Math.sin(d.z * 4.4 + d.y * 3.1) + r() * 0.24), axe = d.clone().addScaledVector(Y, 0.3 + r() * 0.5).add(new V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.7)).normalize();
    const A = new V(0.3, 0.1, 1).cross(axe).normalize(), B = A.clone().cross(axe);
    for (let f = 0; f < F; f++) {
      const t = f / F, w = f * 2.4 + r() * 0.6, hors = A.clone().multiplyScalar(Math.cos(w)).addScaledVector(B, Math.sin(w)), o = 1.25 - t * 0.7 + (r() - 0.5) * 0.4, base = s.clone().addScaledVector(axe, (t - 0.45) * L * 1.7);
      const long = axe.clone().multiplyScalar(Math.cos(o)).addScaledVector(hors, Math.sin(o)).addScaledVector(Y, -0.25).normalize(), trav = long.clone().cross(d).normalize(), haut = trav.clone().cross(long).normalize(); if (haut.dot(d) < 0) haut.negate();
      const l = L * (0.75 + r() * 0.5) * (pousse ? 0.85 : 1), W = l * 0.25, n = haut.clone().multiplyScalar(0.62).addScaledVector(d, 0.75).normalize();
      const g = r(), jeune = pousse ? 0.35 + t * 0.65 : 0, c: V3 = [0.03 + g * 0.018 + jeune * 0.1, 0.078 + g * 0.035 + jeune * 0.125, 0.012 + g * 0.006 + jeune * 0.012], ombre = masse * (0.62 + 0.38 * smooth(-0.9, 0.5, d.y)) * (0.72 + 0.45 * t);
      const pt = (x: number, z: number) => base.clone().addScaledVector(long, l * x).addScaledVector(trav, z * W).addScaledVector(haut, Math.abs(z) * W * 0.32 - l * 0.2 * x * x), bord = (z: number) => n.clone().addScaledVector(trav, -z * 0.28).normalize();
      const e = met(pt(-0.2, 0), n, -0.2, 0, c, ombre), g0 = met(pt(0.35, -1.45), bord(-1.45), 0.35, -1.45, c, ombre), g1 = met(pt(0.35, 1.45), bord(1.45), 0.35, 1.45, c, ombre), h = met(pt(1.05, 0), n, 1.05, 0, c, ombre);
      if (fin > 1) { const m = met(pt(0.35, 0), n, 0.35, 0, c, ombre); ix.push(e, m, g0, e, g1, m, g0, m, h, m, g1, h); } else ix.push(e, g1, g0, g0, g1, h);
    }
  }
  // Oranges, surtout au pourtour et vers le bas, un peu enfoncées dans le feuillage ; quelques-unes encore pâles.
  for (let i = 0; i < O; i++) {
    const y = 0.62 - r() * 1.3, q = Math.sqrt(1 - y * y), a = i * 2.39996 + r() * 1.4, d = new V(Math.cos(a) * q, y, Math.sin(a) * q), k = bosse(d.x, d.y, d.z, graine) * (0.965 + r() * 0.06), s = new V(d.x * RX * k, C + d.y * RY * k - 0.03, d.z * RX * k), R = (fin ? 0.043 : 0.055) * (0.88 + r() * 0.26), m = r(), c: V3 = m < 0.14 ? [0.72, 0.4, 0.04] : [0.86, 0.235 + m * 0.07, 0.012];
    boule(R, fin > 1 ? 2 : 1, (e) => ({ p: s.clone().addScaledVector(e, R), c, l: 0.52 + 0.48 * smooth(-0.7, 0.75, e.dot(d)) }));
  }
  const g = new THREE.BufferGeometry(); for (const [n, l, q] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(l, q)); g.setIndex(ix); return g;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Tronc court et lisse, évasé au pied, qui se divise bas en quatre charpentières. */
export function troncOranger(fin: number, graine = 3) {
  const r = rng(graine * 13 + 2), pos: number[] = [], nor: number[] = [], uv: number[] = [], ix: number[] = [], n = [5, 8, 12][fin];
  tube([[0, -0.15, 0, 0.12], [0.005, 0.02, 0, 0.088], [0.015, 0.2, 0.01, 0.068], [0.03, 0.55, 0.015, 0.06], [0.02, 0.85, 0, 0.062], [0, 1.02, 0, 0.05]], n, pos, nor, uv, ix);
  if (fin) for (let i = 0; i < 4; i++) { const a = i * 1.57 + r() * 0.7, d = 0.42 + r() * 0.12, x = Math.cos(a), z = Math.sin(a); tube([[0.02, 0.78, 0, 0.044], [x * d * 0.35, 1.04, z * d * 0.35, 0.034], [x * d * 0.75, 1.3, z * d * 0.75, 0.026], [x * d, 1.6, z * d, 0.012]], Math.max(4, n - 5), pos, nor, uv, ix); }
  const g = new THREE.BufferGeometry(); for (const [k, l, q] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(l, q)); g.setIndex(ix); return g;
}

/** Feuillage de l'oranger hors du mode réaliste : mêmes feuilles, découpées au pixel. */
export function feuillageOranger() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }); m.color.setRGB(1.5, 1.5, 1.5);
  m.onBeforeCompile = (s) => { s.vertexShader = 'varying vec2 vLong;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLong = uv;'); s.fragmentShader = 'varying vec2 vLong;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <map_fragment>', `${limbe()}\n if (vLong.x < 1.5 && diffuseColor.a < .5) discard;`); };
  m.customProgramCacheKey = () => 'oranger'; return m;
}
