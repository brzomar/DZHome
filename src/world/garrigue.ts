import * as THREE from 'three';
import { fbm, hash2, smoothstep } from '../core/math';
import { surRoche } from './falaises';
import type { Heightmap } from './heightmap';
import type { Arbuste } from './buissons';
import { buissonVrai, sauvages } from './vegetation';

/** Lentisque, ciste grisé, genêt sec, romarin, palmier nain : teintes appliquées à la même touffe photographiée. */
const ESPECES: [number, number, number][] = [[0.78, 0.95, 0.72], [0.9, 1, 0.78], [1.12, 1.08, 0.98], [1.5, 1.22, 0.62], [0.92, 1.02, 1.12]];
const T = 44;
type Plante = { p: [number, number, number]; t: number; cas: number; n?: number };
/** Essences de la planche : romarin, ciste, arbousier, nerprun, genêt ; les plus communes reviennent plus souvent. */
const ARBUSTES = [0, 1, 2, 3, 4, 0, 1, 3, 6, 5, 4, 3];

/** Garrigue du Murdjadjo : arbustes bas, touffes et blocs calcaires semés sur les pentes de Santa Cruz, par secteurs que l'on masque au loin. */
export function garrigue(hm: Heightmap, feuille: THREE.Material, sauvage: THREE.Material, roche: THREE.Material, pas: number, portee: number, herbes: number, libre: (x: number, z: number) => number, inscrire: (a: Arbuste) => void) {
  const lots = new Map<string, { b: { p: [number, number, number]; t: number }[]; c: [number, number, number][]; r: number[][]; s: Plante[]; h: Plante[] }>(), neuf = () => ({ b: [], c: [], r: [], s: [], h: [] }), mer = (hm.city.relief.mer ?? -1e9) + 3;
  const [X0, Z0, X1, Z1] = hm.city.nature.garrigue;
  for (let gx = X0; gx < X1; gx += pas) for (let gz = Z0; gz < Z1; gz += pas) {
    const a = hash2(gx, gz, 51), b = hash2(gx, gz, 52), c = hash2(gx, gz, 53), d = hash2(gx, gz, 54), x = gx + (a - 0.5) * pas * 1.5, z = gz + (b - 0.5) * pas * 1.5, p = hm.slope(x, z);
    if (hm.height(x, z) < mer) continue;
    const place = libre(x, z); if (place <= 0) continue;
    // Des bosquets serrés, puis des clairières : le vent et la roche décident.
    const n = fbm(x / 17, z / 17, 3, 95), dense = 0.66 + n * 1.7 + smoothstep(0.25, 0.9, p) * 0.3 - smoothstep(2, 4, p) * 0.35;
    // À-pic : quelques mètres au sol cachent des dizaines de mètres de paroi, où l'on accroche des touffes à toutes les hauteurs.
    if (p > 2.4) for (let i = 0, N = Math.min(9, Math.round(p * pas * 0.42)); i < N; i++) {
      const u = hash2(gx + i * 7, gz, 61), v = hash2(gx, gz + i * 5, 62), w = hash2(gx + i, gz - i, 63), X = gx + (u - 0.5) * pas, Z = gz + (v - 0.5) * pas; if (hm.slope(X, Z) < 1.6 || w > 0.34 + fbm(X / 13 + hm.height(X, Z) / 15, Z / 13, 3, 96) * 1.5) continue;
      const y = hm.height(X, Z), [sx, sy, sz] = surRoche(hm, X, Z), dx = hm.height(X - 2, Z) - hm.height(X + 2, Z), dz = hm.height(X, Z - 2) - hm.height(X, Z + 2), l = Math.hypot(dx, dz) || 1, t = 0.8 + w * 3.4 + u * 0.7, K = `${Math.floor(X / T)},${Math.floor(Z / T)}`; if (y < mer + 2) continue;
      if (!lots.has(K)) lots.set(K, neuf()); const L = lots.get(K)!, q = ESPECES[Math.floor(v * 2.99)], e = 0.8 + u * 0.36; L.b.push({ p: [sx + (dx / l) * t * 0.22, sy - t * 0.45, sz + (dz / l) * t * 0.22], t }); L.c.push([q[0] * e, q[1] * e, q[2] * e]);
    }
    // Entre les arbustes : graminées blondes ou vertes par plaques, et quelques fleurs près du sol.
    if (p < 1.5) for (let i = 0; i < herbes; i++) {
      const u = hash2(gx + i * 3.7, gz, 71), v = hash2(gx, gz + i * 2.9, 72), w = hash2(gx + i, gz + i, 73), X = gx + (u - 0.5) * pas * 1.2, Z = gz + (v - 0.5) * pas * 1.2, m = fbm(X / 11, Z / 11, 2, 97); if (w > 0.62 + m * 1.6 || libre(X, Z) <= 0) continue;
      const s = surRoche(hm, X, Z), K = `${Math.floor(X / T)},${Math.floor(Z / T)}`; if (!lots.has(K)) lots.set(K, neuf());
      const f = hash2(gx - i, gz, 74); lots.get(K)!.h.push({ p: s, t: (f > 0.94 ? 0.5 : 0.65) + u * 0.55, cas: f > 0.97 ? 7 : f > 0.92 ? 11 : m > 0.12 ? 10 : f > 0.45 ? 8 : 9 });
    }
    if (d > dense || p > 4) continue;
    const s = surRoche(hm, x, z), k = `${Math.floor(x / T)},${Math.floor(z / T)}`; if (!lots.has(k)) lots.set(k, neuf()); const l = lots.get(k)!;
    if (c > 0.965 && p < 0.6) { l.r.push([...s, 0.18 + a * a * 0.6, b]); continue; }
    const t = Math.min(place, 0.62 + c * c * 1.7 + Math.max(0, n) * 1.6), q = ESPECES[Math.floor(hash2(gx, gz, 55) * 0.999 * (t > 1.2 ? 2 : 5))], e = 0.82 + b * 0.36;
    if (hash2(gx, gz, 56) < 0.62) { l.s.push({ p: [s[0], s[1] - 0.06 * t, s[2]], t: t * 1.35, cas: ARBUSTES[Math.floor(hash2(gx, gz, 58) * 11.99)], n: t > 1 ? 3 : 2 }); continue; }
    l.b.push({ p: [s[0], s[1] - 0.1 * t, s[2]], t }); l.c.push([q[0] * e, q[1] * e, q[2] * e]);
  }
  for (const { b, c, s } of lots.values()) { b.forEach(({ p, t }, i) => inscrire({ x: p[0], y: p[1], z: p[2], t, cas: -1, ton: c[i] })); for (const { p, t, cas } of s) inscrire({ x: p[0], y: p[1], z: p[2], t, cas }); }
  const group = new THREE.Group(); group.name = 'garrigue';
  for (const [k, { b, c, r, s, h }] of lots) {
    const [i, j] = k.split(',').map(Number), g = new THREE.Group(); g.userData.centre = [(i + 0.5) * T, (j + 0.5) * T]; group.add(g);
    for (const [liste, proche] of [[s, false], [h, true]] as const) if (liste.length) { const o = sauvages(liste, i * 17 + j); o.computeBoundingSphere(); o.boundingSphere!.radius += 2.5; const m = new THREE.Mesh(o, sauvage); m.receiveShadow = true; m.userData.proche = proche; g.add(m); }
    if (b.length) {
      const o = buissonVrai(b, i * 31 + j), col = o.getAttribute('color'), par = col.count / b.length;
      for (let v = 0; v < col.count; v++) { const q = c[Math.floor(v / par)]; col.setXYZ(v, col.getX(v) * q[0], col.getY(v) * q[1], col.getZ(v) * q[2]); }
      o.computeBoundingSphere(); o.boundingSphere!.radius += 2.5; const m = new THREE.Mesh(o, feuille); m.receiveShadow = true; g.add(m);
    }
    if (r.length) {
      const pos: number[] = [], uv: number[] = [], col: number[] = [];
      for (const [x, y, z, t, h] of r) {
        const o = new THREE.IcosahedronGeometry(1, 1), p = o.getAttribute('position'), f = 0.55 + h * 0.4;
        for (let v = 0; v < p.count; v++) { const X = p.getX(v), Y = p.getY(v), Z = p.getZ(v), e = t * (0.78 + 0.42 * hash2(Math.round(X * 9) + x, Math.round(Y * 9 + Z * 31) + z, 57)); pos.push(x + X * e * 1.25, y + Y * e * f + t * 0.02, z + Z * e); uv.push(x / 7, z / 7); const l = 0.72 + 0.2 * (Y + 1) * 0.5 + h * 0.1; col.push(l * 0.86, l * 0.74, l * 0.58); }
      }
      const o = new THREE.BufferGeometry(); for (const [n, a, q] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3]] as const) o.setAttribute(n, new THREE.Float32BufferAttribute(a, q)); o.computeVertexNormals(); const m = new THREE.Mesh(o, roche); m.receiveShadow = true; g.add(m);
    }
  }
  return { group, suivre(o: { x: number; z: number }) { for (const g of group.children) { const d = Math.hypot(g.userData.centre[0] - o.x, g.userData.centre[1] - o.z); g.visible = d < portee + T * 0.7; for (const m of g.children) if (m.userData.proche) m.visible = d < portee * 0.17 + T * 0.7; } } };
}
