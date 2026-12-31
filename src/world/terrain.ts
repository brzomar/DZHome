import * as THREE from 'three';
import { fbm, lerp, smoothstep } from '../core/math';
import type { Relief } from '../data/types';
import { fourche, POINTE } from './fourche';
import { CELL, Heightmap } from './heightmap';
import { asphaltTex, cobbleTex, groundTex, pavingTex } from './textures';

const C = (h: string) => new THREE.Color(h);
const DRY = C('#b9a263'), GREEN = C('#7f8a48'), EARTH = C('#a88760'), ROCK = C('#a08b74'), PINE = C('#56683c'), DIRT = C('#b3966c'), TOWN = C('#b8a68a'), LUSH = C('#7d9c46'), RED = C('#c08a66');

/** Maille du relief lointain, en mètres. */
const FAR = 100;

/** Couleur du sol selon l'altitude, la pente et l'humidité. */
function groundColor(relief: Relief, x: number, z: number, slope: number, road: number, out: THREE.Color) {
  const m = fbm(x / 130, z / 130, 4, 101), n = fbm(x / 28, z / 28, 3, 131);
  out.copy(DRY).lerp(GREEN, smoothstep(-0.2, 0.35, m + n * 0.45));
  out.lerp(EARTH, smoothstep(0.08, 0.42, n - m * 0.5) * 0.7);
  out.lerp(PINE, (relief.mer === undefined ? smoothstep(170, 420, z) : relief.pinede(x, z) ? 1 : 0) * smoothstep(-0.25, 0.2, m) * 0.75);
  out.lerp(ROCK, smoothstep(0.42, 0.8, slope + n * 0.2));
  out.lerp(DIRT, (1 - smoothstep(-1, 5, road + n * 4)) * 0.85);
  if (relief.humide?.(x, z)) out.lerp(slope > 1.9 + n * 0.8 ? RED : LUSH, 0.8);
  out.offsetHSL(0, 0, n * 0.035);
  return out;
}

