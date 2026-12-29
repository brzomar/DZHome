import * as THREE from 'three';
import { arcade, at, balustrade, banc, hip, type MatKey } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { immeuble } from './outils';

export const frontDeMer: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, M = hm.city.relief.mer! - s.ground, L = 150;
  // --- Le balcon : damier, balustrade blanche, viaduc côté mer --------------
  b.box('damier', L * 2, 0.9, 16.9, 0, -0.35, -6.95);
  for (let x = -L; x < L; x += 30) balustrade(b, undefined, x, -15, x + 30, -15, 0.05);
  arcade(b, undefined, 'creme', -L, L, 40, { y0: -26, spring: -6, top: 0.05, z: -15.7, t: 1, pile: 2, solid: false, swell: 1.001 });
  b.box('beton', L * 2, 24, 0.4, 0, -12.1, -14.6, false);
  const arbres: [number, number, 'palmier', number][] = [];
  for (let i = -16; i <= 16; i++) {
    const x = i * 9;
    if (i === 5) continue; // l'arrivée reste dégagée
    if (i % 2) { arbres.push([x, -2.2, 'palmier', 1.05 + (i % 3) * 0.08]); b.box('marbre', 1.9, 0.35, 1.9, x, 0.2, -2.2); continue; }
    if (Math.abs(x) > 80) continue;
    banc(b, undefined, x, -11, Math.PI, 0.08);
    // Lampadaire de fonte à deux globes.
    b.add('fonte', new THREE.CylinderGeometry(0.06, 0.13, 5, 8).translate(x + 4.5, 2.5, -13.6)); b.box('fonte', 1.5, 0.07, 0.07, x + 4.5, 4.7, -13.6, false);
    for (const k of [-1, 1]) b.add('lampe', new THREE.SphereGeometry(0.24, 14, 10).translate(x + 4.5 + k * 0.72, 5, -13.6), undefined, false);
  }
  // --- Immeubles blancs à arcades, cafés et parasols ------------------------
  for (const [x, w, n, mur, volets] of [[-25, 29, 6, 'blanc', 'azur'], [15, 21, 7, 'blanc', 'volet'], [38, 24, 6, 'creme', 'volet']] as [number, number, number, MatKey, MatKey][]) immeuble(b, at(x, 0.1, 18.6, Math.PI), { w, d: 13.5, etages: n, mur, volets, arcades: 3.2, balcons: 'tous', pas: 3.6 });
  const toiles: MatKey[] = ['toileBleue', 'toileBlanche', 'toileRouge', 'toileJaune'];
  for (const [i, x] of [-35, -29, -22, -15, 9, 16, 28, 35, 43].entries()) {
    b.add(toiles[i % 4], new THREE.ConeGeometry(1.5, 0.55, 8).translate(x, 2.7, 16.4), undefined, false); b.add('fer', new THREE.CylinderGeometry(0.03, 0.03, 2.7, 6).translate(x, 1.35, 16.4), undefined, false);
    b.add('marbre', new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14).translate(x, 0.82, 16.4)); for (const k of [-1, 1]) { b.box('bois', 0.42, 0.06, 0.42, x + k * 0.85, 0.55, 16.4); b.box('bois', 0.06, 0.55, 0.42, x + k * 1.05, 0.82, 16.4, false); b.box('fer', 0.34, 0.45, 0.34, x + k * 0.85, 0.3, 16.4, false); }
  }

  // --- Le port, trente-cinq mètres plus bas ---------------------------------
  const q = M + 2.2;
  b.box('beton', 250, 9, 48, 0, q - 4.5, -72, false); for (const x of [-70, 20]) b.box('beton', 20, 9, 60, x, q - 4.5, -122, false);
  // Jetée courbe et son phare.
  let px = -235, pz = -120;
  /** Barque amarrée : coque pointue et petite cabine. */
  const barque = (x: number, z: number, cap: number, i: number) => { const f = at(x, M, z, cap), l = 4.5 + (i % 3) * 1.4, w = l * 0.3; b.add(i % 5 ? 'blanc' : 'azur', new THREE.ExtrudeGeometry(new THREE.Shape([[-l / 2, -w / 2], [l * 0.2, -w / 2], [l / 2, 0], [l * 0.2, w / 2], [-l / 2, w / 2]].map(([a, c]) => new THREE.Vector2(a, c))), { depth: 1.5, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.5, 0), f, false); b.add(i % 3 ? 'carreau' : 'toileBleue', new THREE.BoxGeometry(l * 0.3, 0.9, w * 0.6).translate(-l * 0.1, 1.4, 0), f, false); };
  for (const [i, x] of [-205, -190, -175].entries()) { b.box('beton', 1.6, 1.2, 34, x, M + 0.3, -88 + i * 2, false); for (let j = 0; j < 9; j++) for (const k of [-1, 1]) if ((i * 5 + j * 3 + k) % 7) barque(x + k * 4, -102 + i * 2 + j * 3.4, k > 0 ? 0 : Math.PI, i + j * 2 + k + 1); }
  for (let i = 0; i < 15; i++) { const nx = px + 25, nz = -120 - Math.sin(((i + 1) / 15) * 1.9) * 95, l = Math.hypot(nx - px, nz - pz); b.add('beton', new THREE.BoxGeometry(l + 1.5, 7, 7).translate(l / 2, 0, 0), at(px, M - 1, pz, -Math.atan2(nz - pz, nx - px)), false); if (i < 12) for (let j = 0; j < 7; j++) if ((i + j * 3) % 8) barque(px + j * 3.5 + 1, pz + ((nz - pz) * (j * 3.5 + 1)) / 25 + 8, Math.PI / 2 + 0.2, i + j); px = nx; pz = nz; }
  b.add('chaux', new THREE.CylinderGeometry(1.4, 2, 11, 14).translate(px, M + 8, pz), undefined, false); b.add('rouge', new THREE.CylinderGeometry(1.5, 1.5, 2, 14).translate(px, M + 14.4, pz), undefined, false); b.add('lampe', new THREE.SphereGeometry(0.9, 12, 8).translate(px, M + 16, pz), undefined, false);
  const couleurs: MatKey[] = ['toileRouge', 'toileBleue', 'toileVerte', 'toileJaune', 'agrume', 'toileBlanche'];
  for (let i = 0; i < 70; i++) { const c = i % 14, r = Math.floor(i / 14); if ((i * 7) % 11 < 2 && r > 2) continue; b.box(couleurs[(i * 5 + r) % 6], 6, 2.5, 2.4, 30 + (c % 7) * 6.4, q + 1.25 + Math.floor(r / 2) * 2.55, -80 + (r % 2) * 3 + Math.floor(c / 7) * 10, false); }
  for (const [x, w] of [[-90, 34], [-48, 38]]) { b.box('creme', w, 6, 13, x, q + 3, -66, false); hip(b, undefined, x - w / 2, x + w / 2, -72.5, -59.5, q + 6, 2.4, 'tuile', 0.4); }
  // Grues de quai.
  for (const x of [-20, 30, 78]) {
    for (const [a, c] of [[-4, -91], [4, -91], [-4, -83], [4, -83]]) b.box('toileJaune', 0.7, 17, 0.7, x + a, q + 8.5, c, false);
    for (const c of [-91, -83]) b.box('toileJaune', 9, 1, 0.8, x, q + 17, c, false); b.box('toileJaune', 1.5, 1.6, 44, x, q + 18.6, -100, false); b.box('toileBlanche', 4, 3, 4, x, q + 20, -86, false); b.box('toileJaune', 0.7, 10, 0.7, x, q + 23, -90, false);
    b.add('fer', new THREE.CylinderGeometry(0.12, 0.12, 34, 5).rotateX(1.29).translate(x, q + 23.4, -105), undefined, false);
  }
  // Navires : un ferry blanc à quai, des cargos au large.
  const navire = (x: number, z: number, cap: number, l: number, coque: MatKey, ferry: boolean) => {
    const f = at(x, M, z, cap), w = l * 0.16, h = l * 0.09, plan = new THREE.Shape([[-l / 2, -w / 2], [l * 0.32, -w / 2], [l / 2, 0], [l * 0.32, w / 2], [-l / 2, w / 2]].map(([a, c]) => new THREE.Vector2(a, c)));
    b.add(coque, new THREE.ExtrudeGeometry(plan, { depth: h + 2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -2, 0), f, false);
    if (ferry) { for (let i = 0; i < 3; i++) { b.add('blanc', new THREE.BoxGeometry(l * (0.72 - i * 0.1), 2.6, w * 0.86).translate(-l * 0.05, h + 1.3 + i * 2.7, 0), f, false); b.add('carreau', new THREE.BoxGeometry(l * (0.68 - i * 0.1), 0.9, w * 0.87).translate(-l * 0.05, h + 1.5 + i * 2.7, 0), f, false); } b.add('toileVerte', new THREE.CylinderGeometry(1.8, 2.2, 5, 12).translate(-l * 0.18, h + 10, 0), f, false); }
    else { b.add('blanc', new THREE.BoxGeometry(l * 0.1, 9, w * 0.8).translate(-l * 0.4, h + 4.5, 0), f, false); for (let i = 0; i < 6; i++) b.add(couleurs[i], new THREE.BoxGeometry(l * 0.1, 3 + (i % 3) * 1.6, w * 0.8).translate(-l * 0.26 + i * l * 0.107, h + 1.5 + (i % 3) * 0.8, 0), f, false); }
  };
  navire(-25, -112, Math.PI / 2, 78, 'blanc', true); navire(66, -108, 0.02, 70, 'toileBleue', false); navire(-160, -420, 0.5, 90, 'rouge', false); navire(230, -560, 2.7, 110, 'fer', false); navire(40, -760, 0.1, 100, 'toileVerte', false);

  return s.finish({
    zones: [[-L, -17, L, 2], [-41, 14, 51, 33]], libres: [[-215, -40, 260, 5]], arbres, focus: [0, 8, 0],
    plan: [[[-60, -15], [60, -15], [60, 2], [-60, 2]], [[-125, -96], [125, -96], [125, -48], [-125, -48]]],
  });
};
