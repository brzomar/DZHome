import * as THREE from 'three';
import { archBand, at, Builder, horseshoe, type Materials, type P2, plate, ribs, shift } from '../landmarks/kit';
import { banquette, lambris, portail, vasque } from '../landmarks/palais';
import type { Interior } from './types';

const Y = -600, X = 6.2, D = 12.4, H = 6.4, PI = Math.PI, L0 = 1.62 + 0.26;

/** Salle d'apparat du palais d'El Mechouar : stuc ciselé du lambris au plafond, zellige à rosaces, vasque au centre et alcôves. */
export function apparat(mats: Materials): Interior {
  const b = new Builder(mats), A = 3.1;
  b.box('rosace', X * 2 + A * 2 + 1, 0.4, D + A + 1, 0, -0.2, (D + A) / 2);
  // --- Murs percés d'un grand arc et de deux petits, devant une alcôve ---------------
  const mur = (m: THREE.Matrix4, W: number, petits: number) => {
    const g = (w: number) => horseshoe(w, 0, 2.95, 1.12), p = (w: number, x: number) => shift(horseshoe(w, 0, 2.3, 1.14), x), xs = petits ? [-petits, petits] : [];
    const trous = [p(1.45, 0).map(([x, y]): P2 => [x, y]), ...xs.map((x) => p(1.45, x))]; trous[0] = g(3.5);
    const ouvertures: [number, number][] = [[-1.75, 1.75], ...xs.map((x): [number, number] => [x - 0.725, x + 0.725])].sort((a, c) => a[0] - c[0]) as [number, number][];
    // Contour passant par les pieds des arcs : le mur repose sur ses piles.
    const bas: P2[] = [[-W, 0], ...[...trous].sort((a, c) => a[0][0] - c[0][0]).flatMap((t) => t), [W, 0], [W, H], [-W, H]];
    b.add('gypse', plate(bas, [], -0.62, 0), m);
    for (const [w, x, e, y] of [[3.5, 0, 0.42, 2.95], ...xs.map((x) => [1.45, x, 0.24, 2.3])] as [number, number, number, number][]) {
      const a = (l: number) => shift(horseshoe(l, y, y, y > 2.5 ? 1.12 : 1.14).slice(1, -1), x);
      b.add('chaux', archBand(a(w), a(w - 0.05), -0.63, 0.015), m, false);
      for (const z of [0, -0.62]) { b.add('chaux', archBand(a(w + 0.1), a(w), z ? z - 0.05 : z, z ? z : 0.05), m, false); b.add('stuc', archBand(a(w + e), a(w + 0.1), z ? z - 0.03 : z, z ? z : 0.03), m, false); }
      // Coussinets blancs sous la naissance, et cadre rectangulaire.
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) b.add('chaux', new THREE.BoxGeometry(0.1 + i * 0.05, 0.1, 0.66).translate(x + k * (w / 2 - 0.01), y - 0.27 + i * 0.1, -0.31), m, false);
      const top = y + w * 0.62 + e * 0.5 + 0.2, l = w / 2 + e * 0.5 + 0.12;
      if (top < H - 0.3) b.add('chaux', ribs([[[x - l, L0], [x - l, top], [x + l, top], [x + l, L0]], [[x - l - 0.16, L0], [x - l - 0.16, top + 0.16], [x + l + 0.16, top + 0.16], [x + l + 0.16, L0]]], 0.045, 0, 0.045), m, false);
    }
    let x = -W; for (const [a, c] of [...ouvertures, [W, W]]) { lambris(b, m, x, a, 0, 0); lambris(b, m.clone().multiply(at(0, 0, -0.62, PI)), -a, -x, 0, 0); x = c; }
    // Embrasures des piles.
    for (const [a, c] of ouvertures) { lambris(b, m.clone().multiply(at(a, 0, 0, PI / 2)), 0, 0.62, 0, -0.01); lambris(b, m.clone().multiply(at(c, 0, -0.62, -PI / 2)), 0, 0.62, 0, -0.01); }
  };
  const S = at(0, 0, D, PI), E = at(X, 0, D / 2, -PI / 2), O = at(-X, 0, D / 2, PI / 2);
  mur(S, X, 4.05); mur(E, D / 2, 4.05); mur(O, D / 2, 4.05);
  // Fonds : murs pleins et lambris des alcôves, avec leurs retours.
  const plein = (m: THREE.Matrix4, W: number, h = H) => { b.add('gypse', new THREE.BoxGeometry(W * 2, h, 0.3).translate(0, h / 2, -0.15), m); };
  for (const [m, W] of [[S, X], [E, D / 2], [O, D / 2]] as [THREE.Matrix4, number][]) {
    const f = m.clone().multiply(at(0, 0, -0.62 - A)); plein(f, W, 5.9);
    for (const k of [-1, 1]) { const r = m.clone().multiply(k > 0 ? at(W, 0, -0.62 - A / 2, -PI / 2) : at(-W, 0, -0.62 - A / 2, PI / 2)); plein(r, A / 2, 5.9); lambris(b, r, -A / 2, A / 2, 0, 0); }
    b.add('boisRouge', new THREE.BoxGeometry(W * 2, 0.1, A).translate(0, 5.8, -0.62 - A / 2), m, false);
    for (let i = 0; i <= 10; i++) b.add('brun', new THREE.BoxGeometry(0.1, 0.12, A).translate(-W + (i * W) / 5, 5.7, -0.62 - A / 2), m, false);
    if (m === S) { lambris(b, f, -W, -0.95, 0, 0); lambris(b, f, 0.95, W, 0, 0); portail(b, f, 0, 0, 1.7, 2.1, 0.02); }
    else { lambris(b, f, -W, W, 0, 0); banquette(b, f, 0, 0, 0.4, 2.4); }
    // Bandeaux de stuc plus serré, au-dessus du lambris et sous le plafond.
    for (const [y, h] of [[2.9, 0.5]]) for (const z of [0.012]) b.add('stuc', new THREE.PlaneGeometry(W * 2, h).translate(0, y, z), f, false);
    b.add('stuc', new THREE.PlaneGeometry(W * 2, 0.5).translate(0, H - 0.45, 0.02), m, false); for (const y of [H - 0.72, H - 0.18]) b.add('chaux', new THREE.BoxGeometry(W * 2, 0.06, 0.08).translate(0, y, 0.02), m, false);
  }
  // Mur de la porte, au nord.
  const N = at(0, 0, 0); plein(N, X); lambris(b, N, -X, -1.35, 0, 0); lambris(b, N, 1.35, X, 0, 0); portail(b, N, 0, 0, 2.3, 2.4, 0.02, { ouverte: true });
  b.add('jour', plate(horseshoe(2.3, 0, 2.4, 1.12), [], 0.01, 0.03), N, false); b.add('stuc', new THREE.PlaneGeometry(X * 2, 0.5).translate(0, H - 0.45, 0.02), N, false);
  for (const k of [-1, 1]) b.add('boisRouge', new THREE.BoxGeometry(1.1, 3.05, 0.07).translate(0.55, 1.53, 0).rotateY(-1.25).scale(k, 1, 1).translate(k * 1.2, 0, 0.12), N, false);
  // Fenestrons à claustra, en haut du mur de la porte.
  for (const x of [-3.9, -2.9, 2.9, 3.9]) { const a = shift(horseshoe(0.6, 4.3, 4.9, 1.12), x); b.add('claustra', plate(a, [], 0.01, 0.03), N, false); b.add('chaux', archBand(shift(horseshoe(0.78, 4.3, 4.9, 1.12), x), a, 0, 0.07), N, false); const l: P2[][] = []; for (let i = -2; i <= 2; i++) l.push([[x + i * 0.12, 4.3], [x + i * 0.12, 5.2]]); for (let j = 1; j < 7; j++) l.push([[x - 0.3, 4.3 + j * 0.13], [x + 0.3, 4.3 + j * 0.13]]); b.add('chaux', ribs(l, 0.035, 0.02, 0.05), N, false); }

  // --- Plafond de bois peint : caissons étoilés ------------------------------------------
  b.box('boisRouge', X * 2, 0.12, D, 0, H + 0.2, D / 2, false);
  const pl = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, H + 0.13, D / 2), etoiles: P2[][] = [], q = 1.55;
  for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) for (const a0 of [0, PI / 4]) etoiles.push(Array.from({ length: 5 }, (_, k): P2 => [(i + 0.5) * q + Math.cos(a0 + (k * PI) / 2) * q * 0.5, (j + 0.5) * q + Math.sin(a0 + (k * PI) / 2) * q * 0.5]));
  b.add('or', ribs(etoiles, 0.05, 0, 0.05), pl, false); for (let i = -4; i <= 4; i++) { b.box('brun', 0.1, 0.14, D, i * q, H + 0.08, D / 2, false); b.box('brun', X * 2, 0.14, 0.1, 0, H + 0.08, D / 2 + i * q, false); }

  // --- Sol : carré de zellige, anneaux et vasque godronnée ---------------------------------
  const C = D / 2, disque = (mat: 'zellige' | 'turquoise' | 'quadrille' | 'chaux', r0: number, r1: number, y: number) => b.add(mat, new THREE.RingGeometry(r0, r1, 64).rotateX(-PI / 2).translate(0, y, C), undefined, false);
  b.add('zellige', new THREE.PlaneGeometry(5.6, 5.6).rotateX(-PI / 2).translate(0, 0.006, C), undefined, false);
  for (const r of [0, PI / 2]) for (const k of [-1, 1]) b.add('turquoise', new THREE.BoxGeometry(5.72, 0.012, 0.09).translate(0, 0.006, k * 2.82).rotateY(r).translate(0, 0, C), undefined, false);
  disque('turquoise', 1.9, 1.98, 0.012); disque('quadrille', 1.32, 1.9, 0.011); disque('turquoise', 1.22, 1.32, 0.016); disque('chaux', 0, 1.22, 0.009); disque('zellige', 0.62, 1.05, 0.013);
  vasque(b, undefined, 0, 0, C, 0.72, 0.16); b.solide(new THREE.CylinderGeometry(0.7, 0.7, 1.2, 12).translate(0, 0.6, C));

  const { group, vertices } = b.build();
  group.position.y = Y; for (let i = 1; i < vertices.length; i += 3) vertices[i] += Y;
  group.traverse((o) => { o.castShadow = false; });
  const lampe = (c: string, f: number, x: number, y: number, z: number, d: number) => { const l = new THREE.PointLight(c, f, d, 1.6); l.position.set(x, y, z); group.add(l); };
  lampe('#fff1da', 11, 0, 4.6, C, 16); lampe('#e6eeff', 4, 0, 3.6, 1.6, 12); for (const [x, z] of [[0, D + 2], [-X - 2, C], [X + 2, C]]) lampe('#ffdcae', 5, x, 3.6, z, 9);
  return {
    titre: 'Salle d’apparat', note: 'Stuc ciselé et zellige, autour de la vasque', group, vertices,
    seuils: [{ arrivee: new THREE.Vector3(0, Y + 0.05, 2.4), cap: 0, sortie: new THREE.Vector3(0, Y, 0.7), texte: 'Sortir dans le patio' }],
    air: { brume: '#2f2a26', pres: 14, loin: 60, ciel: '#f6f1e8', sol: '#8a7a66', force: 0.55, reflets: 0.2 },
  };
}
