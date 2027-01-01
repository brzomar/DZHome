export type Vec2 = [number, number];
type Zone4 = [number, number, number, number];

/** Relief naturel d'une ville, avant les aplats, les routes et les monuments. */
export interface Relief {
  hauteur(x: number, z: number): number;
  /** Altitude des rues et des lieux qui les bordent. */
  sol: number;
  /** Niveau de la mer, s'il y en a une. */
  mer?: number;
  /** Fond de vallée verdoyant. */
  humide?(x: number, z: number): boolean;
  /** Versants plantés de pins. */
  pinede(x: number, z: number): boolean;
}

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
  /** Plus bas que cette hauteur (relative au lieu), le visiteur est tombé : on le ramène à l'arrivée. */
  plancher?: number;
  /** Rayon où les routes ne modifient pas le relief. */
  plat?: number;
  /** Visible de loin : dessiné quelle que soit la distance. */
  repere?: boolean;
  /** Borne d'information à l'entrée : position, et direction vers laquelle l'affiche est tournée. */
  borne: { position: Vec2; cap: number };
  /** Point d'arrivée, s'il n'est pas devant la borne ; `hauteur` : au-dessus du centre du lieu. */
  arrivee?: { position: Vec2; hauteur: number; cap: number };
  /** Emprise où l'on se promène, dans le repère du monument : x0, z0, x1, z1. */
  zone: [number, number, number, number];
  /** On peut entrer : le lieu a une scène intérieure. */
  interieur?: true;
  resume: string;
  histoire: string[];
  reperes: Repere[];
  chiffres: { valeur: string; libelle: string }[];
  observer: string;
  pratique: string;
  sources: Source[];
}

export interface Road { id: string; largeur: number; sol: 'asphalte' | 'terre' | 'pave'; points: Vec2[]; /** Demi-fenêtre d'adoucissement du profil, en points de 5 m. */ lissage?: number; /** Altitude imposée à chaque point, ou `null` pour suivre le relief ; le terrain s'y accorde. */ niveaux?: (number | null)[]; /** Rue partie du même point : le creux entre les deux chaussées, devant l'îlot, est goudronné. */ fourche?: string }

/** Zone bâtie : ellipse dont les rues se bordent de maisons. */
export interface Quartier { centre: Vec2; rayon: Vec2; etages: [number, number]; tuiles: number }

export interface City {
  id: string;
  nom: string;
  /** Position sur la carte du pays, et écart en pixels de son étiquette. */
  carte: { lon: number; lat: number; etiquette: [number, number] };
  relief: Relief;
  /** Nature et ville au loin, en mode réaliste ; zones : x0, z0, x1, z1. */
  nature: { falaises: Zone4; garrigue: Zone4; /** Roche claire, ocre et grise. */ roche: [string, string, string]; horizon: { zone: Zone4; centre: Vec2; /** Hauteur des immeubles. */ haut?: number; /** Lieux de pleine nature, d'où la ville ne se voit pas. */ sauf?: string[] } };
  /** Aplats supplémentaires, hors des lieux. */
  terrasses?: { position: Vec2; rayon: number; raccord: number; altitude: number; /** Demi-côtés : la terrasse est alors rectangulaire, et `rayon` ne sert plus. */ demi?: Vec2; /** Montée vers le sud, en mètres par mètre. */ pente?: number; /** Les routes voisines ne la déforment pas. */ ferme?: boolean }[];
  /** Dimensions du monde (est-ouest, nord-sud) en mètres, multiples de 200 pour se raccorder au relief lointain. */
  taille: Vec2;
  routes: Road[];
  quartiers: Quartier[];
  panneaux: { position: Vec2; cap: number; lignes: string[]; note: string }[];
  lieux: Place[];
  /** Sans `voiture`, la ville se visite entièrement à pied. */
  depart: { position: Vec2; cap: number; voiture?: { position: Vec2; cap: number } };
}
