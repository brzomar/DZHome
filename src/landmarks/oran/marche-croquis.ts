import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise2 } from '../../core/math';
import { jupe, monceau } from '../denrees';
import { dresser } from './marche-plan';
import type { Devanture } from './marche-vrai';

const tour = (p: [number, number][], n = 6) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** Formes simples : rayon 1, posées sur leur base comme les vraies. */
const FORMES: Record<string, () => THREE.BufferGeometry> = {
  boule: () => new THREE.SphereGeometry(1, 7, 5), grain: () => new THREE.SphereGeometry(1, 5, 3), long: () => new THREE.CapsuleGeometry(0.2, 1.6, 1, 5).rotateZ(Math.PI / 2), carotte: () => new THREE.ConeGeometry(0.22, 2, 6).rotateZ(-Math.PI / 2),
  poire: () => tour([[0, -0.85], [0.6, -0.72], [0.85, -0.25], [0.72, 0.25], [0.4, 0.75], [0.26, 1.1], [0, 1.25]]), galette: () => new THREE.CylinderGeometry(0.9, 1, 0.25, 9), cube: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  poisson: () => mergeGeometries([new THREE.SphereGeometry(1, 7, 4).scale(0.9, 0.24, 0.16), new THREE.ConeGeometry(0.3, 0.4, 4).scale(1, 1, 0.3).rotateZ(-Math.PI / 2).translate(-1, 0, 0)]),
  banane: () => mergeGeometries([-1.5, -0.5, 0.5, 1.5].map((k) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.6, 0.25, 0), new THREE.Vector3(0, 0.95 - Math.abs(k) * 0.12, k * 0.34), new THREE.Vector3(0.6, 0, k * 0.4)), 5, 0.19, 5))),
  feuille: () => { const g = new THREE.IcosahedronGeometry(1, 1), q = g.getAttribute('position'); for (let i = 0; i < q.count; i++) { const k = 1 + noise2(q.getX(i) * 3 + q.getZ(i), q.getY(i) * 3 - q.getZ(i) * 2, 4) * 0.42; q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * 0.6, q.getZ(i) * k); } g.computeVertexNormals(); return g; },
  sac: () => tour([[0, 0], [0.4, 0], [0.5, 0.12], [0.49, 0.5], [0.42, 0.82], [0.5, 0.97], [0.41, 0.93]], 9), bol: () => tour([[0, 0], [0.34, 0], [0.5, 1], [0.42, 0.5], [0, 0.3]], 10), cone: () => tour([[0.5, 0], [0.24, 0.56], [0, 1]], 9), cyl: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0),
  tas: () => monceau(6), jupe: () => jupe(24),
  caisse: () => { const b = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z); return mergeGeometries([b(0.5, 0.01, 0.4, 0, 0.02, 0), ...[-1, 1].flatMap((k) => [0.05, 0.13, 0.22].flatMap((y) => [b(0.53, 0.055, 0.014, 0, y, k * 0.21), b(0.014, 0.055, 0.42, k * 0.258, y, 0)]))]); },
};
/** Chaque marchandise : forme, taille en mètres, couleur. */
const ALLURE: Record<string, [string, number, string]> = { orange: ['boule', 0.041, '#e8862a'], pomme: ['boule', 0.041, '#b8352a'], peche: ['boule', 0.04, '#e0703a'], citron: ['boule', 0.036, '#e2c52e'], lime: ['boule', 0.031, '#86a83a'], grenade: ['boule', 0.053, '#a8323a'], oignon: ['boule', 0.037, '#c8792f'], patate: ['boule', 0.043, '#b08a55'], tomate: ['boule', 0.041, '#c92f22'], litchi: ['boule', 0.018, '#b04a50'], poivronr: ['boule', 0.048, '#c2281c'], poivronv: ['boule', 0.048, '#3f7a2c'], poire: ['poire', 0.033, '#dba637'], carotte: ['carotte', 0.1, '#df6f22'], aubergine: ['long', 0.13, '#33203f'], courgette: ['long', 0.1, '#4c7f34'], piment: ['long', 0.07, '#b8281c'], bananes: ['banane', 0.1, '#e8c22e'], salade: ['feuille', 0.13, '#6fa044'], herbe: ['feuille', 0.11, '#3f6d33'], olive: ['grain', 0.011, '#7d7a30'], olivenoire: ['grain', 0.011, '#2c2024'], datte: ['grain', 0.014, '#7a4a22'], poisson: ['poisson', 0.12, '#a9b8c2'], baguette: ['long', 0.25, '#c98d4a'], kesra: ['galette', 0.13, '#cf9c5a'], croissant: ['long', 0.08, '#b87637'], boule: ['boule', 0.5, '#ffffff'], caisse: ['caisse', 1, '#ffffff'] };

/** Le marché en formes simples, pour le mode classique. */
export function marcheCroquis(devantures: Devanture[], troncon: number) {
  const groupe = new THREE.Group(), lots = new Map<string, { m: THREE.Matrix4; c: THREE.Color }[]>(), mat = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), geos = new Map<string, THREE.BufferGeometry>(), k = new THREE.Matrix4();
  const poser = (f: string, m: THREE.Matrix4, c: THREE.Color) => { const cle = `${f} ${Math.floor(m.elements[12] / troncon)}`; if (!lots.has(cle)) lots.set(cle, []); lots.get(cle)!.push({ m, c }); };
  dresser({
    riche: false, ardoise: () => { /* réservées au mode réaliste */ },
    piece: (nom, m, t = '#fff', v = 1) => { const [f, e, c] = ALLURE[nom] ?? ALLURE.orange, l = new THREE.Color(c).multiply(new THREE.Color(t)).multiplyScalar(v * 1.1); poser(f, m.clone().multiply(k.makeTranslation(0, f === 'caisse' || nom === 'boule' ? 0 : e * 0.6, 0)).multiply(k.makeScale(e, e, e)), l); },
    objet: (nom, m, t = '#fff') => { const f = nom.split('@')[0], c = new THREE.Color(t); if (nom.endsWith('@bois') && t === '#fff') c.set('#8a6a48'); if (f === 'boule') poser(f, m.clone().multiply(k.makeScale(0.5, 0.5, 0.5)), c); else if (FORMES[f]) poser(f, m.clone(), c); },
  }, devantures);
  const troncons = new Map<number, THREE.Group>();
  for (const [cle, l] of lots) {
    const [f, n] = cle.split(' '); if (!geos.has(f)) geos.set(f, FORMES[f]()); const g = new THREE.InstancedMesh(geos.get(f)!, mat, l.length);
    l.forEach(({ m, c }, i) => { g.setMatrixAt(i, m); g.setColorAt(i, c); }); g.receiveShadow = true; g.computeBoundingSphere();
    if (!troncons.has(+n)) { const t = new THREE.Group(); troncons.set(+n, t); groupe.add(t); } troncons.get(+n)!.add(g);
  }
  return { groupe, troncons: [...troncons].map(([n, objet]) => ({ objet, x: (n + 0.5) * troncon })) };
}
