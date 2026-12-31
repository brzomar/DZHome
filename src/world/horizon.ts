import * as THREE from 'three';
import { fbm, hash2 } from '../core/math';
import { ombrer } from '../landmarks/ambiance';
import type { Heightmap } from './heightmap';

/** Grande ville au loin : des centaines d'immeubles très simples, fenêtres allumées, qui descendent vers la mer. Un seul dessin pour tous. */
export function villeLointaine(hm: Heightmap, dense: boolean) {
  const { relief } = hm.city, l: THREE.Matrix4[] = [], teintes: THREE.Color[] = [], q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), mer = relief.mer ?? -1e9;
  const nappe = (i: number, j: number) => relief.hauteur(i * 100, j * 100), loin = (x: number, z: number) => { const i = Math.floor(x / 100), j = Math.floor(z / 100), u = x / 100 - i, v = z / 100 - j, b = nappe(i + 1, j), c = nappe(i, j + 1); return u + v < 1 ? nappe(i, j) * (1 - u - v) + b * u + c * v : nappe(i + 1, j + 1) * (u + v - 1) + b * (1 - v) + c * (1 - u); };
  const TONS = ['#efe6d6', '#e8d9bd', '#f4efe6', '#d9bd96', '#e6cdb0', '#cfc6b8', '#dcae86'].map((c) => new THREE.Color(c));
  const { zone: [X0, Z0, X1, Z1], centre: [cx, cz] } = hm.city.nature.horizon, pas = (d: number) => (d < 700 ? 24 : d < 1500 ? 34 : 52), nord = relief.mer === undefined;
  // Autour d'une ville de l'intérieur, les quartiers alternent avec les oliveraies.
  const verger = (x: number, z: number) => nord && (fbm(x / 170, z / 170, 3, 201) > 0 || hm.city.lieux.some((p) => Math.hypot(x - p.position[0], z - p.position[1]) < p.rayon + 45));
  for (let gx = X0; gx < X1; gx += pas(nord ? Math.abs(gx) : gx)) for (let gz = Z0; gz < Z1; gz += nord ? pas(Math.hypot(gx, gz)) : Math.hypot(gx, gz) < 900 ? 24 : gx < 1500 ? 34 : 52) {
    const a = hash2(gx, gz, 401), b = hash2(gx, gz, 402), c = hash2(gx, gz, 403), x = gx + (a - 0.5) * 9, z = gz + (b - 0.5) * 9, d = Math.hypot(x, z);
    if (verger(x, z) || (!nord && d < 250) || hm.city.quartiers.some((q) => Math.hypot((x - q.centre[0]) / q.rayon[0], (z - q.centre[1]) / q.rayon[1]) < 1.12) || (!dense && c > 0.62)) continue;
    // Rues : deux trames qui se croisent, et quelques places laissées vides.
    if (fbm(x / 160, z / 160, 3, 58) < -0.24 || Math.abs((x * 0.94 + z * 0.34) % 210) < 13) continue;
    const dedans = Math.abs(x) < hm.halfX - 6 && Math.abs(z) < hm.halfZ - 6, y = dedans ? hm.height(x, z) : loin(x, z); if (y < mer + 12 || (dedans && (hm.distToRoad(x, z) < 16 || hm.slope(x, z) > 0.4))) continue;
    const pic = c > (d > 520 ? 0.985 : 2); const centre = Math.exp(-(((x - cx) ** 2) / 9e5 + ((z - cz) ** 2) / 5e5)), tour = pic ? 24 + b * 24 : 0, h = 7 + Math.floor(a * 4) * 3.1 + centre * (6 + Math.floor(b * 5) * 3.1) + tour, w = tour ? 17 : 12 + b * 13, p = tour ? 17 : 11 + a * 12;
    l.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 5, z), q.setFromAxisAngle(Y, -0.35 + (hash2(Math.floor(x / 210), Math.floor(z / 210), 9) - 0.5) * 0.5).clone(), new THREE.Vector3(w, h * (hm.city.nature.horizon.haut ?? 1) + 5, p))); teintes.push(TONS[Math.floor(c * 7) % 7].clone().multiplyScalar(0.72 + a * 0.3));
  }
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), m = new THREE.MeshLambertMaterial(), o = new THREE.InstancedMesh(g, m, l.length); m.userData.propre = true;
  l.forEach((e, i) => { o.setMatrixAt(i, e); o.setColorAt(i, teintes[i]); });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vMonde, vCube, vTaille, vFaceV; varying float vAlea;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMonde = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz; vTaille = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vCube = position * vTaille; vFaceV = normal; vAlea = fract(instanceMatrix[3].x * .137 + instanceMatrix[3].z * .291);');
    s.fragmentShader = 'varying vec3 vMonde, vCube, vTaille, vFaceV; varying float vAlea; float luisR;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { luisR = 0.; float haut = step(.5, vFaceV.y); vec2 f = vec2(abs(vFaceV.x) > .5 ? vCube.z : vCube.x, vCube.y - 5.) / vec2(2.9, 3.1); vec2 q = floor(f), e = fract(f), fl = fwidth(f); float net = 1. - smoothstep(.35, 1.1, max(fl.x, fl.y));
        float fen = step(.3, e.x) * step(e.x, .7) * step(.28, e.y) * step(e.y, .78), al = fract(sin(dot(q + vAlea * 71., vec2(12.99, 78.23))) * 43758.5), on = step(.66, al);
        float bal = step(.9, e.y) * step(.5, fract(vAlea * 9.)); diffuseColor.rgb *= mix(1., mix(1., mix(.8, .3, net), mix(.2, fen, net)) * (1. - .35 * bal * net), 1. - haut); luisR = (1. - haut) * mix(.07, fen * on * (.5 + al), net) * step(0., vCube.y - 5.);
        diffuseColor.rgb *= mix(1., .62, haut) * (.72 + .28 * smoothstep(4., 14., vCube.y)); }`);
    ombrer(s, 'vec3(0., 1., 0.)', 'if (uGrandSoir > .5) reflectedLight.indirectDiffuse += vec3(1., .58, .24) * luisR * 1.5;');
  };
  m.customProgramCacheKey = () => 'horizon'; o.name = 'horizon'; o.frustumCulled = false; o.visible = false; return o;
}
