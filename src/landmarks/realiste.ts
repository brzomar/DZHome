import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/math';
import type { Level } from '../core/quality';
import { brise } from '../world/vegetation';
import { TILE, type MatKey, type Materials, type P2 } from './kit';
import TEINTES from './teintes.json';

/** Lieux qui possèdent le mode réaliste. */
export const REALISTES = ['place-1er-novembre'];
type Photo = keyof typeof TEINTES;
/** Taille réelle, en mètres, de ce que montre chaque photo. */
const METRES: Record<Photo, number> = { marble_01: 3.4, plastered_wall: 2.6, floor_pavement: 2.6, granite_tile_03: 2.4, asphalt_02: 4, roof_slates_02: 2.2, leafy_grass: 1.8, palm_tree_bark: 1.6, rough_linen: 1 };
interface Recette { photo?: Photo; teinte: string; relief?: number; rugueux?: number; metal?: number; /** Salissures en bas des murs et coulures, de 0 à 1. */ sale?: number; /** Reflète la place autour de lui. */ miroir?: number }
/** Teinte moyenne voulue pour chaque matière, relevée sur les photos de la place. */
const RECETTES: Partial<Record<MatKey, Recette>> = {
  pierreBlonde: { photo: 'marble_01', teinte: '#d6b685', relief: 1.1, rugueux: 1.5, sale: 0.8 }, pierreBlanche: { photo: 'plastered_wall', teinte: '#dfcfae', relief: 0.9, sale: 0.9 },
  chaux: { photo: 'plastered_wall', teinte: '#e9e2d2', relief: 0.7, sale: 0.7 }, murSafranPale: { photo: 'plastered_wall', teinte: '#dfc58c', relief: 1, sale: 1 }, enduitGris: { photo: 'plastered_wall', teinte: '#c9c1b2', relief: 1, sale: 1 },
  beton: { photo: 'plastered_wall', teinte: '#a9a59b', relief: 1, sale: 0.6 }, betonSombre: { photo: 'plastered_wall', teinte: '#6f6b63', relief: 1, sale: 0.3 }, sable: { photo: 'plastered_wall', teinte: '#ceb07c', sale: 0.5 }, dome: { photo: 'plastered_wall', teinte: '#c08a45', relief: 0.7, sale: 0.5 },
  paveGris: { photo: 'floor_pavement', teinte: '#a08f7c', relief: 1, sale: 0.9 }, dallePale: { photo: 'granite_tile_03', teinte: '#a89c8b', relief: 0.9, sale: 0.9 }, granit: { photo: 'granite_tile_03', teinte: '#989089', relief: 0.8, sale: 0.7 },
  marbre: { photo: 'marble_01', teinte: '#d3c9b6', relief: 0.8, sale: 0.7 }, marbreRouge: { photo: 'marble_01', teinte: '#a9684c', relief: 0.4, rugueux: 0.7 }, bitume: { photo: 'asphalt_02', teinte: '#605d59', relief: 1, sale: 0.6 }, ardoise: { photo: 'roof_slates_02', teinte: '#56606a', relief: 1.2, sale: 0.4 }, gazon: { photo: 'leafy_grass', teinte: '#465f25', relief: 1.2 },
  lion: { teinte: '#33463a', rugueux: 0.42, metal: 0.85, sale: 0.5, miroir: 1 }, bronzeNoir: { teinte: '#343b37', rugueux: 0.42, metal: 0.8, sale: 0.4, miroir: 1 }, or: { teinte: '#c9933f', rugueux: 0.34, metal: 0.9, miroir: 1 }, fer: { teinte: '#5a5c5c', rugueux: 0.42, metal: 0.8, sale: 0.3 }, mat: { teinte: '#87929a', rugueux: 0.45, metal: 0.55, sale: 0.4 },
  carreau: { teinte: '#1f2c33', rugueux: 0.07, metal: 0.1, miroir: 1.3 }, faienceVerte: { teinte: '#ffffff', rugueux: 0.18, miroir: 0.7 }, eau: { teinte: '#0f2b2a', rugueux: 0.03, miroir: 1.5 }, rougeUse: { teinte: '#9a3129', rugueux: 0.75, sale: 0.9 }, blanc: { teinte: '#ddd8ca', rugueux: 0.8, sale: 0.8 }, boisRouge: { teinte: '#6b3022', rugueux: 0.6, sale: 0.6 },
};

