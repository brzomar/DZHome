import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, smoothstep } from '../../core/math';
import { anisotropie, finesse } from '../../core/toile';
import { boxUV } from '../kit';

/** Point d'une matière : rouge, vert, bleu, opacité (0 à 255), relief et rugosité (0 à 1). */
export type Point = Float32Array;
export type Peintre = (x: number, y: number, o: Point) => void;

// --- Nuages répétables, lus dans une table : assez légers pour vieillir chaque point -----------
const N = 256;
let table: Float32Array | undefined;
function nuages() {
  if (table) return table;
  const r = rng(7219), v = new Float32Array(N * N);
  for (const [n, k] of [[8, 0.42], [16, 0.26], [32, 0.18], [64, 0.14]]) {
    const g = Float32Array.from({ length: n * n }, () => r()), e = n / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = Math.floor(x * e), j = Math.floor(y * e), a = smoothstep(0, 1, x * e - i), b = smoothstep(0, 1, y * e - j), p = (X: number, Y: number) => g[(Y % n) * n + (X % n)];
      v[y * N + x] += k * ((p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b);
    }
  }
  for (let i = 0; i < v.length; i++) v[i] = Math.min(1, Math.max(0, (v[i] - 0.5) * 2 + 0.5));
  return (table = v);
}
/** Nuage entre 0 et 1, répété tous les 256. */
export function nu(x: number, y: number) {
  const t = table ?? nuages(), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, i0 = i & 255, i1 = (i + 1) & 255, j0 = (j & 255) << 8, j1 = ((j + 1) & 255) << 8;
  return (t[j0 | i0] * (1 - a) + t[j0 | i1] * a) * (1 - b) + (t[j1 | i0] * (1 - a) + t[j1 | i1] * a) * b;
}
export const hasard = (i: number, j: number, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Passage net, mais sans escalier, de 0 à 1 autour de `seuil`. */
export const bord = (v: number, seuil: number, w = 0.02) => smoothstep(seuil - w, seuil + w, v);
export const teindre = (o: Point, r: number, v: number, b: number, k: number) => { o[0] += (r - o[0]) * k; o[1] += (v - o[1]) * k; o[2] += (b - o[2]) * k; };
export const ombrer = (o: Point, k: number) => { o[0] *= k; o[1] *= k; o[2] *= k; };

/** Matières en attente de leur détail, peintes par tranches de quelques millisecondes. */
const apeindre: Generator<void>[] = [];
let enCours = false, presses = 0; // les « pressés » (lettres, rideaux, enseignes) passent devant
function lancer() {
  if (enCours) return; enCours = true;
  const tranche = () => { const fin = performance.now() + 9; while (apeindre.length && performance.now() < fin) if (apeindre[0].next().done) { apeindre.shift(); presses = Math.max(0, presses - 1); break; } if (apeindre.length) setTimeout(tranche, 3); else enCours = false; };
  setTimeout(tranche, 0);
}

interface Cuisson { /** Dessin de départ, en points ; `k` : points par mètre. */ dessin?: (c: CanvasRenderingContext2D, W: number, H: number, k: number) => void; /** Épaisseur du relief, en mètres. */ relief?: number; repete?: boolean; transparent?: boolean; lumiere?: number }
/** Peint une matière de `w` sur `h` mètres, point par point : couleur, relief et rugosité. `y` part du bas. */
export function cuire(w: number, h: number, px: number, point: Peintre, o: Cuisson = {}) {
  const k0 = px * finesse.textures, W = Math.max(8, Math.min(2048, Math.round(w * k0))), H = Math.max(8, Math.min(2048, Math.round(h * k0))), L = W * H;
  // Données brutes plutôt que toiles : une toile oublie la couleur des points transparents, et leurs bords noircissent.
  const d = new Uint8Array(L * 4), n = new Uint8Array(L * 4).fill(255), ru = new Uint8Array(L * 4), p = new Float32Array(6), octet = (v: number) => Math.min(255, Math.max(0, v));
  let src: Uint8ClampedArray | undefined; const dessiner = () => { if (!o.dessin || src) return; const c = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true })!; o.dessin(c, W, H, W / w); src = c.getImageData(0, 0, W, H).data; };
  const peindre = (i: number, j: number) => { // ligne 0 en bas
    const q = (j * W + i) * 4, s = ((H - 1 - j) * W + i) * 4; if (src) { p[0] = src[s]; p[1] = src[s + 1]; p[2] = src[s + 2]; p[3] = src[s + 3]; } else p[0] = p[1] = p[2] = p[3] = 0; p[4] = 0; p[5] = 0.85;
    point(((i + 0.5) / W) * w, ((j + 0.5) / H) * h, p); d[q] = octet(p[0]); d[q + 1] = octet(p[1]); d[q + 2] = octet(p[2]); d[q + 3] = octet(p[3]); ru[q + 1] = octet(p[5] * 255); ru[q + 3] = 255; return p[4];
  };
  // Ébauche immédiate, serrée sur les lettres et les rideaux, plus lâche ailleurs ; le détail vient ensuite, par petites tranches, sans figer l'image.
  dessiner(); const d4 = new Uint32Array(d.buffer), r4 = new Uint32Array(ru.buffer), proche = !o.repete && L < 3e5, P = proche ? 4 : 8;
  for (let j = 0; j < H; j += P) { for (let i = 0; i < W; i += P) { peindre(i, j); const q = j * W + i, f = Math.min(W, i + P) - i; d4.fill(d4[q], q, q + f); r4.fill(r4[q], q, q + f); } for (let k = j + 1; k < Math.min(H, j + P); k++) { d4.copyWithin(k * W, j * W, (j + 1) * W); r4.copyWithin(k * W, j * W, (j + 1) * W); } }
  for (let i = 0; i < L; i++) { n[i * 4] = n[i * 4 + 1] = 128; }
  const tex = (v: Uint8Array) => { const t = new THREE.DataTexture(v, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropie(); if (o.repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }, map = tex(d); map.colorSpace = THREE.SRGBColorSpace;
  const textures = [map, tex(n), tex(ru)];
  const suite = (function* () {
    const haut = new Float32Array(L), e = ((o.relief ?? 0.004) * W) / w, lu = (i: number, j: number) => (o.repete ? haut[((j + H) % H) * W + ((i + W) % W)] : haut[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))]);
    for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) haut[j * W + i] = peindre(i, j); yield; }
    for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) { const q = (j * W + i) * 4, nx = ((lu(i - 1, j) - lu(i + 1, j)) * e) / 2, ny = ((lu(i, j - 1) - lu(i, j + 1)) * e) / 2, l = 1 / Math.sqrt(nx * nx + ny * ny + 1); n[q] = 127.5 + nx * l * 127; n[q + 1] = 127.5 + ny * l * 127; n[q + 2] = 127.5 + l * 127; } yield; }
    for (const x of textures) x.needsUpdate = true; src = undefined;
  })(); if (proche) apeindre.splice(presses++, 0, suite); else apeindre.push(suite); lancer();
  const m = new THREE.MeshStandardMaterial({ map, normalMap: textures[1], roughnessMap: textures[2], roughness: 1, ...(o.lumiere ? { emissive: '#fff', emissiveMap: map, emissiveIntensity: o.lumiere } : {}), ...(o.transparent ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } : {}) });
  m.userData.faience = true; // reflets justes et usure du lieu, sans vernis
  return m;
}

