import * as THREE from 'three';
import type { Level } from '../core/quality';

/** Pièce de vitrage relevée sur un monument : ses triangles, sa taille et sa direction. */
export interface Vitrage { pos: number[]; uv: number[]; l: number; h: number; axe: THREE.Vector3; y: number; vitrail: boolean }
/** Ce qui entoure le lieu, en coordonnées monde. */
export interface Alentours { hauteur: (x: number, z: number) => number; lampadaires: [number, number, number][]; arbres: { x: number; z: number }[] }
export interface Releve { vitrages: Vitrage[]; /** Lampes, en local : centre, puis 1 pour les grandes. */ lampes: [number, number, number, number][]; carte: THREE.Texture; caches: THREE.Object3D[] }
/** Demi-côté de la carte du sol, en mètres. */
export const PORTEE = 76;

/** Relève tout seul ce qu'il faut à l'ambiance du soir : vitres, lampes, et carte du sol (rouge : lueurs, vert : ombres de contact). */
export function releverLieu(groupe: THREE.Group, a: Alentours, level: Level): Releve {
  groupe.updateMatrixWorld(true);
  const inv = groupe.matrixWorld.clone().invert(), vitrages: Vitrage[] = [], lampes: Releve['lampes'] = [], caches: THREE.Object3D[] = [], pieds: [number, number, number, number][] = [], v = new THREE.Vector3(), b = new THREE.Box3();
  groupe.traverse((o) => {
    const m = o as THREE.Mesh, { cle, parts } = m.userData as { cle?: string; parts?: number[] }; if (!m.isMesh || !cle || !parts) return;
    const p = m.geometry.getAttribute('position'), rel = inv.clone().multiply(m.matrixWorld), verre = cle === 'carreau' || cle === 'cobalt'; let i0 = 0;
    if (verre) caches.push(m);
    for (const n of parts) {
      b.makeEmpty(); for (let i = i0; i < i0 + n; i++) b.expandByPoint(v.fromBufferAttribute(p, i)); b.applyMatrix4(rel);
      if (verre) vitrages.push(...vitrer(p, i0, n, rel, cle === 'cobalt'));
      else if (cle === 'lampe') { b.getCenter(v); const r = b.getSize(new THREE.Vector3()).length() / 2; if (!lampes.some((l) => Math.hypot(l[0] - v.x, l[1] - v.y, l[2] - v.z) < 0.6)) lampes.push([v.x, v.y, v.z, r > 0.2 ? 1 : 0]); }
      else {
        const l = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y;
        if (h > 0.3 && l < 4.6 && d < 4.6 && Math.max(l, d) > 0.09) { b.getCenter(v); const bas = b.min.y; v.setY(0).applyMatrix4(groupe.matrixWorld); const y = a.hauteur(v.x, v.z) - groupe.matrixWorld.elements[13]; if (bas - y < 0.3 && b.max.y > y + 0.3) pieds.push([v.x, v.z, l, d]); }
      }
      i0 += n;
    }
  });
  return { vitrages, lampes, caches, carte: carteDuSol(groupe, a, level, vitrages, lampes, pieds) };
}

/** Garde d'une vitre ses deux grandes faces, avec des coordonnées en part de sa taille. */
function vitrer(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i0: number, n: number, rel: THREE.Matrix4, vitrail: boolean): Vitrage[] {
  const t: { q: THREE.Vector3[]; n: THREE.Vector3; aire: number }[] = [];
  for (let i = i0; i < i0 + n; i += 3) { const q = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k).applyMatrix4(rel)), c = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])), aire = c.length(); if (aire > 1e-6) t.push({ q, n: c.divideScalar(aire), aire }); }
  const g = t.filter((e) => Math.abs(e.n.y) < 0.4).sort((x, y) => y.aire - x.aire)[0]; if (!g) return [];
  return [1, -1].flatMap((s) => {
    const nor = g.n.clone().multiplyScalar(s), f = t.filter((e) => e.n.dot(nor) > 0.96); if (!f.length) return [];
    const axe = new THREE.Vector3(0, 1, 0).cross(nor).normalize(), u = f.flatMap((e) => e.q.map((q) => q.dot(axe))), y = f.flatMap((e) => e.q.map((q) => q.y)), u0 = Math.min(...u), y0 = Math.min(...y), l = Math.max(...u) - u0, h = Math.max(...y) - y0;
    if (l < 0.2 || h < 0.3) return [];
    return [{ pos: f.flatMap((e) => e.q.flatMap((q) => [q.x, q.y, q.z])), uv: u.flatMap((e, i) => [(e - u0) / l, (y[i] - y0) / h]), l, h, axe, y: y0 + h / 2, vitrail }];
  });
}

/** Une vitrine de boutique : large, et au niveau de la rue. */
export const boutique = (e: Vitrage) => !e.vitrail && e.y < 2.6 && e.l > 2.3;

function carteDuSol(groupe: THREE.Group, a: Alentours, level: Level, vitrages: Vitrage[], lampes: Releve['lampes'], pieds: [number, number, number, number][]) {
  const T = level === 'haute' ? 1024 : 512, k = T / (PORTEE * 2), cv = document.createElement('canvas'), c = cv.getContext('2d')!, o = new THREE.Vector3().setFromMatrixPosition(groupe.matrixWorld), w = new THREE.Vector3(); cv.width = cv.height = T;
  c.fillStyle = '#000'; c.fillRect(0, 0, T, T); c.globalCompositeOperation = 'lighter';
  const tampon = (t: string, pas: [number, number][]) => { const s = document.createElement('canvas'), x = s.getContext('2d')!; s.width = s.height = 64; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [e, f] of pas) g.addColorStop(e, `rgba(${t},${f})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return s; };
  const lueur = tampon('255,0,0', [[0, 1], [0.2, 0.72], [0.45, 0.32], [0.72, 0.09], [1, 0]]), ombre = tampon('0,255,0', [[0, 1], [0.45, 0.85], [0.7, 0.4], [0.87, 0.1], [1, 0]]);
  const pose = (s: HTMLCanvasElement, x: number, z: number, l: number, d: number, f: number) => { c.globalAlpha = f; c.drawImage(s, (x - o.x - l / 2 + PORTEE) * k, (z - o.z - d / 2 + PORTEE) * k, l * k, d * k); };
  for (const [x, , z] of a.lampadaires) pose(lueur, x, z, 13, 13, 0.75);
  for (const [x, y, z, g] of lampes) { w.set(x, y, z).applyMatrix4(groupe.matrixWorld); const h = w.y - a.hauteur(w.x, w.z); if (h > 0.4 && h < 12) pose(lueur, w.x, w.z, g ? 13 : 6, g ? 13 : 6, g ? 0.75 : 0.4); }
  for (const e of vitrages) if (boutique(e)) { let x = 0, z = 0; const n = e.pos.length / 3; for (let i = 0; i < n; i++) { x += e.pos[i * 3] / n; z += e.pos[i * 3 + 2] / n; } w.set(x + e.axe.z * -1.5, e.y, z + e.axe.x * 1.5).applyMatrix4(groupe.matrixWorld); pose(lueur, w.x, w.z, e.l + 4.5, e.l + 4.5, 0.42); }
  // Le tour du socle déborde d'une trentaine de centimètres, davantage pour ce qui est large.
  for (const [x, z, l, d] of pieds) pose(ombre, x, z, l * 1.25 + 0.55, d * 1.25 + 0.55, Math.max(l, d) < 0.3 ? 0.4 : 0.62);
  for (const { x, z } of a.arbres) pose(ombre, x, z, 2.1, 2.1, 0.8);
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 4; return t;
}
