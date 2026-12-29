import * as THREE from 'three';
import { arcade, archBand, at, Builder, column, horseshoe, plate, shift, type Materials } from '../landmarks/kit';
import { rng } from '../core/math';
import type { Interior } from './types';

const Y = -600, L = 36, N = 6.5, X = 12, H = 7.6;

/** Bibliothèque de l'ancienne cathédrale : nef voûtée de blanc, arcs gris-bleu, tables et rayonnages. */
export function bibliotheque(mats: Materials): Interior {
  const b = new Builder(mats), extra = new THREE.Group();
  b.box('dalle', X * 2, 0.4, L + 10, 0, -0.2, L / 2 + 3);
  for (const [w, d, x, z] of [[X * 2 + 1, 0.6, 0, -0.3], [0.6, L, -X - 0.3, L / 2], [0.6, L, X + 0.3, L / 2]]) b.box('chaux', w, 15, d, x, 7.5, z);
  for (const k of [-1, 1]) b.box('chaux', X - N + 1, 15, 0.6, k * (X + N) / 2, 7.5, L + 0.3);
  // Berceau de la nef, plafonds des bas-côtés, arcs doubleaux.
  const berceau = (r: number, l: number) => new THREE.CylinderGeometry(r, r, l, 40, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(-1, 1, 1);
  b.add('chaux', berceau(N, L), at(0, H, L / 2), false);
  for (const k of [-1, 1]) { b.add('chaux', berceau((X - N) / 2, L).scale(1, 0.55, 1), at((k * (X + N)) / 2, 6, L / 2), false); const m = at(k * N, 0, L, Math.PI / 2); arcade(b, m, 'chaux', 0, L, 6, { y0: 0, spring: 3.5, top: H + 0.1, z: 0, t: 0.8, pile: 1.3, swell: 1.001 }); for (let i = 0; i < 6; i++) for (const c of [-1, 1]) b.add('volet', archBand(shift(horseshoe(5.3, 3.5, 3.5, 1.001), i * 6 + 3), shift(horseshoe(4.7, 3.5, 3.5, 1.001), i * 6 + 3), Math.min(c * 0.4, c * 0.44), Math.max(c * 0.4, c * 0.44)), m, false); }
  for (let i = 0; i <= 6; i++) {
    const z = Math.min(L - 0.5, Math.max(0.5, i * 6)); b.add('volet', archBand(horseshoe(N * 2, H, H, 1.001), horseshoe(N * 2 - 0.9, H, H, 1.001), -0.4, 0.4), at(0, 0, z), false);
    for (const k of [-1, 1]) { b.box('volet', 0.5, H, 0.9, k * (N - 0.5), H / 2, z); b.box('chaux', 0.8, 0.35, 1.2, k * (N - 0.5), H, z, false); b.box('chaux', 0.7, 0.3, 1.1, k * (N - 0.5), 0.15, z, false); }
  }
  // Chevet en cul-de-four, percé de vitraux.
  b.add('chaux', new THREE.CylinderGeometry(N, N, H, 32, 1, true, -Math.PI / 2, Math.PI).scale(-1, 1, 1).translate(0, H / 2, L));
  b.add('volet', new THREE.SphereGeometry(N, 36, 14, 0, Math.PI, 0, Math.PI / 2).scale(-1, 1, 1), at(0, H, L), false);
  for (let i = -2; i <= 2; i++) { const m = at(0, 0, L, i * 0.5 + Math.PI).multiply(at(0, 0, -N + 0.05)); b.add('cobalt', plate(horseshoe(1.1, 3, 5.6, 1.001), [], 0, 0.03), m, false); b.add('lampe', plate(horseshoe(0.5, 3.4, 5.5, 1.001), [], 0.03, 0.04), m, false); b.add('volet', archBand(horseshoe(1.6, 2.7, 5.6, 1.001), horseshoe(1.1, 2.7, 5.6, 1.001), 0, 0.14), m, false); }
  // Fenêtres des bas-côtés et porte d'entrée.
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const m = at(k * X, 0, 3 + i * 6, (-k * Math.PI) / 2); b.add('jour', plate(horseshoe(1.2, 3.5, 4.8, 1.001), [], 0.01, 0.04), m, false); b.add('volet', archBand(horseshoe(1.6, 3.3, 4.8, 1.001), horseshoe(1.2, 3.3, 4.8, 1.001), 0.01, 0.12), m, false); }
  b.add('azur', plate(horseshoe(2.4, 0, 2.6, 1.001), [], 0.01, 0.07), undefined, false); b.add('creme', archBand(horseshoe(3.2, 0, 2.6, 1.001), horseshoe(2.4, 0, 2.6, 1.001), 0.01, 0.2), undefined, false); b.box('fer', 0.04, 3.7, 0.04, 0, 1.85, 0.09, false);
  for (const x of [-1.9, 1.9]) column(b, at(0, 0, 0), x, 0, 3, 0.4, 0.15); b.add('cobalt', new THREE.CircleGeometry(1.7, 36).translate(0, 8.6, 0.03), undefined, false); b.add('jour', new THREE.RingGeometry(0.7, 1.35, 36).translate(0, 8.6, 0.05), undefined, false); b.add('volet', new THREE.TorusGeometry(1.8, 0.2, 8, 40).translate(0, 8.6, 0.06), undefined, false);

  // --- Rayonnages : une seule image de livres pour tous -----------------------
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const c = cv.getContext('2d')!, r = rng(83), t = ['#7a2f2a', '#23465a', '#3c5c43', '#a8813f', '#5b3a56', '#c9bfa6', '#8d4a2c', '#2f3d46', '#d8cdb2'];
  c.fillStyle = '#2b1c13'; c.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 5; j++) { const bas = (j + 1) * 204.8 - 16; let x = 8; while (x < 1005) { const w = 11 + r() * 21, h = 120 + r() * 52; if (r() > 0.06) { c.fillStyle = t[Math.floor(r() * t.length)]; c.fillRect(x, bas - h, w, h); c.fillStyle = 'rgb(255 235 190 / .55)'; c.fillRect(x + 2, bas - h * 0.82, w - 4, 5); c.fillRect(x + 2, bas - h * 0.3, w - 4, 3); c.fillStyle = 'rgb(0 0 0 / .28)'; c.fillRect(x + w - 3, bas - h, 3, h); } x += w + 1; } c.fillStyle = '#6b4426'; c.fillRect(0, bas, 1024, 16); }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const livres = new THREE.MeshStandardMaterial({ map, roughness: 0.8 }), plan = new THREE.PlaneGeometry(2.7, 2.35);
  const rayon = (x: number, z: number, cap: number, double: boolean) => {
    const m = at(x, 0, z, cap), e = double ? 0.36 : 0.18; b.add('bois', new THREE.BoxGeometry(2.9, 2.6, e * 2 - 0.04).translate(0, 1.3, 0), m);
    for (const k of [-1, 1]) b.add('bois', new THREE.BoxGeometry(0.1, 2.6, e * 2 + 0.1).translate(k * 1.4, 1.3, 0), m, false); b.add('bois', new THREE.BoxGeometry(3, 0.1, e * 2 + 0.14).translate(0, 2.6, 0), m, false);
    for (const d of double ? [0, Math.PI] : [0]) { const o = new THREE.Mesh(plan, livres); o.applyMatrix4(m.clone().multiply(at(0, 1.32, 0, d)).multiply(at(0, 0, e))); extra.add(o); }
  };
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 3 + i * 6; rayon(k * (X - 0.22), z - 1.5, (-k * Math.PI) / 2, false); rayon(k * (X - 0.22), z + 1.5, (-k * Math.PI) / 2, false); if (i) rayon(k * 9.4, i * 6, 0, true); }

  // --- Tables de lecture, chaises et lampes ---------------------------------
  for (const k of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = k * 3.3, z = 7 + i * 5.2; b.box('bois', 2.9, 0.08, 1.3, x, 0.76, z); for (const a of [-1.3, 1.3]) for (const d of [-0.52, 0.52]) b.box('bois', 0.08, 0.74, 0.08, x + a, 0.37, z + d, false); b.solide(new THREE.BoxGeometry(2.9, 0.8, 1.3).translate(x, 0.4, z));
    for (const a of [-0.8, 0.8]) for (const d of [-1, 1]) { b.box('bois', 0.44, 0.05, 0.42, x + a, 0.46, z + d * 0.98); b.box('bois', 0.44, 0.5, 0.04, x + a, 0.76, z + d * 1.18, false); for (const q of [-0.19, 0.19]) for (const f of [-0.18, 0.18]) b.box('bois', 0.04, 0.46, 0.04, x + a + q, 0.23, z + d * 0.98 + f, false); if ((i * 3 + a * 5 + d + k) % 3 > 0) { b.box('chaux', 0.44, 0.025, 0.3, x + a, 0.815, z + d * 0.3, false); b.box(d > 0 ? 'rouge' : 'cobalt', 0.24, 0.07, 0.32, x + a + 0.42, 0.83, z + d * 0.3, false); } }
    b.box('laiton', 0.05, 0.4, 0.05, x, 1, z, false); b.add('vernis', new THREE.CylinderGeometry(0.08, 0.08, 0.6, 12, 1, false).rotateZ(Math.PI / 2).translate(x, 1.24, z), undefined, false); b.box('lampe', 0.5, 0.03, 0.08, x, 1.16, z, false);
  }
  // Comptoir de prêt, devant le chevet.
  b.box('bois', 5, 1.1, 0.8, 0, 0.55, L - 0.6); b.box('marbre', 5.3, 0.07, 1, 0, 1.13, L - 0.6, false); for (const [x, n] of [[-1.7, 4], [1.4, 3]]) for (let i = 0; i < n; i++) b.box((['rouge', 'cobalt', 'ocre', 'vernis'] as const)[i], 0.34, 0.07, 0.25, x + i * 0.02, 1.2 + i * 0.07, L - 0.6, false);
  // Grand lustre à globes.
  for (const [z, q] of [[18, 1], [30, 0.6]]) {
    const y = 6.2; b.add('laiton', new THREE.CylinderGeometry(0.03, 0.03, H + N - y, 6).translate(0, (H + N + y) / 2, z), undefined, false);
    for (const [a, h, n] of [[1.9, 0, 14], [1.2, 0.6, 9]]) { b.add('laiton', new THREE.TorusGeometry(a * q, 0.05, 8, 40).rotateX(Math.PI / 2).translate(0, y + h, z), undefined, false); for (let i = 0; i < n; i++) { const g = (i / n) * Math.PI * 2; b.add('lampe', new THREE.SphereGeometry(0.17 * q, 12, 9).translate(Math.sin(g) * a * q, y + h - 0.2, z + Math.cos(g) * a * q), undefined, false); } for (let i = 0; i < 4; i++) { const g = (i * Math.PI) / 2; b.add('laiton', new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(Math.sin(g) * a * q, y + h, z + Math.cos(g) * a * q), new THREE.Vector3(0, y + 1.8, z)), 1, 0.02, 5), undefined, false); } }
  }

  const { group, vertices } = b.build();
  group.add(extra); group.position.y = Y;
  for (let i = 1; i < vertices.length; i += 3) vertices[i] += Y;
  group.traverse((o) => { o.castShadow = false; });
  const lampe = (col: string, f: number, x: number, y: number, z: number, d: number) => { const l = new THREE.PointLight(col, f, d, 1.6); l.position.set(x, y, z); group.add(l); };
  lampe('#fff1d8', 60, 0, 5.8, 18, 30); lampe('#fff1d8', 30, 0, 5.6, 30, 20); lampe('#e6efff', 26, 0, 6, 4, 18); for (const k of [-1, 1]) lampe('#ffe6c4', 22, k * 9.2, 4, 18, 22);
  return {
    titre: 'Bibliothèque', note: 'On y lit en silence', group, vertices,
    seuils: [{ arrivee: new THREE.Vector3(0, Y + 0.05, 2.8), cap: 0, sortie: new THREE.Vector3(0, Y, 0.8), texte: 'Sortir sur le parvis' }],
    air: { brume: '#4a4d52', pres: 18, loin: 90, ciel: '#f3f5fa', sol: '#9a8c7a', force: 0.75, reflets: 0.2 },
  };
}
