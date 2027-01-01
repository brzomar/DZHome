import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, hash2, rng } from '../core/math';
import type { Heightmap } from './heightmap';
import { feuillageOranger, oranger, troncOranger } from './oranger';
import { charpente, tube, type Essence } from './arbres';
import { leafTex } from './textures';
import { saillie } from './falaises';

export type Blocked = (x: number, z: number, margin: number) => boolean;
export type Kind = 'olive' | 'cypres' | 'pin' | 'feuillu' | 'palmier' | 'washingtonia' | 'oranger' | 'buisson';
/** Les deux palmiers : le Phoenix aux longues plumes, le Washingtonia aux éventails. */
export const estPalmier = (k: Kind) => k === 'palmier' || k === 'washingtonia';
export const wind = { value: 0 };

function sway(mat: THREE.Material, amp: string, nearFade = false) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      vec3 wp = instanceMatrix[3].xyz;
      float w = sin(uWind * 1.4 + wp.x * .13 + wp.z * .1 + position.y * .6) + .5 * sin(uWind * 3.1 + position.x * 2. + wp.x);
      transformed.xz += w * ${amp};
      ${nearFade ? 'transformed *= smoothstep(1.0, 2.6, distance(cameraPosition, wp));' : ''}`);
    // Les feuilles gardent une normale « en boule », sans face arrière sombre.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
}

export { sway as brise };
/** Folioles fines : bords adoucis, et couverture conservée quand la palme s'éloigne, sans quoi elle se viderait. */
function palmes(mat: THREE.MeshStandardMaterial) {
  const avant = mat.onBeforeCompile; mat.alphaToCoverage = true; mat.alphaTest = 0.36;
  mat.onBeforeCompile = (s, r) => { avant(s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    vec2 finP = max(fwidth(vMapUv), vec2(1e-6)) * vec2(512., 1024.); diffuseColor.a *= 1. + max(0., .5 * log2(dot(finP, finP))) * .3;`); };
  mat.customProgramCacheKey = () => 'palmes';
}

/** Feuillage : cartes de feuilles réparties sur des masses arrondies. */
function foliage(blobs: [number, number, number, number, number][], cards: number, size: number, seed: number) {
  const r = rng(seed), geos: THREE.BufferGeometry[] = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [bx, by, bz, rad, ry] of blobs) for (let i = 0; i < cards; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, k = Math.sqrt(1 - u * u);
    const n = new THREE.Vector3(Math.cos(a) * k, u, Math.sin(a) * k);
    const d = 0.55 + r() * 0.45;
    const g = new THREE.PlaneGeometry(1, 1);
    const s = size * (0.75 + r() * 0.5);
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(bx + n.x * rad * d, by + n.y * ry * d, bz + n.z * rad * d),
      q.setFromEuler(e.set((r() - 0.5) * 1.6, r() * Math.PI, (r() - 0.5) * 1.2)), new THREE.Vector3(s, s, s)));
    const nor = g.getAttribute('normal') as THREE.BufferAttribute, shade = 0.55 + 0.45 * ((n.y * d + 1) / 2) * (0.6 + 0.4 * d);
    const col = new Float32Array(12).fill(shade);
    for (let v = 0; v < 4; v++) nor.setXYZ(v, n.x, n.y * 0.8 + 0.35, n.z);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
  }
  return mergeGeometries(geos);
}

function trunk(h: number, r0: number, r1: number, branches: number, seed: number) {
  const r = rng(seed), geos: THREE.BufferGeometry[] = [];
  const main = new THREE.CylinderGeometry(r1, r0, h, 8, 4);
  main.translate(0, h / 2, 0);
  const p = main.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = Math.sin(y * 2.4 + seed) * r0 * 0.45 * (y / h);
    p.setX(i, p.getX(i) * (1 + 0.22 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3 + y)) + k);
  }
  geos.push(main);
  for (let i = 0; i < branches; i++) {
    const g = new THREE.CylinderGeometry(r1 * 0.25, r1 * 0.75, h * 0.9, 5);
    g.translate(0, h * 0.45, 0); g.rotateZ(0.5 + r() * 0.5); g.rotateY((i / branches) * 6.28 + r()); g.translate(0, h * 0.86, 0);
    geos.push(g);
  }
  const m = mergeGeometries(geos);
  m.computeVertexNormals();
  return m;
}

/** `loin` : silhouette allégée pour les arbres distants. */
const KINDS: Record<Kind, (loin: boolean) => { leaf: THREE.BufferGeometry; wood: THREE.BufferGeometry; radius: number }> = {
  olive: (k) => ({
    leaf: foliage([[0, 3.5, 0, 1.7, 1.3], [1.4, 3, 0.5, 1.25, 1], [-1.2, 3.1, 0.8, 1.3, 1], [0.1, 3, -1.4, 1.3, 1]], k ? 6 : 24, k ? 2.3 : 1.25, 5),
    wood: trunk(2, 0.42, 0.26, 4, 2), radius: 0.4,
  }),
  cypres: (k) => ({
    leaf: foliage([[0, 1.6, 0, 0.72, 1.1], [0, 2.9, 0, 0.86, 1.4], [0, 4.3, 0, 0.88, 1.5], [0, 5.7, 0, 0.8, 1.5], [0, 7.1, 0, 0.66, 1.5], [0, 8.5, 0, 0.48, 1.5], [0, 9.8, 0, 0.28, 1.4], [0, 10.9, 0, 0.08, 1]], k ? 6 : 22, k ? 1.5 : 0.85, 7),
    wood: trunk(2, 0.24, 0.18, 0, 3), radius: 0.3,
  }),
  pin: (k) => ({
    leaf: foliage([[0, 7, 0, 2.2, 1.2], [1.9, 6.2, 0.8, 1.5, 0.9], [-1.7, 6, -0.6, 1.6, 0.9], [0.2, 5.2, 1.7, 1.3, 0.8], [0, 8.3, 0, 1.3, 0.9]], k ? 6 : 22, k ? 2.8 : 1.6, 9),
    wood: trunk(5.2, 0.3, 0.15, 0, 5), radius: 0.32,
  }),
  feuillu: (k) => ({
    leaf: foliage([[0, 4.6, 0, 2.1, 1.7], [1.5, 4, 0.7, 1.6, 1.3], [-1.4, 4.1, 0.5, 1.6, 1.3], [0.2, 4, -1.6, 1.6, 1.3], [0, 6, 0, 1.4, 1.1]], k ? 6 : 24, k ? 2.6 : 1.45, 12),
    wood: trunk(2.5, 0.3, 0.2, 4, 6), radius: 0.34,
  }),
  oranger: (k) => ({ leaf: oranger(k ? 0 : 1), wood: troncOranger(1), radius: 0.12 }),
  buisson: (k) => ({ leaf: foliage([[0, 0.7, 0, 1.3, 0.95], [1.1, 0.5, 0.5, 0.95, 0.7], [-0.9, 0.55, -0.6, 1, 0.8]], k ? 6 : 20, k ? 1.7 : 0.95, 17), wood: trunk(0.7, 0.08, 0.05, 3, 9), radius: 0.12 }),
  palmier: (k) => ({ leaf: palm(k), wood: stipe(), radius: 0.3 }),
  washingtonia: (k) => ({ leaf: eventails(k), wood: stipeFin(), radius: 0.24 }),
};

