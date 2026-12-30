import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// --- Rendu des couleurs du mode réaliste : contraste de photo, tons chauds au soleil et froids à l'ombre. ---
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 g = pow(max(AgXToneMapping(color), 0.), vec3(1. / 2.2)); float l = dot(g, vec3(.2126, .7152, .0722));
  g = mix(vec3(l), g, 1.08); g = clamp(g, 0., 1.); g = mix(g, g * g * (3. - 2. * g), .3);
  g *= mix(vec3(.97, .99, 1.045), vec3(1.005, 1., .99), smoothstep(.12, .7, l)); return pow(clamp(g, 0., 1.), vec3(2.2)); }`);

const uniforms = { uCiel: { value: null as THREE.Texture | null }, uCadre: { value: new THREE.Vector4(0, 0, 1, 0) }, uCielActif: { value: 0 }, uSoleil: { value: new THREE.Vector3(0, 1, 0) } };
export const soleil = uniforms.uSoleil.value;
const DECLARE = `
  uniform sampler2D uCiel; uniform vec4 uCadre; uniform float uCielActif;
  /** Part de ciel visible : comparée à la hauteur moyenne de ce qui entoure et surplombe le point. */
  float cielR(vec3 p, vec3 n){
    vec3 q = p + n * 1.1; vec2 u = (q.xz - uCadre.xy) * vec2(1., -1.) / uCadre.z * .5 + .5, b = abs(u - .5);
    vec2 h = texture2D(uCiel, u).xy; float y = p.y - uCadre.w;
    float o = 1. / ((1. + .17 * max(h.x - y - .15, 0.)) * (1. + .05 * max(h.y - y - .4, 0.)));
    return mix(1., max(o, .24), uCielActif * smoothstep(.5, .46, max(b.x, b.y))); }`;
/** Assombrit la seule lumière ambiante là où le ciel est caché. \`n\` : normale en coordonnées monde ; suppose \`vMonde\`. */
export function ombrer(s: THREE.WebGLProgramParametersWithUniforms, n: string, extra = '') {
  Object.assign(s.uniforms, uniforms);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DECLARE}`).replace('#include <aomap_fragment>', `#include <aomap_fragment>
    float aR = cielR(vMonde, ${n}); reflectedLight.indirectDiffuse *= aR; reflectedLight.indirectSpecular *= aR * aR; ${extra}`);
}

const hauteur = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { base: { value: 0 } },
  vertexShader: 'varying float vY; void main(){ vec3 transformed = position; vec4 p = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n p = modelMatrix * p; vY = p.y; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: 'varying float vY; uniform float base; void main(){ gl_FragColor = vec4(vY - base, 0.0, 0.0, 1.0); }' });
