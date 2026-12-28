import * as THREE from 'three';
import { lerp, smoothstep } from '../core/math';

/** Anneau de tissu au repos : hauteur, demi-largeur, demi-profondeur, décalage avant. */
export type Ring = [y: number, rx: number, rz: number, cz?: number];

export interface Pose {
  /** Déplacement du buste et de la tête par rapport à la pose debout. */
  chest: THREE.Matrix4;
  head: THREE.Matrix4;
  /** Hanche, genou et cheville de chaque jambe, dans le repère du personnage. */
  legs: [THREE.Vector3, THREE.Vector3, THREE.Vector3][];
  hipsY: number;
  /** Traîne vers l'arrière, balancement latéral et gonflement en l'air. */
  trail: number; sway: number; flare: number;
}

export interface DrapeOptions {
  /** Relief des plis selon l'angle, la hauteur et la descente (0 en haut, 1 en bas). */
  fold: (a: number, y: number, k: number) => number;
  /** Demi-angle de l'ouverture frontale selon la hauteur. */
  open?: (y: number) => number;
  /** Relève l'ourlet selon l'angle. */
  hem?: (a: number) => number;
  /** Au-dessus de cette hauteur, le tissu suit la tête. */
  headFrom?: number;
  /** Aisance autour des jambes. */
  ease: number;
}

const HIPS = 0.93, SEG = 60, SUB = 3;

/** Surface de tissu recalculée à chaque image pour envelopper le corps en mouvement. */
export class Drape {
  readonly mesh: THREE.Mesh;
  private rows: Required<Ring>[] = [];
  private pos: THREE.BufferAttribute;
  private nor: THREE.BufferAttribute;
  /** Par point, valeurs fixes : sin, cos, hauteur, pli, rayon au repos. */
  private fix: Float32Array;
  private v = new THREE.Vector3();
  private w = new THREE.Vector3();

