import * as THREE from 'three';
import { lerp, rng, smoothstep } from '../core/math';
import { anisotropie, finesse } from '../core/toile';
import type { Look } from './rig';

/** Traits de chaque visage, en mètres ; `y` est compté depuis le centre de la tête. */
interface Traits { peau: string; levres: string; sourcil: string; iris: [string, string]; haut: number; bas: number; fente: number; oeilX: number; oeilY: number; oeilR: number; irisR: number; arcade: number; nez: number; nezL: number; nezY: number; bouche: number; lippe: number; joue: number; sourcilE: number; sourcilY: number; khol: number; teint: number }
const TRAITS: Record<Look, Traits> = {
  homme: { peau: '#b07c56', levres: '#8f5745', sourcil: '#1b120d', iris: ['#2a170c', '#6b4122'], haut: 0.0044, bas: 0.0038, fente: 0.0145, oeilX: 0.0325, oeilY: 0.009, oeilR: 0.0122, irisR: 0.0061, arcade: 0.0055, nez: 0.0215, nezL: 0.0135, nezY: -0.031, bouche: 0.0245, lippe: 0.85, joue: 0.001, sourcilE: 0.0048, sourcilY: 0.0265, khol: 0.35, teint: 0.75 },
  femme: { peau: '#c18e68', levres: '#a8584a', sourcil: '#1a110d', iris: ['#2e1a0e', '#7a4c27'], haut: 0.0064, bas: 0.0045, fente: 0.0152, oeilX: 0.032, oeilY: 0.009, oeilR: 0.0122, irisR: 0.0063, arcade: 0.002, nez: 0.017, nezL: 0.011, nezY: -0.028, bouche: 0.022, lippe: 1.1, joue: 0.003, sourcilE: 0.0034, sourcilY: 0.0285, khol: 1, teint: 0.6 },
  garcon: { peau: '#b98560', levres: '#a8685a', sourcil: '#1d130e', iris: ['#2a170c', '#70451f'], haut: 0.0066, bas: 0.0047, fente: 0.0142, oeilX: 0.0315, oeilY: 0.004, oeilR: 0.0124, irisR: 0.0066, arcade: 0.0006, nez: 0.0125, nezL: 0.0105, nezY: -0.0255, bouche: 0.0195, lippe: 0.95, joue: 0.0052, sourcilE: 0.0034, sourcilY: 0.0225, khol: 0.25, teint: 1 },
};
const g = (d: number, s: number) => { const q = (d / s) * (d / s); return q > 9 ? 0 : Math.exp(-q); };
const YB = -0.0625;

/** Barbe et moustache de l'homme : positif à l'intérieur, selon la direction. */
function barbe(x: number, y: number, z: number) {
  if (z < -0.06) return -1;
  const ax = Math.abs(x), joue = -0.47 - ax * 0.12 + smoothstep(0.4, 0.92, ax) * 0.8 - y;
  const moustache = Math.min(0.078 - Math.abs(y + 0.4 + ax * ax * 0.9), 0.4 - ax), coin = Math.min(0.075 - Math.abs(ax - 0.33), y + 0.75, -0.4 - y);
  return Math.max(joue, moustache, coin);
}

