import * as THREE from 'three';
import { arcade, archBand, at, banc, fontaine, gable, hip, horseshoe, lampadaire, minaretCarre, plate, porteArc, shift, type P2 } from './kit';
import { Site } from './site';
import type { LandmarkFactory } from './types';

const E = 26, H = 6.2;

export const grandeMosquee: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b;
  /** Corps de bâtiment : murs blancs, soubassement crème coiffé d'un rang de tuiles. */
  const corps = (x0: number, z0: number, x1: number, z1: number, h = H) => b.box('chaux', x1 - x0, h + 1.5, z1 - z0, (x0 + x1) / 2, h / 2 - 0.75, (z0 + z1) / 2);
  corps(-E, 0, E, 28);
  for (const k of [-1, 1]) { const [a, c] = k < 0 ? [-E, -10] : [10, E]; corps(a, -20, c, -12); corps(a, -8.6, c, 0); }
  corps(-E, -28, -9.5, -20); corps(-6.1, -28, E, -20);
  // Linteaux des trois passages vers la cour.
  b.box('chaux', 3.4, 1.9, 8, -7.8, H - 0.95, -24);
  for (const k of [-1, 1]) b.box('chaux', 16, 1.9, 3.4, k * 18, H - 0.95, -10.3);

  // Soubassement extérieur, interrompu aux passages.
  const socle = (x0: number, x1: number, m: THREE.Matrix4) => {
    b.add('creme', new THREE.BoxGeometry(x1 - x0, 4.2, 0.36).translate((x0 + x1) / 2, 0.9, 0.18), m, true);
    b.add('tuile', new THREE.BoxGeometry(x1 - x0, 0.1, 0.62).rotateX(0.5).translate((x0 + x1) / 2, 3.08, 0.26), m, false);
  };
  const N = at(0, 0, -28, Math.PI), S = at(0, 0, 28), Ea = at(E, 0, 0, Math.PI / 2), We = at(-E, 0, 0, -Math.PI / 2);
  socle(-E, 5.7, N); socle(9.9, E, N);
  socle(-28, 8.2, Ea); socle(12.4, 28, Ea); socle(-28, -12.4, We); socle(-8.2, 28, We);
  // --- Façade principale, au sud, d'après photo : mur blanc nu, pignons au-dessus de l'acrotère ---
  b.add('chaux', new THREE.BoxGeometry(2 * E, 0.75, 0.5).translate(0, H + 0.33, -0.2), S, false);
  b.add('chaux', new THREE.BoxGeometry(2 * E, 0.16, 0.5).translate(0, H + 0.02, 0.12), S, false);
  b.add('tuile', new THREE.BoxGeometry(2 * E, 0.07, 0.5).rotateX(0.45).translate(0, H + 0.18, 0.2), S, false);
  b.add('chaux', new THREE.BoxGeometry(4.6, 8.6, 1).translate(23.7, 2.8, 0.45), S);
  // Pilastres fins sous consoles, et meurtrières.
  for (const x of [-12.5, -7.6, -0.4, 6.4, 13.2, 20]) { b.add('chaux', new THREE.BoxGeometry(0.24, 5.4, 0.14).translate(x, 2.7, 0.07), S, false); for (let k = 0; k < 3; k++) b.add('chaux', new THREE.BoxGeometry(0.34 + k * 0.2, 0.2, 0.2 + k * 0.12).translate(x, 5.4 + k * 0.2, 0.1 + k * 0.06), S, false); }
  for (const x of [-15.2, 3, 9.8, 16.6]) b.add('fer', new THREE.BoxGeometry(0.16, 1.05, 0.04).translate(x, 4, 0.02), S, false);
  // Porche sous auvent de tuiles vertes : il ouvre sur la salle de prière.
  const PX = -4, P = at(PX, 0, 28);
  for (const k of [-1, 1]) b.add('chaux', new THREE.BoxGeometry(0.35, 5.6, 2.1).translate(k * 2.05, 1.8, 1.05), P);
  b.add('chaux', new THREE.BoxGeometry(4.45, 0.5, 0.35).translate(0, 4.35, 1.92), P);
  b.add('bois', new THREE.BoxGeometry(3.8, 0.12, 1.9).translate(0, 4.5, 0.95), P, false);
  hip(b, P, -2.25, 2.25, 0.05, 2.15, 4.75, 0.85, 'vernis', 0.45);
  porteArc(b, P, 0, 0, 2.3, 2.3, 0.02, { cadre: 'chaux', h: 4.2 });
  b.add('fer', new THREE.BoxGeometry(0.04, 3.4, 0.03).translate(0, 1.7, 0.09), P, false);
  for (const k of [-1, 1]) b.add('laiton', new THREE.TorusGeometry(0.12, 0.022, 6, 18).translate(k * 0.26, 1.4, 0.12), P, false);
  b.add('lampe', new THREE.CylinderGeometry(0.11, 0.08, 0.32, 6).translate(0, 4.05, 1.1), P, false);
  // Mur d'enceinte bas, percé d'une porte en arc et coiffé de tuiles vertes.
  const MZ = 33.6, GX = -7, haut = 3, porte = horseshoe(2, -1.2, 1.4, 1.08), mur = at(0, 0, MZ);
  b.add('chaux', plate([[-18, -1.2], ...porte.map(([x, y]): P2 => [x + GX, y]), [E, -1.2], [E, haut], [-18, haut]], [], -0.2, 0.2), mur);
  b.add('chaux', archBand(horseshoe(2.16, 0, 1.4, 1.08), horseshoe(2, 0, 1.4, 1.08), 0.2, 0.25), at(GX, 0, MZ), false);
  b.box('chaux', 0.4, haut + 1.2, MZ - 28, E - 0.2, haut / 2 - 0.6, (MZ + 28) / 2);
  gable(b, undefined, -18, E, MZ - 0.25, MZ + 0.25, haut, 0.34, 'x', 'vernis'); gable(b, undefined, E - 0.45, E + 0.05, 28.9, MZ, haut, 0.34, 'z', 'vernis');
  // Bâtiment d'angle : dépendance basse, puis étage à toit vert en pavillon.
  b.box('chaux', 8, 5.7, MZ + 0.2 - 28, -22, 1.65, (MZ + 28.2) / 2); hip(b, undefined, -26, -18, 28, MZ + 0.2, 4.55, 0.9, 'vernis', 0.35);
  b.box('chaux', 7.4, 4.6, 7.6, -22.1, H + 2.1, 24); hip(b, undefined, -25.8, -18.4, 20.2, 27.8, H + 4.4, 2.1, 'vernis', 0.45);
  b.add('vernis', new THREE.BoxGeometry(7.8, 0.09, 0.6).rotateX(0.5).translate(-22.1, H + 2.5, 0), S, false);
  for (const x of [-23.4, -21]) b.add('fer', new THREE.BoxGeometry(1, 0.62, 0.04).translate(x, H + 3.4, -0.18), S, false);
  b.add('fer', new THREE.BoxGeometry(1.1, 1.3, 0.04).translate(-22.6, H + 1.2, -0.18), S, false);
  for (const x of [-24.3, -20]) { b.add('creme', archBand(shift(horseshoe(1.5, 0.75, 2, 1.1), x), shift(horseshoe(1.2, 0.75, 2, 1.1), x), 0.2, 0.28), mur, false); b.add('fer', plate(shift(horseshoe(1.2, 0.75, 2, 1.1), x), [], 0.2, 0.23), mur, false); }
  // Portes sur rue et arcs des passages.
  const arc = (m: THREE.Matrix4) => arcade(b, m, 'creme', -2.1, 2.1, 1, { y0: 0, spring: 2.5, top: 5.6, z: 0.2, t: 0.7, pile: 1.3 });
  arc(at(-7.8, 0, -28, Math.PI)); arc(at(E, 0, -10.3, Math.PI / 2)); arc(at(-E, 0, -10.3, -Math.PI / 2));
  for (const [m, x] of [[Ea, -14], [We, 14]] as const) porteArc(b, m, x, 0, 1.8, 2, 0.36, { cadre: 'creme' });
  // Petites fenêtres hautes.
  for (const m of [Ea, We]) for (let i = -5; i <= 5; i++) if (Math.abs(i) > 0) b.add('fer', new THREE.BoxGeometry(0.5, 0.8, 0.05).translate(i * 4.4, 4.7, 0.02), m, false);

  // Treize nefs sous treize toits parallèles, galeries comprises.
  for (let i = 0; i < 13; i++) { const x = (i - 6.5) * 4; if (i !== 6) gable(b, undefined, x, x + 4, 0.2, 27.8, H, 1.5, 'z'); }
  for (const [z0, z1] of [[0.2, 4], [11.4, 19.6]]) gable(b, undefined, -2, 2, z0, z1, H, 1.5, 'z');
  // La coupole du mihrab reste basse : depuis la place, seuls les pignons dépassent.
  for (const [z, h, f] of [[7.7, 3.1, 2], [23.7, 1, 1]]) { b.box('chaux', 7, h, 7, 0, H + h / 2 - 0.05, z); hip(b, undefined, -3.5, 3.5, z - 3.5, z + 3.5, H + h, f); if (h > 2) b.add('laiton', new THREE.SphereGeometry(0.22, 12, 8).translate(0, H + 5.3, z), undefined, false); }
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const x = k < 0 ? -E + i * 4 : 10 + i * 4; gable(b, undefined, x, x + 4, -20, 0, H, 1.5, 'z'); }
  gable(b, undefined, -E, 1.6, -28, -20, H, 1.8, 'x'); gable(b, undefined, 8.5, E, -28, -20, H, 1.8, 'x');

  // Cour : arcs fermés de portes cloutées, corniche, fontaine de marbre.
  b.box('dalle', 20, 0.3, 20, 0, -0.05, -10);
  const cour = (m: THREE.Matrix4, skip: number, milieu: boolean) => {
    for (let i = -2; i <= 2; i++) if (i === skip) arcade(b, m, 'creme', i * 3.9 - 1.95, i * 3.9 + 1.95, 1, { y0: 0.1, spring: 2.4, top: 5, z: 0.1, t: 0.4, pile: 1.1 });
    else porteArc(b, m, i * 3.9, 0.1, milieu && !i ? 2.7 : 2.3, milieu && !i ? 2.7 : 2.2, 0.02, { lobes: milieu && !i ? 11 : 0, cadre: 'chaux' });
    for (let k = 0; k < 3; k++) b.add(k === 1 ? 'stuc' : 'chaux', new THREE.BoxGeometry(20, 0.18, 0.2 + k * 0.16).translate(0, H - 0.75 + k * 0.18, 0.1 + k * 0.08), m, false);
    b.add('vernis', new THREE.BoxGeometry(20, 0.1, 0.75).rotateX(0.5).translate(0, H - 0.05, 0.4), m, false);
  };
  cour(at(0, 0, 0, Math.PI), 9, true); cour(at(0, 0, -20), -2, false); cour(at(-10, 0, -10.3, Math.PI / 2), 0, false); cour(at(10, 0, -10.3, -Math.PI / 2), 0, false);
  // Les passages débouchent dans la cour à la place d'un arc.
  fontaine(b, undefined, 0, -10, 1.7, 0.1);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; banc(b, undefined, Math.sin(a) * 3.6, -10 + Math.cos(a) * 3.6, a, 0.1); }

  // Minaret de brique, légèrement décalé de l'axe.
  minaretCarre(b, at(5, 0, -24), { w: 6.4, h: 24.5, bas: 10, mat: 'brique', panneau: [11.5, 19.4], frise: [20.2, 23.4], arcs: 5, lanterne: 4.6 });

  for (const z of [[-26.4, -12, -10, -8.6], [10, -12, 26.4, -8.6], [-9.5, -28.4, -6.1, -20]] as const) s.pave('dalle', [...z], 0.1);
  // Petite place au sud, ouverte sur la promenade.
  s.pave('dalle', [-44, 28, 44, 68]); s.pave('dalle', [-44, -34, -26.2, 29]); s.pave('dalle', [26.2, -34, 44, 29]); s.pave('dalle', [-26.2, -40, 26.2, -28]);
  for (const k of [-1, 1]) s.parterre(k < 0 ? [-42, 41, -14, 60] : [14, 41, 42, 60]);
  const y = (x: number, z: number) => s.sol(x, z) + 0.05;
  const arbres: [number, number, 'palmier' | 'feuillu' | 'oranger', number?][] = [];
  for (const k of [-1, 1]) {
    for (const z of [47, 56]) arbres.push([k * 18, z, 'palmier', 1]);
    for (const x of [26, 37]) for (const z of [45, 55]) arbres.push([k * x, z, 'feuillu', 0.85]);
    lampadaire(b, undefined, k * 12.5, 60, y(k * 12.5, 60));
    banc(b, undefined, k * 8, 48, 1.57, y(k * 8, 48));
  }
  // Trottoir : palmiers et candélabres de fonte verte à trois lanternes ; orangers derrière le mur.
  for (const [x, t] of [[-28.5, 1.05], [-13, 1.2], [7.6, 1.3], [28.5, 1.15]]) arbres.push([x, 37, 'palmier', t]);
  for (const [x, t] of [[3, 1.6], [6, 1.45], [17, 1.7]]) arbres.push([x, 31, 'oranger', t]);
  for (const x of [-20.5, -2.6, 18]) {
    const m = at(x, y(x, 36.2), 36.2), g = (q: THREE.BufferGeometry, dx: number, h: number, solide = false) => b.add('fonte', q.translate(dx, h, 0), m, solide);
    g(new THREE.CylinderGeometry(0.16, 0.24, 0.7, 8), 0, 0.35); g(new THREE.CylinderGeometry(0.06, 0.1, 4, 8), 0, 2.4, true); g(new THREE.SphereGeometry(0.13, 10, 8), 0, 3.5);
    for (const [dx, h] of [[-0.72, 4.1], [0, 4.65], [0.72, 4.1]]) {
      if (dx) g(new THREE.TorusGeometry(0.36, 0.035, 6, 14, Math.PI).rotateZ(Math.PI), dx / 2, h - 0.12);
      g(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), dx, h - 0.1); g(new THREE.ConeGeometry(0.24, 0.2, 6), dx, h + 0.6); g(new THREE.CylinderGeometry(0.15, 0.1, 0.06, 6), dx, h + 0.06);
      b.add('lampe', new THREE.CylinderGeometry(0.2, 0.12, 0.42, 6).translate(dx, h + 0.3, 0), m, false);
    }
  }
  return s.finish({
    zones: [[-E - 1, -29, E + 1, 34.5]], libres: [[-45, -41, 45, 30], [-45, 28, 45, 69]],
    arbres, focus: [0, 12, 0], decor: { soir: { sobre: true, sol: 0.09, feuilles: [[-44, 29, 44, 68]] } },
    plan: [[[-E, -28], [E, -28], [E, 28], [-E, 28]], [[-10, -20], [10, -20], [10, 0], [-10, 0]], [[1.8, -27.2], [8.2, -27.2], [8.2, -20.8], [1.8, -20.8]]],
    // La façade, puis les cinq portes de la cour.
    portes: [{ x: PX, y: 0.1, z: 28.9, cap: 0 }, ...[-2, -1, 0, 1, 2].map((i) => ({ x: i * 3.9, y: 0.1, z: -0.4, cap: Math.PI }))],
  });
};