/** Petite image de nuages répétable : bien moins coûteuse qu'un bruit calculé pour chaque point. */
let nuages: THREE.DataTexture | undefined;
function bruit() {
  if (nuages) return nuages;
  const N = 128, d = new Uint8Array(N * N * 4), r = rng(909), v = new Float32Array(N * N * 4);
  for (const [n, k] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]]) { const g = Float32Array.from({ length: n * n * 4 }, () => r()); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * n, w = (y / N) * n, i = Math.floor(u), j = Math.floor(w), s = (e: number) => e * e * (3 - 2 * e), a = s(u - i), b = s(w - j); for (let c = 0; c < 4; c++) { const p = (X: number, Y: number) => g[((Y % n) * n + (X % n)) * 4 + c]; v[(y * N + x) * 4 + c] += k * ((p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b); } } }
  v.forEach((e, i) => { d[i] = Math.min(255, Math.max(0, (e - 0.5) * 1.5 + 0.5) * 255); });
  nuages = new THREE.DataTexture(d, N, N); nuages.wrapS = nuages.wrapT = THREE.RepeatWrapping; nuages.magFilter = THREE.LinearFilter; nuages.minFilter = THREE.LinearMipmapLinearFilter; nuages.generateMipmaps = true; nuages.needsUpdate = true; return nuages;
}
/** Usure : teinte jamais tout à fait égale, pied des murs sali, coulures verticales. */
function user(m: THREE.Material, sale: number, sol: number) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uSale = { value: sale }; s.uniforms.uSol = { value: sol }; s.uniforms.uBruit = { value: bruit() };
    s.vertexShader = 'varying vec3 vMonde;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vMonde; uniform float uSale, uSol; uniform sampler2D uBruit;\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 nR = normalize(cross(dFdx(vMonde), dFdy(vMonde))); float mur = smoothstep(.35, .8, 1. - abs(nR.y)), hR0 = vMonde.y - uSol;
      float tR = vMonde.x + vMonde.z; vec2 pR = mix(vMonde.xz, vec2(tR, vMonde.y), step(.5, mur)); float gR = texture2D(uBruit, pR * .11).r * .6 + texture2D(uBruit, pR * .73).g * .4;
      float pied = smoothstep(1.5, .0, hR0 + gR * 1.4 - .3) * mur, coule = smoothstep(.55, .85, texture2D(uBruit, vec2(tR * .42, vMonde.y * .028)).b) * mur;
      float tache = smoothstep(.52, .72, gR) * (1. - mur);
      diffuseColor.rgb *= mix(1., .8 + gR * .4, .35 + uSale * .4) * (1. - uSale * vec3(.4, .43, .47) * pied) * (1. - uSale * vec3(.17, .19, .22) * coule) * (1. - uSale * .2 * tache);`);
  };
  m.customProgramCacheKey = () => 'usure';
}
const lineaire = (c: string) => new THREE.Color(c);
/** Copie d'une matière simple vers une matière vernie ou textile. */
function physique(m: THREE.MeshStandardMaterial, o: THREE.MeshPhysicalMaterialParameters) {
  const p = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(p, m); p.defines = { STANDARD: '', PHYSICAL: '' }; p.setValues(o); return p;
}

export interface Decor { /** Pelouses, en coordonnées locales, et leur hauteur. */ pelouses: P2[][]; hauteur: number; /** Arêtes de marches à arrondir : repère, puis largeur, hauteur et avancée. */ marches: { m: THREE.Matrix4; l: number; y: number; z: number }[]; /** Point d'où l'on capte les reflets, en local. */ reflets: [number, number, number] }

/** Mode réaliste d'un lieu : seconde série de matières, échangée d'un coup avec l'originale, qui n'est jamais modifiée. */
export class Realiste {
  private echange = new Map<THREE.Material, THREE.Material>();
  private miroirs: THREE.MeshStandardMaterial[] = [];
  /** Herbe et nez de marche, propres à ce mode. */
  private details = new THREE.Group(); private herbeLoin = 22; private reflet?: THREE.WebGLRenderTarget; private heure = -99; private trame!: THREE.Texture;
  private pret?: Promise<void>;
  ecorce!: THREE.MeshStandardMaterial;
  actif = false;
  constructor(private groupe: THREE.Group, private decor: Decor, private mats: Materials, private sol: number, private level: Level) {}

  /** Télécharge les photos et prépare les matières, une seule fois ; un échec permet de réessayer. */
  preparer(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) { return this.pret ??= this.construire(renderer, scene, cam).catch((e) => { this.pret = undefined; this.echange.clear(); this.miroirs = []; throw e; }); }

  private async construire(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) {
    const l = this.level, tailles = { diff: l === 'haute' ? 2048 : l === 'moyenne' ? 1024 : 512, nor: l === 'basse' ? 512 : 1024, arm: l === 'haute' ? 1024 : 512 }, chargeur = new THREE.TextureLoader(), photos = new Map<string, Promise<THREE.Texture>>();
    const photo = (id: Photo, carte: keyof typeof tailles) => {
      const u = `${import.meta.env.BASE_URL}matieres/${id}-${carte}-${tailles[carte]}.webp`;
      if (!photos.has(u)) photos.set(u, chargeur.loadAsync(u).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = l === 'basse' ? 2 : 4; if (carte === 'diff') t.colorSpace = THREE.SRGBColorSpace; return t; }));
      return photos.get(u)!;
    };
    const regler = async (m: THREE.MeshStandardMaterial, id: Photo, teinte: string, repete: number, relief: number) => {
      const [map, normalMap, arm] = await Promise.all([photo(id, 'diff'), photo(id, 'nor'), l === 'basse' ? null : photo(id, 'arm')]), pose = (t: THREE.Texture) => { const c = t.clone(); c.repeat.setScalar(repete); return c; }, moyenne = TEINTES[id], c = lineaire(teinte);
      m.color.setRGB(c.r / moyenne[0], c.g / moyenne[1], c.b / moyenne[2]); m.map = pose(map); m.normalMap = pose(normalMap); m.normalScale.setScalar(relief); m.bumpMap = null;
      if (arm) { m.roughnessMap = pose(arm); m.roughness = 1; }
    };
    await Promise.all((Object.entries(RECETTES) as [MatKey, Recette][]).map(async ([cle, r]) => {
      const de = this.mats[cle] as THREE.MeshStandardMaterial, m = de.clone(); m.envMapIntensity = 1;
      if (r.photo) await regler(m, r.photo, r.teinte, (TILE[cle] ?? 1) / METRES[r.photo], r.relief ?? 1); else if (cle !== 'faienceVerte') m.color.copy(lineaire(r.teinte));
      if (r.rugueux !== undefined) m.roughness = r.photo && l !== 'basse' ? r.rugueux : Math.min(1, r.rugueux); if (r.metal !== undefined) m.metalness = r.metal;
      if (r.miroir) { m.envMapIntensity = r.miroir; this.miroirs.push(m); }
      if (cle !== 'eau') user(m, r.sale ?? 0.2, this.sol);
      this.echange.set(de, m);
    }));
    // Carrosserie du tramway : peinture vernie qui reflète la place.
    this.groupe.traverse((o) => { const m = (o as THREE.Mesh).material; if (m instanceof THREE.MeshStandardMaterial && m.map && m.roughnessMap && !this.echange.has(m)) { const p = physique(m, { clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1 }); this.miroirs.push(p); this.echange.set(m, p); } });
    this.ecorce = new THREE.MeshStandardMaterial({ roughness: 1 }); await regler(this.ecorce, 'palm_tree_bark', '#7b6b58', 1, 1.6); for (const t of [this.ecorce.map, this.ecorce.normalMap, this.ecorce.roughnessMap]) t?.repeat.set(1.4, 4.4);
    this.arrondir(this.echange.get(this.mats.marbre)!);
    this.details.name = 'realiste'; this.details.visible = false; this.groupe.add(this.details);
    this.trame = await photo('rough_linen', 'nor');
    if (l !== 'basse') this.semer(l === 'haute' ? 14 : 6); if (l === 'moyenne') this.herbeLoin = 13;
    // Les shaders se compilent avant l'échange : l'image ne se fige pas.
    const essai = new THREE.Group(), g = new THREE.BoxGeometry(); for (const m of [...this.echange.values(), this.ecorce]) { const o = new THREE.Mesh(g, m); o.receiveShadow = true; essai.add(o); }
    await renderer.compileAsync(essai, cam, scene); g.dispose();
  }

  /** Nez de marche arrondis, posés sur les arêtes vives. */
  private arrondir(pierre: THREE.Material) {
    const t = TILE.marbre ?? 1, g = mergeGeometries(this.decor.marches.map(({ m, l, y, z }) => {
      const c = new THREE.CylinderGeometry(0.045, 0.045, l, 8, 1).rotateZ(Math.PI / 2), p = c.getAttribute('position'), uv = c.getAttribute('uv');
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + y * 7) / t, (p.getY(i) + p.getZ(i)) / t);
      return c.translate(0, y - 0.035, z + 0.02).applyMatrix4(m);
    }));
    const o = new THREE.Mesh(g, pierre); o.receiveShadow = true; this.details.add(o);
  }

  /** Brins d'herbe sur les pelouses, `d` touffes par mètre carré. */
  private semer(d: number) {
    const r = rng(303), pos: number[] = [], nor: number[] = [], col: number[] = [], places = new Map<string, number[]>();
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, e = r() * 0.17, x = Math.cos(a) * e, z = Math.sin(a) * e, h = 0.07 + r() * 0.13, w = 0.005 + r() * 0.005, t = r() * 6.28, dx = Math.cos(t) * w, dz = Math.sin(t) * w; pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + (r() - 0.5) * 0.12, h, z + (r() - 0.5) * 0.12); for (let k = 0; k < 3; k++) { nor.push(0, 1, 0); const c = k === 2 ? 1.5 : 0.6; col.push(c * (0.9 + r() * 0.25), c, c * 0.8); } }
    for (const p of this.decor.pelouses) {
      const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = (x1 - x0) * (z1 - z0) * d;
      const dedans = (x: number, z: number) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) k = !k; return k; };
      for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (!dedans(x, z)) continue; const k = `${Math.floor(x / 5)} ${Math.floor(z / 5)}`; (places.get(k) ?? places.set(k, []).get(k)!).push(x, z); }
    }
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    const m = new THREE.MeshStandardMaterial({ color: '#557428', vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }); brise(m, 'position.y * .1');
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (const p of places.values()) {
      const h = new THREE.InstancedMesh(g, m, p.length / 2);
      for (let i = 0; i < p.length; i += 2) h.setMatrixAt(i / 2, M.compose(new THREE.Vector3(p[i], this.decor.hauteur, p[i + 1]), q.setFromAxisAngle(Y, r() * 6.28), new THREE.Vector3(1, 0.7 + r() * 0.8, 1)));
      h.computeBoundingSphere(); h.receiveShadow = true; h.visible = false; this.details.add(h);
    }
  }

  /** Ne garde que l'herbe proche de la caméra. */
  suivre(oeil: THREE.Vector3) { const p = this.groupe.worldToLocal(oeil.clone()); for (const h of this.details.children) if (h instanceof THREE.InstancedMesh) h.visible = h.boundingSphere!.center.distanceTo(p) < this.herbeLoin + 3.5; }

  appliquer(on: boolean) {
    if (on === this.actif) return;
    this.actif = on; const inverse = new Map([...this.echange].map(([a, b]) => [b, a])), table = on ? this.echange : inverse;
    this.groupe.traverse((o) => { const m = o as THREE.Mesh, v = m.isMesh && table.get(m.material as THREE.Material); if (v) m.material = v; });
    this.details.visible = on;
    if (on) this.heure = -99;
  }

  /** Capte la place tout autour du bassin, pour les vitres, le bronze, l'eau et la rame. */
  refleter(pmrem: THREE.PMREMGenerator, scene: THREE.Scene, heure: number) {
    if (Math.abs(heure - this.heure) < (this.level === 'haute' ? 1 : 2.5)) return;
    this.heure = heure; const p = new THREE.Vector3(...this.decor.reflets).applyMatrix4(this.groupe.matrixWorld);
    for (const m of this.miroirs) m.envMap = null;
    const r = pmrem.fromScene(scene, 0, 0.3, 900, { size: this.level === 'haute' ? 256 : 128, position: p });
    for (const m of this.miroirs) { m.envMap = r.texture; m.needsUpdate = true; } this.reflet?.dispose(); this.reflet = r;
  }

  private tissus = new WeakMap<THREE.Material, THREE.Material>();
  /** Trame et velouté sur les vêtements ; la peau et les cheveux ne changent pas. */
  tisser(personnage: THREE.Object3D, on: boolean) {
    personnage.traverse((o) => {
      const mesh = o as THREE.Mesh, m = mesh.material as THREE.MeshStandardMaterial; if (!mesh.isMesh) return;
      if (!on) { if (m.userData.origine) mesh.material = m.userData.origine; return; }
      if (m.userData.origine || !(m instanceof THREE.MeshStandardMaterial) || !m.map || !m.bumpMap || m.alphaTest) return;
      let t = this.tissus.get(m);
      if (!t) {
        const p = physique(m, { sheen: 0.6, sheenRoughness: 0.55, roughness: Math.max(0.75, m.roughness) }); p.sheenColor.set('#fff4e2'); p.userData = { origine: m }; const trame = { value: this.trame };
        p.onBeforeCompile = (s) => { s.uniforms.uTrame = trame; s.fragmentShader = 'uniform sampler2D uTrame;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n vec3 trR = texture2D(uTrame, vMapUv * 7.0).xyz * 2.0 - 1.0; normal = normalize(normal + vec3(trR.xy * .55, 0.0));'); };
        p.customProgramCacheKey = () => 'tissu'; this.tissus.set(m, t = p);
      }
      mesh.material = t;
    });
  }
}
