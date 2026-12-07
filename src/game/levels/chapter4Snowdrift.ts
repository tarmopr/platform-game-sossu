import type { LevelData } from './types';

/**
 * Chapter 4 (Stages 4-1, 4-2, 4-3): Christmas Snowdrift
 * (Stage 4-4 is LEVEL_4_CHRISTMAS_SNOWDRIFT featuring King Frosty-Bump!)
 */

export const LEVEL_4_1_SNOWFLAKE_TRAIL: LevelData = {
  id: 'snowflake-trail',
  index: 13,
  chapter: 4,
  stage: 1,
  title: 'Snowflake Trail',
  subtitle: 'Chapter 4-1 • Aurora Pine Meadow',
  theme: 'winter',
  backgroundKey: 'bg-winter',
  storyCardKey: 'card-winter-christmas',
  storyCaption: 'Scarf on! Glide across glacier ice, bounce on snowbanks & collect Candy Canes!',
  width: 2760,
  spawn: { x: 76, y: 218 },
  platforms: [
    { x: 0, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 180, y: 254, widthTiles: 1, kind: 'snowbank-spring' },
    { x: 256, y: 164, widthTiles: 4, kind: 'floating' },

    // First slippery glacier ice bridge
    { x: 352, y: 268, widthTiles: 6, kind: 'ice' },
    { x: 608, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 736, y: 164, widthTiles: 5, kind: 'floating' },

    // Husky checkpoint glade
    { x: 992, y: 268, widthTiles: 10, kind: 'solid', fillToBottom: true },
    { x: 1376, y: 260, widthTiles: 6, kind: 'ice' },
    { x: 1632, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1792, y: 254, widthTiles: 1, kind: 'snowbank-spring' },
    { x: 1856, y: 146, widthTiles: 5, kind: 'floating' },

    { x: 2016, y: 268, widthTiles: 6, kind: 'ice' },
    { x: 2272, y: 268, widthTiles: 15, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 288, widthTiles: 10, dangerSign: true },
    { x: 896, widthTiles: 3, dangerSign: false },
    { x: 1312, widthTiles: 10, dangerSign: true },
    { x: 1920, widthTiles: 11, dangerSign: true },
  ],
  leafPiles: [],
  crates: [
    { id: 'l13-cr1', x: 720, y: 252, reward: 'candy-cane' },
    { id: 'l13-cr2', x: 1720, y: 252, reward: 'heart-cushion' },
  ],
  bones: [
    { x: 140, y: 232 }, { x: 288, y: 132 }, { x: 336, y: 132 }, { x: 432, y: 232 },
    { x: 480, y: 232 }, { x: 776, y: 132 }, { x: 824, y: 132 }, { x: 1440, y: 224 },
    { x: 1488, y: 224 }, { x: 1896, y: 114 }, { x: 1944, y: 114 }, { x: 2080, y: 232 },
    { x: 2128, y: 232 }, { x: 2360, y: 232 }, { x: 2410, y: 232 }, { x: 2460, y: 232 },
  ],
  diamonds: [
    { id: 'l13-d1', x: 352, y: 118 },
    { id: 'l13-d2', x: 840, y: 118 },
    { id: 'l13-d3', x: 1944, y: 100 },
  ],
  heartTreats: [{ x: 1200, y: 232 }],
  candyCanes: [{ x: 660, y: 232 }, { x: 1680, y: 232 }],
  checkpoints: [
    { id: 'l13-cp1', x: 1088, y: 268, friendlyDog: true, friendlyDogType: 'husky' },
  ],
  enemies: [
    { id: 'l13-e1', type: 'snowball', x: 460, y: 268, patrolMinX: 368, patrolMaxX: 528 },
    { id: 'l13-e2', type: 'frost-shroom', x: 780, y: 268, patrolMinX: 640, patrolMaxX: 860 },
    { id: 'l13-e3', type: 'snowball', x: 1460, y: 260, patrolMinX: 1392, patrolMaxX: 1552 },
    { id: 'l13-e4', type: 'frost-shroom', x: 1760, y: 268, patrolMinX: 1660, patrolMaxX: 1880 },
    { id: 'l13-e5', type: 'snowball', x: 2420, y: 268, patrolMinX: 2300, patrolMaxX: 2540 },
  ],
  decorations: [
    { key: 'prop-fairy-fence', x: 84, y: 268 },
    { key: 'prop-christmas-tree', x: 640, y: 268 },
    { key: 'prop-fairy-fence', x: 1040, y: 268 },
    { key: 'prop-christmas-tree', x: 1664, y: 268 },
    { key: 'prop-christmas-tree', x: 2320, y: 268 },
  ],
  goal: { x: 2640, y: 268 },
};

