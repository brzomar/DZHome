import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/** Champs de la passe d'origine, absents de ses types. */
interface Rouages { _fsQuad: FullScreenQuad; highPassUniforms: Record<string, THREE.IUniform>; materialHighPassFilter: THREE.Material; renderTargetBright: THREE.WebGLRenderTarget; renderTargetsHorizontal: THREE.WebGLRenderTarget[]; renderTargetsVertical: THREE.WebGLRenderTarget[]; separableBlurMaterials: THREE.ShaderMaterial[]; compositeMaterial: THREE.ShaderMaterial; bloomTintColors: THREE.Vector3[]; nMips: number }

const AXES = [new THREE.Vector2(1, 0), new THREE.Vector2(0, 1)];
/** Même halo que l'original, sur une image deux fois plus petite. Il n'est pas redessiné par-dessus la grande image, ce qui obligerait la carte graphique à la lisser une seconde fois : la passe finale l'ajoute elle-même. */
export class Halo extends UnrealBloomPass {
  constructor() { super(new THREE.Vector2(1, 1), 0.16, 0.5, 1.6); }
  override setSize(w: number, h: number) { super.setSize(Math.round(w / 2), Math.round(h / 2)); }
  get image() { return (this as unknown as Rouages).renderTargetsHorizontal[0].texture; }
  override render(renderer: THREE.WebGLRenderer, _: THREE.WebGLRenderTarget, lu: THREE.WebGLRenderTarget) {
    const r = this as unknown as Rouages, auto = renderer.autoClear; renderer.autoClear = false;
    const passe = (m: THREE.Material, vers: THREE.WebGLRenderTarget) => { r._fsQuad.material = m; renderer.setRenderTarget(vers); r._fsQuad.render(renderer); };
    r.highPassUniforms.tDiffuse.value = lu.texture; r.highPassUniforms.luminosityThreshold.value = this.threshold;
    passe(r.materialHighPassFilter, r.renderTargetBright);
    let de = r.renderTargetBright;
    for (let i = 0; i < r.nMips; i++) {
      const m = r.separableBlurMaterials[i], u = m.uniforms;
      u.colorTexture.value = de.texture; u.direction.value = AXES[0]; passe(m, r.renderTargetsHorizontal[i]);
      u.colorTexture.value = r.renderTargetsHorizontal[i].texture; u.direction.value = AXES[1]; passe(m, r.renderTargetsVertical[i]);
      de = r.renderTargetsVertical[i];
    }
    const c = r.compositeMaterial.uniforms; c.bloomStrength.value = this.strength; c.bloomRadius.value = this.radius; c.bloomTintColors.value = r.bloomTintColors;
    passe(r.compositeMaterial, r.renderTargetsHorizontal[0]);
    renderer.autoClear = auto;
  }
}

/** Passe finale : ajoute le halo, puis règle l'exposition et les couleurs. */
export class Sortie extends OutputPass {
  constructor(private halo: Halo) {
    super();
    const m = this.material as THREE.ShaderMaterial; this.uniforms.tHalo = { value: null }; m.uniforms = this.uniforms;
    m.fragmentShader = m.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform sampler2D tHalo;').replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = texture2D( tDiffuse, vUv ); gl_FragColor.rgb += texture2D( tHalo, vUv ).rgb;');
  }
  override render(...a: Parameters<OutputPass['render']>) { this.uniforms.tHalo.value = this.halo.image; super.render(...a); }
}
