import * as THREE from 'three';
import { rng } from '../../core/math';

/** Nuages répétables, lus dans une table : assez légers pour traiter chaque point d'un panneau. */
let table: Float32Array | undefined;
function nuage() {
  if (table) return table; const N = 256, r = rng(4711), v = (table = new Float32Array(N * N));
  for (const [n, k] of [[8, 0.45], [16, 0.25], [32, 0.16], [128, 0.14]]) { const g = Float32Array.from({ length: n * n }, () => r()); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * n, w = (y / N) * n, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, p = (X: number, Y: number) => g[(Y % n) * n + (X % n)]; v[y * N + x] += k * ((p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b); } }
  return v;
}
const hasard = (i: number, j: number, k: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const toile = (W: number, H: number) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; };

const deja = new WeakMap<object, Map<string, THREE.Material>>();

/**
 * Panneau de carreaux émaillés, peint puis vieilli point par point : trait tremblé, émail inégal, joints en creux,
 * éclats laissant voir la terre, coulures et poussière au pied. `dessin` rend la taille d'un carreau, en points.
 */
export function faience(s: { extra: THREE.Group }, m: THREE.Matrix4, w: number, h: number, dessin: (c: CanvasRenderingContext2D, W: number, H: number) => number, px: number, graine: number) {
  const poser = (mat: THREE.Material) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); mesh.applyMatrix4(m); mesh.receiveShadow = true; s.extra.add(mesh); };
  // Deux faces opposées ne se voient jamais ensemble : elles partagent leurs images.
  const cle = `${w} ${h} ${px}`, faits = deja.get(dessin) ?? deja.set(dessin, new Map()).get(dessin)!, pret = faits.get(cle); if (pret) { poser(pret); return; }
  const k = px * (matchMedia('(pointer: coarse)').matches ? 0.5 : 1), W = Math.min(2048, Math.round(w * k)), H = Math.min(2048, Math.round(h * k)), cv = toile(W, H), c = cv.getContext('2d', { willReadFrequently: true })!, pas = dessin(c, W, H), n = nuage();
  const src = c.getImageData(0, 0, W, H), a = src.data, out = c.createImageData(W, H), o = out.data, cn = toile(W, H), cr = toile(W, H), xn = cn.getContext('2d')!, xr = cr.getContext('2d')!, inn = xn.createImageData(W, H), irr = xr.createImageData(W, H), N = inn.data, R = irr.data;
  const nx = Math.max(1, Math.round(W / pas)), ny = Math.max(1, Math.round(H / pas)), pw = W / nx, ph = H / ny, joint = Math.max(0.7, k * 0.0035), biseau = joint + k * 0.008, lu = (x: number, y: number) => n[((y & 255) << 8) | (x & 255)], f = k / 170, e = 1 / f;
  // Un seul tirage par carreau : teinte, jaunissement, dévers, et ses quatre angles.
  const T = new Float32Array(nx * ny * 8); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = (j * nx + i) * 8; T[u] = hasard(i, j, graine); T[u + 1] = (hasard(j, i, graine + 3) - 0.5) * 0.06; T[u + 2] = (hasard(i, j, 7 + graine) - 0.5) * 0.07; T[u + 3] = (hasard(i, j, 9 + graine) - 0.5) * 0.07; for (let z = 0; z < 4; z++) T[u + 4 + z] = hasard(i * 2 + (z & 1), j * 2 + (z >> 1), graine + 21); }
  for (let y = 0; y < H; y++) {
    const j = Math.min(ny - 1, Math.floor(y / ph)), dy = Math.min(y - j * ph, (j + 1) * ph - y), haut = y - j * ph < ph / 2;
    for (let x = 0; x < W; x++) {
      const i = Math.min(nx - 1, Math.floor(x / pw)), dx = Math.min(x - i * pw, (i + 1) * pw - x), q = (y * W + x) * 4, X = (x * e + graine * 37) | 0, Y = (y * e + graine * 53) | 0;
      const g = lu(X, Y), fin = lu(X * 3 + 91, Y * 3 + 17), gros = lu((X >> 2) + 40, (Y >> 2) + 11), u8 = (j * nx + i) * 8, t = T[u8], d = Math.min(dx, dy);
      // La main du peintre : le trait tremble d'un point ou deux.
      const sx = Math.min(W - 1, Math.max(0, Math.round(x + (g - 0.5) * 7 * f))), sy = Math.min(H - 1, Math.max(0, Math.round(y + (lu(Y + 77, X + 31) - 0.5) * 7 * f))), p = (sy * W + sx) * 4;
      const clair = (0.86 + t * 0.16) * (0.9 + g * 0.2) * (0.95 + fin * 0.1), jaunit = T[u8 + 1];
      let r = a[p] * clair * (1 + jaunit), v = a[p + 1] * clair, b = a[p + 2] * clair * (1 - jaunit), ru = 0.1 + fin * 0.12 + gros * 0.08, ax = T[u8 + 2], ay = T[u8 + 3];
      ax += (lu(X + 1, Y) - g) * 0.5; ay += (lu(X, Y + 1) - g) * 0.5;
      // Éclats : angles cassés, et de rares carreaux dont l'émail est parti.
      const casse = T[u8 + 4 + (x - i * pw < pw / 2 ? 0 : 1) + (haut ? 0 : 2)] > 0.965 && Math.sqrt(dx * dx + dy * dy) < pw * (0.1 + g * 0.26), perdu = t > 0.994 && gros + g * 0.5 > 0.68;
      if (casse || perdu) { const l = 0.8 + fin * 0.4; r = 168 * l; v = 138 * l; b = 110 * l; ru = 0.95; ax += (fin - 0.5) * 0.5; ay += (g - 0.5) * 0.5; }
      if (d < joint) { const l = 0.72 + fin * 0.5; r = 120 * l; v = 113 * l; b = 101 * l; ru = 0.95; }
      else if (d < biseau && !casse) { const u = (1 - (d - joint) / (biseau - joint)) * 0.5; if (dx < dy) ax += x - i * pw < pw / 2 ? -u : u; else ay += haut ? -u : u; }
      // Coulures sous la corniche, poussière au pied, crasse retenue le long des joints.
      const bas = Math.max(0, 1 - (H - y) / (k * 0.5)) * (0.4 + gros * 0.6), coule = Math.max(0, lu((X >> 1) + 9, Y >> 5) - 0.56) * 2.4 * Math.max(0.25, 1 - y / (k * 3)), sale = Math.min(0.7, bas * 0.45 + coule + Math.max(0, 1 - (d - joint) / (k * 0.012)) * 0.22 + 0.05 + gros * 0.08);
      r = r * (1 - sale) + 92 * sale; v = v * (1 - sale) + 82 * sale; b = b * (1 - sale) + 68 * sale; ru = Math.min(1, ru + sale * 0.7);
      o[q] = r; o[q + 1] = v; o[q + 2] = b; o[q + 3] = 255; N[q] = 128 + ax * 127; N[q + 1] = 128 - ay * 127; N[q + 2] = 255; N[q + 3] = 255; R[q] = 0; R[q + 1] = ru * 255; R[q + 2] = 0; R[q + 3] = 255;
    }
  }
  c.putImageData(out, 0, 0); xn.putImageData(inn, 0, 0); xr.putImageData(irr, 0, 0);
  const tex = (z: HTMLCanvasElement) => { const u = new THREE.CanvasTexture(z); u.anisotropy = 8; return u; }, map = tex(cv); map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: tex(cn), roughnessMap: tex(cr), roughness: 1 }); mat.userData.faience = true; faits.set(cle, mat); poser(mat);
}

