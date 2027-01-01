import * as THREE from 'three';
import { arcade, type Builder, type MatKey } from '../kit';

export const TOUR = Math.PI * 2, v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Volume souple passant par des sections elliptiques : x, y, z, demi-largeur, demi-épaisseur. */
export function fuseau(sec: [number, number, number, number, number][], n = 14, pas = 3) {
  const c = new THREE.CatmullRomCurve3(sec.map(([x, y, z]) => v3(x, y, z))), k = (sec.length - 1) * pas, pos: number[] = [], idx: number[] = [], cote = v3(1, 0, 0);
  for (let i = 0; i <= k; i++) {
    const t = i / k, u = Math.min(sec.length - 2, Math.floor(t * (sec.length - 1))), f = t * (sec.length - 1) - u, g = f * f * (3 - 2 * f), p = c.getPoint(t), d = c.getTangent(t);
    const rx = sec[u][3] + (sec[u + 1][3] - sec[u][3]) * g, rz = sec[u][4] + (sec[u + 1][4] - sec[u][4]) * g, x = cote.clone().addScaledVector(d, -cote.dot(d)).normalize(), z = x.clone().cross(d);
    for (let j = 0; j <= n; j++) { const a = (j / n) * TOUR, q = p.clone().addScaledVector(x, Math.cos(a) * rx).addScaledVector(z, Math.sin(a) * rz); pos.push(q.x, q.y, q.z); if (i < k && j < n) { const o = i * (n + 1) + j; idx.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } }
  }
  for (const [i, s] of [[0, 1], [k, -1]]) { const p = c.getPoint(i / k), m = pos.length / 3, o = i * (n + 1); pos.push(p.x, p.y, p.z); for (let j = 0; j < n; j++) idx.push(...(s > 0 ? [m, o + j, o + j + 1] : [m, o + j + 1, o + j])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const boule = (rx: number, ry: number, rz: number, x: number, y: number, z: number, rot = 0, n = 10) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(rx, ry, rz).rotateX(rot).translate(x, y, z);

function etoffe(w: number, h: number, plis: number) {
  const g = new THREE.PlaneGeometry(w, h, 14, 4), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getY(i) / h; p.setZ(i, Math.sin(u * 8 + v * 1.4) * plis * (0.25 + u)); p.setY(i, p.getY(i) - u * u * h * 0.16); }
  g.computeVertexNormals(); return g;
}
/** Image peinte (enseigne, mosaïque, drapeau) posée sur un plan de w × h mètres. */
export function peinture(s: { extra: THREE.Group }, m: THREE.Matrix4, w: number, h: number, dessin: (c: CanvasRenderingContext2D, W: number, H: number) => void, o: { px?: number; lumiere?: number; decoupe?: boolean; /** Étoffe : profondeur des plis, croissante vers le bord libre. */ plis?: number } = {}) {
  const cv = document.createElement('canvas'), k = o.px ?? 128;
  cv.width = Math.min(2048, Math.round(w * k)); cv.height = Math.min(2048, Math.round(h * k));
  dessin(cv.getContext('2d')!, cv.width, cv.height);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(o.plis ? etoffe(w, h, o.plis) : new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.7, side: THREE.DoubleSide, alphaTest: o.decoupe ? 0.5 : 0, ...(o.lumiere ? { emissive: '#fff', emissiveMap: map, emissiveIntensity: o.lumiere } : {}) }));
  mesh.applyMatrix4(m); mesh.receiveShadow = true;
  s.extra.add(mesh);
}

export function drapeauAlgerien(s: { extra: THREE.Group }, m: THREE.Matrix4, w: number, plis = 0) {
  peinture(s, m, w, w * 0.667, (c, W, H) => {
    c.fillStyle = '#006233'; c.fillRect(0, 0, W / 2, H); c.fillStyle = '#fff'; c.fillRect(W / 2, 0, W / 2, H); c.fillStyle = '#d21034';
    c.beginPath(); c.arc(W / 2, H / 2, H / 4, 0.6, TOUR - 0.6); c.arc(W / 2 + H * 0.05, H / 2, H / 5, TOUR - 0.75, 0.75, true); c.fill();
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + (i * Math.PI) / 5, q = H * (i % 2 ? 0.042 : 0.11); c.lineTo(W / 2 + H * 0.12 + Math.cos(a) * q, H / 2 + Math.sin(a) * q); } c.fill();
  }, { plis });
}

