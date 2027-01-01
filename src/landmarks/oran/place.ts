import * as THREE from 'three';
import { penombre, touffeFine } from '../plantes';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../../core/math';
import { archBand, at, Builder, horseshoe, plate, rect, shift, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { Kind } from '../../world/vegetation';
import type { LandmarkFactory } from '../types';
import { boule, fuseau, immeuble, peinture, TOUR, v3, drapeauAlgerien } from './outils';
import { esplanade, HAUT } from './esplanade';
import { tramway } from './tram';

export const place1erNovembre: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, r = rng(61), P: MatKey = 'pierreBlonde', C: MatKey = 'pierreBlanche';
  // Le lieu est tourné d'un demi-tour : ici, -z regarde le sud (hôtel de ville) et +x l'ouest (théâtre).
  s.pave('paveGris', [-33, -44, 65, 47], 0.08);

  type M4 = THREE.Matrix4;
  const M = (m: M4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap));
  // Les petites pièces ne se dessinent que pendant la visite de la place.
  const det = new Builder(mats), petit = (g: THREE.BufferGeometry) => { g.computeBoundingSphere(); return g.boundingSphere!.radius < 1.3; };
  const box = (m: M4, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => geo(m, mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), solide);
  const geo = (m: M4 | undefined, mat: MatKey, g: THREE.BufferGeometry, solide = false) => (solide || !petit(g) ? b : det).add(mat, g, m, solide);
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);
  /** Tronc de pyramide carré à faces planes. */
  const pyr = (w1: number, w0: number, h: number, y: number) => { const g = new THREE.CylinderGeometry(w1 / Math.SQRT2, w0 / Math.SQRT2, h, 4).rotateY(Math.PI / 4).translate(0, y + h / 2, 0).toNonIndexed(); g.computeVertexNormals(); return g; };
  const profil = (p: P2[], n = 14, a0 = 0, a1 = TOUR) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n, a0, a1);

  // --- Vocabulaire commun aux deux monuments ----------------------------------------
  const balustre = (m: M4, mat: MatKey, x: number, y: number, z: number, h: number) => geo(m, mat, new THREE.CylinderGeometry(0.05, 0.1, h, 6, 1, true).translate(x, y + h / 2, z));
  const balustrade = (m: M4, mat: MatKey, w: number, x: number, y: number, z: number, h = 0.85) => { box(m, mat, w, 0.12, 0.3, x, y + 0.06, z); box(m, mat, w, 0.14, 0.34, x, y + h, z); const n = Math.max(2, Math.round(w / 0.32)); for (let i = 0; i < n; i++) balustre(m, mat, x - w / 2 + ((i + 0.5) * w) / n, y + 0.1, z, h - 0.14); };
  /** Balcon arrondi en encorbellement, au-dessus d'un arc. */
  const balconRond = (m: M4, mat: MatKey, x: number, y: number, z: number, ray: number, creux: number) => {
    const q = M(m, x, y, z); geo(q, mat, profil([[0.2, -creux], [ray * 0.42, -creux * 0.8], [ray * 0.7, -creux * 0.42], [ray * 0.86, -0.3], [ray, -0.26], [ray, 0], [0, 0.01]], 16, -Math.PI / 2, Math.PI));
    for (const h of [0.08, 0.82]) geo(q, mat, new THREE.TorusGeometry(ray - 0.12, 0.075, 6, 16, Math.PI).rotateX(Math.PI / 2).translate(0, h, 0));
    const n = Math.round(ray * 8); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; balustre(q, mat, Math.cos(a) * (ray - 0.12), 0.08, Math.sin(a) * (ray - 0.12), 0.72); }
  };
  const pilastre = (m: M4, mat: MatKey, x: number, y0: number, y1: number, z: number, w = 0.5) => { box(m, mat, w, y1 - y0, 0.2, x, (y0 + y1) / 2, z + 0.1); box(m, mat, w + 0.22, 0.28, 0.34, x, y0 + 0.14, z + 0.15); box(m, mat, w + 0.12, 0.2, 0.3, x, y1 - 0.42, z + 0.14); box(m, mat, w + 0.28, 0.22, 0.38, x, y1 - 0.11, z + 0.17); };
  /** Assises de refend : bandes en léger relief séparées par un joint creux. */
  const refend = (m: M4, mat: MatKey, x0: number, x1: number, y0: number, y1: number, z: number, h = 0.46) => { const n = Math.round((y1 - y0) / h), q = (y1 - y0) / n; for (let i = 0; i < n; i++) box(m, mat, x1 - x0, q - 0.06, 0.12, (x0 + x1) / 2, y0 + (i + 0.5) * q, z + 0.04); };
  interface Baie { arc?: boolean; fronton?: boolean; grille?: boolean; cadre?: MatKey; chassis?: MatKey }
  const baie = (m: M4, x: number, y: number, w: number, h: number, z: number, o: Baie = {}) => {
    const cadre = o.cadre ?? P, ch = o.chassis ?? 'boisRouge', e = 0.2, trou = o.arc ? horseshoe(w, y, y + h - w / 2, 1.001) : rect(-w / 2, y, w / 2, y + h);
    geo(m, 'carreau', plate(shift(trou, x), [], z, z + 0.03));
    if (o.arc) geo(m, cadre, archBand(shift(horseshoe(w + 2 * e, y, y + h - w / 2, 1.001), x), shift(trou, x), z, z + 0.16)); else geo(m, cadre, plate(shift(rect(-w / 2 - e, y - 0.02, w / 2 + e, y + h + e), x), [shift(rect(-w / 2, y, w / 2, y + h), x)], z, z + 0.16));
    box(m, cadre, w + 2 * e + 0.2, 0.16, 0.34, x, y - 0.08, z + 0.13);
    if (o.grille) { for (let i = 1; i < 5; i++) box(m, 'fer', 0.035, h, 0.035, x - w / 2 + (i * w) / 5, y + h / 2, z + 0.12); for (let i = 1; i < 5; i++) box(m, 'fer', w, 0.035, 0.035, x, y + (i * h) / 5, z + 0.12); }
    else { box(m, ch, 0.09, h - (o.arc ? 0.05 : 0), 0.05, x, y + h / 2, z + 0.05); for (const t of o.arc ? [0.35, 0.68] : [0.3, 0.66]) box(m, ch, w, 0.07, 0.05, x, y + h * t, z + 0.05); for (const k of [-1, 1]) box(m, ch, 0.07, o.arc ? h - w / 2 : h, 0.05, x + k * (w / 2 - 0.035), y + (o.arc ? h - w / 2 : h) / 2, z + 0.05); }
    if (o.fronton) { box(m, cadre, w + 0.9, 0.18, 0.42, x, y + h + 0.42, z + 0.18); geo(m, cadre, plate([[x - w / 2 - 0.45, y + h + 0.5], [x, y + h + 1], [x + w / 2 + 0.45, y + h + 0.5]], [], z, z + 0.32)); for (const k of [-1, 1]) box(m, cadre, 0.2, 0.42, 0.26, x + k * (w / 2 + 0.12), y + h + 0.18, z + 0.14); }
  };
  const corniche = (m: M4, mat: MatKey, x0: number, x1: number, y: number, z: number, saillie = 0.6, pas = 0.62) => { const w = x1 - x0, x = (x0 + x1) / 2; box(m, mat, w, 0.18, saillie * 0.5, x, y - 0.5, z + saillie * 0.25); for (let i = 0, n = Math.round(w / pas); i < n; i++) box(m, mat, 0.2, 0.26, saillie * 0.7, x0 + ((i + 0.5) * w) / n, y - 0.28, z + saillie * 0.35); box(m, mat, w + saillie * 0.6, 0.2, saillie, x, y - 0.05, z + saillie / 2); };
  const vase = (m: M4, mat: MatKey, x: number, y: number, z: number, h = 0.9) => geo(m, mat, profil([[0.2, 0], [0.12, 0.2], [0.3, 0.45], [0.32, 0.65], [0.12, 0.85], [0, 1]].map(([a, c]) => [a * h, c * h]), 10).translate(x, y, z));
  const dessine = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const drapeau = (m: M4, w: number) => drapeauAlgerien(s, m, w);

  // --- Hôtel de ville -----------------------------------------------------------------
  const V = at(8, HAUT, -24), SOL = 2.4, E1 = 8.9, CO = 14, ARCS = [-4.4, 0, 4.4];
  box(V, P, 58, CO, 13, 0, CO / 2, -8, true); box(V, P, 15.6, 6.6, 2.6, 0, E1 + 3.3, -0.3); box(V, 'sable', 58.2, 2.1, 0.5, 0, 0.75, -1.6, true);
  for (const k of [-1, 1]) {
    box(V, P, 8.4, 15.4, 14.4, k * 25, 7.7, -7.3, true); box(V, 'sable', 8.7, 2.1, 14.7, k * 25, 0.75, -7.3); box(V, P, 0.9, E1, 2.4, k * 7.35, E1 / 2, -0.3, true);
    refend(V, P, Math.min(k * 7.8, k * 20.8), Math.max(k * 7.8, k * 20.8), 2.1, 2.9, -1.5);
    // Ailes : baies grillées, petites fenêtres jumelles, étage noble à frontons.
    for (let i = 0; i < 4; i++) {
      const x = k * (9.9 + i * 3.2); baie(V, x, 3.1, 1.35, 2.3, -1.48, { grille: true }); for (const q of [-0.45, 0.45]) baie(V, x + q, 6.3, 0.5, 0.95, -1.48);
      baie(V, x, E1 + 0.75, 1.35, 3, -1.48, { fronton: i % 2 === 0 }); balustrade(V, P, 1.7, x, E1, -1.3, 0.66); if (i < 3) { pilastre(V, P, x + k * 1.6, E1 + 0.05, CO - 0.55, -1.5, 0.42); refend(V, P, x + k * 1.6 - 0.3, x + k * 1.6 + 0.3, 2.9, E1 - 0.5, -1.5); }
    }
    for (const [y, h, d] of [[2.1, 0.22, 0.5], [E1 - 0.35, 0.4, 0.56], [E1 - 0.05, 0.14, 0.7]]) { box(V, P, 13, h, d, k * 14.3, y, -1.45); box(V, P, 8.9, h, 14.9, k * 25, y, -7.3); }
    corniche(V, P, Math.min(k * 7.8, k * 20.8), Math.max(k * 7.8, k * 20.8), CO, -1.5); balustrade(V, P, 13, k * 14.3, CO + 0.05, -1.35, 1); for (let i = 0; i < 4; i++) { box(V, P, 0.5, 1.15, 0.45, k * (8.3 + i * 4), CO + 0.6, -1.35); vase(V, P, k * (8.3 + i * 4), CO + 1.15, -1.35, 0.7); }
    // Pavillons d'angle, face et retour.
    baie(V, k * 25, 2.9, 2, 4, -0.08, { arc: true, grille: true }); baie(V, k * 25, E1 + 0.75, 1.7, 3.3, -0.08, { fronton: true }); balconRond(V, P, k * 25, E1, -0.1, 1.5, 1);
    for (const q of [-1, 1]) { refend(V, P, k * 25 + q * 3.6 - 0.5, k * 25 + q * 3.6 + 0.5, 2.2, E1 - 0.5, -0.1); pilastre(V, P, k * 25 + q * 3.6, E1 + 0.05, 14.7, -0.1, 0.8); pilastre(V, P, k * 25 + q * 2.2, E1 + 0.05, 14.7, -0.1, 0.4); }
    corniche(V, P, k * 25 - 4.2, k * 25 + 4.2, 15.4, -0.1, 0.75);
    const L = M(V, k * 29.2, 0, -7.3, (k * Math.PI) / 2); corniche(L, P, -7.2, 7.2, 15.4, 0, 0.75); for (const x of [-4.4, 0, 4.4]) { baie(L, x, 3, 1.5, 3.2, 0.02, { grille: true }); baie(L, x, E1 + 0.75, 1.4, 3.1, 0.02, { fronton: true }); balustrade(L, P, 1.8, x, E1, 0.2, 0.66); } for (const x of [-6.6, -2.2, 2.2, 6.6]) pilastre(L, P, x, E1 + 0.05, 14.7, 0, 0.6);
    geo(V, P, plate([[k * 21.4, 15.5], [k * 21.8, 16.7], [k * 23.2, 16.9], [k * 24, 17.7], [k * 25, 18], [k * 26, 17.7], [k * 26.8, 16.9], [k * 28.2, 16.7], [k * 28.6, 15.5]], [], -0.9, 0.2)); geo(V, 'pierreBlanche', new THREE.TorusGeometry(0.55, 0.14, 8, 18).translate(k * 25, 16.7, 0.24)); for (const q of [-1, 1]) vase(V, P, k * 25 + q * 3.9, 15.5, -0.1, 1);
    const toit = M(V, k * 25, 0, -7); geo(toit, 'ardoise', pyr(0.7, 7.2, 5.6, 15.5)); geo(toit, 'ardoise', cyl(0.02, 0.12, 1.6, 0, 21.1, 0, 8));
  }
  // Avant-corps : trois grandes arches de fer, balcons ronds, étage à pilastres.
  const arche = (w: number, y: number, x: number) => shift(horseshoe(w, y, 6.1, 1.001), x);
  geo(V, P, plate([[-7.8, 0], ...ARCS.flatMap((x) => arche(3.1, 0, x)), [7.8, 0], [7.8, E1], [-7.8, E1]], [], 0, 1), true); box(V, 'marbre', 14, SOL, 2.6, 0, SOL / 2, -0.2, true);
  const fer = dessine(384, 640, (c) => { // fer forgé à volutes sous une imposte rayonnante
    c.strokeStyle = '#15181a'; c.lineWidth = 14; for (let i = 1; i < 6; i++) { const a = (i * Math.PI) / 6; c.beginPath(); c.moveTo(192 - Math.cos(a) * 66, 192 - Math.sin(a) * 66); c.lineTo(192 - Math.cos(a) * 190, 192 - Math.sin(a) * 190); c.stroke(); }
    for (const q of [66, 184]) { c.beginPath(); c.arc(192, 192, q, Math.PI, 0); c.stroke(); } c.lineWidth = 20; for (const y of [196, 330, 632]) { c.beginPath(); c.moveTo(0, y); c.lineTo(384, y); c.stroke(); } for (const x of [8, 192, 376]) { c.beginPath(); c.moveTo(x, 196); c.lineTo(x, 640); c.stroke(); }
    c.lineWidth = 7; c.strokeStyle = '#0f1213'; for (let x = 32; x < 384; x += 26) { c.beginPath(); c.moveTo(x, 200); c.lineTo(x, 636); c.stroke(); } c.lineWidth = 8; for (const x of [58, 134, 250, 326]) for (const y of [262, 385, 450, 515, 580]) for (const k of [-1, 1]) { c.beginPath(); c.arc(x + k * 17, y, 17, k > 0 ? 0.6 : 3.8, k > 0 ? 5.6 : 8.8); c.stroke(); }
  });
  for (const x of ARCS) {
    const g = new THREE.PlaneGeometry(3.1, 5.25), porte = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: fer, alphaTest: 0.35, roughness: 0.45, metalness: 0.2 })); porte.applyMatrix4(M(V, x, SOL + 2.625, -0.5)); box(V, 'carreau', 3.1, 5.25, 0.03, x, SOL + 2.625, -0.56); // le vestibule, derrière le fer forgé
    porte.receiveShadow = true; s.extra.add(porte); b.solide(new THREE.BoxGeometry(3.4, 5.4, 0.2).translate(x, SOL + 2.7, -0.7), V);
    geo(V, P, archBand(arche(4, 5.2, x), arche(3.1, 5.2, x), 1, 1.18)); geo(V, C, archBand(arche(3.4, 5.2, x), arche(3.1, 5.2, x), 1.18, 1.26)); for (const k of [-1, 1]) box(V, P, 0.6, 0.3, 0.5, x + k * 1.8, 5.1, 1.1);
    geo(V, P, boule(0.3, 0.62, 0.3, x, 7.75, 1.25)); balconRond(V, P, x, E1, 1, 1.72, 1.15); baie(V, x, E1 + 0.1, 1.7, 3.6, 1.02, {}); box(V, P, 2.3, 0.2, 0.4, x, E1 + 4.1, 1.2);
  }
  for (const x of [-7.15, -2.2, 2.2, 7.15]) { refend(V, P, x - 0.42, x + 0.42, 0.4, 4.9, 1); for (const q of Math.abs(x) > 3 ? [-0.32, 0.32] : [0]) { geo(V, C, cyl(0.2, 0.24, 3.4, x + q, E1 + 0.35, 1.3, 12)); box(V, P, 0.6, 0.35, 0.6, x + q, E1 + 0.17, 1.3); geo(V, P, cyl(0.34, 0.2, 0.4, x + q, E1 + 3.7, 1.3, 10)); } }
  box(V, P, 15.8, 0.45, 0.7, 0, E1 + 4.35, 1.15); for (const [y, d] of [[E1 - 0.35, 0.3], [E1 - 0.05, 0.42]]) box(V, P, 15.8, 0.3, d, 0, y, 1);
  for (let i = 0; i < 6; i++) { baie(V, -5.5 + i * 2.2, 13.75, 0.85, 1.25, 1.02, { arc: true }); if (i < 5) box(V, P, 0.3, 1.5, 0.2, -4.4 + i * 2.2, 14.4, 1.1); }
  corniche(V, P, -7.9, 7.9, 15.7, 1, 0.8);
  geo(V, P, plate([[-7.8, 15.6], [-7.7, 16.6], [-6.4, 16.7], [-4.9, 17.2], [-3.7, 18.2], [-3.2, 18.9], [3.2, 18.9], [3.7, 18.2], [4.9, 17.2], [6.4, 16.7], [7.7, 16.6], [7.8, 15.6]], [], -0.6, 1)); geo(V, P, plate([[-3.7, 19.2], [0, 20.6], [3.7, 19.2]], [], -0.6, 1.3)); box(V, P, 7.4, 0.3, 2.2, 0, 19.1, 0.3); for (const k of [-1, 1]) { pilastre(V, P, k * 2.75, 15.8, 19, 1, 0.55); vase(V, P, k * 7.2, 16.6, 0.4, 1.1); geo(V, P, new THREE.TorusGeometry(0.5, 0.17, 8, 18).translate(k * 4.4, 16.6, 1.05)); }
  // Armoiries sculptées : écu, couronne et rameaux.
  geo(V, C, plate([[-0.75, 18.3], [0.75, 18.3], [0.8, 17.2], [0, 16.3], [-0.8, 17.2]], [], 1, 1.25)); for (let i = 0; i < 5; i++) geo(V, C, boule(0.17, 0.26, 0.17, -0.6 + i * 0.3, 18.55, 1.15)); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.27; geo(V, C, boule(0.13, 0.3, 0.12, k * (0.35 + Math.cos(a) * 1.2), 17.4 + Math.sin(a) * 1.15, 1.12)); }
  geo(V, 'chaux', cyl(0.04, 0.07, 6, 0, 20.4, 0.2, 8)); drapeau(M(V, 1.45, 25.4, 0.2), 2.8);
  // Cordons lumineux : vert à l'est, rouge au centre, blanc à l'ouest ; lueur chaude entre les pilastres.
  for (const [i, x] of ARCS.entries()) { const t = (['neonVert', 'neonRouge', 'neonBlanc'] as MatKey[])[i]; geo(V, t, new THREE.TorusGeometry(1.95, 0.035, 6, 28, Math.PI).translate(x, 6.1, 1.24)); geo(V, t, new THREE.TorusGeometry(1.74, 0.03, 6, 20, Math.PI).rotateX(Math.PI / 2).translate(x, E1 + 0.06, 1.02)); }
  const filet = (mat: MatKey, p: P2[], z: number) => geo(V, mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y]) => v3(x, y, z)), false, 'catmullrom', 0.1), 24, 0.032, 5));
  for (const k of [-1, 1]) { filet('neonRouge', [[k * 7.7, 16.7], [k * 6.4, 16.8], [k * 4.9, 17.3], [k * 3.8, 18.3]], 1.06); filet(k < 0 ? 'neonVert' : 'neonBlanc', [[k * 7.9, CO + 1.16], [k * 20.6, CO + 1.16]], -1.15); }
  const chaud = dessine(64, 128, (c) => { // projecteur posé sur le balcon : vif en bas, éteint sur les bords
    const g = c.createRadialGradient(32, 126, 4, 32, 126, 120), l = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#ffc45e'); g.addColorStop(0.55, '#b87426'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 128);
    c.globalCompositeOperation = 'multiply'; l.addColorStop(0, '#000'); l.addColorStop(0.3, '#fff'); l.addColorStop(0.7, '#fff'); l.addColorStop(1, '#000'); c.fillStyle = l; c.fillRect(0, 0, 64, 128);
  });
  for (const [x, z] of [[-4.4, 1.3], [4.4, 1.3], [-25, 0.2], [25, 0.2]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.4), new THREE.MeshBasicMaterial({ map: chaud, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 })); q.applyMatrix4(M(V, x, E1 + 2.5, z)); q.material.userData.propre = true; s.extra.add(q); }
  // Grand escalier entre ses dés de pierre, réverbères et lions.
  for (let i = 0; i < 14; i++) { const h = (SOL * (i + 1)) / 14, d = (14 - i) * 0.4; box(V, 'marbre', 12.6, h, d, 0, h / 2, 1 + d / 2, true); box(V, C, 12.6, 0.04, 0.05, 0, h - 0.02, 1.02 + d); }
  for (const k of [-1, 1]) {
    const x = k * 8.1; box(V, P, 3.4, 3.3, 3.1, x, 1.65, 2.5, true); box(V, C, 3.7, 0.24, 3.4, x, 3.3, 2.5); box(V, P, 2.2, 0.9, 1.9, x, 3.8, 2.4, true); box(V, C, 2.5, 0.2, 2.2, x, 4.3, 2.4); box(V, P, 3.6, 1.85, 4.4, x, 0.92, 6.2, true); box(V, C, 3.9, 0.22, 4.7, x, 1.9, 6.2); box(V, C, 3.9, 0.3, 4.7, x, 0.2, 6.2);
    geo(V, 'toileNoire', cyl(0.24, 0.3, 0.4, x, 4.4, 2.4)); geo(V, 'toileNoire', cyl(0.1, 0.16, 2.6, x, 4.8, 2.4)); geo(V, 'toileNoire', cyl(0.24, 0.1, 0.25, x, 7.4, 2.4)); geo(V, 'lampe', boule(0.24, 0.3, 0.24, x, 7.9, 2.4)); geo(V, 'toileNoire', cyl(0.02, 0.24, 0.25, x, 8.15, 2.4));
  }
  // Lion de bronze assis : tête levée, crinière tombant sur le poitrail.
  const lion = (m: M4) => {
    const p = (g: THREE.BufferGeometry) => b.add('bronzeNoir', g, m, false);
    p(fuseau([[0, 0.45, -1.35, 0.2, 0.2], [0, 0.72, -1.1, 0.5, 0.5], [0, 1.12, -0.7, 0.55, 0.6], [0, 1.62, -0.25, 0.52, 0.62], [0, 2.1, 0.12, 0.5, 0.6], [0, 2.6, 0.34, 0.4, 0.46], [0, 2.95, 0.42, 0.28, 0.32]], 18, 4));
    p(boule(0.37, 0.4, 0.44, 0, 2.98, 0.5, 0, 16)); p(fuseau([[0, 3.02, 0.6, 0.33, 0.3], [0, 3, 0.86, 0.26, 0.24], [0, 2.97, 1.1, 0.24, 0.2], [0, 2.95, 1.22, 0.19, 0.15], [0, 2.95, 1.27, 0.08, 0.07]], 14)); p(boule(0.1, 0.06, 0.06, 0, 3.08, 1.24)); p(fuseau([[0, 2.7, 0.6, 0.24, 0.12], [0, 2.74, 0.95, 0.18, 0.09], [0, 2.77, 1.14, 0.12, 0.06]], 10)); p(boule(0.14, 0.07, 0.3, 0, 3.24, 0.86, 0.25));
    for (const k of [-1, 1]) {
      p(boule(0.13, 0.15, 0.08, k * 0.32, 3.3, 0.4)); p(boule(0.12, 0.06, 0.1, k * 0.19, 3.2, 0.86, 0.3)); b.add('toileNoire', boule(0.06, 0.045, 0.04, k * 0.2, 3.11, 0.92), m, false); p(boule(0.3, 0.64, 0.72, k * 0.4, 0.72, -0.62, 0.35, 18)); p(fuseau([[k * 0.52, 0.35, -0.85, 0.2, 0.2], [k * 0.56, 0.17, -0.3, 0.17, 0.14], [k * 0.56, 0.13, 0.2, 0.19, 0.13]], 10)); p(boule(0.21, 0.13, 0.24, k * 0.56, 0.13, 0.28));
      p(fuseau([[k * 0.36, 1.85, 0.2, 0.26, 0.32], [k * 0.33, 1.25, 0.5, 0.21, 0.24], [k * 0.31, 0.7, 0.62, 0.15, 0.16], [k * 0.31, 0.2, 0.62, 0.16, 0.17]], 12)); p(boule(0.21, 0.14, 0.27, k * 0.31, 0.14, 0.76)); for (const q of [-0.11, 0, 0.11]) p(boule(0.065, 0.08, 0.09, k * 0.31 + q, 0.1, 0.99));
    }
    // Crinière : longues mèches ondulées qui se recouvrent, de la nuque au poitrail, puis mèches du front rejetées en arrière.
    const h = rng(7), meche = (q: [number, number, number][], e: number) => p(fuseau(q.map(([x, y, z], k): [number, number, number, number, number] => { const g = e * [0.75, 1, 0.9, 0.62, 0.14][k]; return [x, y, z, g, g * 0.8]; }), 6));
    for (let j = 0; j < 5; j++) for (let i = 0; i < 19; i++) {
      const a0 = ((i + (j % 2) / 2) / 19) * TOUR, t0 = j * 0.15, dos = Math.cos(a0) < -0.1, phase = h() * 6, l = 0.36 + h() * 0.16; if (j < 2 && Math.cos(a0) > 0.55) continue; if (dos && j > 3) continue;
      meche([0, 1, 2, 3, 4].map((k): [number, number, number] => { const t = t0 + (k / 4) * l, a = a0 + Math.sin(k * 1.5 + phase) * 0.075, w = 0.4 + Math.sin(Math.min(1, t * 1.5) * 1.57) * 0.25 + Math.sin((k / 4) * Math.PI) * 0.05; return [Math.sin(a) * w, 3.28 - t * 1.75, 0.36 - t * 0.3 + Math.cos(a) * w * 0.95]; }), 0.1 + h() * 0.025);
    }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.075, c = Math.cos((i - 4) * 0.32), o = (h() - 0.5) * 0.06; meche([[x * 0.8, 3.2 + c * 0.12, 0.84], [x + o, 3.27 + c * 0.14, 0.62], [x * 1.3 - o, 3.25 + c * 0.14, 0.34], [x * 1.6 + o, 3.08 + c * 0.1, 0.08], [x * 1.8, 2.75, -0.1]], 0.085); }
    p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.2, 0.3, -1.4), v3(0.7, 0.12, -1.35), v3(1, 0.1, -0.7), v3(0.95, 0.12, 0)]), 16, 0.075, 7)); p(boule(0.13, 0.11, 0.24, 0.94, 0.13, 0.1));
    box(m, 'toileNoire', 2.3, 0.14, 3.3, 0, -0.02, -0.2); b.solide(new THREE.BoxGeometry(1.3, 3.2, 2.4).translate(0, 1.6, -0.2), m);
  };
  for (const k of [-1, 1]) lion(M(V, k * 8.1, 2.08, 6.2).multiply(new THREE.Matrix4().makeScale(1.12, 1.12, 1.12)));

  // --- Théâtre régional Abdelkader Alloula -------------------------------------------
  const T = at(47.5, 0, 14, -Math.PI / 2), F0 = 1.9, F1 = 6, HT = 12.9, COL = [-4.95, -1.67, 1.67, 4.95];
  box(T, C, 20, HT, 14, 0, HT / 2, -10, true); box(T, 'murSafranPale', 17, 11, 5.5, 0, 5.5, -19.7, true); box(T, C, 10.2, 1.4, 3.4, 0, HT + 0.6, -1.7); box(T, C, 10.2, F0, 3.4, 0, F0 / 2, -1.6, true); box(T, C, 10.2, 0.6, 3.4, 0, F1 - 0.35, -1.6); box(T, 'faienceVerte', 9.8, 0.1, 2.8, 0, 11.3, -1.6);
  const rideauFer = dessine(256, 320, (c) => { c.strokeStyle = '#7e8787'; c.lineWidth = 5; for (let y = 0; y < 330; y += 20) for (let x = (y / 20) % 2 ? 0 : 13; x < 270; x += 26) { c.beginPath(); c.arc(x, y, 12, 0, Math.PI); c.stroke(); } c.fillStyle = '#4c5558'; for (const y of [0, 104, 212, 312]) c.fillRect(0, y, 256, 8); });
  for (const [i, x] of [-3.33, 0, 3.33].entries()) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.6), new THREE.MeshStandardMaterial({ map: rideauFer, alphaTest: 0.35, roughness: 0.6, metalness: 0.3 })); g.applyMatrix4(M(T, x, F0 + 1.8, -1.2)); box(T, 'carreau', 2.5, 3.6, 0.03, x, F0 + 1.8, -1.26); g.receiveShadow = true; s.extra.add(g);
    baie(T, x, F1 + 0.1, 1.9, 3.7, -2.95, { arc: true, cadre: C, chassis: 'toileNoire' }); balconRond(T, C, x, F1, -0.1, 1.55, 0.9); geo(T, C, archBand(shift(horseshoe(3.2, 8.95, 9.05, 1.001), x), shift(horseshoe(2.6, 8.95, 9.05, 1.001), x), -0.3, 0.12)); geo(T, C, boule(0.32, 0.62, 0.32, x, 10.85, 0.05)); if (i) box(T, C, 0.5, 0.5, 0.4, x - 1.67, F1 - 0.6, 0.1);
  }
  b.solide(new THREE.BoxGeometry(10.2, 4, 0.2).translate(0, F0 + 2, -1.2), T);
  for (const x of COL) {
    box(T, C, 0.82, F1 - F0, 1.3, x, (F0 + F1) / 2, -0.6, true); for (const k of Math.abs(x) > 3 ? [x > 0 ? -0.12 : 0.12] : [-0.3, 0.3]) { box(T, C, 0.5, 0.75, 0.6, x + k, F1 + 0.37, -0.35); geo(T, 'marbreRouge', cyl(0.17, 0.2, 1.75, x + k, F1 + 0.8, -0.35, 14)); geo(T, C, cyl(0.24, 0.24, 0.12, x + k, F1 + 0.74, -0.35, 12)); box(T, C, 0.52, 0.12, 0.5, x + k, F1 + 2.72, -0.35); for (const q of [-1, 1]) geo(T, C, new THREE.CylinderGeometry(0.12, 0.12, 0.46, 10).rotateX(Math.PI / 2).translate(x + k + q * 0.2, F1 + 2.6, -0.35)); }
    box(T, C, Math.abs(x) > 3 ? 0.7 : 1.2, 0.3, 0.8, x, F1 + 2.92, -0.35);
  }
  geo(T, C, plate([[-5.1, 9.02], ...[-3.33, 0, 3.33].flatMap((x) => shift(horseshoe(2.6, 9.02, 9.05, 1.001), x)), [5.1, 9.02], [5.1, 12.6], [-5.1, 12.6]], [], -0.75, -0.2));
  geo(T, 'faienceVerte', plate([[-4.9, 11.15], [-4.9, 9.1], ...[-3.33, 0, 3.33].flatMap((x) => shift(horseshoe(3.2, 9.1, 9.1, 1.001).slice(1, -1), x)), [4.9, 9.1], [4.9, 11.15]], [], -0.2, -0.12));
  for (const k of [-1, 1]) {
    box(T, C, 5, HT, 3.4, k * 7.5, HT / 2, -1.7, true); refend(T, C, Math.min(k * 5.1, k * 10), Math.max(k * 5.1, k * 10), 0.3, F1 - 0.6, 0, 0.5); const L = M(T, k * 10, 0, 0, (k * Math.PI) / 2); refend(L, C, k > 0 ? 0 : -3.4, k > 0 ? 3.4 : 0, 0.3, F1 - 0.6, 0, 0.5);
    baie(T, k * 7.5, 2.4, 1.2, 2.5, 0.1, { cadre: C, chassis: 'toileNoire' }); baie(T, k * 7.5, F1 + 0.5, 1.5, 3, 0.02, { cadre: C, chassis: 'toileNoire', fronton: true }); box(T, C, 3.4, 0.25, 0.9, k * 7.5, F1 - 0.05, 0.4); balustrade(T, C, 3.2, k * 7.5, F1 + 0.05, 0.7, 0.8); for (const q of [-1, 1]) { box(T, C, 0.3, 0.8, 0.6, k * 7.5 + q * 1.4, F1 - 0.5, 0.3); box(T, C, 0.35, 0.95, 0.9, k * 7.5 + q * 1.62, F1 + 0.5, 0.4); }
    geo(T, C, plate(rect(k * 7.5 - 0.8, 10.65, k * 7.5 + 0.8, 11.95), [], 0, 0.1)); geo(T, 'sable', cyl(0.42, 0.42, 0.06, 0, 0, 0, 20).rotateX(Math.PI / 2).translate(k * 7.5, 11.3, 0.1)); geo(T, C, new THREE.TorusGeometry(0.46, 0.1, 8, 22).translate(k * 7.5, 11.3, 0.14));
    // Campanile ouvert à colonnes jumelées, coiffé d'un dôme doré.
    const c = M(T, k * 7.5, HT + 1.2, -2.2); geo(c, C, pyr(4, 4.4, 0.9, -0.1)); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; geo(c, C, new THREE.TorusGeometry(0.4, 0.17, 7, 14, 4.6).translate(0, 1, 2).rotateY(a - Math.PI / 4)); }
    geo(c, C, cyl(1.95, 2.1, 0.5, 0, 0.8, 0, 8)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TOUR + Math.PI / 8; geo(c, C, cyl(0.2, 0.23, 3.4, Math.sin(a) * 1.62, 1.3, Math.cos(a) * 1.62, 10)); geo(c, C, cyl(0.34, 0.22, 0.3, Math.sin(a) * 1.62, 4.6, Math.cos(a) * 1.62, 8)); const n = M(c, 0, 0, 0, a + Math.PI / 8); geo(n, C, plate([[-0.62, 3.9], ...horseshoe(0.95, 3.9, 4.05, 1.001), [0.62, 3.9], [0.66, 5], [-0.66, 5]], [], 1.3, 1.62)); }
    geo(c, C, cyl(2.2, 1.95, 0.5, 0, 4.95, 0, 8)); geo(c, C, cyl(2.45, 2.45, 0.22, 0, 5.4, 0, 8)); geo(c, C, cyl(1.75, 1.9, 0.6, 0, 5.6, 0, 16)); geo(c, 'faienceVerte', cyl(1.72, 1.78, 0.26, 0, 6.18, 0, 20)); for (let i = 0; i < 8; i++) geo(c, C, boule(0.26, 0.4, 0.26, Math.sin((i * TOUR) / 8) * 1.95, 5.9, Math.cos((i * TOUR) / 8) * 1.95));
    geo(c, 'dome', new THREE.SphereGeometry(1.7, 24, 12, 0, TOUR, 0, Math.PI / 2).scale(1, 1.08, 1).translate(0, 6.42, 0)); geo(c, C, profil([[0.55, 8.1], [0.5, 8.45], [0.25, 8.6], [0.45, 8.9], [0.3, 9.2], [0.12, 9.4], [0.16, 9.55], [0, 9.9]], 12));
    // Murs latéraux ocre et fenêtres à frontons gris ; statue à l'angle du toit.
    for (let i = 0; i < 4; i++) { const x = -k * (-6 - i * 3); baie(L, x, F1 + 0.6, 1.2, 2.8, 0.02, { cadre: 'beton', chassis: 'toileNoire', fronton: true }); baie(L, x, 2.4, 1.1, 2, 0.02, { cadre: C, chassis: 'toileNoire' }); } box(L, 'murSafranPale', 13.2, HT - 1.2, 0.02, k * 10.3, HT / 2 - 0.4, 0.005); corniche(L, C, k > 0 ? 0 : -17, k > 0 ? 17 : 0, HT, 0, 0.8, 0.9);
    geo(M(T, k * 9.3, HT + 0.9, -5.5), C, fuseau([[0, 0, 0, 0.45, 0.42], [0, 0.8, 0, 0.36, 0.33], [0.05, 1.5, 0, 0.34, 0.26], [0, 1.95, 0, 0.12, 0.12], [0, 2.2, 0, 0.17, 0.19], [0, 2.38, 0, 0.08, 0.08]], 12)); box(T, C, 1.1, 0.9, 1.1, k * 9.3, HT + 0.45, -5.5);
  }
  corniche(T, C, -10, 10, HT, 0, 1.05, 0.9); for (let i = 0; i < 15; i++) { const x = -9.4 + i * 1.343; for (const q of [-0.17, 0.17]) geo(T, C, boule(0.12, 0.36, 0.22, x + q, HT - 0.95, 0.16)); } box(T, C, 20.2, 0.22, 0.25, 0, HT - 1.45, 0.02);
  box(T, C, 20, 1.1, 0.7, 0, HT + 0.6, -0.5); box(T, C, 20.3, 0.18, 0.95, 0, HT + 1.2, -0.5); geo(T, C, plate([[-8, HT + 1], [0, HT + 3.6], [8, HT + 1]], [], -9, -8.6));
  // Groupe sculpté : figure debout au bras levé, entourée de muses assises.
  const G = M(T, 0, HT + 1.25, -0.7), sculpte = (sec: [number, number, number, number, number][]) => geo(G, C, fuseau(sec, 12));
  for (let i = 0; i < 26; i++) geo(G, C, boule(0.26 + r() * 0.24, 0.2 + r() * 0.22, 0.4, (i / 25 - 0.5) * 5.6, 0.12 + (1 - Math.abs(i / 12.5 - 1)) * 0.9 * r(), (r() - 0.5) * 0.6));
  sculpte([[0, 0.6, 0, 0.55, 0.5], [0.05, 1.6, 0, 0.44, 0.4], [0, 2.5, 0, 0.4, 0.3], [0, 2.95, 0, 0.13, 0.13], [0, 3.25, 0.02, 0.2, 0.23], [0, 3.5, 0, 0.1, 0.1]]); sculpte([[-0.32, 2.7, 0, 0.13, 0.13], [-0.6, 3.2, 0.05, 0.1, 0.1], [-0.62, 3.95, 0.05, 0.08, 0.08]]); sculpte([[0.32, 2.7, 0, 0.13, 0.13], [0.75, 2.2, 0.2, 0.1, 0.1], [0.9, 2.7, 0.25, 0.07, 0.07]]); for (let i = 0; i < 5; i++) geo(G, C, new THREE.ConeGeometry(0.1, 0.8, 5).rotateZ(-0.35 - i * 0.16).translate(0.75 + i * 0.08, 2.95 - i * 0.06, 0));
  for (const k of [-1, 1]) for (const [x, y, e] of [[1.35, 0.7, 1], [2.5, 0.2, 0.85]]) { const q = M(G, k * x, y, 0.15).multiply(new THREE.Matrix4().makeScale(e, e, e)), f = (sec: [number, number, number, number, number][]) => geo(q, C, fuseau(sec, 10)); f([[0, 0, 0, 0.42, 0.42], [0, 0.6, -0.05, 0.36, 0.32], [k * 0.12, 1.15, 0, 0.32, 0.24], [k * 0.1, 1.42, 0.05, 0.11, 0.11], [k * 0.1, 1.66, 0.1, 0.18, 0.2], [k * 0.1, 1.86, 0.06, 0.08, 0.08]]); f([[0, 0.3, 0.1, 0.26, 0.24], [k * 0.3, 0.4, 0.6, 0.19, 0.18], [k * 0.4, -0.2, 0.75, 0.12, 0.12]]); f([[k * 0.35, 1.1, 0, 0.1, 0.1], [k * 0.62, 0.75, 0.2, 0.09, 0.09], [k * 0.4, 0.5, 0.45, 0.07, 0.07]]); }
  for (let i = 0; i < 11; i++) { const h = (F0 * (i + 1)) / 11, d = (11 - i) * 0.36 + 0.1; box(T, 'marbre', 11.4 + (11 - i) * 0.36, h, d, 0, h / 2, d / 2, true); box(T, C, 11.4 + (11 - i) * 0.36, 0.04, 0.04, 0, h - 0.02, d + 0.02); }
  // Affiches encadrées sur les piles (compositions sans texte) et drapeau.
  for (const [i, x] of COL.entries()) { box(T, 'toileNoire', 0.86, 1.6, 0.1, x, F0 + 1.35, 0.11); peinture(s, M(T, x, F0 + 1.35, 0.165), 0.7, 1.42, (c, W, H) => { c.fillStyle = ['#ece4d4', '#efe9dc', '#a63a3a', '#e6dcc4'][i]; c.fillRect(0, 0, W, H); c.fillStyle = ['#a8323a', '#2d3d57', '#efd9a0', '#3f6a58'][i]; c.beginPath(); c.arc(W * 0.5, H * 0.36, W * 0.26, 0, 7); c.fill(); c.fillRect(W * 0.2, H * 0.56, W * 0.6, H * 0.12); c.fillRect(W * 0.28, H * 0.74, W * 0.44, 6); c.fillRect(W * 0.28, H * 0.8, W * 0.44, 6); }); }
  // Hampe fixée à la rambarde du balcon central, inclinée vers la place ; le drapeau suit la hampe et se lit de face.
  { const h = M(T, 0, F1 + 0.2, 1.42).multiply(new THREE.Matrix4().makeRotationX(0.38)); geo(h, 'chaux', cyl(0.028, 0.035, 3.3, 0, 0, 0, 8)); geo(h, 'or', boule(0.07, 0.07, 0.07, 0, 3.34, 0)); drapeau(M(h, 0.65, 2.8, 0), 1.26); }
  // Réverbère ancien à trois lanternes, grille et massif sur le flanc.
  for (const z of [1.6, 26.4]) { const L = at(41.6, 0, z); for (const [a, c, h, y] of [[0.3, 0.36, 0.7, 0], [0.17, 0.26, 0.5, 0.7], [0.08, 0.13, 3, 1.2]]) geo(L, 'toileNoire', cyl(a, c, h, 0, y, 0, 10), !y); for (const [x, y] of [[0, 4.5], [-0.62, 4.15], [0.62, 4.15]]) { geo(L, 'lampe', cyl(0.17, 0.11, 0.38, x, y, 0, 6)); geo(L, 'toileNoire', cyl(0.03, 0.22, 0.2, x, y + 0.38, 0, 6)); if (x) geo(L, 'toileNoire', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(0, 3.7, 0), v3(x, 3.5, 0), v3(x, y, 0)), 8, 0.035, 5)); } geo(L, 'toileNoire', cyl(0.05, 0.05, 0.5, 0, 4, 0, 6)); }

  // --- Monument : socle évasé, fût incisé et Victoire de bronze -----------------------
  const O = at(8, 0, 9); for (const [w1, w0, h, y] of [[6.8, 6.8, 0.4, -0.05], [5.8, 5.8, 0.35, 0.35], [4.9, 5.1, 0.4, 0.7], [3.7, 4.8, 1.1, 1.1], [3.5, 3.6, 1.1, 2.2], [3.9, 3.7, 0.28, 3.3], [2.7, 3.4, 0.8, 3.58], [1.45, 2.45, 8.4, 4.38], [1.9, 1.6, 0.3, 12.78], [1.5, 1.5, 0.35, 13.08], [0.9, 1.2, 0.5, 13.43]]) geo(O, 'pierreBlonde', pyr(w1, w0, h, y), y < 5);
  // Inscription gravée au-dessus de chaque visage : sourate 3, verset 126.
  for (let i = 0; i < 4; i++) peinture(s, M(O, 0, 0, 0, (i * Math.PI) / 2).multiply(at(0, 7.95, 1.058)).multiply(new THREE.Matrix4().makeRotationX(-0.0595)), 1.7, 1.9, (c, W, H) => { c.fillStyle = '#2b2620'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${H * 0.2}px 'Traditional Arabic', 'Arabic Typesetting', 'Geeza Pro', 'Noto Naskh Arabic', serif`; ['وما النصر', 'إلا من عند الله', 'إن الله عزيز', 'حكيم'].forEach((l, k) => c.fillText(l, W / 2, H * (0.15 + k * 0.235), W * 0.9)); }, { decoupe: true, px: 256 });
  // Un visage sculpté sous son burnous au pied de chaque face du fût.
  for (let i = 0; i < 4; i++) {
    const m = M(M(O, 0, 0, 0, (i * Math.PI) / 2), 0, 4.1, 1.16), S: MatKey = 'pierreBlonde', rond = (x: number, y: number, z: number, a: number, h: number, d: number, mat: MatKey = S) => geo(m, mat, boule(a, h, d, x, y, z, 0, 16));
    geo(m, S, fuseau([[0, 0, 0.1, 1.12, 0.5], [0, 0.6, 0.06, 0.98, 0.5], [0, 1.1, 0, 0.6, 0.4], [0, 1.65, -0.14, 0.52, 0.4], [0, 2.15, -0.18, 0.4, 0.34], [0, 2.45, -0.24, 0.1, 0.1]], 20)); // épaules et capuche
    rond(0, 1.62, 0.16, 0.31, 0.43, 0.32); rond(0, 1.8, 0.4, 0.24, 0.05, 0.08); rond(0, 1.62, 0.47, 0.055, 0.15, 0.08); rond(0, 1.3, 0.3, 0.23, 0.26, 0.17); rond(0, 1.44, 0.43, 0.13, 0.035, 0.05); for (const k of [-1, 1]) { rond(k * 0.115, 1.71, 0.44, 0.065, 0.032, 0.03, 'betonSombre'); rond(k * 0.17, 1.56, 0.36, 0.09, 0.07, 0.08); }
    for (const k of [-1, 1]) for (const [e, d] of [[0.085, 0], [0.06, 0.16]]) geo(m, S, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 2.14 + d * 0.6, 0.18 - d), v3(k * (0.26 + d * 0.5), 1.98 + d * 0.4, 0.24 - d), v3(k * (0.37 + d), 1.6, 0.24 - d), v3(k * (0.3 + d), 1.15, 0.36), v3(k * (0.1 + d * 2), 0.75, 0.52), v3(-k * 0.35, 0.3, 0.58)]), 18, e, 7)); // bord du capuchon et plis croisés
  }
  { const m = M(O, 0, 13.9, 0), p = (sec: [number, number, number, number, number][]) => b.add('bronzeNoir', fuseau(sec, 12), m, false);
    p([[0, 0, -0.1, 0.3, 0.3], [0.03, 0.7, 0, 0.27, 0.3], [0, 1.25, 0.08, 0.22, 0.22], [0, 1.75, 0.16, 0.26, 0.2], [0, 2, 0.2, 0.09, 0.09], [0, 2.25, 0.24, 0.15, 0.17], [0, 2.42, 0.2, 0.06, 0.06]]); p([[-0.22, 1.85, 0.16, 0.09, 0.09], [-0.75, 1.65, 0.4, 0.07, 0.07], [-1.3, 1.8, 0.6, 0.05, 0.05]]); p([[0.22, 1.85, 0.16, 0.09, 0.09], [0.6, 1.4, 0.35, 0.07, 0.07], [0.95, 1.3, 0.6, 0.05, 0.05]]); p([[0.05, 0.6, -0.1, 0.24, 0.2], [0.35, 0.35, -0.7, 0.16, 0.1], [0.5, 0.45, -1.2, 0.05, 0.05]]);
    // Grandes ailes dressées, au bord découpé par les plumes.
    for (const k of [-1, 1]) { const f = new THREE.Shape(([[0, 0], [0.12, 0.75], [0.36, 1.45], [0.78, 2.15], [1.22, 2.6], [1.24, 2.25], [1.12, 2.1], [1.2, 1.85], [1.02, 1.72], [1.08, 1.45], [0.9, 1.34], [0.93, 1.08], [0.74, 0.98], [0.74, 0.74], [0.54, 0.66], [0.5, 0.4], [0.28, 0.12]] as P2[]).map(([x, y]) => new THREE.Vector2(x * k, y))); b.add('bronzeNoir', new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }).rotateX(-0.22).rotateY(k * 0.42).translate(k * 0.1, 1.45, -0.12), m, false); } }

  // --- Tramway : arrive de l'est, longe le nord, tourne devant le théâtre et descend à l'ouest de la mairie ---
  const ici = (x: number, z: number, r: number): [number, number, number] => [-69 - x, 3 - z, r];
  const tram = tramway(s, [ici(70, -56.3, 0), ici(2, -56.3, 30), ici(-24, -39.5, 30), ici(-105.6, -39.5, 20), ici(-105.6, -5, 40), ici(-111, 22, 40), ici(-111, 60, 30), ici(-140.6, 92, 30), ici(-139.6, 150, 0)], [[-36, 42.5], [42, -46]]);

  // --- Rue haute, marches, pelouses, lumières, et immeubles voisins du théâtre ----------
  const arbres: [number, number, Kind, number?, number?][] = [], { souples, marches, pelouses } = esplanade(s, { det, r, arbres });
  immeuble(b, at(48.5, 0, -5.5, -Math.PI / 2), { w: 11, d: 12, etages: 6, mur: 'murDecoGris', volets: 'voletGris', balcons: 'tous' }); immeuble(b, at(48.5, 0, 35, -Math.PI / 2), { w: 13, d: 12, etages: 6, mur: 'murDeco', volets: 'voletGris', balcons: 'tous' });
  for (const z of [2.2, 25.8]) arbres.push([50.5, z, 'palmier', 1.35]);

  const objets = det.build().group; s.extra.add(objets); objets.traverse((o) => { o.castShadow = false; }); // trop petites pour que leur ombre compte
  return { ...s.finish({
    zones: [[-22, -44, 72, 47], [-31, -26, -22, 47], ...tram.zones], arbres, focus: [8, 10, -20],
    plan: [[[-21, -39], [37, -39], [37, -24], [-21, -24]], [[47.5, 4], [70, 4], [70, 24], [47.5, 24]], [[4.6, 5.6], [11.4, 5.6], [11.4, 12.4], [4.6, 12.4]], marches, ...pelouses, tram.plan],
  }), decor: { fines: [{ nom: 'touffes', geo: (n) => mergeGeometries(souples.map(([x, z, l, q, a]) => touffeFine(l, q, a, n).translate(x, 0.4, z))), pied: () => penombre(souples.map(([x, z, l]) => ({ x, z, r: l * 0.75 })), () => 0.45, 0.62) }], marches: [...Array.from({ length: 14 }, (_, i) => ({ m: V, l: 12.6, y: (SOL * (i + 1)) / 14, z: 1 + (14 - i) * 0.4 })), ...Array.from({ length: 11 }, (_, i) => ({ m: T, l: 11.4 + (11 - i) * 0.36, y: (F0 * (i + 1)) / 11, z: (11 - i) * 0.36 + 0.1 }))], reflets: [8, 2.2, 17], soir: { sobre: true, sol: 0.09, feuilles: [[-28, -8, 44, 46]], faces: [{ cap: 0, x: 8, z: -25.5, y: 11.5 + HAUT, l: 60, h: 25, saillie: 4.2 }, { cap: -Math.PI / 2, x: 48.4, z: 15, y: 11, l: 55, h: 24, saillie: 2.6 }] } }, anime: tram.anime, rame: tram.rame, proches: [{ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 }] };
};
