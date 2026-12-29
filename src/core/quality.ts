export type Level = 'basse' | 'moyenne' | 'haute';
export interface Quality {
  /** Densité de pixels maximale ; sur téléphone elle baisse d'elle-même si l'affichage ralentit. */
  ratio: number;
  shadow: number; shadowHalf: number;
  /** Ombres recalculées une image sur n. */
  shadowEvery: number;
  grass: number; grassRadius: number;
  /** Distance des arbres détaillés, puis de tout arbre. */
  detail: number; view: number;
  /** Distance au-delà de laquelle les autres monuments ne sont plus dessinés. */
  monuments: number;
  post: boolean;
}
export const LEVELS: Record<Level, Quality> = {
  basse: { ratio: 1.25, shadow: 1024, shadowHalf: 38, shadowEvery: 3, grass: 0, grassRadius: 0, detail: 32, view: 260, monuments: 190, post: false },
  moyenne: { ratio: 1.6, shadow: 2048, shadowHalf: 60, shadowEvery: 2, grass: 3500, grassRadius: 26, detail: 60, view: 520, monuments: 330, post: false },
  haute: { ratio: 1.75, shadow: 4096, shadowHalf: 95, shadowEvery: 1, grass: 16000, grassRadius: 52, detail: 150, view: 1700, monuments: 1e9, post: true },
};
/** Beaucoup de téléphones modestes ont huit cœurs : la mémoire les distingue mieux. Safari ne la donne pas, et ses appareils suivent. */
export function detect(touch: boolean): Level {
  const memoire = (navigator as { deviceMemory?: number }).deviceMemory, coeurs = navigator.hardwareConcurrency ?? 4;
  if (touch) return memoire === undefined ? (/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'moyenne' : 'basse') : memoire >= 8 && coeurs >= 8 ? 'moyenne' : 'basse';
  return coeurs >= 8 ? 'haute' : 'moyenne';
}
export const lower = (l: Level): Level => (l === 'haute' ? 'moyenne' : 'basse');
