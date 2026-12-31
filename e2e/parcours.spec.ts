import { expect, test, type Page } from '@playwright/test';

type Dz = { character: { position: { x: number; y: number; z: number }; teleport(x: number, y: number, z: number, yaw?: number): void }; hm: { height(x: number, z: number): number }; driving: boolean };
declare const __dz: Dz;

const start = async (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.locator('#accueil [data-ville=tlemcen]').click();
  await page.locator('#lieux [data-id=mansourah]').click();
  // Le fondu d'arrivée ignore les touches : on attend que le visiteur ait la main.
  await expect.poll(() => page.evaluate(() => { const g = __dz as any; return !g.passage && g.input.enabled; }), { timeout: 30_000 }).toBe(true);
  return errors;
};

test('marcher, lire la fiche et retrouver sa progression', async ({ page }) => {
  const errors = await start(page);
  const a = await page.evaluate(() => ({ ...__dz.character.position }));
  await page.keyboard.down('KeyW');
  await expect.poll(() => page.evaluate((a) => Math.hypot(__dz.character.position.x - a.x, __dz.character.position.z - a.z), a), { timeout: 8000 }).toBeGreaterThan(1.5);
  await page.keyboard.up('KeyW');

  // La ville se visite entièrement à pied.
  await page.keyboard.press('f');
  expect(await page.evaluate(() => __dz.driving)).toBe(false);

  await page.evaluate(() => __dz.character.teleport(-180.5, __dz.hm.height(-180.5, -23.3) + 0.5, -23.3, 0.7));
  await page.getByRole('button', { name: 'Lire l’affiche' }).waitFor();
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog', { name: 'Mansourah' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#fiche')).toBeHidden();

  await page.reload();
  await expect(page.locator('[data-ville=tlemcen]')).toContainText('1 sur 7 visités');
  expect(await page.evaluate(() => JSON.parse(localStorage.dzhome).visites)).toContain('mansourah');
  expect(errors).toEqual([]);
});

test('on traverse le portail à pied sans passer à travers la tour', async ({ page }) => {
  await start(page);
  // Repère local de la mosquée : façade à z = -43, cap 0.7.
  const go = (lx: number) => page.evaluate((x0) => {
    const c = 0.7, z0 = -50, x = -146 + x0 * Math.cos(c) + z0 * Math.sin(c), z = 30 - x0 * Math.sin(c) + z0 * Math.cos(c);
    __dz.character.teleport(x, __dz.hm.height(x, z) + 0.7, z, c);
    (__dz as unknown as { follow: { reset(y: number): void } }).follow.reset(c);
  }, lx);
  const depth = () => page.evaluate(() => { const p = __dz.character.position, c = 0.7; return (p.x + 146) * Math.sin(c) + (p.z - 30) * Math.cos(c); });
  await go(0); await page.keyboard.down('KeyW'); await page.waitForTimeout(3500); await page.keyboard.up('KeyW');
  expect(await depth()).toBeGreaterThan(-41);
  await go(3); await page.keyboard.down('KeyW'); await page.waitForTimeout(3000); await page.keyboard.up('KeyW');
  expect(await depth()).toBeLessThan(-42.9);
});

test('la barre d’espace ne fait plus sauter', async ({ page }) => {
  await start(page);
  const y = await page.evaluate(() => __dz.character.position.y);
  await page.keyboard.down('Space');
  for (let i = 0; i < 5; i++) { await page.waitForTimeout(80); expect(Math.abs(await page.evaluate(() => __dz.character.position.y) - y)).toBeLessThan(0.15); }
  await page.keyboard.up('Space');
});

test.describe('sur téléphone', () => {
  test.use({ viewport: { width: 812, height: 375 }, hasTouch: true, isMobile: true });
  test('le joystick est centré, se montre au départ puis fait marcher', async ({ page }) => {
    await start(page);
    const pad = page.locator('#pad'), r = (await pad.boundingBox())!;
    expect(Math.abs(r.x + r.width / 2 - 406)).toBeLessThan(1);
    await expect(pad).toHaveClass(/demo/);
    await expect(page.getByText('Glissez pour marcher')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Saut' })).toHaveCount(0);
    const a = await page.evaluate(() => ({ ...__dz.character.position }));
    await page.mouse.move(r.x + 60, r.y + 60); await page.mouse.down(); await page.mouse.move(r.x + 60, r.y + 10, { steps: 3 });
    // On garde le pouce appuyé jusqu'à ce que le visiteur ait marché : sur un ordinateur chargé, une seconde ne suffit pas toujours.
    await expect.poll(() => page.evaluate((o) => Math.hypot(__dz.character.position.x - o.x, __dz.character.position.z - o.z), a), { timeout: 8000 }).toBeGreaterThan(1.5);
    await page.mouse.up();
    await expect(pad).not.toHaveClass(/demo/);
  });
});
