import { describe, expect, it } from 'vitest';
import { formatScore, GameState } from '../src/game/systems/GameState';

describe('GameState (HP, Golden Bones, Score, Blue Diamonds, Combos)', () => {
  it('formats scores as 6-digit zero-padded strings matching the mockup HUD', () => {
    expect(formatScore(0)).toBe('000000');
    expect(formatScore(4500)).toBe('004500');
    expect(formatScore(123456)).toBe('123456');
  });

  it('adds bones (+100 score) and heals +1 HP every 25 bones', () => {
    const gs = new GameState();
    gs.takeDamage(2);
    expect(gs.hp).toBe(6);

    for (let i = 0; i < 24; i++) {
      expect(gs.addBone().healed).toBe(false);
    }
    expect(gs.bones).toBe(24);
    expect(gs.score).toBe(2400);
    expect(gs.hp).toBe(6);

    const on25 = gs.addBone();
    expect(on25.healed).toBe(true);
    expect(gs.hp).toBe(7);
    expect(gs.score).toBe(2500);
  });

  it('deduplicates Blue Diamonds and awards +500 each', () => {
    const gs = new GameState();
    expect(gs.addDiamond('l1-d1')).toBe(true);
    expect(gs.addDiamond('l1-d1')).toBe(false);
    expect(gs.diamondsCollected.size).toBe(1);
    expect(gs.score).toBe(500);
  });

  it('scales stomp kill points with airborne combo and resets on damage', () => {
    const gs = new GameState();
    expect(gs.addStompKill()).toBe(200);
    expect(gs.addStompKill()).toBe(400);
    expect(gs.addStompKill()).toBe(600);
    expect(gs.score).toBe(1200);

    gs.takeDamage(1);
    expect(gs.stompCombo).toBe(0);
    expect(gs.addStompKill()).toBe(200);
  });

  it('grants Shaggy Pink Heart Cushion shield (+2 HP) that absorbs the next hit cleanly', () => {
    const gs = new GameState();
    gs.takeDamage(3);
    expect(gs.hp).toBe(5);

    gs.grantHeartShield();
    expect(gs.hasHeartShield).toBe(true);
    expect(gs.hp).toBe(7);

    const hit = gs.takeDamage(1);
    expect(hit.shieldBroken).toBe(true);
    expect(hit.isDead).toBe(false);
    expect(gs.hasHeartShield).toBe(false);
    expect(gs.hp).toBe(7);
  });

  it('computes clear bonus using the provided chapter parSeconds', () => {
    const gs = new GameState();
    // 8 HP * 250 = 2000; 70s par - 50s elapsed = 20 * 15 = 300
    expect(gs.computeClearBonus(50_000, 70)).toBe(2300);
    // 95s boss par - 50s elapsed = 45 * 15 = 675
    expect(gs.computeClearBonus(50_000, 95)).toBe(2675);
    // Over par yields zero time bonus (never negative)
    expect(gs.computeClearBonus(120_000, 70)).toBe(2000);
  });
});
