import * as THREE from 'three';
import { hash2, noise2 } from '../core/math';
import { archBand, Builder, column, horseshoe, mirror, plate, pointed, rect, ruinWall, sebka, shift, type P2 } from './kit';
import type { LandmarkFactory } from './types';

const W = 5;            // demi-largeur de la tour (10 m)
const REL = 0.26;       // profondeur des panneaux en retrait
const CORE = 1.25;      // épaisseur du mur porteur
const Y0 = 0.45;        // niveau de la terrasse

/** Flanc effondré : profondeur conservée selon la hauteur. */
const BROKEN: P2[] = [
  [9.5, 0], [9.5, 3.1], [8.8, 3.4], [9, 6.8], [8.5, 7.2], [8.6, 9.6], [8.1, 10.1], [8.25, 13.6], [7.6, 14], [7.75, 17.4],
  [7.2, 18], [7.3, 21.6], [6.8, 22.2], [6.95, 26], [6.5, 26.5], [6.6, 30.2], [6.1, 30.6], [6.2, 34.6], [4.9, 34.8], [4.4, 35.1], [3, 35.2], [2.6, 36.2], [1.7, 36.5], [1.3, 37.5], [0, 38],
];

function minaret(b: Builder) {
  const base = new THREE.Matrix4().makeTranslation(0, Y0, 0);
  const front = base.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI));

  // --- Façade -----------------------------------------------------------
  const outline: P2[] = [[-W, 0], [W, 0], [W, 38], [3.9, 38], [3.6, 37.6], [2.2, 37.5], [1.4, 37.2], [-0.6, 37.25], [-1.8, 37.5], [-2.8, 37.35], [-3.4, 37.9], [-W, 38]];
  const door = horseshoe(2.5, 0, 2.1);
  const win = [shift(pointed(0.95, 0, 1.3), 0, 11.3), rect(-3.1, 10.35, -2.5, 11), rect(2.5, 10.35, 3.1, 11), rect(-2.9, 17.9, -2.55, 18.3), rect(2.55, 17.9, 2.9, 18.3),
    shift(pointed(0.8, 0, 1.2), 0, 20), shift(pointed(0.8, 0, 1.1), 0, 24.4), rect(-3, 31, -2.75, 31.5), rect(2.75, 31, 3, 31.5)];
  const galleryWin = shift(pointed(0.8, 0, 1.2), 0, 32.2);
  const net: P2[] = [[-3.5, 19.6], [-3.5, 30], [3.5, 30], [3.5, 19.6], [1.3, 19.6], [1.3, 27.3], [-1.3, 27.3], [-1.3, 19.6]];
  const lobedPanel = shift(pointed(4.4, 0, 1.9, 11, 0.62), 0, 11);
  const gallery = rect(-3.6, 32, 3.6, 35);
  b.add('pierre', plate(outline, [door, ...win, galleryWin], -CORE, -REL), front);
  const winOut = win.filter((_, i) => i !== 0);
  b.add('pierre', plate(outline, [door, ...winOut, net, lobedPanel, gallery], -REL, 0), front);

  // Portail : panneau sculpté, arcs concentriques, couronne de festons.
  const o1 = horseshoe(3.3, 0, 2.15), o2 = horseshoe(4.1, 0, 2.2), o3 = horseshoe(5.1, 0, 2.25);
  b.add('sculpte', plate(rect(-3.9, 0, 3.9, 6.3), [o3], 0, 0.1), front);
  b.add('enduit', archBand(o3, o2, 0, 0.17), front);
  b.add('pierre', archBand(o2, o1, 0, 0.1), front);
  b.add('enduit', archBand(o1, door, 0, 0.2), front);
  const ring = (r: number, cy: number, n: number, s: number, z: number) => {
    for (let i = 0; i <= n; i++) {
      const a = -0.35 + (i / n) * (Math.PI + 0.7);
      b.add('enduit', new THREE.CylinderGeometry(s, s, 0.14, 10).rotateX(Math.PI / 2).translate(Math.cos(a) * r, cy + Math.sin(a) * r, z), front, false);
    }
  };
  ring(2.62, 3.25, 21, 0.16, 0.16);
  for (const s of [-1, 1]) {
    b.add('enduit', new THREE.TorusGeometry(0.36, 0.08, 8, 24).translate(s * 2.95, 5.35, 0.14), front, false);
    column(b, front, s * 1.36, 0, 2.15, 0.16, 0.13);
  }
  const frame = (x0: number, y0: number, x1: number, y1: number, t = 0.16) =>
    b.add('enduit', plate(rect(x0 - t, y0, x1 + t, y1 + t), [rect(x0, y0 + 0.001, x1, y1)], 0, 0.15), front, false);
  frame(-3.9, 0, 3.9, 6.3);

  // Balcon porté par des stalactites.
  const n = 8, cw = 7 / n;
  const arches = Array.from({ length: n }, (_, i) => shift(pointed(cw * 0.74, 0, 0.78, 5), (i + 0.5) * cw - 3.5, 7.6));
  b.add('pierre', plate(rect(-3.55, 7.6, 3.55, 9.4), arches, 0.18, 0.5), front, false);
  for (let i = 0; i <= n; i++) column(b, front, i * cw - 3.5, 7.6, 8.4, 0.44, 0.065);
  for (let k = 0; k < 3; k++) b.add('enduit', new THREE.BoxGeometry(7.2 + k * 0.12, 0.16, 0.6 + k * 0.17).translate(0, 9.45 + k * 0.16, 0.28 + k * 0.08), front, false);
  for (const s of [-1, 1]) b.add('pierre', new THREE.BoxGeometry(0.4, 1.5, 0.85).translate(s * 3.75, 9.15, 0.42), front, false);

  // Fenêtre du premier étage.
  b.add('pierre', archBand(shift(pointed(4.7, 0, 1.9, 0, 0.64), 0, 11), shift(pointed(4.4, 0, 1.9, 0, 0.62), 0, 11), 0, 0.09), front, false);
  for (const s of [-1, 1]) column(b, front, s * 0.72, 11, 12.9, -0.12, 0.1);
  b.add('pierre', archBand(shift(pointed(1.75, 0, 0.25, 0), 0, 12.9), shift(pointed(1.2, 0, 0.1, 5), 0, 12.9), -REL, -0.04), front, false);

  // Réseau losangé et ses deux arcs aveugles.
  const inNet = (x: number, y: number) => (Math.abs(x) > 1.36 || y > 27.4) && !(y < 22.4 && Math.abs(Math.abs(x) - 2.4) < 0.98 - Math.max(0, y - 21.3) * 0.75);
  sebka(b, front, { x0: -3.46, x1: 3.46, y0: 21.2, y1: 29.96 }, inNet, 0, 1.0, 1.32);
  for (const s of [-1, 1]) {
    const at = (p: P2[]) => shift(p, s * 2.4, 19.6);
    b.add('pierre', archBand(at(pointed(2.16, 1.5, 1.6)), at(pointed(1.8, 1.5, 1.5, 9)), -REL, 0.03), front, false);
    for (const k of [-1, 1]) column(b, front, s * 2.4 + k * 0.94, 19.6, 21.15, -0.1, 0.09);
  }
  frame(-3.5, 19.6, 3.5, 30, 0.12);

  // Galerie supérieure à cinq arcs.
  const galA = Array.from({ length: 5 }, (_, i) => shift(pointed(1.14, 0, 1.55, 7), (i - 2) * 1.44, 32.05));
  b.add('pierre', plate(rect(-3.6, 32, 3.6, 35), galA, -REL + 0.02, -0.05), front, false);
  for (let i = 0; i < 6; i++) column(b, front, (i - 2.5) * 1.44, 32, 33.65, 0, 0.09);
  frame(-3.6, 32, 3.6, 35, 0.1);

  // Bandeaux horizontaux.
  for (const y of [6.75, 10.1, 18.9, 30.7, 31.75]) b.add('pierre', new THREE.BoxGeometry(10.12, 0.14, 0.1).translate(0, y, 0.04), front, false);

  // --- Flancs -----------------------------------------------------------
  for (const side of [1, -1]) {
    const m = base.clone().multiply(new THREE.Matrix4().makeTranslation(side * W, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(side * Math.PI / 2));
    const f = (p: P2[]) => mirror(p, -side); // s (depuis la façade) -> abscisse locale
    const ol = f([[0, 0], ...BROKEN.map(([s, y], i): P2 => [s + (side > 0 ? 0 : noise2(i * 0.9, 3) * 0.5), y])]);
    const slits = [shift(rect(-0.14, 0, 0.14, 1.2), 2.4, 4), shift(rect(-0.16, 0, 0.16, 0.7), 2.2, 30.95), shift(pointed(0.45, 0, 0.8), 2.4, 32.6)].map(f);
    const bay = f([[1.25, 19.6], [1.25, 30], [5.3, 30], [5.3, 28.3], [3.75, 28.3], [3.75, 19.6]]);
    const niche = f(shift(pointed(3.6, 0, 1.6, 9, 0.62), 3.7, 11));
    const small = [f(shift(pointed(1.2, 0, 1.5), 2.4, 4)), f(shift(pointed(1.2, 0, 1.4), 5.6, 4.8))];
    const gal = f(rect(0.9, 32, 5.3, 34.4));
    b.add('pierre', plate(ol, slits, -CORE, -REL), m);
    b.add('pierre', plate(ol, [bay, niche, ...small, gal], -REL, 0), m);
    const u = (x: number) => x * -side;
    const inBay = (x: number, y: number) => { const s = u(x); return s > 1.3 && s < (y > 28.4 ? 5.25 : 3.7) && !(y < 22.4 && Math.abs(s - 2.5) < 0.98 - Math.max(0, y - 21.3) * 0.75); };
    const [bx0, bx1] = side > 0 ? [-5.3, -1.25] : [1.25, 5.3];
    sebka(b, m, { x0: bx0, x1: bx1, y0: 21.2, y1: 29.96 }, inBay, 0, 1.0, 1.32);
    b.add('pierre', archBand(f(shift(pointed(2.16, 1.5, 1.6), 2.5, 19.6)), f(shift(pointed(1.8, 1.5, 1.5, 9), 2.5, 19.6)), -REL, 0.03), m, false);
    for (const k of [-1, 1]) column(b, m, u(2.5 + k * 0.94), 19.6, 21.15, -0.1, 0.09);
    const sideArches = [1.6, 3.05, 4.5].map((s) => f(shift(pointed(1.14, 0, 1.2, 7), s, 32.05)));
    b.add('pierre', plate(gal, sideArches, -REL + 0.02, -0.05), m, false);
    for (const s of [0.9, 2.33, 3.78, 5.2]) column(b, m, u(s), 32, 33.3, 0, 0.09);
    for (const [y, d] of [[6.75, 8.9], [10.1, 8], [18.9, 7.1], [30.7, 6], [31.75, 6]] as const) b.add('pierre', new THREE.BoxGeometry(d, 0.14, 0.1).translate(u(d / 2), y, 0.04), m, false);
  }

  // --- Intérieur éventré : départs de voûtes et de rampes ----------------
  for (let i = 0; i < 8; i++) {
    const y = 4.6 + i * 4, d = 4.6 - i * 0.28;
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.75, 0.55, d).rotateX((i % 2 ? 0.16 : -0.16) * s).translate(s * 3.42, y + Y0 + (s > 0 ? 1.4 : 0), CORE + d / 2);
      b.add('pierre', g, undefined, false);
    }
    b.add('pierre', new THREE.BoxGeometry(7.5, 0.5, 0.6 + hash2(i, 1) * 0.7).translate(0, y + Y0 + 0.7, CORE + 0.35), undefined, false);
  }
  for (let i = 0; i < 26; i++) {
    const s = 0.25 + hash2(i, 5) * 0.75;
    b.add('pierre', new THREE.BoxGeometry(s * 1.5, s * 0.8, s).rotateY(hash2(i, 6) * 3).rotateX((hash2(i, 9) - 0.5) * 0.5).translate((hash2(i, 7) - 0.5) * 9 * (i % 2 ? 1 : 1.25), s * 0.3 + (i % 3 ? 0 : Y0), 10.6 + hash2(i, 8) * 4.5));
  }
}

