import * as THREE from 'three';
import { clamp } from '../../core/math';
import { Builder, type P2 } from '../kit';
import type { Site, Zone } from '../site';
import type { Rame } from '../types';
import { boule, v3 } from './outils';

/** Ligne brisée aux angles arrondis (x, z, rayon), un point tous les mètres environ. */
export function trace(sommets: [number, number, number][]): P2[] {
  const brut: P2[] = [[sommets[0][0], sommets[0][1]]];
  for (let i = 1; i < sommets.length - 1; i++) {
    const [x, z, r] = sommets[i], [ax, az] = sommets[i - 1], [bx, bz] = sommets[i + 1];
    const la = Math.hypot(ax - x, az - z), lb = Math.hypot(bx - x, bz - z), ux = (ax - x) / la, uz = (az - z) / la, wx = (bx - x) / lb, wz = (bz - z) / lb;
    const demi = Math.acos(clamp(ux * wx + uz * wz, -1, 1)) / 2, t = r / Math.tan(demi), h = r / Math.sin(demi), m = Math.hypot(ux + wx, uz + wz);
    const cx = x + ((ux + wx) / m) * h, cz = z + ((uz + wz) / m) * h, a0 = Math.atan2(z + uz * t - cz, x + ux * t - cx);
    let da = Math.atan2(z + wz * t - cz, x + wx * t - cx) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
    const n = Math.max(4, Math.ceil(Math.abs(da) * r)); for (let k = 0; k <= n; k++) brut.push([cx + Math.cos(a0 + (da * k) / n) * r, cz + Math.sin(a0 + (da * k) / n) * r]);
  }
  const f = sommets[sommets.length - 1]; brut.push([f[0], f[1]]);
  const out: P2[] = [brut[0]];
  for (let i = 1; i < brut.length; i++) { const [ax, az] = brut[i - 1], [bx, bz] = brut[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az))); for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]); }
  return out;
}

const ENTRE = 1.8, HAUT = 3.34, NEZ = 2.6, FIL = 5.7;
/** Demi-section de caisse : demi-largeur, hauteur, puis longueur développée depuis le bas. */
const COUPE: [number, number, number][] = [[1.2, 0.3, 0], [1.32, 0.62, 0.34], [1.32, 2.2, 1.92], [1.26, 2.74, 2.46], [1.04, 3.1, 2.88], [0.6, 3.29, 3.36], [0, HAUT, 3.96]];
type Sorte = 'cabine' | 'voyageurs' | 'centrale';
const RAME: [Sorte, number, number][] = [['cabine', 7.6, 1], ['voyageurs', 6, 1], ['centrale', 4.4, 1], ['voyageurs', 6, -1], ['cabine', 7.6, -1]], JEU = 0.5;
const LONGUEUR = RAME.reduce((a, [, l]) => a + l, 0) + JEU * (RAME.length - 1);

