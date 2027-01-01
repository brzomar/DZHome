import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2, noise2 } from '../core/math';
import { asphaltTex, rubbleTex, brickTex, bronzeTex, carpetTex, fallTex, foamTex, carvedTex, pavingTex, piseTex, plasterTex, rippleTex, rockTex, stoneTex, stuccoTex, rosaceTex, gypseTex, alveoleTex, moquetteTex, arabesqueTex, semisTex, mosaiqueTex, losangeTex, quadrilleTex, friseTex, dalleMarbreTex, tileTex, woodTex, zelligeTex } from '../world/textures';

export type P2 = [number, number];

/** Matières partagées ; `tile` = taille du motif en mètres. */
export function createMaterials() { // teintes relevées sur des photos du site
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.95, ...o });
  const plaster = plasterTex(), stuc = stuccoTex(), sculpte = carvedTex();
  return {
    pierre: std({ ...stoneTex(), bumpScale: 5 }),
    pise: std({ ...piseTex(), bumpScale: 5 }),
    brique: std({ ...brickTex(), bumpScale: 3 }),
    sculpte: std({ ...sculpte, bumpScale: 6 }),
    marbre: std({ color: '#e6ddca', roughness: 0.5 }),
    turquoise: std({ color: '#63c2a0', roughness: 0.3 }),
    cobalt: std({ color: '#22376f', roughness: 0.25 }),
    enduit: std({ color: '#c9a97c' }),
    chaux: std({ ...plaster, bumpScale: 2 }),
    creme: std({ ...plaster, bumpScale: 2, color: '#ead2a6' }),
    ocre: std({ ...plaster, bumpScale: 2, color: '#dfae78' }),
    tuile: std({ ...tileTex(), bumpScale: 6 }),
    murBeige: std({ ...plaster, bumpScale: 2, color: '#c4b796' }), briqueOcre: std({ ...brickTex(), bumpScale: 3, color: new THREE.Color(1.15, 1.35, 1.1) }), alveole: std({ ...alveoleTex(), bumpScale: 7 }), moquette: std({ ...moquetteTex(), bumpScale: 1 }), arabesque: std({ ...arabesqueTex(), bumpScale: 1, roughness: 0.32 }), semis: std({ ...semisTex(), bumpScale: 1, roughness: 0.4 }), mosaique: std({ ...mosaiqueTex(), bumpScale: 1, roughness: 0.35 }), losange: std({ ...losangeTex(), bumpScale: 1, roughness: 0.55 }), onyx: std({ color: '#d9bf8a', roughness: 0.35 }),
    tuilePale: std({ ...tileTex(), bumpScale: 6, color: '#e8c9a4' }),
    vernis: std({ ...tileTex(true), bumpScale: 6, roughness: 0.45 }),
    zellige: std({ ...zelligeTex(), bumpScale: 1, roughness: 0.3 }),
    rosace: std({ ...rosaceTex(), bumpScale: 1, roughness: 0.28 }),
    stuc: std({ ...stuc, bumpScale: 5 }),
    gypse: std({ ...gypseTex(), bumpScale: 5 }), quadrille: std({ ...quadrilleTex(), bumpScale: 1, roughness: 0.35 }), frise: std({ ...friseTex(), bumpScale: 1, roughness: 0.35 }), dalleMarbre: std({ ...dalleMarbreTex(), bumpScale: 1, roughness: 0.7 }), marbreGris: std({ color: '#c3c5c6', roughness: 0.45 }),
    stucOcre: std({ ...sculpte, bumpScale: 8, color: new THREE.Color(1.25, 1.5, 1.95) }),
    bronze: std({ ...bronzeTex(), bumpScale: 6, roughness: 0.55, metalness: 0.25 }),
    bois: std({ ...woodTex(), bumpScale: 3, roughness: 0.7 }),
    tapis: std({ ...carpetTex(), bumpScale: 1 }),
    dalle: std({ ...pavingTex(false), bumpScale: 1, roughness: 0.8 }),
    damier: std({ ...pavingTex(true), bumpScale: 1, roughness: 0.8 }),
    roche: std({ ...rockTex(), bumpScale: 9 }),
    travertin: std({ ...rockTex(), bumpScale: 9, color: '#d9ab7c' }),
    fer: std({ color: '#3b4243', roughness: 0.6, metalness: 0.55 }),
    fonte: std({ color: '#1d4a3b', roughness: 0.5, metalness: 0.2 }),
    laiton: std({ color: '#c99a48', roughness: 0.35, metalness: 0.75 }),
    jaune: std({ color: '#e3ad2b', roughness: 0.4 }),
    rouge: std({ color: '#a8412d', roughness: 0.6 }),
    vitre: std({ color: '#2f6f96', roughness: 0.12, metalness: 0.3 }),
    buis: std({ color: '#4c6b32' }),
    gazon: std({ color: '#6f8f42' }),
    chute: std({ map: fallTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.4, emissive: '#b9cfd2', emissiveIntensity: 0.3 }),
    ecume: std({ map: foamTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, emissive: '#c4d2d0', emissiveIntensity: 0.3 }),
    humide: std({ ...rockTex(), bumpScale: 9, color: '#748489', roughness: 0.6 }),
    falaise: std({ ...rockTex(), bumpScale: 9, color: '#ffd6a6' }),
    bassin: std({ color: '#74a02c', roughness: 0.3, bumpMap: rippleTex(), bumpScale: 0.25, envMapIntensity: 0.25 }),
    grotte: std({ ...rockTex(), bumpScale: 8, color: '#e6d3bd', roughness: 0.62, side: THREE.DoubleSide }),
    claustra: std({ color: '#c9b48c', emissive: '#ffe2ae', emissiveIntensity: 0.32 }),
    jour: std({ color: '#fff', emissive: '#fff3dc', emissiveIntensity: 0.75 }),
    lampe: std({ color: '#fff2d0', emissive: '#ffcf8a', emissiveIntensity: 2.2 }),
    neonRouge: std({ color: '#d8160a', emissive: '#ff0a04', emissiveIntensity: 1.5 }), neonVert: std({ color: '#0aa848', emissive: '#00e04a', emissiveIntensity: 0.95 }), neonBlanc: std({ color: '#ffffff', emissive: '#f2f4ff', emissiveIntensity: 1.7 }),
    // Matières d'Oran.
    ivoire: std({ ...plaster, bumpScale: 2, color: '#eadfc9' }), pierreTour: std({ ...plaster, bumpMap: stoneTex().bumpMap, bumpScale: 4, color: '#dcc8a4' }), murVieux: std({ ...plaster, bumpScale: 3, color: '#a08d78' }), pierreFort: std({ ...plaster, bumpMap: rubbleTex().bumpMap, bumpScale: 4, color: '#c79f7c' }), donjon: std({ ...plaster, bumpMap: rubbleTex().bumpMap, bumpScale: 3, color: '#b78c6b' }), toitBrun: std({ ...plaster, bumpMap: tileTex().bumpMap, bumpScale: 5, color: '#85695a' }), dalleCuite: std({ ...pavingTex(false), bumpScale: 1, color: '#cf8f72' }), terreBattue: std({ ...plaster, bumpScale: 3, color: '#c4a983' }),
    pierreBlanche: std({ ...plaster, bumpScale: 2, color: '#f3e6cd' }),
    pierreBlonde: std({ ...plaster, bumpScale: 2, color: '#eacb9c' }),
    briqueJaune: std({ ...brickTex(), bumpScale: 2, color: new THREE.Color(1.3, 1.85, 1.15) }),
    tomette: std({ ...pavingTex(true), bumpScale: 1, roughness: 0.8, color: '#e39a78' }),
    blanc: std({ color: '#e9e5da', roughness: 0.9 }),
    carreau: std({ color: '#33505f', roughness: 0.25, envMapIntensity: 0.7 }),
    beton: std({ ...plaster, bumpScale: 2, color: '#a9a69d' }),
    ardoise: std({ color: '#4b5661', roughness: 0.6 }),
    volet: std({ color: '#5d8496', roughness: 0.7 }),
    moellon: std({ ...rubbleTex(), bumpScale: 3 }), bitume: std({ ...asphaltTex(), bumpScale: 1 }), bitumeUse: std({ ...asphaltTex(), bumpScale: 1, color: '#c9c0b8', polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), dallePale: std({ ...pavingTex(false), bumpScale: 1, color: '#d8cbb4' }),
    murCitron: std({ ...plaster, bumpScale: 2, color: '#ecd24a' }), murSafran: std({ ...plaster, bumpScale: 2, color: '#f0b84a' }), roseVif: std({ ...plaster, bumpScale: 2, color: '#b4777d' }), rosePale: std({ ...plaster, bumpScale: 2, color: '#d6aaa8' }),
    betonSombre: std({ ...plaster, bumpScale: 2, color: '#8b867b' }), bandeVerte: std({ ...plaster, bumpScale: 2, color: '#3f7560' }), ocreRouge: std({ ...plaster, bumpScale: 2, color: '#b5705c' }), gradinRouge: std({ ...plaster, bumpScale: 2, color: '#c09283' }), rougeUse: std({ color: '#a83a32', roughness: 0.85 }),
    paveGris: std({ ...pavingTex(false), bumpScale: 1, color: '#b8aa9c' }), granit: std({ ...plaster, bumpScale: 2, color: '#a39b91' }), marbreRouge: std({ color: '#c47f62', roughness: 0.35 }), faienceVerte: std({ ...pavingTex(true), bumpScale: 1, roughness: 0.35, color: '#4fa87a' }),
    murSafranPale: std({ ...plaster, bumpScale: 2, color: '#ecd6a4' }), dome: std({ ...plaster, bumpScale: 2, color: '#d9a45c', roughness: 0.6 }), mat: std({ color: '#8d99a0', roughness: 0.45, metalness: 0.4 }),
    bronzeNoir: std({ color: '#3c4441', roughness: 0.5, metalness: 0.4 }), carrelage: std({ ...pavingTex(true), bumpScale: 1, roughness: 0.85, color: '#b9968a' }), rideauUse: std({ color: '#857b6e', roughness: 0.6, metalness: 0.25 }),
    rideau: std({ color: '#a3a19a', roughness: 0.5, metalness: 0.4 }),
    lion: std({ color: '#47564c', roughness: 0.45, metalness: 0.45 }),
    or: std({ color: '#c98f3c', roughness: 0.5, metalness: 0.2 }),
    sable: std({ ...plaster, bumpScale: 2, color: '#d9b57c' }), piste: std({ ...plaster, bumpScale: 2, color: '#d9b57c' }),
    enduitGris: std({ ...plaster, bumpScale: 2, color: '#d3cdc1' }), voletGris: std({ color: '#7d7a72', roughness: 0.8 }), boisRouge: std({ color: '#7a3524', roughness: 0.65 }), bache: std({ color: '#7d3f4a', side: THREE.DoubleSide }), toileNoire: std({ color: '#33363b', side: THREE.DoubleSide }),
    brun: std({ color: '#5a3b30', roughness: 0.75 }),
    azur: std({ color: '#3f7fae', roughness: 0.5 }), bleuPorte: std({ color: '#3c5670', roughness: 0.6 }), paveBleu: std({ ...pavingTex(false), bumpScale: 1, roughness: 0.55, color: '#a3b4cc' }), paveJaune: std({ ...pavingTex(false), bumpScale: 1, roughness: 0.55, color: '#f0cd7c' }), murDeco: std({ ...plaster, bumpScale: 2, color: '#efede7' }), murDecoGris: std({ ...plaster, bumpScale: 2, color: '#cfccc4' }), murPeche: std({ ...plaster, bumpScale: 2, color: '#f2cfae' }), gres: std({ ...stoneTex(), bumpScale: 2, color: new THREE.Color(1.35, 1.3, 1.2) }), opus: std({ ...rubbleTex(true), bumpScale: 2 }), agave: std({ color: '#7d9a86', side: THREE.DoubleSide, roughness: 0.7 }), broussaille: std({ color: '#66713f' }), zinc: std({ ...plaster, bumpScale: 2, color: '#98a5b0' }), paveRose: std({ ...pavingTex(false), bumpScale: 1, color: '#c99b8c' }),
    toileCreme: std({ color: '#dccb94', side: THREE.DoubleSide }), toileGrenat: std({ color: '#8e1f3c', side: THREE.DoubleSide }), toileRouge: std({ color: '#c2452f', side: THREE.DoubleSide }), toileVerte: std({ color: '#2f7d58', side: THREE.DoubleSide }), toileBleue: std({ color: '#2f6ea3', side: THREE.DoubleSide }), toileJaune: std({ color: '#e5b13c', side: THREE.DoubleSide }), toileBlanche: std({ color: '#f1ece0', side: THREE.DoubleSide }),
    dalleQuai: std({ ...pavingTex(false), bumpScale: 1, roughness: 0.7, color: '#59636f' }), dalleOcre: std({ ...pavingTex(false), bumpScale: 1, roughness: 0.7, color: '#c9ab6c' }), fonteNoire: std({ color: '#26282a', roughness: 0.5, metalness: 0.4 }), chaule: std({ ...plaster, bumpScale: 3, color: '#e6e2d8' }), storeBleu: std({ color: '#3b6f96', roughness: 0.6 }), storeGris: std({ color: '#a8a69d', roughness: 0.6 }),
    caisseBlanche: std({ color: '#d9d8d2', roughness: 0.35 }), caisseGrise: std({ color: '#7e8488', roughness: 0.35 }), caisseNoire: std({ color: '#17191b', roughness: 0.35 }), caisseBleue: std({ color: '#1d3350', roughness: 0.35 }), caisseRouge: std({ color: '#7c1d18', roughness: 0.35 }), pneu: std({ color: '#1b1b1c', roughness: 0.9 }), jante: std({ color: '#a9adb0', roughness: 0.3, metalness: 0.7 }), phare: std({ color: '#d8dcdc', roughness: 0.1, metalness: 0.3 }), feuArriere: std({ color: '#7d1410', roughness: 0.15 }),
    toleRouge: std({ color: '#8f3a2a', roughness: 0.6 }), toleBleue: std({ color: '#2f567a', roughness: 0.6 }), toleVerte: std({ color: '#2f5f4c', roughness: 0.6 }), toleOrange: std({ color: '#b5652a', roughness: 0.6 }), tolePale: std({ color: '#bdbcb4', roughness: 0.6 }), coqueNoire: std({ ...plaster, bumpScale: 1, color: '#2a2e33' }), coqueRouge: std({ ...plaster, bumpScale: 1, color: '#7c2d24' }),
    vitreAuto: std({ color: '#12181c', roughness: 0.12 }), balustre: std({ ...plaster, bumpScale: 2, color: '#35322f' }), pilastre: std({ ...plaster, bumpScale: 2, color: '#858a8f' }), voletBleu: std({ color: '#2c7cba', roughness: 0.6 }), siloJaune: std({ ...plaster, bumpScale: 2, color: '#e6bd35' }),
    agrume: std({ color: '#ef8a1f', roughness: 0.6 }), tomate: std({ color: '#cf3322', roughness: 0.4 }), verdure: std({ color: '#5b8f35' }), aubergine: std({ color: '#4a2550', roughness: 0.35 }), sardine: std({ color: '#b9c6cf', roughness: 0.25, metalness: 0.5 }),
    mer: std({ color: '#1f6286', roughness: 0.22, metalness: 0.05, bumpMap: rippleTex(), bumpScale: 0.8, envMapIntensity: 1.6 }),
    eau: std({ color: '#2f7478', roughness: 0.06, metalness: 0.1, bumpMap: rippleTex(), bumpScale: 0.6, envMapIntensity: 3 }),
  };
}
export type Materials = ReturnType<typeof createMaterials>;
export type MatKey = keyof Materials;
export const TILE: Partial<Record<MatKey, number>> = { ivoire: 5, pierreTour: 3.4, murVieux: 5, pierreFort: 5, donjon: 4, toitBrun: 2.6, dalleCuite: 3, terreBattue: 5, alveole: 1.9, murBeige: 4, briqueOcre: 1.6, moquette: 1.22, arabesque: 1.7, semis: 1.15, mosaique: 1.02, losange: 1.28, gypse: 1.7, tuilePale: 2.6, quadrille: 0.44, dalleMarbre: 2.6, paveBleu: 4, paveJaune: 4, dalleQuai: 4, dalleOcre: 4, chaule: 2, storeBleu: 2, storeGris: 2, toleRouge: 6, toleBleue: 6, toleVerte: 6, toleOrange: 6, tolePale: 6, coqueNoire: 8, coqueRouge: 8, fonteNoire: 1.3, balustre: 4, pilastre: 4, siloJaune: 5, murDeco: 5, murDecoGris: 5, murPeche: 4, gres: 3, opus: 7, zinc: 4, paveRose: 3.2, paveGris: 3.2, granit: 3, faienceVerte: 1.2, murSafranPale: 4, dome: 3, betonSombre: 4, moellon: 5, bitume: 6, bitumeUse: 6, dallePale: 5, murCitron: 4, murSafran: 4, roseVif: 4, rosePale: 4, bandeVerte: 4, ocreRouge: 4, gradinRouge: 4, enduitGris: 4, carrelage: 3, pierreBlanche: 5, pierreBlonde: 4, briqueJaune: 1.6, tomette: 6, beton: 4, sable: 4, piste: 4, pierre: 5, pise: 5.1, brique: 1.6, sculpte: 2.6, chaux: 4, creme: 4, ocre: 4, tuile: 2.6, vernis: 2.6, zellige: 1.8, rosace: 1.56, stuc: 1.5, stucOcre: 1.4, bronze: 1.5, bois: 1.6, dalle: 4, damier: 8, roche: 7, travertin: 5, humide: 6, falaise: 6, bassin: 9, eau: 5, chute: 5, grotte: 5 };

