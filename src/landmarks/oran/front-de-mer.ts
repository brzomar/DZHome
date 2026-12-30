import * as THREE from 'three';
import { rng } from '../../core/math';
import { at, Builder, hip, plate, rocher, type MatKey } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import type { Fenetre } from '../soir';
import { boule, peinture, v3 } from './outils';

/** Mouettes qui tournent au-dessus du port : ailes battues dans le calcul des sommets, un seul dessin pour toutes. */
function mouettes(y: number) {
  const n = 11, g = new THREE.BufferGeometry(), P: number[] = [], C: number[] = [], tri = (c: number, ...p: number[][]) => { for (const q of p) { P.push(...q); C.push(c, c, c * 1.02); } };
  for (const k of [-1, 1]) { tri(0.82, [0, 0, 0.13], [k * 0.34, 0.07, 0.12], [k * 0.34, 0.07, -0.08]); tri(0.82, [0, 0, 0.13], [k * 0.34, 0.07, -0.08], [0, 0, -0.1]); tri(0.62, [k * 0.34, 0.07, 0.12], [k * 0.7, 0.03, -0.06], [k * 0.34, 0.07, -0.08]); tri(0.12, [k * 0.6, 0.041, -0.015], [k * 0.78, 0.0, -0.12], [k * 0.58, 0.04, -0.072]); tri(0.9, [0, 0.02, 0.3], [k * 0.055, 0, 0.08], [0, -0.05, 0.05]); tri(0.86, [k * 0.055, 0, 0.08], [0, 0, -0.3], [0, -0.05, 0.05]); tri(0.95, [0, 0.02, 0.3], [k * 0.055, 0, 0.08], [0, 0.04, 0.05]); tri(0.92, [k * 0.055, 0, 0.08], [k * 0.05, 0, -0.32], [0, 0.03, 0]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const temps = { value: 0 }, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), o = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), r = rng(515), vols = Array.from({ length: n }, () => ({ x: -45 + r() * 90, z: -34 - r() * 26, R: 9 + r() * 16, h: r() * 11, v: (0.16 + r() * 0.1) * (r() < 0.5 ? -1 : 1), a: r() * 6.28 }));
  m.onBeforeCompile = (s) => { s.uniforms.uTemps = temps; s.vertexShader = 'uniform float uTemps;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float iR = float(gl_InstanceID), batR = smoothstep(-.3, .5, sin(uTemps * .5 + iR * 2.1)); transformed.y += position.x * position.x * (.25 + sin(uTemps * 8.5 + iR * 1.7) * .75 * batR);'); };
  o.frustumCulled = false; o.castShadow = false;
  return { objet: o, anime: (t: number) => { temps.value = t; vols.forEach((v, i) => { const a = v.a + t * v.v, s = Math.sign(v.v); o.setMatrixAt(i, M.compose(new THREE.Vector3(v.x + Math.cos(a) * v.R, y + v.h + Math.sin(a * 2 + i) * 1.6, v.z + Math.sin(a) * v.R * 0.7), q.setFromEuler(e.set(0, s > 0 ? -a : Math.PI - a, -s * 0.38, 'YXZ')), new THREE.Vector3(1.15, 1.15, 1.15))); }); o.instanceMatrix.needsUpdate = true; } };
}

