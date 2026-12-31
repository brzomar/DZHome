import * as THREE from 'three';
import { rng } from '../core/math';

/** Plante de façade, en mètres monde : pied contre le mur (ou fond du pot), `cap` tourné vers la rue, hauteur `h`. */
export interface Fleurie { p: [number, number, number]; cap: number; h: number; genre: 'mur' | 'jardiniere' | 'pot'; graine: number }
type T3 = [number, number, number];
const V = THREE.Vector3, BOIS: T3 = [0.13, 0.095, 0.065], CUIT: T3 = [0.4, 0.15, 0.075], TERRE: T3 = [0.045, 0.03, 0.02];
/** Bractées de bougainvillées, puis fleurs de géraniums. */
const BRACTEES: T3[] = [[0.62, 0.025, 0.24], [0.42, 0.03, 0.36], [0.66, 0.06, 0.17]], GERANIUMS: T3[] = [[0.62, 0.025, 0.03], [0.68, 0.13, 0.27]];

/** Accumule les facettes. `uv` : le long de la feuille (moins 10 par forme) et en travers ; 2 à 3 pour le bois, 4 pour ce que le vent ne bouge pas. */
class Tas {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = []; private ix: number[] = [];
  met(p: THREE.Vector3, n: THREE.Vector3, u: number, v: number, c: T3, l: number) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, v); this.col.push(c[0] * l, c[1] * l, c[2] * l); return this.pos.length / 3 - 1; }
  /** Feuille ou pétale plié en deux ; `forme` : 0 feuille pointue, 1 bractée, 2 feuille ronde, 3 pétale. Le losange déborde du contour, que la matière découpe (voir `limbe`). */
  feuille(p: THREE.Vector3, long: THREE.Vector3, haut: THREE.Vector3, l: number, w: number, c: T3, lum: number, forme: 0 | 1 | 2 | 3, plie = 0.3) {
    const t = long.clone().cross(haut); if (t.lengthSq() < 1e-4) t.set(1, 0, 0); t.normalize(); const h = t.clone().cross(long).normalize(), rond = forme > 1, [u0, um, u1, W] = rond ? [-0.21, 0.5, 1.21, 1.42] : [-0.25, 0.3, 1.05, 1.45], d0 = -10 * forme, m = p.clone().addScaledVector(long, l * um).addScaledVector(h, w * W * plie); w *= W;
    const a = this.met(p.clone().addScaledVector(long, l * u0), h, d0 + u0, 0, c, lum * 0.85), b = this.met(m.clone().addScaledVector(t, w), h.clone().addScaledVector(t, -0.35).normalize(), d0 + um, W, c, lum), d = this.met(p.clone().addScaledVector(long, l * u1).addScaledVector(h, -l * 0.12), h, d0 + u1, 0, c, lum), e = this.met(m.addScaledVector(t, -w), h.clone().addScaledVector(t, 0.35).normalize(), d0 + um, -W, c, lum);
    this.ix.push(a, b, d, a, d, e);
  }
  /** Tige le long de points, de l'épaisseur `e0` à `e1`. */
  tige(l: THREE.Vector3[], e0: number, e1: number, cotes: number, c = BOIS) {
    const i0 = this.pos.length / 3, N = l.length - 1; l.forEach((q, i) => { const s = l[Math.min(N, i + 1)].clone().sub(l[Math.max(0, i - 1)]).normalize(), a = new V(0.3, 0.1, 1).cross(s).normalize(), b = a.clone().cross(s), e = e0 + (e1 - e0) * (i / N); for (let k = 0; k < cotes; k++) { const w = (k / cotes) * Math.PI * 2, n = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); this.met(q.clone().addScaledVector(n, e), n, 2 + i / N, 0, c, 0.8); } });
    for (let i = 0; i < N; i++) for (let k = 0; k < cotes; k++) { const a = i0 + i * cotes + k, b = i0 + i * cotes + ((k + 1) % cotes); this.ix.push(a, b, a + cotes, b, b + cotes, a + cotes); }
  }
  /** Solide tourné ou boîte : anneaux [demi-largeur, demi-profondeur, hauteur] reliés ; le dernier est bouché de terre. */
  pot(anneaux: T3[], cotes: number, centre: THREE.Vector3, c: T3) {
    const rond = cotes > 4, P = (k: number, [a, b, y]: T3) => { const w = ((k + (rond ? 0 : 0.5)) / cotes) * Math.PI * 2, f = rond ? 1 : Math.SQRT2; return new V(centre.x + Math.cos(w) * a * f, centre.y + y, centre.z + Math.sin(w) * b * f); };
    for (let i = 0; i + 1 < anneaux.length; i++) for (let k = 0; k < cotes; k++) {
      const q = [P(k, anneaux[i]), P(k + 1, anneaux[i]), P(k + 1, anneaux[i + 1]), P(k, anneaux[i + 1])], n = q[3].clone().sub(q[0]).cross(q[1].clone().sub(q[0])).normalize(), j = q.map((x, m) => this.met(x, rond && Math.abs(n.y) < 0.6 ? new V(x.x - centre.x, 0, x.z - centre.z).normalize() : n, 4, 0, c, 0.72 + 0.28 * (anneaux[m < 2 ? i : i + 1][2] / anneaux[anneaux.length - 1][2])));
      this.ix.push(j[0], j[2], j[1], j[0], j[3], j[2]);
    }
    const f = anneaux[anneaux.length - 1], Y = new V(0, 1, 0), m = this.met(centre.clone().add(new V(0, f[2], 0)), Y, 4, 0, TERRE, 1), t = Array.from({ length: cotes }, (_, k) => this.met(P(k, f), Y, 4, 0, TERRE, 1)); t.forEach((a, k) => this.ix.push(m, t[(k + 1) % cotes], a));
  }
  finir() { const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q)); g.setIndex(this.ix); return g; }
}

