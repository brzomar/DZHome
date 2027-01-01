import * as THREE from 'three';

type Std = THREE.MeshStandardMaterial;
/** Matière tirée d'une matière partagée : même grain, autre couleur. */
export type Derive = { de: string; teinte: string; rugueux?: number };

/**
 * Éclaire une salle fermée dans ses propres matières : jour des vitraux, ombres et reflets sont calculés point par point, d'après la forme exacte du lieu.
 * `calcul` : GLSL qui remplit `lS` (lumière reçue) et `rS` (reflet) pour le point `p`, de normale `n`, vu dans la direction `v`. `sols` : matières polies.
 */
export class Lumiere {
  private readonly copies = new Map<THREE.Material, Map<string, THREE.Material>>();
  constructor(private readonly group: THREE.Group, private readonly mats: Record<string, THREE.Material>, private readonly derives: Record<string, Derive>, private readonly fonctions: string, private readonly calcul: string, private readonly sols: string[], private readonly origine: THREE.Vector3) {}

  private copier(source: Std, cle: string) {
    let l = this.copies.get(source); if (!l) this.copies.set(source, l = new Map()); const vu = l.get(cle); if (vu) return vu;
    const u = source.userData; source.userData = {}; const m = source.clone(); source.userData = u; m.userData = { propre: true }; const d = this.derives[cle], poli = this.sols.includes(cle), metal = m.metalness > 0.5;
    // La photo garde son grain : seule sa moyenne change, dans le rapport des deux teintes.
    if (d) { const base = this.mats[d.de] as Std, c = new THREE.Color(d.teinte); if (source.normalMap || source.map) { const t = new THREE.Color(TEINTES[d.de] ?? '#ffffff'); m.color.setRGB(source.color.r * c.r / t.r, source.color.g * c.g / t.g, source.color.b * c.b / t.b); if (source === base) m.color.copy(c).multiplyScalar(1.25); } else m.color.copy(c); if (d.rugueux !== undefined) m.roughness = d.rugueux; }
    if (cle === 'lampe') m.emissiveIntensity = 2.6;
    m.onBeforeCompile = (s, r) => {
      source.onBeforeCompile(s, r); s.uniforms.uSalleO = { value: this.origine }; for (const k of ['uDehors', 'uCielActif', 'uGrandSoir', 'uFaceActif']) if (s.uniforms[k]) s.uniforms[k] = { value: 0 };
      s.vertexShader = 'varying vec3 vSalle;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vSalle = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = `varying vec3 vSalle; uniform vec3 uSalleO;\n${this.fonctions}\n` + s.fragmentShader.replace('vec3 totalDiffuse =', `
        { vec3 p = vSalle - uSalleO, n = inverseTransformDirection(normal, viewMatrix), v = normalize(vSalle - cameraPosition), lS = vec3(0.), rS = vec3(0.); const float poli = ${poli ? '1.' : '0.'};
          ${this.calcul}
          reflectedLight.directDiffuse = vec3(0.); reflectedLight.directSpecular *= ${metal ? '1.' : '.25'}; reflectedLight.indirectDiffuse = lS * RECIPROCAL_PI * diffuseColor.rgb${metal ? ' * .5' : ''}; reflectedLight.indirectSpecular = reflectedLight.indirectSpecular * ${metal ? '1.4' : '.15'} + rS; }
        vec3 totalDiffuse =`);
    };
    const c = source.customProgramCacheKey(); m.customProgramCacheKey = () => `${c}-lumiere${poli}${metal}`; l.set(cle, m); return m;
  }

  /** Donne à la salle ses matières, dans la version affichée. */
  habiller(version: (m: THREE.Material) => THREE.Material) {
    this.group.traverse((o) => { const m = o as THREE.Mesh, k = m.userData.cle as string | undefined; if (m.isMesh && k) m.material = this.copier(version(this.mats[this.derives[k]?.de ?? k]) as Std, k); });
  }
  /** Remet les matières partagées, quand on sort. */
  rendre() { this.group.traverse((o) => { const m = o as THREE.Mesh, k = m.userData.cle as string | undefined; if (m.isMesh && k) m.material = this.mats[this.derives[k]?.de ?? k]; }); }
}
/** Teinte moyenne des matières dérivées, en version photographiée. */
const TEINTES: Record<string, string> = { chaux: '#e9e2d2', pilastre: '#73777b', marbre: '#d3c9b6', boisRouge: '#6b3022', granit: '#989089', betonSombre: '#8d877b' };
