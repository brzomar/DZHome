import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, rng, smoothstep } from '../core/math';
import type { Level } from '../core/quality';
import { canvasTex } from './soir-dessins';
import { CIEL_FLOU, soirU, type Face } from './ambiance';
import { boutique, PORTEE, releverLieu, type Alentours, type Releve, type Vitrage } from './soir-auto';
import { bruit } from './realiste';
import { Boutiques, type Ouverture } from './boutiques';
import type { Pack } from './denrees';

/** Fenêtre ou vitrine qui peut s'éclairer : repère de la façade, centre, taille. */
export interface Fenetre { m: THREE.Matrix4; x: number; y: number; z: number; l: number; h: number; vitrine: boolean }
/** Ce qu'un lieu fournit à l'ambiance du soir, en coordonnées locales. */
export interface DecorSoir {
  /** Hauteur du sol jonché de feuilles, au-dessus du terrain. */
  feuillesY?: number;
  /** Sans cette liste, vitres, lampes et ombres au sol sont relevées sur le monument lui-même. */
  fenetres?: Fenetre[];
  /** Fenêtres sans photo de pièce : lumière chaude et voilages seulement (lieux de culte, bâtiments publics). */
  sobre?: boolean;
  /** Commerces connus : x, z et genre ; les autres boutiques en reçoivent un au hasard, dans `genres` s'il est donné. */
  commerces?: [number, number, number][]; genres?: number[]; /** Boutiques sans vitre, ouvertes sur la rue. */ ouvertes?: boolean;
  /** Têtes des lampadaires. */
  lampes?: [number, number, number][];
  /** Feux lointains du port et des navires : position, puis teinte (0 : blanc chaud, 1 : rouge, 2 : vert). */
  feux?: [number, number, number, number][];
  /** Hauteur du perron, quand les lampes éclairent surtout l'étage du porche. */
  perron?: number;
  /** Façades dont le relief s'ombre de lui-même, trois au plus. */
  faces?: Face[];
  /** Hauteur du sol, et zones où le vent a laissé des feuilles : x0, z0, x1, z1. */
  sol: number; feuilles: [number, number, number, number][];
  /** Ombres de contact : x, z, largeur, profondeur. */
  ombres?: [number, number, number, number][];
  /** Rangée de lampadaires : premier x, pas, z ; et ligne des vitrines, pour leur lueur au sol. */
  rang?: [number, number, number]; vitrines?: number;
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
  private readonly u = { uAmbiance: { value: new THREE.Color() }, uLampe: { value: 0 }, uOrigine: { value: new THREE.Vector3() }, uRang: { value: new THREE.Vector4() }, uTaches: { value: canvasTex('taches') }, uSolCarte: { value: null as THREE.Texture | null } };
  /** Relevé automatique du monument, quand le lieu n'a pas décrit ses fenêtres. */
  private readonly auto?: Releve;
  private readonly feux = new THREE.Group();
  private readonly mates = new Map<THREE.Material, THREE.Material>();
  private echanges: [THREE.Mesh, THREE.Material][] = [];
  private readonly vitres: THREE.MeshBasicMaterial; private readonly halos: THREE.PointsMaterial; private readonly pied: THREE.Mesh;

