import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/game/levels';

describe('Level definitions schema & balance integrity', () => {
  it('ensures all 3 worlds have valid bounds, spawn, goal, checkpoint, and 3 unique diamonds each (9 total)', () => {
    expect(LEVELS.length).toBe(3);
    const allDiamonds = new Set<string>();

    for (const lvl of LEVELS) {
      expect(lvl.width).toBeGreaterThanOrEqual(1600);
      expect(lvl.spawn.x).toBeGreaterThan(0);
      expect(lvl.spawn.x).toBeLessThan(lvl.width);
      expect(lvl.goal.x).toBeGreaterThan(lvl.spawn.x);
      expect(lvl.goal.x).toBeLessThan(lvl.width);
      expect(lvl.checkpoints.length).toBeGreaterThanOrEqual(1);

      // Count direct diamonds + diamonds hidden in leaf piles or carried by crows
      const diamondIds = new Set<string>();
      for (const d of lvl.diamonds) diamondIds.add(d.id);
      for (const lp of lvl.leafPiles) {
        if (lp.reward === 'diamond' && lp.diamondId) diamondIds.add(lp.diamondId);
      }
      for (const e of lvl.enemies) {
        if (e.dropItem === 'diamond' && e.diamondId) diamondIds.add(e.diamondId);
      }
      expect(diamondIds.size, `${lvl.id} should have exactly 3 unique Blue Diamonds`).toBe(3);
      for (const id of diamondIds) allDiamonds.add(id);

      for (const enemy of lvl.enemies) {
        expect(enemy.patrolMinX).toBeLessThanOrEqual(enemy.patrolMaxX);
        expect(enemy.x).toBeGreaterThanOrEqual(0);
        expect(enemy.x).toBeLessThanOrEqual(lvl.width);
      }
    }
    expect(allDiamonds.size).toBe(9);
  });
});
