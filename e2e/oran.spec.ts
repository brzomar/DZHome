import { expect, test, type Page } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __dz: any;

const start = async (page: Page, lieu: string, classique = false) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((c) => { localStorage.dzhome ??= JSON.stringify({ version: 1, ville: 'oran', classique: c }); }, classique);
  await page.goto('/');
  await page.locator('#accueil [data-ville=oran]').click();
  await page.locator(`#lieux [data-id=${lieu}]`).click();
  await expect.poll(() => page.evaluate(() => !__dz.passage && __dz.lieu?.id), { timeout: 20_000 }).toBe(lieu);
  return errors;
};
const poser = (page: Page, id: string) => page.evaluate((k) => { __dz.poser(__dz.city.lieux.find((l: any) => l.id === k)); return __dz.pret; }, id);
/** Suit une suite de points (x, z) en simulant la physique ; rend la position finale. */
const suivre = (page: Page, depart: [number, number], points: [number, number][], secondes = 30) => page.evaluate(([[x, z], pts, s]) => {
  const g = __dz; g.character.teleport(x, g.hm.height(x, z) + 0.5, z, 0);
  for (const [bx, bz] of pts) for (let i = 0; i < s * 60; i++) {
    const p = g.character.position, dx = bx - p.x, dz = bz - p.z; if (Math.hypot(dx, dz) < 0.5) break;
    g.follow.yaw = Math.atan2(dx, dz); g.input.moveX = 0; g.input.moveY = 1; g.input.run = true; g.tick();
  }
  const p = g.character.position; return { x: p.x, y: p.y - g.hm.height(p.x, p.z), z: p.z };
}, [depart, points, secondes] as [[number, number], [number, number][], number]);

test('la borne de chaque lieu d’Oran se lit en arrivant', async ({ page }) => {
  const errors = await start(page, 'santa-cruz');
  const lieux = await page.evaluate(() => __dz.city.lieux.map((l: any) => ({ id: l.id, nom: l.nom, x: l.borne.position[0], z: l.borne.position[1], cap: l.borne.cap })));
  expect(lieux).toHaveLength(7);
  for (const l of lieux) {
    await poser(page, l.id);
    // L'invite affichée est encore celle du lieu précédent : on attend l'image suivante.
    const p = await suivre(page, [l.x + Math.sin(l.cap) * 6, l.z + Math.cos(l.cap) * 6], [[l.x, l.z]], 4), d = Math.hypot(p.x - l.x, p.z - l.z);
    expect(d, l.id).toBeGreaterThan(0.4); expect(d, l.id).toBeLessThan(1.6);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.evaluate(() => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))); // l'invite du lieu précédent s'efface à l'image suivante
    await page.getByRole('button', { name: 'Lire l’affiche' }).waitFor();
    await page.keyboard.press('e');
    await expect(page.getByRole('dialog', { name: l.nom })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#fiche')).toBeHidden();
  }
  expect(errors).toEqual([]);
});

test('on se promène dans chaque lieu d’Oran sans pouvoir en sortir', async ({ page }) => {
  await start(page, 'santa-cruz');
  const bilan = await page.evaluate(() => {
    const g = __dz, out: any[] = [];
    for (const l of g.city.lieux) {
      g.poser(l);
      const a = { ...g.character.position }, [x0, z0, x1, z1] = l.zone, s = Math.sin(l.cap), c = Math.cos(l.cap);
      let loin = 0, dehors = 0, chute = 0;
      for (const cap of [0, 1, 2, 3].map((k) => g.character.yaw + (k * Math.PI) / 2)) {
        g.poser(l);
        for (let i = 0; i < 60 * 11; i++) {
          g.follow.yaw = cap; g.input.moveX = 0; g.input.moveY = 1; g.input.run = true; g.tick();
          const p = g.character.position, dx = p.x - l.position[0], dz = p.z - l.position[1], u = dx * c - dz * s, v = dx * s + dz * c;
          loin = Math.max(loin, Math.hypot(p.x - a.x, p.z - a.z)); dehors = Math.max(dehors, x0 - u, u - x1, z0 - v, v - z1); chute = Math.max(chute, g.hm.height(p.x, p.z) - p.y);
        }
      }
      out.push({ id: l.id, loin, dehors, chute });
    }
    return out;
  });
  for (const b of bilan) { expect(b.loin, b.id).toBeGreaterThan(15); expect(b.dehors, b.id).toBeLessThan(0.01); expect(b.chute, b.id).toBeLessThan(0.5); }
});

