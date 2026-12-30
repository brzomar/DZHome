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
  /** Hauteur du sol qui reflète, et zones où le vent a laissé des feuilles : x0, z0, x1, z1. */
  sol: number; feuilles: [number, number, number, number][];
  /** Rangée de lampadaires : premier x, pas, z ; et ligne des vitrines, pour leur lueur au sol. */
  rang: [number, number, number]; vitrines: number;
}
/** Heure où l'on arrive, et où l'horloge s'arrête. */
export const HEURE_SOIR = 19.2;
/** Couchant dans le ciel, puis lampes et sol mouillé, selon l'heure. */
export const couchant = (h: number) => smoothstep(17.4, 18.5, h) * (1 - smoothstep(20, 20.8, h));
const lampes = (h: number) => (h > 12 ? smoothstep(17.9, 19, h) : 1 - smoothstep(5.8, 6.8, h));

/** Ambiance du soir d'un lieu : sol mouillé qui reflète la ville, fenêtres et lampadaires allumés, feuilles au sol. */
export class Soir {
  private readonly objets = new THREE.Group();
  private readonly u = { uReflet: { value: null as THREE.Texture | null }, uMatR: { value: new THREE.Matrix4() }, uMouille: { value: 0 }, uMiroir: { value: 0 }, uLampe: { value: 0 }, uOrigine: { value: new THREE.Vector3() }, uRang: { value: new THREE.Vector4() } };
  private readonly mouillees = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  private echanges: [THREE.Mesh, THREE.Material][] = [];
  private readonly vitres: THREE.MeshBasicMaterial; private readonly halos: THREE.PointsMaterial; private readonly pied: THREE.Mesh;
  private cible?: THREE.WebGLRenderTarget; private readonly oeil = new THREE.PerspectiveCamera(); private image = 0;
  /** Reflets calculés en direct, sur PC seulement : les téléphones se contentent de l'image fixe des alentours, qui ne coûte rien. */
  miroir: boolean;