/** Livrée d'une caisse : bas rouge, blanc, longues baies noires. Dessinée en mètres, l'arrière à gauche ; `mat` rend la rugosité. */
function livree(sorte: Sorte, L: number, mat: boolean) {
  const cv = document.createElement('canvas'), W = cv.width = 1024, H = cv.height = 512, c = cv.getContext('2d')!, S = COUPE[COUPE.length - 1][2];
  const ton = (couleur: string, rugueux: number) => { c.fillStyle = mat ? `rgb(${rugueux},${rugueux},${rugueux})` : couleur; };
  c.setTransform(W / L, 0, 0, -H / S, 0, H);
  const r = (x0: number, y0: number, x1: number, y1: number) => c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const f = (p: P2[]) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); };
  ton('#ffffff', 95); r(0, 0, L, S); ton('#eef0ef', 130); r(0, 2.92, L, S);
  const fin = sorte === 'cabine' ? L - 2.2 : L;
  ton('#e3221f', 90); r(0, 0, fin, 0.78); if (sorte === 'cabine') f([[fin, 0], [L - 1.1, 0], [L - 1.75, 0.78], [fin, 0.78]]);
  ton('#22262a', 150); r(0, 0, L, 0.06);
  const vitre = (x0: number, x1: number, y0 = 0.98, y1 = 2.36) => { ton('#14191d', 26); r(x0, y0, x1, y1); if (!mat) { c.fillStyle = 'rgba(150,180,196,.13)'; f([[x0 + 0.1, y0], [Math.min(x1, x0 + 0.6), y0], [Math.min(x1, x0 + 1.1), y1], [Math.min(x1, x0 + 0.6), y1]]); } };
  const porte = (x: number, l: number) => { ton('#0f1316', 60); r(x - l / 2 - 0.07, 0.04, x + l / 2 + 0.07, 2.42); for (const k of l > 1 ? [-1, 1] : [0]) { const p = l > 1 ? l / 4 : 0, d = l > 1 ? l / 4 - 0.05 : l / 2 - 0.05; ton('#232b31', 26); r(x + k * p - d, 0.14, x + k * p + d, 2.32); if (!mat) { c.fillStyle = 'rgba(160,190,205,.16)'; r(x + k * p - d + 0.06, 0.5, x + k * p - d + 0.16, 2.2); } } ton('#e9b63c', 120); r(x + l / 2 - 0.02, 1, x + l / 2 + 0.05, 1.16); };
  const joint = (x: number) => { ton('#3a4146', 90); r(x - 0.025, 0.98, x + 0.025, 2.36); };
  if (sorte === 'voyageurs') { vitre(0.15, L - 0.15); porte(L / 2 - 1.35, 1.35); porte(L / 2 + 1.35, 1.35); joint(0.95); joint(L - 0.95); }
  else if (sorte === 'centrale') { vitre(0.15, L - 0.15); joint(L / 2); }
  else {
    vitre(0.15, L - 3.4); porte(1.7, 1.35); joint(2.8); porte(L - 2.95, 0.8);
    ton('#14191d', 26); f([[L - 2.4, 0.9], [L - 1.0, 0.82], [L - 0.62, 1.05], [L - 1.3, 1.75], [L - 2.4, 2.3]]); // vitre latérale plongeante du poste de conduite
    f([[L - 2.15, S], [L - 2.0, 2.95], [L - 1.0, 2.3], [L - 0.1, 2.05], [L - 0.1, S]]); ton('#2c3236', 90); f([[L - 0.34, S], [L - 0.34, 2.1], [L, 2.0], [L, S]]); // pare-brise bombé et sa base
    ton('#22262a', 120); r(L - 0.5, 0, L, 0.2);
  }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; if (!mat) t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Coque d'une caisse, nez vers +x ; les cabines s'effilent et leur pare-brise plonge. */
