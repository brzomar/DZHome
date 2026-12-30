/** Photos de l'ambiance du soir (Poly Haven, licence CC0) : ciel de couchant et intérieurs, réduits en WebP dans public/matieres. Usage : node scripts/soir.mjs <dossier temporaire> */
import { chromium } from '@playwright/test'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { createServer } from 'node:http'; import { join } from 'node:path';
const brut = process.argv[2], dest = 'public/matieres'; if (!brut) throw new Error('Indiquer un dossier temporaire'); mkdirSync(brut, { recursive: true });
const CIEL = 'the_sky_is_on_fire';
/** Vues prises dans chaque pièce : photo, direction (0 à 1), champ horizontal en degrés, inclinaison. Six commerces, puis huit logements. */
const VUES = [['comfy_cafe', 0.56, 92, 0], ['comfy_cafe', 0.2, 92, 0], ['warm_restaurant_night', 0.22, 92, 2], ['witsand_woolshop', 0.93, 92, 8], ['witsand_woolshop', 0.28, 92, 4], ['decor_shop', 0.17, 92, 2],
  ['lythwood_lounge', 0.15, 84, 3], ['anniversary_lounge', 0.86, 84, 6], ['reading_room', 0.44, 84, 0], ['hotel_room', 0.3, 84, 4], ['reading_room', 0.83, 84, 0], ['hotel_room', 0.8, 84, 3], ['anniversary_lounge', 0.97, 84, 5], ['lythwood_lounge', 0.045, 84, 3]];
const lire = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
await Promise.all([CIEL, ...new Set(VUES.map((v) => v[0]))].map(async (id) => {
  const p = join(brut, `${id}.${id === CIEL ? 'hdr' : 'jpg'}`); if (existsSync(p)) return;
  const f = await (await lire(`https://api.polyhaven.com/files/${id}`)).json(); writeFileSync(p, Buffer.from(await (await lire(id === CIEL ? f.hdri['8k'].hdr.url : f.tonemapped.url)).arrayBuffer()));
}));