export const frontDeMer: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, det = new Builder(mats), r = rng(88), M = hm.city.relief.mer! - s.ground, L = 150;
  type M4 = THREE.Matrix4;
  const box = (o: Builder, m: M4 | undefined, mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => o.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);

  const fenetres: Fenetre[] = [], lampes: [number, number, number][] = [], ombres: [number, number, number, number][] = [], feux: [number, number, number, number][] = [];

  // --- La promenade : dalles bleutées rayées de jaune, sur un viaduc de béton -----------
  box(b, undefined, 'paveBleu', L * 2, 0.9, 16.9, 0, -0.35, -6.95, true);
  for (let i = -33; i <= 33; i++) box(b, undefined, 'paveJaune', 1.05, 0.04, 12, i * 4.5, 0.09, -8.6);
  box(b, undefined, 'granit', L * 2, 0.95, 0.35, 0, -0.35, 1.65, true); s.pave('paveGris', [-L, 1.7, L, 5.3], 0.07); s.pave('paveGris', [-64, 14.7, 72, 19], 0.07); s.pave('paveGris', [-15, 19, -10, 23.6], 0.07); s.pave('paveGris', [4, 19, 9, 23.6], 0.07);
  box(b, undefined, 'beton', L * 2, 0.7, 0.5, 0, -0.35, -15.55); box(b, undefined, 'beton', L * 2, 1.3, 0.7, 0, -1.4, -11.6); box(b, undefined, 'betonSombre', L * 2, 24, 0.4, 0, -12.5, -11);
  for (let i = -33; i <= 33; i++) { const x = i * 4.5; b.add('beton', plate([[0, -0.75], [4.4, -0.75], [4.4, -1.1], [0.4, -2.9], [0, -2.9]], [], -0.22, 0.22), at(x, 0, -11.3, Math.PI / 2), false); if (i % 2 === 0) box(b, undefined, 'beton', 1, 26, 1, x, -14, -11.8); }

  // Garde-corps : blocs clairs et longues grilles noires, en alternance.
  b.solide(new THREE.BoxGeometry(L * 2, 1.7, 0.4).translate(0, 0.9, -15.15));
  for (let i = -17; i <= 16; i++) {
    const x = i * 9, proche = Math.abs(x) < 78; if (x + 9 > L + 4) continue;
    box(b, undefined, 'murDeco', 3, 1, 0.42, x + 1.5, 0.58, -15.15); box(b, undefined, 'blanc', 3.16, 0.12, 0.56, x + 1.5, 1.13, -15.15);
    box(b, undefined, 'granit', 6, 0.2, 0.4, x + 6, 0.18, -15.15); box(b, undefined, 'toileNoire', 6, 0.1, 0.24, x + 6, 1.12, -15.12); box(b, undefined, 'toileNoire', 6, 0.06, 0.1, x + 6, 0.36, -15.15);
    for (let j = 0, n = proche ? 30 : 10; j < n; j++) box(proche ? det : b, undefined, 'toileNoire', 0.055, 0.78, 0.055, x + 3 + ((j + 0.5) * 6) / n, 0.72, -15.15);
    if (proche) for (const u of [3.06, 6, 8.94]) box(det, undefined, 'toileNoire', 0.13, 0.98, 0.13, x + u, 0.66, -15.15);
  }

  // Palmiers au tronc blanchi, bancs de fonte et grands lampadaires noir et or.
  const arbres: [number, number, 'palmier', number][] = [];
  for (let i = -24; i <= 24; i++) {
    const x = i * 6 + 1.5, e = i % 5 === 2 ? 1.5 : 1.05 + r() * 0.15; if (i === 8) continue; // l'arrivée reste dégagée
    arbres.push([x, 0, 'palmier', e]);
    b.add('murDeco', cyl(0.325 * e, 0.385 * e, 1.7, x, 0.08, 0, 16), undefined, false); box(b, undefined, 'granit', 1.7, 0.05, 1.7, x, 0.1, 0); box(b, undefined, 'brun', 1.4, 0.06, 1.4, x, 0.11, 0);
    ombres.push([x, 0, 3 * e, 3 * e]); if (Math.abs(x) > 72) continue;
    if (i % 2 === 0 && Math.abs(x - 46) > 7) {
      const m = at(x + 3, 0.1, -1.2, Math.PI), n: MatKey = 'toileNoire'; // tournés vers la mer
      for (let q = 0; q < 5; q++) box(det, m, 'bois', 1.8, 0.035, 0.085, 0, 0.45 - (q === 4 ? 0.012 : 0), -0.18 + q * 0.105); for (let q = 0; q < 4; q++) box(det, m, 'bois', 1.8, 0.085, 0.03, 0, 0.56 + q * 0.115, -0.26 - q * 0.035);
      // Piètements de fonte cintrés, accoudoirs en volute.
      const cintre = (k: number, e: number, ...p: [number, number][]) => det.add(n, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([z, y]) => v3(k, y, z))), 9, e, 5), m, false);
      for (const k of [-0.78, 0.78]) { cintre(k, 0.024, [0.32, 0], [0.24, 0.12], [0.22, 0.3], [0.27, 0.43], [0.1, 0.43], [-0.22, 0.43]); cintre(k, 0.024, [-0.34, 0], [-0.22, 0.14], [-0.2, 0.32], [-0.26, 0.5], [-0.33, 0.75], [-0.4, 0.98]); cintre(k, 0.02, [-0.32, 0.7], [-0.1, 0.71], [0.16, 0.69], [0.25, 0.63], [0.21, 0.56], [0.15, 0.6]); cintre(k, 0.018, [0.23, 0.42], [0.2, 0.55], [0.18, 0.67]); cintre(k, 0.018, [0.22, 0.2], [0, 0.26], [-0.21, 0.2]); } b.solide(new THREE.BoxGeometry(1.9, 0.9, 0.7).translate(0, 0.45, 0), m); ombres.push([x + 3, -1.2, 3.1, 1.9]);
    }
  }
  const lampadaire = (x: number, z: number, cap: number) => {
    ombres.push([x, z, 2, 2]); const m = at(x, 0.1, z, cap), n: MatKey = 'toileNoire', p = (mat: MatKey, g: THREE.BufferGeometry, solide = false) => (solide ? b : det).add(mat, g, m, solide);
    b.add(n, cyl(0.07, 0.11, 6.4, 0, 1.2, 0, 10), m, false); p(n, cyl(0.27, 0.36, 0.35, 0, 0, 0, 8), true); p(n, cyl(0.18, 0.25, 0.95, 0, 0.35, 0, 8), true); p(n, cyl(0.24, 0.2, 0.16, 0, 1.3, 0, 8));
    for (const [y, q] of [[0.38, 0.3], [1.22, 0.23], [1.5, 0.2], [2.7, 0.13], [6.1, 0.11]]) p('laiton', new THREE.TorusGeometry(q, 0.03, 6, 14).rotateX(Math.PI / 2).translate(0, y, 0)); for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; p('laiton', boule(0.035, 0.2, 0.035, Math.cos(a) * 0.215, 0.8, Math.sin(a) * 0.215, 0, 6)); }
    p('laiton', boule(0.12, 0.16, 0.12, 0, 2.4, 0)); p('laiton', new THREE.ConeGeometry(0.07, 0.35, 8).translate(0, 7.8, 0));
    for (const [k, y, l] of [[1, 7.2, 1.9], [-1, 6.3, 1.4]]) { b.add(n, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, y - 0.9, 0), v3(0, y - 0.35, k * l * 0.35), v3(0, y, k * l * 0.75), v3(0, y - 0.08, k * l)]), 10, 0.045, 6), m, false); p(n, new THREE.TorusGeometry(0.22, 0.025, 5, 14).rotateY(Math.PI / 2).translate(0, y - 0.55, k * 0.42)); b.add(n, boule(0.24, 0.11, 0.46, 0, y - 0.1, k * (l + 0.25)), m, false); b.add('lampe', boule(0.16, 0.05, 0.32, 0, y - 0.2, k * (l + 0.25)), m, false); const t = v3(0, y - 0.28, k * (l + 0.25)).applyMatrix4(m); lampes.push([t.x, t.y, t.z]); }
  };
  for (let i = -3; i <= 2; i++) lampadaire(i * 24 + 10.5, -1.2, 0);

  // Petit mobilier de rue : corbeilles, potelets de trottoir, bouches d'égout et plaques de fonte.
  for (const x of [-52, -28, -4, 20, 45, 66]) { b.add('fonte', cyl(0.25, 0.21, 0.8, x, 0.12, 1.1, 12), undefined, true); det.add('toileNoire', new THREE.TorusGeometry(0.25, 0.025, 6, 16).rotateX(Math.PI / 2).translate(x, 0.93, 1.1), undefined, false); det.add('toileNoire', cyl(0.23, 0.23, 0.01, x, 0.9, 1.1, 12), undefined, false); ombres.push([x, 1.1, 1.1, 1.1]); }
  for (let x = -62; x <= 70; x += 2.4) if (Math.abs(x) > 2.6 && Math.abs(x - 45) > 2.6) { det.add('toileNoire', cyl(0.045, 0.06, 0.8, x, 0.08, 15, 8), undefined, false); det.add('fer', boule(0.055, 0.055, 0.055, x, 0.92, 15, 0, 6), undefined, false); det.add('blanc', new THREE.CylinderGeometry(0.056, 0.057, 0.09, 8, 1, true).translate(x, 0.72, 15), undefined, false); b.solide(new THREE.BoxGeometry(0.12, 0.9, 0.12).translate(x, 0.5, 15)); ombres.push([x, 15, 0.5, 0.5]); }
  for (const x of [-46, -14, 18, 50]) { box(det, undefined, 'fer', 0.9, 0.02, 0.4, x, 0.135, 5.75); for (let q = 0; q < 7; q++) box(det, undefined, 'toileNoire', 0.05, 0.022, 0.32, x - 0.36 + q * 0.12, 0.137, 5.75); det.add('fer', cyl(0.36, 0.36, 0.02, x + 11, 0.125, 8.3, 20), undefined, false); det.add('toileNoire', new THREE.TorusGeometry(0.33, 0.012, 4, 20).rotateX(Math.PI / 2).translate(x + 11, 0.145, 8.3), undefined, false); }
  // Pieds des façades et du parapet.
  ombres.push([-25, 18.7, 31, 2.2], [15, 18.7, 23, 2.2], [38, 18.7, 27, 2.2], [60, 18.7, 20, 2.2], [-50.4, 18.7, 23, 2.2]); for (let i = -7; i < 7; i++) ombres.push([i * 9 + 1.5, -14.85, 3.8, 1]);

  // Bordures de granit, abaissées aux passages piétons, et caniveaux sombres.
  for (const [z, k] of [[5.42, 1], [14.6, -1]]) for (const [x0, x1, bas] of [[-62, -2.4, 0], [-2.4, 2.4, 1], [2.4, 42.6, 0], [42.6, 47.4, 1], [47.4, 72, 0]]) { box(det, undefined, 'granit', x1 - x0, bas ? 0.1 : 0.2, 0.26, (x0 + x1) / 2, bas ? 0.07 : 0.1, z); if (!bas) box(det, undefined, 'betonSombre', x1 - x0, 0.012, 0.34, (x0 + x1) / 2, 0.118, z + k * 0.31); }

  // Passages piétons.
  for (const x of [0, 45]) for (let i = 0; i < 7; i++) s.pave('blanc', [x - 1.8, 6 + i * 1.2, x + 1.8, 6.6 + i * 1.2], 0.13);

  // --- Façades des années trente : bandeaux, balcons arrondis, couronnement en gradins ----
  /** Façade en z = 0 tournée vers +z ; rond : côté de l'angle arrondi (-1, 1 ou 0). */
  const deco = (m: M4, w: number, d: number, n: number, mur: MatKey, rond: number, e = 3.2) => {
    const Y0 = 4.6, H = Y0 + n * e, R = 4, clair: MatKey = 'blanc', x0 = -w / 2 + (rond < 0 ? R : 0), x1 = w / 2 - (rond > 0 ? R : 0), lg = x1 - x0, xc = (x0 + x1) / 2;
    box(b, m, mur, lg, H + 1, d, xc, H / 2 - 0.5, -d / 2, true); if (rond) box(b, m, mur, R, H + 1, d - R, rond * (w / 2 - R / 2), H / 2 - 0.5, -(d + R) / 2, true);
    // Commerces : vitrines hautes entre pilastres, sous un auvent de béton.
    const nb = Math.round(lg / 4.2), pas = lg / nb; for (let i = 0; i < nb; i++) { const x = x0 + (i + 0.5) * pas, l = pas - 0.9;
      if ((i * 5 + n) % 7 === 3) { box(b, m, 'rideau', l, 3.5, 0.08, x, 1.8, 0.05); for (let q = 0; q < 14; q++) box(det, m, 'rideau', l, 0.05, 0.05, x, 0.2 + q * 0.24, 0.1); box(b, m, 'voletGris', l + 0.1, 0.34, 0.3, x, 3.55, 0.14); continue; } // fermé : rideau de fer baissé
      box(b, m, 'carreau', l, 3, 0.08, x, 1.6, 0.03); fenetres.push({ m, x, y: 1.6, z: 0.08, l, h: 3, vitrine: true }); box(b, m, 'brun', l + 0.1, 0.55, 0.16, x, 3.42, 0.08); box(b, m, 'brun', 0.07, 3, 0.12, x + l * 0.18, 1.6, 0.08); box(b, m, 'brun', l, 0.07, 0.12, x, 2.55, 0.08); box(b, m, 'granit', l + 0.1, 0.3, 0.16, x, 0.2, 0.08); box(det, m, 'laiton', 0.04, 0.5, 0.06, x + l * 0.24, 1.35, 0.17);
      // Store de toile à lambrequin, tendu au-dessus de la vitrine.
      const t = (['toileBleue', 'toileBlanche', 'toileRouge', 'toileBlanche', 'toileVerte'] as MatKey[])[(i + n) % 5]; b.add(t, new THREE.PlaneGeometry(l + 0.3, 1.25, 6, 1).rotateX(-1.05).translate(x, 3.4, 0.66), m, false); for (let q = 0, z = Math.round((l + 0.3) / 0.36); q < z; q++) b.add(t, new THREE.CircleGeometry(0.18, 6, Math.PI, Math.PI).scale(1, 1.25, 1).translate(x + ((q + 0.5) / z - 0.5) * (l + 0.3), 3.08, 1.21), m, false); for (const k of [-1, 1]) det.add('fer', new THREE.CylinderGeometry(0.015, 0.015, 1.2, 4).rotateX(1.35).translate(x + k * (l / 2 + 0.1), 2.98, 0.62), m, false);
    }
    for (let i = 0; i <= nb; i++) box(b, m, 'murDecoGris', 0.6, 4.2, 0.24, x0 + i * pas, 2, 0.06); box(b, m, clair, lg, 0.22, 1.1, xc, 4.25, 0.5);
    // Travées : une sur trois porte un balcon arrondi, les autres de larges fenêtres.
    // Descentes d'eau, et ce que les habitants ajoutent : climatiseurs, pots de fleurs, paraboles.
    for (const k of [0, nb]) b.add('voletGris', cyl(0.06, 0.06, H - 4.2, x0 + k * pas + (k ? -0.42 : 0.42), 4.4, 0.13, 6), m, false);
    for (let j = 0; j < n; j++) {
      const y = Y0 + j * e; box(b, m, clair, lg, 0.14, 0.18, xc, y + 0.62, 0.06);
      for (let i = 0; i < nb; i++) {
        const x = x0 + (i + 0.5) * pas, arrondi = i % 3 === 1; box(b, m, clair, pas * 0.62 + 0.24, 1.84, 0.1, x, y + 1.6, 0.03); box(b, m, 'carreau', pas * 0.62, 1.6, 0.1, x, y + 1.6, 0.06); fenetres.push({ m, x, y: y + 1.6, z: 0.12, l: pas * 0.62, h: 1.6, vitrine: false }); box(b, m, clair, 0.08, 1.6, 0.1, x, y + 1.6, 0.09);
        const h = (i * 13 + j * 7 + n * 3) % 11, proche = j < 5;
        if (h < 4 && i < nb - 1) { const cx = x + pas / 2, cy = y + 1.15; box(b, m, 'enduitGris', 0.86, 0.6, 0.34, cx, cy, 0.3); b.add('toileNoire', new THREE.CircleGeometry(0.22, 12).translate(cx - 0.13, cy, 0.475), m, false); if (proche) { for (const q of [0.08, 0.15, 0.22]) det.add('voletGris', new THREE.TorusGeometry(q, 0.008, 4, 12).translate(cx - 0.13, cy, 0.485), m, false); for (const q of [-0.3, 0.3]) box(det, m, 'fer', 0.04, 0.04, 0.4, cx + q, cy - 0.33, 0.25); det.add('voletGris', cyl(0.02, 0.02, 1.1, cx + 0.36, cy - 1.4, 0.13, 5), m, false); } }
        if (arrondi && j && h > 4 && proche) for (let q = 0; q < 3; q++) { const px = x + (q - 1) * 0.62, pz = 1.22 - Math.abs(q - 1) * 0.2; det.add('ocreRouge', cyl(0.13, 0.1, 0.22, px, y + 0.98, pz, 8), m, false); det.add(q === 1 ? 'verdure' : 'buis', rocher(0.24, 0.26, 0.22, i * 31 + j * 7 + q, 1), m.clone().multiply(at(px, y + 1.32, pz)), false); }
        if ((i * 7 + j * 5) % 4 === 0) box(b, m, 'voletGris', pas * 0.62, 0.7, 0.1, x, y + 2.05, 0.1);
        if (arrondi && j) { const c = (r1: number, h: number, yy: number, mat: MatKey, ouvert = false) => b.add(mat, new THREE.CylinderGeometry(r1, r1, h, 14, 1, ouvert, -Math.PI / 2, Math.PI).scale(1, 1, 0.62).translate(x, yy, 0), m, false); c(pas * 0.56, 0.2, y + 0.02, clair); c(pas * 0.55, 0.62, y + 0.4, mur); c(pas * 0.57, 0.08, y + 1.02, 'toileNoire'); }
        else if (j === n - 1 || (j % 3 === 2 && i % 3 === 0)) { box(b, m, clair, pas * 0.9, 0.16, 0.95, x, y + 0.02, 0.47); for (const h of [0.45, 0.95]) box(b, m, 'toileNoire', pas * 0.9, 0.05, 0.05, x, y + h, 0.92); for (let q = 0; q <= 6; q++) box(b, m, 'toileNoire', 0.035, 0.95, 0.035, x + (q / 6 - 0.5) * pas * 0.9, y + 0.5, 0.92); }
      }
    }
    // Pignons : petites fenêtres de service, l'une au-dessus de l'autre, et leur descente d'eau.
    for (const k of [-1, 1]) { if (n > 12 && k < 0) continue; const coin = k === rond, g = m.clone().multiply(at(k * (w / 2), 0, coin ? -(d + R) / 2 : -d / 2, (k * Math.PI) / 2)); for (let j = 0; j < n; j++) for (const q of coin ? [0] : [-d * 0.24, d * 0.2]) { const y = Y0 + j * e + 1.7; box(b, g, clair, 0.96, 1.16, 0.06, q, y, 0.02); box(b, g, 'granit', 1.1, 0.07, 0.16, q, y - 0.6, 0.06); fenetres.push({ m: g, x: q, y, z: 0.055, l: 0.76, h: 0.96, vitrine: false }); } b.add('voletGris', cyl(0.05, 0.05, H, coin ? 1.2 : d * 0.38, 0.1, 0.08, 6), g, false); }
    // Couronnement : corniche, pilastres montants et attique en retrait.
    box(b, m, clair, lg + 0.4, 0.3, 0.8, xc, H + 0.4, 0.2); for (let i = 0; i <= nb; i++) box(b, m, mur, 0.55, i % 3 === 0 ? 2.4 : 1.5, 0.55, x0 + i * pas, H + (i % 3 === 0 ? 1.4 : 0.95), -0.1); box(b, m, mur, lg, 0.9, 0.3, xc, H + 0.9, -0.15); box(b, m, mur, lg * 0.55, 3, d * 0.6, xc, H + 1.8, -d * 0.45); box(b, m, clair, lg * 0.55 + 0.5, 0.22, d * 0.6 + 0.5, xc, H + 3.35, -d * 0.45);
    for (let i = 0; i < nb; i++) if (i % 2 === 0) { const f = m.clone().multiply(at(x0 + (i + 0.5) * pas, H + 2, -0.5, 0.5)); b.add('enduitGris', new THREE.SphereGeometry(0.55, 12, 4, 0, 6.29, 0, 0.75).rotateX(-1.0).translate(0, 0, -0.35), f, false); b.add('fer', cyl(0.03, 0.03, 1, 0, -0.9, -0.2, 5), f, false); }
    if (rond) { // angle arrondi à balcons filants
      const cx = rond * (w / 2 - R), q = M4rond(m, cx, -R), a0 = rond > 0 ? 0 : -Math.PI / 2, part = (r1: number, h: number, y: number, mat: MatKey, solide = false) => b.add(mat, new THREE.CylinderGeometry(r1, r1, h, 12, 1, false, a0, Math.PI / 2).translate(0, y, 0), q, solide);
      const pans = (y: number, h: number, vitrine: boolean) => { for (let i = 0; i < 4; i++) { const a = a0 + ((i + 0.5) / 4) * (Math.PI / 2), d = R + 0.1; fenetres.push({ m: q.clone().multiply(at(Math.sin(a) * d, 0, Math.cos(a) * d, a)), x: 0, y, z: 0, l: 1.62, h, vitrine }); if (vitrine) b.add('brun', new THREE.BoxGeometry(0.1, h + 0.1, 0.12), q.clone().multiply(at(Math.sin(a - Math.PI / 16) * (d + 0.08), y, Math.cos(a - Math.PI / 16) * (d + 0.08), a - Math.PI / 16)), false); } };
      part(R, H + 1.4, (H + 1.4) / 2 - 0.5, mur, true); part(R + 0.05, 2.9, 1.7, 'carreau'); pans(1.65, 2.8, true); part(R + 0.9, 0.22, 4.25, clair); part(R + 0.4, 0.35, H + 0.9, clair); part(R * 0.7, 3.2, H + 2.4, mur); part(R * 0.76, 0.2, H + 4, clair);
      for (let j = 0; j < n; j++) { const y = Y0 + j * e; part(R + 0.06, 1.7, y + 1.6, 'carreau'); pans(y + 1.6, 1.66, false); for (let i = 0; i <= 4; i++) { const a = a0 + (i / 4) * (Math.PI / 2); b.add(clair, new THREE.BoxGeometry(0.16, 1.7, 0.3), q.clone().multiply(at(Math.sin(a) * (R + 0.08), y + 1.6, Math.cos(a) * (R + 0.08), a)), false); } part(R + 1, 0.2, y + 0.02, clair); part(R + 0.98, 0.5, y + 0.36, j % 2 ? mur : 'murDecoGris'); part(R + 1.02, 0.07, y + 0.9, 'toileNoire'); }
    }
  };
  const M4rond = (m: M4, x: number, z: number) => m.clone().multiply(at(x, 0, z));
  const rang = (x: number, w: number, n: number, mur: MatKey, rond: number, d = 8, e?: number) => deco(at(x, 0.05, 18.8, Math.PI), w, d, n, mur, rond, e);
  rang(-25, 29, 7, 'murDeco', -1); rang(15, 21, 7, 'murDeco', 1); rang(38, 24.6, 6, 'murDecoGris', 0, 7.6); rang(60, 18.6, 8, 'murDeco', 0);
  // Une tour blanche plus haute ferme la perspective à l'ouest ; une fresque marine sur son pignon.
  rang(-50.4, 21, 14, 'murDeco', 0, 9, 3);
  peinture(s, at(-39.85, 39.5, 23.3, Math.PI / 2), 6.4, 13, (c, W, H) => {
    c.fillStyle = '#2f79b5'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(W * 0.62, H * 0.3, W * 0.2, 0, 7); c.fill();
    for (let i = 0; i < 7; i++) { c.fillStyle = ['#1f5f96', '#3f93c4', '#79bcd8'][i % 3]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += W / 24) c.lineTo(x, H * (0.52 + i * 0.07) + Math.sin(x / (W * 0.09) + i * 1.7) * H * 0.012); c.lineTo(W, H); c.fill(); }
    c.fillStyle = '#c8563c'; c.beginPath(); c.moveTo(W * 0.2, H * 0.6); c.lineTo(W * 0.7, H * 0.6); c.lineTo(W * 0.62, H * 0.645); c.lineTo(W * 0.28, H * 0.645); c.fill(); c.fillStyle = '#f7f1e2'; c.beginPath(); c.moveTo(W * 0.44, H * 0.59); c.lineTo(W * 0.44, H * 0.4); c.lineTo(W * 0.68, H * 0.58); c.fill(); c.beginPath(); c.moveTo(W * 0.41, H * 0.59); c.lineTo(W * 0.41, H * 0.44); c.lineTo(W * 0.24, H * 0.58); c.fill();
    c.strokeStyle = '#f7f1e2'; c.lineWidth = W * 0.03; c.strokeRect(0, 0, W, H);
  }, { px: 64 });
  /** Toile tendue entre huit baleines : elle se creuse entre elles et retombe en lambrequin. */
  const toileParasol = () => { const N = 24, K = 3, pos: number[] = [], uv: number[] = [], id: number[] = []; for (let j = 0; j <= K + 1; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, f = Math.min(1, j / K), creux = 1 - Math.abs(Math.sin(a * 4)) * 0.075 * f, ray = 1.52 * f * creux; pos.push(Math.sin(a) * ray, 0.57 * (1 - f) ** 1.15 - Math.abs(Math.sin(a * 4)) * 0.05 * f - (j > K ? 0.17 : 0), Math.cos(a) * ray); uv.push(i / N, f); if (j <= K && i < N) { const q = j * (N + 1) + i; id.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  const toiles: MatKey[] = ['toileBleue', 'toileBlanche', 'toileRouge', 'toileJaune'];
  for (const [i, x] of [-34, -28, -21, 10, 17, 31, 38].entries()) {
    const z = 16.4, t = toiles[i % 4], p = (mat: MatKey, g: THREE.BufferGeometry, m?: M4) => det.add(mat, g, m, false); ombres.push([x, z, 3.4, 2.4]);
    b.add(t, toileParasol().translate(x, 2.4, z), undefined, false); for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; p('bois', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(x, 2.9, z), v3(x + Math.sin(a) * 0.8, 2.6, z + Math.cos(a) * 0.8), v3(x + Math.sin(a) * 1.46, 2.36, z + Math.cos(a) * 1.46)), 4, 0.009, 4)); } b.add('voletGris', cyl(0.026, 0.026, 2.95, x, 0.1, z, 10), undefined, false); p('fonte', cyl(0.26, 0.3, 0.12, x, 0.08, z, 12));
    b.add('marbre', cyl(0.42, 0.42, 0.035, x, 0.8, z, 18), undefined, false); p('laiton', new THREE.TorusGeometry(0.42, 0.012, 5, 20).rotateX(Math.PI / 2).translate(x, 0.817, z)); b.solide(new THREE.BoxGeometry(2.3, 0.9, 0.8).translate(x, 0.45, z));
    for (const [q, w] of [[-0.18, 0.12], [0.2, -0.1]]) { p('blanc', cyl(0.07, 0.07, 0.012, x + q, 0.838, z + w, 10)); p('blanc', cyl(0.038, 0.026, 0.055, x + q, 0.848, z + w, 10)); }
    // Chaises bistrot : assise ronde, pieds de fer cintré et dossier en arceau.
    for (const k of [-1, 1]) { const m = at(x + k * 0.86, 0.08, z, k * 1.45 + (i % 3) * 0.12); p('bois', cyl(0.2, 0.2, 0.03, 0, 0.45, 0, 14), m); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p('toileNoire', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(a * 0.13, 0.45, c * 0.13), v3(a * 0.15, 0.2, c * 0.15), v3(a * 0.2, 0, c * 0.2)), 4, 0.013, 5), m); for (const q of [0.19, 0.11]) p('toileNoire', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(-q, 0.45, 0.14), v3(-q, 0.75, 0.2), v3(-q * 0.6, 0.9, 0.23), v3(q * 0.6, 0.9, 0.23), v3(q, 0.75, 0.2), v3(q, 0.45, 0.14)]), 15, 0.013, 5), m); }
  }

  // --- Le port, trente-cinq mètres plus bas ---------------------------------
  const q = M + 2.2;
  b.box('beton', 250, 9, 48, 0, q - 4.5, -72, false); for (const x of [-70, 20]) b.box('beton', 20, 9, 60, x, q - 4.5, -122, false);
  // Jetée courbe et son phare.
  let px = -235, pz = -120;
  /** Barque amarrée : coque pointue et petite cabine. */
  const barque = (x: number, z: number, cap: number, i: number) => { const f = at(x, M, z, cap), l = 4.5 + (i % 3) * 1.4, w = l * 0.3; b.add(i % 5 ? 'blanc' : 'azur', new THREE.ExtrudeGeometry(new THREE.Shape([[-l / 2, -w / 2], [l * 0.2, -w / 2], [l / 2, 0], [l * 0.2, w / 2], [-l / 2, w / 2]].map(([a, c]) => new THREE.Vector2(a, c))), { depth: 1.5, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.5, 0), f, false); b.add(i % 3 ? 'carreau' : 'toileBleue', new THREE.BoxGeometry(l * 0.3, 0.9, w * 0.6).translate(-l * 0.1, 1.4, 0), f, false); };
  for (const [i, x] of [-205, -190, -175].entries()) { b.box('beton', 1.6, 1.2, 34, x, M + 0.3, -88 + i * 2, false); for (let j = 0; j < 9; j++) for (const k of [-1, 1]) if ((i * 5 + j * 3 + k) % 7) barque(x + k * 4, -102 + i * 2 + j * 3.4, k > 0 ? 0 : Math.PI, i + j * 2 + k + 1); }
  for (let i = 0; i < 15; i++) { const nx = px + 25, nz = -120 - Math.sin(((i + 1) / 15) * 1.9) * 95, l = Math.hypot(nx - px, nz - pz); b.add('beton', new THREE.BoxGeometry(l + 1.5, 7, 7).translate(l / 2, 0, 0), at(px, M - 1, pz, -Math.atan2(nz - pz, nx - px)), false); if (i < 12) for (let j = 0; j < 7; j++) if ((i + j * 3) % 8) barque(px + j * 3.5 + 1, pz + ((nz - pz) * (j * 3.5 + 1)) / 25 + 8, Math.PI / 2 + 0.2, i + j); if (i % 2 === 0) feux.push([px, M + 6.4, pz, 0]); px = nx; pz = nz; } feux.push([px, M + 16, pz, 1], [px, M + 16.2, pz, 1]);
  b.add('chaux', new THREE.CylinderGeometry(1.4, 2, 11, 14).translate(px, M + 8, pz), undefined, false); b.add('rouge', new THREE.CylinderGeometry(1.5, 1.5, 2, 14).translate(px, M + 14.4, pz), undefined, false); b.add('lampe', new THREE.SphereGeometry(0.9, 12, 8).translate(px, M + 16, pz), undefined, false);
  const couleurs: MatKey[] = ['toileRouge', 'toileBleue', 'toileVerte', 'toileJaune', 'agrume', 'toileBlanche'];
  for (let i = 0; i < 70; i++) { const c = i % 14, r = Math.floor(i / 14); if ((i * 7) % 11 < 2 && r > 2) continue; b.box(couleurs[(i * 5 + r) % 6], 6, 2.5, 2.4, 30 + (c % 7) * 6.4, q + 1.25 + Math.floor(r / 2) * 2.55, -80 + (r % 2) * 3 + Math.floor(c / 7) * 10, false); }
  for (const [x, w] of [[-90, 34], [-48, 38]]) { b.box('creme', w, 6, 13, x, q + 3, -66, false); hip(b, undefined, x - w / 2, x + w / 2, -72.5, -59.5, q + 6, 2.4, 'tuile', 0.4); }
  /** Barre droite entre deux points, et poutre en treillis. */
  const barre = (a: THREE.Vector3, c: THREE.Vector3, e: number, mat: MatKey = 'toileJaune') => { const l = a.distanceTo(c), f = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), c.clone().sub(a).normalize()), v3(1, 1, 1)); b.add(mat, new THREE.BoxGeometry(e, l, e), f, false); };
  const poutre = (a: THREE.Vector3, c: THREE.Vector3, e: number, n: number) => { const h = e / 2, k = [[-h, -h], [h, -h], [h, h], [-h, h]], pt = (t: number, [x, y]: number[]) => a.clone().lerp(c, t).add(v3(x, y, 0)); for (const p of k) barre(pt(0, p), pt(1, p), 0.2); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) barre(pt(i / n, k[(j + i) % 4]), pt((i + 1) / n, k[(j + i + 1) % 4]), 0.11); };
  // Lumières des quais.
  for (let i = 0; i < 13; i++) { const x = -118 + i * 19; for (const z of [-94, -52]) { b.box('fer', 0.25, 11, 0.25, x, q + 5.5, z, false); feux.push([x, q + 11.2, z, 0]); } } for (const x of [-70, 20]) for (const z of [-108, -122, -136, -149]) feux.push([x + 9, q + 5, z, 0]);
  // Grues de quai.
  for (const x of [-20, 30, 78]) {
    for (const [a, c] of [[-4, -91], [4, -91], [-4, -83], [4, -83]]) b.box('toileJaune', 0.7, 17, 0.7, x + a, q + 8.5, c, false);
    for (const c of [-91, -83]) b.box('toileJaune', 9, 1, 0.8, x, q + 17, c, false); poutre(v3(x, q + 18.8, -78), v3(x, q + 18.8, -122), 1.7, 9); for (const a of [-4, 4]) for (const [u, w] of [[0, 1], [1, 0]]) barre(v3(x + a, q + 0.5, -91 + u * 8), v3(x + a, q + 16.5, -91 + w * 8), 0.32); feux.push([x, q + 28.3, -90, 1], [x, q + 19, -121, 0], [x - 4, q + 16, -91, 0], [x + 4, q + 16, -83, 0]); b.box('toileBlanche', 4, 3, 4, x, q + 20, -86, false); b.box('toileJaune', 0.7, 10, 0.7, x, q + 23, -90, false);
    b.add('fer', new THREE.CylinderGeometry(0.12, 0.12, 34, 5).rotateX(1.29).translate(x, q + 23.4, -105), undefined, false);
  }
  // Cuves du port et longs hangars au toit de zinc, au pied du talus.
  for (let i = 0; i < 12; i++) { const x = 86 + (i % 4) * 10.5, z = -88 + Math.floor(i / 4) * 11, h = 6 + (i % 3); b.add('sable', cyl(4.3, 4.3, h, x, q, z, 20), undefined, false); b.add('dome', cyl(4.36, 4.36, 1.3, x, q + h * 0.3, z, 20), undefined, false); b.add('beton', cyl(0.6, 4.4, 0.7, x, q + h, z, 20), undefined, false); }
  for (const [x, w, z] of [[-10, 34, -58], [30, 38, -56], [-12, 30, -70]]) { box(b, undefined, 'murDecoGris', w, 5, 10, x, q + 2.5, z); hip(b, undefined, x - w / 2, x + w / 2, z - 5, z + 5, q + 5, 1.8, 'zinc', 0.4); }
  for (let i = 0; i < 70; i++) { const x = -L + r() * L * 2, z = -17 - r() * 11, t = 1 + r() * 1.5; b.add('broussaille', rocher(t * 1.3, t * 0.8, t, i + 1200, 1), at(x, s.sol(x, z) + t * 0.2, z, r() * 6), false); }
  const feu = (f: M4, x: number, y: number, z: number, t: number) => { const p = v3(x, y, z).applyMatrix4(f); feux.push([p.x, p.y, p.z, t]); };
  // Navires : un ferry blanc à quai, des cargos au large.
  const navire = (x: number, z: number, cap: number, l: number, coque: MatKey, ferry: boolean) => {
    const f = at(x, M, z, cap), w = l * 0.16, h = l * 0.09, plan = new THREE.Shape([[-l / 2, -w / 2], [l * 0.32, -w / 2], [l / 2, 0], [l * 0.32, w / 2], [-l / 2, w / 2]].map(([a, c]) => new THREE.Vector2(a, c)));
    b.add(coque, new THREE.ExtrudeGeometry(plan, { depth: h + 2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -2, 0), f, false);
    if (ferry) { for (let i = 0; i < 3; i++) { b.add('blanc', new THREE.BoxGeometry(l * (0.72 - i * 0.1), 2.6, w * 0.86).translate(-l * 0.05, h + 1.3 + i * 2.7, 0), f, false); b.add('carreau', new THREE.BoxGeometry(l * (0.68 - i * 0.1), 0.9, w * 0.87).translate(-l * 0.05, h + 1.5 + i * 2.7, 0), f, false); } b.add('toileVerte', new THREE.CylinderGeometry(1.8, 2.2, 5, 12).translate(-l * 0.18, h + 10, 0), f, false); for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) feu(f, l * (-0.36 + j * 0.075), h + 2.4 + i * 2.7, w * 0.47, 0); for (const c of [-1, 1]) { b.add('azur', new THREE.BoxGeometry(l * 0.8, 0.7, 0.1).translate(-l * 0.09, h - 1.4, c * w * 0.5), f, false); for (let j = 0; j < 5; j++) b.add('ocreRouge', new THREE.CapsuleGeometry(0.7, 3.4, 3, 8).rotateZ(Math.PI / 2).translate(-l * 0.25 + j * 7.4, h + 6.9, c * w * 0.42), f, false); } }
    else { b.add('blanc', new THREE.BoxGeometry(l * 0.1, 9, w * 0.8).translate(-l * 0.4, h + 4.5, 0), f, false); for (let i = 0; i < 3; i++) b.add('carreau', new THREE.BoxGeometry(l * 0.101, 0.8, w * 0.7).translate(-l * 0.4, h + 3 + i * 2.6, 0), f, false); b.add('fer', new THREE.CylinderGeometry(0.2, 0.3, 7, 6).translate(-l * 0.4, h + 12, 0), f, false); b.add('rouge', new THREE.CylinderGeometry(1.1, 1.3, 4, 10).translate(-l * 0.44, h + 10.5, 0), f, false); for (let i = 0; i < 11; i++) for (let c = 0; c < 4; c++) for (let k = 0, H = 1 + ((i * 7 + c * 3 + l) % 4); k < H; k++) b.add(couleurs[(i * 5 + c * 2 + k * 3) % 6], new THREE.BoxGeometry(l * 0.056, 2.4, w * 0.19).translate(-l * 0.31 + i * l * 0.06, h + 1.2 + k * 2.45, (c - 1.5) * w * 0.2), f, false); feu(f, -l * 0.4, h + 15.5, 0, 0); feu(f, l * 0.46, h + 2, 0, 0); feu(f, -l * 0.34, h + 7, w * 0.42, 1); feu(f, -l * 0.34, h + 7, -w * 0.42, 2); for (let i = 0; i < 4; i++) feu(f, -l * 0.35, h + 2 + i * 2, w * 0.3, 0); }
  };
  navire(-25, -112, Math.PI / 2, 78, 'blanc', true); navire(66, -108, 0.02, 70, 'toileBleue', false); navire(-160, -420, 0.5, 90, 'rouge', false); navire(230, -560, 2.7, 110, 'fer', false); navire(40, -760, 0.1, 100, 'toileVerte', false);

  const vol = mouettes(M + 44); s.extra.add(vol.objet);
  const objets = det.build().group; objets.traverse((o) => { o.castShadow = false; }); s.extra.add(objets);
  return { anime: vol.anime, ...s.finish({
    zones: [[-L, -17, L, 2], [-62, 14, 70, 29]], libres: [[-215, -40, 260, 5]], arbres, focus: [0, 8, 0],
    plan: [[[-60, -15], [60, -15], [60, 2], [-60, 2]], [[-125, -96], [125, -96], [125, -48], [-125, -48]]],
  }), proches: [{ objet: objets, x: place.position[0], z: place.position[1], portee: 1e9 }], decor: { soir: { face: [5, 25, 138, 50, 18.85], fenetres, lampes, feux, ombres, sol: 0.1, rang: [10.5, 24, -1.2], vitrines: 18.8, feuilles: [[-60, -14.6, 60, 1.4], [-60, 1.8, 60, 5.2], [-60, 14.8, 60, 18.4], [-60, -14.6, 60, 1.4]] } } };
};
