import * as THREE from 'three';
import { archBand, arcade, at, Builder, column, horseshoe, plate, pointed, porteArc, rect, shift, type Materials, type P2 } from '../landmarks/kit';
import type { Interior } from './types';

const Y = -600, N = 13, W = 4, D = 27, H = 5.6;

/** Salle de prière de la Grande Mosquée : treize nefs, coupole ajourée et mihrab. */
export function sallePriere(mats: Materials): Interior {
  const b = new Builder(mats), X = (N * W) / 2;
  b.box('creme', X * 2, 0.4, D, 0, -0.2, D / 2);
  // Un tapis entier par travée : l'image couvre 4 m sur 6,75 m.
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) b.add('tapis', new THREE.PlaneGeometry(W - 0.03, D / 4 - 0.03).rotateX(-Math.PI / 2).translate(-X + (i + 0.5) * W, 0.012, (j + 0.5) * D / 4), undefined, false, true);
  for (const [w, d, x, z] of [[X * 2 + 1, 0.6, 0, -0.3], [X * 2 + 1, 0.6, 0, D + 0.3], [0.6, D, -X - 0.3, D / 2], [0.6, D, X + 0.3, D / 2]]) b.box('chaux', w, 9, d, x, 4.5, z);
  // Rangs d'arcs parallèles aux nefs ; plafonds de bois à deux pentes.
  for (let i = 1; i < N; i++) {
    const m = at(-X + i * W, 0, 0, -Math.PI / 2), axe = i === 6 || i === 7;
    arcade(b, m, 'chaux', 0, D, 6, { y0: 0, spring: 2.35, top: H, z: 0, t: 0.7, pile: 1.15, lobes: axe ? 11 : 0, swell: 1.12 });
    for (let k = 0; k <= 6; k++) for (const [y, h, e] of [[2.1, 0.05, 0.06], [2.24, 0.1, 0.1], [2.35, 0.08, 0.18]]) b.add('chaux', new THREE.BoxGeometry(1.15 + e, h, 0.7 + e).translate(Math.min(D - 0.4, Math.max(0.4, (k * D) / 6)), y, 0), m, false);
  }
  for (let i = 0; i < N; i++) {
    const x = -X + i * W;
    for (const [z0, z1] of i === 6 ? [[0, 6], [10, 21]] : [[0, D]]) {
      for (const k of [-1, 1]) b.add('bois', new THREE.BoxGeometry(2.36, 0.08, z1 - z0).rotateZ(k * -0.56).translate(x + 2 + k * 1, H + 0.62, (z0 + z1) / 2), undefined, false);
      for (let z = z0 + 0.7; z < z1; z += 1.35) b.box('bois', W, 0.16, 0.14, x + 2, H, z, false);
      for (const z of [z0, z1]) if (z > 0 && z < D) b.add('chaux', plate([[x, H - 0.05], [x + 2, H + 1.3], [x + 4, H - 0.05]], [], z - 0.1, z + 0.1), undefined, false);
    }
  }
  // Arcs festonnés en travers de la nef centrale, soulignés d'un galon sculpté.
  for (const z of [6, 10, 21]) for (const k of [-1, 1]) b.add('sculpte', archBand(pointed(3.28, 3, 2.62, 0, 0.6), pointed(3.1, 3, 2.62, 0, 0.6), 0, 0.05), at(0, 0.32, z + k * 0.21, k < 0 ? Math.PI : 0), false);
  for (const z of [6, 10, 21]) b.add('chaux', plate([[-1.65, 2.3], ...shift(pointed(3.1, 2.3, 2.5, 13, 0.6), 0), [1.65, 2.3], [1.65, H + 0.2], [-1.65, H + 0.2]] as P2[], [], z - 0.2, z + 0.2), undefined, false);

  // --- Coupoles : la seconde, devant le mihrab, laisse filtrer le jour --------
  const coupole = (zc: number, r: number, riche: boolean) => {
    const y = H + (riche ? 1.5 : 0.7);
    for (const [w, d, x, z] of [[4, 0.2, 0, zc - 2], [4, 0.2, 0, zc + 2], [0.2, 4, -2, zc], [0.2, 4, 2, zc]]) b.box('stuc', w, y - H + 0.6, d, x, (y + H) / 2, z, false);
    b.add('stuc', plate(rect(-2, -2, 2, 2), [Array.from({ length: 32 }, (_, i): P2 => [Math.cos(i * Math.PI / 16) * r * 0.985, Math.sin(i * Math.PI / 16) * r * 0.985])], 0, 0.15).rotateX(Math.PI / 2), at(0, y + 0.15, zc), false);
    const dome = new THREE.SphereGeometry(r + 0.06, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    b.add(riche ? 'claustra' : 'chaux', dome.scale(-1, 1, 1), at(0, y, zc), false);
    if (!riche) return;
    // Nervures entrelacées et claustras : arcs de grand cercle sautant de cinq en cinq.
    const n = 12, P = (a: number, h: number) => new THREE.Vector3(Math.cos(a) * r * Math.cos(h), Math.sin(h) * r, Math.sin(a) * r * Math.cos(h));
    const arc = (a0: number, a1: number, h0: number, h1: number, t: number) => {
      const A = P(a0, h0), B = P(a1, h1), pts = Array.from({ length: 13 }, (_, i) => A.clone().lerp(B, i / 12).normalize().multiplyScalar(r * 0.97));
      b.add('chaux', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, t, 5), at(0, y, zc), false);
    };
    for (let i = 0; i < n; i++) { const a = (i * Math.PI * 2) / n; arc(a, a + (5 * Math.PI * 2) / n, 0, 0, 0.075); }
    for (let j = 0; j < 9; j++) for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12 + (j % 2) * 0.13, h = 0.06 + j * 0.135; if (h > 1.1 && i % 2) continue; arc(a, a + 0.26, h, h + 0.135, 0.028); arc(a, a - 0.26, h, h + 0.135, 0.028); }
    b.add('stuc', new THREE.TorusGeometry(0.42, 0.09, 8, 24).rotateX(Math.PI / 2), at(0, y + r * 0.93, zc), false);
  };
  coupole(8, 1.85, false); coupole(23, 1.95, true);

  // --- Mihrab -----------------------------------------------------------------
  const m = at(0, 0, D, Math.PI), niche = horseshoe(1.9, 0, 2.15, 1.12), tour = horseshoe(3.4, 0, 2.2, 1.12), grand = horseshoe(3.7, 0, 2.22, 1.12);
  b.add('stuc', plate(rect(-1.98, 0, 1.98, 7), [grand], 0, 0.12), m, false);
  b.add('creme', archBand(grand, tour, 0, 0.2), m, false);
  b.add('fer', plate(niche, [], 0.01, 0.03), m, false);
  const cy = 2.2 + 0.42, R0 = 1.06, R1 = 1.88;
  for (let i = 0; i < 19; i++) { // claveaux rayonnants
    const a0 = -0.3 + (i / 19) * (Math.PI + 0.6), a1 = -0.3 + ((i + 0.94) / 19) * (Math.PI + 0.6);
    b.add(i % 2 ? 'sculpte' : 'stuc', plate([[Math.cos(a0) * R0, cy + Math.sin(a0) * R0], [Math.cos(a0) * R1, cy + Math.sin(a0) * R1], [Math.cos(a1) * R1, cy + Math.sin(a1) * R1], [Math.cos(a1) * R0, cy + Math.sin(a1) * R0]], [], 0.03, i % 2 ? 0.2 : 0.16), m, false);
  }
  b.add('creme', new THREE.CylinderGeometry(1.05, 1.05, 3.6, 16, 1, true, Math.PI / 2, Math.PI).scale(-1, 1, 1).translate(0, 1.8, 0.02), m, false);
  for (const k of [-1, 1]) { column(b, m, k * 1.12, 0, 2.2, 0.25, 0.1); b.add('laiton', new THREE.CylinderGeometry(0.17, 0.11, 0.3, 10).translate(k * 1.12, 1.98, 0.25), m, false); }
  for (const x of [-1.2, 0, 1.2]) { b.add('jour', plate(shift(pointed(0.62, 5.1, 5.6), x), [], 0.12, 0.14), m, false); b.add('stuc', plate(shift(rect(-0.45, 4.95, 0.45, 6.3), x), [shift(pointed(0.62, 5.1, 5.6), x)], 0.12, 0.24), m, false); }

  // --- Lustres et portes donnant sur la cour ----------------------------------------
  const lustre = (x: number, z: number, y: number, r: number) => {
    b.add('laiton', new THREE.CylinderGeometry(0.02, 0.02, H + 1.2 - y, 5).translate(x, (y + H + 1.2) / 2, z), undefined, false);
    for (const [k, h] of [[1, 0], [0.6, 0.42], [0.28, 0.75]]) {
      b.add('laiton', new THREE.TorusGeometry(r * k, 0.028, 6, 28).rotateX(Math.PI / 2).translate(x, y + h, z), undefined, false);
      const n = Math.round(14 * k); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.add('lampe', new THREE.SphereGeometry(0.05, 6, 4).translate(x + Math.sin(a) * r * k, y + h + 0.08, z + Math.cos(a) * r * k), undefined, false); }
    }
  };
  // Grande couronne de bronze : une roue ajourée et un cône de bougies, pendus à une longue tige à boules.
  const couronne = (x: number, z: number, y: number, r: number, haut: number) => {
    const p = (g: THREE.BufferGeometry, mat: 'fer' | 'marbre' | 'laiton' = 'fer') => b.add(mat, g.translate(x, y, z), undefined, false);
    p(new THREE.CylinderGeometry(r, r * 0.97, 0.13, 40, 1, true)); p(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.13, 40, 1, true).scale(-1, 1, 1));
    for (const h of [-0.065, 0.065]) p(new THREE.RingGeometry(r * 0.9, r, 40).rotateX(h < 0 ? Math.PI / 2 : -Math.PI / 2).translate(0, h, 0));
    p(new THREE.TorusGeometry(r, 0.03, 6, 40).rotateX(Math.PI / 2).translate(0, 0.07, 0), 'laiton');
    const n = Math.round(r * 26), H1 = r * 0.95;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; for (const s of [-1, 1]) p(new THREE.BoxGeometry(0.02, 0.2, 0.02).rotateZ(s * 0.5).translate(0, -0.02, r * 0.86).rotateY(a)); }
    for (let j = 0; j < 6; j++) {
      const q = r * (0.9 - j * 0.14), h = 0.1 + (j / 6) * H1, m = Math.max(5, Math.round(q * 24));
      p(new THREE.TorusGeometry(q, 0.022, 5, 32).rotateX(Math.PI / 2).translate(0, h, 0));
      for (let i = 0; i < m; i++) { const a = ((i + (j % 2) * 0.5) / m) * Math.PI * 2, bx = Math.sin(a) * q, bz = Math.cos(a) * q; p(new THREE.CylinderGeometry(0.022, 0.026, 0.13, 5).translate(bx, h + 0.08, bz), 'marbre'); b.add('lampe', new THREE.OctahedronGeometry(0.022).translate(x + bx, y + h + 0.165, z + bz), undefined, false); }
    }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, A = new THREE.Vector3(Math.sin(a) * r * 0.94, 0.05, Math.cos(a) * r * 0.94); p(new THREE.TubeGeometry(new THREE.LineCurve3(A, new THREE.Vector3(0, H1 + 0.2, 0)), 1, 0.02, 5)); }
    p(new THREE.CylinderGeometry(0.03, 0.03, haut - y - H1, 6).translate(0, (haut - y + H1) / 2, 0));
    for (let h = H1 + 0.2; h < haut - y - 0.1; h += 0.42) p(new THREE.SphereGeometry(0.075, 10, 8).translate(0, h, 0));
  };
  couronne(0, 14.5, 3.25, 1.3, H + 1.2); for (const k of [-1, 1]) { couronne(k * 8, 18.5, 3.2, 0.95, H + 1.2); for (const [x, z] of [[8, 7], [16, 13.5], [16, 21]]) lustre(k * x, z, 3.5, 0.55); }
  // Lanternes de laiton, et l'horloge comtoise adossée à un pilier.
  for (const k of [-1, 1]) for (const [x, z] of [[4, 20.2], [12, 20.2], [4, 6.7], [12, 11.2]]) {
    b.add('fer', new THREE.CylinderGeometry(0.01, 0.01, H + 1 - 3.2, 4).translate(k * x, (H + 4.2) / 2, z), undefined, false);
    for (const [r0, r1, h, y] of [[0.02, 0.14, 0.12, 3.2], [0.13, 0.1, 0.07, 2.8], [0.06, 0.02, 0.1, 2.71]]) b.add('fer', new THREE.CylinderGeometry(r0, r1, h, 8).translate(k * x, y, z), undefined, false);
    b.add('lampe', new THREE.CylinderGeometry(0.085, 0.085, 0.32, 8).translate(k * x, 3, z), undefined, false);
  }
  const hor = at(6.35, 0, 18, Math.PI / 2);
  for (const [w, h, d, y] of [[0.56, 0.75, 0.4, 0.375], [0.36, 1.1, 0.3, 1.3], [0.5, 0.55, 0.36, 2.1], [0.6, 0.08, 0.42, 2.4]]) b.add('bois', new THREE.BoxGeometry(w, h, d).translate(0, y, d / 2), hor);
  b.add('marbre', new THREE.CylinderGeometry(0.18, 0.18, 0.02, 24).rotateX(Math.PI / 2).translate(0, 2.1, 0.37), hor, false); b.add('laiton', new THREE.TorusGeometry(0.18, 0.02, 6, 24).translate(0, 2.1, 0.38), hor, false);
  for (const [l, a] of [[0.13, 0.5], [0.09, 2.2]]) b.add('fer', new THREE.BoxGeometry(0.014, l, 0.01).translate(0, l / 2, 0).rotateZ(a).translate(0, 2.1, 0.39), hor, false);
  b.add('laiton', new THREE.CylinderGeometry(0.09, 0.09, 0.02, 16).rotateX(Math.PI / 2).translate(0, 1.15, 0.31), hor, false);
  // Porte de la façade, à côté du mihrab (le repère du mur est retourné : x y change de signe).
  porteArc(b, m, 4, 0, 2.3, 2.3, 0.02, { cadre: 'chaux' });
  const n0 = at(0, 0, 0);
  for (let i = -2; i <= 2; i++) { const p = shift(horseshoe(2.2, 0, 2.3, 1.12), i * 4); b.add('jour', plate(p, [], 0.01, 0.04), n0, false); for (const k of [-1, 1]) b.add('bois', new THREE.BoxGeometry(1.05, 2.9, 0.07).translate(k * 0.52, 1.45, 0).rotateY(k * 1.15).translate(i * 4 + k * 1.1, 0, 0.1).translate(-k * 0, 0, 0.45), n0, false); b.add('creme', archBand(shift(horseshoe(2.7, 0, 2.3, 1.12), i * 4), p, 0, 0.14), n0, false); }

  const { group, vertices } = b.build();
  group.position.y = Y;
  for (let i = 1; i < vertices.length; i += 3) vertices[i] += Y;
  group.traverse((o) => { o.castShadow = false; });
  const lampe = (c: string, f: number, x: number, y: number, z: number, d: number) => { const l = new THREE.PointLight(c, f, d, 1.6); l.position.set(x, y, z); group.add(l); };
  lampe('#fff0d2', 14, 0, 6.4, 22.6, 16); lampe('#ffdcb0', 20, 0, 3, 14.5, 18); lampe('#dfeaff', 9, 0, 3.4, 1.2, 14);
  for (const k of [-1, 1]) lampe('#ffe2be', 24, k * 10, 3.1, 16, 22);
  return {
    titre: 'Salle de prière', note: 'On y entre déchaussé, en silence', group, vertices,
    // La porte de la façade, puis les cinq qui donnent sur la cour.
    seuils: [{ arrivee: new THREE.Vector3(-4, Y + 0.05, D - 2.6), cap: Math.PI, sortie: new THREE.Vector3(-4, Y, D - 0.8), texte: 'Sortir sur la place' }, ...[-2, -1, 0, 1, 2].map((i) => ({ arrivee: new THREE.Vector3(i * 4, Y + 0.05, 3), cap: 0, sortie: new THREE.Vector3(i * 4, Y, 0.8), texte: 'Aller dans la cour' }))],
    air: { brume: '#3a3432', pres: 12, loin: 75, ciel: '#f3f1ee', sol: '#7d4a44', force: 0.42, reflets: 0.16 },
  };
}