/** Crâne et visage : ellipsoïde resserré à la mâchoire, puis arcades, orbites, nez, lèvres et menton en relief. */
export function forme(x: number, y: number, z: number, look: Look, yeux = false): [number, number, number] {
  const t = TRAITS[look], enfant = look === 'garcon', jaw = smoothstep(0, -0.95, y) * (enfant ? 0.5 : look === 'femme' ? 0.95 : 0.85), face = smoothstep(0.05, 0.6, z);
  let X = x * (0.094 - jaw * 0.026) * etroit(y, z, enfant ? 0.17 : 0.1), Z = z * (0.106 - jaw * 0.012) + jaw * 0.014 * face; const Y = y * (enfant && y < 0 ? 0.116 : 0.123) * (1 - 0.17 * smoothstep(0.5, -0.25, z) * smoothstep(-0.3, -0.85, y)), A = Math.abs(X);
  // Tempes creusées, pommettes et joues.
  X -= Math.sign(X) * 0.0035 * g(Y - 0.03, 0.02) * smoothstep(0.3, 0.8, z) * smoothstep(0.03, 0.06, A);
  Z += face * (t.arcade * g(Y - 0.027, 0.0095) * smoothstep(0.062, 0.03, A) + 0.0035 * g(A - 0.046, 0.016) * g(Y + 0.018, 0.013) + t.joue * g(A - 0.04, 0.02) * g(Y + 0.038, 0.02));
  Z -= face * 0.0115 * g(A - t.oeilX, 0.018) * g(Y - t.oeilY, 0.0125);
  // Nez : arête, pointe, ailes, puis dessous franchement rentré.
  const h0 = t.oeilY + 0.012, k = Math.min(1, Math.max(0, (h0 - Y) / (h0 - t.nezY))), sous = smoothstep(t.nezY - 0.0125, t.nezY - 0.0045, Y), haut = smoothstep(h0 + 0.014, h0 - 0.004, Y);
  Z += face * sous * haut * (lerp(0.0035, t.nez * 0.72, k ** 1.2) * g(A, lerp(0.0056, t.nezL * 0.66, k)) + t.nez * 0.34 * g(A, 0.0075) * g(Y - t.nezY, 0.0085) + t.nez * 0.42 * g(A - t.nezL * 0.86, 0.0048) * g(Y - t.nezY + 0.003, 0.0062));
  // Bouche : volume des dents, lèvres charnues et fente qui les sépare.
  const m = Math.sqrt(Math.max(0, 1 - (X / t.bouche) ** 2)), sourire = enfant ? (X / t.bouche) ** 2 * 0.0035 : (X / t.bouche) ** 2 * 0.001, b = Y - YB - sourire;
  Z += face * (0.0035 * g(X, 0.026) * g(Y + 0.06, 0.022) + m * t.lippe * (0.0036 * g(b - 0.0042, 0.0036) + 0.0048 * g(b + 0.0052, 0.0044)) - 0.0034 * g(b, 0.0014) * Math.sqrt(m) - 0.003 * g(b + 0.0155, 0.0045) * g(X, 0.02) - 0.0012 * g(X, 0.0032) * g(b - 0.014, 0.006));
  Z -= face * 0.0016 * g(A - t.bouche - 0.003, 0.004) * g(b, 0.005);
  Z += face * 0.0065 * g(Y + 0.099, 0.014) * g(X, enfant ? 0.017 : 0.021);
  if (look === 'homme') { const f = 0.0045 * smoothstep(-0.02, 0.12, barbe(x, y, z)); X += x * f; Z += z * f; }
  if (yeux && z > 0.3) { // paupières tendues sur le globe
    const dx = A - t.oeilX, dy = Y - t.oeilY, R = t.oeilR + 0.0011, q = R * R - dx * dx - dy * dy;
    if (q > 0) { const l = oeilZ(look) + Math.sqrt(q), d = l - Z; Z += d > 0 ? d : 0.0012 * Math.exp(d * 600); }
  }
  return [X, Y, Z];
}
/** Visage plus étroit que le crâne, surtout vers le bas. */
const etroit = (y: number, z: number, k: number) => 1 - k * smoothstep(0.4, -0.4, y) * smoothstep(-0.25, 0.4, z);
/** Profondeur du centre du globe, calée sur le fond de l'orbite. */
const profondeurs = new Map<Look, number>();
function oeilZ(look: Look) {
  if (!profondeurs.has(look)) { const t = TRAITS[look], y = t.oeilY / 0.123, x = t.oeilX / 0.094, z = Math.sqrt(1 - x * x - y * y); profondeurs.set(look, forme(x, y, z, look)[2] - t.oeilR + 0.0052); }
  return profondeurs.get(look)!;
}

/** Tour et hauteur de la grille, resserrés sur le visage. */
const tour = (t: number) => Math.PI * (0.34 * t + 0.66 * Math.sign(t) * Math.abs(t) ** 2.4);
const etage = (v: number) => { const s = v * 2 - 1, k = 0.42 * s + 0.58 * Math.sign(s) * Math.abs(s) ** 2.6; return Math.min(1, Math.max(-1, -0.16 - k + 0.16 * k * k)); };

