import * as THREE from 'three';
import { archBand, at, Builder, horseshoe, plate, rect, shift, type MatKey, type Materials, type P2 } from '../landmarks/kit';
import { BLEU, carreaux, gravier, livres, OCULUS, ROSE, VIF, vitraux } from './bibliotheque-images';
import { Lumiere, type Derive } from './lumiere';
import type { Interior } from './types';

/** Sol, demi-largeur de la nef, murs des bas-côtés, murs du transept, naissance des voûtes, fond du chœur. */
const Y = -600, N = 5, X = 13.4, XT = 17.6, H = 9, PI = Math.PI;
/** Lignes de piliers, de la porte vers l'autel : deux travées de lecture, transept, coupole, arc du chœur. */
const Z = [4.5, 13.5, 22.5, 31.5, 41.5, 44], DZ = 36.5, CHOEUR = 0.6;

/** Teintes relevées sur la vidéo ; les autres matières sont celles de la ville. */
const DERIVES: Record<string, Derive> = {
  mur: { de: 'chaux', teinte: '#e6e1d8' }, voute: { de: 'chaux', teinte: '#e0d3c4' }, or: { de: 'chaux', teinte: '#dcb35c' }, niche: { de: 'chaux', teinte: '#b9bdc2' }, bleu: { de: 'pilastre', teinte: '#616b75' }, bleuNuit: { de: 'pilastre', teinte: '#454d56' },
  poli: { de: 'marbre', teinte: '#c4b59b', rugueux: 0.35 }, pierreAutel: { de: 'betonSombre', teinte: '#8f887c' }, stalle: { de: 'betonSombre', teinte: '#6d665c' }, acajou: { de: 'boisRouge', teinte: '#5c2a1c' }, porte: { de: 'boisRouge', teinte: '#4a1f18' }, filet: { de: 'pilastre', teinte: '#4b5560' },
};

/** Forme de la salle, en GLSL : travée, hauteur des voûtes et distance aux parois. */
const FORME = `
  float hasardS(vec2 i){ return fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453); }
  float nuageS(vec2 q){ vec2 i = floor(q), f = fract(q); f *= f * (3. - 2. * f); return mix(mix(hasardS(i), hasardS(i + vec2(1., 0.)), f.x), mix(hasardS(i + vec2(0., 1.)), hasardS(i + 1.), f.x), f.y); }
  vec3 traveeS(float z){ return z < 4.5 ? vec3(2.25, 2.25, 0.) : z < 31.5 ? vec3(9. + 9. * floor((z - 4.5) / 9.), 4.5, 1.) : z < 41.5 ? vec3(36.5, 5., 2.) : vec3(44., 2.5, 3.); }
  float creuxS(vec3 p){
    vec3 t = traveeS(p.z); float dz = p.z - t.x, ax = abs(p.x), m = t.z == 1. && t.x == 27. && p.y < 9.5 ? 17.6 : t.z == 3. ? 5. : 13.4, h;
    if (t.z == 0.) h = p.y < 5.2 ? 5.0 : 14.; else if (t.z == 3.) h = 9. + sqrt(max(25. - p.x * p.x - max(0., p.z - 44.) * max(0., p.z - 44.), 0.)); else if (ax < 5.) { h = 9. + sqrt(max(25. + t.y * t.y - p.x * p.x - dz * dz, 0.)); if (t.z == 2. && length(vec2(p.x, dz)) < 4.4) h = 20.; } else h = 9. + sqrt(max(t.y * t.y - dz * dz, 0.));
    float lz = p.z < 31.5 ? 4.5 + 9. * floor((p.z - 4.5) / 9. + .5) : p.z < 36.5 ? 31.5 : p.z < 43. ? 41.5 : 44.; vec2 q = abs(vec2(ax - 5., p.z - max(lz, 4.5))) - .42;
    float pilier = p.y > 9. ? 9. : length(max(q, 0.)) + min(max(q.x, q.y), 0.), mur = t.z == 3. && p.z > 44. ? 5. - length(vec2(p.x, p.z - 44.)) : min(m - ax, p.z);
    return min(min(mur, pilier), min(p.y - (p.z > 32.6 ? .6 : 0.), (h - p.y) * .75));
  }
  vec3 jourS(vec3 p, vec3 n, vec3 o, vec3 f, vec3 teinte, float aire){ vec3 d = o - p; float l2 = dot(d, d); d /= sqrt(l2); return teinte * aire * max(0., dot(n, d) * .85 + .15) * max(0., dot(f, -d)) / (l2 + aire); }
  /** Ce que voit un rayon parti du sol poli : fenêtres, voûtes et pénombre, d'autant plus flous qu'ils sont loin. */
  vec3 refletS(vec3 p, vec3 d){
    float cote = d.x > 0. ? 1. : -1., t = (13.4 - p.x * cote) / max(abs(d.x), 1e-3), tz = d.z < 0. ? -p.z / d.z : (48.5 - p.z) / max(d.z, 1e-3), k = min(t, tz); vec3 q = p + d * k; float f = .12 + k * .05; vec3 c = mix(vec3(.13, .135, .14), vec3(.42, .39, .35), smoothstep(0., 9., q.y));
    if (t < tz) { vec3 b = traveeS(q.z); float dz = abs(q.z - b.x); c += vec3(1.5, 1.6, 1.7) * smoothstep(1. + f, 1. - f, length(vec2(dz, q.y - 11.1))); c += vec3(.55, .65, 1.) * smoothstep(1.7 + f, 1.7 - f, dz) * smoothstep(1.4 + f, 1.4 - f, abs(q.y - 4.7)); }
    else if (d.z < 0.) { c += vec3(2.6, 1.7, .6) * smoothstep(1.3 + f, 1.3 - f, length(vec2(q.x, q.y - 8.4))); c += vec3(2.8, 2.3, 1.3) * smoothstep(3.6 + f, 3.6 - f, abs(q.x)) * smoothstep(.55 + f, .55 - f, abs(q.y - 3.5)); }
    else c += vec3(.9, .88, .8) * smoothstep(5. + f, 5. - f, abs(q.x)) * smoothstep(12., 5., q.y);
    return c;
  }`;
