import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise2, rng } from '../../core/math';
import { at, Builder, type MatKey, type P2 } from '../kit';
import { Site } from '../site';
import type { Pack } from '../denrees';
import type { Landmark, LandmarkFactory } from '../types';
import { facade, peinture } from './outils';
import { marcheVrai, type Devanture, type Etal } from './marche-vrai';

type Forme = 'boule' | 'grain' | 'poire' | 'banane' | 'long' | 'carotte' | 'feuille' | 'oignon' | 'poisson';
/** Demi-largeur de la rue, de façade à façade. */
const RUE = 5.3;

/** Longueur des tronçons de rue dont les fruits s'affichent ensemble. */
const TRONCON = 11;

/** Fruits et légumes : une seule géométrie par forme et par tronçon, répétée avec sa propre teinte. */
class Vrac {
  private lots = new Map<string, { m: THREE.Matrix4; c: THREE.Color }[]>();
  constructor(private r: () => number) {}
  poser(f: Forme, base: THREE.Matrix4, p: [number, number, number], t: number | [number, number, number], teintes: string[], rot: [number, number, number] = [0, 0, 0], loin = false) {
    const r = this.r, m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), typeof t === 'number' ? new THREE.Vector3(t, t, t) : new THREE.Vector3(...t)).premultiply(base);
    const k = `${f} ${loin ? 'loin' : Math.floor(m.elements[12] / TRONCON)}`;
    if (!this.lots.has(k)) this.lots.set(k, []);
    this.lots.get(k)!.push({ m, c: new THREE.Color(teintes[Math.floor(r() * teintes.length)]).multiplyScalar(0.86 + r() * 0.26) });
  }
  /** Ajoute les maillages au groupe ; rend les tronçons, avec leur centre le long de la rue. */
  finir(groupe: THREE.Group, socle: THREE.Group) {
    const tour = (p: P2[], n = 6) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), chou = new THREE.IcosahedronGeometry(1, 1), q = chou.getAttribute('position');
    for (let i = 0; i < q.count; i++) { const k = 1 + noise2(q.getX(i) * 3 + q.getZ(i), q.getY(i) * 3 - q.getZ(i) * 2, 4) * 0.42; q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); }
    chou.computeVertexNormals();
    const doigt = (k: number) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0.6, 0.95 - Math.abs(k) * 0.12, k * 0.34), new THREE.Vector3(1.2, 0, k * 0.4)), 5, 0.19, 5);
    const geos: Record<Forme, THREE.BufferGeometry> = {
      boule: new THREE.SphereGeometry(1, 8, 5), grain: new THREE.SphereGeometry(1, 5, 3), poisson: mergeGeometries([new THREE.SphereGeometry(1, 8, 5).scale(1, 0.22, 0.3), new THREE.ConeGeometry(0.34, 0.5, 4).scale(1, 1, 0.2).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(-1.12, 0, 0)]), long: new THREE.CapsuleGeometry(1, 8, 1, 5).rotateZ(Math.PI / 2), carotte: new THREE.ConeGeometry(1, 9, 6).rotateZ(-Math.PI / 2), feuille: chou,
      poire: tour([[0, -0.85], [0.6, -0.72], [0.85, -0.25], [0.72, 0.25], [0.4, 0.75], [0.26, 1.1], [0, 1.25]]), oignon: tour([[0, -0.8], [0.7, -0.6], [1, -0.05], [0.72, 0.5], [0.2, 0.85], [0.09, 1.35], [0, 1.4]]), banane: mergeGeometries([-1.5, -0.5, 0.5, 1.5].map(doigt)),
    };
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
    const troncons = new Map<number, THREE.Group>();
    for (const [cle, l] of this.lots) {
      const [f, k] = cle.split(' ') as [Forme, string], g = new THREE.InstancedMesh(geos[f], mat, l.length);
      l.forEach(({ m, c }, i) => { g.setMatrixAt(i, m); g.setColorAt(i, c); });
      g.receiveShadow = true;
      if (k === 'loin') { socle.add(g); continue; }
      if (!troncons.has(+k)) { const t = new THREE.Group(); troncons.set(+k, t); groupe.add(t); }
      troncons.get(+k)!.add(g);
    }
    return [...troncons].map(([k, objet]) => ({ objet, x: (k + 0.5) * TRONCON }));
  }
}