/** Coque de cheveux ou de barbe, avec le dépliage d'une sphère ordinaire. */
export function headGeo(inflate = 0, look: Look = 'homme') {
  const s = new THREE.SphereGeometry(1, 64, 52), p = s.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), [X, Y, Z] = forme(x, y, z, look); p.setXYZ(i, X + x * inflate, Y + y * inflate, Z + z * inflate); }
  s.computeVertexNormals(); return s;
}

function tete(look: Look) {
  const [nu, nv] = finesse.textures < 1 ? [84, 72] : [120, 100], s = new THREE.PlaneGeometry(1, 1, nu, nv), p = s.getAttribute('position'), uv = s.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = 0.5 - p.getY(i), a = tour(u), y = etage(v), q = Math.sqrt(Math.max(0, 1 - y * y));
    p.setXYZ(i, ...forme(Math.sin(a) * q, y, Math.cos(a) * q, look, true)); uv.setXY(i, u / 2 + 0.5, 1 - v);
  }
  s.computeVertexNormals();
  // La couture de la nuque et les pôles gardent une normale continue.
  const n = s.getAttribute('normal'), w = nu + 1; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu, m = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, m.x, m.y, m.z); n.setXYZ(b, m.x, m.y, m.z); }
  return s;
}

/** Chaque peau n'est peinte qu'une fois, même si l'on change plusieurs fois de personnage. */
const peints = new Map<Look, HTMLCanvasElement>();
/** Peau peinte point par point : carnation, lèvres, sourcils poil à poil, cils, et l'ouverture des yeux découpée. */
function peau(look: Look) {
  const t = TRAITS[look], N = finesse.textures < 1 ? 576 : 1024, deja = peints.get(look), cv = deja ?? document.createElement('canvas'), fini = () => { const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = anisotropie(); return x; };
  if (deja) return fini();
  cv.width = cv.height = N; peints.set(look, cv);
  const c = cv.getContext('2d')!, img = c.createImageData(N, N), d = img.data, r = rng(41), rvb = (h: string) => { const k = new THREE.Color(h).convertLinearToSRGB(); return [k.r, k.g, k.b]; };
  const P = rvb(t.peau), L = rvb(t.levres), S = rvb(t.sourcil), homme = look === 'homme', femme = look === 'femme';
  // Bruit doux pour les marbrures, et mèches de poils.
  const G = 64, gr = Float32Array.from({ length: G * G }, () => r()), bruit = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, m = i & 63, n = (i + 1) & 63, h = (j & 63) << 6, k = ((j + 1) & 63) << 6, e = gr[h + m], f = gr[k + m]; return (e + (gr[h + n] - e) * a) * (1 - b) + (f + (gr[k + n] - f) * a) * b; };
  for (let j = 0; j < N; j++) {
    const y = etage((j + 0.5) / N), q = Math.sqrt(1 - y * y);
    for (let i = 0; i < N; i++) {
      const a = tour(((i + 0.5) / N) * 2 - 1), x = Math.sin(a) * q, z = Math.cos(a) * q, o = (j * N + i) * 4;
      let R = P[0], V = P[1], B = P[2], alpha = 1; const mele = (k: number[], f: number) => { R = lerp(R, k[0], f); V = lerp(V, k[1], f); B = lerp(B, k[2], f); }, ton = (f: number, e = f, h = f) => { R *= f; V *= e; B *= h; };
      const n1 = bruit(a * 11 + 3, y * 13), n2 = bruit(a * 60, y * 62 + 7), n3 = r(); let k = 0.955 + n1 * 0.06 + n2 * 0.03 + (n3 - 0.5) * 0.025; ton(k);
      // Barbe poil à poil : le bord s'éclaircit au lieu d'être découpé.
      const pilosite = () => { const e = barbe(x, y, z); if (e < -0.07) return; const m1 = bruit(a * 230 + y * 24, y * 34), m2 = bruit(a * 330 - y * 50, y * 40 + 11), f = smoothstep(-0.035, 0.075, e + (m1 * 0.6 + m2 * 0.4 - 0.5) * 0.13); const s = 0.45 + (m1 * 0.6 + m2 * 0.4) * 1.15 + r() * 0.12; mele([0.2 * s, 0.137 * s, 0.1 * s], f * (0.78 + 0.18 * smoothstep(0, 0.16, e))); };
      if (homme && z <= 0.12) pilosite();
      if (z > 0.12) {
        const jaw = smoothstep(0, -0.95, y) * (look === 'garcon' ? 0.5 : femme ? 0.95 : 0.85), X = x * (0.094 - jaw * 0.026) * etroit(y, z, look === 'garcon' ? 0.17 : 0.1), Y = y * (look === 'garcon' && y < 0 ? 0.116 : 0.123), A = Math.abs(X), cote = Math.sign(X);
        // Sang sous la peau : joues, nez, menton ; front un peu plus jaune.
        k = t.teint * (g(A - 0.043, 0.02) * g(Y + 0.027, 0.018) * 0.8 + g(X, 0.012) * g(Y - t.nezY, 0.012) * 0.7 + g(X, 0.018) * g(Y + 0.1, 0.012) * 0.3); ton(1 + 0.03 * k, 1 - 0.13 * k, 1 - 0.14 * k);
        // Creux : sous le nez, narines, sillons, coin des yeux.
        k = g(A - t.nezL * 0.5, 0.0032) * g(Y - t.nezY + 0.0088, 0.0024); mele([0.16, 0.07, 0.05], Math.min(1, k * 1.15) * 0.85);
        ton(1 - 0.16 * g(A - t.nezL * 1.35, 0.0028) * g(Y - t.nezY + 0.001, 0.007));
        const sillon = t.nezL * 1.3 + (t.nezY - Y) * 0.52; if (Y < t.nezY && Y > YB - 0.004) ton(1 - (homme ? 0.11 : 0.035) * g(A - sillon, 0.0022));
        // Yeux : ourlet des paupières, cils, khôl, pli de la paupière et cerne.
        const s = (A - t.oeilX) / t.fente, dy = Y - t.oeilY - (A - t.oeilX) * 0.07, H = t.haut * Math.max(0, 1 - Math.abs(s) ** 2.3), W = -t.bas * Math.max(0, 1 - Math.abs(s) ** 2), bord = Math.max(dy - H, W - dy), ds = Math.abs(s);
        if (ds < 1.9 && Math.abs(dy) < 0.016) {
          ton(1 - 0.13 * g(ds, 1.25) * g(dy - 0.002, 0.0105), 1 - 0.17 * g(ds, 1.25) * g(dy - 0.002, 0.0105), 1 - 0.15 * g(ds, 1.25) * g(dy - 0.002, 0.0105));
          const pli = t.haut * 1.05 + 0.0036 * Math.sqrt(Math.max(0, 1 - (s / 1.22) ** 2)); ton(1 - 0.34 * g(dy - pli, 0.0008) * smoothstep(1.25, 0.7, ds));
          ton(1 - 0.12 * g(dy + t.bas + 0.0042, 0.0013) * smoothstep(1.1, 0.4, ds));
          if (ds < 1) alpha = Math.min(1, Math.max(0, 0.5 + bord / 0.0006)); else alpha = 1;
          const queue = s > 0.9 ? femme ? smoothstep(1.55, 0.95, s) : smoothstep(1.12, 0.95, s) : smoothstep(-1.08, -0.9, s), axe = s > 0.9 ? dy - (s - 0.9) * 0.0045 * (femme ? 1 : 0.3) : dy;
          const cils = g(Math.max(0, axe - (ds < 1 ? H : 0)), 0.0007 + 0.0011 * t.khol) * (axe > -0.0008 ? 1 : 0) * queue, dessous = g(Math.max(0, W - dy), 0.0006 + 0.0006 * t.khol) * (dy < 0 ? 1 : 0) * smoothstep(1.04, 0.9, ds);
          mele([0.05, 0.03, 0.025], Math.min(1, cils) * 0.95); mele(femme ? [0.07, 0.04, 0.035] : [0.5, 0.27, 0.21], dessous * (femme ? 0.85 : 0.6));
        }
        // Sourcils : poils couchés vers la tempe, plus serrés au centre.
        const u = (A - 0.0125) / (femme ? 0.042 : 0.043); if (u > -0.1 && u < 1.1) {
          const axe = t.sourcilY + 0.0055 * Math.sin(Math.min(1, u * 1.12) * 2.5) - 0.0075 * Math.max(0, u - 0.55), e = t.sourcilE * (0.55 + 0.6 * smoothstep(-0.05, 0.3, u)) * smoothstep(1.06, 0.45, u), v = (Y - axe) / Math.max(e, 1e-4), meche = bruit(A * 1500 - Y * 900 + (cote > 0 ? 9 : 31), (Y - A * lerp(-0.9, 0.35, Math.min(1, u * 1.8))) * 3400), f = smoothstep(1.12, 0.35, Math.abs(v)) * smoothstep(-0.08, 0.1, u); mele(S, Math.min(1, f * (0.45 + meche * 0.95)) * 0.93);
        }
        // Lèvres : arc de Cupidon, ourlet, gerçures et ligne sombre.
        if (homme) pilosite();
        const m = X / t.bouche, sourire = look === 'garcon' ? m * m * 0.0035 : m * m * 0.001, b = Y - YB - sourire, up = t.lippe * 0.0078 * Math.max(0, 1 - Math.abs(m) ** 1.7) - 0.0016 * g(X, 0.0036), lo = -t.lippe * 0.0098 * Math.max(0, 1 - m * m);
        if (Math.abs(m) < 1.08 && b > -0.02 && b < 0.018) {
          const f = smoothstep(-0.0007, 0.0009, up - b) * smoothstep(-0.0007, 0.0009, b - lo); mele(L, f * 0.8); ton(1 - f * 0.09 * bruit(X * 2600, Y * 260)); if (b > 0) ton(1 - 0.1 * f); else ton(1 + 0.05 * f * g(b + 0.0055, 0.002));
          mele([0.2, 0.08, 0.06], g(b, 0.0007) * smoothstep(1.06, 0.88, Math.abs(m)) * 0.8);
        }
        // Ombre de barbe et ridules de l'homme.
        if (homme) { const f = smoothstep(-0.03, -0.055, Y) * 0.2; ton(1 - f, 1 - f * 0.95, 1 - f * 0.8); for (const [w, h] of [[1.25, 0.001], [1.3, -0.0035]]) ton(1 - 0.12 * g(dy - h - (s - w) * -0.003, 0.0005) * smoothstep(w - 0.1, w + 0.05, s) * smoothstep(w + 0.55, w + 0.2, s)); }
        if (look === 'garcon' && bruit(X * 620 + 5, Y * 620) > 0.86) ton(1 - 0.09 * g(A - 0.028, 0.02) * g(Y + 0.018, 0.01));
      }
      d[o] = R * 255; d[o + 1] = V * 255; d[o + 2] = B * 255; d[o + 3] = alpha * 255;
    }
  }
  c.putImageData(img, 0, 0); return fini();
}

