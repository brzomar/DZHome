import { peindre, type Tableau } from './trace-dessin';

// Le dessin vit hors du fil principal : il reste fluide pendant que le monde se construit.
const toiles = new Map<number, { c: OffscreenCanvas; t: Tableau; debut: number }>();
let vivant = false;
const image = (cb: () => void) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(cb) : setTimeout(cb, 16));
function boucle() {
  vivant = false;
  for (const { c, t, debut } of toiles.values()) if (debut >= 0) { peindre(c.getContext('2d')!, t, performance.now() - debut); vivant = true; }
  if (vivant) image(boucle);
}
self.onmessage = ({ data: d }: MessageEvent) => {
  if (d.c) toiles.set(d.id, { c: d.c, t: d.t, debut: -1 });
  const o = toiles.get(d.id)!;
  if (d.on === undefined) return;
  if (d.on) { if (d.taille && o.c.width !== d.taille) o.c.width = o.c.height = d.taille; o.debut = performance.now(); if (!vivant) { vivant = true; boucle(); } }
  else { o.debut = -1; o.c.getContext('2d')!.clearRect(0, 0, o.c.width, o.c.height); }
};
