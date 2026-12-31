import type { Fleurie } from './fleurir';
import * as THREE from 'three';
import { hash2 } from '../core/math';
import { FLOOR, Soup, type House, type Town } from './town';

/** Relief des immeubles du mode réaliste : corniches, appuis, balcons, stores, climatiseurs, descentes d'eau, citernes, antennes et paraboles. */
export interface Rues { /** Bougainvillées contre les murs, jardinières et pots des balcons. */ plantes: Fleurie[]; group: THREE.Group; mats: THREE.MeshStandardMaterial[]; suivre(oeil: THREE.Vector3): void }

const STORES = ['#8d3a2c', '#2f6a4c', '#2f5d82', '#b98a35', '#7c4a3a'], VOLETS = ['#38685c', '#3f6485', '#7a4a2e', '#8d8f86'].map((c) => new THREE.Color(c)), VIDE = [0, 0, 0, 0], LINGE = ['#e9e6dc', '#dfe3e6', '#4d6f9c', '#b8483c', '#d9b45a', '#6e9a86', '#c98a9b', '#39455c'].map((c) => new THREE.Color(c));

/** Garde-corps en fer forgé, répété tous les mètres. */
function grille() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d')!; c.strokeStyle = '#fff'; c.lineWidth = 9;
  for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 32 + 16, 0); c.lineTo(i * 32 + 16, 256); c.stroke(); }
  c.lineWidth = 7; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(i * 64 + 32, 128, 22, 0, 7); c.stroke(); }
  c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 14); c.fillRect(0, 226, 256, 12);
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Même forme, trois fois plus légère en mémoire : quatre sommets par face, normales et teintes sur un octet. */
function compacte(o: THREE.Mesh) {
  const g = o.geometry, n = g.getAttribute('position').count / 6, h = new THREE.BufferGeometry(), ix = new Uint32Array(n * 6), garde = [0, 1, 2, 5];
  for (let i = 0; i < n; i++) ix.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
  const prend = (nom: string, sortie: Float32Array | Int8Array | Uint8Array, taille: number, f: number, norme: boolean) => { const a = g.getAttribute(nom), t = a.itemSize; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) for (let c = 0; c < t; c++) sortie[(i * 4 + k) * taille + c] = f === 1 ? a.array[(i * 6 + garde[k]) * t + c] : Math.round(a.array[(i * 6 + garde[k]) * t + c] * f); h.setAttribute(nom, new THREE.BufferAttribute(sortie, taille, norme)); };
  prend('position', new Float32Array(n * 12), 3, 1, false); prend('uv', new Float32Array(n * 8), 2, 1, false); prend('normal', new Int8Array(n * 16), 4, 127, true); prend('aBaie', new Float32Array(n * 4), 1, 1, false);
  const col = g.getAttribute('color').array; let clair = true; for (let i = 0; i < col.length; i += 97) if (col[i] > 1) clair = false; if (clair) prend('color', new Uint8Array(n * 16).fill(255), 4, 255, true); else prend('color', new Float32Array(n * 12), 3, 1, false);
  h.setIndex(new THREE.BufferAttribute(ix, 1)); g.dispose(); o.geometry = h; return o;
}

