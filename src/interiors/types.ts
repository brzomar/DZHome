import type * as THREE from 'three';

/** Scène fermée, rangée loin sous le terrain et affichée seule. */
export interface Interior {
  titre: string; note: string; entrer: string;
  group: THREE.Group;
  /** Triangles du collisionneur, en coordonnées monde. */
  vertices: Float32Array;
  arrivee: THREE.Vector3; cap: number;
  sortie: THREE.Vector3;
  air: { brume: string; pres: number; loin: number; ciel: string; sol: string; force: number; reflets: number };
}
