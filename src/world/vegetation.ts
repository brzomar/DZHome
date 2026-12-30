import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, hash2, rng } from '../core/math';
import type { Heightmap } from './heightmap';
import { leafTex } from './textures';

export type Blocked = (x: number, z: number, margin: number) => boolean;
export type Kind = 'olive' | 'cypres' | 'pin' | 'feuillu' | 'palmier' | 'oranger' | 'buisson';
export const wind = { value: 0 };

function sway(mat: THREE.Material, amp: string, nearFade = false) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      vec3 wp = instanceMatrix[3].xyz;
      float w = sin(uWind * 1.4 + wp.x * .13 + wp.z * .1 + position.y * .6) + .5 * sin(uWind * 3.1 + position.x * 2. + wp.x);
      transformed.xz += w * ${amp};
      ${nearFade ? 'transformed *= smoothstep(1.0, 2.6, distance(cameraPosition, wp));' : ''}`);
    // Les feuilles gardent une normale « en boule », sans face arrière sombre.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
}

export { sway as brise };

/** Feuillage : cartes de feuilles réparties sur des masses arrondies. */
function foliage(blobs: [number, number, number, number, number][], cards: number, size: number, seed: number) {
  const r = rng(seed), geos: THREE.BufferGeometry[] = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [bx, by, bz, rad, ry] of blobs) for (let i = 0; i < cards; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, k = Math.sqrt(1 - u * u);
    const n = new THREE.Vector3(Math.cos(a) * k, u, Math.sin(a) * k);
    const d = 0.55 + r() * 0.45;
    const g = new THREE.PlaneGeometry(1, 1);
    const s = size * (0.75 + r() * 0.5);
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(bx + n.x * rad * d, by + n.y * ry * d, bz + n.z * rad * d),
      q.setFromEuler(e.set((r() - 0.5) * 1.6, r() * Math.PI, (r() - 0.5) * 1.2)), new THREE.Vector3(s, s, s)));
    const nor = g.getAttribute('normal') as THREE.BufferAttribute, shade = 0.55 + 0.45 * ((n.y * d + 1) / 2) * (0.6 + 0.4 * d);
    const col = new Float32Array(12).fill(shade);
    for (let v = 0; v < 4; v++) nor.setXYZ(v, n.x, n.y * 0.8 + 0.35, n.z);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
  }
  return mergeGeometries(geos);
}

function trunk(h: number, r0: number, r1: number, branches: number, seed: number) {
  const r = rng(seed), geos: THREE.BufferGeometry[] = [];
  const main = new THREE.CylinderGeometry(r1, r0, h, 8, 4);
  main.translate(0, h / 2, 0);
  const p = main.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = Math.sin(y * 2.4 + seed) * r0 * 0.45 * (y / h);
    p.setX(i, p.getX(i) * (1 + 0.22 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3 + y)) + k);
  }
  geos.push(main);
  for (let i = 0; i < branches; i++) {
    const g = new THREE.CylinderGeometry(r1 * 0.25, r1 * 0.75, h * 0.9, 5);
    g.translate(0, h * 0.45, 0); g.rotateZ(0.5 + r() * 0.5); g.rotateY((i / branches) * 6.28 + r()); g.translate(0, h * 0.86, 0);
    geos.push(g);
  }
  const m = mergeGeometries(geos);
  m.computeVertexNormals();
  return m;
}

/** `loin` : silhouette allégée pour les arbres distants. */
const KINDS: Record<Kind, (loin: boolean) => { leaf: THREE.BufferGeometry; wood: THREE.BufferGeometry; radius: number }> = {
  olive: (k) => ({
    leaf: foliage([[0, 3.5, 0, 1.7, 1.3], [1.4, 3, 0.5, 1.25, 1], [-1.2, 3.1, 0.8, 1.3, 1], [0.1, 3, -1.4, 1.3, 1]], k ? 6 : 24, k ? 2.3 : 1.25, 5),
    wood: trunk(2, 0.42, 0.26, 4, 2), radius: 0.4,
  }),
  cypres: (k) => ({
    leaf: foliage([[0, 1.6, 0, 0.72, 1.1], [0, 2.9, 0, 0.86, 1.4], [0, 4.3, 0, 0.88, 1.5], [0, 5.7, 0, 0.8, 1.5], [0, 7.1, 0, 0.66, 1.5], [0, 8.5, 0, 0.48, 1.5], [0, 9.8, 0, 0.28, 1.4], [0, 10.9, 0, 0.08, 1]], k ? 6 : 22, k ? 1.5 : 0.85, 7),
    wood: trunk(2, 0.24, 0.18, 0, 3), radius: 0.3,
  }),
  pin: (k) => ({
    leaf: foliage([[0, 7, 0, 2.2, 1.2], [1.9, 6.2, 0.8, 1.5, 0.9], [-1.7, 6, -0.6, 1.6, 0.9], [0.2, 5.2, 1.7, 1.3, 0.8], [0, 8.3, 0, 1.3, 0.9]], k ? 6 : 22, k ? 2.8 : 1.6, 9),
    wood: trunk(5.2, 0.3, 0.15, 0, 5), radius: 0.32,
  }),
  feuillu: (k) => ({
    leaf: foliage([[0, 4.6, 0, 2.1, 1.7], [1.5, 4, 0.7, 1.6, 1.3], [-1.4, 4.1, 0.5, 1.6, 1.3], [0.2, 4, -1.6, 1.6, 1.3], [0, 6, 0, 1.4, 1.1]], k ? 6 : 24, k ? 2.6 : 1.45, 12),
    wood: trunk(2.5, 0.3, 0.2, 4, 6), radius: 0.34,
  }),
  oranger: () => ({ leaf: foliage([[0, 1.75, 0, 0.85, 0.75]], 60, 0.62, 13), wood: trunk(1.2, 0.09, 0.07, 3, 4), radius: 0.12 }),
  buisson: (k) => ({ leaf: foliage([[0, 0.7, 0, 1.3, 0.95], [1.1, 0.5, 0.5, 0.95, 0.7], [-0.9, 0.55, -0.6, 1, 0.8]], k ? 6 : 20, k ? 1.7 : 0.95, 17), wood: trunk(0.7, 0.08, 0.05, 3, 9), radius: 0.12 }),
  palmier: (k) => ({ leaf: palm(k), wood: trunk(7, 0.34, 0.24, 0, 8), radius: 0.34 }),
};

/** Couronne de palmes retombantes : bandes courbées portant la texture d'une palme. */
function palm(loin = false) {
  const r = rng(21), geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 34; i++) {
    if (loin && i % 5 > 2) continue; // de loin, une vingtaine de palmes un peu plus larges suffisent
    const g = new THREE.PlaneGeometry(loin ? 1.25 : 0.95, 3.4, loin ? 1 : 2, loin ? 4 : 6), p = g.getAttribute('position'), lift = 1.15 - (i / 34) * 1.75;
    for (let v = 0; v < p.count; v++) {
      const t = (p.getY(v) + 1.7) / 3.4, x = p.getX(v);
      p.setXYZ(v, x, Math.sin(lift) * t * 3.2 - t * t * 1.5 - Math.abs(x) * 0.35, Math.cos(lift) * t * 3.2 + 0.1);
    }
    g.rotateY(i * 2.4 + r() * 0.3).translate(0.1, 7, 0);
    g.computeVertexNormals();
    const n = g.getAttribute('normal');
    for (let v = 0; v < n.count; v++) n.setXYZ(v, n.getX(v) * 0.4, 0.85, n.getZ(v) * 0.4);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill((0.62 + 0.38 * Math.max(0, 1 - i / 30)) * (loin ? 0.75 : 1)), 3));
    geos.push(g);
  }
  return mergeGeometries(geos);
}

export interface TreeSpot { x: number; y: number; z: number; r: number }

export class Vegetation {
  readonly group = new THREE.Group();
  readonly trunks: TreeSpot[] = [];
  private especes: { kind: Kind; list: { x: number; z: number }[]; mats: Float32Array; teintes: Float32Array; pres: THREE.InstancedMesh[]; loin: THREE.InstancedMesh[] }[] = [];
  private rangeEn = { x: 1e9, z: 1e9, cle: '' };
  private grass?: THREE.InstancedMesh;
  private grassAt = new THREE.Vector2(1e9, 1e9);
  private grassRadius = 0;
  private paille = '#ffffff';
  /** Les palmes se recouvrent beaucoup : sur téléphone, leur version détaillée s'arrête plus près. */
  palmes = 1;

  constructor(private hm: Heightmap, private blocked: Blocked, planted: { x: number; z: number; kind: Kind; s?: number; y?: number }[]) {
    const spots: Record<Kind, { x: number; z: number; s: number; a: number; y?: number }[]> = { buisson: [], olive: [], cypres: [], pin: [], feuillu: [], palmier: [], oranger: [] };
    for (const p of planted) spots[p.kind].push({ x: p.x, z: p.z, s: p.s ?? 1, a: hash2(p.x, p.z) * 6.28, y: p.y });

    const step = 13;
    for (let gx = -hm.halfX + 20; gx < hm.halfX - 20; gx += step) for (let gz = -hm.halfZ + 20; gz < hm.halfZ - 20; gz += step) {
      const h = hash2(gx, gz, 1), h2 = hash2(gx, gz, 2), h3 = hash2(gx, gz, 3);
      const forest = fbm(gx / 170, gz / 170, 3, 201);
      const { relief } = hm.city, south = relief.pinede(gx, gz);
      if (relief.mer !== undefined && hm.height(gx, gz) < relief.mer + 3) continue;
      const lush = !!relief.humide?.(gx, gz) && Math.abs(gx - 224) < 68, urban = hm.urban(gx, gz);
      const kind: Kind = lush ? 'feuillu' : south ? 'pin' : urban > 0.3 && h3 > 0.6 ? 'feuillu' : h3 > 0.965 ? 'cypres' : 'olive';
      const p = lush ? 0.85 : urban > 0.3 ? 0.3 : south ? 0.42 + forest * 0.6 : forest > 0.02 ? 0.62 : 0.05;
      if (h > p) continue;
      // Les oliveraies sont plantées en rangs réguliers, la pinède non.
      const jit = south ? 11 : 3.5;
      const x = gx + (h2 - 0.5) * jit, z = gz + (h3 - 0.5) * jit;
      if (hm.distToRoad(x, z) < 5 || hm.slope(x, z) > (lush ? 1.25 : 0.75) || blocked(x, z, 4)) continue;
      spots[kind].push({ x, z, s: 0.75 + h2 * 0.55, a: h3 * 6.28 });
    }

    const bark = new THREE.MeshStandardMaterial({ color: '#6f5b48', roughness: 1 });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
    for (const kind of Object.keys(spots) as Kind[]) {
      const list = spots[kind], n = list.length;
      if (!n) continue;
      const { leaf, wood, radius } = KINDS[kind](false), futLoin = new THREE.CylinderGeometry(radius * 0.6, radius, kind === 'palmier' ? 7 : 3, 5, 1, true).translate(0, kind === 'palmier' ? 3.5 : 1.5, 0);
      const mat = new THREE.MeshStandardMaterial({ map: leafTex(kind), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.95 });
      sway(mat, 'position.y * .006');
      const mats = new Float32Array(n * 16), teintes = new Float32Array(n * 3);
      list.forEach((s, i) => {
        const y = s.y ?? hm.height(s.x, s.z) - 0.12;
        m.compose(new THREE.Vector3(s.x, y, s.z), q.setFromAxisAngle(Y, s.a), new THREE.Vector3(s.s, s.s * (0.9 + hash2(s.x, s.z, 8) * 0.25), s.s)).toArray(mats, i * 16);
        const l = 0.82 + hash2(s.x, s.z, 9) * 0.36;
        tint.setRGB(l * 1.04, l, l * 0.92).toArray(teintes, i * 3);
        this.trunks.push({ x: s.x, y, z: s.z, r: radius * s.s });
      });
      const lot = (g: THREE.BufferGeometry, mt: THREE.Material, couleur: boolean, pres: boolean) => {
        const o = new THREE.InstancedMesh(g, mt, n);
        if (couleur) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
        o.castShadow = o.receiveShadow = pres; o.frustumCulled = false; o.count = 0;
        this.group.add(o);
        return o;
      };
      this.especes.push({ kind, list, mats, teintes, pres: [lot(leaf, mat, true, true), lot(wood, bark, false, true)], loin: [lot(KINDS[kind](true).leaf, mat, true, false), ...(kind === 'buisson' ? [] : [lot(futLoin, bark, false, false)])] });
    }
  }

  private origine?: { bois: THREE.Material; plus: Map<Kind, { avant: THREE.BufferGeometry; apres: THREE.BufferGeometry; feuille: THREE.MeshStandardMaterial }> };
  /** Écorces véritables et palmes plus fournies ; sans argument, retour à l'original. */
  ecorces(r?: { ecorce: (k: Kind) => THREE.Material | undefined; feuillage: (k: Kind, m: THREE.MeshStandardMaterial) => THREE.Material; richesse: number; paille: string }) {
    this.paille = r?.paille ?? '#ffffff'; if (this.grass) (this.grass.material as THREE.MeshStandardMaterial).color.set(this.paille);
    const de = r?.ecorce;
    if (!de && !this.origine) return;
    for (const e of this.especes) {
      const [feuilles, tronc] = e.pres, o = this.origine ??= { bois: tronc.material as THREE.Material, plus: new Map() };
      if (!o.plus.has(e.kind)) {
        const g = feuilles.geometry, n = r!.richesse, tours: [number, number][] = !n ? [] : e.kind === 'palmier' ? [[0.55, 1]] : ([[1.1, 0.94], [2.3, 0.82]] as [number, number][]).slice(0, n);
        o.plus.set(e.kind, { avant: g, feuille: feuilles.material as THREE.MeshStandardMaterial, apres: tours.length ? mergeGeometries([g, ...tours.map(([a, k]) => g.clone().rotateY(a).scale(k, e.kind === 'palmier' ? 1.015 : k * 1.02, k))]) : g });
      }
      const p = o.plus.get(e.kind)!, f = r ? r.feuillage(e.kind, p.feuille) : p.feuille;
      feuilles.geometry = r ? p.apres : p.avant; feuilles.material = f; e.loin[0].material = f;
      tronc.material = de?.(e.kind) ?? o.bois; if (e.loin[1]) e.loin[1].material = tronc.material;
    }
  }

  setGrass(count: number, radius: number) {
    if (this.grass) { this.group.remove(this.grass); this.grass.dispose(); this.grass = undefined; }
    this.grassRadius = radius;
    this.grassAt.set(1e9, 1e9);
    if (!count) return;
    const r = rng(77), pos: number[] = [], nor: number[] = [], col: number[] = [];
    for (let i = 0; i < 18; i++) {
      const a = r() * 6.28, d = r() * 0.34, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.12 + r() * 0.26, w = 0.007 + r() * 0.007;
      const t = r() * 6.28, dx = Math.cos(t) * w, dz = Math.sin(t) * w, lx = (r() - 0.5) * 0.22, lz = (r() - 0.5) * 0.22;
      pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, h, z + lz);
      for (let k = 0; k < 3; k++) { nor.push(0, 1, 0); const c = k === 2 ? 1.15 : 0.62; col.push(c, c, c); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
    sway(mat, 'position.y * .1', true);
    this.grass = new THREE.InstancedMesh(g, mat, count);
    mat.color.set(this.paille);
    this.grass.frustumCulled = false;
    this.grass.receiveShadow = true;
    this.group.add(this.grass);
  }

  /** `ciel` : vue aérienne, tous les arbres en version légère et sans herbe. */
  /** Range chaque arbre : détaillé tout près, silhouette au loin, rien au-delà de la vue. */
  private ranger(p: THREE.Vector3, detail: number, view: number) {
    for (const e of this.especes) {
      let n = 0, l = 0;
      e.list.forEach((s, i) => {
        const d = Math.hypot(s.x - p.x, s.z - p.z);
        if (d > view) return;
        const pres = d < (e.kind === 'palmier' ? detail * this.palmes : detail), k = pres ? n++ : l++, src = i * 16;
        for (const o of pres ? e.pres : e.loin) {
          (o.instanceMatrix.array as Float32Array).set(e.mats.subarray(src, src + 16), k * 16);
          if (o.instanceColor) (o.instanceColor.array as Float32Array).set(e.teintes.subarray(i * 3, i * 3 + 3), k * 3);
        }
      });
      for (const [lot, c] of [[e.pres, n], [e.loin, l]] as const) for (const o of lot) {
        o.count = c; o.visible = c > 0;
        o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, c * 16); o.instanceMatrix.needsUpdate = true;
        if (o.instanceColor) { o.instanceColor.clearUpdateRanges(); o.instanceColor.addUpdateRange(0, c * 3); o.instanceColor.needsUpdate = true; }
      }
    }
  }

  update(p: THREE.Vector3, detail: number, view: number, ciel = false) {
    const r = this.rangeEn, cle = `${ciel} ${detail} ${view}`;
    if (r.cle !== cle || (!ciel && Math.hypot(p.x - r.x, p.z - r.z) > 8)) { this.rangeEn = { x: p.x, z: p.z, cle }; this.ranger(p, ciel ? -1 : detail, ciel ? 1e9 : view); }
    if (this.grass) this.grass.visible = !ciel;
    if (!this.grass || this.grassAt.distanceTo(new THREE.Vector2(p.x, p.z)) < 5) return;
    this.grassAt.set(p.x, p.z);
    const R = this.grassRadius, max = this.grass.instanceMatrix.count, step = Math.sqrt((Math.PI * R * R) / max);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    let n = 0;
    for (let i = Math.floor((p.x - R) / step); i * step < p.x + R; i++) for (let j = Math.floor((p.z - R) / step); j * step < p.z + R; j++) {
      const a = hash2(i, j, 5), b = hash2(i, j, 6), x = (i + a) * step, z = (j + b) * step, d = Math.hypot(x - p.x, z - p.z);
      if (d > R || n >= max) continue;
      const dens = fbm(x / 19, z / 19, 2, 301);
      if (dens < -0.22 + a * 0.3 || this.hm.distToRoad(x, z) < 1.2 || this.hm.urban(x, z) > 0.55 || this.hm.slope(x, z) > 0.8 || this.blocked(x, z, 0.4)) continue;
      const k = (0.65 + b * 0.8) * (1 - (d / R) ** 4);
      m.compose(v.set(x, this.hm.height(x, z) - 0.02, z), q.setFromAxisAngle(Y, a * 6.28), s.set(k, k, k));
      this.grass.setMatrixAt(n, m);
      this.grass.setColorAt(n, c.setHSL(0.13 + dens * 0.07 + b * 0.02, 0.36, 0.3 + a * 0.12));
      n++;
    }
    this.grass.count = n;
    this.grass.instanceMatrix.needsUpdate = true;
    if (this.grass.instanceColor) this.grass.instanceColor.needsUpdate = true;
  }
}
