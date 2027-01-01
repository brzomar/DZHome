import * as THREE from 'three';
import { rng } from '../../core/math';
import { at, Builder, rocher, type MatKey } from '../kit';
import type { Site } from '../site';

/** La rade de Mers el-Kébir vue du sanctuaire : longues jetées, pétrolier à quai, bateaux au large. `M` : niveau de la mer. */
export function rade(s: Site, M: number) {
  const b = new Builder(s.mats), r = rng(17);
  /** Jetée droite : chaussée claire, mur côté large, enrochements. */
  const jetee = (x0: number, z0: number, x1: number, z1: number, w = 13) => {
    const L = Math.hypot(x1 - x0, z1 - z0), m = at(x0, M, z0, -Math.atan2(z1 - z0, x1 - x0)), p = (mat: MatKey, l: number, h: number, d: number, x: number, y: number, z: number) => b.add(mat, new THREE.BoxGeometry(l, h, d).translate(x, y, z), m, false);
    p('beton', L + w, 8, w, L / 2, -0.8, 0); p('pierreBlonde', L + w - 1, 0.3, w - 4, L / 2, 3.3, 1); p('pierreBlonde', L + w, 2.6, 1.6, L / 2, 4.2, -w / 2 + 0.8);
    for (let i = 0; i < L / 5; i++) { const t = 2 + r() * 2; b.add('roche', rocher(t * 1.3, t, t, Math.floor(r() * 900), 1), m.clone().multiply(at(i * 5, 0.3, -w / 2 - 1 - r() * 2, r() * 6)), false); }
  };
  jetee(-760, -640, -300, -395); jetee(-300, -395, -235, -300, 15); jetee(-235, -300, -262, -268, 11); jetee(-1180, -860, -850, -730); jetee(-1180, -860, -1230, -800, 11);
  /** Pétrolier : coque grise, pont rouge encombré de tuyaux, château blanc à l'arrière. */
  { const l = 168, w = 27, m = at(-388, M, -462, -Math.atan2(245, 460)), add = (mat: MatKey, g: THREE.BufferGeometry) => b.add(mat, g, m, false), p = (mat: MatKey, a: number, h: number, d: number, x: number, y: number, z: number) => add(mat, new THREE.BoxGeometry(a, h, d).translate(x, y, z));
    const plan = (e: number) => new THREE.Shape([[-l / 2, -w / 2 + e + 3], [-l / 2 + 7, -w / 2 + e], [l * 0.3, -w / 2 + e], [l * 0.43, -w * 0.3 + e], [l / 2 - e, 0], [l * 0.43, w * 0.3 - e], [l * 0.3, w / 2 - e], [-l / 2 + 7, w / 2 - e], [-l / 2, w / 2 - e - 3]].map(([a, c]) => new THREE.Vector2(a, c)));
    const tranche = (mat: MatKey, y: number, h: number, e: number) => add(mat, new THREE.ExtrudeGeometry(plan(e), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0));
    tranche('toleRouge', -3, 5, 0.3); tranche('murDecoGris', 2, 9.5, 0); tranche('toleRouge', 11.5, 0.3, 0.6);
    for (let i = 0; i < 4; i++) p('toleOrange', l * 0.68, 0.7, 0.7, l * 0.08, 12.9, -3 + i * 2); for (let i = 0; i < 12; i++) { p('toleRouge', 2.6, 1.2, w * 0.8, -l * 0.24 + i * l * 0.058, 12.3, 0); if (i % 3 === 1) { p('tolePale', 0.7, 13, 0.7, -l * 0.24 + i * l * 0.058, 18, 6); p('tolePale', 0.5, 0.5, 11, -l * 0.24 + i * l * 0.058, 23, 1); } }
    for (let i = 0; i < 5; i++) { p('blanc', 17 - i * 1.3, 3, w * 0.86 - i * 1.6, -l * 0.4, 13.2 + i * 3, 0); p('carreau', 17.1 - i * 1.3, 0.9, w * 0.8 - i * 1.6, -l * 0.4, 13.6 + i * 3, 0); } p('blanc', 5, 1.2, w * 1.02, -l * 0.37, 28.6, 0); p('toleBleue', 6, 8, 6, -l * 0.465, 26, 0); p('blanc', 0.6, 12, 0.6, -l * 0.38, 34, 0); p('blanc', 0.6, 14, 0.6, l * 0.44, 18, 0); }
  for (const [x, z, l, c] of [[-60, -900, 110, 0.3], [-560, -1250, 130, 2.8], [260, -1500, 120, 0.1]]) { const m = at(x, M, z, c); b.add('toleBleue', new THREE.BoxGeometry(l, 9, l * 0.15).translate(0, 2, 0), m, false); b.add('blanc', new THREE.BoxGeometry(l * 0.12, 12, l * 0.13).translate(-l * 0.4, 11, 0), m, false); }
  const g = b.build().group; g.name = 'rade'; g.traverse((o) => { o.castShadow = false; }); s.extra.add(g);
}
