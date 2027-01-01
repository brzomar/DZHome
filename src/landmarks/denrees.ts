import * as THREE from 'three';
import { rng } from '../core/math';
import type { Level } from '../core/quality';
import { ombrer } from './ambiance';

/** Pack de marchandises : vrais fruits, pains, poteries et cageots photographiés sous tous les angles, sur une seule image de 8 × 8 cases. */
export interface Pack { mat: THREE.Material; image: THREE.Texture; level: Level; /** Forme allégée : 0 de près, 2 de loin. */ forme(nom: string, niveau: 0 | 1 | 2): THREE.BufferGeometry }
export type V3 = [number, number, number];

/** Tas bombé à base carrée, de côté et de hauteur 1. */
export function monceau(n: number) { const g = new THREE.PlaneGeometry(1, 1, n, n).rotateX(-Math.PI / 2), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, profil(p.getX(i) * 2, p.getZ(i) * 2)); g.computeVertexNormals(); return g; }
export const profil = (u: number, v: number) => (1 - Math.abs(u) ** 2.6) * (1 - Math.abs(v) ** 2.6);
/** Nappe qui pend, de largeur et de hauteur 1 : les plis s'ouvrent vers le bas. */
export function jupe(n: number) { const g = new THREE.PlaneGeometry(1, 1, n, 3).translate(0, 0.5, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), b = 1 - p.getY(i); p.setZ(i, (Math.sin(x * 61) * 0.55 + Math.sin(x * 37 + 2) * 0.45 + 0.6) * (0.25 + b * 0.75)); if (b > 0.9) p.setY(i, Math.sin(x * 11) * 0.012); } g.computeVertexNormals(); return g; }

