import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise2, rng } from '../../core/math';
import { at, Builder, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { Pack } from '../denrees';
import type { Landmark, LandmarkFactory } from '../types';
import { facade, peinture } from './outils';
import { marcheCroquis } from './marche-croquis';
import { PROF, PROF_D, repere, STANDS } from './marche-plan';
import { marcheVrai, type Devanture } from './marche-vrai';
import { bache, salir, vitrine } from './marche-toiles';

/** Demi-largeur de la rue, de façade à façade. */
const RUE = 5.3;
/** Longueur des tronçons de rue dont les fruits s'affichent ensemble. */
const TRONCON = 11;

export const bastille: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, r = rng(19);
  // Toiles, poteaux et petites pièces : inutiles à dessiner depuis un autre lieu.
  const det = new Builder(mats), cible = det, devantures: Devanture[] = [], commerces: [number, number, number][] = [];
  const M = (m: THREE.Matrix4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap));
  const pc = (m: THREE.Matrix4 | undefined, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solid = false) => (solid ? b : cible).add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solid);
  const barre = (mat: MatKey, a: [number, number, number], c: [number, number, number], ep: number, m?: THREE.Matrix4) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...c).sub(A); cible.add(mat, new THREE.CylinderGeometry(ep, ep, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...A.addScaledVector(d, 0.5).toArray()), m, false); };
  const fil = (a: [number, number, number], c: [number, number, number], creux: number, ep = 0.014) => cible.add('fer', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + c[0]) / 2, Math.min(a[1], c[1]) - creux, (a[2] + c[2]) / 2), new THREE.Vector3(...c)), 10, ep, 3), undefined, false);

  // --- Sol : bitume usé, rigole, taches et papiers ---------------------------
  s.pave('bitumeUse', [-45.4, -RUE, 44, RUE], 0.078);
  const flaques = salir(s.extra, -45.4, 44, RUE);

  // --- Enseignes : une seule planche peinte, découpée en bandeaux ------------
  const ENSEIGNES: [string, string, string][] = [['خضر وفواكه   Fruits et légumes', '#b3262a', '#fff'], ['مخبزة   Boulangerie', '#e07b28', '#fff'], ['بهارات   Épices', '#1f6b4a', '#f7e7b6'], ['جزارة   Boucherie', '#c22f2f', '#fff'], ['زيتون   Olives', '#e9e2d2', '#2c5a3a'], ['إسكافي   Cordonnier', '#e9dcc0', '#3a2a1c'], ['سمك   Poissonnerie', '#2a7f97', '#fff'], ['مواد غذائية   Alimentation', '#f0c23c', '#7a1f1a']];
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = 1024; cv.height = 1024;
  ENSEIGNES.forEach(([t, fond, encre], i) => { c.fillStyle = fond; c.fillRect(0, i * 128, 1024, 128); c.fillStyle = encre; c.font = '700 66px "Figtree Variable", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 512, i * 128 + 66, 940); c.fillStyle = 'rgb(60 40 25 / .16)'; for (let k = 0; k < 14; k++) c.fillRect(r() * 1024, i * 128, 2 + r() * 9, 30 + r() * 98); });
  const planche = new THREE.CanvasTexture(cv), bandeaux: THREE.BufferGeometry[] = []; planche.colorSpace = THREE.SRGBColorSpace; planche.anisotropy = 8;
  const enseigne = (m: THREE.Matrix4, n: number, w: number, y: number, z: number) => { const g = new THREE.PlaneGeometry(w, 0.62), u = g.getAttribute('uv'); for (let i = 0; i < u.count; i++) u.setY(i, 1 - (n + 1 - u.getY(i)) / 8); bandeaux.push(g.translate(0, y, z).applyMatrix4(m)); pc(m, 'fer', w + 0.08, 0.7, 0.1, 0, y, z - 0.06); };
  // --- Boutiques et auvents ---------------------------------------------------
  /** Toile ou tôle inclinée, accrochée à la façade ; seules les toiles ont un petit retombé. */
  const auvent = (m: THREE.Matrix4, mat: MatKey, w: number, av: number, y = 3.15) => {
    const chute = 0.5, tole = mat === 'rideauUse';
    b.add(mat, new THREE.BoxGeometry(w, tole ? 0.03 : 0.012, Math.hypot(av, chute)).rotateX(Math.atan2(chute, av)).translate(0, y - chute / 2, av / 2), m, false);
    if (tole) for (let i = 0; i <= Math.round(w / 0.3); i++) b.add(mat, new THREE.BoxGeometry(0.05, 0.03, Math.hypot(av, chute)).rotateX(Math.atan2(chute, av)).translate(-w / 2 + i * 0.3, y - chute / 2 + 0.02, av / 2), m, false);
    else { const n = 24, g = new THREE.PlaneGeometry(w, 0.2, n, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 9) * 0.02 * (p.getY(i) < 0 ? 1 : 0)); if (p.getY(i) < 0) p.setY(i, -0.1 - Math.abs(noise2(x * 1.7, w, 3)) * 0.12); } g.computeVertexNormals(); b.add(mat, g.translate(0, y - chute - 0.1, av), m, false); }
    for (const k of [-1, 1]) { const x = k * (w / 2 - 0.08); barre('fer', [x, y - 0.75, 0.02], [x, y - chute, av - 0.03], 0.02, m); }
    barre('fer', [-w / 2, y - chute, av], [w / 2, y - chute, av], 0.022, m);
  };
  /** Bandeau continu au-dessus des boutiques, et ses faisceaux de câbles. */
  const corniche = (m: THREE.Matrix4, w: number) => {
    pc(m, 'sable', w, 0.16, 0.34, 0, 3.84, 0.12); pc(m, 'sable', w, 0.1, 0.22, 0, 3.72, 0.1);
    for (let k = 0; k < 5; k++) { const y = 3.98 + k * 0.055, c = 0.03 + (k % 3) * 0.035; cible.add('toileNoire', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => new THREE.Vector3(-w / 2 + (i * w) / 6, y - (i % 2 ? c : 0), 0.16 + (k % 2) * 0.03))), 18, 0.013, 4), m, false); }
  };

  // --- Immeubles des deux côtés -----------------------------------------------
  const MURS: MatKey[] = ['ocre', 'sable', 'pierreBlonde', 'creme', 'murPeche', 'enduitGris', 'sable'], TOILES: MatKey[] = ['toileRouge', 'rideauUse', 'toileGrenat', 'rideauUse', 'toileVerte', 'toileRouge'], PILIERS: MatKey[] = ['faienceVerte', 'azur', 'brique', 'rougeUse', 'carrelage', 'beton', 'faienceVerte'];
  const plan: P2[][] = [];
  let num = 0;
  const rangee = (x0: number, larg: number[], k: number) => {
    let x = x0;
    for (const w of larg) {
      const i = num++, m = at(x + w / 2, 0, k * RUE, k < 0 ? 0 : Math.PI), y0 = 3.95, et = 3 + ((i * 7) % 3), e = 3.25, H = y0 + et * e + 0.35, mur = MURS[(i * 3) % 7], D = 9, volets: MatKey = i % 3 ? 'voletGris' : 'volet';
      plan.push([[x, k * RUE], [x + w, k * RUE], [x + w, k * (RUE + D)], [x, k * (RUE + D)]]);
      pc(m, mur, w, H + 1, D, 0, H / 2 - 0.5, -D / 2, true); pc(m, mur, w, 0.8, 0.25, 0, H + 0.4, -0.13); pc(m, 'chaux', w + 0.1, 0.28, 0.7, 0, H - 0.05, 0.08);
      facade(b, m, { w: w - 0.5, etages: et, volets, y0, haut: e, pas: 2.7, balcons: i % 4 === 1 ? 'aucun' : 'un-sur-deux', cadre: i % 2 ? 'enduitGris' : 'chaux' });
      // Grilles de fer ouvragées devant les hautes fenêtres.
      if (i % 4 === 1) { const n = Math.round((w - 0.5) / 2.7), q = (w - 0.5) / n; for (let j = 0; j < Math.min(2, et); j++) for (let f = 0; f < n; f++) { const X = -(w - 0.5) / 2 + (f + 0.5) * q, Y = y0 + j * e + 0.3; for (let v = 0; v < 8; v++) pc(m, 'fer', 0.022, 2.3, 0.022, X - 0.63 + v * 0.18, Y + 1.15, 0.24); for (const v of [0, 0.75, 1.5, 2.3]) pc(m, 'fer', 1.3, 0.03, 0.03, X, Y + v, 0.24); for (let v = 0; v < 4; v++) for (const u of [0.38, 1.12, 1.9]) cible.add('fer', new THREE.TorusGeometry(0.14, 0.013, 3, 10).translate(X - 0.48 + v * 0.32, Y + u, 0.25), m, false); } }
      // Climatiseurs, descente d'eau, parabole.
      for (let q = 0; q < 2; q++) { const X = (r() - 0.5) * (w - 2), Y = y0 + Math.floor(r() * 2) * e - 0.24; pc(m, 'blanc', 0.82, 0.56, 0.32, X, Y, 0.24); b.add('fer', new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14).rotateX(Math.PI / 2).translate(X - 0.12, Y, 0.41), m, false); }
      pc(m, 'beton', 0.1, H, 0.1, w / 2 - 0.1, H / 2, 0.06); if (i % 2) { b.add('blanc', new THREE.SphereGeometry(0.42, 12, 5, 0, 6.3, 0, 0.9).rotateX(1).translate(w / 4, H + 1.4, -0.8), m, false); barre('fer', [w / 4, H, -0.9], [w / 4, H + 1.3, -0.9], 0.03, m); }
      const n = Math.max(1, Math.round(w / 4.2)), l = w / n;
      for (let q = 0; q <= n; q++) pc(m, PILIERS[(i * 2 + q) % 7], q && q < n ? 0.56 : 0.3, 2.9, 0.1, Math.max(-w / 2 + 0.16, Math.min(w / 2 - 0.16, -w / 2 + q * l)), 1.45, 0.06);
      corniche(m, w);
      for (let q = 0; q < n; q++) {
        const g = (i * 3 + q * 5) % 8, d = M(m, -w / 2 + (q + 0.5) * l, 0, 0), ferme = (i + q) % 6 === 4;
        pc(d, ferme ? 'rideauUse' : 'carreau', l - 0.7, 2.75, 0.06, 0, 1.38, 0.02);
        if (ferme) { for (let v = 0; v < 24; v++) pc(d, 'rideauUse', l - 0.7, 0.05, 0.02, 0, 0.08 + v * 0.115, 0.055); continue; }
        commerces.push([d.elements[12], d.elements[14], g]); enseigne(d, g, l - 0.35, 3.38, 0.16); if ((i + q) % 4 !== 2) auvent(d, TOILES[(i + q * 2) % 6], l - 0.25, 1.25 + (i % 3) * 0.2, 3.02);
        devantures.push({ m: d, genre: g, w: l - 0.6 });
        b.add('lampe', new THREE.SphereGeometry(0.06, 8, 6).translate(0, 2.42, 0.75), d, false);
      }
      x += w;
    }
  };
  rangee(-45, [9.4, 8.6, 11], -1); rangee(-7.5, [9, 12.6, 8.4, 11.5, 9], -1);
  rangee(-45, [11.4, 9, 12.4, 8.2, 11, 9.4, 12.6, 14], 1);
  // Porte de tôle rouillée d'un entrepôt, tuyaux et marquage au pochoir.
  peinture(s, at(27.2, 2.45, RUE - 0.16, Math.PI), 0.9, 0.42, (q, W, H) => { q.clearRect(0, 0, W, H); q.fillStyle = 'rgb(30 28 26 / .85)'; q.textAlign = 'center'; q.font = `700 ${H * 0.38}px monospace`; q.fillText('DIST. 47', W / 2, H * 0.4); q.fillText('ILOT 533', W / 2, H * 0.85); }, { decoupe: true });
  // Projecteurs sur potence, et câbles d'une façade à l'autre.
  for (let i = 0; i < 8; i++) { const x = 38 - i * 11, k = i % 2 ? -1 : 1; if (k < 0 && x > -17 && x < -7) continue; barre('fer', [x, 5.3, k * RUE], [x, 6, k * (RUE - 1.9)], 0.035); b.box('blanc', 0.24, 0.07, 0.75, x, 6, k * (RUE - 2.1), false); b.box('lampe', 0.16, 0.03, 0.6, x, 5.95, k * (RUE - 2.1), false); }
  for (let i = 0; i < 15; i++) { const x = 42 - i * 5.8; if (x > -18 && x < -6) continue; fil([x, 5.4 + (i % 3) * 1.3, -RUE], [x - 2.5 + (i % 4), 5 + (i % 2) * 1.9, RUE], 0.6 + (i % 3) * 0.25, 0.01 + (i % 2) * 0.006); }

  // --- Étals : poteaux, bâches et ampoules ------------------------------------
  const toiles: Parameters<typeof bache>[1][] = [];
  STANDS.forEach((st, i) => {
    const m = repere(st), p = st.droite ? PROF_D : PROF, l = st.l, bas = st.sorte === 'poisson';
    b.solide(new THREE.BoxGeometry(l + 0.1, bas ? 1.2 : 1.8, p + 0.15).translate(0, bas ? 0.6 : 0.9, 0), m);
    const yA = 2.34 + ((i * 7) % 5) * 0.05, yR = yA + 0.34, av = p / 2 + 0.75, ar = -p / 2 - 0.35;
    if (st.bache || st.nue) {
      for (const k of [-1, 1]) { const x = k * (l / 2 - 0.04), d = k * 0.05; barre('bronzeNoir', [x, 0, p / 2 + 0.06], [x + d, yA, av - 0.3], 0.018, m); barre('bronzeNoir', [x, 0, -p / 2 - 0.06], [x - d, yR, ar + 0.1], 0.018, m); barre('bronzeNoir', [x + d, yA - 0.02, av - 0.1], [x - d, yR, ar], 0.014, m); }
      barre('bronzeNoir', [-l / 2 - 0.15, yA - 0.01, av - 0.3], [l / 2 + 0.15, yA - 0.01, av - 0.3], 0.014, m); barre('bronzeNoir', [-l / 2 - 0.15, yR, ar + 0.1], [l / 2 + 0.15, yR, ar + 0.1], 0.014, m);
    }
    if (st.bache) toiles.push({ m, teinte: st.bache, l: l + 0.55, av, ar, yA: yA + 0.03, yR: yR + 0.05, graine: i });
    const n = st.lampes ?? 0, h = (st.bache ? yA : 2.5) - 0.06;
    for (let k = 0; k < n; k++) { const x = n === 1 ? 0 : -l / 2 + 0.25 + (k * (l - 0.5)) / (n - 1), z = (k % 2 ? 0.5 : -0.1) * (p / 2), y = (st.sorte === 'olives' ? 1.72 : 1.95) + (k % 3) * 0.09; barre('toileNoire', [x, y + 0.1, z], [x, h + 0.1, z * 0.7], 0.006, m); cible.add('blanc', new THREE.CylinderGeometry(0.024, 0.045, 0.1, 9).translate(x, y + 0.055, z), m, false); cible.add('lampe', new THREE.SphereGeometry(0.052, 12, 8).scale(1, 0.95, 1).translate(x, y - 0.015, z), m, false); }
    if (st.sorte === 'poulet') vitrine(s.extra, m, l, p);
  });
  for (const t of ['rose', 'rouge', 'orange', 'jaune'] as const) { const g = toiles.filter((x) => x.teinte === t); if (g.length) bache(s.extra, ...g as [typeof g[0]]); }
  devantures.forEach(({ m, genre }) => { if (genre === 3) vitrine(s.extra, M(m, 0, -0.08, 0.55), 2.5, 1.05); });

  const mur = new THREE.Mesh(mergeGeometries(bandeaux), new THREE.MeshStandardMaterial({ map: planche, roughness: 0.7, emissive: '#fff', emissiveMap: planche, emissiveIntensity: 0.12 })); mur.receiveShadow = true; s.extra.add(mur);
  // Plaque de rue, à l'angle.
  peinture(s, at(43.04, 3.3, -RUE - 1.6, Math.PI / 2), 1.5, 0.75, (q, W, Hh) => { q.fillStyle = '#1d4a86'; q.fillRect(0, 0, W, Hh); q.strokeStyle = '#fff'; q.lineWidth = 4; q.strokeRect(7, 7, W - 14, Hh - 14); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `700 ${Hh * 0.26}px "Segoe UI", sans-serif`; q.fillText('شارع الأوراس', W / 2, Hh * 0.32); q.font = `700 ${Hh * 0.22}px "Figtree Variable", sans-serif`; q.fillText('Rue des Aurès', W / 2, Hh * 0.62); q.font = `500 ${Hh * 0.13}px "Figtree Variable", sans-serif`; q.fillText('ex-Bastille', W / 2, Hh * 0.83); });
  const objets = det.build().group, croquis = marcheCroquis(devantures, TRONCON), avant = croquis.groupe; s.extra.add(objets, avant);
  const proches = croquis.troncons.map(({ objet, x: lx }): NonNullable<Landmark['proches']>[number] => { const [wx, wz] = s.toWorld(lx, 0); return { objet, x: wx, z: wz, portee: 27 }; });
  let vrai: THREE.Group | undefined;
  /** En mode réaliste, de vraies marchandises remplacent les étals dessinés. */
  const marchandises = (pack: Pack | null) => {
    if (pack && !vrai) { const m = marcheVrai(pack, devantures); vrai = m.groupe; s.extra.add(vrai); for (const { objet, x: lx, fond, suivre } of m.troncons) { const [wx, wz] = s.toWorld(lx, 0); proches.push({ objet, x: wx, z: wz, portee: fond ? (pack.level === 'haute' ? 1e9 : 38) : pack.level === 'haute' ? 26 : 12, suivre }); } }
    avant.visible = !pack; /* Sans reflets du ciel, l'eau ne serait qu'un voile blanc. */ flaques.visible = !!pack; if (vrai) vrai.visible = !!pack;
  };
  proches.push({ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 });
  return { ...s.finish({ zones: [[-46, -15, 46, 15]], focus: [0, 3, 0], plan }), marchandises, decor: { soir: { commerces, ouvertes: true, sol: 0.085, feuilles: [[-44, -3.4, 44, 0.3]], faces: [0, Math.PI].map((cap) => ({ cap, x: 0, z: cap ? RUE : -RUE, y: 10.5, l: 92, h: 22, saillie: 2 })) } }, proches };
};