/** Coordonnées de texture projetées selon la face dominante, à l'échelle du monde. Géométrie non indexée. */
export function boxUV(g: THREE.BufferGeometry, tile: number) {
  const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2);
  let ax = 0, ay = 0, az = 0;
  for (let i = 0; i < p.count; i++) {
    if (i % 3 === 0) { // la face choisit l'axe : ses trois sommets restent cohérents
      const ux = p.getX(i + 1) - p.getX(i), uy = p.getY(i + 1) - p.getY(i), uz = p.getZ(i + 1) - p.getZ(i), vx = p.getX(i + 2) - p.getX(i), vy = p.getY(i + 2) - p.getY(i), vz = p.getZ(i + 2) - p.getZ(i);
      ax = Math.abs(uy * vz - uz * vy); ay = Math.abs(uz * vx - ux * vz); az = Math.abs(ux * vy - uy * vx);
    }
    const [u, v] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Assemble les pièces d'un monument : une seule géométrie par matière, plus un collisionneur. */
export class Builder {
  private parts = new Map<MatKey, THREE.BufferGeometry[]>();
  private solids: Float32Array[] = [];
  constructor(private mats: Materials) {}

  add(mat: MatKey, geo: THREE.BufferGeometry, m?: THREE.Matrix4, solid = true, keepUV = false) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!keepUV) boxUV(g, TILE[mat] ?? 1);
    if (m) g = g.applyMatrix4(m);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat)!.push(g);
    if (solid) this.solids.push(g.getAttribute('position').array as Float32Array);
    return this;
  }

  /** Volume invisible, présent seulement dans la physique. */
  solide(geo: THREE.BufferGeometry, m?: THREE.Matrix4) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (m) g.applyMatrix4(m);
    this.solids.push(g.getAttribute('position').array as Float32Array);
    return this;
  }

  box(mat: MatKey, w: number, h: number, d: number, x: number, y: number, z: number, solid = true) {
    return this.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z), undefined, solid);
  }

  build() {
    const group = new THREE.Group();
    for (const [k, list] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(list), this.mats[k]);
      mesh.userData.cle = k; mesh.userData.parts = list.map((g) => g.getAttribute('position').count);
      mesh.castShadow = k !== 'chute' && k !== 'ecume'; mesh.receiveShadow = true;
      group.add(mesh);
    }
    const n = this.solids.reduce((s, a) => s + a.length, 0), vertices = new Float32Array(n);
    let o = 0;
    for (const a of this.solids) { vertices.set(a, o); o += a.length; }
    return { group, vertices };
  }
}