test('à Santa Cruz, on ressort de chaque coin du sanctuaire', async ({ page }) => {
  const errors = await start(page, 'santa-cruz');
  const l = (pts: [number, number][]) => pts.map(([x, z]): [number, number] => [x - 215, z - 20]);
  /** Pousse le visiteur dans un coin quelques secondes, puis le fait revenir au milieu de la cour. */
  const coin = async (depart: [number, number], vers: [number, number][], retour: [number, number][]) => {
    const fond = await suivre(page, l([depart])[0], l(vers), 4), p = await page.evaluate(([pts]) => {
      const g = __dz; for (const [bx, bz] of pts) for (let i = 0; i < 900; i++) { const c = g.character.position, dx = bx - c.x, dz = bz - c.z; if (Math.hypot(dx, dz) < 0.5) break; g.follow.yaw = Math.atan2(dx, dz); g.input.moveX = 0; g.input.moveY = 1; g.input.run = true; g.tick(); }
      return { x: g.character.position.x, z: g.character.position.z };
    }, [l([...retour, [0, -8]])] as [[number, number][]]);
    expect(Math.hypot(p.x + 215, p.z + 28), `retour depuis ${vers.at(-1)}`).toBeLessThan(1);
    return { x: fond.x + 215, z: fond.z + 20 };
  };
  // De la terrasse ronde, deux perrons remontent vers le cloître.
  const perron = (k: number): [number, number][] => [[k * 10.5, -25], [k * 13.3, -23.1], [k * 14, -21.1], [k * 7.3, -21.1], [k * 7.3, -14]];
  expect((await coin([34, -23], [[43, -37]], [[30, -25.5], [16, -25], [14, -21.1], [7.3, -21.1], [7.3, -14]])).z).toBeGreaterThan(-29); // le parapet tient la pente
  for (const k of [-1, 1]) await coin([0, -32], [[k * 9, -40]], [[0, -32], ...perron(k)]);
  await coin([-13.6, -21.4], [[-20, -22]], perron(-1).slice(2));
  // Le chemin entre la basilique et le grand mur ramène par la porte est.
  expect((await coin([34, 8], [[44, -5]], [[34, 9], [19, 10], [11.15, 10], [11.15, 2]])).x).toBeLessThan(37.7);
  expect(errors).toEqual([]);
});

test('on ne peut pas tomber de Santa Cruz, et une chute ramène à l’arrivée', async ({ page }) => {
  await start(page, 'santa-cruz');
  const r = await page.evaluate(() => {
    const g = __dz, H = g.hm.height(-215, -20); let bas = 99, ou = '';
    // Du parking, de la terrasse ronde, du sentier et de l'esplanade du fort, on court dans toutes les directions.
    for (const [x, z, n] of [[-32, 31, 8], [36, 31, 8], [20, 42, 8], [-10, 62, 8], [-32, 78, 8], [-20, 87, 8], [8, 90, 12], [34, -24, 8], [0, -33, 8]]) for (let d = 0; d < n; d++) {
      const cap = (d / n) * Math.PI * 2; g.character.teleport(x - 215, g.hm.height(x - 215, z - 20) + 0.3, z - 20, cap);
      for (let i = 0; i < 150; i++) { g.follow.yaw = cap; g.input.moveX = 0; g.input.moveY = 1; g.input.run = true; g.tick(); const p = g.character.position; if (p.y - H < bas) { bas = p.y - H; ou = `${(p.x + 215).toFixed(1)}, ${(p.z + 20).toFixed(1)}`; } }
    }
    g.input.moveY = 0; g.character.teleport(-165, g.hm.height(-165, 20) + 0.5, 20, 0); for (let i = 0; i < 30; i++) g.tick();
    return { bas, ou, retour: g.character.position.y - H };
  });
  expect(r.bas, r.ou).toBeGreaterThan(-2.6);
  expect(r.retour).toBeGreaterThan(-1);
});