export const LEVEL_4_2_GLACIER_RAPIDS: LevelData = {
  id: 'glacier-ice-rapids',
  index: 14,
  chapter: 4,
  stage: 2,
  title: 'Glacier Ice Rapids',
  subtitle: 'Chapter 4-2 • Frost-Shroom Crossing',
  theme: 'winter',
  backgroundKey: 'bg-winter',
  storyCardKey: 'card-winter-christmas',
  storyCaption: 'Zoomies-smash Frost-Spiky Shrooms and skate across shimmering glacier bridges!',
  width: 2920,
  spawn: { x: 76, y: 218 },
  platforms: [
    { x: 0, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 320, y: 260, widthTiles: 5, kind: 'ice' },
    { x: 544, y: 240, widthTiles: 5, kind: 'ice' },
    { x: 768, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 896, y: 154, widthTiles: 4, kind: 'floating' },

    // Mid-level Husky checkpoint
    { x: 1120, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1472, y: 260, widthTiles: 6, kind: 'ice' },
    { x: 1600, y: 152, widthTiles: 5, kind: 'floating' },
    { x: 1728, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 1888, y: 254, widthTiles: 1, kind: 'snowbank-spring' },

    { x: 2048, y: 248, widthTiles: 6, kind: 'ice' },
    { x: 2304, y: 228, widthTiles: 5, kind: 'ice' },
    { x: 2528, y: 268, widthTiles: 12, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 256, widthTiles: 16, dangerSign: true },
    { x: 1024, widthTiles: 3, dangerSign: false },
    { x: 1408, widthTiles: 10, dangerSign: true },
    { x: 1984, widthTiles: 17, dangerSign: true },
  ],
  leafPiles: [],
  crates: [
    { id: 'l14-cr1', x: 840, y: 252, reward: 'candy-cane' },
    { id: 'l14-cr2', x: 1800, y: 252, reward: 'diamond', diamondId: 'l14-d2' },
  ],
  bones: [
    { x: 368, y: 224 }, { x: 416, y: 224 }, { x: 592, y: 204 }, { x: 640, y: 204 },
    { x: 928, y: 122 }, { x: 976, y: 122 }, { x: 1536, y: 224 }, { x: 1640, y: 120 },
    { x: 1688, y: 120 }, { x: 2112, y: 212 }, { x: 2160, y: 212 }, { x: 2352, y: 192 },
    { x: 2400, y: 192 }, { x: 2600, y: 232 }, { x: 2656, y: 232 }, { x: 2712, y: 232 },
  ],
  diamonds: [
    { id: 'l14-d1', x: 960, y: 106 },
    { id: 'l14-d3', x: 2384, y: 156 },
  ],
  heartTreats: [{ x: 1680, y: 120 }],
  candyCanes: [{ x: 352, y: 224 }, { x: 1504, y: 224 }, { x: 2080, y: 212 }],
  heartCushions: [{ x: 1280, y: 232 }],
  checkpoints: [
    { id: 'l14-cp1', x: 1200, y: 268, friendlyDog: true, friendlyDogType: 'husky' },
  ],
  enemies: [
    { id: 'l14-e1', type: 'frost-shroom', x: 400, y: 260, patrolMinX: 336, patrolMaxX: 464 },
    { id: 'l14-e2', type: 'snowball', x: 620, y: 240, patrolMinX: 560, patrolMaxX: 688 },
    { id: 'l14-e3', type: 'frost-shroom', x: 880, y: 268, patrolMinX: 784, patrolMaxX: 1000 },
    { id: 'l14-e4', type: 'frost-shroom', x: 1560, y: 260, patrolMinX: 1488, patrolMaxX: 1648 },
    { id: 'l14-e5', type: 'snowball', x: 2140, y: 248, patrolMinX: 2064, patrolMaxX: 2224 },
    { id: 'l14-e6', type: 'frost-shroom', x: 2640, y: 268, patrolMinX: 2544, patrolMaxX: 2760 },
  ],
  decorations: [
    { key: 'prop-christmas-tree', x: 110, y: 268 },
    { key: 'prop-fairy-fence', x: 800, y: 268 },
    { key: 'prop-christmas-tree', x: 1152, y: 268 },
    { key: 'prop-fairy-fence', x: 1760, y: 268 },
    { key: 'prop-christmas-tree', x: 2560, y: 268 },
  ],
  goal: { x: 2820, y: 268 },
};