/** Bougainvillée palissée, haute de 3 m : troncs noueux, masse de feuilles plaquée au mur, bractées en bouquets et longs rameaux qui retombent. `x` le long du mur, `z` vers la rue. */
function grimpante(fin: number, graine: number) {
  const r = rng(graine * 97 + 5), t = new Tas(), ton = BRACTEES[graine % 3], lobes: { c: THREE.Vector3; a: number; b: number; d: number }[] = [], penche = (r() - 0.5) * 0.7;
  // Troncs qui s'enroulent, puis s'ouvrent en éventail.
  for (let i = 0; i < 4; i++) {
    const vers = (i - 1.5) * 0.36 + (r() - 0.5) * 0.2 + penche * 0.4, H = 2.75 - Math.abs(i - 1.5) * 0.5 + r() * 0.2, l = Array.from({ length: 8 }, (_, k) => { const u = k / 7; return new V((i - 1.5) * 0.035 + Math.sin(u * 7 + i * 1.7) * 0.05 + vers * u ** 1.6 * 1.7, H * u - 0.05, 0.07 + 0.05 * Math.sin(u * 5 + i)); });
    t.tige(l, 0.03, 0.007, fin ? 5 : 3);
    for (const [k, q] of [[2, 0.7], [3, 0.95], [4, 1.1], [5, 1.15], [6, 1.05], [7, 0.8]]) lobes.push({ c: l[k].clone().add(new V((r() - 0.5) * 0.2, 0, 0.06)), a: (0.33 + r() * 0.18) * q, b: (0.27 + r() * 0.12) * q, d: (0.2 + r() * 0.2) * q });
  }
  const point = () => { const L = lobes[Math.floor(r() * lobes.length)], y = r() * 2 - 1, w = r() * Math.PI, s = Math.sqrt(1 - y * y), n = new V(Math.cos(w) * s, y, Math.sin(w) * s), e = 0.72 + r() * 0.36; return { q: new V(L.c.x + n.x * L.a * e, L.c.y + n.y * L.b * e, Math.max(0.03, L.c.z + n.z * L.d * e)), n, e }; };
  const ombre = (q: THREE.Vector3, e: number) => { let c = 1; for (const L of lobes) { const d = Math.hypot((q.x - L.c.x) / L.a, (q.y - L.c.y) / L.b, (q.z - L.c.z) / L.d); if (d < 1) c -= (1 - d) * 0.32; } return Math.max(0.28, c) * (0.62 + 0.38 * Math.min(1, e)); };
  const g = [1.75, 1.3, 1][fin];
  const vert = (q: THREE.Vector3, n: THREE.Vector3, lum: number) => { const long = new V(r() - 0.5, r() * 0.5 - 0.75, r() - 0.3).addScaledVector(n, 0.45).normalize(), k = r(), l = (0.072 + r() * 0.034) * g; t.feuille(q, long, n.clone().add(new V(0, 0.55, 0.35)).normalize(), l, l * 0.37, [0.075 + 0.05 * k, 0.16 + 0.07 * k, 0.035], lum, 0); };
  const bouquet = (q: THREE.Vector3, n: THREE.Vector3, lum: number) => {
    const a0 = r() * 6.28, X = new V(0, 1, 0).cross(n); if (X.lengthSq() < 0.01) X.set(1, 0, 0); X.normalize(); const Z = n.clone().cross(X), k = 0.72 + r() * 0.5, c: T3 = [ton[0] * k, ton[1] * k + 0.02 * r(), ton[2] * (k + (r() - 0.5) * 0.3)], l = (0.042 + r() * 0.016) * g;
    for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094 + (r() - 0.5) * 0.3, long = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Z, Math.sin(a)).addScaledVector(n, 0.75).normalize(); t.feuille(q, long, n, l, l * 0.42, c, lum, 1, -0.35); }
    if (fin > 1) t.feuille(q.clone().addScaledVector(n, 0.012), n, X, 0.02, 0.005, [0.75, 0.68, 0.42], lum, 3, 0);
  };
  // Fond sombre de vieilles feuilles contre le mur, puis le feuillage de surface.
  for (let i = 0, N = [90, 170, 300][fin]; i < N; i++) { const L = lobes[Math.floor(r() * lobes.length)], a = r() * 6.28, e = 0.6 * Math.sqrt(r()), l = 0.13 + r() * 0.05, q = new V(L.c.x + Math.cos(a) * L.a * e, L.c.y + Math.sin(a) * L.b * e + l * 0.4, 0.04 + r() * 0.06); t.feuille(q, new V(r() - 0.5, r() - 0.8, 0.12).normalize(), new V(r() - 0.5, 0.2, 1).normalize(), l, l * 0.42, [0.05, 0.1, 0.025], 0.42 + r() * 0.2, 0); }
  for (let i = 0, N = [420, 1150, 2700][fin]; i < N; i++) { const { q, n, e } = point(); vert(q, n, ombre(q, e)); }
  // Les fleurs viennent en grappes, au bout des rameaux, plutôt qu'également réparties.
  for (let i = 0, N = [52, 105, 190][fin]; i < N; i++) { const { q, n } = point(); if (q.z < 0.14 && r() < 0.6) continue; for (let k = 0, K = [4, 5, 7][fin]; k < K; k++) { const p = q.clone().add(new V((r() - 0.5) * 0.17, (r() - 0.5) * 0.15, r() * 0.06)); p.z = Math.max(0.08, p.z + n.z * 0.06); bouquet(p, n.clone().add(new V((r() - 0.5) * 0.8, 0.2 + r() * 0.4, 0.35)).normalize(), 0.72 + 0.28 * ombre(p, 1)); } }
  for (let i = 0, N = [4, 7, 10][fin]; i < N; i++) {
    const L = lobes[Math.floor(r() * lobes.length)], c = L.c.clone().add(new V(0, L.b * 0.5, L.d * 0.6)), d = new V((r() - 0.5) * 1.6, 0.75, 0.35 + r() * 0.5).normalize(), l = [c.clone()], pas = (0.45 + r() * 0.4) / 5; for (let k = 0; k < 5; k++) { d.y -= 0.24; c.addScaledVector(d, pas); l.push(c.clone()); }
    t.tige(l, 0.006, 0.002, 3, [0.14, 0.13, 0.05]); l.forEach((q, k) => { if (!k) return; const n = new V(r() - 0.5, 0.7, 0.5).normalize(); vert(q, n, 0.95); vert(q, new V(-n.x, 0.6, 0.5).normalize(), 0.95); if (k > 2) for (let m = 0; m < [1, 2, 3][fin]; m++) bouquet(q.clone().add(new V((r() - 0.5) * 0.07, (r() - 0.5) * 0.06, (r() - 0.5) * 0.06)), new V(r() - 0.5, r() * 0.8, r() * 0.6 + 0.2).normalize(), 1); });
  }
  return t.finir();
}

