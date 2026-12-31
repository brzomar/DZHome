import { CONTOUR } from '../data/algerie';

/** Projection de la carte : 50 unités par degré de latitude, longitudes resserrées comme au centre du pays. */
export const L = 912, H = 907, carte = (lon: number, lat: number): [number, number] => [(lon + 8.68) * 44.15, (37.1 - lat) * 50];
const POINTS = CONTOUR.map(([a, b]) => carte(a, b));
export const PAYS = `M${POINTS.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;

/** Traîne de la lumière : retard en part du tour, taille et force de chaque point. */
const TRAINE = [[0, 1, 1], [0.008, 0.72, 0.62], [0.017, 0.62, 0.5], [0.027, 0.54, 0.4], [0.038, 0.47, 0.31], [0.05, 0.4, 0.23], [0.063, 0.34, 0.15]], TOUR = 5200;

/** Le contour de l'Algérie qui se dessine sur fond noir, et la lumière qui court le long de ses frontières. */
export const traceHTML = `<span class="trace" aria-hidden="true"><svg viewBox="0 0 ${L} ${H}"><path class="fond" d="${PAYS}"/><path class="halo" pathLength="1" d="${PAYS}"/><path class="trait" pathLength="1" d="${PAYS}"/></svg>${TRAINE.map(([, t, f], i) => `<i${i ? '' : ' class="tete"'} style="--t:${t};--f:${f}"></i>`).join('')}</span>`;

let tour: Keyframe[] | undefined;
/** Le tour du pays à vitesse constante, en part de la carte. */
function etapes() {
  if (tour) return tour;
  const l = [...POINTS, POINTS[0]], s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  let i = 1; const N = 120;
  return tour = Array.from({ length: N + 1 }, (_, k) => { const d = (k / N) * s[s.length - 1]; while (i < l.length - 1 && s[i] < d) i++; const t = (d - s[i - 1]) / (s[i] - s[i - 1] || 1); return { transform: `translate(${(((l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t) / L) * 100).toFixed(2)}%, ${(((l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t) / H) * 100).toFixed(2)}%)` }; });
}

/** Lance ou arrête la lumière. Seul un déplacement est animé : le navigateur le poursuit même pendant que le monde se construit. */
export function eclairer(hote: HTMLElement, on: boolean) {
  hote.querySelectorAll<HTMLElement>('.trace i').forEach((e, k) => {
    e.getAnimations().forEach((a) => a.cancel());
    if (on && !matchMedia('(prefers-reduced-motion: reduce)').matches) e.animate(etapes(), { duration: TOUR, iterations: Infinity, delay: TOUR * (TRAINE[k][0] - 1) - 1 });
  });
}