/** Lit une image Radiance en lumière linéaire. */
function hdr(p) {
  const b = readFileSync(p); let i = b.indexOf('\n\n') + 2, f = b.indexOf(10, i); const [, H, , L] = b.toString('latin1', i, f).split(' ').map(Number); i = f + 1;
  const d = new Float32Array(L * H * 3), l = new Uint8Array(L * 4);
  for (let y = 0; y < H; y++) {
    i += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < L;) { let n = b[i++]; if (n > 128) { n -= 128; l.fill(b[i++], c * L + x, c * L + x + n); x += n; } else { l.set(b.subarray(i, i + n), c * L + x); i += n; x += n; } }
    for (let x = 0; x < L; x++) { const e = 2 ** (l[3 * L + x] - 136), k = (y * L + x) * 3; d[k] = l[x] * e; d[k + 1] = l[L + x] * e; d[k + 2] = l[2 * L + x] * e; }
  }
  return { d, L, H };
}
const { d, L, H } = hdr(join(brut, `${CIEL}.hdr`)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), doux = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Hauteur, en degrés, de ce qui cache l'horizon : immeubles et collines de la photo, remplacés par le ciel juste au-dessus. */
const CACHE = [[0, 0], [0.23, 0], [0.31, 16], [0.38, 12], [0.44, 7], [0.5, 3.2], [0.56, 1.2], [0.8, 1.2], [0.862, 1.5], [0.885, 3], [0.94, 3], [0.965, 0], [1, 0]];
const cache = (u) => { let k = 1; while (CACHE[k][0] < u) k++; const [a, h] = CACHE[k - 1], [b, g] = CACHE[k]; return h + ((g - h) * (u - a)) / (b - a); };
const voile = Float32Array.from({ length: 1024 }, (_, i) => { let s = 0, m = 0; for (let k = -24; k <= 24; k++) { const c = cache((((i + k) / 1024) % 1 + 1) % 1); s += c; m = Math.max(m, c); } return (s / 49) * 0.35 + m * 0.65; });
const point = (u, e, o) => { const x = ((u % 1) + 1) % 1 * L - 0.5, y = clamp((0.5 - e / 180) * H - 0.5, 0, H - 2), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; for (let c = 0; c < 3; c++) { const v = (X, Y) => d[(Y * L + ((X + L) % L)) * 3 + c]; o[c] = (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; } return o; };
/** Lampadaires : colonnes effacées en reliant ce qui les borde. */
const MATS = [[0.2297, 0.0085, 32], [0.9378, 0.0052, 12.5], [0.8957, 0.0028, 6.5], [0.8815, 0.0022, 4.6], [0.8745, 0.0018, 4]];
const relie = (u, e, o) => {
  const m = MATS.find(([c, r, s]) => Math.abs(u - c) < r && e < s); if (!m) return point(u, e, o);
  const t = (u - m[0] + m[1]) / (2 * m[1]), g = point(m[0] - m[1] - (0.5 - Math.abs(t - 0.5)) * 0.012, e, [0, 0, 0]), q = point(m[0] + m[1] + (0.5 - Math.abs(t - 0.5)) * 0.012, e, [0, 0, 0]), k = doux(0, 1, t); for (let c = 0; c < 3; c++) o[c] = g[c] * (1 - k) + q[c] * k; return o;
};
/** À l'est, la ville de la photo laisse place aux nuages bas voisins, étirés en longues nappes. */
const ciel = (u, e, o) => {
  const w = u * 1024, i = Math.floor(w), h = voile[i % 1024] * (1 - (w - i)) + voile[(i + 1) % 1024] * (w - i); relie(u, e < 62 ? e + h * (1 - e / 62) ** 2 : e, o);
  const s = u < 0.4 ? u + 1 : u, k = (1 - doux(13, 30, e)) * doux(0.93, 0.944, s) * (1 - doux(1.245, 1.31, s)); if (k <= 0) return o;
  const q = relie(0.932 - (s - 0.932) * 0.18, e + 3 * (1 - e / 62) ** 2, [0, 0, 0]); for (let c = 0; c < 3; c++) o[c] = o[c] * (1 - k) + q[c] * k; return o;
};
/** Du zénith à l'horizon ; l'horizon, plus regardé, reçoit plus de lignes. Valeurs : racine de la lumière sur 9. */
const peindre = (l, h) => { const s = Buffer.alloc(l * h * 4), o = [0, 0, 0]; for (let y = 0; y < h; y++) { const e = 90 * (1 - (y + 0.5) / h) ** 1.4; for (let x = 0; x < l; x++) { ciel((x + 0.5) / l, e, o); const k = (y * l + x) * 4; for (let c = 0; c < 3; c++) s[k + c] = Math.round(Math.sqrt(clamp(o[c] / 9, 0, 1)) * 255 + (Math.random() - 0.5) * 0.8); s[k + 3] = 255; } } return s; };
const tri = []; for (let i = 0; i < 60000; i++) { const o = point(Math.random(), Math.random() * 90, [0, 0, 0]); tri.push(Math.max(...o)); } tri.sort((a, b) => a - b); console.log('lumière du ciel : médiane, 95 %, 99,5 %', [0.5, 0.95, 0.995].map((q) => tri[Math.floor(q * tri.length)].toFixed(3)).join(' '));

const toiles = { '/ciel8192': [8192, 1536], '/ciel4096': [4096, 768] };
const s = createServer((q, r) => { if (toiles[q.url]) r.end(peindre(...toiles[q.url])); else if (/^\/\w+\.jpg$/.test(q.url)) r.end(readFileSync(join(brut, q.url))); else { r.setHeader('content-type', 'text/html'); r.end('<body>'); } }).listen(0), port = s.address().port;
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage(); await page.goto(`http://localhost:${port}/`);
const ecrire = (nom, u) => { const o = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`${dest}/${nom}.webp`, o); console.log(nom, Math.round(o.length / 1024), 'ko'); };
for (const [u, [l, h]] of Object.entries(toiles)) ecrire(`${CIEL}-soir-${l}`, await page.evaluate(async ([u, l, h]) => { const c = new OffscreenCanvas(l, h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(await (await fetch(u)).arrayBuffer()), l, h), 0, 0); const f = await c.convertToBlob({ type: 'image/webp', quality: l > 5000 ? 0.95 : 0.97 }); return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); }, [u, l, h]));
// Pièces : chaque photo panoramique redressée comme vue depuis la fenêtre.
const planches = await page.evaluate(async (vues) => {
  const src = {}, C = new OffscreenCanvas(2048, 3072), x = C.getContext('2d');
  for (const [k, [id, dir, champ, haut]] of vues.entries()) {
    if (!src[id]) { const i = new Image(); i.src = `/${id}.jpg`; await i.decode(); const c = new OffscreenCanvas(4096, 2048), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 4096, 2048); src[id] = g.getImageData(0, 0, 4096, 2048).data; }
    const s = src[id], grand = k < 6, l = grand ? 1024 : 512, h = grand ? 768 : 384, o = new ImageData(l, h), f = Math.tan((champ * Math.PI) / 360), p = (-haut * Math.PI) / 180;
    for (let y = 0; y < h; y++) for (let X = 0; X < l; X++) {
      const a = ((X + 0.5) / l * 2 - 1) * f, e = (1 - (y + 0.5) / h * 2) * f * 0.75, Y = e * Math.cos(p) + Math.sin(p), Z = Math.cos(p) - e * Math.sin(p), u = (dir + Math.atan2(a, Z) / (2 * Math.PI) + 1) % 1, v = 0.5 - Math.atan2(Y, Math.hypot(a, Z)) / Math.PI;
      const i = u * 4096 - 0.5, j = Math.min(2046, v * 2048 - 0.5), I = Math.floor(i), J = Math.floor(j), m = i - I, n = j - J; for (let c = 0; c < 3; c++) { const q = (A, B) => s[(B * 4096 + ((A + 4096) % 4096)) * 4 + c]; o.data[(y * l + X) * 4 + c] = (q(I, J) * (1 - m) + q(I + 1, J) * m) * (1 - n) + (q(I, J + 1) * (1 - m) + q(I + 1, J + 1) * m) * n; } o.data[(y * l + X) * 4 + 3] = 255;
    }
    x.putImageData(o, grand ? (k % 2) * 1024 : ((k - 6) % 4) * 512, grand ? (k >> 1) * 768 : 2304 + ((k - 6) >> 2) * 384);
  }
  const r = []; for (const t of [2048, 1024]) { const c = new OffscreenCanvas(t, t * 1.5), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(C, 0, 0, t, t * 1.5); const f = await c.convertToBlob({ type: 'image/webp', quality: 0.76 }); r.push(await new Promise((ok) => { const q = new FileReader(); q.onload = () => ok(q.result); q.readAsDataURL(f); })); } return r;
}, VUES);
ecrire('pieces-soir-2048', planches[0]); ecrire('pieces-soir-1024', planches[1]); await b.close(); s.close();
const p = `${dest}/SOURCES.txt`, t = readFileSync(p, 'utf8'); if (!t.includes(CIEL)) writeFileSync(p, `${t}Ciel du soir et intérieurs : Poly Haven, licence CC0 (domaine public).\n${[CIEL, ...new Set(VUES.map((v) => v[0]))].map((m) => `https://polyhaven.com/a/${m}`).join('\n')}\n`);