test('les lieux d’Oran s’explorent à pied', async ({ page }) => {
  const errors = await start(page, 'santa-cruz');
  // Du parking à la porte du fort, par le sentier en lacets.
  const lacets = await page.evaluate(() => __dz.hm.roads.find((r: any) => r.road.id === 'sentier-du-fort').pts.map((q: number[]) => [q[0], q[1]]));
  let p = await suivre(page, [-205, 11], [...lacets, [-225, 70]]);
  expect(Math.hypot(p.x + 225, p.z - 70)).toBeLessThan(1);
  // L'arrivée domine la cour ; l'escalier de brique descend aux toits, puis un autre à la cour et au pied de la tour.
  const sanctuaire = await page.evaluate(() => {
    const g = __dz, H = g.hm.height(-215, -20), hauts: number[] = []; g.poser(g.lieu); for (let i = 0; i < 20; i++) g.tick(); hauts.push(g.character.position.y - H);
    for (const [x, z] of [[-18.7, 14], [-18.7, 1.5], [-15, 1.5], [-15, 9], [-11, 11.1], [-1.2, 11.1], [-2.25, 9.3], [-2.25, 4], [0, -14], [0, -23.5]]) {
      for (let i = 0; i < 1100; i++) { const c = g.character.position, dx = x - 215 - c.x, dz = z - 20 - c.z; if (Math.hypot(dx, dz) < 0.5) break; g.follow.yaw = Math.atan2(dx, dz); g.input.moveX = 0; g.input.moveY = 1; g.input.run = true; g.tick(); }
      hauts.push(g.character.position.y - H);
    }
    const c = g.character.position; return { hauts, x: c.x + 215, z: c.z + 20 };
  });
  expect(sanctuaire.hauts[0]).toBeCloseTo(10.05, 1); expect(sanctuaire.hauts[3]).toBeCloseTo(4.8, 1); expect(sanctuaire.hauts.at(-1)).toBeCloseTo(0.12, 1);
  expect(Math.hypot(sanctuaire.x, sanctuaire.z + 23.5)).toBeLessThan(1);
  await poser(page, 'front-de-mer');
  p = await suivre(page, [200, -88], [[200, -120]], 6);
  expect(p.z).toBeGreaterThan(-97); // la balustrade protège du vide
  // Du passage piéton au square : on monte sur le socle de la stèle, qui arrête le visiteur.
  p = await suivre(page, [183, -84], [[183, -64], [173.5, -58], [173.5, -53.8]], 8);
  expect(Math.hypot(p.x - 173.5, p.z + 53.8)).toBeLessThan(0.8); expect(p.y).toBeGreaterThan(0.4);
  p = await suivre(page, [173.5, -53.8], [[173.5, -47]], 4);
  expect(p.z).toBeLessThan(-52);
  await poser(page, 'arenes');
  // Porche, passage, piste, couloir, puis dernier rang des gradins.
  p = await suivre(page, [-185, 348], [[-185, 300]]);
  expect(Math.hypot(p.x + 185, p.z - 300)).toBeLessThan(1);
  const a = Math.PI / 8, s = Math.sin(a), c = Math.cos(a);
  p = await suivre(page, [-185, 316.6], [[-185 + s * 16.5, 300 + c * 16.5], [-185 + s * 35.7, 300 + c * 35.7]]);
  expect(p.y).toBeGreaterThan(11.5); // jusqu'en haut des gradins de béton
  await poser(page, 'place-1er-novembre');
  p = await suivre(page, [-77, 3], [[-77, 33]], 10);
  expect(p.y).toBeGreaterThan(3.8); // marches de la place, rue haute, puis perron de l'hôtel de ville
  // Le marché se traverse d'un bout à l'autre, entre les étals et les boutiques.
  await poser(page, 'la-bastille');
  p = await suivre(page, [113.1, 97], [[113.1, 20]]);
  expect(Math.hypot(p.x - 113.1, p.z - 20)).toBeLessThan(1);
  await poser(page, 'sacre-coeur');
  p = await suivre(page, [33, 188], [[33, 171]]);
  expect(p.y).toBeGreaterThan(2.4);
  expect(errors).toEqual([]);
});