export interface Facade { w: number; etages: number; volets: MatKey; y0?: number; pas?: number; haut?: number; balcons?: 'tous' | 'un-sur-deux' | 'aucun'; cadre?: MatKey }
/** Fenêtres à volets, balcons de fer et bandeaux, sur un mur dans le plan z = 0. */
export function facade(b: Builder, m: THREE.Matrix4 | undefined, o: Facade) {
  const { w, etages } = o, y0 = o.y0 ?? 4.2, e = o.haut ?? 3.3, n = Math.max(1, Math.round(w / (o.pas ?? 3.2))), s = w / n, cadre = o.cadre ?? 'chaux';
  const p = (mat: MatKey, a: number, h: number, d: number, x: number, y: number, z: number) => b.add(mat, new THREE.BoxGeometry(a, h, d).translate(x, y, z), m, false);
  for (let j = 0; j < etages; j++) {
    const y = y0 + j * e;
    p(cadre, w, 0.14, 0.16, 0, y, 0.06);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * s, balcon = o.balcons === 'tous' || (o.balcons !== 'aucun' && (i + j) % 2 === 0);
      p('carreau', 1.05, 2.15, 0.05, x, y + 1.35, 0.02); p(cadre, 1.4, 0.14, 0.14, x, y + 2.5, 0.06); p(cadre, 0.06, 2.1, 0.07, x, y + 1.35, 0.04);
      for (const k of [-1, 1]) p(o.volets, 0.5, 2.15, 0.07, x + k * 0.8, y + 1.35, 0.05);
      if (!balcon) { p(cadre, 1.3, 0.1, 0.22, x, y + 0.24, 0.1); continue; }
      p(cadre, 2.1, 0.13, 0.85, x, y + 0.14, 0.42); p('fer', 2.1, 0.05, 0.05, x, y + 1.12, 0.82);
      for (const k of [-1, 1]) p('fer', 0.05, 0.05, 0.8, x + k * 1.03, y + 1.12, 0.42);
      for (let q = 0; q < 9; q++) p('fer', 0.03, 0.95, 0.03, x - 1.03 + q * 0.2575, y + 0.65, 0.82);
    }
  }
}

/** Immeuble oranais : arcades ou boutiques au rez-de-chaussée, étages à balcons. Façade en z = 0, tournée vers +z. */
export function immeuble(b: Builder, m: THREE.Matrix4, o: Facade & { d: number; mur: MatKey; arcades?: number }) {
  const y0 = o.y0 ?? 4.2, H = y0 + o.etages * (o.haut ?? 3.3) + 0.4, f = o.arcades ?? 0;
  b.add(o.mur, new THREE.BoxGeometry(o.w, H - y0 + 0.3, o.d).translate(0, (H + y0 - 0.3) / 2, -o.d / 2), m);
  b.add(o.mur, new THREE.BoxGeometry(o.w, y0 + 1, o.d - f).translate(0, y0 / 2 - 0.5, -(o.d + f) / 2), m);
  if (f) arcade(b, m, o.mur, -o.w / 2, o.w / 2, Math.round(o.w / 4.4), { y0: -0.5, spring: 2.2, top: y0, z: -0.3, t: 0.6, pile: 1, swell: 1.001 });
  const n = Math.round(o.w / 4.4), s = o.w / n;
  for (let i = 0; i < n; i++) { b.add('carreau', new THREE.BoxGeometry(s - 1.3, 2.5, 0.06).translate(-o.w / 2 + (i + 0.5) * s, 1.5, -f + 0.04), m, false); b.add(o.volets, new THREE.BoxGeometry(s - 1, 0.5, 0.14).translate(-o.w / 2 + (i + 0.5) * s, 3, -f + 0.08), m, false); }
  facade(b, m, o); facade(b, m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -o.d)), { ...o, balcons: 'aucun' });
  b.add('chaux', new THREE.BoxGeometry(o.w + 0.5, 0.4, 0.9).translate(0, H, 0.1), m, false); b.add(o.mur, new THREE.BoxGeometry(o.w, 0.9, 0.3).translate(0, H + 0.5, -0.2), m, false);
}

/** Banc public à lattes de bois et piètements de fonte. `det` reçoit le dessin, `b` le collisionneur. */
export function bancFonte(b: Builder, det: Builder, m: THREE.Matrix4, lattes: MatKey = 'bois') {
  const n: MatKey = 'toileNoire', box = (mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number) => det.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, false);
  for (let q = 0; q < 5; q++) box(lattes, 1.8, 0.035, 0.085, 0, 0.45 - (q === 4 ? 0.012 : 0), -0.18 + q * 0.105); for (let q = 0; q < 4; q++) box(lattes, 1.8, 0.085, 0.03, 0, 0.56 + q * 0.115, -0.26 - q * 0.035);
  // Piètements de fonte cintrés, accoudoirs en volute.
  const cintre = (k: number, e: number, ...p: [number, number][]) => det.add(n, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([z, y]) => v3(k, y, z))), 9, e, 5), m, false);
  for (const k of [-0.78, 0.78]) { cintre(k, 0.024, [0.32, 0], [0.24, 0.12], [0.22, 0.3], [0.27, 0.43], [0.1, 0.43], [-0.22, 0.43]); cintre(k, 0.024, [-0.34, 0], [-0.22, 0.14], [-0.2, 0.32], [-0.26, 0.5], [-0.33, 0.75], [-0.4, 0.98]); cintre(k, 0.02, [-0.32, 0.7], [-0.1, 0.71], [0.16, 0.69], [0.25, 0.63], [0.21, 0.56], [0.15, 0.6]); cintre(k, 0.018, [0.23, 0.42], [0.2, 0.55], [0.18, 0.67]); cintre(k, 0.018, [0.22, 0.2], [0, 0.26], [-0.21, 0.2]); } b.solide(new THREE.BoxGeometry(1.9, 0.9, 0.7).translate(0, 0.45, 0), m);
}