let charge: Promise<Pack> | undefined;
export function chargerDenrees(level: Level): Promise<Pack> {
  const base = `${import.meta.env.BASE_URL}matieres/denrees-1-`, pc = level === 'haute';
  return (charge ??= Promise.all([
    new THREE.TextureLoader().loadAsync(`${base}${pc ? 2048 : 1024}.webp`),
    fetch(`${base}${pc ? 'pc' : 'tel'}.bin`).then(async (r) => { if (!r.ok) throw new Error('marchandises'); const b = await r.arrayBuffer(), t = new Uint8Array(b); return t[0] === 0x1f && t[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }),
  ]).then(([image, buf]) => {
    image.colorSpace = THREE.SRGBColorSpace; image.flipY = false; image.anisotropy = pc ? 4 : 2; image.needsUpdate = true;
    const [hl, np, nn, ni] = new Uint32Array(buf, 0, 4), tete = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 16, hl))) as { cases: string[]; formes: Record<string, [number, number, number, number, number][]> };
    let o = 16 + hl; const P = new Int16Array(buf, o, np); o += np * 2; const nv = nn / 3, U = new Uint16Array(buf, o, nv * 2); o += nv * 4; const I = new Uint16Array(buf, o, ni); o += ni * 2; const N = new Int8Array(buf, o, nn); o += nn; const C = new Uint8Array(buf, o, nn);
    const faites = new Map<string, THREE.BufferGeometry>();
    /** Formes simples, posées sur une case de l'image. */
    const simple = (nom: string, niveau: number) => {
      const [f, c = 'uni'] = nom.split('@'), n = [20, 12, 8][niveau], k = tete.cases.indexOf(c), x = k % 8, y = Math.floor(k / 8);
      const g = f === 'boule' ? new THREE.SphereGeometry(0.5, n, Math.ceil(n * 0.6)) : f === 'cone' ? new THREE.LatheGeometry([[0.5, 0], [0.4, 0.2], [0.24, 0.56], [0.1, 0.86], [0.03, 0.98], [0, 1]].map(([a, b]) => new THREE.Vector2(a, b)), n) : f === 'cyl' ? new THREE.CylinderGeometry(0.5, 0.5, 1, n).translate(0, 0.5, 0) : f === 'sac' ? new THREE.LatheGeometry([[0, 0], [0.4, 0], [0.5, 0.12], [0.49, 0.5], [0.42, 0.82], [0.47, 0.95], [0.5, 0.97], [0.47, 1], [0.41, 0.93]].map(([a, b]) => new THREE.Vector2(a, b)), n) : f === 'bol' ? new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.46, 0.5], [0.5, 1], [0.47, 1], [0.42, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), n) : f === 'tas' ? monceau([14, 10, 6][niveau]) : f === 'jupe' ? jupe([72, 48, 24][niveau]) : f === 'plan' ? new THREE.PlaneGeometry(1, 1) : new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
      const u = g.getAttribute('uv'); for (let i = 0; i < u.count; i++) u.setXY(i, (x + 0.02 + u.getX(i) * 0.96) / 8, (y + 0.98 - u.getY(i) * 0.96) / 8); return g;
    };
    const forme = (nom: string, niveau: 0 | 1 | 2) => {
      const cle = `${nom} ${niveau}`; if (faites.has(cle)) return faites.get(cle)!;
      let g: THREE.BufferGeometry; const t = tete.formes[nom]?.[niveau];
      if (!t) g = simple(nom, niveau); else {
        const [v0, n, i0, m, e] = t, p = new Float32Array(n * 3), no = new Float32Array(n * 3), u = new Float32Array(n * 2), c = new Float32Array(n * 3);
        for (let i = 0; i < n * 3; i++) { p[i] = (P[v0 * 3 + i] / 32767) * e; no[i] = N[v0 * 3 + i] / 127; c[i] = (C[v0 * 3 + i] / 255) ** 2; } for (let i = 0; i < n * 2; i++) u[i] = U[v0 * 2 + i] / 65535;
        g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(I.slice(i0, i0 + m), 1));
      }
      faites.set(cle, g); return g;
    };
    const mat = pc ? new THREE.MeshStandardMaterial({ map: image, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5 }) : new THREE.MeshLambertMaterial({ map: image, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide });
    mat.userData.propre = true;
    mat.onBeforeCompile = (s) => {
      s.vertexShader = 'varying vec3 vMonde; varying float vLisse;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLisse = 0.; { vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q; vLisse = 1.;\n#endif\n vMonde = (modelMatrix * q).xyz; }'); s.fragmentShader = 'varying vec3 vMonde; varying float vLisse;\n' + s.fragmentShader;
      // Ampoules nues au-dessus des étals : elles réchauffent tout ce qui regarde vers le haut.
      ombrer(s, 'vec3(0., 1., 0.)', `if (uGrandSoir > .5) { vec3 nD = inverseTransformDirection(normal, viewMatrix); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.12)); float hD = max(nD.y, 0.); reflectedLight.indirectDiffuse *= .42 + .5 * hD; reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .8, .56) * (.03 + .3 * hD * hD); reflectedLight.indirectSpecular *= .6;
        // Reflet des ampoules sur les peaux lisses.
        vec3 vD = normalize(cameraPosition - vMonde), rD = reflect(-vD, nD); reflectedLight.indirectSpecular += vLisse * vec3(1., .85, .62) * (pow(max(dot(rD, normalize(vec3(.25, 1., .15))), 0.), 26.) * .3 + pow(max(dot(rD, normalize(vec3(-.5, .8, -.3))), 0.), 40.) * .22); }`);
    };
    mat.customProgramCacheKey = () => 'denrees';
    return { mat, image, level, forme };
  }).catch((e) => { charge = undefined; throw e; }));
}

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export const pose = (p: V3, s: number | V3 = 1, r: V3 = [0, 0, 0]) => new THREE.Matrix4().compose(V.set(...p).clone(), Q.setFromEuler(E.set(...r)).clone(), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));

/** Fusionne beaucoup de formes en un seul maillage ; \`eclairer\` donne la lumière en chaque point. */
export class Fonte {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = []; private ix: number[] = [];
  constructor(private readonly pack: Pack, private readonly niveau: 0 | 1 | 2, private readonly eclairer?: (p: THREE.Vector3, n: THREE.Vector3) => V3) {}
  get vide() { return !this.ix.length; }
  add(nom: string, m: THREE.Matrix4, teinte: THREE.ColorRepresentation = '#fff', niveau = this.niveau) {
    const g = this.pack.forme(nom, niveau), p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), k = g.getAttribute('color'), i0 = this.pos.length / 3, c = new THREE.Color(teinte), a = new THREE.Vector3(), b = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(m); b.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); const l = this.eclairer?.(a, b) ?? [1, 1, 1];
      this.pos.push(a.x, a.y, a.z); this.nor.push(b.x, b.y, b.z); this.uv.push(u.getX(i), u.getY(i)); this.col.push(c.r * l[0] * (k ? k.getX(i) : 1), c.g * l[1] * (k ? k.getY(i) : 1), c.b * l[2] * (k ? k.getZ(i) : 1));
    }
    for (const i of g.index!.array) this.ix.push(i0 + i);
  }
  finir() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.ix); return g;
  }
}

