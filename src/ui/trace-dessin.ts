/** Contour en parts de la toile, longueur parcourue à chaque point (de 0 à 1), et durée d'un tour en millisecondes. */
export interface Tableau { p: [number, number][]; s: number[]; tour: number }
type Pinceau = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const TRAINE = 0.07;

/** Trace le contour de `a` à `b`, en parts du tour, et rend le point d'arrivée. */
function chemin(c: Pinceau, { p, s }: Tableau, a: number, b: number, n: number) {
  const au = (u: number, i: number): [number, number] => { const k = (u - s[i - 1]) / (s[i] - s[i - 1] || 1); return [(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k) * n, (p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k) * n]; };
  let i = 1; while (i < s.length - 1 && s[i] < a) i++;
  c.beginPath(); c.moveTo(...au(a, i)); while (i < s.length - 1 && s[i] < b) { c.lineTo(p[i][0] * n, p[i][1] * n); i++; }
  const fin = au(b, i); c.lineTo(...fin); return fin;
}

/** Une seule horloge : la lumière avance, et le trait n'existe que là où elle est passée. Au tour suivant, elle repasse sur le trait qui s'éteint. */
export function peindre(c: Pinceau, t: Tableau, ms: number, fixe = false) {
  const n = c.canvas.width, e = n / 560, tour = Math.floor(ms / t.tour), u = fixe ? 1 : (ms / t.tour) % 1;
  c.clearRect(0, 0, n, n); c.lineJoin = c.lineCap = 'round';
  const trait = (a: number, b: number, w: number, style: string) => { const f = chemin(c, t, a, b, n); c.lineWidth = w * e; c.strokeStyle = style; c.stroke(); return f; };
  if (tour > 0 && !fixe) trait(u, 1, 2.2, `rgb(63 224 140 / ${(0.85 - 0.6 * Math.min(1, u * 4)).toFixed(3)})`);
  trait(0, u, 11, 'rgb(40 220 130 / .13)'); trait(0, u, 2.4, '#3fe08c');
  if (fixe) return;
  // Traîne : le trait blanchit en approchant de la lumière.
  for (let k = 0; k < 10; k++) { const a = u - TRAINE * (1 - k / 10), b = u - TRAINE * (1 - (k + 1) / 10); if (b > 0) trait(Math.max(0, a), b, 2.4 + k * 0.16, `rgb(200 255 225 / ${(k * 0.09).toFixed(2)})`); }
  const [x, y] = chemin(c, t, 0, u, n);
  for (const [r, f] of [[46, [[0, 'rgb(110 255 180 / .55)'], [0.35, 'rgb(30 215 120 / .2)'], [1, 'rgb(30 215 120 / 0)']]], [12, [[0, '#fff'], [0.35, 'rgb(190 255 220 / .95)'], [1, 'rgb(90 255 170 / 0)']]]] as [number, [number, string][]][]) {
    const g = c.createRadialGradient(x, y, 0, x, y, r * e); for (const [k, s] of f) g.addColorStop(k, s); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * e, 0, 7); c.fill();
  }
}