export const LEVEL_4_3_SNOWBALL_RIDGE: LevelData = {
  id: 'rolling-snowball-ridge',
  index: 15,
  chapter: 4,
  stage: 3,
  title: 'Rolling Snowball Ridge',
  subtitle: 'Chapter 4-3 • Frosty Summit Approach',
  theme: 'winter',
  backgroundKey: 'bg-winter',
  storyCardKey: 'card-winter-christmas',
  storyCaption: 'Dodge rolling Snowball Gremlins and vault up the snowy spruce ledges!',
  width: 3040,
  spawn: { x: 76, y: 218 },
  platforms: [
    { x: 0, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 168, y: 254, widthTiles: 1, kind: 'snowbank-spring' },
    { x: 256, y: 148, widthTiles: 5, kind: 'floating' },

    { x: 352, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 704, y: 256, widthTiles: 6, kind: 'ice' },
    { x: 960, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 1088, y: 152, widthTiles: 4, kind: 'floating' },

    // Checkpoint cabin yard
    { x: 1312, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1664, y: 248, widthTiles: 5, kind: 'ice' },
    { x: 1888, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 2048, y: 254, widthTiles: 1, kind: 'snowbank-spring' },
    { x: 2144, y: 136, widthTiles: 5, kind: 'floating' },

    { x: 2240, y: 256, widthTiles: 6, kind: 'ice' },
    { x: 2528, y: 268, widthTiles: 16, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 256, widthTiles: 3, dangerSign: true },
    { x: 640, widthTiles: 10, dangerSign: true },
    { x: 1216, widthTiles: 3, dangerSign: false },
    { x: 1600, widthTiles: 9, dangerSign: true },
    { x: 2144, widthTiles: 12, dangerSign: true },
  ],
  leafPiles: [],
  crates: [
    { id: 'l15-cr1', x: 512, y: 252, reward: 'candy-cane' },
    { id: 'l15-cr2', x: 1960, y: 252, reward: 'heart-cushion' },
    { id: 'l15-cr3', x: 2660, y: 252, reward: 'candy-cane' },
  ],
  bones: [
    { x: 288, y: 116 }, { x: 336, y: 116 }, { x: 432, y: 232 }, { x: 768, y: 220 },
    { x: 816, y: 220 }, { x: 1120, y: 120 }, { x: 1168, y: 120 }, { x: 1712, y: 212 },
    { x: 1760, y: 212 }, { x: 2184, y: 104 }, { x: 2232, y: 104 }, { x: 2304, y: 220 },
    { x: 2352, y: 220 }, { x: 2600, y: 232 }, { x: 2740, y: 232 }, { x: 2800, y: 232 },
  ],
  diamonds: [
    { id: 'l15-d1', x: 352, y: 102 },
    { id: 'l15-d2', x: 1152, y: 104 },
    { id: 'l15-d3', x: 2232, y: 90 },
  ],
  heartTreats: [{ x: 1460, y: 232 }],
  candyCanes: [{ x: 740, y: 220 }, { x: 1920, y: 232 }],
  checkpoints: [
    { id: 'l15-cp1', x: 1392, y: 268, friendlyDog: true, friendlyDogType: 'husky' },
  ],
  enemies: [
    { id: 'l15-e1', type: 'snowball', x: 460, y: 268, patrolMinX: 368, patrolMaxX: 610 },
    { id: 'l15-e2', type: 'frost-shroom', x: 780, y: 256, patrolMinX: 720, patrolMaxX: 880 },
    { id: 'l15-e3', type: 'snowball', x: 1040, y: 268, patrolMinX: 976, patrolMaxX: 1190 },
    { id: 'l15-e4', type: 'crow', x: 1640, y: 90, patrolMinX: 1500, patrolMaxX: 1820, dropItem: 'bone' },
    { id: 'l15-e5', type: 'frost-shroom', x: 1980, y: 268, patrolMinX: 1904, patrolMaxX: 2110 },
    { id: 'l15-e6', type: 'snowball', x: 2320, y: 256, patrolMinX: 2256, patrolMaxX: 2416 },
    { id: 'l15-e7', type: 'frost-shroom', x: 2720, y: 268, patrolMinX: 2560, patrolMaxX: 2840 },
  ],
  decorations: [
    { key: 'prop-fairy-fence', x: 84, y: 268 },
    { key: 'prop-christmas-tree', x: 400, y: 268 },
    { key: 'prop-christmas-tree', x: 1344, y: 268 },
    { key: 'prop-fairy-fence', x: 2560, y: 268 },
  ],
  goal: { x: 2930, y: 268 },
};
