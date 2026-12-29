import type * as THREE from 'three';
import type { Place } from '../data/types';
import type { Heightmap } from '../world/heightmap';
import type { Materials } from './kit';
import type { Kind } from '../world/vegetation';

export interface Landmark {
  group: THREE.Group;
  /** Triangles du collisionneur, en coordonnées monde. */
  vertices: Float32Array;
  blocked: (x: number, z: number, margin: number) => boolean;
  trees: { x: number; z: number; kind: Kind; s?: number; y?: number }[];
  /** Point visé par la caméra d'accueil. */
  focus: THREE.Vector3;
  /** Tracés au sol pour la mini-carte, en coordonnées monde. */
  plan: [number, number][][];
  /** Porte vers une scène intérieure : position et point de sortie, en coordonnées monde. */
  /** Pièces mobiles, animées à chaque image. */
  anime?: (t: number) => void;
  porte?: { position: THREE.Vector3; cap: number };
}
export type LandmarkFactory = (place: Place, hm: Heightmap, mats: Materials) => Landmark;
