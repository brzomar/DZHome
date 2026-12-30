/** Icônes de l'appli : la carte de l'accueil sur fond clair. Le serveur de développement doit tourner. À chaque nouvelle image, augmenter le `?v=` dans index.html et le manifeste : les téléphones gardent l’ancienne en mémoire. */
import { chromium } from '@playwright/test'; import { readFileSync, writeFileSync } from 'node:fs';
const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage(); await p.goto('http://localhost:5173/'); await p.locator('.relief svg').waitFor();
const contour = await p.evaluate(() => document.querySelector('.relief svg > path').getAttribute('d')), carte = `data:image/webp;base64,${readFileSync('src/assets/relief-symboles.webp', 'base64')}`;
/** part : place de la carte dans l'icône ; arrondi : coins, laissés droits quand le téléphone découpe lui-même. */
async function icone(taille, part, arrondi) {
  const k = (512 * part) / 912, m = (512 - 912 * k) / 2;
  await p.setViewportSize({ width: taille, height: taille });
  await p.setContent(`<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${taille}" height="${taille}" viewBox="0 0 512 512"><defs><radialGradient id="f" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dcefe6"/></radialGradient><filter id="o" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#04120f" flood-opacity=".38"/></filter></defs><rect width="512" height="512" rx="${arrondi}" fill="url(#f)"/><g transform="translate(${m} ${m}) scale(${k})" filter="url(#o)"><path d="${contour}" fill="#d9a65a" stroke="#0a5a4a" stroke-width="26" stroke-linejoin="round"/><image href="${carte}" width="912" height="907"/></g></svg>`);
  await p.evaluate(() => document.querySelector('image').decode?.()).catch(() => {}); await p.waitForTimeout(150);
  return p.screenshot({ omitBackground: true });
}
for (const [nom, t, part, arrondi] of [['carte-180', 180, 0.8, 0], ['carte-192', 192, 0.8, 112], ['carte-512', 512, 0.8, 112], ['carte-masque', 512, 0.62, 0], ['carte-48', 48, 0.9, 112]]) writeFileSync(`public/${nom}.png`, await icone(t, part, arrondi));
await b.close();
