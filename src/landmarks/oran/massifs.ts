import * as THREE from 'three';
import { rng } from '../../core/math';

const TONS = ['#d8324a', '#ef5f86', '#f6a6bd', '#fbf1ee', '#c92a35'].map((c) => new THREE.Color(c));

/** Fleurs à cinq pétales piquées sur des buissons bas : [x, z, taille], toutes en un seul dessin. */
export function massifs(l: [number, number, number][], sol: (x: number, z: number) => number, n = 22, tons = TONS, taille = 1) {
  const r = rng(91), pos: number[] = [0, 0.012, 0], col: number[] = [1, 0.8, 0.35], ix: number[] = [];
  for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; for (const [d, q, y] of [[-0.42, 0.72, 0.03], [0, 1, 0.045], [0.42, 0.72, 0.03]]) { pos.push(Math.cos(a + d) * q, y * 4, Math.sin(a + d) * q); col.push(1, 1, 1); } const b = 1 + i * 3; ix.push(0, b + 1, b, 0, b + 2, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.userData.propre = true;
  const o = new THREE.InstancedMesh(g, m, l.length * n), M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  l.forEach(([x, z, t], k) => { const ton = tons[Math.floor(r() * tons.length)]; for (let i = 0; i < n; i++) {
    // Une fleur sur le dessus d'un demi-ballon de feuilles, tournée vers l'extérieur.
    const a = r() * 6.28, h = 0.15 + r() * 0.85, c = Math.sqrt(1 - h * h); d.set(Math.cos(a) * c, h, Math.sin(a) * c); p.set(x + d.x * 0.34 * t, sol(x, z) + 0.1 + d.y * 0.5 * t, z + d.z * 0.34 * t); d.y += 0.5; d.normalize();
    const s = (0.035 + r() * 0.022) * taille; o.setMatrixAt(k * n + i, M.compose(p, q.setFromUnitVectors(Y, d), new THREE.Vector3(s, s, s))); o.setColorAt(k * n + i, ton.clone().multiplyScalar(0.75 + r() * 0.35));
  } });
  o.name = 'fleurs'; o.receiveShadow = true; o.computeBoundingSphere(); return o;
}
