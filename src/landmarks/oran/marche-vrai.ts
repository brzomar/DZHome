import * as THREE from 'three';
import { rng } from '../../core/math';
import { Etalage, pose, ranger, type Pack, type V3 } from '../denrees';

export interface Etal { m: THREE.Matrix4; g: string; i: number }
export interface Devanture { m: THREE.Matrix4; genre: number; w: number }

const VIVES = ['#b3342b', '#2f6ea3', '#3c7d4c', '#e4dfd2', '#d9a02c', '#28323c'];
/** Fond de cageot, de la couleur de ce qu'il porte : on ne voit jamais le vide entre deux fruits. */
const LIT: Record<string, string> = { pomme: '#5d1c10', orange: '#a65210', citron: '#8f7d14', lime: '#43601a', avocat: '#1d211a', grenade: '#6a1a1c', kiwi: '#4d3a22', peche: '#8f4e26', oignon: '#7d4a22', oignonrouge: '#4a1830', patate: '#7d6338', patatedouce: '#5a3030', tomate: '#6d120c', poire: '#6f7030', litchi: '#7c3038', poivronr: '#6d100a', poivronv: '#1f4a16', poivronj: '#9c6c10', carotte: '#9a4a12', aubergine: '#1a0e1a', courgette: '#2c5320', piment: '#70130c', bananes: '#8f7a1c', salade: '#3a6420', herbe: '#2f4d1c', gingembre: '#8f8468', croissant: '#8a5526', baguette: '#8a5526', kesra: '#9a713c', poisson: '#dbe9ef', olive: '#59622a', olivenoire: '#24171d', datte: '#5d3216' };
/** Noms peints sur les ardoises, en arabe et en français, sans prix. */
export const NOMS: Record<string, [string, string]> = { tomate: ['طماطم', 'Tomates'], orange: ['برتقال', 'Oranges'], citron: ['ليمون', 'Citrons'], pomme: ['تفاح', 'Pommes'], poire: ['إجاص', 'Poires'], peche: ['خوخ', 'Pêches'], grenade: ['رمان', 'Grenades'], bananes: ['موز', 'Bananes'], oignon: ['بصل', 'Oignons'], patate: ['بطاطا', 'Patates'], carotte: ['جزر', 'Carottes'], courgette: ['كوسة', 'Courgettes'], aubergine: ['باذنجان', 'Aubergines'], poivronv: ['فلفل', 'Poivrons'], piment: ['فلفل حار', 'Piments'], salade: ['خس', 'Laitues'], herbe: ['نعناع', 'Menthe'], olive: ['زيتون', 'Olives'], datte: ['تمر', 'Dattes'], poisson: ['سمك', 'Poissons'] };

