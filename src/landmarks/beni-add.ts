import * as THREE from 'three';
import { hash2 } from '../core/math';
import { at, balustrade, banc, hip, lampadaire, plate, porteArc, rocher, type P2 } from './kit';
import { Site } from './site';
import type { LandmarkFactory } from './types';

export const beniAdd: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b;
  // Front rocheux percé d'une ouverture irrégulière.
  const zf = 19, bouche: P2[] = [[-2.6, 0], [-3.1, 1.4], [-2.7, 2.9], [-1.5, 3.9], [0.2, 4.2], [1.7, 3.7], [2.8, 2.6], [3, 1.2], [2.5, 0]];
  const contour: P2[] = [[-20, -2]]; for (let i = 0; i <= 20; i++) contour.push([-20 + i * 2, 5.4 + Math.sin((i / 20) * Math.PI) * 7 + (hash2(i, 4) - 0.5) * 2.4]); contour.push([20, -2]);
  b.add('roche', plate(contour, [bouche], 0, 3.2), at(0, 0, zf + 3.2, Math.PI));
  b.box('fer', 7, 5, 0.4, 0, 2.2, zf + 3.6);
  for (let i = 0; i < 46; i++) {
    const a = hash2(i, 1, 9), x = -21 + a * 42, y = hash2(i, 2, 9) * (5 + Math.sin(a * Math.PI) * 8), r = 1.5 + hash2(i, 3, 9) * 2.3;
    if (Math.abs(x) < 3.4 + r && y < 4.4 + r) continue;
    b.add('roche', rocher(r * 1.25, r, r, i + 90, 3), at(x, y, zf + 1.6 + Math.abs(x) * -0.06, i));
  }
  for (let i = 0; i < 13; i++) { const x = -3.4 + i * 0.57, h = 0.4 + hash2(i, 8) * 0.9; b.add('travertin', new THREE.ConeGeometry(0.17, h, 7).rotateX(Math.PI).translate(x, 4.3 - Math.abs(x) * 0.33 - h * 0.3, zf - 0.25), undefined, false); }
  // Parvis, billetterie, garde-corps.
  s.pave('dalle', [-9.5, -14, 9.5, zf]); s.pave('dalle', [-3, -34, 3, -14]);
  b.box('chaux', 6, 7, 5, -12, 1.5, 6); hip(b, undefined, -15, -9, 3.5, 8.5, 4, 1.5); const g = at(-9, 0, 6, Math.PI / 2); porteArc(b, g, 1.2, 0, 1.2, 1.7, 0.02, { cadre: 'zellige' }); b.add('vitre', new THREE.BoxGeometry(1.4, 1.1, 0.08).translate(-1.2, 1.6, 0.03), g, false);
  balustrade(b, undefined, 10, -8, 10, 14, 0.02); for (const [x, z] of [[-7, -10], [7, -10], [-6, 13], [6, 13]]) lampadaire(b, undefined, x, z, s.sol(x, z), 3.8);
  banc(b, undefined, 7.5, 2, Math.PI / 2); banc(b, undefined, 7.5, 8, Math.PI / 2);
  return s.finish({
    zones: [[-22, zf - 5, 22, zf + 8], [-16, 2, -8, 10]], libres: [[-13, -31, 13, zf]],
    arbres: [[-16, -4, 'cypres', 1], [-16, -12, 'cypres', 1.1], [14, -10, 'cypres', 1], [15, 4, 'pin', 1.1], [-20, 12, 'pin', 1]],
    focus: [0, 5, zf], decor: { soir: { sobre: true, sol: 0.08, feuilles: [[-9, -14, 9, 18]] } }, plan: [[[-20, zf], [20, zf], [16, zf + 5], [-16, zf + 5]]],
    portes: [{ x: 0, y: 0.05, z: zf - 0.6, cap: Math.PI }],
  });
};
