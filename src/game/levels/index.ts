import { LEVEL_1_PINE_FOREST } from './level1PineForest';
import type { LevelData } from './types';

export const LEVELS: readonly LevelData[] = [LEVEL_1_PINE_FOREST];

export function getLevelByIndex(index: number): LevelData {
  return LEVELS.find((l) => l.index === index) ?? LEVELS[0];
}
