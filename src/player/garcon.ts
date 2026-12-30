import * as THREE from 'three';
import { lerp, smoothstep } from '../core/math';
import { canvases, hairTex } from './fabric';
import { buildHead, hand, joint, mat, mesh, REST, surface, type Limb, type Rig } from './rig';
import { headGeo } from './visage';

const VERT = '#1f8a4c', ROUGE = '#c8202f', SAPIN = '#17493a', BLANC = '#f4f3ef', TOUR = Math.PI * 2;

/** « الجزائر », lettrage du maillot de 1982, dessiné dans un repère de 233 × 119 unités. */
const ALGERIE = 'M425 277Q441 278 446 297L441 295 435 346 465 361H420L425 277zM420 277 414 345 413 384 396 395 377 381V361H320V384H286L288 376 306 374 306 357 309 322 304 325Q309 311 324 305L320 342H377V338L335 335Q338 327 346 327L383 325Q393 326 393 336V378H398V345L403 295 397 296Q404 278 420 277zM293 282Q304 290 306 304L302 302 294 355 296 370H286L284 358 288 320zM287 281 285 295H271V302H284Q284 315 274 315L265 316 262 303H267V292Q268 281 276 281zM283 326Q274 334 275 345V359H262L258 352 250 360V368Q246 380 232 384V394Q256 392 262 372H283z';

/** Tour du corps en largeur (milieu = devant), hauteur du maillot de haut en bas. */
const maillotTex = () => canvases(2048, 1024, (c, b) => {
  const X = (deg: number) => 1024 + (deg / 360) * 2048, bande = (d0: number, d1: number, col: string) => { c.fillStyle = col; c.fillRect(X(d0), 0, X(d1) - X(d0), 1024); };
  c.fillStyle = BLANC; c.fillRect(0, 0, 2048, 1024); b.fillStyle = '#808080'; b.fillRect(0, 0, 2048, 1024);
  // Pan vert et ses bandes, du devant jusqu'au dos.
  for (const [a, z] of [[18, 23], [28, 36], [43, 137], [144, 152], [157, 162]]) bande(a, z, VERT);
  // Épaules raglan.
  c.fillStyle = VERT;
  for (const m of [-90, 90]) { c.beginPath(); c.moveTo(X(m - 62), 0); c.lineTo(X(m - 34), 170); c.lineTo(X(m - 14), 300); c.lineTo(X(m + 14), 300); c.lineTo(X(m + 34), 170); c.lineTo(X(m + 62), 0); c.fill(); }
  // Encolure en V sur la peau.
  c.fillStyle = VERT; c.beginPath(); c.moveTo(X(-34), 0); c.lineTo(X(0), 158); c.lineTo(X(34), 0); c.fill();
  c.fillStyle = '#b98560'; c.beginPath(); c.moveTo(X(-28), 0); c.lineTo(X(0), 130); c.lineTo(X(28), 0); c.fill();
  c.save(); c.translate(X(-55), 210); c.scale(1.62, 1.22); c.translate(-232, -277);
  c.fillStyle = VERT; c.fill(new Path2D(ALGERIE)); c.beginPath(); c.ellipse(331, 286, 11, 9, -0.5, 0, 7); c.ellipse(351, 374, 12, 10.5, 0, 0, 7); c.fill(); c.restore();
  c.fillStyle = 'rgb(0 0 0 / .16)'; c.fillRect(0, 1000, 2048, 3); b.fillStyle = '#333'; b.fillRect(0, 1000, 2048, 4);
  b.fillStyle = 'rgb(0 0 0 / .12)'; for (let y = 0; y < 1024; y += 4) b.fillRect(0, y, 2048, 1.5);
});

