import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

const vertex = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
/** Position dans le repère de la caméra, relue dans la profondeur déjà calculée par le rendu. */
const lecture = `
  varying vec2 vUv; uniform highp sampler2D tDepth; uniform mat4 inverseProj;
  vec3 vue(vec2 uv){ vec4 p = inverseProj * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;

/** Ombres de contact : assombrit les creux et le pied des objets proches. Calcul à demi-taille, puis lissage qui respecte les arêtes. */
export class Occlusion extends Pass {
  private readonly cible = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  private readonly calcul = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vertex,
    uniforms: { tDepth: { value: null }, inverseProj: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, taille: { value: new THREE.Vector2() } },
    fragmentShader: `${lecture} uniform mat4 proj; uniform vec2 taille;
      void main(){
        vec3 p = vue(vUv); if (-p.z > 90.0) { gl_FragColor = vec4(1.0, 90.0, 0.0, 1.0); return; }
        vec2 e = 1.0 / taille; vec3 g = p - vue(vUv - vec2(e.x, 0.0)), d = vue(vUv + vec2(e.x, 0.0)) - p, b = p - vue(vUv - vec2(0.0, e.y)), h = vue(vUv + vec2(0.0, e.y)) - p;
        vec3 n = normalize(cross(abs(g.z) < abs(d.z) ? g : d, abs(b.z) < abs(h.z) ? b : h));
        float bruit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, noir = 0.0;
        for (int i = 0; i < 10; i++) {
          float f = (float(i) + 0.5) / 10.0, r = mix(0.05, 1.1, f * f), a = bruit + float(i) * 2.39996;
          vec3 s = normalize(vec3(cos(a) * sqrt(1.0 - f * f * 0.8), sin(a) * sqrt(1.0 - f * f * 0.8), 0.35)); vec3 q = p + normalize(s * sign(dot(s, n)) + n * 0.55) * r;
          vec4 c = proj * vec4(q, 1.0); vec2 u = c.xy / c.w * 0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) continue;
          float z = vue(u).z; noir += step(q.z + 0.02 + 0.0012 * -p.z, z) * smoothstep(1.6, 0.5, abs(p.z - z));
        }
        gl_FragColor = vec4(1.0 - noir / 10.0, -p.z, 0.0, 1.0);
      }` });
  private readonly pose = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vertex,
    uniforms: { tDiffuse: { value: null }, tAO: { value: this.cible.texture }, taille: this.calcul.uniforms.taille },
    fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse, tAO; uniform vec2 taille;
      void main(){ vec2 c = texture2D(tAO, vUv).xy; float s = 0.0, k = 0.0;
        for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++) { vec2 v = texture2D(tAO, vUv + (vec2(float(x), float(y)) - 1.0) * 1.34 / taille).xy; float w = exp(-abs(v.y - c.y) * 5.0 / (0.3 + c.y * 0.06)); s += v.x * w; k += w; }
        float ao = pow(s / k, 1.7); ao = mix(ao, 1.0, smoothstep(35.0, 85.0, c.y)); vec4 t = texture2D(tDiffuse, vUv); gl_FragColor = vec4(t.rgb * mix(vec3(0.05, 0.045, 0.06), vec3(1.0), ao), t.a); }` });
  private readonly quad = new FullScreenQuad(this.calcul);
  constructor(private cam: THREE.PerspectiveCamera) { super(); }
  override setSize(w: number, h: number) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.cible.setSize(a, b); this.calcul.uniforms.taille.value.set(a, b); }
  override render(r: THREE.WebGLRenderer, ecrit: THREE.WebGLRenderTarget, lu: THREE.WebGLRenderTarget) {
    const u = this.calcul.uniforms; u.tDepth.value = lu.depthTexture; u.proj.value.copy(this.cam.projectionMatrix); u.inverseProj.value.copy(this.cam.projectionMatrixInverse);
    this.quad.material = this.calcul; r.setRenderTarget(this.cible); this.quad.render(r);
    this.pose.uniforms.tDiffuse.value = lu.texture; this.quad.material = this.pose; r.setRenderTarget(this.renderToScreen ? null : ecrit); this.quad.render(r);
  }
  override dispose() { this.cible.dispose(); this.calcul.dispose(); this.pose.dispose(); this.quad.dispose(); }
}
