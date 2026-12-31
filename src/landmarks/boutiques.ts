import * as THREE from 'three';
import { rng } from '../core/math';
import { soirU, CIEL_FLOU } from './ambiance';
import { Fonte, pose, ranger, RANGE, type Pack, type V3 } from './denrees';

/** Ouverture d'une boutique : repère posé au bas de la vitre, axe z vers la rue ; largeur, hauteur, commerce, et vitre ou non. */
export interface Ouverture { m: THREE.Matrix4; l: number; h: number; genre: number; vitree: boolean }
export const GENRES = ['primeur', 'boulangerie', 'epices', 'boucherie', 'olives', 'babouches', 'poissonnerie', 'epicerie', 'dinanderie', 'tissus', 'cafe', 'librairie'] as const;

const L = 6.4, P = 4.6, H = 3.15;
const VIVES = ['#b8322a', '#d98a2b', '#2f6f8f', '#3f7a4a', '#e2c04a', '#7c3f6a', '#e6dcc8', '#c65f3a', '#24476b', '#8fae5a'];

/** Construit l'intérieur d'un commerce, éclairé une fois pour toutes par ses lampes. */
function piece(pack: Pack, genre: number) {
  const r = rng(300 + genre * 17), pc = pack.level === 'haute', chaud: V3 = genre === 6 || genre === 3 ? [1, 0.93, 0.82] : genre === 7 ? [1, 0.87, 0.68] : [1, 0.79, 0.52];
  const lampes = [[-1.9, 2.75, -1], [1.9, 2.75, -1], [0, 2.75, -2.7], [-2, 2.75, -3.6], [2, 2.75, -3.6]] as V3[], a = new THREE.Vector3();
  const f = new Fonte(pack, 2, (p, n) => {
    let l = 0.2 + 0.1 * n.y; for (const q of lampes) { a.set(...q).sub(p); const d2 = a.lengthSq(), d = Math.sqrt(d2); l += (Math.max(0, n.dot(a) / d) * 0.9 + 0.1) * (2.3 / (d2 + 0.9)); }
    // Les coins et le bas des meubles gardent leur ombre.
    l *= 0.62 + 0.38 * Math.min(1, p.y / 0.7); l *= 0.7 + 0.3 * Math.min(1, (p.z + P) / 0.5 + (Math.abs(n.z) > 0.8 ? 1 : 0)); return [l * chaud[0], l * chaud[1], l * chaud[2]];
  });
  const boite = (c: string, w: number, h: number, d: number, x: number, y: number, z: number, t?: THREE.ColorRepresentation, ry = 0) => f.add(`cube@${c}`, pose([x, y, z], [w, h, d], [0, ry, 0]), t);
  /** Mur, sol ou plafond : carreaux d'image juxtaposés, pour garder un grain fin et une lumière qui varie. */
  const paroi = (c: string, u0: number, u1: number, v0: number, v1: number, pas: number, place: (u: number, v: number) => V3, rot: V3, t?: THREE.ColorRepresentation) => { const nu = Math.round((u1 - u0) / pas), nv = Math.max(1, Math.round((v1 - v0) / pas)), du = (u1 - u0) / nu, dv = (v1 - v0) / nv; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) f.add(`plan@${c}`, pose(place(u0 + (i + 0.5) * du, v0 + (j + 0.5) * dv), [du, dv, 1], rot), t); };
  const [sol, teinteSol, mur, teinteMur] = ([['faience', '#b9a78c', 'uni', '#d9c39a'], ['faience', '#c9b48e', 'uni', '#e2c795'], ['zellige', '#d8c7a4', 'uni', '#c98f4e'], ['faience', '#c9c4ba', 'faience', '#fff'], ['zellige', '#c9b796', 'uni', '#8fa06a'], ['bois', '#c49a70', 'uni', '#dcc6a0'], ['faience', '#a9b4b8', 'faience', '#e6f1f4'], ['faience', '#c7bca6', 'uni', '#e4d8bd'], ['zellige', '#e8d9b8', 'uni', '#b9713e'], ['bois', '#a87c55', 'uni', '#e4d3b4'], ['zellige', '#d9ceb4', 'zellige', '#e9dcc0'], ['bois', '#b08258', 'uni', '#c9b48c']] as string[][])[genre];
  paroi(sol, -L / 2, L / 2, -P, 0, 0.8, (u, v) => [u, 0, v], [-Math.PI / 2, 0, 0], teinteSol);
  const plinthe = genre === 10 ? 1.3 : 0;
  if (plinthe) { paroi('zellige', -L / 2, L / 2, 0, plinthe, 0.65, (u, v) => [u, v, -P], [0, 0, 0]); for (const k of [-1, 1]) paroi('zellige', -P, 0, 0, plinthe, 0.65, (u, v) => [k * L / 2, v, u], [0, -k * Math.PI / 2, 0]); }
  const m2 = plinthe ? 'uni' : mur, t2 = plinthe ? '#dfa860' : teinteMur;
  paroi(m2, -L / 2, L / 2, plinthe, H, 0.8, (u, v) => [u, v, -P], [0, 0, 0], t2); for (const k of [-1, 1]) paroi(m2, -P, 0, plinthe, H, 0.8, (u, v) => [k * L / 2, v, u], [0, -k * Math.PI / 2, 0], t2);
  paroi('uni', -L / 2, L / 2, -P, 0, 1.1, (u, v) => [u, H, v], [Math.PI / 2, 0, 0], '#e8dcc4');
  // Lampes suspendues, très claires.
  const brille = (x: number, y: number, z: number, t = 0.13) => f.add('boule', pose([x, y, z], t), new THREE.Color(9, 7, 4.4)); for (const [x, y, z] of lampes) { boite('uni', 0.012, H - y, 0.012, x, y, z, '#201812'); brille(x, y - 0.06, z); if (genre !== 6 && genre !== 3) f.add('cone', pose([x, y - 0.02, z], [0.36, 0.17, 0.36]), genre === 8 ? '#c98a3a' : '#7a4a2a'); }
  /** Étagère : montants et planches ; rend la hauteur de chaque planche. */
  const etagere = (x: number, z: number, w: number, d: number, n: number, ry = 0, bas = 0.35, pas = 0.46, t = '#b98a5c') => { const m = pose([x, 0, z], 1, [0, ry, 0]), h = bas + (n - 1) * pas + 0.36, mis = (c: string, W: number, Hh: number, D: number, X: number, Y: number, Z: number, tt: string) => f.add(`cube@${c}`, m.clone().multiply(pose([X, Y, Z], [W, Hh, D])), tt); for (const k of [-1, 1]) mis('bois', 0.04, h, d, (k * w) / 2, 0, 0, t); mis('bois', w, h - bas + 0.1, 0.02, 0, bas - 0.1, -d / 2, '#7d5a3c'); for (let i = 0; i < n; i++) mis('bois', w, 0.03, d, 0, bas + i * pas, 0, t); return { m, y: Array.from({ length: n }, (_, i) => bas + i * pas + 0.03) }; };
  // Sur téléphone : deux fois moins de pièces, un peu plus grosses.
  const gros = new THREE.Matrix4().makeScale(...(pc ? [1, 1, 1] : [1.14, 1.14, 1.14]) as V3);
  const vrac = (nom: string, m: THREE.Matrix4, l: number, p: number, c: number, b = 0.03) => { for (const e of ranger(nom, l, p, pc ? c : 1, r, b)) { if (!pc && !/baguette|kesra/.test(nom) && r() < 0.3) continue; f.add(nom, m.clone().multiply(e.m).multiply(gros), new THREE.Color(e.v, e.v, e.v)); } };
  /** Cageot incliné plein de fruits, sur un lit de la même teinte. */
  const LIT: Record<string, string> = { pomme: '#5d1c10', orange: '#a65210', citron: '#8f7d14', lime: '#43601a', avocat: '#1d211a', grenade: '#6a1a1c', peche: '#8f4e26', oignon: '#7d4a22', oignonrouge: '#4a1830', patate: '#7d6338', tomate: '#6d120c', poire: '#6f7030', poivronr: '#6d100a', poivronv: '#1f4a16', poivronj: '#9c6c10', carotte: '#9a4a12', aubergine: '#1a0e1a', courgette: '#2c5320', kiwi: '#4d3a22', bananes: '#8f7a1c', salade: '#3a6420' };
  const cageot = (nom: string, m: THREE.Matrix4, w = 0.56, d = 0.42, t = VIVES[Math.floor(r() * 10)], c = 1) => { f.add('caisse', m.clone().multiply(pose([0, 0, 0], [w / 0.51, 0.72, d / 0.41])), t); f.add('cube', m.clone().multiply(pose([0, 0.03, 0], [w * 0.92, 0.1, d * 0.9])), LIT[nom] ?? '#6a5030'); vrac(nom, m.clone().multiply(pose([0, 0.13, 0])), w * 0.9, d * 0.88, c, 0.04); };
  const comptoir = (z: number, w: number, c: string, t: string, dessus = '#e6ddcc', x = 0) => { boite(c, w, 0.9, 0.6, x, 0, z, t); boite('uni', w + 0.08, 0.04, 0.7, x, 0.9, z, dessus); };
  const gradins = (m: THREE.Matrix4, noms: string[], larg: number, rangs = 3) => { const n = Math.floor(larg / 0.6); for (let j = 0; j < rangs; j++) for (let i = 0; i < n; i++) { const q = m.clone().multiply(pose([(i - (n - 1) / 2) * 0.6, 0.34 + j * 0.27, 0.42 - j * 0.4], 1, [0.36, 0, 0])); cageot(noms[(i + j * 3) % noms.length], q); } f.add('cube@bois', m.clone().multiply(pose([0, 0, 0.1], [larg, 0.32, 1.1])), '#7a573a'); };
  const cote = Math.PI / 2, X = L / 2;
  // Mur du fond habillé : frise de carreaux, étagère haute et objets suspendus, pour qu'aucun mur ne reste nu.
  const haute = (nom: (i: number) => [string, number, string?], z = -4.42, w = 5.6, y = 2.05) => { boite('bois', w, 0.035, 0.32, 0, y, z, '#a07a55'); for (const k of [-1, 0, 1]) boite('bois', 0.04, 0.2, 0.26, k * w * 0.4, y - 0.2, z, '#7d5a3c'); const n = Math.floor(w / 0.34); for (let i = 0; i < n; i++) { const [q, s, t] = nom(i); f.add(q, pose([-w / 2 + (i + 0.5) * (w / n), y + 0.035, z], s, [0, i * 1.7, 0]), t); } };
  const cadre = (x: number, y: number, z: number, l: number, h: number, t: string, ry = 0) => { const m = pose([x, y, z], 1, [0, ry, 0]); f.add('cube@bois', m.clone().multiply(pose([0, -0.03, 0], [l + 0.08, h + 0.06, 0.025])), '#7a5234'); f.add('cube@zellige', m.clone().multiply(pose([0, 0, 0.012], [l, h, 0.02])), t); };
  if (genre === 0 || genre === 1 || genre === 4) { paroi('zellige', -L / 2, L / 2, 0.9, 1.3, 0.4, (u, v) => [u, v, -P + 0.01], [0, 0, 0]); for (const k of [-1, 1]) { paroi('zellige', -P, 0, 0.9, 1.3, 0.4, (u, v) => [k * (L / 2 - 0.01), v, u], [0, -k * Math.PI / 2, 0]); cadre(k * (L / 2 - 0.03), 1.75, -1.3, 0.7, 0.5, '#e9dcc0', -k * Math.PI / 2); } }
  if (genre === 0) {
    haute((i) => (i % 3 === 0 ? ['panier', 1] : i % 3 === 1 ? ['caisse', 0.55, VIVES[i % 10]] : ['panier', 0.85]) as [string, number, string?]);
    gradins(pose([-1.95, 0, -2.2], 1, [0, cote * 0.82, 0]), ['orange', 'tomate', 'courgette', 'pomme', 'aubergine', 'citron', 'poivronv'], 3.1); gradins(pose([1.95, 0, -2.2], 1, [0, -cote * 0.82, 0]), ['peche', 'poivronr', 'oignon', 'poire', 'carotte', 'grenade', 'avocat'], 3.1); gradins(pose([0, 0, -3.9]), ['salade', 'orange', 'pomme', 'tomate', 'poivronj', 'citron', 'bananes'], 3.1, 4);
    for (let i = 0; i < 6; i++) f.add('bananes', pose([-1.4 + i * 0.56, 1.95 + (i % 2) * 0.12, -2.9], 1.5, [Math.PI / 2 + 0.3, i, 0]), undefined, 1);
  } else if (genre === 1) {
    comptoir(-1.75, 4.2, 'bois', '#a06c3e'); for (let i = 0; i < 4; i++) { const x = -1.55 + i * 1.03; f.add('cube@uni', pose([x, 0.94, -1.75], [0.92, 0.02, 0.52]), '#d8cdb8'); if (i === 1) f.add('gateau', pose([x, 0.97, -1.75], 1.35), undefined, 1); else if (i === 2) f.add('fraisier', pose([x, 0.97, -1.75], 1.35), undefined, 1); else vrac('croissant', pose([x, 0.965, -1.75]), 0.84, 0.46, 2); }
    for (const x of [-1.5, 1.5]) { const e = etagere(x, -4.25, 2.8, 0.55, 5, 0, 0.4, 0.48); e.y.forEach((y, j) => { const q = e.m.clone().multiply(pose([0, y, 0.02])); if (j % 2) vrac('kesra', q, 2.6, 0.5, 3); else vrac('baguette', q, 2.6, 0.54, 2, 0.02); }); }
    for (const k of [-1, 1]) { const e = etagere(k * (X - 0.3), -2.9, 1.9, 0.5, 4, -k * cote); e.y.forEach((y, j) => vrac(j % 2 ? 'croissant' : 'kesra', e.m.clone().multiply(pose([0, y, 0.02])), 1.75, 0.45, j % 2 ? 1 : 3)); }
    f.add('panier', pose([-2.3, 0.02, -0.8], 1.6), undefined, 1); for (let i = 0; i < 9; i++) f.add('baguette', pose([-2.45 + (i % 3) * 0.13, 0.35, -0.88 + Math.floor(i / 3) * 0.1], 1, [r() * 0.2, r(), Math.PI / 2 + (r() - 0.5) * 0.35]));
  } else if (genre === 2) {
    const EP = ['#c4531a', '#d99a1c', '#8d2a16', '#6d4a22', '#b6a13a', '#7c5a34', '#e0b84a', '#a33a1c', '#4f5d28', '#c9a26a'];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = -2.5 + i * 0.83 + (j % 2) * 0.2, z = -0.75 - j * 0.72, y = j * 0.2; if (j) boite('bois', 0.8, y, 0.7, x, 0, z, '#6f4c30'); f.add('sac@toile', pose([x, y, z], [0.62, 0.5, 0.62]), '#c7ab7c'); f.add('cone', pose([x, y + 0.42, z], [0.54, 0.3, 0.54]), EP[(i * 3 + j * 4) % 10]); }
    for (const [x, z, w, ry] of [[0, -4.3, 5.6, 0], [-X + 0.22, -3.2, 1.9, cote], [X - 0.22, -3.2, 1.9, -cote]]) { const e = etagere(x, z, w, 0.36, 5, ry, 0.9, 0.36); for (const y of e.y) for (let i = 0; i < Math.floor(w / 0.2); i++) { const q = e.m.clone().multiply(pose([-w / 2 + 0.13 + i * 0.2, y, 0.03])), t = EP[Math.floor(r() * 10)]; f.add('cyl', q.clone().multiply(pose([0, 0, 0], [0.15, 0.2, 0.15])), t); f.add('cyl', q.clone().multiply(pose([0, 0.2, 0], [0.13, 0.03, 0.13])), '#8a5a2c'); } }
    for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) f.add('piment', pose([-2.4 + i * 0.6 + Math.sin(k * 2) * 0.03, 2.35 - k * 0.07, -1.9 + Math.cos(k * 2) * 0.03], 1.1, [k * 2, k * 2.1, -1.1]));
  } else if (genre === 3) {
    haute((i) => (i % 2 ? ['jug_01', 0.9] : ['ceramic_pot', 0.42]) as [string, number], -4.42, 5.4, 2.5); for (const k of [-1, 1]) { cadre(k * (L / 2 - 0.03), 1.6, -1.6, 0.9, 0.6, '#ffffff', -k * Math.PI / 2); for (let i = 0; i < 4; i++) f.add('herbe', pose([k * (L / 2 - 0.25), 2.1, -2.2 - i * 0.5], 0.9, [Math.PI, 0, 0])); }
    comptoir(-1.7, 4.8, 'faience', '#fff', '#f2efe8'); for (let i = 0; i < 6; i++) { const x = -2 + i * 0.8; boite('uni', 0.7, 0.03, 0.5, x, 0.95, -1.7, '#e9ecec'); for (let k = 0; k < 9; k++) f.add('courgette', pose([x - 0.28 + (k % 9) * 0.07, 0.98, -1.7], [0.8, 0.9, 1.9], [0, cote, 0]), ['#5e1f16', '#7d3222', '#a04a34'][i % 3]); f.add('herbe', pose([x + 0.35, 0.98, -1.55], 0.6)); }
    boite('uni', 5.4, 0.04, 0.04, 0, 2.2, -3.9, '#8c9296'); for (let i = 0; i < 16; i++) for (let k = 0; k < 5; k++) f.add('courgette', pose([-2.55 + i * 0.34, 1.98 - k * 0.13, -3.9], [0.7, 0.8, 0.8], [0, r(), 1.2 + (k % 2) * 0.7]), i % 2 ? '#6d2418' : '#8a3a26'); boite('uni', 5.6, 0.9, 0.5, 0, 0, -4.2, '#d9dcda');
    // Devant : saucisses pendues, billot, citrons et bottes d'herbes ; un bandeau de zellige réchauffe les murs blancs.
    boite('uni', 4.6, 0.04, 0.04, 0, 2.15, -1.75, '#8c9296'); for (const k of [-1, 1]) boite('uni', 0.03, 1, 0.03, k * 2.2, 2.15, -1.75, '#8c9296');
    for (let i = 0; i < 12; i++) if (i % 4 !== 3) for (let k = 0; k < 5; k++) f.add('boule', pose([-2.05 + i * 0.37, 2.0 - k * 0.12, -1.75], [0.05, 0.15, 0.05], [0, 0, (k % 2 ? 1 : -1) * 0.35]), ['#b5402a', '#c25a38', '#9c3423'][i % 3]);
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) boite('zellige', 0.02, 0.5, 0.5, k * (L / 2 - 0.03), 1.0, -0.3 - i * 0.5); for (let i = 0; i < 13; i++) boite('zellige', 0.49, 0.5, 0.02, (i - 6) * 0.49, 1.0, -P + 0.04);
    for (const [x, z] of [[-2.45, -0.75], [2.45, -0.75]]) { f.add('cyl@bois', pose([x, 0, z], [0.72, 0.82, 0.72]), '#c2a27a'); f.add('panier', pose([x, 0.82, z], [1.35, 1.3, 1.6], [0, x, 0]), '#ffe9c4'); for (const e of ranger(x < 0 ? 'citron' : 'oignon', 0.44, 0.4, 2, r, 0.05)) f.add(x < 0 ? 'citron' : 'oignon', pose([x, 0.9, z], 1, [0, x, 0]).multiply(e.m)); }
  } else if (genre === 4) {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const x = -2.4 + i * 0.96, z = -1 - j * 0.95, y = 0.5 + j * 0.3, n = ['olive', 'olivenoire', 'datte'][(i + j) % 3], t = ({ olive: '#59622a', olivenoire: '#24171d', datte: '#5d3216' } as Record<string, string>)[n]; boite('bois', 0.95, y, 0.9, x, 0, z, '#7a5638'); f.add('bol', pose([x, y, z], [0.84, 0.24, 0.84]), i % 2 ? '#e4dccb' : '#3f6f8a'); f.add('boule', pose([x, y + 0.17, z], [0.74, 0.3, 0.74]), t); for (let k = 0; k < (pc ? 90 : 46); k++) { const d = Math.sqrt((k + 0.5) / (pc ? 90 : 46)) * 0.36, g = k * 2.4; f.add(n, pose([x + Math.cos(g) * d, y + 0.17 + Math.sqrt(Math.max(0, 1 - (d / 0.37) ** 2)) * 0.15, z + Math.sin(g) * d], 1.5, [r() * 6, r() * 6, r() * 6])); } }
    for (let i = 0; i < 6; i++) f.add('wooden_barrels_01', pose([-2.6 + i * 1.02, 0, -3.95], 0.95, [0, r() * 6, 0]), undefined, 1); const e = etagere(0, -4.4, 5.8, 0.3, 3, 0, 1.45, 0.42); for (const y of e.y) for (let i = 0; i < 26; i++) { f.add('cyl', pose([-2.75 + i * 0.22, y, -4.36], [0.13, 0.26, 0.13]), ['#b9a02c', '#7d8a24', '#c9b04a'][i % 3]); f.add('cyl', pose([-2.75 + i * 0.22, y + 0.26, -4.36], [0.06, 0.05, 0.06]), '#3a2a1a'); }
  } else if (genre === 5) {
    const CUIR = ['#c9882a', '#a8321f', '#e3d3ae', '#5b2f1c', '#d2682a', '#2c5a4a', '#e2b53c', '#83324e'], paire = (m: THREE.Matrix4, t: string) => { for (const k of [-1, 1]) { f.add('boule', m.clone().multiply(pose([k * 0.055, 0.032, 0], [0.095, 0.07, 0.27])), t); f.add('boule', m.clone().multiply(pose([k * 0.055, 0.05, -0.06], [0.066, 0.05, 0.13])), '#2a1a12'); } };
    for (const [x, z, w, ry] of [[0, -4.3, 5.6, 0], [-X + 0.25, -2.4, 3.6, cote], [X - 0.25, -2.4, 3.6, -cote]]) { const e = etagere(x, z, w, 0.36, 6, ry, 0.3, 0.38); e.y.forEach((y, j) => { for (let i = 0; i < Math.floor(w / 0.3); i++) paire(e.m.clone().multiply(pose([-w / 2 + 0.18 + i * 0.3, y, 0.03], 1, [0.12, 0, 0])), CUIR[(i + j * 3) % 8]); }); }
    boite('bois', 2.6, 0.5, 1, 0, 0, -1.9, '#8a5f3c'); boite('toile', 2.65, 0.02, 1.05, 0, 0.5, -1.9, '#8a2f2a'); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) paire(pose([-1.12 + i * 0.32, 0.52, -2.2 + j * 0.32]), CUIR[(i * 3 + j) % 8]);
  } else if (genre === 6) {
    for (let j = 0; j < 2; j++) { const m = pose([0, 0.55 + j * 0.42, -1.1 - j * 1.05], 1, [0.24, 0, 0]); f.add('cube@faience', pose([0, 0, -1.1 - j * 1.05], [5.6, 0.45 + j * 0.42, 0.9])); f.add('cube@uni', m.clone().multiply(pose([0, 0, 0], [5.5, 0.08, 1])), '#eef6fa'); for (let i = 0; i < 5; i++) { const q = m.clone().multiply(pose([-2.15 + i * 1.08, 0.09, 0])); vrac('poisson', q, 0.95, 0.88, 2, 0.02); f.add('citron', q.clone().multiply(pose([0.5, 0, 0.3])), undefined, 1); f.add('herbe', q.clone().multiply(pose([0.52, 0, 0], 0.8))); } }
    boite('faience', 5.6, 1, 0.5, 0, 0, -4.2); for (let i = 0; i < 5; i++) { f.add('caisse', pose([-2.2 + i * 1.1, 1, -4.2], 1.1), ['#3d7fb0', '#e8eef0'][i % 2]); vrac('poisson', pose([-2.2 + i * 1.1, 1.14, -4.2]), 0.5, 0.4, 1); }
  } else if (genre === 7) {
    for (const [x, z, w, ry] of [[0, -4.35, 6, 0], [-X + 0.24, -2.5, 3.5, cote], [X - 0.24, -2.5, 3.5, -cote]]) { const e = etagere(x, z, w, 0.4, 6, ry, 0.25, 0.42, '#d8d2c4'); for (const y of e.y) { let u = -w / 2 + 0.12; while (u < w / 2 - 0.12) { const g = Math.floor(r() * 4), t = VIVES[Math.floor(r() * 10)], t3 = VIVES[Math.floor(r() * 10)], n = 3 + Math.floor(r() * 4), l = [0.1, 0.16, 0.09, 0.2][g], hh = [0.13, 0.25, 0.3, 0.2][g]; for (let i = 0; i < n && u < w / 2 - 0.1; i++, u += l + 0.012) { const q = e.m.clone().multiply(pose([u, y, 0.04])); if (g % 2) { f.add('cube', q.clone().multiply(pose([0, 0, 0], [l, hh, 0.24])), t); f.add('cube', q.clone().multiply(pose([0, hh * 0.35, 0], [l * 1.01, hh * 0.3, 0.245])), t3); } else { f.add('cyl', q.clone().multiply(pose([0, 0, 0.04], [l, g ? hh * 0.75 : hh, l])), t); f.add('cyl', q.clone().multiply(pose([0, g ? hh * 0.75 : hh * 0.3, 0.04], g ? [l * 0.4, hh * 0.25, l * 0.4] : [l * 1.03, hh * 0.4, l * 1.03])), t3); } } u += 0.03; } } }
    comptoir(-1.5, 2, 'bois', '#9a7350', '#d9d2c2', -1.5); gradins(pose([1.6, 0, -1.5]), ['orange', 'pomme', 'citron', 'tomate', 'patate'], 1.9, 2);
  } else if (genre === 8) {
    const T: [string, number][] = [['brass_vase_03', 1.7], ['brass_pot_01', 1], ['ceramic_vase_04', 1], ['brass_vase_04', 1.8], ['antique_ceramic_vase_01', 0.8], ['brass_pot_02', 0.9], ['jug_01', 1.1], ['brass_goblets', 1.1], ['ceramic_vase_02', 1], ['metal_jug', 1]];
    for (const [x, z, w, ry] of [[0, -4.3, 5.6, 0], [-X + 0.26, -2.5, 3.3, cote], [X - 0.26, -2.5, 3.3, -cote]]) { const e = etagere(x, z, w, 0.4, 5, ry, 0.35, 0.5, '#7a4d2c'); e.y.forEach((y, j) => { const n = Math.floor(w / 0.36); for (let i = 0; i < n; i++) { const [nom, s] = T[(i * 3 + j * 7 + Math.floor(r() * 2)) % 10]; f.add(nom, e.m.clone().multiply(pose([-w / 2 + (i + 0.5) * (w / n), y, 0.02], s * 0.92, [0, r() * 6, 0])), /brass/.test(nom) ? '#ffd489' : /ceramic_vase|antique/.test(nom) && !/antique/.test(nom) ? ['#4d86b8', '#e9e2cf', '#c96f3a', '#3f8a6a'][(i + j) % 4] : undefined); } }); }
    boite('bois', 2.4, 0.55, 1, 0, 0, -1.7, '#6d4326'); boite('toile', 2.44, 0.02, 1.04, 0, 0.55, -1.7, '#7d2a24'); for (let i = 0; i < 7; i++) { const [nom, s] = T[(i * 3) % 10]; f.add(nom, pose([-1 + i * 0.33, 0.57, -1.85 + (i % 2) * 0.35], s * 1.1, [0, i, 0]), /brass/.test(nom) ? '#ffd489' : undefined, 1); }
    for (let i = 0; i < 9; i++) { const x = -2.4 + i * 0.6, y = 2.25 - (i % 3) * 0.2, z = -1 - (i % 4) * 0.5; boite('uni', 0.01, H - y, 0.01, x, y, z, '#2a1c10'); f.add('wooden_lantern_01', pose([x, y - 0.4, z], 0.95, [0, i, 0]), '#ffc070', 1); brille(x, y - 0.24, z, 0.09); }
  } else if (genre === 9) {
    for (const [x, z, w, ry] of [[0, -4.25, 5.8, 0], [-X + 0.3, -2.5, 3.4, cote]]) { const e = etagere(x, z, w, 0.5, 5, ry, 0.3, 0.5); for (const y of e.y) for (let i = 0; i < Math.floor(w / 0.42); i++) for (let k = 0; k < 6; k++) f.add('cube@toile', e.m.clone().multiply(pose([-w / 2 + 0.25 + i * 0.42 + (r() - 0.5) * 0.02, y + k * 0.062, 0.03], [0.36, 0.058, 0.42])), VIVES[Math.floor(r() * 10)]); }
    for (let i = 0; i < 11; i++) { const t = VIVES[(i * 3) % 10]; f.add('cyl@toile', pose([X - 0.35, 0, -0.8 - i * 0.32], [0.24, 1.5 + (i % 3) * 0.2, 0.24], [0, 0, 0.1]), t); }
    boite('bois', 5, 0.03, 0.03, 0, 2.35, -1.2, '#5a3a22'); for (let i = 0; i < 9; i++) { const t = VIVES[(i * 7 + 1) % 10]; for (let k = 0; k < 4; k++) f.add('cube@toile', pose([-2.2 + i * 0.55 + (k - 1.5) * 0.1, 1.05, -1.2 + (k % 2) * 0.035], [0.105, 1.3, 0.03]), t); f.add('cube', pose([-2.2 + i * 0.55, 1.12, -1.19], [0.42, 0.06, 0.06]), '#e0b04a'); }
    boite('bois', 2, 0.85, 0.8, 0, 0, -2.5, '#8d6340'); for (let k = 0; k < 7; k++) boite('toile', 0.7, 0.05, 0.6, -0.5, 0.85 + k * 0.052, -2.5, VIVES[(k * 3) % 10]);
  } else if (genre === 10) {
    const table = (x: number, z: number) => { f.add('cyl@uni', pose([x, 0.7, z], [0.7, 0.035, 0.7]), '#d8cdb8'); f.add('cyl', pose([x, 0, z], [0.07, 0.7, 0.07]), '#2a2420'); f.add('cyl', pose([x, 0, z], [0.42, 0.03, 0.42]), '#2a2420'); f.add('brass_pot_01', pose([x, 0.735, z], 0.62, [0, x * 9, 0]), '#ffd489', 1); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; f.add('cyl', pose([x + Math.cos(a) * 0.22, 0.735, z + Math.sin(a) * 0.22], [0.055, 0.085, 0.055]), '#7a4a1c'); f.add('cyl@bois', pose([x + Math.cos(a) * 0.62, 0.43, z + Math.sin(a) * 0.62], [0.36, 0.05, 0.36]), '#a8703e'); f.add('cyl', pose([x + Math.cos(a) * 0.62, 0, z + Math.sin(a) * 0.62], [0.06, 0.43, 0.06]), '#2a2420'); } };
    for (const [x, z] of [[-2.1, -1], [0, -1.2], [2.1, -1], [-2.2, -2.7], [2.2, -2.7]]) table(x, z);
    comptoir(-3.6, 3.4, 'zellige', '#fff', '#5a3a24'); for (const nom of ['gateau', 'fraisier']) f.add(nom, pose([nom === 'gateau' ? -1.1 : -0.6, 0.94, -3.55], 1.1), undefined, 1); vrac('croissant', pose([0.4, 0.94, -3.55]), 0.8, 0.4, 2); f.add('metal_jug', pose([1.2, 0.94, -3.6], 1.2), undefined, 1); const e = etagere(0, -4.42, 4, 0.28, 3, 0, 1.4, 0.42, '#6d4326'); e.y.forEach((y, j) => { for (let i = 0; i < 18; i++) f.add('cyl', pose([-1.85 + i * 0.215, y, -4.38], j ? [0.09, 0.24, 0.09] : [0.08, 0.1, 0.08]), j ? VIVES[(i * 3 + j) % 10] : '#d9c9a8'); });
    for (const k of [-1, 1]) f.add('potted_plant_02', pose([k * 2.8, 0.35, -4.1], 1.3, [0, k, 0]), undefined, 1); for (const k of [-1, 1]) f.add('planter_pot_clay', pose([k * 2.8, 0, -4.1], 1.7), undefined, 1);
  } else {
    for (const [x, z, w, ry] of [[0, -4.35, 6, 0], [-X + 0.22, -2.5, 3.6, cote], [X - 0.22, -2.5, 3.6, -cote]]) { const e = etagere(x, z, w, 0.3, 7, ry, 0.2, 0.37, '#8a5f3c'); for (const y of e.y) { let u = -w / 2 + 0.05; while (u < w / 2 - 0.06) { const l = 0.025 + r() * 0.03, hh = 0.21 + r() * 0.08; f.add('cube', e.m.clone().multiply(pose([u, y, 0.03], [l, hh, 0.17])), VIVES[Math.floor(r() * 10)]); u += l + 0.003; } } }
    for (const x of [-1.3, 1.3]) { boite('bois', 1.8, 0.7, 0.9, x, 0, -1.7, '#94683f'); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2 + ((i + j) % 4); k++) boite('uni', 0.22, 0.035, 0.3, x - 0.7 + i * 0.35, 0.7 + k * 0.036, -1.9 + j * 0.4, VIVES[(i * 3 + j + k) % 10], (r() - 0.5) * 0.25); }
  }
  return f.finir();
}

