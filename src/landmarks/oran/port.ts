import * as THREE from 'three';
import { rng } from '../../core/math';
import { at, gable, rocher, type MatKey } from '../kit';
import type { Site } from '../site';
import { auto } from './auto';
import { v3 } from './outils';

/** Le port d'Oran, trente-cinq mètres sous le Front de mer. `M` : niveau de la mer ; `L` : demi-longueur du balcon. */
export function port(s: Site, M: number, L: number, feux: [number, number, number, number][]) {
  const b = s.b, r = rng(88);
  type M4 = THREE.Matrix4;
  const box = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number) => b.box(mat, w, h, d, x, y, z, false);
  const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);

  const q = M + 2.2;
  b.box('beton', 250, 9, 78, 0, q - 4.5, -57, false); b.box('beton', 120, 9, 66, -184, q - 4.5, -51, false); for (const x of [-70, 20]) b.box('beton', 20, 9, 60, x, q - 4.5, -122, false);
  // Jetée courbe et son phare.
  let px = -235, pz = -120;
  /** Barque amarrée : coque pointue et petite cabine. */
  const barque = (x: number, z: number, cap: number, i: number) => { const f = at(x, M, z, cap), l = 4.5 + (i % 3) * 1.4, w = l * 0.3; b.add(i % 5 ? 'chaux' : 'azur', new THREE.ExtrudeGeometry(new THREE.Shape([[-l / 2, -w / 2], [l * 0.2, -w / 2], [l / 2, 0], [l * 0.2, w / 2], [-l / 2, w / 2]].map(([a, c]) => new THREE.Vector2(a, c))), { depth: 1.5, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.5, 0), f, false); b.add(i % 3 ? 'carreau' : 'toleBleue', new THREE.BoxGeometry(l * 0.3, 0.9, w * 0.6).translate(-l * 0.1, 1.4, 0), f, false); };
  for (const [i, x] of [-205, -190, -175].entries()) { b.box('beton', 1.6, 1.2, 34, x, M + 0.3, -88 + i * 2, false); for (let j = 0; j < 9; j++) for (const k of [-1, 1]) if ((i * 5 + j * 3 + k) % 7) barque(x + k * 4, -102 + i * 2 + j * 3.4, k > 0 ? 0 : Math.PI, i + j * 2 + k + 1); }
  for (let i = 0; i < 15; i++) { const nx = px + 25, nz = -120 - Math.sin(((i + 1) / 15) * 1.9) * 95, l = Math.hypot(nx - px, nz - pz); b.add('beton', new THREE.BoxGeometry(l + 1.5, 7, 7).translate(l / 2, 0, 0), at(px, M - 1, pz, -Math.atan2(nz - pz, nx - px)), false); if (i < 12) for (let j = 0; j < 7; j++) if ((i + j * 3) % 8) barque(px + j * 3.5 + 1, pz + ((nz - pz) * (j * 3.5 + 1)) / 25 + 8, Math.PI / 2 + 0.2, i + j); if (i % 2 === 0) feux.push([px, M + 6.4, pz, 0]); px = nx; pz = nz; } feux.push([px, M + 16, pz, 1], [px, M + 16.2, pz, 1]);
  b.add('chaux', new THREE.CylinderGeometry(1.4, 2, 11, 14).translate(px, M + 8, pz), undefined, false); b.add('rouge', new THREE.CylinderGeometry(1.5, 1.5, 2, 14).translate(px, M + 14.4, pz), undefined, false); b.add('lampe', new THREE.SphereGeometry(0.9, 12, 8).translate(px, M + 16, pz), undefined, false);
  const couleurs: MatKey[] = ['toleRouge', 'toleBleue', 'toleVerte', 'toleOrange', 'toleRouge', 'tolePale'];
  for (let i = 0; i < 70; i++) { const c = i % 14, r = Math.floor(i / 14); if ((i * 7) % 11 < 2 && r > 2) continue; b.box(couleurs[(i * 5 + r) % 6], 6, 2.5, 2.4, 30 + (c % 7) * 6.4, q + 1.25 + Math.floor(r / 2) * 2.55, -80 + (r % 2) * 3 + Math.floor(c / 7) * 10, false); }
  // Longs hangars gris aux toits accolés, puis le silo jaune qui dépasse de tout le port.
  for (let i = 0; i < 3; i++) { const z = -54 - i * 10; box('murDecoGris', 92, 5.5, 10, -74, q + 2.75, z); gable(b, undefined, -120, -28, z - 5, z + 5, q + 5.5, 2.6, 'x', 'zinc', 'murDecoGris'); for (let k = 0; k < 11; k++) box('carreau', 5, 0.9, 0.1, -116 + k * 8.4, q + 4.3, z + 5.03); }
  for (const [x, w, h, d] of [[-98, 30, 11, 11], [-98, 11, 20, 9], [-95, 4, 24, 6]]) { box('siloJaune', w, h, d, x, q + h / 2, -90); box('chaux', w + 0.5, 0.5, d + 0.5, x, q + h, -90); }
  for (let i = 0; i < 10; i++) b.add('siloJaune', cyl(1.45, 1.45, 10.6, -111.5 + i * 3, q, -84.6, 12), undefined, false); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) box('carreau', 1.3, 1.2, 0.1, -98 + k * 2.8, q + 12.6 + i * 1.2, -85.45);
  // Voie rapide au pied du talus : deux chaussées, leur terre-plein et quelques voitures.
  box('bitume', 300, 0.16, 13, -25, q + 0.06, -38.6); box('beton', 300, 0.8, 0.5, -25, q + 0.5, -38.6); for (const z of [-45, -32.3]) box('beton', 300, 0.6, 0.3, -25, q + 0.3, z); for (let i = 0; i < 50; i++) for (const z of [-41.8, -35.4]) box('chaux', 2.6, 0.02, 0.16, -172 + i * 6, q + 0.15, z);
  for (let i = 0; i < 16; i++) { const k = i % 2 ? 1 : -1; auto(b, at(-150 + i * 17 + ((i * 7) % 5), q + 0.14, -38.6 + k * (i % 3 ? 1.7 : 4.7), k > 0 ? 0 : Math.PI), i, true); }
  // Terre-plein encombré : piles de conteneurs, voitures du personnel, palettes et joints de dallage.
  for (let i = 0; i < 46; i++) { const x = -112 + (i % 23) * 7.1 + r() * 0.8, z = -47.6 - Math.floor(i / 23) * 2.9, n = 1 + ((i * 5) % 3); if ((i * 7) % 10 < 4 || (x > -26 && x < 24)) continue; for (let k = 0; k < n; k++) b.add(couleurs[(i * 5 + k * 3) % 6], new THREE.BoxGeometry(6, 2.5, 2.4).translate(0, q + 1.26 + k * 2.54, 0), at(x + r() * 0.3, 0, z, (r() - 0.5) * 0.04), false); }
  for (let i = 0; i < 22; i++) if (i % 5 !== 3) auto(b, at(26 + i * 2.7, q + 0.02, -66, Math.PI / 2 + (r() - 0.5) * 0.08), i * 3 + 1, true);
  for (let i = 0; i < 30; i++) box('brun', 1.2, 0.5 + r() * 1.2, 1, 20 + r() * 50, q + 0.5, -56 - r() * 6);
  for (let x = -120; x < 124; x += 9) box('betonSombre', 0.12, 0.01, 76, x, q + 0.01, -57); for (let z = -92; z < -20; z += 9) box('betonSombre', 246, 0.01, 0.12, 0, q + 0.012, z);
  // Petits bâtiments et camions sur le terre-plein du port.
  for (const [x, z, w, d, h, m] of [[-4, -52, 10, 7, 3.6, 'toleBleue'], [12, -50, 12, 8, 4.4, 'chaux'], [-14, -66, 9, 7, 4, 'chaux'], [84, -52, 16, 8, 4.6, 'chaux'], [-160, -50, 26, 12, 7, 'chaux'], [-192, -56, 20, 12, 9, 'murDeco'], [-222, -46, 18, 12, 11, 'chaux']] as [number, number, number, number, number, MatKey][]) { box(m, w, h, d, x, q + h / 2, z); box('enduitGris', w + 0.4, 0.3, d + 0.4, x, q + h, z); box('carreau', w * 0.8, 1, 0.1, x, q + h * 0.6, z + d / 2 + 0.03); }
  /** Barre droite entre deux points, et poutre en treillis. */
  const barre = (a: THREE.Vector3, c: THREE.Vector3, e: number, mat: MatKey = 'toleOrange') => { const l = a.distanceTo(c), f = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), c.clone().sub(a).normalize()), v3(1, 1, 1)); b.add(mat, new THREE.BoxGeometry(e, l, e), f, false); };
  const poutre = (a: THREE.Vector3, c: THREE.Vector3, e: number, n: number) => { const h = e / 2, k = [[-h, -h], [h, -h], [h, h], [-h, h]], pt = (t: number, [x, y]: number[]) => a.clone().lerp(c, t).add(v3(x, y, 0)); for (const p of k) barre(pt(0, p), pt(1, p), 0.2); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) barre(pt(i / n, k[(j + i) % 4]), pt((i + 1) / n, k[(j + i + 1) % 4]), 0.11); };
  // Lumières des quais.
  for (let i = 0; i < 13; i++) { const x = -118 + i * 19; for (const z of [-94, -52]) { b.box('fer', 0.25, 11, 0.25, x, q + 5.5, z, false); feux.push([x, q + 11.2, z, 0]); } } for (const x of [-70, 20]) for (const z of [-108, -122, -136, -149]) feux.push([x + 9, q + 5, z, 0]);
  // Grues de quai.
  for (const x of [-20, 30, 78]) {
    for (const [a, c] of [[-4, -91], [4, -91], [-4, -83], [4, -83]]) b.box('toleOrange', 0.7, 17, 0.7, x + a, q + 8.5, c, false);
    for (const c of [-91, -83]) b.box('toleOrange', 9, 1, 0.8, x, q + 17, c, false); poutre(v3(x, q + 18.8, -78), v3(x, q + 18.8, -122), 1.7, 9); for (const a of [-4, 4]) for (const [u, w] of [[0, 1], [1, 0]]) barre(v3(x + a, q + 0.5, -91 + u * 8), v3(x + a, q + 16.5, -91 + w * 8), 0.32); feux.push([x, q + 28.3, -90, 1], [x, q + 19, -121, 0], [x - 4, q + 16, -91, 0], [x + 4, q + 16, -83, 0]); b.box('tolePale', 4, 3, 4, x, q + 20, -86, false); b.box('toleOrange', 0.7, 10, 0.7, x, q + 23, -90, false);
    b.add('fer', new THREE.CylinderGeometry(0.12, 0.12, 34, 5).rotateX(1.29).translate(x, q + 23.4, -105), undefined, false);
  }
  // Cuves du port et longs hangars au toit de zinc, au pied du talus.
  for (let i = 0; i < 12; i++) { const x = 86 + (i % 4) * 10.5, z = -88 + Math.floor(i / 4) * 11, h = 6 + (i % 3); b.add('sable', cyl(4.3, 4.3, h, x, q, z, 20), undefined, false); b.add('dome', cyl(4.36, 4.36, 1.3, x, q + h * 0.3, z, 20), undefined, false); b.add('beton', cyl(0.6, 4.4, 0.7, x, q + h, z, 20), undefined, false); }
  for (const [x, z, r] of [[-20, -52, 4.2], [-20, -62, 4.2], [0, -62, 3.6]]) { b.add('beton', cyl(r, r, 7, x, q, z, 22), undefined, false); b.add('betonSombre', cyl(r * 0.2, r + 0.1, 0.8, x, q + 7, z, 22), undefined, false); }
  for (let i = 0; i < 240; i++) { const x = -L + r() * L * 2, z = -13 - r() * 15, t = 1 + r() * 2; b.add('broussaille', rocher(t * 1.3, t * 0.8, t, i + 1200, 1), at(x, s.sol(x, z) + t * 0.2, z, r() * 6), false); }
  const feu = (f: M4, x: number, y: number, z: number, t: number) => { const p = v3(x, y, z).applyMatrix4(f); feux.push([p.x, p.y, p.z, t]); };
  // Navires : un ferry blanc à quai, des cargos au large.
  const navire = (x: number, z: number, cap: number, l: number, coque: MatKey, ferry: boolean) => {
    const f = at(x, M, z, cap), w = l * 0.16, h = l * 0.09, plan = new THREE.Shape([[-l / 2, -w / 2], [l * 0.32, -w / 2], [l / 2, 0], [l * 0.32, w / 2], [-l / 2, w / 2]].map(([a, c]) => new THREE.Vector2(a, c)));
    b.add(coque, new THREE.ExtrudeGeometry(plan, { depth: h + 2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -2, 0), f, false);
    if (ferry) { for (let i = 0; i < 3; i++) { b.add('chaux', new THREE.BoxGeometry(l * (0.72 - i * 0.1), 2.6, w * 0.86).translate(-l * 0.05, h + 1.3 + i * 2.7, 0), f, false); b.add('carreau', new THREE.BoxGeometry(l * (0.68 - i * 0.1), 0.9, w * 0.87).translate(-l * 0.05, h + 1.5 + i * 2.7, 0), f, false); } b.add('toleVerte', new THREE.CylinderGeometry(1.8, 2.2, 5, 12).translate(-l * 0.18, h + 10, 0), f, false); for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) feu(f, l * (-0.36 + j * 0.075), h + 2.4 + i * 2.7, w * 0.47, 0); for (const c of [-1, 1]) { b.add('azur', new THREE.BoxGeometry(l * 0.8, 0.7, 0.1).translate(-l * 0.09, h - 1.4, c * w * 0.5), f, false); for (let j = 0; j < 5; j++) b.add('ocreRouge', new THREE.CapsuleGeometry(0.7, 3.4, 3, 8).rotateZ(Math.PI / 2).translate(-l * 0.25 + j * 7.4, h + 6.9, c * w * 0.42), f, false); } }
    else { b.add('chaux', new THREE.BoxGeometry(l * 0.1, 9, w * 0.8).translate(-l * 0.4, h + 4.5, 0), f, false); for (let i = 0; i < 3; i++) b.add('carreau', new THREE.BoxGeometry(l * 0.101, 0.8, w * 0.7).translate(-l * 0.4, h + 3 + i * 2.6, 0), f, false); b.add('fer', new THREE.CylinderGeometry(0.2, 0.3, 7, 6).translate(-l * 0.4, h + 12, 0), f, false); b.add('rouge', new THREE.CylinderGeometry(1.1, 1.3, 4, 10).translate(-l * 0.44, h + 10.5, 0), f, false); for (let i = 0; i < 11; i++) for (let c = 0; c < 4; c++) for (let k = 0, H = 1 + ((i * 7 + c * 3 + l) % 4); k < H; k++) b.add(couleurs[(i * 5 + c * 2 + k * 3) % 6], new THREE.BoxGeometry(l * 0.056, 2.4, w * 0.19).translate(-l * 0.31 + i * l * 0.06, h + 1.2 + k * 2.45, (c - 1.5) * w * 0.2), f, false); feu(f, -l * 0.4, h + 15.5, 0, 0); feu(f, l * 0.46, h + 2, 0, 0); feu(f, -l * 0.34, h + 7, w * 0.42, 1); feu(f, -l * 0.34, h + 7, -w * 0.42, 2); for (let i = 0; i < 4; i++) feu(f, -l * 0.35, h + 2 + i * 2, w * 0.3, 0); }
  };
  navire(-28, -114, Math.PI / 2 - 0.06, 74, 'coqueNoire', false); navire(-2, -128, Math.PI / 2 - 0.06, 84, 'coqueRouge', false); navire(78, -108, 0.02, 64, 'toleBleue', false); navire(-160, -420, 0.5, 90, 'coqueRouge', false); navire(230, -560, 2.7, 110, 'coqueNoire', false); navire(40, -760, 0.1, 100, 'toleVerte', false);
}
