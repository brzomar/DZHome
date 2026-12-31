import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// --- Rendu des couleurs du mode réaliste : contraste de photo, tons chauds au soleil et froids à l'ombre. ---
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 g = pow(max(AgXToneMapping(color), 0.), vec3(1. / 2.2)); float l = dot(g, vec3(.2126, .7152, .0722));
  g = mix(vec3(l), g, 1.12); g = clamp(g, 0., 1.); g = mix(g, g * g * (3. - 2. * g), .42);
  g *= mix(vec3(.97, .99, 1.045), vec3(1.005, 1., .99), smoothstep(.12, .7, l)); return pow(clamp(g, 0., 1.), vec3(2.2)); }`);

const uniforms = { uCiel: { value: null as THREE.Texture | null }, uCadre: { value: new THREE.Vector4(0, 0, 1, 0) }, uCielActif: { value: 0 }, uSoleil: { value: new THREE.Vector3(0, 1, 0) }, uFlou: { value: null as THREE.Texture | null }, uTour: { value: 0 }, uGrandSoir: { value: 0 }, uFace: { value: null as THREE.Texture | null }, uFaceA: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 1, 0, -1)) }, uFaceB: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 1)) }, uFaceN: { value: 1 }, uFaceActif: { value: 0 }, uPieces: { value: null as THREE.Texture | null }, uNord: { value: new THREE.Color() }, uLueur: { value: null as THREE.Texture | null }, uLueurO: { value: new THREE.Vector4() } };
export const soirU = uniforms;
/** Ciel photographié du soir, très adouci : couleur de l'horizon dans chaque direction. `uTour` cale le couchant de la photo sur le nôtre. */
export const CIEL_FLOU = `
  vec3 flouR(vec3 d, float l){ vec2 u = vec2(atan(-d.z, -d.x) * .15915494 + uTour, pow(clamp(asin(clamp(d.y, 0., 1.)) * .63662, .004, .99), .7142857)); vec3 c = textureLod(uFlou, u, l).rgb; return c * c * 9. * .62; }`;
export const soleil = uniforms.uSoleil.value;
const DECLARE = `
  uniform sampler2D uCiel; uniform vec4 uCadre; uniform float uCielActif; uniform sampler2D uFlou, uFace; uniform float uTour, uGrandSoir, uFaceN, uFaceActif; uniform vec4 uFaceA[3], uFaceB[3], uLueurO; uniform sampler2D uLueur;
  ${CIEL_FLOU}
  /** Façades du soir : ce que balcons, stores et corniches cachent de ciel, d'après leur vrai relief. */
  float faceR(vec3 p, vec3 n){
    if (uFaceActif < .5) return 1.;
    for (int i = 0; i < 3; i++) {
      vec4 A = uFaceA[i], B = uFaceB[i]; float s = dot(p.xz, A.xy) - A.z; if (s > A.w || s < -.7) continue;
      vec2 u = .5 + (vec2(dot(p.xz + n.xz * .25, vec2(A.y, -A.x)), p.y + n.y * .25 + .3) - B.xy) / B.zw; if (min(u.x, u.y) < 0. || max(u.x, u.y) > 1.) continue;
      vec2 h = textureLod(uFace, vec2(u.x, (clamp(u.y, .004, .996) + float(i)) / uFaceN), 0.).xy; return max(.2, (n.y < -.6 ? .62 : 1.) / ((1. + 2.6 * max(h.x - s - .04, 0.)) * (1. + 1.7 * max(h.y - s - .03, 0.)))); }
    return 1.; }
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
    if (uGrandSoir > .5) reflectedLight.indirectDiffuse *= vec3(.84, 1.02, 1.2); float aR = cielR(vMonde, ${n}); reflectedLight.indirectDiffuse *= aR; reflectedLight.indirectSpecular *= aR * aR;
    if (uFaceActif > .5) { float fR = faceR(vMonde, ${n}); reflectedLight.indirectDiffuse *= fR; reflectedLight.directDiffuse *= mix(.55, 1., fR); reflectedLight.indirectSpecular *= fR * fR; }
    // Le soir, lampes et vitrines éclairent aussi les murs, les étals et le visiteur, jusqu'à hauteur d'étage.
    if (uLueurO.w > .01 && uGrandSoir > .5) { vec2 cL = (vMonde.xz - uLueurO.xz) / 152. + .5; float hL = vMonde.y - uLueurO.y; if (hL < 8. && max(abs(cL.x - .5), abs(cL.y - .5)) < .497) reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .56, .22) * (textureLod(uLueur, cL, 0.).r * smoothstep(7., 2., hL) * mix(1., .6, smoothstep(.2, 1.2, hL)) * uLueurO.w); }
    ${extra}`)
    // Au grand soir, la brume prend la couleur du ciel dans chaque direction.
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>
    #ifdef USE_FOG
      if (uGrandSoir > .5) { vec3 vuR = vMonde - cameraPosition; float dR = length(vuR); if (dR > 35.) gl_FragColor.rgb = mix(gl_FragColor.rgb, flouR(vec3(vuR.x, abs(vuR.y) * .5 + dR * .03, vuR.z) / dR, 2.), (1. - exp(-dR * dR / 2.6e6)) * .8 + .1 * (1. - exp((35. - dR) / 300.))); }
    #endif`)
    .replace('#include <fog_fragment>', '#ifdef USE_FOG\n if (uGrandSoir < .5) {\n#include <fog_fragment>\n }\n#endif');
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
/** Façade à relever : direction qu'elle regarde, un point du nu du mur, hauteur du centre, largeur, hauteur et plus forte saillie, en local. */
export interface Face { cap: number; x: number; z: number; y: number; l: number; h: number; saillie?: number }
const avancee = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { base: { value: 0 }, vers: { value: new THREE.Vector2(0, 1) } }, vertexShader: hauteur.vertexShader.replace('varying float vY;', 'varying float vY; uniform vec2 vers;').replace('vY = p.y', 'vY = dot(p.xz, vers)'), fragmentShader: 'varying float vY; uniform float base; void main(){ gl_FragColor = vec4(vY - base, 0.0, 0.0, 1.0); }' });
let face: THREE.WebGLRenderTarget | undefined;
/** Relève de face le relief d'une à trois façades d'un lieu : balcons, stores et corniches s'ombrent ensuite d'eux-mêmes. `l` : largeur de l'image. */
export function releverFaces(renderer: THREE.WebGLRenderer, scene: THREE.Scene, groupe: THREE.Object3D, faces: Face[], l: number) {
  const H = Math.round(l * Math.max(...faces.map((f) => f.h / f.l))), n = faces.length, brut = new THREE.WebGLRenderTarget(l, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  if (face && (face.width !== l || face.height !== H * n)) { face.dispose(); face = undefined; }
  face ??= new THREE.WebGLRenderTarget(l, H * n, { type: THREE.HalfFloatType, depthBuffer: false });
  const { background, fog } = scene, cible = renderer.getRenderTarget(), ombres = renderer.shadowMap.needsUpdate, caches: THREE.Object3D[] = [];
  const cacher = (e: THREE.Object3D) => { let g = false, p = false; e.traverse((o) => { g ||= o === groupe; }); groupe.traverseAncestors((o) => { p ||= o === e; }); if (e.visible && !g && !p) { e.visible = false; caches.push(e); } };
  for (const e of scene.children) { cacher(e); if (e.visible) e.children.forEach(cacher); }
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: brut.texture }, m: { value: new THREE.Vector2() } }, vertexShader: flou.vertexShader, fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 m;
    float f(float e, float l){ float s = 0., k = 0.; for (int x = -4; x <= 4; x++) for (int y = -4; y <= 4; y++) { vec2 d = vec2(float(x), float(y)); float w = exp(-dot(d, d) * .14); s += max(textureLod(t, vUv + d * e * m, l).x, 0.) * w; k += w; } return s / k; }
    void main(){ gl_FragColor = vec4(f(.09, 0.), f(.42, 2.), 0., 1.); }` }), q = new FullScreenQuad(m);
  groupe.updateWorldMatrix(true, false); uniforms.uFaceA.value.forEach((v) => v.set(0, 1, 0, -1)); uniforms.uFaceN.value = n;
  faces.forEach((f, i) => {
    const s = f.saillie ?? 1.7, p = new THREE.Vector3(f.x, f.y, f.z).applyMatrix4(groupe.matrixWorld), d = new THREE.Vector3(Math.sin(f.cap), 0, Math.cos(f.cap)).transformDirection(groupe.matrixWorld), c = p.x * d.x + p.z * d.z;
    const cam = new THREE.OrthographicCamera(-f.l / 2, f.l / 2, f.h / 2, -f.h / 2, 0.02, 12 + s); cam.position.copy(p).addScaledVector(d, s + 0.05); cam.lookAt(p.clone().addScaledVector(d, -5)); cam.updateMatrixWorld();
    avancee.uniforms.base.value = c; avancee.uniforms.vers.value.set(d.x, d.z); scene.overrideMaterial = avancee; scene.background = null; scene.fog = null; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(brut); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = null;
    m.uniforms.m.value.set(1 / f.l, 1 / f.h); face!.viewport.set(0, i * H, l, H); face!.scissor.set(0, i * H, l, H); face!.scissorTest = true; renderer.setRenderTarget(face!); q.render(renderer);
    uniforms.uFaceA.value[i].set(d.x, d.z, c, s + 0.65); uniforms.uFaceB.value[i].set(p.x * d.z - p.z * d.x, p.y, f.l, f.h);
  });
  scene.background = background; scene.fog = fog; for (const e of caches) e.visible = true; renderer.shadowMap.needsUpdate = ombres;
  q.dispose(); m.dispose(); renderer.setRenderTarget(cible); brut.dispose(); uniforms.uFace.value = face.texture;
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
  else if (ranR == 0) { troR = posR.x < 128. ? vec4(75., 79., 117., 196.) : vec4(139., 79., 181., 196.); creuxR = .5; }
  vec3 nF = normalize(vMurR); vec3 dF = normalize(cross(vec3(0., 1., 0.), nF));
  if (creuxR > 0. && all(greaterThan(posR, troR.xy)) && all(lessThan(posR, troR.zw))) {
    vec3 vF = normalize(vMonde - cameraPosition); float face = max(-dot(vF, nF), .12);
    vec2 pas = vec2(dot(vF, dF), -vF.y) / face * creuxR, q = posR + pas; vec2 marge = max(max(troR.xy - q, q - troR.zw), 0.);
    if (max(marge.x, marge.y) > 0.) revR = 1.; else mapR += (q - posR) * vec2(1., -1.) / 1024.;
    vec2 fin = clamp(q, troR.xy, troR.zw), so = vec2(dot(uSoleil, dF), -uSoleil.y) / max(dot(uSoleil, nF), .08) * creuxR, w = fin + so;
    vec2 bord = max(max(troR.xy - w, w - troR.zw), 0.); ombR = smoothstep(0., 3., max(bord.x, bord.y));
  }`;

