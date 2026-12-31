import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PORTS, tiges, type Port } from '../landmarks/plantes';

/** Un arbuste photographié : pied et largeur, en mètres monde ; `cas` : rang dans la planche garrigue-1, ou -1 pour un lentisque de la planche flore-1. */
export interface Arbuste { x: number; y: number; z: number; t: number; cas: number; ton?: [number, number, number] }
/** Largeurs des deux gabarits de chaque essence : une même feuille ne doit ni rapetisser ni grossir à l'excès. */
const GABARITS = [1, 2.3], MAILLE = 10;

/** Largeur, en mètres, de la bande où la photo laisse la place au volume. */
const BANDE = 0.9;
/** Passage de la photo, gardée au loin, à l'arbuste en volume, à moins de `d` mètres : les rameaux s'allongent et les feuilles s'ouvrent une à une, puis la photo se retire par petites touffes. Aucun tramage : chaque forme garde un contour net. */
export const fondu = (d: number, volume: boolean, si = 'true') => ({
  sommet: (s: string) => 'varying float vPres;\n' + (volume ? 'varying float vOuvre;\n' : '') + s.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 piedP = vec4(${volume ? '0., .4, 0.' : 'position'}, 1.);
    #ifdef USE_INSTANCING
      piedP = instanceMatrix * piedP;
    #endif
    vPres = ${si} ? distance(cameraPosition, (modelMatrix * piedP).xyz) : 1e4;
    ${volume ? `float avanceP = (${d.toFixed(1)} - vPres) / ${BANDE}, rangP = fract(sin(dot(color, vec3(311.7, 127.1, 74.7))) * 917.3) * .42; // toutes les pointes d'une feuille ont la même couleur, donc le même rang
    vOuvre = uv.x < 1.5 ? smoothstep(rangP, rangP + .28, avanceP) : avanceP * 1.8; if (vOuvre <= 0.)` : `if (vPres < ${(d - BANDE).toFixed(1)})`} gl_Position = vec4(2., 2., 2., 1.); }`),
  pixel: (s: string) => 'varying float vPres;\n' + (volume ? 'varying float vOuvre;\n' + s : s.replace('#include <map_fragment>', `#include <map_fragment>
    if (vPres < ${d.toFixed(1)}) { vec2 toufP = vMapUv * 130.; toufP += .35 * sin(toufP.yx * 1.7); toufP.x += .5 * mod(floor(toufP.y), 2.); vec2 caseP = floor(toufP);
      float rangP = fract(sin(dot(caseP, vec2(12.99, 78.23))) * 437.58), resteP = 1. - smoothstep(.3 + rangP * .4, .6 + rangP * .4, (${d.toFixed(1)} - vPres) / ${BANDE}), rayonP = resteP * .8 - length(fract(toufP) - .5); diffuseColor.a *= smoothstep(-.04, .04, rayonP); }`)),
});

/** Un arbuste modèle de largeur `t`, avec son feuillage du pied s'il en a un. Un petit sujet (`petit`) a des feuilles plus courtes et plus serrées, et tient dans sa photo même vu d'en haut. */
const gabarit = (t: number, fin: number, graine: number, port: Port): THREE.BufferGeometry => { const [s, k] = (t < 1.5 && port.petit) || [1, 1], e = fin > 1 ? s : (1 + s) / 2, g = tiges([{ p: [0, 0, 0], t: t * k }], fin, graine, { ...port, l: port.l * e, pas: port.pas * (s < 1 && fin < 2 ? 0.7 * e : 0.4 + 0.6 * s) }); return port.dessous ? mergeGeometries([g, gabarit(t, fin, graine + 1, port.dessous)]) : g; };

/** Creuse des touffes sombres et en éclaire d'autres : sans ces masses, l'ombre s'éparpille feuille par feuille et l'arbuste paraît plat. Une feuille garde une seule couleur, dont dépend son rang d'ouverture. */
const masser = (g: THREE.BufferGeometry, t: number, graine: number, force = 0.4) => {
  const p = g.getAttribute('position'), c = g.getAttribute('color'), o = 6.28 / (0.3 + 0.2 * t); let r = -1, v = -1, k = 1;
  for (let i = 0; i < p.count; i++) {
    if (c.getX(i) !== r || c.getY(i) !== v) { r = c.getX(i); v = c.getY(i); const x = p.getX(i) * o + graine, y = p.getY(i) * o + graine * 1.7, z = p.getZ(i) * o; k = Math.min(1.75, Math.max(0.5, Math.exp(force * (Math.sin(x + 0.8 * Math.sin(z)) + Math.sin(z * 0.9 + 0.8 * Math.sin(y)) + 0.6 * Math.sin(y * 1.1 + x * 0.5)) - force * force * 0.6))); }
    c.setXYZ(i, r * k, v * k, c.getZ(i) * k);
  }
  return g;
};

/** Arbustes en volume autour du visiteur : quelques gabarits par essence, reposés là où sont les photos les plus proches. */
export class BuissonsProches {
  readonly group = new THREE.Group();
  private cases = new Map<string, Arbuste[]>(); private lots = new Map<string, THREE.InstancedMesh>();
  private en = new THREE.Vector3(1e9, 0, 0); private vers = new THREE.Vector3();
  constructor(private matiere: THREE.Material, private fin: number, private portee: number) { this.group.name = 'garrigue'; }

  inscrire(a: Arbuste) { const k = `${Math.floor(a.x / MAILLE)},${Math.floor(a.z / MAILLE)}`, l = this.cases.get(k); if (l) l.push(a); else this.cases.set(k, [a]); this.en.x = 1e9; }

  private lot(port: number, g: number) {
    const k = `${port}-${g}`; let m = this.lots.get(k);
    if (!m) { m = new THREE.InstancedMesh(masser(gabarit(GABARITS[g], this.fin, port * 7 + g, PORTS[port]), GABARITS[g], port * 7 + g, PORTS[port].masses), this.matiere, 48); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.setColorAt(0, new THREE.Color(1, 1, 1)); this.lots.set(k, m); this.group.add(m); }
    return m;
  }

  /** Repose les arbustes après quelques pas ou un coup d'œil ; ceux qui sont derrière ne sont pas dessinés. */
  suivre(cam: THREE.Camera) {
    const o = cam.position, d = cam.getWorldDirection(new THREE.Vector3()); if (o.distanceToSquared(this.en) < 0.36 && d.dot(this.vers) > 0.985) return;
    this.en.copy(o); this.vers.copy(d); for (const m of this.lots.values()) m.count = 0;
    const R = this.portee + 1, M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), e = new THREE.Vector3(), c = new THREE.Color();
    for (let i = Math.floor((o.x - R) / MAILLE); i <= Math.floor((o.x + R) / MAILLE); i++) for (let j = Math.floor((o.z - R) / MAILLE); j <= Math.floor((o.z + R) / MAILLE); j++) for (const a of this.cases.get(`${i},${j}`) ?? []) {
      p.set(a.x, a.y, a.z); e.copy(p).sub(o); const l = e.length(); if (l > R + 0.6 || (l > a.t + 1.5 && e.dot(d) < 0.2 * l)) continue;
      const g = a.t > 1.55 ? 1 : 0, m = this.lot(a.cas + 1, g); if (m.count >= m.instanceMatrix.count) continue;
      const k = a.t / GABARITS[g], n = m.count++; m.setMatrixAt(n, M.compose(p, q.setFromAxisAngle(Y, a.x * 7.3 + a.z * 3.1), e.set(k, k, k))); const [r, v, b] = PORTS[a.cas + 1].teinte ?? [1, 1, 1], [R1, V1, B1] = a.ton ?? [1, 1, 1]; m.setColorAt(n, c.setRGB(r * R1, v * V1, b * B1));
    }
    for (const m of this.lots.values()) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  }
}
