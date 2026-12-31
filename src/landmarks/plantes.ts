import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/math';

/** Une feuille : départ (rayon, hauteur), inclinaison de départ, flexion, longueur, demi-largeur, creux de la gouttière, épaisseur à la base, graine et âge (au-delà de 1, feuille sèche). */
interface Feuille { a: number; r: number; h: number; e: number; plie: number; ou: number; l: number; w: number; creux: number; ep: number; graine: number; age: number; dents: number; vrille: number; sol: number }
/** Profil d'une feuille d'agave : resserrée à la base, large au tiers, longue pointe. */
const lance = (u: number) => (u < 0.38 ? 0.68 + 0.32 * Math.sin((u / 0.38) * Math.PI / 2) : Math.max(0.004, 1 - ((u - 0.38) / 0.62) ** 1.55));
const ruban = (u: number) => (u < 0.5 ? 0.6 + 0.4 * Math.sin(u * Math.PI) : Math.max(0.004, Math.cos((u - 0.5) * Math.PI) ** 0.7));

/** Feuilles épaisses à deux faces ; `aFeuille` : graine, âge, dessous ; `uv` : le long, en travers (-1 à 1) ; `color` : pénombre du cœur. */
function feuilles(l: Feuille[], n: number, largeur: (u: number) => number) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], id: number[] = [], col: number[] = [], ix: number[] = [], K = n > 9 ? [-1, -0.55, 0, 0.55, 1] : [-1, 0, 1], M = K.length;
  for (const f of l) {
    const ca = Math.cos(f.a), sa = Math.sin(f.a), s0 = pos.length / 3; let o = f.r, h = f.h, avant = 0;
    const met = (x: number, y: number, z: number, u: number, v: number, dessous: number, nx: number, ny: number, nz: number) => {
      pos.push(ca * x - sa * z, y, sa * x + ca * z); nor.push(ca * nx - sa * nz, ny, sa * nx + ca * nz); uv.push(u, v); id.push(f.graine, f.age, dessous);
      const q = Math.min(1, 0.3 + 0.95 * Math.min(1, u * 1.9) * (0.75 + 0.25 * Math.min(1, y / 0.5))); col.push(q, q, q);
    };
    const bords: [number, number, number, number, number, number][] = [];
    for (let i = 0; i <= n; i++) {
      // Pas serrés vers la pointe et la pliure ; l'axe tourne avec la flexion.
      const u = i === n ? 1 : (i / n) ** 0.92, p = f.e - f.plie * THREE.MathUtils.smoothstep(u, f.ou - 0.28, f.ou + 0.34) - f.plie * 0.12 * u;
      o += Math.cos(p) * f.l * (u - avant); h = Math.max(f.sol, h + Math.sin(p) * f.l * (u - avant)); avant = u;
      const w = f.w * largeur(u), c = f.creux * (0.75 + 0.5 * u), ep = f.ep * (1 - u) ** 0.8 + 0.002, tx = -Math.sin(p), ty = Math.cos(p), tv = f.vrille * u, ct = Math.cos(tv), st = Math.sin(tv);
      for (const dessous of [0, 1]) for (const k of K) {
        const onde = Math.abs(k) === 1 ? 0.035 * f.w * Math.sin(u * 19 + f.graine * 40 + k) : 0, z = k * w, y = c * w * k * k + onde - dessous * ep * (1 - k * k * 0.9);
        const y2 = y * ct + z * st, z2 = z * ct - y * st, pente = 2 * c * k + dessous * 0.5 * k, d = Math.hypot(1, pente), sg = dessous ? -1 : 1;
        met(o + tx * y2, h + ty * y2, z2, u, k, dessous, (sg * tx) / d, (sg * ty) / d, (-sg * pente) / d);
        if (!dessous && Math.abs(k) === 1) bords.push([o + tx * y2, h + ty * y2, z2, u, k, w]);
      }
    }
    for (let i = 0; i < n; i++) for (const b of [0, M]) for (let k = 0; k < M - 1; k++) { const a = s0 + i * M * 2 + b + k, c = a + M * 2; if (b) ix.push(a, c, a + 1, a + 1, c, c + 1); else ix.push(a, a + 1, c, a + 1, c + 1, c); }
    // Dents crochues le long des deux bords, plus serrées vers le bas.
    for (const c of [0, 1]) for (let j = 1; j < f.dents; j++) {
      const x = (j / f.dents) * 0.86 * n, i = Math.floor(x), t = x - i, A = bords[i * 2 + c], B = bords[(i + 1) * 2 + c], g = (q: number) => A[q] + (B[q] - A[q]) * t, dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz) || 1, e = f.w * 0.085, m = pos.length / 3;
      for (const [q, v] of [[-1, 0], [1, 0], [-0.4, 1.6]]) met(g(0) + (dx / L) * e * q, g(1) + (dy / L) * e * q + v * e * 0.35, g(2) + (dz / L) * e * q + A[4] * e * v, g(3), A[4] * 1.02, 0, 0, 1, 0);
      ix.push(m, m + 1, m + 2);
    }
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, q] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aFeuille', id, 3], ['color', col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, q)); g.setIndex(ix); return g;
}