const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

/** Arc outrepassé (en fer à cheval), des pieds gauches aux pieds droits. */
export function horseshoe(w: number, y0: number, spring: number, swell = 1.13): P2[] {
  const R = (w / 2) * swell, dy = Math.sqrt(R * R - (w / 2) ** 2), a = Math.atan2(-dy, w / 2);
  return [[-w / 2, y0], ...arc(0, spring + dy, R, Math.PI - a, a, 28), [w / 2, y0]];
}

/** Arc brisé ; `lobes` > 0 le découpe en festons. */
export function pointed(w: number, y0: number, spring: number, lobes = 0, k = 0.78): P2[] {
  const R = w * k, c = R - w / 2, top = Math.acos(c / R);
  const left = arc(c, spring, R, Math.PI, Math.PI - top, 16), right = arc(-c, spring, R, top, 0, 16);
  let curve = [...left, ...right.slice(1)];
  if (lobes) {
    const at = (t: number): P2 => { const f = t * (curve.length - 1), i = Math.min(curve.length - 2, Math.floor(f)), q = f - i; return [curve[i][0] + (curve[i + 1][0] - curve[i][0]) * q, curve[i][1] + (curve[i + 1][1] - curve[i][1]) * q]; };
    const out: P2[] = [];
    for (let i = 0; i < lobes; i++) {
      const a = at(i / lobes), b = at((i + 1) / lobes), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, th = Math.atan2(a[1] - my, a[0] - mx);
      out.push(...arc(mx, my, r, th, th - Math.PI, 7).slice(i ? 1 : 0));
    }
    curve = out;
  }
  return [[-w / 2, y0], ...curve, [w / 2, y0]];
}

