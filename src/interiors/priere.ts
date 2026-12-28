import * as THREE from 'three';
import { archBand, arcade, at, Builder, column, horseshoe, plate, pointed, rect, shift, type Materials, type P2 } from '../landmarks/kit';
import type { Interior } from './types';

const Y = -600, N = 13, W = 4, D = 27, H = 5.6;

/** Salle de prière de la Grande Mosquée : treize nefs, coupole ajourée et mihrab. */
export function sallePriere(mats: Materials): Interior {
  const b = new Builder(mats), X = (N * W) / 2;
  b.box('tapis', X * 2, 0.4, D, 0, -0.2, D / 2);
  for (const [w, d, x, z] of [[X * 2 + 1, 0.6, 0, -0.3], [X * 2 + 1, 0.6, 0, D + 0.3], [0.6, D, -X - 0.3, D / 2], [0.6, D, X + 0.3, D / 2]]) b.box('chaux', w, 9, d, x, 4.5, z);
  // Rangs d'arcs parallèles aux nefs ; plafonds de bois à deux pentes.
  for (let i = 1; i < N; i++) {
    const m = at(-X + i * W, 0, 0, -Math.PI / 2), axe = i === 6 || i === 7;
    arcade(b, m, 'chaux', 0, D, 6, { y0: 0, spring: 2.35, top: H, z: 0, t: 0.7, pile: 1.15, lobes: axe ? 11 : 0, swell: 1.12 });
    for (let k = 0; k <= 6; k++) b.add('stuc', new THREE.BoxGeometry(1.2, 0.16, 0.8).translate(Math.min(D - 0.4, Math.max(0.4, (k * D) / 6)), 2.32, 0), m, false);
  }
  for (let i = 0; i < N; i++) {
    const x = -X + i * W;
    for (const [z0, z1] of i === 6 ? [[0, 6], [10, 21]] : [[0, D]]) {
      for (const k of [-1, 1]) b.add('bois', new THREE.BoxGeometry(2.36, 0.08, z1 - z0).rotateZ(k * -0.56).translate(x + 2 + k * 1, H + 0.62, (z0 + z1) / 2), undefined, false);
      for (let z = z0 + 0.7; z < z1; z += 1.35) b.box('bois', W, 0.16, 0.14, x + 2, H, z, false);
      for (const z of [z0, z1]) if (z > 0 && z < D) b.add('chaux', plate([[x, H - 0.05], [x + 2, H + 1.3], [x + 4, H - 0.05]], [], z - 0.1, z + 0.1), undefined, false);
    }
  }
  // Arcs festonnés en travers de la nef centrale.
  for (const z of [6, 10, 21]) b.add('stuc', plate([[-1.65, 2.3], ...shift(pointed(3.1, 2.3, 2.5, 13, 0.6), 0), [1.65, 2.3], [1.65, H + 0.2], [-1.65, H + 0.2]] as P2[], [], z - 0.2, z + 0.2), undefined, false);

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
      const n = Math.round(14 * k); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.add('lampe', new THREE.SphereGeometry(0.05, 8, 6).translate(x + Math.sin(a) * r * k, y + h + 0.08, z + Math.cos(a) * r * k), undefined, false); }
    }
  };
  lustre(0, 14.5, 3.7, 0.95); for (const k of [-1, 1]) for (const [x, z] of [[8, 8], [8, 19], [16, 13.5]]) lustre(k * x, z, 3.5, 0.6);
  const n0 = at(0, 0, 0);
  for (let i = -2; i <= 2; i++) { const p = shift(horseshoe(2.2, 0, 2.3, 1.12), i * 4); b.add(i ? 'bois' : 'jour', plate(p, [], 0.01, 0.06), n0, false); b.add('creme', archBand(shift(horseshoe(2.7, 0, 2.3, 1.12), i * 4), p, 0, 0.14), n0, false); }

  const { group, vertices } = b.build();
  group.position.y = Y;
  for (let i = 1; i < vertices.length; i += 3) vertices[i] += Y;
  group.traverse((o) => { o.castShadow = false; });
  const lampe = (c: string, f: number, x: number, y: number, z: number, d: number) => { const l = new THREE.PointLight(c, f, d, 1.6); l.position.set(x, y, z); group.add(l); };
  lampe('#fff0d2', 14, 0, 6.4, 22.6, 16); lampe('#ffc98a', 34, 0, 3.6, 14.5, 18); lampe('#dfeaff', 40, 0, 2, 2, 16);
  for (const k of [-1, 1]) lampe('#ffc98a', 40, k * 12, 3.4, 13, 20);
  return {
    titre: 'Salle de prière', note: 'On y entre déchaussé, en silence', entrer: 'Entrer dans la salle de prière', group, vertices,
    arrivee: new THREE.Vector3(0, Y + 0.05, 3), cap: 0, sortie: new THREE.Vector3(0, Y, 0.8),
    air: { brume: '#4a3a2c', pres: 14, loin: 90, ciel: '#ffeed4', sol: '#a0503c', force: 0.5, reflets: 0.22 },
  };
}
