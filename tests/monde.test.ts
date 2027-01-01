import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, describe, expect, it } from 'vitest';
import { addTerrain } from '../src/core/physics';
import { parseSave } from '../src/core/save';
import { VILLES } from '../src/data/cities';
import { Heightmap } from '../src/world/heightmap';

beforeAll(async () => { await RAPIER.init(); });

describe.each(VILLES.map((v) => [v.nom, v] as const))('terrain de %s', (_nom, ville) => {
  const hm = new Heightmap(ville);
  it('a le même relief à l’écran et dans la physique', () => {
    const w = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    addTerrain(w, hm);
    w.step();
    let worst = 0;
    for (let i = 0; i < 400; i++) {
      const x = Math.sin(i * 12.9) * 557, z = Math.cos(i * 7.7) * 557;
      const hit = w.castRay(new RAPIER.Ray({ x, y: 900, z }, { x: 0, y: -1, z: 0 }), 2000, true);
      worst = Math.max(worst, Math.abs(900 - hit!.timeOfImpact - hm.height(x, z)));
    }
    expect(worst).toBeLessThan(0.02);
  });
  it('laisse les rues dégagées et la ville intacte', () => {
    expect(hm.height(0, 0)).toBeGreaterThan(35);
    expect(ville.lieux).toHaveLength(7);
    // Le marché de la Bastille est lui-même une rue.
    for (const l of ville.lieux) if (l.id !== 'la-bastille') expect(hm.distToRoad(...l.position), l.id).toBeGreaterThan(4);
  });
  it('place chaque borne dans la zone de promenade', () => {
    for (const l of ville.lieux) {
      const dx = l.borne.position[0] - l.position[0], dz = l.borne.position[1] - l.position[1], s = Math.sin(l.cap), c = Math.cos(l.cap), u = dx * c - dz * s, v = dx * s + dz * c, [x0, z0, x1, z1] = l.zone;
      expect(Math.min(u - x0, x1 - u, v - z0, z1 - v), l.id).toBeGreaterThan(3);
    }
  });
  it.runIf(ville.id === 'tlemcen')('laisse El Ourit et les grottes hors de la ville', () => {
    for (const id of ['el-ourit', 'beni-add']) { const [x, z] = ville.lieux.find((l) => l.id === id)!.position; for (const dz of [0, -60, -90]) expect(hm.urban(x, z + dz), id).toBe(0); }
  });
  it.runIf(ville.id === 'oran')('place les lieux dans leur direction réelle', () => {
    // Latitude et longitude relevées sur OpenStreetMap et Google Maps.
    const reel: Record<string, [number, number]> = { 'santa-cruz': [35.7098, -0.6634], 'front-de-mer': [35.7064, -0.6359], 'place-1er-novembre': [35.7033, -0.649], arenes: [35.6857, -0.6669], 'disco-maghreb': [35.7021, -0.6474], 'la-bastille': [35.7021, -0.6442], 'sacre-coeur': [35.6997, -0.6462] };
    const place = ville.lieux.find((l) => l.id === 'place-1er-novembre')!, [la, lo] = reel[place.id];
    for (const l of ville.lieux) if (l !== place) {
      const [a, o] = reel[l.id], vrai = Math.atan2(-(a - la), (o - lo) * Math.cos((la * Math.PI) / 180)), ici = Math.atan2(l.position[1] - place.position[1], l.position[0] - place.position[0]);
      expect(Math.abs(Math.atan2(Math.sin(vrai - ici), Math.cos(vrai - ici))) * 57.3, l.id).toBeLessThan(25);
    }
  });
  it.runIf(ville.id === 'oran')('met la mer au pied du Front de mer et les lieux au sec', () => {
    expect(hm.height(75, -190)).toBeLessThan(ville.relief.mer!);
    for (const l of ville.lieux) expect(hm.height(...l.position), l.id).toBeGreaterThan(ville.relief.mer! + 20);
  });
  it('garde des routes praticables', () => {
    for (const r of hm.roads) for (let i = 4; i < r.pts.length - 4; i++) {
      const a = r.pts[i - 4], b = r.pts[i + 4];
      // Longueur suivie, et non à vol d'oiseau : un sentier en lacets revient sur lui-même.
      let l = 0; for (let k = i - 4; k < i + 4; k++) l += Math.hypot(r.pts[k + 1][0] - r.pts[k][0], r.pts[k + 1][1] - r.pts[k][1]);
      const pente = Math.abs(hm.height(...b) - hm.height(...a)) / l;
      expect(pente, `${r.road.id} point ${i}`).toBeLessThan(0.5);
    }
  });
});

describe('contenu', () => {
  it('signale les lieux où l’on peut entrer', () => {
    expect(VILLES.flatMap((v) => v.lieux.filter((l) => l.interieur).map((l) => l.id)).sort()).toEqual(['beni-add', 'grande-mosquee', 'mechouar', 'sacre-coeur', 'sidi-boumediene']);
  });
  it('chaque lieu a son propre identifiant', () => {
    const ids = VILLES.flatMap((v) => v.lieux.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it.each(VILLES.map((v) => [v.nom, v] as const))('chaque lieu de %s est dans le monde et cite ses sources', (_nom, ville) => {
    for (const l of ville.lieux) {
      expect(Math.abs(l.position[0])).toBeLessThan(ville.taille[0] / 2 - 60);
      expect(Math.abs(l.position[1])).toBeLessThan(ville.taille[1] / 2 - 60);
      expect(l.sources.length).toBeGreaterThan(0);
      for (const s of l.sources) expect(s.url).toMatch(/^https:\/\//);
    }
  });
});

describe('sauvegarde', () => {
  it('résiste aux données invalides', () => {
    expect(parseSave('{oups').look).toBe('femme');
    expect(parseSave('{"version":1,"look":"garcon"}').look).toBe('garcon');
    expect(parseSave('{"version":1,"look":"robot"}').look).toBe('femme');
    expect(parseSave('{"version":1}').son).toBe(false);
    expect(parseSave('{"version":1}').ville).toBe('tlemcen');
    expect(parseSave('{"version":1,"ville":"oran"}').ville).toBe('oran');
    expect(parseSave('{"version":1,"son":true}').son).toBe(true);
    expect(parseSave('{"version":1,"realiste":false}').classique).toBe(false);
    expect(parseSave('{"version":1,"classique":true}').classique).toBe(true);
    expect(parseSave('null').visites).toEqual([]);
    expect(parseSave('{"version":1,"visites":["mansourah","mansourah",3],"look":"lion"}')).toMatchObject({ visites: ['mansourah'], look: 'femme' });
    // Les anciens réglages retirés du menu ne comptent plus.
    expect(parseSave('{"version":1,"qualite":"basse","sensibilite":2}')).toEqual(parseSave('{"version":1}'));
  });
});
