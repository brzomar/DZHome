import * as THREE from 'three';
import type { MatKey } from '../landmarks/kit';

/** Salle bâtie sur place, ouverte sur l'extérieur : elle garde sa propre lumière pendant que dehors le soir tombe. */
export interface SalleOuverte {
  titre: string; note: string;
  group: THREE.Group;
  /** Lustres et lanternes, en coordonnées monde : teinte, force, portée. */
  lampes: { teinte: string; force: number; portee: number; position: THREE.Vector3 }[];
  /** GLSL : part de lumière qui reste au point `p` de la salle, normale `n` (pieds de piliers, angles). */
  ombre: string; origine: THREE.Vector3;
  /** Part du visiteur déjà dans la salle : 0 dehors, 1 dedans. */
  part: (p: THREE.Vector3) => number;
  /** Peut-on l'apercevoir de là ? */
  versLe: (p: THREE.Vector3) => boolean;
}

/** Éclaire une salle, et le visiteur qui y marche, dans ses propres matières : aucune lampe ne s'ajoute à la scène, et le reste du lieu ne coûte pas plus cher. */
export class Clarte {
  private readonly copies = new Map<THREE.Material, THREE.Material>(); private readonly habits = new Map<THREE.Mesh, [THREE.Material, THREE.Material]>();
  private readonly commun: Record<string, THREE.IUniform>; private readonly plein = { value: 1 }; private readonly part = { value: 0 };
  constructor(readonly salle: SalleOuverte, private readonly mats: Record<string, THREE.Material>) {
    const l = salle.lampes; this.commun = { uSalleO: { value: salle.origine }, uClair: { value: 1 }, uSalleP: { value: l.map((e) => new THREE.Vector4(e.position.x, e.position.y, e.position.z, e.portee)) }, uSalleC: { value: l.map((e) => { const c = new THREE.Color(e.teinte).multiplyScalar(e.force); return new THREE.Vector3(c.r, c.g, c.b); }) } };
  }

  /** Matières de la salle, à préparer avant d'arriver. */
  get cles() { const l = new Set<MatKey>(); this.salle.group.traverse((o) => { if (o.userData.cle) l.add(o.userData.cle); }); return [...l]; }

  private copier(de: THREE.Material, visiteur: boolean) {
    let m = this.copies.get(de); if (m) return m;
    const u = de.userData; de.userData = {}; m = de.clone(); de.userData = u; m.userData = { propre: true }; const n = this.salle.lampes.length, metal = ((de as THREE.MeshStandardMaterial).metalness ?? 0) > 0.5;
    if (de === this.mats.lampe) (m as THREE.MeshStandardMaterial).emissiveIntensity = 2.2;
    m.onBeforeCompile = (s, r) => {
      de.onBeforeCompile(s, r); Object.assign(s.uniforms, this.commun, { uPart: visiteur ? this.part : this.plein }); if (!visiteur) for (const u of ['uDehors', 'uCielActif', 'uGrandSoir', 'uFaceActif']) if (s.uniforms[u]) s.uniforms[u] = { value: 0 }; // ni salissures de rue, ni calculs du ciel et du soir
      s.vertexShader = 'varying vec3 vSalle;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vSalle = (modelMatrix * vec4(transformed, 1.)).xyz;`);
      s.fragmentShader = `varying vec3 vSalle; uniform float uClair, uPart; uniform vec3 uSalleO; uniform vec4 uSalleP[${n}]; uniform vec3 uSalleC[${n}];\n` + s.fragmentShader.replace('vec3 totalDiffuse =', `
        if (uPart > .001) {
          vec3 nS = inverseTransformDirection(normal, viewMatrix), lS = mix(vec3(.2, .235, .205), vec3(.72, .69, .66), nS.y * .5 + .5);
          for (int i = 0; i < ${n}; i++) { vec3 dS = uSalleP[i].xyz - vSalle; float eS = length(dS), qS = eS / uSalleP[i].w; qS *= qS; float fS = saturate(1. - qS * qS); lS += uSalleC[i] * (saturate(dot(nS, dS) / eS) * fS * fS / max(pow(eS, 1.6), .01)); }
          ${visiteur ? '' : `{ vec3 p = vSalle - uSalleO, n = nS; ${this.salle.ombre} }`}
          reflectedLight.directDiffuse *= 1. - uPart; reflectedLight.directSpecular *= 1. - uPart; reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, lS * RECIPROCAL_PI * diffuseColor.rgb${metal ? ' * .2' : ''}, uPart); reflectedLight.indirectSpecular *= mix(1., ${metal ? '.9' : '.17'}, uPart);
        }
        vec3 totalDiffuse =`).replace('#include <opaque_fragment>', 'outgoingLight *= mix(1., uClair, uPart);\n#include <opaque_fragment>');
    };
    const cle = de.customProgramCacheKey(); m.customProgramCacheKey = () => `${cle}-salle${visiteur ? '-visiteur' : ''}${metal}`;
    this.copies.set(de, m); return m;
  }

  /** Donne à la salle ses matières, dans la version affichée ; `exposition` est celle du dehors, que la salle compense. */
  habiller(version: (m: THREE.Material) => THREE.Material, exposition: number) {
    this.commun.uClair.value = 1.55 / exposition;
    this.salle.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = this.copier(version(this.mats[m.userData.cle]), false); });
  }

  /** Le visiteur passe dans la lumière de la salle en marchant. */
  accueillir(o: THREE.Object3D) { this.rendre(); o.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || !(m.material instanceof THREE.MeshStandardMaterial)) return; const de = m.material, a = this.copier(de, true); m.material = a; this.habits.set(m, [de, a]); }); }
  rendre() { for (const [m, [de, a]] of this.habits) if (m.material === a) m.material = de; this.habits.clear(); }
  suivre(p: THREE.Vector3) { return this.part.value = this.salle.part(p); }
}