const pieces = new Map<number, THREE.BufferGeometry>();
/** Intérieurs en volume derrière les vitrines. La pièce est dessinée en vraie perspective, mais tassée contre la vitre : le mur, lui, n'a pas besoin d'être percé. */
export class Boutiques {
  readonly groupe = new THREE.Group();
  private readonly lots: { m: THREE.InstancedMesh; l: Ouverture[] }[] = []; private readonly u = { uForce: { value: 1 } }; private readonly mat: THREE.MeshBasicMaterial;
  constructor(private readonly pack: Pack, ouvertures: Ouverture[]) {
    this.groupe.name = 'boutiques';
    this.mat = new THREE.MeshBasicMaterial({ map: pack.image, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, fog: false });
    this.mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, soirU);
      s.vertexShader = 'attribute vec3 aOuv; varying vec3 vLoc, vOuv; varying vec3 vOeil; varying vec3 vNorR;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { mat4 A = modelMatrix * instanceMatrix; mat3 R = mat3(A); vLoc = position; vOuv = aOuv; vOeil = transpose(R) * (cameraPosition - A[3].xyz); vNorR = R[2];
          vec3 n = mat3(viewMatrix) * R[2], q = (viewMatrix * vec4(A[3].xyz + R[2] * .12, 1.)).xyz; float d = -dot(n, q);
          float zp = -projectionMatrix[2][2] * gl_Position.w - projectionMatrix[3][2] / max(d, .001) * (n.x * gl_Position.x / projectionMatrix[0][0] + n.y * gl_Position.y / projectionMatrix[1][1] - n.z * gl_Position.w);
          gl_Position.z = mix(zp, gl_Position.z, .022); if (vOeil.z < .13) gl_Position = vec4(0., 0., -2., 1.); }`);
      s.fragmentShader = `varying vec3 vLoc, vOuv, vOeil, vNorR; uniform float uForce, uTour; uniform vec3 uNord; uniform sampler2D uFlou;\n${CIEL_FLOU}\n` + s.fragmentShader.replace('#include <clipping_planes_fragment>', `
        vec3 vueP = vLoc - vOeil; vec2 surP = vOeil.xy + vueP.xy * (vOeil.z / max(vOeil.z - vLoc.z, .0001)); float bordP = min(vOuv.x - abs(surP.x), min(surP.y, vOuv.y - surP.y)); if (bordP < 0.) discard;`)
        .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb * uForce;
        { float haut = vOuv.y - surP.y; diffuseColor.rgb *= mix(.45, 1., smoothstep(0., .3, haut)); diffuseColor.rgb = min(diffuseColor.rgb, vec3(3.2));
          if (vOuv.z > .5) { vec3 v = normalize(vueP); float F = .035 + .55 * pow(1. - abs(v.z), 4.); vec3 axeR = vec3(vNorR.z, 0., -vNorR.x), w = axeR * v.x + vec3(0., v.y, 0.) - vNorR * v.z; diffuseColor.rgb = diffuseColor.rgb * (1. - F) + mix(uNord * .2, min(flouR(w, 1.), vec3(1.)), smoothstep(-.03, .1, w.y)) * F;
            float mont = abs(mod(surP.x + vOuv.x, vOuv.x * 2. / max(1., floor(vOuv.x * 2. / 1.5 + .5)))), pas = vOuv.x * 2. / max(1., floor(vOuv.x * 2. / 1.5 + .5)); bordP = min(bordP, min(mont, pas - mont) + .012);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .08, .07) * uNord * (.6 + .5 * smoothstep(0., .04, bordP)), smoothstep(.045, .037, bordP)); } }`);
    };
    this.mat.customProgramCacheKey = () => 'boutiques';
    // Un commerce par image : l'arrivée ne se fige pas le temps de tous les remplir.
    for (const genre of new Set(ouvertures.map((o) => o.genre))) this.file.push(() => {
      const l = ouvertures.filter((o) => o.genre === genre); if (!pieces.has(genre)) pieces.set(genre, piece(pack, genre));
      const g = new THREE.BufferGeometry(), src = pieces.get(genre)!; for (const [k, a] of Object.entries(src.attributes)) g.setAttribute(k, a); g.setIndex(src.index); g.setAttribute('aOuv', new THREE.InstancedBufferAttribute(new Float32Array(l.length * 3), 3));
      const m = new THREE.InstancedMesh(g, this.mat, l.length); m.count = 0; m.frustumCulled = false; this.lots.push({ m, l }); this.groupe.add(m);
    });
  }
  private readonly file: (() => void)[] = []; private readonly cone = new THREE.Frustum(); private cle = '';
  /** Ne garde que les boutiques proches et à l'écran : au-delà, la photo de la vitrine suffit. */
  suivre(oeil: THREE.Vector3, force: number, cam: THREE.Camera) {
    this.u.uForce.value = force; this.groupe.visible = force > 0.02; if (!this.groupe.visible) return; const suite = this.file.shift(); if (suite) { suite(); this.cle = '?'; }
    const monde = this.groupe.matrixWorld, portee = this.pack.level === 'haute' ? 34 : 20, v = new THREE.Vector3(), z = new THREE.Vector3(), s = new THREE.Sphere();
    cam.updateMatrixWorld(); this.cone.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let cle = '';
    const vus = this.lots.map(({ l }) => l.filter((o, i) => {
      v.setFromMatrixPosition(o.m).applyMatrix4(monde); if (v.distanceToSquared(oeil) > portee * portee) return false;
      z.setFromMatrixColumn(o.m, 2).transformDirection(monde); if (z.dot(s.center.copy(cam.position).sub(v)) < 0.13) return false;
      s.center.copy(v).setY(v.y + o.h / 2); s.radius = Math.hypot(o.l, o.h) / 2; if (!this.cone.intersectsSphere(s)) return false; cle += o.genre * 100 + i + ' '; return true;
    }));
    if (cle === this.cle) return; this.cle = cle;
    this.lots.forEach(({ m }, k) => { const a = m.geometry.getAttribute('aOuv') as THREE.InstancedBufferAttribute; vus[k].forEach((o, n) => { m.setMatrixAt(n, o.m); a.setXYZ(n, o.l / 2, o.h, o.vitree ? 1 : 0); }); m.count = vus[k].length; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = a.needsUpdate = true; });
  }
}
export { RANGE };