/** Jardinière en terre cuite accrochée à la rambarde : géraniums, feuilles rondes et ombelles, quelques tiges qui débordent. */
function jardiniere(fin: number, graine: number) {
  const r = rng(graine * 61 + 3), t = new Tas(), ton = GERANIUMS[graine % 2], W = 0.29, g = [1.5, 1.2, 1][fin];
  t.pot([[W - 0.03, 0.065, 0], [W - 0.008, 0.082, 0.135], [W + 0.008, 0.096, 0.137], [W + 0.008, 0.096, 0.17], [W - 0.012, 0.076, 0.17], [W - 0.014, 0.074, 0.15]], 4, new V(0, 0, 0), CUIT);
  for (let i = 0, N = [50, 120, 230][fin]; i < N; i++) {
    const x = (r() * 2 - 1) * W, tombe = r() < 0.3, z = tombe ? 0.1 + r() * 0.05 : (r() - 0.45) * 0.24, y = tombe ? 0.17 - r() * 0.2 : 0.17 + r() * 0.17 * (1 - (x / W) ** 2 * 0.5), n = new V(x * 1.2, tombe ? 0.35 : 0.8, z * 3 + 0.15).normalize(), k = r(), a = r() * 6.28, l = (0.05 + r() * 0.022) * g;
    t.feuille(new V(x, y, z), new V(Math.cos(a), 0.1, Math.sin(a)).addScaledVector(n, 0.25).normalize(), n, l, l * 0.5, [0.075 + 0.05 * k, 0.18 + 0.08 * k, 0.04], 0.45 + 0.55 * Math.min(1, Math.max(tombe ? 0.6 : 0, (y - 0.15) / 0.13)), 2, 0.12);
  }
  for (let i = 0, N = [6, 10, 13][fin]; i < N; i++) {
    const x = ((i + r()) / N * 2 - 1) * W, bas = r() < 0.28, c = new V(x * 1.06, bas ? 0.1 + r() * 0.08 : 0.32 + r() * 0.13, bas ? 0.15 : (r() - 0.35) * 0.2), R = 0.03 + r() * 0.012; if (fin) t.tige([new V(x, 0.16, c.z * 0.5), c.clone().lerp(new V(x, 0.2, c.z), 0.4), c], 0.003, 0.002, 3, [0.13, 0.2, 0.06]);
    for (let m = 0, M = [5, 9, 16][fin]; m < M; m++) { const y = 1 - (m / M) * 1.5, s = Math.sqrt(1 - Math.min(1, y * y)), a = m * 2.4, n = new V(Math.cos(a) * s, y, Math.sin(a) * s), k = 0.75 + r() * 0.45, lat = new V(-Math.sin(a), 0.2, Math.cos(a)).normalize(), l = 0.03 * g; t.feuille(c.clone().addScaledVector(n, R).addScaledVector(lat, -l / 2), lat, n, l, l * 0.48, [ton[0] * k, ton[1] * k, ton[2] * k], 0.7 + 0.3 * Math.max(0, y), 3, 0.1); }
  }
  return t.finir();
}

