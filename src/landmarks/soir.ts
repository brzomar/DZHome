import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, rng, smoothstep } from '../core/math';
import type { Level } from '../core/quality';
import { canvasTex } from './soir-dessins';

/** Fenêtre ou vitrine qui peut s'éclairer : repère de la façade, centre, taille. */
export interface Fenetre { m: THREE.Matrix4; x: number; y: number; z: number; l: number; h: number; vitrine: boolean }
/** Ce qu'un lieu fournit à l'ambiance du soir, en coordonnées locales. */
export interface DecorSoir {
  fenetres: Fenetre[];
  /** Têtes des lampadaires. */
  lampes: [number, number, number][];
  /** Hauteur du sol, et zones où le vent a laissé des feuilles : x0, z0, x1, z1. */
  sol: number; feuilles: [number, number, number, number][];
  /** Rangée de lampadaires : premier x, pas, z ; et ligne des vitrines, pour leur lueur au sol. */
  rang: [number, number, number]; vitrines: number;
}
/** Heure où l'on arrive, et où l'horloge s'arrête. */
export const HEURE_SOIR = 19.2;
/** Couchant dans le ciel, puis lampes, selon l'heure. */
export const couchant = (h: number) => smoothstep(17.4, 18.5, h) * (1 - smoothstep(20, 20.8, h));
const lampes = (h: number) => (h > 12 ? smoothstep(17.9, 19, h) : 1 - smoothstep(5.8, 6.8, h));

/** Ambiance du soir d'un lieu : fenêtres et lampadaires allumés, feuilles au sol. */
export class Soir {
  private readonly objets = new THREE.Group();
  private readonly u = { uAmbiance: { value: new THREE.Color() }, uLampe: { value: 0 }, uOrigine: { value: new THREE.Vector3() }, uRang: { value: new THREE.Vector4() } };
  private readonly mates = new Map<THREE.Material, THREE.Material>();
  private echanges: [THREE.Mesh, THREE.Material][] = [];
  private readonly vitres: THREE.MeshBasicMaterial; private readonly halos: THREE.PointsMaterial; private readonly pied: THREE.Mesh;

