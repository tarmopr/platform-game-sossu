import type { LevelData } from './types';

/**
 * Chapter 1 (Stages 1-2, 1-3, 1-4): Sunny Courtyard & Pine Ridge Canopy
 * Showcases the brand-new Summer Courtyard biome (blue trampolines, sunlit pavers,
 * flowerbeds, party string lights, friendly golden puppy) and a lively Pine Forest finale.
 */

export const LEVEL_1_2_SUNNY_COURTYARD: LevelData = {
  id: 'sunny-courtyard',
  index: 2,
  chapter: 1,
  stage: 2,
  title: 'Sunny Courtyard Bounce',
  subtitle: 'Chapter 1-2 • Golden Summer Garden',
  theme: 'courtyard',
  backgroundKey: 'bg-courtyard',
  storyCardKey: 'card-courtyard',
  storyCaption: 'Party lights and a backyard trampoline! Sõssu bounces high across the sunny garden!',
  width: 2680,
  spawn: { x: 80, y: 222 },
  platforms: [
    // Opening stone patio + first backyard blue trampoline!
    { x: 0, y: 268, widthTiles: 10, kind: 'solid', fillToBottom: true },
    { x: 204, y: 248, widthTiles: 1, kind: 'trampoline' },
    { x: 256, y: 146, widthTiles: 5, kind: 'floating' },

    // Garden brook & sunny lawn terrace
    { x: 384, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 544, y: 172, widthTiles: 4, kind: 'floating' },

    // Trampoline double-vault over the garden pond!
    { x: 736, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 880, y: 248, widthTiles: 1, kind: 'trampoline' },
    { x: 960, y: 136, widthTiles: 6, kind: 'floating' },

    // Mid-level friendly Golden Puppy doghouse patio
    { x: 1088, y: 268, widthTiles: 10, kind: 'solid', fillToBottom: true },
    { x: 1280, y: 168, widthTiles: 5, kind: 'floating' },

    // Cat-patrol flowerbed ridge + high diamond terrace
    { x: 1472, y: 260, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1648, y: 240, widthTiles: 1, kind: 'trampoline' },
    { x: 1728, y: 124, widthTiles: 5, kind: 'floating' },

    // Sunny garden path & cozy goal patio
    { x: 1856, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 2208, y: 268, widthTiles: 15, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 320, widthTiles: 2, dangerSign: true },
    { x: 672, widthTiles: 2, dangerSign: false },
    { x: 992, widthTiles: 3, dangerSign: true },
    { x: 1408, widthTiles: 2, dangerSign: false },
    { x: 1760, widthTiles: 3, dangerSign: true },
    { x: 2144, widthTiles: 2, dangerSign: false },
  ],
  leafPiles: [],
  crates: [
    { id: 'l2-cr1', x: 580, y: 252, reward: 'bone' },
    { id: 'l2-cr2', x: 1980, y: 252, reward: 'heart-cushion' },
  ],
  bones: [
    { x: 160, y: 232 }, { x: 288, y: 112 }, { x: 336, y: 112 }, { x: 384, y: 112 },
    { x: 460, y: 232 }, { x: 510, y: 232 }, { x: 590, y: 140 }, { x: 635, y: 140 },
    { x: 800, y: 232 }, { x: 996, y: 104 }, { x: 1044, y: 104 }, { x: 1092, y: 104 },
    { x: 1320, y: 136 }, { x: 1368, y: 136 }, { x: 1540, y: 224 }, { x: 1590, y: 224 },
    { x: 1760, y: 92 }, { x: 1810, y: 92 }, { x: 1920, y: 232 }, { x: 2040, y: 232 },
    { x: 2290, y: 232 }, { x: 2340, y: 232 }, { x: 2390, y: 232 },
  ],
  diamonds: [
    { id: 'l2-d1', x: 360, y: 96 },
    { id: 'l2-d2', x: 1784, y: 78 },
  ],
  heartTreats: [{ x: 1356, y: 136 }],
  heartCushions: [{ x: 1040, y: 100 }],
  checkpoints: [
    { id: 'l2-cp1', x: 1184, y: 268, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l2-e1', type: 'mushroom', x: 480, y: 268, patrolMinX: 400, patrolMaxX: 620 },
    { id: 'l2-e2', type: 'squirrel', x: 592, y: 172, patrolMinX: 552, patrolMaxX: 656 },
    { id: 'l2-e3', type: 'crow', x: 840, y: 110, patrolMinX: 740, patrolMaxX: 980, dropItem: 'bone' },
    { id: 'l2-e4', type: 'cat', x: 1560, y: 260, patrolMinX: 1488, patrolMaxX: 1710 },
    { id: 'l2-e5', type: 'crow', x: 2020, y: 116, patrolMinX: 1880, patrolMaxX: 2140, dropItem: 'diamond', diamondId: 'l2-d3' },
    { id: 'l2-e6', type: 'mushroom', x: 2320, y: 268, patrolMinX: 2230, patrolMaxX: 2440 },
  ],
  decorations: [
    { key: 'prop-wildflower', x: 112, y: 261 },
    { key: 'prop-wildflower', x: 432, y: 261 },
    { key: 'prop-wildflower', x: 784, y: 261 },
    { key: 'prop-wildflower', x: 1136, y: 261 },
    { key: 'prop-wildflower', x: 1520, y: 253 },
    { key: 'prop-wildflower', x: 2260, y: 261 },
  ],
  goal: { x: 2560, y: 268 },
};

export const LEVEL_1_3_GARDEN_PARTY: LevelData = {
  id: 'garden-party-zoomies',
  index: 3,
  chapter: 1,
  stage: 3,
  title: 'Garden Party Zoomies',
  subtitle: 'Chapter 1-3 • Backyard Trampoline Park',
  theme: 'courtyard',
  backgroundKey: 'bg-courtyard',
  storyCardKey: 'card-courtyard',
  storyCaption: 'String lights twinkle overhead! Chain trampoline leaps and Zoomies dashes!',
  width: 2880,
  spawn: { x: 80, y: 222 },
  platforms: [
    { x: 0, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 176, y: 248, widthTiles: 1, kind: 'trampoline' },
    { x: 256, y: 154, widthTiles: 5, kind: 'floating' },
    { x: 448, y: 118, widthTiles: 4, kind: 'floating' },

    { x: 352, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 736, y: 260, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 896, y: 240, widthTiles: 1, kind: 'trampoline' },
    { x: 960, y: 136, widthTiles: 5, kind: 'floating' },

    // Mid-level patio checkpoint
    { x: 1088, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1472, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1568, y: 164, widthTiles: 5, kind: 'floating' },
    { x: 1680, y: 248, widthTiles: 1, kind: 'trampoline' },
    { x: 1792, y: 126, widthTiles: 6, kind: 'floating' },

    { x: 1856, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 2208, y: 260, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 2368, y: 240, widthTiles: 1, kind: 'trampoline' },
    { x: 2496, y: 146, widthTiles: 4, kind: 'floating' },
    { x: 2560, y: 268, widthTiles: 10, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 256, widthTiles: 3, dangerSign: true },
    { x: 640, widthTiles: 3, dangerSign: false },
    { x: 992, widthTiles: 3, dangerSign: true },
    { x: 1376, widthTiles: 3, dangerSign: false },
    { x: 1760, widthTiles: 3, dangerSign: true },
    { x: 2112, widthTiles: 3, dangerSign: false },
    { x: 2464, widthTiles: 3, dangerSign: true },
  ],
  leafPiles: [],
  crates: [
    { id: 'l3-cr1', x: 520, y: 252, reward: 'bone' },
    { id: 'l3-cr2', x: 1600, y: 252, reward: 'bone' },
    { id: 'l3-cr3', x: 2300, y: 244, reward: 'heart-cushion' },
  ],
  bones: [
    { x: 288, y: 122 }, { x: 336, y: 122 }, { x: 472, y: 86 }, { x: 520, y: 86 },
    { x: 420, y: 232 }, { x: 470, y: 232 }, { x: 780, y: 224 }, { x: 830, y: 224 },
    { x: 996, y: 104 }, { x: 1044, y: 104 }, { x: 1520, y: 232 }, { x: 1608, y: 132 },
    { x: 1656, y: 132 }, { x: 1832, y: 94 }, { x: 1880, y: 94 }, { x: 1928, y: 94 },
    { x: 1950, y: 232 }, { x: 2000, y: 232 }, { x: 2260, y: 224 }, { x: 2536, y: 114 },
    { x: 2630, y: 232 }, { x: 2680, y: 232 },
  ],
  diamonds: [
    { id: 'l3-d1', x: 512, y: 76 },
    { id: 'l3-d2', x: 1888, y: 82 },
    { id: 'l3-d3', x: 2560, y: 104 },
  ],
  heartTreats: [{ x: 1044, y: 104 }, { x: 2020, y: 232 }],
  checkpoints: [
    { id: 'l3-cp1', x: 1184, y: 268, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l3-e1', type: 'cat', x: 480, y: 268, patrolMinX: 380, patrolMaxX: 610 },
    { id: 'l3-e2', type: 'squirrel', x: 800, y: 260, patrolMinX: 752, patrolMaxX: 870 },
    { id: 'l3-e3', type: 'crow', x: 1020, y: 92, patrolMinX: 900, patrolMaxX: 1120, dropItem: 'bone' },
    { id: 'l3-e4', type: 'cat', x: 1550, y: 268, patrolMinX: 1490, patrolMaxX: 1660 },
    { id: 'l3-e5', type: 'mushroom', x: 1960, y: 268, patrolMinX: 1880, patrolMaxX: 2080 },
    { id: 'l3-e6', type: 'squirrel', x: 2280, y: 260, patrolMinX: 2224, patrolMaxX: 2350 },
    { id: 'l3-e7', type: 'cat', x: 2660, y: 268, patrolMinX: 2580, patrolMaxX: 2740 },
  ],
  decorations: [
    { key: 'prop-wildflower', x: 96, y: 261 },
    { key: 'prop-wildflower', x: 400, y: 261 },
    { key: 'prop-wildflower', x: 1128, y: 261 },
    { key: 'prop-wildflower', x: 1900, y: 261 },
    { key: 'prop-wildflower', x: 2610, y: 261 },
  ],
  goal: { x: 2780, y: 268 },
};

export const LEVEL_1_4_PINE_RIDGE: LevelData = {
  id: 'pine-ridge-canopy',
  index: 4,
  chapter: 1,
  stage: 4,
  title: 'Pine Ridge Canopy',
  subtitle: 'Chapter 1 Finale • High Timber Trail',
  theme: 'forest',
  backgroundKey: 'bg-forest',
  storyCardKey: 'card-pine-forest',
  storyCaption: 'Climb the towering pine canopy and dash past mischievous squirrels & crows!',
  width: 3000,
  spawn: { x: 80, y: 222 },
  platforms: [
    { x: 0, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 192, y: 180, widthTiles: 4, kind: 'floating' },
    { x: 352, y: 124, widthTiles: 5, kind: 'floating' },

    { x: 384, y: 260, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 736, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 832, y: 174, widthTiles: 5, kind: 'floating' },
    { x: 1024, y: 120, widthTiles: 4, kind: 'floating' },

    // Mid-forest checkpoint glade
    { x: 1120, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1504, y: 256, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 1600, y: 162, widthTiles: 4, kind: 'floating' },
    { x: 1792, y: 124, widthTiles: 5, kind: 'floating' },

    { x: 1856, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 2240, y: 256, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 2336, y: 156, widthTiles: 5, kind: 'floating' },
    { x: 2592, y: 268, widthTiles: 13, kind: 'solid', fillToBottom: true },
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
  leafPiles: [],
  crates: [
    { id: 'l4-cr1', x: 860, y: 252, reward: 'bone' },
    { id: 'l4-cr2', x: 2000, y: 252, reward: 'heart-cushion' },
  ],
  bones: [
    { x: 224, y: 148 }, { x: 272, y: 148 }, { x: 392, y: 92 }, { x: 440, y: 92 },
    { x: 460, y: 224 }, { x: 510, y: 224 }, { x: 880, y: 142 }, { x: 928, y: 142 },
    { x: 1056, y: 88 }, { x: 1104, y: 88 }, { x: 1560, y: 220 }, { x: 1640, y: 130 },
    { x: 1840, y: 92 }, { x: 1888, y: 92 }, { x: 1940, y: 232 }, { x: 2040, y: 232 },
    { x: 2384, y: 124 }, { x: 2432, y: 124 }, { x: 2680, y: 232 }, { x: 2730, y: 232 },
  ],
  diamonds: [
    { id: 'l4-d1', x: 448, y: 80 },
    { id: 'l4-d2', x: 1872, y: 80 },
  ],
  heartTreats: [{ x: 1088, y: 88 }, { x: 2420, y: 124 }],
  checkpoints: [
    { id: 'l4-cp1', x: 1220, y: 268, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l4-e1', type: 'mushroom', x: 480, y: 260, patrolMinX: 400, patrolMaxX: 610 },
    { id: 'l4-e2', type: 'squirrel', x: 896, y: 174, patrolMinX: 848, patrolMaxX: 968 },
    { id: 'l4-e3', type: 'crow', x: 960, y: 88, patrolMinX: 860, patrolMaxX: 1080, dropItem: 'bone' },
    { id: 'l4-e4', type: 'mushroom', x: 1580, y: 256, patrolMinX: 1520, patrolMaxX: 1730 },
    { id: 'l4-e5', type: 'squirrel', x: 1960, y: 268, patrolMinX: 1880, patrolMaxX: 2100 },
    { id: 'l4-e6', type: 'crow', x: 2280, y: 96, patrolMinX: 2140, patrolMaxX: 2460, dropItem: 'diamond', diamondId: 'l4-d3' },
    { id: 'l4-e7', type: 'cat', x: 2700, y: 268, patrolMinX: 2620, patrolMaxX: 2820 },
  ],
  decorations: [
    { key: 'prop-wildflower', x: 120, y: 261 },
    { key: 'prop-wildflower', x: 448, y: 253 },
    { key: 'prop-wildflower', x: 1170, y: 261 },
    { key: 'prop-wildflower', x: 1910, y: 261 },
    { key: 'prop-wildflower', x: 2650, y: 261 },
  ],
  goal: { x: 2890, y: 268 },
};
