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
  /** Ombres de contact : x, z, largeur, profondeur. */
  ombres: [number, number, number, number][];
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
  private readonly u = { uAmbiance: { value: new THREE.Color() }, uLampe: { value: 0 }, uOrigine: { value: new THREE.Vector3() }, uRang: { value: new THREE.Vector4() }, uTaches: { value: canvasTex('taches') } };
  private readonly mates = new Map<THREE.Material, THREE.Material>();
  private echanges: [THREE.Mesh, THREE.Material][] = [];
  private readonly vitres: THREE.MeshBasicMaterial; private readonly halos: THREE.PointsMaterial; private readonly pied: THREE.Mesh;

  constructor(private readonly groupe: THREE.Group, private readonly d: DecorSoir, private readonly level: Level) {
    this.objets.name = 'realiste';
    groupe.updateMatrixWorld(true); this.u.uOrigine.value.set(0, d.sol, 0).applyMatrix4(groupe.matrixWorld); this.u.uRang.value.set(...d.rang, d.vitrines);
    const r = rng(1911);
    // Derrière chaque vitre, une vraie profondeur de pièce : une fenêtre sur deux est allumée, et toutes les vitrines ouvertes.
    const geos = d.fenetres.map((f, i) => {
      const g = new THREE.PlaneGeometry(f.l, f.h).translate(f.x, f.y, f.z).applyMatrix4(f.m), allume = f.vitrine || r() < 0.46, k = f.vitrine ? 4 + ((i * 3 + Math.floor(r() * 2)) % 4) : Math.floor(r() * 4), v = allume ? (f.vitrine ? 1.15 : 0.5 + r() * 0.42) : 0.085;
      const c = allume ? (f.vitrine ? new THREE.Color(1, 0.79 + r() * 0.1, 0.54 + r() * 0.2) : new THREE.Color(1, 0.62 + r() * 0.16, 0.3 + r() * 0.22)) : new THREE.Color(0.95, 0.85, 1.25), a = new THREE.Vector3().setFromMatrixColumn(f.m, 0).normalize(), plein = (v4: number[]) => new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => v4), v4.length);
      g.setAttribute('color', plein(c.multiplyScalar(v).toArray())); g.setAttribute('aCase', plein([k % 4, k >> 2])); g.setAttribute('aPiece', plein([f.l, f.h, f.vitrine ? 2.6 : 3.4])); g.setAttribute('aAxe', plein(a.toArray())); return g;
    });
    this.vitres = new THREE.MeshBasicMaterial({ map: canvasTex('fenetres'), vertexColors: true });
    this.vitres.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute vec2 aCase; attribute vec3 aPiece, aAxe; varying vec2 vCaseS, vUnS; varying vec3 vPieceS, vAxeS, vLieuS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vUnS = uv; vCaseS = aCase; vPieceS = aPiece; vAxeS = mat3(modelMatrix) * aAxe; vLieuS = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = 'varying vec2 vCaseS, vUnS; varying vec3 vPieceS, vAxeS, vLieuS;\n' + s.fragmentShader.replace('#include <map_fragment>', `{
        vec2 gx = dFdx(vUnS) * .25, gy = dFdy(vUnS) * .25, cs = floor(vCaseS + .5); vec3 axe = normalize(vAxeS), vue = normalize(vLieuS - cameraPosition);
        vec3 dir = vec3(dot(vue, axe), vue.y, max(-dot(vue, cross(axe, vec3(0., 1., 0.))), .04)); dir.xy += step(abs(dir.xy), vec2(1e-4)) * 2e-4;
        vec2 ici = vUnS * vPieceS.xy, cote = (step(0., dir.xy) * vPieceS.xy - ici) / dir.xy; float loin = min(vPieceS.z / dir.z, min(cote.x, cote.y));
        vec2 la = clamp((ici + dir.xy * loin) / vPieceS.xy, .03, .97); float prof = loin * dir.z / vPieceS.z;
        vec3 fond = textureGrad(map, vec2(cs.x + la.x, 4. - cs.y - 1. + la.y) * .25, gx, gy).rgb;
        fond *= (cote.y <= loin && dir.y < 0. ? .5 : 1.) * mix(.6, 1., prof);
        vec4 avant = textureGrad(map, vec2(cs.x + clamp(vUnS.x, .01, .99), 2. - cs.y - 1. + clamp(vUnS.y, .01, .99)) * .25, gx, gy);
        diffuseColor.rgb *= mix(fond, avant.rgb * .55, avant.a); }`);
    };
    this.vitres.customProgramCacheKey = () => 'pieces';
    this.objets.add(new THREE.Mesh(mergeGeometries(geos), this.vitres));
    // Halo de chaque lampe, visible aussi sur les appareils sans effet de lumière diffuse.
    this.halos = new THREE.PointsMaterial({ map: canvasTex('halo'), color: '#ffb765', size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(d.lampes.flat(), 3)), this.halos); pts.renderOrder = 11; this.objets.add(pts);
    // Ombre douce au pied des choses : c'est elle qui les pose au sol.
    const ombres = new THREE.Mesh(mergeGeometries(d.ombres.map(([x, z, l, p]) => new THREE.PlaneGeometry(l, p).rotateX(-Math.PI / 2).translate(x, d.sol + 0.05, z))), new THREE.MeshBasicMaterial({ map: canvasTex('contact'), transparent: true, opacity: level === 'haute' ? 1 : 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    ombres.renderOrder = 1; this.objets.add(ombres);
    this.joncher(r);
    this.pied = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex('pied'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.pied.renderOrder = 1; this.objets.add(this.pied); this.objets.visible = false;
  }

  /** Feuilles sèches poussées par le vent, plus serrées près des bordures. */
  private joncher(r: () => number) {
    const g = new THREE.BufferGeometry(), n = { haute: 1800, moyenne: 420, basse: 220 }[this.level];
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.04, -0.62, 0.16, 0.1, -0.22, 0.2, 0.13, 0.12, 0, 0.02, 0.5, -0.19, 0.1, 0.1, -0.15, 0.07, -0.24, 0, 0.01, -0.05], 3)); g.setIndex([6, 1, 0, 6, 2, 1, 6, 3, 2, 6, 4, 3, 6, 5, 4, 6, 0, 5]); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), h = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const [x0, z0, x1, z1] = this.d.feuilles[i % this.d.feuilles.length], bord = r() < 0.6 ? Math.pow(r(), 3) : r(), z = r() < 0.5 ? z0 + (z1 - z0) * bord : z1 - (z1 - z0) * bord, t = 0.06 + r() * 0.08;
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
      s.fragmentShader = 'uniform float uLampe; uniform vec3 uOrigine, uAmbiance; uniform vec4 uRang; uniform sampler2D uTaches;\n' + s.fragmentShader
        .replace('#include <lights_fragment_begin>', `{ vec2 usS = vMonde.xz; diffuseColor.rgb *= 1. - .85 * texture2D(uTaches, usS * .083).r - .55 * ${this.level === 'haute' ? 'texture2D(uTaches, usS.yx * .19 + .3).g' : 'texture2D(uTaches, usS * .083).g'}; }\n #include <lights_fragment_begin>`)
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
