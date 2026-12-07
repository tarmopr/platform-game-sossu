import { describe, expect, it } from 'vitest';
import { PHYSICS_CONFIG, WORLD_SCALE } from '../src/game/config';
import { LEVELS } from '../src/game/levels';

describe('Level definitions schema, balance & jump reachability', () => {
  it('ensures all 20 levels across 5 chapters have valid bounds, spawn, goal, checkpoint, and 3 unique diamonds each (60 total)', () => {
    expect(LEVELS.length).toBe(20);
    const allDiamonds = new Set<string>();
    const allIds = new Set<string>();

    LEVELS.forEach((lvl, i) => {
      expect(lvl.index).toBe(i + 1);
      expect(lvl.chapter).toBe(Math.floor(i / 4) + 1);
      expect(lvl.stage).toBe((i % 4) + 1);
      allIds.add(lvl.id);
      expect(lvl.width).toBeGreaterThanOrEqual(1600);
      expect(lvl.spawn.x).toBeGreaterThan(0);
      expect(lvl.spawn.x).toBeLessThan(lvl.width);
      expect(lvl.goal.x).toBeGreaterThan(lvl.spawn.x);
      expect(lvl.goal.x).toBeLessThan(lvl.width);
      expect(lvl.checkpoints.length).toBeGreaterThanOrEqual(1);

      const diamondIds = new Set<string>();
      for (const d of lvl.diamonds) diamondIds.add(d.id);
      for (const lp of lvl.leafPiles) {
        if (lp.reward === 'diamond' && lp.diamondId) diamondIds.add(lp.diamondId);
      }
      for (const cr of lvl.crates ?? []) {
        if (cr.reward === 'diamond' && cr.diamondId) diamondIds.add(cr.diamondId);
      }
      for (const e of lvl.enemies) {
        if (e.dropItem === 'diamond' && e.diamondId) diamondIds.add(e.diamondId);
      }
      expect(diamondIds.size, `${lvl.id} should have exactly 3 unique Blue Diamonds`).toBe(3);
      for (const id of diamondIds) {
        expect(id.startsWith(`l${lvl.index}-`), `${id} in ${lvl.id} should start with l${lvl.index}-`).toBe(true);
        allDiamonds.add(id);
      }

      for (const enemy of lvl.enemies) {
        expect(enemy.patrolMinX).toBeLessThanOrEqual(enemy.patrolMaxX);
        expect(enemy.x).toBeGreaterThanOrEqual(0);
        expect(enemy.x).toBeLessThanOrEqual(lvl.width);
      }
    });
    expect(allIds.size).toBe(20);
    expect(allDiamonds.size).toBe(60);
  });

  it('verifies every elevated platform is comfortably reachable via Sõssu jump + double jump', () => {
    const singleJumpNativePx =
      (PHYSICS_CONFIG.jumpVelocity * PHYSICS_CONFIG.jumpVelocity) /
      (2 * PHYSICS_CONFIG.gravityY);
    const doubleJumpNativePx =
      (PHYSICS_CONFIG.doubleJumpVelocity * PHYSICS_CONFIG.doubleJumpVelocity) /
      (2 * PHYSICS_CONFIG.gravityY);
    const maxLogicalJumpReach = (singleJumpNativePx + doubleJumpNativePx) / WORLD_SCALE;

    // Every floating platform must be within double-jump reach of some lower platform or spring
    for (const lvl of LEVELS) {
      for (const plat of lvl.platforms) {
        if (plat.kind !== 'floating') continue;
        const hasReachableBase = lvl.platforms.some((other) => {
          if (other === plat) return false;
          const dy = other.y - plat.y;
          if (dy < 0 || dy > maxLogicalJumpReach) return false;
          const horizGap = Math.max(
            0,
            plat.x - (other.x + other.widthTiles * 32),
            other.x - (plat.x + plat.widthTiles * 32),
          );
          return horizGap <= 210;
        });
        expect(
          hasReachableBase,
          `Platform at (${plat.x}, ${plat.y}) in ${lvl.id} should be reachable`,
        ).toBe(true);
      }
    }
  });

  it('ensures no bottom solid/ice gap is narrower than 64 logical px (so Sõssu always falls cleanly into pits)', () => {
    for (const lvl of LEVELS) {
      const groundPlats = lvl.platforms
        .filter((p) => (p.kind ?? 'solid') === 'solid' || p.kind === 'ice')
        .sort((a, b) => a.x - b.x);
      for (let i = 0; i < groundPlats.length - 1; i++) {
        const cur = groundPlats[i];
        const next = groundPlats[i + 1];
        const gap = next.x - (cur.x + cur.widthTiles * 32);
        if (gap > 0) {
          expect(
            gap,
            `Gap of ${gap}px between x=${cur.x} and x=${next.x} in ${lvl.id} is too narrow`,
          ).toBeGreaterThanOrEqual(64);
        }
      }
    }
  });
});
