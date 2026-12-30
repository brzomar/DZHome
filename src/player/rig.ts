import * as THREE from 'three';
import { lerp, smoothstep } from '../core/math';
import { Drape, type Ring } from './drape';
import { assembler } from './assemblage';
import { garcon } from './garcon';
import { aadjarTex, checheTex, drapTex, hairTex, haikTex, kachabiaTex } from './fabric';

export type Look = 'femme' | 'homme' | 'garcon';

export interface Limb { up: THREE.Group; low: THREE.Group }
export interface Rig {
  root: THREE.Group; hips: THREE.Group; chest: THREE.Group; head: THREE.Group;
  armL: Limb; armR: Limb; legL: Limb & { foot: THREE.Group }; legR: Limb & { foot: THREE.Group };
  drapes: Drape[];
  /** Amplitude des bras : réduite sous le haïk. */
  armSwing: number;
  /** Longueur de foulée : plus courte et plus rapide sous le haïk. */
  stride: number;
  /** Bras droit replié, main retenant le tissu. */
  holds: boolean;
  /** Rythme des pas : plus rapide pour de petites jambes. */
  cadence?: number;
  /** Hauteur visée par la caméra, si ce n'est pas celle d'un adulte. */
  regard?: number;
}

/** Position debout du buste et de la tête, pour déformer le tissu par rapport au repos. */
export const REST = { hips: 0.93, chest: 1.01, head: 1.51 };

export const mat = (color: string, roughness = 0.9, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o;
};
export const joint = (p: THREE.Object3D, x: number, y: number, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };

/** Tête sculptée à partir d'une sphère ; `inflate` en tire une coque pour cheveux et barbe. */
export function headGeo(inflate = 0, enfant = false) {
  const g = new THREE.SphereGeometry(1, 56, 44), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const jaw = smoothstep(0, -0.95, y) * (enfant ? 0.35 : 1), face = smoothstep(0.1, 0.9, z);
    let X = x * (0.094 - jaw * 0.026), Y = y * (enfant && y < 0 ? 0.114 : 0.123), Z = z * (0.106 - jaw * 0.012) + jaw * 0.014 * face;
    Z += face * 0.006 * Math.exp(-(((y - 0.3) / 0.16) ** 2));                                 // arcade
    Z -= 0.012 * Math.exp(-(((y - 0.1) / 0.13) ** 2) - (((Math.abs(x) - 0.4) / 0.2) ** 2)) * face; // orbites
    X += Math.sign(x) * 0.004 * Math.exp(-(((y + 0.18) / 0.2) ** 2)) * face;                    // pommettes
    Z += 0.007 * Math.exp(-(((y + 0.86) / 0.16) ** 2) - ((x / 0.32) ** 2)) * face;              // menton
    const l = Math.hypot(x, y, z) || 1;
    p.setXYZ(i, X + (x / l) * inflate, Y + (y / l) * inflate, Z + (z / l) * inflate);
  }
  g.computeVertexNormals();
  return g;
}

