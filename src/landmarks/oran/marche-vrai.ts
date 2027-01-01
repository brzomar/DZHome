import * as THREE from 'three';
import { Etalage, pose, type Pack } from '../denrees';
import { dresser } from './marche-plan';

export interface Devanture { m: THREE.Matrix4; genre: number; w: number }
/** Noms peints sur les ardoises, en arabe et en français, sans prix. */
export const NOMS: Record<string, [string, string]> = { tomate: ['طماطم', 'Tomates'], orange: ['برتقال', 'Oranges'], clementine: ['كليمنتين', 'Clémentines'], citron: ['ليمون', 'Citrons'], pomme: ['تفاح', 'Pommes'], poire: ['إجاص', 'Poires'], peche: ['خوخ', 'Pêches'], grenade: ['رمان', 'Grenades'], bananes: ['موز', 'Bananes'], raisinrouge: ['عنب', 'Raisin'], raisinblanc: ['عنب أبيض', 'Raisin blanc'], patate: ['بطاطا', 'Patates'], carotte: ['جزر', 'Carottes'], courgette: ['كوسة', 'Courgettes'], aubergine: ['باذنجان', 'Aubergines'], poivronv: ['فلفل', 'Poivrons'], piment: ['فلفل حار', 'Piments'], haricot: ['لوبيا خضراء', 'Haricots'], ail: ['ثوم', 'Ail'], datte: ['تمر', 'Dattes'] };

/** Le marché en vraies marchandises. */
export function marcheVrai(pack: Pack, devantures: Devanture[]) {
  const e = new Etalage(pack), ardoises: { m: THREE.Matrix4; n: string }[] = [], bois = (m: THREE.Matrix4, q: THREE.Matrix4) => e.objet('cube@bois', m.clone().multiply(q), '#a89a84');
  dresser({
    riche: pack.level === 'haute', piece: (n, m, t, v) => e.piece(n, m, t, v), objet: (n, m, t, k) => e.objet(n, m, t, k),
    ardoise: (n, m) => { if (!NOMS[n]) return; ardoises.push({ m, n }); bois(m, pose([0, -0.078, -0.012], [0.31, 0.156, 0.016])); bois(m, pose([0, -0.24, -0.012], [0.018, 0.2, 0.014])); },
  }, devantures);
  // Ardoises : une seule image, une case par nom.
  const cles = Object.keys(NOMS), cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = 1024; cv.height = 640; c.textAlign = 'center'; c.textBaseline = 'middle';
  cles.forEach((n, i) => { const X = (i % 4) * 256, Y = Math.floor(i / 4) * 128; c.fillStyle = '#6b4526'; c.fillRect(X, Y, 256, 128); c.fillStyle = '#20241f'; c.fillRect(X + 9, Y + 9, 238, 110); c.fillStyle = '#f2ecdc'; c.font = '700 46px "Segoe UI", sans-serif'; c.fillText(NOMS[n][0], X + 128, Y + 44, 226); c.font = '600 32px "Figtree Variable", sans-serif'; c.fillStyle = '#f0c860'; c.fillText(NOMS[n][1], X + 128, Y + 92, 226); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const pos: number[] = [], uv: number[] = [], nor: number[] = [], ix: number[] = [], v = new THREE.Vector3();
  ardoises.forEach(({ m, n }, i) => { const k = cles.indexOf(n), u = k % 4, w = Math.floor(k / 4); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * 0.15, b * 0.075, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.set(0, 0, 1).transformDirection(m); nor.push(v.x, v.y, v.z); uv.push((u + (a + 1) / 2) / 4, 1 - (w + (1 - b) / 2) / 5); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  e.groupe.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.12 })));
  return { groupe: e.groupe, troncons: e.finir() };
}
