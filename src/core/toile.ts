/** Finesse des textures peintes : 1 sur ordinateur, réduite sur téléphone pour la mémoire et le temps de création. */
export const finesse = { textures: 1 };

/** Toile de dessin : on y peint toujours en taille nominale, elle est stockée à la finesse choisie. */
export function toile(w: number, h = w) {
  const c = document.createElement('canvas'), k = finesse.textures;
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d')!.scale(k, k);
  return c;
}
export const anisotropie = () => (finesse.textures < 1 ? 2 : 8);