/** Casquette blanche : ouverture et sangle devant, croissant et étoile derrière. */
const casquetteTex = () => canvases(1024, 512, (c, b) => {
  c.fillStyle = BLANC; c.fillRect(0, 0, 1024, 512); b.fillStyle = '#808080'; b.fillRect(0, 0, 1024, 512);
  c.strokeStyle = 'rgb(0 0 0 / .2)'; c.lineWidth = 2; b.strokeStyle = '#222'; b.lineWidth = 4;
  for (let i = 0; i < 6; i++) for (const k of [c, b]) { k.beginPath(); k.moveTo(i * 170.7 + 85, 0); k.lineTo(i * 170.7 + 85, 512); k.stroke(); }
  for (const x of [0, 1024]) {
    c.fillStyle = '#1c1310'; c.beginPath(); c.ellipse(x, 474, 84, 150, 0, 0, 7); c.fill();
    c.strokeStyle = VERT; c.lineWidth = 8; c.beginPath(); c.ellipse(x, 474, 88, 154, 0, 0, 7); c.stroke();
    c.fillStyle = BLANC; c.fillRect(x - 90, 462, 180, 50);
    c.fillStyle = 'rgb(0 0 0 / .35)'; for (let i = -5; i <= 5; i++) { c.beginPath(); c.arc(x + i * 14, 486, 3, 0, 7); c.fill(); }
  }
  c.fillStyle = ROUGE; c.save(); c.translate(506, 318); c.scale(1, 1.25);
  c.beginPath(); c.arc(0, 0, 74, 0.62, TOUR - 0.62); c.arc(17, 0, 60, TOUR - 0.8, 0.8, true); c.fill();
  c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 36, a = (i / 10) * TOUR; c.lineTo(34 + Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore();
});

/** Chaussure à plat : un bord, le dessus, l'autre bord en largeur ; du talon à la pointe en hauteur. Le bas porte l'écusson du talon. */
const basketTex = () => canvases(512, 1024, (c, b) => {
  c.fillStyle = '#f7f7f5'; c.fillRect(0, 0, 512, 1024); b.fillStyle = '#808080'; b.fillRect(0, 0, 512, 1024);
  b.fillStyle = 'rgb(0 0 0 / .25)'; for (let y = 0; y < 880; y += 7) for (let x = (y % 14 ? 0 : 4); x < 512; x += 8) b.fillRect(x, y, 3, 3);
  for (const m of [0, 1]) {
    c.save(); b.save(); if (m) for (const k of [c, b]) { k.translate(512, 0); k.scale(-1, 1); }
    const g = c.createLinearGradient(0, 0, 200, 0); g.addColorStop(0, ROUGE); g.addColorStop(0.42, ROUGE); g.addColorStop(0.72, VERT); g.addColorStop(1, '#35b86a');
    // Talon coloré, puis nervures ondulées qui montent vers les lacets.
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 60); c.quadraticCurveTo(110, 90, 185, 40); c.quadraticCurveTo(150, 190, 60, 260); c.lineTo(0, 300); c.fill();
    c.strokeStyle = g; b.strokeStyle = '#fff'; c.lineCap = b.lineCap = 'round';
    for (let i = 0; i < 8; i++) for (const k of [c, b]) { const y = 250 + i * 72; k.lineWidth = 27 - i * 2; k.beginPath(); k.moveTo(0, y + 46); k.bezierCurveTo(60, y + 60, 90, y - 34, 196 - i * 3, y - 40); k.stroke(); }
    c.fillStyle = '#141414'; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(150, 190); c.quadraticCurveTo(40, 250, 34, 380); c.quadraticCurveTo(70, 300, 150, 190); c.stroke(); c.fill();
    c.restore(); b.restore();
  }
  c.fillStyle = '#fff'; c.fillRect(204, 0, 104, 880); b.fillStyle = '#9a9a9a'; b.fillRect(204, 0, 104, 880);
  for (let y = 300; y < 640; y += 44) { c.fillStyle = 'rgb(0 0 0 / .2)'; c.fillRect(196, y + 19, 120, 6); c.fillStyle = '#fff'; c.fillRect(192, y, 128, 19); b.fillStyle = '#fff'; b.fillRect(192, y, 128, 19); }
  c.fillStyle = '#141414'; c.fillRect(0, 896, 512, 128); c.fillStyle = '#f2c51d'; c.fillRect(20, 908, 472, 104);
  c.fillStyle = '#141414'; c.font = '900 104px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Tn', 256, 964);
});

