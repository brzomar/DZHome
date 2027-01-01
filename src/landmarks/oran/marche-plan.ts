import * as THREE from 'three';
import { rng } from '../../core/math';
import { pose, profil, ranger, type V3 } from '../denrees';
import { at } from '../kit';

/** Celui qui pose les marchandises : vraies formes en mode réaliste, formes simples sinon. */
export interface Etalagiste {
  /** Deux fois plus de pièces. */
  riche: boolean;
  piece(nom: string, m: THREE.Matrix4, teinte?: THREE.ColorRepresentation, force?: number): void;
  objet(nom: string, m: THREE.Matrix4, teinte?: THREE.ColorRepresentation, niveau?: 0 | 1 | 2): void;
  ardoise(nom: string, m: THREE.Matrix4): void;
}

type Sorte = 'bacs' | 'vrac' | 'herbes' | 'olives' | 'oeufs' | 'poulet' | 'poisson' | 'epicerie' | 'beignets' | 'barquettes' | 'sacs';
type Cont = 'noire' | 'bleue' | 'verte' | 'rouge' | 'carton' | 'bois' | 'nu';
export type Toile = 'rose' | 'rouge' | 'orange' | 'jaune';
/** Un étal : position le long de la rue, longueur, ce qu'il vend, et la bâche qui le couvre. */
export interface Stand { x: number; l: number; sorte: Sorte; noms?: string[]; cont?: Cont; nappe?: string; bache?: Toile; /** Armature sans toile. */ nue?: boolean; lampes?: number; /** Petit étal de l'autre côté du passage. */ droite?: boolean }

/** La rue, relevée sur une promenade filmée : une rangée serrée sous les bâches, et quelques étals en face. */
export const STANDS: Stand[] = [
  { x: 33.4, l: 2.9, sorte: 'beignets', nappe: '#e4dcc9', lampes: 2 },
  { x: 30.1, l: 3, sorte: 'herbes', nappe: '#2a2228', nue: true },
  { x: 26.7, l: 3.2, sorte: 'bacs', noms: ['poire', 'peche', 'datte', 'poire', 'raisinrouge', 'peche'], cont: 'noire', bache: 'rose', lampes: 2 },
  { x: 23.3, l: 3, sorte: 'bacs', noms: ['raisinrouge', 'raisinrouge', 'raisinblanc', 'raisinnoir'], cont: 'noire', bache: 'rose' },
  { x: 20, l: 3, sorte: 'vrac', noms: ['raisinrouge', 'raisinnoir'], nappe: '#d9d2c4', nue: true },
  { x: 16.6, l: 3.3, sorte: 'bacs', noms: ['clementine', 'orange', 'clementine', 'clementine'], cont: 'carton', bache: 'rose', lampes: 1 },
  { x: 13.2, l: 3, sorte: 'oeufs', nappe: '#b9a37a', bache: 'rose' },
  { x: 7.8, l: 3.2, sorte: 'vrac', noms: ['haricot', 'salade', 'tomate'], nappe: '#cfc4ae' },
  { x: 4.4, l: 3, sorte: 'bacs', noms: ['tomate', 'poivronv', 'courgette', 'poivronr', 'aubergine', 'piment'], cont: 'noire', bache: 'rouge', lampes: 2 },
  { x: 1, l: 3.2, sorte: 'vrac', noms: ['bananes', 'pomme', 'raisinrouge'], nappe: '#e6e0d3' },
  { x: -2.6, l: 2.9, sorte: 'olives', nappe: '#7d1420', bache: 'rouge', lampes: 7 },
  { x: -6.1, l: 3.1, sorte: 'olives', nappe: '#1b1a1c', bache: 'orange', lampes: 8 },
  { x: -9.7, l: 2.8, sorte: 'poulet', bache: 'rouge', lampes: 2 },
  { x: -13.1, l: 3.1, sorte: 'bacs', noms: ['clementine', 'clementine', 'pomme', 'clementine'], cont: 'bleue', bache: 'rose', lampes: 2 },
  { x: -16.5, l: 3.1, sorte: 'bacs', noms: ['raisinblanc', 'raisinblanc', 'pomme', 'raisinrouge'], cont: 'noire', bache: 'rose', lampes: 2 },
  { x: -19.9, l: 2.9, sorte: 'vrac', noms: ['patate', 'patate'] },
  { x: -23.2, l: 3, sorte: 'bacs', noms: ['citron', 'piment', 'courgette', 'grenade', 'citron', 'carotte'], cont: 'noire', bache: 'rouge', lampes: 1 },
  { x: -28, l: 3.3, sorte: 'bacs', noms: ['orange', 'orange', 'pomme', 'orange'], cont: 'bleue', bache: 'rose' },
  { x: -31.4, l: 3, sorte: 'vrac', noms: ['patate', 'carotte', 'aubergine'], nappe: '#8c7a58' },
  { x: -34.7, l: 3, sorte: 'bacs', noms: ['datte', 'figue', 'datte', 'peche'], cont: 'carton', nappe: '#d9a320', bache: 'rose', lampes: 4 },
  { x: -38.6, l: 3.1, sorte: 'poisson' }, { x: -42, l: 2.6, sorte: 'poisson' },
  // En face, contre les boutiques.
  { x: 33.2, l: 2.4, sorte: 'bacs', noms: ['grenade', 'citron', 'pomme'], cont: 'bois', droite: true, bache: 'rouge', lampes: 1 }, { x: 28.6, l: 2.6, sorte: 'sacs', droite: true }, { x: 9.3, l: 2.5, sorte: 'vrac', noms: ['oignon', 'patate'], nappe: '#6d6048', droite: true }, { x: -3.2, l: 2.4, sorte: 'bacs', noms: ['poivronv', 'piment', 'tomate'], cont: 'noire', droite: true, bache: 'rose', lampes: 1 }, { x: -28.6, l: 2.4, sorte: 'bacs', noms: ['peche', 'poire', 'raisinblanc'], cont: 'bleue', droite: true, bache: 'rose', lampes: 1 }, { x: -38.6, l: 2.6, sorte: 'beignets', nappe: '#e4dcc9', droite: true }, { x: 15, l: 2.4, sorte: 'bacs', noms: ['tomate', 'salade', 'courgette'], cont: 'verte', droite: true }, { x: 2.4, l: 2.6, sorte: 'vrac', noms: ['salade', 'salade'], nappe: '#b8ad98', droite: true },
  { x: -20.6, l: 2.5, sorte: 'bacs', noms: ['ail', 'lime', 'ail'], cont: 'bleue', droite: true }, { x: -23.4, l: 2.4, sorte: 'barquettes', nappe: '#e6e0d3', droite: true }, { x: -33, l: 4.2, sorte: 'epicerie', droite: true },
];
/** Profondeur des étals, et milieu de chaque rangée. */
export const PROF = 2.1, PROF_D = 1.3, RANG = 1.15, RANG_D = -3.35;
/** Repère d'un étal : au sol, axe z vers le client. */
export const repere = (s: Stand) => (s.droite ? at(s.x, 0.08, RANG_D, 0) : at(s.x, 0.08, RANG, Math.PI));

