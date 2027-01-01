import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { clamp, lerp, smoothstep } from '../core/math';
import type { Interior } from '../interiors/types';

interface Key { h: number; zenith: string; horizon: string; sun: string; sunI: number; ambI: number; ground: string }
const KEYS: Key[] = [
  { h: 0, zenith: '#060b1c', horizon: '#16223d', sun: '#8fa8d8', sunI: 0.7, ambI: 0.95, ground: '#1b2130' },
  { h: 5, zenith: '#0d1a3a', horizon: '#3c4668', sun: '#8fa8d8', sunI: 0.6, ambI: 0.9, ground: '#262a38' },
  { h: 6.4, zenith: '#33548c', horizon: '#eda06e', sun: '#ff9a55', sunI: 1.5, ambI: 0.8, ground: '#6b5443' },
  { h: 8.5, zenith: '#2f6cb8', horizon: '#c9d8df', sun: '#ffe2b4', sunI: 3.4, ambI: 1.15, ground: '#8d7a5c' },
  { h: 13, zenith: '#2467b8', horizon: '#bdd6e6', sun: '#fff3dc', sunI: 4, ambI: 1.3, ground: '#96835f' },
  { h: 16.5, zenith: '#2c68b0', horizon: '#dcd9c6', sun: '#ffdca4', sunI: 3.8, ambI: 1.15, ground: '#94795a' },
  { h: 18.3, zenith: '#33568f', horizon: '#f0b077', sun: '#ffab5e', sunI: 3.1, ambI: 0.95, ground: '#7a5c48' },
  { h: 19.4, zenith: '#2a3a70', horizon: '#dd7657', sun: '#ff7a45', sunI: 1.1, ambI: 0.75, ground: '#4d4048' },
  { h: 20.5, zenith: '#0f1a3c', horizon: '#443f66', sun: '#8fa8d8', sunI: 0.6, ambI: 0.9, ground: '#262a38' },
  { h: 24, zenith: '#060b1c', horizon: '#16223d', sun: '#8fa8d8', sunI: 0.7, ambI: 0.95, ground: '#1b2130' },
];

export class Sky {
  readonly sun = new THREE.DirectionalLight('#fff', 3);
  readonly hemi = new THREE.HemisphereLight('#fff', '#876', 1);
  readonly fog = new THREE.Fog('#fff', 250, 4600);
  readonly dir = new THREE.Vector3(0, 1, 0);
  night = 0;
  /** Lumière du mode réaliste : ciel et sol éclairent par leurs reflets, le soleil tranche davantage. */
  private vrai = false;
  /** Ciel photographié du soir, et part du tour qui cale son couchant sur le nôtre. */
  set photo(t: THREE.Texture | null) { if (t === this.u.photo.value) return; this.u.photo.value = t; this.u.avecPhoto.value = t ? 1 : 0; this.envHour = -99; }
  get tour() { return this.u.tour.value; }
  get avecPhoto() { return this.u.avecPhoto.value > 0; }
  /** Force du grand couchant, de 0 à 1 : ciel en feu et brume dorée. */
  soir = 0;
  /** Ciel limpide et soleil placé comme sur les images du lieu ; `null` : ciel et soleil de l'heure. */
  private limpide: [number, number] | null = null;
  set clair(c: [number, number] | null) { if (c === this.limpide) return; this.limpide = c; this.u.clair.value = c ? 1 : 0; this.envHour = this.nuagesA = -99; }
  set realiste(on: boolean) { if (on === this.vrai) return; this.vrai = on; this.envHour = -99; this.sun.shadow.radius = on ? 2.2 : 1; }
  /** Ambiance d'une scène fermée ; `null` à l'extérieur. */
  private clos: Interior['air'] | null = null;
  private readonly dome: THREE.Mesh;
  private readonly u;
  private envHour = -99;
  private env?: THREE.WebGLRenderTarget;