const CALCUL = `
  float ao = 1., pas = .22, poids = .62; vec3 q0 = p + n * .03; for (int i = 0; i < 4; i++) { float d = creuxS(q0 + n * pas); ao -= poids * clamp((pas - d) / pas, 0., 1.); pas *= 2.1; poids *= .62; } ao = clamp(ao, .12, 1.);
  vec3 tr = traveeS(p.z); float haut = smoothstep(7.5, 13., p.y), lat = smoothstep(4.6, 7.5, abs(p.x));
  lS = mix(vec3(.62, .58, .53), vec3(.74, .76, .8), n.y * .5 + .5) * .95;
  for (int i = -1; i <= 1; i++) { float zc = tr.z == 0. ? 9. + 9. * float(i) : tr.x + 9. * float(i); if (zc < 5. || zc > 40.) continue; for (int c = -1; c <= 1; c += 2) { float s = float(c), xm = zc > 26. && zc < 28. ? 17.4 : 13.9;
    lS += jourS(p, n, vec3(13.3 * s, 11.1, zc), vec3(-s, 0., 0.), vec3(2.5, 2.6, 2.75) * 2.2, 3.); lS += jourS(p, n, vec3(xm * s, 4.8, zc), vec3(-s, 0., 0.), vec3(1.05, 1.2, 1.75) * 1.5, 4.5); } }
  lS += jourS(p, n, vec3(0., 8.4, .2), vec3(0., 0., 1.), vec3(4.2, 2.8, 1.1), 3.5) + jourS(p, n, vec3(0., 3.4, .2), vec3(0., 0., 1.), vec3(5., 4.1, 2.4), 5.);
  lS += jourS(p, n, vec3(0., 16., 36.5), vec3(0., -1., 0.), vec3(5.2, 3.9, 1.9), 9.) + jourS(p, n, vec3(0., 5.2, 48.5), vec3(0., 0., -1.), vec3(3.4, 3.2, 2.9), 7.);
  lS += vec3(.62, .2, .1) * haut * lat * step(p.z, 41.5) * .85 + vec3(.2, .1, .05) * haut * step(p.z, 31.5); // le couchant rosit les voûtes
  if (p.z < 4.5 && p.y < 5.2) lS *= .8;
  ao *= mix(.8, 1., smoothstep(0., 3., p.y)); lS *= mix(vec3(ao), vec3(1.), .12 * ao) * mix(vec3(1.05, .95, .86), vec3(1.), ao);
  // Cercles pointillés peints sur les coupoles.
  if (n.y < -.2 && p.y > 9. && abs(p.x) < 5. && tr.z == 1.) { vec2 g = vec2(p.x, p.z - tr.x); float l = length(g), w = fwidth(l) + .012, a = atan(g.x, g.y); for (int i = 0; i < 3; i++) { float R = i == 0 ? 1. : i == 1 ? 2.05 : 3.9, t = smoothstep(w, 0., abs(l - R)) + smoothstep(w, 0., abs(l - R - .12)) * step(.5, fract(a * R * 4.)); diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .48, .42), min(1., t) * .7); } }
  if (poli > .5 && n.y > .7) { vec2 j = abs(fract(p.xz / vec2(1.6, 1.5)) - .5), e = fwidth(p.xz) * .6 + .004; float joint = max(smoothstep(.5 - e.x, .5, j.x), smoothstep(.5 - e.y, .5, j.y)); vec2 cs = floor(p.xz / vec2(1.6, 1.5)); float h = fract(sin(dot(cs, vec2(12.9, 78.2))) * 43758.5);
    diffuseColor.rgb *= (.93 + h * .1) * (1. - joint * .22); float allee = smoothstep(1.9, .2, abs(p.x)), use = nuageS(p.xz * .9) * .6 + nuageS(p.xz * 3.1) * .4; diffuseColor.rgb *= 1. + .06 * allee;
    lS *= 1.; float fr = .05 + .95 * pow(1. - max(0., dot(-v, n)), 5.); rS = refletS(p, normalize(reflect(v, normalize(n + vec3(use - .5, 0., .5 - use) * .012)))) * min(.55, fr + .05) * mix(.45, 1., smoothstep(.3, .6, use)) * (1. - joint) * mix(ao, 1., .3); }`;