const HAUT = 8.3;
/** Couronne de palmier : palmes dressées au cœur, arquées puis retombantes sur les bords, et quelques palmes sèches contre le tronc. Les folioles pendent de part et d'autre de la nervure. */
function palm(loin = false) {
  const r = rng(21), geos: THREE.BufferGeometry[] = [], n = loin ? 22 : 46, seches = loin ? 3 : 7, N = loin ? 4 : 9, C = loin ? 1 : 2, centre = new THREE.Vector3(0, HAUT - 0.5, 0), v = new THREE.Vector3(), teinte = new THREE.Color();
  for (let i = 0; i < n + seches; i++) {
    const seche = i >= n, k = seche ? 1 : i / (n - 1), long = seche ? 1.7 + r() * 0.5 : (2.7 + Math.sin(k * Math.PI) * 0.95) * (0.9 + r() * 0.2), a0 = seche ? -0.85 - r() * 0.3 : 1.42 - k * 1.55 + (r() - 0.5) * 0.22, chute = seche ? 0.55 : 0.75 + k * 0.75 + r() * 0.4, tour = i * 2.39996 + (r() - 0.5) * 0.35, vrille = (r() - 0.5) * 0.7, large = (seche ? 0.34 : 0.74) * (loin ? 1.3 : 1);
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], ix: number[] = []; let x = 0.1, y = 0;
    for (let j = 0; j <= N; j++) {
      const t = j / N, a = a0 - chute * Math.pow(t, 1.25) * 1.25, pend = 0.25 + t * 0.55 + (seche ? 0.7 : k * 0.25);
      if (j) { x += (Math.cos(a) * long) / N; y += (Math.sin(a) * long) / N; }
      for (let q = -C; q <= C; q++) {
        const u = (q / C) * Math.min(1, 0.16 + t * 3.5, 0.34 + (1 - t) * 2.6), m = Math.abs(u) * large, cote = Math.sign(u), incl = pend * (0.7 + 0.5 * Math.abs(u)), bas = -Math.sin(incl) * m, ecart = cote * Math.cos(incl) * m, tw = vrille * t;
        // Le creux de la palme s'oriente selon sa pente ; elle se vrille un peu vers le bout.
        const e2 = ecart * Math.cos(tw) - bas * Math.sin(tw), b2 = ecart * Math.sin(tw) + bas * Math.cos(tw);
        v.set(x - Math.sin(a) * b2, HAUT + y + Math.cos(a) * b2, e2).applyAxisAngle(new THREE.Vector3(0, 1, 0), tour); pos.push(v.x, v.y, v.z);
        v.sub(centre).normalize().multiplyScalar(0.75); v.y += 0.55; v.normalize(); nor.push(v.x, v.y, v.z); uv.push(u * 0.5 + 0.5, t);
        // Cœur sombre, bouts dorés ; les palmes du bas jaunissent, les sèches sont brunes.
        const clair = (0.5 + 0.5 * Math.min(1, t * 1.5)) * (1.08 - k * 0.22) * (0.88 + 0.12 * Math.abs(u)); if (seche) teinte.setRGB(1.25, 0.78, 0.5).multiplyScalar(0.62 + t * 0.2); else teinte.setRGB(0.92 + k * k * 0.34, 1, 0.85 - k * k * 0.3).multiplyScalar(clair * clair * 1.12);
        col.push(teinte.r, teinte.g, teinte.b);
        if (j < N && q < C) { const o = j * (2 * C + 1) + q + C, d = o + 2 * C + 1; ix.push(o, o + 1, d, o + 1, d + 1, d); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); geos.push(g);
  }
  // Une palme verte sur trois passe en fin de liste : le téléphone s'arrête avant elle.
  const vertes = geos.slice(0, n), plus = vertes.filter((_, i) => i % 3 === 2), tout = mergeGeometries([...vertes.filter((_, i) => i % 3 !== 2), ...geos.slice(n), ...plus]);
  tout.userData.allege = tout.index!.count - plus.length * plus[0].index!.count;
  return tout;
}
/** Stipe élancé : pied évasé, anneaux des anciennes palmes, légère courbe, et bases de palmes coupées sous la couronne. */
function stipe() {
  const g = new THREE.CylinderGeometry(1, 1, HAUT, 10, 34), p = g.getAttribute('position'), geos: THREE.BufferGeometry[] = [], r = rng(8), courbe = (y: number) => Math.sin((y / HAUT) * Math.PI) * 0.13;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + HAUT / 2, t = y / HAUT, e = (0.185 + 0.13 * Math.exp(-y * 0.75) + 0.035 * Math.max(0, t - 0.85) / 0.15) * (Math.round(t * 34) % 2 ? 1.035 : 0.975); p.setXYZ(i, p.getX(i) * e + courbe(y), y, p.getZ(i) * e); }
  g.computeVertexNormals(); geos.push(g);
  for (let i = 0; i < 22; i++) { const h = 0.4 + r() * 0.2, c = new THREE.CylinderGeometry(0.025, 0.075, h, 4, 1).scale(1.3, 1, 0.6).translate(0, h / 2, 0).rotateZ(-0.35 - r() * 0.35).translate(0.14, HAUT - 0.95 + (i / 22) * 0.9, 0).rotateY(i * 2.4); geos.push(c); }
  return mergeGeometries(geos);
}

