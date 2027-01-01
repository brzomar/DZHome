import * as THREE from 'three';
import type { Builder, MatKey } from '../kit';

const TEINTES: MatKey[] = ['caisseGrise', 'caisseNoire', 'caisseBlanche', 'caisseBlanche', 'caisseBleue', 'caisseRouge', 'caisseGrise', 'caisseBlanche'];
type P3 = [number, number, number];
const ROUE = 1.28, AILE = 0.365, AXE = 0.31;
/** Arrondi en quart de cercle : 0 au bord, 1 dès la distance `r`. */
const quart = (d: number, r: number) => { const q = 1 - Math.min(1, Math.max(0, d / r)); return Math.sqrt(1 - q * q); };

/** Nappe de points, lissée d'un bloc ; `choix` donne la matière de chaque maille. */
function nappe(b: Builder, m: THREE.Matrix4, pts: P3[][], choix: (i: number, j: number) => MatKey | null) {
  const n = pts[0].length, pos = pts.flat(2), idx: number[] = [], par = new Map<MatKey, number[]>();
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n - 1; j++) { const o = i * n + j, t = [o, o + n, o + 1, o + 1, o + n, o + n + 1], k = choix(i, j); idx.push(...t); if (k) (par.get(k) ?? par.set(k, []).get(k)!).push(...t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  for (const [k, l] of par) { const p = new THREE.BufferGeometry(); p.setAttribute('position', g.getAttribute('position')); p.setAttribute('normal', g.getAttribute('normal')); p.setIndex(l); b.add(k, p, m, false); }
}

/** Voiture vide, tournée vers +x : caisse galbée, ailes creusées, vitrage incliné. `loin` : simple silhouette, sans collision. */
export function auto(b: Builder, m: THREE.Matrix4, i: number, loin = false) {
  const t = TEINTES[i % TEINTES.length], malle = i % 3 === 1, AV = 2.02, AR = malle ? -2.2 : -1.88, pas = loin ? 0.3 : 0.075;
  const add = (mat: MatKey, g: THREE.BufferGeometry) => b.add(mat, g, m, false), box = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number) => add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const bout = (x: number) => Math.min(AV - x, x - AR), large = (x: number) => 0.85 * (0.79 + 0.21 * quart(bout(x), 0.5));
  const dessus = (x: number) => { const a = Math.max(0, (x - 0.9) / (AV - 0.9)), c = malle ? Math.max(0, (-1.5 - x) / 0.7) : 0; return 0.94 - 0.16 * a ** 1.7 - 0.04 * c * c - 0.11 * (1 - quart(bout(x), 0.16)); };
  const dessous = (x: number) => { let y = 0.2 + 0.07 * (1 - quart(bout(x), 0.3)); for (const r of [-ROUE, ROUE]) { const d = Math.abs(x - r); if (d < AILE) y = Math.max(y, AXE + Math.sqrt(AILE * AILE - d * d)); } return y; };
  /** Flanc : ventre galbé, nervure sous les poignées, léger fruit vers le haut. */
  const flanc = (x: number, y: number) => { const h = (y - 0.2) / 0.74; return large(x) * (0.935 + 0.075 * Math.sin(Math.PI * Math.min(1, 0.12 + h * 0.86)) - (y > 0.7 ? 0.014 : 0) - 0.03 * Math.max(0, h - 0.8)); };
  const coupe = (x: number, k: number): P3[] => {
    const y0 = dessous(x), y1 = dessus(x), ye = Math.max(y0 + 0.02, y1 - 0.075), ze = flanc(x, ye), n = loin ? 3 : 8, l: P3[] = [];
    for (let j = 0; j <= n; j++) { const y = y0 + ((ye - y0) * j) / n; l.push([x, y, k * flanc(x, y)]); } for (const a of loin ? [90] : [30, 60, 90]) { const r = (a * Math.PI) / 180; l.push([x, ye + Math.sin(r) * (y1 - ye), k * (ze - (1 - Math.cos(r)) * 0.085)]); }
    l.push([x, y1 + 0.018, k * 0.38], [x, y1 + 0.025, 0]); return k > 0 ? l : l.reverse();
  };
  const xs: number[] = []; for (let x = AR; x < AV - 0.01; x += pas) xs.push(x); xs.push(AV); if (!loin) for (const e of [0.01, 0.035, 0.11]) xs.push(AV - e, AR + e); if (!loin) for (const r of [-ROUE, ROUE]) for (const q of [-1, -0.97, -0.9, 0.9, 0.97, 1]) xs.push(r + q * AILE); xs.sort((p, q) => p - q);
  for (const k of [1, -1]) nappe(b, m, xs.map((x) => coupe(x, k)), () => t);
  // Faces avant et arrière, derrière calandre et pare-chocs.
  for (const [x, c] of [[AV, 1], [AR, -1]]) { const d = coupe(x, 1), g = coupe(x, -1), s = new THREE.Shape([...d, ...g].map(([, y, z]) => new THREE.Vector2(-z * c, y))); add(t, new THREE.ShapeGeometry(s).rotateY((c * Math.PI) / 2).translate(x, 0, 0)); }

  // --- Habitacle : pare-brise, pavillon bombé, lunette ; montants et gouttière peints ---------
  const F = 0.98, HF = 0.24, HR = malle ? -0.86 : -1.2, R = malle ? -1.62 : -1.74, toit = 1.45, doux = (u: number) => u * u * (3 - 2 * u), haut = (x: number) => { const u = x > HF ? (F - x) / (F - HF) : x < HR ? (x - R) / (HR - R) : 1, v = Math.min(1, Math.max(0, u)); return 0.9 + (toit - 0.9 - 0.035 * ((x + 0.45) / 0.8) ** 2 * (u >= 1 ? 1 : 0.4)) * (v * 0.72 + doux(v) * 0.28); };
  const xc: number[] = loin ? [R, HR, -0.4, HF, F] : [R, R + 0.05, R + 0.15, R + 0.3, HR - 0.08, HR, HR + 0.1, -0.78, -0.72, -0.43, -0.34, -0.1, 0.12, HF, HF + 0.06, 0.4, 0.55, 0.7, 0.84, 0.93, F]; if (!loin) xc.sort((p, q) => p - q);
  const cabine = (x: number, k: number): P3[] => { const h = haut(x), e = h - 0.9, z = (y: number) => 0.765 - 0.3 * (y - 0.9) - 0.04 * (1 - quart(Math.min(F - x, x - R), 0.5)), l: P3[] = [[x, 0.89, k * z(0.9)]], r = Math.min(0.07, e * 0.4); for (let j = 1; j <= 4; j++) { const y = 0.9 + ((e - r) * j) / 4; l.push([x, y, k * z(y)]); } const s = z(h - r); for (const a of [35, 65, 90]) { const q = (a * Math.PI) / 180; l.push([x, h - r + Math.sin(q) * r, k * (s - (1 - Math.cos(q)) * 0.09)]); } l.push([x, h + 0.014 * (e / 0.55), k * 0.3], [x, h + 0.02 * (e / 0.55), 0]); return k > 0 ? l : l.reverse(); };
  for (const k of [1, -1]) nappe(b, m, xc.map((x) => cabine(x, k)), (q, j) => { const x = (xc[q] + xc[q + 1]) / 2, v = k > 0 ? j : 8 - j; if (v >= 4 && v <= 5) return t; if (v > 5) return (x > HF + 0.03 && x < F - 0.04) || (x < HR - 0.04 && x > R + 0.06) ? 'vitreAuto' : t; return (x > -0.43 && x < -0.34) || x < HR + 0.06 || x > 0.84 ? t : 'vitreAuto'; });
  if (loin) { for (const k of [-1, 1]) for (const r of [-ROUE, ROUE]) add('pneu', new THREE.CylinderGeometry(AXE, AXE, 0.2, 10).rotateX(Math.PI / 2).translate(r, AXE, k * 0.72)); return; }

  // --- Joints, baguettes, optiques, roues ---------------------------------
  /** Pièce plaquée sur le flanc, entre deux abscisses et deux hauteurs. */
  const plaque = (mat: MatKey, x0: number, x1: number, y0: (x: number) => number, y1: (x: number) => number, k: number, e: number, nx: number, ny: number) => nappe(b, m, Array.from({ length: nx + 1 }, (_, a) => Array.from({ length: ny + 1 }, (_, c): P3 => { const x = x0 + ((x1 - x0) * a) / nx, q = k > 0 ? c : ny - c, y = y0(x) + ((y1(x) - y0(x)) * q) / ny, v = bout(x) < 0.4 ? Math.sign(x) * e : 0; return [x + v, y, k * (flanc(x, y) + e)]; })), () => mat);
  for (const k of [-1, 1]) {
    for (const x of [0.79, -0.385, malle ? -1.02 : -0.98]) plaque('pneu', x - 0.005, x + 0.005, () => (x < -0.9 ? 0.68 : 0.27), (q) => dessus(q) - 0.06, k, 0.003, 1, 8);
    plaque('pneu', -0.95, 0.8, () => 0.335, () => 0.375, k, 0.012, 10, 1); plaque('pneu', -1.5, 0.9, () => 0.858, () => 0.872, k, 0.006, 14, 1);
    for (const x of [-0.24, -0.88]) { const z = flanc(x, 0.78); add(t, new THREE.CapsuleGeometry(0.014, 0.13, 4, 8).rotateZ(Math.PI / 2).translate(x, 0.78, k * (z + 0.022))); box('pneu', 0.12, 0.035, 0.008, x, 0.765, k * (z + 0.002)); }
    add(t, new THREE.SphereGeometry(1, 14, 10).scale(0.07, 0.065, 0.1).translate(0.68, 1, k * 0.87)); box('vitreAuto', 0.01, 0.09, 0.14, 0.615, 1, k * 0.87); box('pneu', 0.05, 0.04, 0.1, 0.69, 0.945, k * 0.79);
    // Optiques enveloppantes : elles tournent avec la caisse, puis se referment sur la face.
    plaque('phare', AV - 0.36, AV, (x) => 0.66 - 0.05 * ((x - AV + 0.36) / 0.36), () => 0.72, k, 0.006, 8, 2); box('phare', 0.02, 0.11, 0.25, AV + 0.002, 0.655, k * 0.53); plaque('feuArriere', AR, AR + 0.24, () => 0.62, () => 0.82, k, 0.006, 6, 2); box('feuArriere', 0.02, 0.18, 0.17, AR - 0.002, 0.71, k * 0.57);
    for (const r of [-ROUE, ROUE]) {
      const f = (g: THREE.BufferGeometry) => g.translate(r, AXE, k * 0.735); add('pneu', f(new THREE.TorusGeometry(0.245, 0.066, 12, 30).scale(1, 1, 1.45))); add('pneu', new THREE.CircleGeometry(AILE + 0.02, 24).rotateY(k > 0 ? 0 : Math.PI).translate(r, AXE, k * 0.58)); add('pneu', new THREE.CylinderGeometry(AILE, AILE, 0.27, 22, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0).rotateY(Math.PI / 2).scale(-1, 1, 1).translate(r, AXE, k * 0.7));
      add('jante', f(new THREE.TorusGeometry(0.187, 0.014, 6, 28).translate(0, 0, k * 0.07))); add('pneu', f(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 24).rotateX(Math.PI / 2))); add('jante', f(new THREE.CylinderGeometry(0.045, 0.055, 0.03, 14).rotateX((k * Math.PI) / 2).translate(0, 0, k * 0.062)));
      for (let q = 0; q < (i % 2 ? 5 : 8); q++) { const a = (q / (i % 2 ? 5 : 8)) * Math.PI * 2 + i; add('jante', f(new THREE.BoxGeometry(0.15, i % 2 ? 0.055 : 0.03, 0.026).translate(0.112, 0, k * 0.052).rotateZ(a))); }
    }
  }
  // Calandre, prise d'air, plaques, essuie-glaces, bas de caisse et antenne.
  box('pneu', 0.02, 0.085, 0.78, AV + 0.001, 0.655, 0); for (const y of [0.64, 0.67]) box('jante', 0.012, 0.008, 0.76, AV + 0.014, y, 0); box('pneu', 0.02, 0.1, 1.02, AV + 0.001, 0.37, 0); box('blanc', 0.014, 0.11, 0.5, AV + 0.012, 0.5, 0); box('blanc', 0.014, 0.11, 0.5, AR - 0.012, malle ? 0.5 : 0.6, 0); box('pneu', 0.02, 0.07, 1.1, AR - 0.002, 0.36, 0);
  for (let q = 0; q < 7; q++) for (const x of [AV + 0.021, AR - 0.021]) if (q !== 2) box('pneu', 0.003, 0.055, 0.026, x, x > 0 || malle ? 0.5 : 0.6, (q - 3) * 0.058);
  for (const z of [-0.42, 0.14]) add('pneu', new THREE.BoxGeometry(0.014, 0.012, 0.5).rotateY(0.12).translate(0.9, 0.975, z + 0.1)); box('pneu', 3.4, 0.16, 1.24, 0, 0.27, 0); add('pneu', new THREE.CylinderGeometry(0.004, 0.006, 0.42, 5).rotateZ(0.7).translate(HR + 0.25, 1.6, 0));
  b.solide(new THREE.BoxGeometry(4.1, 1.5, 1.75).translate(0, 0.75, 0), m);
}
