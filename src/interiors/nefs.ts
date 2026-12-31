import * as THREE from 'three';
import { archBand, arcade, at, Builder, horseshoe, type Materials, type P2, plate, rect, ribs, shift } from '../landmarks/kit';
import { colonne } from '../landmarks/palais';
import type { Interior } from './types';

const Y = -600, X = 9.3, D = 14.6, H = 5.5, PI = Math.PI, BAS = 1.95;

/** Salle de prière de Sidi Boumediene : cinq nefs d'arcs outrepassés, stuc ciselé au-dessus de piliers blancs, mihrab bleu et coupole ajourée. */
export function nefs(mats: Materials): Interior {
  const b = new Builder(mats), files = [-5.7, -2.1, 2.1, 5.7], bords = [-X, ...files, X];
  const boite = (m: THREE.Matrix4 | undefined, mat: Parameters<Builder['add']>[0], w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  b.box('creme', X * 2, 0.4, D, 0, -0.2, D / 2);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x0 = bords[i], w = bords[i + 1] - x0; b.add('tapis', new THREE.PlaneGeometry(w - 0.02, D / 2 - 0.02).rotateX(-PI / 2).translate(x0 + w / 2, 0.012, (j + 0.5) * D / 2), undefined, false, true); }
  const niche = (m: THREE.Matrix4) => m.elements[14] > D - 0.1;
  // Murs : lambris de chaux, bandeau, puis stuc.
  for (const [m, L] of [[at(0, 0, 0), X], [at(0, 0, D, PI), X], [at(X, 0, D / 2, -PI / 2), D / 2], [at(-X, 0, D / 2, PI / 2), D / 2]] as [THREE.Matrix4, number][]) {
    if (niche(m)) b.add('chaux', plate([[-L - 0.5, 0], ...horseshoe(1.7, 0, 2.2, 1.12), [L + 0.5, 0], [L + 0.5, 8.6], [-L - 0.5, 8.6]], [], -0.5, 0), m, true); else boite(m, 'chaux', L * 2 + 1, 8.6, 0.5, 0, 4.3, -0.25, true); if (niche(m)) for (const k of [-1, 1]) b.add('gypse', new THREE.PlaneGeometry(L - 1.78, H - BAS).translate(k * (L + 1.78) / 2, (H + BAS) / 2, 0.015), m, false); else b.add('gypse', new THREE.PlaneGeometry(L * 2, H - BAS).translate(0, (H + BAS) / 2, 0.015), m, false); for (const k of [-1, 1]) boite(m, 'chaux', niche(m) ? L - 1.1 : L, 0.08, 0.1, k * (niche(m) ? (L + 1.1) / 2 : L / 2), BAS, 0.02); boite(m, 'chaux', L * 2, 0.1, 0.16, 0, H - 0.05, 0.04);
  }
  // Files d'arcs parallèles aux nefs, et leurs piliers blancs.
  const arc = (m: THREE.Matrix4, mx: number, w: number, y: number, e: number) => {
    const a = (l: number) => shift(horseshoe(l, y, y, 1.13).slice(1, -1), mx); b.add('chaux', archBand(a(w), a(w - 0.05), -e, e), m, false);
    for (const k of [-1, 1]) { const [u, v] = k > 0 ? [e - 0.01, e + 0.035] : [-e - 0.035, -e + 0.01]; b.add('chaux', archBand(a(w + 0.12), a(w), u, v), m, false); b.add('stuc', archBand(a(w + 0.42), a(w + 0.12), u, v - 0.015 * k), m, false); boite(m, 'chaux', 0.14, 0.1, e * 2 + 0.1, mx + k * (w / 2 - 0.02), y - 0.05, 0); }
  };
  const nb = 4, pas = D / nb, pile = 0.85, ep = 0.3, y0 = 2.45;
  for (const x of files) {
    const m = at(x, 0, 0, -PI / 2); arcade(b, m, 'gypse', 0, D, nb, { y0: 0, spring: y0, top: H, z: 0, t: ep * 2, pile, swell: 1.13 });
    for (let i = 0; i < nb; i++) arc(m, (i + 0.5) * pas, pas - pile, y0, ep);
    for (let i = 0; i <= nb; i++) { const c = Math.min(D - pile / 4, Math.max(pile / 4, i * pas)), l = i % nb ? pile : pile / 2; boite(m, 'chaux', l + 0.05, BAS, ep * 2 + 0.05, c, BAS / 2, 0); boite(m, 'chaux', l + 0.12, 0.08, ep * 2 + 0.12, c, BAS, 0); }
  }
  // Arc en travers, devant la travée du mihrab.
  const zt = D - pas;
  for (let i = 0; i < 5; i++) { const x0 = bords[i] + (i ? ep : 0), x1 = bords[i + 1] - (i < 4 ? ep : 0), w = x1 - x0, m = at(0, 0, zt); b.add('gypse', plate([[x0, y0], ...shift(horseshoe(w - 0.35, y0, y0, 1.13).slice(1, -1), (x0 + x1) / 2), [x1, y0], [x1, H], [x0, H]], [], -0.2, 0.2), m, false); arc(m, (x0 + x1) / 2, w - 0.35, y0, 0.2); }
  // Plafonds de stuc en auge, à réseau d'étoiles.
  for (let i = 0; i < 5; i++) {
    const x0 = bords[i], w = bords[i + 1] - x0, cx = x0 + w / 2;
    for (const [z0, z1] of i === 2 ? [[0, zt]] : [[0, D]]) {
      const L = z1 - z0, zm = (z0 + z1) / 2;
      for (const k of [-1, 1]) b.add('stuc', new THREE.PlaneGeometry(Math.hypot(w * 0.31, 0.95), L).rotateX(PI / 2).rotateZ(-k * Math.atan2(0.95, w * 0.31)).translate(cx + k * w * 0.345, H + 0.4, zm), undefined, false);
      b.add('stuc', new THREE.PlaneGeometry(w * 0.42, L).rotateX(PI / 2).translate(cx, H + 0.86, zm), undefined, false);
      const l: P2[][] = []; for (let z = z0 + 0.7; z < z1 - 0.3; z += 1.38) for (const q of [0, PI / 4]) l.push(Array.from({ length: 5 }, (_, v): P2 => [Math.cos(q + (v * PI) / 2) * 0.66, z - zm + Math.sin(q + (v * PI) / 2) * 0.66]));
      b.add('chaux', ribs(l, 0.05, 0, 0.05), new THREE.Matrix4().makeRotationX(PI / 2).setPosition(cx, H + 0.85, zm), false);
      for (const z of [z0, z1]) b.add('gypse', plate([[-w / 2, H - 0.05], [w / 2, H - 0.05], [w * 0.21, H + 0.9], [-w * 0.21, H + 0.9]], [], -0.03, 0.03), at(cx, 0, z), false);
    }
  }
  // Coupole à stalactites, devant le mihrab.
  const zc = (zt + D) / 2, hc = 7.9;
  for (const [w, d, x, z] of [[4.2, 0.1, 0, zt + 0.05], [4.2, 0.1, 0, D - 0.05], [0.1, pas, -2.1, zc], [0.1, pas, 2.1, zc]]) b.box('gypse', w, hc - H, d, x, (hc + H) / 2, z, false);
  for (let j = 0; j < 7; j++) { const r = 2 - j * 0.24, n = 24 - j * 2; for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * PI * 2, sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), u = Math.min(1, j / 4), q = r * (sq * (1 - u) + u); b.add(j % 2 ? 'creme' : 'chaux', new THREE.CylinderGeometry(0.29 - j * 0.015, 0.05, 0.44, 6).translate(Math.cos(a) * q, H + 0.55 + j * 0.3, zc + Math.sin(a) * q * (pas / 4.2)), undefined, false); } }
  b.add('claustra', new THREE.CircleGeometry(1.15, 32).rotateX(PI / 2).translate(0, H + 2.38, zc), undefined, false); b.box('chaux', 4.4, 0.1, pas, 0, H + 2.5, zc, false);
  b.add('chaux', ribs([0, 1, 2].map((k) => Array.from({ length: 5 }, (_, v): P2 => [Math.cos((k * PI) / 6 + (v * PI) / 2) * 1.1, Math.sin((k * PI) / 6 + (v * PI) / 2) * 1.1])), 0.07, 0, 0.06), new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, H + 2.37, zc), false);

  // --- Mihrab : claveaux bleus et blancs dans un panneau de rinceaux --------------------------
  const m = at(0, 0, D, PI), jour = horseshoe(1.7, 0, 2.2, 1.12), cy = 2.2 + 0.43, R0 = 0.98, R1 = 1.42;
  const au = (x: number, y: number, h: number): P2[] => [[-x, y], ...jour.map(([u, v]): P2 => [u, Math.max(v, y)]).slice(1, -1), [x, y], [x, h], [-x, h]]; b.add('arabesque', plate(au(1.78, BAS + 0.05, 5.1), [], 0.02, 0.06), m, false); b.add('semis', plate(au(1.42, 2.2, 4.25), [], 0.06, 0.08), m, false);
  for (let i = 0; i < 25; i++) { const a = -0.36 + (i / 25) * (PI + 0.72), c = a + (PI + 0.72) / 25; b.add(i % 2 ? 'cobalt' : 'chaux', plate([[Math.cos(a) * R0, cy + Math.sin(a) * R0], [Math.cos(a) * R1, cy + Math.sin(a) * R1], [Math.cos(c) * R1, cy + Math.sin(c) * R1], [Math.cos(c) * R0, cy + Math.sin(c) * R0]], [], 0.07, i % 2 ? 0.13 : 0.11), m, false); }
  // Niche à pans, voûtée et cannelée, creusée derrière l'arc.
  const fond = (g: THREE.BufferGeometry) => { g.scale(-1, 1, 1); g.computeVertexNormals(); return g; };
  b.add('creme', fond(new THREE.CylinderGeometry(0.98, 0.98, 2.5, 8, 1, true, PI / 2, PI)).translate(0, 1.25, -0.48), m, false); b.add('chaux', fond(new THREE.SphereGeometry(0.98, 8, 8, PI, PI, 0, PI / 2)).scale(1, 1.15, 1).translate(0, 2.5, -0.48), m, false);
  b.solide(new THREE.BoxGeometry(2, 3, 0.3).translate(0, 1.5, -0.2), m); boite(m, 'creme', 2, 0.1, 1.6, 0, -0.04, -0.8); // on ne marche pas dans la niche
  boite(m, 'chaux', 2.4, 4, 0.1, 0, 2, -1.7, true); b.add('tapis', new THREE.PlaneGeometry(1.7, 1.3).rotateX(-PI / 2).translate(0, 0.016, -0.6), m, false);
  for (const k of [-1, 1]) colonne(b, m, k * 0.98, 0, 2.22, 0.2, 0.075, 0.24, 0.24);
  for (const x of [-1.05, 0, 1.05]) { const a = shift(horseshoe(0.42, 4.4, 4.72, 1.1), x); b.add('jour', plate(a, [], 0.07, 0.08), m, false); b.add('chaux', archBand(shift(horseshoe(0.56, 4.4, 4.72, 1.1), x), a, 0.07, 0.13), m, false); }
  b.add('creme', ribs([[[-1.8, BAS], [-1.8, 5.12], [1.8, 5.12], [1.8, BAS]]], 0.08, 0.02, 0.1), m, false);

  // Chaire de bois à degrés, à droite du mihrab.
  const ch = at(-1.72, 0, D - 0.2, PI); b.solide(new THREE.BoxGeometry(0.86, 3, 2.3).translate(0, 1.5, 1.15), ch); // on n'y monte pas
  for (let i = 0; i < 6; i++) boite(ch, 'bois', 0.72, 0.26 * (6 - i), 0.36, 0, 0.13 * (6 - i), 0.2 + i * 0.36, true);
  for (const k of [-1, 1]) { b.add('brun', plate([[0, 0], [2.2, 0], [2.2, 0.9], [0, 2.45]], [], -0.03, 0.03).rotateY(-PI / 2).translate(k * 0.39, 0, 0), ch, false); boite(ch, 'brun', 0.07, 2.3, 0.07, k * 0.37, 1.15, 2.2); boite(ch, 'brun', 0.07, 1.5, 0.07, k * 0.37, 2.3, 0.1); }
  boite(ch, 'brun', 0.86, 0.2, 0.12, 0, 2.35, 2.2);

  // --- Lanternes et couronne de lampes ------------------------------------------------------
  const lanterne = (x: number, z: number, y: number, r: number) => {
    const c = (mat: 'fer' | 'laiton' | 'lampe', a: number, d: number, h: number, dy: number, n = 6) => b.add(mat, new THREE.CylinderGeometry(a, d, h, n).translate(x, y + dy, z), undefined, false);
    c('fer', 0.01, 0.01, H + 0.85 - y, (H + 0.85 - y) / 2, 4); c('laiton', 0.03, r, r * 0.9, r * 1.35); c('lampe', r * 0.82, r * 0.7, r * 1.7, 0); c('laiton', r * 0.72, r * 0.2, r * 0.5, -r * 1.1);
    for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; b.add('laiton', new THREE.CylinderGeometry(0.014, 0.014, r * 1.8, 4).translate(x + Math.sin(a) * r * 0.8, y, z + Math.cos(a) * r * 0.8), undefined, false); }
  };
  for (const [x, z, y, r] of [[0, 5.5, 3.2, 0.24], [0, 1.9, 3.5, 0.15], [-3.9, 3.6, 3.4, 0.15], [3.9, 3.6, 3.4, 0.15], [-3.9, 9.1, 3.4, 0.17], [3.9, 9.1, 3.4, 0.17], [-7.5, 5.5, 3.5, 0.14], [7.5, 5.5, 3.5, 0.14], [0, 9.4, 3.4, 0.17]]) lanterne(x, z, y, r);

  // --- Portes de la cour : le jour entre par trois arcs ------------------------------------------
  const N = at(0, 0, 0);
  for (const x of [-3.9, 0, 3.9]) {
    const a = (w: number) => shift(horseshoe(w, 0, 2.35, 1.13), x); b.add('jour', plate(a(2.2), [], 0.02, 0.04), N, false); b.add('chaux', archBand(a(2.5), a(2.2), 0, 0.14), N, false);
    if (x) b.add('toileRouge', plate(rect(x - 1.05, 0, x - 0.2, 2.6), [], 0.06, 0.09), N, false); else for (const k of [-1, 1]) b.add('bois', new THREE.BoxGeometry(1.05, 2.9, 0.07).translate(0.52, 1.45, 0).rotateY(-1.2).scale(k, 1, 1).translate(k * 1.12, 0, 0.12), N, false);
  }

  const { group, vertices } = b.build();
  group.position.y = Y; for (let i = 1; i < vertices.length; i += 3) vertices[i] += Y;
  group.traverse((o) => { o.castShadow = false; });
  const lampe = (c: string, f: number, x: number, y: number, z: number, d: number) => { const l = new THREE.PointLight(c, f, d, 1.6); l.position.set(x, y, z); group.add(l); };
  lampe('#fff6e8', 9, 0, 4.6, zc, 10); lampe('#fff0da', 9, 0, 3.1, 5.5, 15); lampe('#e6eeff', 5, 0, 2.6, 1.6, 13); for (const k of [-1, 1]) lampe('#fff0da', 9, k * 5.7, 4.2, 7.4, 13);
  return {
    titre: 'Salle de prière', note: 'On y entre déchaussé, en silence', group, vertices,
    seuils: [{ arrivee: new THREE.Vector3(0, Y + 0.05, 2.4), cap: 0, sortie: new THREE.Vector3(0, Y, 0.7), texte: 'Sortir dans la cour' }],
    air: { brume: '#3a3432', pres: 12, loin: 60, ciel: '#f6f2ea', sol: '#7d4a44', force: 0.5, reflets: 0.16 },
  };
}