export function buildHead(chest: THREE.Object3D, look: Look) {
  const man = look === 'homme', enfant = look === 'garcon';
  const skin = mat(man ? '#b07c56' : enfant ? '#b98560' : '#c18e68', 0.62), dark = mat('#1a1210', 0.75), white = mat('#efe9e2', 0.35), iris = mat(man ? '#2c190f' : '#3a2415', 0.12);
  const head = joint(chest, 0, man ? 0.478 : enfant ? 0.418 : 0.5), Y = 0.185;
  if (enfant) head.scale.setScalar(1.42);
  mesh(new THREE.CylinderGeometry(enfant ? 0.036 : 0.046, enfant ? 0.044 : 0.058, 0.14, 18), skin, head, 0, 0.03, -0.012);
  mesh(headGeo(0, enfant), skin, head, 0, Y);
  // Nez : arête, pointe et ailes.
  mesh(new THREE.CapsuleGeometry(0.0095, 0.034, 4, 12).rotateX(-0.3), skin, head, 0, Y + 0.002, 0.106);
  mesh(new THREE.SphereGeometry(0.0145, 14, 10).scale(1, 0.85, 1), skin, head, 0, Y - 0.022, 0.114);
  const lips = mat(man ? '#90553f' : enfant ? '#a2634f' : '#a8584a', 0.55);
  if (enfant) { // léger sourire, qui suit l'arrondi du visage
    const sourire = new THREE.CatmullRomCurve3([-1, -0.5, 0, 0.5, 1].map((t) => new THREE.Vector3(t * 0.021, Y - 0.062 + t * t * 0.0065, 0.0945 - t * t * 0.005)));
    mesh(new THREE.TubeGeometry(sourire, 20, 0.0026, 8), lips, head);
    mesh(new THREE.CapsuleGeometry(0.0032, 0.014, 4, 10).rotateZ(Math.PI / 2), lips, head, 0, Y - 0.0665, 0.0925);
  } else {
    mesh(new THREE.CapsuleGeometry(0.0048, 0.03, 4, 10).rotateZ(Math.PI / 2), lips, head, 0, Y - 0.0555, 0.1015);
    mesh(new THREE.CapsuleGeometry(0.0056, 0.023, 4, 10).rotateZ(Math.PI / 2), lips, head, 0, Y - 0.064, 0.1005);
  }
  for (const k of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.0148, 18, 14).scale(1.12, man ? 0.6 : 0.82, 0.7), white, head, k * 0.035, Y + 0.016, 0.0875);
    mesh(new THREE.SphereGeometry(enfant ? 0.0112 : 0.0092, 16, 12).scale(1, 1, 0.55), iris, head, k * 0.0345, Y + (enfant ? 0.0145 : 0.0155), enfant ? 0.0955 : 0.0962);
    // Paupière et trait de cils.
    mesh(new THREE.SphereGeometry(0.0158, 16, 8, 0, 6.29, 0, 0.92).scale(1.12, 0.86, 0.74), skin, head, k * 0.035, Y + 0.0172, 0.0872);
    mesh(new THREE.BoxGeometry(0.031, man || enfant ? 0.0022 : 0.0036, 0.004), dark, head, k * 0.035, Y + (man ? 0.0212 : 0.0272), man ? 0.0985 : 0.0972);
    if (man) { // regard posé : paupières plus fermées
      mesh(new THREE.SphereGeometry(0.0162, 16, 8, 0, 6.29, 0, 1.22).scale(1.14, 0.86, 0.76), skin, head, k * 0.035, Y + 0.0155, 0.0872);
      mesh(new THREE.SphereGeometry(0.016, 16, 8, 0, 6.29, 1.98, 1.17).scale(1.14, 0.86, 0.76), skin, head, k * 0.035, Y + 0.0155, 0.0872);
    }
    const brow = mesh(new THREE.CapsuleGeometry(man ? 0.0036 : 0.0032, 0.028, 4, 8).rotateZ(Math.PI / 2), dark, head, k * 0.036, Y + 0.045, 0.0985);
    brow.rotation.set(0, k * 0.35, k * (enfant ? -0.12 : 0.05));
    mesh(new THREE.SphereGeometry(0.021, 14, 12).scale(0.42, 1.2, 0.8), skin, head, k * 0.094, Y - 0.002, -0.006);
  }
  return { head, skin, Y };
}

