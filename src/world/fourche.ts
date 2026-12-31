import type { RoadPath } from './heightmap';

type P = [number, number];
/** Point d'une ligne brisée le plus proche de `p`, et sa distance. */
const pied = (l: P[], [x, z]: P): { q: P; d: number } => {
  let r = { q: l[0], d: Infinity };
  for (let i = 1; i < l.length; i++) {
    const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), q: P = [ax + dx * t, az + dz * t], d = Math.hypot(x - q[0], z - q[1]);
    if (d < r.d) r = { q, d };
  }
  return r;
};

/** Îlot entre deux rues parties du même point : ses deux rives au ras des chaussées, sa pointe arrondie de rayon `R`, et le sommet où les chaussées se séparent. Coordonnées monde ; `jeu` : écart entre chaussée et bordure. */
export function fourche(a: RoadPath, b: RoadPath, R: number, jeu = 0.05) {
  const ea = a.road.largeur / 2 + jeu, eb = b.road.largeur / 2 + jeu;
  /** Rive de `de` tournée vers `vers`, un point tous les 25 cm, une fois les chaussées séparées. */
  const rive = (de: P[], e: number, vers: P[], autre: number) => {
    const out: P[] = [];
    for (let i = 1; i < de.length; i++) {
      const [ax, az] = de[i - 1], [bx, bz] = de[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.25);
      for (let k = 0; k < n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n, v = pied(vers, [x, z]).q, s = Math.sign((v[0] - x) * -(bz - az) + (v[1] - z) * (bx - ax)), p: P = [x - (s * e * (bz - az)) / l, z + (s * e * (bx - ax)) / l];
        if (pied(vers, p).d >= autre && pied(de, p).d >= e - 0.02) out.push(p);
      }
    }
    return out;
  };
  const A = rive(a.pts as P[], ea, b.pts as P[], eb), B = rive(b.pts as P[], eb, a.pts as P[], ea), sommet: P = [(A[0][0] + B[0][0]) / 2, (A[0][1] + B[0][1]) / 2];
  let c = sommet; for (const p of A) { const q = pied(B, p).q; c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (Math.min(pied(A, c).d, pied(B, c).d) >= R) break; }
  // Les rues ne sont pas symétriques : on ajuste le centre jusqu'à ce que la pointe touche les deux rives.
  for (let k = 0; k < 40; k++) for (const l of [A, B]) { const { q, d } = pied(l, c), f = (0.5 * (R - d)) / (d || 1); c = [c[0] + (c[0] - q[0]) * f, c[1] + (c[1] - q[1]) * f]; }
  const ta = pied(A, c).q, tb = pied(B, c).q, angle = (p: P) => Math.atan2(p[1] - c[1], p[0] - c[0]), fin = angle(sommet), tour = (x: number) => Math.atan2(Math.sin(x - fin), Math.cos(x - fin)), a0 = tour(angle(ta)), a1 = tour(angle(tb));
  const arc = (r: number, n = 16): P[] => Array.from({ length: n + 1 }, (_, i) => { const w = fin + a0 + ((a1 - a0) * i) / n; return [c[0] + Math.cos(w) * r, c[1] + Math.sin(w) * r]; });
  const apres = (l: P[], t: P) => l.slice(l.reduce((m, p, i) => (Math.hypot(p[0] - t[0], p[1] - t[1]) < Math.hypot(l[m][0] - t[0], l[m][1] - t[1]) ? i : m), 0) + 1);
  return { sommet, arc, rives: [apres(A, ta), apres(B, tb)] as [P[], P[]] };
}
/** Rayon de la pointe de l'îlot de Disco Maghreb. */
export const POINTE = 1.6;
