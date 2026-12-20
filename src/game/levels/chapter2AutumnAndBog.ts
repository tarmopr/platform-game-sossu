import type { LevelData } from './types';

/**
 * Chapter 2 (Stages 2-2, 2-3, 2-4): Twilight Pine Bog (Estonian Raba) & Crimson Canopy Storm
 * Showcases the brand-new Twilight Pine Bog biome (wooden duckboard boardwalks, glowing fireflies,
 * wild cerulean blueberry bushes, misty twilight lakes, perched crows & grumpy bog mushrooms).
 */

export const LEVEL_2_2_TWILIGHT_BOG: LevelData = {
  id: 'twilight-bog-boardwalk',
  index: 6,
  chapter: 2,
  stage: 2,
  title: 'Twilight Bog Boardwalk',
  subtitle: 'Chapter 2-2 • Misty Estonian Raba',
  theme: 'bog',
  backgroundKey: 'bg-bog',
  storyCardKey: 'card-nordic-bog',
  storyCaption: 'Fireflies glow over the misty bog! Cross the wooden duckboards and watch for crows!',
  width: 2800,
  spawn: { x: 80, y: 222 },
  platforms: [
    // Opening wooden boardwalk over misty bog water
    { x: 0, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 224, y: 176, widthTiles: 4, kind: 'floating' },

    // Bog island hops with duckboards
    { x: 384, y: 268, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 672, y: 256, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 736, y: 156, widthTiles: 5, kind: 'floating' },

    // High boardwalk overlook & mid-bog friendly checkpoint
    { x: 992, y: 268, widthTiles: 10, kind: 'solid', fillToBottom: true },
    { x: 1184, y: 168, widthTiles: 4, kind: 'floating' },

    // Misty marsh boardwalk crossing
    { x: 1408, y: 260, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 1536, y: 152, widthTiles: 5, kind: 'floating' },
    { x: 1760, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 2112, y: 256, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 2208, y: 148, widthTiles: 4, kind: 'floating' },
    { x: 2432, y: 268, widthTiles: 12, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 288, widthTiles: 3, dangerSign: true },
    { x: 608, widthTiles: 2, dangerSign: false },
    { x: 896, widthTiles: 3, dangerSign: true },
    { x: 1312, widthTiles: 3, dangerSign: false },
    { x: 1664, widthTiles: 3, dangerSign: true },
    { x: 2016, widthTiles: 3, dangerSign: false },
    { x: 2336, widthTiles: 3, dangerSign: true },
  ],
  leafPiles: [
    { id: 'l6-lp1', x: 520, y: 268, kind: 'loot', reward: 'bone' },
    { id: 'l6-lp2', x: 1872, y: 268, kind: 'spring' },
  ],
  crates: [{ id: 'l6-cr1', x: 1560, y: 244, reward: 'heart-cushion' }],
  bones: [
    { x: 168, y: 232 }, { x: 264, y: 144 }, { x: 312, y: 144 }, { x: 448, y: 232 },
    { x: 496, y: 232 }, { x: 768, y: 124 }, { x: 816, y: 124 }, { x: 864, y: 124 },
    { x: 1216, y: 136 }, { x: 1264, y: 136 }, { x: 1472, y: 224 }, { x: 1584, y: 120 },
    { x: 1632, y: 120 }, { x: 1824, y: 232 }, { x: 1930, y: 232 }, { x: 2176, y: 220 },
    { x: 2240, y: 116 }, { x: 2288, y: 116 }, { x: 2512, y: 232 }, { x: 2560, y: 232 },
  ],
  diamonds: [
    { id: 'l6-d1', x: 832, y: 110 },
    { id: 'l6-d2', x: 2272, y: 102 },
  ],
  heartTreats: [{ x: 1248, y: 136 }],
  checkpoints: [
    { id: 'l6-cp1', x: 1088, y: 268, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l6-e1', type: 'mushroom', x: 460, y: 268, patrolMinX: 400, patrolMaxX: 580 },
    { id: 'l6-e2', type: 'crow', x: 740, y: 98, patrolMinX: 640, patrolMaxX: 900, dropItem: 'bone' },
    { id: 'l6-e3', type: 'mushroom', x: 1490, y: 260, patrolMinX: 1424, patrolMaxX: 1640 },
    { id: 'l6-e4', type: 'crow', x: 1640, y: 92, patrolMinX: 1500, patrolMaxX: 1780, dropItem: 'diamond', diamondId: 'l6-d3' },
    { id: 'l6-e5', type: 'chestnut', x: 1890, y: 268, patrolMinX: 1780, patrolMaxX: 1990 },
    { id: 'l6-e6', type: 'mushroom', x: 2530, y: 268, patrolMinX: 2450, patrolMaxX: 2650 },
  ],
  decorations: [
    { key: 'prop-blueberry-bush', x: 120, y: 268 },
    { key: 'prop-blueberry-bush', x: 432, y: 268 },
    { key: 'prop-blueberry-bush', x: 724, y: 256 },
    { key: 'prop-blueberry-bush', x: 1044, y: 268 },
    { key: 'prop-blueberry-bush', x: 1456, y: 260 },
    { key: 'prop-blueberry-bush', x: 1808, y: 268 },
    { key: 'prop-blueberry-bush', x: 2480, y: 268 },
  ],
  goal: { x: 2700, y: 268 },
};

export const LEVEL_2_3_FIREFLY_MARSH: LevelData = {
  id: 'firefly-blueberry-marsh',
  index: 7,
  chapter: 2,
  stage: 3,
  title: 'Firefly Blueberry Marsh',
  subtitle: 'Chapter 2-3 • Dusk Bog Reflections',
  theme: 'bog',
  backgroundKey: 'bg-bog',
  storyCardKey: 'card-nordic-bog',
  storyCaption: 'Leap from boardwalk to boardwalk beneath drifting fireflies & swooping crows!',
  width: 2960,
  spawn: { x: 80, y: 222 },
  platforms: [
    { x: 0, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 352, y: 252, widthTiles: 6, kind: 'solid', fillToBottom: true },
    { x: 416, y: 152, widthTiles: 4, kind: 'floating' },

    { x: 640, y: 268, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 800, y: 164, widthTiles: 5, kind: 'floating' },
    { x: 960, y: 256, widthTiles: 7, kind: 'solid', fillToBottom: true },

    // Checkpoint island
    { x: 1280, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1664, y: 252, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 1760, y: 144, widthTiles: 5, kind: 'floating' },
    { x: 1984, y: 268, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 2144, y: 162, widthTiles: 4, kind: 'floating' },

    { x: 2304, y: 256, widthTiles: 6, kind: 'solid', fillToBottom: true },
    { x: 2592, y: 268, widthTiles: 12, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 256, widthTiles: 3, dangerSign: true },
    { x: 544, widthTiles: 3, dangerSign: false },
    { x: 864, widthTiles: 3, dangerSign: true },
    { x: 1184, widthTiles: 3, dangerSign: false },
    { x: 1568, widthTiles: 3, dangerSign: true },
    { x: 1888, widthTiles: 3, dangerSign: false },
    { x: 2208, widthTiles: 3, dangerSign: true },
    { x: 2496, widthTiles: 3, dangerSign: false },
  ],
  leafPiles: [
    { id: 'l7-lp1', x: 720, y: 268, kind: 'spring' },
    { id: 'l7-lp2', x: 1460, y: 268, kind: 'loot', reward: 'diamond', diamondId: 'l7-d2' },
    { id: 'l7-lp3', x: 2080, y: 268, kind: 'spring' },
  ],
  crates: [{ id: 'l7-cr1', x: 1060, y: 240, reward: 'bone' }],
  bones: [
    { x: 160, y: 232 }, { x: 448, y: 120 }, { x: 496, y: 120 }, { x: 688, y: 232 },
    { x: 840, y: 132 }, { x: 888, y: 132 }, { x: 1020, y: 220 }, { x: 1080, y: 220 },
    { x: 1712, y: 216 }, { x: 1800, y: 112 }, { x: 1848, y: 112 }, { x: 2040, y: 232 },
    { x: 2176, y: 130 }, { x: 2224, y: 130 }, { x: 2368, y: 220 }, { x: 2672, y: 232 },
    { x: 2720, y: 232 }, { x: 2768, y: 232 },
  ],
  diamonds: [
    { id: 'l7-d1', x: 480, y: 104 },
    { id: 'l7-d3', x: 1840, y: 98 },
  ],
  heartTreats: [{ x: 880, y: 132 }, { x: 2208, y: 130 }],
  checkpoints: [
    { id: 'l7-cp1', x: 1360, y: 268, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l7-e1', type: 'mushroom', x: 430, y: 252, patrolMinX: 368, patrolMaxX: 520 },
    { id: 'l7-e2', type: 'crow', x: 620, y: 96, patrolMinX: 500, patrolMaxX: 760, dropItem: 'bone' },
    { id: 'l7-e3', type: 'chestnut', x: 1040, y: 256, patrolMinX: 976, patrolMaxX: 1160 },
    { id: 'l7-e4', type: 'squirrel', x: 1720, y: 252, patrolMinX: 1680, patrolMaxX: 1860 },
    { id: 'l7-e5', type: 'crow', x: 1960, y: 88, patrolMinX: 1820, patrolMaxX: 2120, dropItem: 'bone' },
    { id: 'l7-e6', type: 'chestnut', x: 2380, y: 256, patrolMinX: 2320, patrolMaxX: 2472 },
    { id: 'l7-e7', type: 'mushroom', x: 2690, y: 268, patrolMinX: 2610, patrolMaxX: 2790 },
  ],
  decorations: [
    { key: 'prop-blueberry-bush', x: 112, y: 268 },
    { key: 'prop-blueberry-bush', x: 688, y: 268 },
    { key: 'prop-blueberry-bush', x: 1320, y: 268 },
    { key: 'prop-blueberry-bush', x: 2024, y: 268 },
    { key: 'prop-blueberry-bush', x: 2640, y: 268 },
  ],
  goal: { x: 2860, y: 268 },
};

export const LEVEL_2_4_CRIMSON_STORM: LevelData = {
  id: 'crimson-canopy-storm',
  index: 8,
  chapter: 2,
  stage: 4,
  title: 'Crimson Canopy Storm',
  subtitle: 'Chapter 2 Finale • Golden Maple Ridge',
  theme: 'autumn',
  backgroundKey: 'bg-autumn',
  storyCardKey: 'card-autumn-world',
  storyCaption: 'Swirling crimson leaves! Outrun rolling chestnuts and chase tabby cats to the finish!',
  width: 3080,
  spawn: { x: 80, y: 222 },
  platforms: [
    { x: 0, y: 264, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 224, y: 168, widthTiles: 4, kind: 'floating' },
    { x: 384, y: 256, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 512, y: 148, widthTiles: 5, kind: 'floating' },

    { x: 736, y: 264, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 928, y: 160, widthTiles: 4, kind: 'floating' },
    { x: 1120, y: 264, widthTiles: 9, kind: 'solid', fillToBottom: true },

    { x: 1504, y: 252, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 1632, y: 144, widthTiles: 5, kind: 'floating' },
    { x: 1856, y: 264, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 2240, y: 252, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 2336, y: 144, widthTiles: 5, kind: 'floating' },
    { x: 2592, y: 264, widthTiles: 15, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 288, widthTiles: 3, dangerSign: true },
    { x: 640, widthTiles: 3, dangerSign: false },
    { x: 1024, widthTiles: 3, dangerSign: true },
    { x: 1408, widthTiles: 3, dangerSign: false },
    { x: 1760, widthTiles: 3, dangerSign: true },
    { x: 2144, widthTiles: 3, dangerSign: false },
    { x: 2496, widthTiles: 3, dangerSign: true },
  ],
  leafPiles: [
    { id: 'l8-lp1', x: 184, y: 264, kind: 'loot', reward: 'bone' },
    { id: 'l8-lp2', x: 480, y: 256, kind: 'spring' },
    { id: 'l8-lp3', x: 1600, y: 252, kind: 'spring' },
    { id: 'l8-lp4', x: 2020, y: 264, kind: 'loot', reward: 'heart' },
  ],
  crates: [
    { id: 'l8-cr1', x: 860, y: 248, reward: 'heart-cushion' },
    { id: 'l8-cr2', x: 2320, y: 236, reward: 'bone' },
  ],
  bones: [
    { x: 256, y: 136 }, { x: 304, y: 136 }, { x: 544, y: 116 }, { x: 592, y: 116 },
    { x: 784, y: 228 }, { x: 832, y: 228 }, { x: 960, y: 128 }, { x: 1008, y: 128 },
    { x: 1560, y: 216 }, { x: 1680, y: 112 }, { x: 1728, y: 112 }, { x: 1920, y: 228 },
    { x: 1968, y: 228 }, { x: 2288, y: 216 }, { x: 2384, y: 112 }, { x: 2432, y: 112 },
    { x: 2680, y: 228 }, { x: 2730, y: 228 }, { x: 2780, y: 228 },
  ],
  diamonds: [
    { id: 'l8-d1', x: 592, y: 102 },
    { id: 'l8-d2', x: 1712, y: 98 },
  ],
  heartTreats: [{ x: 1008, y: 128 }],
  checkpoints: [
    { id: 'l8-cp1', x: 1216, y: 264, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l8-e1', type: 'cat', x: 460, y: 256, patrolMinX: 400, patrolMaxX: 620 },
    { id: 'l8-e2', type: 'chestnut', x: 820, y: 264, patrolMinX: 752, patrolMaxX: 980 },
    { id: 'l8-e3', type: 'crow', x: 1040, y: 90, patrolMinX: 920, patrolMaxX: 1160, dropItem: 'bone' },
    { id: 'l8-e4', type: 'cat', x: 1620, y: 252, patrolMinX: 1520, patrolMaxX: 1740 },
    { id: 'l8-e5', type: 'chestnut', x: 1960, y: 264, patrolMinX: 1872, patrolMaxX: 2110 },
    { id: 'l8-e6', type: 'crow', x: 2360, y: 88, patrolMinX: 2220, patrolMaxX: 2500, dropItem: 'diamond', diamondId: 'l8-d3' },
    { id: 'l8-e7', type: 'cat', x: 2740, y: 264, patrolMinX: 2620, patrolMaxX: 2880 },
  ],
  decorations: [
    { key: 'prop-blueberry-bush', x: 112, y: 264 },
    { key: 'prop-wildflower', x: 540, y: 264 },
    { key: 'prop-blueberry-bush', x: 1080, y: 264 },
    { key: 'prop-wildflower', x: 1620, y: 264 },
    { key: 'prop-blueberry-bush', x: 2420, y: 264 },
    { key: 'prop-wildflower', x: 2820, y: 264 },
  ],
  goal: { x: 2960, y: 264 },
};
