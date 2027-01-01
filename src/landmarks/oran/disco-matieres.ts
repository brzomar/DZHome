import * as THREE from 'three';
import { smoothstep } from '../../core/math';
import { bord, cuire, ecaillee, empattee, hasard, massif, nu, ombrer, teindre, type Point } from './patine';

/** Étend une salissure par-dessus ce que le point porte déjà, transparence comprise. */
const voile = (o: Point, r: number, v: number, b: number, a: number) => { const f = (o[3] / 255) * (1 - a), A = a + f; if (A < 1e-4) { o[0] = r; o[1] = v; o[2] = b; return; } o[0] = (r * a + o[0] * f) / A; o[1] = (v * a + o[1] * f) / A; o[2] = (b * a + o[2] * f) / A; o[3] = A * 255; };
/** Trait fin et sinueux là où le nuage passe par sa valeur moyenne : une fissure. */
const fissure = (x: number, y: number, e: number, w: number) => Math.max(0, 1 - Math.abs(nu(x * e, y * e) - 0.5) / w);

/** Largeur d'une lame de rideau, et carreau du trottoir. */
export const LAME = 0.086, CARREAU = 0.5;

/** Peint une fois toutes les matières de la façade, d'après la vidéo. */
export function matieres() {
  /** Vieux mur : coulures sous les corniches, enduit tombé, fissures. `niv` : hauteurs d'où l'eau ruisselle. */
  const mur = (w: number, h: number, px: number, niv: number[], nu1: [number, number, number], force: number, g: number) => cuire(w, h, px, (x, y, o) => {
    const gros = nu(x * 46 + g, y * 46), fin = nu(x * 190, y * 190 + g), file = nu(x * 150 + g, y * 5 + 30), large = nu(x * 17 + 90, y * 17 + g);
    o[5] = 0.93; o[4] = 0.5 + fin * 0.12;
    voile(o, 104, 88, 66, (0.1 + 0.34 * smoothstep(0.35, 0.8, large)) * force);
    let sous = 9; for (const n of niv) if (n >= y) sous = Math.min(sous, n - y);
    voile(o, 62, 50, 38, smoothstep(0.42, 0.78, file) * (0.16 + 0.5 * Math.exp(-sous * 1.1)) * force);
    voile(o, 48, 42, 36, Math.exp(-sous * 7) * 0.55 * force); // crasse à l'abri des moulures
    const e = gros * 0.6 + fin * 0.28 + file * 0.12, s = 0.7 - 0.07 * Math.exp(-sous * 1.6), tombe = bord(e, s, 0.012), levre = bord(e, s - 0.02, 0.02) * (1 - tombe);
    voile(o, nu1[0] * (0.72 + fin * 0.5), nu1[1] * (0.72 + fin * 0.5), nu1[2] * (0.72 + fin * 0.5), tombe * 0.9); voile(o, 236, 228, 208, levre * 0.3); o[4] -= tombe * 0.4;
    const f = fissure(x + g, y * 0.6, 21, 0.007) * smoothstep(0.45, 0.6, nu(x * 30 + 11, y * 30 + g)); voile(o, 46, 38, 30, f * 0.7); o[4] -= f * 0.5;
  }, { transparent: true, relief: 0.012 });

  const bordeaux = ecaillee(1.7, [70, 37, 38], [124, 113, 105], 0.66, 'x'), bordeauxSain = ecaillee(1.5, [66, 35, 35], [106, 95, 88], 0.77, 'x', 3);
  const planche = ecaillee(1.5, [116, 98, 88], [146, 133, 119], 0.63, 'y', 5), moulure = ecaillee(1.9, [122, 112, 95], [92, 80, 66], 0.6, 'x', 7), corniche = ecaillee(2.1, [162, 154, 136], [132, 120, 99], 0.64, 'x', 9);
  const voletPale = ecaillee(1.3, [168, 167, 159], [132, 120, 102], 0.72, 'x', 11), voletTaupe = ecaillee(1.3, [104, 95, 82], [126, 116, 98], 0.7, 'x', 13), fonte = ecaillee(0.8, [40, 37, 35], [74, 54, 42], 0.7, '', 15), boisNoir = ecaillee(1.2, [54, 42, 35], [84, 72, 60], 0.68, 'y', 17);
  const bordure = (c: [number, number, number], g: number) => ecaillee(0.9, c, [112, 108, 100], 0.63, '', g), kerbRouge = bordure([122, 42, 42], 19), kerbBlanc = bordure([196, 192, 182], 21), kerbNu = ecaillee(0.9, [110, 106, 98], [84, 80, 74], 0.55, '', 23);

  /** Rideau de fer : lames éraflées, rouille, tags effacés. */
  const rideau = (w: number, h: number, g: number) => cuire(w, h, 200, (x, y, o) => {
    const q = y / LAME, k = Math.floor(q), f = q - k, lame = hasard(k, g), fin = nu(x * 120 + lame * 200, y * 420), raye = nu(x * 26 + lame * 256, k * 13.7 + g), l = (0.72 + lame * 0.2) * (0.7 + 0.42 * Math.sin(Math.min(1, f * 1.15) * Math.PI)) * (0.84 + fin * 0.3);
    o[0] = 116 * l; o[1] = 109 * l; o[2] = 102 * l; if (o[3] > 0) teindre(o, 176, 166, 150, 0.4 * (o[3] / 255) * bord(fin, 0.4, 0.2)); o[3] = 255;
    const eclat = bord(raye * 0.7 + fin * 0.3, 0.66 - 0.05 * smoothstep(1.2, 2.4, y), 0.03) * smoothstep(0.15, 0.4, f); teindre(o, 160, 155, 147, eclat * 0.6);
    teindre(o, 66, 46, 35, bord(nu(x * 90 + g, y * 7), 0.7, 0.1) * 0.35); const noir = smoothstep(0.55, 0.85, nu(x * 40 + g * 3, y * 40)); ombrer(o, 1 - noir * 0.28);
    ombrer(o, f < 0.09 || f > 0.95 ? 0.42 : 1); ombrer(o, 1 - 0.3 * Math.exp(-Math.min(x, w - x) * 14)); o[4] = fin * 0.25 - eclat * 0.1; o[5] = 0.6 + fin * 0.25;
  }, { relief: 0.004, dessin: (c, W, H, k) => { c.strokeStyle = 'rgb(200 190 175 / .8)'; c.lineWidth = 0.008 * k; c.lineCap = 'round'; for (let t = 0; t < 7; t++) { let X = hasard(t, 3, g) * W * 0.7 + W * 0.08, Y = H * (0.15 + hasard(t, 5, g) * 0.5); c.beginPath(); c.moveTo(X, Y); for (let i = 0; i < 9; i++) { const a = X + (0.01 + hasard(i, t, g) * 0.035) * k; c.quadraticCurveTo(X + (hasard(i, t, 2) - 0.3) * 0.05 * k, Y - (i % 2 ? 1 : -1) * 0.06 * k, a, Y + (hasard(i, t, 4) - 0.5) * 0.03 * k); X = a; } c.stroke(); } } });

  /** Pilier : badigeon blanc au pochoir vert, écaillé, sale au pied. `haut` : hauteur du badigeon. */
  const pilier = (mot: string, debut: number, g: number, w = 1, h = 2.76) => cuire(w, h, 260, (x, y, o) => {
    const vert = bord(o[3] / 255, 0.5, 0.3) * (o[1] > o[0] + 12 ? 1 : 0), R = o[0], V = o[1], B = o[2], gros = nu(x * 60 + g, y * 60), fin = nu(x * 260 + g, y * 260), file = nu(x * 150 + g, y * 9), l = 0.9 + fin * 0.14;
    o[0] = 190 * l; o[1] = 190 * l; o[2] = 182 * l; o[3] = 255;
    teindre(o, 150, 134, 110, smoothstep(0.45, 0.85, gros) * 0.42); teindre(o, 112, 92, 72, smoothstep(0.56, 0.85, file) * 0.4);
    const use = bord(fin * 0.5 + gros * 0.5, 0.67, 0.05); if (vert) teindre(o, R * l, V * l, B * l, (1 - use) * (0.84 + fin * 0.16));
    const e = gros * 0.55 + fin * 0.45, seuil = 0.785 - 0.1 * Math.exp(-y * 3.2) - 0.05 * Math.exp(-Math.min(x, w - x) * 16), nue = bord(e, seuil, 0.012); teindre(o, 118 * l, 98 * l, 82 * l, nue);
    teindre(o, 66, 56, 46, 0.62 * Math.exp(-y * 6.5) * (0.5 + gros)); const f = fissure(x + g, y * 0.7, 48, 0.011) * smoothstep(0.5, 0.64, nu(x * 50 + 7, y * 50 + g)); teindre(o, 62, 52, 44, f * 0.8);
    o[4] = (1 - nue) * 0.6 + fin * 0.18 - f * 0.3; o[5] = 0.86; o[3] = 255 * bord(h - y - 0.02 - gros * 0.05, 0.02, 0.006) * bord(Math.min(x, w - x) - 0.006 - fin * 0.012, 0.004, 0.003);
  }, { transparent: true, relief: 0.005, dessin: (c, W, H) => { const n = mot.length, pas = (H * 0.965 - debut * H) / n; [...mot].forEach((l, i) => { const y = debut * H + i * pas, L = W * (l === 'I' ? 0.44 : l === 'M' ? 0.66 : 0.56); empattee(c, l, W * 0.52 - L / 2, y + pas * 0.06, L, pas * 0.9, '#122e20', 29); empattee(c, l, W * 0.52 - L / 2 - W * 0.006, y + pas * 0.055, L, pas * 0.9, '#1d4630', 13); }); } });

  const enseigne = cuire(2.72, 1.28, 320, (x, y, o) => {
    const gros = nu(x * 40, y * 40), fin = nu(x * 220, y * 220), file = nu(x * 120, y * 6 + 50), coin = Math.min(x, 2.72 - x, y, 1.28 - y); ombrer(o, 0.88 + fin * 0.14); teindre(o, 96, 92, 82, smoothstep(0.5, 0.9, gros) * 0.34); teindre(o, 74, 62, 50, smoothstep(0.58, 0.86, file) * 0.42);
    teindre(o, 62, 52, 42, Math.exp(-coin * 24) * 0.7); const e = bord(fin * 0.6 + gros * 0.4, 0.9, 0.02); teindre(o, 78, 66, 56, e); o[3] = 255; o[4] = fin * 0.15 - e * 0.3; o[5] = 0.6 + gros * 0.25;
  }, { relief: 0.003, lumiere: 0.05, dessin: (c, W, H) => { c.fillStyle = '#62655f'; c.fillRect(0, 0, W, H); const b = '#cfd0c8', f = '#555852'; massif(c, 'EDITION', W * 0.33, H * 0.07, W * 0.36, H * 0.135, b, f); massif(c, 'DISCO', W * 0.035, H * 0.265, W * 0.9, H * 0.325, b, f); massif(c, 'MAGHREB', W * 0.02, H * 0.665, W * 0.95, H * 0.25, b, f); } });
  const longue = cuire(8.3, 0.9, 130, (x, y, o) => { const g = nu(x * 40, y * 60), f = nu(x * 180, y * 180); ombrer(o, 0.75 + f * 0.3); teindre(o, 70, 62, 54, smoothstep(0.4, 0.8, g) * 0.6); o[3] = 255; o[4] = f * 0.2; }, { relief: 0.004, lumiere: 0.04, dessin: (c, W, H) => { c.fillStyle = '#26272a'; c.fillRect(0, 0, W, H); massif(c, 'DISCO', W * 0.06, H * 0.24, W * 0.33, H * 0.52, '#c9c7bd'); massif(c, 'MAGHREB', W * 0.45, H * 0.24, W * 0.5, H * 0.52, '#c9c7bd'); } });
  const hotel = cuire(0.76, 2.1, 240, (x, y, o) => { const g = nu(x * 60, y * 60), f = nu(x * 200, y * 200), v = nu(x * 120, y * 6); ombrer(o, 0.86 + f * 0.16); teindre(o, 120, 90, 80, smoothstep(0.55, 0.9, g) * 0.25); teindre(o, 62, 26, 26, smoothstep(0.62, 0.86, v) * 0.5); o[3] = 255; o[4] = f * 0.1; o[5] = 0.5 + g * 0.2; }, { relief: 0.002, lumiere: 0.1, dessin: (c, W, H) => {
    c.fillStyle = '#7d1422'; c.fillRect(0, 0, W, H); c.strokeStyle = '#64101c'; c.lineWidth = W * 0.05; c.strokeRect(W * 0.03, W * 0.03, W * 0.94, H - W * 0.06); c.fillStyle = '#c98a2c';
    for (const x of [0.24, 0.5, 0.76]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = W * (i % 2 ? 0.045 : 0.1); c.lineTo(W * x + Math.cos(a) * q, H * 0.075 + Math.sin(a) * q); } c.fill(); }
    [...'HOTEL'].forEach((l, i) => massif(c, l, W * 0.27, H * (0.145 + i * 0.152), W * 0.46, H * 0.118, '#cf9a35')); c.fillRect(W * 0.3, H * 0.935, W * 0.5, H * 0.014); c.beginPath(); c.moveTo(W * 0.16, H * 0.942); c.lineTo(W * 0.34, H * 0.918); c.lineTo(W * 0.34, H * 0.966); c.fill(); } });
  const sensInterdit = cuire(0.76, 0.76, 300, (x, y, o) => { const d = Math.hypot(x - 0.38, y - 0.38), g = nu(x * 70, y * 70), f = nu(x * 300, y * 300); ombrer(o, 0.8 + f * 0.26); teindre(o, 78, 52, 44, smoothstep(0.45, 0.85, g) * 0.5); o[3] = d < 0.372 ? 255 : 0; o[4] = f * 0.15; o[5] = 0.6; }, { relief: 0.002, transparent: true, dessin: (c, W) => { c.fillStyle = '#651f1d'; c.fillRect(0, 0, W, W); c.fillStyle = '#b3a69a'; c.fillRect(W * 0.13, W * 0.41, W * 0.72, W * 0.13); c.fillStyle = '#d6d2c6'; c.save(); c.translate(W * 0.56, W * 0.64); c.rotate(0.4); c.fillRect(-W * 0.07, -W * 0.1, W * 0.13, W * 0.12); c.rotate(-0.9); c.fillRect(-W * 0.02, 0, W * 0.15, W * 0.09); c.restore(); } });
  /** Dessus de porte : autocollants arrachés et restes d'affichettes. */
  const coffre = cuire(1.96, 0.4, 320, (x, y, o) => { const a = o[3] / 255, R = o[0], V = o[1], B = o[2], g = nu(x * 60, y * 90), f = nu(x * 260, y * 260); o[0] = 64; o[1] = 32; o[2] = 31; ombrer(o, 0.72 + f * 0.4); teindre(o, 132, 118, 108, bord(g * 0.6 + f * 0.4, 0.73, 0.015)); const t = a * bord(f * 0.5 + g * 0.5, 0.36, 0.08); teindre(o, R, V, B, t); o[3] = 255; o[4] = f * 0.2 + t * 0.35; o[5] = 0.7; }, { relief: 0.004, dessin: (c, W, H) => {
    c.fillStyle = '#9c9a98'; for (const [x, y, a] of [[0.2, 0.5, 0.055], [0.3, 0.42, 0.03], [0.56, 0.5, 0.05], [0.86, 0.56, 0.028]]) { c.beginPath(); for (let i = 0; i < 14; i++) { const q = W * a * (0.6 + hasard(i, x * 99) * 0.6), t = (i / 14) * 6.283; c.lineTo(W * x + Math.cos(t) * q, H * y + Math.sin(t) * q * 0.75); } c.fill(); }
    c.fillStyle = '#d8d6cf'; c.fillRect(W * 0.39, H * 0.38, W * 0.1, H * 0.26); c.fillStyle = '#1e1d1d'; c.font = `900 ${H * 0.2}px "Figtree Variable", "Segoe UI", sans-serif`; c.fillText('RAÏ', W * 0.405, H * 0.585); } });
  const cassette = cuire(1.5, 0.84, 340, (x, y, o) => { const f = nu(x * 240, y * 240), v = nu(x * 24, y * 170), bas = y < 0.25 && y > 0.02 && Math.abs(x - 0.75) < 0.56 + (0.25 - y) * 0.3 ? 1 : 0, c = Math.min(x, 1.5 - x, y, 0.84 - y), l = 0.72 + f * 0.3 + v * 0.18 + bas * 0.16; o[0] = 88 * l; o[1] = 79 * l; o[2] = 69 * l; teindre(o, 138, 130, 118, (bord(c, 0.02, 0.012) ? 0 : 0.5) + bord(f * 0.7 + v * 0.3, 0.72, 0.05) * 0.4); teindre(o, 44, 37, 31, smoothstep(0.5, 0.85, nu(x * 90 + 30, y * 12)) * 0.5 + (Math.abs(y - 0.25) < 0.007 && Math.abs(x - 0.75) < 0.6 ? 0.7 : 0)); const e = Math.hypot(Math.max(0, Math.abs(x - 0.75) - 0.38), y - 0.5); teindre(o, 62, 52, 42, e < 0.15 ? 0.5 : 0); o[3] = 255; o[4] = f * 0.25 - (e < 0.15 ? 0.7 : 0) + bas * 0.5; o[5] = 0.9; }, { relief: 0.008 });

  // --- Trottoir : carreaux estampés gris et roses devant la porte, dalles bleutées et lustrées à gauche ---
  const boucles = (x: number, y: number) => { let h = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) h = Math.max(h, 1 - smoothstep(0.035, 0.065, Math.abs(Math.hypot(x - a, y - b) - 0.5))); return Math.max(h, 1 - smoothstep(0.03, 0.07, Math.abs(Math.hypot(x - 0.5, y - 0.5) - 0.17))); };
  const damier = cuire(4 * CARREAU, 4 * CARREAU, 320, (x, y, o) => {
    const i = Math.floor(x / CARREAU), j = Math.floor(y / CARREAU), a = x / CARREAU - i, b = y / CARREAU - j, t = hasard(i, j, 3), N = 256 / (4 * CARREAU), g = nu(x * N * 2, y * N * 2), f = nu(x * N * 8, y * N * 8), h = boucles((a * 2) % 1, (b * 2) % 1), rose = (i + j) % 2, l = (0.8 + t * 0.22) * (0.88 + f * 0.2) * (0.76 + h * 0.4), joint = bord(Math.min(a, b, 1 - a, 1 - b) * CARREAU, 0.006, 0.003);
    o[0] = (rose ? 122 : 70) * l; o[1] = (rose ? 95 : 82) * l; o[2] = (rose ? 93 : 84) * l; teindre(o, 104, 98, 90, smoothstep(0.45, 0.95, g) * 0.4); teindre(o, 52, 48, 44, (1 - joint) * 0.85); o[3] = 255; o[4] = h * 0.7 * joint + joint * 0.5 + f * 0.12; o[5] = 0.62 + g * 0.2 - h * 0.14;
  }, { repete: true, relief: 0.0045 });
  const lustre = cuire(4 * CARREAU, 4 * CARREAU, 320, (x, y, o) => {
    const i = Math.floor(x / CARREAU), j = Math.floor(y / CARREAU), a = x / CARREAU - i, b = y / CARREAU - j, t = hasard(i, j, 9), N = 256 / (4 * CARREAU), g = nu(x * N * 2 + 60, y * N * 2), f = nu(x * N * 8, y * N * 8), joint = bord(Math.min(a, b, 1 - a, 1 - b) * CARREAU, 0.006, 0.003);
    const u = a * 4, r = Math.floor(u), v = (b * 3 + (r % 2) * 0.5) % 1, d = Math.hypot((u - r - 0.5) * 1.02, (v - 0.5) * 1.35), h = 1 - smoothstep(0.05, 0.11, Math.abs(d - 0.4)), l = (0.82 + t * 0.22) * (0.84 + f * 0.24) * (0.8 + h * 0.34);
    o[0] = 106 * l; o[1] = 114 * l; o[2] = 124 * l; teindre(o, 96, 92, 86, smoothstep(0.45, 0.9, g) * 0.4); teindre(o, 54, 52, 50, (1 - joint) * 0.8); o[3] = 255; o[4] = h * 0.7 * joint + joint * 0.5; o[5] = 0.24 + g * 0.24 + (1 - h) * 0.12 + (1 - joint) * 0.4;
  }, { repete: true, relief: 0.0035 });
  /** Salissures du trottoir, x de -9 à 9, z de 6,6 à 17,6 : reprises de ciment, auréoles, chewing-gums, coulée de chaux. */
  const solSale = cuire(18, 11, 60, (X, Y, o) => {
    const x = X - 9, z = 17.6 - Y, g = nu(X * 30, Y * 30), f = nu(X * 150, Y * 150), large = nu(X * 11 + 40, Y * 11), mur1 = z - 7;
    voile(o, 74, 66, 56, 0.34 * smoothstep(0.42, 0.85, large) + 0.12 * f); voile(o, 46, 40, 34, 0.6 * Math.exp(-Math.max(0, mur1) * 3.4) * (Math.abs(x) < 2.6 ? 1 : 0.2)); const aur = Math.abs(nu(X * 20 + 9, Y * 20 + 30) - 0.62); voile(o, 40, 36, 32, 0.28 * smoothstep(0.03, 0, aur) + 0.24 * smoothstep(0.7, 0.85, g));
    for (const [a, b, l, p, t] of [[-3.3, 11.3, 1.5, 1.15, 0.12], [1.7, 11.5, 1.35, 1, -0.2], [-0.7, 13.5, 1.7, 0.7, 0.05], [4.5, 10.6, 0.9, 1.4, 0.3]]) { const u = (x - a) * Math.cos(t) + (z - b) * Math.sin(t), v = (z - b) * Math.cos(t) - (x - a) * Math.sin(t), d = Math.min(l / 2 - Math.abs(u), p / 2 - Math.abs(v)) + (g - 0.5) * 0.07, k = bord(d, 0, 0.015), q = 0.84 + f * 0.26 + g * 0.1; voile(o, 88 * q, 86 * q, 81 * q, k); if (k > 0.4) { o[4] = 0.5 + f * 0.3; o[5] = 0.95; } voile(o, 44, 40, 36, 0.6 * smoothstep(0.03, 0, Math.abs(d))); }
    const t = Math.min(1, Math.max(0, ((x - 0.5) * 2.1 + (z - 7.3) * 1.5) / 6.66)), dl = Math.hypot(x - 0.5 - t * 2.1, z - 7.3 - t * 1.5); voile(o, 206, 202, 192, bord(0.022 + (g - 0.5) * 0.14 + (f - 0.5) * 0.03 - dl, 0, 0.014) * 0.75);
    const ci = Math.floor(X / 0.5), cj = Math.floor(Y / 0.5), dg = Math.hypot(X / 0.5 - ci - 0.2 - hasard(ci, cj, 1) * 0.6, Y / 0.5 - cj - 0.2 - hasard(ci, cj, 2) * 0.6) * 0.5; if (hasard(ci, cj, 5) > 0.55) voile(o, 34, 32, 30, smoothstep(0.03, 0.018, dg) * 0.6);
  }, { transparent: true, relief: 0.01 });
  /** Éclaboussure de chaux au bas de la porte. */
  const chaux = cuire(1.1, 0.2, 300, (x, y, o) => { const a = 0.17 * Math.sqrt(Math.max(0, 1 - ((x - 0.5) / 0.52) ** 2)), f = nu(x * 420, y * 30), g = nu(x * 90, y * 90); o[0] = 196 + f * 20; o[1] = 192 + f * 20; o[2] = 180 + f * 20; o[3] = 255 * bord(a - y - 0.01, 0, 0.008) * (y < a - 0.055 ? bord(f, 0.46 + (0.1 - y) * 0.8, 0.06) : 1) * (0.75 + g * 0.25); o[4] = o[3] / 255; }, { transparent: true, relief: 0.004 });
  return { mur, bordeaux, bordeauxSain, planche, moulure, corniche, voletPale, voletTaupe, fonte, boisNoir, kerbRouge, kerbBlanc, kerbNu, rideau, pilier, enseigne, longue, hotel, sensInterdit, coffre, cassette, damier, lustre, solSale, chaux };
}
export type Matieres = ReturnType<typeof matieres>;