function groundMaterial() {
  const { map, bumpMap } = groundTex();
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.6, vertexColors: true, roughness: 1, userData: { monde: 'terrain' } });
  // Second échantillonnage à grande échelle pour casser la répétition.
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      vec4 d1 = texture2D( map, vMapUv );
      vec4 d2 = texture2D( map, vMapUv.yx * 0.137 + 0.31 );
      diffuseColor.rgb *= d1.rgb * mix( vec3( 1.0 ), d2.rgb * 1.3, 0.75 ) * 1.12;`);
  };
  return mat;
}

export function buildTerrain(hm: Heightmap) {
  const group = new THREE.Group();
  const mat = groundMaterial();
  const { relief } = hm.city, naturalHeight = relief.hauteur;
  const chunk = 25, col = new THREE.Color();
  for (let cj = 0; cj < hm.nz; cj += chunk) for (let ci = 0; ci < hm.nx; ci += chunk) {
    const w = Math.min(chunk, hm.nx - ci), d = Math.min(chunk, hm.nz - cj);
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], color: number[] = [], idx: number[] = [];
    const push = (i: number, j: number, drop: number) => {
      const x = i * CELL - hm.halfX, z = j * CELL - hm.halfZ;
      const at = (a: number, b: number) => (a < 0 || b < 0 || a > hm.nx || b > hm.nz) ? naturalHeight(a * CELL - hm.halfX, b * CELL - hm.halfZ) : hm.data[b * (hm.nx + 1) + a];
      const h = at(i, j), dx = (at(i + 1, j) - at(i - 1, j)) / (2 * CELL), dz = (at(i, j + 1) - at(i, j - 1)) / (2 * CELL);
      const l = Math.hypot(dx, 1, dz);
      pos.push(x, h - drop, z); nor.push(-dx / l, 1 / l, -dz / l); uv.push(x / 7, z / 7);
      groundColor(relief, x, z, Math.hypot(dx, dz), hm.roadDist[j * (hm.nx + 1) + i], col);
      const u = hm.urban(x, z);
      if (u > 0) col.lerp(TOWN, u * 0.85);
      color.push(col.r, col.g, col.b);
    };
    for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) push(ci + i, cj + j, 0);
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, e = c + 1;
      idx.push(a, c, b, b, c, e);
    }
    // Jupe le long des bords du monde : elle rejoint le relief lointain, qu'il passe au-dessus ou au-dessous.
    const ecart = (i: number, j: number) => {
      const x = i * CELL - hm.halfX, z = j * CELL - hm.halfZ, a = Math.floor(x / FAR), b = Math.floor(z / FAR), u = x / FAR - a, v = z / FAR - b, n = (p: number, q: number) => naturalHeight(p * FAR, q * FAR);
      return hm.data[j * (hm.nx + 1) + i] - (v < 1e-6 ? lerp(n(a, b), n(a + 1, b), u) : lerp(n(a, b), n(a, b + 1), v));
    };
    const skirt = (n: number, f: (k: number) => [number, number]) => {
      const base = pos.length / 3;
      for (let k = 0; k <= n; k++) { const [i, j] = f(k); const e = ecart(i, j); push(i, j, Math.min(0, e)); push(i, j, Math.max(25, e + 3)); }
      for (let k = 0; k < n; k++) { const a = base + k * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); }
    };
    if (ci === 0) skirt(d, (k) => [0, cj + k]);
    if (ci + w === hm.nx) skirt(d, (k) => [hm.nx, cj + k]);
    if (cj === 0) skirt(w, (k) => [ci + k, 0]);
    if (cj + d === hm.nz) skirt(w, (k) => [ci + k, hm.nz]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    group.add(m);
  }
  group.add(farTerrain(hm, mat));
  return group;
}

function farTerrain(hm: Heightmap, mat: THREE.Material) {
  const R = 6400, S = FAR, n = (R * 2) / S;
  const pos: number[] = [], uv: number[] = [], color: number[] = [], idx: number[] = [];
  const col = new THREE.Color(), { relief } = hm.city, naturalHeight = relief.hauteur;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = i * S - R, z = j * S - R, h = naturalHeight(x, z);
    pos.push(x, h, z); uv.push(x / 7, z / 7);
    const sl = Math.hypot(naturalHeight(x + 30, z) - h, naturalHeight(x, z + 30) - h) / 30;
    groundColor(relief, x, z, sl, 999, col); color.push(col.r, col.g, col.b);
    if (i < n && j < n && !(x >= -hm.halfX && x < hm.halfX && z >= -hm.halfZ && z < hm.halfZ)) {
      const a = j * (n + 1) + i, c = a + n + 1;
      idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

/** Nappe de mer jusqu'à l'horizon. */
export function buildSea(niveau: number, mat: THREE.Material) {
  const g = new THREE.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 900, uv.getY(i) * 900);
  const m = new THREE.Mesh(g, mat);
  m.position.y = niveau; m.receiveShadow = true;
  return m;
}

/** Chaussées drapées sur le relief, avec marquage au sol. */
export function buildRoads(hm: Heightmap) {
  const group = new THREE.Group();
  const { map, bumpMap } = asphaltTex();
  const depth = (k: number) => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k }), base = depth(4);
  const asphalt = new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 1, roughness: 0.92, userData: { monde: 'asphalte' }, ...base });
  const cob = cobbleTex();
  const cobble = new THREE.MeshStandardMaterial({ ...cob, bumpScale: 2, roughness: 0.95, userData: { monde: 'pave' }, ...depth(3) });
  const pav = pavingTex(false), trottoir = new THREE.MeshStandardMaterial({ ...pav, color: '#cfc0a8', bumpScale: 1, roughness: 0.95, userData: { monde: 'trottoir' }, ...depth(2) });
  const dirt = new THREE.MeshStandardMaterial({ map: groundTex().map, color: '#cdb189', roughness: 1, transparent: true, depthWrite: false, vertexColors: true, userData: { monde: 'terre' }, ...base });
  const paint = new THREE.MeshStandardMaterial({ color: '#d9d3c4', roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });

  hm.roads.forEach(({ road, pts }, ri) => {
    const lift = road.sol === 'pave' ? 0.05 + ri * 0.0008 : 0.085 + ri * 0.004;
    const normals = pts.map((_, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    });
    const ribbon = (offset: number, width: number, up: number, across: number, mat: THREE.Material, dash = false, ville = false) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [], rgba: number[] = [];
      const soft = mat === dirt;
      const fine = 3; // sous-divisions entre deux points, pour épouser le terrain
      const rows = (pts.length - 1) * fine;
      for (let r = 0; r <= rows; r++) {
        const i = Math.min(pts.length - 2, Math.floor(r / fine)), t = r / fine - i;
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
        const nx = normals[i][0] + (normals[i + 1][0] - normals[i][0]) * t, nz = normals[i][1] + (normals[i + 1][1] - normals[i][1]) * t;
        for (let k = 0; k <= across; k++) {
          const o = offset + (k / across - 0.5) * width;
          const px = x + nx * o, pz = z + nz * o;
          pos.push(px, hm.height(px, pz) + lift + up, pz);
          uv.push(px / 5, pz / 5);
          if (soft) rgba.push(1, 1, 1, k === 0 || k === across ? 0 : Math.min(1, r / 12, (rows - r) / 12));
        }
        if (r < rows && !(dash && r % 6 > 2) && !(ville && hm.urban(x, z) < 0.35)) for (let k = 0; k < across; k++) {
          const a = r * (across + 1) + k, c = a + across + 1;
          idx.push(a, a + 1, c, a + 1, c + 1, c);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      if (soft) g.setAttribute('color', new THREE.Float32BufferAttribute(rgba, 4));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      group.add(m);
    };
    if (road.sol !== 'terre') ribbon(0, road.largeur + (road.sol === 'pave' ? 2.2 : 7.4), 0.03 - lift, 8, trottoir, false, true);
    ribbon(0, road.largeur + (road.sol === 'terre' ? 1.5 : 0), 0, 6, road.sol === 'terre' ? dirt : road.sol === 'pave' ? cobble : asphalt);
    if (road.sol !== 'asphalte') return;
    if (road.fourche) {
      const { sommet: s0, arc } = fourche(hm.roads[ri], hm.roads.find((r) => r.road.id === road.fourche)!, POINTE), large = arc(POINTE + 0.5), [mx, mz] = [(large[0][0] + large[16][0]) / 2, (large[0][1] + large[16][1]) / 2], ls = Math.hypot(s0[0] - mx, s0[1] - mz), sommet = [s0[0] + ((s0[0] - mx) / ls) * 0.6, s0[1] + ((s0[1] - mz) / ls) * 0.6], bord = arc(POINTE + 0.08).map((p, i) => (i % 16 ? p : large[i])), // déborde un peu sous les chaussées, sans jour
        pos: number[] = [], uv: number[] = [], idx: number[] = [], K = 4;
      bord.forEach(([bx, bz], i) => { for (let k = 0; k <= K; k++) { const x = bx + ((sommet[0] - bx) * k) / K, z = bz + ((sommet[1] - bz) * k) / K; pos.push(x, hm.height(x, z) + lift, z); uv.push(x / 5, z / 5); if (i && k) { const a = i * (K + 1) + k, b = a - K - 1; idx.push(b - 1, a - 1, b, a - 1, a, b); } } });
      // Le sens des triangles dépend du côté d'où l'on tourne : on garde la face vers le ciel.
      const [i0, i1, i2] = idx.map((v) => v * 3); if ((pos[i1 + 2] - pos[i0 + 2]) * (pos[i2] - pos[i0]) - (pos[i1] - pos[i0]) * (pos[i2 + 2] - pos[i0 + 2]) < 0) idx.reverse();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, asphalt); m.receiveShadow = true; group.add(m);
    }
    ribbon(0, 0.14, 0.03, 1, paint, true);
    if (road.largeur > 8) for (const s of [-1, 1]) ribbon(s * (road.largeur / 2 - 0.4), 0.12, 0.03, 1, paint);
  });
  return group;
}