  constructor(rings: Ring[], mat: THREE.Material, private o: DrapeOptions) {
    const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const at = (i: number, k: number) => rings[Math.min(rings.length - 1, Math.max(0, i))][k] ?? 0;
    for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < SUB; s++) this.rows.push([0, 1, 2, 3].map((k) => cr(at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k), s / SUB)) as Required<Ring>);
    this.rows.push([0, 1, 2, 3].map((k) => at(rings.length - 1, k)) as Required<Ring>);

    const R = this.rows.length, n = R * (SEG + 1), uv = new Float32Array(n * 2), idx: number[] = [];
    const y0 = this.rows[0][0], y1 = this.rows[R - 1][0];
    for (let i = 0; i < R; i++) for (let j = 0; j <= SEG; j++) {
      const q = i * (SEG + 1) + j;
      uv[q * 2] = j / SEG; uv[q * 2 + 1] = (this.rows[i][0] - y1) / (y0 - y1);
      if (i < R - 1 && j < SEG) idx.push(q, q + SEG + 1, q + 1, q + 1, q + SEG + 1, q + SEG + 2);
    }
    this.fix = new Float32Array(n * 5);
    this.rows.forEach(([ry, rx, rz], i) => {
      const k = (y0 - ry) / (y0 - y1), a0 = o.open?.(ry) ?? 0;
      // Sous l'ouverture, les deux bords se croisent un peu.
      const over = a0 > 0 ? 0 : 0.1;
      for (let j = 0; j <= SEG; j++) {
        const a = lerp(a0 - over, Math.PI * 2 - a0 + over, j / SEG), s = Math.sin(a), c = Math.cos(a);
        const y = ry + (o.hem?.(a) ?? 0) * smoothstep(0.55, 1, k);
        const fold = o.fold(a, y, k) + (a0 > 0 ? 0 : (j / SEG) * 0.008 * Math.min(1, k * 6));
        this.fix.set([s, c, y, fold, 1 / Math.hypot(s / rx, c / rz)], (i * (SEG + 1) + j) * 5);
      }
    });
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }

  update(p: Pose) {
    const { rows, v, w, o, fix } = this, P = this.pos.array as Float32Array, N = this.nor.array as Float32Array;
    rows.forEach(([ry, rx, rz, cz], i) => {
      // Points des deux jambes à la hauteur de cet anneau.
      const f = Math.max(0, HIPS - 0.03 - ry);
      const legs = p.legs.map(([hip, knee, ankle]) => (f < 0.42 ? hip.clone().lerp(knee, f / 0.42) : knee.clone().lerp(ankle, Math.min(1, (f - 0.42) / 0.41))));
      const low = smoothstep(1.06, 0.78, ry), depth = Math.max(0, 1 - ry), legR = lerp(0.1, 0.062, Math.min(1, f / 0.8)) + o.ease;
      // Un pied relevé pousse aussi le tissu des anneaux plus hauts que lui.
      const feet = p.legs.map(([, , an]) => ({ x: an.x, z: an.z, on: f > 0.1 ? smoothstep(ry - 0.2, ry - 0.02, an.y + 0.06) : 0 }));
      const lift = Math.max(0, Math.max(legs[0].y, legs[1].y) - ry - 0.02) * 0.3;
      const blend = o.headFrom ? smoothstep(o.headFrom - 0.14, o.headFrom, ry) : 0;
      for (let j = 0; j <= SEG; j++) {
        const q = i * (SEG + 1) + j, F = q * 5, s = fix[F], c = fix[F + 1], y = fix[F + 2], fold = fix[F + 3], r0 = fix[F + 4];
        v.set((rx + fold) * s, y, (rz + fold) * c + cz);
        v.applyMatrix4(o.headFrom && ry > o.headFrom ? p.head : p.chest);
        if (blend > 0 && blend < 1) { w.set((rx + fold) * s, y, (rz + fold) * c + cz).applyMatrix4(p.head); v.lerp(w, blend); }
        if (low > 0) {
          let reach = Math.max(legs[0].x * s + legs[0].z * c, legs[1].x * s + legs[1].z * c) + legR;
          for (const t of feet) if (t.on > 0) reach = Math.max(reach, lerp(reach, t.x * s + t.z * c + 0.1, t.on));
          const r = 0.5 * (r0 + reach + Math.sqrt((r0 - reach) ** 2 + 0.0025)) + fold * (1 + p.trail * 8) + p.flare * depth * 0.16;
          const d2 = depth * depth;
          w.set(r * s + p.sway * d2, y + p.hipsY - HIPS + lift + p.flare * depth * 0.1, r * c + cz - p.trail * d2);
          v.lerp(w, low);
        }
        P[q * 3] = v.x; P[q * 3 + 1] = v.y; P[q * 3 + 2] = v.z;
      }
    });
    // Normales par différences entre voisins.
    const R = rows.length, at = (i: number, j: number, k: number) => P[(i * (SEG + 1) + j) * 3 + k];
    for (let i = 0; i < R; i++) for (let j = 0; j <= SEG; j++) {
      const u = Math.max(0, i - 1), d = Math.min(R - 1, i + 1), l = Math.max(0, j - 1), r = Math.min(SEG, j + 1);
      const ax = at(d, j, 0) - at(u, j, 0), ay = at(d, j, 1) - at(u, j, 1), az = at(d, j, 2) - at(u, j, 2);
      const bx = at(i, r, 0) - at(i, l, 0), by = at(i, r, 1) - at(i, l, 1), bz = at(i, r, 2) - at(i, l, 2);
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const m = Math.sqrt(nx * nx + ny * ny + nz * nz), q = (i * (SEG + 1) + j) * 3;
      if (m < 1e-9) { nx = 0; ny = 1; nz = 0; } else { nx /= m; ny /= m; nz /= m; }
      N[q] = nx; N[q + 1] = ny; N[q + 2] = nz;
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }

  dispose() { this.mesh.geometry.dispose(); }
}
