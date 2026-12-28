export type Vec2 = [number, number];

export interface Source { titre: string; url: string }
export interface Repere { date: string; texte: string }

export interface Place {
  id: string;
  nom: string;
  sousTitre: string;
  /** Centre du lieu dans le monde, en mètres (x = est, z = sud). */
  position: Vec2;
  /** Orientation du monument, en radians. */
  cap: number;
  /** Distance à laquelle le lieu est considéré comme atteint. */
  rayon: number;
  /** Zone de terrain aplanie. */
  plateforme: number;
  /** Largeur du raccord entre la zone aplanie et le relief (90 m par défaut). */
  raccord?: number;
  /** Bord nord (z) d'un belvédère : le relief est abaissé au-delà pour dégager la vue. */
  belvedere?: number;
  /** Borne d'information à l'entrée : position, et direction vers laquelle l'affiche est tournée. */
  borne: { position: Vec2; cap: number };
  /** Emprise où l'on se promène, dans le repère du monument : x0, z0, x1, z1. */
  zone: [number, number, number, number];
  resume: string;
  histoire: string[];
  reperes: Repere[];
  chiffres: { valeur: string; libelle: string }[];
  observer: string;
  pratique: string;
  sources: Source[];
}

export interface Road { id: string; largeur: number; sol: 'asphalte' | 'terre' | 'pave'; points: Vec2[]; /** Demi-fenêtre d'adoucissement du profil, en points de 5 m. */ lissage?: number }

/** Zone bâtie : ellipse dont les rues se bordent de maisons. */
export interface Quartier { centre: Vec2; rayon: Vec2; etages: [number, number]; tuiles: number }

export interface City {
  id: string;
  nom: string;
  /** Dimensions du monde (est-ouest, nord-sud) en mètres, multiples de 200 pour se raccorder au relief lointain. */
  taille: Vec2;
  routes: Road[];
  quartiers: Quartier[];
  panneaux: { position: Vec2; cap: number; lignes: string[]; note: string }[];
  lieux: Place[];
  /** Sans `voiture`, la ville se visite entièrement à pied. */
  depart: { position: Vec2; cap: number; voiture?: { position: Vec2; cap: number } };
}
