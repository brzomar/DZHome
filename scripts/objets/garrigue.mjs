/** Planche garrigue-1-* : arbustes, herbes folles et gazon, photographiés sur des modèles Poly Haven (CC0). Usage, après prendre.mjs : node garrigue.mjs */
import { servir } from './serveur.mjs'; import { createRequire } from 'node:module'; import sharp from 'sharp'; import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
const P = process.env.DZHOME ?? decodeURI(new URL('../../', import.meta.url).pathname.replace(/^\/(?=\w:)/, '')), { chromium } = createRequire(P + 'package.json')('@playwright/test');
// Découpes absentes des gltf.
for (const id of ['wild_rooibos_bush', 'grass_medium_01', 'grass_medium_02']) { const f = `brut/${id}/alpha.png`; if (!existsSync(f)) { const j = await (await fetch('https://api.polyhaven.com/files/' + id)).json(); writeFileSync(f, Buffer.from(await (await fetch(j.Alpha['1k'].png.url)).arrayBuffer())); } }
const s = await servir(), b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('console', (m) => console.log(m.text())); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(s.url + '/page.html');
const im = await p.evaluate(async () => {
  const T = await import('three'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), C = 1024;
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: false }); r.setSize(C, C); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor(0, 0);
  let g0 = 1; const rnd = () => { g0 = (g0 + 0x6d2b79f5) | 0; let t = Math.imul(g0 ^ (g0 >>> 15), 1 | g0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const M = {}; const charge = async (id, alpha) => { const g = (await new GLTFLoader().loadAsync(`brut/${id}/${id}.gltf`)).scene; g.updateMatrixWorld(true); const a = alpha && Object.assign(await new T.TextureLoader().loadAsync(`brut/${id}/alpha.png`), { flipY: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping });
    M[id] = g.children.map((o) => { const B = new T.Box3().setFromObject(o), c = B.getCenter(new T.Vector3()), inv = new T.Matrix4().makeTranslation(-c.x, -B.min.y, -c.z), l = []; o.traverse((m) => { if (m.isMesh) l.push({ geo: m.geometry, k: m.material, a, m: inv.clone().multiply(m.matrixWorld) }); }); return { nom: o.name, l, h: B.max.y - B.min.y }; }); };
  await Promise.all([['wild_rooibos_bush', 1], ['shrub_02'], ['shrub_03'], ['shrub_04'], ['didelta_spinosa'], ['leipoldtia_schultzei'], ['grass_medium_02', 1], ['grass_medium_01', 1], ['dandelion_01'], ['flower_heliophila'], ['searsia_lucida']].map((a) => charge(...a)));
  const q = (id, re) => M[id].filter((o) => re.test(o.nom));
  /** Sème `n` plants pris au hasard dans `l` sur un disque, à l'échelle t. */
  const semer = (sc, l, n, R, t, teinte, ec = '#000000', penche = 0.15, apla = 1) => { for (let i = 0; i < n; i++) { const o = l[Math.floor(rnd() * l.length)], a = i * 2.4 + rnd(), d = R * Math.sqrt((i + 0.2) / n), e = t * (0.75 + rnd() * 0.5), m = new T.Matrix4().compose(new T.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d), new T.Quaternion().setFromEuler(new T.Euler(Math.sin(a) * penche * d / (R || 1) * 2, rnd() * 6.28, -Math.cos(a) * penche * d / (R || 1) * 2, 'XZY')), new T.Vector3(e, e * apla, e));
    for (const k of o.l) { const mt = new T.MeshLambertMaterial({ map: k.k.map, alphaMap: k.a || null, alphaTest: k.a || k.k.transparent || k.k.alphaTest ? 0.35 : 0, side: 2, color: teinte, emissive: ec, emissiveMap: k.k.map }), h = new T.Mesh(k.geo, mt); h.applyMatrix4(m.clone().multiply(k.m)); h.castShadow = h.receiveShadow = true; sc.add(h); } } };
  const photo = (sc, nom) => { const B = new T.Box3().setFromObject(sc), h = Math.max(B.max.y, (B.max.x - B.min.x) / 2, (B.max.z - B.min.z) / 2); sc.add(new T.HemisphereLight('#ffffff', '#6a6a50', 2)); const d = new T.DirectionalLight('#fff', 2.5); d.castShadow = true; d.shadow.mapSize.set(4096, 4096); d.shadow.bias = -0.001; d.shadow.normalBias = 0.004 * h; d.shadow.radius = 4; d.position.set(h, h * 4, h * 1.4); Object.assign(d.shadow.camera, { left: -h * 2, right: h * 2, top: h * 2, bottom: -h * 2, near: 0.01, far: h * 12 }); sc.add(d);
    const cam = new T.OrthographicCamera(-h * 1.3, h * 1.3, h * 1.3, -h * 1.3, 0.001, h * 30); cam.position.set(0, h * 1.6, h * 8); cam.lookAt(0, h * 0.5, 0); r.render(sc, cam);
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256; x.drawImage(r.domElement, 0, 0, 256, 256); const D = x.getImageData(0, 0, 256, 256).data; let a0 = 256, a1 = 0, b0 = 256, b1 = 0; for (let i = 0; i < 65536; i++) if (D[i * 4 + 3] > 60) { const u = i % 256, v = i >> 8; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    const k = h * 1.3 / 128, cx = ((a0 + a1) / 2 - 128) * k, cy = (128 - (b0 + b1) / 2) * k, rx = (a1 - a0 + 4) / 2 * k, ry = (b1 - b0 + 4) / 2 * k; Object.assign(cam, { left: cx - rx, right: cx + rx, top: cy + ry, bottom: cy - ry }); cam.updateProjectionMatrix(); r.render(sc, cam); console.log(nom, 'hauteur/largeur', (ry / rx).toFixed(2)); return r.domElement.toDataURL('image/png'); };
  const out = {}, faire = (nom, graine, f) => { g0 = graine; const sc = new T.Scene(); f(sc); out[nom] = photo(sc, nom); };
  const roi = q('wild_rooibos_bush', /_[abc]$/), s2 = q('shrub_02', /./), s4 = q('shrub_04', /./), s3 = q('shrub_03', /_[abc]$/), lei = q('leipoldtia_schultzei', /./), did = q('didelta_spinosa', /large|medium/), hautes = q('grass_medium_02', /_[cde]$/), helio = q('flower_heliophila', /medium|small/), pis = q('dandelion_01', /_[abde]_/), lue = q('grass_medium_01', /large|mid|small/), sea = q('searsia_lucida', /_[def]_/);
  faire('romarin0', 3, (s) => semer(s, roi, 9, 0.42, 1, '#e8ffd8', '#1c2414')); faire('romarin1', 14, (s) => semer(s, roi, 7, 0.34, 1, '#f6ffe0', '#22280f'));
  faire('ciste', 5, (s) => { semer(s, s2, 9, 0.7, 0.8, '#f4ffe6', '#202a12'); semer(s, sea, 3, 0.4, 0.8, '#f4ffe0', '#1c260c'); }); faire('arbousier', 8, (s) => semer(s, s4, 12, 0.16, 1, '#ffffff', '#222c12', 0.55));
  faire('ciste1', 25, (s) => { semer(s, s2, 8, 0.8, 0.8, '#fffbe0', '#2c2a12'); semer(s, roi, 5, 0.6, 1.5, '#ecffd8', '#1c2414'); }); faire('nerprun', 9, (s) => semer(s, did, 5, 0.6, 0.8, '#d8e0c0', '#141c08'));
  faire('genet', 10, (s) => { semer(s, s3, 34, 0.34, 1, '#ffffff', '#2a2810', 0.4); semer(s, roi, 5, 0.3, 0.6, '#ecffd8', '#1c2414'); }); faire('tapis', 11, (s) => { semer(s, lei, 4, 0.4, 1, '#ffffff', '#1c1a10'); });
  faire('herbe0', 12, (s) => semer(s, hautes, 16, 0.24, 1, '#fff0b8', '#6a5424')); faire('herbe1', 33, (s) => semer(s, hautes, 11, 0.2, 1.1, '#ffe9a8', '#75592a')); faire('herbe2', 47, (s) => semer(s, hautes, 14, 0.3, 1, '#f2ffb8', '#40481a'));
  faire('fleurs', 15, (s) => { semer(s, hautes, 6, 0.24, 0.8, '#f6f4b4', '#4a4a1c'); semer(s, helio, 6, 0.24, 0.9, '#ffffff', '#30361e'); semer(s, pis, 14, 0.3, 1.3, '#ffffff', '#20260e'); });
  for (let v = 0; v < 4; v++) faire('gazon' + v, 60 + v * 17, (s) => { semer(s, lue, 46, 0.42, 0.8, '#eaffb0', '#3c5418'); });
  return out;
});
await b.close(); s.fin(); mkdirSync('sortie', { recursive: true });
/** Couleur étendue sous la transparence : pas de liseré au bord des feuilles. */
async function etendre(buf, n) {
  const { data } = await sharp(buf).resize(n, n, { kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true }), F = Float32Array.from(data); let m = 0; const S = [0, 0, 0]; for (let i = 0; i < n * n; i++) if (F[i * 4 + 3] > 128) { m++; for (let k = 0; k < 3; k++) S[k] += F[i * 4 + k]; }
  const plein = new Uint8Array(n * n).map((_, i) => (F[i * 4 + 3] > 150 ? 1 : 0));
  for (let t = 0; t < 10; t++) { const av = plein.slice(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (av[i]) continue; let c = 0; const s = [0, 0, 0]; for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) { const X = x + a, Y = y + e; if (X < 0 || Y < 0 || X >= n || Y >= n || !av[Y * n + X]) continue; c++; for (let k = 0; k < 3; k++) s[k] += F[(Y * n + X) * 4 + k]; } if (c) { for (let k = 0; k < 3; k++) F[i * 4 + k] = s[k] / c; plein[i] = 1; } } }
  for (let i = 0; i < n * n; i++) if (!plein[i]) for (let k = 0; k < 3; k++) F[i * 4 + k] = S[k] / m;
  return Buffer.from(F.map((v) => Math.max(0, Math.min(255, v))));
}
const ks = Object.keys(im);
for (const [N, qual] of [[2048, 44], [1024, 72]]) {
  const c = N / 4, all = Buffer.alloc(N * N * 4), parts = await Promise.all(ks.map((k) => etendre(Buffer.from(im[k].split(',')[1], 'base64'), c)));
  parts.forEach((d, i) => { for (let y = 0; y < c; y++) d.copy(all, ((Math.floor(i / 4) * c + y) * N + (i % 4) * c) * 4, y * c * 4, (y + 1) * c * 4); });
  const brut = { raw: { width: N, height: N, channels: 4 } }, i = await sharp(all, brut).webp({ quality: qual, alphaQuality: N === 2048 ? 45 : 70, effort: 6, exact: true }).toFile(`sortie/garrigue-1-${N}.webp`); console.log(N, (i.size / 1024).toFixed(0) + ' Ko');
  if (N === 2048) await sharp(all, brut).flatten({ background: '#9db4c8' }).resize(1300).jpeg().toFile('garrigue.jpg');
}
