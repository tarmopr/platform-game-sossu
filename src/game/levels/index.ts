import { LEVEL_1_PINE_FOREST } from './level1PineForest';
import { LEVEL_2_AUTUMN_LEAVES } from './level2AutumnLeaves';
import { LEVEL_3_LIVING_ROOM } from './level3LivingRoom';
import type { LevelData } from './types';

export const LEVELS: readonly LevelData[] = [
  LEVEL_1_PINE_FOREST,
  LEVEL_2_AUTUMN_LEAVES,
  LEVEL_3_LIVING_ROOM,
];

export function getLevelByIndex(index: number): LevelData {
  return LEVELS.find((l) => l.index === index) ?? LEVELS[0];
}