test('la cathédrale s’ouvre sur la bibliothèque', async ({ page }) => {
  const errors = await start(page, 'sacre-coeur');
  await suivre(page, [33, 188], [[33, 166]]);
  await page.getByRole('button', { name: 'Entrer dans la bibliothèque' }).waitFor();
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => !!__dz.dedans && !__dz.passage), { timeout: 20_000 }).toBe(true);
  const p = await page.evaluate(() => { const g = __dz; for (let i = 0; i < 60 * 25; i++) { g.follow.yaw = 0; g.input.moveX = 0; g.input.moveY = 1; g.tick(); } return { ...g.character.position }; });
  expect(p.z).toBeGreaterThan(30); expect(p.y).toBeGreaterThan(-600.5);
  await page.evaluate(() => { const s = __dz.dedans.salle.seuils[0]; __dz.character.teleport(s.sortie.x, s.arrivee.y + 0.1, s.sortie.z + 1.2); });
  await page.getByRole('button', { name: 'Sortir sur le parvis' }).waitFor();
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => !__dz.dedans && !__dz.passage), { timeout: 20_000 }).toBe(true);
  expect(await page.evaluate(() => __dz.character.position.y - __dz.hm.height(33, 170))).toBeGreaterThan(2);
  expect(errors).toEqual([]);
});

test('on choisit sa ville sur la carte du pays, puis on en change', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.locator('#accueil label', { hasText: 'Homme' }).click();
  await page.getByRole('button', { name: /^Oran/ }).click();
  await expect(page.locator('#chargement')).toContainText('En route vers Oran');
  // La carte du pays se dessine et sa lumière court le long des frontières.
  await expect(page.locator('#chargement .trace canvas')).toBeVisible();
  const dessin = await page.screenshot(); await page.waitForTimeout(250); expect(page.workers()).toHaveLength(1); expect((await page.screenshot()).equals(dessin)).toBe(false);
  await expect(page.locator('#carte')).toBeVisible({ timeout: 60_000 });
  await expect(page).toHaveTitle(/Oran/);
  expect(await page.evaluate(() => __dz.save.look)).toBe('homme');
  // Le garçon est plus petit : la caméra vise plus bas, puis revient à hauteur d'adulte.
  expect(await page.evaluate(() => { const g = __dz, h = [g.follow.regard]; for (const l of ['garcon', 'homme']) { g.changerLook(l); h.push(g.follow.regard); } return h; })).toEqual([1.52, 1.04, 1.52]);
  await page.locator('#lieux [data-id=disco-maghreb]').click();
  await expect.poll(() => page.evaluate(() => !__dz.passage && __dz.lieu?.id), { timeout: 20_000 }).toBe('disco-maghreb');
  // Retour à la carte du pays : la même ville reprend là où on l'a laissée.
  await page.locator('#mini').click();
  await page.getByRole('button', { name: 'Changer de ville' }).click();
  await expect(page.locator('[data-ville=oran]')).toContainText('1 sur 7 visités');
  await page.getByRole('button', { name: /^Oran/ }).click();
  await expect.poll(() => page.evaluate(() => [__dz.ui.screen, __dz.lieu?.id])).toEqual(['jeu', 'disco-maghreb']);
  // Une autre ville ouvre directement sa propre carte ; les visites sont gardées.
  await page.locator('#mini').click();
  await page.getByRole('button', { name: 'Changer de ville' }).click();
  await page.getByRole('button', { name: /^Tlemcen/ }).click();
  await expect(page.locator('#lieux [data-id=mansourah]')).toBeVisible({ timeout: 60_000 });
  expect(await page.evaluate(() => { const s = JSON.parse(localStorage.dzhome); return [s.ville, s.look, s.visites]; })).toEqual(['tlemcen', 'homme', ['disco-maghreb']]);
  expect(errors).toEqual([]);
});

