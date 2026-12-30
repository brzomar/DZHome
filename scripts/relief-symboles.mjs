/** Sculpte les symboles dans la carte du pays. Le serveur de développement doit tourner. */
import { chromium } from '@playwright/test'; import { writeFileSync } from 'node:fs';
const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message));
await p.goto('http://localhost:5173/'); await p.locator('[data-ville=oran]').waitFor();
const url = await p.evaluate(async () => {
  const S = await import('/scripts/symboles.ts'), W = 1368, H = Math.round(W * 907 / 912), k = W / 912;
  const img = (u) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = u; });
  const toile = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };
  const svg = (s) => img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 912 907">${s}</svg>`));
  const pose = (s, x, y, e, a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})">${s}</g>`;
  const lire = async (s) => { const c = toile(); c.drawImage(await svg(s), 0, 0); return c.getImageData(0, 0, W, H).data; };
  const objets = await lire(pose(S.piece, 146, 452, .8, -10) + pose(S.passeport, 322, 560, 1.02, -9) + pose(S.selecto, 474, 664, 1.36, 5) + pose(S.mordjene, 640, 688, 1.08, -4) + pose(S.caprice, 724, 484, .84, 4) + pose(S.bimo, 684, 312, 1.1, 6) + pose(S.airalgerie.fond, 288, 346, .94, -4));
  const lune = await lire(`<path transform="translate(125 88) scale(.8)" d="${S.EMBLEME}" fill="#c8202f"/>` + pose(S.airalgerie.rouge, 288, 346, .94, -4));
  const fond = toile(); fond.drawImage(await img('/src/assets/relief.webp'), 0, 0, W, H); const F = fond.getImageData(0, 0, W, H).data;
  const N = W * H, flou = (src, r) => { let a = Float32Array.from(src), t = new Float32Array(N); for (let n = 0; n < 3; n++) { for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x < W; x++) { if (x + r < W) s += a[y * W + x + r]; if (x - r - 1 >= 0) s -= a[y * W + x - r - 1]; if (x >= 0) t[y * W + x] = s / (2 * r + 1); } } for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y < H; y++) { if (y + r < H) s += t[(y + r) * W + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * W + x]; if (y >= 0) a[y * W + x] = s / (2 * r + 1); } } } return a; };
  const A = new Float32Array(N), Lu = new Float32Array(N), C = new Float32Array(N), pays = new Float32Array(N);
  for (let i = 0; i < N; i++) { const o = i * 4; C[i] = lune[o + 3] / 255; A[i] = objets[o + 3] / 255; Lu[i] = A[i] ? (objets[o] * .3 + objets[o + 1] * .59 + objets[o + 2] * .11) / 255 : 0; pays[i] = F[o + 3] / 255; }
  const tout = A.map((v, i) => Math.max(v, C[i])), b1 = flou(tout, 1), b2 = flou(tout, 4), b3 = flou(tout, 9), l1 = flou(Lu, 1), l2 = flou(Lu, 12), aL = flou(A, 12), pl = flou(pays, 34), teinte = [0, 1, 2].map((c) => flou(Float32Array.from({ length: N }, (_, i) => F[i * 4 + c] * pays[i]), 34));
  const h = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, u = x / k, v = y / k, dune = Math.sin((u * .5 + v * .9) / 13 + Math.sin(u / 47) * 1.6 + Math.sin(v / 61 + u / 130) * 2) * 1.1 + Math.sin((u * .8 - v * .4) / 37 + Math.sin(v / 53)) * 2.2; h[i] = b1[i] * 3.5 + b2[i] * 7 + b3[i] * 9 + (l1[i] - (aL[i] > .02 ? l2[i] / aL[i] : 0)) * A[i] * 7 + dune * (1 - b2[i]); }
  const out = toile(), im = out.createImageData(W, H), D = im.data, G = (x, y) => h[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))], n = Math.hypot(.62, .62, .95);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4, dx = (G(x + 1, y) - G(x - 1, y)) * .62, dy = (G(x, y + 1) - G(x, y - 1)) * .62, lum = Math.max(0, (dx * .62 + dy * .62 + .95) / (Math.hypot(dx, dy, 1) * n));
    const ox = Math.max(0, x - 13), oy = Math.max(0, y - 13), portee = Math.max(0, b2[oy * W + ox] - tout[i]) * .42, nord = 1 - Math.min(1, Math.max(0, (y / k - 120 - x / k * .02) / 70)), t = Math.min(.68, C[i] * .62 + A[i] * .36), e = lum / .78;
    for (let c = 0; c < 3; c++) { const sol = .5 * Math.max(0, 1 - b3[i] * 1.6), base = teinte[c][i] / Math.max(.02, pl[i]) * (1 - sol) + F[o + c] * 1.1 * sol, sym = C[i] > .01 ? lune[o + c] : objets[o + c], s = base * (1 - t) + (sym * .85 + 30) * t, sculpte = (s * (.22 + .8 * e) + Math.max(0, e - 1.02) * 150) * (1 - portee); D[o + c] = sculpte * (1 - nord) + F[o + c] * nord * (1) ; }
    D[o + 3] = F[o + 3];
  }
  out.putImageData(im, 0, 0); return out.canvas.toDataURL('image/webp', .84);
});
writeFileSync('src/assets/relief-symboles.webp', Buffer.from(url.split(',')[1], 'base64')); await b.close();
