import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, rng, smoothstep } from '../core/math';
import type { Level } from '../core/quality';
import { canvasTex } from './soir-dessins';
import { CIEL_FLOU, soirU } from './ambiance';
import { bruit } from './realiste';

/** Fenêtre ou vitrine qui peut s'éclairer : repère de la façade, centre, taille. */
export interface Fenetre { m: THREE.Matrix4; x: number; y: number; z: number; l: number; h: number; vitrine: boolean }
/** Ce qu'un lieu fournit à l'ambiance du soir, en coordonnées locales. */
export interface DecorSoir {
  fenetres: Fenetre[];
  /** Têtes des lampadaires. */
  lampes: [number, number, number][];
  /** Feux lointains du port et des navires : position, puis teinte (0 : blanc chaud, 1 : rouge, 2 : vert). */
  feux?: [number, number, number, number][];
  /** Hauteur du sol, et zones où le vent a laissé des feuilles : x0, z0, x1, z1. */
  /** Rangée de façades au nord : centre x et y, largeur, hauteur, puis nu du mur en z. */
  face?: [number, number, number, number, number];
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

/** Photos du soir : ciel, pièces, et lumière moyenne reçue par le sol et par une façade au nord. */
export interface PhotosSoir { ciel: THREE.Texture; pieces: THREE.Texture; flou: THREE.Texture; sol: THREE.Color; nord: THREE.Color }
let chargees: Promise<PhotosSoir> | undefined;
export function photosSoir(level: Level) {
  const url = (n: string) => `${import.meta.env.BASE_URL}matieres/${n}.webp`, pc = level === 'haute', l = new THREE.TextureLoader();
  return (chargees ??= Promise.all([l.loadAsync(url(`the_sky_is_on_fire-soir-${pc ? 8192 : 4096}`)), l.loadAsync(url(`pieces-soir-${pc ? 2048 : 1024}`))]).then(([ciel, pieces]) => {
    ciel.wrapS = THREE.RepeatWrapping; ciel.generateMipmaps = false; ciel.minFilter = THREE.LinearFilter; pieces.colorSpace = THREE.SRGBColorSpace; pieces.anisotropy = pc ? 8 : 2;
    // Copie très adoucie, et mesure de la lumière qu'elle donne.
    const L = 256, H = 48, c = Object.assign(document.createElement('canvas'), { width: L, height: H }), x = c.getContext('2d', { willReadFrequently: true })!, i = ciel.image as HTMLImageElement; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, L, H);
    const flou = new THREE.CanvasTexture(c); flou.wrapS = THREE.RepeatWrapping; flou.minFilter = THREE.LinearMipmapLinearFilter;
    const d = x.getImageData(0, 0, L, H).data, sol = new THREE.Color(0, 0, 0), nord = new THREE.Color(0, 0, 0); let ks = 0, kn = 0;
    for (let y = 0; y < H; y++) for (let X = 0; X < L; X++) { const e = (Math.PI / 2) * (1 - (y + 0.5) / H) ** 1.4, de = 1.4 * (1 - (y + 0.5) / H) ** 0.4, a = ((X + 0.5) / L - 0.63) * 2 * Math.PI, o = Math.cos(e) * de, v = [0, 1, 2].map((q) => (d[(y * L + X) * 4 + q] / 255) ** 2 * 9 * 0.62), s = Math.sin(e) * o, n = Math.max(0, Math.sin(a) * Math.cos(e)) * o; ks += s; kn += n; sol.r += v[0] * s; sol.g += v[1] * s; sol.b += v[2] * s; nord.r += v[0] * n; nord.g += v[1] * n; nord.b += v[2] * n; }
    return { ciel, pieces, flou, sol: sol.multiplyScalar(1 / ks), nord: nord.multiplyScalar(1 / kn) };
  }).catch((e) => { chargees = undefined; throw e; }));
}