const flou = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null as THREE.Texture | null }, m: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float m;
    float f(float e, float l){ float s = 0., k = 0.; for (int x = -3; x <= 3; x++) for (int y = -3; y <= 3; y++) { vec2 d = vec2(float(x), float(y)); float w = exp(-dot(d, d) * .22); s += textureLod(t, vUv + d * e * m, l).x * w; k += w; } return s / k; }
    void main(){ gl_FragColor = vec4(f(.75, 1.), f(4., 3.), 0., 1.); }` });
let releve: THREE.WebGLRenderTarget | undefined, lisse: THREE.WebGLRenderTarget | undefined;

/** Relève, vu du ciel, le toit de tout ce qui entoure un lieu : une image suffit ensuite à ombrer rues, porches et cours. */
export function relever(renderer: THREE.WebGLRenderer, scene: THREE.Scene, garder: (o: THREE.Object3D) => boolean, x: number, z: number, base: number, demi = 110) {
  const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter } as const;
  releve ??= new THREE.WebGLRenderTarget(1024, 1024, { ...o, generateMipmaps: true }); lisse ??= new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-demi, demi, demi, -demi, 1, 900), caches: THREE.Object3D[] = [], { background, fog } = scene, cible = renderer.getRenderTarget();
  cam.position.set(x, base + 400, z); cam.up.set(0, 0, -1); cam.lookAt(x, base, z); cam.updateMatrixWorld();
  const cacher = (e: THREE.Object3D) => { if (e.visible && !garder(e)) { e.visible = false; caches.push(e); } };
  for (const e of scene.children) { cacher(e); if (e.visible) e.children.forEach(cacher); }
  hauteur.uniforms.base.value = base; scene.overrideMaterial = hauteur; scene.background = null; scene.fog = null;
  const ombres = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
  renderer.setRenderTarget(releve); renderer.clear(); renderer.render(scene, cam);
  scene.overrideMaterial = null; scene.background = background; scene.fog = fog; for (const e of caches) e.visible = true; renderer.shadowMap.needsUpdate = ombres;
  flou.uniforms.t.value = releve.texture; flou.uniforms.m.value = 1 / (demi * 2);
  const q = new FullScreenQuad(flou); renderer.setRenderTarget(lisse); q.render(renderer); q.dispose(); renderer.setRenderTarget(cible);
  uniforms.uCiel.value = lisse.texture; uniforms.uCadre.value.set(x, z, demi, base); uniforms.uCielActif.value = 1;
}
export const sansCiel = (actif: boolean) => { uniforms.uCielActif.value = actif ? 1 : 0; };

/** Rideaux clairs, tirés plus ou moins selon la fenêtre, derrière les vitres. */
export const RIDEAUX = `
  vec2 fenR = vec2(tR / 1.05, vMonde.y / 3.1); float alR = fract(sin(dot(floor(fenR), vec2(127.1, 311.7))) * 43758.5), plisR = .9 + .1 * sin(tR * 30.);
  float tireR = step(.35, alR) * smoothstep(.02, .0, abs(fract(fenR.x) - .5) * -1. + .5 - alR * .42) * mur;
  diffuseColor.rgb = mix(diffuseColor.rgb * (.5 + alR * .8), vec3(.2, .185, .16) * plisR, tireR * .75);`;

/** Façades des immeubles : ouvertures creusées dans le mur, ombre du linteau et vitres en retrait. Coordonnées de l'atlas de 4 × 4 cases. */
export const EMBRASURE = `
  vec2 caseR = vec2(vMapUv.x, 1. - vMapUv.y) * 4., posR = fract(caseR) * 256.; int colR = int(caseR.x), ranR = int(caseR.y);
  vec4 troR = vec4(0.); float creuxR = 0.; vec2 mapR = vMapUv; float revR = 0., ombR = 0.;
  if (ranR == 0 && colR < 3) { troR = vec4(88., 66., 168., 200.); creuxR = 20.; }
  else if (ranR == 2 && colR == 1) { troR = vec4(66., 52., 190., 256.); creuxR = 17.; }
  else if (ranR == 2 && colR > 1) { troR = vec4(22., colR == 2 ? 60. : 66., 234., 256.); creuxR = 24.; }
  vec3 nF = normalize(vMurR); vec3 dF = normalize(cross(vec3(0., 1., 0.), nF));
  if (creuxR > 0. && all(greaterThan(posR, troR.xy)) && all(lessThan(posR, troR.zw))) {
    vec3 vF = normalize(vMonde - cameraPosition); float face = max(-dot(vF, nF), .12);
    vec2 pas = vec2(dot(vF, dF), -vF.y) / face * creuxR, q = posR + pas; vec2 marge = max(max(troR.xy - q, q - troR.zw), 0.);
    if (max(marge.x, marge.y) > 0.) revR = 1.; else mapR += (q - posR) * vec2(1., -1.) / 1024.;
    vec2 fin = clamp(q, troR.xy, troR.zw), so = vec2(dot(uSoleil, dF), -uSoleil.y) / max(dot(uSoleil, nF), .08) * creuxR, w = fin + so;
    vec2 bord = max(max(troR.xy - w, w - troR.zw), 0.); ombR = smoothstep(0., 3., max(bord.x, bord.y));
  }`;