/** Taille d'une pièce une fois rangée, et ce qu'on peut lui faire : [écart, hauteur d'une couche, couchée au hasard]. */
export const RANGE: Record<string, [number, number, boolean?]> = { pomme: [0.084, 0.06], orange: [0.082, 0.062], citron: [0.075, 0.05, true], lime: [0.064, 0.045, true], avocat: [0.09, 0.06, true], grenade: [0.112, 0.08], kiwi: [0.066, 0.045, true], peche: [0.08, 0.055], oignon: [0.078, 0.055], oignonrouge: [0.078, 0.055], patate: [0.088, 0.05, true], patatedouce: [0.1, 0.06, true], tomate: [0.082, 0.056], poire: [0.078, 0.055, true], litchi: [0.04, 0.028], poivronr: [0.1, 0.075, true], poivronv: [0.1, 0.075, true], poivronj: [0.1, 0.075, true], carotte: [0.05, 0.028], aubergine: [0.088, 0.055], courgette: [0.056, 0.035], piment: [0.032, 0.016], bananes: [0.2, 0.09], salade: [0.2, 0.1], herbe: [0.17, 0.06], gingembre: [0.12, 0.05, true], croissant: [0.14, 0.05], poisson: [0.09, 0.03], baguette: [0.085, 0.05], kesra: [0.27, 0.036], olive: [0.02, 0.012, true], olivenoire: [0.02, 0.012, true], datte: [0.03, 0.016, true] };
const LONGS: Record<string, number> = { carotte: 0.2, aubergine: 0.2, courgette: 0.2, piment: 0.15, poisson: 0.24, baguette: 0.52 };

/** Range une marchandise dans un rectangle \`l\` × \`p\`, en couches serrées et légèrement bombées. */
export function ranger(nom: string, l: number, p: number, couches: number, r: () => number, bombe = 0.05): { m: THREE.Matrix4; v: number }[] {
  const [e, h, libre] = RANGE[nom] ?? [0.1, 0.08], long = LONGS[nom], out: { m: THREE.Matrix4; v: number }[] = [];
  for (let c = 0; c < couches; c++) {
    const L = l - c * e * 0.9, D = p - c * (long ?? e) * 0.9, dz = long ? long * 0.96 : e * 0.88, nz = Math.max(1, Math.floor(D / dz)), nx = Math.max(1, Math.floor(L / e));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx - (long ? 0 : j % 2); i++) {
      const x = (i + 0.5 + (long ? 0 : (j % 2) * 0.5)) * (L / nx) - L / 2 + (r() - 0.5) * e * 0.12, z = (j + 0.5) * (D / nz) - D / 2 + (r() - 0.5) * e * 0.12, b = bombe * (1 - (x / l) ** 2 * 4) * (1 - (z / p) ** 2 * 4);
      const rot: V3 = libre ? [r() * 6.3, r() * 6.3, r() * 6.3] : long ? [(r() - 0.5) * 0.3, Math.PI / 2 + (r() - 0.5) * 0.22, 0] : nom === 'bananes' ? [0.1, (r() - 0.5) * 0.7, 0] : [(r() - 0.5) * 0.7, r() * 6.3, (r() - 0.5) * 0.7];
      out.push({ m: pose([x, c * h + b + (libre ? e * 0.3 : 0), z], 0.92 + r() * 0.16, rot), v: (0.72 + 0.28 * Math.min(1, (c + 1) / couches)) * (0.86 + r() * 0.24) });
    }
  }
  return out;
}

/** Petits grains posés sur un tas de leur couleur : de loin, une partie suffit. Ils sont mêlés, pour s'éclaircir partout à la fois. */
const GRAINS = /^(olive|olivenoire|datte|litchi)$/, LOIN = 0.24;

