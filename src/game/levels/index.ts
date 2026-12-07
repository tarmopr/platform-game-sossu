import {
  LEVEL_1_2_SUNNY_COURTYARD,
  LEVEL_1_3_GARDEN_PARTY,
  LEVEL_1_4_PINE_RIDGE,
} from './chapter1CourtyardAndPine';
import {
  LEVEL_2_2_TWILIGHT_BOG,
  LEVEL_2_3_FIREFLY_MARSH,
  LEVEL_2_4_CRIMSON_STORM,
} from './chapter2AutumnAndBog';
import {
  LEVEL_3_1_SINKING_CARPET,
  LEVEL_3_2_SOFA_ACROBATICS,
  LEVEL_3_3_ROBOVAC_BLITZ,
} from './chapter3LivingRoom';
import {
  LEVEL_4_1_SNOWFLAKE_TRAIL,
  LEVEL_4_2_GLACIER_RAPIDS,
  LEVEL_4_3_SNOWBALL_RIDGE,
} from './chapter4Snowdrift';
import {
  LEVEL_5_1_SUNSET_COURTYARD,
  LEVEL_5_2_MIDNIGHT_BOG,
  LEVEL_5_3_LIVING_OVERDRIVE,
  LEVEL_5_4_STARLIGHT_FINALE,
} from './chapter5GrandFinale';
import { LEVEL_1_PINE_FOREST } from './level1PineForest';
import { LEVEL_2_AUTUMN_LEAVES } from './level2AutumnLeaves';
import { LEVEL_3_LIVING_ROOM } from './level3LivingRoom';
import { LEVEL_4_CHRISTMAS_SNOWDRIFT } from './level4ChristmasSnowdrift';
import type { LevelData } from './types';

function remapPrefix(id: string | undefined, fromPrefix: string, toPrefix: string): string | undefined {
  if (!id) return id;
  return id.startsWith(fromPrefix) ? `${toPrefix}${id.slice(fromPrefix.length)}` : id;
}

function assignCampaignSlot(
  base: LevelData,
  index: number,
  chapter: 1 | 2 | 3 | 4 | 5,
  stage: 1 | 2 | 3 | 4,
  overrides: Partial<Pick<LevelData, 'title' | 'subtitle' | 'isBossLevel'>> = {},
): LevelData {
  const fromPrefix = `l${base.index}-`;
  const toPrefix = `l${index}-`;
  return {
    ...base,
    ...overrides,
    index,
    chapter,
    stage,
    diamonds: base.diamonds.map((d) => ({
      ...d,
      id: remapPrefix(d.id, fromPrefix, toPrefix) ?? d.id,
    })),
    leafPiles: base.leafPiles.map((lp) => ({
      ...lp,
      id: remapPrefix(lp.id, fromPrefix, toPrefix) ?? lp.id,
      diamondId: remapPrefix(lp.diamondId, fromPrefix, toPrefix),
    })),
    crates: base.crates?.map((cr) => ({
      ...cr,
      id: remapPrefix(cr.id, fromPrefix, toPrefix) ?? cr.id,
      diamondId: remapPrefix(cr.diamondId, fromPrefix, toPrefix),
    })),
    checkpoints: base.checkpoints.map((cp) => ({
      ...cp,
      id: remapPrefix(cp.id, fromPrefix, toPrefix) ?? cp.id,
    })),
    enemies: base.enemies.map((en) => ({
      ...en,
      id: remapPrefix(en.id, fromPrefix, toPrefix) ?? en.id,
      diamondId: remapPrefix(en.diamondId, fromPrefix, toPrefix),
    })),
  };
}

export interface ChapterMeta {
  chapter: 1 | 2 | 3 | 4 | 5;
  shortName: string;
  fullName: string;
  accentColor: number;
}

export const CHAPTERS: readonly ChapterMeta[] = [
  { chapter: 1, shortName: 'CH 1: PINE', fullName: 'Chapter 1 — Sunny Pine & Courtyard', accentColor: 0x2c8a4b },
  { chapter: 2, shortName: 'CH 2: BOG', fullName: 'Chapter 2 — Autumn & Twilight Bog', accentColor: 0x9c4c24 },
  { chapter: 3, shortName: 'CH 3: HOME', fullName: 'Chapter 3 — Living Room Showdown', accentColor: 0x733a5c },
  { chapter: 4, shortName: 'CH 4: SNOW', fullName: 'Chapter 4 — Christmas Snowdrift', accentColor: 0x1e5c7a },
  { chapter: 5, shortName: 'CH 5: FINAL', fullName: 'Chapter 5 — Four-Season Grand Finale', accentColor: 0x5c368a },
];

export const LEVELS: readonly LevelData[] = [
  // Chapter 1: Sunny Pine Woods & Summer Courtyard (1-1 .. 1-4)
  assignCampaignSlot(LEVEL_1_PINE_FOREST, 1, 1, 1, { subtitle: 'Chapter 1-1 • Sunny Pine Woods' }),
  LEVEL_1_2_SUNNY_COURTYARD,
  LEVEL_1_3_GARDEN_PARTY,
  LEVEL_1_4_PINE_RIDGE,

  // Chapter 2: Golden Autumn & Twilight Pine Bog (2-1 .. 2-4)
  assignCampaignSlot(LEVEL_2_AUTUMN_LEAVES, 5, 2, 1, { subtitle: 'Chapter 2-1 • Golden Autumn Woods' }),
  LEVEL_2_2_TWILIGHT_BOG,
  LEVEL_2_3_FIREFLY_MARSH,
  LEVEL_2_4_CRIMSON_STORM,

  // Chapter 3: Cozy Living Room Showdown (3-1 .. 3-4 Boss)
  LEVEL_3_1_SINKING_CARPET,
  LEVEL_3_2_SOFA_ACROBATICS,
  LEVEL_3_3_ROBOVAC_BLITZ,
  assignCampaignSlot(LEVEL_3_LIVING_ROOM, 12, 3, 4, {
    title: 'Mega Robo-Vac Showdown',
    subtitle: 'Chapter 3 Boss • Living Room Arena',
    isBossLevel: true,
  }),

  // Chapter 4: Christmas Snowdrift (4-1 .. 4-4 Boss)
  LEVEL_4_1_SNOWFLAKE_TRAIL,
  LEVEL_4_2_GLACIER_RAPIDS,
  LEVEL_4_3_SNOWBALL_RIDGE,
  assignCampaignSlot(LEVEL_4_CHRISTMAS_SNOWDRIFT, 16, 4, 4, {
    title: "King Frosty-Bump's Castle",
    subtitle: 'Chapter 4 Boss • Aurora Snowdrift Arena',
    isBossLevel: true,
  }),

  // Chapter 5: Four-Season Grand Finale (5-1 .. 5-4 Boss)
  LEVEL_5_1_SUNSET_COURTYARD,
  LEVEL_5_2_MIDNIGHT_BOG,
  LEVEL_5_3_LIVING_OVERDRIVE,
  LEVEL_5_4_STARLIGHT_FINALE,
];

export function getLevelByIndex(index: number): LevelData {
  return LEVELS.find((l) => l.index === index) ?? LEVELS[0];
}

export function getLevelsByChapter(chapter: 1 | 2 | 3 | 4 | 5): LevelData[] {
  return LEVELS.filter((l) => l.chapter === chapter);
}