/** Affiche ou enseigne restée au soleil : couleurs passées, papier gondolé, coulures et bords salis. */
export function passer(c: CanvasRenderingContext2D, W: number, H: number, graine: number) {
  const im = c.getImageData(0, 0, W, H), d = im.data, n = nuage(), e = 300 / Math.max(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 4, X = (x * e + graine * 41) | 0, Y = (y * e + graine * 23) | 0, g = n[((Y & 255) << 8) | (X & 255)], f = n[(((Y * 5) & 255) << 8) | ((X * 5) & 255)], coule = Math.max(0, n[(((Y >> 4) & 255) << 8) | ((X + 60) & 255)] - 0.55) * 1.6, bord = Math.max(0, 1 - Math.min(x, W - x, y, H - y) / (Math.min(W, H) * 0.08)) * 0.3, l = d[q] * 0.3 + d[q + 1] * 0.55 + d[q + 2] * 0.15, s = Math.min(0.75, coule + bord * g * 1.6 + (g > 0.66 ? (g - 0.66) * 2.5 : 0)); for (const [k, t, p] of [[0, 104, 178], [1, 97, 170], [2, 86, 156]]) { const v = (d[q + k] * 0.66 + l * 0.2 + p * 0.14) * (0.82 + g * 0.24 + f * 0.1); d[q + k] = v * (1 - s) + t * s; } }
  c.putImageData(im, 0, 0);
}
