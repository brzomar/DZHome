import type * as THREE from 'three';
import type { Place } from '../data/types';
import type { Heightmap } from '../world/heightmap';
import type { Materials } from './kit';
import type { Decor } from './realiste';
import type { SalleOuverte } from '../interiors/clarte';
import type { Kind } from '../world/vegetation';

/** Véhicule articulé en circulation, en coordonnées monde. */
export interface Rame {
  caisses: { x: number; y: number; z: number; cap: number; /** Demi-longueur. */ l: number; visible: boolean }[];
  /** Coups de cloche donnés depuis le départ. */
  coups: number;
  /** Allure, de 0 (arrêt) à 1 et plus. */
  elan: number;
  pousser(x: number, z: number): [number, number];
}
import type { Pack } from './denrees';
export interface Landmark {
  group: THREE.Group;
  /** Petits détails, dessinés seulement à moins de `portee` mètres du visiteur (position monde). */
  proches?: { objet: THREE.Object3D; x: number; z: number; portee: number; /** Prévenu de la distance du visiteur. */ suivre?: (d: number) => void }[];
  /** Remplace les marchandises dessinées par les vraies, ou les remet avec `null`. */
  marchandises?: (pack: Pack | null) => void;
  /** Triangles du collisionneur, en coordonnées monde. */
  vertices: Float32Array;
  blocked: (x: number, z: number, margin: number) => boolean;
  trees: { x: number; z: number; kind: Kind; s?: number; y?: number }[];
  /** Point visé par la caméra d'accueil. */
  focus: THREE.Vector3;
  /** Tracés au sol pour la mini-carte, en coordonnées monde. */
  plan: [number, number][][];
  /** Portes vers la scène intérieure, dans le même ordre que ses seuils, en coordonnées monde. */
  /** Pièces mobiles, animées à chaque image. */
  anime?: (t: number, visiteur?: THREE.Vector3 | null) => void;
  /** Rame en circulation, que le visiteur ne peut pas traverser. */
  rame?: Rame;
  /** Ce qu'il faut au mode réaliste, pour les lieux qui l'ont. */
  decor?: Decor;
  portes: { position: THREE.Vector3; cap: number }[];
  /** Salle ouverte, où l'on entre en marchant. */
  salle?: SalleOuverte;
}
export type LandmarkFactory = (place: Place, hm: Heightmap, mats: Materials) => Landmark;
