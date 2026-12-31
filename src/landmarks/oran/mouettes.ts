import * as THREE from 'three';
import { rng } from '../../core/math';

/** Mouettes qui tournent au-dessus du port et des toits : ailes battues dans le calcul des sommets, un seul dessin pour toutes. */
export function mouettes(y: number, n = 11, [x0, z0, x1, z1] = [-45, -60, 45, -34], graine = 515) {
  const g = new THREE.BufferGeometry(), P: number[] = [], C: number[] = [], tri = (c: number, ...p: number[][]) => { for (const q of p) { P.push(...q); C.push(c, c, c * 1.02); } };
  for (const k of [-1, 1]) { tri(0.82, [0, 0, 0.13], [k * 0.34, 0.07, 0.12], [k * 0.34, 0.07, -0.08]); tri(0.82, [0, 0, 0.13], [k * 0.34, 0.07, -0.08], [0, 0, -0.1]); tri(0.62, [k * 0.34, 0.07, 0.12], [k * 0.7, 0.03, -0.06], [k * 0.34, 0.07, -0.08]); tri(0.12, [k * 0.6, 0.041, -0.015], [k * 0.78, 0.0, -0.12], [k * 0.58, 0.04, -0.072]); tri(0.9, [0, 0.02, 0.3], [k * 0.055, 0, 0.08], [0, -0.05, 0.05]); tri(0.86, [k * 0.055, 0, 0.08], [0, 0, -0.3], [0, -0.05, 0.05]); tri(0.95, [0, 0.02, 0.3], [k * 0.055, 0, 0.08], [0, 0.04, 0.05]); tri(0.92, [k * 0.055, 0, 0.08], [k * 0.05, 0, -0.32], [0, 0.03, 0]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const temps = { value: 0 }, m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), o = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), r = rng(graine), vols = Array.from({ length: n }, () => ({ x: x0 + r() * (x1 - x0), z: z1 - r() * (z1 - z0), R: 9 + r() * 16, h: r() * 11, v: (0.16 + r() * 0.1) * (r() < 0.5 ? -1 : 1), a: r() * 6.28 }));
  m.onBeforeCompile = (s) => { s.uniforms.uTemps = temps; s.vertexShader = 'uniform float uTemps;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float iR = float(gl_InstanceID), batR = smoothstep(-.3, .5, sin(uTemps * .5 + iR * 2.1)); transformed.y += position.x * position.x * (.25 + sin(uTemps * 8.5 + iR * 1.7) * .75 * batR);'); };
  o.frustumCulled = false; o.castShadow = false;
  return { objet: o, anime: (t: number) => { temps.value = t; vols.forEach((v, i) => { const a = v.a + t * v.v, s = Math.sign(v.v); o.setMatrixAt(i, M.compose(new THREE.Vector3(v.x + Math.cos(a) * v.R, y + v.h + Math.sin(a * 2 + i) * 1.6, v.z + Math.sin(a) * v.R * 0.7), q.setFromEuler(e.set(0, s > 0 ? -a : Math.PI - a, -s * 0.38, 'YXZ')), new THREE.Vector3(1.15, 1.15, 1.15))); }); o.instanceMatrix.needsUpdate = true; } };
}