function buildLegs(hips: THREE.Object3D, cloth: THREE.Material, shoe: THREE.Material, skin: THREE.Material, open: boolean) {
  const leg = (k: number) => {
    const up = joint(hips, k * 0.088, -0.03);
    mesh(new THREE.CylinderGeometry(0.084, 0.064, 0.42, 16), cloth, up, 0, -0.21);
    const low = joint(up, 0, -0.42);
    mesh(new THREE.SphereGeometry(0.065, 14, 10), cloth, low);
    mesh(new THREE.CylinderGeometry(0.064, 0.05, 0.33, 16), cloth, low, 0, -0.165);
    mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.12, 14), skin, low, 0, -0.36);
    const foot = joint(low, 0, -0.41);
    if (open) mesh(new THREE.SphereGeometry(0.042, 16, 10).scale(0.9, 0.7, 2.4), skin, foot, 0, -0.022, 0.05);
    mesh(new THREE.SphereGeometry(0.05, 18, 12, 0, 6.29, 0, Math.PI * 0.62).scale(0.96, 0.95, 1.75), shoe, foot, 0, -0.036, open ? 0.085 : 0.055);
    mesh(new THREE.CapsuleGeometry(0.046, 0.15, 4, 14).rotateX(Math.PI / 2).scale(1, 0.24, 1), mat('#2b1d14'), foot, 0, -0.058, 0.05);
    return { up, low, foot };
  };
  return { legL: leg(1), legR: leg(-1) };
}

export function hand(p: THREE.Object3D, skin: THREE.Material, k: number) {
  const h = joint(p, 0, 0);
  mesh(new THREE.SphereGeometry(0.035, 16, 12).scale(0.52, 1.1, 0.95), skin, h, 0, -0.03);
  for (let i = 0; i < 4; i++) mesh(new THREE.CapsuleGeometry(0.0078, 0.042, 4, 8), skin, h, 0, -0.086 + Math.abs(i - 1.4) * 0.004, 0.022 - i * 0.0155).rotation.z = k * 0.12;
  mesh(new THREE.CapsuleGeometry(0.009, 0.03, 4, 8), skin, h, -k * 0.006, -0.042, 0.036).rotation.x = -0.5;
  return h;
}

/** Surface paramétrée : `f` donne le point pour u (tour) et v (descente) entre 0 et 1. */
export function surface(nu: number, nv: number, f: (u: number, v: number) => [number, number, number]) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i) + 0.5, 0.5 - p.getY(i)));
  g.computeVertexNormals();
  return g;
}

/** Chèche blanc : enroulé sur le crâne, il encadre le visage et entoure le cou. */
function cheche(head: THREE.Object3D, Y: number) {
  const rings = [
    [0.148, 0.004, 0.004, -0.012], [0.143, 0.05, 0.056, -0.012], [0.122, 0.086, 0.096, -0.01], [0.085, 0.109, 0.12, -0.006], [0.045, 0.116, 0.127, -0.006], [0, 0.114, 0.125, -0.008],
    [-0.05, 0.106, 0.119, -0.008], [-0.1, 0.095, 0.11, -0.002], [-0.14, 0.092, 0.108, 0.004], [-0.18, 0.096, 0.104, 0.004], [-0.22, 0.098, 0.1, 0], [-0.26, 0.09, 0.09, -0.004],
  ];
  const curve = [0, 1, 2, 3].map((k) => new THREE.CatmullRomCurve3(rings.map((r, i) => new THREE.Vector3(i, r[k], 0))));
  const geo = surface(120, 110, (u, v) => {
    const [y, rx, rz, cz] = curve.map((c) => c.getPoint(v).y);
    const t = (y + 0.04) / 0.101, a0 = Math.abs(t) < 1 ? 1.12 * Math.sqrt(1 - t * t) : 0, a = lerp(a0, Math.PI * 2 - a0, u), s = Math.sin(a), c = Math.cos(a);
    // Tours de tissu superposés : bourrelets inclinés, qui se croisent sur la nuque.
    const pli = (q: number) => Math.abs(Math.sin(q)) ** 0.7, haut = smoothstep(0.14, 0.09, y), cou = smoothstep(-0.09, -0.15, y);
    const crane = pli(y * 78 + s * 1.3 + c * 0.9) * 0.0075 + pli(y * 105 - s * 1.9) * 0.0035;
    const gorge = pli(y * 72 + s * 1.1 - c * 0.5) * 0.011 + pli(y * 120 - s * 1.5 + c) * 0.004;
    const d = lerp(crane * haut, gorge, cou);
    // Le bord vient se plaquer sur le visage.
    const bord = a0 > 0 ? 0.016 * (1 - smoothstep(0, 0.045, Math.min(u, 1 - u))) : 0;
    return [(rx + d - bord) * s, Y + y, (rz + d - bord) * c + cz];
  });
  mesh(geo, mat('#ffffff', 0.9, { ...checheTex(), bumpScale: 0.5, side: THREE.DoubleSide }), head);
}

