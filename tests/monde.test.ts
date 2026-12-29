import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, describe, expect, it } from 'vitest';
import { addTerrain } from '../src/core/physics';
import { parseSave } from '../src/core/save';
import { tlemcen } from '../src/data/cities/tlemcen';
import { Heightmap } from '../src/world/heightmap';

let hm: Heightmap;
beforeAll(async () => { await RAPIER.init(); hm = new Heightmap(tlemcen); });

describe('terrain', () => {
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
    expect(tlemcen.lieux).toHaveLength(7);
    for (const l of tlemcen.lieux) expect(hm.distToRoad(...l.position), l.id).toBeGreaterThan(4);
  });
  it('place chaque borne dans la zone de promenade', () => {
    for (const l of tlemcen.lieux) {
      const dx = l.borne.position[0] - l.position[0], dz = l.borne.position[1] - l.position[1], s = Math.sin(l.cap), c = Math.cos(l.cap), u = dx * c - dz * s, v = dx * s + dz * c, [x0, z0, x1, z1] = l.zone;
      expect(Math.min(u - x0, x1 - u, v - z0, z1 - v), l.id).toBeGreaterThan(3);
    }
  });
  it('laisse El Ourit et les grottes hors de la ville', () => {
    for (const id of ['el-ourit', 'beni-add']) { const [x, z] = tlemcen.lieux.find((l) => l.id === id)!.position; for (const dz of [0, -60, -90]) expect(hm.urban(x, z + dz), id).toBe(0); }
  });
  it('garde des routes praticables', () => {
    for (const r of hm.roads) for (let i = 4; i < r.pts.length - 4; i++) {
      const a = r.pts[i - 4], b = r.pts[i + 4];
      const pente = Math.abs(hm.height(...b) - hm.height(...a)) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      expect(pente, `${r.road.id} point ${i}`).toBeLessThan(0.5);
    }
  });
});

describe('contenu', () => {
  it('chaque lieu est dans le monde et cite ses sources', () => {
    for (const l of tlemcen.lieux) {
      expect(Math.abs(l.position[0])).toBeLessThan(tlemcen.taille[0] / 2 - 60);
      expect(Math.abs(l.position[1])).toBeLessThan(tlemcen.taille[1] / 2 - 60);
      expect(l.sources.length).toBeGreaterThan(0);
      for (const s of l.sources) expect(s.url).toMatch(/^https:\/\//);
    }
  });
});

describe('sauvegarde', () => {
  it('résiste aux données invalides', () => {
    expect(parseSave('{oups').look).toBe('femme');
    expect(parseSave('{"version":1}').son).toBe(false);
    expect(parseSave('{"version":1,"son":true}').son).toBe(true);
    expect(parseSave('null').visites).toEqual([]);
    expect(parseSave('{"version":1,"visites":["mansourah","mansourah",3],"sensibilite":99}')).toMatchObject({ visites: ['mansourah'], sensibilite: 1 });
  });
});