export const bastille: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, r = rng(19), vrac = new Vrac(r);
  // Étals, cagettes et petites pièces : inutiles à dessiner depuis un autre lieu.
  const det = new Builder(mats), ancien = new Builder(mats); let cible = det;
  const etalages: Etal[] = [], devantures: Devanture[] = [], commerces: [number, number, number][] = [];
  const M = (m: THREE.Matrix4, x: number, y: number, z: number, cap = 0) => m.clone().multiply(at(x, y, z, cap));
  const pc = (m: THREE.Matrix4 | undefined, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solid = false) => (solid ? b : cible).add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solid);
  const barre = (mat: MatKey, a: [number, number, number], c: [number, number, number], ep: number, m?: THREE.Matrix4) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...c).sub(A); cible.add(mat, new THREE.CylinderGeometry(ep, ep, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...A.addScaledVector(d, 0.5).toArray()), m, false); };
  const fil = (a: [number, number, number], c: [number, number, number], creux: number, ep = 0.014) => cible.add('fer', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + c[0]) / 2, Math.min(a[1], c[1]) - creux, (a[2] + c[2]) / 2), new THREE.Vector3(...c)), 10, ep, 3), undefined, false);

  // --- Enseignes : une seule planche peinte, découpée en bandeaux ------------
  const ENSEIGNES: [string, string, string][] = [['خضر وفواكه   Fruits et légumes', '#b3262a', '#fff'], ['مخبزة   Boulangerie', '#e07b28', '#fff'], ['بهارات   Épices', '#1f6b4a', '#f7e7b6'], ['جزارة   Boucherie', '#c22f2f', '#fff'], ['زيتون   Olives', '#e9e2d2', '#2c5a3a'], ['أحذية   Chaussures', '#27518a', '#fff'], ['سمك   Poissonnerie', '#2a7f97', '#fff'], ['مواد غذائية   Alimentation', '#f0c23c', '#7a1f1a']];
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = 1024; cv.height = 1024;
  ENSEIGNES.forEach(([t, fond, encre], i) => { c.fillStyle = fond; c.fillRect(0, i * 128, 1024, 128); c.fillStyle = encre; c.font = '700 66px "Figtree Variable", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 512, i * 128 + 66, 940); c.fillStyle = 'rgb(60 40 25 / .16)'; for (let k = 0; k < 14; k++) c.fillRect(r() * 1024, i * 128, 2 + r() * 9, 30 + r() * 98); });
  const planche = new THREE.CanvasTexture(cv), bandeaux: THREE.BufferGeometry[] = []; planche.colorSpace = THREE.SRGBColorSpace; planche.anisotropy = 8;
  const enseigne = (m: THREE.Matrix4, n: number, w: number, y: number, z: number) => { const g = new THREE.PlaneGeometry(w, 0.62), u = g.getAttribute('uv'); for (let i = 0; i < u.count; i++) u.setY(i, 1 - (n + 1 - u.getY(i)) / 8); bandeaux.push(g.translate(0, y, z).applyMatrix4(m)); pc(m, 'fer', w + 0.08, 0.7, 0.1, 0, y, z - 0.06); };

  // --- Boutiques et auvents ---------------------------------------------------
  /** Toile inclinée à lambrequin festonné, accrochée à la façade. */
  const auvent = (m: THREE.Matrix4, mat: MatKey, w: number, av: number, y = 3.15) => {
    const chute = 0.62, n = Math.round(w / 0.32), pas = w / n, bord: P2[] = [[-w / 2, 0]];
    b.add(mat, new THREE.PlaneGeometry(w, Math.hypot(av, chute)).rotateX(-Math.PI / 2 + Math.atan2(chute, av)).translate(0, y - chute / 2, av / 2), m, false);
    for (let i = 0; i < n; i++) for (let k = 0; k <= 4; k++) bord.push([-w / 2 + (i + k / 4) * pas, -0.17 - Math.sin((k * Math.PI) / 4) * 0.09]);
    b.add(mat, new THREE.ShapeGeometry(new THREE.Shape([...bord, [w / 2, 0] as P2].map(([x, h]) => new THREE.Vector2(x, h)))).translate(0, y - chute, av), m, false);
    for (const k of [-1, 1]) { const x = k * (w / 2 - 0.08); barre('fer', [x, y - 0.75, 0.02], [x, y - chute, av - 0.03], 0.02, m); }
    barre('fer', [-w / 2, y - chute, av], [w / 2, y - chute, av], 0.022, m);
  };
  /** Présentoir de sandales, sacs suspendus, étagère à pain, cageots : ce qui déborde sur le trottoir. */
  const cagette = (m: THREE.Matrix4, mat: MatKey, x: number, y: number, z: number, w = 0.6, d = 0.42, h = 0.2) => { for (const k of [-1, 1]) { pc(m, mat, w, h * 0.36, 0.025, x, y + h * 0.8, z + (k * d) / 2); pc(m, mat, w, h * 0.36, 0.025, x, y + h * 0.24, z + (k * d) / 2); pc(m, mat, 0.025, h * 0.36, d, x + (k * w) / 2, y + h * 0.8, z); pc(m, mat, 0.025, h * 0.36, d, x + (k * w) / 2, y + h * 0.24, z); for (const q of [-1, 1]) pc(m, mat, 0.045, h, 0.045, x + (k * w) / 2, y + h / 2, z + (q * d) / 2); } pc(m, mat, w, 0.02, d, x, y + 0.02, z); };
  const PLASTIQUE: MatKey[] = ['toileNoire', 'toileRouge', 'toileBleue', 'toileNoire', 'toileVerte'];
  const pile = (m: THREE.Matrix4, x: number, z: number, n: number, k0 = 0) => { for (let i = 0; i < n; i++) cagette(m, PLASTIQUE[(i + k0) % 5], x + (r() - 0.5) * 0.05, i * 0.215, z + (r() - 0.5) * 0.04); b.solide(new THREE.BoxGeometry(0.66, Math.max(1.2, n * 0.215), 0.48).translate(x, Math.max(0.6, n * 0.107), z), m); };
  const devanture = (m: THREE.Matrix4, genre: number, w: number) => {
    devantures.push({ m, genre, w }); cible = ancien;
    if (genre === 5) { // chaussures
      for (const x of [-0.95, 0.95]) barre('fer', [x, 0, 0.75], [x, 2.1, 0.45], 0.02, m);
      for (let j = 0; j < 6; j++) { barre('fer', [-0.95, 0.45 + j * 0.3, 0.69 - j * 0.043], [0.95, 0.45 + j * 0.3, 0.69 - j * 0.043], 0.012, m); for (let i = 0; i < 9; i++) for (const q of [0, 0.075]) vrac.poser('long', m, [-0.82 + i * 0.2 + q, 0.5 + j * 0.3, 0.74 - j * 0.043], [0.02, 0.022, 0.024], [['#d9577c', '#2f6ea3', '#e9e5da', '#2b2724', '#5fb596', '#c2452f'][(i + j) % 6]], [0, 0, Math.PI / 2]); }
      b.solide(new THREE.BoxGeometry(2, 2, 0.8).translate(0, 1, 0.4), m);
    } else if (genre === 1) { // étagère à pain, en bois rouge
      for (const x of [-1.1, 1.1]) for (const z of [0.12, 0.62]) pc(m, 'boisRouge', 0.06, 1.95, 0.06, x, 0.98, z);
      for (let j = 0; j < 4; j++) { pc(m, 'boisRouge', 2.2, 0.04, 0.56, 0, 0.35 + j * 0.46, 0.37); for (let i = 0; i < 7; i++) vrac.poser(j % 2 ? 'long' : 'boule', m, [-0.9 + i * 0.3, 0.43 + j * 0.46, 0.38], j % 2 ? [0.042, 0.05, 0.05] : [0.14, 0.055, 0.14], ['#c98d4a', '#b87637', '#d9a761'], [0, j % 2 ? 1.4 : 0, 0]); }
      b.solide(new THREE.BoxGeometry(2.3, 1.95, 0.7).translate(0, 0.97, 0.35), m);
    } else if (genre === 7) { // sacs et valises suspendus
      for (let i = 0; i < 7; i++) { const x = -w / 2 + 0.5 + i * ((w - 1) / 6), y = 1.75 + (i % 2) * 0.22, t: MatKey = (['toileJaune', 'toileNoire', 'toileRouge', 'toileBleue', 'sable', 'toileNoire', 'toileVerte'] as MatKey[])[i]; pc(m, t, 0.36, 0.44, 0.14, x, y, 0.5); barre('fer', [x, y + 0.2, 0.5], [x, 2.62, 0.5], 0.008, m); }
      pile(m, -0.8, 0.45, 5, 1); pile(m, 0.8, 0.45, 4, 2);
    } else { // table contre la façade : tomates, brocolis, poivrons
      pc(m, 'bois', 2.6, 0.06, 0.95, 0, 0.78, 0.55); pc(m, genre % 2 ? 'toileVerte' : 'blanc', 2.62, 0.3, 0.02, 0, 0.66, 1.03); for (const x of [-1.2, 1.2]) for (const z of [0.15, 0.95]) pc(m, 'bois', 0.06, 0.78, 0.06, x, 0.39, z);
      b.solide(new THREE.BoxGeometry(2.6, 1.5, 1).translate(0, 0.75, 0.55), m); const f = [['boule', 0.062, ['#c92f22', '#d8472a']], ['feuille', 0.13, ['#3f6d33', '#4f7f3a']], ['boule', 0.06, ['#e8862a', '#ef9a35']], ['long', 0.034, ['#4c7f34', '#7fa044', '#c9382a']]] as [Forme, number, string[]][];
      for (let i = 0; i < 4; i++) { const [q, t, cl] = f[(i + genre) % 4], x = -0.98 + i * 0.65; cagette(m, PLASTIQUE[(i + genre) % 5], x, 0.81, 0.55, 0.6, 0.8, 0.14); tas(m, x, 0.86, 0.55, 0.27, 0.36, 0.16, q, t, cl, q === 'feuille' ? 13 : 26); }
    }
    cible = det;
  };
  /** Tas bombé : un dôme de la même teinte, recouvert de pièces. */
  const tas = (m: THREE.Matrix4, x: number, y: number, z: number, a: number, e: number, h: number, f: Forme, t: number, teintes: string[], n: number) => {
    vrac.poser('boule', m, [x, y, z], [a * 0.96, h, e * 0.96], [teintes[0]], undefined, true);
    for (let i = 0; i < n; i++) { const d = Math.sqrt((i + 0.4) / n) * 0.96, g = i * 2.4, px = Math.cos(g) * d, pz = Math.sin(g) * d, py = Math.sqrt(1 - d * d * 0.92); vrac.poser(f, m, [x + px * a, y + py * h, z + pz * e], f === 'long' || f === 'carotte' ? [t * 0.62, t, t] : t, teintes, f === 'long' || f === 'carotte' ? [0, r() * 6.3, -px * 0.3] : [r() * 0.9 - 0.45, r() * 6.3, r() * 0.9 - 0.45]); }
  };

  // --- Immeubles des deux côtés -----------------------------------------------
  const MURS: MatKey[] = ['enduitGris', 'sable', 'pierreBlonde', 'chaux', 'ocre', 'enduitGris', 'creme'], TOILES: MatKey[] = ['toileBleue', 'toileNoire', 'toileVerte', 'toileRouge', 'toileBleue'];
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
      for (let q = 0; q < n; q++) {
        const g = (i * 3 + q * 5) % 8, d = M(m, -w / 2 + (q + 0.5) * l, 0, 0), ferme = (i + q) % 6 === 4;
        pc(d, ferme ? 'rideau' : 'carreau', l - 0.7, 2.75, 0.06, 0, 1.38, 0.02);
        if (ferme) { for (let v = 0; v < 13; v++) pc(d, 'beton', l - 0.7, 0.025, 0.03, 0, 0.2 + v * 0.2, 0.06); pile(d, 0.6, 0.4, 4, q); continue; }
        commerces.push([d.elements[12], d.elements[14], g]); enseigne(d, g, l - 0.35, 3.38, 0.16); if ((i + q) % 4 !== 2) auvent(d, TOILES[(i + q * 2) % 5], l - 0.25, 1.45 + (i % 3) * 0.2, 3.02);
        devanture(d, g, l - 0.6);
        b.add('lampe', new THREE.SphereGeometry(0.06, 8, 6).translate(0, 2.42, 0.75), d, false);
      }
      x += w;
    }
  };
  rangee(-45, [9.4, 8.6, 11], -1); rangee(-7.5, [9, 12.6, 8.4, 11.5, 9], -1);
  rangee(-45, [11.4, 9, 12.4, 8.2, 11, 9.4, 12.6, 14], 1);
  // Projecteurs sur potence, câbles d'une façade à l'autre et ampoules.
  for (let i = 0; i < 8; i++) { const x = 38 - i * 11, k = i % 2 ? -1 : 1; if (k < 0 && x > -17 && x < -7) continue; barre('fer', [x, 5.3, k * RUE], [x, 6, k * (RUE - 1.9)], 0.035); b.box('blanc', 0.24, 0.07, 0.75, x, 6, k * (RUE - 2.1), false); b.box('lampe', 0.16, 0.03, 0.6, x, 5.95, k * (RUE - 2.1), false); }
  for (let i = 0; i < 11; i++) { const x = 41 - i * 8; if (x > -18 && x < -6) continue; fil([x, 7 + (i % 3), -RUE], [x - 2.5, 6.4 + (i % 2) * 1.6, RUE], 0.7); }
  for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const x = 42 - i * 12; if (k < 0 && x < 0 && x > -20) continue; fil([x, 4.1, k * (RUE - 0.12)], [Math.max(-45, x - 11), 4.2, k * (RUE - 0.12)], 0.25, 0.02); }

  cible = ancien;
  // --- Étals au milieu de la rue -----------------------------------------------
  const L = 2.7, T = 1.15, h0 = 0.8;
  const table = (m: THREE.Matrix4, nappe: MatKey, jupe = 0.34) => { pc(m, 'bois', L, 0.06, T * 2, 0, h0, 0); pc(m, nappe, L + 0.03, 0.015, T * 2 + 0.04, 0, h0 + 0.04, 0); for (const k of [-1, 1]) { pc(m, nappe, L + 0.03, jupe, 0.015, 0, h0 + 0.04 - jupe / 2, k * (T + 0.02)); pc(m, nappe, 0.015, jupe, T * 2 + 0.04, k * (L / 2 + 0.015), h0 + 0.04 - jupe / 2, 0); for (const q of [-1, 1]) pc(m, 'bois', 0.07, h0, 0.07, k * (L / 2 - 0.15), h0 / 2, q * (T - 0.15)); } };
  const y1 = h0 + 0.05;
  const PECHE = ['#e0703a', '#d8552f', '#ec9147'], POIRE = ['#e2b53c', '#dba637', '#d9713a'], ROUGE = ['#c92f22', '#b8261f', '#dc4a2c'], OIGNON = ['#7c2547', '#8f3156', '#6a1f3e'], BLOND = ['#c8792f', '#d48c3f', '#e0b777'], VERT = ['#4c7f34', '#6b9440', '#86a84e'];
  const assiettes = (m: THREE.Matrix4) => {
    table(m, 'toileRouge'); for (const x of [-0.55, 0.6]) pc(m, 'blanc', 0.36, 0.006, T * 2 + 0.05, x, y1 + 0.002, 0);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      const x = -1.12 + i * 0.45, z = -0.92 + j * 0.46; if (j === 4 && i > 1) { vrac.poser('banane', m, [x - 0.12, y1 + 0.03, z], 0.17, ['#e8c22e', '#dcb62c'], [0, r() * 0.5 - 0.25, 0]); vrac.poser('banane', m, [x - 0.1, y1 + 0.12, z - 0.05], 0.16, ['#ecc93a'], [0, r() * 0.6, 0]); continue; }
      const poire = (i >> 1) % 2 === 1, g = (i * 5 + j) % 9 === 0, cl = poire ? POIRE : g ? ['#a3202f', '#b52a35'] : PECHE, t = poire ? 0.055 : 0.066;
      cible.add('blanc', new THREE.CylinderGeometry(0.2, 0.15, 0.025, 14).translate(x, y1 + 0.015, z), m, false);
      for (let k = 0; k < 5; k++) { const a = (k * Math.PI * 2) / 5 + i; vrac.poser(poire ? 'poire' : 'boule', m, [x + Math.cos(a) * 0.112, y1 + 0.03 + t, z + Math.sin(a) * 0.112], t, cl, poire ? [r() - 0.5, r() * 6, r() - 0.5] : [0, 0, 0]); }
      for (let k = 0; k < 3; k++) { const a = (k * Math.PI * 2) / 3 + i; vrac.poser(poire ? 'poire' : 'boule', m, [x + Math.cos(a) * 0.055, y1 + 0.03 + t * 2.5, z + Math.sin(a) * 0.055], t, cl, poire ? [r() * 0.8 - 0.4, r() * 6, r() * 0.8 - 0.4] : [0, 0, 0]); }
    }
  };
  const oignons = (m: THREE.Matrix4) => { table(m, 'sable'); const g: [Forme, number, string[]][] = [['oignon', 0.058, OIGNON], ['oignon', 0.062, BLOND], ['oignon', 0.04, ['#ebe3d2', '#ddd0bd']]]; for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const x = -1 + i * 0.67, [f, t, cl] = g[(i + (k > 0 ? 1 : 0)) % 3]; cagette(m, k > 0 && i % 2 ? 'toileNoire' : 'toileBleue', x, y1, k * 0.56, 0.62, 1.05, 0.17); tas(m, x, y1 + 0.06, k * 0.56, 0.27, 0.47, 0.2, f, t, cl, t < 0.05 ? 52 : 34); } };
  const legumes = (m: THREE.Matrix4, n: number) => {
    table(m, n % 2 ? 'sable' : 'blanc');
    const g: [Forme, number, string[], number][] = [['long', 0.016, ['#7f9c3f', '#9db356'], 46], ['carotte', 0.03, ['#df6f22', '#ea8330'], 26], ['boule', 0.062, ROUGE, 30], ['long', 0.032, VERT, 22], ['feuille', 0.13, ['#6fa044', '#8ab957', '#4f8238'], 14], ['boule', 0.052, ['#b08a55', '#9c7846'], 40], ['long', 0.036, ['#33203f', '#3f274c'], 18], ['long', 0.028, ['#c9382a', '#3f7a32'], 28]];
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { const [f, t, cl, q] = g[(i * 2 + (k > 0 ? 1 : 0) + n * 3) % 8]; tas(m, -0.88 + i * 0.88, y1, k * 0.56, 0.42, 0.52, 0.3, f, t, cl, q); }
    if (n % 3 === 0) for (const q of [-0.3, 0.12, 0.5]) vrac.poser('boule', m, [q, y1 + 0.32, 0], [0.19, 0.14, 0.17], ['#e79a22']);
  };
  /** Colonnes de cagettes pleines, comme un comptoir (seconde photo). */
  const caisses = (m: THREE.Matrix4, n: number) => { const g: [Forme, number, string[]][] = [['boule', 0.06, ROUGE], ['long', 0.03, VERT], ['boule', 0.058, ['#e8862a', '#f09b3a']], ['feuille', 0.11, ['#3f6d33', '#5b8f3e']], ['boule', 0.05, ['#d8c23c', '#b9b63e']]]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -1 + i * 0.66, z = -0.72 + j * 0.72, q = 3 + ((i + j + n) % 2); for (let k = 0; k < q; k++) if (k === q - 1 || i === 0 || i === 3 || j !== 1) cagette(m, PLASTIQUE[(i * 2 + j + k + n) % 5], x, k * 0.235, z, 0.62, 0.66, 0.225); const [f, t, cl] = g[(i + j * 2 + n) % 5]; tas(m, x, q * 0.235 - 0.09, z, 0.27, 0.29, 0.17, f, t, cl, f === 'feuille' ? 10 : 20); } };
  /** Étal d'olives et de dattes : nappe à fleurs, bâche et ampoules nues. */
  const fleurs = new THREE.Group();
  const olives = (m: THREE.Matrix4) => {
    table(m, 'toileNoire', 0.1);
    for (const [cap, w, d] of [[0, L, T], [Math.PI, L, T], [Math.PI / 2, T * 2, L / 2], [-Math.PI / 2, T * 2, L / 2]]) peinture({ extra: fleurs }, M(m, 0, 0, 0, cap).multiply(at(0, 0.44, d + 0.045)), w + 0.09, 0.82, (x, W, H) => { const q = rng(7); x.fillStyle = '#2a2340'; x.fillRect(0, 0, W, H); for (let i = 0; i < W / 9; i++) { const X = q() * W, Y = q() * H, t = 7 + q() * 9; x.fillStyle = ['#d8486a', '#e58a2c', '#5b9bd0', '#e9d8c0', '#8a4fa0', '#3f8a5a'][i % 6]; for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(X + Math.cos(k * 1.047) * t * 0.6, Y + Math.sin(k * 1.047) * t * 0.6, t * 0.5, t * 0.3, k * 1.047, 0, 7); x.fill(); } x.fillStyle = '#f2c84b'; x.beginPath(); x.arc(X, Y, t * 0.25, 0, 7); x.fill(); } }, { px: 96 });
    const g = [['#5b6b2c', '#74813a'], ['#8f2f3a', '#a5444a'], ['#c97a2a', '#db9440'], ['#2c2430', '#3a2f3d'], ['#8a5a2c', '#6f4522'], ['#a5a23c', '#8c8a34']];
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const x = -1 + i * 0.67; cible.add('blanc', new THREE.CylinderGeometry(0.31, 0.24, 0.12, 16, 1, true).translate(x, y1 + 0.06, k * 0.58), m, false); tas(m, x, y1 + 0.07, k * 0.58, 0.29, 0.29, 0.24, 'grain', 0.033, g[(i * 2 + (k > 0 ? 1 : 0)) % 6], 70); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) barre('fer', [x * 1.4, 0, z * 1.22], [x * 1.4, z > 0 ? 2.35 : 2.7, z * 1.22], 0.022, m);
    cible.add('bache', new THREE.PlaneGeometry(3.1, 2.75, 6, 6).rotateX(-Math.PI / 2 + 0.14).translate(0, 2.55, 0), m, false); pc(m, 'bache', 3.1, 0.2, 0.02, 0, 2.27, 1.35);
    for (let i = 0; i < 4; i++) { const x = -1.05 + i * 0.7, y = 1.9 + (i % 2) * 0.12; barre('fer', [x, y, 0.35], [x, 2.5, 0.35], 0.006, m); cible.add('lampe', new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1.3, 1).translate(x, y - 0.05, 0.35), m, false); }
  };
  const epices = (m: THREE.Matrix4) => { table(m, 'toileVerte'); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = -1.06 + i * 0.53, z = -0.82 + j * 0.55; cible.add('sable', new THREE.CylinderGeometry(0.21, 0.19, 0.2, 14).translate(x, y1 + 0.1, z), m, false); cible.add((['agrume', 'tomate', 'brun', 'jaune', 'verdure', 'sable', 'rouge'] as MatKey[])[(i * 3 + j * 2) % 7], new THREE.ConeGeometry(0.2, 0.2, 16).translate(x, y1 + 0.29, z), m, false); } };
  const poissons = (m: THREE.Matrix4) => { table(m, 'blanc'); for (const x of [-0.68, 0.68]) { cagette(m, 'toileBleue', x, y1, 0, 1.28, 2.1, 0.12); pc(m, 'blanc', 1.24, 0.08, 2.06, x, y1 + 0.05, 0); } for (let i = 0; i < 11; i++) for (let j = 0; j < 9; j++) vrac.poser('poisson', m, [-1.17 + i * 0.235, y1 + 0.12, -0.9 + j * 0.225], 0.125, i > 8 ? ['#dd6b52', '#e58468'] : ['#a9b8c2', '#8fa1ad', '#c3ced4'], [0, 0.9 + r() * 0.4, 0]); };
  // Fruits à l'entrée, puis légumes, olives, épices et poisson ; un passage tous les trois étals.
  const SUITE = ['assiettes', 'oignons', 'legumes', '', 'caisses', 'legumes', 'olives', '', 'assiettes', 'legumes', 'caisses', '', 'olives', 'legumes', 'epices', '', '', '', 'epices', 'legumes', 'olives', '', 'caisses', 'poissons', 'poissons', '', 'legumes', 'oignons'];
  let x = 35.2;
  const etals: { x: number; g: string }[] = [];
  SUITE.forEach((g, i) => {
    if (!g) { x -= 2.1; return; }
    const m = at(x, 0.06, 0, i % 2 ? Math.PI : 0); etals.push({ x, g }); etalages.push({ m, g, i }); x -= L + 0.12;
    b.solide(new THREE.BoxGeometry(L + 0.1, 1.8, T * 2 + 0.1).translate(0, 0.9, 0), m);
    if (g === 'assiettes') assiettes(m); else if (g === 'oignons') oignons(m); else if (g === 'legumes') legumes(m, i); else if (g === 'caisses') caisses(m, i); else if (g === 'olives') olives(m); else if (g === 'epices') epices(m); else poissons(m);
  });
  cible = det;
  /** Tente à quatre pans creusés par leur poids. */
  const tente = (x: number, mat: MatKey, w: number, y: number, pic: number) => {
    const g = new THREE.PlaneGeometry(w, w, 14, 14).rotateX(-Math.PI / 2), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const d = Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) / (w / 2); p.setY(i, y + (pic - y) * Math.max(0, 1 - d) ** 1.35 - Math.sin(d * Math.PI) * 0.05); }
    g.computeVertexNormals(); cible.add(mat, g.translate(x, 0, 0), undefined, false);
    for (const [cx, cz, a, e] of [[0, 1, w, 0.02], [0, -1, w, 0.02], [1, 0, 0.02, w], [-1, 0, 0.02, w]]) b.box(mat, a, 0.24, e, x + (cx * w) / 2, y - 0.1, (cz * w) / 2, false);
    for (const u of [-1, 1]) for (const v of [-1, 1]) barre('fer', [x + u * (w / 2 - 0.05), 0, v * 1.32], [x + u * (w / 2 - 0.05), y, v * (w / 2 - 0.05)], 0.025);
  };
  const parasol = (x: number, z: number, t: MatKey[], y = 2.55) => { for (let i = 0; i < 8; i++) cible.add(t[i % t.length], new THREE.ConeGeometry(1.45, 0.5, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4).translate(x, y, z), undefined, false); barre('blanc', [x, 0.8, z], [x, y + 0.3, z], 0.022); };
  tente(etals[2].x - 2.6, 'toileBlanche', 4.3, 2.65, 3.7); tente(etals[6].x - 0.4, 'toileRouge', 3.6, 2.6, 3.35); tente(etals[11].x - 1, 'toileJaune', 4, 2.65, 3.55); tente(etals[17].x + 1.4, 'toileBleue', 3.8, 2.6, 3.4);
  parasol(etals[4].x, 0.3, ['toileRouge', 'toileBlanche', 'toileBleue', 'toileBlanche']); parasol(etals[8].x, -0.3, ['toileBleue'], 2.65); parasol(etals[13].x, 0.2, ['toileRouge', 'toileJaune']); parasol(etals[16].x, 0, ['toileVerte', 'toileBlanche']);

  // Guirlandes d'ampoules tendues d'une façade à l'autre.
  for (let i = 0; i < 12; i++) { const x = 40.5 - i * 7.2, x1 = x - (i % 2 ? 2.4 : -1.6); if (x > -19 && x < -6) continue; fil([x, 4.75, -RUE], [x1, 4.75, RUE], 1.5, 0.008); for (let k = 1; k < 10; k++) { const t = k / 10, p = 4.75 - 1.5 * 2 * t * (1 - t); b.add('lampe', new THREE.SphereGeometry(0.045, 6, 5).translate(x + (x1 - x) * t, p - 0.06, -RUE + 2 * RUE * t), undefined, false); } }
  const mur = new THREE.Mesh(mergeGeometries(bandeaux), new THREE.MeshStandardMaterial({ map: planche, roughness: 0.7, emissive: '#fff', emissiveMap: planche, emissiveIntensity: 0.12 })); mur.receiveShadow = true; s.extra.add(mur);
  // Plaque de rue, à l'angle.
  peinture(s, at(43.04, 3.3, -RUE - 1.6, Math.PI / 2), 1.5, 0.75, (q, W, Hh) => { q.fillStyle = '#1d4a86'; q.fillRect(0, 0, W, Hh); q.strokeStyle = '#fff'; q.lineWidth = 4; q.strokeRect(7, 7, W - 14, Hh - 14); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `700 ${Hh * 0.26}px "Segoe UI", sans-serif`; q.fillText('شارع الأوراس', W / 2, Hh * 0.32); q.font = `700 ${Hh * 0.22}px "Figtree Variable", sans-serif`; q.fillText('Rue des Aurès', W / 2, Hh * 0.62); q.font = `500 ${Hh * 0.13}px "Figtree Variable", sans-serif`; q.fillText('ex-Bastille', W / 2, Hh * 0.83); });
  const objets = det.build().group, avant = ancien.build().group; s.extra.add(objets, avant);
  const proches = vrac.finir(avant, avant).map(({ objet, x: lx }): NonNullable<Landmark['proches']>[number] => { const [wx, wz] = s.toWorld(lx, 0); return { objet, x: wx, z: wz, portee: 27 }; });
  avant.add(fleurs); let vrai: THREE.Group | undefined;
  /** En mode réaliste, de vraies marchandises remplacent les étals dessinés. */
  const marchandises = (pack: Pack | null) => {
    if (pack && !vrai) { const m = marcheVrai(pack, etalages, devantures); vrai = m.groupe; s.extra.add(vrai); for (const { objet, x: lx, fond, suivre } of m.troncons) { const [wx, wz] = s.toWorld(lx, 0); proches.push({ objet, x: wx, z: wz, portee: fond ? (pack.level === 'haute' ? 1e9 : 48) : pack.level === 'haute' ? 26 : 16, suivre }); } }
    avant.visible = !pack; if (vrai) vrai.visible = !!pack;
  };
  proches.push({ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 });
  return { ...s.finish({ zones: [[-46, -15, 46, 15]], focus: [0, 3, 0], plan }), marchandises, decor: { soir: { commerces, ouvertes: true, sol: 0.07, feuilles: [[-44, -5, 44, 5]], faces: [0, Math.PI].map((cap) => ({ cap, x: 0, z: cap ? RUE : -RUE, y: 10.5, l: 92, h: 22, saillie: 2 })) } }, proches };
};