/** Pot rond en terre cuite posé sur le balcon, et son arbuste au feuillage vernissé. */
function potRond(fin: number, graine: number) {
  const r = rng(graine * 43 + 9), t = new Tas(), H = 0.24, g = [1.5, 1.2, 1][fin];
  t.pot([[0.095, 0.095, 0], [0.135, 0.135, 0.19], [0.152, 0.152, 0.192], [0.155, 0.155, H], [0.132, 0.132, H], [0.128, 0.128, H - 0.025]], [7, 9, 14][fin], new V(0, 0, 0), CUIT);
  for (let i = 0, N = [6, 9, 13][fin]; i < N; i++) {
    const a = i * 2.4 + r(), q = 0.1 + 0.24 * Math.sqrt((i + 0.4) / N), h = (0.62 - q * 0.6) * (0.85 + r() * 0.3), l = [0, 1, 2, 3, 4].map((k) => { const u = k / 4; return new V(Math.cos(a) * q * u ** 1.3 + Math.cos(a) * 0.03, H - 0.03 + h * u, Math.sin(a) * q * u ** 1.3 + Math.sin(a) * 0.03); }); t.tige(l, 0.006, 0.002, 3);
    for (let m = 0, M = [10, 18, 28][fin]; m < M; m++) { const u = 0.18 + 0.82 * ((m + 0.5) / M), f = Math.min(3.99, u * 4), p = l[Math.floor(f)].clone().lerp(l[Math.floor(f) + 1], f % 1), b = m * 2.4 + a, long = new V(Math.cos(b), 0.55 - 0.3 * r() + u * 0.3, Math.sin(b)).normalize(), k = r(), e = (0.085 + r() * 0.035) * g * (1 - 0.3 * u); t.feuille(p, long, new V(-Math.cos(b) * 0.4, 1, -Math.sin(b) * 0.4), e, e * 0.24, [0.07 + 0.05 * k + 0.04 * u, 0.17 + 0.06 * k + 0.06 * u, 0.04], 0.42 + 0.58 * Math.min(1, u * (0.6 + Math.hypot(p.x, p.z) * 3)), 0); }
  }
  return t.finir();
}