  constructor(private readonly groupe: THREE.Group, private readonly d: DecorSoir, private readonly level: Level) {
    this.objets.name = 'realiste';
    groupe.updateMatrixWorld(true); this.u.uOrigine.value.set(0, d.sol, 0).applyMatrix4(groupe.matrixWorld); this.u.uRang.value.set(...d.rang, d.vitrines);
    const r = rng(1911);
    // Une fenêtre sur deux est allumée, et la plupart des vitrines.
    const geos = d.fenetres.filter((f) => r() < (f.vitrine ? 0.8 : 0.46)).map((f) => {
      const g = new THREE.PlaneGeometry(f.l, f.h).translate(f.x, f.y, f.z).applyMatrix4(f.m), uv = g.getAttribute('uv'), k = f.vitrine ? 4 + Math.floor(r() * 4) : Math.floor(r() * 4), c = new THREE.Color().setHSL(0.062 + r() * 0.04, 0.9, 0.5).multiplyScalar(f.vitrine ? 1.5 : 0.7 + r() * 0.8), t = new Float32Array(12);
      for (let i = 0; i < 4; i++) { uv.setXY(i, ((k % 4) + 0.02 + uv.getX(i) * 0.96) / 4, (1 - Math.floor(k / 4) + 0.02 + uv.getY(i) * 0.96) / 2); c.toArray(t, i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(t, 3)); return g;
    });
    this.vitres = new THREE.MeshBasicMaterial({ map: canvasTex('fenetres'), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.objets.add(new THREE.Mesh(mergeGeometries(geos), this.vitres));
    // Halo de chaque lampe, visible aussi sur les appareils sans effet de lumière diffuse.
    this.halos = new THREE.PointsMaterial({ map: canvasTex('halo'), color: '#ffb765', size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(d.lampes.flat(), 3)), this.halos); pts.renderOrder = 11; this.objets.add(pts);
    this.joncher(r);
    this.pied = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex('pied'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.pied.renderOrder = 1; this.objets.add(this.pied); this.objets.visible = false;
  }

  /** Feuilles sèches poussées par le vent, plus serrées près des bordures. */
  private joncher(r: () => number) {
    const g = new THREE.BufferGeometry(), n = { haute: 1800, moyenne: 600, basse: 300 }[this.level];
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0.2, 0.09, -0.08, 0, 0.02, 0.5, -0.2, 0.12, 0.05], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), h = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const [x0, z0, x1, z1] = this.d.feuilles[i % this.d.feuilles.length], bord = r() < 0.6 ? Math.pow(r(), 3) : r(), z = r() < 0.5 ? z0 + (z1 - z0) * bord : z1 - (z1 - z0) * bord, t = 0.09 + r() * 0.12;
      h.setMatrixAt(i, M.compose(new THREE.Vector3(x0 + (x1 - x0) * r(), this.d.sol + 0.012, z), q.setFromEuler(e.set((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.4)), new THREE.Vector3(t * (0.7 + r() * 0.6), t, t * 1.3)));
      h.setColorAt(i, c.setHSL(0.06 + r() * 0.07, 0.45 + r() * 0.2, 0.2 + r() * 0.26));
    }
    h.computeBoundingSphere(); h.receiveShadow = true; this.objets.add(h);
  }

  /** Copie mate d'un revêtement, sans aucun reflet : lueur des lampes et des vitrines, et lumière du ciel en une seule teinte. Bien plus légère que l'original. */
  private matifier(de: THREE.MeshStandardMaterial) {
    if (this.mates.has(de)) return this.mates.get(de)!;
    const m = new THREE.MeshLambertMaterial({ color: de.color, map: de.map, normalMap: de.normalMap, normalScale: de.normalScale, vertexColors: de.vertexColors, side: de.side, transparent: de.transparent, depthWrite: de.depthWrite, polygonOffset: de.polygonOffset, polygonOffsetFactor: de.polygonOffsetFactor, polygonOffsetUnits: de.polygonOffsetUnits });
    m.onBeforeCompile = (s, r) => {
      de.onBeforeCompile(s, r); Object.assign(s.uniforms, this.u);
      s.fragmentShader = 'uniform float uLampe; uniform vec3 uOrigine, uAmbiance; uniform vec4 uRang;\n' + s.fragmentShader
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * uAmbiance;')
        .replace('#include <opaque_fragment>', `{ vec3 lS = vMonde - uOrigine; vec2 dS = vec2(mod(lS.x - uRang.x + uRang.y * .5, uRang.y) - uRang.y * .5, lS.z - uRang.z);
            float lueurS = exp(-dot(dS * vec2(1., .7), dS * vec2(1., .7)) / 13.) + .75 * exp(-abs(uRang.w - lS.z) / 2.6);
            outgoingLight += diffuseColor.rgb * vec3(1., .56, .22) * lueurS * uLampe * 1.5; }
          #include <opaque_fragment>`);
    };
    const cle = de.customProgramCacheKey(); m.customProgramCacheKey = () => `mat-${cle}`;
    this.mates.set(de, m); return m;
  }
  /** Copie d'une vitre ou d'une façade où le soleil ne se reflète pas. */
  private eteindre(de: THREE.MeshStandardMaterial) {
    if (this.mates.has(de)) return this.mates.get(de)!;
    const m = de.clone(); m.envMap = null; m.userData = {};
    const vif = Object.getOwnPropertyDescriptor(de, 'emissiveIntensity'); if (vif?.get) Object.defineProperty(m, 'emissiveIntensity', vif);
    m.onBeforeCompile = (s, r) => { de.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directSpecular = vec3(0.); reflectedLight.indirectSpecular *= .18;'); };
    const cle = de.customProgramCacheKey(); m.customProgramCacheKey = () => `eteint-${cle}`;
    this.mates.set(de, m); return m;
  }

  /** Installe l'ambiance ; `sols` : revêtements à rendre mats, `vitres` : surfaces où le soleil ne doit pas se refléter. */
  poser(monde: THREE.Object3D, sols: Set<THREE.Material>, vitres: Set<THREE.Material>) {
    if (this.objets.visible) return;
    if (!this.objets.parent) this.groupe.add(this.objets);
    this.objets.visible = true;
    monde.traverse((o) => { const m = o as THREE.Mesh, de = m.material as THREE.MeshStandardMaterial; if (m.isMesh && (sols.has(de) || vitres.has(de))) { this.echanges.push([m, de]); m.material = sols.has(de) ? this.matifier(de) : this.eteindre(de); } });
  }
  /** Rend au lieu ses matières. */
  retirer() { for (const [m, de] of this.echanges) m.material = de; this.echanges = []; this.objets.visible = false; }

  regler(heure: number, pieds: THREE.Vector3) {
    const c = couchant(heure), l = lampes(heure), jour = smoothstep(5.5, 8, heure) * (1 - smoothstep(16.5, 20.4, heure));
    this.u.uAmbiance.value.setRGB(0.05 + jour * 0.62 + c * 0.2, 0.065 + jour * 0.66 + c * 0.115, 0.1 + jour * 0.72 + c * 0.12); this.u.uLampe.value = l;
    this.vitres.color.setScalar(l * 1.1); this.halos.opacity = clamp(l, 0, 1) * 0.75; this.objets.children[0].visible = this.objets.children[1].visible = l > 0.02;
    this.objets.worldToLocal(this.pied.position.copy(pieds)); this.pied.position.y += 0.015;
    return { couchant: c, lampes: l };
  }

}
