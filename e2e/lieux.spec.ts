import { expect, test, type Page } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __dz: any;

const start = async (page: Page, lieu = 'mansourah') => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/');
  await page.locator('#accueil [data-ville=tlemcen]').click();
  await page.locator(`#lieux [data-id=${lieu}]`).click();
  await expect.poll(() => page.evaluate(() => !__dz.passage && __dz.lieu?.id)).toBe(lieu);
  return errors;
};
/** Installe directement le visiteur dans un lieu. */
const poser = (page: Page, id: string) => page.evaluate((k) => { __dz.poser(__dz.city.lieux.find((l: any) => l.id === k)); return __dz.pret; }, id);
/** Fait marcher le personnage en simulant la physique, sans attendre le temps réel. */
const marche = (page: Page, depart: [number, number, number], cap: number, secondes: number) => page.evaluate(([[x, z, dy], c, s]) => {
  const g = __dz, y = g.dedans ? g.dedans.salle.seuils[0].arrivee.y : g.hm.height(x, z);
  g.character.teleport(x, y + dy, z, c); g.follow.reset(c);
  for (let i = 0; i < s * 60; i++) { g.input.moveX = 0; g.input.moveY = 1; g.input.run = false; g.tick(); }
  const p = g.character.position; return { x: p.x, y: p.y, z: p.z };
}, [depart, cap, secondes] as [[number, number, number], number, number]);

test('les sept lieux se visitent et s’entrent à pied', async ({ page }) => {
  const errors = await start(page);
  await poser(page, 'grande-mosquee');
  // Cour de la Grande Mosquée par les passages ouest et nord.
  let p = await marche(page, [-32, -82.3, 0.3], Math.PI / 2, 8);
  expect(p.x).toBeGreaterThan(-10);
  p = await marche(page, [-7.8, -108, 0.3], 0, 5);
  expect(p.z).toBeGreaterThan(-92);
  await poser(page, 'mechouar');
  // Porte du Mechouar, puis entrée du palais.
  p = await marche(page, [0, 11, 0.3], 0, 14);
  expect(p.z).toBeGreaterThan(59);
  p = await marche(page, [0, 85, 0.3], 0, 4);
  expect(p.z).toBeGreaterThan(97);
  // Le bassin en croix arrête le visiteur ; les galeries mènent à la salle d'apparat.
  p = await marche(page, [0, 99, 0.3], 0, 6);
  expect(p.z).toBeGreaterThan(106); expect(p.z).toBeLessThan(107.2);
  p = await marche(page, [9, 112, 0.6], -Math.PI / 2, 5);
  expect(p.x).toBeGreaterThan(2.6);
  p = await marche(page, [14.8, 105, 0.3], 0, 14);
  expect(p.z).toBeGreaterThan(134);
  p = await marche(page, [10, 133.8, 0.3], -Math.PI / 2, 3);
  expect(p.x).toBeLessThan(3);
  // Les remparts arrêtent le visiteur.
  p = await marche(page, [42, 23, 0.3], 0, 5);
  expect(p.z).toBeLessThan(31);
  await poser(page, 'sidi-boumediene');
  // Escalier de Sidi Boumediene jusqu'aux vantaux de bronze.
  p = await marche(page, [118, 29, 0.3], 0, 12);
  expect(p.z).toBeGreaterThan(60); expect(p.z).toBeLessThan(67); // les vantaux s'ouvrent, on contourne la fontaine et l'on entre dans la salle
  // La salle de prière s'ouvre sur la cour : nef centrale jusqu'au mihrab, galerie jusqu'au bas-côté, chaire, puis retour dehors.
  p = await marche(page, [118, 52, 1.7], 0, 8); expect(p.z).toBeGreaterThan(65.5); expect(p.z).toBeLessThan(67);
  await expect.poll(() => page.evaluate(() => [__dz.enSalle, __dz.town.group.visible, !!__dz.dedans])).toEqual([true, false, false]);
  await expect(page.locator('#banniere')).toContainText('Salle de prière');
  p = await marche(page, [110.6, 45, 1.7], 0, 9); expect(p.z).toBeGreaterThan(65.5);
  p = await marche(page, [116.28, 62.5, 1.7], 0, 3); expect(p.z).toBeLessThan(65);
  p = await marche(page, [121.6, 57, 1.7], Math.PI, 5); expect(p.z).toBeLessThan(46);
  await expect.poll(() => page.evaluate(() => [__dz.enSalle, __dz.town.group.visible])).toEqual([false, true]);
  // Le quartier : la ruelle descend au carrefour, la montée longe les maisons, la porte verte et le passage mènent à la cour.
  p = await marche(page, [87.1, 4.5, 0.3], 0.476, 4); expect(p.z).toBeGreaterThan(17); expect(p.x).toBeGreaterThan(92.5);
  p = await marche(page, [93.8, 19, 0.3], -0.15, 6); expect(p.z).toBeGreaterThan(29); expect(p.z).toBeLessThan(34);
  p = await marche(page, [92, 31, 0.3], Math.PI / 2, 12); expect(p.x).toBeGreaterThan(126); expect(p.x).toBeLessThan(132);
  await poser(page, 'lalla-setti');
  // La balustrade de Lalla Setti protège du vide.
  p = await marche(page, [8, 256, 0.3], Math.PI, 5);
  expect(p.z).toBeGreaterThan(244);
  expect(errors).toEqual([]);
});