/** Bibliothèque de l'ancienne cathédrale, d'après une visite filmée en 2024 : coupoles sur piliers de béton lavé, arcs gris-bleu, vitraux, stalles, autel et rayonnages. */
export function bibliotheque(mats: Materials): Interior {
  const chantiers = new Map<string, Builder>(), extra = new THREE.Group();
  const grav = new THREE.MeshStandardMaterial({ map: gravier(), roughness: 0.9 }), faience = new THREE.MeshStandardMaterial({ map: carreaux(), roughness: 0.45 }), pages = new THREE.MeshStandardMaterial({ map: livres(), roughness: 0.75 });
  const propres: Record<string, THREE.Material> = { ...mats, gravier: grav, faience, livres: pages }, TUILE: Record<string, number> = { gravier: 0.55 };
  const chez = (k: string) => { let c = chantiers.get(k); if (!c) chantiers.set(k, c = new Builder(mats)); return c; };
  /** Ajoute une pièce ; les matières propres à la salle gardent un chantier à part. */
  const add = (k: string, g: THREE.BufferGeometry, m?: THREE.Matrix4, solide = false, uv = false) => {
    const base = (DERIVES[k]?.de ?? (k in mats ? k : 'blanc')) as MatKey; if (TUILE[k] && !uv) { const t = TUILE[k], f = g.index ? g.toNonIndexed() : g, p = f.getAttribute('position'), q = f.getAttribute('normal'), a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = Math.abs(q.getX(i)), y = Math.abs(q.getY(i)), z = Math.abs(q.getZ(i)); a[i * 2] = (x > z && x > y ? p.getZ(i) : p.getX(i)) / t; a[i * 2 + 1] = (y > x && y > z ? p.getZ(i) : p.getY(i)) / t; } f.setAttribute('uv', new THREE.BufferAttribute(a, 2)); g = f; uv = true; }
    chez(k).add(base, g, m, solide, uv);
  };
  const box = (k: string, w: number, h: number, d: number, x: number, y: number, z: number, m?: THREE.Matrix4, solide = false) => add(k, new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, solide);
  const solide = (w: number, h: number, d: number, x: number, y: number, z: number, m?: THREE.Matrix4) => chez('mur').solide(new THREE.BoxGeometry(w, h, d).translate(x, y, z), m);
  const cyl = (k: string, r0: number, r1: number, h: number, x: number, y: number, z: number, n = 16, m?: THREE.Matrix4) => add(k, new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z), m);
  const demi = (r: number, y: number, n = 36): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [Math.cos(a) * r, y + Math.sin(a) * r]; });
  const rond = (r: number, x: number, y: number, n = 36): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * PI * 2) * r, y + Math.sin((i / n) * PI * 2) * r]);
  const arc = (w: number, y0: number, s: number, x = 0) => shift(horseshoe(w, y0, s, 1.001), x);
  /** Surface courbe donnée point par point, vue de l'intérieur. */
  const nappe = (k: string, nu: number, nv: number, f: (u: number, v: number) => [number, number, number], m?: THREE.Matrix4) => {
    const pos: number[] = [], idx: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(k, g, m);
  };

  // --- Vitraux : une seule planche, lumineuse ---------------------------------------------------
  const verre = new THREE.MeshBasicMaterial({ map: vitraux() }); verre.color.setScalar(1.35); verre.userData.propre = true; const vitres: THREE.BufferGeometry[] = [];
  const vitrail = (pts: P2[], [u0, v0, u1, v1]: readonly number[], m: THREE.Matrix4, z: number, taille = 0) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)))), p = g.getAttribute('position'), uv = g.getAttribute('uv'), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), a = Math.min(...xs), b = Math.min(...ys), w = taille || Math.max(...xs) - a, h = taille || Math.max(...ys) - b;
    for (let i = 0; i < p.count; i++) uv.setXY(i, u0 + Math.min(1, (p.getX(i) - a) / w) * (u1 - u0), v0 + Math.min(1, (p.getY(i) - b) / h) * (v1 - v0)); g.translate(0, 0, z).applyMatrix4(m); vitres.push(g);
  };
  const triplet = (m: THREE.Matrix4, place: readonly number[], y: number, h: number, w: number, z: number) => { // trois lancettes dans leur réseau gris
    const l: P2[][] = [arc(w, y, y + h), arc(w * 0.72, y, y + h * 0.72, -w * 1.06), arc(w * 0.72, y, y + h * 0.72, w * 1.06)];
    add('bleuNuit', plate([...arc(w * 1.18, y - 0.12, y + h, 0)], [l[0]], z, z + 0.14), m); for (const k of [1, 2]) add('bleuNuit', plate(shift(arc(w * 0.72 + 0.2, y - 0.12, y + h * 0.72), k === 1 ? -w * 1.06 : w * 1.06), [l[k]], z - 0.01, z + 0.12), m); l.forEach((p) => vitrail(p, place, m, z + 0.03, h + w));
  };

  // --- Sol, murs et voûtes ------------------------------------------------------------------------
  box('poli', XT * 2, 0.4, 32.4, 0, -0.2, 16.2, undefined, true); box('poli', X * 2, 0.4, 17, 0, CHOEUR - 0.2, 41.1, undefined, true); for (let i = 0; i < 3; i++) box('pierreAutel', X * 2, 0.15, 0.36 * (3 - i), 0, 0.075 + i * 0.15, 32.6 - 0.18 * (3 - i), undefined, true);
  solide(X * 2, 0.6, 0.2, 0, 0.1, 32.75);
  const paroi = (k: number, z0: number, z1: number) => at(k * X, 0, (z0 + z1) / 2, (-k * PI) / 2); // z local vers la nef, x local le long du mur
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z0 = Z[i], z1 = Z[i + 1], h = (z1 - z0) / 2, zc = (z0 + z1) / 2, m = paroi(k, z0, z1), T = i === 2, sol = i === 3 ? CHOEUR : 0, oculus = rond(0.95, 0, 11.1);
    nappe('voute', 30, 1, (u, v) => { const a = k > 0 ? u * PI : PI - u * PI; return [k * (N + v * (X - N + 0.1)), H + Math.sin(a) * h, zc + Math.cos(a) * h]; });
    // Mur de fond : oculus clair, puis arcature sur colonnettes, ou bras du transept.
    const baies = i === 3 ? [arc(1.9, sol, 5.2, -1.5), arc(1.9, sol, 5.2, 1.5)] : [arc(1.55, 0, 4.15, -2.5), arc(2.7, 0, 4.7, 0), arc(1.55, 0, 4.15, 2.5)];
    if (T) add('mur', plate(rect(-h, H + 0.5, h, H + h + 0.3), [oculus], -0.5, 0), m, true);
    else { add('mur', plate([[-h, sol], ...baies.flat(), [h, sol], [h, H + h + 0.3], [-h, H + h + 0.3]], [oculus], -0.85, 0), m, true); box('niche', h * 2, 8, 0.2, 0, 4, -0.95, m, true); for (const b of baies) add('filet', archBand(b.slice(1, -1).map(([x, y]): P2 => [x * 1 + Math.sign(x - (b[0][0] + b[b.length - 1][0]) / 2) * 0.24, y + 0.22]), b.slice(1, -1).map(([x, y]): P2 => [x + Math.sign(x - (b[0][0] + b[b.length - 1][0]) / 2) * 0.2, y + 0.18]), 0, 0.015), m); }
    add('filet', plate(rond(1.32, 0, 11.1), [rond(1.28, 0, 11.1)], 0, 0.015), m); add('bleu', plate(rond(1.02, 0, 11.1), [rond(0.92, 0, 11.1)], -0.3, 0.05), m); vitrail(rond(0.95, 0, 11.1), i === 3 ? VIF : OCULUS, m, -0.2);
    if (!T) for (const x of i === 3 ? [0] : [-1.54, 1.54]) { const s = i === 3 ? 5.2 : 4.15; cyl('gravier', 0.16, 0.18, s - 0.55 - sol, x, sol, -0.4, 14, m); add('bleu', new THREE.CylinderGeometry(0.36, 0.17, 0.5, 4, 1).rotateY(PI / 4).translate(x, s - 0.4, -0.4), m); box('bleu', 0.62, 0.16, 0.95, x, s - 0.07, -0.42, m); box('bleu', 0.46, 0.2, 0.46, x, sol + 0.1, -0.4, m); }
    if (!T && i < 3) triplet(m, i % 2 ? VIF : BLEU, 2.75, 1.75, 0.92, -0.84); if (i === 3) for (const x of [-1.5, 1.5]) vitrail(arc(0.9, 3.2, 5.1, x), VIF, m, -0.83, 3.2);
    // Lambris gris-bleu cerné de carreaux rosés.
    if (!T) for (const x of i === 3 ? [-3.72, 3.72] : [-3.9, 3.9]) { box('bleu', 1.1, 1.9, 0.05, x, sol + 1, 0.02, m); box('rosePale', 1.2, 0.14, 0.06, x, sol + 2, 0.03, m); croix(m, x, sol + 1.1, 0.06, 0.62); }
    // Sablière sous la voûte et consoles à degrés, du pilier au mur.
    for (const z of i === 3 ? [z0, z1] : [z0]) { const l = X - N, xm = k * (N + l / 2); box('bleu', l, 0.42, 0.62, xm, H - 0.21, z); box('bleu', l, 0.14, 0.82, xm, H + 0.02, z); box('mur', l, 0.3, 0.44, xm, H - 0.55, z); for (let q = 0; q < 5; q++) box('bleu', 0.26 * (5 - q), 0.17, 0.7 + (5 - q) * 0.05, k * (X - 0.13 * (5 - q)), H - 0.5 - q * 0.17, z); }
  }
  function croix(m: THREE.Matrix4, x: number, y: number, z: number, t: number, k = 0) { const g = new THREE.PlaneGeometry(t, t), uv = g.getAttribute('uv'), [u0, v0] = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]][k]; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + 0.004 + uv.getX(i) * 0.492, v0 + 0.004 + uv.getY(i) * 0.492); add('faience', g.translate(x, y, z), m, false, true); }

  // Coupoles sur pendentifs ; celle du chœur s'ouvre sur son tambour de vitraux.
  for (let i = 0; i < 3; i++) { const h = (Z[i + 1] - Z[i]) / 2, zc = (Z[i] + Z[i + 1]) / 2, R2 = N * N + h * h; nappe('voute', 40, 40, (u, v) => { const x = (u * 2 - 1) * N, z = (v * 2 - 1) * h; return [x, H + Math.sqrt(Math.max(0, R2 - x * x - z * z)), zc + z]; }); }
  const RC = 4.4, yT = H + Math.sqrt(50 - RC * RC), hT = 1.75, D = at(0, 0, DZ);
  nappe('voute', 96, 14, (u, v) => { const a = u * PI * 2, c = Math.cos(a), s = Math.sin(a), q = N / Math.max(Math.abs(c), Math.abs(s)), r = q + (RC - q) * v, x = c * r, z = s * r; return [x, H + Math.sqrt(Math.max(0, 50 - x * x - z * z)), DZ + z]; });
  add('filet', new THREE.TorusGeometry(RC + 0.02, 0.07, 6, 72).rotateX(PI / 2).translate(0, yT, 0), D);
  nappe('or', 64, 20, (u, v) => { const a = u * PI * 2, b = v * PI / 2; return [Math.cos(a) * RC * Math.cos(b), yT + hT + Math.sin(b) * 3.6, DZ + Math.sin(a) * RC * Math.cos(b)]; });
  for (let i = 0; i < 16; i++) { const m = D.clone().multiply(at(0, yT, 0, (i * PI) / 8)).multiply(at(0, 0, RC, PI)), a = arc(1.02, 0.3, 1.05), w = RC * Math.tan(PI / 16) + 0.03; add('or', plate(rect(-w, 0, w, hT + 0.2), [a], -0.35, 0), m); vitrail(a, [0.5, 0.5, 0.85, 0.85], m, -0.25); add('or', archBand(arc(1.34, 1.05, 1.05), arc(1.02, 1.05, 1.05), 0, 0.14), m); }
  box('laiton', 0.03, 4.6, 0.03, 0, yT + 3.2, DZ);

  // Arcs : rouleaux gris-bleu, panneaux blancs à joints marqués.
  const rouleau = (m: THREE.Matrix4, r: number, e: number, y = H) => {
    add('mur', archBand(demi(r + 0.06, y), demi(r - 0.46, y), -e, e), m); add('bleu', archBand(demi(r - 0.42, y), demi(r - 0.62, y), -e - 0.07, e + 0.07), m);
    for (const s of [-1, 1]) { add('bleu', archBand(demi(r + 0.1, y), demi(r - 0.07, y), Math.min(s * e, s * (e + 0.09)), Math.max(s * e, s * (e + 0.09))), m); const n = Math.round(r * 3.4); for (let q = 1; q < n; q++) { const a = (q / n) * PI; add('filet', new THREE.BoxGeometry(0.38, 0.028, 0.012).translate(r - 0.24, 0, 0).rotateZ(a).translate(0, y, s * (e + 0.004)), m); } }
  };
  Z.forEach((z, i) => { if (i < 5) rouleau(at(0, 0, z), N, 0.42); else rouleau(at(0, 0, z), N, 0.3); });
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) rouleau(at(k * N, 0, (Z[i] + Z[i + 1]) / 2, PI / 2), (Z[i + 1] - Z[i]) / 2, 0.36);

  // Piliers de béton lavé en croix, chapiteaux à degrés ; ceux du chœur, doublés, sont ajourés.
  const pilier = (x: number, z: number, y: number) => {
    const m = at(x, 0, z), t = H - 1.05; for (const [w, d] of [[0.84, 0.58], [0.58, 0.84]]) box('gravier', w, t - y, d, 0, (t + y) / 2, 0, m); box('gravier', 1.04, 0.34, 1.04, 0, y + 0.17, 0, m); box('gravier', 0.92, 0.1, 0.92, 0, y + 0.39, 0, m); solide(0.9, 9, 0.9, 0, 4.5, 0, m);
    for (let q = 0; q < 5; q++) { const w = 0.86 + q * 0.14; box('bleu', w, 0.21, w, 0, t + 0.1 + q * 0.21, 0, m); for (let j = 0; j < 4; j++) for (const c of [-0.25, 0, 0.25]) add('filet', new THREE.BoxGeometry(0.05, 0.17, 0.02).translate(c * w, t + 0.1 + q * 0.21, w / 2 + 0.005), m.clone().multiply(at(0, 0, 0, (j * PI) / 2))); }
  };
  Z.slice(0, 5).forEach((z, i) => { for (const k of [-1, 1]) { const y = i > 3 ? CHOEUR : 0; pilier(k * N, z, y); if (i > 2) { pilier(k * (N + 1.45), z, y); for (let q = 1; q < 5; q++) box('gravier', 0.9, 0.3, 0.44, k * (N + 0.72), y + q * 1.6, z); } } });
  // Murs qui ferment la tribune et le chœur, abside en cul-de-four et ses lancettes.
  for (const k of [-1, 1]) { box('mur', X - N, 15, 0.5, k * (X + N) / 2, 7.5, 41.9, undefined, true); box('mur', 0.4, 15, 4.6, k * (X + 0.2), 7.5, 2.25, undefined, true); box('mur', 0.3, 9.1, 2.4, k * (N + 0.15), 4.55, 42.9, undefined, true); }
  nappe('voute', 30, 1, (u, v) => { const a = u * PI; return [Math.cos(a) * N, H + Math.sin(a) * N, 44 - v * 2.5]; });
  nappe('voute', 30, 1, (u, v) => { const a = PI - u * PI; return [Math.cos(a) * N, H + Math.sin(a) * N, v * 4.5]; }); for (const k of [-1, 1]) { box('mur', X - N + 0.3, 0.3, 4.6, (k * (X + N)) / 2, H + 0.1, 2.25); for (let q = 0; q < 4; q++) box('bleu', 0.2 + (4 - q) * 0.14, 0.2, 0.75, k * (N - 0.1 - (4 - q) * 0.07), H - 0.12 - q * 0.2, 44); } // tribune, et consoles de l'arc du chœur
  nappe('mur', 48, 1, (u, v) => { const a = u * PI; return [Math.cos(a) * N, v * H, 44 + Math.sin(a) * N]; }); nappe('mur', 48, 20, (u, v) => { const a = u * PI, b = (v * PI) / 2; return [Math.cos(a) * N * Math.cos(b), H + N * Math.sin(b), 44 + Math.sin(a) * N * Math.cos(b)]; });
  for (let i = -2; i <= 2; i++) { const m = at(0, 0, 44, i * 0.56 + PI).multiply(at(0, 0, -N + 0.07)), a = arc(0.92, 3.1, 5.6); vitrail(a, VIF, m, 0.02, 3); add('bleuNuit', plate(arc(1.16, 3, 5.62), [a], 0, 0.1), m); } solide(11, 9, 0.4, 0, 4.5, 49.1); add('filet', new THREE.TorusGeometry(N - 0.03, 0.02, 5, 48, PI).rotateX(PI / 2).translate(0, H + 0.02, 44));

  // --- Bras du transept : plafond à caissons, grand vitrail bleu, rayonnages serrés ------------------
  const nl = 5; const rayon = (m: THREE.Matrix4, w: number, h: number, double = false, n0 = 0) => { // meuble d'acajou à tablettes, garni de livres
    const e = double ? 0.34 : 0.17, n = Math.max(1, Math.round(w / 0.95)); box('acajou', w, h, double ? 0.04 : e * 2 - 0.3, 0, h / 2, double ? 0 : -0.12, m); solide(w, h, e * 2, 0, h / 2, 0, m); for (const k of [-1, 1]) box('acajou', 0.05, h, e * 2 + 0.04, k * w / 2, h / 2, 0, m); box('acajou', w + 0.1, 0.06, e * 2 + 0.08, 0, h + 0.02, 0, m); box('acajou', w, 0.12, e * 2, 0, 0.06, 0, m);
    for (const d of double ? [0, PI] : [0]) { const q = m.clone().multiply(at(0, 0, 0, d)), L = Math.round(h / 0.4); for (let j = 0; j <= L; j++) box('acajou', w, 0.028, e, 0, 0.12 + (j * (h - 0.14)) / L, e / 2 + 0.01, q); for (let i = 1; i < n; i++) box('acajou', 0.03, h - 0.1, e, -w / 2 + (i * w) / n, h / 2, e / 2 + 0.01, q);
      for (let j = 0; j < L; j++) for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(w / n - 0.03, (h - 0.14) / L - 0.03), uv = g.getAttribute('uv'), c = (i * 2 + j + n0) % 3, r = (j * 5 + i * 2 + n0) % 6; for (let a = 0; a < 4; a++) uv.setXY(a, (c * 683 + 16 + uv.getX(a) * 651) / 2048, 1 - ((r + 1) * 341.33 - 25 - uv.getY(a) * 312) / 2048); add('livres', g.translate(-w / 2 + ((i + 0.5) * w) / n, 0.12 + ((j + 0.5) * (h - 0.14)) / L, e * 0.72), q, false, true); } }
  };
  for (const k of [-1, 1]) {
    const m = at(k * XT, 0, 27, (-k * PI) / 2), xm = k * (X + XT) / 2; add('mur', plate(rect(-4.6, 0, 4.6, 10), [], -0.5, 0), m, true); for (const z of [22.7, 31.3]) box('mur', XT - X + 0.5, 10, 0.4, xm, 5, z, undefined, true); box('mur', XT - X + 0.6, 0.3, 9, xm, 9.75, 27);
    for (let i = 0; i < 4; i++) box('mur', XT - X, 0.34, 0.22, xm, 9.45, 23.3 + i * 2.45); for (const x of [0.35, 2.1, 3.85]) box('mur', 0.22, 0.34, 8.4, k * (X + x), 9.45, 27); box('bleu', 0.5, 0.5, 9, k * (X - 0.05), H + 0.25, 27);
    triplet(m, BLEU, 3.6, 2.9, 1.5, 0.02); add('filet', archBand(arc(5.3, 6, 6.2), arc(5.2, 6, 6.2), 0, 0.02), m); for (const x of [-3.3, 3.3]) { add('bleuNuit', plate(arc(1.5, 0, 4.1, x), [], 0, 0.03), m); } box('bleu', 5, 0.3, 0.16, 0, 3.35, 0.06, m);
    rayon(m.clone().multiply(at(0, 0, 0.2)), 8.2, 2.7, false, 1); for (let i = 0; i < 4; i++) rayon(at(k * (X + 1.3), 0, 23.9 + i * 2.05, 0), 3.1, i % 3 ? 2.3 : 2.9, true, i * 2 + 1); for (const s of [0, 1]) rayon(at(k * (XT - 2), 0, 22.95 + s * 8.1, s * PI), 2.6, 2.3, false, s + 3);
    for (let i = 0; i < 2; i++) { const p = paroi(k, Z[i], Z[i + 1]); rayon(p.clone().multiply(at(0, 0, 0.24)), 6.4, 2.35, false, i + nl); }
  }

  // --- Tribune de l'orgue, tambour des portes et rosace ------------------------------------------------
  const portes: [number, number][] = [[-5.6, 2.1], [0, 2.6], [5.6, 2.1]];
  { const arcs = portes.map(([x, w]) => arc(w, 0, 3, x)); add('mur', plate([[-X - 0.5, 0], ...arcs.flat(), [X + 0.5, 0], [X + 0.5, 15], [-X - 0.5, 15]], [rond(1.3, 0, 8.4)], -0.6, 0), undefined, true); vitrail(rond(1.3, 0, 8.4), ROSE, at(0, 0, 0), -0.2); add('bleu', plate(rond(1.5, 0, 8.4), [rond(1.28, 0, 8.4)], -0.2, 0.12)); solide(X * 2, 4, 0.4, 0, 2, -0.5);
    const jaune = new THREE.Mesh(new THREE.PlaneGeometry(14, 2).translate(0, 3.9, -0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.25, 0.42) })); extra.add(jaune);
    for (const [x, w] of portes) { box('porte', w, 3.02, 0.12, x, 1.5, -0.3); box('porte', w, 0.16, 0.3, x, 3.05, -0.2); box('toileNoire', 0.02, 3, 0.02, x, 1.5, -0.23); for (const k of [-0.5, 0.5]) for (const [y, h] of [[0.5, 0.7], [1.35, 0.7], [2.3, 0.9]]) { box('acajou', w * 0.36, h, 0.05, x + k * w * 0.5, y, -0.23); box('porte', w * 0.28, h - 0.16, 0.05, x + k * w * 0.5, y, -0.21); } box('laiton', w * 0.86, 0.05, 0.05, x, 1.25, -0.15); for (const k of [-0.25, 0, 0.25]) box('porte', 0.05, 1.4, 0.06, x + k * w, 3.7, -0.34); add('acajou', archBand(arc(w + 0.3, 0, 3, x), arc(w, 0, 3, x), -0.02, 0.07)); }
    box('mur', X * 2, 0.35, 4.1, 0, 5.2, 2.05); box('bleu', X * 2, 0.3, 0.3, 0, 5.15, 4.1); for (const x of [-9, -3, 3, 9]) box('mur', 0.25, 0.2, 4, x, 4.95, 2); for (const z of [0.3, 3.8]) box('mur', X * 2, 0.2, 0.25, 0, 4.95, z); garde(-X, X, 5.38, 4.12);
    for (const k of [-1, 1]) { box('acajou', 2.2, 3.1, 0.9, k * 3, 6.9, 1.2); box('acajou', 2.4, 0.16, 1.06, k * 3, 8.5, 1.2); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, h = 1.5 + 0.7 * (1 - Math.abs(u)) + (i % 2) * 0.1; cyl('etain', 0.09, 0.09, h, k * 3 + u * 0.9, 6.5, 1.7, 10); cyl('etain', 0.09, 0.03, 0.25, k * 3 + u * 0.9, 6.25, 1.7, 10); } for (const u of [-1, 0, 1]) { const y = u ? 8.58 : 8.58; add('acajou', new THREE.ConeGeometry(0.34, u ? 0.8 : 1.4, 4).rotateY(PI / 4).translate(k * 3 + u * 0.85, y + (u ? 0.4 : 0.7), 1.2)); } box('acajou', 2.3, 0.5, 1.1, k * 3, 5.7, 1.25); }
    for (const k of [-1, 1]) { box('porte', 3.6, 1.9, 0.08, k * 10.4, 0.95, 0.3); for (let i = 0; i < 5; i++) box('acajou', 0.62, 1.6, 0.05, k * 10.4 + (i - 2) * 0.7, 0.95, 0.36); } }
  /** Garde-corps gris à grands ajours carrés. */
  function garde(x0: number, x1: number, y: number, z: number, m?: THREE.Matrix4) { const n = Math.round((x1 - x0) / 0.3), s = (x1 - x0) / n; box('bleu', x1 - x0, 0.12, 0.24, (x0 + x1) / 2, y + 0.94, z, m); box('bleu', x1 - x0, 0.14, 0.2, (x0 + x1) / 2, y + 0.07, z, m); box('bleu', x1 - x0, 0.07, 0.12, (x0 + x1) / 2, y + 0.5, z, m); for (let i = 0; i <= n; i++) box('bleu', 0.09, 0.8, 0.12, x0 + i * s, y + 0.5, z, m); solide(x1 - x0, 1, 0.24, (x0 + x1) / 2, y + 0.5, z, m); }
  for (const k of [-1, 1]) garde(k > 0 ? 6 : -12.2, k > 0 ? 12.2 : -6, 0, 4.5);

  // --- Chœur : stalles de béton, panneaux à croix, clôture et autel à degrés -----------------------------
  const profil: P2[] = [[0, 0], [0, 0.95], [0.1, 1.12], [0.24, 1.14], [0.3, 1.02], [0.22, 0.9], [0.24, 0.74], [0.52, 0.66], [0.62, 0.56], [0.58, 0.44], [0.46, 0.4], [0.44, 0.1], [0.54, 0]];
  for (const k of [-1, 1]) {
    for (const [x, y, n] of [[7.4, 0.22, 11], [6.05, 0, 9]] as const) { const z0 = 33.3, pas = 0.66, sol = CHOEUR + y; if (y) box('pierreAutel', 1.3, 0.22, n * pas + 0.3, k * (x - 0.3), CHOEUR + 0.11, z0 + (n * pas) / 2, undefined, true);
      for (let i = 0; i <= n; i++) add('stalle', plate(profil, [], -0.05, 0.05), at(k * x, sol, z0 + i * pas, k > 0 ? PI : 0)); box('stalle', 0.09, 1, n * pas, k * (x + 0.03), sol + 0.5, z0 + (n * pas) / 2); box('acajou', 0.44, 0.05, n * pas, k * (x - 0.27), sol + 0.44, z0 + (n * pas) / 2); solide(0.6, 1, n * pas, k * (x - 0.25), sol + 0.5, z0 + (n * pas) / 2); }
    const m = at(k * 7.62, CHOEUR, 36.95, (-k * PI) / 2); box('bleu', 7.5, 2.05, 0.16, 0, 1.02, 0, m, true); box('bleuNuit', 7.6, 0.14, 0.3, 0, 2.08, 0, m); for (let i = 0; i < 10; i++) { croix(m, -3.38 + i * 0.75, 1.68, 0.085, 0.52, i % 3); for (const s of [-1, 1]) box('bleuNuit', 0.03, 0.6, 0.03, -3.38 + i * 0.75 + s * 0.33, 1.68, 0.09, m); }
    cyl('fer', 0.022, 0.022, 8, 0, 0, 0, 6, new THREE.Matrix4().makeRotationX(PI / 2).setPosition(k * 8.2, 4.1, 33)); for (const z of [33, 37, 41]) cyl('fer', 0.018, 0.018, 3.5, k * 8.2, CHOEUR, z, 6); // rampe de fer
    garde(k > 0 ? 1.9 : -4.6, k > 0 ? 4.6 : -1.9, CHOEUR, 42.3); garde(k > 0 ? 1.9 : -4.6, k > 0 ? 4.6 : -1.9, CHOEUR + 0.95, 42.3);
  }
  { const m = at(0, CHOEUR, 44.2, PI); for (let i = 0; i < 3; i++) box('pierreAutel', 5.4 - i * 0.6, 0.16, 3.6 - i * 0.6, 0, 0.08 + i * 0.16, 0.3, m, true); const y = 0.48; box('pierreAutel', 3.5, 0.95, 0.9, 0, y + 0.48, 0.5, m, true); box('marbre', 3.7, 0.1, 1.05, 0, y + 1, 0.5, m); for (let i = 0; i < 5; i++) croix(m, -1.36 + i * 0.68, y + 0.5, 0.96, 0.56, 1 + (i % 2));
    for (let i = 0; i < 5; i++) { const w = 3.5 - i * 0.62; box('pierreAutel', w, 0.42, 0.7, 0, y + 1.2 + i * 0.4, -0.25, m); for (const k of [-1, 1]) croix(m, k * (w / 2 - 0.2), y + 1.22 + i * 0.4, 0.105, 0.26, 2); } solide(3.5, 3, 0.8, 0, 2, -0.25, m);
    add('pierreAutel', plate([[-0.55, 0], [-0.55, 1.1], [0, 1.75], [0.55, 1.1], [0.55, 0]], [arc(0.5, 0.15, 0.75)], 0, 0.4), m.clone().multiply(at(0, y + 1.05, 0))); add('toileNoire', plate(arc(0.5, 0.15, 0.75), [], 0.02, 0.05), m.clone().multiply(at(0, y + 1.05, 0.1)));
    cyl('pierreAutel', 0.2, 0.26, 2.5, 0, y + 3, -0.25, 14, m); cyl('pierreAutel', 0.3, 0.34, 0.2, 0, y + 2.95, -0.25, 14, m); add('pierreAutel', new THREE.CylinderGeometry(0.42, 0.2, 0.6, 8).translate(0, y + 5.75, -0.25), m); for (let i = 0; i < 8; i++) croix(m.clone().multiply(at(0, y + 5.78, -0.25, (i * PI) / 4 + PI / 8)), 0, 0, 0.31, 0.17, 1); box('pierreAutel', 0.66, 0.1, 0.66, 0, y + 6.1, -0.25, m); cyl('pierreAutel', 0.03, 0.14, 0.5, 0, y + 6.15, -0.25, 8, m); }

  // --- Chaire contre un pilier, bénitier, lampadaires et lustres ------------------------------------------
  { const px = -N + 1.15, pz = Z[2], oct = (r: number, r1: number, h: number, y: number, k: string) => add(k, new THREE.CylinderGeometry(r, r1, h, 8).rotateY(PI / 8).translate(px, y, pz)); oct(0.34, 0.5, 1.3, 0.65, 'pierreAutel'); oct(0.92, 0.36, 0.5, 1.5, 'bleu'); oct(0.92, 0.92, 1.05, 2.25, 'bleu'); oct(1, 1, 0.12, 2.82, 'bleuNuit'); solide(1.2, 2.8, 1.2, px, 1.4, pz);
    for (let i = 0; i < 8; i++) croix(at(px, 2.25, pz, (i * PI) / 4), 0, 0, 0.858, 0.6, 3); oct(1.42, 1.3, 0.16, 4.9, 'acajou'); oct(1.5, 1.5, 0.08, 5.02, 'porte'); oct(0.9, 1.4, 0.3, 5.2, 'porte'); for (let i = 0; i < 8; i++) { const m = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(px, 4.815, pz); if (i % 2) croix(m.multiply(at(Math.cos((i * PI) / 4) * 0.6, Math.sin((i * PI) / 4) * 0.6, 0)), 0, 0, 0, 0.3, 2); } box('acajou', 0.8, 2, 0.1, px - 0.68, 3.9, pz); }
  const vase = (x: number, z: number) => { add('bleu', new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.34, 0.1], [0.16, 0.2], [0.13, 0.42], [0.3, 0.56], [0.44, 0.8], [0.4, 0.94], [0.48, 1], [0.44, 1.04], [0.34, 0.95], [0, 0.85]].map(([r, y]) => new THREE.Vector2(r, y)), 24).translate(x, 0, z)); solide(0.7, 1, 0.7, x, 0.5, z); }; vase(-N + 0.95, Z[1]); vase(N - 0.95, Z[1]); vase(N - 1, Z[3] - 1);
  const globe = (x: number, y: number, z: number, r = 0.14) => add('lampe', new THREE.SphereGeometry(r, 14, 10).translate(x, y, z)), v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), tube = (k: string, e: number, ...p: THREE.Vector3[]) => add(k, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 14, e, 6));
  for (const [z, y] of [[9, 7.1], [27, 7.1]]) { const c = H + 6.7; cyl('laiton', 0.018, 0.018, c - y - 0.6, 0, y + 0.6, z, 6); add('laiton', new THREE.LatheGeometry([[0, -0.55], [0.1, -0.5], [0.16, -0.36], [0.07, -0.2], [0.2, 0], [0.1, 0.2], [0.05, 0.5], [0.12, 0.62], [0, 0.72]].map(([r, h]) => new THREE.Vector2(r, h)), 16).translate(0, y, z)); add('laiton', new THREE.TorusGeometry(0.62, 0.035, 8, 36).rotateX(PI / 2).translate(0, y - 0.05, z));
    for (let i = 0; i < 10; i++) { const a = (i * PI) / 5, s = Math.sin(a), q = Math.cos(a), h = i % 2 ? 0.22 : 0; tube('laiton', 0.022, v3(s * 0.14, y - 0.1, z + q * 0.14), v3(s * 0.5, y - 0.3, z + q * 0.5), v3(s * 0.85, y - 0.12 + h, z + q * 0.85), v3(s * 0.96, y + 0.04 + h, z + q * 0.96)); cyl('laiton', 0.07, 0.03, 0.08, s * 0.96, y + 0.02 + h, z + q * 0.96, 10); globe(s * 0.96, y + 0.2 + h, z + q * 0.96, 0.11); tube('laiton', 0.012, v3(s * 0.62, y, z + q * 0.62), v3(s * 0.34, y + 0.5, z + q * 0.34), v3(s * 0.05, y + 0.62, z + q * 0.05)); } }
  for (const [x, z] of [[6.6, 18], [-6.6, 18]]) { for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + 0.78, s = Math.sin(a), q = Math.cos(a); tube('laiton', 0.032, v3(x + s * 0.42, 0.02, z + q * 0.42), v3(x + s * 0.2, 0.5, z + q * 0.2), v3(x + s * 0.1, 1.6, z + q * 0.1), v3(x + s * 0.26, 2.5, z + q * 0.26), v3(x + s * 0.14, 2.9, z + q * 0.14)); } add('laiton', new THREE.TorusGeometry(0.26, 0.03, 6, 24).rotateX(PI / 2).translate(x, 2.45, z)); solide(0.5, 2, 0.5, x, 1, z); for (let i = 0; i < 9; i++) { const a = (i * PI) / 4, r = i === 8 ? 0 : i % 2 ? 0.72 : 0.48, h = i === 8 ? 3.7 : i % 2 ? 3.05 : 3.35; tube('laiton', 0.02, v3(x, 2.7, z), v3(x + Math.sin(a) * r * 0.7, 2.75, z + Math.cos(a) * r * 0.7), v3(x + Math.sin(a) * r, h - 0.12, z + Math.cos(a) * r)); globe(x + Math.sin(a) * r, h, z + Math.cos(a) * r); } }
  for (const k of [-1, 1]) for (const z of [13.5, 22.5]) globe(k * (X - 0.25), 3.6, z, 0.09);

  // --- Tables de lecture bout à bout, chaises de bois à barreaux ---------------------------------------------
  const pied = (x: number, z: number, y: number, a = 0.06) => box('bois', a, y, a, x, y / 2, z);
  const chaise = (x: number, z: number, cap: number) => { const m = at(x, 0, z, cap), p = (w: number, h: number, d: number, a: number, y: number, c: number) => box('bois', w, h, d, a, y, c, m); p(0.42, 0.035, 0.42, 0, 0.45, 0); for (const a of [-0.18, 0.18]) { p(0.04, 0.45, 0.04, a, 0.22, 0.18); p(0.04, 0.9, 0.04, a, 0.45, -0.19); p(0.025, 0.025, 0.36, a, 0.2, 0); } p(0.4, 0.09, 0.025, 0, 0.84, -0.195); p(0.36, 0.05, 0.025, 0, 0.58, -0.195); for (const a of [-0.09, 0, 0.09]) p(0.025, 0.24, 0.02, a, 0.7, -0.195); };
  for (const k of [-1, 1]) for (let i = 0; i < 8; i++) {
    const z = 7.1 + i * 2.75; if (Math.abs(z - 21.5) < 1 && k < 0) continue; for (const c of [0, 1]) { const x = k * (1.95 + c * 1.85) - 0.1 * k; box('bois', 1.78, 0.045, 0.86, x, 0.765, z); box('bois', 1.62, 0.1, 0.72, x, 0.69, z); for (const a of [-0.78, 0.78]) for (const d of [-0.34, 0.34]) pied(x + a, z + d, 0.74); for (const a of [-0.45, 0.45]) for (const d of [-1, 1]) { const g = Math.sin(i * 7.3 + a * 11 + d * 5 + c * 3 + k), e = g > 0.6 ? 0.3 : 0; chaise(x + a + g * 0.05, z + d * (0.72 + e), (d > 0 ? PI : 0) + g * 0.18 + (e ? 0.3 : 0)); if (g < -0.3) { box('blanc', 0.42, 0.012, 0.29, x + a, 0.795, z + d * 0.2); if (g < -0.7) box(g < -0.85 ? 'rouge' : 'vernis', 0.19, 0.045, 0.26, x + a * 0.4, 0.81, z + d * 0.12); } } }
    solide(3.7, 0.8, 0.95, k * 2.85, 0.4, z);
  }

  // --- Assemblage ------------------------------------------------------------------------------------------------
  const group = new THREE.Group(), pieces: Float32Array[] = []; propres.etain = new THREE.MeshStandardMaterial({ color: '#a9a8a0', roughness: 0.4, metalness: 0.6 });
  for (const [k, c] of chantiers) { const r = c.build(); pieces.push(r.vertices); for (const o of [...r.group.children] as THREE.Mesh[]) { o.userData.cle = k; if (!(k in mats) && !DERIVES[k]) o.material = propres[k]; group.add(o); } }
  for (const g of vitres) extra.add(new THREE.Mesh(g, verre)); group.add(extra); group.position.y = Y;
  const vertices = new Float32Array(pieces.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of pieces) { vertices.set(a, o); o += a.length; } for (let i = 1; i < vertices.length; i += 3) vertices[i] += Y;
  group.traverse((x) => { x.castShadow = x.receiveShadow = false; });
  // Ces lampes n'éclairent que le visiteur : la salle calcule sa propre lumière.
  for (const [c, f, x, y, z] of [['#fff0dc', 50, 0, 7, 9], ['#eef2ff', 50, 0, 7, 24], ['#ffe3ac', 60, 0, 9, 38]] as const) { const l = new THREE.PointLight(c, f, 26, 1.6); l.position.set(x, y, z); group.add(l); }
  const lumiere = new Lumiere(group, propres, DERIVES, `${FORME}`, CALCUL, ['poli'], new THREE.Vector3(0, Y, 0));
  return {
    titre: 'Bibliothèque', note: 'On y lit en silence', group, vertices, habiller: (v) => lumiere.habiller(v), rendre: () => lumiere.rendre(),
    seuils: [{ arrivee: new THREE.Vector3(0, Y + 0.05, 2.2), cap: 0, sortie: new THREE.Vector3(0, Y, 0.4), texte: 'Sortir sur le parvis' }],
    air: { brume: '#8f8c88', pres: 30, loin: 190, ciel: '#f3f5fa', sol: '#a89a88', force: 0.85, reflets: 0.25 },
  };
}