/** Peinture écaillée sur un fond plus clair, avec coulures ; répétable sur `t` mètres. */
export const ecaillee = (t: number, peinture: [number, number, number], fond: [number, number, number], seuil: number, sens: 'x' | 'y' | '' = '', graine = 0) => cuire(t, t, 384 / t, (x, y, o) => {
  const u = (x / t) * N, v = (y / t) * N, g = graine * 31, gros = nu(u + g, v), fin = nu(u * 5 + g, v * 5 + 40), file = sens === 'y' ? nu(u * 5 + 9, v + g) : sens === 'x' ? nu(u + g, v * 5 + 9) : gros;
  const e = gros * 0.56 + fin * 0.2 + file * 0.24, nue = bord(e, seuil, 0.012), levre = bord(e, seuil - 0.035, 0.03) * (1 - nue), l = 0.74 + fin * 0.2 + file * 0.26;
  o[0] = peinture[0] * l; o[1] = peinture[1] * l; o[2] = peinture[2] * l; o[3] = 255; ombrer(o, 1 + levre * 0.25);
  teindre(o, fond[0] * (0.75 + fin * 0.35), fond[1] * (0.75 + fin * 0.35), fond[2] * (0.75 + fin * 0.35), nue);
  const suie = smoothstep(0.4, 0.95, nu(u + 70, v + g + 20)) * 0.4; ombrer(o, 1 - suie);
  o[4] = (1 - nue) * 0.7 + fin * 0.3 + levre * 0.3; o[5] = 0.62 + nue * 0.3 + fin * 0.1;
}, { repete: true, relief: 0.006 });

