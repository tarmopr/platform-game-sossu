import type { LevelData } from '../levels/types';

export interface DifficultyProfile {
  chapter: 1 | 2 | 3 | 4 | 5;
  stars: 1 | 2 | 3 | 4 | 5;
  starsText: string;
  label: 'BREEZY' | 'LIVELY' | 'TRICKY' | 'CHALLENGING' | 'MASTER';
  accentHex: string;
  enemySpeedMult: number;
  projectileIntervalMult: number;
  projectileSpeedMult: number;
  carpetSinkMult: number;
  iceControlScale: number;
  bossHpBonus: number;
  bossSpeedMult: number;
  bossStunMult: number;
  bonesPerHeal: number;
  parSeconds: number;
}

const CHAPTER_PROFILES: Record<1 | 2 | 3 | 4 | 5, Omit<DifficultyProfile, 'parSeconds'>> = {
  1: {
    chapter: 1,
    stars: 1,
    starsText: '★☆☆☆☆',
    label: 'BREEZY',
    accentHex: '#56f09f',
    enemySpeedMult: 0.88,
    projectileIntervalMult: 1.25,
    projectileSpeedMult: 0.9,
    carpetSinkMult: 0.85,
    iceControlScale: 0.36,
    bossHpBonus: 0,
    bossSpeedMult: 0.95,
    bossStunMult: 1.0,
    bonesPerHeal: 25,
  },
  2: {
    chapter: 2,
    stars: 2,
    starsText: '★★☆☆☆',
    label: 'LIVELY',
    accentHex: '#9be864',
    enemySpeedMult: 1.0,
    projectileIntervalMult: 1.05,
    projectileSpeedMult: 1.0,
    carpetSinkMult: 1.0,
    iceControlScale: 0.36,
    bossHpBonus: 0,
    bossSpeedMult: 1.0,
    bossStunMult: 1.0,
    bonesPerHeal: 25,
  },
  3: {
    chapter: 3,
    stars: 3,
    starsText: '★★★☆☆',
    label: 'TRICKY',
    accentHex: '#ffd84d',
    enemySpeedMult: 1.12,
    projectileIntervalMult: 0.88,
    projectileSpeedMult: 1.08,
    carpetSinkMult: 1.22,
    iceControlScale: 0.34,
    bossHpBonus: 0,
    bossSpeedMult: 1.06,
    bossStunMult: 0.96,
    bonesPerHeal: 25,
  },
  4: {
    chapter: 4,
    stars: 4,
    starsText: '★★★★☆',
    label: 'CHALLENGING',
    accentHex: '#ff9c47',
    enemySpeedMult: 1.22,
    projectileIntervalMult: 0.78,
    projectileSpeedMult: 1.16,
    carpetSinkMult: 1.32,
    iceControlScale: 0.28,
    bossHpBonus: 0,
    bossSpeedMult: 1.12,
    bossStunMult: 0.92,
    bonesPerHeal: 28,
  },
  5: {
    chapter: 5,
    stars: 5,
    starsText: '★★★★★',
    label: 'MASTER',
    accentHex: '#ff6b9e',
    enemySpeedMult: 1.32,
    projectileIntervalMult: 0.68,
    projectileSpeedMult: 1.24,
    carpetSinkMult: 1.46,
    iceControlScale: 0.24,
    bossHpBonus: 2,
    bossSpeedMult: 1.24,
    bossStunMult: 0.82,
    bonesPerHeal: 30,
  },
};

/**
 * Computes progressive chapter-by-chapter difficulty scaling across the 20-level campaign
 * (Chapter 1 = Breezy onboarding -> Chapter 5 = Master Four-Season Grand Finale).
 */
export function getDifficultyProfile(
  level: Pick<LevelData, 'chapter' | 'stage' | 'isBossLevel'>,
): DifficultyProfile {
  const ch = (level.chapter ?? 1) as 1 | 2 | 3 | 4 | 5;
  const base = CHAPTER_PROFILES[ch] ?? CHAPTER_PROFILES[1];
  const lateStageBump = (level.stage ?? 1) >= 4 ? 0.04 : 0;

  return {
    ...base,
    enemySpeedMult: Number((base.enemySpeedMult + lateStageBump).toFixed(2)),
    parSeconds: level.isBossLevel ? 95 : 70,
  };
}