export const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
export const shift = (p: P2[], dx: number, dy = 0): P2[] => p.map(([x, y]) => [x + dx, y + dy]);
export const mirror = (p: P2[], s: number): P2[] => p.map(([x, y]) => [x * s, y]);

/** Plaque découpée dans le plan XY, de z0 (arrière) à z1 (avant). */
export function plate(outline: P2[], holes: P2[][], z0: number, z1: number) {
  const v = (p: P2[]) => p.map(([x, y]) => new THREE.Vector2(x, y));
  const s = new THREE.Shape(v(outline));
  s.holes.push(...holes.map((h) => new THREE.Path(v(h))));
  return new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0);
}

/** Bandeau entre deux arcs concentriques. */
export function archBand(outer: P2[], inner: P2[], z0: number, z1: number) {
  return plate([...outer, ...inner.slice().reverse()], [], z0, z1);
}

/** Nervures suivant des lignes brisées : face avant et deux flancs. */
export function ribs(lines: P2[][], width: number, z0: number, z1: number) {
  const pos: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const l of lines) for (let i = 0; i < l.length - 1; i++) {
    const [ax, ay] = l[i], [bx, by] = l[i + 1], len = Math.hypot(bx - ax, by - ay);
    if (len < 1e-5) continue;
    const nx = (-(by - ay) / len) * width / 2, ny = ((bx - ax) / len) * width / 2;
    quad([ax - nx, ay - ny, z1], [bx - nx, by - ny, z1], [bx + nx, by + ny, z1], [ax + nx, ay + ny, z1]);
    quad([ax - nx, ay - ny, z0], [bx - nx, by - ny, z0], [bx - nx, by - ny, z1], [ax - nx, ay - ny, z1]);
    quad([ax + nx, ay + ny, z1], [bx + nx, by + ny, z1], [bx + nx, by + ny, z0], [ax + nx, ay + ny, z0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Réseau losangé (sebka) : nervures ondulées et céramiques de deux couleurs. */
export function sebka(b: Builder, m: THREE.Matrix4, box: { x0: number; x1: number; y0: number; y1: number }, inside: (x: number, y: number) => boolean, z: number, cw: number, ch: number, ceramique = true, nervure: MatKey = 'enduit') {
  const { x0, x1, y0, y1 } = box, lines: P2[][] = [], cx = (x0 + x1) / 2, top = y1;
  const span = Math.ceil((x1 - x0 + (y1 - y0) * (cw / ch)) / cw) + 2;
  for (const dir of [1, -1]) for (let k = -span; k <= span; k++) {
    let cur: P2[] = [];
    const steps = Math.ceil((y1 - y0) / ch) * 12;
    for (let i = 0; i <= steps; i++) {
      const t = i / 12, y = top - t * ch;
      const x = cx + dir * (t * cw + Math.sin(t * Math.PI * 2) * cw * 0.07) + k * cw;
      if (y >= y0 && x >= x0 && x <= x1 && inside(x, y)) cur.push([x, y]);
      else { if (cur.length > 1) lines.push(cur); cur = []; }
    }
    if (cur.length > 1) lines.push(cur);
  }
  b.add(nervure, ribs(lines, 0.1, z - 0.16, z + 0.01), m, false);
  if (!ceramique) return;
  const rows = Math.ceil((y1 - y0) / (ch / 2));
  for (let j = 0; j <= rows; j++) for (let i = -span; i <= span; i++) {
    const x = cx + (i + (j % 2 ? 0.5 : 0)) * cw, y = top - (j * ch) / 2;
    const w = cw * 0.4, h = ch * 0.4;
    const pts: P2[] = [[x, y + h], [x + w * 0.45, y + h * 0.35], [x + w, y], [x + w * 0.45, y - h * 0.45], [x, y - h], [x - w * 0.45, y - h * 0.45], [x - w, y], [x - w * 0.45, y + h * 0.35]];
    if (!pts.every(([a, c]) => a > x0 && a < x1 && c > y0 && c < y1 && inside(a, c))) continue;
    if (hash2(Math.round(x * 10), Math.round(y * 10), 4) > 0.94) continue; // quelques carreaux perdus
    b.add(j % 2 ? 'cobalt' : 'turquoise', plate(pts, [], z - 0.2, z - 0.07), m, false);
  }
}

/** Colonnette avec base et chapiteau. */
export function column(b: Builder, m: THREE.Matrix4, x: number, y0: number, y1: number, z: number, r: number) {
  const h = y1 - y0, cap = r * 2.6;
  b.add('marbre', new THREE.CylinderGeometry(r, r, h - cap, 12).translate(x, y0 + (h - cap) / 2, z), m, false);
  b.add('marbre', new THREE.CylinderGeometry(r * 1.75, r, cap * 0.7, 8).translate(x, y1 - cap * 0.65, z), m, false);
  b.add('marbre', new THREE.BoxGeometry(r * 3.6, cap * 0.3, r * 3.6).translate(x, y1 - cap * 0.15, z), m, false);
  b.add('marbre', new THREE.CylinderGeometry(r * 1.4, r * 1.6, r, 12).translate(x, y0 + r / 2, z), m, false);
}

/** Pan de mur ruiné : crête irrégulière, extrémités effondrées. */
export function ruinWall(len: number, h: number, thick: number, seed: number, ends: [number, number] = [0.4, 0.4]) {
  const n = Math.max(4, Math.round(len / 0.38)), top: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * len;
    const fall = Math.min(ends[0] + x * 0.8 + noise2(x * 0.9, seed, 5) * 0.16, ends[1] + (len - x) * 0.8 + noise2(x * 0.9, seed, 6) * 0.16, 1);
    let y = h * (0.86 + noise2(x * 0.16, seed, 7) * 0.3) * fall;
    y = Math.round(y / 0.42) * 0.42 + (hash2(i, seed, 3) - 0.5) * 0.24;
    top.push([x, Math.max(0.35, y)]);
  }
  return plate([[len, -1.2], [0, -1.2], ...top], [], -thick / 2, thick / 2);
}

export const at = (x: number, y: number, z: number, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);

/** Toit en tuiles : pan plan dont les rangs suivent la pente. Sommets : bas gauche, bas droit, haut droit, haut gauche. */
export function pan(b: Builder, mat: MatKey, m: THREE.Matrix4 | undefined, p: number[][]) {
  const [A, B, C, D] = p.map((v) => new THREE.Vector3(...(v as [number, number, number]))), g = new THREE.BufferGeometry();
  const along = B.clone().sub(A).normalize(), n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(), up = n.clone().cross(along);
  const pos: number[] = [], uv: number[] = [];
  for (const v of [A, B, C, A, C, D]) { pos.push(v.x, v.y, v.z); const d = v.clone().sub(A); uv.push(d.dot(along) / 2.6, d.dot(up) / 2.6); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  b.add(mat, g, m, true, true);
}

/** Toit à deux pentes ; faîtage selon x ou z, pignons compris. */
export function gable(b: Builder, m: THREE.Matrix4 | undefined, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, axe: 'x' | 'z', mat: MatKey = 'tuile', mur: MatKey = 'chaux') {
  const o = 0.3, d = 0.12;
  if (axe === 'z') {
    const c = (x0 + x1) / 2;
    pan(b, mat, m, [[x0 - o, y - d, z0 - o], [x0 - o, y - d, z1 + o], [c, y + rise, z1 + o], [c, y + rise, z0 - o]]);
    pan(b, mat, m, [[x1 + o, y - d, z1 + o], [x1 + o, y - d, z0 - o], [c, y + rise, z0 - o], [c, y + rise, z1 + o]]);
    b.add(mur, plate([[x0, y - 0.1], [c, y + rise - 0.12], [x1, y - 0.1]], [], z0, z1), m, false);
  } else {
    const c = (z0 + z1) / 2;
    pan(b, mat, m, [[x0 - o, y - d, z1 + o], [x1 + o, y - d, z1 + o], [x1 + o, y + rise, c], [x0 - o, y + rise, c]]);
    pan(b, mat, m, [[x1 + o, y - d, z0 - o], [x0 - o, y - d, z0 - o], [x0 - o, y + rise, c], [x1 + o, y + rise, c]]);
    b.add(mur, plate([[-z1, y - 0.1], [-c, y + rise - 0.12], [-z0, y - 0.1]], [], x0, x1).rotateY(Math.PI / 2), m, false);
  }
}

/** Toit à quatre pentes. */
export function hip(b: Builder, m: THREE.Matrix4 | undefined, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, mat: MatKey = 'tuile', o = 0.4) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, k = Math.max(0, (w - d) / 2), l = Math.max(0, (d - w) / 2), yb = y - 0.1, t = y + rise;
  const A = [x0 - o, yb, z1 + o], B = [x1 + o, yb, z1 + o], C = [x1 + o, yb, z0 - o], D = [x0 - o, yb, z0 - o];
  const r = (sx: number, sz: number) => [cx + sx * k, t, cz + sz * l];
  pan(b, mat, m, [A, B, r(1, 1), r(-1, 1)]); pan(b, mat, m, [C, D, r(-1, -1), r(1, -1)]);
  pan(b, mat, m, [B, C, r(1, -1), r(1, 1)]); pan(b, mat, m, [D, A, r(-1, 1), r(-1, -1)]);
  b.add(mat, new THREE.BoxGeometry(w + o * 2, 0.14, d + o * 2).translate(cx, yb - 0.08, cz), m, false);
}

/** Rang de merlons à redents, posé sur un mur parallèle à x. */
export function merlons(b: Builder, m: THREE.Matrix4 | undefined, mat: MatKey, x0: number, x1: number, y: number, z: number, w = 0.9, h = 0.95, t = 0.4) {
  const n = Math.max(1, Math.round((x1 - x0) / (w * 1.45))), s = (x1 - x0) / n, u = w / 6;
  const p: P2[] = [[-w / 2, 0], [-w / 2, h * 0.34], [-u * 2, h * 0.34], [-u * 2, h * 0.68], [-u, h * 0.68], [-u, h], [u, h], [u, h * 0.68], [u * 2, h * 0.68], [u * 2, h * 0.34], [w / 2, h * 0.34], [w / 2, 0]];
  for (let i = 0; i < n; i++) b.add(mat, plate(shift(p, x0 + (i + 0.5) * s, y), [], z - t / 2, z + t / 2), m, false);
}

/** Mur percé d'arcs réguliers, avec colonnes de marbre en option. */
export function arcade(b: Builder, m: THREE.Matrix4 | undefined, mat: MatKey, x0: number, x1: number, n: number, o: { y0: number; spring: number; top: number; z: number; t: number; pile: number; lobes?: number; colonnes?: number; solid?: boolean; swell?: number }) {
  const s = (x1 - x0) / n, w = s - o.pile, holes: P2[][] = [];
  for (let i = 0; i < n; i++) holes.push(shift(o.lobes ? pointed(w, o.y0 - 0.01, o.spring, o.lobes, 0.6) : horseshoe(w, o.y0 - 0.01, o.spring, o.swell ?? 1.1), x0 + (i + 0.5) * s));
  // Contour unique passant par les arcs : le mur repose sur ses piles.
  const out: P2[] = [[x0, o.y0], ...holes.flat().map(([x, y]): P2 => [x, Math.max(y, o.y0)]), [x1, o.y0], [x1, o.top], [x0, o.top]];
  const clean = out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-4);
  if (o.colonnes) {
    // Les piles deviennent des colonnes : on garde le mur au-dessus des naissances.
    const up = clean.map(([x, y]): P2 => [x, Math.max(y, o.spring)]).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
    b.add(mat, plate(up, [], o.z - o.t / 2, o.z + o.t / 2), m, o.solid ?? true);
    for (let i = 0; i <= n; i++) {
      column(b, m ?? new THREE.Matrix4(), x0 + i * s, o.y0, o.spring, o.z, o.colonnes);
      b.add('marbre', new THREE.BoxGeometry(0.34, o.spring - o.y0, 0.34).translate(x0 + i * s, (o.spring + o.y0) / 2, o.z), m, true);
    }
  } else b.add(mat, plate(clean, [], o.z - o.t / 2, o.z + o.t / 2), m, o.solid ?? true);
  return holes;
}

export interface MinaretOptions { w: number; h: number; bas: number; mat: MatKey; panneau: [number, number]; frise: [number, number]; arcs: number; lanterne: number; zellige?: boolean; ceramique?: boolean }
/** Minaret zianide ou mérinide : fût carré, panneaux losangés, frise d'arcs, merlons et lanternon. */
export function minaretCarre(b: Builder, m: THREE.Matrix4, o: MinaretOptions) {
  const W = o.w / 2, R = 0.22, [p0, p1] = o.panneau, [f0, f1] = o.frise, bande = o.zellige ? 1.5 : 0;
  b.add(o.mat, new THREE.BoxGeometry(o.w - R * 2, o.h, o.w - R * 2).translate(0, o.h / 2, 0), m, false);
  for (let k = 0; k < 4; k++) {
    const f = m.clone().multiply(new THREE.Matrix4().makeRotationY((k * Math.PI) / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, W));
    const e = o.w * 0.13, x = W - e, net = rect(-x, p0, x, p1), fr = rect(-x, f0, x, f1);
    const slits = [rect(-0.22, o.bas * 0.35, 0.22, o.bas * 0.35 + 0.9), rect(-0.22, o.bas * 0.7, 0.22, o.bas * 0.7 + 0.9)];
    b.add(o.mat, plate(rect(-W, 0, W, o.h), [net, fr, ...slits], -R, 0), f);
    for (const s of slits) b.add('fer', plate(s, [], -R - 0.01, -R + 0.02), f, false);
    const cw = (x * 2) / Math.round((x * 2) / 1.05), ry = p0 + 1.6;
    sebka(b, f, { x0: -x + 0.03, x1: x - 0.03, y0: ry, y1: p1 - 0.05 }, () => true, 0, cw, cw * 1.35, o.ceramique ?? false, o.mat);
    // Petits arcs qui portent le réseau.
    const na = Math.max(2, Math.round((x * 2) / 1.6)), sa = (x * 2) / na;
    b.add(o.mat, plate(rect(-x, p0, x, ry + 0.12), Array.from({ length: na }, (_, i) => shift(pointed(sa * 0.74, p0 + 0.02, p0 + 0.75, 5), -x + (i + 0.5) * sa)), -R, -0.05), f, false);
    for (const q of [net, fr]) { const [[a, c], , [d, g]] = q; b.add('enduit', plate(rect(a - 0.14, c - 0.14, d + 0.14, g + 0.14), [rect(a, c, d, g)], 0, 0.09), f, false); }
    const s = (x * 2) / o.arcs;
    if (o.zellige) b.add('zellige', plate(fr, [], -R, -R + 0.04), f, false);
    b.add(o.mat, plate(fr, Array.from({ length: o.arcs }, (_, i) => shift(pointed(s * 0.72, f0 + 0.05, f0 + (f1 - f0) * 0.52, 7, 0.62), -x + (i + 0.5) * s)), -R + 0.05, -0.04), f, false);
    for (let i = 0; i <= o.arcs; i++) column(b, f, -x + i * s, f0 + 0.02, f0 + (f1 - f0) * 0.52, 0, 0.055);
    if (bande) b.add('zellige', new THREE.BoxGeometry(o.w - 0.3, bande - 0.35, 0.08).translate(0, o.h - bande / 2 - 0.05, 0.03), f, false);
    b.add('enduit', new THREE.BoxGeometry(o.w + 0.16, 0.2, 0.16).translate(0, o.h, 0), f, false);
    merlons(b, f, o.mat, -W, W, o.h + 0.1, -0.25, 0.8, 1.05, 0.42);
  }
  // Lanternon.
  const l = o.lanterne, lw = o.w * 0.4, y = o.h;
  b.add(o.mat, new THREE.BoxGeometry(lw, l, lw).translate(0, y + l / 2, 0), m, false);
  for (let k = 0; k < 4; k++) {
    const f = m.clone().multiply(new THREE.Matrix4().makeRotationY((k * Math.PI) / 2)).multiply(new THREE.Matrix4().makeTranslation(0, y, lw / 2));
    b.add('zellige', plate(rect(-lw * 0.36, l * 0.42, lw * 0.36, l * 0.9), [shift(pointed(lw * 0.36, l * 0.42 - 0.01, l * 0.6, 5), 0)], 0, 0.06), f, false);
    b.add('fer', plate(shift(pointed(lw * 0.36, l * 0.42, l * 0.6, 5), 0), [], 0, 0.02), f, false);
    b.add('enduit', new THREE.BoxGeometry(lw + 0.14, 0.14, 0.12).translate(0, l, 0), f, false);
    merlons(b, f, o.mat, -lw / 2, lw / 2, l + 0.06, -0.15, 0.42, 0.5, 0.25);
  }
  b.add(o.mat, new THREE.SphereGeometry(lw * 0.36, 20, 12, 0, 6.3, 0, 1.6).translate(0, y + l, 0), m, false);
  b.add('laiton', new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8).translate(0, y + l + lw * 0.36 + 0.95, 0), m, false);
  [[0.3, 0.34], [0.85, 0.24], [1.28, 0.16]].forEach(([h, r]) => b.add('laiton', new THREE.SphereGeometry(r, 16, 12).translate(0, y + l + lw * 0.36 + h, 0), m, false));
}