/** Pièces rangées par matière peinte, réunies en une géométrie chacune. */
export class Lots {
  private lots = new Map<THREE.Material, { g: THREE.BufferGeometry[]; ombre: boolean }>();
  /** `tuile` : taille du motif en mètres ; 0 garde les coordonnées de la pièce. */
  add(mat: THREE.Material, geo: THREE.BufferGeometry, m?: THREE.Matrix4, tuile = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (tuile) boxUV(g, tuile); if (m) g.applyMatrix4(m);
    if (!this.lots.has(mat)) this.lots.set(mat, { g: [], ombre: !mat.transparent });
    this.lots.get(mat)!.g.push(g); return this;
  }
  /** Pièce droite, sans biais. */
  boite(mat: THREE.Material, t: number, m: THREE.Matrix4 | undefined, w: number, h: number, d: number, x: number, y: number, z: number, roulis = 0) {
    return this.add(mat, new THREE.BoxGeometry(w, h, d).rotateZ(roulis).translate(x, y, z), m, t);
  }
  poser(groupe: THREE.Group) {
    for (const [mat, { g, ombre }] of this.lots) { const o = new THREE.Mesh(mergeGeometries(g), mat); o.castShadow = ombre; o.receiveShadow = true; groupe.add(o); }
  }
}