const teinte = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b);
/** Marchandises tirées d'une autre : forme, teinte, taille, étirement. */
const DERIVES: Record<string, [string, THREE.Color, number, V3?]> = {
  clementine: ['orange', teinte(1.05, 0.92, 0.9), 0.82], haricot: ['courgette', teinte(1.5, 1.7, 1.1), 0.55, [1.15, 0.5, 0.55]], figue: ['datte', teinte(1.5, 1.2, 0.9), 1.25, [0.9, 1.1, 1.2]],
};
/** Petites pièces semées sur un tas : forme, teinte, taille. */
const SEMIS: Record<string, [string, THREE.Color, number, number?]> = {
  ail: ['boule', teinte(0.86, 0.78, 0.68), 0.05, 0.42], raisinrouge: ['olivenoire', teinte(3.6, 1.15, 2.1), 1.5], raisinnoir: ['olivenoire', teinte(1.7, 0.8, 1.9), 1.5], raisinblanc: ['olive', teinte(1.75, 1.75, 1.3), 1.5], datte: ['datte', teinte(1.1, 1, 0.9), 1.25], fraise: ['litchi', teinte(1.5, 0.35, 0.3), 1], escargot: ['olivenoire', teinte(3, 2.5, 1.9), 1.6],
  olivejaune: ['olive', teinte(1.75, 1.55, 0.7), 1.7], oliveverte: ['olive', teinte(1.2, 1.25, 0.9), 1.7], olivenoire: ['olivenoire', teinte(0.8, 0.8, 0.8), 1.7], oliverose: ['olive', teinte(2.3, 0.28, 2.6), 1.7], oliveviolette: ['olivenoire', teinte(3, 1.5, 1.9), 1.7],
};
/** Fond des bacs, de la couleur de ce qu'ils portent : on ne voit jamais le vide entre deux fruits. */
const LIT: Record<string, string> = { pomme: '#5d1c10', orange: '#a65210', clementine: '#a24a0e', citron: '#8f7d14', lime: '#43601a', grenade: '#6a1a1c', peche: '#8f4e26', oignon: '#7d4a22', ail: '#a89a86', patate: '#7d6338', tomate: '#6d120c', poire: '#8a7a2c', poivronr: '#6d100a', poivronv: '#1f4a16', carotte: '#9a4a12', aubergine: '#1a0e1a', courgette: '#2c5320', haricot: '#3f6a20', piment: '#70130c', bananes: '#8f7a1c', salade: '#3a6420', herbe: '#1f3a14', datte: '#5d3216', figue: '#5a3a1e', raisinrouge: '#4a1830', raisinnoir: '#22142c', raisinblanc: '#7d8030', fraise: '#7a120e', escargot: '#3a2c1e', olivejaune: '#8a7a1c', oliveverte: '#59622a', olivenoire: '#15100f', oliverose: '#a0144a', oliveviolette: '#4a2430', poisson: '#7f939c' };
const CAISSE: Record<string, string> = { noire: '#1f2224', bleue: '#1d4fa8', verte: '#1f7a3c', rouge: '#b3261c', jaune: '#d8b21c' };
const EMBALLAGES = ['#c8201c', '#e6b81e', '#1c4fa0', '#e8e4da', '#2b8a3e', '#d8641c', '#7a2a7a', '#f2d9c0', '#1f9ab0'];
const ACIER = '#b9bdbc';

