import * as THREE from 'three';
import { arcade, archBand, at, banc, fontaine, gable, hip, horseshoe, lampadaire, minaretCarre, plate, porteArc, rect } from './kit';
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
  socle(-E, 5.7, N); socle(9.9, E, N); for (const k of [-1, 1]) { const t = (a: number, c: number) => socle(Math.min(k * a, k * c), Math.max(k * a, k * c), S); t(2.6, 5.6); t(10.4, E); }
  socle(-28, 8.2, Ea); socle(12.4, 28, Ea); socle(-28, -12.4, We); socle(-8.2, 28, We);
  // Portails de la façade sud, de part et d'autre du mihrab : ils ouvrent sur la salle de prière.
  const portail = (x: number) => {
    const m = at(x, 0, 28), o = horseshoe(2.7, 0, 2.7, 1.12), o1 = horseshoe(3.3, 0, 2.75, 1.12);
    b.add('chaux', plate(rect(-2.4, -1.2, 2.4, 5.9), [horseshoe(2.7, -0.01, 2.7, 1.12)], 0.02, 1.3), m);
    b.add('stuc', plate(rect(-1.95, 0, 1.95, 5.25), [o1], 1.3, 1.36), m, false);
    b.add('creme', archBand(o1, o, 1.3, 1.44), m, false);
    b.add('zellige', plate(rect(-1.95, 5.3, 1.95, 5.7), [], 1.3, 1.37), m, false);
    hip(b, m, -2.4, 2.4, 0.05, 1.35, 6, 0.9, 'vernis', 0.45);
    b.add('bois', plate(o, [], 0.03, 0.2), m, false); b.solide(new THREE.BoxGeometry(3.2, 5, 0.3).translate(0, 2.5, 0.1), m);
    b.add('fer', new THREE.BoxGeometry(0.05, 4.2, 0.03).translate(0, 2.1, 0.21), m, false);
    for (const k of [-1, 1]) {
      b.add('laiton', new THREE.TorusGeometry(0.13, 0.025, 6, 18).translate(k * 0.3, 1.5, 0.24), m, false);
      b.add('fer', new THREE.BoxGeometry(0.05, 0.05, 0.4).translate(k * 2.15, 3.6, 1.5), m, false);
      b.add('lampe', new THREE.CylinderGeometry(0.11, 0.08, 0.34, 6).translate(k * 2.15, 3.36, 1.68), m, false);
    }
    b.add('marbre', new THREE.BoxGeometry(3.4, 0.14, 1.9).translate(0, 0.07, 1.1), m);
  };
  // Portes sur rue et arcs des passages.
  const arc = (m: THREE.Matrix4) => arcade(b, m, 'creme', -2.1, 2.1, 1, { y0: 0, spring: 2.5, top: 5.6, z: 0.2, t: 0.7, pile: 1.3 });
  arc(at(-7.8, 0, -28, Math.PI)); arc(at(E, 0, -10.3, Math.PI / 2)); arc(at(-E, 0, -10.3, -Math.PI / 2));
  for (const k of [-1, 1]) portail(k * 8);
  for (const [m, x] of [[Ea, -14], [We, 14], [S, -18], [S, 18]] as const) porteArc(b, m, x, 0, 1.8, 2, 0.36, { cadre: 'creme' });
  // Mihrab en saillie sur la rue.
  b.add('chaux', new THREE.CylinderGeometry(1.9, 1.9, 5, 8).translate(0, 2.5, 28.4)); hip(b, undefined, -1.6, 1.6, 27, 29.8, 5, 1, 'tuile', 0.3);
  // Petites fenêtres hautes.
  for (const m of [Ea, We, S]) for (let i = -5; i <= 5; i++) if (Math.abs(i) > 0) b.add('fer', new THREE.BoxGeometry(0.5, 0.8, 0.05).translate(i * 4.4, 4.7, 0.02), m, false);

  // Treize nefs sous treize toits parallèles, galeries comprises.
  for (let i = 0; i < 13; i++) { const x = (i - 6.5) * 4; if (i !== 6) gable(b, undefined, x, x + 4, 0.2, 27.8, H, 1.5, 'z'); }
  for (const [z0, z1] of [[0.2, 4], [11.4, 19.6]]) gable(b, undefined, -2, 2, z0, z1, H, 1.5, 'z');
  for (const z of [7.7, 23.7]) { b.box('chaux', 7, 3.1, 7, 0, H + 1.5, z); hip(b, undefined, -3.5, 3.5, z - 3.5, z + 3.5, H + 3.1, 2); b.add('laiton', new THREE.SphereGeometry(0.22, 12, 8).translate(0, H + 5.3, z), undefined, false); }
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
  s.pave('dalle', [-44, 29, 44, 68]); s.pave('dalle', [-44, -34, -26.2, 29]); s.pave('dalle', [26.2, -34, 44, 29]); s.pave('dalle', [-26.2, -40, 26.2, -28]);
  for (const k of [-1, 1]) s.parterre(k < 0 ? [-42, 35, -14, 60] : [14, 35, 42, 60]);
  const y = (x: number, z: number) => s.sol(x, z) + 0.05;
  const arbres: [number, number, 'palmier' | 'feuillu' | 'oranger', number?][] = [];
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) arbres.push([k * 17, 38 + i * 9.5, 'palmier', 0.95 + (i % 3) * 0.12]);
    for (const x of [26, 37]) for (const z of [41, 54]) arbres.push([k * x, z, 'feuillu', 0.85]);
    for (const z of [38, 60]) lampadaire(b, undefined, k * 12.5, z, y(k * 12.5, z));
    banc(b, undefined, k * 8, 48, 1.57, y(k * 8, 48));
  }
  return s.finish({
    zones: [[-E - 1, -29, E + 1, 30.5]], libres: [[-45, -41, 45, 30], [-45, 28, 45, 69]],
    arbres, focus: [0, 12, 0],
    plan: [[[-E, -28], [E, -28], [E, 28], [-E, 28]], [[-10, -20], [10, -20], [10, 0], [-10, 0]], [[1.8, -27.2], [8.2, -27.2], [8.2, -20.8], [1.8, -20.8]]],
    portes: [{ x: 8, y: 0.15, z: 29.6, cap: 0 }, { x: -8, y: 0.15, z: 29.6, cap: 0 }, { x: 0, y: 0.1, z: -0.4, cap: Math.PI }],
  });
};
