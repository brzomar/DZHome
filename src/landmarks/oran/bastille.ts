import * as THREE from 'three';
import { at, type MatKey } from '../kit';
import { rng } from '../../core/math';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { peinture } from './outils';

const TOILES: MatKey[] = ['toileRouge', 'toileVerte', 'toileBleue', 'toileJaune', 'toileBlanche'];
const FRUITS: [MatKey, number][] = [['agrume', 0.075], ['tomate', 0.07], ['jaune', 0.065], ['verdure', 0.08], ['aubergine', 0.08], ['toileJaune', 0.075]];

export const bastille: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, r = rng(19);
  for (const z of [-9, 3.4]) s.pave('dalle', [-46, z, 45, z + 5.6], 0.06);
  /** Étal tourné vers +z : tréteau, cagettes en pente et toile tendue. */
  const etal = (m: THREE.Matrix4, genre: 'fruits' | 'poisson' | 'epices' | 'pain', n: number) => {
    const p = (mat: MatKey, g: THREE.BufferGeometry, solid = false) => b.add(mat, g, m, solid), L = 3;
    b.solide(new THREE.BoxGeometry(L, 1.8, 1.25).translate(0, 0.9, 0), m);
    p('bois', new THREE.BoxGeometry(L, 0.07, 1.2).rotateX(0.2).translate(0, 0.86, 0)); for (const x of [-1.35, 0, 1.35]) for (const z of [-0.45, 0.45]) p('bois', new THREE.BoxGeometry(0.07, 0.86, 0.07).translate(x, 0.43, z));
    p(TOILES[(n + 2) % 5], new THREE.BoxGeometry(L, 0.55, 0.03).translate(0, 0.5, 0.6));
    for (const x of [-1.45, 1.45]) for (const [z, h] of [[-0.7, 2.75], [0.85, 2.3]]) p('fer', new THREE.CylinderGeometry(0.025, 0.025, h, 5).translate(x, h / 2, z));
    for (let i = 0; i < 6; i++) { const mat = i % 2 ? 'toileBlanche' : TOILES[n % 5]; p(mat, new THREE.PlaneGeometry(L / 6 + 0.04, 2.1).rotateX(-Math.PI / 2 + 0.28).translate(-L / 2 + ((i + 0.5) * L) / 6, 2.52, 0.15)); p(mat, new THREE.PlaneGeometry(L / 6 + 0.04, 0.24).translate(-L / 2 + ((i + 0.5) * L) / 6, 2.11, 1.16)); }
    const haut = (z: number) => 0.9 - z * 0.2;
    if (genre === 'poisson') {
      p('toileBlanche', new THREE.BoxGeometry(L - 0.15, 0.1, 1.05).rotateX(0.2).translate(0, 0.93, 0));
      for (let i = 0; i < 44; i++) { const x = -1.3 + (i % 11) * 0.26, z = -0.36 + Math.floor(i / 11) * 0.25; p(i % 11 > 7 ? 'agrume' : 'sardine', new THREE.SphereGeometry(1, 7, 5).scale(0.05, 0.035, 0.13).rotateY(0.25 * (r() - 0.5) + 0.3).translate(x, haut(z) + 0.11, z)); }
    } else if (genre === 'epices') {
      for (let i = 0; i < 12; i++) { const x = -1.2 + (i % 6) * 0.48, z = i < 6 ? -0.28 : 0.28; p('toileBlanche', new THREE.CylinderGeometry(0.21, 0.17, 0.2, 12).translate(x, haut(z) + 0.1, z)); p((['agrume', 'tomate', 'brun', 'jaune', 'verdure', 'sable'] as MatKey[])[(i * 5 + n) % 6], new THREE.ConeGeometry(0.19, 0.2, 12).translate(x, haut(z) + 0.3, z)); }
    } else if (genre === 'pain') {
      for (let i = 0; i < 24; i++) { const x = -1.25 + (i % 8) * 0.36, z = -0.32 + Math.floor(i / 8) * 0.32; p('sable', new THREE.SphereGeometry(1, 10, 6).scale(0.16, 0.05, 0.14).translate(x, haut(z) + 0.06 + (i % 3) * 0.04, z)); }
    } else for (let i = 0; i < 8; i++) {
      const x = -1.12 + (i % 4) * 0.75, z = i < 4 ? -0.28 : 0.28, [mat, t] = FRUITS[(i + n * 3 + (i >> 2)) % 6], y = haut(z);
      p('bois', new THREE.BoxGeometry(0.7, 0.12, 0.5).rotateX(0.2).translate(x, y + 0.05, z));
      for (let k = 0; k < 15; k++) p(mat, new THREE.SphereGeometry(t, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(x - 0.26 + (k % 5) * 0.13, haut(z) + 0.11 + r() * 0.05 - (Math.floor(k / 3) % 3 - 1) * 0.026, z - 0.15 + Math.floor(k / 5) * 0.15));
    }
    // Ardoise des prix : montants laissés vides, seuls les traits de craie.
    p('ardoise', new THREE.BoxGeometry(0.34, 0.24, 0.02).translate(-0.9 + (n % 3) * 0.9, 1.32, -0.45));
  };
  const genre = (i: number) => (i < 5 ? 'fruits' : i < 7 ? 'epices' : i < 10 ? 'fruits' : i === 10 ? 'pain' : 'poisson') as 'fruits' | 'poisson' | 'epices' | 'pain';
  for (let i = 0; i < 14; i++) for (const k of [-1, 1]) {
    const x = 39 - i * 5.6; // la rue venant de Disco Maghreb débouche côté nord, à x = -12
    if (k < 0 && Math.abs(x + 12) < 5) continue;
    etal(at(x, 0.1, k * 4.3, k < 0 ? 0 : Math.PI), genre(i), i * 2 + (k > 0 ? 1 : 0));
    // Cagettes empilées entre deux étals.
    if ((i + (k > 0 ? 1 : 0)) % 2) for (let j = 0; j < 4; j++) b.box('bois', 0.62, 0.22, 0.42, x + 2.35 + (j % 2) * 0.05, 0.22 + j * 0.24, k * 4.6, j === 0);
  }
  // Guirlandes d'ampoules et de fanions d'une façade à l'autre, puis portique d'entrée.
  for (let i = 0; i < 9; i++) {
    const x = 36 - i * 9;
    for (let k = -6; k <= 6; k++) { const z = k * 0.95, y = 5.6 + (k * k) / 36 * 0.8; if (i % 2) b.add('lampe', new THREE.SphereGeometry(0.07, 7, 5).translate(x, y, z), undefined, false); else b.add(TOILES[(k + 6 + i) % 5], new THREE.ConeGeometry(0.2, 0.42, 3, 1, true).scale(0.1, -1, 1).translate(x, y - 0.2, z), undefined, false); }
    b.add('fer', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 6.5, -6), new THREE.Vector3(x, 4.8, 0), new THREE.Vector3(x, 6.5, 6)), 14, 0.012, 4), undefined, false);
  }
  for (const [x, cap] of [[43.4, Math.PI / 2], [-45, -Math.PI / 2]]) {
    for (const k of [-1, 1]) b.add('fonte', new THREE.CylinderGeometry(0.11, 0.14, 4.6, 10).translate(x, 2.3, k * 4.9)); b.box('fonte', 0.14, 0.14, 9.8, x, 3.7, 0, false); b.box('fonte', 0.14, 0.14, 9.8, x, 4.6, 0, false);
    for (const c2 of [cap, -cap]) peinture(s, at(x + Math.sin(c2) * 0.09, 4.15, 0, c2), 7.4, 0.8, (c, W, H) => { c.fillStyle = '#12463d'; c.fillRect(0, 0, W, H); c.fillStyle = '#f3e6c6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${H * 0.62}px "Reem Kufi", sans-serif`; c.fillText('Marché de la Bastille', W / 2, H * 0.54, W - 60); }, { lumiere: 0.2 });
  }
  return s.finish({ zones: [[-46, -5.2, 45, 5.2]], focus: [0, 3, 0], plan: [[[-46, -5.2], [45, -5.2], [45, 5.2], [-46, 5.2]]] });
};