function man(): Rig {
  const uni = drapTex(), cape = drapTex(true);
  const cloth = mat('#ffffff', 0.95, { ...uni, bumpScale: 0.8, side: THREE.DoubleSide }), capuche = mat('#ffffff', 0.95, { ...cape, bumpScale: 1.2, side: THREE.DoubleSide });
  const lining = mat('#d9cdb2', 0.95, { side: THREE.DoubleSide }), shirt = mat('#eeebe3', 0.9), cord = mat('#94734a', 0.85);
  const robe = mat('#ffffff', 0.95, { ...kachabiaTex(), bumpScale: 1.4, side: THREE.DoubleSide });
  const root = new THREE.Group(), hips = joint(root, 0, REST.hips), chest = joint(hips, 0, 0.08);
  const { head, skin, Y } = buildHead(chest, 'homme');
  // Barbe fournie et taillée, extraite du volume de la tête.
  mesh(headGeo(0.0075), mat('#ffffff', 0.85, { map: hairTex('#2a1c14', (x, y, z) => {
    if (z < -0.02) return 0;
    const ax = Math.abs(x), jaw = -0.46 - ax * 0.1 + smoothstep(0.42, 0.88, ax) * 0.72;
    const beard = (jaw - y) * 9, tache = Math.min(0.055 - Math.abs(y + 0.375 + ax * ax * 0.55), 0.4 - ax) * 22;
    const goatee = Math.min(0.09 - Math.abs(ax - 0.34), y + 0.72, -0.34 - y) * 16;
    const lips = Math.min(0.27 - ax, y + 0.6, -0.42 - y) > 0 ? -9 : 0;
    return 0.5 + Math.max(beard, tache, goatee) + lips;
  }), alphaTest: 0.5 }), head, 0, Y);
  cheche(head, Y);

  // Robe droite et ample, encolure en V sur une chemise claire.
  const drape = new Drape([
    [1.515, 0.09, 0.086, -0.004], [1.49, 0.125, 0.1, -0.006], [1.455, 0.195, 0.124, -0.006], [1.41, 0.247, 0.142, -0.004], [1.32, 0.246, 0.156], [1.15, 0.24, 0.168],
    [0.95, 0.246, 0.178], [0.75, 0.254, 0.187], [0.5, 0.264, 0.197], [0.3, 0.272, 0.204], [0.13, 0.279, 0.21],
  ] satisfies Ring[], robe, {
    ease: 0.05, open: (y) => Math.max(0, y - 1.39) * 5.5,
    fold: (a, y, k) => k * k * 0.013 * (Math.sin(a * 5 + y * 1.2) + 0.45 * Math.sin(a * 9 - y * 2)) * (0.35 + 0.65 * smoothstep(0.1, 0.5, Math.min(a, Math.PI * 2 - a))) + Math.sin(k * Math.PI) * 0.003 * Math.sin(a * 4 + y * 11),
  });
  root.add(drape.mesh);
  mesh(new THREE.SphereGeometry(1, 28, 20).scale(0.15, 0.12, 0.118), shirt, chest, 0, 0.37, 0.004);
  mesh(new THREE.TorusGeometry(0.083, 0.011, 10, 36).rotateX(Math.PI / 2 + 0.25), shirt, chest, 0, 0.452, 0.012);

  // Large capuche rabattue : elle s'ouvre autour du cou et descend en pointe dans le dos.
  const pw = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
  const rim = (s: number, c: number): [number, number, number] => [0.168 * pw(s, 0.72), 0.388 + 0.172 * ((1 - c) / 2) ** 0.85, c > 0 ? 0.142 * c : -0.168 * -pw(c, 0.55)];
  const hem = (s: number, c: number): [number, number, number] => {
    const x = 0.215 * pw(s, 0.9), q = Math.min(1, Math.abs(x) / 0.215);
    return [x, c > 0 ? lerp(0.352, 0.43, q) : lerp(0.185, 0.43, q ** 1.05), c > 0 ? 0.152 * c : -0.182 * -pw(c, 0.6)];
  };
  mesh(surface(96, 26, (u, v) => {
    const a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), t = Math.min(1, v / 0.92), back = smoothstep(-0.1, -0.8, c), R = rim(s, c), H = hem(s, c);
    const out = Math.sin(t * Math.PI) * lerp(0.014, 0.042, back) + Math.sin(a * 6 + t * 5) * 0.004 * Math.sin(t * Math.PI), under = Math.max(0, v - 0.92) / 0.08 * 0.032;
    return [lerp(R[0], H[0], t) + s * (out - under), lerp(R[1], H[1], t) + under * 0.3, lerp(R[2], H[2], t) + c * (out - under)];
  }), capuche, chest);
  mesh(surface(72, 10, (u, v) => {
    const a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), R = rim(s, c), creux = Math.sin(v * Math.PI) * 0.012;
    return [lerp(R[0], 0.1 * s, v) + s * creux, lerp(R[1], 0.4, v), lerp(R[2], 0.098 * c, v) + c * creux];
  }), lining, chest);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => new THREE.Vector3(...rim(Math.sin((i / 48) * Math.PI * 2), Math.cos((i / 48) * Math.PI * 2)))), true), 120, 0.0045, 8, true), cloth, chest);
  // Cordon et pompon à la pointe.
  mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.06, 6), cord, chest, 0, 0.16, -0.188);
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 10), mat('#d9a83f', 0.3, { metalness: 0.8 }), chest, 0, 0.127, -0.188);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = i % 2 ? 0.009 : 0.005, brin = mesh(new THREE.CylinderGeometry(0.0028, 0.0034, 0.1, 5), cord, chest, Math.sin(a) * r, 0.071, -0.19 + Math.cos(a) * r);
    brin.rotation.set(-Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05);
  }
  // Patte de fermeture au col.
  mesh(new THREE.BoxGeometry(0.044, 0.017, 0.006), cloth, chest, -0.012, 0.362, 0.163).rotation.set(-0.25, 0, 0.35);

  const arm = (k: number): Limb => {
    const up = joint(chest, k * 0.196, 0.378);
    // Manche ample à épaule tombante ; les plis se tassent au coude.
    const manche = (r0: number, r1: number, len: number, pli: (v: number, a: number) => number) => surface(32, 16, (u, v) => {
      const a = u * Math.PI * 2, r = lerp(r0, r1, v) + pli(v, a); return [Math.sin(a) * r * 0.86, -len * v, Math.cos(a) * r];
    });
    mesh(new THREE.SphereGeometry(0.088, 26, 18).scale(0.9, 0.68, 1), cloth, up, 0, -0.018);
    mesh(manche(0.088, 0.09, 0.28, (v, a) => 0.0035 * Math.sin(v * 22 + a * 2) * v), cloth, up, 0, -0.012);
    const low = joint(up, 0, -0.28);
    mesh(new THREE.SphereGeometry(0.0895, 20, 16).scale(0.87, 0.9, 1), cloth, low);
    mesh(manche(0.09, 0.108, 0.185, (v, a) => 0.004 * Math.sin(v * 16 + a * 2) * (1 - v)), cloth, low);
    mesh(manche(0.084, 0.104, 0.182, () => 0), lining, low);
    mesh(new THREE.TorusGeometry(0.108, 0.0032, 6, 36).rotateX(Math.PI / 2).scale(0.86, 1, 1), cloth, low, 0, -0.184);
    mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.2, 14), skin, low, 0, -0.135);
    hand(low, skin, k).position.y = -0.235;
    return { up, low };
  };
  return { root, hips, chest, head, armL: arm(1), armR: arm(-1), ...buildLegs(hips, mat('#e6dfcf'), mat('#c7983f', 0.6), skin, false), drapes: [drape], armSwing: 0.7, stride: 1, holds: false };
}