/** Agave d'Amérique de taille `t` : cœur serré et dressé, feuilles qui s'ouvrent puis se cassent, vieilles feuilles sèches au pied et, une fois sur deux, quelques rejets. */
export function agaveFin(t: number, n: number, graine: number, rejets = true, jeune = false): THREE.BufferGeometry {
  const r = rng(graine * 97 + 13), N = Math.round((n > 9 ? 36 : n > 5 ? 28 : 20) * (jeune ? 0.55 : 1)), l: Feuille[] = [];
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), seche = !jeune && i > N - 4, casse = f > 0.4 && r() < 0.34, e = seche ? 0.12 : 1.5 - 1.28 * f ** 0.9 + (r() - 0.5) * 0.16;
    l.push({ a: i * 2.39996 + (r() - 0.5) * 0.3, r: 0.02 * t + 0.045 * t * f, h: t * 0.12 * (1 - f) + 0.02, e, plie: seche ? 0.5 : casse ? 1 + r() * 0.9 : f < 0.3 ? 0.06 : -0.12 + r() * 0.5, ou: 0.42 + r() * 0.3, l: t * (0.98 + 0.3 * Math.sin(Math.PI * Math.min(1, f * 1.15)) + (r() - 0.5) * 0.18) * (seche ? 0.8 : 1), w: t * (0.095 + 0.03 * Math.sin(Math.PI * f)) * (seche ? 0.6 : 1), creux: seche ? 0.9 : 0.62 - 0.25 * f, ep: t * 0.045, graine: r(), age: seche ? 1.4 : f, dents: n > 9 ? 16 : n > 5 ? 9 : 0, vrille: (r() - 0.5) * (f > 0.4 ? 0.7 : 0.2), sol: 0.02 });
  }
  const g = feuilles(l, n, lance); if (!rejets || r() < 0.45) return g;
  return mergeGeometries([g, ...Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) => { const a = r() * 6.28, d = t * (0.7 + r() * 0.45); return agaveFin(t * (0.28 + r() * 0.24), Math.max(4, n - 3), graine * 5 + i, false, true).translate(Math.cos(a) * d, 0, Math.sin(a) * d); })]);
}

