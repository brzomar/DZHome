/** Charpente des arbres réalistes : tronc et branches en tubes, puis touffes de feuillage au bout. Sert au jeu et à scripts/objets.mjs, qui en tire les silhouettes lointaines. */
export type Essence = 'pin' | 'feuillu' | 'olive' | 'oranger';
export interface Charpente { /** Branches : points x, y, z et rayon. */ bois: [number, number, number, number][][]; /** Touffes : centre, taille, et creux (0 au cœur, 1 au bord). */ touffes: [number, number, number, number, number][]; haut: number; large: number }
const alea = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const cadre = (bois: Charpente['bois'], touffes: Charpente['touffes']): Charpente => ({ bois, touffes, haut: Math.max(...touffes.map((t) => t[1] + t[3] * 0.52)), large: Math.max(...touffes.map((t) => Math.hypot(t[0], t[2]) + t[3] * 0.5)) });
export function charpente(k: Essence, graine: number): Charpente {
  const r = alea(graine * 7919 + 13), bois: Charpente['bois'] = [], touffes: Charpente['touffes'] = [], j = (a: number) => (r() - 0.5) * a;
  const branche = (a: number[], b: number[], r0: number, r1: number, n: number, fleche: number, ondule: number) => {
    const p: [number, number, number, number][] = [], q = [j(1), j(1), j(1), j(1)];
    for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(t * Math.PI); p.push([a[0] + (b[0] - a[0]) * t + s * q[0] * ondule + Math.sin(t * 9 + q[2] * 9) * ondule * 0.2 * t, a[1] + (b[1] - a[1]) * t - s * fleche, a[2] + (b[2] - a[2]) * t + s * q[1] * ondule + Math.sin(t * 8 + q[3] * 9) * ondule * 0.2 * t, r0 + (r1 - r0) * t ** 0.8]); }
    bois.push(p); return p;
  };
  const sur = (p: [number, number, number, number][], t: number) => { const u = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(u)), f = u - i; return p[i].map((v, c) => v + (p[i + 1][c] - v) * f); };
  if (k === 'pin') {
    // Pin d'Alep : fût souvent penché, longtemps nu, houppier irrégulier en étages arrondis.
    const H = 8.6 + r() * 1.8, a = r() * 6.28, penche = 0.5 + r() * 1.1, tronc = branche([0, -0.3, 0], [Math.cos(a) * penche, H, Math.sin(a) * penche], 0.24, 0.05, 9, 0, 0.9);
    const n = 17; for (let i = 0; i < n; i++) {
      const t = 0.4 + (i / n) * 0.55 + j(0.03), o = sur(tronc, t), g = i * 2.4 + j(0.7), l = (1.25 + Math.sin(Math.min(1, (t - 0.36) * 2.4) * Math.PI * 0.72) * 2) * (0.75 + r() * 0.5), mont = 0.25 + (t - 0.4) * 1.5 + j(0.35), b = [o[0] + Math.cos(g) * l, o[1] + l * Math.min(0.75, mont), o[2] + Math.sin(g) * l], p = branche(o, b, o[3] * 0.62, 0.025, 5, l * 0.16, 0.35);
      touffes.push([b[0], b[1] + 0.2, b[2], 2.2 + r() * 0.6, 1]);
      for (const u of [0.42, 0.6, 0.8]) { const c = sur(p, u), h = g + (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.6), m = 0.5 + r() * 0.75, e = [c[0] + Math.cos(h) * m, c[1] + 0.3 + r() * 0.45, c[2] + Math.sin(h) * m]; if (u > 0.5 || r() < 0.6) { branche(c, e, c[3] * 0.7, 0.015, 3, 0.05, 0.1); touffes.push([e[0], e[1] + 0.12, e[2], 1.75 + r() * 0.5, u]); } }
    }
    const s = sur(tronc, 1); for (let i = 0; i < 4; i++) touffes.push([s[0] + j(0.9), s[1] + 0.15 + j(0.5), s[2] + j(0.9), 2 + r() * 0.4, 1]);
    return cadre(bois, touffes);
  }
  const [fourche, rayon, centre, ry, limbes, e, n] = ({ feuillu: [2.3, 2.7, 5, 2.1, 6, 0.2, 40], olive: [1.15, 2.05, 3.1, 1.35, 5, 0.27, 28], oranger: [0.95, 0.85, 1.75, 0.75, 4, 0.07, 14] } as const)[k];
  const tronc = branche([0, -0.2, 0], [j(0.3), fourche, j(0.3)], e, e * 0.72, 5, 0, k === 'olive' ? 0.5 : 0.18), s = tronc[tronc.length - 1], bouts: number[][] = [];
  for (let i = 0; i < limbes; i++) { const a = (i / limbes) * 6.28 + j(0.6), d = rayon * (0.4 + r() * 0.35), b = [Math.cos(a) * d, centre + ry * (0.1 + r() * 0.55), Math.sin(a) * d], p = branche(s, b, e * 0.5, e * 0.12, 5, -ry * 0.12, rayon * 0.16); bouts.push(b); for (const u of [0.45, 0.7]) { const c = sur(p, u), h = a + (r() < 0.5 ? 1 : -1) * 0.9, m = rayon * 0.42; branche(c, [c[0] + Math.cos(h) * m, c[1] + ry * 0.3, c[2] + Math.sin(h) * m], c[3] * 0.6, e * 0.08, 3, 0, 0.12); } }
  const T = k === 'feuillu' ? 1.75 : k === 'olive' ? 1.35 : 0.66;
  for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 1.62, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + j(0.4), f = i % 4 === 3 ? 0.55 : 0.8 + r() * 0.24, bosse = 1 + Math.sin(a * 3 + graine) * 0.12; touffes.push([Math.cos(a) * q * rayon * f * bosse, centre + y * ry * f, Math.sin(a) * q * rayon * f * bosse, T * (0.85 + r() * 0.4), f]); }
  return cadre(bois, touffes);
}

/** Tube courbe à `n` pans suivant une branche, écorce déroulée en mètres. */
export function tube(b: [number, number, number, number][], n: number, pos: number[], nor: number[], uv: number[], ix: number[]) {
  const o0 = pos.length / 3; let long = 0, X = [1, 0, 0];
  const d = b.map((_, i) => { const a = b[Math.max(0, i - 1)], c = b[Math.min(b.length - 1, i + 1)], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...v) || 1; return v.map((e) => e / l); });
  b.forEach(([x, y, z, r], i) => {
    if (i) long += Math.hypot(x - b[i - 1][0], y - b[i - 1][1], z - b[i - 1][2]);
    const t = d[i]; if (!i) X = Math.abs(t[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0];
    const p = X[0] * t[0] + X[1] * t[1] + X[2] * t[2]; X = X.map((e, k) => e - t[k] * p); const l = Math.hypot(...X); X = X.map((e) => e / l); const Z = [t[1] * X[2] - t[2] * X[1], t[2] * X[0] - t[0] * X[2], t[0] * X[1] - t[1] * X[0]];
    for (let j = 0; j <= n; j++) { const a = (j / n) * 6.28319, c = Math.cos(a), s = Math.sin(a), q = X.map((e, k) => e * c + Z[k] * s); pos.push(x + q[0] * r, y + q[1] * r, z + q[2] * r); nor.push(...q); uv.push((j / n) * Math.max(1, Math.round(b[0][3] * 5)), long * 0.2); if (i && j < n) { const o = o0 + (i - 1) * (n + 1) + j; ix.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } }
  });
}