/** Porte de bois dans un arc, avec son encadrement. */
export function porteArc(b: Builder, m: THREE.Matrix4 | undefined, x: number, y0: number, w: number, spring: number, z: number, o: { lobes?: number; cadre?: MatKey; h?: number } = {}) {
  const a = o.lobes ? pointed(w, y0, y0 + spring, o.lobes, 0.6) : horseshoe(w, y0, y0 + spring, 1.12), big = horseshoe(w * 1.22, y0, y0 + spring, 1.12);
  const h = o.h ?? spring + w * 0.85;
  b.add(o.cadre ?? 'stuc', plate(shift(rect(-w * 0.75, y0, w * 0.75, y0 + h), x), [shift(big, x)], z, z + 0.1), m, false);
  b.add('creme', archBand(shift(big, x), shift(horseshoe(w, y0, y0 + spring, 1.12), x), z, z + 0.16), m, false);
  b.add('bois', plate(shift(a, x), [], z, z + 0.06), m, false);
}

/** Balustrade blanche entre deux points. */
export function balustrade(b: Builder, m: THREE.Matrix4 | undefined, ax: number, az: number, bx: number, bz: number, y = 0, mat: MatKey = 'chaux') {
  const L = Math.hypot(bx - ax, bz - az), f = at(ax, y, az, -Math.atan2(bz - az, bx - ax)), q = m ? m.clone().multiply(f) : f, n = Math.round(L / 0.32);
  b.add(mat, new THREE.BoxGeometry(L, 0.16, 0.3).translate(L / 2, 1, 0), q, false); b.add(mat, new THREE.BoxGeometry(L, 0.2, 0.32).translate(L / 2, 0.1, 0), q, false);
  const col = new THREE.LatheGeometry([[0.08, 0.2], [0.05, 0.28], [0.105, 0.48], [0.045, 0.78], [0.08, 0.92]].map(([r, h]) => new THREE.Vector2(r, h)), 6);
  for (let i = 0; i < n; i++) b.add(mat, col.clone().translate((i + 0.5) * (L / n), 0, 0), q, false);
  for (let i = 0; i <= Math.round(L / 6); i++) b.add(mat, new THREE.BoxGeometry(0.42, 1.22, 0.42).translate(Math.min(L, (i * L) / Math.max(1, Math.round(L / 6))), 0.61, 0), q, false);
  // Collisionneur simple, plus haut que le garde-corps.
  b.solide(new THREE.BoxGeometry(L, 1.9, 0.3).translate(L / 2, 0.95, 0), q);
}

