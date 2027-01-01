import { clamp, fbm, lerp, noise2, smoothstep } from '../core/math';
import type { City, Relief, Road, Vec2 } from '../data/types';

export const CELL = 8;

export interface RoadPath { road: Road; pts: Vec2[]; heights: number[] }

/** Le relief est décrit à grande échelle, puis rapproché de la promenade : décalages en mètres. */
const SUD = 388, EST = 928;
/** Altitude de la promenade et des lieux qui la bordent. */
export const SOL = 40;

/** Relief naturel : promenade plate, plateau de Lalla Setti juste au sud, gorge d'El Ourit à l'est. */
export function naturalHeight(px: number, pz: number) {
  const est = smoothstep(85, 150, px), x = px + EST * est, z = pz + SUD;
  const loin = smoothstep(150, 700, Math.hypot(px - 80, pz - 60));
  const north = smoothstep(250, 1500, -pz) * 48;
  const rolling = (fbm(x / 420, z / 420, 4, 3) * 13 + fbm(x / 90, z / 90, 3, 9) * 1.6) * lerp(0.12, 1, loin);
  // Côté ville, petit plateau bien tracé ; à l'est, montagne plus haute et découpée.
  const ville = smoothstep(160, 238, pz + fbm(px / 60, pz / 60, 4, 33) * 9) * (34 + fbm(px / 260, pz / 260, 4, 41) * 14 * loin);
  const edge = 640 + fbm(x / 330, 4.2, 3, 21) * 130, crag = fbm(x / 60, z / 60, 4, 33) * 26;
  const montagne = smoothstep(edge - 420, edge - 120, z) * 26 * smoothstep(0, 60, pz) + smoothstep(edge - 190, edge + 40, z + crag) * (112 + fbm(x / 260, z / 260, 4, 41) * 22);
  const far = smoothstep(1300, 3600, z) * (150 + fbm(x / 900, z / 900, 4, 57) * 260);
  const west = smoothstep(1900, 4200, Math.abs(x)) * (50 + fbm(x / 700, z / 700, 4, 71) * 130);
  return gorge(x, z, SOL - north + rolling + lerp(ville, montagne, est) + far + west);
}

/** Gorge d'El Ourit : axe sinueux, fond en sept gradins, versants raides. */
export const OURIT = { z0: 470 - SUD, z1: 720 - SUD, marches: [506, 532, 558, 584, 612, 640, 668].map((m) => m - SUD), sauts: [11, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5], fond: 44, bassin: { x: 227, z: 95.5, rx: 19, rz: 15, eau: 44.35 } };
export const ouritAxis = (z: number) => 1150 - EST + Math.sin((z + SUD) / 62) * 13 + Math.sin((z + SUD) / 23) * 3;
export function ouritFloor(z: number) {
  let h = OURIT.fond + Math.max(0, z - OURIT.z0) * 0.035;
  OURIT.marches.forEach((m, i) => { h += smoothstep(m - 4, m + 4, z) * OURIT.sauts[i]; });
  return h;
}
/** Emprise verdoyante autour des cascades. */
export const inOurit = (x: number, z: number) => x > 1050 - EST && x < 1250 - EST && z > 410 - SUD && z < 800 - SUD;

/** Creuse la gorge ; x et z sont ici les coordonnées du relief à grande échelle. */
function gorge(x: number, z: number, h: number) {
  if (z < 380 || z > 900 || Math.abs(x - 1150) > 110) return h;
  const half = 12 + (1 - smoothstep(500, 610, z)) * 26 + noise2(z / 17, 3, 91) * 4;
  const wall = smoothstep(half, half + 30 + noise2(x / 14, z / 14, 92) * 7, Math.abs(x - EST - ouritAxis(z - SUD)));
  const ends = smoothstep(385, 425, z) * (1 - smoothstep(720, 890, z));
  const { bassin: q } = OURIT, creux = 1 - smoothstep(0.75, 1.12, Math.hypot((x - EST - q.x) / q.rx, (z - SUD - q.z) / q.rz));
  const floor = lerp(ouritFloor(z - SUD) + noise2(x / 6, z / 6, 93) * 0.5, q.eau - 1.5, creux);
  return floor < h ? lerp(h, lerp(floor, h, wall), ends) : h;
}

export const reliefTlemcen: Relief = { hauteur: naturalHeight, sol: SOL, humide: inOurit, pinede: (x, z) => z > (x > 110 ? 70 : 160) };