/** Petit parterre de terre bordé de pierres, au pied d'un agave planté sur un sol dur ; `uv` et couleurs prévues pour la matière du terrain. */
export function parterre(R: number, x: number, y: number, z: number, graine: number) {
  const r = rng(graine * 31 + 5), pos: number[] = [], uv: number[] = [], col: number[] = [], pt = (X: number, Y: number, Z: number, l: number) => { pos.push(x + X, y + Y, z + Z); uv.push((x + X) / 7, (z + Z) / 7); col.push(l * 0.8, l * 0.68, l * 0.54); };
  const N = 28, bord = Array.from({ length: N }, () => 0.94 + r() * 0.12), butte = (i: number, k: number) => { const a = (i / N) * Math.PI * 2, q = R * k * bord[i % N]; return [Math.cos(a) * q, 0.13 * (1 - k * k) + (k < 1 ? 0.025 * Math.sin(i * 2.7 + k * 9) : -0.03), Math.sin(a) * q, 0.22 + 0.6 * k * k] as const; };
  for (let i = 0; i < N; i++) for (const [k0, k1] of [[0, 0.4], [0.4, 0.75], [0.75, 1]]) { const A = butte(i, k0), B = butte(i + 1, k0), C = butte(i, k1), D = butte(i + 1, k1); if (k0) for (const p of [A, B, C]) pt(...p); for (const p of k0 ? [B, D, C] : [A, D, C]) pt(...p); }
  const M = Math.round(R * 17); for (let i = 0; i < M; i++) {
    const a = ((i + r() * 0.35) / M) * Math.PI * 2, t = 0.13 + r() * 0.1, g = new THREE.IcosahedronGeometry(1, 1).rotateY(r() * 6), p = g.getAttribute('position'), l = 0.85 + r() * 0.5, f = 0.6 + r() * 0.3;
    for (let v = 0; v < p.count; v++) { const X = p.getX(v), Y = p.getY(v), Z = p.getZ(v), e = t * (0.82 + 0.3 * Math.abs(Math.sin(X * 5.1 + i) * Math.cos(Z * 4.3 + Y * 3 + i))); pt(Math.cos(a) * R + X * e * 1.2, t * 0.25 + Y * e * f, Math.sin(a) * R + Z * e, l); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, q] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, q)); g.computeVertexNormals(); return g;
}

