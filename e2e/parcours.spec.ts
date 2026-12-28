import { expect, test, type Page } from '@playwright/test';

type Dz = { character: { position: { x: number; y: number; z: number }; teleport(x: number, y: number, z: number, yaw?: number): void }; hm: { height(x: number, z: number): number }; driving: boolean };
declare const __dz: Dz;

const start = async (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.locator('#commencer').click({ timeout: 60_000 });
  await page.locator('#lieux [data-id=mansourah]').click();
  await expect(page.locator('#carte')).toBeHidden();
  await page.waitForTimeout(500);
  return errors;
};

test('marcher, lire la fiche et retrouver sa progression', async ({ page }) => {
  const errors = await start(page);
  const a = await page.evaluate(() => ({ ...__dz.character.position }));
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1000);
  await page.keyboard.up('KeyW');
  const b = await page.evaluate(() => ({ ...__dz.character.position }));
  expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(1.5);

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
  await expect(page.locator('#commencer')).toHaveText('Continuer', { timeout: 60_000 });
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