  constructor(private readonly groupe: THREE.Group, private readonly d: DecorSoir, private readonly level: Level) {
    this.miroir = level === 'haute';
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

  /** Copie mouillée d'un revêtement : plus sombre, luisant, avec des flaques dans les creux. */
  private mouiller(de: THREE.MeshStandardMaterial) {
    if (this.mouillees.has(de)) return this.mouillees.get(de)!;
    const m = de.clone(), planaire = this.level === 'haute';
    m.onBeforeCompile = (s, r) => {
      de.onBeforeCompile(s, r); Object.assign(s.uniforms, this.u);
      s.fragmentShader = 'uniform sampler2D uReflet; uniform mat4 uMatR; uniform float uMouille, uMiroir, uLampe; uniform vec3 uOrigine; uniform vec4 uRang;\nvec3 borner(vec3 c, float m){ return c * min(1., m / max(max(c.r, max(c.g, c.b)), 1e-4)); }\n' + s.fragmentShader
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float platR = smoothstep(.9, .98, abs(nR.y)), creuxS = ${planaire ? 'texture2D(uBruit, vMonde.xz * vec2(.034, .047) + .37).g * .8 + texture2D(uBruit, vMonde.xz * .21).r * .2' : 'texture2D(uBruit, vMonde.xz * vec2(.034, .047) + .37).g'};
          float mouilS = platR * uMouille, flaqueS = ${planaire ? 'smoothstep(.63, .68, creuxS) * mouilS' : '0.'}; mouilS *= .55 + .45 * smoothstep(.3, .55, creuxS);
          diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .62, .66), mouilS) * (1. - flaqueS * .45);
          roughnessFactor = mix(mix(roughnessFactor, .6, mouilS), .12, flaqueS);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 hautS = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize(mix(normal, hautS, max(flaqueS * .985, mouilS * .35)));`)
        .replace('#include <opaque_fragment>', `${planaire ? `
          { vec3 nS = inverseTransformDirection(normal, viewMatrix), vS = normalize(cameraPosition - vMonde); vec4 cS = uMatR * vec4(vMonde.x, uOrigine.y, vMonde.z, 1.); vec2 uS = cS.xy / cS.w + nS.xz * vec2(.32, .5) * (1. - flaqueS * .7);
            float flouS = mix(3., .4, flaqueS), etS = mix(.05, .006, flaqueS);
            vec3 refS = ${planaire ? '(textureLod(uReflet, uS, flouS).rgb * 2. + textureLod(uReflet, uS + vec2(0., etS), flouS).rgb + textureLod(uReflet, uS - vec2(0., etS), flouS).rgb + textureLod(uReflet, uS + vec2(0., etS * 2.2), flouS + .5).rgb) * .2' : 'textureLod(uReflet, uS, flouS).rgb'};
            refS = borner(refS, .55); float fS = .05 + .95 * pow(1. - saturate(vS.y), 3.2); outgoingLight = mix(outgoingLight, refS, mouilS * uMiroir * fS * mix(.3, .8, flaqueS)); }` : ''}
          { vec3 lS = vMonde - uOrigine; vec2 dS = vec2(mod(lS.x - uRang.x + uRang.y * .5, uRang.y) - uRang.y * .5, lS.z - uRang.z);
            float lueurS = exp(-dot(dS * vec2(1., .7), dS * vec2(1., .7)) / 13.) + .75 * exp(-abs(uRang.w - lS.z) / 2.6);
            outgoingLight += diffuseColor.rgb * vec3(1., .56, .22) * lueurS * uLampe * 1.5; }
          #include <opaque_fragment>`);
      // Le soleil ne laisse qu'une lueur douce sur le sol, jamais de tache éblouissante.
      s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directSpecular = borner(reflectedLight.directSpecular * mix(1., .22, platR), .16); reflectedLight.indirectSpecular = borner(reflectedLight.indirectSpecular * (1. - mouilS * uMiroir * .9), .2);');
    };
    const cle = de.customProgramCacheKey(); m.customProgramCacheKey = () => `mouille-${cle}`;
    this.mouillees.set(de, m); return m;
  }

  /** Installe l'ambiance ; `sols` : revêtements à mouiller, dans le lieu et dans les rues voisines. */
  poser(monde: THREE.Object3D, sols: Set<THREE.Material>) {
    if (this.objets.visible) return;
    if (!this.objets.parent) this.groupe.add(this.objets);
    this.objets.visible = true;
    monde.traverse((o) => { const m = o as THREE.Mesh, de = m.material as THREE.MeshStandardMaterial; if (m.isMesh && sols.has(de)) { this.echanges.push([m, de]); m.material = this.mouiller(de); } });
  }
  /** Rend au lieu ses matières sèches. */
  retirer() { for (const [m, de] of this.echanges) m.material = de; this.echanges = []; this.objets.visible = false; }

  regler(heure: number, pieds: THREE.Vector3, ciel = false) {
    const c = couchant(heure), l = lampes(heure), nuit = heure > 12 ? smoothstep(19.9, 20.7, heure) : 1 - smoothstep(5, 6.5, heure);
    this.u.uMouille.value = 0.35 + 0.65 * Math.max(c, nuit); this.u.uLampe.value = l; this.u.uMiroir.value = this.miroir && this.cible && !ciel ? 1 : 0;
    this.vitres.color.setScalar(l * 1.1); this.halos.opacity = clamp(l, 0, 1) * 0.75; this.objets.children[0].visible = this.objets.children[1].visible = l > 0.02;
    this.objets.worldToLocal(this.pied.position.copy(pieds)); this.pied.position.y += 0.015;
    return { couchant: c, lampes: l };
  }

  /** Image de la ville vue depuis l'autre côté du sol, une fois sur deux : elle reste calée sur le sol entre deux prises. */
  refleter(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, cacher: THREE.Object3D[]) {
    const y = this.u.uOrigine.value.y; if (!this.miroir || cam.position.y < y + 0.05) return;
    if (this.cible && this.image++ % 2) return;
    const k = this.level === 'haute' ? 0.36 : 0.34, t = renderer.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar(k).floor();
    this.cible ??= new THREE.WebGLRenderTarget(t.x, t.y, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    if (this.cible.width !== t.x || this.cible.height !== t.y) this.cible.setSize(t.x, t.y);
    const o = this.oeil, p = new THREE.Vector3(), v = new THREE.Vector3(), h = new THREE.Vector3(0, 1, 0);
    cam.updateMatrixWorld(); p.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(v); h.applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()));
    o.position.set(p.x, 2 * y - p.y, p.z); o.up.set(h.x, -h.y, h.z); o.lookAt(p.x + v.x, 2 * y - p.y - v.y, p.z + v.z); o.near = cam.near; o.far = cam.far; o.updateMatrixWorld();
    o.projectionMatrix.copy(cam.projectionMatrix);
    this.u.uMatR.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(o.projectionMatrix).multiply(o.matrixWorldInverse);
    // Le plan de coupe suit le sol : rien de ce qui se trouve dessous ne gêne.
    const plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y).applyMatrix4(o.matrixWorldInverse), c = new THREE.Vector4(plan.normal.x, plan.normal.y, plan.normal.z, plan.constant), e = o.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; o.projectionMatrixInverse.copy(o.projectionMatrix).invert();
    const vus = [...cacher, ...this.echanges.map(([m]) => m), this.pied].filter((x) => x.visible); for (const x of vus) x.visible = false;
    const s = renderer.shadowMap, maj = s.needsUpdate, avant = renderer.getRenderTarget(); s.needsUpdate = false;
    renderer.setRenderTarget(this.cible); renderer.clear(); renderer.render(scene, o); renderer.setRenderTarget(avant);
    s.needsUpdate = maj; for (const x of vus) x.visible = true;
    this.u.uReflet.value = this.cible.texture; this.u.uMiroir.value = 1;
  }
}