  constructor(private scene: THREE.Scene, private pmrem: THREE.PMREMGenerator, private renderer: THREE.WebGLRenderer, taille = 1024) {
    this.nuages = new THREE.WebGLRenderTarget(taille, taille, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false });
    this.u = {
      zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3() }, night: { value: 0 }, time: { value: 0 }, soir: { value: 0 }, nuages: { value: this.nuages.texture }, photo: { value: null as THREE.Texture | null }, avecPhoto: { value: 0 }, tour: { value: 0 }, clair: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `
        varying vec3 vDir; uniform vec3 zenith, horizon, sunCol, sunDir; uniform float night, time, soir; uniform sampler2D nuages, photo; uniform float avecPhoto, tour, clair;
        float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        void main(){
          vec3 d = normalize(vDir); float y = max(d.y, 0.0);
          if (avecPhoto * soir > .9) {
            float e = pow(clamp(asin(clamp(d.y, 0., 1.)) * .63662, 0., 1.), .7142857); vec3 c = texture2D(photo, vec2(atan(-d.z, -d.x) * .15915494 + tour, clamp(e, .002, .998))).rgb;
            gl_FragColor = vec4(c * c * 9. * .62 + (h2(gl_FragCoord.xy * .01) - .5) * .006, 1.);
          } else {
          vec3 col = mix(horizon, zenith, 1.0 - pow(1.0 - y, 3.2));
          float s = max(dot(d, sunDir), 0.0);
          // Grand couchant : or du côté du soleil, rose puis violet en montant.
          float face = dot(normalize(d.xz + 1e-4), normalize(sunDir.xz)) * .5 + .5;
          if (soir > 0.0) {
            vec3 bas = mix(vec3(.36, .16, .24), vec3(1.15, .36, .07), face * face), milieu = mix(vec3(.12, .085, .27), vec3(.46, .12, .16), face), haut = vec3(.018, .045, .19);
            col = mix(col, mix(mix(bas, milieu, smoothstep(.0, .24, y)), haut, smoothstep(.14, .66, y)), soir);
            col += sunCol * (pow(s, 5.0) * .1 + pow(s, 26.0) * .3) * soir;
          }
          col += sunCol * (pow(s, 6.0) * .16 + pow(s, 60.0) * .3) * (1.0 - night);
          col += sunCol * smoothstep(.99965, .9998, s) * mix(9.0, 1.4, night);
          if (d.y > 0.0) {
            // Nuages dessinés d'avance, vus en projection depuis le zénith ; ils tournent très lentement.
            vec2 e = d.xz / (1.0 + d.y); float a = time * .0012; vec2 dessin = texture2D(nuages, mat2(cos(a), sin(a), -sin(a), cos(a)) * e * .5 + .5).rg; float c = dessin.r;
            float m = smoothstep(mix(.5, .4, soir), mix(.82, .62, soir), c) * smoothstep(0.0, .16, d.y);
            float lit = dessin.g;
            vec3 cc = mix(mix(horizon, vec3(1.0), .55), sunCol, .3) * mix(1.12, .1, night);
            cc *= 1.0 - smoothstep(.45, .95, lit) * .38;
            // Nuages éclairés par-dessous : bords ardents, cœur mauve.
            cc = mix(cc, mix(mix(vec3(.85, .22, .27), vec3(1.6, .5, .15), face * face), vec3(.2, .12, .24), smoothstep(.34, .78, lit)), soir);
            col = mix(col, cc, m * mix(.8, .42, clair));
            vec2 g = d.xz / (d.y + .4) * 130.0; float st = h2(floor(g));
            col += step(.9965, st) * night * smoothstep(.45, .0, length(fract(g) - .5)) * (1.0 - m) * smoothstep(.02, .3, d.y);
          }
          gl_FragColor = vec4(col, 1.0); }
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 10;
    scene.add(this.dome, this.sun, this.sun.target, this.hemi);
    scene.fog = this.fog;
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.06;
  }

  /** Forme et éclairage des nuages : un calcul lourd, fait une fois par heure de jeu au lieu de chaque image. */
  private readonly nuages: THREE.WebGLRenderTarget; private nuagesA = -99;
  private readonly peintre = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { sunDir: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 sunDir;
      float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*n2(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return s; }
      void main(){ vec2 e = vUv * 2.0 - 1.0; float k = min(dot(e, e), 1.0); vec3 d = vec3(2.0 * e.x, 1.0 - k, 2.0 * e.y) / (1.0 + k);
        vec2 p = d.xz / (d.y + .16) * 1.25; float t = fb(p * 1.7) * .6; gl_FragColor = vec4(fb(p + t), fb(p + sunDir.xz * .16 + t), 0.0, 1.0); }` }));
  private peindre(heure: number) {
    if (Math.abs(heure - this.nuagesA) < 1) return; this.nuagesA = heure;
    const avant = this.renderer.getRenderTarget(); (this.peintre.material as THREE.ShaderMaterial).uniforms.sunDir.value.copy(this.dir);
    this.renderer.setRenderTarget(this.nuages); this.peintre.render(this.renderer); this.renderer.setRenderTarget(avant);
  }

  private recul = 300;
  private brume: [number, number] = [250, 4600];
  /** Éloigne la brume pour la vue aérienne ; sans argument, revient au réglage du sol. */
  setHaze(pres = 250, loin = 4600) { this.brume = [pres, loin]; [this.fog.near, this.fog.far] = this.brume; }

  setShadow(size: number, half: number, recul = 300) {
    this.recul = recul;
    this.sun.shadow.normalBias = half > 200 ? 0.6 : 0.06;
    const s = this.sun.shadow, c = s.camera;
    this.sun.castShadow = size > 0;
    if (!size) return;
    if (s.mapSize.x !== size) { s.mapSize.set(size, size); s.map?.dispose(); s.map = null; }
    c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = recul * 2 + 20;
    c.updateProjectionMatrix();
  }

  /** Image des alentours captée sur place : le sol éclairé et les façades renvoient ainsi leur couleur dans les ombres. */
  private captee: THREE.Texture | null = null;
  get ciel() { return this.env?.texture ?? null; }
  set alentours(t: THREE.Texture | null) { this.captee = t; if (t || this.env) this.scene.environment = t ?? this.env!.texture; }
  private get reflets() { return this.vrai ? 0.95 : 0.28; }
  setIndoor(a: Interior['air'] | null) {
    this.clos = a;
    this.dome.visible = this.sun.visible = !a;
    this.fog.near = a?.pres ?? this.brume[0]; this.fog.far = a?.loin ?? this.brume[1];
    this.scene.environmentIntensity = a?.reflets ?? this.reflets;
  }

  update(hour: number, focus: THREE.Vector3, elapsed: number) {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = clamp((hour - a.h) / (b.h - a.h), 0, 1);
    const mix = (out: THREE.Color, k: 'zenith' | 'horizon' | 'sun' | 'ground') => out.set(a[k]).lerp(new THREE.Color(b[k]), t);
    mix(this.u.zenith.value, 'zenith'); mix(this.u.horizon.value, 'horizon'); mix(this.u.sunCol.value, 'sun');
    if (this.limpide && !this.clos) { this.u.zenith.value.lerp(new THREE.Color('#1d5cae'), 0.6); this.u.horizon.value.lerp(new THREE.Color('#a8cbe6'), 0.8); this.u.sunCol.value.lerp(new THREE.Color('#fff0d6'), 0.55); }
    this.sun.color.copy(this.u.sunCol.value);
    this.sun.intensity = lerp(a.sunI, b.sunI, t);
    this.hemi.color.copy(this.u.zenith.value).lerp(this.u.horizon.value, 0.55);
    mix(this.hemi.groundColor, 'ground');
    this.hemi.intensity = lerp(a.ambI, b.ambI, t) * 0.72;
    if (this.vrai) { this.hemi.intensity *= lerp(0.1, 0.75, this.night); this.sun.intensity *= lerp(1.75, 1, this.night); }
    this.sun.shadow.normalBias = this.sun.shadow.camera.right > 200 ? 0.6 : this.soir && this.u.photo.value ? 0.16 : 0.06;
    this.fog.color.copy(this.u.horizon.value).lerp(this.u.zenith.value, 0.12);
    const f = this.u.soir.value = this.clos ? 0 : this.soir;
    if (f) {
      this.fog.color.lerp(new THREE.Color(0.46, 0.2, 0.13), f); this.fog.near = lerp(this.brume[0], 30, f); this.fog.far = lerp(this.brume[1], 1500, f);
      this.hemi.color.lerp(new THREE.Color(0.32, 0.31, 0.5), f * 0.8); this.hemi.intensity *= 1 + f * 0.6; this.sun.color.lerp(new THREE.Color(1, 0.47, 0.2), f * 0.6); this.sun.intensity *= 1 + f * 0.5;
    } else if (!this.clos) [this.fog.near, this.fog.far] = this.brume;
    this.night = this.u.night.value = 1 - smoothstep(5.2, 6.6, hour) * (1 - smoothstep(19.3, 20.4, hour));

    // Lever à l'est, midi au sud, coucher à l'ouest-nord-ouest ; la nuit, une lune fixe.
    const dayT = (hour - 5.8) / (19.9 - 5.8);
    if (dayT > 0 && dayT < 1) {
      const az = this.limpide?.[0] ?? lerp(-0.15, Math.PI + 0.42, dayT), el = this.limpide?.[1] ?? Math.sin(dayT * Math.PI) * 1.12 + 0.02;
      this.dir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      this.sun.intensity *= smoothstep(0, 0.035, Math.min(dayT, 1 - dayT)) * 0.9 + 0.1;
    } else this.dir.set(-0.45, 0.62, -0.5).normalize();
    if (f && this.u.photo.value) { this.dir.y = 0.24; this.dir.normalize(); this.sun.color.setRGB(1, 0.56, 0.27); this.sun.intensity = 6.6; this.hemi.intensity = 0.1; this.u.tour.value = 0.668 - Math.atan2(-this.dir.z, -this.dir.x) / (2 * Math.PI); }
    this.u.sunDir.value.copy(this.dir);
    this.u.time.value = elapsed; if (!this.clos) this.peindre(hour);

    // Ombres stables : le cadre suit le joueur par pas d'un texel.
    const cam = this.sun.shadow.camera, texel = (cam.right - cam.left) / this.sun.shadow.mapSize.x;
    const right = new THREE.Vector3(0, 1, 0).cross(this.dir).normalize(), up = this.dir.clone().cross(right);
    const r = Math.round(focus.dot(right) / texel) * texel, u = Math.round(focus.dot(up) / texel) * texel;
    const p = right.multiplyScalar(r).addScaledVector(up, u).addScaledVector(this.dir, focus.dot(this.dir));
    this.sun.target.position.copy(p);
    this.sun.position.copy(p).addScaledVector(this.dir, this.recul);

    if (this.clos) { this.fog.color.set(this.clos.brume); this.hemi.color.set(this.clos.ciel); this.hemi.groundColor.set(this.clos.sol); this.hemi.intensity = this.clos.force; return; }
    if (Math.abs(hour - this.envHour) > 1) {
      this.envHour = hour;
      const s = new THREE.Scene();
      s.add(new THREE.Mesh(this.dome.geometry, this.dome.material));
      if (this.vrai) { const sol = new THREE.Mesh(new THREE.CircleGeometry(0.98, 24).rotateX(-Math.PI / 2).translate(0, -0.04, 0), new THREE.MeshBasicMaterial({ color: this.hemi.groundColor.clone().multiplyScalar(1 - this.night * 0.7) })); s.add(sol); }
      const next = this.pmrem.fromScene(s, 0, 0.1, 10);
      this.scene.environment = this.captee ?? next.texture;
      this.scene.environmentIntensity = this.reflets;
      this.env?.dispose();
      this.env = next;
    }
  }
}
