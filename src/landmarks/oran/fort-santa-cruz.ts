import * as THREE from 'three';
import { rng } from '../../core/math';
import { archBand, at, banc, horseshoe, plate, rocher, type Builder, type MatKey, type P2 } from '../kit';
import type { Site } from '../site';
import { v3 } from './outils';

/** Le fort espagnol au sommet et le sentier en lacets qui y monte ; `F` : altitude de son esplanade. */
export function fort(s: Site, det: Builder, F: number) {
  const b = s.b, r = rng(41);
  /** Barre entre deux points. */
  const barre = (o: Builder, mat: MatKey, a: THREE.Vector3, c: THREE.Vector3, e: number, n = 6) => o.add(mat, new THREE.CylinderGeometry(e, e, a.distanceTo(c), n), new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), c.clone().sub(a).normalize()), v3(1, 1, 1)), false);

  /** Ouvrage à murs inclinés : plan (x, z) du sommet, base élargie de `fruit` mètres, cordon, arêtes de pierre claire et parapet. */
  const ouvrage = (plan: P2[], y0: number, y1: number, fruit: number, mat: MatKey, o: { cordon?: boolean; parapet?: number; aretes?: boolean } = {}) => {
    const n = plan.length, aire = plan.reduce((t, [x, z], i) => { const [u, w] = plan[(i + 1) % n]; return t + x * w - u * z; }, 0), p = aire > 0 ? plan : [...plan].reverse();
    const pied = p.map(([x, z], i): P2 => { // décalage des deux côtés voisins vers l'extérieur
      const a = p[(i + n - 1) % n], c = p[(i + 1) % n], n1 = [z - a[1], a[0] - x], n2 = [c[1] - z, x - c[0]], l1 = Math.hypot(...(n1 as P2)), l2 = Math.hypot(...(n2 as P2)), u = [n1[0] / l1, n1[1] / l1], w = [n2[0] / l2, n2[1] / l2], k = fruit / Math.max(0.35, 1 + u[0] * w[0] + u[1] * w[1]); return [x + (u[0] + w[0]) * k, z + (u[1] + w[1]) * k];
    });
    const pos: number[] = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, [A, B, C, D] = [[pied[i][0], y0, pied[i][1]], [pied[j][0], y0, pied[j][1]], [p[j][0], y1, p[j][1]], [p[i][0], y1, p[i][1]]]; pos.push(...A, ...C, ...B, ...A, ...D, ...C); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); b.add(mat, g);
    b.add(mat, new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y1 - 0.35, 0));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, L = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]), m = at(p[i][0], y1, p[i][1], -Math.atan2(p[j][1] - p[i][1], p[j][0] - p[i][0])), h = o.parapet ?? 0.5;
      b.add(mat, new THREE.BoxGeometry(L, h + 0.4, 0.7).translate(L / 2, h / 2 - 0.2, 0.35), m, false); b.add('gres', new THREE.BoxGeometry(L + 0.1, 0.1, 0.84).translate(L / 2, h + 0.04, 0.33), m, false);
      if (o.cordon) { const t = 1.3 / (y1 - y0), q = (k: number) => v3(p[k][0] + (pied[k][0] - p[k][0]) * t, y1 - 1.3, p[k][1] + (pied[k][1] - p[k][1]) * t); barre(b, 'gres', q(i), q(j), 0.17, 8); }
      if (o.aretes !== false) { const k = (y1 - y0) / 0.8; for (let q = 0; q < k; q++) { const t = (q + 0.5) / k, e = q % 2 ? 0.34 : 0.5; b.add('gres', new THREE.BoxGeometry(e, 0.72, e), at(p[i][0] + (pied[i][0] - p[i][0]) * (1 - t), y0 + (y1 - y0) * t, p[i][1] + (pied[i][1] - p[i][1]) * (1 - t), Math.PI / 4 + i), false); } }
    }
  };
  /** Petite ouverture sombre et son cadre, sur une façade tournée vers `cap`. */
  const baie = (x: number, y: number, z: number, w: number, h: number, cap = Math.PI) => { const m = at(x, y, z, cap), a = horseshoe(w, 0, h, 1.001); b.add('toileNoire', plate(a, [], 0, 0.04), m, false); b.add('gres', archBand(horseshoe(w + 0.4, -0.1, h, 1.001), horseshoe(w, -0.1, h, 1.001), 0, 0.14), m, false); };

  // --- Les ouvrages, tels qu'on les voit du sanctuaire ---------------------------------------
  // Grand bastion ouest, en éperon ; bastion est, plus bas ; enceinte arrière.
  ouvrage([[-36.5, 96], [-30, 93.2], [-19.5, 95.5], [-18, 114], [-35, 115]], F - 7, F + 12.5, 2.6, 'pierreFort', { cordon: true, parapet: 0.9 });
  ouvrage([[0, 94.6], [8.2, 93.6], [9.6, 101], [7.5, 112], [-1, 113]], F - 9, F + 8.6, 2.3, 'pierreFort', { cordon: true, parapet: 0.8 });
  ouvrage([[-20, 99], [1, 99], [1, 117], [-20, 117]], F - 4, F + 9.5, 1, 'pierreFort', { parapet: 0.8 });
  // Donjon : trois corps accolés, de hauteurs inégales.
  ouvrage([[-15.5, 101.5], [-4.2, 101.5], [-4.2, 113], [-15.5, 113]], F + 5, F + 20, 0.25, 'donjon', { parapet: 0.35, aretes: false });
  ouvrage([[-4.3, 102.2], [1.4, 102.2], [1.4, 112.4], [-4.3, 112.4]], F + 5, F + 19.2, 0.25, 'donjon', { parapet: 0.3, aretes: false });
  ouvrage([[1.3, 104], [5.6, 105], [5.6, 111.5], [1.3, 111.5]], F + 5, F + 15.6, 0.2, 'pierreFort', { parapet: 0.3 });
  ouvrage([[-18.4, 103.5], [-15.4, 103.5], [-15.4, 111], [-18.4, 111]], F + 5, F + 15.8, 0.2, 'donjon', { parapet: 0.3, aretes: false });
  for (const [x, y] of [[-12.6, 13.6], [-12.6, 9.9], [-1.5, 14], [-1.5, 10.6], [-7, 13.6]]) baie(x, F + y, 101.38 + (x > -4 ? 0.7 : 0), 0.8, 1); baie(-16.9, F + 12.3, 103.4, 1.5, 1.2);
  // Ouvrage d'entrée : avant-corps, deux grands renfoncements, porte close, blason.
  ouvrage([[-19, 93.6], [-1, 93.6], [-1, 100], [-19, 100]], F - 3, F + 6.9, 0.35, 'pierreFort', { cordon: true, parapet: 0.7 });
  ouvrage([[-12.8, 97.5], [-7.6, 97.5], [-7.6, 102], [-12.8, 102]], F + 5, F + 10.3, 0.1, 'donjon', { parapet: 0.3, aretes: false }); baie(-10.2, F + 7.6, 97.4, 0.8, 0.9);
  { const Z = 93.36, m = at(-10, F, Z, Math.PI), a = horseshoe(2.7, 0, 2.6, 1.001); b.add('bois', plate(a, [], 0, 0.1), m, false); for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) b.add('fer', new THREE.SphereGeometry(0.05, 6, 4), at(-11.1 + i * 0.44, F + 0.35 + j * 0.42, Z - 0.12), false); b.add('gres', archBand(horseshoe(3.7, 0, 2.6, 1.001), a, -0.02, 0.4), m, false); b.add('gres', plate([[-0.9, 4.9], [0.9, 4.9], [0.9, 6], [0, 6.35], [-0.9, 6]], [], 0, 0.16), m, false); b.add('marbre', plate([[-0.5, 5.9], [0.5, 5.9], [0.5, 5.3], [0, 5], [-0.5, 5.3]], [], 0.16, 0.24), m, false);
    for (const x of [-16, -4.2]) { const q = at(x, F, Z + 0.03, Math.PI), e = horseshoe(3, 0, 3, 1.001); b.add('murVieux', plate(e, [], 0, 0.04), q, false); b.add('gres', archBand(horseshoe(3.5, 0, 3, 1.001), e, 0, 0.3), q, false); } }
  // Échauguette du grand bastion, mâts et lierre des joints.
  { const m = at(-30, F + 12.8, 94.4); b.add('pierreFort', new THREE.CylinderGeometry(1, 1, 2.3, 14).translate(0, 1.15, 0), m, false); b.add('gres', new THREE.CylinderGeometry(1.15, 1.15, 0.18, 14).translate(0, 2.3, 0), m, false); b.add('pierreFort', new THREE.SphereGeometry(1, 14, 8, 0, 6.3, 0, 1.6).scale(1, 0.8, 1).translate(0, 2.35, 0), m, false); b.add('gres', new THREE.CylinderGeometry(1, 0.25, 1.5, 14).translate(0, -0.75, 0), m, false); for (const a of [2.4, 3.4, 4.4]) b.add('toileNoire', new THREE.BoxGeometry(0.2, 0.8, 0.05).translate(0, 1.3, 1), m.clone().multiply(at(0, 0, 0, a)), false); }
  b.add('mat', new THREE.CylinderGeometry(0.05, 0.08, 7, 8), at(-24, F + 16, 100), false);
  // Pylône en treillis, derrière l'épaule du fort.
  { const X = -41, Z = 106, H = 26, p = (k: number, t: number) => { const w = 0.9 * (1 - t) + 0.18; return v3(X + (k === 0 ? w : k === 1 ? -w : 0), s.sol(X, Z) - 1 + t * H, Z + (k === 2 ? w : -w * 0.6)); }; for (let k = 0; k < 3; k++) { barre(det, 'fer', p(k, 0), p(k, 1), 0.06, 5); for (let i = 0; i < 16; i++) barre(det, 'fer', p((k + i) % 3, i / 16), p((k + i + 1) % 3, (i + 1) / 16), 0.03, 4); } }

  // --- Esplanade du fort et sentier ---------------------------------------------------------
  s.pave('terreBattue', [-29, 83, 9.5, 93.6], 0.07);
  /** Muret de pierres sèches, par tronçons inégaux, doublé d'un obstacle continu. */
  const muret = (p: P2[], h: number, manque: number, graine: number) => { const q = rng(graine); for (let i = 0; i < p.length - 1; i++) {
    const [x0, z0] = p[i], [x1, z1] = p[i + 1], L = Math.hypot(x1 - x0, z1 - z0), y0 = s.sol(x0, z0), y1 = s.sol(x1, z1), m = at(x0, y0, z0, -Math.atan2(z1 - z0, x1 - x0)), pente = Math.atan2(y1 - y0, L), e = h * (0.75 + q() * 0.5);
    b.solide(new THREE.BoxGeometry(L + 0.5, 3.4, 0.3).translate(L / 2, 0.9 + (y1 - y0) / 2, 0), m);
    if (q() < manque) { for (let k = 0; k < 2; k++) { const t = 0.25 + q() * 0.3; b.add('falaise', rocher(t, t * 0.7, t, Math.floor(q() * 900), 1), at(x0 + (x1 - x0) * q(), y0 + (y1 - y0) * 0.5 + t * 0.2, z0 + (z1 - z0) * q(), q() * 6), false); } continue; }
    b.add('moellon', new THREE.BoxGeometry(L / Math.cos(pente) + 0.25, e + 0.7, 0.45).rotateZ(pente).translate(L / 2, (e - 0.7) / 2 + (y1 - y0) / 2, 0), m, false); for (let k = 0; k < L / 0.55; k++) { const t = 0.2 + q() * 0.1, u = (k + 0.5) * 0.55; b.add('falaise', rocher(t * 1.3, t * 0.7, t, Math.floor(q() * 900), 1), at(x0 + ((x1 - x0) * u) / L, y0 + ((y1 - y0) * u) / L + e, z0 + ((z1 - z0) * u) / L, q() * 6), false); }
  } };
  // L'esplanade est fermée par son parapet au nord, et par les murets à l'ouest.
  muret([[-25.4, 84], [-22.5, 83.4], [-17, 82.9], [-11, 82.7], [-5, 82.7], [1, 82.9], [6, 83.6], [9.4, 86], [10.6, 90], [10.8, 94.5], [11.6, 98.5]], 0.85, 0, 5); muret([[-29.5, 91.6], [-31, 94.5]], 0.8, 0, 6);
  banc(b, undefined, -12, 84.6, 0, F + 0.07); banc(b, undefined, -3, 84.6, 0, F + 0.07);
  // Le sentier suit la route « sentier-du-fort » de la ville.
  const route = s.hm.roads.find((q) => q.road.id === 'sentier-du-fort')!, [px, pz] = s.place.position, axe = route.pts.map(([x, z]): P2 => [x - px, z - pz]);
  const courbe = new THREE.CatmullRomCurve3(axe.map(([x, z]) => v3(x, 0, z))), N = 60, fin = axe.findIndex(([x, z]) => z > 85 && x > -28) / (axe.length - 1);
  for (const k of [-1, 1]) { const l: P2[] = []; for (let i = 0; i <= N; i++) { const t = 0.05 + (i / N) * (Math.max(0.5, fin) - 0.05), p = courbe.getPoint(t), d = courbe.getTangent(t); l.push([p.x - d.z * k * 1.9, p.z + d.x * k * 1.9]); } muret(l, 0.45, 0.45, 20 + k); }
  // Pans de murs ruinés sous le fort.
  for (const [x, z, h] of [[-13.5, 47, 3.4], [-15.5, 50, 2.2], [17, 66, 2.6]] as [number, number, number][]) for (let i = 0; i < 4; i++) { const w = 1.3 - i * 0.22; b.add('pierreFort', new THREE.BoxGeometry(w, h / 4 + 0.05, 0.9 - i * 0.1), at(x + r() * 0.15, s.sol(x, z) + (i + 0.5) * (h / 4) - 0.2, z, 0.4), false); }
  return { pres: (x: number, z: number) => Math.min(...axe.map(([a, c]) => Math.hypot(a - x, c - z))) };
}
