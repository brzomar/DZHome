import * as THREE from 'three';
import { clamp, fbm, noise2, smoothstep } from '../core/math';
import type { Heightmap } from './heightmap';

/** Où commence la paroi : rien sur les pentes que l'on gravit, tout dès que la roche se dresse. */
const paroi = (p: number) => smoothstep(0.75, 1.35, p);
/** Avancée de la roche devant le relief lissé : contreforts, bancs calcaires et failles, en mètres. */
export function saillie(hm: Heightmap, x: number, z: number, y = hm.height(x, z), p = hm.slope(x, z)) {
  const m = paroi(p) * (hm.retenue?.(x, z) ?? 1); if (!m) return 0;
  const eperon = 1 - Math.abs(fbm(x / 17, z / 17, 3, 611)) * 2.6, banc = y / 5.2 + noise2(x / 21, z / 21, 612) * 1.6, f = banc - Math.floor(banc), gradin = smoothstep(0, 0.22, f) * (1 - f * 0.75), casse = 1 - Math.abs(noise2(x / 4.6 + y / 9, z / 4.6 - y / 11, 613)) * 1.9;
  return m * (0.35 + Math.max(0, eperon) * 2.5 + gradin * 1.15 + casse * 0.95);
}

/** Point posé sur la roche redoublée, là où le relief est raide. */
export function surRoche(hm: Heightmap, x: number, z: number): [number, number, number] {
  const y = hm.height(x, z), p = hm.slope(x, z); if (p < 0.78) return [x, y, z];
  const m = paroi(p), dx = hm.height(x - 2, z) - hm.height(x + 2, z), dz = hm.height(x, z - 2) - hm.height(x, z + 2), l = Math.hypot(dx, dz) || 1, h = p / Math.hypot(1, p), d = saillie(hm, x, z, y, p) * m;
  return [x + (dx / l) * d * h, y + d * (1 - h), z + (dz / l) * d * h];
}

/** Parois rocheuses au-dessus de la ville : le relief de 8 m en 8 m y est trop lisse, on le redouble d'une vraie roche. */
export function falaises(hm: Heightmap, mat: THREE.Material, pas: number) {
  const [X0, Z0, X1, Z1] = hm.city.nature.falaises, nx = Math.ceil((X1 - X0) / pas), nz = Math.ceil((Z1 - Z0) / pas), num = new Int32Array((nx + 1) * (nz + 1)).fill(-1), pos: number[] = [], col: number[] = [], uv: number[] = [], ix: number[] = [], pente = new Float32Array(num.length), c = new THREE.Color(), [CLAIR, OCRE, GRIS] = hm.city.nature.roche.map((t) => new THREE.Color(t)), MAQUIS = new THREE.Color('#56683a'), mer = (hm.city.relief.mer ?? -1e9) + 1;
  const at = (i: number, j: number) => j * (nx + 1) + i;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * pas, z = Z0 + j * pas; pente[at(i, j)] = Math.abs(x) > hm.halfX - 2 || hm.height(x, z) < mer ? 0 : hm.slope(x, z); }
  const sommet = (i: number, j: number) => {
    const k = at(i, j); if (num[k] >= 0) return num[k];
    const x = X0 + i * pas, z = Z0 + j * pas, y = hm.height(x, z), p = pente[k], m = paroi(p) * smoothstep(0, 0.12, hm.retenue?.(x, z) ?? 1), dx = hm.height(x - 2, z) - hm.height(x + 2, z), dz = hm.height(x, z - 2) - hm.height(x, z + 2), l = Math.hypot(dx, dz) || 1, a = saillie(hm, x, z, y, p), h = p / Math.hypot(1, p), d = a * m - 0.7 * (1 - m);
    pos.push(x + (dx / l) * d * h, y + d * (1 - h) - 0.2 * (1 - m), z + (dz / l) * d * h); uv.push(x / 7, z / 7);
    // Bancs clairs en saillie, creux sombres, et maquis là où la terre tient.
    const n = fbm(x / 30, z / 30 + y / 40, 3, 614), v = fbm(x / 11, z / 11, 3, 615);
    c.copy(CLAIR).lerp(OCRE, smoothstep(-0.25, 0.3, n)).lerp(GRIS, smoothstep(0.05, 0.4, -n + v * 0.4) * 0.7).multiplyScalar(0.62 + clamp(a / 4.2, 0, 1) * 0.62);
    c.lerp(MAQUIS, smoothstep(-0.16, 0.08, v + Math.max(-0.12, (2.9 - p) * 0.14)) * 0.92); col.push(c.r, c.g, c.b);
    return (num[k] = pos.length / 3 - 1);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (Math.max(pente[at(i, j)], pente[at(i + 1, j)], pente[at(i, j + 1)], pente[at(i + 1, j + 1)]) < 0.78) continue;
    const a = sommet(i, j), b = sommet(i + 1, j), d = sommet(i, j + 1), e = sommet(i + 1, j + 1); ix.push(...((i + j) % 2 ? [a, d, b, b, d, e] : [a, d, e, a, e, b]));
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['color', col, 3], ['uv', uv, 2]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(ix); g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat); o.name = 'falaises'; o.receiveShadow = true; o.visible = false; return o;
}