/** Globe vu de face : blanc jamais tout à fait blanc, iris strié, pupille, ombre des cils et reflet. */
function irisTex(t: Traits) {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d')!, M = N / 2, I = (t.irisR / t.oeilR) * M, r = rng(8);
  let q = c.createRadialGradient(M, M, I, M, M, M); q.addColorStop(0, '#e6ded6'); q.addColorStop(0.6, '#d9cbc1'); q.addColorStop(1, '#b98a7c'); c.fillStyle = q; c.fillRect(0, 0, N, N);
  q = c.createRadialGradient(M, M, I * 0.2, M, M, I); q.addColorStop(0, t.iris[1]); q.addColorStop(0.65, t.iris[1]); q.addColorStop(0.9, t.iris[0]); q.addColorStop(1, 'rgb(20 12 8 / .55)'); c.fillStyle = q; c.beginPath(); c.arc(M, M, I, 0, 7); c.fill();
  for (let i = 0; i < 110; i++) { const a = r() * 6.28, k = 0.45 + r() * 0.45; c.strokeStyle = r() < 0.5 ? 'rgb(210 150 90 / .16)' : 'rgb(20 10 5 / .22)'; c.lineWidth = 1 + r(); c.beginPath(); c.moveTo(M + Math.cos(a) * I * 0.4, M + Math.sin(a) * I * 0.4); c.lineTo(M + Math.cos(a) * I * k, M + Math.sin(a) * I * k); c.stroke(); }
  c.fillStyle = '#080504'; c.beginPath(); c.arc(M, M, I * 0.42, 0, 7); c.fill();
  q = c.createLinearGradient(0, M - t.haut / t.oeilR * M * 1.15, 0, M + I * 0.35); q.addColorStop(0, 'rgb(20 10 8 / .72)'); q.addColorStop(1, 'rgb(20 10 8 / 0)'); c.fillStyle = q; c.fillRect(0, 0, N, M + I * 0.35);
  c.fillStyle = 'rgb(255 255 255 / .9)'; c.beginPath(); c.ellipse(M - I * 0.3, M - I * 0.28, I * 0.13, I * 0.17, 0.3, 0, 7); c.fill(); c.fillStyle = 'rgb(255 255 255 / .22)'; c.beginPath(); c.arc(M + I * 0.35, M + I * 0.4, I * 0.13, 0, 7); c.fill();
  const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}

