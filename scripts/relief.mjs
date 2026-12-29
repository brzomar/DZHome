/**
 * Dessine src/assets/relief.webp, l'image de la carte d'accueil : `node scripts/relief.mjs`
 * Altitudes : Terrain Tiles (AWS Open Data ; SRTM, GMTED2010, ETOPO1). Même projection que src/ui/accueil.ts.
 */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const tuiles = await Promise.all(Array.from({ length: 25 }, async (_, i) => {
  const x = 30 + (i % 5), y = 24 + Math.floor(i / 5), r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/6/${x}/${y}.png`);
  if (!r.ok) throw new Error(`Tuile ${x}/${y} : ${r.status}`);
  return { x, y, url: `data:image/png;base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}` };
}));
const contour = readFileSync('src/data/algerie.ts', 'utf8').match(/CONTOUR = '([^']+)'/)[1].split(',').map((p) => p.split(' ').map(Number));

const navigateur = await chromium.launch({ channel: 'msedge' }), page = await navigateur.newPage();
const image = await page.evaluate(async ({ tuiles, contour }) => {
  const F = 1.5, L = 912 * F, H = Math.round(907 * F), K = 44.15 * F, V = 50 * F;
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pas = (a, b, v) => { const t = borne((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), rvb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const toile = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = toile(1280, 1280).getContext('2d');
  await Promise.all(tuiles.map(async (t) => { const i = new Image(); i.src = t.url; await i.decode(); c.drawImage(i, (t.x - 30) * 256, (t.y - 24) * 256); }));
  const d = c.getImageData(0, 0, 1280, 1280).data, brut = new Float32Array(L * H);
  const lire = (x, y) => { const o = (borne(y | 0, 0, 1279) * 1280 + borne(x | 0, 0, 1279)) * 4; return d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768; };
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) {
    const la = ((37.1 - j / V) * Math.PI) / 180, x = (((i / K - 8.68 + 180) / 360) * 64 - 30) * 256, y = (((1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2) * 64 - 24) * 256;
    brut[j * L + i] = Math.max(0, lerp(lerp(lire(x, y), lire(x + 1, y), x % 1), lerp(lire(x, y + 1), lire(x + 1, y + 1), x % 1), y % 1));
  }
  const flou = (a, r) => {
    for (let p = 0; p < 2; p++) for (const [n, m, s, q] of [[H, L, 1, L], [L, H, L, 1]]) {
      const o = new Float32Array(L * H);
      for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { let t = 0; for (let k = -r; k <= r; k++) t += a[j * q + borne(i + k, 0, m - 1) * s]; o[j * q + i * s] = t / (2 * r + 1); }
      a = o;
    }
    return a;
  };
  const fin = flou(brut, 2), large = flou(brut, 10), sortie = toile(L, H), x = sortie.getContext('2d'), im = x.createImageData(L, H);
  const pente = (a, i, j) => [(a[j * L + borne(i + 1, 0, L - 1)] - a[j * L + borne(i - 1, 0, L - 1)]) * F, (a[borne(j + 1, 0, H - 1) * L + i] - a[borne(j - 1, 0, H - 1) * L + i]) * F];
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) {
    const o = j * L + i, e = large[o], lat = 37.1 - j / V, [ux, uy] = pente(fin, i, j), [vx, vy] = pente(large, i, j), gx = ux * 0.012 + vx * 0.035, gy = uy * 0.012 + vy * 0.035;
    const jour = borne(((gx * 0.55 + gy * 0.6 + 0.75) / Math.hypot(gx, gy, 1)) / 0.75, 0.55, 1.3);
    // Tell vert, hauts plateaux paille, Sahara sable puis roche rouge en altitude.
    let sud = mix(rvb('#f3cd84'), rvb('#e6a552'), pas(150, 520, e));
    sud = mix(mix(sud, rvb('#b9603a'), pas(600, 1250, e)), rvb('#7d3a2c'), pas(1300, 2100, e));
    const plateau = mix(rvb('#cdbb7a'), rvb('#b79a5d'), pas(400, 1300, e)), tell = mix(rvb('#6fa577'), rvb('#2f7a5c'), pas(200, 1100, e));
    const t = mix(mix(sud, plateau, pas(32.6, 34.2, lat)), tell, pas(33.9, 35.6, lat));
    for (let q = 0; q < 3; q++) im.data[o * 4 + q] = t[q] * jour;
    im.data[o * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  // Rien hors du pays, avec une petite marge sous le trait du contour.
  const pays = new Path2D(`M${contour.map(([a, b]) => `${(a + 8.68) * K} ${(37.1 - b) * V}`).join('L')}Z`), masque = toile(L, H).getContext('2d');
  masque.lineWidth = 12; masque.lineJoin = 'round'; masque.fill(pays); masque.stroke(pays);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(masque.canvas, 0, 0);
  return sortie.toDataURL('image/webp', 0.8);
}, { tuiles, contour });
await navigateur.close();
writeFileSync('src/assets/relief.webp', Buffer.from(image.split(',')[1], 'base64'));