  constructor(private readonly groupe: THREE.Group, private readonly d: DecorSoir, private readonly level: Level, readonly photos: PhotosSoir, private readonly alentours: Alentours, pack?: Pack) {
    this.objets.name = 'realiste';
    groupe.updateMatrixWorld(true); this.u.uOrigine.value.set(0, d.sol, 0).applyMatrix4(groupe.matrixWorld); if (d.rang) this.u.uRang.value.set(...d.rang, d.vitrines ?? 0);
    if (!d.fenetres) { this.auto = releverLieu(groupe, alentours, level); this.u.uSolCarte.value = this.auto.carte; }
    const r = rng(1911);
    if (pack && !d.sobre) { const l = this.ouvrir(); if (l.length) { this.boutiques = new Boutiques(pack, l); this.objets.add(this.boutiques.groupe); } }
    // Derrière chaque vitre, la photo d'une vraie pièce, en retrait : elle glisse quand on marche. Près d'une fenêtre sur deux est allumée, et toutes les vitrines ouvertes.
    const geos = this.auto ? this.auto.vitrages.map((e) => this.vitre(e, r)) : d.fenetres!.map((f, i) => {
      const g = new THREE.PlaneGeometry(f.l, f.h).translate(f.x, f.y, f.z).applyMatrix4(f.m), allume = f.vitrine || r() < 0.44, k = f.vitrine ? (this.boutiques && f.l > 1.4 ? -1 : (i * 5 + Math.floor(r() * 2)) % 6) : 6 + Math.floor(r() * 8), v = allume ? (f.vitrine ? 1.25 + r() * 0.35 : 0.55 + r() * 0.75) : 0;
      const c = f.vitrine ? new THREE.Color(1, 0.86 + r() * 0.1, 0.66 + r() * 0.24) : new THREE.Color(1, 0.72 + r() * 0.16, 0.42 + r() * 0.3), a = new THREE.Vector3().setFromMatrixColumn(f.m, 0).normalize(), plein = (v4: number[]) => new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => v4), v4.length);
      g.setAttribute('color', plein(c.multiplyScalar(v).toArray())); g.setAttribute('aCase', plein([k, f.vitrine ? 1 : 0, r(), r()])); g.setAttribute('aPiece', plein([f.l, f.h, r()])); g.setAttribute('aAxe', plein(a.toArray())); return g;
    });
    if (!geos.length) geos.push(this.vitre({ pos: [0, -99, 0, 0, -99, 0, 0, -99, 0], uv: [0, 0, 0, 0, 0, 0], l: 1, h: 1, axe: new THREE.Vector3(1, 0, 0), y: -99, vitrail: false }, r));
    this.vitres = new THREE.MeshBasicMaterial({ map: photos.pieces, vertexColors: true, fog: false });
    this.vitres.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, soirU, { uNord: { value: photos.nord } });
      s.vertexShader = 'attribute vec4 aCase; attribute vec3 aPiece, aAxe; varying vec4 vCaseS; varying vec2 vUnS; varying vec3 vPieceS, vAxeS, vLieuS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vUnS = uv; vCaseS = aCase; vPieceS = aPiece; vAxeS = mat3(modelMatrix) * aAxe; vLieuS = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = `varying vec4 vCaseS; varying vec2 vUnS; varying vec3 vPieceS, vAxeS, vLieuS; uniform sampler2D uFlou; uniform float uTour; uniform vec3 uNord;\n${CIEL_FLOU}\n` + s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `{
        vec3 axe = normalize(vAxeS), nor = cross(axe, vec3(0., 1., 0.)), vue = normalize(vLieuS - cameraPosition); float cas = floor(vCaseS.x + .5), nu = step(1.5, vCaseS.y), shop = step(.5, vCaseS.y - nu * 2.), vitrail = step(cas, -1.5), sobre = step(cas, -.5) * (1. - vitrail);
        vec2 taille = vPieceS.xy, ici = vUnS * taille, bord = min(ici, taille - ici); vec3 dir = vec3(dot(vue, axe), vue.y, max(-dot(vue, nor), .06));
        // La pièce : photo tendue au fond, répétée en miroir au-delà de ses bords.
        float D = mix(3.5, 4.6, shop), W = 2. * D * mix(.9004, 1.0355, shop); vec2 uvP = .5 + (ici - .5 * taille + dir.xy * D / dir.z) / vec2(W, W * .75);
        vec2 pli = 1. - abs(1. - mod(uvP, 2.)); pli = clamp(pli, .004, .996); vec4 ca = cas < 5.5 ? vec4(mod(cas, 2.) * .5, .75 - floor(cas * .5) * .25, .5, .25) : vec4(mod(cas - 6., 4.) * .25, .125 - floor((cas - 6.) * .25) * .125, .25, .125);
        vec3 piece = textureGrad(map, ca.xy + pli * ca.zw, dFdx(uvP) * ca.zw, dFdy(uvP) * ca.zw).rgb; piece = mix(piece, piece * piece * 1.7, .5); piece = min(piece, vec3(.75, .68, .56) + piece * .12);
        // Salle non photographiée : mur chaud éclairé d'un lustre, à la même profondeur.
        { vec2 f = uvP - .5; piece = mix(piece, vec3(.62, .5, .36) * (.16 + .75 * exp(-dot(f - vec2(.1, .12), f - vec2(.1, .12)) * 9.) + .25 * smoothstep(-.4, .3, f.y)), sobre); }
        piece = mix(piece, vec3(dot(piece, vec3(.35, .5, .15))), (1. - shop) * (1. - sobre) * .38);
        vec3 allume = vColor.rgb; float actif = step(.001, vColor.r);
        vec3 lum = piece * (allume + uNord * .2 * (1. - actif)); float haut = taille.y - ici.y;
        // Lampes du plafond de la boutique, et vitrine plus claire en haut.
        lum *= 1. + shop * .5 * smoothstep(1.2, 0., haut);
        // Rideaux et voilages des logements : plis souples, traversés par la lumière de la pièce.
        float pf = ici.x * 34. + sin(ici.x * 11. + vPieceS.z * 9.) * 1.6, plis = .5 + .5 * sin(pf), ouvre = vCaseS.z * .62 * taille.x * .5 * step(.25, vCaseS.w); float rid = (1. - shop) * (vCaseS.w > .86 ? 1. : smoothstep(.02, -.02, bord.x - ouvre - .03 * plis));
        vec3 etoffe = mix(vec3(.62, .5, .36), mix(vec3(.6, .33, .2), vec3(.5, .52, .5), step(.5, fract(vPieceS.z * 7.))), step(.45, fract(vPieceS.z * 3.)));
        vec3 tissu = etoffe * (allume * (.24 + .3 * plis) * (.75 + .35 * smoothstep(0., taille.y, ici.y)) + uNord * .12 * (.5 + .5 * plis)); float voil = (1. - shop) * step(.6, fract(vCaseS.w * 5.)) * .7;
        lum = mix(lum, allume * vec3(.5, .42, .31) * (.62 + .38 * plis) + uNord * .05, voil); lum = mix(lum, tissu, rid);
        // Vitrail : petits verres de couleur sertis de plomb, éclairés du dedans.
        if (vitrail > .5) { vec2 g = ici / vec2(.17, .2); g.x += .5 * mod(floor(g.y), 2.); vec2 q = floor(g), b = fract(g); float h = fract(sin(dot(q, vec2(12.99, 78.23)) + vPieceS.z * 40.) * 43758.5); vec3 t = h < .42 ? vec3(.05, .13, .5) : h < .62 ? vec3(.5, .045, .04) : h < .84 ? vec3(.75, .42, .09) : vec3(.07, .33, .16); lum = t * (.45 + .5 * fract(h * 17.)) * allume * smoothstep(.0, .09, min(min(b.x, 1. - b.x), min(b.y, 1. - b.y))); }
        // Le verre : ciel et rue reflétés, d'autant plus que le regard rase la façade ; jamais éblouissant.
        vec3 N = normalize(nor + axe * (vPieceS.z - .5) * .05 + vec3(0., (vCaseS.z - .5) * .04, 0.)), R = reflect(vue, N); float F = .13 + .5 * pow(1. - clamp(-dot(vue, N), 0., 1.), 4.);
        vec3 refl = mix(uNord * .22, mix(vec3(dot(flouR(R, 1.), vec3(.3, .5, .2))), min(flouR(R, 1.), vec3(1.1, .8, .72)), .55), smoothstep(-.04, .12, R.y)); lum = lum * (1. - F) + refl * F + uNord * .012;
        // Volet roulant plus ou moins baissé.
        float vo = (1. - shop) * (1. - nu) * step(.36, vCaseS.z) * (actif > .5 ? vCaseS.w * .55 : .25 + vCaseS.w * .8) * taille.y, lame = fract(ici.y / .058); vec3 pvc = mix(vec3(.62, .58, .5), mix(vec3(.42, .43, .42), vec3(.36, .42, .4), step(.66, vPieceS.z)), step(.4, vPieceS.z));
        float baisse = step(haut, vo); lum = mix(lum, pvc * uNord * (.3 + .42 * smoothstep(0., .5, lame) - .3 * smoothstep(.82, 1., lame)) * (1. - .25 * smoothstep(.06, 0., haut - vo + .06)), baisse); lum *= mix(1., .45, (1. - baisse) * smoothstep(.22, 0., haut - vo) * (1. - shop));
        // Cadre d'aluminium, et ombre du tableau.
        float cad = mix(.05, .035, shop), c2 = min(bord.x, bord.y); vec3 alu = mix(vec3(.7, .68, .63), vec3(.09, .075, .07), max(shop, step(.8, fract(vPieceS.z * 13.)))); lum = mix(lum, alu * uNord * (.34 + .2 * smoothstep(0., cad, c2)), smoothstep(cad, cad - .012, c2) * (1. - nu * (1. - shop)));
        lum *= mix(.35, 1., smoothstep(0., .34, haut)) * mix(.75, 1., smoothstep(0., .12, bord.x));
        diffuseColor.rgb = lum; }`);
    };
    this.vitres.customProgramCacheKey = () => 'pieces-photo';
    this.objets.add(new THREE.Mesh(mergeGeometries(geos), this.vitres));
    // Halo de chaque lampe, visible aussi sur les appareils sans effet de lumière diffuse.
    this.halos = new THREE.PointsMaterial({ map: canvasTex('halo'), color: '#ffb765', size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const grandes = this.auto ? [...this.auto.lampes.filter((l) => l[3]).map((l) => l.slice(0, 3)), ...alentours.lampadaires.map((l) => groupe.worldToLocal(new THREE.Vector3(...l)).toArray())] : d.lampes!, petites = this.auto?.lampes.filter((l) => !l[3]) ?? [];
    if (petites.length) { const o = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(petites.flatMap((l) => l.slice(0, 3)), 3)), new THREE.PointsMaterial({ map: canvasTex('halo'), color: '#ffb765', size: 1.7, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); o.renderOrder = 11; this.feux.add(o); }
    const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(grandes.flat(), 3)), this.halos); pts.renderOrder = 11; this.objets.add(pts);
    if (d.feux) { const T = [[1, 0.74, 0.42], [1, 0.16, 0.08], [0.2, 1, 0.45]], g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(d.feux.flatMap((f) => f.slice(0, 3)), 3)).setAttribute('color', new THREE.Float32BufferAttribute(d.feux.flatMap((f) => T[f[3]]), 3)), o = new THREE.Points(g, new THREE.PointsMaterial({ map: canvasTex('halo'), vertexColors: true, size: 5.5, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); o.renderOrder = 11; this.feux.add(o); }
    this.objets.add(this.feux);
    // Ombre douce au pied des choses : c'est elle qui les pose au sol.
    if (d.ombres) { const ombres = new THREE.Mesh(mergeGeometries(d.ombres.map(([x, z, l, p]) => new THREE.PlaneGeometry(l, p).rotateX(-Math.PI / 2).translate(x, d.sol + 0.05, z))), new THREE.MeshBasicMaterial({ map: canvasTex('contact'), transparent: true, opacity: level === 'haute' ? 1 : 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    ombres.renderOrder = 1; this.objets.add(ombres); }
    this.joncher(r);
    this.pied = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex('pied'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.pied.renderOrder = 1; this.objets.add(this.pied); this.objets.visible = false;
  }

  private readonly boutiques?: Boutiques;
  /** Devantures du lieu, et le commerce de chacune. */
  private ouvrir(): Ouverture[] {
    const { d } = this, G = d.genres ?? [10, 8, 1, 9, 11, 0, 5, 7], choisir = (x: number, z: number) => { let k = -1, m = 1.5; for (const [X, Z, g] of d.commerces ?? []) { const e = Math.hypot(X - x, Z - z); if (e < m) { m = e; k = g; } } return k >= 0 ? k : d.commerces ? -1 : G[Math.abs(Math.round(x * 1.3) + Math.round(z * 1.7) * 3) % G.length]; };
    const l = this.auto ? this.auto.vitrages.filter(boutique).map((e): Ouverture => { const b = new THREE.Box3().setFromArray(e.pos), c = b.getCenter(new THREE.Vector3()), z = e.axe.clone().cross(new THREE.Vector3(0, 1, 0)); return { m: new THREE.Matrix4().makeBasis(e.axe, new THREE.Vector3(0, 1, 0), z).setPosition(c.x, b.min.y, c.z), l: e.l, h: e.h, genre: choisir(c.x, c.z), vitree: !d.ouvertes }; })
      : d.fenetres!.filter((f) => f.vitrine && f.l > 1.4).map((f, i): Ouverture => ({ m: f.m.clone().multiply(new THREE.Matrix4().makeTranslation(f.x, f.y - f.h / 2, f.z)), l: f.l, h: f.h, genre: G[i % G.length], vitree: true }));
    return l.filter((o) => o.genre >= 0);
  }

  /** Vitre relevée sur le monument : ses menuiseries existent déjà en relief. */
  private vitre(e: Vitrage, r: () => number) {
    const n = e.pos.length / 3, shop = boutique(e), plein = (v: number[]) => new THREE.Float32BufferAttribute(Array.from({ length: n }, () => v).flat(), v.length), g = new THREE.BufferGeometry();
    // Les deux faces d'une même vitre tirent les mêmes nombres, à une près : seule celle de la rue se voit.
    const v = e.vitrail ? 0.75 : shop ? 1.25 + r() * 0.35 : r() < (this.d.sobre ? 0.6 : 0.44) ? 0.55 + r() * 0.75 : 0, k = e.vitrail ? -2 : shop ? (this.boutiques ? -1 : [0, 2, 4, 5][Math.floor(r() * 4)]) : this.d.sobre ? -1 : 6 + Math.floor(r() * 8);
    g.setAttribute('position', new THREE.Float32BufferAttribute(e.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(e.uv, 2)); g.setAttribute('normal', plein([0, 0, 1]));
    g.setAttribute('color', plein((this.d.sobre && !e.vitrail ? new THREE.Color(1, 0.68 + r() * 0.1, 0.34 + r() * 0.16) : new THREE.Color(1, 0.76 + r() * 0.16, 0.5 + r() * 0.28)).multiplyScalar(v).toArray())); g.setAttribute('aCase', plein([k, shop ? 3 : 2, r(), r()])); g.setAttribute('aPiece', plein([e.l, e.h, r()])); g.setAttribute('aAxe', plein(e.axe.toArray())); return g;
  }

  /** Feuilles sèches poussées par le vent, plus serrées près des bordures. */
  private joncher(r: () => number) {
    const auto = !!this.auto, w = new THREE.Vector3(), y0 = this.groupe.matrixWorld.elements[13], sol = (x: number, z: number) => { if (!auto) return this.d.sol + 0.012; w.set(x, 0, z).applyMatrix4(this.groupe.matrixWorld); return this.alentours.hauteur(w.x, w.z) - y0 + this.d.sol + (this.d.feuillesY ?? 0) + 0.012; };
    const g = new THREE.BufferGeometry(), n = { haute: 1800, moyenne: 420, basse: 220 }[this.level];
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.04, -0.62, 0.16, 0.1, -0.22, 0.2, 0.13, 0.12, 0, 0.02, 0.5, -0.19, 0.1, 0.1, -0.15, 0.07, -0.24, 0, 0.01, -0.05], 3)); g.setIndex([6, 1, 0, 6, 2, 1, 6, 3, 2, 6, 4, 3, 6, 5, 4, 6, 0, 5]); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), h = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const [x0, z0, x1, z1] = this.d.feuilles[i % this.d.feuilles.length], bord = r() < 0.6 ? Math.pow(r(), 3) : r(), z = r() < 0.5 ? z0 + (z1 - z0) * bord : z1 - (z1 - z0) * bord, t = 0.06 + r() * 0.08, x = x0 + (x1 - x0) * r();
      h.setMatrixAt(i, M.compose(new THREE.Vector3(x, sol(x, z), z), q.setFromEuler(e.set((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.4)), new THREE.Vector3(t * (0.7 + r() * 0.6), t, t * 1.3)));
      h.setColorAt(i, c.setHSL(0.06 + r() * 0.07, 0.45 + r() * 0.2, 0.2 + r() * 0.26));
    }
    h.computeBoundingSphere(); h.receiveShadow = true; this.objets.add(h);
  }

  /** Copie mate d'un revêtement, sans aucun reflet : lueur des lampes et des vitrines, et lumière du ciel en une seule teinte. Bien plus légère que l'original. */
  private matifier(de: THREE.MeshStandardMaterial) {
    if (this.mates.has(de)) return this.mates.get(de)!;
    const auto = !!this.auto, m = new THREE.MeshLambertMaterial({ color: de.color, map: de.map, normalMap: this.level === 'haute' ? de.normalMap : null, normalScale: de.normalScale, vertexColors: de.vertexColors, side: de.side, transparent: de.transparent, depthWrite: de.depthWrite, polygonOffset: de.polygonOffset, polygonOffsetFactor: de.polygonOffsetFactor, polygonOffsetUnits: de.polygonOffsetUnits });
    m.onBeforeCompile = (s, r) => {
      de.onBeforeCompile(s, r); Object.assign(s.uniforms, this.u);
      s.fragmentShader = 'uniform float uLampe; uniform vec3 uOrigine, uAmbiance; uniform vec4 uRang; uniform sampler2D uTaches, uSolCarte; vec2 carteS;\n' + s.fragmentShader
        .replace('#include <lights_fragment_begin>', `{ vec2 usS = vMonde.xz; ${auto ? `vec2 cS = (usS - uOrigine.xz) / ${(PORTEE * 2).toFixed(1)} + .5; carteS = max(abs(cS.x - .5), abs(cS.y - .5)) < .497 ? texture2D(uSolCarte, cS).rg : vec2(0.); diffuseColor.rgb *= 1. - .72 * carteS.g;` : ''} diffuseColor.rgb *= 1. - .85 * texture2D(uTaches, usS * .083).r - .55 * ${this.level === 'haute' ? 'texture2D(uTaches, usS.yx * .19 + .3).g' : 'texture2D(uTaches, usS * .083).g'}; }\n #include <lights_fragment_begin>`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * mix(vec3(dot(uAmbiance, vec3(.33, .47, .2))), uAmbiance, .55) * vec3(1.03, 1., .95);')
        .replace('#include <opaque_fragment>', auto ? '#include <opaque_fragment>' : `{ vec3 lS = vMonde - uOrigine; vec2 dS = vec2(mod(lS.x - uRang.x + uRang.y * .5, uRang.y) - uRang.y * .5, lS.z - uRang.z);
            float lueurS = exp(-dot(dS * vec2(1., .7), dS * vec2(1., .7)) / 13.) + .75 * exp(-abs(uRang.w - lS.z) / 2.6);
            outgoingLight += diffuseColor.rgb * vec3(1., .56, .22) * lueurS * uLampe * 2.4; }
          #include <opaque_fragment>`);
    };
    const cle = de.customProgramCacheKey(); m.customProgramCacheKey = () => `mat-${auto ? 'carte-' : ''}${cle}`;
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
    soirU.uFlou.value = this.photos.flou; soirU.uPieces.value = this.photos.pieces; soirU.uNord.value.copy(this.photos.nord); this.actif = true;
    if (this.objets.visible) return;
    if (mer) { this.eau ??= merSoir(); monde.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === mer) { this.echanges.push([m, mer as THREE.MeshStandardMaterial]); m.material = this.eau!; } }); }
    if (!this.objets.parent) this.groupe.add(this.objets);
    this.objets.visible = true; for (const o of this.auto?.caches ?? []) o.visible = false;
    monde.traverse((o) => { const m = o as THREE.Mesh, de = m.material as THREE.MeshStandardMaterial; if (m.isMesh && (sols.has(de) || vitres.has(de))) { this.echanges.push([m, de]); m.material = sols.has(de) ? this.matifier(de) : this.eteindre(de); } });
  }
  private eau?: THREE.ShaderMaterial;
  /** Coupé dans les salles et sur la vue du ciel, où la brume du couchant n'a pas lieu d'être. */
  set actif(on: boolean) { soirU.uGrandSoir.value = on ? 1 : 0; soirU.uLueur.value = this.auto?.carte ?? null; const o = this.u.uOrigine.value; soirU.uLueurO.value.set(o.x, o.y + (this.d.perron ?? 0), o.z, on && this.auto ? 2.4 * this.u.uLampe.value : 0); soirU.uFaceActif.value = on && soirU.uFace.value && this.d.faces ? 1 : 0; }
  /** Rend au lieu ses matières. */
  retirer() { soirU.uGrandSoir.value = soirU.uFaceActif.value = 0; for (const [m, de] of this.echanges) m.material = de; this.echanges = []; this.objets.visible = false; for (const o of this.auto?.caches ?? []) o.visible = true; }

  regler(heure: number, pieds: THREE.Vector3, tour = 0, t = 0, cam?: THREE.Camera) {
    const c = couchant(heure), l = lampes(heure), jour = smoothstep(5.5, 8, heure) * (1 - smoothstep(16.5, 20.4, heure));
    this.u.uAmbiance.value.setRGB(0.05 + jour * 0.62, 0.065 + jour * 0.66, 0.1 + jour * 0.72).lerp(this.photos.sol, c); soirU.uTour.value = tour; temps.value = t; this.u.uLampe.value = l; if (cam) this.boutiques?.suivre(pieds, l * 1.15, cam);
    this.vitres.color.setScalar(l * 1.1); this.halos.opacity = clamp(l, 0, 1) * 0.75; this.objets.children[0].visible = this.objets.children[1].visible = this.feux.visible = l > 0.02;
    this.objets.worldToLocal(this.pied.position.copy(pieds)); this.pied.position.y += this.auto ? this.d.sol + 0.02 : 0.015;
    return { couchant: c, lampes: l };
  }

}
