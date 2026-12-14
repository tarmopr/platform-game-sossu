import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/game/levels';
import { getDifficultyProfile } from '../src/game/systems/DifficultyCurve';

describe('DifficultyCurve progressive 5-chapter scaling', () => {
  it('ramps enemy speed, projectile cadence, carpet sink speed, and boss strength monotonically from Chapter 1 to 5', () => {
    const ch1 = getDifficultyProfile({ chapter: 1, stage: 1, isBossLevel: false });
    const ch2 = getDifficultyProfile({ chapter: 2, stage: 1, isBossLevel: false });
    const ch3 = getDifficultyProfile({ chapter: 3, stage: 1, isBossLevel: false });
    const ch4 = getDifficultyProfile({ chapter: 4, stage: 1, isBossLevel: false });
    const ch5 = getDifficultyProfile({ chapter: 5, stage: 4, isBossLevel: true });

    expect(ch1.stars).toBe(1);
    expect(ch5.stars).toBe(5);
    expect(ch5.label).toBe('MASTER');

    // Enemy tempo rises every chapter
    expect(ch1.enemySpeedMult).toBeLessThan(ch2.enemySpeedMult);
    expect(ch2.enemySpeedMult).toBeLessThan(ch3.enemySpeedMult);
    expect(ch3.enemySpeedMult).toBeLessThan(ch4.enemySpeedMult);
    expect(ch4.enemySpeedMult).toBeLessThan(ch5.enemySpeedMult);

    // Projectile intervals shorten (more frequent hazards) across chapters
    expect(ch1.projectileIntervalMult).toBeGreaterThan(ch2.projectileIntervalMult);
    expect(ch2.projectileIntervalMult).toBeGreaterThan(ch3.projectileIntervalMult);
    expect(ch3.projectileIntervalMult).toBeGreaterThan(ch4.projectileIntervalMult);
    expect(ch4.projectileIntervalMult).toBeGreaterThan(ch5.projectileIntervalMult);

    // Carpets sag faster and glacier ice gets slipperier in late chapters
    expect(ch3.carpetSinkMult).toBeGreaterThan(ch1.carpetSinkMult);
    expect(ch5.carpetSinkMult).toBeGreaterThan(ch3.carpetSinkMult);
    expect(ch5.iceControlScale).toBeLessThan(ch4.iceControlScale);

    // Chapter 5 rematch bosses receive bonus HP & tighter stun windows
    expect(ch3.bossHpBonus).toBe(0);
    expect(ch5.bossHpBonus).toBeGreaterThanOrEqual(2);
    expect(ch5.bossStunMult).toBeLessThan(ch3.bossStunMult);
  });

  it('produces valid difficulty profiles for all 20 campaign levels', () => {
    expect(LEVELS.length).toBe(20);
    for (const lvl of LEVELS) {
      const p = getDifficultyProfile(lvl);
      expect(p.stars).toBeGreaterThanOrEqual(1);
      expect(p.stars).toBeLessThanOrEqual(5);
      expect(p.starsText.length).toBe(5);
      expect(p.enemySpeedMult).toBeGreaterThan(0.5);
      expect(p.parSeconds).toBeGreaterThan(0);
    }
  });
});