const HAUT_W = 11;
/** Couronne de Washingtonia : éventails plissés au bout de longs pétioles, pointes retombantes, et jupe de feuilles sèches plaquée sous la tête. */
function eventails(loin = false) {
  const r = rng(63), geos: THREE.BufferGeometry[] = [], n = loin ? 18 : 33, seches = loin ? 8 : 24, C = loin ? 1 : 3, N = loin ? 2 : 4, centre = new THREE.Vector3(0, HAUT_W - 0.3, 0), v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), teinte = new THREE.Color();
  for (let i = 0; i < n + seches; i++) {
    const seche = i >= n, k = seche ? (i - n) / seches : i / (n - 1), a = seche ? -1.18 - r() * 0.3 : 1.45 - k * 1.75 + (r() - 0.5) * 0.25, tige = seche ? 0.35 + r() * 0.25 : (0.95 + Math.sin(k * Math.PI) * 0.55) * (0.85 + r() * 0.35), R = (seche ? 0.62 : 0.98) * (0.9 + r() * 0.25) * (loin ? 1.12 : 1), tour = i * 2.39996 + (r() - 0.5) * 0.4, tw = (r() - 0.5) * (seche ? 0.5 : 0.8), y0 = HAUT_W - (seche ? 0.25 + k * 1.9 : 0.05), pli = seche ? 0.75 : 0.28 + r() * 0.2, chute = seche ? 0.25 : 0.35 + k * 0.5;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], ix: number[] = [], x0 = 0.1 + Math.cos(a) * tige, yt = y0 + Math.sin(a) * tige - 0.04;
    const point = (x: number, y: number, z: number, U: number, W: number, clair: number) => { v.set(x, y, z).applyAxisAngle(Y, tour); pos.push(v.x, v.y, v.z); v.sub(centre).normalize().multiplyScalar(0.75); v.y += 0.55; v.normalize(); nor.push(v.x, v.y, v.z); uv.push(U, W); if (seche) teinte.setRGB(2.3, 1.12, 0.8).multiplyScalar(clair * (0.6 - k * 0.14)); else teinte.setRGB(0.86 + k * k * 0.3, 1, 0.9 - k * k * 0.25).multiplyScalar(clair * (1.05 - k * 0.25)); col.push(teinte.r, teinte.g, teinte.b); };
    // Limbe : le moyeu est au bout du pétiole ; les bords se relèvent en gouttière et les pointes pendent.
    for (let j = 0; j <= N; j++) for (let q = -C; q <= C; q++) {
      const s = (q / C) * 1.02, t = -0.45 + (j / N) * 1.5, d = Math.hypot(s, t), creux = Math.abs(s) * pli - Math.max(0, d - 0.5) ** 2 * chute * 1.5, lat = s * Math.cos(pli * 0.7), z = (lat * Math.cos(tw) - creux * Math.sin(tw)) * R, h = (lat * Math.sin(tw) + creux * Math.cos(tw)) * R, p = a - Math.max(0, t) * chute * 0.6;
      point(x0 + Math.cos(p) * t * R - Math.sin(a) * h, yt + Math.sin(p) * t * R + Math.cos(a) * h, z, 0.5 + s * 0.47, 0.32 + t * 0.47 * 1.3, 0.3 + 0.8 * Math.min(1, d));
      if (j < N && q < C) { const o = j * (2 * C + 1) + q + C, e = o + 2 * C + 1; ix.push(o, o + 1, e, o + 1, e + 1, e); }
    }
    // Pétiole, lu dans la bande pleine au bas de l'image.
    const o = pos.length / 3; for (const [x, y] of [[0.06, y0], [x0, yt]]) for (const s of [-1, 1]) point(x, y, s * 0.022, 0.5 + s * 0.02, 0.02, 0.9); ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); geos.push(g);
  }
  const vertes = geos.slice(0, n), plus = vertes.filter((_, i) => i % 3 === 2), tout = mergeGeometries([...vertes.filter((_, i) => i % 3 !== 2), ...geos.slice(n), ...plus]);
  tout.userData.allege = tout.index!.count - plus.length * plus[0].index!.count; return tout;
}
/** Stipe de Washingtonia : haut et mince, pied renflé, anneaux serrés et peu marqués. */
function stipeFin() {
  const g = new THREE.CylinderGeometry(1, 1, HAUT_W, 12, 48), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + HAUT_W / 2, t = y / HAUT_W, e = (0.13 + 0.05 * (1 - t) + 0.13 * Math.exp(-y * 1.1)) * (Math.round(t * 48) % 2 ? 1.018 : 0.985); p.setXYZ(i, p.getX(i) * e + Math.sin(t * Math.PI) * 0.1, y, p.getZ(i) * e); }
  g.computeVertexNormals(); return g;
}