test('on partage l’application depuis l’accueil', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const boite = page.locator('#partage');
  await page.getByRole('button', { name: 'Partager l’application' }).click();
  await expect(boite).toBeVisible();
  expect(await boite.locator('img').evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
  await boite.getByRole('button', { name: 'Copier le lien' }).click();
  await expect(boite.locator('.copier')).toHaveText('Lien copié');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://brzomar.github.io/DZHome/');
  // Le navigateur propose l'installation : le bouton apparaît et la déclenche.
  const installer = boite.getByRole('button', { name: 'Installer l’appli' });
  await page.evaluate(() => { dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt: async () => { (window as any).__installe = true; }, userChoice: new Promise(() => {}) })); document.querySelector<HTMLElement>('#partage .envoyer')!.hidden = false; });
  await expect(installer).toBeVisible();
  // Téléphone couché : tout tient sans défiler.
  await page.setViewportSize({ width: 740, height: 340 });
  expect(await boite.evaluate((d) => d.scrollHeight - d.clientHeight)).toBeLessThanOrEqual(0);
  await installer.click();
  expect(await page.evaluate(() => (window as any).__installe)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(boite).toBeHidden();
});

for (const [w, h] of [[360, 640], [390, 844], [740, 340], [1280, 720]]) test(`l’accueil tient dans ${w} × ${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto('/');
  const b = await page.evaluate(() => ['h1', '.accroche', '.choix', '.ville[data-ville=oran]', '.ville[data-ville=tlemcen]', '.partager', '.relief'].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { s, g: r.left, d: r.right, h: r.top, b: r.bottom }; }));
  for (const a of b) { expect(a.g, a.s).toBeGreaterThanOrEqual(0); expect(a.d, a.s).toBeLessThanOrEqual(w); expect(a.h, a.s).toBeGreaterThanOrEqual(0); expect(a.b, a.s).toBeLessThanOrEqual(h); }
  for (const i of b.slice(0, 6)) for (const j of b.slice(0, 6)) if (i.s < j.s) expect(i.d <= j.g || j.d <= i.g || i.b <= j.h || j.b <= i.h, `${i.s} / ${j.s}`).toBe(true);
});

test('le tramway s’arrête devant le visiteur, repart et ne le traverse jamais', async ({ page }) => {
  const errors = await start(page, 'place-1er-novembre');
  const r = await page.evaluate(() => {
    const g = __dz, m = g.landmarks.get(g.lieu), rame = m.rame, p = g.character.position; g.renderer.setAnimationLoop(null);
    let t = g.elapsed; const rouler = (s: number) => { for (let i = 0; i < s * 30; i++) { t += 1 / 30; m.anime(t, p); g.rames(); g.tick(); g.tick(); } };
    const pres = () => Math.min(...rame.caisses.map((c: any) => { const dx = p.x - c.x, dz = p.z - c.z, s = Math.sin(c.cap), k = Math.cos(c.cap); return Math.max(Math.abs(dx * k - dz * s) - c.l, Math.abs(dx * s + dz * k) - 1.32); }));
    const poser = (x: number, z: number) => g.character.teleport(x, g.hm.height(x, z) + 0.4, z, 0);
    // La rame arrive par l'est sur la voie nord : le visiteur l'attend au coin du théâtre.
    poser(-105.6 - 1.8, -8); rouler(40); const arret = { elan: rame.elan, pres: pres(), z: p.z, coups: rame.coups };
    poser(-90, -10); rouler(12); const suite = { elan: rame.elan, z: rame.caisses[0].z };
    const c = rame.caisses[3]; poser(c.x + 0.3, c.z); rouler(0.2); const dehors = pres(), hors = Math.hypot(p.x - c.x, p.z - c.z);
    poser(-90, -10); rouler(60); return { arret, suite, dehors, hors, retour: rame.caisses.some((k: any) => k.visible) || rame.elan === 0 };
  });
  expect(r.arret.elan).toBeLessThan(0.02); expect(r.arret.pres).toBeGreaterThan(1.5); expect(r.arret.pres).toBeLessThan(5); expect(Math.abs(r.arret.z + 8)).toBeLessThan(0.3); expect(r.arret.coups).toBeGreaterThan(1);
  expect(r.suite.elan).toBeGreaterThan(0.8); expect(r.suite.z).toBeGreaterThan(20);
  expect(r.dehors).toBeGreaterThan(0.2); expect(r.hors).toBeLessThan(6); expect(r.retour).toBe(true);
  expect(errors).toEqual([]);
});

test('les lieux où l’on peut entrer sont signalés', async ({ page }) => {
  const errors = await start(page, 'sacre-coeur');
  const r = await page.evaluate(async () => {
    const g = __dz, vus: Record<string, unknown> = {};
    for (const l of g.city.lieux) { g.poser(l); for (let i = 0; i < 2; i++) { const t = g.elapsed; while (g.elapsed === t) await new Promise((k) => setTimeout(k, 15)); } vus[l.id] = [!!l.interieur, l.id in g.interieurs, (g.entrees.get(l) ?? []).filter((e: any) => e.objet.visible).length]; }
    return vus;
  });
  for (const [id, v] of Object.entries(r)) expect(v, id).toEqual(id === 'sacre-coeur' ? [true, true, 1] : [false, false, 0]);
  await page.keyboard.press('m');
  await expect(page.locator('#lieux .entrer')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Cathédrale du Sacré-Cœur.*On peut entrer/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('le graphisme réaliste se choisit, se quitte et suit le visiteur dans Oran', async ({ page }) => {
  const photos: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/matieres/')) photos.push(r.url()); });
  // Le repère « Entrer » de la cathédrale naît à la première visite : on y passe avant de relever l'état de départ.
  const errors = await start(page, 'sacre-coeur', true);
  await expect.poll(() => page.evaluate(() => __dz.entrees.size)).toBeGreaterThan(0);
  await poser(page, 'place-1er-novembre');
  // Matières de toute la ville : monuments, immeubles, chaussées, terrain et arbres.
  const matieres = () => page.evaluate(() => { const m: string[] = [], ajout = (o: any): boolean => !!o && (['realiste', 'boutiques', 'etalage', 'falaises', 'jardins', 'garrigue'].includes(o.name) || ajout(o.parent)); __dz.dehors.traverse((o: any) => { if (o.isMesh && !ajout(o)) m.push(o.material.uuid); }); return m; });
  const lumiere = () => page.evaluate(() => [__dz.renderer.toneMappingExposure, __dz.scene.environmentIntensity, __dz.renderer.toneMapping, __dz.scene.environment === __dz.sky.ciel]);
  const actif = () => page.evaluate(() => !!__dz.vrai && __dz.vrai.lieu === __dz.lieu.id);
  const choisir = (v: string) => page.locator('#graphisme').evaluate((s: HTMLSelectElement, k) => { s.value = k; s.dispatchEvent(new Event('change')); }, v);
  // Relief des immeubles et plantes fines : présents dans ce mode seulement, à la place des plantes simples.
  const relief = () => page.evaluate(() => { const t = __dz.town.group.getObjectByName('moulures'); let agaves = 0; __dz.dehors.traverse((o: any) => { if (o.material === __dz.mats.agave && o.visible) agaves++; }); return [!!t?.visible, agaves > 0]; });
  expect(await relief()).toEqual([false, true]);
  const avant = await matieres(), clair = await lumiere();
  expect(await page.locator('#graphisme').inputValue()).toBe('classique');
  expect(photos).toEqual([]);
  await choisir('realiste');
  await expect.poll(actif, { timeout: 40_000 }).toBe(true);
  expect(photos.length).toBeGreaterThan(8);
  // Chaque lieu de la ville reçoit ses matières en arrivant.
  for (const id of await page.evaluate(() => __dz.city.lieux.map((l: any) => l.id))) {
    await poser(page, id);
    await expect.poll(actif, { message: id, timeout: 30_000 }).toBe(true);
  }
  expect((await matieres()).filter((m, k) => m === avant[k]).length).toBeLessThan(avant.length / 2);
  // La salle de la cathédrale aussi, puis elle est rendue intacte.
  await poser(page, 'santa-cruz');
  await expect.poll(actif).toBe(true);
  expect(await relief()).toEqual([true, false]);
  await poser(page, 'sacre-coeur');
  await page.evaluate(() => __dz.entrer(__dz.lieu, 0));
  const bois = () => page.evaluate(() => { let n = 0; __dz.salles.get('sacre-coeur').group.traverse((o: any) => { if (o.material === __dz.mats.bois) n++; }); return n; });
  expect(await bois()).toBe(0);
  expect((await lumiere())[0]).toBe(clair[0]);
  await page.evaluate(() => __dz.sortir());
  expect(await bois()).toBeGreaterThan(0);
  await choisir('classique');
  await expect.poll(() => page.evaluate(() => !!__dz.vrai)).toBe(false);
  expect(await matieres()).toEqual(avant);
  // Les boutiques, les étals et la ville au loin n'existent qu'en mode réaliste.
  expect(await page.evaluate(() => { let n = 0; const vu = (o: any): boolean => !o || (o.visible && vu(o.parent)); __dz.scene.traverse((o: any) => { if (['boutiques', 'etalage', 'horizon', 'falaises', 'jardins', 'garrigue'].includes(o.name) && vu(o)) n++; }); return n; })).toBe(0);
  await expect.poll(lumiere).toEqual(clair);
  expect(await page.evaluate(() => JSON.parse(localStorage.dzhome).classique)).toBe(true);
  expect(errors).toEqual([]);
});

test('tous les lieux d’Oran s’affichent le soir, et l’ambiance se quitte sans trace', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await start(page, 'place-1er-novembre');
  const choisir = (v: string) => page.locator('#soir').evaluate((s: HTMLSelectElement, k) => { s.value = k; s.dispatchEvent(new Event('change')); }, v);
  await choisir('normale');
  await expect.poll(() => page.evaluate(() => !!__dz.soir)).toBe(false);
  const heure = () => page.evaluate(() => __dz.hour), depart = await heure();
  const etat = () => page.evaluate(() => { const g = __dz; let mat = 0; g.dehors.traverse((o: any) => { if (o.isMesh && String(o.material.customProgramCacheKey?.()).startsWith('mat-')) mat++; }); return { soir: !!g.soir, mat: mat > 3, ciel: g.sky.soir > 0.5, couche: Math.abs(g.hour - 19.2) < 0.01 }; });
  const seche = { soir: false, mat: false, ciel: false };
  await expect.poll(etat).toMatchObject(seche);
  await poser(page, 'front-de-mer');
  await choisir('soir');
  // L'horloge reste arrêtée sur le couchant pendant la promenade.
  await expect.poll(etat).toEqual({ soir: true, mat: true, ciel: true, couche: true });
  await page.waitForTimeout(600);
  expect((await etat()).couche).toBe(true);
  await choisir('normale');
  await expect.poll(etat).toMatchObject(seche);
  expect(Math.abs((await heure()) - depart)).toBeLessThan(1);
  await choisir('soir');
  await expect.poll(etat).toMatchObject({ soir: true, mat: true });
  for (const id of await page.evaluate(() => __dz.city.lieux.map((l: any) => l.id))) {
    await poser(page, id);
    await expect.poll(etat, { message: id, timeout: 30_000 }).toMatchObject({ soir: true, ciel: true, couche: true });
  }
  await choisir('normale');
  await expect.poll(etat).toMatchObject(seche);
  expect(Math.abs((await heure()) - depart)).toBeLessThan(1);
  expect(errors).toEqual([]);
});

test('sans les photos de matières, la visite se fait en graphisme classique', async ({ page }) => {
  await page.route('**/matieres/**', (r) => r.abort());
  await page.goto('/');
  await page.locator('#accueil [data-ville=tlemcen]').click();
  await page.locator('#lieux [data-id=mansourah]').click();
  await expect.poll(() => page.evaluate(() => !__dz.passage && __dz.lieu?.id), { timeout: 20_000 }).toBe('mansourah');
  expect(await page.evaluate(() => [!!__dz.vrai, __dz.input.enabled])).toEqual([false, true]);
  await expect(page.locator('#graphisme-note')).toContainText('Chargement impossible');
});

test('le graphisme réaliste, affiché par défaut, habille aussi Tlemcen, jusque dans la mosquée et la grotte', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.dzhome ??= JSON.stringify({ version: 1, ville: 'tlemcen', realiste: false }); });
  await page.goto('/');
  await page.locator('#accueil [data-ville=tlemcen]').click();
  await page.locator('#lieux [data-id=mansourah]').click();
  const actif = () => page.evaluate(() => !!__dz.vrai && __dz.vrai.lieu === __dz.lieu.id);
  await expect.poll(actif, { timeout: 40_000 }).toBe(true);
  expect(await page.locator('#graphisme').inputValue()).toBe('realiste');
  // Matières dessinées encore présentes sur le lieu ou dans la salle : aucune des principales ne doit rester.
  const restes = (salle: boolean) => page.evaluate((s) => {
    const g = s ? __dz.salles.get(__dz.lieu.id).group : __dz.landmarks.get(__dz.lieu).group, n = new Map(Object.entries(__dz.mats).map(([k, m]) => [m, k])), r = new Set<string>();
    g.traverse((o: any) => { const k = n.get(o.material) as string; if (['pise', 'pierre', 'brique', 'chaux', 'creme', 'zellige', 'tapis', 'grotte', 'dalle', 'falaise'].includes(k)) r.add(k); }); return [...r];
  }, salle);
  for (const id of await page.evaluate(() => __dz.city.lieux.map((l: any) => l.id))) {
    await poser(page, id);
    await expect.poll(actif, { message: id, timeout: 30_000 }).toBe(true);
    expect(await restes(false), id).toEqual([]);
    // Même soir, même garrigue qu'à Oran ; la ville au loin ne se voit pas des lieux de pleine nature.
    expect(await page.evaluate(() => ({ soir: !!__dz.soir, garrigue: __dz.maquis.group.visible, ville: __dz.horizon.visible })), id).toEqual({ soir: true, garrigue: true, ville: id !== 'el-ourit' && id !== 'beni-add' });
    if (id !== 'grande-mosquee' && id !== 'beni-add') continue;
    await page.evaluate(() => __dz.entrer(__dz.lieu, 0));
    expect(await restes(true), id).toEqual([]);
    await page.evaluate(() => __dz.sortir());
  }
  await page.locator('#graphisme').evaluate((s: HTMLSelectElement) => { s.value = 'classique'; s.dispatchEvent(new Event('change')); });
  await expect.poll(() => page.evaluate(() => !!__dz.vrai)).toBe(false);
  expect(await restes(false)).toContain('dalle');
  expect(errors).toEqual([]);
});
