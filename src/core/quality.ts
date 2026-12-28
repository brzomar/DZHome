export type Level = 'basse' | 'moyenne' | 'haute';
export interface Quality { ratio: number; shadow: number; shadowHalf: number; grass: number; grassRadius: number; view: number; post: boolean }
export const LEVELS: Record<Level, Quality> = {
  basse: { ratio: 1, shadow: 1024, shadowHalf: 55, grass: 0, grassRadius: 0, view: 380, post: false },
  moyenne: { ratio: 1.35, shadow: 2048, shadowHalf: 75, grass: 5000, grassRadius: 32, view: 750, post: false },
  haute: { ratio: 1.75, shadow: 4096, shadowHalf: 95, grass: 16000, grassRadius: 52, view: 1700, post: true },
};
export function detect(touch: boolean): Level {
  if (touch) return (navigator.hardwareConcurrency ?? 4) >= 8 ? 'moyenne' : 'basse';
  return (navigator.hardwareConcurrency ?? 4) >= 8 ? 'haute' : 'moyenne';
}
export const lower = (l: Level): Level => (l === 'haute' ? 'moyenne' : 'basse');