/** Ferronneries découpées : balustres à palmettes du grand balcon, volutes des petits. */
export function ferronneries() {
  const faire = (W: number, H: number, dessin: (c: CanvasRenderingContext2D) => void) => {
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d')!; c.strokeStyle = c.fillStyle = '#2b2724'; c.lineCap = 'round'; dessin(c);
    const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.2 });
  };
  const volute = (c: CanvasRenderingContext2D, x: number, y: number, r: number, s: number, v: number) => { c.beginPath(); for (let i = 0; i <= 26; i++) { const a = i * 0.32, q = r * (1 - i / 32); c.lineTo(x + s * Math.cos(a) * q, y + v * Math.sin(a) * q); } c.stroke(); };
  return {
    balustres: faire(256, 512, (c) => {
      for (const x of [32, 96, 160, 224]) {
        c.lineWidth = 8; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 512); c.stroke(); c.lineWidth = 15; c.beginPath(); c.moveTo(x, 190); c.lineTo(x, 330); c.stroke(); for (const y of [184, 336, 260]) { c.beginPath(); c.ellipse(x, y, 13, 8, 0, 0, 7); c.fill(); }
        // Palmettes, en haut et en bas.
        for (const [y, s] of [[30, 1], [482, -1]]) { c.lineWidth = 7; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x, y + s * 110); c.bezierCurveTo(x + k * 8, y + s * 70, x + k * 34, y + s * 70, x + k * 28, y + s * 34); c.stroke(); c.beginPath(); c.arc(x + k * 20, y + s * 30, 9, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x, y + s * 64); c.lineTo(x + k * 32, y + s * 2); c.stroke(); } c.beginPath(); c.ellipse(x, y + s * 26, 9, 19, 0, 0, 7); c.fill(); }
      }
      c.lineWidth = 9; for (const y of [5, 148, 372, 507]) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
    }),
    volutes: faire(256, 384, (c) => {
      c.lineWidth = 10; for (const y of [5, 58, 326, 379]) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); } for (const x of [0, 128, 256]) { c.lineWidth = 8; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 384); c.stroke(); }
      c.lineWidth = 7; for (const x of [32, 96, 160, 224]) { for (const y of [32, 352]) { c.beginPath(); c.arc(x, y, 18, 0, 7); c.stroke(); } }
      for (const x of [64, 192]) { for (const s of [-1, 1]) for (const v of [-1, 1]) { volute(c, x + s * 30, 192 + v * 84, 27, -s, -v); volute(c, x + s * 27, 192 + v * 28, 23, s, v); } c.beginPath(); c.ellipse(x, 192, 9, 30, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x, 58); c.lineTo(x, 326); c.stroke(); }
    }),
    grille: faire(128, 128, (c) => { c.lineWidth = 9; for (const [a, b, d, e] of [[0, 0, 128, 128], [128, 0, 0, 128], [64, 0, 64, 128], [0, 0, 0, 128], [128, 0, 128, 128]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } c.beginPath(); c.arc(64, 64, 17, 0, 7); c.fill(); }),
  };
}