/** Bouts arrondis d'une forme allongée, de 0 aux extrémités à 1 au milieu. */
const bouts = (v: number, n = 4) => Math.sqrt(Math.max(0, 1 - Math.abs(2 * v - 1) ** n));

function basket(foot: THREE.Object3D, dessus: THREE.Material, semelle: THREE.Material, bulle: THREE.Material) {
  const L = 0.262, z0 = -0.088, larg = (v: number) => (0.043 + 0.011 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.62)) * bouts(v, 6);
  const haut = (v: number) => (v < 0.3 ? lerp(0.088, 0.098, v / 0.3) : lerp(0.098, 0.04, smoothstep(0.3, 0.86, v))) * bouts(v, 9);
  const tige = surface(26, 34, (u, v) => {
    const a = (0.5 - u) * Math.PI, s = Math.sin(a), c = Math.max(0, Math.cos(a));
    return [Math.sign(s) * Math.abs(s) ** 0.62 * larg(v) * (1 - 0.3 * c * smoothstep(0.75, 0.1, v)), -0.044 + haut(v) * c ** 0.75, z0 + L * v];
  }), uv = tige.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (1 - uv.getY(i)) * 0.86);
  mesh(tige, dessus, foot);
  // Semelle épaisse : elle s'évase vers le sol et se relève à la pointe.
  mesh(surface(40, 8, (u, v) => {
    const a = u * TOUR, t = (1 - Math.cos(a)) / 2, w = larg(t) + 0.005 * bouts(t, 6) + 0.004 * Math.sin(v * Math.PI), bas = v > 0.86 ? (1 - v) / 0.14 : 1;
    return [Math.sin(a) >= 0 ? w * bas : -w * bas, lerp(-0.034, -0.069, Math.min(1, v / 0.86)) + smoothstep(0.8, 1, t) * 0.012, z0 - 0.004 + (L + 0.008) * t];
  }), semelle, foot);
  for (const k of [-1, 1]) for (const [z, l] of [[-0.045, 0.034], [0.012, 0.014], [0.072, 0.02], [0.112, 0.012]]) mesh(new THREE.CapsuleGeometry(0.006, l, 4, 8).rotateX(Math.PI / 2), bulle, foot, k * (larg((z - z0) / L) + 0.0045), -0.053, z);
  mesh(new THREE.CapsuleGeometry(0.0065, 0.03, 4, 8).rotateZ(Math.PI / 2), bulle, foot, 0, -0.053, z0 - 0.001);
  const ecusson = new THREE.CircleGeometry(0.019, 6).scale(1, 0.72, 1).rotateY(Math.PI), e = ecusson.getAttribute('uv');
  for (let i = 0; i < e.count; i++) e.setY(i, 0.004 + e.getY(i) * 0.117);
  mesh(ecusson, dessus, foot, 0, 0.014, z0 + 0.0045).rotation.x = 0.12;
}

