import type * as THREE from 'three';

/** Scène fermée, rangée loin sous le terrain et affichée seule. */
export interface Interior {
  titre: string; note: string;
  group: THREE.Group;
  /** Triangles du collisionneur, en coordonnées monde. */
  vertices: Float32Array;
  /** Un seuil par porte du monument : où l'on arrive, vers où l'on regarde, d'où l'on ressort. */
  seuils: { arrivee: THREE.Vector3; cap: number; sortie: THREE.Vector3; texte?: string }[];
  /** Donne à la salle ses propres matières, dans la version affichée, puis rend celles de la ville. */
  habiller?: (version: (m: THREE.Material) => THREE.Material) => void; rendre?: () => void;
  air: { brume: string; pres: number; loin: number; ciel: string; sol: string; force: number; reflets: number };
}