/** Dresse tout le marché, étal par étal. */
export function dresser(e: Etalagiste, devantures: { m: THREE.Matrix4; genre: number; w: number }[]) {
  const r = rng(77), R = e.riche, x = (m: THREE.Matrix4, ...l: THREE.Matrix4[]) => l.reduce((a, b) => a.multiply(b), m.clone());
  /** Reflet de la bâche sur ce qu'elle abrite. */
  let reflet = teinte(1, 1, 1);
  const c = new THREE.Color(), piece = (nom: string, m: THREE.Matrix4, t: THREE.ColorRepresentation = '#fff', v = 1) => e.piece(nom, m, c.set(t).clone().multiply(reflet), v);
  const boite = (m: THREE.Matrix4, mat: string, w: number, h: number, d: number, X: number, Y: number, Z: number, t?: string) => e.objet(`cube@${mat}`, x(m, pose([X, Y, Z], [w, h, d])), t);
  const caisse = (m: THREE.Matrix4, t: string, w = 0.53, d = 0.43, h = 0.26) => e.piece('caisse', x(m, pose([0, 0, 0], [w / 0.53, h / 0.26, d / 0.43])), t);
  /** Colonne de caisses vides ou pleines, un peu de travers. */
  const pile = (m: THREE.Matrix4, n: number, t: string, t2 = t) => { for (let i = 0; i < n; i++) caisse(x(m, pose([(r() - 0.5) * 0.04, i * 0.225, (r() - 0.5) * 0.04], 1, [0, (r() - 0.5) * 0.08, 0])), i % 3 === 2 ? t2 : t); };
  const carton = (m: THREE.Matrix4, w: number, h: number, d: number, t: string, bande?: string) => { boite(m, 'uni', w, h, d, 0, 0, 0, t); if (bande) { boite(m, 'uni', w * 1.004, h * 0.42, d * 1.004, 0, h * 0.3, 0, bande); boite(m, 'uni', w * 0.5, h * 0.2, d * 1.01, 0, h * 0.42, 0, '#e8e2d2'); } boite(m, 'uni', 0.05, 0.004, d, 0, h, 0, '#cdb48a'); };
  /** Tas : un noyau de la bonne couleur, puis les pièces sur le dessus. */
  const noyau = (nom: string, m: THREE.Matrix4, l: number, p: number, H: number, fond: number) => { const t = LIT[nom] ?? '#5a4630'; boite(m, 'uni', l, fond, p, 0, 0, 0, t); e.objet('tas', x(m, pose([0, fond - 0.002, 0], [l, H, p])), t); };
  const tas = (nom: string, m: THREE.Matrix4, l: number, p: number, H: number, fond = 0.02, dense = 1) => {
    noyau(nom, m, l, p, H, fond); const s = SEMIS[nom];
    if (s) {
      const n = Math.round((R ? 1350 : 480) * l * p * dense * (s[3] ?? 1)), nx = Math.max(3, Math.round(Math.sqrt((n * l) / p))), nz = Math.max(3, Math.round(n / nx)), grappe = /^raisin/.test(nom), k = R ? 1.1 : 1.35, bord = nom === 'ail' ? 0.88 : 0.97;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const u = ((i + 0.5 + (j % 2) * 0.4 + (r() - 0.5) * 0.5) / nx) * 2 - 1, v = ((j + 0.5 + (r() - 0.5) * 0.5) / nz) * 2 - 1; if (Math.abs(u) > 1 || Math.abs(v) > 1) continue;
        const bosse = grappe ? Math.abs(Math.sin(u * l * 15) * Math.cos(v * p * 13 + u * 3)) * 0.035 : 0, h = H * profil(u, v);
        piece(s[0], x(m, pose([(u * l * bord) / 2, fond + h + bosse - 0.004, (v * p * bord) / 2], s[2] * k * (0.88 + r() * 0.26), [r() * 6.3, r() * 6.3, r() * 6.3])), s[1], (0.72 + r() * 0.42) * (grappe ? 0.7 + bosse * 12 : 1));
      }
      return;
    }
    const [de, t, k, et] = DERIVES[nom] ?? [nom, teinte(1, 1, 1), 1];
    for (const q of ranger(de, l / k, p / k, R && (H < 0.1 || /patate|carotte|aubergine|haricot|oignon/.test(nom)) ? 2 : 1, r, H / k)) piece(de, x(m, pose([0, fond, 0], k), q.m, et ? pose([0, 0, 0], et) : pose([0, 0, 0])), t, q.v);
  };
  const ardoise = (nom: string, m: THREE.Matrix4) => e.ardoise(nom === 'clementine' ? 'clementine' : nom, m);
  /** Bac plein : caisse ajourée, carton ouvert garni de papier rose, ou cagette de bois. */
  const bac = (nom: string, m: THREE.Matrix4, w: number, d: number, cont: Cont, H = 0.07) => {
    if (cont === 'carton') { for (const k of [-1, 1]) { boite(m, 'uni', w, 0.15, 0.014, 0, 0, (k * d) / 2, '#b98f5c'); boite(m, 'uni', 0.014, 0.15, d, (k * w) / 2, 0, 0, '#a97f4e'); } boite(m, 'uni', w * 0.97, 0.155, 0.02, 0, 0.01, d / 2 - 0.014, '#e9a9b0'); }
    else if (cont === 'bois') { for (const k of [-1, 1]) for (const h of [0, 0.085]) { boite(m, 'bois', w, 0.07, 0.016, 0, h, (k * d) / 2, '#d8b98a'); boite(m, 'bois', 0.016, 0.07, d, (k * w) / 2, h, 0, '#cba877'); } }
    else if (cont !== 'nu') caisse(m, CAISSE[cont], w, d, 0.17);
    tas(nom, m, w * 0.93, d * 0.91, H, cont === 'nu' ? 0.01 : 0.1);
  };
  /** Balance de marchand : socle rouge, plateau d'acier cabossé. */
  const balance = (m: THREE.Matrix4) => { boite(m, 'uni', 0.3, 0.09, 0.34, 0, 0, 0, r() < 0.5 ? '#a8231b' : '#5d6468'); boite(m, 'uni', 0.24, 0.035, 0.03, 0, 0.03, 0.172, '#10201a'); e.objet('cyl', x(m, pose([0, 0.09, -0.02], [0.05, 0.05, 0.05])), ACIER); e.objet('bol', x(m, pose([0, 0.13, -0.02], [0.4, 0.06, 0.36])), ACIER); };
  const sachet = (m: THREE.Matrix4, t: string) => { for (let k = 0; k < 3; k++) e.objet('boule', x(m, pose([(k - 1) * 0.05, 0.03, (r() - 0.5) * 0.07], [0.16, 0.08 + r() * 0.05, 0.14], [0, r() * 3, 0.2])), t); };
  /** Plateau sur tréteaux, à peine penché vers le client ; rend le repère du dessus. */
  const table = (m: THREE.Matrix4, l: number, p: number, h: number, nappe: string | undefined, pente = 0.13) => {
    const q = x(m, pose([0, h, 0], 1, [pente, 0, 0])); boite(q, 'bois', l, 0.04, p, 0, -0.04, 0, '#8a6a48');
    if (nappe) { boite(q, 'uni', l + 0.04, 0.008, p + 0.04, 0, 0, 0, nappe); const av = h - Math.sin(pente) * (p / 2); e.objet('jupe', x(m, pose([0, 0.1, p / 2 + 0.012], [l + 0.06, av - 0.1, 0.045])), nappe); for (const k of [-1, 1]) e.objet('jupe', x(m, pose([k * (l / 2 + 0.014), 0.1, 0], [p + 0.03, h - 0.1 - Math.sin(pente) * (p / 2) * 0.9, 0.04], [0, (k * Math.PI) / 2, 0])), nappe); }
    else { for (const k of [-1, 1]) for (const z of [-1, 1]) { boite(x(m, pose([k * (l / 2 - 0.2), 0, z * (p / 2 - 0.2)], 1, [0, 0, k * 0.13])), 'bois', 0.055, h - 0.04 - z * Math.sin(pente) * (p / 2 - 0.2), 0.055, 0, 0, 0, '#6f5236'); } boite(m, 'bois', l - 0.5, 0.05, 0.05, 0, 0.3, p / 2 - 0.2, '#6f5236'); }
    return q;
  };
  /** Réserve glissée sous l'étal. */
  const reserve = (m: THREE.Matrix4, l: number, p: number, n: number) => { const T = ['#1f2224', '#1f2224', '#1d4fa8', '#1f7a3c', '#d8b21c', '#1f2224']; for (let i = 0; i < Math.floor((l - 0.3) / 0.58); i++) { const X = -l / 2 + 0.45 + i * 0.58; if ((i + n) % 4 === 3) { carton(x(m, pose([X, 0, p / 2 - 0.34])), 0.46, 0.3, 0.36, '#b08a58', EMBALLAGES[(i * 2 + n) % 9]); carton(x(m, pose([X + 0.02, 0.3, p / 2 - 0.33])), 0.44, 0.26, 0.35, '#a98350', EMBALLAGES[(i * 2 + n) % 9]); } else pile(x(m, pose([X, 0, p / 2 - 0.32])), 2, T[(i + n) % 6], T[(i + n * 2) % 6]); } };
  const MOUNDS = ['olivejaune', 'olivenoire', 'oliveviolette', 'oliveverte', 'oliverose', 'olivejaune', 'oliveverte', 'olivejaune', 'olivenoire', 'olivejaune', 'oliverose', 'oliveverte'];
  const poulet = (m: THREE.Matrix4) => { const t = ['#e9b48c', '#e3a780', '#efc19c'][Math.floor(r() * 3)], b = (p: V3, s: V3, ro: V3 = [0, 0, 0]) => piece('boule', x(m, pose(p, s, ro)), t, 0.9 + r() * 0.15); b([0, 0.055, 0], [0.16, 0.115, 0.21]); b([0, 0.085, -0.03], [0.12, 0.09, 0.14]); for (const k of [-1, 1]) { b([k * 0.06, 0.055, 0.09], [0.07, 0.07, 0.14], [0.35, k * 0.25, 0]); b([k * 0.085, 0.06, -0.04], [0.04, 0.045, 0.11], [0, k * 0.5, 0]); } };
  /** Petites boîtes de l'épicerie, serrées en paliers. */
  const palier = (m: THREE.Matrix4, w: number, d: number, n: number) => { let u = -w / 2; while (u < w / 2 - 0.08) { const k = Math.floor(r() * 3), l = k === 2 ? 0.098 : 0.1 + r() * 0.14, h = 0.05 + r() * 0.1, t = EMBALLAGES[Math.floor(r() * 9)], t2 = EMBALLAGES[(n + Math.floor(r() * 4)) % 9]; for (let j = 0; j < 3; j++) { const q = x(m, pose([u + l / 2, 0, (j - 1) * (d / 3)], 1, [0, (r() - 0.5) * 0.12, 0])); if (k === 2) { e.objet('cyl', x(q, pose([0, 0, 0], [l * 0.9, h, l * 0.9])), t); e.objet('cyl', x(q, pose([0, h, 0], [l * 0.94, 0.012, l * 0.94])), t2); } else { boite(q, 'uni', l * 0.94, h, d / 3 - 0.015, 0, 0, 0, t); boite(q, 'uni', l * 0.7, 0.003, d / 5, 0, h, 0, t2); } } u += l + 0.008; } };

  STANDS.forEach((s, i) => {
    const m = repere(s), p = s.droite ? PROF_D : PROF, { l } = s, noms = s.noms ?? []; reflet = s.bache === 'rose' ? teinte(1.1, 0.84, 0.88) : s.bache ? teinte(1.07, 0.88, 0.84) : teinte(1, 1, 1);
    if (s.sorte === 'bacs') {
      const q = table(m, l, p, 0.82, s.nappe, 0.2), n = Math.floor(l / 0.6), k = s.droite ? 2 : 4, w = l / n - 0.02, d = p / k - 0.02;
      for (let j = 0; j < k; j++) for (let a = 0; a < n; a++) { const nom = noms[(Math.floor((a * 2) / 3) + Math.floor(j / 2) * 2 + (j % 2)) % noms.length], g = x(q, pose([(a - (n - 1) / 2) * (l / n), 0.01, (j - (k - 1) / 2) * (p / k)], 1, [0, (r() - 0.5) * 0.03, 0])); bac(nom, g, w, d, s.cont ?? 'noire'); if ((a * 3 + j * 5 + i) % 9 === 0) ardoise(nom, x(g, pose([0, 0.34, -0.08], 1, [-0.3, 0, 0]))); }
      if (!s.nappe) reserve(m, l, p, i); pile(x(m, pose([l / 2 - 0.1, 0, p / 2 + 0.3])), 3 + (i % 2), CAISSE.noire, [CAISSE.bleue, CAISSE.verte][i % 2]); balance(x(m, pose([l / 2 - 0.1, 0.96, p / 2 + 0.3], 1, [0, 0.2, 0])).multiply(pose([0, (3 + (i % 2)) * 0.225 - 0.93, 0])));
    } else if (s.sorte === 'vrac') {
      const q = table(m, l, p, 0.84, s.nappe, 0.1), n = noms.length, L = l / n;
      noms.forEach((nom, a) => { const X = (a - (n - 1) / 2) * L, feuille = nom === 'salade'; tas(nom, x(q, pose([X, 0.008, -0.1], 1, [0, (r() - 0.5) * 0.06, 0])), L * 0.9, p * 0.78, feuille ? 0.14 : 0.2, 0.01); for (let k = 0; k < (feuille ? 0 : 5); k++) { const [de, t, z] = DERIVES[nom] ?? [nom, teinte(1, 1, 1), 1]; if (!SEMIS[nom]) piece(de, x(q, pose([X + (r() - 0.5) * L * 0.9, 0.01, p / 2 - 0.05 - r() * 0.14], z, [0, r() * 6, 0])), t); } if (a % 2 === 0) ardoise(nom, x(q, pose([X + 0.1, 0.4, 0.1], 1, [-0.2, 0, 0]))); });
      if (!s.nappe || i % 2) reserve(m, l, p, i + 1); balance(x(q, pose([l / 2 - 0.25, 0.01, p / 2 - 0.22]))); sachet(x(q, pose([-l / 2 + 0.22, 0.01, p / 2 - 0.16])), '#2a5fc0');
    } else if (s.sorte === 'herbes') {
      const q = table(m, l, p, 0.72, s.nappe, 0.08); noyau('herbe', q, l * 0.96, p * 0.9, 0.16, 0.02); const n = R ? 64 : 34;
      for (let k = 0; k < n; k++) { const a = k * 2.4, d = Math.sqrt((k + 0.5) / n), X = Math.cos(a) * d * l * 0.47, Z = Math.sin(a) * d * p * 0.44; piece('herbe', x(q, pose([X, 0.12 + 0.2 * (1 - d * d), Z], 1.25 + r() * 0.5, [(r() - 0.5) * 1.1, r() * 6.3, (r() - 0.5) * 1.1])), teinte(0.85, 1 + (k % 3) * 0.1, 0.7), 0.75 + r() * 0.35); }
      for (let k = 0; k < 9; k++) piece('courgette', x(q, pose([-l / 2 + 0.2 + k * 0.05, 0.08 + (k % 2) * 0.03, p / 2 - 0.2], [2.4, 0.6, 0.7], [0, Math.PI / 2 + (r() - 0.5) * 0.3, 0])), teinte(2.6, 2.4, 2.6)); sachet(x(q, pose([0.3, 0.16, p / 2 - 0.25], 1.6)), '#5a2aa0'); sachet(x(q, pose([0.75, 0.12, p / 2 - 0.2], 1.3)), '#1f5fc8'); reserve(m, l, p, i);
    } else if (s.sorte === 'olives') {
      // Comptoir à jupe : un damier de tas dans leurs plateaux d'acier, qui montent vers le marchand.
      const q = table(m, l, p, 0.98, s.nappe, 0.2), nx = 4, nz = 3, w = (l - 0.06) / nx, d = (p - 0.06) / nz; for (const k of [-1, 1]) { boite(q, 'uni', l + 0.07, 0.07, 0.03, 0, -0.01, k * (p / 2 + 0.02), ACIER); boite(q, 'uni', 0.03, 0.07, p + 0.05, k * (l / 2 + 0.025), -0.01, 0, ACIER); }
      for (let j = 0; j < nz; j++) for (let a = 0; a < nx; a++) { const nom = MOUNDS[(a + j * 5 + i * 3) % 12], g = x(q, pose([(a - 1.5) * w, 0.012, (j - 1) * d])); for (const k of [-1, 1]) { boite(g, 'uni', w, 0.055, 0.008, 0, 0, (k * d) / 2, ACIER); boite(g, 'uni', 0.008, 0.055, d, (k * w) / 2, 0, 0, ACIER); } tas(nom, g, w * 0.97, d * 0.97, 0.15, 0.03, 1); }
    } else if (s.sorte === 'oeufs') {
      const q = table(m, l, p, 0.84, s.nappe, 0.08); for (let a = 0; a < 5; a++) for (let j = 0; j < 3; j++) { const h = 2 + ((a + j) % 3), g = x(q, pose([(a - 2) * 0.56, 0.01, (j - 1) * 0.6])); for (let k = 0; k < h; k++) boite(g, 'uni', 0.5, 0.045, 0.5, 0, k * 0.055, 0, k % 2 ? '#8d8a80' : '#a19d92'); for (let u = 0; u < 6; u++) for (let v = 0; v < 6; v++) piece('boule', x(g, pose([(u - 2.5) * 0.08, h * 0.055 + 0.012, (v - 2.5) * 0.08], [0.045, 0.058, 0.045])), (a + j) % 2 ? '#e0b489' : '#f0e6d6', 0.9 + r() * 0.12); } reserve(m, l, p, i);
      for (let k = 0; k < 14; k++) piece('courgette', x(m, pose([l / 2 + 0.1 - (k % 7) * 0.05, 0.5 + Math.floor(k / 7) * 0.05, p / 2 + 0.25], [3, 0.8, 0.8], [0, Math.PI / 2, 0])), teinte(2.4, 2.5, 2.2)); pile(x(m, pose([l / 2 - 0.05, 0, p / 2 + 0.28])), 2, CAISSE.verte);
    } else if (s.sorte === 'poulet') {
      // Vitrine réfrigérée : socle rouge, plateau blanc, volailles en rang.
      boite(m, 'uni', l, 0.62, p * 0.78, 0, 0.12, 0, '#a51d1a'); boite(m, 'uni', l + 0.03, 0.05, p * 0.8, 0, 0.74, 0, ACIER); boite(m, 'uni', l, 0.5, 0.12, 0, 0.79, -p * 0.36, '#d9dcdb'); const q = x(m, pose([0, 0.84, 0.08], 1, [0.16, 0, 0])); boite(q, 'uni', l - 0.06, 0.02, p * 0.66, 0, 0, 0, '#e6ecec');
      for (let j = 0; j < 4; j++) for (let a = 0; a < 9; a++) { const g = x(q, pose([(a - 4) * 0.29, 0.02, (j - 1.5) * 0.33])); if (j < 3 || a % 3) poulet(g); else piece('herbe', x(g, pose([0, 0.02, 0], 0.7))); } for (let k = 0; k < 18; k++) piece('courgette', x(q, pose([-1.2 + k * 0.07, 0.03, 0.62], [1, 0.7, 0.8], [0, Math.PI / 2, 0])), teinte(2.6, 0.55, 0.9));
    } else if (s.sorte === 'poisson') {
      // Caisses de bois posées bas, à même la rue.
      for (let j = 0; j < 2; j++) for (let a = 0; a < 3; a++) { const g = x(m, pose([(a - 1) * (l / 3), 0, (j - 0.5) * 0.98])), g2 = x(g, pose([0, 0.4, 0], 1, [0.1, 0, 0])), w = l / 3 - 0.04; boite(g, 'bois', w - 0.08, 0.36, 0.8, 0, 0, 0, '#8d6f4b'); for (const k of [-1, 1]) { boite(g2, 'bois', w, 0.15, 0.022, 0, 0, k * 0.47, '#c49d68'); boite(g2, 'bois', 0.022, 0.15, 0.94, (k * w) / 2, 0, 0, '#b88f5b'); } const rose = (a + j) % 3 === 2; boite(g2, 'uni', w * 0.96, 0.07, 0.92, 0, 0.01, 0, rose ? '#a8736a' : LIT.poisson); for (let k = 0; k < (R ? 96 : 44); k++) piece('poisson', x(g2, pose([(r() - 0.5) * w * 0.72, 0.075 + r() * 0.06, (r() - 0.5) * 0.76], (rose ? 0.85 : 0.95) + r() * 0.3, [(r() - 0.5) * 0.5 + 1.35, r() < 0.8 ? (r() - 0.5) * 0.9 : r() * 6, 0])), rose ? teinte(1.45, 0.82, 0.72) : teinte(0.92, 1, 1.1), 0.75 + r() * 0.4); } balance(x(m, pose([l / 2 - 0.1, 0.42, -p / 2 + 0.05]))); pile(x(m, pose([l / 2 - 0.1, 0, -p / 2 + 0.05])), 2, CAISSE.bleue);
    } else if (s.sorte === 'epicerie') {
      for (let j = 0; j < 4; j++) { const y = 0.45 + j * 0.2, z = p / 2 - 0.2 - j * 0.33; boite(m, 'uni', l, y, 0.34, 0, 0, z, j ? '#b79a6c' : '#8c949a'); for (let a = 0; a < 4; a++) palier(x(m, pose([(a - 1.5) * (l / 4), y, z], 1, [0.1, 0, 0])), l / 4 - 0.02, 0.33, i + a + j); } for (let a = 0; a < 3; a++) carton(x(m, pose([-l / 2 + 0.4 + a * 0.75, 0, p / 2 + 0.2])), 0.6, 0.26, 0.36, '#b08a58', EMBALLAGES[a * 2]);
    } else if (s.sorte === 'beignets') {
      const q = table(m, l, p, 0.86, s.nappe, 0.1); boite(q, 'uni', 1.28, 0.05, 0.98, -0.72, 0.005, 0.3, '#d81f78'); tas('escargot', x(q, pose([-0.72, 0.02, 0.3])), 1.18, 0.9, 0.08, 0.045);
      for (let a = 0; a < 5; a++) for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) piece('kesra', x(q, pose([0.18 + a * 0.26, 0.02 + k * 0.032, -0.7 + j * 0.3], [0.85, 0.95, 0.85], [0, r() * 6, 0])), teinte(1.15, 0.9, 0.62), 0.85 + r() * 0.25); for (let a = 0; a < 3; a++) for (let k = 0; k < 4; k++) piece('kesra', x(q, pose([-1.05 + a * 0.45, 0.02 + k * 0.05, -0.55], 1.5, [0, r() * 6, 0])), teinte(1.15, 0.95, 0.7), 0.9 + r() * 0.15); reserve(m, l, p, i); balance(x(q, pose([0.6, 0.01, 0.7])));
    } else if (s.sorte === 'barquettes') {
      const q = table(m, l, p, 0.8, s.nappe, 0.2); for (let a = 0; a < 8; a++) for (let j = 0; j < 4; j++) { const g = x(q, pose([(a - 3.5) * 0.29, 0.01, (j - 1.5) * 0.3], 1, [0, (r() - 0.5) * 0.2, 0])); for (const k of [-1, 1]) { boite(g, 'uni', 0.24, 0.075, 0.006, 0, 0, k * 0.11, '#dfe6e6'); boite(g, 'uni', 0.006, 0.075, 0.22, k * 0.12, 0, 0, '#dfe6e6'); } boite(g, 'uni', 0.22, 0.04, 0.2, 0, 0, 0, LIT.fraise); for (let k = 0; k < (R ? 19 : 10); k++) piece('litchi', x(g, pose([((k % 5) - 2) * 0.042, 0.05 + r() * 0.02, (Math.floor(k / 5) - 1.5) * 0.05], 1.15, [r() * 6, r() * 6, 0])), teinte(1.7, 0.3, 0.3), 0.85 + r() * 0.3); } reserve(m, l, p, i); sachet(x(m, pose([l / 2, 0.8, 0.4], 1.5)), '#1f5fc8');
    } else {
      const G = ['#d8b65a', '#c9793a', '#e6d9b4', '#8a5a34', '#5d6a34', '#e0c488', '#b8863f', '#efe6cf']; for (let j = 0; j < 2; j++) for (let a = 0; a < 4; a++) { const g = x(m, pose([(a - 1.5) * 0.62, 0, 0.36 - j * 0.62])); e.objet('sac@toile', x(g, pose([0, 0, 0], [0.56, 0.42 + j * 0.24, 0.56], [0, a, 0])), '#e2dccd'); e.objet('boule', x(g, pose([0, 0.38 + j * 0.24, 0], [0.5, 0.12, 0.5])), G[a + j * 4]); boite(x(g, pose([0.05, 0.5 + j * 0.24, 0], 1, [-0.4, 0, 0])), 'uni', 0.16, 0.11, 0.008, 0, 0, 0, '#1b1d1c'); }
    }
  });

  // --- Ce qui déborde des boutiques, adossé à la vitrine ---------------------
  reflet = teinte(1, 1, 1);
  const libre = (m: THREE.Matrix4) => !STANDS.some((s) => s.droite && m.elements[14] < 0 && Math.abs(s.x - m.elements[12]) < s.l / 2 + 1.1);
  devantures.forEach(({ m, genre, w }, i) => {
    if (!libre(m)) return; const l = Math.min(2.5, w - 0.4);
    if (genre === 1) { for (const k of [-1, 1]) boite(m, 'bois', 0.05, 1.75, 0.5, k * 1.1, 0, 0.36, '#8a6a48'); for (let j = 0; j < 4; j++) { const y = 0.3 + j * 0.42; boite(m, 'bois', 2.2, 0.03, 0.5, 0, y, 0.36, '#b99a70'); for (const q of ranger(['baguette', 'kesra', 'croissant', 'kesra'][j], 2.1, 0.46, j % 2 ? 3 : 2, r, 0.01)) piece(['baguette', 'kesra', 'croissant', 'kesra'][j], x(m, pose([0, y + 0.03, 0.38]), q.m), '#fff', q.v); } }
    else if (genre === 2 || genre === 4) { const G = ['#c9531a', '#dfa01c', '#8f2814', '#bba339', '#e6d9b4', '#a5371a', '#4f5d28', '#cda56d']; for (let j = 0; j < 2; j++) for (let q = 0; q < 4; q++) { const g = x(m, pose([(q - 1.5) * 0.62, 0, 0.92 - j * 0.58])); e.objet('sac@toile', x(g, pose([0, 0, 0], [0.55, 0.44 + j * 0.24, 0.55])), '#ddd5c2'); e.objet('cone', x(g, pose([0, 0.38 + j * 0.24, 0], [0.49, 0.2, 0.49])), G[(q * 3 + j + i) % 8], 0); } }
    else if (genre === 5) { // cordonnier et bazar : balais, seaux et cabas à carreaux
      for (let k = 0; k < 16; k++) { const a = k * 2.4, t = ['#e03a8a', '#2f9a3c', '#2a6fd0', '#e6c81e', '#d8401c'][k % 5], g = x(m, pose([-0.75 + Math.cos(a) * 0.1, 0.12, 0.6 + Math.sin(a) * 0.1], 1, [Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16])); e.objet('cyl', x(g, pose([0, 0, 0], [0.024, 1.15, 0.024])), t); boite(g, 'uni', 0.28, 0.1, 0.07, 0, 1.15, 0, ['#2f9a3c', '#e03a8a', '#e6c81e', '#2a6fd0'][k % 4]); } e.objet('bol', x(m, pose([-0.75, 0, 0.6], [0.5, 0.42, 0.5])), '#8d9296');
      for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { const g = x(m, pose([0.25 + k * 0.48, j * 0.36, 0.5], 1, [0, (r() - 0.5) * 0.3, 0])), T = ['#2c5aa8', '#c23a4a', '#2f8a5a']; boite(g, 'toile', 0.44, 0.34, 0.3, 0, 0, 0, '#e4ded0'); for (let u = 0; u < 4; u++) { boite(g, 'toile', 0.035, 0.342, 0.303, -0.165 + u * 0.11, 0, 0, T[(k + j) % 3]); boite(g, 'toile', 0.443, 0.03, 0.302, 0, 0.04 + u * 0.085, 0, T[(k + j) % 3]); } } }
    else if (genre === 6) { // poissons dans leurs bacs bleus, sur deux gradins de ciment
      for (let j = 0; j < 2; j++) { boite(m, 'uni', l, 0.5 + j * 0.24, 0.48, 0, 0, 0.86 - j * 0.46, '#8f8b82'); for (let q = 0; q < 4; q++) { const g = x(m, pose([(q - 1.5) * (l / 4), 0.5 + j * 0.24, 0.86 - j * 0.46], 1, [0.2, 0, 0])), W = l / 4 - 0.03; boite(g, 'uni', W, 0.02, 0.45, 0, 0, 0, '#1a4cae'); for (const k of [-1, 1]) { boite(g, 'uni', W, 0.085, 0.014, 0, 0, k * 0.22, j && q === 1 ? '#b3261c' : '#1a4cae'); boite(g, 'uni', 0.014, 0.085, 0.45, (k * W) / 2, 0, 0, j && q === 1 ? '#b3261c' : '#1a4cae'); } for (let k = 0; k < (R ? 30 : 16); k++) piece('poisson', x(g, pose([(r() - 0.5) * W * 0.6, 0.04 + r() * 0.05, (r() - 0.5) * 0.34], 0.95, [1.4, (r() - 0.5) * 1.2, 0])), q % 2 ? teinte(1.3, 0.95, 0.9) : teinte(1, 1.05, 1.1), 0.85 + r() * 0.3); } } }
    else if (genre === 7) { for (let j = 0; j < 3; j++) { const y = 0.38 + j * 0.22, z = 0.95 - j * 0.3; boite(m, 'uni', l, y, 0.3, 0, 0, z, '#a98b60'); for (let a = 0; a < 3; a++) palier(x(m, pose([(a - 1) * (l / 3), y, z])), l / 3 - 0.02, 0.28, i + a + j); } }
    else if (genre === 3) { boite(m, 'uni', l, 0.6, 0.8, 0, 0.1, 0.55, '#a51d1a'); boite(m, 'uni', l + 0.03, 0.04, 0.84, 0, 0.7, 0.55, ACIER); const q = x(m, pose([0, 0.75, 0.55], 1, [0.18, 0, 0])); boite(q, 'uni', l - 0.06, 0.015, 0.72, 0, 0, 0, '#e6ecec'); for (let a = 0; a < 8; a++) poulet(x(q, pose([(a - 3.5) * 0.29, 0.015, -0.15]))); for (let k = 0; k < 30; k++) piece('courgette', x(q, pose([-1.05 + k * 0.072, 0.02, 0.2], [1, 0.75, 0.9], [0, Math.PI / 2, 0])), k % 15 < 8 ? teinte(2.6, 0.55, 0.9) : teinte(2.1, 0.4, 0.6)); }
    else { const N = [['tomate', 'orange', 'courgette', 'pomme'], ['grenade', 'poivronv', 'citron', 'carotte']][i % 2], n = Math.floor(l / 0.6); for (let j = 0; j < 2; j++) for (let a = 0; a < n; a++) { const X = (a - (n - 1) / 2) * 0.6; pile(x(m, pose([X, 0, 0.84 - j * 0.45])), 1 + j, CAISSE.noire, CAISSE.verte); bac(N[(a + j * 2) % 4], x(m, pose([X, 0.235 * (1 + j), 0.84 - j * 0.45], 1, [0.16, 0, 0])), 0.56, 0.43, (['noire', 'bois', 'bleue'] as Cont[])[(a + j + i) % 3]); } }
  });

  // --- Entre les étals et au pied des murs : caisses vides, cartons, déchets --
  for (const [X, Z, n, t, t2] of [[35.3, 2.2, 5, 'noire', 'noire'], [28.4, 2.9, 4, 'verte', 'noire'], [18.2, 2.9, 5, 'noire', 'bleue'], [10.9, 1.1, 6, 'noire', 'noire'], [10.3, 1.7, 4, 'verte', 'jaune'], [5.9, 2.9, 4, 'bleue', 'noire'], [-0.9, 2.8, 5, 'noire', 'verte'], [-11.4, 2.7, 4, 'bleue', 'noire'], [-21.6, 2.7, 5, 'jaune', 'noire'], [-25.6, 0.9, 6, 'noire', 'noire'], [-25.9, 1.6, 4, 'jaune', 'jaune'], [-29.8, 2.8, 4, 'jaune', 'noire'], [-36.6, 2.4, 5, 'bleue', 'noire'], [21.5, -4.75, 7, 'noire', 'noire'], [20.9, -4.8, 5, 'noire', 'verte'], [-26.3, -4.8, 5, 'jaune', 'noire'], [-29.3, -4.8, 4, 'noire', 'rouge']] as [number, number, number, string, string][]) pile(at(X, 0.08, Z, (r() - 0.5) * 0.3), n, CAISSE[t], CAISSE[t2]);
  for (let i = 0; i < 12; i++) { const X = 34 - i * 6.4, m = at(X + r(), 0.08, 2.95 + r() * 0.25, r() * 0.6); carton(m, 0.5, 0.32, 0.38, '#a98350', EMBALLAGES[i % 9]); if (i % 2) carton(x(m, pose([0.03, 0.32, 0], 1, [0, 0.15, 0])), 0.46, 0.28, 0.36, '#b18c5a', EMBALLAGES[(i * 4 + 1) % 9]); }
  for (let i = 0; i < (R ? 90 : 45); i++) { const X = 36 - r() * 80, Z = -3.6 + r() * 4.2, m = pose([X, 0.085, Z], 1, [0, r() * 6.3, 0]); if (i % 3 === 0) piece('salade', x(m, pose([0, 0, 0], [0.45 + r() * 0.3, 0.14, 0.4])), teinte(0.9, 1, 0.6), 0.8); else if (i % 3 === 1) piece('herbe', x(m, pose([0, 0.01, 0], [0.5, 0.12, 0.5])), teinte(0.9, 0.95, 0.6), 0.7); else boite(m, 'uni', 0.1 + r() * 0.24, 0.005, 0.08 + r() * 0.16, 0, 0, 0, ['#d9d4c6', '#a98350', '#e2a9ba', '#c9c6bd', '#2a5fc0'][i % 5]); }
}
