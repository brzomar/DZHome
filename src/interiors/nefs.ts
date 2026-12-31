import * as THREE from 'three';
import { archBand, arcade, at, Builder, horseshoe, type Materials, type P2, plate, rect, ribs, shift } from '../landmarks/kit';
import { colonne } from '../landmarks/palais';
import type { Interior } from './types';

const Y = -600, X = 9.3, D = 14.6, H = 5.5, PI = Math.PI, BAS = 1.95;

/** Salle de prière de Sidi Boumediene : d'après une visite filmée : moquette verte, piliers blancs, stuc ciselé, plafonds creusés d'étoiles et grand lustre. */
export function nefs(mats: Materials): Interior {
  const b = new Builder(mats), files = [-5.7, -2.1, 2.1, 5.7], bords = [-X, ...files, X];
  const boite = (m: THREE.Matrix4 | undefined, mat: Parameters<Builder['add']>[0], w: number, h: number, d: number, x: number, y: number, z: number, solide = false) => b.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  b.box('creme', X * 2, 0.4, D, 0, -0.2, D / 2);
  b.add('moquette', new THREE.PlaneGeometry(X * 2, D).rotateX(-PI / 2).translate(0, 0.012, D / 2), undefined, false);
  const niche = (m: THREE.Matrix4) => m.elements[14] > D - 0.1;
  // Murs : lambris de chaux, bandeau, puis stuc.
  for (const [m, L] of [[at(0, 0, 0), X], [at(0, 0, D, PI), X], [at(X, 0, D / 2, -PI / 2), D / 2], [at(-X, 0, D / 2, PI / 2), D / 2]] as [THREE.Matrix4, number][]) {
    if (niche(m)) b.add('chaux', plate([[-L - 0.5, 0], ...horseshoe(1.7, 0, 2.2, 1.12), [L + 0.5, 0], [L + 0.5, 8.6], [-L - 0.5, 8.6]], [], -0.5, 0), m, true); else boite(m, 'chaux', L * 2 + 1, 8.6, 0.5, 0, 4.3, -0.25, true); if (niche(m)) for (const k of [-1, 1]) b.add('murBeige', new THREE.PlaneGeometry(L - 1.78, H - BAS).translate(k * (L + 1.78) / 2, (H + BAS) / 2, 0.015), m, false); else b.add('murBeige', new THREE.PlaneGeometry(L * 2, H - BAS).translate(0, (H + BAS) / 2, 0.015), m, false);
    if (L < X) { // étagère de bois rouge sur consoles, le long des bas-côtés
      boite(m, 'boisRouge', L * 2 - 0.6, 0.05, 0.26, 0, 1.72, 0.13); boite(m, 'boisRouge', L * 2 - 0.6, 0.16, 0.03, 0, 1.66, 0.25); for (let x = -L + 0.8; x < L; x += 1.25) b.add('boisRouge', plate([[0, 0], [0.2, 0], [0.16, -0.1], [0, -0.26]], [], -0.03, 0.03).rotateY(-PI / 2).translate(x, 1.69, 0), m, false);
    }
    for (const k of [-1, 1]) boite(m, 'chaux', niche(m) ? L - 1.1 : L, 0.08, 0.1, k * (niche(m) ? (L + 1.1) / 2 : L / 2), BAS, 0.02); boite(m, 'chaux', L * 2, 0.1, 0.16, 0, H - 0.05, 0.04);
  }
  // Files d'arcs parallèles aux nefs, et leurs piliers blancs.
  const arc = (m: THREE.Matrix4, mx: number, w: number, y: number, e: number) => {
    const a = (l: number) => shift(horseshoe(l, y, y, 1.13).slice(1, -1), mx); b.add('blanc', archBand(a(w), a(w - 0.05), -e, e), m, false);
    for (const k of [-1, 1]) { const [u, v] = k > 0 ? [e - 0.01, e + 0.035] : [-e - 0.035, -e + 0.01]; b.add('blanc', archBand(a(w + 0.1), a(w), u, v), m, false); b.add('creme', archBand(a(w + 0.5), a(w + 0.42), u, v + 0.012 * k), m, false); b.add('stuc', archBand(a(w + 0.42), a(w + 0.12), u, v - 0.015 * k), m, false); boite(m, 'blanc', 0.2, 0.09, e * 2 + 0.16, mx + k * (w / 2 - 0.02), y - 0.05, 0); boite(m, 'blanc', 0.12, 0.12, e * 2 + 0.09, mx + k * (w / 2 + 0.01), y - 0.15, 0); }
  };
  const nb = 4, pas = D / nb, pile = 0.85, ep = 0.3, y0 = 2.45;
  for (const x of files) {
    const m = at(x, 0, 0, -PI / 2); arcade(b, m, 'gypse', 0, D, nb, { y0: 0, spring: y0, top: H, z: 0, t: ep * 2, pile, swell: 1.13 });
    for (let i = 0; i < nb; i++) arc(m, (i + 0.5) * pas, pas - pile, y0, ep);
    for (let i = 0; i <= nb; i++) { const c = Math.min(D - pile / 4, Math.max(pile / 4, i * pas)), l = i % nb ? pile : pile / 2; boite(m, 'blanc', l + 0.05, y0 - 0.1, ep * 2 + 0.05, c, (y0 - 0.1) / 2, 0);
      if (i % nb) for (const k of [-1, 1]) { const z = k * (ep + 0.02), h = H - 0.35; boite(m, 'gypse', 0.36, h - y0, 0.05, c, (h + y0) / 2, z); for (const [w, t, u, v] of [[0.05, h - y0, -0.2, (h + y0) / 2], [0.05, h - y0, 0.2, (h + y0) / 2], [0.45, 0.05, 0, h]]) boite(m, 'creme', w, t, 0.09, c + u, v, z); } }
    for (const k of [-1, 1]) boite(m, 'creme', D, 0.06, 0.05, D / 2, H - 0.22, k * (ep + 0.02));
  }
  // Arc en travers, devant la travée du mihrab.
  const zt = D - pas;
  for (let i = 0; i < 5; i++) { const x0 = bords[i] + (i ? ep : 0), x1 = bords[i + 1] - (i < 4 ? ep : 0), w = x1 - x0, m = at(0, 0, zt); b.add('gypse', plate([[x0, y0], ...shift(horseshoe(w - 0.35, y0, y0, 1.13).slice(1, -1), (x0 + x1) / 2), [x1, y0], [x1, H], [x0, H]], [], -0.2, 0.2), m, false); arc(m, (x0 + x1) / 2, w - 0.35, y0, 0.2); }
  // Plafonds en berceau, aux bouts rabattus, creusés d'alvéoles en étoile.
  const FL = 1.5, voute = (x0: number, z0: number, w: number, L: number) => {
    const coupe = (l: number, bout: number, n: number) => { const p: P2[] = []; let s = 0; for (let i = 0; i <= n; i++) { const a = i / n, x = a * l, d = Math.min(1, Math.min(x, l - x) / bout), y = FL * Math.sin((d * PI) / 2) ** 0.85; if (i) s += Math.hypot(x - p[i - 1][0], y - p[i - 1][1]); p.push([x, y]); (p[i] as number[])[2] = s; } return p as unknown as [number, number, number][]; };
    const u = coupe(w, w * 0.46, 14), v = coupe(L, 1.9, Math.round(L * 2.2)), pos: number[] = [], uv: number[] = [], idx: number[] = [], M = u.length;
    v.forEach(([z, a, s], j) => u.forEach(([x, c, r], i) => { pos.push(x0 + x, H + Math.min(a, c), z0 + z); uv.push(r / 1.9, s / 1.9); if (i && j) { const o = j * M + i; idx.push(o - M - 1, o - M, o, o - M - 1, o, o - 1); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); b.add('alveole', g, undefined, false, true);
  };
  for (let i = 0; i < 5; i++) {
    const x0 = bords[i] + (i ? 0.3 : 0), x1 = bords[i + 1] - (i < 4 ? 0.3 : 0), L = i === 2 ? zt - 0.2 : D;
    voute(x0, 0, x1 - x0, L); for (const x of [x0, x1]) b.box('blanc', 0.16, 0.12, L, x, H, L / 2, false); for (const z of [0, L]) b.box('blanc', x1 - x0, 0.12, 0.16, (x0 + x1) / 2, H, z, false);
  }
  for (const x of files) b.box('chaux', 0.6, 0.1, D, x, H + 0.05, D / 2, false);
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
  boite(m, 'chaux', 2.4, 4, 0.1, 0, 2, -1.7, true); b.add('moquette', new THREE.PlaneGeometry(1.7, 1.3).rotateX(-PI / 2).translate(0, 0.016, -0.6), m, false);
  for (const k of [-1, 1]) colonne(b, m, k * 0.98, 0, 2.22, 0.2, 0.075, 0.24, 0.24);
  for (const x of [-1.05, 0, 1.05]) { const a = shift(horseshoe(0.42, 4.4, 4.72, 1.1), x); b.add('jour', plate(a, [], 0.07, 0.08), m, false); b.add('chaux', archBand(shift(horseshoe(0.56, 4.4, 4.72, 1.1), x), a, 0.07, 0.13), m, false); }
  b.add('creme', ribs([[[-1.8, BAS], [-1.8, 5.12], [1.8, 5.12], [1.8, BAS]]], 0.08, 0.02, 0.1), m, false);

  // Chaire de bois à degrés, à droite du mihrab.
  const ch = at(-1.72, 0, D - 0.2, PI); b.solide(new THREE.BoxGeometry(0.86, 3, 2.3).translate(0, 1.5, 1.15), ch); // on n'y monte pas
  for (let i = 0; i < 6; i++) boite(ch, 'bois', 0.72, 0.26 * (6 - i), 0.36, 0, 0.13 * (6 - i), 0.2 + i * 0.36, true);
  for (const k of [-1, 1]) { b.add('brun', plate([[0, 0], [2.2, 0], [2.2, 0.9], [0, 2.45]], [], -0.03, 0.03).rotateY(-PI / 2).translate(k * 0.39, 0, 0), ch, false); boite(ch, 'brun', 0.07, 2.3, 0.07, k * 0.37, 1.15, 2.2); boite(ch, 'brun', 0.07, 1.5, 0.07, k * 0.37, 2.3, 0.1); }
  boite(ch, 'brun', 0.86, 0.2, 0.12, 0, 2.35, 2.2);

  // Poutre rouge crénelée au devant du mihrab, plaques de pierre sur les piliers.
  for (const [x, w] of [[0, 3.4], [-3.9, 2.8], [3.9, 2.8], [-7.65, 3], [7.65, 3]]) { b.box('boisRouge', w, 0.14, 0.12, x, y0 + 0.02, zt, false); const n = Math.round(w / 0.24); for (let i = 0; i < n; i++) b.add('boisRouge', plate([[-0.1, 0], [-0.1, 0.05], [-0.06, 0.05], [-0.06, 0.1], [-0.025, 0.1], [-0.025, 0.15], [0.025, 0.15], [0.025, 0.1], [0.06, 0.1], [0.06, 0.05], [0.1, 0.05], [0.1, 0]], [], -0.02, 0.02).translate(x - w / 2 + ((i + 0.5) * w) / n, y0 + 0.09, zt), undefined, false); }
  for (const x of [-2.1, 2.1]) { b.box('onyx', 0.36, 1.15, 0.03, x, 1.15, zt - 0.46, false); b.box('creme', 0.44, 1.23, 0.02, x, 1.15, zt - 0.455, false); }

  // --- Grand lustre, lanternes de cuivre bruni et ventilateurs -----------------------------------
  const tige = (x: number, z: number, y: number, haut: number) => b.add('bronzeNoir', new THREE.CylinderGeometry(0.012, 0.012, haut - y, 5).translate(x, (haut + y) / 2, z), undefined, false);
  const lz = 8.4; tige(0, lz, 3.1, H + FL);
  for (const [y, r] of [[4.3, 0.13], [3.95, 0.16], [3.55, 0.2], [3.1, 0.15]]) b.add('bronzeNoir', new THREE.SphereGeometry(r, 12, 8).scale(1, 0.8, 1).translate(0, y, lz), undefined, false);
  for (const [y, r, n] of [[4.05, 0.5, 6], [3.6, 0.82, 10], [3.15, 1.08, 14]]) for (let i = 0; i < n; i++) {
    const g = new THREE.Matrix4().makeRotationY(((i + (n % 4) * 0.12) / n) * PI * 2).setPosition(0, y, lz), pose = (mat: 'bronzeNoir' | 'laiton' | 'lampe', o: THREE.BufferGeometry) => b.add(mat, o, g, false);
    pose('bronzeNoir', new THREE.TorusGeometry(r / 2, 0.013, 4, 8, PI).scale(1, 0.55, 1).translate(r / 2, 0, 0)); pose('bronzeNoir', new THREE.SphereGeometry(0.06, 8, 6).translate(r, -0.03, 0));
    pose('laiton', new THREE.CylinderGeometry(0.045, 0.12, 0.15, 10, 1, true).translate(r, -0.13, 0)); pose('laiton', new THREE.TorusGeometry(0.12, 0.014, 4, 12).rotateX(PI / 2).translate(r, -0.2, 0)); pose('lampe', new THREE.SphereGeometry(0.05, 6, 5).translate(r, -0.17, 0));
  }
  const lanterne = (x: number, z: number, y: number, r: number) => { // deux cubes croisés, à petites vitres rouges
    tige(x, z, y + r, H + 1.2); for (const q of [0, PI / 4]) b.add('bronzeNoir', new THREE.BoxGeometry(r * 1.5, r * 1.5, r * 1.5).rotateY(q).translate(x, y, z), undefined, false);
    for (let i = 0; i < 8; i++) b.add(i % 2 ? 'toileRouge' : 'laiton', new THREE.PlaneGeometry(r * 0.5, r * 0.5).rotateZ(PI / 4).translate(0, 0, r * 0.756).rotateY((i * PI) / 4).translate(x, y, z), undefined, false);
    b.add('laiton', new THREE.ConeGeometry(r * 0.9, r * 0.6, 8).translate(x, y + r, z), undefined, false); b.add('bronzeNoir', new THREE.ConeGeometry(r * 0.6, r * 0.6, 8).rotateX(PI).translate(x, y - r, z), undefined, false);
  };
  for (const [x, z, y, r] of [[0, 3.6, 3.7, 0.2], [-3.9, 5.5, 3.5, 0.17], [3.9, 5.5, 3.5, 0.17], [-3.9, 12.8, 3.4, 0.15], [3.9, 12.8, 3.4, 0.15], [-7.5, 5.5, 3.5, 0.15], [7.5, 5.5, 3.5, 0.15]]) lanterne(x, z, y, r);
  for (const x of files) for (const z of [1.5, 2.5]) { const zv = z * pas, y = 3.3; b.add('blanc', new THREE.CylinderGeometry(0.014, 0.014, 0.9, 5).translate(x, y + 0.45, zv), undefined, false); b.add('blanc', new THREE.CylinderGeometry(0.1, 0.08, 0.12, 12).translate(x, y, zv), undefined, false); for (let i = 0; i < 3; i++) b.add('blanc', new THREE.BoxGeometry(0.52, 0.012, 0.11).rotateX(0.2).translate(0.34, 0, 0).rotateY(i * 2.094 + x + z).translate(x, y - 0.02, zv), undefined, false); }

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
  lampe('#fff6e8', 9, 0, 4.6, zc, 10); lampe('#fff4e2', 8, 0, 4.7, 7, 15); lampe('#e6eeff', 5, 0, 2.6, 1.6, 13); for (const k of [-1, 1]) lampe('#fff6ea', 9, k * 5.7, 4.2, 7.4, 13);
  return {
    titre: 'Salle de prière', note: 'On y entre déchaussé, en silence', group, vertices,
    seuils: [{ arrivee: new THREE.Vector3(0, Y + 0.05, 2.4), cap: 0, sortie: new THREE.Vector3(0, Y, 0.7), texte: 'Sortir dans la cour' }],
    air: { brume: '#3a3432', pres: 12, loin: 60, ciel: '#ffffff', sol: '#7f8a80', force: 0.62, reflets: 0.16 },
  };
}