function coque(sorte: Sorte, L: number) {
  const nez = sorte === 'cabine', xs: number[] = nez ? [0, (L - NEZ) / 2] : [0, L / 2, L]; if (nez) for (let i = 0; i <= 14; i++) xs.push(L - NEZ + NEZ * Math.sin((i / 14) * Math.PI / 2) ** 0.9);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], S = COUPE[COUPE.length - 1][2], tour = [...COUPE.map((p) => [p[0], p[1], p[2]]), ...COUPE.slice(0, -1).reverse().map((p) => [-p[0], p[1], p[2]])], m = tour.length;
  xs.forEach((x, i) => {
    const t = nez ? clamp((x - (L - NEZ)) / NEZ, 0, 1) : 0, h = (HAUT - 0.3 - 1.86 * t ** 2.1) / (HAUT - 0.3), w = 1 - 0.36 * t ** 3.2;
    tour.forEach(([z, y, s], j) => { pos.push(x - L / 2, 0.3 + (y - 0.3) * h, z * w); uv.push(x / L, s / S); if (i && j) { const a = (i - 1) * m + j - 1, b = i * m + j - 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } });
  });
  for (const [i, sens] of [[0, 1], [xs.length - 1, -1]]) { // fonds de caisse
    const o = i * m, c = pos.length / 3; for (let j = 0; j < m; j++) { pos.push(pos[(o + j) * 3], pos[(o + j) * 3 + 1], pos[(o + j) * 3 + 2]); uv.push(i ? 0.985 : 0.004, i ? 0.24 : 0.5); }
    for (let j = 1; j < m - 1; j++) idx.push(...(sens > 0 ? [c, c + j + 1, c + j] : [c, c + j, c + j + 1]));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Tramway d'Oran : double voie, ligne de contact et rame articulée qui fait l'aller puis le retour. `visible` borne le tronçon parcouru au pas. */
export function tramway(s: Site, sommets: [number, number, number][], visible: [P2, P2]) {
  const b = s.b, pts = trace(sommets), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1], n = pts.length;
  const lieu = (u: number) => { let i = clamp(Math.floor((u / L) * (n - 1)), 0, n - 2); while (i > 0 && cum[i] > u) i--; while (i < n - 2 && cum[i + 1] < u) i++; const d = cum[i + 1] - cum[i], k = (u - cum[i]) / d, dx = (pts[i + 1][0] - pts[i][0]) / d, dz = (pts[i + 1][1] - pts[i][1]) / d; return { x: pts[i][0] + dx * d * k, z: pts[i][1] + dz * d * k, dx, dz }; };
  const proche = ([x, z]: P2) => { let m = 0, best = 1e9; pts.forEach(([a, c], i) => { const d = Math.hypot(a - x, c - z); if (d < best) { best = d; m = cum[i]; } }); return m; };
  const eloigne = (x: number, z: number) => Math.min(...pts.map(([a, c]) => Math.hypot(a - x, c - z)));

  // --- Plate-forme, rails et ligne aérienne ---------------------------------------------
  const normales = pts.map((_, i) => { const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(n - 1, i + 1)], l = Math.hypot(bx - ax, bz - az); return [-(bz - az) / l, (bx - ax) / l]; });
  const ruban = (o: number, w: number, lift: number) => {
    const pos: number[] = [], idx: number[] = [];
    pts.forEach(([x, z], i) => { const [nx, nz] = normales[i]; for (const k of [-1, 1]) { const q = o + (k * w) / 2, px = x + nx * q, pz = z + nz * q; pos.push(px, s.sol(px, pz) + lift, pz); } if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  b.add('dallePale', ruban(0, 6.7, 0.13), undefined, false); for (const k of [-1, 1]) b.add('granit', ruban(k * 3.45, 0.34, 0.135), undefined, false);
  for (const v of [-ENTRE, ENTRE]) for (const k of [-0.72, 0.72]) { b.add('betonSombre', ruban(v + k, 0.2, 0.14), undefined, false); b.add('fer', ruban(v + k, 0.075, 0.15), undefined, false); }
  for (const v of [-ENTRE, ENTRE]) { const c = new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 3 === 0).map(([x, z], i) => { const [nx, nz] = normales[i * 3]; return v3(x + nx * v, s.sol(x, z) + FIL, z + nz * v); })); b.add('toileNoire', new THREE.TubeGeometry(c, Math.round(L / 3), 0.016, 4), undefined, false); }
  for (let u = 8; u < L; u += 19) {
    const p = lieu(u), y = s.sol(p.x, p.z), m = new THREE.Matrix4().makeRotationY(Math.atan2(-p.dz, p.dx)).setPosition(p.x, y, p.z); if (s.hm.distToRoad(...s.toWorld(p.x, p.z)) < 1.5) continue;
    b.add('mat', new THREE.CylinderGeometry(0.1, 0.16, 6.9, 10).translate(0, 3.4, 0), m); b.add('mat', new THREE.BoxGeometry(0.42, 0.16, 0.42).translate(0, 0.2, 0), m, false);
    b.add('mat', new THREE.CylinderGeometry(0.045, 0.045, 4.4, 8).rotateX(Math.PI / 2).translate(0, FIL + 0.42, 0), m, false); for (const k of [-1, 1]) { b.add('toileNoire', new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6).translate(0, FIL + 0.21, k * ENTRE), m, false); b.add('mat', new THREE.CylinderGeometry(0.02, 0.02, 2.1, 6).rotateX(k * 1.27).translate(0, FIL + 0.74, k * 1), m, false); }
  }

  // --- Rame -------------------------------------------------------------------------------
  const peaux = new Map<Sorte, THREE.Mesh>(), corps = RAME.map(([sorte, l, sens], i) => {
    if (!peaux.has(sorte)) peaux.set(sorte, new THREE.Mesh(coque(sorte, l), new THREE.MeshStandardMaterial({ map: livree(sorte, l, false), roughnessMap: livree(sorte, l, true), roughness: 1, side: THREE.DoubleSide })));
    const g = new THREE.Group(), q = new THREE.Group(), peau = peaux.get(sorte)!, d = new Builder(s.mats), p = (mat: Parameters<Builder['add']>[0], geo: THREE.BufferGeometry) => d.add(mat, geo, undefined, false), bloc = (mat: Parameters<Builder['add']>[0], a: number, h: number, e: number, x: number, y: number, z = 0) => p(mat, new THREE.BoxGeometry(a, h, e).translate(x, y, z));
    const coq = new THREE.Mesh(peau.geometry, peau.material); coq.castShadow = coq.receiveShadow = true; q.add(coq);
    bloc('toileNoire', l - (sorte === 'cabine' ? 1.4 : 0.3), 0.3, 2.1, sorte === 'cabine' ? -0.6 : 0, 0.24);
    if (sorte !== 'voyageurs') for (const x of sorte === 'cabine' ? [-0.2, 1.6] : [-0.85, 0.85]) for (const z of [-0.72, 0.72]) p('fer', new THREE.CylinderGeometry(0.29, 0.29, 0.12, 16).rotateX(Math.PI / 2).translate(x, 0.29, z));
    bloc('beton', l * 0.5, 0.26, 1.5, sorte === 'cabine' ? -1.3 : 0, 3.42); // coffres de toiture
    if (i < RAME.length - 1) for (let k = 0; k < 5; k++) bloc('toileNoire', 0.09, 2.6 + (k % 2) * 0.08, 2.36 + (k % 2) * 0.08, sens * (-l / 2 - 0.02 - k * 0.12), 1.72); // soufflet
    if (sorte === 'cabine') { for (const z of [-0.62, 0.62]) { p('lampe', boule(0.05, 0.075, 0.17, l / 2 - 0.02, 0.86, z)); p('toileNoire', boule(0.04, 0.13, 0.24, l / 2 - 0.035, 0.86, z)); } bloc('toileNoire', 0.1, 0.2, 1.5, l / 2 - 0.02, 0.44); for (const z of [-1, 1]) bloc('toileNoire', 0.12, 0.34, 0.16, l / 2 - 1.6, 2.25, z * 1.38); }
    if (sorte === 'centrale') { // pantographe replié en coude, archet au contact du fil
      const bras = (x0: number, y0: number, x1: number, y1: number, e: number) => p('fer', new THREE.CylinderGeometry(e, e, Math.hypot(x1 - x0, y1 - y0), 8).rotateZ(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2).translate((x0 + x1) / 2, (y0 + y1) / 2, 0));
      bras(-0.7, 3.6, 0.75, 4.55, 0.05); bras(0.75, 4.55, -0.35, FIL - 0.04, 0.035); bloc('fer', 0.24, 0.05, 1.5, -0.35, FIL - 0.04);
    }
    const detail = d.build().group; detail.traverse((o) => { o.castShadow = false; }); q.add(detail); q.rotation.y = sens > 0 ? 0 : Math.PI; g.add(q); s.extra.add(g); return g;
  });

  const [px, pz] = s.place.position, sn = Math.sin(s.place.cap), cs = Math.cos(s.place.cap), local = (x: number, z: number): P2 => [(x - px) * cs - (z - pz) * sn, (x - px) * sn + (z - pz) * cs];
  const uA = proche(visible[0]), uB = proche(visible[1]), caisses = RAME.map(([, l]) => ({ x: 0, y: 0, z: 0, cap: 0, l: l / 2, visible: false })), etat = corps.map(() => ({ x: 0, z: 0, dx: 1, dz: 0 }));
  let sens = 1, tete = uA, vitesse = 7, attente = 0, avant = 0, chez = false, gene = false, annonce = false;
  /** Position de la voie de droite à `d` mètres parcourus dans le sens de marche. */
  const voie = (d: number) => { const p = lieu(sens > 0 ? d : L - d), dx = p.dx * sens, dz = p.dz * sens; return { x: p.x - dz * ENTRE, z: p.z + dx * ENTRE }; };
  const placer = () => {
    let d = tete;
    RAME.forEach(([, l], i) => {
      const a = voie(d - 0.6), c = voie(d - l + 0.6), k = Math.hypot(a.x - c.x, a.z - c.z), dx = (a.x - c.x) / k, dz = (a.z - c.z) / k, x = (a.x + c.x) / 2, z = (a.z + c.z) / 2, g = corps[i], q = caisses[i];
      g.visible = q.visible = d - l > 0 && d < L; g.position.set(x, s.sol(x, z) + 0.13, z); g.rotation.y = Math.atan2(-dz, dx); etat[i] = { x, z, dx, dz };
      [q.x, q.z] = s.toWorld(x, z); q.y = s.ground + g.position.y; q.cap = g.rotation.y + s.place.cap; d -= l + JEU;
    });
  };
  const rame: Rame = {
    caisses, coups: 0, elan: 0,
    /** Écarte le visiteur de la rame, par le côté le plus proche. */
    pousser(x, z) {
      const [lx, lz] = local(x, z);
      for (let i = 0; i < etat.length; i++) if (caisses[i].visible) {
        const e = etat[i], ax = lx - e.x, az = lz - e.z, u = ax * e.dx + az * e.dz, w = -ax * e.dz + az * e.dx, D = 1.7, B = caisses[i].l + 0.35;
        if (Math.abs(u) > B || Math.abs(w) > D) continue;
        const bout = (i === 0 && u > 0) || (i === etat.length - 1 && u < 0), devant = bout && B - Math.abs(u) < D - Math.abs(w), nu = devant ? Math.sign(u) * B : u, nw = devant ? w : (w < 0 ? -1 : 1) * D;
        return s.toWorld(e.x + nu * e.dx - nw * e.dz, e.z + nu * e.dz + nw * e.dx);
      }
      return [x, z];
    },
  };
  const anime = (t: number, visiteur: THREE.Vector3 | null = null) => {
    const dt = clamp(t - avant, 0, 0.1); avant = t;
    if (visiteur && !chez) { sens = 1; tete = uA; vitesse = 7; attente = 0; annonce = false; } // la rame entre en scène quand on arrive
    chez = !!visiteur;
    if (attente > 0) { attente -= dt; if (attente <= 0) { sens = -sens; tete = 0; vitesse = 12; annonce = false; } }
    else {
      const u0 = sens > 0 ? uA : L - uB, u1 = sens > 0 ? uB : L - uA; let but = tete > u0 - 12 && tete - LONGUEUR < u1 ? 7 : 12, frein = 2, obstacle = false;
      if (visiteur) { const [x, z] = local(visiteur.x, visiteur.z); for (let d = 0; d < 20 && tete + d < L; d += 0.5) { const p = voie(tete + d); if (Math.hypot(p.x - x, p.z - z) < 1.95) { obstacle = true; but = Math.min(but, d < 3.4 ? 0 : Math.sqrt(4.4 * (d - 3.2))); frein = d < 3.4 ? 30 : 9; break; } } }
      if (obstacle && !gene) rame.coups++; gene = obstacle;
      if (!annonce && tete > u0 - 4) { annonce = true; if (visiteur) rame.coups++; }
      vitesse += clamp(but - vitesse, -frein * dt, 1.3 * dt); tete += vitesse * dt; if (tete - LONGUEUR > L) attente = 5;
    }
    rame.elan = attente > 0 ? 0 : vitesse / 7; placer();
  };
  placer();
  const zones: Zone[] = []; for (let u = 0; u <= L; u += 3) { const p = lieu(u); zones.push([p.x - 3.9, p.z - 3.9, p.x + 3.9, p.z + 3.9]); }
  const bord = (o: number, a: number, c: number) => pts.map(([x, z], i): P2 => [x + normales[i][0] * o, z + normales[i][1] * o]).filter((_, i) => cum[i] >= a && cum[i] <= c);
  return { anime, rame, zones, eloigne, plan: [...bord(-ENTRE, uA, uB), ...bord(ENTRE, uA, uB).reverse()] };
}
