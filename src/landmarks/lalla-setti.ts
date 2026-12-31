import * as THREE from 'three';
import { at, balustrade, banc, gable, hip, horseshoe, lampadaire, plate, rect, shift, type MatKey } from './kit';
import { Site } from './site';
import type { LandmarkFactory } from './types';

/** Bord nord de l'esplanade et gare basse de la télécabine (z local). */
const BORD = -76, GARE = -156;

export const lallaSetti: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, y = (x: number, z: number) => s.sol(x, z) + 0.05;
  // --- Esplanade en damier et balustrade au bord de la falaise --------------
  s.pave('damier', [-62, BORD, 62, -44], 0.09);
  s.pave('dalle', [-8, -44, 8, 22], 0.08); s.pave('dalle', [8, -44, 58, -34], 0.08);
  for (let x = -62; x < 62; x += 6) balustrade(b, undefined, x, BORD, x + 6, BORD, Math.min(y(x, BORD), y(x + 6, BORD)) - 0.02);
  for (const k of [-62, 62]) for (let z = BORD; z < -46; z += 6) balustrade(b, undefined, k, z, k, z + 6, Math.min(y(k, z), y(k, z + 6)) - 0.02);
  const bac = (x: number, z: number) => {
    const h = y(x, z);
    b.box('zellige', 1.5, 0.75, 1.5, x, h + 0.36, z); b.box('chaux', 1.65, 0.1, 1.65, x, h + 0.78, z, false);
    b.add('buis', new THREE.SphereGeometry(0.62, 14, 10).translate(x, h + 1.3, z), undefined, false); b.add('buis', new THREE.SphereGeometry(0.4, 12, 8).translate(x, h + 2.05, z), undefined, false);
  };
  for (let i = -4; i <= 4; i++) { bac(i * 13, -47.5); if (i % 2) lampadaire(b, undefined, i * 13, -60, y(i * 13, -60)); else banc(b, undefined, i * 13, -70, Math.PI, y(i * 13, -70)); }

  // --- Tour-belvédère octogonale -------------------------------------------
  const tx = 26, tz = -30, R = 5.2, H = 21, ap = R * Math.cos(Math.PI / 8), c = 2 * R * Math.sin(Math.PI / 8);
  b.add('creme', new THREE.CylinderGeometry(R, R, H + 1, 8).rotateY(Math.PI / 8).translate(tx, H / 2 - 0.5, tz));
  for (let k = 0; k < 8; k++) {
    const f = at(tx, 0, tz, (k * Math.PI) / 4).multiply(new THREE.Matrix4().makeTranslation(0, 0, ap)), v = horseshoe(c * 0.42, 5.6, 14.6, 1.08);
    b.add('vitre', plate(v, [], 0, 0.05), f, false); b.add('ocre', plate(rect(-c * 0.36, 5, c * 0.36, 17.2), [v], 0, 0.16), f, false);
    for (let i = 1; i < 6; i++) b.add('chaux', new THREE.BoxGeometry(c * 0.42, 0.1, 0.09).translate(0, 5.6 + i * 1.6, 0.05), f, false);
    b.add('chaux', new THREE.BoxGeometry(0.08, 9.6, 0.09).translate(0, 10.3, 0.05), f, false);
    b.add(k % 2 ? 'fer' : 'bois', plate(horseshoe(1.5, 0, 2.2, 1.1), [], 0, 0.06), f, false); b.add('ocre', plate(rect(-1.2, -0.3, 1.2, 3.8), [horseshoe(1.5, -0.01, 2.2, 1.1)], 0, 0.14), f, false);
    // Balcon sur corbeaux.
    b.add('chaux', new THREE.BoxGeometry(c * 1.35, 0.3, 1.5).translate(0, 18.2, 0.6), f, false);
    for (let i = -1; i <= 1; i++) b.add('chaux', new THREE.BoxGeometry(0.3, 0.8, 1).translate(i * 1.4, 17.7, 0.45), f, false);
    b.add('chaux', new THREE.BoxGeometry(c * 1.4, 0.12, 0.12).translate(0, 19.4, 1.25), f, false); for (let i = -5; i <= 5; i++) b.add('chaux', new THREE.BoxGeometry(0.07, 1, 0.07).translate(i * 0.5, 18.85, 1.25), f, false);
    b.add('zellige', new THREE.BoxGeometry(c, 0.8, 0.08).translate(0, H - 0.4, 0.02), f, false);
  }
  b.add('vernis', new THREE.ConeGeometry(R * 1.28, 3, 8).rotateY(Math.PI / 8).translate(tx, H + 1.9, tz), undefined, false);
  b.add('creme', new THREE.CylinderGeometry(1.7, 1.7, 2.8, 8).rotateY(Math.PI / 8).translate(tx, H + 3.6, tz), undefined, false); b.add('vernis', new THREE.ConeGeometry(2.3, 2.6, 8).rotateY(Math.PI / 8).translate(tx, H + 6.3, tz), undefined, false);
  b.add('laiton', new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6).translate(tx, H + 8.2, tz), undefined, false);
  b.box('creme', 8, 5, 7, tx + 8.5, 2, tz + 0.5); hip(b, undefined, tx + 4.5, tx + 12.5, tz - 3, tz + 4, 4.5, 2, 'vernis');

  // --- Kiosque rond, restaurant à toit rouge --------------------------------
  const kx = -30, kz = -22;
  b.add('dalle', new THREE.CylinderGeometry(5.4, 5.6, 0.4, 24).translate(kx, 0.15, kz));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.add('chaux', new THREE.CylinderGeometry(0.14, 0.16, 3, 10).translate(kx + Math.sin(a) * 4.6, 1.8, kz + Math.cos(a) * 4.6)); }
  b.add('rouge', new THREE.ConeGeometry(6.2, 2.5, 24).translate(kx, 4.5, kz), undefined, false); b.add('chaux', new THREE.CylinderGeometry(4.9, 4.9, 0.3, 24).translate(kx, 3.25, kz), undefined, false);
  b.box('ocre', 11, 6, 40, 66, 2, 2); gable(b, undefined, 60.5, 71.5, -18, 22, 5, 2.4, 'z', 'tuile', 'ocre');
  const re = at(60.5, 0, 2, -Math.PI / 2);
  for (let i = -5; i <= 5; i++) { const v = shift(horseshoe(1.7, i ? 0.8 : 0, 2.6, 1.1), i * 3.5); b.add(i ? 'vitre' : 'bois', plate(v, [], 0, 0.05), re, false); b.add('chaux', plate(shift(rect(-1.25, i ? 0.6 : 0, 1.25, 4.1), i * 3.5), [v], 0, 0.14), re, false); }

  // --- Plan d'eau -------------------------------------------------------------
  const lz = 48, rx = 36, rz = 17, ring = (k: number) => new THREE.EllipseCurve(0, 0, rx + k, rz + k, 0, Math.PI * 2, false, 0).getPoints(64).map((p): [number, number] => [p.x, p.y]);
  b.add('roche', plate(ring(1.1), [ring(0)], -0.6, 0.42).rotateX(-Math.PI / 2).translate(0, 0, lz));
  b.add('eau', plate(ring(0.2), [], 0, 0.05).rotateX(-Math.PI / 2).translate(0, 0.2, lz), undefined, false);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; banc(b, undefined, Math.sin(a) * (rx + 4), lz + Math.cos(a) * (rz + 4), a); }

  // --- Télécabine : gare, pylônes, câbles et cabines jaunes --------------------
  const gx = -50, gz = -58, top: [number, number, number][] = [[gx, 7.4, gz], [gx, s.sol(gx, -106) + 17, -106], [gx, s.sol(gx, GARE) + 7.4, GARE]];
  for (const [z, y0] of [[gz, 0], [GARE, s.sol(gx, GARE)]]) {
    for (const k of [-1, 1]) for (const d of [-5, 5]) b.box('chaux', 0.6, 9, 0.6, gx + k * 4.4, y0 + 4, z + d);
    b.box('jaune', 11, 0.9, 13, gx, y0 + 8.8, z, false); b.box('rouge', 11.6, 0.25, 13.6, gx, y0 + 9.4, z, false); b.box('dalle', 11, 0.5, 13, gx, y0 + 0.05, z);
    for (const k of [-1, 1]) b.add('fer', new THREE.CylinderGeometry(0.9, 0.9, 0.2, 18).translate(gx + k * 2.4, y0 + 7.5, z), undefined, false);
  }
  for (const [x, h, z] of top.slice(1, 2)) { const g = s.sol(x, z) - 1; b.add('chaux', new THREE.CylinderGeometry(0.35, 0.7, h - g, 12).translate(x, (h + g) / 2, z)); b.box('chaux', 6, 0.4, 0.5, x, h - 0.1, z, false); }
  const cable = (k: number) => new THREE.CatmullRomCurve3(top.flatMap(([x, h, z], i) => { const v = new THREE.Vector3(x + k * 2.4, h, z); if (!i) return [v]; const p = top[i - 1]; return [new THREE.Vector3(x + k * 2.4, (h + p[1]) / 2 - 3.5, (z + p[2]) / 2), v]; }), false, 'catmullrom', 0.2);
  const lignes = [-1, 1].map(cable);
  for (const l of lignes) b.add('fer', new THREE.TubeGeometry(l, 120, 0.035, 4), undefined, false);
  const cabine = new THREE.Group(), piece = (g: THREE.BufferGeometry, k: MatKey) => { const o = new THREE.Mesh(g, mats[k]); o.castShadow = true; cabine.add(o); };
  piece(new THREE.BoxGeometry(1.9, 1, 2.2).translate(0, -3.3, 0), 'jaune'); piece(new THREE.BoxGeometry(1.8, 0.95, 2.1).translate(0, -2.35, 0), 'vitre'); piece(new THREE.BoxGeometry(1.9, 0.18, 2.2).translate(0, -1.8, 0), 'jaune'); piece(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6).translate(0, -0.9, 0), 'fer');
  const cabines = Array.from({ length: 4 }, (_, i) => { const c = cabine.clone(); s.extra.add(c); return { c, l: i % 2, o: i / 4 }; }), v = new THREE.Vector3();
  const anime = (t: number) => { for (const { c, l, o } of cabines) { const u = (o + t / 40) % 1; lignes[l].getPointAt(l ? u : 1 - u, v); c.position.copy(v); } };
  anime(0);

  const arbres: [number, number, 'pin' | 'cypres' | 'feuillu' | 'olive', number?][] = [];
  for (const [x, z] of [[-48, -20], [-52, -6], [-20, -8], [-24, 10], [16, 8], [22, -8], [44, -14], [46, 14], [-44, 14], [-58, 30], [48, 40], [52, 62], [-50, 58], [-20, 74], [14, 76], [36, 74]]) arbres.push([x, z, 'pin', 1.05]);
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) arbres.push([k * 11, -38 + i * 15, 'cypres', 0.75]);
  const land = s.finish({
    zones: [[-rx - 2, lz - rz - 2, rx + 2, lz + rz + 2], [tx - 7, tz - 7, tx + 14, tz + 7], [kx - 6, kz - 6, kx + 6, kz + 6], [59, -20, 73, 24], [gx - 7, gz - 8, gx + 7, gz + 8], [gx - 7, GARE - 8, gx + 7, GARE + 8]],
    libres: [[-110, BORD - 95, 110, BORD - 1], [-63, BORD - 1, 63, -43], [-9, -44, 9, 24], [8, -45, 59, -33]],
    arbres, focus: [0, 5, BORD], decor: { soir: { sobre: true, sol: 0.1, feuilles: [[-60, -74, 60, -46], [-8, -44, 8, 22]] } },
    plan: [[[-62, BORD], [62, BORD], [62, -44], [-62, -44]], ring(0).map(([x, z]) => [x, z + lz])],
  });
  return { ...land, anime };
};
