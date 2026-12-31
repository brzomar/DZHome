import * as THREE from 'three';
import { PORTS, tiges } from '../landmarks/plantes';

/** Un arbuste photographié : pied et largeur, en mètres monde ; `cas` : rang dans la planche garrigue-1, ou -1 pour un lentisque de la planche flore-1. */
export interface Arbuste { x: number; y: number; z: number; t: number; cas: number; ton?: [number, number, number] }
/** Largeurs des deux gabarits de chaque essence : une même feuille ne doit ni rapetisser ni grossir à l'excès. */
const GABARITS = [1, 2.3], MAILLE = 10;

/** Fondu entre la photo, gardée au loin, et l'arbuste en volume, qui la remplace à moins de `d` mètres : l'un prend exactement les pixels que l'autre laisse. */
export const fondu = (d: number, volume: boolean, si = 'true') => ({
  sommet: (s: string) => 'varying float vPres;\n' + s.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 piedP = vec4(${volume ? '0., .4, 0.' : 'position'}, 1.);
    #ifdef USE_INSTANCING
      piedP = instanceMatrix * piedP;
    #endif
    vPres = ${si} ? distance(cameraPosition, (modelMatrix * piedP).xyz) : 1e4; ${volume ? `if (vPres > ${d.toFixed(1)})` : `if (vPres < ${(d - 0.9).toFixed(1)})`} gl_Position = vec4(2., 2., 2., 1.); }`),
  pixel: (s: string) => 'varying float vPres;\n' + s.replace('#include <map_fragment>', `
    if (vPres < ${d.toFixed(1)}) { float tramP = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (tramP ${volume ? '<' : '>='} smoothstep(${(d - 0.9).toFixed(1)}, ${d.toFixed(1)}, vPres)) discard; }
    #include <map_fragment>`),
});

/** Arbustes en volume autour du visiteur : quelques gabarits par essence, reposés là où sont les photos les plus proches. */
export class BuissonsProches {
  readonly group = new THREE.Group();
  private cases = new Map<string, Arbuste[]>(); private lots = new Map<string, THREE.InstancedMesh>();
  private en = new THREE.Vector3(1e9, 0, 0); private vers = new THREE.Vector3();
  constructor(private matiere: THREE.Material, private fin: number, private portee: number) { this.group.name = 'garrigue'; }

  inscrire(a: Arbuste) { const k = `${Math.floor(a.x / MAILLE)},${Math.floor(a.z / MAILLE)}`, l = this.cases.get(k); if (l) l.push(a); else this.cases.set(k, [a]); this.en.x = 1e9; }

  private lot(port: number, g: number) {
    const k = `${port}-${g}`; let m = this.lots.get(k);
    if (!m) { m = new THREE.InstancedMesh(tiges([{ p: [0, 0, 0], t: GABARITS[g] }], this.fin, port * 7 + g, PORTS[port]), this.matiere, 48); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.setColorAt(0, new THREE.Color(1, 1, 1)); this.lots.set(k, m); this.group.add(m); }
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
      const k = a.t / GABARITS[g], n = m.count++; m.setMatrixAt(n, M.compose(p, q.setFromAxisAngle(Y, a.x * 7.3 + a.z * 3.1), e.set(k, k, k))); m.setColorAt(n, a.ton ? c.setRGB(...a.ton) : c.setRGB(1, 1, 1));
    }
    for (const m of this.lots.values()) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  }
}
