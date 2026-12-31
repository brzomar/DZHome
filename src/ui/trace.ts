import { CONTOUR } from '../data/algerie';
import { peindre, type Tableau } from './trace-dessin';

/** Projection de la carte : 50 unités par degré de latitude, longitudes resserrées comme au centre du pays. */
export const L = 912, H = 907, carte = (lon: number, lat: number): [number, number] => [(lon + 8.68) * 44.15, (37.1 - lat) * 50];
const POINTS = CONTOUR.map(([a, b]) => carte(a, b));
export const PAYS = `M${POINTS.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;

/** Le contour de l'Algérie, dessiné par la lumière qui court le long de ses frontières. La toile déborde un peu, pour le halo. */
export const traceHTML = '<span class="trace" aria-hidden="true"><canvas></canvas></span>';

const MARGE = 0.1;
function tableau(tour: number): Tableau {
  const l = [...POINTS, POINTS[0]], s = [0], k = 1 / (Math.max(L, H) * (1 + MARGE * 2)); for (let i = 1; i < l.length; i++) s.push(s[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  return { p: l.map(([x, y]) => [(x + L * MARGE) * k, (y + L * MARGE) * k]), s: s.map((v) => v / s[s.length - 1]), tour };
}

interface Toile { id: number; dehors: boolean; image: number }
const toiles = new WeakMap<HTMLCanvasElement, Toile>();
let ouvrier: Worker | null | undefined, suivant = 0;

/** Lance ou arrête la lumière. Le dessin se fait dans un fil à part quand le navigateur le permet : il ne se fige pas pendant que le monde se construit. */
export function eclairer(hote: HTMLElement, on: boolean) {
  const c = hote.querySelector<HTMLCanvasElement>('.trace canvas'); if (!c) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, taille = Math.round((c.clientWidth || 300) * Math.min(2, devicePixelRatio || 1)), tour = hote.id === 'fondu' ? 1500 : 2600;
  let t = toiles.get(c);
  if (!t) {
    if (!on) return;
    toiles.set(c, t = { id: suivant++, dehors: false, image: 0 });
    if (!calme && 'transferControlToOffscreen' in c && typeof Worker === 'function') try {
      ouvrier ??= new Worker(new URL('./trace.worker.ts', import.meta.url), { type: 'module' });
      c.width = c.height = taille; const o = c.transferControlToOffscreen(); t.dehors = true; ouvrier.postMessage({ id: t.id, c: o, t: tableau(tour) }, [o]);
    } catch { ouvrier = null; }
  }
  if (t.dehors) { ouvrier!.postMessage({ id: t.id, on, taille }); return; }
  cancelAnimationFrame(t.image); const p = c.getContext('2d')!; if (!on) { p.clearRect(0, 0, c.width, c.height); return; }
  c.width = c.height = taille; const l = tableau(tour), debut = performance.now(), pas = () => { peindre(p, l, performance.now() - debut, calme); if (!calme) t.image = requestAnimationFrame(pas); }; pas();
}
