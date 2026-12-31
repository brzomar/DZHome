import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../../core/math';
import { at, lampadaire, plate, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { bancFonte, peinture } from './outils';

const POLICE = '"Figtree Variable", sans-serif';
/** Pan coupé : demi-largeur et position ; fond de l'immeuble ; hauteur des planchers et du toit. */
const A = 1.95, ZF = 7, B = 10.2, ZB = -21, NIV = [5, 9.1, 13], H = 16.7;
const LONG = Math.hypot(B - A, ZF - ZB), BIAIS = Math.atan2(ZF - ZB, B - A);

/** Baie à linteau en arc surbaissé. */
const baie = (w: number, y: number, h: number): P2[] => { const f = w * 0.13, p: P2[] = [[-w / 2, y]]; for (let i = 0; i <= 10; i++) { const t = i / 5 - 1; p.push([(t * w) / 2, y + h - f * t * t]); } p.push([w / 2, y]); return p; };

export const discoMaghreb: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, r = rng(31);
  const M = (m: THREE.Matrix4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap));
  const p = (m: THREE.Matrix4, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, false);
  const tube = (mat: MatKey, pts: [number, number, number][], ep: number, m?: THREE.Matrix4, n = 12) => b.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n, ep, 4), m, false);
  // Repères des trois façades, x le long du mur et z vers la rue. À l'est, x part de l'angle ; à l'ouest, il y revient.
  const F = at(0, 0, ZF), E = at((A + B) / 2, 0, (ZF + ZB) / 2, BIAIS), O = at(-(A + B) / 2, 0, (ZF + ZB) / 2, -BIAIS);
  const prisme = (e: number, bas: number, haut: number, mat: MatKey, solid = false) => {
    const k = e * 1.2; // les pans latéraux s'écartent presque perpendiculairement
    b.add(mat, new THREE.ExtrudeGeometry(new THREE.Shape(([[-A - k * 0.75, ZF + e], [A + k * 0.75, ZF + e], [B + k, ZB], [-B - k, ZB]] as P2[]).map(([x, z]) => new THREE.Vector2(x, -z))), { depth: haut - bas, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, bas, 0), undefined, solid);
  };
  prisme(0, -1, H + 0.9, 'creme', true);
  for (const y of [NIV[1], NIV[2]]) { prisme(0.16, y - 0.28, y - 0.12, 'enduitGris'); prisme(0.3, y - 0.12, y + 0.02, 'sable'); }
  prisme(0.2, H - 0.5, H - 0.25, 'enduitGris'); prisme(0.5, H - 0.25, H + 0.02, 'sable'); prisme(0.16, H + 0.82, H + 0.98, 'enduitGris');

  // --- Enduit patiné : plaques écaillées, coulures et fissures ------------------
  const patine = (base: string, terre: string, force: number) => (c: CanvasRenderingContext2D, W: number, Hh: number) => {
    c.fillStyle = base; c.fillRect(0, 0, W, Hh); const u = W * Hh / 9000;
    for (let i = 0; i < u * 1.5; i++) { const x = r() * W, y = r() * Hh, t = 8 + r() * 46; c.fillStyle = r() < 0.6 ? terre : '#fff'; c.globalAlpha = (0.06 + r() * 0.13) * force; c.beginPath(); c.ellipse(x, y, t * (0.5 + r()), t, r() * 3, 0, 7); c.fill(); }
    for (let i = 0; i < u * 0.9; i++) { const x = r() * W, y = [0.02, 0.35, 0.68][i % 3] * Hh + r() * 24, h = 20 + r() * Hh * 0.22, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#5d4a35'); g.addColorStop(1, 'rgb(93 74 53 / 0)'); c.globalAlpha = 0.14 + r() * 0.24; c.fillStyle = g; c.fillRect(x, y, 2 + r() * 10, h); }
    for (let i = 0; i < u * 0.6 * force; i++) { let x = r() * W, y = r() * Hh; c.globalAlpha = 0.55; c.fillStyle = r() < 0.7 ? terre : '#8d7a62'; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.45) * 26; y += (r() - 0.45) * 22; c.lineTo(x, y); } c.fill(); }
    c.strokeStyle = '#6b5a47'; c.lineWidth = 1; for (let i = 0; i < u * 0.2; i++) { let x = r() * W, y = r() * Hh; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 16; y += r() * 18; c.lineTo(x, y); } c.stroke(); }
    c.globalAlpha = 1;
  };
  const HM = H + 0.9 - 4.2, YM = 4.2 + HM / 2;
  peinture(s, M(F, 0, YM, 0.012), A * 2, HM, patine('#e6dfd0', '#c39a5c', 1), { px: 90 });
  peinture(s, M(O, 0, YM, 0.012), LONG, HM, patine('#dcd7cb', '#b99a6c', 0.8), { px: 60 }); peinture(s, M(E, 0, YM, 0.012), LONG, HM, patine('#e0c694', '#b98a4a', 1.2), { px: 60 });
  for (const m of [E, O]) peinture(s, M(m, 0, 2.1, 0.012), LONG, 4.2, patine('#cdb68f', '#94795a', 1.3), { px: 56 });

  // --- Ferronnerie à volutes, une image répétée -----------------------------------
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = cv.height = 256; c.strokeStyle = '#25282a'; c.lineCap = 'round';
  c.lineWidth = 15; for (const y of [8, 60, 248]) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
  c.lineWidth = 11; for (const x of [0, 128, 256]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
  c.lineWidth = 9; for (const x of [64, 192]) { for (const k of [-1, 1]) { c.beginPath(); c.arc(x + k * 26, 108, 24, 0, 7); c.stroke(); c.beginPath(); c.arc(x + k * 26, 200, 24, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x, 66); c.bezierCurveTo(x + k * 66, 130, x - k * 40, 180, x + k * 8, 244); c.stroke(); } c.beginPath(); c.arc(x, 34, 15, 0, 7); c.stroke(); }
  const fonte = new THREE.CanvasTexture(cv), grilles: THREE.BufferGeometry[] = []; fonte.wrapS = THREE.RepeatWrapping; fonte.colorSpace = THREE.SRGBColorSpace; fonte.anisotropy = 8;
  const grille = (m: THREE.Matrix4, w: number, h: number, x: number, y: number, z: number, cap = 0) => { const g = new THREE.PlaneGeometry(w, h), u = g.getAttribute('uv'), n = Math.max(1, Math.round(w / h)); for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * n); grilles.push(g.applyMatrix4(M(m, x, y, z, cap))); };
  const balcon = (m: THREE.Matrix4, x: number, y: number, w: number, d = 0.5) => { p(m, 'sable', w + 0.1, 0.12, d + 0.05, x, y + 0.04, d / 2); grille(m, w, 1, x, y + 0.6, d); for (const k of [-1, 1]) grille(m, d, 1, x + (k * w) / 2, y + 0.6, d / 2, Math.PI / 2); p(m, 'fer', w + 0.04, 0.045, 0.06, x, y + 1.1, d); };

  // --- Fenêtres --------------------------------------------------------------------
  type Volet = 'persiennes' | 'rouleau' | 'barreaux' | 'ouvert';
  const fenetre = (m: THREE.Matrix4, x: number, y: number, w: number, h: number, v: Volet, cadre: MatKey = 'enduitGris', teinte: MatKey = 'volet') => {
    const q = M(m, x, 0, 0), trou = baie(w, y, h);
    b.add(cadre, plate(baie(w + 0.44, y, h + 0.24), [trou.map(([a, c2]): P2 => [a, Math.max(c2, y + 0.001)])], 0.01, 0.15), q, false);
    b.add('chaux', plate(baie(w + 0.74, y + h - w * 0.13 + 0.12, w * 0.13 + 0.32), [], 0.01, 0.08), q, false);
    b.add('carreau', plate(trou, [], 0.005, 0.025), q, false);
    const lames = (x0: number, l: number, haut: number, z: number, cap = 0) => { const f = M(q, x0, 0, z, cap); for (const k of [-1, 1]) p(f, teinte, 0.06, haut, 0.04, k * (l / 2 - 0.03), y + haut / 2, 0); p(f, teinte, l, haut, 0.012, 0, y + haut / 2, -0.012); for (let i = 0; i < haut / 0.17; i++) p(f, teinte, l - 0.08, 0.05, 0.035, 0, y + 0.08 + i * 0.17, 0.004); };
    const hv = h - w * 0.13;
    if (v === 'persiennes') for (const k of [-1, 1]) lames((k * w) / 4, w / 2 - 0.015, hv, 0.06);
    if (v === 'ouvert') for (const k of [-1, 1]) lames(k * (w / 2 + 0.22), 0.5, hv, 0.24, -k * 0.35);
    if (v === 'rouleau') { p(q, 'blanc', w - 0.02, hv * 0.8, 0.05, 0, y + hv * 0.6, 0.05); for (let i = 0; i < 16; i++) p(q, 'enduitGris', w - 0.04, 0.012, 0.012, 0, y + hv * 0.22 + (i * hv * 0.78) / 16, 0.08); }
    if (v === 'barreaux') { p(q, 'brun', 0.07, h - 0.1, 0.05, 0, y + h / 2, 0.05); for (let i = 0; i < 11; i++) p(q, 'fer', 0.022, hv, 0.022, -w / 2 + ((i + 0.5) * w) / 11, y + hv / 2, 0.1); for (const u of [0.12, 0.5, 0.86]) p(q, 'fer', w, 0.03, 0.03, 0, y + hv * u, 0.1); }
  };
  fenetre(F, 0, NIV[0] + 0.12, 1.55, 3, 'barreaux'); fenetre(F, 0, NIV[1] + 0.12, 1.5, 2.85, 'persiennes'); fenetre(F, 0, NIV[2] + 0.12, 1.45, 2.7, 'rouleau');
  balcon(F, 0, NIV[1], 2.2, 0.42); balcon(F, 0, NIV[2], 2.1, 0.42); p(F, 'azur', 0.42, 0.55, 0.12, 0.25, NIV[2] + 0.42, 0.26);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) {
    const xe = -LONG / 2 + 2.3 + i * 3.15, y = NIV[j], g = (i * 5 + j * 3) % 7;
    fenetre(O, -xe, y + 0.12, 1.2, 2.75, g === 2 ? 'rouleau' : g < 5 ? 'persiennes' : 'ouvert', i > 3 ? 'chaux' : 'enduitGris', i > 5 ? 'rouge' : 'volet'); if (j) balcon(O, -xe, y, 1.75, 0.4);
    fenetre(E, xe, y + 0.55, 1.05, 2.35, g === 4 ? 'barreaux' : g % 2 ? 'ouvert' : 'persiennes', 'sable', 'voletGris');
  }

  // --- Balcon filant du premier étage et enseignes -------------------------------
  const saillie = 0.85, LO = 11.5, X1 = LONG / 2 + 0.2, y1 = NIV[0];
  p(F, 'brun', A * 2 + 0.9, 0.3, saillie + 0.1, 0, y1 - 0.16, saillie / 2); p(F, 'rouge', A * 2 + 0.95, 0.05, saillie + 0.16, 0, y1 - 0.02, saillie / 2); p(O, 'brun', LO, 0.3, saillie + 0.05, X1 - LO / 2, y1 - 0.17, saillie / 2);
  p(E, 'brun', 1.1, 0.3, 0.7, -LONG / 2 + 0.45, y1 - 0.17, 0.35);
  const garde = (m: THREE.Matrix4, w: number, x: number, z: number, cap = 0) => { const f = M(m, x, y1, z, cap), n = Math.round(w / 0.13); for (let i = 0; i <= n; i++) p(f, 'fer', 0.022, 1.05, 0.022, -w / 2 + (i * w) / n, 0.53, 0); for (const y of [0.08, 0.9, 1.07]) p(f, 'fer', w, 0.04, 0.045, 0, y, 0); };
  garde(F, A * 2 + 0.75, 0, saillie); garde(O, LO, X1 - LO / 2, saillie); garde(E, 1.35, -LONG / 2 + 0.22, 0.72); garde(O, saillie, X1 - LO, saillie / 2, Math.PI / 2);
  /** Lettres carrées et larges, comme sur l'enseigne d'origine. */
  const large = (q: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, h: number, encre: string) => { q.save(); q.font = `900 ${h * 1.38}px ${POLICE}`; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.fillStyle = q.strokeStyle = encre; q.lineJoin = 'miter'; q.lineWidth = h * 0.09; q.translate(x, y); q.scale(w / q.measureText(t).width, 1); q.fillText(t, 0, 0); q.strokeText(t, 0, 0); q.restore(); };
  const use = (q: CanvasRenderingContext2D, W: number, Hh: number, t: string, n: number) => { q.fillStyle = t; for (let i = 0; i < n; i++) { q.globalAlpha = 0.1 + r() * 0.3; q.fillRect(r() * W, r() * Hh, 2 + r() * 22, 1 + r() * 9); } q.globalAlpha = 1; };
  p(F, 'ardoise', 2.75, 1.3, 0.06, -0.15, y1 + 0.66, saillie + 0.07);
  peinture(s, M(F, -0.15, y1 + 0.66, saillie + 0.105), 2.7, 1.25, (q, W, Hh) => { q.fillStyle = '#7f8083'; q.fillRect(0, 0, W, Hh); large(q, 'EDITION', W / 2, Hh * 0.24, W * 0.36, Hh * 0.13, '#e9e59a'); large(q, 'DISCO', W / 2, Hh * 0.61, W * 0.92, Hh * 0.27, '#eeeaa6'); large(q, 'MAGHREB', W / 2, Hh * 0.93, W * 0.92, Hh * 0.23, '#eeeaa6'); use(q, W, Hh, '#6c6d70', 90); }, { px: 220, lumiere: 0.08 });
  p(O, 'fer', 8.4, 0.95, 0.05, X1 - 5.1, y1 + 0.56, saillie + 0.05);
  peinture(s, M(O, X1 - 5.1, y1 + 0.56, saillie + 0.085), 8.3, 0.9, (q, W, Hh) => { q.fillStyle = '#34363a'; q.fillRect(0, 0, W, Hh); large(q, 'DISCO', W * 0.23, Hh * 0.8, W * 0.32, Hh * 0.58, '#f0eee6'); large(q, 'MAGHREB', W * 0.7, Hh * 0.8, W * 0.52, Hh * 0.58, '#f0eee6'); use(q, W, Hh, '#34363a', 60); }, { px: 130, lumiere: 0.08 });
  // Cols-de-cygne au-dessus des enseignes.
  for (const [m, x, z] of [[F, -0.95, saillie], [F, 0.65, saillie], [O, X1 - 7.6, saillie], [O, X1 - 5.1, saillie], [O, X1 - 2.6, saillie]] as [THREE.Matrix4, number, number][]) { tube('fer', [[x, y1 + 1.1, z], [x, y1 + 1.62, z + 0.1], [x, y1 + 1.6, z + 0.5]], 0.018, m, 8); b.add('fer', new THREE.ConeGeometry(0.15, 0.16, 12, 1, true).translate(x, y1 + 1.55, z + 0.54), m, false); b.add('lampe', new THREE.SphereGeometry(0.075, 8, 6).translate(x, y1 + 1.49, z + 0.54), m, false); }
  // Ancien néon « Disco Maghreb » : il n'en reste que la monture, devant la fenêtre.
  for (let i = 0; i < 9; i++) { const y = y1 + 2.45 + (i % 3) * 0.26, q: [number, number, number][] = []; for (let k = 0; k <= 9; k++) q.push([-1.25 + k * 0.28 + (r() - 0.5) * 0.2, y + Math.sin(k * 1.9 + i) * 0.17 + (r() - 0.5) * 0.12, 0.42 + (i % 3) * 0.05]); tube('fer', q, 0.013, F, 34); }
  for (const x of [-1.2, 0, 1.2]) tube('fer', [[x, y1 + 3.1, 0.02], [x, y1 + 2.75, 0.42]], 0.018, F, 2);

  // --- Rez-de-chaussée : rideau de fer entre les deux piliers peints ---------------
  const rideau = (m: THREE.Matrix4, x: number, w: number, h: number, coffre: MatKey = 'brun') => {
    p(m, 'rideauUse', w, h, 0.06, x, h / 2 + 0.1, 0.04); for (let i = 0; i < h / 0.13; i++) p(m, i % 6 === 4 ? 'beton' : 'rideauUse', w, 0.045, 0.035, x, 0.2 + i * 0.13, 0.08);
    p(m, 'brun', w + 0.05, 0.36, 0.1, x, 0.2, 0.09); p(m, coffre, w + 0.2, 0.42, 0.34, x, h + 0.3, 0.17); for (const k of [-1, 1]) p(m, 'brun', 0.09, h + 0.1, 0.14, x + (k * (w + 0.06)) / 2, h / 2 + 0.05, 0.07);
  };
  rideau(F, 0, 1.75, 3.05);
  peinture(s, M(F, 0, 3.42, 0.36), 1.7, 0.36, (q, W, Hh) => { q.fillStyle = '#5a2a28'; q.fillRect(0, 0, W, Hh); for (let i = 0; i < 9; i++) { q.fillStyle = ['#e9e4d8', '#5b8fc4', '#c9c2b4', '#d9b13c'][i % 4]; q.save(); q.translate(20 + r() * (W - 40), 12 + r() * (Hh - 24)); q.rotate(r() - 0.5); q.fillRect(-7, -5, 14, 10); q.restore(); } });
  const pilier = (x: number, mot: string, bas: number) => {
    p(F, 'enduitGris', 1, 4.2, 0.24, x, 2.1, 0.1); p(F, 'brun', 0.2, 1.4, 0.05, x + 0.2, 3.4, 0.235); p(F, 'sable', 0.34, 1.4, 0.05, x - 0.22, 3.4, 0.235);
    peinture(s, M(F, x, 1.4, 0.228), 0.98, 2.75, (q, W, Hh) => { q.fillStyle = '#ece9df'; q.fillRect(0, 0, W, Hh); use(q, W, Hh, '#b9ab93', 70); const n = mot.length, h = (Hh - bas - 24) / n; [...mot].forEach((l, i) => { q.save(); q.translate(W / 2 + 4, bas + h * (i + 0.9)); q.font = `900 ${h * 1.12}px Rockwell, "Roboto Slab", Georgia, serif`; q.textAlign = 'center'; q.scale((W * 0.56) / Math.max(W * 0.3, q.measureText(l).width), 1); q.fillStyle = '#4e7d5b'; q.fillText(l, 4, 3); q.fillStyle = q.strokeStyle = '#17553a'; q.lineWidth = 6; q.fillText(l, 0, 0); q.strokeText(l, 0, 0); q.restore(); }); }, { px: 170 });
  };
  pilier(-A + 0.5, 'DISCO', 130); pilier(A - 0.5, 'MAGHREB', 12);
  // Caissons abîmés au-dessus de la porte.
  p(F, 'sable', A * 2 + 0.1, 0.34, 0.5, 0, 4.42, 0.3); p(F, 'jaune', 1.2, 0.26, 0.04, -0.7, 4.42, 0.57); p(F, 'enduitGris', 2.2, 0.28, 0.06, 0.85, 4.12, 0.42);
  // Façade ouest : longue suite de rideaux, puis commerces ouverts.
  for (let i = 0; i < 3; i++) rideau(O, LONG / 2 - 1.9 - i * 2.9, 2.6, 3, 'ardoise');
  p(O, 'sable', 9, 0.3, 0.16, LONG / 2 - 4.8, 0.05, 0.12);
  [['toileRouge', 'toileRouge'], ['chaux', 'toileBleue'], ['azur', 'toileVerte'], ['toileRouge', 'toileJaune']].forEach(([a, t], i) => { const x = LONG / 2 - 11.6 - i * 4; p(O, 'carreau', 3, 2.9, 0.05, x, 1.5, 0.04); p(O, a as MatKey, 3.4, 0.6, 0.12, x, 3.4, 0.1); b.add(t as MatKey, new THREE.PlaneGeometry(3.3, 1.35).rotateX(-Math.PI / 2 + 0.4).translate(x, 2.85, 0.65), O, false); });
  // Façade est : rideau, planches, porte de bois, cabine bleue et enseigne d'hôtel.
  const XE = -LONG / 2; rideau(E, XE + 1.75, 2.3, 2.9); for (let i = 0; i < 5; i++) p(E, i % 2 ? 'sable' : 'bois', 0.28, 2.7, 0.06, XE + 3.75 + i * 0.29, 1.4, 0.05);
  for (const [x, t] of [[7.6, 'bois'], [11.4, 'volet'], [16, 'rideau'], [20.5, 'bois'], [24.6, 'rideau']] as [number, MatKey][]) { p(E, t, 1.7, 2.8, 0.07, XE + x, 1.4, 0.04); p(E, 'enduitGris', 2, 0.2, 0.14, XE + x, 2.92, 0.07); }
  p(E, 'azur', 0.95, 2.1, 0.8, XE + 13.7, 1.15, 0.45); p(E, 'toileVerte', 1.9, 0.6, 0.12, XE + 16, 3.45, 0.1);
  tube('fer', [[XE + 5.2, y1 + 0.9, 0], [XE + 5.2, y1 + 0.95, 1.3]], 0.035, E, 2); tube('fer', [[XE + 5.2, y1 - 0.6, 0], [XE + 5.2, y1 - 0.6, 1.3]], 0.035, E, 2);
  p(E, 'fer', 0.12, 2.3, 0.72, XE + 5.2, y1 + 0.2, 1.3);
  for (const k of [-1, 1]) peinture(s, M(E, XE + 5.2 + k * 0.065, y1 + 0.2, 1.3, (k * Math.PI) / 2), 0.68, 2.26, (q, W, Hh) => { q.fillStyle = '#c4242b'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#f2cf3a'; q.font = `800 ${W * 0.56}px ${POLICE}`; q.textAlign = 'center'; [...'HOTEL'].forEach((l, i) => q.fillText(l, W / 2, Hh * (0.26 + i * 0.158))); for (const x of [0.25, 0.5, 0.75]) { q.beginPath(); q.arc(W * x, Hh * 0.055, 5, 0, 7); q.fill(); } }, { px: 170, lumiere: 0.2 });
  // Sens interdit fixé au mur, climatiseurs, paraboles et câbles.
  b.add('chaux', new THREE.CylinderGeometry(0.38, 0.38, 0.03, 28).rotateX(Math.PI / 2).translate(A + 0.45, 3.1, ZF + 0.42), undefined, false); b.add('toileRouge', new THREE.CylinderGeometry(0.35, 0.35, 0.035, 28).rotateX(Math.PI / 2).translate(A + 0.45, 3.1, ZF + 0.425), undefined, false); b.box('chaux', 0.48, 0.1, 0.02, A + 0.45, 3.1, ZF + 0.45, false); tube('fer', [[A + 0.45, 3.1, ZF + 0.4], [A + 0.2, 3.1, ZF - 0.2]], 0.02, undefined, 2);
  for (const [m, x, y] of [[O, LONG / 2 - 3.9, 10.4], [O, LONG / 2 - 10.2, 6.7], [E, XE + 9.8, 3.6], [E, XE + 13.2, 7.4]] as [THREE.Matrix4, number, number][]) { p(m, 'blanc', 0.85, 0.58, 0.34, x, y, 0.24); b.add('ardoise', new THREE.CylinderGeometry(0.21, 0.21, 0.02, 14).rotateX(Math.PI / 2).translate(x - 0.12, y, 0.42), m, false); }
  for (let i = 0; i < 6; i++) { const m = i % 3 === 2 ? E : O, x = (i % 3 === 2 ? -1 : 1) * (LONG / 2 - 4.6 - i * 3.6), y = i % 2 ? H + 1.4 : 12.2; b.add(i % 2 ? 'blanc' : 'beton', new THREE.SphereGeometry(0.46, 14, 5, 0, 6.3, 0, 0.85).rotateX(1.1).translate(x, y, 0.35), m, false); tube('fer', [[x, y, 0.3], [x, y - 0.3, 0]], 0.025, m, 2); }
  for (const [a, z] of [[-1, 8], [-1, 6.5], [1, 9.2], [1, 5.2]] as [number, number][]) tube('fer', [[a * A, z, ZF - 0.6], [a * 8, z - 0.5, ZF + 1.2], [a * 15.5, z + 0.5, ZF + 2.6]], 0.014, undefined, 14);
  for (let i = 0; i < 5; i++) tube('fer', [[-A - 0.1, 3.95 + i * 0.05, ZF + 0.55], [0, 3.86 + i * 0.07 + r() * 0.08, ZF + 0.62], [A + 0.2, 4 + i * 0.04, ZF + 0.5]], 0.012, undefined, 12);

  // --- La cassette, pendue sous le balcon à l'angle gauche --------------------------
  const C = at(-A - 0.55, 4.28, ZF + saillie + 0.4, -0.16);
  b.add('beton', new THREE.BoxGeometry(2, 1.24, 0.24), C, false); for (const k of [-1, 1]) tube('fer', [[k * 0.7, 0.6, 0], [k * 0.7, 0.95, -0.25]], 0.025, C, 2);
  for (const dos of [0, Math.PI]) peinture(s, C.clone().multiply(at(0, 0, 0, dos)).multiply(at(0, 0, 0.126)), 1.96, 1.2, (q, W, Hh) => {
    q.fillStyle = '#a9a598'; q.fillRect(0, 0, W, Hh); q.strokeStyle = '#6f6b60'; q.lineWidth = 7; q.strokeRect(12, 12, W - 24, Hh - 24); q.fillStyle = '#bdb9ab'; q.fillRect(W * 0.1, Hh * 0.12, W * 0.8, Hh * 0.6);
    q.fillStyle = '#35332f'; q.fillRect(W * 0.2, Hh * 0.28, W * 0.6, Hh * 0.3); for (const x of [0.29, 0.71]) { q.fillStyle = '#d2cebf'; q.beginPath(); q.arc(W * x, Hh * 0.43, Hh * 0.12, 0, 7); q.fill(); q.fillStyle = '#35332f'; q.beginPath(); q.arc(W * x, Hh * 0.43, Hh * 0.065, 0, 7); q.fill(); q.fillStyle = '#d2cebf'; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; q.fillRect(W * x + Math.cos(a) * Hh * 0.055 - 4, Hh * 0.43 + Math.sin(a) * Hh * 0.055 - 4, 8, 8); } }
    q.fillStyle = '#7f7b6f'; q.fillRect(W * 0.42, Hh * 0.33, W * 0.16, Hh * 0.2); q.fillStyle = '#8d897c'; q.beginPath(); q.moveTo(W * 0.2, Hh - 14); q.lineTo(W * 0.25, Hh * 0.8); q.lineTo(W * 0.75, Hh * 0.8); q.lineTo(W * 0.8, Hh - 14); q.fill(); q.fillStyle = '#35332f'; for (const x of [0.32, 0.44, 0.56, 0.68]) { q.beginPath(); q.arc(W * x, Hh * 0.89, 7, 0, 7); q.fill(); } use(q, W, Hh, '#7a7466', 90);
  }, { px: 200, lumiere: 0.06 });

  // --- Trottoir en pointe, bordure rouge et blanche ---------------------------------
  const bord = (id: string, k: number): P2[] => {
    const out: P2[] = [], [px, pz] = place.position, cs = Math.cos(place.cap), sn = Math.sin(place.cap);
    const pts = hm.roads.find((x) => x.road.id === id)!.pts.map(([x, z]): P2 => [(x - px) * cs - (z - pz) * sn, (x - px) * sn + (z - pz) * cs]);
    for (let i = 1; i < pts.length - 1; i++) { const dx = pts[i + 1][0] - pts[i - 1][0], dz = pts[i + 1][1] - pts[i - 1][1], l = Math.hypot(dx, dz), nx = Math.abs(dz) / l, nz = -Math.sign(dx * dz) * k * Math.abs(dx) / l, x = pts[i][0] - k * nx * 3.05, z = pts[i][1] + nz * k * 3.05; if (z > ZB - 1 && k * x > 1.1 && z < 16.5) out.push([x, z]); }
    return out.sort((a, c2) => a[1] - c2[1]);
  };
  const est = bord('disco-sud', 1), ouest = bord('disco-nord', -1), [ex, ez] = est[est.length - 1], [ox, oz] = ouest[ouest.length - 1], nez: P2[] = [];
  for (let i = 1; i < 12; i++) { const a = (i * Math.PI) / 12, t = i / 12; nez.push([Math.cos(a) * (t < 0.5 ? ex : -ox), ez + (oz - ez) * t + Math.sin(a) * ex * 0.9]); }
  // Points tous les 40 cm : la bordure alterne ses couleurs régulièrement.
  const brut = [...est, ...nez, ...ouest.reverse()], contour: P2[] = [brut[0]];
  for (let i = 1; i < brut.length; i++) { const [a, z] = brut[i - 1], [x, y] = brut[i], q = Math.ceil(Math.hypot(x - a, y - z) / 0.4); for (let k = 1; k <= q; k++) contour.push([a + ((x - a) * k) / q, z + ((y - z) * k) / q]); }
  b.add('carrelage', new THREE.ExtrudeGeometry(new THREE.Shape(contour.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.44, 0));
  // Placette dallée devant la pointe, entre les trottoirs.
  s.pave('paveGris', [-26, 9, 26, 37], 0.022);
  const arbres: [number, number, 'feuillu', number][] = [];
  for (const z of [11.5, 18, 24.5]) { arbres.push([-23, z, 'feuillu', 0.62]); b.add('granit', new THREE.BoxGeometry(1.7, 0.12, 1.7).translate(-23, s.sol(-23, z) + 0.05, z), undefined, false); b.add('brun', new THREE.BoxGeometry(1.35, 0.13, 1.35).translate(-23, s.sol(-23, z) + 0.05, z), undefined, false); }
  for (const z of [14.7, 21.2]) bancFonte(b, b, at(-22.6, s.sol(-22.6, z) + 0.05, z, Math.PI / 2));
  for (const [x, z] of [[-15.5, 11.5], [-17.5, 25], [9.5, 25]]) lampadaire(b, undefined, x, z, s.sol(x, z), 4.2);
  let reste = 0, n = 0;
  for (let i = 1; i < contour.length; i++) { // morceaux d'un mètre et demi, alternés
    const [ax, az] = contour[i - 1], [bx, bz] = contour[i], l = Math.hypot(bx - ax, bz - az); reste += l; if (reste > 1.3) { reste = 0; n++; }
    b.add(n % 2 ? 'toileRouge' : 'blanc', new THREE.BoxGeometry(l + 0.03, 0.3, 0.2).translate(0, 0.04, 0), at((ax + bx) / 2, 0, (az + bz) / 2, -Math.atan2(bz - az, bx - ax)), false);
  }
  const g = new THREE.Mesh(mergeGeometries(grilles), new THREE.MeshStandardMaterial({ map: fonte, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 })); g.castShadow = true; s.extra.add(g);
  return { ...s.finish({ arbres, zones: [[-12.5, -22, 12.5, 14]], libres: [[-10, 0, 10, 28]], focus: [0, 7, ZF], plan: [[[-A, ZF], [A, ZF], [B, ZB], [-B, ZB]]] }), decor: { soir: { sol: 0.09, feuilles: [[-15, 7, 15, 32]], faces: [...[1, -1].map((k) => ({ cap: k * BIAIS, x: (k * (A + B)) / 2, z: (ZF + ZB) / 2, y: 8.7, l: LONG + 1, h: 18.5, saillie: 1.5 })), { cap: 0, x: 0, z: ZF, y: 8.7, l: A * 2 + 1.4, h: 18.5, saillie: 1.5 }] } } };
};
