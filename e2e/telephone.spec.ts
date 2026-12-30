import { expect, test, type Page } from '@playwright/test';

declare const __dz: any;
test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });

const aller = async (page: Page, id: string) => {
  await page.goto('/');
  await page.locator('#accueil [data-ville=tlemcen]').tap();
  await page.locator(`#lieux [data-id=${id}]`).tap();
  await expect(page.locator('#carte')).toBeHidden();
  // Les gestes ne comptent qu'une fois le lieu affiché.
  await expect.poll(() => page.evaluate(() => !__dz.passage && !!__dz.lieu), { timeout: 20_000 }).toBe(true);
  await page.waitForTimeout(600);
};

test('toucher le sol y conduit le visiteur, et le joystick reprend la main', async ({ page }) => {
  await aller(page, 'lalla-setti');
  const pos = () => page.evaluate(() => ({ x: __dz.character.position.x, z: __dz.character.position.z }));
  const a = await pos();
  await page.touchscreen.tap(195, 330);
  await expect.poll(() => page.evaluate(() => !!__dz.but)).toBe(true);
  const but = await page.evaluate(() => ({ x: __dz.but.x, z: __dz.but.z }));
  await expect(page.locator('#pad')).not.toHaveClass(/demo/);
  await expect.poll(() => page.evaluate(() => __dz.but), { timeout: 25_000 }).toBeNull();
  const b = await pos();
  expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(1);
  expect(Math.hypot(b.x - but.x, b.z - but.z)).toBeLessThan(Math.hypot(a.x - but.x, a.z - but.z));
  // Nouveau but, annulé par le joystick.
  await page.touchscreen.tap(300, 420);
  const r = (await page.locator('#pad').boundingBox())!;
  await page.mouse.move(r.x + 60, r.y + 60); await page.mouse.down(); await page.mouse.move(r.x + 60, r.y + 110, { steps: 3 });
  await expect.poll(() => page.evaluate(() => __dz.but)).toBeNull();
  await page.mouse.up();
});

test('les sons sont coupés au départ, se mémorisent et se taisent dans la salle de prière', async ({ page }) => {
  await aller(page, 'grande-mosquee');
  const son = page.getByRole('button', { name: 'Sons d’ambiance' });
  await expect(son).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => __dz.ambiance.ctx === undefined)).toBe(true);
  await son.tap();
  await expect(son).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => JSON.parse(localStorage.dzhome).son)).toBe(true);
  await expect.poll(() => page.evaluate(() => __dz.ambiance.g.vent), { timeout: 8000 }).toBeGreaterThan(0.03);
  await page.evaluate(() => __dz.entrer(__dz.lieu));
  await expect.poll(() => page.evaluate(() => Math.max(...Object.values(__dz.ambiance.g) as number[])), { timeout: 12_000 }).toBeLessThan(0.002);
});

test('rien ne dépasse ni ne se chevauche sur un petit écran vertical', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await aller(page, 'el-ourit');
  const boites = await page.evaluate(() => ['#mini', '#mini span', '#btn-son', '#btn-menu', '#pad', '#pad span'].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { s, g: r.left, d: r.right, h: r.top, b: r.bottom }; }));
  for (const b of boites) { expect(b.g, b.s).toBeGreaterThanOrEqual(0); expect(b.d, b.s).toBeLessThanOrEqual(360); expect(b.b, b.s).toBeLessThanOrEqual(640); }
  for (const a of boites) for (const b of boites) if (a.s < b.s && !(a.s + b.s).includes('span')) expect(a.d <= b.g || b.d <= a.g || a.b <= b.h || b.b <= a.h, `${a.s} / ${b.s}`).toBe(true);
});

test('la version publiée s’installe et se rouvre sans connexion', async ({ page, context }) => {
  await page.goto('http://localhost:4173/');
  const m = await page.evaluate(async () => (await fetch(document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href)).json());
  expect(m.icons.length).toBe(3);
  for (const i of m.icons) expect((await page.request.get(`http://localhost:4173/${i.src}`)).ok()).toBe(true);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 0));
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 20_000 }).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.locator('#accueil [data-ville=tlemcen]').tap();
  await expect(page.locator('#lieux')).toBeVisible({ timeout: 60_000 });
});
