import * as THREE from 'three';
import { clamp, hash2, rng } from '../core/math';
import type { Heightmap } from './heightmap';
import { facadeTex, tileTex } from './textures';
import type { Blocked } from './vegetation';

export interface House { x: number; z: number; yaw: number; w: number; d: number; y0: number; low: number; floors: number; tiled: boolean; shop: boolean; tint: THREE.Color; seed: number }
const WALLS = ['#f4efe6', '#efe3cc', '#e9d3ad', '#e3c49a', '#f2ddc9', '#dcd8cc', '#e8c9b0', '#f7f3ea', '#cfdad6'];
export const FLOOR = 3.1;
const BAY = 3, CELL = 0.25, IN = 0.004, BIN = 160;

export class Soup {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], uv: number[], tint: THREE.Color) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const [u0, v0, u1, v1] = uv;
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    for (let i = 0; i < 6; i++) { this.nor.push(nx, ny, nz); this.col.push(tint.r, tint.g, tint.b); }
  }
  mesh(mat: THREE.Material) {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    // Un numéro par travée : chaque fenêtre garde ainsi sa pièce, sa lampe et ses rideaux.
    g.setAttribute('aBaie', new THREE.BufferAttribute(Float32Array.from({ length: this.pos.length / 3 }, (_, i) => (Math.floor(i / 6) * 0.618034) % 1), 1));
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** Case de l'atlas de façades : colonne, rangée (0 en haut). */
const cell = (c: number, r: number) => [c * CELL + IN, 1 - (r + 1) * CELL + IN, (c + 1) * CELL - IN, 1 - r * CELL - IN];

/** Maisons alignées le long des rues des quartiers, regroupées par secteurs. */
export class Town {
  readonly group = new THREE.Group();
  readonly houses: House[] = [];
  vertices = new Float32Array();
  /** Têtes des réverbères de rue. */
  readonly lampadaires: [number, number, number][] = [];
  private grid = new Map<string, House[]>();
  private troncons = new Map<string, number[][]>();
  private readonly walls: THREE.MeshStandardMaterial;
  private readonly globes = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffc77a', emissiveIntensity: 0, roughness: 0.4 });

  constructor(private hm: Heightmap, private taken: Blocked) {
    this.walls = new THREE.MeshStandardMaterial({ ...facadeTex(), vertexColors: true, roughness: 0.95, emissive: '#ffffff', emissiveIntensity: 0, userData: { monde: 'facade' } });
    this.place();
    this.buildHouses();
    this.lamps();
  }

  setNight(n: number) { this.walls.emissiveIntensity = n * 0.9; this.globes.emissiveIntensity = n * 3; }

  private place() {
    const { hm } = this;
    hm.roads.forEach(({ road, pts }, ri) => {
      if (road.sol === 'terre') return;
      const len = [0];
      for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const at = (s: number) => {
        let i = 1; while (i < len.length - 1 && len[i] < s) i++;
        const t = clamp((s - len[i - 1]) / (len[i] - len[i - 1] || 1), 0, 1), a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l };
      };
      for (const side of [-1, 1]) {
        const r = rng(ri * 97 + side * 13 + 500);
        let s = 6;
        while (s < len[len.length - 1] - 8) {
          const mid0 = at(s), q = hm.city.quartiers.find((k) => Math.hypot((mid0.x - k.centre[0]) / k.rayon[0], (mid0.z - k.centre[1]) / k.rayon[1]) < 1);
          if (!q) { s += 8; continue; }
          const bays = 3 + Math.floor(r() * 3), w = bays * BAY, d = 9 + Math.floor(r() * 3) * 1.5, p = at(s + w / 2);
          const main = road.sol === 'asphalte', off = road.largeur / 2 + (main ? 3.4 : 0.9) + d / 2;
          const nx = -p.dz * side, nz = p.dx * side, x = p.x + nx * off, z = p.z + nz * off, yaw = Math.atan2(-nx, -nz);
          const h = { x, z, yaw, w, d, y0: 0, low: 0, floors: 0, tiled: r() < q.tuiles, shop: main ? r() < 0.75 : r() < 0.16, tint: new THREE.Color(WALLS[Math.floor(r() * WALLS.length)]), seed: Math.floor(r() * 1e6) };
          h.floors = q.etages[0] + Math.floor(r() * (q.etages[1] - q.etages[0] + 1)) + (main && r() < 0.4 ? 1 : 0);
          if (!this.free(h)) { s += 2.5; continue; }
          const cs = this.corners(h).map(([a, b]) => hm.height(a, b));
          h.low = Math.min(...cs) - 0.6; h.y0 = Math.max(cs[0], cs[1], hm.height(x + Math.sin(yaw) * d / 2, z + Math.cos(yaw) * d / 2)) + 0.05;
          this.houses.push(h);
          const key = this.key(x, z);
          if (!this.grid.has(key)) this.grid.set(key, []);
          this.grid.get(key)!.push(h);
          s += w + (r() < 0.86 ? 0.02 : 3 + r() * 4);
        }
      }
    });
  }

  private key(x: number, z: number) { return `${Math.floor(x / 24)},${Math.floor(z / 24)}`; }
  private near(x: number, z: number) {
    const out: House[] = [], i = Math.floor(x / 24), j = Math.floor(z / 24);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = this.grid.get(`${i + a},${j + b}`); if (l) out.push(...l); }
    return out;
  }
  /** Coins : les deux premiers sont côté rue. */
  private corners(h: House): [number, number][] {
    const s = Math.sin(h.yaw), c = Math.cos(h.yaw);
    return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const u = (a * h.w) / 2, v = (b * h.d) / 2; return [h.x + u * c + v * s, h.z - u * s + v * c]; });
  }
  private free(h: House) {
    const c = this.corners(h);
    for (let i = 0; i < 4; i++) for (let t = 0; t < 1; t += 0.12) {
      const n = c[(i + 1) % 4], x = c[i][0] + (n[0] - c[i][0]) * t, z = c[i][1] + (n[1] - c[i][1]) * t;
      if (this.surRoute(x, z) || this.taken(x, z, 1.5)) return false;
    }
    if (this.taken(h.x, h.z, 2) || this.hm.slope(h.x, h.z) > 0.34) return false;
    return !this.near(h.x, h.z).some((o) => this.overlap(h, c, o));
  }
  /** Distance exacte aux chaussées (la grille du relief est trop grossière au coin des rues). */
  private surRoute(x: number, z: number) {
    if (!this.troncons.size) for (const { road, pts } of this.hm.roads) for (let i = 1; i < pts.length; i++) {
      const k = this.key(...pts[i]); if (!this.troncons.has(k)) this.troncons.set(k, []);
      this.troncons.get(k)!.push([...pts[i - 1], ...pts[i], road.largeur / 2 + 0.45]);
    }
    const i = Math.floor(x / 24), j = Math.floor(z / 24);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [ax, az, bx, bz, r] of this.troncons.get(`${i + a},${j + b}`) ?? []) {
      const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) return true;
    }
    return false;
  }
  private overlap(a: House, ca: [number, number][], b: House) {
    const cb = this.corners(b);
    for (const yaw of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
      const x = Math.sin(yaw), z = Math.cos(yaw), pa = ca.map((p) => p[0] * x + p[1] * z), pb = cb.map((p) => p[0] * x + p[1] * z);
      if (Math.min(...pa) >= Math.max(...pb) - 0.05 || Math.min(...pb) >= Math.max(...pa) - 0.05) return false;
    }
    return true;
  }

  blocked(x: number, z: number, margin: number) {
    return this.near(x, z).some((h) => {
      const dx = x - h.x, dz = z - h.z, s = Math.sin(h.yaw), c = Math.cos(h.yaw);
      return Math.abs(dx * c - dz * s) < h.w / 2 + margin && Math.abs(dx * s + dz * c) < h.d / 2 + margin;
    });
  }
  /** Hauteur du toit qui couvre ce point, ou rien : dit si un mur est visible ou collé au voisin. */
  toit(x: number, z: number) {
    let y = -Infinity; for (const h of this.near(x, z)) { const dx = x - h.x, dz = z - h.z, s = Math.sin(h.yaw), c = Math.cos(h.yaw); if (Math.abs(dx * c - dz * s) < h.w / 2 && Math.abs(dx * s + dz * c) < h.d / 2) y = Math.max(y, h.y0 + h.floors * FLOOR); } return y;
  }
  outlines() { return this.houses.map((h) => this.corners(h)); }

  /** Les quatre façades d'une maison, la rue d'abord : travées, origine, direction et longueur. */
  faces(h: House) { const W = h.w / 2, D = h.d / 2; return ([[-W, D, 1, 0, h.w], [W, D, 0, -1, h.d], [W, -D, -1, 0, h.w], [-W, -D, 0, 1, h.d]] as const).map(([u, v, du, dv, L], f) => { const n = Math.max(1, Math.round(L / BAY)); return { f, n, pas: L / n, u, v, du, dv, L }; }); }
  /** Case de l'atlas (colonne, rangée) peinte sur une travée, ou rien pour un mur nu. */
  baie(h: House, f: number, i: number, j: number, n: number): [number, number] | null {
    const door = Math.floor(hash2(h.seed, 1) * n), r = hash2(h.seed + i * 7 + f * 31, j, 5), kind = hash2(h.seed, 9) < 0.25 ? 3 : Math.floor(hash2(h.seed, 8) * 3);
    const lit = hash2(h.seed + i, j + f * 9, 11) < 0.5 ? kind : (kind + 2) % 4;
    if (f === 0 && j === 0) return h.shop ? [i === door ? 1 : r < 0.5 ? 2 : 3, 2] : i === door ? [r < 0.6 ? 0 : 1, 2] : r < 0.45 ? [kind, 0] : null;
    if (f === 0 ? r < 0.88 : f === 2 ? r < 0.6 : r < 0.42) return [lit === kind || kind === 3 ? kind : r < 0.5 ? kind : lit === 3 ? kind : lit, 0];
    return null;
  }

  private buildHouses() {
    const bins = new Map<string, { wall: Soup; tile: Soup }>(), solid: number[] = [], white = new THREE.Color('#fff'), grey = new THREE.Color('#cfc6b6');
    for (const h of this.houses) {
      const k = `${Math.floor(h.x / BIN)},${Math.floor(h.z / BIN)}`;
      if (!bins.has(k)) bins.set(k, { wall: new Soup(), tile: new Soup() });
      const { wall, tile } = bins.get(k)!, s = Math.sin(h.yaw), c = Math.cos(h.yaw);
      const P = (u: number, y: number, v: number) => [h.x + u * c + v * s, y, h.z - u * s + v * c];
      const W = h.w / 2, D = h.d / 2, top = h.y0 + h.floors * FLOOR, plain = cell(1, 1);
      // Les quatre faces : origine, direction, longueur.
      const faces: [number, number, number, number, number][] = [[-W, D, 1, 0, h.w], [W, D, 0, -1, h.d], [W, -D, -1, 0, h.w], [-W, -D, 0, 1, h.d]];
      faces.forEach(([u, v, du, dv, L], f) => {
        const n = Math.max(1, Math.round(L / BAY)), step = L / n;
        const Q = (a: number, y0: number, y1: number, uv: number[]) => { const b = a + step; wall.quad(P(u + du * a, y0, v + dv * a), P(u + du * b, y0, v + dv * b), P(u + du * b, y1, v + dv * b), P(u + du * a, y1, v + dv * a), uv, h.tint); };
        for (let i = 0; i < n; i++) {
          Q(i * step, h.low, h.y0, plain);
          for (let j = 0; j < h.floors; j++) {
            const k = this.baie(h, f, i, j, n), uv = k ? cell(...k) : plain;
            Q(i * step, h.y0 + j * FLOOR, h.y0 + (j + 1) * FLOOR, uv);
          }
          if (!h.tiled) Q(i * step, top, top + 0.9, cell(0, 3));
        }
      });
      if (h.tiled) {
        const o = 0.45, rise = Math.min(W, D) * 0.42, A = P(-W - o, top - 0.05, D + o), B = P(W + o, top - 0.05, D + o), C = P(W + o, top - 0.05, -D - o), E = P(-W - o, top - 0.05, -D - o);
        const ridge = Math.abs(W - D), r1 = W > D ? P(-ridge, top + rise, 0) : P(0, top + rise, ridge), r2 = W > D ? P(ridge, top + rise, 0) : P(0, top + rise, -ridge);
        const shade = new THREE.Color().setScalar(0.85 + hash2(h.seed, 3) * 0.3), u = (l: number) => l / 2.6, sl = u(Math.hypot(Math.min(W, D), rise));
        const slope = (a: number[], b: number[], q: number[], r: number[], l: number) => tile.quad(a, b, q, r, [0, 0, u(l), sl], shade);
        if (W > D) { slope(A, B, r2, r1, h.w); slope(C, E, r1, r2, h.w); slope(B, C, r2, r2, h.d); slope(E, A, r1, r1, h.d); }
        else { slope(A, B, r1, r1, h.w); slope(C, E, r2, r2, h.w); slope(B, C, r2, r1, h.d); slope(E, A, r1, r2, h.d); }
        wall.quad(E, C, B, A, plain, white);
      } else {
        const t = 0.2;
        wall.quad(P(-W, top + 0.15, D), P(W, top + 0.15, D), P(W, top + 0.15, -D), P(-W, top + 0.15, -D), plain, grey);
        // Face intérieure et dessus des acrotères.
        for (const [u, v, du, dv, L] of faces) {
          const iu = -dv * -t, iv = -du * t, a = P(u + iu, top + 0.15, v + iv), b = P(u + du * L + iu, top + 0.15, v + dv * L + iv), up = (q: number[]) => [q[0], top + 0.9, q[2]];
          wall.quad(b, a, up(a), up(b), plain, h.tint);
          wall.quad(up(P(u, 0, v)), up(P(u + du * L, 0, v + dv * L)), up(b), up(a), plain, h.tint);
        }
        if (hash2(h.seed, 4) < 0.45) { // édicule d'escalier
          const x = -W + 2.1, z = -D + 2.1, y = top + 0.15, q: [number, number][] = [[-1.4, 1.4], [1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]];
          q.forEach(([a, b], i) => { const [e, f] = q[(i + 1) % 4]; wall.quad(P(x + a, y, z + b), P(x + e, y, z + f), P(x + e, y + 2.3, z + f), P(x + a, y + 2.3, z + b), plain, h.tint); });
          wall.quad(P(x - 1.4, y + 2.3, z + 1.4), P(x + 1.4, y + 2.3, z + 1.4), P(x + 1.4, y + 2.3, z - 1.4), P(x - 1.4, y + 2.3, z - 1.4), plain, grey);
        }
      }
      const co = this.corners(h), y0 = h.low - 1, y1 = top + 0.9;
      co.forEach(([ax, az], i) => { const [bx, bz] = co[(i + 1) % 4]; solid.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az); });
      solid.push(co[0][0], y1, co[0][1], co[1][0], y1, co[1][1], co[2][0], y1, co[2][1], co[0][0], y1, co[0][1], co[2][0], y1, co[2][1], co[3][0], y1, co[3][1]);
    }
    const tiles = new THREE.MeshStandardMaterial({ ...tileTex(), bumpScale: 5, vertexColors: true, roughness: 0.95, userData: { monde: 'toit' } });
    for (const { wall, tile } of bins.values()) { this.group.add(wall.mesh(this.walls)); if (tile.pos.length) this.group.add(tile.mesh(tiles)); }
    this.vertices = new Float32Array(solid);
  }

  /** Réverbères des rues, tous les 26 m. */
  private lamps() {
    const { hm } = this, spots: [number, number, number][] = [];
    for (const { road, pts } of hm.roads) {
      if (road.sol === 'terre') continue;
      for (let i = 3; i < pts.length - 3; i += road.sol === 'pave' ? 5 : 6) {
        const [x, z] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - x, bz - z) || 1, o = (road.largeur / 2 + (road.sol === 'pave' ? 0.35 : 1.3)) * (i % 2 ? 1 : -1);
        const px = x - ((bz - z) / l) * o, pz = z + ((bx - x) / l) * o;
        if (hm.urban(x, z) < 0.5 || hm.distToRoad(px, pz) < -0.6 || this.blocked(px, pz, 0.15) || this.taken(px, pz, 0.6)) continue;
        spots.push([px, hm.height(px, pz), pz]);
      }
    }
    const pole = new THREE.LatheGeometry([[0.17, 0], [0.17, 0.35], [0.08, 0.5], [0.055, 3.6], [0.12, 3.7], [0.05, 3.8]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
    const iron = new THREE.MeshStandardMaterial({ color: '#23302f', roughness: 0.55, metalness: 0.5 });
    const a = new THREE.InstancedMesh(pole, iron, spots.length), b = new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 14, 10), this.globes, spots.length), m = new THREE.Matrix4();
    spots.forEach(([x, y, z], i) => { a.setMatrixAt(i, m.makeTranslation(x, y, z)); b.setMatrixAt(i, m.makeTranslation(x, y + 3.95, z)); this.lampadaires.push([x, y + 3.95, z]); });
    a.castShadow = true;
    this.group.add(a, b);
  }
}