/** Mer au couchant : le ciel photographié s'y reflète, brisé par la houle. */
function merSoir() {
  return new THREE.ShaderMaterial({ uniforms: { ...soirU, uBruit: { value: bruit() }, uTemps: temps }, vertexShader: 'varying vec3 vW; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 vW; uniform sampler2D uFlou, uBruit; uniform float uTour, uTemps;\n${CIEL_FLOU}
    vec2 vague(vec2 p, float e, vec2 v){ return texture2D(uBruit, p / e + v * uTemps).rg - .5; }
    void main(){ vec3 vu = vW - cameraPosition; float d = length(vu); vu /= d; vec2 p = vW.xz;
      vec2 s = vague(p, 6., vec2(.03, .02)) * .55 + vague(p.yx, 21., vec2(-.012, .015)) * .85 + vague(p + p.yx * .3, 120., vec2(.003, .002)) * .55 + vague(p, 700., vec2(.0006, 0.)) * .5;
      vec3 n = normalize(vec3(s.x * .55, 1., s.y * .55)), r = reflect(vu, n); r.y = abs(r.y) + .05; float f = .03 + .97 * pow(1. - max(-dot(vu, n), 0.), 4.);
      vec3 fond = vec3(.012, .035, .052) + vec3(.02, .035, .04) * smoothstep(-.1, .5, s.x + s.y); vec3 c = mix(fond, flouR(normalize(r), 1.) * vec3(.82, .8, .84), min(f, .92) * (.72 + .5 * (s.x + s.y)));
      c = mix(c, flouR(vec3(vu.x, .03, vu.z), 2.), (1. - exp(-d / 5200.)) * .8); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
const temps = { value: 0 };

/** Ambiance du soir d'un lieu : fenêtres et lampadaires allumés, feuilles au sol. */
export class Soir {
  private readonly objets = new THREE.Group();
  private readonly u = { uAmbiance: { value: new THREE.Color() }, uLampe: { value: 0 }, uOrigine: { value: new THREE.Vector3() }, uRang: { value: new THREE.Vector4() }, uTaches: { value: canvasTex('taches') } };
  private readonly feux = new THREE.Group();
  private readonly mates = new Map<THREE.Material, THREE.Material>();
  private echanges: [THREE.Mesh, THREE.Material][] = [];
  private readonly vitres: THREE.MeshBasicMaterial; private readonly halos: THREE.PointsMaterial; private readonly pied: THREE.Mesh;

  constructor(private readonly groupe: THREE.Group, private readonly d: DecorSoir, private readonly level: Level, readonly photos: PhotosSoir) {
    this.objets.name = 'realiste';
    groupe.updateMatrixWorld(true); this.u.uOrigine.value.set(0, d.sol, 0).applyMatrix4(groupe.matrixWorld); this.u.uRang.value.set(...d.rang, d.vitrines);
    const r = rng(1911);
    // Derrière chaque vitre, la photo d'une vraie pièce, en retrait : elle glisse quand on marche. Près d'une fenêtre sur deux est allumée, et toutes les vitrines ouvertes.
    const geos = d.fenetres.map((f, i) => {
      const g = new THREE.PlaneGeometry(f.l, f.h).translate(f.x, f.y, f.z).applyMatrix4(f.m), allume = f.vitrine || r() < 0.44, k = f.vitrine ? (i * 5 + Math.floor(r() * 2)) % 6 : 6 + Math.floor(r() * 8), v = allume ? (f.vitrine ? 1.25 + r() * 0.35 : 0.55 + r() * 0.75) : 0;
      const c = f.vitrine ? new THREE.Color(1, 0.86 + r() * 0.1, 0.66 + r() * 0.24) : new THREE.Color(1, 0.72 + r() * 0.16, 0.42 + r() * 0.3), a = new THREE.Vector3().setFromMatrixColumn(f.m, 0).normalize(), plein = (v4: number[]) => new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => v4), v4.length);
      g.setAttribute('color', plein(c.multiplyScalar(v).toArray())); g.setAttribute('aCase', plein([k, f.vitrine ? 1 : 0, r(), r()])); g.setAttribute('aPiece', plein([f.l, f.h, r()])); g.setAttribute('aAxe', plein(a.toArray())); return g;
    });
    this.vitres = new THREE.MeshBasicMaterial({ map: photos.pieces, vertexColors: true, fog: false });
    this.vitres.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, soirU, { uNord: { value: photos.nord } });
      s.vertexShader = 'attribute vec4 aCase; attribute vec3 aPiece, aAxe; varying vec4 vCaseS; varying vec2 vUnS; varying vec3 vPieceS, vAxeS, vLieuS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vUnS = uv; vCaseS = aCase; vPieceS = aPiece; vAxeS = mat3(modelMatrix) * aAxe; vLieuS = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = `varying vec4 vCaseS; varying vec2 vUnS; varying vec3 vPieceS, vAxeS, vLieuS; uniform sampler2D uFlou; uniform float uTour; uniform vec3 uNord;\n${CIEL_FLOU}\n` + s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `{
        vec3 axe = normalize(vAxeS), nor = cross(axe, vec3(0., 1., 0.)), vue = normalize(vLieuS - cameraPosition); float cas = floor(vCaseS.x + .5), shop = step(.5, vCaseS.y);
        vec2 taille = vPieceS.xy, ici = vUnS * taille, bord = min(ici, taille - ici); vec3 dir = vec3(dot(vue, axe), vue.y, max(-dot(vue, nor), .06));
        // La pièce : photo tendue au fond, répétée en miroir au-delà de ses bords.
        float D = mix(3.5, 4.6, shop), W = 2. * D * mix(.9004, 1.0355, shop); vec2 uvP = .5 + (ici - .5 * taille + dir.xy * D / dir.z) / vec2(W, W * .75);
        vec2 pli = 1. - abs(1. - mod(uvP, 2.)); pli = clamp(pli, .004, .996); vec4 ca = cas < 5.5 ? vec4(mod(cas, 2.) * .5, .75 - floor(cas * .5) * .25, .5, .25) : vec4(mod(cas - 6., 4.) * .25, .125 - floor((cas - 6.) * .25) * .125, .25, .125);
        vec3 piece = textureGrad(map, ca.xy + pli * ca.zw, dFdx(uvP) * ca.zw, dFdy(uvP) * ca.zw).rgb; piece = mix(piece, piece * piece * 1.7, .5); piece = min(piece, vec3(.75, .68, .56) + piece * .12);
        piece = mix(piece, vec3(dot(piece, vec3(.35, .5, .15))), (1. - shop) * .38);
        vec3 allume = vColor.rgb; float actif = step(.001, vColor.r);
        vec3 lum = piece * (allume + uNord * .2 * (1. - actif)); float haut = taille.y - ici.y;
        // Lampes du plafond de la boutique, et vitrine plus claire en haut.
        lum *= 1. + shop * .5 * smoothstep(1.2, 0., haut);
        // Rideaux et voilages des logements : plis souples, traversés par la lumière de la pièce.
        float pf = ici.x * 34. + sin(ici.x * 11. + vPieceS.z * 9.) * 1.6, plis = .5 + .5 * sin(pf), ouvre = vCaseS.z * .62 * taille.x * .5 * step(.25, vCaseS.w); float rid = (1. - shop) * (vCaseS.w > .86 ? 1. : smoothstep(.02, -.02, bord.x - ouvre - .03 * plis));
        vec3 etoffe = mix(vec3(.62, .5, .36), mix(vec3(.6, .33, .2), vec3(.5, .52, .5), step(.5, fract(vPieceS.z * 7.))), step(.45, fract(vPieceS.z * 3.)));
        vec3 tissu = etoffe * (allume * (.24 + .3 * plis) * (.75 + .35 * smoothstep(0., taille.y, ici.y)) + uNord * .12 * (.5 + .5 * plis)); float voil = (1. - shop) * step(.6, fract(vCaseS.w * 5.)) * .7;
        lum = mix(lum, allume * vec3(.5, .42, .31) * (.62 + .38 * plis) + uNord * .05, voil); lum = mix(lum, tissu, rid);
        // Le verre : ciel et rue reflétés, d'autant plus que le regard rase la façade ; jamais éblouissant.
        vec3 N = normalize(nor + axe * (vPieceS.z - .5) * .05 + vec3(0., (vCaseS.z - .5) * .04, 0.)), R = reflect(vue, N); float F = .13 + .5 * pow(1. - clamp(-dot(vue, N), 0., 1.), 4.);
        vec3 refl = mix(uNord * .22, mix(vec3(dot(flouR(R, 1.), vec3(.3, .5, .2))), min(flouR(R, 1.), vec3(1.1, .8, .72)), .55), smoothstep(-.04, .12, R.y)); lum = lum * (1. - F) + refl * F + uNord * .012;
        // Volet roulant plus ou moins baissé.
        float vo = (1. - shop) * step(.36, vCaseS.z) * (actif > .5 ? vCaseS.w * .55 : .25 + vCaseS.w * .8) * taille.y, lame = fract(ici.y / .058); vec3 pvc = mix(vec3(.62, .58, .5), mix(vec3(.42, .43, .42), vec3(.36, .42, .4), step(.66, vPieceS.z)), step(.4, vPieceS.z));
        float baisse = step(haut, vo); lum = mix(lum, pvc * uNord * (.3 + .42 * smoothstep(0., .5, lame) - .3 * smoothstep(.82, 1., lame)) * (1. - .25 * smoothstep(.06, 0., haut - vo + .06)), baisse); lum *= mix(1., .45, (1. - baisse) * smoothstep(.22, 0., haut - vo) * (1. - shop));
        // Cadre d'aluminium, et ombre du tableau.
        float cad = mix(.05, .035, shop), c2 = min(bord.x, bord.y); vec3 alu = mix(vec3(.7, .68, .63), vec3(.09, .075, .07), max(shop, step(.8, fract(vPieceS.z * 13.)))); lum = mix(lum, alu * uNord * (.34 + .2 * smoothstep(0., cad, c2)), smoothstep(cad, cad - .012, c2));
        lum *= mix(.35, 1., smoothstep(0., .34, haut)) * mix(.75, 1., smoothstep(0., .12, bord.x));
        diffuseColor.rgb = lum; }`);
    };
    this.vitres.customProgramCacheKey = () => 'pieces-photo';
    this.objets.add(new THREE.Mesh(mergeGeometries(geos), this.vitres));
    // Halo de chaque lampe, visible aussi sur les appareils sans effet de lumière diffuse.
    this.halos = new THREE.PointsMaterial({ map: canvasTex('halo'), color: '#ffb765', size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(d.lampes.flat(), 3)), this.halos); pts.renderOrder = 11; this.objets.add(pts);
    if (d.feux) { const T = [[1, 0.74, 0.42], [1, 0.16, 0.08], [0.2, 1, 0.45]], g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(d.feux.flatMap((f) => f.slice(0, 3)), 3)).setAttribute('color', new THREE.Float32BufferAttribute(d.feux.flatMap((f) => T[f[3]]), 3)), o = new THREE.Points(g, new THREE.PointsMaterial({ map: canvasTex('halo'), vertexColors: true, size: 5.5, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); o.renderOrder = 11; this.feux.add(o); }
    this.objets.add(this.feux);
    // Ombre douce au pied des choses : c'est elle qui les pose au sol.
    const ombres = new THREE.Mesh(mergeGeometries(d.ombres.map(([x, z, l, p]) => new THREE.PlaneGeometry(l, p).rotateX(-Math.PI / 2).translate(x, d.sol + 0.05, z))), new THREE.MeshBasicMaterial({ map: canvasTex('contact'), transparent: true, opacity: level === 'haute' ? 1 : 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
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
    const m = new THREE.MeshLambertMaterial({ color: de.color, map: de.map, normalMap: this.level === 'haute' ? de.normalMap : null, normalScale: de.normalScale, vertexColors: de.vertexColors, side: de.side, transparent: de.transparent, depthWrite: de.depthWrite, polygonOffset: de.polygonOffset, polygonOffsetFactor: de.polygonOffsetFactor, polygonOffsetUnits: de.polygonOffsetUnits });
    m.onBeforeCompile = (s, r) => {
      de.onBeforeCompile(s, r); Object.assign(s.uniforms, this.u);
      s.fragmentShader = 'uniform float uLampe; uniform vec3 uOrigine, uAmbiance; uniform vec4 uRang; uniform sampler2D uTaches;\n' + s.fragmentShader
        .replace('#include <lights_fragment_begin>', `{ vec2 usS = vMonde.xz; diffuseColor.rgb *= 1. - .85 * texture2D(uTaches, usS * .083).r - .55 * ${this.level === 'haute' ? 'texture2D(uTaches, usS.yx * .19 + .3).g' : 'texture2D(uTaches, usS * .083).g'}; }\n #include <lights_fragment_begin>`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * uAmbiance;')
        .replace('#include <opaque_fragment>', `{ vec3 lS = vMonde - uOrigine; vec2 dS = vec2(mod(lS.x - uRang.x + uRang.y * .5, uRang.y) - uRang.y * .5, lS.z - uRang.z);
            float lueurS = exp(-dot(dS * vec2(1., .7), dS * vec2(1., .7)) / 13.) + .75 * exp(-abs(uRang.w - lS.z) / 2.6);
            outgoingLight += diffuseColor.rgb * vec3(1., .56, .22) * lueurS * uLampe * 2.4; }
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
  poser(monde: THREE.Object3D, sols: Set<THREE.Material>, vitres: Set<THREE.Material>, mer?: THREE.Material) {
    soirU.uFlou.value = this.photos.flou; soirU.uGrandSoir.value = 1; soirU.uFaceActif.value = soirU.uFace.value ? 1 : 0;
    if (this.objets.visible) return;
    if (mer) { this.eau ??= merSoir(); monde.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === mer) { this.echanges.push([m, mer as THREE.MeshStandardMaterial]); m.material = this.eau!; } }); }
    if (!this.objets.parent) this.groupe.add(this.objets);
    this.objets.visible = true;
    monde.traverse((o) => { const m = o as THREE.Mesh, de = m.material as THREE.MeshStandardMaterial; if (m.isMesh && (sols.has(de) || vitres.has(de))) { this.echanges.push([m, de]); m.material = sols.has(de) ? this.matifier(de) : this.eteindre(de); } });
  }
  private eau?: THREE.ShaderMaterial;
  /** Rend au lieu ses matières. */
  retirer() { soirU.uGrandSoir.value = soirU.uFaceActif.value = 0; for (const [m, de] of this.echanges) m.material = de; this.echanges = []; this.objets.visible = false; }

  regler(heure: number, pieds: THREE.Vector3, tour = 0, t = 0) {
    const c = couchant(heure), l = lampes(heure), jour = smoothstep(5.5, 8, heure) * (1 - smoothstep(16.5, 20.4, heure));
    this.u.uAmbiance.value.setRGB(0.05 + jour * 0.62, 0.065 + jour * 0.66, 0.1 + jour * 0.72).lerp(this.photos.sol, c); soirU.uTour.value = tour; temps.value = t; this.u.uLampe.value = l;
    this.vitres.color.setScalar(l * 1.1); this.halos.opacity = clamp(l, 0, 1) * 0.75; this.objets.children[0].visible = this.objets.children[1].visible = this.feux.visible = l > 0.02;
    this.objets.worldToLocal(this.pied.position.copy(pieds)); this.pied.position.y += 0.015;
    return { couchant: c, lampes: l };
  }

}