/** Case de l'atlas de plantes photographiées, 4 × 4 : colonne et rangée depuis le haut. */
const CASES: Partial<Record<Kind, [number, number[]]>> = { pin: [0, [0, 1]], feuillu: [1, [2]], olive: [1, [3]], buisson: [2, []] };
/** Cartes de feuillage toujours tournées vers l'œil : centre, coin, puis normale « en boule ». */
function touffes(l: { p: [number, number, number]; t: number; h?: number; cas: [number, number]; roule: number; clair: number; ton?: number[]; n: [number, number, number] }[]) {
  const pos: number[] = [], coin: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], ix: number[] = [];
  l.forEach((c, i) => { const s = Math.sin(c.roule), k = Math.cos(c.roule), d = Math.hypot(...c.n) || 1; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = (a * c.t) / 2, y = (b * (c.h ?? c.t)) / 2; pos.push(...c.p); coin.push(x * k - y * s, x * s + y * k); nor.push(...c.n.map((e) => e / d)); uv.push((c.cas[0] + 0.5 + a * 0.496) / 4, 1 - (c.cas[1] + 0.5 - b * 0.496) / 4); col.push(...(c.ton ?? [1, 1, 1]).map((e) => e * c.clair)); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); for (const [n, a, q] of [['position', pos, 3], ['aCoin', coin, 2], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(n, new THREE.Float32BufferAttribute(a, q)); g.setIndex(ix); return g;
}
/** Buisson isolé, posé en `p` : plusieurs plants vus de face, serrés les uns contre les autres. */
export function buissonVrai(l: { p: [number, number, number]; t: number }[], graine = 5) {
  const r = rng(graine); return touffes(l.flatMap(({ p, t }) => [0, 1, 2].map((i) => { const a = i * 2.1 + r() * 2, d = t * 0.3, e = t * (0.8 + r() * 0.35) * (i ? 0.8 : 1); return { p: [p[0] + Math.cos(a) * d, p[1] + e * 0.44, p[2] + Math.sin(a) * d] as [number, number, number], t: e * 1.15, h: e, cas: [Math.floor(r() * 4), 2] as [number, number], roule: 0, clair: 0.8 + r() * 0.3, n: [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4] as [number, number, number] }; })));
}
/** Planche garrigue-1 : hauteur sur largeur de chaque case, rangée par rangée (arbustes, arbustes, herbes et fleurs, gazon). */
const ELANCE = [0.47, 0.54, 0.82, 0.51, 0.71, 0.77, 0.52, 0.41, 0.62, 0.73, 0.66, 0.66, 0.26, 0.27, 0.31, 0.32];
/** Correction de teinte des cases photographiées trop sombres : romarin gris-vert, ciste, genêt. */
const TONS: Record<number, number[]> = { 0: [2, 2.75, 2.7], 1: [1.8, 2.5, 2.1], 2: [1.15, 1.35, 1.1], 4: [1.45, 1.75, 1.35], 5: [0.72, 0.8, 0.7], 6: [1.5, 1.75, 1], 8: [0.92, 1.08, 1.3], 9: [0.86, 1.08, 1.45] };
/** Plantes sauvages photographiées : `t` est la largeur, `cas` le rang dans la planche, `n` le nombre de plants serrés. */
export function sauvages(l: { p: [number, number, number]; t: number; cas: number; n?: number; clair?: number }[], graine = 9) {
  const r = rng(graine); return touffes(l.flatMap(({ p, t, cas, n = 1, clair = 1 }) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + r() * 2, d = n > 1 ? t * 0.24 : 0, e = t * (i ? 0.78 : 1) * (0.9 + r() * 0.2), h = e * ELANCE[cas] * (0.9 + r() * 0.25) * (cas < 4 ? 1.35 : cas > 11 ? 1.7 : 1); return { p: [p[0] + Math.cos(a) * d, p[1] + h * 0.42, p[2] + Math.sin(a) * d] as [number, number, number], t: e, h, cas: [cas % 4, Math.floor(cas / 4)] as [number, number], roule: 0, ton: TONS[cas], clair: clair * (0.82 + r() * 0.32), n: [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35] as [number, number, number] }; })));
}
/** Arbre réaliste : bois ramifié, touffes photographiées, et silhouette d'une seule carte pour le lointain. */
function arbreVrai(k: Kind, variante: number, fin: boolean) {
  if (k === 'buisson') return { leaf: buissonVrai([{ p: [0, 0, 0], t: 1.9 }], 5 + variante), wood: new THREE.BufferGeometry(), loin: buissonVrai([{ p: [0, 0, 0], t: 1.9 }], 5 + variante) };
  const c = charpente(k as Essence, 1 + variante), r = rng(40 + variante), [rang, sil] = CASES[k]!, cy = c.touffes.reduce((s, t) => s + t[1], 0) / c.touffes.length, y0 = Math.min(...c.touffes.map((t) => t[1])), y1 = Math.max(...c.touffes.map((t) => t[1]));
  // Le pin d'Alep porte beaucoup de petites touffes serrées plutôt que quelques grosses boules.
  const semis = k !== 'pin' ? c.touffes.filter((_, i) => fin || i % 3 !== 1) : c.touffes.flatMap(([x, y, z, t, u]) => Array.from({ length: fin ? 3 : 2 }, (_, i): typeof c.touffes[number] => { const a = r() * 6.28, d = t * (0.2 + r() * 0.34); return [x + Math.cos(a) * d, y + (r() - 0.35) * t * 0.42, z + Math.sin(a) * d, t * (fin ? 0.66 : 0.78) * (0.8 + r() * 0.4), u * (i ? 0.9 : 1)]; }));
  const l = semis.map(([x, y, z, t, creux]) => ({ p: [x, y, z] as [number, number, number], t: t * (fin || k === 'pin' ? 1 : 1.2), cas: [Math.floor(r() * 4), rang] as [number, number], roule: (r() - 0.5) * (k === 'pin' ? 1.7 : 0.9), clair: (0.5 + 0.5 * creux) * (0.72 + 0.38 * ((y - y0) / (y1 - y0))) * (0.9 + r() * 0.2), n: [x, (y - cy) * 1.1 + c.large * 0.45, z] as [number, number, number] }));
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], ix: number[] = []; for (const b of c.bois) { const e = b[0][3]; if (!fin && e < 0.035) continue; tube(b, e > 0.12 ? 9 : e > 0.05 ? 5 : 3, pos, nor, uv, ix); }
  const wood = new THREE.BufferGeometry(); wood.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wood.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); wood.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wood.setIndex(ix);
  const T = Math.max(c.haut / 2, c.large) * 2.04;
  return { leaf: touffes(l), wood, loin: touffes([{ p: [0, T / 2, 0], t: T, cas: [sil[variante % sil.length], 3], roule: 0, clair: 1, n: [0, 1, 0] }]) };
}
/** Tourne chaque carte vers l'œil, puis laisse le vent la balancer. */
export function face(mat: THREE.Material, vent = '.006') {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = 'uniform float uWind; attribute vec2 aCoin;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      #ifdef USE_INSTANCING
        mat3 rotF = mat3(instanceMatrix); vec3 lieuF = instanceMatrix[3].xyz; float brasF = position.y;
      #else
        mat3 rotF = mat3(1.); vec3 lieuF = position; float brasF = max(0., aCoin.y); // et non l'altitude, qui ferait glisser les buissons de la montagne
      #endif
      vec3 coteF = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), hautF = normalize(mix(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), vec3(0., 1., 0.), .55));
      float eF = dot(rotF[1], rotF[1]), wF = sin(uWind * 1.3 + lieuF.x * .13 + position.x) + .5 * sin(uWind * 2.7 + position.z * 1.7 + lieuF.z);
      transformed += transpose(mat3(modelMatrix) * rotF) * (coteF * aCoin.x + hautF * (aCoin.y + wF * .02)) / sqrt(eF) * smoothstep(.7, 2., distance(cameraPosition, (modelMatrix * vec4(rotF * position + (lieuF == position ? vec3(0.) : lieuF), 1.)).xyz));
      transformed.xz += wF * brasF * ${vent};`);
    // La couverture se conserve quand la carte s'éloigne.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <map_fragment>', `diffuseColor *= texture2D(map, vMapUv, -1.1);
      vec2 finF = max(fwidth(vMapUv), vec2(1e-6)) * 1024.; diffuseColor.a *= 1. + max(0., .5 * log2(dot(finF, finF))) * .03;
      #ifdef ALPHA_TO_COVERAGE
        diffuseColor.a = clamp((diffuseColor.a - .5) / max(fwidth(diffuseColor.a), .02) * .8 + .5, 0., 1.);
      #endif
      diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.3)) * 1.7;`);
  };
}

export interface TreeSpot { x: number; y: number; z: number; r: number }

const VIDE = new THREE.BufferGeometry(), /** Vert sombre des pins d'Alep au-dessus de la mer. */ MARITIME = new THREE.Color().setRGB(0.5, 0.66, 0.6);
export class Vegetation {
  readonly group = new THREE.Group();
  readonly trunks: TreeSpot[] = [];
  private especes: { kind: Kind; variante: number; /** Rang du premier arbre réservé au mode réaliste. */ plus: number; list: { x: number; z: number }[]; mats: Float32Array; teintes: Float32Array; pres: THREE.InstancedMesh[]; loin: THREE.InstancedMesh[] }[] = [];
  private vrais = false;
  private rangeEn = { x: 1e9, z: 1e9, cle: '' };
  private grass?: THREE.InstancedMesh;
  private grassAt = new THREE.Vector2(1e9, 1e9);
  private grassRadius = 0;
  private paille = '#ffffff';
  /** Les palmes se recouvrent beaucoup : sur téléphone, il y en a moins et leur version détaillée s'arrête plus près. */
  private palmes = 1;
  allegerPalmes() {
    this.palmes = 0.5;
    for (const e of this.especes) if (estPalmier(e.kind)) for (const o of [e.pres[0], e.loin[0]]) o.geometry.setDrawRange(0, o.geometry.userData.allege);
  }

  constructor(private hm: Heightmap, private blocked: Blocked, planted: { x: number; z: number; kind: Kind; s?: number; y?: number }[]) {
    const spots: Record<Kind, { x: number; z: number; s: number; a: number; y?: number }[]> = { buisson: [], olive: [], cypres: [], pin: [], feuillu: [], palmier: [], washingtonia: [], oranger: [] };
    for (const p of planted) spots[p.kind].push({ x: p.x, z: p.z, s: p.s ?? 1, a: hash2(p.x, p.z) * 6.28, y: p.y });

    const step = 13;
    for (let gx = -hm.halfX + 20; gx < hm.halfX - 20; gx += step) for (let gz = -hm.halfZ + 20; gz < hm.halfZ - 20; gz += step) {
      const h = hash2(gx, gz, 1), h2 = hash2(gx, gz, 2), h3 = hash2(gx, gz, 3);
      const forest = fbm(gx / 170, gz / 170, 3, 201);
      const { relief } = hm.city, south = relief.pinede(gx, gz);
      if (relief.mer !== undefined && hm.height(gx, gz) < relief.mer + 3) continue;
      const lush = !!relief.humide?.(gx, gz) && Math.abs(gx - 224) < 68, urban = hm.urban(gx, gz);
      const kind: Kind = lush ? 'feuillu' : south ? 'pin' : urban > 0.3 && h3 > 0.6 ? 'feuillu' : h3 > 0.965 ? 'cypres' : 'olive';
      const p = lush ? 0.85 : urban > 0.3 ? 0.3 : south ? 0.42 + forest * 0.6 : forest > 0.02 ? 0.62 : 0.05;
      if (h > p) continue;
      // Les oliveraies sont plantées en rangs réguliers, la pinède non.
      const jit = south ? 11 : 3.5;
      const x = gx + (h2 - 0.5) * jit, z = gz + (h3 - 0.5) * jit;
      if (hm.distToRoad(x, z) < 5 || hm.slope(x, z) > (lush ? 1.25 : 0.75) || blocked(x, z, 4)) continue;
      spots[kind].push({ x, z, s: 0.75 + h2 * 0.55, a: h3 * 6.28 });
    }

    // Pinède du Murdjadjo : des silhouettes très légères, montrées seulement avec les arbres photographiés.
    const base = spots.pin.length, { hauteur } = hm.city.relief, nappe = (i: number, j: number) => hauteur(i * 100, j * 100);
    /** Hauteur du relief lointain, tel qu'il est dessiné : une maille de 100 m. */
    const lointain = (x: number, z: number) => { const i = Math.floor(x / 100), j = Math.floor(z / 100), u = x / 100 - i, v = z / 100 - j, b = nappe(i + 1, j), c = nappe(i, j + 1); return u + v < 1 ? nappe(i, j) * (1 - u - v) + b * u + c * v : nappe(i + 1, j + 1) * (u + v - 1) + b * (1 - v) + c * (1 - u); };
    if (hm.city.relief.mer !== undefined) for (let gx = -1500; gx < -120; gx += gx < -520 ? 15 : 8.5) for (let gz = -520; gz < 640; gz += gx < -520 ? 15 : 8.5) {
      const a = hash2(gx, gz, 21), c = hash2(gx, gz, 22), x = gx + (a - 0.5) * 11, z = gz + (c - 0.5) * 11, f = fbm(x / 95, z / 95, 3, 77);
      if (hash2(gx, gz, 23) > 0.74 + f * 1.5 || !hm.city.relief.pinede(x, z) || (gx < 40 - hm.halfX ? lointain(x, z) : hm.height(x, z)) < hm.city.relief.mer + 5 || hm.slope(x, z) > 1.25 || blocked(x, z, 5) || hm.distToRoad(x, z) < 6 || (Math.abs(x) < hm.halfX - 20 && spots.pin.some((p) => Math.abs(p.x - x) < 4 && Math.abs(p.z - z) < 4))) continue;
      spots.pin.push({ x, z, s: (0.55 + c * 0.55) * (gx < -520 ? 1.35 : 1), a: a * 6.28, ...(x < 1 - hm.halfX ? { y: lointain(x, z) - 0.6 } : {}) });
    }
    // Falaises : lentisques et genévriers accrochés dans la roche, plus serrés en bas et le long des failles.
    const baseB = spots.buisson.length;
    if (hm.city.relief.mer !== undefined) for (let gx = -420; gx < -90; gx += 3.6) for (let gz = -160; gz < 260; gz += 3.6) {
      const a = hash2(gx, gz, 31), c = hash2(gx, gz, 32), x = gx + (a - 0.5) * 4, z = gz + (c - 0.5) * 4, p = hm.slope(x, z); if (p < 0.85 || p > 4.6 || hm.height(x, z) < hm.city.relief.mer + 4) continue;
      if (hash2(gx, gz, 33) > 0.62 + fbm(x / 22, z / 22, 3, 91) * 1.7 || blocked(x, z, 2) || hm.distToRoad(x, z) < 4) continue;
      // Décalé vers le vide : la touffe pousse devant la paroi, pas dedans.
      const s = 0.9 + c * c * 1.8, dx = hm.height(x - 2, z) - hm.height(x + 2, z), dz = hm.height(x, z - 2) - hm.height(x, z + 2), n = Math.hypot(dx, dz) || 1, e = Math.min(1, p / 2) * 0.62 * s + saillie(hm, x, z) * 0.8;
      spots.buisson.push({ x: x + (dx / n) * e, z: z + (dz / n) * e, s, a: a * 6.28, y: hm.height(x, z) - 0.55 * s });
    }
    const bark = new THREE.MeshStandardMaterial({ color: '#6f5b48', roughness: 1 });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
    for (const [kind, variante] of (Object.keys(spots) as Kind[]).flatMap((k): [Kind, number][] => (k === 'pin' ? [[k, 0], [k, 1]] : [[k, 0]]))) {
      const list = kind === 'pin' ? spots.pin.filter((_, i) => i % 2 === variante) : spots[kind], n = list.length;
      if (!n) continue;
      const { leaf, wood, radius } = KINDS[kind](false), futLoin = kind === 'oranger' ? troncOranger(0) : kind === 'palmier' ? new THREE.CylinderGeometry(0.19, 0.23, HAUT, 6, 1, true).translate(0.06, HAUT / 2, 0) : kind === 'washingtonia' ? new THREE.CylinderGeometry(0.14, 0.2, HAUT_W, 6, 1, true).translate(0.05, HAUT_W / 2, 0) : new THREE.CylinderGeometry(radius * 0.6, radius, 3, 5, 1, true).translate(0, 1.5, 0);
      const mat = kind === 'oranger' ? feuillageOranger() : new THREE.MeshStandardMaterial({ map: leafTex(kind), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.95 });
      if (kind !== 'oranger') sway(mat, 'position.y * .006'); if (estPalmier(kind)) palmes(mat);
      const mats = new Float32Array(n * 16), teintes = new Float32Array(n * 3);
      list.forEach((s, i) => {
        const y = s.y ?? hm.height(s.x, s.z) - 0.12;
        m.compose(new THREE.Vector3(s.x, y, s.z), q.setFromAxisAngle(Y, s.a), new THREE.Vector3(s.s, s.s * (0.9 + hash2(s.x, s.z, 8) * 0.25), s.s)).toArray(mats, i * 16);
        const l = 0.82 + hash2(s.x, s.z, 9) * 0.36;
        tint.setRGB(l * 1.04, l, l * 0.92); if (kind === 'pin' && hm.city.relief.mer !== undefined) tint.multiply(MARITIME); tint.toArray(teintes, i * 3);
        if (kind === 'buisson' ? i < baseB : kind !== 'pin' || i < Math.ceil((base - variante) / 2)) this.trunks.push({ x: s.x, y, z: s.z, r: radius * s.s });
      });
      const lot = (g: THREE.BufferGeometry, mt: THREE.Material, couleur: boolean, pres: boolean) => {
        const o = new THREE.InstancedMesh(g, mt, n);
        if (couleur) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
        o.castShadow = o.receiveShadow = pres; o.frustumCulled = false; o.count = 0;
        this.group.add(o);
        return o;
      };
      this.especes.push({ kind, variante, plus: kind === 'pin' ? Math.ceil((base - variante) / 2) : kind === 'buisson' ? baseB : n, list, mats, teintes, pres: [lot(leaf, mat, true, true), lot(wood, bark, false, true)], loin: [lot(KINDS[kind](true).leaf, mat, true, false), ...(kind === 'buisson' ? [] : [lot(futLoin, bark, false, false)])] });
    }
  }

  private oranger?: { leaf: THREE.BufferGeometry; bois: THREE.BufferGeometry; m: THREE.Material; vrai?: THREE.BufferGeometry[] };
  private origine?: { bois: THREE.Material; plus: Map<string, { tronc?: THREE.BufferGeometry; loin?: THREE.BufferGeometry; futLoin?: THREE.BufferGeometry; vrai?: ReturnType<typeof arbreVrai>; avant: THREE.BufferGeometry; apres: THREE.BufferGeometry; feuille: THREE.MeshStandardMaterial }> };
  /** Buissons des jardins, en coordonnées monde, pour leur donner du volume de près. */
  arbustes() { return this.especes.filter((e) => e.kind === 'buisson').flatMap((e) => e.list.map((_, i) => ({ x: e.mats[i * 16 + 12], y: e.mats[i * 16 + 13], z: e.mats[i * 16 + 14], t: 1.9 * Math.hypot(e.mats[i * 16], e.mats[i * 16 + 2]), cas: -1 }))); }
  /** Écorces véritables et palmes plus fournies ; sans argument, retour à l'original. */
  ecorces(r?: { ecorce: (k: Kind) => THREE.Material | undefined; feuillage: (k: Kind, m: THREE.MeshStandardMaterial) => THREE.Material; richesse: number; paille: string; verger?: { feuilles: THREE.Material; fin: number }; flore?: (k: Kind | 'sauvage', pres?: boolean) => THREE.Material }) {
    this.herbe = r?.flore?.('sauvage'); this.habiller();
    this.paille = r?.paille ?? '#ffffff'; if (this.brins) (this.brins.m as THREE.MeshStandardMaterial).color.set(this.paille);
    const de = r?.ecorce; if (this.vrais !== !!r?.flore) { this.vrais = !!r?.flore; this.rangeEn.cle = ''; this.grassAt.set(1e9, 1e9); }
    if (!de && !this.origine) return;
    for (const e of this.especes) {
      const [feuilles, tronc] = e.pres, o = this.origine ??= { bois: tronc.material as THREE.Material, plus: new Map() };
      const cle = e.kind + e.variante;
      if (e.kind === 'oranger') { // les vraies feuilles servent partout : seuls leur nombre et leur matière changent
        const v = r?.verger, p = this.oranger ??= { leaf: feuilles.geometry, bois: tronc.geometry, m: feuilles.material as THREE.Material, vrai: v && v.fin > 1 ? [oranger(2), troncOranger(2)] : undefined };
        [feuilles.geometry, tronc.geometry] = (v && p.vrai) || [p.leaf, p.bois]; feuilles.material = e.loin[0].material = v?.feuilles ?? p.m; tronc.material = e.loin[1].material = de?.('oranger') ?? o.bois; continue;
      }
      if (!o.plus.has(cle)) {
        const g = feuilles.geometry, n = r!.richesse, tours: [number, number][] = !n ? [] : estPalmier(e.kind) ? [] : ([[1.1, 0.94], [2.3, 0.82]] as [number, number][]).slice(0, n);
        o.plus.set(cle, { avant: g, feuille: feuilles.material as THREE.MeshStandardMaterial, apres: tours.length ? mergeGeometries([g, ...tours.map(([a, k]) => g.clone().rotateY(a).scale(k, k * 1.02, k))]) : g });
      }
      const p = o.plus.get(cle)!, flore = CASES[e.kind] && r?.flore, enVolume = e.kind === 'buisson';
      if (flore) {
        p.vrai ??= arbreVrai(e.kind, e.variante, r!.richesse > 0); p.tronc ??= tronc.geometry; p.loin ??= e.loin[0].geometry; p.futLoin ??= e.loin[1]?.geometry;
        feuilles.geometry = p.vrai.leaf; tronc.geometry = p.vrai.wood; e.loin[0].geometry = p.vrai.loin; if (e.loin[1]) e.loin[1].geometry = VIDE;
        const mf = flore(e.kind, enVolume); feuilles.material = e.loin[0].material = mf; feuilles.customDepthMaterial = mf.userData.ombre; tronc.material = de?.(e.kind) ?? o.bois; continue;
      }
      if (p.tronc) { feuilles.customDepthMaterial = undefined; tronc.geometry = p.tronc; e.loin[0].geometry = p.loin!; if (e.loin[1]) e.loin[1].geometry = p.futLoin!; }
      const f = r ? r.feuillage(e.kind, p.feuille) : p.feuille;
      feuilles.geometry = r ? p.apres : p.avant; feuilles.material = f; e.loin[0].material = f;
      tronc.material = de?.(e.kind) ?? o.bois; if (e.loin[1]) e.loin[1].material = tronc.material;
    }
  }

  private herbe?: THREE.Material; private brins?: { g: THREE.BufferGeometry; m: THREE.Material };
  /** Herbe folle : graminées photographiées en mode réaliste, brins dessinés sinon. */
  private habiller() {
    if (!this.grass || !this.brins) return;
    if (this.herbe && this.grass.material !== this.herbe) { this.grass.geometry = sauvages([{ p: [0, 0, 0], t: 0.62, cas: 8 }, { p: [0.42, 0, 0.18], t: 0.5, cas: 10 }, { p: [-0.2, 0, 0.44], t: 0.55, cas: 9 }], 12); this.grass.material = this.herbe; this.grassAt.set(1e9, 1e9); }
    else if (!this.herbe && this.grass.material !== this.brins.m) { this.grass.geometry.dispose(); this.grass.geometry = this.brins.g; this.grass.material = this.brins.m; this.grassAt.set(1e9, 1e9); }
  }

  setGrass(count: number, radius: number) {
    if (this.grass) { this.group.remove(this.grass); this.grass.dispose(); this.grass = undefined; }
    this.grassRadius = radius;
    this.grassAt.set(1e9, 1e9);
    if (!count) return;
    const r = rng(77), pos: number[] = [], nor: number[] = [], col: number[] = [];
    for (let i = 0; i < 18; i++) {
      const a = r() * 6.28, d = r() * 0.34, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.12 + r() * 0.26, w = 0.007 + r() * 0.007;
      const t = r() * 6.28, dx = Math.cos(t) * w, dz = Math.sin(t) * w, lx = (r() - 0.5) * 0.22, lz = (r() - 0.5) * 0.22;
      pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, h, z + lz);
      for (let k = 0; k < 3; k++) { nor.push(0, 1, 0); const c = k === 2 ? 1.15 : 0.62; col.push(c, c, c); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
    sway(mat, 'position.y * .1', true);
    this.grass = new THREE.InstancedMesh(g, mat, count);
    mat.color.set(this.paille);
    this.grass.frustumCulled = false;
    this.grass.receiveShadow = true;
    this.group.add(this.grass); this.brins = { g, m: mat }; this.habiller();
  }

  /** `ciel` : vue aérienne, tous les arbres en version légère et sans herbe. */
  /** Range chaque arbre : détaillé tout près, silhouette au loin, rien au-delà de la vue. */
  private ranger(p: THREE.Vector3, detail: number, view: number) {
    for (const e of this.especes) {
      let n = 0, l = 0;
      e.list.forEach((s, i) => {
        if (i >= e.plus && !this.vrais) return;
        const d = Math.hypot(s.x - p.x, s.z - p.z);
        if (d > view * (this.vrais && (e.kind === 'pin' || i >= e.plus) ? 3 : 1)) return;
        const pres = d < (estPalmier(e.kind) ? detail * this.palmes : detail), k = pres ? n++ : l++, src = i * 16;
        for (const o of pres ? e.pres : e.loin) {
          (o.instanceMatrix.array as Float32Array).set(e.mats.subarray(src, src + 16), k * 16);
          if (o.instanceColor) (o.instanceColor.array as Float32Array).set(e.teintes.subarray(i * 3, i * 3 + 3), k * 3);
        }
      });
      for (const [lot, c] of [[e.pres, n], [e.loin, l]] as const) for (const o of lot) {
        o.count = c; o.visible = c > 0;
        o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, c * 16); o.instanceMatrix.needsUpdate = true;
        if (o.instanceColor) { o.instanceColor.clearUpdateRanges(); o.instanceColor.addUpdateRange(0, c * 3); o.instanceColor.needsUpdate = true; }
      }
    }
  }

  update(p: THREE.Vector3, detail: number, view: number, ciel = false) {
    const r = this.rangeEn, cle = `${ciel} ${detail} ${view}`;
    if (r.cle !== cle || (!ciel && Math.hypot(p.x - r.x, p.z - r.z) > 8)) { this.rangeEn = { x: p.x, z: p.z, cle }; this.ranger(p, ciel ? -1 : detail, ciel ? 1e9 : view); }
    if (this.grass) this.grass.visible = !ciel;
    if (!this.grass || this.grassAt.distanceTo(new THREE.Vector2(p.x, p.z)) < 5) return;
    this.grassAt.set(p.x, p.z);
    const R = this.grassRadius, max = this.grass.instanceMatrix.count, step = Math.sqrt((Math.PI * R * R) / max);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    let n = 0;
    for (let i = Math.floor((p.x - R) / step); i * step < p.x + R; i++) for (let j = Math.floor((p.z - R) / step); j * step < p.z + R; j++) {
      const a = hash2(i, j, 5), b = hash2(i, j, 6), x = (i + a) * step, z = (j + b) * step, d = Math.hypot(x - p.x, z - p.z);
      if (d > R || n >= max) continue;
      const dens = fbm(x / 19, z / 19, 2, 301);
      if (dens < -0.22 + a * 0.3 || this.hm.distToRoad(x, z) < 1.2 || this.hm.urban(x, z) > 0.55 || this.hm.slope(x, z) > 0.8 || this.blocked(x, z, 0.4)) continue;
      const k = (0.65 + b * 0.8) * (1 - (d / R) ** 4);
      m.compose(v.set(x, this.hm.height(x, z) - 0.02, z), q.setFromAxisAngle(Y, a * 6.28), s.set(k, k, k));
      this.grass.setMatrixAt(n, m);
      this.grass.setColorAt(n, this.herbe ? c.setRGB(1 - dens * 0.5, 0.95 + dens * 0.25, 0.85).multiplyScalar(0.75 + a * 0.4) : c.setHSL(0.13 + dens * 0.07 + b * 0.02, 0.36, 0.3 + a * 0.12));
      n++;
    }
    this.grass.count = n;
    this.grass.instanceMatrix.needsUpdate = true;
    if (this.grass.instanceColor) this.grass.instanceColor.needsUpdate = true;
  }
}
