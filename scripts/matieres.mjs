/** Photos de matières du mode réaliste (Poly Haven, licence CC0) : téléchargées dans un dossier temporaire, puis réduites en WebP dans public/matieres. Usage : node scripts/matieres.mjs <dossier temporaire> */
import { chromium } from '@playwright/test'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const MATIERES = ['marble_01', 'sandstone_cracks', 'plastered_wall', 'floor_pavement', 'granite_tile_03', 'asphalt_02', 'roof_slates_02', 'leafy_grass', 'palm_tree_bark', 'rough_linen', 'red_brick', 'rock_face_03', 'stone_wall', 'wood_planks', 'clay_roof_tiles_02', 'rocky_trail', 'pine_bark', 'painted_metal_shutter', 'patterned_cobblestone', 'large_floor_tiles_02'];
/** Pour n'ajouter que certaines matières : leurs noms, après le dossier temporaire. */
const VOULUES = process.argv.length > 3 ? process.argv.slice(3) : MATIERES;
/** Fichiers produits : carte, taille, qualité. La couleur porte l'essentiel du détail, elle seule existe en 2048. */
const SORTIES = [['diff', 2048, 0.7], ['diff', 1024, 0.74], ['diff', 512, 0.76], ['nor', 1024, 0.78], ['nor', 512, 0.8], ['arm', 1024, 0.62], ['arm', 512, 0.66]], CLES = { diff: 'Diffuse', nor: 'nor_gl', arm: 'arm' };
// Allégés ensuite à la main (sharp, effort 6) : asphalt_02-diff-2048 en qualité 40, patterned_cobblestone-diff-2048 en qualité 36.
const brut = process.argv[2], dest = 'public/matieres'; if (!brut) throw new Error('Indiquer un dossier temporaire'); mkdirSync(brut, { recursive: true }); mkdirSync(dest, { recursive: true });
const lire = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
await Promise.all(VOULUES.map(async (id) => {
  const f = await (await lire(`https://api.polyhaven.com/files/${id}`)).json();
  for (const [nom, cle] of Object.entries(CLES)) { const p = join(brut, `${id}-${nom}.jpg`); if (!existsSync(p)) writeFileSync(p, Buffer.from(await (await lire(f[cle]['2k'].jpg.url)).arrayBuffer())); }
}));
const b = await chromium.launch({ channel: 'msedge' }), page = await b.newPage(), teintes = VOULUES === MATIERES ? {} : JSON.parse(readFileSync('src/landmarks/teintes.json', 'utf8'));
for (const id of VOULUES) for (const nom of Object.keys(CLES)) {
  const r = await page.evaluate(async ([src, tailles]) => {
    const i = new Image(); i.src = src; await i.decode();
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; x.drawImage(i, 0, 0, 64, 64);
    // Teinte moyenne en lumière linéaire : le jeu s'en sert pour donner à chaque mur sa vraie couleur.
    const d = x.getImageData(0, 0, 64, 64).data, m = [0, 0, 0]; for (let k = 0; k < d.length; k++) if (k % 4 < 3) m[k % 4] += ((d[k] / 255) ** 2.2) / 4096;
    return { m, fichiers: tailles.map(([t, q]) => { c.width = c.height = t; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, t, t); return c.toDataURL('image/webp', q); }) };
  }, [`data:image/jpeg;base64,${readFileSync(join(brut, `${id}-${nom}.jpg`), 'base64')}`, SORTIES.filter((s) => s[0] === nom).map((s) => [s[1], s[2]])]);
  if (nom === 'diff') teintes[id] = r.m.map((v) => +v.toFixed(3));
  SORTIES.filter((s) => s[0] === nom).forEach((s, k) => writeFileSync(`${dest}/${id}-${nom}-${s[1]}.webp`, Buffer.from(r.fichiers[k].split(',')[1], 'base64')));
}
await b.close();
writeFileSync('src/landmarks/teintes.json', JSON.stringify(teintes) + '\n');
const sources = `${dest}/SOURCES.txt`, autres = existsSync(sources) ? readFileSync(sources, 'utf8').replaceAll('\r', '').split('Ciel du soir')[1] : ''; // la suite vient de soir.mjs
writeFileSync(sources, `Photos de matières : Poly Haven, licence CC0 (domaine public).\n${MATIERES.map((m) => `https://polyhaven.com/a/${m}`).join('\n')}\n${autres ? `Ciel du soir${autres}` : ''}`);