test('la borne de chaque lieu se lit en arrivant', async ({ page }) => {
  const errors = await start(page);
  const lieux = await page.evaluate(() => __dz.city.lieux.map((l: any) => ({ id: l.id, nom: l.nom, x: l.borne.position[0], z: l.borne.position[1], cap: l.borne.cap })));
  expect(lieux).toHaveLength(7);
  for (const l of lieux) {
    await poser(page, l.id);
    // On marche vers l'affiche depuis 6 m : elle arrête le visiteur, à portée de lecture et bien dégagée.
    const p = await marche(page, [l.x + Math.sin(l.cap) * 6, l.z + Math.cos(l.cap) * 6, 0.3], l.cap + Math.PI, 4), d = Math.hypot(p.x - l.x, p.z - l.z);
    expect(d, l.id).toBeGreaterThan(0.4); expect(d, l.id).toBeLessThan(1.6);
    await page.evaluate(() => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))); // l'invite du lieu précédent s'efface à l'image suivante
    await page.getByRole('button', { name: 'Lire l’affiche' }).waitFor();
    await page.keyboard.press('e');
    await expect(page.getByRole('dialog', { name: l.nom })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#fiche')).toBeHidden();
    expect(await page.evaluate(() => __dz.save.visites)).toContain(l.id);
  }
  expect(errors).toEqual([]);
});

test('on se promène dans chaque lieu sans pouvoir en sortir', async ({ page }) => {
  await start(page);
  const bilan = await page.evaluate(() => {
    const g = __dz, out: any[] = [];
    for (const l of g.city.lieux) {
      g.poser(l);
      const a = { ...g.character.position }, [x0, z0, x1, z1] = l.zone, s = Math.sin(l.cap), c = Math.cos(l.cap);
      let loin = 0, dehors = 0, butee = false;
      for (const cap of [0, 1, 2, 3].map((k) => g.character.yaw + (k * Math.PI) / 2)) {
        g.poser(l);
        for (let i = 0; i < 60 * 11; i++) {
          g.follow.yaw = cap; g.input.moveX = 0; g.input.moveY = 1; g.input.run = true; g.tick();
          const p = g.character.position, dx = p.x - l.position[0], dz = p.z - l.position[1], u = dx * c - dz * s, v = dx * s + dz * c;
          loin = Math.max(loin, Math.hypot(p.x - a.x, p.z - a.z)); dehors = Math.max(dehors, x0 - u, u - x1, z0 - v, v - z1); butee ||= g.character.butee < 0.1;
        }
      }
      out.push({ id: l.id, loin, dehors, butee });
    }
    return out;
  });
  expect(bilan).toHaveLength(7);
  for (const b of bilan) { expect(b.loin, b.id).toBeGreaterThan(15); expect(b.dehors, b.id).toBeLessThan(0.01); expect(b.butee, b.id).toBe(true); }
  await expect(page.getByRole('button', { name: 'Aller dans un autre lieu' })).toBeVisible();
});

test('à El Ourit, les cascades se regardent de loin', async ({ page }) => {
  await start(page, 'el-ourit');
  // De la terrasse puis de la berge, on marche droit vers les chutes : la première est à z = 118.
  for (const depart of [[197, 62, 0.8], [222, 40, 0.3]] as [number, number, number][]) expect((await marche(page, depart, 0, 15)).z).toBeLessThan(73.1);
  // Le belvédère face au bassin se rejoint par ses marches depuis la pelouse.
  const haut = await marche(page, [220, 53, 0], 0, 6);
  expect(haut.z).toBeGreaterThan(70);
  expect(haut.y).toBeGreaterThan(46);
});

