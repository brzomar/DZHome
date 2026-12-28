import RAPIER from '@dimforge/rapier3d-compat';
import type { Heightmap } from '../world/heightmap';
import { CELL } from '../world/heightmap';
import type { TreeSpot } from '../world/vegetation';

/** Groupes : 1 = décor, 2 = troncs, 4 = acteurs. */
export const GROUPS = { decor: (1 << 16) | 0xffff, tronc: (2 << 16) | 0xffff, acteur: (4 << 16) | 0xffff, camera: (0xffff << 16) | 1 };

export function addTerrain(world: RAPIER.World, hm: Heightmap) {
  const rows = hm.nz, cols = hm.nx, h = new Float32Array((rows + 1) * (cols + 1));
  for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) h[i * (rows + 1) + j] = hm.data[j * (cols + 1) + i];
  world.createCollider(RAPIER.ColliderDesc.heightfield(rows, cols, h, { x: cols * CELL, y: 1, z: rows * CELL }).setFriction(1).setCollisionGroups(GROUPS.decor));
  // Murs invisibles aux limites du monde.
  for (const [x, z, hx, hz] of [[hm.halfX - 6, 0, 1, hm.halfZ], [-hm.halfX + 6, 0, 1, hm.halfZ], [0, hm.halfZ - 6, hm.halfX, 1], [0, -hm.halfZ + 6, hm.halfX, 1]])
    world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 400, hz).setTranslation(x, 0, z).setCollisionGroups(GROUPS.tronc));
}

export function addTrimesh(world: RAPIER.World, vertices: Float32Array) {
  const idx = Uint32Array.from({ length: vertices.length / 3 }, (_, i) => i);
  world.createCollider(RAPIER.ColliderDesc.trimesh(vertices, idx).setFriction(0.8).setCollisionGroups(GROUPS.decor));
}

export function addTrunks(world: RAPIER.World, trunks: TreeSpot[]) {
  for (const t of trunks) world.createCollider(RAPIER.ColliderDesc.cylinder(1.5, t.r).setTranslation(t.x, t.y + 1.5, t.z).setCollisionGroups(GROUPS.tronc));
}
