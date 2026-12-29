import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Rig } from './rig';

/**
 * Regroupe la quarantaine de petites pièces du personnage en quelques maillages articulés :
 * une pièce par matière, chaque sommet suivant rigidement son articulation.
 */
export function assembler(r: Rig) {
  const os = [r.hips, r.chest, r.head, r.armL.up, r.armL.low, r.armR.up, r.armR.low, r.legL.up, r.legL.low, r.legL.foot, r.legR.up, r.legR.low, r.legR.foot];
  const lots = new Map<string, { mat: THREE.MeshStandardMaterial; geos: THREE.BufferGeometry[] }>(), pieces: THREE.Mesh[] = [], inv = new THREE.Matrix4(), m = new THREE.Matrix4();
  r.root.updateMatrixWorld(true);
  os.forEach((o, i) => {
    inv.copy(o.matrixWorld).invert();
    const visite = (n: THREE.Object3D) => {
      if (n !== o && os.includes(n as THREE.Group)) return;
      if (n instanceof THREE.Mesh) {
        const mat = n.material as THREE.MeshStandardMaterial, uni = !mat.map && !mat.bumpMap;
        const cle = uni ? `uni ${mat.side} ${mat.metalness > 0.5} ${mat.roughness < 0.45}` : mat.uuid;
        const src = n.geometry as THREE.BufferGeometry, g = src.index ? src.toNonIndexed() : src.clone(), nb = g.getAttribute('position').count;
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', ...(uni ? [] : ['uv'])].includes(k)) g.deleteAttribute(k);
        g.applyMatrix4(m.multiplyMatrices(inv, n.matrixWorld));
        const col = new Float32Array(nb * 3), idx = new Uint16Array(nb * 4), poids = new Float32Array(nb * 4);
        for (let v = 0; v < nb; v++) { col[v * 3] = mat.color.r; col[v * 3 + 1] = mat.color.g; col[v * 3 + 2] = mat.color.b; idx[v * 4] = i; poids[v * 4] = 1; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        g.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(poids, 4));
        if (!lots.has(cle)) lots.set(cle, { mat, geos: [] });
        lots.get(cle)!.geos.push(g); pieces.push(n);
      }
      n.children.forEach(visite);
    };
    visite(o);
  });
  const garde = new Set([...lots.values()].map((l) => l.mat));
  for (const p of pieces) { p.removeFromParent(); p.geometry.dispose(); if (!garde.has(p.material as THREE.MeshStandardMaterial)) (p.material as THREE.Material).dispose(); }
  // Les sommets sont déjà dans le repère de leur articulation : les matrices inverses sont neutres.
  const squelette = new THREE.Skeleton(os as unknown as THREE.Bone[], os.map(() => new THREE.Matrix4()));
  for (const { mat, geos } of lots.values()) {
    mat.color.set('#fff'); mat.vertexColors = true;
    const s = new THREE.SkinnedMesh(mergeGeometries(geos), mat);
    s.bind(squelette, new THREE.Matrix4());
    s.frustumCulled = false; s.castShadow = s.receiveShadow = true;
    r.root.add(s);
  }
  return r;
}