test('on entre dans les trois scènes intérieures et on en ressort', async ({ page }) => {
  const errors = await start(page);
  for (const [id, entrer, longueur, rang] of [['grande-mosquee', 'Entrer dans la salle de prière', 20, 0], ['grande-mosquee', 'Entrer dans la salle de prière', 20, 1], ['grande-mosquee', 'Entrer dans la salle de prière', 20, 3], ['mechouar', 'Entrer dans la salle d’apparat', 15, 0], ['beni-add', 'Entrer dans la grotte', 52, 0]] as const) {
    await poser(page, id);
    await page.evaluate(([k, i]) => { const g = __dz, o = [...g.landmarks].find(([l]: any) => l.id === k)[1].portes[i]; g.character.teleport(o.position.x + Math.sin(o.cap), o.position.y + 0.3, o.position.z + Math.cos(o.cap)); }, [id, rang] as const);
    await page.getByRole('button', { name: entrer }).waitFor();
    await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => __dz.dedans?.lieu.id), { timeout: 20_000 }).toBe(id); // la scène se construit à la première entrée
    await expect.poll(() => page.evaluate(() => __dz.passage), { timeout: 20_000 }).toBe(false);
    expect(await page.evaluate(() => { const { salle, porte } = __dz.dedans, p = __dz.character.position, a = salle.seuils[porte].arrivee; return Math.hypot(p.x - a.x, p.z - a.z); })).toBeLessThan(0.5);
    if (id === 'grande-mosquee') { const p = await marche(page, [0, 3, 0.2], 0, 8); expect(p.z).toBeGreaterThan(longueur); expect(p.y).toBeGreaterThan(-600.5); }
    else if (id === 'mechouar') { // l'alcôve par un petit arc, puis la vasque et les murs
      expect((await marche(page, [4.05, 8, 0.2], 0, 5)).z).toBeGreaterThan(longueur); expect((await marche(page, [4.05, 8, 0.2], 0, 12)).z).toBeLessThan(16.2);
      const p = await marche(page, [-6, 6.2, 0.2], Math.PI / 2, 2); expect(p.x).toBeLessThan(-0.6); expect((await marche(page, [2.5, 3, 0.2], 0, 8)).z).toBeLessThan(12.5);
    } else { // on suit les courbes du parcours
      const z = await page.evaluate(() => { const g = __dz, pas = (a: number) => Math.sin(a / 13) * 5 * Math.min(1, Math.max(0, (a - 4) / 16)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (a - 4) / 16)));
        for (let i = 0; i < 60 * 24; i++) { const p = g.character.position, t = p.z + 2; g.follow.yaw = Math.atan2(pas(t) - p.x, 2); g.input.moveX = 0; g.input.moveY = 1; g.input.run = false; g.tick(); } return g.character.position.z; });
      expect(z).toBeGreaterThan(longueur);
    }
    await page.evaluate(() => { const s = __dz.dedans.salle.seuils[__dz.dedans.porte]; __dz.character.teleport(s.sortie.x, s.arrivee.y + 0.1, s.sortie.z + 1.2 * Math.cos(s.cap)); });
    await page.getByRole('button', { name: /Sortir|Aller dans la cour/ }).waitFor();
    await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => !__dz.dedans)).toBe(true);
    await expect.poll(() => page.evaluate(() => { const p = __dz.character.position; return Math.abs(p.y - __dz.hm.height(p.x, p.z)); })).toBeLessThan(1.5);
    // On ressort par la porte empruntée.
    expect(await page.evaluate(([k, i]) => { const g = __dz, o = [...g.landmarks].find(([l]: any) => l.id === k)[1].portes[i], p = g.character.position; return Math.hypot(p.x - o.position.x, p.z - o.position.z); }, [id, rang] as const)).toBeLessThan(3);
    await expect.poll(() => page.evaluate(() => __dz.passage)).toBe(false);
  }
  expect(errors).toEqual([]);
});