/** Marchandises d'un lieu, regroupées par tronçon de rue : les plus proches sont détaillées, les lointaines simplifiées. */
export class Etalage {
  readonly groupe = new THREE.Group();
  private readonly lots = new Map<number, Map<string, { m: THREE.Matrix4; c: THREE.Color }[]>>(); private readonly fontes = new Map<number, Fonte>(); private readonly fin: Fonte[] = [];
  private readonly blanc = new THREE.Color();
  constructor(private readonly pack: Pack, private readonly pas = 5.8) { this.groupe.name = 'etalage'; }
  private rang(m: THREE.Matrix4) { return Math.floor(m.elements[12] / this.pas); }
  /** Pièce répétée : fruit, pain, poisson… */
  piece(nom: string, m: THREE.Matrix4, teinte: THREE.ColorRepresentation = '#fff', force = 1) { const k = this.rang(m); if (!this.lots.has(k)) this.lots.set(k, new Map()); const t = this.lots.get(k)!; if (!t.has(nom)) t.set(nom, []); t.get(nom)!.push({ m, c: this.blanc.set(teinte).clone().multiplyScalar(force) }); }
  /** Objet unique : planche, cageot, vase… fondu dans le décor du tronçon. */
  objet(nom: string, m: THREE.Matrix4, teinte?: THREE.ColorRepresentation, niveau?: 0 | 1 | 2) { const k = this.rang(m); if (!this.fontes.has(k)) { const f = new Fonte(this.pack, this.pack.level === 'haute' ? 1 : 2); this.fontes.set(k, f); this.fin.push(f); } this.fontes.get(k)!.add(nom, m, teinte, niveau === 0 && this.pack.level !== 'haute' ? 1 : niveau); }
  finir(): { objet: THREE.Object3D; x: number; fond: boolean; suivre?: (d: number) => void }[] {
    const fonds: { objet: THREE.Object3D; x: number; fond: boolean }[] = [];
    const out = new Map<number, { g: THREE.Group; l: [THREE.InstancedMesh, string][] }>(), tr = (k: number) => { if (!out.has(k)) { const g = new THREE.Group(); this.groupe.add(g); out.set(k, { g, l: [] }); } return out.get(k)!; };
    for (const [k, f] of this.fontes) { const m = new THREE.Mesh(f.finir(), this.pack.mat); m.receiveShadow = this.pack.level === 'haute'; this.groupe.add(m); fonds.push({ objet: m, x: (k + 0.5) * this.pas, fond: true }); }
    for (const [k, t] of this.lots) for (const [nom, l] of t) {
      // Les instances portent leur teinte ; la forme n'a pas de couleur propre.
      const fin = GRAINS.test(nom); if (fin) { const h = rng(l.length); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } }
      const g = new THREE.InstancedMesh(this.nu(nom, 2), this.pack.mat, l.length); l.forEach(({ m, c }, i) => { g.setMatrixAt(i, m); g.setColorAt(i, c); }); g.computeBoundingSphere(); g.receiveShadow = this.pack.level === 'haute'; if (fin) g.count = Math.ceil(l.length * LOIN); const e = tr(k); e.g.add(g); e.l.push([g, nom]);
    }
    const pc = this.pack.level === 'haute';
    return [...fonds, ...[...out].map(([k, { g, l }]) => { let av = 2; return { objet: g, fond: false, x: (k + 0.5) * this.pas, suivre: (d: number) => { const n = (d < (pc ? 5.2 : 4.8) ? 0 : d < (pc ? 10 : 9) ? 1 : 2) as 0 | 1 | 2; if (n !== av) { av = n; for (const [m, nom] of l) { if (GRAINS.test(nom)) m.count = n > 1 && d > 9 ? Math.ceil(m.instanceMatrix.count * LOIN) : m.instanceMatrix.count; m.geometry = this.nu(nom, !pc && /_/.test(nom) ? 2 : d < 9 && n > 1 ? 1 : !pc && /^(olive|datte)/.test(nom) && d < 9 ? 0 : n); } } } }; })];
  }
  private static readonly nus = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  private nu(nom: string, n: 0 | 1 | 2) {
    const g = this.pack.forme(nom, n); if (g.hasAttribute('color')) return g; if (!Etalage.nus.has(g)) { const h = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) h.setAttribute(a, g.getAttribute(a)); h.setIndex(g.index); h.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3)); Etalage.nus.set(g, h); } return Etalage.nus.get(g)!;
  }
}
export { rng };