export function moulures(town: Town, niveau: 'haute' | 'moyenne' | 'basse'): Rues {
  const riche = niveau !== 'basse', portee = { haute: 190, moyenne: 60, basse: 42 }[niveau], T = 60;
  const lots = new Map<string, { mur: Soup; fer: Soup; x: number; z: number }>(), fer = new THREE.Color('#23282a'), blanc = new THREE.Color('#fff'), clim = new THREE.Color('#d9d7cf'), sombre = new THREE.Color('#3a3c3c'), zinc = new THREE.Color('#8d8f8c'), vitre = new THREE.Color('#28333a');
  const plantes: Rues['plantes'] = [];
  const maison = (h: House, mur: Soup, grilles: Soup) => {
    const s = Math.sin(h.yaw), c = Math.cos(h.yaw), W = h.w / 2, D = h.d / 2, top = h.y0 + h.floors * FLOOR, P = (u: number, y: number, v: number) => [h.x + u * c + v * s, y, h.z - u * s + v * c];
    const pierre = h.tint.clone().lerp(blanc, 0.26).multiplyScalar(0.84), style = hash2(h.seed, 21);
    const quad = (a: number[], b: number[], d: number[], e: number[], t: THREE.Color) => mur.quad(a, b, d, e, VIDE, t);
    const double = (a: number[], b: number[], d: number[], e: number[], t: THREE.Color) => { quad(a, b, d, e, t); quad(b, a, e, d, t); };
    for (const { f, n, pas, u, v, du, dv, L } of town.faces(h)) {
      // Repère de la façade : le long du mur, hauteur, avancée.
      const F = (a: number, y: number, o: number) => P(u + du * a - dv * o, y, v + dv * a + du * o);
      const boite = (a0: number, a1: number, y0: number, y1: number, o0: number, o1: number, t: THREE.Color, bouts = true) => {
        quad(F(a0, y0, o1), F(a1, y0, o1), F(a1, y1, o1), F(a0, y1, o1), t); quad(F(a0, y1, o1), F(a1, y1, o1), F(a1, y1, o0), F(a0, y1, o0), t); quad(F(a0, y0, o0), F(a1, y0, o0), F(a1, y0, o1), F(a0, y0, o1), t);
        if (bouts) { quad(F(a0, y0, o0), F(a0, y0, o1), F(a0, y1, o1), F(a0, y1, o0), t); quad(F(a1, y0, o1), F(a1, y0, o0), F(a1, y1, o0), F(a1, y1, o1), t); }
      };
      const planter = (a: number, y: number, o: number, ha: number, genre: Fleurie['genre'], graine: number) => { const q = F(a, y, o), d = F(a, y, o + 1); plantes.push({ p: [q[0], q[1], q[2]], cap: Math.atan2(d[0] - q[0], d[2] - q[2]), h: ha, genre, graine }); };
      const rue = f === 0, libre = (a: number, y: number) => { const q = F(a, y, 1.3); return town.toit(q[0], q[2]) < y; };
      const climatiseur = (a: number, q: number) => {
        const C = (r: number, z: number) => { const t = (z / 8) * Math.PI * 2; return F(a - 0.08 + Math.cos(t) * r, q + 0.29 + Math.sin(t) * r, 0.385); };
        boite(a - 0.41, a + 0.41, q, q + 0.58, 0.08, 0.38, clim); for (const e of [a - 0.3, a + 0.26]) boite(e, e + 0.04, q - 0.05, q, 0, 0.36, sombre);
        for (let z = 0; z < 8; z += 2) quad(F(a - 0.08, q + 0.29, 0.385), C(0.22, z), C(0.22, z + 1), C(0.22, z + 2), sombre);
        boite(a + 0.43, a + 0.47, q - 0.5, q + 0.2, 0, 0.05, clim);
      };
      // Murs de côté : corniche, descente d'eau et ses raccords, fil à linge tendu entre deux étages.
      if (!rue && libre(L / 2, top - 0.5)) {
        const g = L * (0.2 + hash2(h.seed + f, 74) * 0.6);
        if (f !== 2 && !h.tiled) { boite(0, L, top - 0.2, top - 0.02, 0, 0.16, pierre); boite(0, L, top - 0.02, top + 0.1, 0, 0.3, pierre); }
        const pied = [h.y0, ...Array.from({ length: h.floors - 1 }, (_, j) => h.y0 + (j + 1) * FLOOR)].find((y) => libre(g, y + 0.4)) ?? top;
        if (riche && top - pied > 2) { const tuyau = hash2(h.seed + f, 75) < 0.5 ? zinc : pierre; boite(g, g + 0.11, pied, top - 0.2, 0.02, 0.13, tuyau); for (let y = pied + FLOOR - 0.5; y < top - 0.6; y += FLOOR) { boite(g - 0.03, g + 0.14, y, y + 0.09, 0, 0.16, tuyau); boite(g + 0.11, g + 0.95, y - 0.2, y - 0.13, 0.03, 0.1, tuyau); } }
        const j = 1 + Math.floor(hash2(h.seed + f, 76) * (h.floors - 1)), y = h.y0 + j * FLOOR + 0.35;
        if (riche && h.floors > 1 && hash2(h.seed + f, 77) < 0.45 && libre(L / 2, y - 1)) {
          const a0 = L * 0.12, a1 = L * 0.88; for (const e of [a0, a1]) boite(e, e + 0.04, y - 0.02, y + 0.03, 0, 0.62, sombre);
          for (const o of [0.34, 0.58]) { boite(a0, a1, y, y + 0.014, o, o + 0.014, sombre, false); let a = a0 + 0.3; for (let q = 0; a < a1 - 0.8; q++) { const R = (b: number) => hash2(h.seed + q * 3 + f, o > 0.4 ? 1 : 2, b), w = 0.4 + R(78) * 0.75, t = LINGE[Math.floor(R(79) * LINGE.length)], yb = y - 0.45 - R(80) * 0.7; if (R(81) < 0.72) { double(F(a, yb, o + 0.03), F(a + w / 2, yb + 0.03, o + 0.09), F(a + w / 2, y + 0.012, o + 0.007), F(a, y + 0.012, o + 0.007), t); double(F(a + w / 2, yb + 0.03, o + 0.09), F(a + w, yb, o), F(a + w, y + 0.012, o + 0.007), F(a + w / 2, y + 0.012, o + 0.007), t); } a += w + 0.06 + R(82) * 0.2; } }
        }
      }
      if (rue || f === 2) {
        if (!h.tiled) { boite(0, L, top - 0.2, top - 0.02, 0, 0.16, pierre); boite(0, L, top - 0.02, top + 0.1, 0, 0.3, pierre); }
        if (h.floors > 1 && rue) boite(0, L, h.y0 + FLOOR - 0.12, h.y0 + FLOOR + 0.08, 0, 0.13, pierre);
      }
      if (!h.tiled) boite(-0.06, L + 0.06, top + 0.88, top + 0.97, -0.24, 0.07, pierre);
      // Soubassement plus sombre, interrompu devant les portes et les boutiques ; chaînes d'angle ; câbles qui courent d'une maison à l'autre.
      const bas = h.tint.clone().multiplyScalar(0.62).lerp(sombre, 0.25);
      for (let i = 0; i < n; i++) if ((town.baie(h, f, i, 0, n)?.[1] ?? 0) !== 2) boite(i * pas, (i + 1) * pas, h.low, h.y0 + 0.52, 0, 0.055, bas, i === 0 || i === n - 1);
      if (riche && style > 0.35) for (let y = h.y0 + 0.6, q = 0; y < top - 0.7; y += 0.52, q++) { const l = q % 2 ? 0.34 : 0.56; boite(0, l, y, y + 0.48, 0, 0.05, pierre); boite(L - l, L, y, y + 0.48, 0, 0.05, pierre); }
      if (rue && riche) for (const [y, e] of [[2.82, 0.05], [2.74, 0.08]]) for (let i = 0; i < n; i++) boite(i * pas, (i + 1) * pas, h.y0 + y - (i % 2) * 0.03, h.y0 + y - (i % 2) * 0.03 + 0.022, 0.13, 0.13 + e, sombre, false);
      if (riche && f !== 2 && !h.shop && hash2(h.seed + f, 71) < 0.42) { const a = n > 1 ? pas * (1 + Math.floor(hash2(h.seed + f, 72) * (n - 1))) : L * 0.24; if (libre(a, h.y0 + 1.5)) planter(a, h.y0, 0, 2.7 + hash2(h.seed + f, 73) * 2, 'mur', Math.floor(hash2(h.seed + f, 70) * 1e4)); } // entre deux travées, pour laisser les fenêtres
      if (rue && riche) { const g = hash2(h.seed, 22) < 0.5 ? 0.1 : L - 0.2; boite(g, g + 0.1, h.y0, top + 0.1, 0, 0.1, zinc, true); }
      for (let i = 0; i < n; i++) for (let j = 0; j < h.floors; j++) {
        const k = town.baie(h, f, i, j, n), m = (i + 0.5) * pas, y = h.y0 + j * FLOOR, H = (a: number, b: number) => hash2(h.seed + i * 13 + f * 5, j * 3 + a, b);
        if (!k) {
          // Travée peinte sans fenêtre : persiennes closes, petite fenêtre de service à barreaux, ou climatiseur.
          const g = H(7, 83); if ((rue && !j) || g > 0.86 || !libre(m, y + 1)) continue;
          if (g < 0.5) {
            const t = VOLETS[hash2(h.seed, 9) < 0.25 ? 3 : Math.floor(hash2(h.seed, 8) * 3)], creux = t.clone().multiplyScalar(0.42), a0 = m - 0.52, y0 = y + 0.68, y1 = y + 2.3;
            boite(a0 - 0.1, m + 0.62, y0 - 0.1, y0, 0, 0.16, pierre); boite(a0 - 0.1, m + 0.62, y1, y1 + 0.12, 0, 0.12, pierre);
            for (const e of [a0, m + 0.012]) { boite(e, e + 0.508, y0, y1, 0, 0.055, t); if (niveau === 'haute') for (let q = 0; q < 9; q++) { const b = y0 + 0.12 + q * 0.158; quad(F(e + 0.06, b, 0.058), F(e + 0.448, b, 0.058), F(e + 0.448, b + 0.05, 0.058), F(e + 0.06, b + 0.05, 0.058), creux); } else for (const b of [y0 + 0.1, y0 + 0.86]) quad(F(e + 0.07, b, 0.058), F(e + 0.438, b, 0.058), F(e + 0.438, b + 0.64, 0.058), F(e + 0.07, b + 0.64, 0.058), t.clone().multiplyScalar(0.7)); }
          } else if (g < 0.74) {
            const a0 = m - 0.3, y0 = y + 1.45, y1 = y + 2.2; boite(a0 - 0.09, m + 0.39, y0 - 0.09, y0, 0, 0.12, pierre); boite(a0 - 0.07, m + 0.37, y1, y1 + 0.07, 0, 0.07, pierre); for (const e of [a0 - 0.07, m + 0.3]) boite(e, e + 0.07, y0, y1, 0, 0.07, pierre, true);
            quad(F(a0, y0, 0.012), F(m + 0.3, y0, 0.012), F(m + 0.3, y1, 0.012), F(a0, y1, 0.012), vitre); if (riche) for (let q = 1; q < 4; q++) boite(a0 + q * 0.15 - 0.01, a0 + q * 0.15 + 0.01, y0, y1, 0.035, 0.055, sombre, false);
          } else if (riche) climatiseur(m, y + 1.2);
          continue;
        }
        if (k[1] === 2) { // rez-de-chaussée : store de toile au-dessus de certaines boutiques
          if (k[0] < 2 || !rue || H(1, 31) > 0.6) continue;
          const toile = new THREE.Color(STORES[Math.floor(hash2(h.seed + i, 32) * STORES.length)]), clair = new THREE.Color('#d8d0bd'), a0 = m - pas * 0.45, w = (pas * 0.9) / 8, uni = H(2, 33) < 0.4;
          for (let q = 0; q < 8; q++) { const t = uni || q % 2 ? toile : clair, a = a0 + q * w; double(F(a, y + 2.25, 1.15), F(a + w, y + 2.25, 1.15), F(a + w, y + 2.72, 0.02), F(a, y + 2.72, 0.02), t); double(F(a, y + 2.03, 1.16), F(a + w, y + 2.03, 1.16), F(a + w, y + 2.25, 1.15), F(a, y + 2.25, 1.15), t); }
          continue;
        }
        const jumelles = k[0] === 3, balcon = rue && j > 0 && style < 0.72 && hash2(h.seed + i * 3, 23) < 0.62;
        if (balcon) {
          const a0 = m - 0.98, a1 = m + 0.98, o = 0.78, y1 = y + 0.98; boite(a0, a1, y - 0.1, y + 0.04, 0, o, pierre);
          for (const e of [a0 + 0.2, a1 - 0.34]) quad(F(e, y - 0.42, 0.02), F(e + 0.14, y - 0.42, 0.02), F(e + 0.14, y - 0.1, 0.55), F(e, y - 0.1, 0.55), pierre);
          if (style < 0.5) {
            const g = (A: number[], B: number[], l: number) => grilles.quad([A[0], y + 0.04, A[2]], [B[0], y + 0.04, B[2]], [B[0], y1, B[2]], [A[0], y1, A[2]], [0, 0, l, 1], fer), [p, q, r, t] = [F(a0 + 0.04, 0, 0), F(a0 + 0.04, 0, o - 0.04), F(a1 - 0.04, 0, o - 0.04), F(a1 - 0.04, 0, 0)];
            g(p, q, 0.75); g(q, r, 1.875); g(r, t, 0.75); boite(a0 + 0.01, a1 - 0.01, y1, y1 + 0.045, o - 0.07, o - 0.01, fer);
          } else { boite(a0, a1, y + 0.04, y1 - 0.1, o - 0.1, o, pierre, false); for (const e of [a0, a1 - 0.1]) boite(e, e + 0.1, y + 0.04, y1 - 0.1, 0, o, pierre); boite(a0 - 0.04, a1 + 0.04, y1 - 0.1, y1 - 0.02, o - 0.14, o + 0.04, pierre); }
          // Linge qui sèche sur la rambarde, et pots de fleurs.
          const lingeR = H(6, 61); if (lingeR < 0.42) { let a = a0 + 0.12; for (let q = 0; q < 5 && a < a1 - 0.35; q++) { const w = 0.3 + H(q, 62) * 0.32, b = Math.min(a1 - 0.08, a + w), t = LINGE[Math.floor(H(q, 63) * LINGE.length)], yb = y1 - 0.42 - H(q, 64) * 0.45, mi = (a + b) / 2, g = 0.03 + H(q, 65) * 0.05; double(F(a, yb, o + 0.05), F(mi, yb + 0.02, o + 0.05 + g), F(mi, y1 + 0.05, o + 0.02), F(a, y1 + 0.05, o + 0.02), t); double(F(mi, yb + 0.02, o + 0.05 + g), F(b, yb - 0.02, o + 0.04), F(b, y1 + 0.05, o + 0.02), F(mi, y1 + 0.05, o + 0.02), t); a = b + 0.03 + H(q, 66) * 0.12; } }
          else if (riche && lingeR > 0.72) for (const [q, e] of [a0 + 0.4, a1 - 0.4].entries()) { const g = Math.floor(H(q, 67) * 1e4); if (lingeR > 0.84) planter(e, y1 - 0.15, o + 0.1, 1, 'jardiniere', g - (g % 2) + (h.seed & 1)); else planter(e, y + 0.04, o - 0.24, 1, 'pot', g); }
        } else boite(m - 0.6, m + 0.6, y + 0.58, y + 0.67, 0, 0.15, pierre);
        if (!jumelles && riche) boite(m - 0.58, m + 0.58, y + 2.33, y + 2.45, 0, 0.12, pierre);
        // Climatiseur entre deux fenêtres, et son tuyau.
        if (riche && j > 0 && i > 0 && f !== 2 && H(3, 34) < 0.2) {
          climatiseur(i * pas, y + 1.15);
        }
      }
    }
    if (h.tiled) return;
    // Terrasse : citerne, antenne et parabole tournée vers le sud-est.
    const sol = top + 0.15, R = (a: number) => hash2(h.seed, a), cube = (x: number, z: number, y0: number, y1: number, r: number, t: THREE.Color, rz = r) => { const q = [[-r, rz], [r, rz], [r, -rz], [-r, -rz]]; q.forEach(([a, b], i) => { const [e, f] = q[(i + 1) % 4]; quad(P(x + a, y0, z + b), P(x + e, y0, z + f), P(x + e, y1, z + f), P(x + a, y1, z + b), t); }); quad(P(x - r, y1, z + rz), P(x + r, y1, z + rz), P(x + r, y1, z - rz), P(x - r, y1, z - rz), t); };
    if (R(41) < 0.55) {
      const x = W - 1.4 - R(42) * 1.5, z = (R(43) - 0.5) * D, t = new THREE.Color(R(44) < 0.5 ? '#3a6485' : '#d5d3ca'), N = 12, Y0 = sol + 0.9, Y1 = Y0 + 1.15, C = (i: number, y: number, r = 0.58) => P(x + Math.sin((i / N) * 6.2832) * r, y, z + Math.cos((i / N) * 6.2832) * r);
      cube(x, z, sol, Y0, 0.5, pierre); for (let i = 0; i < N; i++) { quad(C(i, Y0), C(i + 1, Y0), C(i + 1, Y1), C(i, Y1), t); quad(C(i, Y1), C(i + 1, Y1), C(i + 1, Y1 + 0.14, 0.2), C(i, Y1 + 0.14, 0.2), t); } cube(x, z, Y1 + 0.1, Y1 + 0.2, 0.17, t);
    }
    if (R(45) < 0.6) { const x = -W * 0.2 + R(46) * W * 0.8, z = D - 0.7, y = sol + 2.7; cube(x, z, sol, y, 0.025, zinc); cube(x, z, y - 0.1, y - 0.07, 0.02, zinc, 0.6); for (let i = 0; i < 5; i++) cube(x, z - 0.5 + i * 0.25, y - 0.1, y - 0.075, 0.34 - i * 0.045, zinc, 0.012); }
    for (let k = 0; k < (R(47) < 0.35 ? 2 : 1); k++) if (R(48 + k) < 0.75) {
      const [x, , z] = P(-W * 0.7 + R(50 + k) * W * 1.3, 0, D - 0.55), y = sol + 1.35, N = 12, dir = new THREE.Vector3(0.62, 0.62, 0.5).normalize(), a = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), b = dir.clone().cross(a);
      const C = (i: number, r: number, e: number) => { const t = (i / N) * 6.2832, q = a.clone().multiplyScalar(Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r).addScaledVector(dir, e); return [x + q.x, y + q.y, z + q.z]; }, o = [x, y, z];
      for (let i = 0; i < N; i++) { double(C(i, 0.26, 0.04), C(i + 1, 0.26, 0.04), C(i + 1, 0.46, 0.13), C(i, 0.46, 0.13), clim); if (i % 2 === 0) double(o, C(i, 0.26, 0.04), C(i + 1, 0.26, 0.04), C(i + 2, 0.26, 0.04), clim); }
      const pied = (y0: number, y1: number, e: number) => { const q = [[-e, e], [e, e], [e, -e], [-e, -e]]; q.forEach(([p, r], i) => { const [s2, t2] = q[(i + 1) % 4]; quad([x + p, y0, z + r], [x + s2, y0, z + t2], [x + s2, y1, z + t2], [x + p, y1, z + r], zinc); }); }; pied(sol, y, 0.03);
      const tete = dir.clone().multiplyScalar(0.5); double(C(9, 0.44, 0.13), C(9.4, 0.44, 0.13), [x + tete.x + 0.02, y + tete.y, z + tete.z], [x + tete.x - 0.02, y + tete.y, z + tete.z], zinc);
    }
  };
  for (const h of town.houses) {
    const i = Math.floor(h.x / T), j = Math.floor(h.z / T), k = `${i},${j}`;
    if (!lots.has(k)) lots.set(k, { mur: new Soup(), fer: new Soup(), x: (i + 0.5) * T, z: (j + 0.5) * T });
    maison(h, lots.get(k)!.mur, lots.get(k)!.fer);
  }
  const pierre = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), ajour = new THREE.MeshStandardMaterial({ vertexColors: true, map: grille(), alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 });
  const group = new THREE.Group(); group.name = 'moulures';
  for (const { mur, fer: f, x, z } of lots.values()) { const g = new THREE.Group(); g.name = 'realiste'; g.userData.centre = [x, z]; g.add(compacte(mur.mesh(pierre))); if (f.pos.length) g.add(compacte(f.mesh(ajour))); group.add(g); }
  return { group, plantes, mats: [pierre, ajour], suivre(o) { for (const g of group.children) g.visible = Math.hypot(g.userData.centre[0] - o.x, g.userData.centre[1] - o.z) < portee + T * 0.7; } };
}