/** Courbe lissée passant par les points, échantillonnée régulièrement. */
export function sampleSpline(points: Vec2[], step: number): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export class Heightmap {
  readonly nx: number;
  readonly nz: number;
  readonly halfX: number;
  readonly halfZ: number;
  readonly data: Float32Array;
  /** Distance au bord de la route la plus proche (négative sur la chaussée). */
  readonly roadDist: Float32Array;
  readonly roads: RoadPath[];
  /** Avancée permise à la roche, de 0 à 1 : elle s'efface au bord des lieux que l'on visite. */
  retenue?: (x: number, z: number) => number;

  constructor(readonly city: City) {
    const [w, d] = city.taille;
    this.halfX = w / 2; this.halfZ = d / 2;
    this.nx = Math.round(w / CELL); this.nz = Math.round(d / CELL);
    this.data = new Float32Array((this.nx + 1) * (this.nz + 1));
    this.roadDist = new Float32Array(this.data.length).fill(999);

    const { hauteur, sol } = city.relief;
    const pads: { x: number; z: number; r: number; e: number; h: number; d?: Vec2; p?: number }[] = city.lieux.map((l) => ({ x: l.position[0], z: l.position[1], r: l.plateforme, e: l.raccord ?? 90, h: l.id === 'el-ourit' ? OURIT.fond + 2.2 : l.belvedere !== undefined ? hauteur(...l.position) : sol }));
    for (const t of city.terrasses ?? []) pads.push({ x: t.position[0], z: t.position[1], r: t.demi ? 0 : t.rayon, e: t.raccord, h: t.altitude, d: t.demi, p: t.pente });
    /** Distance à un aplat, rond ou rectangulaire. */
    const ecart = (p: { x: number; z: number; d?: Vec2 }, x: number, z: number) => (p.d ? Math.hypot(Math.max(0, Math.abs(x - p.x) - p.d[0]), Math.max(0, Math.abs(z - p.z) - p.d[1])) : Math.hypot(x - p.x, z - p.z));
    const fermes = (city.terrasses ?? []).filter((t) => t.ferme).map((t) => ({ x: t.position[0], z: t.position[1], d: t.demi }));
    const padded = (x: number, z: number) => {
      let h = hauteur(x, z);
      for (const p of pads) {
        const k = 1 - smoothstep(p.r, p.r + p.e, ecart(p, x, z));
        if (k > 0) h = lerp(h, p.h + (p.p && p.d ? p.p * clamp(z - p.z, -p.d[1], p.d[1]) : 0), k);
      }
      for (const l of city.lieux) if (l.belvedere !== undefined && z < l.belvedere) {
        const cap = Math.max(sol, hauteur(...l.position) - 0.6 - (l.belvedere - z) * 0.45), k = 1 - smoothstep(75, 125, Math.abs(x - l.position[0]));
        if (h > cap && k > 0) h = lerp(h, cap, k);
      }
      return h;
    };

    this.roads = city.routes.map((road) => {
      const pts = sampleSpline(road.points, 5);
      let h = pts.map(([x, z]) => padded(x, z));
      const win = road.lissage ?? 7;
      for (let pass = 0; pass < 3; pass++) {
        h = h.map((_, i) => {
          let s = 0, n = 0;
          for (let k = -win; k <= win; k++) { s += h[clamp(i + k, 0, h.length - 1)]; n++; }
          return s / n;
        });
      }
      if (road.niveaux) {
        // Rang du point le plus proche de chaque altitude imposée, puis correction répartie entre deux.
        const c = road.niveaux.map((n, q) => { let k = 0; pts.forEach((p, i) => { if (Math.hypot(p[0] - road.points[q][0], p[1] - road.points[q][1]) < Math.hypot(pts[k][0] - road.points[q][0], pts[k][1] - road.points[q][1])) k = i; }); return [k, n === null ? 0 : n - h[k]] as Vec2; });
        h = h.map((v, i) => { let q = 0; while (q < c.length - 2 && i > c[q + 1][0]) q++; return v + lerp(c[q][1], c[q + 1][1], clamp((i - c[q][0]) / Math.max(1, c[q + 1][0] - c[q][0]), 0, 1)); });
      }
      return { road, pts, heights: h };
    });

    // Pour chaque route, distance minimale et hauteur de chaussée par sommet voisin.
    const sumW = new Float32Array(this.data.length), sumH = new Float32Array(this.data.length);
    const reach = 34, impose = new Uint8Array(this.data.length);
    for (const r of this.roads) {
      const near = new Map<number, [number, number]>();
      r.pts.forEach(([px, pz], i) => {
        const i0 = Math.max(0, Math.ceil((px - reach + this.halfX) / CELL)), i1 = Math.min(this.nx, Math.floor((px + reach + this.halfX) / CELL));
        const j0 = Math.max(0, Math.ceil((pz - reach + this.halfZ) / CELL)), j1 = Math.min(this.nz, Math.floor((pz + reach + this.halfZ) / CELL));
        for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
          const dist = Math.hypot(ii * CELL - this.halfX - px, j * CELL - this.halfZ - pz);
          const id = j * (this.nx + 1) + ii;
          const cur = near.get(id);
          if (!cur || dist < cur[0]) near.set(id, [dist, r.heights[i]]);
        }
      });
      for (const [id, [dist, h]] of near) {
        const w2 = 1 / (dist * dist + 6);
        sumW[id] += w2; sumH[id] += w2 * h; if (r.road.niveaux) impose[id] = Math.max(impose[id], r.road.largeur < 4 ? 1 : 2);
        this.roadDist[id] = Math.min(this.roadDist[id], dist - r.road.largeur / 2);
      }
    }

    for (let j = 0; j <= this.nz; j++) for (let i = 0; i <= this.nx; i++) {
      const id = j * (this.nx + 1) + i;
      let h = padded(i * CELL - this.halfX, j * CELL - this.halfZ);
      if (sumW[id] > 0) {
        // Un sentier en lacets ne modèle que ses abords : entre deux virages, le versant garde sa pente.
        let k = impose[id] === 1 ? 1 - smoothstep(4.5, 12, this.roadDist[id]) : 1 - smoothstep(9, 28, this.roadDist[id]);
        for (const t of fermes) k *= smoothstep(0, 7, ecart(t, i * CELL - this.halfX, j * CELL - this.halfZ));
        for (const l of city.lieux) if (l.plat && !impose[id]) k *= smoothstep(l.plat, l.plat + 20, Math.hypot(i * CELL - this.halfX - l.position[0], j * CELL - this.halfZ - l.position[1]));
        // Au bord de la mer, la falaise reste une falaise.
        if (city.relief.mer !== undefined) k *= smoothstep(sol - 6, sol - 1, hauteur(i * CELL - this.halfX, j * CELL - this.halfZ));
        h = lerp(h, sumH[id] / sumW[id], k);
      }
      this.data[id] = h;
    }
  }

  private cell(x: number, z: number) {
    const fx = clamp((x + this.halfX) / CELL, 0, this.nx - 1e-4), fz = clamp((z + this.halfZ) / CELL, 0, this.nz - 1e-4);
    const i = Math.floor(fx), j = Math.floor(fz);
    return { u: fx - i, v: fz - j, id: j * (this.nx + 1) + i };
  }

  /** Hauteur exacte du triangle affiché, identique au collisionneur physique. */
  height(x: number, z: number) {
    const { u, v, id } = this.cell(x, z);
    const s = this.nx + 1, d = this.data;
    const a = d[id], b = d[id + 1], c = d[id + s], e = d[id + s + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : e + (c - e) * (1 - u) + (b - e) * (1 - v);
  }

  /** Densité urbaine, de 0 (campagne) à 1 (cœur de quartier). */
  urban(x: number, z: number) {
    let u = 0;
    for (const q of this.city.quartiers) u = Math.max(u, 1 - smoothstep(0.82, 1.06, Math.hypot((x - q.centre[0]) / q.rayon[0], (z - q.centre[1]) / q.rayon[1]) + noise2(x / 45, z / 45, 77) * 0.08));
    return u;
  }

  slope(x: number, z: number) {
    const e = 4;
    return Math.hypot(this.height(x + e, z) - this.height(x - e, z), this.height(x, z + e) - this.height(x, z - e)) / (2 * e);
  }

  distToRoad(x: number, z: number) {
    const { u, v, id } = this.cell(x, z);
    const s = this.nx + 1, d = this.roadDist;
    return lerp(lerp(d[id], d[id + 1], u), lerp(d[id + s], d[id + s + 1], u), v);
  }
}