export function marcheVrai(pack: Pack, etals: Etal[], devantures: Devanture[]) {
  const e = new Etalage(pack), r = rng(77), pc = pack.level === 'haute', ardoises: { m: THREE.Matrix4; n: string }[] = [], W = 2.7, D = 2.3;
  const x = (m: THREE.Matrix4, ...l: THREE.Matrix4[]) => l.reduce((a, b) => a.multiply(b), m.clone());
  const boite = (m: THREE.Matrix4, c: string, w: number, h: number, d: number, X: number, Y: number, Z: number, t?: string) => e.objet(`cube@${c}`, x(m, pose([X, Y, Z], [w, h, d])), t);
  const verser = (nom: string, m: THREE.Matrix4, l: number, p: number, c: number, bombe = 0.05) => { for (const q of ranger(nom, l, p, c, r, bombe)) e.piece(nom, x(m, q.m), '#fff', q.v); };
  const ardoise = (nom: string, m: THREE.Matrix4) => { if (NOMS[nom]) { ardoises.push({ m, n: nom }); e.objet('cube@bois', x(m, pose([0, -0.078, -0.012], [0.31, 0.156, 0.016])), '#a89a84'); e.objet('cube@bois', x(m, pose([0, -0.18, -0.012], [0.018, 0.2, 0.014])), '#a89a84'); } };
  /** Cageot plein : caisse de couleur, panier d'osier ou plateau de bois. */
  const cageot = (nom: string, m: THREE.Matrix4, w: number, d: number, sorte = 0, couches = pc ? 2 : 1, t = VIVES[Math.floor(r() * 6)]) => {
    if (sorte === 1) e.piece('panier', x(m, pose([0, 0, 0], [w / 0.38, 1.25, d / 0.3])), '#ffe9c4'); else if (sorte === 2) { for (const k of [-1, 1]) { boite(m, 'bois', w, 0.1, 0.016, 0, 0, (k * d) / 2); boite(m, 'bois', 0.016, 0.1, d, (k * w) / 2, 0, 0); } } else e.piece('caisse', x(m, pose([0, 0, 0], [w / 0.51, 0.62, d / 0.41])), t);
    boite(m, 'uni', w * 0.93, sorte === 2 ? 0.05 : 0.09, d * 0.92, 0, 0.02, 0, LIT[nom]); verser(nom, x(m, pose([0, sorte === 2 ? 0.07 : 0.11, 0])), w * 0.92, d * 0.9, couches, couches > 1 ? 0.04 : 0.055);
  };
  /** Table à deux pentes : la marchandise se présente vers chacun des deux passages. */
  const gradins = (m: THREE.Matrix4, noms: string[], nappe: string, sorte: number) => {
    boite(m, 'bois', W, 0.05, D, 0, 0.62, 0, '#d9cbb4'); for (const k of [-1, 1]) { boite(m, 'toile', W + 0.03, 0.44, 0.02, 0, 0.24, k * (D / 2 + 0.01), nappe); boite(m, 'toile', 0.02, 0.44, D, k * (W / 2 + 0.01), 0.24, 0, nappe); for (const q of [-1, 1]) boite(m, 'bois', 0.07, 0.64, 0.07, k * (W / 2 - 0.1), 0, q * (D / 2 - 0.12), '#a89a84'); }
    boite(m, 'bois', W, 0.5, 0.12, 0, 0.66, 0, '#c2b096'); for (const k of [-1, 1]) { boite(m, 'bois', W - 0.02, 0.22, 0.56, 0, 0.66, k * 0.33, '#b7a184'); boite(m, 'bois', W - 0.02, 0.05, 0.5, 0, 0.66, k * 0.86, '#b7a184'); }
    for (const k of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const nom = noms[(i + j * 3 + (k > 0 ? 0 : 5)) % noms.length], q = x(m, pose([(i - 1.5) * 0.67, 0.71 + j * 0.24, k * (0.83 - j * 0.5)], 1, [0, k > 0 ? 0 : Math.PI, 0]), pose([0, 0, 0], 1, [0.3, 0, 0])); cageot(nom, q, 0.63, 0.5, sorte === 3 ? (i + j) % 2 : sorte);
      if (j && (i + (k > 0 ? 0 : 1)) % 2) ardoise(nom, x(q, pose([0, 0.36, -0.2], 1, [-0.22, 0, 0])));
    }
  };
  const FRUITS = ['orange', 'pomme', 'peche', 'citron', 'grenade', 'poire', 'bananes', 'kiwi', 'lime', 'litchi'], LEGUMES = ['tomate', 'courgette', 'poivronr', 'carotte', 'aubergine', 'poivronv', 'patate', 'salade', 'poivronj', 'oignon'];
  /** Mât, crochets et lampe nue au-dessus d'un étal. */
  const regimes = (m: THREE.Matrix4) => { for (const k of [-1, 1]) boite(m, 'bois', 0.05, 2, 0.05, k * (W / 2 - 0.05), 0.6, 0, '#a89a84'); boite(m, 'bois', W, 0.05, 0.05, 0, 2.1, 0, '#a89a84'); for (let i = 0; i < 6; i++) { const X = -1.1 + i * 0.44; boite(m, 'uni', 0.008, 0.2, 0.008, X, 1.9, 0, '#3a2a1c'); e.objet('bananes', x(m, pose([X, 1.72, 0], 1.75, [Math.PI / 2 + 0.25, i * 1.3, 0])), undefined, pc ? 0 : 1); } };
  const bottes = (m: THREE.Matrix4) => { gradins(m, ['herbe', 'salade', 'herbe', 'citron', 'carotte', 'piment'], '#3b6b43', 1); };
  const bol = (m: THREE.Matrix4, nom: string, t: string, d = 0.56) => { e.objet('bol', x(m, pose([0, 0, 0], [d, 0.17, d])), t); e.objet('boule', x(m, pose([0, 0.11, 0], [d * 0.88, 0.3, d * 0.88])), LIT[nom]); const n = pc ? 120 : 54; for (let k = 0; k < n; k++) { const q = Math.sqrt((k + 0.5) / n) * 0.97, g = k * 2.4, h = Math.sqrt(Math.max(0, 1 - q * q)); e.piece(nom, x(m, pose([Math.cos(g) * q * d * 0.44, 0.115 + h * 0.15, Math.sin(g) * q * d * 0.44], pc ? 1.35 : 1.8, [r() * 6, r() * 6, r() * 6])), '#fff', 0.8 + r() * 0.35); } };
  const plateau = (m: THREE.Matrix4, nappe: string) => { boite(m, 'toile', W + 0.03, 0.02, D + 0.04, 0, 0.82, 0, nappe); for (const k of [-1, 1]) { boite(m, 'toile', W + 0.03, 0.6, 0.02, 0, 0.23, k * (D / 2 + 0.01), nappe); boite(m, 'toile', 0.02, 0.6, D, k * (W / 2 + 0.01), 0.23, 0, nappe); } };
  const olives = (m: THREE.Matrix4) => { plateau(m, '#7a2a26'); boite(m, 'bois', W * 0.96, 0.16, 0.62, 0, 0.84, 0, '#c2b096'); const N = ['olive', 'olivenoire', 'datte', 'olive', 'datte', 'olivenoire'], C = ['#2f6a92', '#e6ddc8', '#b9632f', '#e6ddc8']; for (let j = -1; j < 2; j++) for (let i = 0; i < 4; i++) { const nom = N[(i * 2 + j + 7) % 6], q = x(m, pose([(i - 1.5) * 0.66, j ? 0.84 : 1, j * 0.74])); bol(q, nom, C[(i + j + 4) % 4]); if (j && i % 2) ardoise(nom, x(q, pose([0.3, 0.3, 0], 1, [-0.15, j > 0 ? 0 : Math.PI, 0]))); } };
  const EP = ['#c9531a', '#dfa01c', '#8f2814', '#6d4822', '#bba339', '#e3b646', '#a5371a', '#4f5d28', '#cda56d', '#7c2f4a'];
  const epices = (m: THREE.Matrix4) => { plateau(m, '#2f5d4a'); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const q = x(m, pose([(i - 2) * 0.53, 0.84, (j - 1.5) * 0.55])), t = EP[(i * 3 + j * 2) % 10]; e.objet('sac@toile', x(q, pose([0, 0, 0], [0.48, 0.24, 0.48])), '#d8c096'); e.objet('cone', x(q, pose([0, 0.17, 0], [0.42, 0.3, 0.42])), t, 0); } for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) e.piece('piment', x(m, pose([-1.25 + i * 1.25 + Math.sin(k * 2) * 0.04, 1.8 - k * 0.075, Math.cos(k * 2) * 0.04], 1.1, [k * 2, k * 2.1, -1.1]))); boite(m, 'bois', W, 0.04, 0.04, 0, 1.86, 0, '#a89a84'); for (const k of [-1, 1]) boite(m, 'bois', 0.045, 1.1, 0.045, k * (W / 2 - 0.02), 0.8, 0, '#a89a84'); };
  const poissons = (m: THREE.Matrix4) => { for (const k of [-1, 1]) boite(m, 'faience', W, 0.7, 0.05, 0, 0, k * (D / 2 - 0.03)); boite(m, 'faience', W, 0.1, D, 0, 0.66, 0); boite(m, 'uni', W - 0.1, 0.07, D - 0.1, 0, 0.74, 0, '#eaf4f8'); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const q = x(m, pose([(i - 1) * 0.88, 0.82, k * 0.56], 1, [k * 0.1, k > 0 ? 0 : Math.PI, 0])); verser('poisson', q, 0.8, 0.98, pc ? 2 : 1, 0.03); for (let c = 0; c < 2; c++) e.piece('citron', x(q, pose([0.43, 0.02, -0.3 + c * 0.5]))); e.piece('herbe', x(q, pose([0.42, 0, -0.05], 0.8))); } ardoise('poisson', x(m, pose([-0.45, 1.12, 0.3]))); };
  const pots = (m: THREE.Matrix4) => {
    plateau(m, '#a2481f'); boite(m, 'bois', W * 0.96, 0.26, 0.9, 0, 0.84, 0, '#c2b096');
    const T: [string, number, string?][] = [['ceramic_vase_01', 0.9, '#3f7fb5'], ['brass_pot_01', 0.95, '#ffd489'], ['antique_ceramic_vase_01', 0.8], ['jug_01', 1], ['brass_vase_03', 1.6, '#ffd489'], ['ceramic_vase_04', 1, '#c4622f'], ['brass_pot_02', 0.9, '#ffd489'], ['ceramic_vase_02', 1, '#e9dcc0'], ['metal_jug', 1], ['ceramic_vase_03', 0.9, '#3f8a6a'], ['planter_pot_clay', 1.1], ['brass_vase_04', 1.8, '#ffd489']];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const [n, s, t] = T[(i * 5 + j * 3) % 12]; e.objet(n, x(m, pose([-1.18 + i * 0.337 + (r() - 0.5) * 0.05, j === 1 || j === 2 ? 1.1 : 0.84, (j - 1.5) * 0.56 + (r() - 0.5) * 0.06], s, [0, r() * 6, 0])), t, pc ? 1 : 2); }
  };
  const AGRUMES = ['orange', 'citron', 'grenade', 'orange', 'lime', 'pomme'];
  etals.forEach(({ m, g, i }) => {
    if (g === 'assiettes') { gradins(m, FRUITS.slice(i % 3).concat(FRUITS), '#a8302a', 3); regimes(m); } else if (g === 'oignons') gradins(m, ['oignon', 'oignonrouge', 'patate', 'gingembre', 'patatedouce'], '#6d5a3a', 0);
    else if (g === 'legumes') { if (i % 5 === 2) bottes(m); else gradins(m, LEGUMES.slice(i % 6).concat(LEGUMES), ['#2f6a52', '#e4dfd2', '#2d5f86'][i % 3], i % 2 ? 3 : 0); } else if (g === 'caisses') gradins(m, i % 4 ? AGRUMES : LEGUMES, '#28323c', 2);
    else if (g === 'olives') olives(m); else if (g === 'epices') { if (i % 2) pots(m); else epices(m); } else poissons(m);
  });
  /** Ce qui déborde des boutiques sur le trottoir, toujours adossé à la vitrine. */
  const presentoir = (m: THREE.Matrix4, noms: string[], w = 2.5) => { boite(m, 'bois', w, 0.4, 0.85, 0, 0, 0.55, '#c2b096'); const n = Math.floor(w / 0.62); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) cageot(noms[(i + j * 2) % noms.length], x(m, pose([(i - (n - 1) / 2) * 0.62, 0.44 + j * 0.23, 0.8 - j * 0.44], 1, [0.32, 0, 0])), 0.58, 0.44, (i + j) % 3 === 2 ? 1 : 0); };
  devantures.forEach(({ m, genre, w }, i) => {
    const l = Math.min(2.6, w - 0.4);
    if (genre === 1) { for (const k of [-1, 1]) boite(m, 'bois', 0.05, 1.75, 0.5, k * 1.1, 0, 0.36, '#a89a84'); for (let j = 0; j < 4; j++) { const y = 0.3 + j * 0.42; boite(m, 'bois', 2.2, 0.03, 0.5, 0, y, 0.36, '#d9cbb4'); verser(['baguette', 'kesra', 'croissant', 'kesra'][j], x(m, pose([0, y + 0.03, 0.38])), 2.1, 0.46, j % 2 ? 3 : 2, 0.01); } }
    else if (genre === 2) { for (let j = 0; j < 2; j++) for (let q = 0; q < 4; q++) { const p = pose([(q - 1.5) * 0.62, 0, 0.95 - j * 0.6]); e.objet('sac@toile', x(m, p, pose([0, 0, 0], [0.56, 0.48 + j * 0.24, 0.56])), '#cbb083'); e.objet('cone', x(m, p, pose([0, 0.42 + j * 0.24, 0], [0.5, 0.26, 0.5])), EP[(q * 3 + j + i) % 10], 0); } }
    else if (genre === 4) { for (let q = 0; q < 3; q++) { e.objet('wooden_barrels_01', x(m, pose([(q - 1) * 0.86, 0, 0.6], [0.95, 0.8, 0.95], [0, q, 0]))); bol(x(m, pose([(q - 1) * 0.86, 0.73, 0.6])), ['olive', 'olivenoire', 'datte'][(q + i) % 3], '#e6ddc8', 0.62); } }
    else if (genre === 5) { const C = ['#c9882a', '#a8321f', '#e3d3ae', '#5b2f1c', '#d2682a', '#2c5a4a', '#e2b53c', '#83324e']; for (const k of [-1, 1]) boite(m, 'bois', 0.05, 1.7, 0.05, k * 1.05, 0, 0.3, '#a89a84'); for (let j = 0; j < 5; j++) { const y = 0.25 + j * 0.31, z = 0.75 - j * 0.1; boite(m, 'bois', 2.1, 0.025, 0.3, 0, y, z, '#d9cbb4'); for (let q = 0; q < 7; q++) for (const k of [-1, 1]) { const X = (q - 3) * 0.29 + k * 0.055, t = C[(q + j * 3) % 8]; e.objet('boule', x(m, pose([X, y + 0.06, z], [0.095, 0.07, 0.27], [0.15, 0, 0])), t); e.objet('boule', x(m, pose([X, y + 0.085, z - 0.06], [0.064, 0.045, 0.13], [0.15, 0, 0])), '#24160f'); } } }
    else if (genre === 6) { boite(m, 'faience', l, 0.6, 0.8, 0, 0, 0.55); boite(m, 'uni', l - 0.06, 0.06, 0.76, 0, 0.6, 0.55, '#eaf4f8'); for (let q = 0; q < 3; q++) verser('poisson', x(m, pose([(q - 1) * (l / 3), 0.67, 0.55])), l / 3 - 0.08, 0.7, 2, 0.02); }
    else if (genre === 7) presentoir(m, ['orange', 'pomme', 'citron', 'patate', 'oignon'], l); else if (genre === 3) { for (let q = 0; q < 3; q++) e.piece('panier', x(m, pose([(q - 1) * 0.8, 0, 0.55], 1.7, [0, q, 0])), '#ffe9c4'); for (let q = 0; q < 3; q++) verser(['herbe', 'citron', 'oignon'][q], x(m, pose([(q - 1) * 0.8, 0.1, 0.55])), 0.52, 0.4, 2); }
    else presentoir(m, [['tomate', 'orange', 'courgette', 'pomme', 'aubergine', 'peche'], ['grenade', 'poivronv', 'citron', 'carotte', 'poire', 'salade']][i % 2], l);
  });
  // Ardoises : une seule image, une case par nom.
  const cles = Object.keys(NOMS), cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = 1024; cv.height = 640; c.textAlign = 'center'; c.textBaseline = 'middle';
  cles.forEach((n, i) => { const X = (i % 4) * 256, Y = Math.floor(i / 4) * 128; c.fillStyle = '#6b4526'; c.fillRect(X, Y, 256, 128); c.fillStyle = '#20241f'; c.fillRect(X + 9, Y + 9, 238, 110); c.fillStyle = '#f2ecdc'; c.font = '700 50px "Segoe UI", sans-serif'; c.fillText(NOMS[n][0], X + 128, Y + 44); c.font = '600 32px "Figtree Variable", sans-serif'; c.fillStyle = '#f0c860'; c.fillText(NOMS[n][1], X + 128, Y + 92); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const pos: number[] = [], uv: number[] = [], nor: number[] = [], ix: number[] = [], v = new THREE.Vector3();
  ardoises.forEach(({ m, n }, i) => { const k = cles.indexOf(n), u = k % 4, w = Math.floor(k / 4); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * 0.15, b * 0.075, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.set(0, 0, 1).transformDirection(m); nor.push(v.x, v.y, v.z); uv.push((u + (a + 1) / 2) / 4, 1 - (w + (1 - b) / 2) / 5); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const a = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.12 })); e.groupe.add(a);
  return { groupe: e.groupe, troncons: e.finir() };
}
export type { V3 };
