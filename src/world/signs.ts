import * as THREE from 'three';
import type { Heightmap } from './heightmap';

/** Panneaux routiers posés aux sorties de la ville. */
export function buildSigns(hm: Heightmap) {
  const g = new THREE.Group(), post = new THREE.MeshStandardMaterial({ color: '#8d9392', roughness: 0.5, metalness: 0.6 });
  for (const p of hm.city.panneaux) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128 + p.lignes.length * 128;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#17508f'; c.beginPath(); c.roundRect(14, 14, cv.width - 28, cv.height - 28, 26); c.fill();
    c.fillStyle = '#fff'; c.font = '600 92px "Figtree Variable", sans-serif'; c.textBaseline = 'middle';
    p.lignes.forEach((l, i) => c.fillText(l, 64, 96 + i * 124));
    c.font = '500 50px "Figtree Variable", sans-serif'; c.fillStyle = '#ffd98a'; c.fillText(p.note, 64, cv.height - 62);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const h = (4.6 * cv.height) / 1024, s = new THREE.Group(), y = hm.height(...p.position);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(4.6, h), new THREE.MeshStandardMaterial({ map, roughness: 0.5 })); face.position.set(0, 2.2 + h / 2, 0.06);
    const dos = new THREE.Mesh(new THREE.BoxGeometry(4.6, h, 0.08), post); dos.position.set(0, 2.2 + h / 2, 0);
    s.add(face, dos);
    for (const k of [-1.7, 1.7]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3 + h, 8), post); o.position.set(k, (2.4 + h) / 2 - 0.3, -0.06); s.add(o); }
    s.traverse((o) => { o.castShadow = true; });
    s.position.set(p.position[0], y, p.position[1]); s.rotation.y = p.cap;
    g.add(s);
  }
  return g;
}