test('on traverse la Grande Mosquée, de la façade à la cour', async ({ page }) => {
  const errors = await start(page, 'grande-mosquee');
  // Porte du mur d'enceinte, puis porche.
  const [bx, bz] = await page.evaluate(() => __dz.lieu.position);
  expect((await marche(page, [bx - 7, bz + 37, 0.5], Math.PI, 2.5)).z).toBeLessThan(bz + 33);
  expect((await marche(page, [bx + 12, bz + 37, 0.5], Math.PI, 3)).z).toBeGreaterThan(bz + 33.5);
  await marche(page, [bx - 4, bz + 32, 0.5], Math.PI, 3);
  await page.getByRole('button', { name: 'Entrer dans la salle de prière' }).waitFor();
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => !!__dz.dedans && !__dz.passage), { timeout: 20_000 }).toBe(true);
  // Toute la nef, de la façade jusqu'à la cour.
  await marche(page, [-4, 23, 0.2], Math.PI, 14);
  await page.getByRole('button', { name: 'Aller dans la cour' }).waitFor();
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => !__dz.dedans && !__dz.passage), { timeout: 20_000 }).toBe(true);
  const p = await page.evaluate(() => ({ ...__dz.character.position }));
  expect(Math.abs(p.x - bx)).toBeLessThan(10); expect(p.z - bz).toBeLessThan(0); expect(p.z - bz).toBeGreaterThan(-20);
  expect(errors).toEqual([]);
});

test('la carte sert à passer d’un lieu à l’autre', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.locator('#accueil [data-ville=tlemcen]').click();
  await expect(page.locator('#carte')).toBeVisible({ timeout: 60_000 });
  // Premier choix obligatoire : la carte ne se ferme pas sans lieu.
  // La caméra met un moment à s'élever, davantage sur une machine chargée.
  await expect.poll(() => page.evaluate(() => (__dz as any).aerien?.vol), { timeout: 60_000 }).toBe(1);
  await page.waitForTimeout(300);
  await expect(page.locator('#carte .fermer')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#carte')).toBeVisible();
  await expect(page.locator('#lieux button')).toHaveCount(7);
  await expect(page.locator('#etiquettes [data-id]')).toHaveCount(7);
  const zone = (await page.locator('.carte-panneau').boundingBox())!;
  for (const m of await page.locator('#etiquettes .losange').all()) {
    const b = (await m.boundingBox())!;
    expect(b.x).toBeGreaterThan(zone.x + zone.width); expect(b.x + b.width).toBeLessThan(1280); expect(b.y).toBeGreaterThan(0); expect(b.y + b.height).toBeLessThan(720);
  }
  // Glisser, même depuis un repère, déplace la vue sans voyager.
  const repere = page.locator('#etiquettes [data-id=lalla-setti] .losange'), avant = (await repere.boundingBox())!;
  await page.mouse.move(avant.x + 14, avant.y + 14); await page.mouse.down(); await page.mouse.move(avant.x + 114, avant.y - 46, { steps: 4 }); await page.mouse.up();
  await expect.poll(async () => (await repere.boundingBox())!.x - avant.x).toBeGreaterThan(60);
  await expect(page.locator('#carte')).toBeVisible();
  // Un clic sur un repère, puis un choix dans la liste.
  await page.locator('#etiquettes [data-id=mechouar] .losange').click();
  await expect(page.locator('#carte')).toBeHidden();
  await expect(page.locator('#banniere')).toContainText('El Mechouar');
  await expect.poll(() => page.evaluate(() => __dz.passage)).toBe(false);
  await page.locator('#mini').click();
  await expect(page.locator('#lieux [data-id=mechouar]')).toContainText('Vous êtes ici');
  await page.locator('#lieux button', { hasText: 'El Ourit' }).click();
  await expect(page.locator('#banniere')).toContainText('El Ourit');
  expect(await page.evaluate(() => [__dz.lieu.id, __dz.save.visites])).toEqual(['el-ourit', ['mechouar', 'el-ourit']]);
  expect(errors).toEqual([]);
});

test('on peut changer de lieu depuis l’intérieur d’une grotte', async ({ page }) => {
  await start(page, 'beni-add');
  await page.evaluate(() => __dz.entrer(__dz.lieu));
  await page.keyboard.press('m');
  await page.locator('#lieux button', { hasText: 'Lalla Setti' }).click();
  await expect.poll(() => page.evaluate(() => !__dz.passage && __dz.lieu.id)).toBe('lalla-setti');
  const etat = await page.evaluate(() => { const g = __dz, p = g.character.position; return { dedans: g.dedans, salles: [...g.salles.values()].some((s: any) => s.group.visible), dehors: g.dehors.visible, y: Math.abs(p.y - g.hm.height(p.x, p.z)) }; });
  expect(etat).toMatchObject({ dedans: null, salles: false, dehors: true }); expect(etat.y).toBeLessThan(0.6);
});
