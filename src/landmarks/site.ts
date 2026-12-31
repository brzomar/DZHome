import * as THREE from 'three';
import type { Place } from '../data/types';
import type { Heightmap } from '../world/heightmap';
import type { Kind } from '../world/vegetation';
import { Builder, TILE, type MatKey, type Materials, type P2 } from './kit';
import type { Landmark } from './types';

/** Zone rectangulaire locale : x0, z0, x1, z1. */
export type Zone = [number, number, number, number];
export interface SiteOptions {
  /** Emprises où rien n'est construit ni planté. */
  zones: Zone[];
  /** Emprises interdites aux maisons seulement (places, jardins). */
  libres?: Zone[];
  /** Ce qu'il faut au mode réaliste. */
  decor?: Landmark['decor'];
  /** x, z, espèce, taille, puis hauteur imposée (sinon celle du terrain). */
  arbres?: [number, number, Kind, number?, number?][];
  plan: P2[][];
  focus?: [number, number, number];
  anime?: Landmark['anime'];
  portes?: { x: number; y: number; z: number; cap: number }[];
}

/** Repère local d'un lieu : pose le monument sur son terrain et prépare collisions, arbres et tracés. */
export class Site {
  readonly b: Builder;
  readonly ground: number;
  readonly extra = new THREE.Group();
  private readonly world: THREE.Matrix4;
  get monde() { return this.world; }
  private readonly inv: THREE.Matrix4;
  private v = new THREE.Vector3();
  constructor(readonly place: Place, readonly hm: Heightmap, readonly mats: Materials, leve = 0) {
    this.b = new Builder(mats);
    this.ground = hm.height(...place.position) + leve; // `leve` : monument surélevé au-dessus de son terrain
    this.world = new THREE.Matrix4().makeRotationY(place.cap).setPosition(place.position[0], this.ground, place.position[1]);
    this.inv = this.world.clone().invert();
  }
  toWorld(x: number, z: number): [number, number] { this.v.set(x, 0, z).applyMatrix4(this.world); return [this.v.x, this.v.z]; }
  /** Hauteur du terrain au point local, relative au sol du monument. */
  sol(x: number, z: number) { return this.hm.height(...this.toWorld(x, z)) - this.ground; }

  /** Revêtement drapé sur le terrain. */
  pave(mat: MatKey, [x0, z0, x1, z1]: Zone, lift = 0.07, inside: (x: number, z: number) => boolean = () => true) {
    const s = 1.6, nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s), pos: number[] = [], uv: number[] = [], idx: number[] = [], t = TILE[mat] ?? 1;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz;
      pos.push(x, this.sol(x, z) + lift, z); uv.push(x / t, z / t);
      if (i < nx && j < nz && inside(x + s / 2, z + s / 2)) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.mats[mat]);
    m.receiveShadow = true;
    this.extra.add(m);
  }

  /** Parterre de gazon bordé de pierre. */
  parterre([x0, z0, x1, z1]: Zone) {
    this.pave('gazon', [x0, z0, x1, z1], 0.14);
    for (const [w, d, x, z] of [[x1 - x0, 0.3, (x0 + x1) / 2, z0], [x1 - x0, 0.3, (x0 + x1) / 2, z1], [0.3, z1 - z0, x0, (z0 + z1) / 2], [0.3, z1 - z0, x1, (z0 + z1) / 2]]) {
      const n = Math.ceil(Math.max(w, d) / 8), lx = w > d;
      for (let i = 0; i < n; i++) { const k = (i + 0.5) / n - 0.5, a = x + (lx ? k * w : 0), c = z + (lx ? 0 : k * d); this.b.box('marbre', lx ? w / n : w, 0.6, lx ? d : d / n, a, this.sol(a, c), c); }
    }
  }

  finish(o: SiteOptions): Landmark {
    const { group, vertices } = this.b.build(), v = this.v;
    group.add(this.extra);
    group.applyMatrix4(this.world);
    for (let i = 0; i < vertices.length; i += 3) { v.set(vertices[i], vertices[i + 1], vertices[i + 2]).applyMatrix4(this.world); vertices.set([v.x, v.y, v.z], i); }
    const [px, pz] = this.place.position, all = [...o.zones, ...(o.libres ?? [])];
    const reach = Math.max(...all.flat().map(Math.abs)) * 1.5 + 6;
    const f = o.focus ?? [0, 8, 0], [fx, fz] = this.toWorld(f[0], f[2]);
    const portes = (o.portes ?? []).map((p) => { const [x, z] = this.toWorld(p.x, p.z); return { position: new THREE.Vector3(x, this.ground + p.y, z), cap: p.cap + this.place.cap }; });
    return {
      group, vertices, portes, decor: o.decor, anime: o.anime,
      blocked: (x, z, margin) => {
        if (Math.abs(x - px) > reach || Math.abs(z - pz) > reach) return false;
        v.set(x, 0, z).applyMatrix4(this.inv);
        const hit = (l: Zone[], m: number) => l.some(([x0, z0, x1, z1]) => v.x > x0 - m && v.x < x1 + m && v.z > z0 - m && v.z < z1 + m);
        return hit(o.zones, margin) || (!!o.libres && hit(o.libres, Math.min(margin, 0)));
      },
      trees: (o.arbres ?? []).map(([x, z, kind, s, y]) => { const [wx, wz] = this.toWorld(x, z); return { x: wx, z: wz, kind, s, y: y === undefined ? undefined : this.ground + y }; }),
      focus: new THREE.Vector3(fx, this.ground + f[1], fz),
      plan: o.plan.map((p) => p.map(([x, z]) => this.toWorld(x, z))),
    };
  }
}