/** Pièces du visage, centrées sur la tête : à poser à la hauteur voulue. */
export function visage(look: Look, uni: THREE.Material) {
  const t = TRAITS[look], out: [THREE.BufferGeometry, THREE.Material][] = [], creux = new THREE.MeshStandardMaterial({ color: new THREE.Color(t.peau).multiplyScalar(0.55), roughness: 0.7 });
  out.push([tete(look), new THREE.MeshStandardMaterial({ map: peau(look), alphaTest: 0.5, roughness: 0.6, userData: { peau: true } })]);
  const oeil = new THREE.MeshStandardMaterial({ map: irisTex(t), roughness: 0.12, userData: { oeil: true } }), z = oeilZ(look);
  for (const k of [-1, 1]) {
    const s = new THREE.SphereGeometry(t.oeilR, 28, 20, 0, Math.PI), p = s.getAttribute('position'), uv = s.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / t.oeilR / 2 + 0.5, p.getY(i) / t.oeilR / 2 + 0.5);
    out.push([s.translate(k * t.oeilX, t.oeilY, z), oeil]);
    // Oreille : conque, hélix enroulé, tragus et lobe.
    const helix = new THREE.CatmullRomCurve3([[0.004, -0.006, 0.006], [0.007, 0.004, 0.012], [0.011, 0.018, 0.009], [0.014, 0.027, -0.002], [0.0155, 0.022, -0.0135], [0.0145, 0.006, -0.0175], [0.011, -0.012, -0.013], [0.006, -0.024, -0.003], [0.003, -0.022, 0.004]].map(([x, y, w]) => new THREE.Vector3(k * x, y, w)));
    const [bx] = forme(0.99, -0.03, -0.08, look), pose = (q: THREE.BufferGeometry, m = uni) => out.push([q.rotateX(-0.12).translate(k * (bx - 0.0055), -0.004, -0.008), m]);
    const pli = new THREE.CatmullRomCurve3([[0.009, -0.012, -0.007], [0.0125, 0, -0.0105], [0.0125, 0.011, -0.008], [0.0105, 0.018, -0.001]].map(([x, y, w]) => new THREE.Vector3(k * x, y, w))); pose(new THREE.TubeGeometry(pli, 16, 0.0026, 7));
    pose(new THREE.TubeGeometry(helix, 30, 0.0036, 8)); pose(new THREE.SphereGeometry(1, 18, 14).scale(0.006, 0.0255, 0.0165).rotateY(k * 0.3).translate(k * 0.0066, 0.001, -0.004)); pose(new THREE.SphereGeometry(1, 14, 10).scale(0.0035, 0.0115, 0.0085).rotateY(k * 0.3).translate(k * 0.0102, -0.005, 0.0005), creux);
    pose(new THREE.SphereGeometry(0.0065, 12, 10).scale(0.6, 1.1, 0.9).translate(k * 0.0065, -0.0225, 0)); pose(new THREE.SphereGeometry(0.0042, 10, 8).scale(0.7, 1.2, 0.8).translate(k * 0.006, -0.004, 0.0095));
  }
  return out;
}