/** Garçon de dix ans : maillot de l'Algérie 1982, bas de survêtement vert sapin, baskets et casquette à l'envers. */
export function garcon(): Rig {
  const root = new THREE.Group(), hips = joint(root, 0, REST.hips), chest = joint(hips, 0, 0.08);
  const { head, skin, Y } = buildHead(chest, 'garcon');
  const vert = mat(VERT, 0.85, { side: THREE.DoubleSide }), blanc = mat(BLANC, 0.85, { side: THREE.DoubleSide }), jogging = mat(SAPIN, 0.9, { side: THREE.DoubleSide });

  // Cheveux courts sous la casquette.
  mesh(headGeo(0.005, 'garcon'), mat('#ffffff', 0.85, { map: hairTex('#1a1210', (x, y, z) => 0.5 + Math.min(y + 0.42 - smoothstep(-0.45, 0.35, z) * 0.75, 0.42 - z + smoothstep(0.55, 0.9, Math.abs(x)) * 0.1) * 12), alphaTest: 0.5 }), head, 0, Y);
  mesh(surface(64, 18, (u, v) => {
    const a = u * TOUR, s = Math.sin(a), c = Math.cos(a), e = lerp(Math.PI / 2, 0, v), bord = 0.045 - 0.022 * (1 - c) / 2, r = Math.cos(e) ** 0.86;
    return [0.108 * r * s, Y + bord + (0.146 - bord) * Math.sin(e), 0.122 * r * c - 0.004];
  }), mat('#ffffff', 0.85, { ...casquetteTex(), bumpScale: 0.4, side: THREE.DoubleSide }), head);
  mesh(new THREE.SphereGeometry(0.008, 12, 8).scale(1, 0.6, 1), vert, head, 0, Y + 0.147, -0.004);
  // Visière tournée vers la nuque.
  mesh(surface(28, 14, (u, v) => {
    const a = (u - 0.5) * 2.1, s = Math.sin(a), c = Math.cos(a), out = 0.078 * Math.cos((u - 0.5) * Math.PI) ** 0.6 * Math.sin(Math.min(1, v * 2) * Math.PI / 2) * (v > 0.5 ? 2 - v * 2 : 1), ep = v > 0.5 ? -0.005 : 0;
    return [(0.106 + out * 0.35) * s, Y + 0.028 + ep - s * s * 0.016 - out * 0.32, -(0.121 * c + out) - 0.003];
  }), vert, head);

  // Maillot : large, porté par-dessus le pantalon.
  const tours = [[0.445, 0.062, 0.06], [0.425, 0.092, 0.074], [0.4, 0.128, 0.09], [0.365, 0.156, 0.103], [0.31, 0.166, 0.114], [0.2, 0.163, 0.121], [0.05, 0.172, 0.134], [-0.08, 0.186, 0.146], [-0.17, 0.19, 0.15]];
  const tour = (y: number) => { let i = 0; while (i < tours.length - 2 && y < tours[i + 1][0]) i++; const [p, q] = [tours[i], tours[i + 1]], t = (p[0] - y) / (p[0] - q[0]); return [lerp(p[1], q[1], t), lerp(p[2], q[2], t)]; };
  mesh(surface(72, 44, (u, v) => {
    const a = (u - 0.5) * TOUR, y = 0.445 - 0.615 * v, [rx, rz] = tour(y), pli = 0.005 * smoothstep(0.35, 1, v) * (Math.sin(a * 5 + v * 4) + 0.6 * Math.sin(a * 9 - v * 6));
    return [(rx + pli) * Math.sin(a), y, (rz + pli) * Math.cos(a)];
  }), mat('#ffffff', 0.8, { ...maillotTex(), bumpScale: 0.3, side: THREE.DoubleSide }), chest);
  // Col polo rabattu, deux pointes devant.
  mesh(surface(56, 10, (u, v) => {
    const g = 0.2 + v * 0.28, a = lerp(g, TOUR - g, u), s = Math.sin(a), c = Math.cos(a), pointe = smoothstep(0.35, 1, c), t = v < 0.25 ? v / 0.25 : 1, w = Math.max(0, (v - 0.25) / 0.75);
    return [(lerp(0.06, 0.064, t) + w * 0.047) * s, lerp(0.435, 0.468, t) - w * (0.052 + pointe * 0.05), (lerp(0.056, 0.062, t) + w * (0.036 + pointe * 0.018)) * c + 0.002];
  }), vert, chest);

  const arm = (k: number): Limb => {
    const up = joint(chest, k * 0.15, 0.352), low = joint(up, 0, -0.26);
    const manche = (y0: number, y1: number, r0: number, r1: number) => surface(24, 6, (u, v) => { const a = u * TOUR, r = lerp(r0, r1, v); return [Math.sin(a) * r * 0.92, lerp(y0, y1, v), Math.cos(a) * r]; });
    mesh(new THREE.SphereGeometry(0.06, 22, 16).scale(1, 0.72, 1), vert, up, -k * 0.006, -0.016);
    mesh(manche(-0.016, -0.15, 0.06, 0.067), vert, up);
    mesh(manche(-0.128, -0.138, 0.0672, 0.0676), blanc, up);
    mesh(new THREE.CylinderGeometry(0.04, 0.033, 0.27, 16), skin, up, 0, -0.13);
    mesh(new THREE.SphereGeometry(0.034, 14, 10), skin, low);
    mesh(new THREE.CylinderGeometry(0.033, 0.024, 0.22, 16), skin, low, 0, -0.11);
    hand(low, skin, k).position.y = -0.215;
    return { up, low };
  };

  const dessus = mat('#ffffff', 0.55, { ...basketTex(), bumpScale: 0.5, side: THREE.DoubleSide }), semelle = mat('#fbfbf9', 0.6, { side: THREE.DoubleSide }), bulle = mat('#4d6a5c', 0.3), patte = mat('#0f3529', 0.9, { side: THREE.DoubleSide });
  mesh(new THREE.SphereGeometry(1, 26, 18).scale(0.154, 0.13, 0.116), jogging, hips, 0, -0.02);
  const leg = (k: number) => {
    const up = joint(hips, k * 0.08, -0.03), low = joint(up, 0, -0.42), foot = joint(low, 0, -0.41);
    const jambe = (y0: number, y1: number, r0: number, r1: number, pli: (v: number, a: number) => number) => surface(26, 16, (u, v) => { const a = u * TOUR, r = lerp(r0, r1, v) + pli(v, a); return [Math.sin(a) * r, lerp(y0, y1, v), Math.cos(a) * r]; });
    mesh(jambe(0.02, -0.42, 0.083, 0.071, (v, a) => 0.0025 * Math.sin(v * 14 + a * 2) * v), jogging, up);
    mesh(new THREE.SphereGeometry(0.0715, 18, 14), jogging, low);
    // Le tissu se tasse au-dessus du bord-côte.
    mesh(jambe(0, -0.335, 0.072, 0.056, (v, a) => 0.004 * Math.sin(v * 26 + a * 2) * smoothstep(0.45, 0.95, v) - 0.012 * smoothstep(0.94, 1, v)), jogging, low);
    mesh(new THREE.CylinderGeometry(0.043, 0.04, 0.032, 20, 1, true), patte, low, 0, -0.346);
    mesh(new THREE.CylinderGeometry(0.034, 0.033, 0.08, 16), blanc, low, 0, -0.385);
    basket(foot, dessus, semelle, bulle);
    if (k > 0) { // petit crocodile brodé sur la cuisse
      const s = new THREE.Shape(); s.moveTo(-0.019, 0); s.lineTo(-0.008, 0.007); s.lineTo(-0.0165, 0.0095); s.lineTo(-0.007, 0.0125); s.quadraticCurveTo(0.006, 0.0105, 0.012, 0.003); s.quadraticCurveTo(0.018, -0.004, 0.012, -0.011); s.quadraticCurveTo(0.0125, -0.004, 0.005, -0.0005); s.lineTo(0.004, -0.005); s.lineTo(0.001, 0); s.lineTo(-0.006, 0.001); s.lineTo(-0.008, -0.004); s.lineTo(-0.0105, 0.001);
      mesh(new THREE.ShapeGeometry(s).scale(1.35, 1.35, 1), mat('#5fc98b', 0.8, { side: THREE.DoubleSide }), up, 0.022, -0.2, 0.0815).rotation.y = 0.25;
    }
    return { up, low, foot };
  };
  root.scale.setScalar(0.62);
  return { root, hips, chest, head, armL: arm(1), armR: arm(-1), legL: leg(1), legR: leg(-1), drapes: [], armSwing: 1, stride: 1, holds: false, cadence: 1.4, regard: 1.04 };
}