const GABARITS = { mur: { faire: grimpante, n: 3 }, jardiniere: { faire: jardiniere, n: 2 }, pot: { faire: potRond, n: 2 } };

/** Plantes de façade autour du visiteur : gabarits détaillés de près, allégés au loin, rien derrière lui. */
export class Facades {
  readonly group = new THREE.Group();
  private lots = new Map<string, THREE.InstancedMesh>(); private en = new THREE.Vector3(1e9, 0, 0); private vers = new THREE.Vector3();
  constructor(private l: Fleurie[], private m: THREE.Material, private niveau: 'haute' | 'moyenne' | 'basse') { this.group.name = 'jardins'; for (const g of Object.keys(GABARITS) as Fleurie['genre'][]) for (let v = 0; v < GABARITS[g].n; v++) for (const fin of this.fins) this.lot(g, v, fin); }
  private get fins() { return this.niveau === 'haute' ? [2, 1, 0] : [1, 0]; }

  private lot(genre: Fleurie['genre'], v: number, fin: number) {
    const k = `${genre}-${v}-${fin}`; let o = this.lots.get(k); if (o) return o;
    const n = Math.max(1, this.l.filter((a) => a.genre === genre && a.graine % GABARITS[genre].n === v).length);
    o = new THREE.InstancedMesh(GABARITS[genre].faire(fin, v), this.m, n); o.count = 0; o.visible = false; o.frustumCulled = false; o.receiveShadow = this.niveau !== 'basse'; o.castShadow = this.niveau === 'haute'; this.lots.set(k, o); this.group.add(o); return o;
  }

  suivre(cam: THREE.Camera) {
    const o = cam.position, d = cam.getWorldDirection(new THREE.Vector3()); if (o.distanceToSquared(this.en) < 1 && d.dot(this.vers) > 0.98) return;
    this.en.copy(o); this.vers.copy(d); for (const m of this.lots.values()) m.count = 0;
    const [pres, moyen, loin] = this.niveau === 'haute' ? [16, 48, 170] : [0, 15, 75], M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new V(0, 1, 0), p = new V(), e = new V();
    for (const a of this.l) {
      e.copy(p.set(...a.p)).sub(o); const l = e.length(); if (l > loin || (l > 8 && e.dot(d) < 0.25 * l)) continue;
      const m = this.lot(a.genre, a.graine % GABARITS[a.genre].n, l < pres ? 2 : l < moyen ? 1 : 0), k = a.genre === 'mur' ? a.h / 3 : 1, miroir = 0.92 + (a.graine % 7) * 0.03;
      m.setMatrixAt(m.count++, M.compose(p, q.setFromAxisAngle(Y, a.cap), e.set((a.genre === 'mur' ? Math.sqrt(k) : 1) * miroir, k, a.genre === 'mur' ? 1 : miroir)));
    }
    for (const m of this.lots.values()) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
}