/** Pénombre au pied des plantes : un voile sombre posé sur le sol, dense sous le cœur, déchiqueté comme les feuilles au bord et étiré à l'opposé du couchant. `r` : portée des feuilles. */
export function penombre(plantes: { x: number; z: number; r: number }[], sol: (x: number, z: number) => number, force = 0.95) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], N = 26, K = [0, 0.25, 0.45, 0.65, 0.83, 1];
  plantes.forEach(({ x, z, r }, j) => {
    const i0 = pos.length / 3, h = rng(j * 17 + 3), lobe = Array.from({ length: N }, () => 0.82 + h() * 0.36);
    for (const k of K) for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, q = r * k * (1 + (lobe[i] - 1) * k) * (1 + 0.75 * Math.max(0, Math.cos(a) * 0.97 + Math.sin(a) * 0.24) ** 2), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; pos.push(X, sol(X, Z), Z); col.push(0, 0, 0, force * (1 - k * k) ** 1.3); }
    for (let k = 0; k < K.length - 1; k++) for (let i = 0; i < N; i++) { const a = i0 + k * N + i, b = i0 + k * N + ((i + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); return g;
}

/** Port d'un arbuste, en proportion de sa largeur : hauteur, ouverture des tiges, écart des pieds ; nombre de tiges et de rameaux ; écart entre feuilles et longueur de feuille en mètres, largeur de la feuille ; part de tige nue ; couleur des feuilles, et celle des jeunes pousses en plus. */
export interface Port { haut: number; ouvert: number; pied: number; tiges: number; rameaux: number; pas: number; l: number; w: number; nu: number; c: [number, number, number]; pousse: [number, number, number]; /** Feuilles menues : moins de facettes. */ menu?: boolean; /** Feuilles plaquées contre la tige : part de l'écart habituel. */ serre?: number; /** Petits sujets : longueur des feuilles et taille, en part de l'ordinaire, sans quoi ils débordent de leur photo. */ petit?: [number, number]; /** Accord avec la photo de l'essence : rapport des couleurs moyennes, mesuré sous la même lumière. */ teinte?: [number, number, number]; /** Force des masses d'ombre et de lumière dans le feuillage, 0,4 d'ordinaire. */ masses?: number; /** Second feuillage mêlé au premier : feuilles du pied, sous les épis, puis cœur sombre. */ dessous?: Port }
const CISTE: Port = { haut: 0.95, ouvert: 0.72, pied: 0.16, tiges: 1, rameaux: 1, pas: 0.052, l: 0.105, w: 0.2, nu: 0.05, c: [0.085, 0.17, 0.04], pousse: [0.17, 0.13, 0.02], petit: [0.68, 1] };
const ROMARIN: Port = { haut: 0.58, petit: [0.74, 0.94], ouvert: 0.62, pied: 0.36, tiges: 2.1, rameaux: 1.5, pas: 0.021, l: 0.092, w: 0.1, nu: 0.1, c: [0.085, 0.115, 0.03], pousse: [0.1, 0.09, 0], menu: true };
/** Dans l'ordre : lentisque, puis les cases 0 à 6 de la planche garrigue-1 (romarins, ciste, arbousier, ciste, nerprun, genêt). */
export const PORTS: Port[] = [
  { haut: 0.8, petit: [0.72, 0.98], teinte: [0.48, 0.45, 0.18], ouvert: 0.8, pied: 0.26, tiges: 1.7, rameaux: 1.7, pas: 0.031, l: 0.072, w: 0.29, nu: 0.06, c: [0.07, 0.14, 0.035], pousse: [0.07, 0.09, 0.01], menu: true },
  { ...ROMARIN, teinte: [0.47, 0.46, 0.1] }, { ...ROMARIN, teinte: [0.48, 0.43, 0.1], haut: 0.67, ouvert: 0.5 }, { ...CISTE, teinte: [0.94, 0.89, 0.6] },
  { haut: 0.66, teinte: [0.55, 0.6, 0.35], petit: [0.65, 0.95], ouvert: 1.05, pied: 0.3, tiges: 1.8, rameaux: 1.8, pas: 0.032, l: 0.074, w: 0.31, nu: 0.05, c: [0.24, 0.25, 0.12], pousse: [0.12, 0.1, 0.04], menu: true },
  { ...CISTE, teinte: [1.06, 0.8, 0.55], masses: 0.5, haut: 0.6, ouvert: 0.95, pied: 0.2 }, { haut: 0.72, teinte: [0.57, 0.55, 0.13], petit: [0.75, 1], ouvert: 0.8, pied: 0.2, tiges: 1.4, rameaux: 1.5, pas: 0.045, l: 0.09, w: 0.4, nu: 0.06, c: [0.13, 0.25, 0.035], pousse: [0.1, 0.12, 0], menu: true },
  // Genêt : épis dressés et serrés, blonds au bout, au-dessus d'un pied de feuilles rondes jaune-vert.
  { haut: 0.4, teinte: [0.8, 0.9, 0.7], ouvert: 0.5, pied: 0.37, petit: [0.52, 0.88], tiges: 3.8, rameaux: 0.6, pas: 0.026, l: 0.098, w: 0.1, nu: 0, serre: 0.55, c: [0.17, 0.165, 0.025], pousse: [0.55, 0.52, 0.09], menu: true,
    dessous: { haut: 0.3, ouvert: 0.95, pied: 0.38, petit: [0.62, 0.88], tiges: 1.5, rameaux: 1, pas: 0.036, l: 0.055, w: 0.42, nu: 0.3, c: [0.31, 0.36, 0.03], pousse: [0.14, 0.14, 0], menu: true,
      // Le cœur : de longues feuilles sombres, peu nombreuses, qui bouchent les jours.
      dessous: { haut: 0.27, ouvert: 0.5, pied: 0.34, petit: [0.5, 0.88], tiges: 2.2, rameaux: 0, pas: 0.034, l: 0.125, w: 0.15, nu: 0, serre: 0.8, c: [0.05, 0.044, 0.012], pousse: [0.05, 0.05, 0.01], menu: true } } },
];
/** Contour des feuilles, découpé au pixel dans un losange plus grand qu'elles : courbe de près comme de loin, sans facettes en plus. `vLong` : le long (0 à 1 dans la feuille) et en travers (-1 à 1) ; le long est décalé de -10 par forme : feuille, bractée, feuille ronde, pétale. */
export const limbe = (retrait = '0.') => `float formeL = vLong.x < 1.5 ? floor((2. - vLong.x) * .1) : 0., uL = vLong.x + 10. * formeL, vL = abs(vLong.y), bordL = (formeL > 1.5 ? 1. - length(vec2(uL * 2. - 1., vL)) : 2.6 * sqrt(max(uL, 0.)) * (1. - uL) + min(uL, 0.) * 4. - vL) - (${retrait}), pasL = max(fwidth(bordL), 1e-4);
    if (vLong.x < 1.5) { float aL = clamp(bordL / pasL + .5, 0., 1.); if (aL < .06) discard; diffuseColor.a *= aL; }`;
/** Arbustes à grandes tiges, en volume : rameaux rougeâtres qui se courbent, feuilles alternes pliées sur leur nervure. `uv` : le long, en travers (-1 à 1) ; au-delà de 1 : bois. `fin` : 2 pour le PC, 1 et 0 pour les téléphones. */
export function tiges(plantes: { p: [number, number, number]; t: number }[], fin: number, graine = 0, port = CISTE) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], ix: number[] = [], V = THREE.Vector3, Y = new V(0, 1, 0), pas = port.pas * [port.menu ? 3 : 2.3, port.menu ? 2.3 : 1.4, port.menu ? 2.1 : 1][fin], rangs = fin > 1 && !port.menu ? [[0.3, 1.45], [0.65, 0.78]] : [[0.3, 1.45]], cotes = port.menu ? 3 : [3, 3, 5][fin];
  const met = (p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, c: number[], l: number) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v); col.push(c[0] * l, c[1] * l, c[2] * l); return pos.length / 3 - 1; };
  plantes.forEach(({ p, t }, j) => {
    const r = rng((j + graine) * 53 + 11), pied = new V(...p), H = t * port.haut, centre = new V(p[0], p[1] + H * 0.35, p[2]);
    /** Un rameau : départ, direction, longueur, grosseur ; `nu` : part sans feuilles. */
    const rameau = (d: THREE.Vector3, dir: THREE.Vector3, L: number, e: number, nu: number, rang: number) => {
      const N = rang ? 3 : fin > 1 && !port.menu ? 7 : 5, axe: THREE.Vector3[] = [d.clone()], sens: THREE.Vector3[] = [], c = dir.clone().normalize(), vers = new V(r() - 0.5, 0, r() - 0.5).multiplyScalar(0.5);
      for (let i = 0; i < N; i++) { c.addScaledVector(Y, 0.1).addScaledVector(vers, 1 / N).normalize(); sens.push(c.clone()); axe.push(axe[i].clone().addScaledVector(c, L / N)); } sens.push(c.clone());
      const i0 = pos.length / 3; axe.forEach((q, i) => { const a = new V(1, 0, 0).cross(sens[i]).normalize(), b = a.clone().cross(sens[i]), g = e * (1 - 0.75 * (i / N)); for (let k = 0; k < cotes; k++) { const w = (k / cotes) * Math.PI * 2, n = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); met(q.clone().addScaledVector(n, g), n, 2 + i / N, 0, [0.13, 0.085, 0.05], 0.45 + 0.55 * Math.min(1, (q.y - pied.y) / (H * 0.5))); } });
      for (let i = 0; i < N; i++) for (let k = 0; k < cotes; k++) { const a = i0 + i * cotes + k, b = i0 + i * cotes + ((k + 1) % cotes); ix.push(a, b, a + cotes, b, b + cotes, a + cotes); }
      const M = Math.ceil((L * (1 - nu)) / pas); let tour = r() * 6;
      for (let m = 0; m <= M; m++) {
        const u = nu + (1 - nu) * (m / M), f = Math.min(N - 1e-3, u * N), i = Math.floor(f), q = axe[i].clone().lerp(axe[i + 1], f - i), s = sens[i], a = new V(1, 0, 0).cross(s).normalize(), b = a.clone().cross(s); tour += 2.4 + (r() - 0.5) * 0.5;
        const hors = a.multiplyScalar(Math.cos(tour)).addScaledVector(b, Math.sin(tour)), o = m === M ? 0.15 : (0.55 + 0.55 * (1 - u) + (r() - 0.5) * 0.3) * (port.serre ?? 1), long = s.clone().multiplyScalar(Math.cos(o)).addScaledVector(hors, Math.sin(o)).normalize(), trav = long.clone().cross(s).normalize(); if (trav.lengthSq() < 0.5) trav.crossVectors(long, hors).normalize();
        const haut = trav.clone().cross(long).normalize(); if (haut.dot(s) < 0) { haut.negate(); }
        const l = port.l * (1 + r() * 0.48) * (1 - 0.35 * u ** 4) * [1.45, port.menu ? 1.32 : 1.2, port.menu ? 1.28 : 1][fin], w = l * port.w, plie = 0.34, jeune = Math.max(0, u - 0.72) * 2.6, g = r(), base = q.clone().addScaledVector(long, 0.012), dehors = q.clone().sub(centre).normalize();
        const c = port.c.map((k, i) => k * (0.95 + 0.5 * g) + port.pousse[i] * jeune), lum = 0.4 + 0.6 * Math.min(1, Math.hypot(q.x - pied.x, (q.y - pied.y) * 0.8, q.z - pied.z) / (H * 0.62));
        const pt = (x: number, z: number) => base.clone().addScaledVector(long, l * x).addScaledVector(trav, z * w).addScaledVector(haut, Math.abs(z) * w * plie - l * 0.22 * x * x), nn = (z: number) => haut.clone().addScaledVector(trav, -z * 0.45).addScaledVector(dehors, 0.35).normalize();
        const deb = met(pt(-0.25, 0), nn(0), -0.25, 0, c, lum); let av: number[] | undefined;
        for (const [x, la] of rangs) { const C = [-la, 0, la].map((z) => met(pt(x, z), nn(z), x, z, c, lum)); if (av) ix.push(av[0], av[1], C[0], av[1], C[1], C[0], av[1], av[2], C[1], av[2], C[2], C[1]); else ix.push(deb, C[1], C[0], deb, C[2], C[1]); av = C; }
        const fini = met(pt(1.05, 0), nn(0), 1.05, 0, c, lum); ix.push(av![0], av![1], fini, av![1], av![2], fini);
      }
      if (rang) return;
      for (let k = 0, K = Math.round([1, 2, 4][fin] * port.rameaux); k < K; k++) { const u = 0.25 + 0.5 * ((k + r()) / K), i = Math.floor(u * N), a = r() * 6.28; rameau(axe[i].clone(), sens[i].clone().addScaledVector(new V(Math.cos(a), 0.15, Math.sin(a)), 0.9), L * (0.3 + 0.2 * r()), e * 0.55, 0.12, 1); }
    };
    const n = Math.round([6, 10, 13][fin] * Math.min(1.5, 0.55 + t * 0.4) * port.tiges);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), q = Math.sqrt((i + 0.3) / n), pc = 0.12 + q * port.ouvert; rameau(new V(p[0] + Math.cos(a) * q * t * port.pied, p[1] - 0.04, p[2] + Math.sin(a) * q * t * port.pied), new V(Math.cos(a) * pc, 1, Math.sin(a) * pc), H * (1 - 0.35 * q) * (0.75 + r() * 0.4), (0.0045 + 0.0028 * t) * (port.menu ? 0.7 : 1), port.nu, 0); }
  });
  const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q)); g.setIndex(ix); return g;
}

