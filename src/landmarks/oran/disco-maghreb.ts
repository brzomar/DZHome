import * as THREE from 'three';
import { at, type MatKey } from '../kit';
import { Site } from '../site';
import type { LandmarkFactory } from '../types';
import { facade, peinture } from './outils';

const POLICE = '"Figtree Variable", sans-serif';

export const discoMaghreb: LandmarkFactory = (place, hm, mats) => {
  const s = new Site(place, hm, mats), b = s.b, y0 = 4.6, H = 15.4;
  // --- Immeuble d'angle : pan coupé face au carrefour -----------------------
  const mur = (e: number, bas: number, haut: number, mat: MatKey, solid = true) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-4 - e, e], [4 + e, e], [7 + e * 1.1, -6.4], [10.2 + e, -21], [-10.2 - e, -21], [-7 - e * 1.1, -6.4]].map(([x, z]) => new THREE.Vector2(x, -z))), { depth: haut - bas, bevelEnabled: false });
    b.add(mat, g.rotateX(-Math.PI / 2).translate(0, bas, 0), undefined, solid);
  };
  mur(0, -1, H, 'creme'); mur(0.12, 3.95, 4.5, 'jaune', false); mur(0.45, H - 0.2, H + 0.2, 'chaux', false); mur(0.12, H + 0.2, H + 1, 'creme', false); mur(1.5, -0.4, 0.2, 'dalle');
  facade(b, at(0, 0, 0), { w: 7.6, etages: 3, volets: 'volet', y0, pas: 3.8, balcons: 'tous' });
  for (const k of [-1, 1]) {
    const A = at(k * 5.5, 0, -3.2, k * 1.133), B = at(k * 8.6, 0, -13.7, k * 1.355);
    facade(b, A, { w: 6.6, etages: 3, volets: 'volet', y0, balcons: 'un-sur-deux' }); facade(b, B, { w: 14.4, etages: 3, volets: 'volet', y0, balcons: 'un-sur-deux' });
    // Rideaux de fer des vitrines latérales, puis des boutiques voisines.
    for (const [m, w, x] of [[A, 4.6, 0], [B, 3.2, -4.6], [B, 3.2, 0], [B, 3.2, 4.6]] as [THREE.Matrix4, number, number][]) {
      b.add('rideau', new THREE.BoxGeometry(w, 3.1, 0.08).translate(x, 1.7, 0.04), m, false); for (let i = 0; i < 15; i++) b.add('beton', new THREE.BoxGeometry(w, 0.03, 0.04).translate(x, 0.35 + i * 0.2, 0.09), m, false);
      b.add('jaune', new THREE.BoxGeometry(w + 0.3, 0.28, 0.3).translate(x, 3.4, 0.12), m, false);
    }
    // Piliers : jaune au pied, rouge rosé au-dessus.
    for (const [m, x] of [[at(0, 0, 0), k * 3.75], [A, k * 3]] as [THREE.Matrix4, number][]) { b.add('jaune', new THREE.BoxGeometry(0.72, 1.3, 0.4).translate(x, 0.75, 0.05), m, false); b.add('toileRouge', new THREE.BoxGeometry(0.66, 2.7, 0.34).translate(x, 2.7, 0.05), m, false); }
  }
  b.box('dalle', 14, 0.5, 17, 0, -0.03, 9.5);
  // --- Devanture ------------------------------------------------------------
  b.box('carreau', 2.7, 2.7, 0.06, -1.75, 1.65, 0.03, false); b.box('rideau', 2.7, 0.7, 0.1, -1.75, 3.2, 0.06, false);
  b.box('fonte', 2.3, 3.1, 0.06, 1.7, 1.7, 0.03, false); b.box('carreau', 1.8, 2, 0.08, 1.7, 2.05, 0.04, false); for (const x of [-3.2, -0.25, 0.45, 2.95]) b.box('jaune', 0.12, 3.4, 0.14, x, 1.8, 0.06, false);
  // Pochettes et cassettes en vitrine.
  peinture(s, at(-1.75, 1.6, 0.075), 2.5, 2.3, (c, W, Hh) => {
    c.fillStyle = '#20262a'; c.fillRect(0, 0, W, Hh); const t = ['#c2452f', '#e5b13c', '#2f6ea3', '#2f7d58', '#ef8a1f', '#f1ece0', '#7d3f73'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const x = 12 + i * (W - 16) / 6, y = 12 + j * (Hh - 14) / 5, w = W / 6 - 11, h = Hh / 5 - 13; c.fillStyle = t[(i * 3 + j * 5) % 7]; c.fillRect(x, y, w, h); c.fillStyle = 'rgb(0 0 0 / .35)'; c.beginPath(); c.arc(x + w / 2, y + h * 0.42, h * 0.24, 0, 7); c.fill(); c.fillStyle = 'rgb(255 255 255 / .8)'; c.fillRect(x + 5, y + h * 0.78, w - 10, 4); }
  }, { lumiere: 0.35 });
  const enseigne = (m: THREE.Matrix4, w: number, h: number, texte: string, fond: string, encre: string, l = 0.25) => peinture(s, m, w, h, (c, W, Hh) => { c.fillStyle = fond; c.fillRect(0, 0, W, Hh); c.strokeStyle = encre; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, Hh - 16); c.fillStyle = encre; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${Hh * 0.62}px ${POLICE}`; c.fillText(texte, W / 2, Hh * 0.54, W - 50); }, { lumiere: l });
  b.box('fer', 7.6, 1.15, 0.16, 0, 5.35, 1, false); enseigne(at(0, 5.35, 1.09), 7.5, 1.05, 'EDITION DISCO MAGHREB', '#1c2023', '#f3c63a');
  for (const k of [-1, 1]) { const m = at(k * 5.5, 0, -3.2, k * 1.133); b.add('fer', new THREE.BoxGeometry(6.2, 1, 0.12).translate(0, 5.3, 0.96), m, false); enseigne(m.clone().multiply(at(0, 5.3, 1.03)), 6.1, 0.92, 'DISCO MAGHREB', '#f1ece0', '#1f7a4d'); }

  // --- La cassette géante ---------------------------------------------------
  const C = at(3.1, 8.6, 2.9, 0.28); // assez haute pour passer dessous
  b.add('fer', new THREE.BoxGeometry(0.09, 0.09, 3.1).translate(3.1, 9.9, 1.45), undefined, false); b.add('beton', new THREE.BoxGeometry(3.1, 1.95, 0.34), C, false);
  for (const k of [-1, 1]) b.add('fer', new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5).translate(k * 0.9, 1.2, 0), C, false);
  for (const dos of [0, Math.PI]) peinture(s, C.clone().multiply(at(0, 0, 0, dos)).multiply(at(0, 0, 0.176)), 3.06, 1.91, (c, W, Hh) => {
    c.fillStyle = '#8d9093'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#b5b8ba'; c.fillRect(10, 10, W - 20, Hh - 20); c.fillStyle = '#f3ead3'; c.fillRect(34, 26, W - 68, Hh * 0.6);
    c.fillStyle = '#c2452f'; c.fillRect(34, 26, W - 68, 12); c.fillStyle = '#1f7a4d'; c.fillRect(34, Hh * 0.6 + 14, W - 68, 12); c.fillStyle = '#1c2023'; c.textAlign = 'center'; c.font = `800 38px ${POLICE}`; c.fillText('DISCO MAGHREB', W / 2, 78, W - 90);
    c.fillStyle = '#3a4146'; c.fillRect(W * 0.24, Hh * 0.38, W * 0.52, Hh * 0.24); for (const x of [0.34, 0.66]) { c.fillStyle = '#f7f7f4'; c.beginPath(); c.arc(W * x, Hh * 0.5, Hh * 0.095, 0, 7); c.fill(); c.fillStyle = '#3a4146'; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; c.beginPath(); c.arc(W * x + Math.cos(a) * Hh * 0.075, Hh * 0.5 + Math.sin(a) * Hh * 0.075, 5, 0, 7); c.fill(); } }
    c.fillStyle = '#7b7f82'; c.beginPath(); c.moveTo(W * 0.2, Hh - 10); c.lineTo(W * 0.24, Hh * 0.78); c.lineTo(W * 0.76, Hh * 0.78); c.lineTo(W * 0.8, Hh - 10); c.fill(); c.fillStyle = '#2b3034'; for (const x of [0.32, 0.44, 0.56, 0.68]) { c.beginPath(); c.arc(W * x, Hh * 0.88, 8, 0, 7); c.fill(); }
  }, { lumiere: 0.15 });
  // Sens interdit au coin du trottoir.
  b.add('rideau', new THREE.CylinderGeometry(0.04, 0.04, 2.9, 8).translate(-4.4, 1.45, 1.2)); b.add('toileRouge', new THREE.CylinderGeometry(0.36, 0.36, 0.04, 28).rotateX(Math.PI / 2).translate(-4.4, 2.75, 1.25), undefined, false); b.box('chaux', 0.5, 0.11, 0.03, -4.4, 2.75, 1.28, false);

  return s.finish({ zones: [[-11.5, -22, 11.5, 2.5]], libres: [[-6, 0, 6, 28]], focus: [0, 6, 0], plan: [[[-4, 0], [4, 0], [7, -6.4], [10.2, -21], [-10.2, -21], [-7, -6.4]]] });
};