/** Vasque de fontaine sur pied. */
export function fontaine(b: Builder, m: THREE.Matrix4 | undefined, x: number, z: number, r: number, y = 0) {
  const p = (l: number[][]) => new THREE.LatheGeometry(l.map(([a, h]) => new THREE.Vector2(a * r, h)), 24).translate(x, y, z);
  b.add('marbre', p([[0.95, 0], [1, 0.42], [0.9, 0.46], [0.84, 0.3], [0, 0.28]]), m);
  b.add('eau', new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.04, 24).translate(x, y + 0.37, z), m, false);
  b.add('marbre', p([[0.14, 0.28], [0.1, 0.8], [0.12, 0.95], [0.5, 1.12], [0.52, 1.2], [0.44, 1.18], [0, 1.1]]), m, false);
}

/** Lampadaire blanc à globes, pour les places. */
export function lampadaire(b: Builder, m: THREE.Matrix4 | undefined, x: number, z: number, y = 0, h = 4.6) {
  b.add('fer', new THREE.CylinderGeometry(0.06, 0.11, h, 8).translate(x, y + h / 2, z), m, true);
  for (const s of [-1, 1]) { b.add('fer', new THREE.BoxGeometry(0.5, 0.05, 0.05).translate(x + s * 0.25, y + h - 0.2, z), m, false); b.add('lampe', new THREE.SphereGeometry(0.2, 14, 10).translate(x + s * 0.5, y + h, z), m, false); }
}