export const mansourah: LandmarkFactory = (place, hm, mats) => {
  const b = new Builder(mats), [cx, cz] = place.position, ground = hm.height(cx, cz);
  const world = new THREE.Matrix4().makeRotationY(place.cap).setPosition(cx, ground, cz);
  const inv = world.clone().invert(), v = new THREE.Vector3();
  const toWorld = (x: number, z: number): [number, number] => { v.set(x, 0, z).applyMatrix4(world); return [v.x, v.z]; };

  // Mosquée : 60 x 86 m, façade au nord local, mihrab au sud local.
  const N = -43, S = 43, E = 30;
  const tower = new Builder(mats);
  minaret(tower);
  const t = tower.build();
  t.group.position.z = N;

  // Terrasse de brique et ses emmarchements, devant et derrière la tour.
  const steps = 3;
  for (let i = 0; i < steps; i++) {
    const y = Y0 - (i * Y0) / steps, out = i * 0.55;
    b.box('brique', 28 + out * 2, y + 0.6, 21.5 + out * 2, 0, (y - 0.6) / 2, N - 1.5);
  }

  // Murs de l'enceinte : [x0, z0, x1, z1, hauteur]
  const walls: [number, number, number, number, number][] = [
    [-5.4, N + 0.8, -13, N + 0.8, 6.4], [-15.5, N + 0.8, -E, N + 0.8, 4], [5.4, N + 0.8, 12.5, N + 0.8, 6], [13.6, N + 0.8, 15.4, N + 0.8, 2.8], [18, N + 0.8, E, N + 0.8, 4.6],
    [-E, N, -E, -24, 5.4], [-E, -20, -E, -2, 3.8], [-E, 2, -E, 21, 6.2], [-E, 25, -E, S, 5],
    [E, N, E, -27, 4.6], [E, -23, E, -6, 6], [E, -1, E, 17, 4.2], [E, 21, E, S, 6.4],
    [-E, S, -9, S, 5.6], [-7.6, S, -2.2, S, 6.6], [2.2, S, 7.6, S, 6.4], [9, S, E, S, 5],
  ];
  const seg = (x0: number, z0: number, x1: number, z1: number, y: number) =>
    new THREE.Matrix4().makeRotationY(-Math.atan2(z1 - z0, x1 - x0)).setPosition(x0, y, z0);
  walls.forEach(([x0, z0, x1, z1, h], i) => {
    const nearTower = Math.abs(x0) < 6 && z0 < 0;
    b.add('pise', ruinWall(Math.hypot(x1 - x0, z1 - z0), h, 1.45, i + 3, nearTower ? [0.95, 0.35] : [0.35, 0.35]), seg(x0, z0, x1, z1, 0));
  });
  // Mihrab : niche à pans coupés en saillie.
  for (const [x0, z0, x1, z1] of [[-2.2, S, -1.7, S + 2.6], [-1.7, S + 2.6, 1.7, S + 2.6], [1.7, S + 2.6, 2.2, S]]) b.add('pise', ruinWall(Math.hypot(x1 - x0, z1 - z0), 5, 1, 40, [0.9, 0.9]), seg(x0, z0, x1, z1, 0));

  // Bases des colonnes : huit rangs, treize nefs.
  for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
    const r = hash2(i, j, 61);
    if (r > 0.72) continue;
    const x = (i - 5.5) * 4.6, z = -6 + j * 6, h = 0.25 + hash2(i, j, 62) ** 3 * 1.7;
    b.box('pierre', 0.95, 0.3, 0.95, x, 0.1, z);
    b.add('marbre', new THREE.CylinderGeometry(0.3, 0.32, h, 12).translate(x, 0.25 + h / 2, z));
  }
  // Bassin des ablutions, au centre de la cour.
  b.add('brique', plate(rect(-3.4, -3.4, 3.4, 3.4), [rect(-2.8, -2.8, 2.8, 2.8)], 0, 0.4).rotateX(-Math.PI / 2).translate(0, 0, -21));

  const m = b.build();
  const group = new THREE.Group();
  group.add(m.group, t.group);
  group.applyMatrix4(world);

  // --- Remparts, posés sur le relief ------------------------------------
  const ramp = new Builder(mats);
  const corners: P2[] = [[-42, -50], [42, -50], [44, 58], [-42, 60]];
  const capsules: [number, number, number, number, number][] = [];
  corners.forEach((c, ci) => {
    if (!ci) return; // la façade reste ouverte sur la promenade
    const d = corners[(ci + 1) % 4], [ax, az] = toWorld(...c), [bx, bz] = toWorld(...d);
    const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 9), yaw = -Math.atan2(bz - az, bx - ax);
    for (let i = 0; i < n; i++) {
      const p = (k: number): [number, number] => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      const [x0, z0] = p(i), [x1, z1] = p(i + 1), mid = p(i + 0.5);
      if (hm.distToRoad(...mid) < 9) continue;
      const g = Math.min(hm.height(x0, z0), hm.height(...mid), hm.height(x1, z1)), sd = ci * 100 + i;
      const ruin = noise2(i * 0.34, ci * 9.1, 88), h = 8.2 + ruin * 5;
      if (ruin > -0.62) {
        ramp.add('pise', ruinWall(L / n + 0.05, h, 1.5, sd, ruin < -0.2 ? [0.3, 0.5] : [0.93, 0.93]), new THREE.Matrix4().makeRotationY(yaw).setPosition(x0, g, z0));
        capsules.push([x0, z0, x1, z1, 1.5]);
      }
      if (i % 4 === 0) {
        const th = 9.5 + hash2(sd, 2) * 3, s = 5.2;
        for (let k = 0; k < 4; k++) {
          const q = new THREE.Matrix4().makeTranslation(x0, g, z0).multiply(new THREE.Matrix4().makeRotationY(yaw + (k * Math.PI) / 2)).multiply(new THREE.Matrix4().makeTranslation(-s / 2, 0, s / 2 - 0.55));
          ramp.add('pise', ruinWall(s, k === 2 && hash2(sd, 4) > 0.5 ? th * 0.55 : th, 1.1, sd + k * 7, [0.95, 0.95]), q);
        }
        capsules.push([x0, z0, x0, z0, 4]);
      }
    }
  });
  const r = ramp.build();
  group.updateMatrixWorld(true);

  const world3 = (a: Float32Array, dz: number) => {
    const out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2] + dz).applyMatrix4(world); out.set([v.x, v.y, v.z], i); }
    return out;
  };
  const sets = [world3(m.vertices, 0), world3(t.vertices, N), r.vertices];
  const vertices = new Float32Array(sets.reduce((s, a) => s + a.length, 0));
  sets.reduce((o, a) => { vertices.set(a, o); return o + a.length; }, 0);

  const holder = new THREE.Group();
  holder.add(group, r.group);

  const blocked = (x: number, z: number, margin: number) => {
    v.set(x, 0, z).applyMatrix4(inv);
    if (Math.abs(v.x) < 15 + margin && v.z > N - 14 - margin && v.z < N + 12 + margin) return true;
    if (margin > 1 && ((Math.abs(v.x) < 36 && v.z > N - 8 && v.z < S + 8) || (v.x > -33 && v.x < 15 && v.z > -72 && v.z < N))) return true;
    return capsules.some(([ax, az, bx, bz, rad]) => {
      const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, k = l ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
      return Math.hypot(x - ax - dx * k, z - az - dz * k) < rad + margin;
    });
  };
  const plant: [number, number, 'olive' | 'cypres', number][] = [
    [-9, S + 9, 'cypres', 1.1], [-4.5, S + 10, 'cypres', 1.25], [4.5, S + 9.5, 'cypres', 1.2], [9, S + 10.5, 'cypres', 1.05], [15, S + 9, 'cypres', 1.15], [-15, S + 11, 'cypres', 1],
    [-31, -50, 'olive', 1.2], [-40, -60, 'olive', 1.05], [20, -53, 'olive', 1.15], [27, -60, 'olive', 1.25], 
    [-36, -30, 'cypres', 1], [-36.5, -10, 'cypres', 1.1], [37, -18, 'cypres', 1.05], [37, 8, 'cypres', 1.15],
  ];
  const [fx, fz] = toWorld(0, N + 4);
  return {
    group: holder, vertices, blocked,
    trees: plant.map(([x, z, kind, s]) => { const [wx, wz] = toWorld(x, z); return { x: wx, z: wz, kind, s }; }),
    decor: { soir: { sobre: true, sol: 0.1, feuilles: [[-20, -60, 20, 40]] } }, portes: [], focus: new THREE.Vector3(fx, ground + 19, fz),
    plan: [[[-E, N], [E, N], [E, S], [-E, S]] as P2[], [[-5, N], [5, N], [5, N + 9.5], [-5, N + 9.5]] as P2[], corners].map((p) => p.map(([x, z]) => toWorld(x, z))),
  };
};