// --- Lettres ------------------------------------------------------------------------------------
/** Lettres à empattements des piliers, tracées au trait épais dans un carré de 100. */
const TRAITS: Record<string, string> = {
  D: 'M28 12V88M10 12H52Q84 14 84 50T52 88H10', I: 'M50 12V88M24 12H76M24 88H76', S: 'M80 36V14M80 28Q70 12 50 12Q22 12 22 31Q22 48 50 50Q80 53 80 70Q80 88 50 88Q28 88 20 72M20 64V88',
  C: 'M83 38V12M83 32Q75 12 52 12Q20 12 20 50T52 88Q76 88 85 66', O: 'M50 12Q18 12 18 50T50 88Q82 88 82 50T50 12Z', M: 'M4 12H24M76 12H96M18 12V88M82 12V88M20 14L50 66L80 14M4 88H33M67 88H96',
  A: 'M52 10L22 88M50 10L80 88M32 62H70M6 88H38M62 88H95M36 12H58', G: 'M83 36V12M83 30Q75 12 52 12Q20 12 20 50T52 88Q80 88 82 58M58 58H96', H: 'M24 12V88M76 12V88M24 50H76M8 12H40M60 12H92M8 88H40M60 88H92',
  R: 'M26 12V88M8 12H56Q80 13 80 32T56 52H26M54 52L80 88M8 88H42M68 88H96', E: 'M26 12V88M8 12H83V32M26 50H60M60 38V62M8 88H85V66', B: 'M26 12V88M8 12H54Q78 13 78 31T54 49H26M54 49Q84 51 84 69T54 88H8',
};
export function empattee(c: CanvasRenderingContext2D, l: string, x: number, y: number, w: number, h: number, encre: string, gras = 21) {
  c.save(); c.translate(x, y); c.transform(w / 100, 0, -w * 0.0007, h / 100, w * 0.035, 0); c.strokeStyle = encre; c.lineWidth = gras; c.stroke(new Path2D(TRAITS[l])); c.restore();
}
/** Lettres massives de l'enseigne : un bloc arrondi, entaillé de fentes (x, y, largeur, hauteur). */
const FENTES: Record<string, number[][]> = {
  D: [[0.38, 0.27, 0.19, 0.46]], I: [[0, 0.3, 0.2, 0.4], [0.8, 0.3, 0.2, 0.4]], S: [[0.36, 0.27, 0.64, 0.11], [0, 0.62, 0.64, 0.11]], C: [[0.38, 0.27, 0.19, 0.46], [0.55, 0.42, 0.45, 0.16]], O: [[0.4, 0.27, 0.19, 0.46]],
  M: [[0.27, 0.45, 0.08, 0.55], [0.65, 0.45, 0.08, 0.55], [0.43, 0, 0.14, 0.3]], A: [[0.43, 0.27, 0.14, 0.2], [0.4, 0.7, 0.2, 0.3]], G: [[0.38, 0.27, 0.62, 0.13], [0.38, 0.4, 0.13, 0.33]], H: [[0.4, 0, 0.18, 0.37], [0.4, 0.63, 0.18, 0.37]],
  R: [[0.38, 0.25, 0.26, 0.13], [0.42, 0.66, 0.14, 0.34], [0.88, 0.5, 0.12, 0.08]], E: [[0.4, 0.25, 0.6, 0.12], [0.4, 0.62, 0.6, 0.12]], B: [[0.38, 0.23, 0.24, 0.13], [0.38, 0.62, 0.24, 0.13], [0.9, 0.45, 0.1, 0.09]], T: [[0, 0.34, 0.28, 0.66], [0.72, 0.34, 0.28, 0.66]], N: [[0.3, 0.4, 0.13, 0.6], [0.58, 0, 0.13, 0.6]], L: [[0.42, 0, 0.58, 0.64]],
};
const RONDS: Record<string, number[]> = { D: [0.06, 0.42, 0.42, 0.06], O: [0.34, 0.34, 0.34, 0.34], C: [0.34, 0.34, 0.34, 0.34], G: [0.34, 0.34, 0.12, 0.34], S: [0.3, 0.3, 0.3, 0.3], A: [0.34, 0.34, 0.03, 0.03], R: [0.05, 0.3, 0.05, 0.05], B: [0.05, 0.28, 0.28, 0.05] };
/** Mot en lettres massives ; `liseré` : filet décalé qui leur donne leur épaisseur, sur un fond de cette couleur. */
export function massif(c: CanvasRenderingContext2D, mot: string, x: number, y: number, w: number, h: number, encre: string, fond?: string) {
  const larg = [...mot].map((l) => (l === 'I' ? 0.62 : l === 'M' ? 1.22 : 1)), total = larg.reduce((a, e) => a + e, 0) + (mot.length - 1) * 0.1, u = w / total, W = Math.ceil(w + h), H = Math.ceil(h * 1.4);
  const patron = (couleur: string) => {
    const t = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = t.getContext('2d')!; let X = h * 0.2; const Y = h * 0.2; g.fillStyle = couleur;
    [...mot].forEach((l, i) => { const lw = larg[i] * u, r = (RONDS[l] ?? [0.04, 0.04, 0.04, 0.04]).map((e) => e * h); g.beginPath(); g.roundRect(X, Y, lw, h, r); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const [a, b, d, e] of FENTES[l] ?? []) g.fillRect(X + a * lw, Y + b * h, d * lw, e * h); g.globalCompositeOperation = 'source-over'; X += lw + u * 0.1; });
    return t;
  };
  const clair = patron(encre), X = x - h * 0.2, Y = y - h * 0.2;
  if (fond) { const s = patron(fond), d = h * 0.085; c.drawImage(clair, X + d, Y + d); for (let a = 0; a < 12; a++) c.drawImage(s, X + d * 0.42 + Math.cos(a * 0.5236) * d * 0.42, Y + d * 0.42 + Math.sin(a * 0.5236) * d * 0.42); }
  c.drawImage(clair, X, Y);
}