/** Banc de pierre. */
export const banc = (b: Builder, m: THREE.Matrix4 | undefined, x: number, z: number, yaw = 0, y = 0) =>
  b.add('marbre', new THREE.BoxGeometry(1.9, 0.12, 0.5).translate(0, 0.46, 0), (m ?? new THREE.Matrix4()).clone().multiply(at(x, y, z, yaw)), true)
    .add('chaux', new THREE.BoxGeometry(1.5, 0.42, 0.34).translate(0, 0.21, 0), (m ?? new THREE.Matrix4()).clone().multiply(at(x, y, z, yaw)), true);

/** Rocher : icosaèdre déformé par un bruit, facettes marquées. */
/**
 * Paroi rocheuse stratifiée, de x = 0 à L, tournée vers -z, dont le sommet recule sur `fond` mètres.
 * Des facettes franches et des bancs en surplomb évitent l'aspect « boule ».
 */
export function paroi(L: number, haut: (x: number) => number, fond: number | ((x: number) => number), seed: number, relief = 1, pas = 1.1) {
  const recul = typeof fond === 'number' ? () => fond : fond;
  const nx = Math.ceil(L / pas), H = Math.max(...Array.from({ length: nx + 1 }, (_, i) => haut((i / nx) * L))), ny = Math.ceil(H / pas), nt = Math.ceil(recul(L) / (pas * 2)), pos: number[] = [], idx: number[] = [];
  const f = (x: number, y: number) => {
    const banc = Math.floor(y / 2.3 + noise2(x / 9, seed, 4) * 0.7);
    return (noise2(x / 6.5, y / 12, seed) * 2 + noise2(x / 2.1, y / 3.2, seed + 1) * 0.75 + (hash2(banc, seed, 2) - 0.5) * 1.1 - Math.max(0, noise2(x / 3.4, y / 30, seed + 2) - 0.25) * 3) * relief;
  };
  for (let j = 0; j <= ny + nt; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx) * L, h = haut(x), y = Math.min(1, j / ny) * h, r = Math.max(0, j - ny) / nt;
    pos.push(x + noise2(x, y, seed + 3) * 0.3, y + (r ? noise2(x / 4, r * 5, seed) * 0.5 * relief : 0), f(x, y) + (y / Math.max(1, H)) * relief + r * recul(x));
    if (i < nx && j < ny + nt) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const plat = g.toNonIndexed(); plat.computeVertexNormals();
  return plat;
}

export function rocher(rx: number, ry: number, rz: number, seed: number, detail = 3) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + noise2(x * 1.7 + seed * 3.1, z * 1.7 + y * 1.3, seed) * 0.26 + noise2(x * 4.1 + y * 3, z * 4.1 - y * 2, seed + 5) * 0.12;
    const strate = 1 + Math.sin(y * ry * 1.6 + seed) * 0.035;
    p.setXYZ(i, x * k * rx * strate, y * k * ry, z * k * rz * strate);
  }
  g.computeVertexNormals();
  return g;
}