/** Touffe de longues feuilles souples qui montent, s'arquent et retombent ; `l` : longueur, `q` : ouverture. */
export function touffeFine(l: number, q: number, a: number, n: number) {
  const r = rng(Math.floor(a * 1000) + 7), g = Math.max(1, n > 9 ? 4 : n > 5 ? 3 : 1);
  return feuilles(Array.from({ length: g }, (_, k) => { const x = l * (0.62 + r() * 0.42); return { a: a - Math.PI / 2 + k * 2.1 + r(), r: 0.04 + r() * 0.12, h: 0, e: 1.5 - q * 0.62 - r() * 0.25, plie: 1.1 + r() * 1.3, ou: 0.5 + r() * 0.2, l: x, w: 0.03 + r() * 0.014, creux: 0.55, ep: 0.006, graine: r(), age: r() * 0.95, dents: 0, vrille: (r() - 0.5) * 1.6, sol: 0.03 }; }), n, ruban);
}

/** Couleur d'une feuille charnue (ou souple) : pruine, stries, empreintes des voisines, bord corné, épine, cicatrices et feuilles sèches. */
export const FEUILLE = {
  sommet: (s: string) => 'attribute vec3 aFeuille; varying vec3 vFeuille; varying vec2 vLong;\n' + s.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFeuille = aFeuille; vLong = uv;'),
  teinte: (souple: boolean) => `
    float gF = vFeuille.x, vieux = smoothstep(1., 1.2, vFeuille.y), uF = vLong.x, vF = vLong.y, prF = 1. - smoothstep(9., 26., length(vViewPosition));
    vec4 n1 = texture2D(uBruit, vec2(vF * .16 + gF * 7.1, uF * .55 + gF)), n2 = texture2D(uBruit, vec2(vF * .9 + gF * 3.3, uF * .11 + gF * 5.));
    ${souple ? `vec3 cF = mix(vec3(.075, .17, .035), vec3(.15, .25, .06), gF) * (.8 + n1.g * .4); cF *= mix(1., .82 + .36 * n2.a, prF); cF = mix(cF, vec3(.24, .33, .12), smoothstep(.16, .03, abs(vF)) * .45 * prF); cF = mix(cF, vec3(.33, .26, .1), smoothstep(.86, 1., uF) * .8);`
      : `vec3 cF = mix(vec3(.185, .3, .265), vec3(.27, .37, .25), clamp(gF * .7 + vFeuille.y * .35, 0., 1.));
    cF *= .74 + .5 * smoothstep(.25, .75, texture2D(uBruit, vec2(vF * .05 + gF * 3., uF * .42 + gF * 9.)).r); // bandes de croissance
    cF *= mix(1., .86 + .28 * n2.a, prF);
    float eF = 0.; for (int k = 0; k < 2; k++) { float c = k == 0 ? .3 : -.42, haut = k == 0 ? .86 : .62; eF = max(eF, smoothstep(.05, .0, abs(abs(vF - c * (1. - uF)) - .62 * (1. - pow(clamp(uF / haut, 0., 1.), 2.2)) - .05 * abs(fract(uF * 13.) - .5))) * step(uF, haut)); }
    cF = mix(cF, cF * 1.45 + .03, eF * .5 * (1. - vFeuille.z) * mix(.5, 1., prF)); // empreinte des feuilles voisines
    cF = mix(cF, vec3(.43, .45, .24), smoothstep(.2, 0., uF) * .7);
    cF = mix(cF, vec3(.2, .12, .055), smoothstep(.93, 1., abs(vF)) * .75);
    cF = mix(cF, vec3(.23, .15, .07), smoothstep(.8, .84, n1.a) * .4 * prF);
    cF = mix(cF, vec3(.028, .016, .012), smoothstep(.93, .955, uF)); cF *= 1. - .12 * vFeuille.z;`}
    cF = mix(cF, mix(vec3(.15, .115, .075), vec3(.31, .25, .165), n1.g) * (.7 + .5 * n2.a), vieux);
    diffuseColor.rgb *= cF;`,
};