/** Fenêtres des immeubles de la ville, le soir : une vraie pièce derrière la vitre, ses rideaux, et le ciel dans le verre. Suppose `EMBRASURE` et `vitreR`. */
export const PIECE_VILLE = `
  if (uGrandSoir > .5 && ranR == 2 && colR == 3 && revR < .5 && all(greaterThan(posR, troR.xy)) && all(lessThan(posR, troR.zw))) vitreR = 1.;
  if (uGrandSoir > .5 && vitreR > .02 && creuxR > 0.) {
    float shopV = step(1.5, float(ranR)) * step(1.5, float(colR)), idV = vBaieR, actifV = max(shopV, step(.54, fract(idV * 7.31))); vec3 vV = normalize(vMonde - cameraPosition);
    vec2 tailleV = (troR.zw - troR.xy) * .0118, iciV = vec2(posR.x - troR.x, troR.w - posR.y) * .0118; vec3 dirV = vec3(dot(vV, dF), vV.y, max(-dot(vV, nF), .06));
    float DV = mix(3.5, 4.6, shopV), WV = 2. * DV * mix(.9004, 1.0355, shopV), casV = floor(fract(idV * 5.77) * mix(8., 6., shopV)); if (shopV > .5 && abs(casV - 2.) == 1.) casV = 4.; vec2 uvV = .5 + (iciV - .5 * tailleV + dirV.xy * DV / dirV.z) / vec2(WV, WV * .75);
    vec2 pliV = clamp(1. - abs(1. - mod(uvV, 2.)), .004, .996); vec4 caV = shopV > .5 ? vec4(mod(casV, 2.) * .5, .75 - floor(casV * .5) * .25, .5, .25) : vec4(mod(casV, 4.) * .25, .125 - floor(casV * .25) * .125, .25, .125);
    vec3 pieV = textureLod(uPieces, caV.xy + pliV * caV.zw, clamp(log2(length(vMonde - cameraPosition) * .09), 0., 5.)).rgb; pieV = min(mix(pieV, pieV * pieV * 1.7, .5), vec3(.75, .68, .56)); pieV = mix(pieV, vec3(dot(pieV, vec3(.35, .5, .15))), (1. - shopV) * .3);
    vec3 lampeV = vec3(1., .67 + fract(idV * 11.3) * .16, .34 + fract(idV * 23.7) * .26) * mix(.5 + fract(idV * 3.1) * .7, 1.35, shopV) * actifV;
    vec3 lumV = pieV * (lampeV + uNord * .2 * (1. - actifV)); float plV = .5 + .5 * sin(iciV.x * 36. + sin(iciV.x * 11.) * 1.6), ouvV = fract(idV * 13.7) * .5 * tailleV.x * .5, bdV = min(iciV.x, tailleV.x - iciV.x);
    float ridV = (1. - shopV) * smoothstep(.02, -.02, bdV - ouvV - .03 * plV), voiV = (1. - shopV) * step(.62, fract(idV * 31.1)) * .75;
    lumV = mix(lumV, lampeV * vec3(.5, .42, .31) * (.62 + .38 * plV) + uNord * .05, voiV); lumV = mix(lumV, vec3(.6, .47, .33) * (lampeV * (.24 + .3 * plV) + uNord * .12 * (.5 + .5 * plV)), ridV);
    vec3 rfV = reflect(vV, normalize(nF + dF * (idV - .5) * .05)); float feV = .13 + .5 * pow(1. - clamp(-dot(vV, nF), 0., 1.), 4.); vec3 ciV = flouR(rfV, 1.);
    lumV = lumV * (1. - feV) + mix(uNord * .22, mix(vec3(dot(ciV, vec3(.3, .5, .2))), min(ciV, vec3(1.1, .8, .72)), .55), smoothstep(-.04, .12, rfV.y)) * feV;
    soirV = lumV * mix(.4, 1., smoothstep(0., .35, tailleV.y - iciV.y)) * vitreR; diffuseColor.rgb *= 1. - vitreR;
  }`;