function woman(): Rig {
  const root = new THREE.Group(), hips = joint(root, 0, REST.hips), chest = joint(hips, 0, 0.08);
  const { head, skin, Y } = buildHead(chest, 'femme');
  const silk = (lace: boolean) => mat('#ffffff', 0.62, { ...haikTex(lace), bumpScale: 0.4, side: THREE.DoubleSide });
  mesh(headGeo(0.006), mat('#ffffff', 0.85, { map: hairTex('#151011', (_x, y, z) => 0.5 + (y - 0.5 + Math.max(0, -z) * 1.2) * 12), alphaTest: 0.5 }), head, 0, Y);

  // Khit er-rouh : bandeau frontal de perles dorées.
  const gold = mat('#d9a83f', 0.25, { metalness: 0.85 });
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.155, x = Math.sin(a) * 0.0935, z = Math.cos(a) * 0.106;
    mesh(i % 2 ? new THREE.SphereGeometry(0.0042, 8, 6) : new THREE.OctahedronGeometry(0.0085).scale(1, 1.15, 0.5), gold, head, x, Y + 0.066 - Math.abs(i) * 0.0006, z);
  }
  mesh(new THREE.SphereGeometry(0.0055, 10, 8).scale(0.8, 1.4, 0.8), mat('#1f7a5c', 0.15), head, 0, Y + 0.05, 0.1085);

  // Aadjar : voilette posée sur le nez, bas du visage couvert.
  const veil = new THREE.PlaneGeometry(1, 1, 28, 20), vp = veil.getAttribute('position');
  for (let i = 0; i < vp.count; i++) {
    const u = vp.getX(i) * 2, t = 0.5 - vp.getY(i), a = u * (1.2 - t * 0.5);
    const nose = Math.exp(-((u / 0.16) ** 2)) * (1 - t) * 0.027, out = 0.004 + t * t * 0.062 + nose;
    vp.setXYZ(i, Math.sin(a) * (0.094 + out * 0.6), Y - 0.006 - t * 0.215 - Math.abs(u) * -0.012 * (1 - t), Math.cos(a) * (0.108 + out) + Math.sin(u * 9) * 0.006 * t);
  }
  veil.computeVertexNormals();
  mesh(veil, mat('#ffffff', 0.8, { map: aadjarTex(), alphaTest: 0.4, side: THREE.DoubleSide }), head);

  const lower = new Drape([
    [1.08, 0.165, 0.125], [0.95, 0.19, 0.15], [0.8, 0.2, 0.162], [0.6, 0.196, 0.165], [0.4, 0.186, 0.16], [0.22, 0.172, 0.15], [0.12, 0.168, 0.146],
  ] satisfies Ring[], silk(true), {
    ease: 0.03,
    fold: (a, y, k) => k * 0.013 * (Math.sin(a * 6 + y * 9) + 0.7 * Math.sin(a * 13 - y * 5)),
    hem: (a) => 0.05 * Math.max(0, Math.sin(a - 0.5)),
  });
  const opening = (y: number) => { const t = (y - 1.678) / 0.14; return Math.abs(t) < 1 ? 0.88 * Math.sqrt(1 - t * t) : 0; };
  const upper = new Drape([
    [1.842, 0.004, 0.004, -0.012], [1.832, 0.054, 0.062, -0.012], [1.8, 0.096, 0.11, -0.01], [1.75, 0.116, 0.13, -0.008], [1.69, 0.121, 0.135, -0.008], [1.63, 0.123, 0.134, -0.006], [1.575, 0.134, 0.136, -0.002],
    [1.52, 0.165, 0.146, 0.002], [1.46, 0.218, 0.16, 0.004], [1.38, 0.256, 0.176, 0.006], [1.24, 0.278, 0.194, 0.008], [1.06, 0.29, 0.205, 0.004], [0.88, 0.294, 0.21], [0.7, 0.29, 0.212],
  ] satisfies Ring[], silk(true), {
    ease: 0.07, headFrom: 1.6, open: opening,
    // Plis en éventail partant de la main qui retient le tissu.
    fold: (a, y, k) => {
      const down = smoothstep(1.6, 1.1, y), d = Math.min(a, Math.PI * 2 - a);
      return down * (0.013 * Math.sin(d * 9 + (1.36 - y) * 7) + 0.007 * Math.sin(a * 15 + y * 6)) + (1 - down) * 0.003 * Math.sin(y * 70 + d * 3) * k * 3;
    },
    hem: (a) => 0.1 * Math.cos(a) + 0.045 * Math.sin(a),
  });
  root.add(lower.mesh, upper.mesh);

  // Main droite serrant les deux bords du haïk sous le menton.
  const grip = joint(chest, -0.012, 0.318, 0.2);
  const wrist = (len: number, r0: number, r1: number, g?: THREE.BufferGeometry) => { const d = new THREE.Vector3(-0.62, -0.62, -0.55).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d); return (g ?? new THREE.CylinderGeometry(r0, r1, len, 16)).translate(0, -len / 2, 0).applyQuaternion(q); };
  mesh(wrist(0.2, 0.023, 0.034), skin, grip);
  // Repli du haïk passé autour de l’avant-bras.
  mesh(wrist(0.2, 0, 0, new THREE.CylinderGeometry(0.047, 0.085, 0.13, 24, 6, true)), silk(false), grip);
  mesh(new THREE.SphereGeometry(0.034, 18, 14).scale(1.05, 0.95, 0.72), skin, grip);
  for (let i = 0; i < 4; i++) mesh(new THREE.CapsuleGeometry(0.0082, 0.03, 4, 10).rotateZ(1.25), skin, grip, 0.014, 0.022 - i * 0.0155, 0.02 - Math.abs(i - 1.5) * 0.002);
  mesh(new THREE.CapsuleGeometry(0.0092, 0.026, 4, 10), skin, grip, -0.012, 0.03, 0.018).rotation.z = -0.5;
  mesh(wrist(0.09, 0, 0, new THREE.TorusGeometry(0.0275, 0.004, 8, 24).rotateX(Math.PI / 2)), gold, grip);

  const arm = (k: number): Limb => {
    const up = joint(chest, k * 0.165, 0.37), low = joint(up, 0, -0.28);
    if (k > 0) {
      mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.28, 14), silk(false), up, 0, -0.14);
      mesh(new THREE.CylinderGeometry(0.036, 0.027, 0.24, 14), skin, low, 0, -0.12);
      mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 24).rotateX(Math.PI / 2), gold, low, 0, -0.21);
      hand(low, skin, k).position.y = -0.235;
    }
    return { up, low };
  };
  root.scale.setScalar(0.955);
  return { root, hips, chest, head, armL: arm(1), armR: arm(-1), ...buildLegs(hips, mat('#efe8d8'), mat('#191516', 0.35), skin, true), drapes: [lower, upper], armSwing: 0.28, stride: 0.66, holds: true };
}

export const buildRig = (look: Look): Rig => assembler(look === 'femme' ? woman() : look === 'garcon' ? garcon() : man());

/** Libère les géométries, matières et textures d'une tenue remplacée. */
export function disposeRig(r: Rig) {
  r.root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    const m = o.material as THREE.MeshStandardMaterial;
    m.map?.dispose(); m.bumpMap?.dispose(); m.dispose();
  });
}
