import type { LevelData } from './types';

/**
 * Chapter 3 (Stages 3-1, 3-2, 3-3): Cozy Nordic Living Room Showdown
 * (Stage 3-4 is LEVEL_3_LIVING_ROOM featuring the Mega Robo-Vac Boss!)
 */

export const LEVEL_3_1_SINKING_CARPET: LevelData = {
  id: 'living-room-carpets',
  index: 9,
  chapter: 3,
  stage: 1,
  title: 'The Sinking Carpet',
  subtitle: 'Chapter 3-1 • Cozy Nordic Home',
  theme: 'living',
  backgroundKey: 'bg-living-room',
  storyCardKey: 'card-living-room',
  storyCaption: 'Watch your step on the magic Persian carpets — keep bouncing before they sink!',
  width: 2680,
  spawn: { x: 72, y: 222 },
  platforms: [
    { x: 0, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 152, y: 246, widthTiles: 1, kind: 'sofa-cushion' },
    { x: 224, y: 162, widthTiles: 4, kind: 'floating' },

    // Sinking carpet crossing #1
    { x: 320, y: 244, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 464, y: 224, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 608, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },

    // Bookshelf sofa-cushion vault
    { x: 784, y: 246, widthTiles: 1, kind: 'sofa-cushion' },
    { x: 864, y: 140, widthTiles: 5, kind: 'floating' },

    // Checkpoint rug hallway
    { x: 1024, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1376, y: 244, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 1536, y: 220, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 1696, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1856, y: 156, widthTiles: 4, kind: 'floating' },

    { x: 2048, y: 236, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 2208, y: 268, widthTiles: 15, kind: 'solid', fillToBottom: true },
  ],
  waters: [],
  leafPiles: [],
  crates: [{ id: 'l9-cr1', x: 1780, y: 252, reward: 'bone' }],
  bones: [
    { x: 256, y: 130 }, { x: 304, y: 130 }, { x: 352, y: 208 }, { x: 496, y: 188 },
    { x: 672, y: 232 }, { x: 720, y: 232 }, { x: 904, y: 108 }, { x: 952, y: 108 },
    { x: 1408, y: 208 }, { x: 1568, y: 184 }, { x: 1752, y: 232 }, { x: 1888, y: 124 },
    { x: 1936, y: 124 }, { x: 2080, y: 200 }, { x: 2290, y: 232 }, { x: 2340, y: 232 },
    { x: 2390, y: 232 },
  ],
  diamonds: [
    { id: 'l9-d1', x: 960, y: 94 },
    { id: 'l9-d2', x: 1568, y: 148 },
    { id: 'l9-d3', x: 1936, y: 108 },
  ],
  heartTreats: [{ x: 1220, y: 232 }],
  heartCushions: [{ x: 740, y: 232 }],
  checkpoints: [
    { id: 'l9-cp1', x: 1120, y: 268, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l9-e1', type: 'cat', x: 272, y: 162, patrolMinX: 232, patrolMaxX: 336 },
    { id: 'l9-e2', type: 'robovac', x: 688, y: 268, patrolMinX: 624, patrolMaxX: 860 },
    { id: 'l9-e3', type: 'robovac', x: 1780, y: 268, patrolMinX: 1712, patrolMaxX: 1952 },
    { id: 'l9-e4', type: 'cat', x: 2340, y: 268, patrolMinX: 2240, patrolMaxX: 2480 },
  ],
  decorations: [
    { key: 'prop-potted-plant', x: 112, y: 268 },
    { key: 'prop-floor-lamp', x: 664, y: 268 },
    { key: 'prop-yarn-basket', x: 1168, y: 268 },
    { key: 'prop-throw-pillow', x: 1848, y: 268 },
    { key: 'prop-potted-plant', x: 2300, y: 268 },
  ],
  goal: { x: 2560, y: 268 },
};

export const LEVEL_3_2_SOFA_ACROBATICS: LevelData = {
  id: 'sofa-cushion-acrobatics',
  index: 10,
  chapter: 3,
  stage: 2,
  title: 'Sofa Cushion Acrobatics',
  subtitle: 'Chapter 3-2 • Living Room High Shelves',
  theme: 'living',
  backgroundKey: 'bg-living-room',
  storyCardKey: 'card-living-room',
  storyCaption: 'Boing from velvet cushions onto high oak bookshelves while dodging Robo-Vacs!',
  width: 2880,
  spawn: { x: 72, y: 222 },
  platforms: [
    { x: 0, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 168, y: 246, widthTiles: 1, kind: 'sofa-cushion' },
    { x: 256, y: 146, widthTiles: 5, kind: 'floating' },
    { x: 464, y: 116, widthTiles: 4, kind: 'floating' },

    { x: 352, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 672, y: 240, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 832, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 992, y: 246, widthTiles: 1, kind: 'sofa-cushion' },
    { x: 1088, y: 144, widthTiles: 4, kind: 'floating' },

    // Checkpoint floor
    { x: 1216, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 1536, y: 242, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 1696, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 1848, y: 246, widthTiles: 1, kind: 'sofa-cushion' },
    { x: 1952, y: 132, widthTiles: 5, kind: 'floating' },

    { x: 2112, y: 236, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 2272, y: 212, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 2432, y: 268, widthTiles: 14, kind: 'solid', fillToBottom: true },
  ],
  waters: [],
  leafPiles: [],
  crates: [
    { id: 'l10-cr1', x: 912, y: 252, reward: 'bone' },
    { id: 'l10-cr2', x: 1792, y: 252, reward: 'heart-cushion' },
  ],
  bones: [
    { x: 288, y: 114 }, { x: 336, y: 114 }, { x: 496, y: 84 }, { x: 544, y: 84 },
    { x: 420, y: 232 }, { x: 704, y: 204 }, { x: 896, y: 232 }, { x: 1120, y: 112 },
    { x: 1168, y: 112 }, { x: 1568, y: 206 }, { x: 1744, y: 232 }, { x: 1992, y: 100 },
    { x: 2040, y: 100 }, { x: 2144, y: 200 }, { x: 2304, y: 176 }, { x: 2512, y: 232 },
    { x: 2560, y: 232 }, { x: 2608, y: 232 },
  ],
  diamonds: [
    { id: 'l10-d1', x: 528, y: 72 },
    { id: 'l10-d2', x: 1152, y: 98 },
    { id: 'l10-d3', x: 2040, y: 86 },
  ],
  heartTreats: [{ x: 1568, y: 174 }],
  checkpoints: [
    { id: 'l10-cp1', x: 1312, y: 268, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l10-e1', type: 'robovac', x: 448, y: 268, patrolMinX: 368, patrolMaxX: 580 },
    { id: 'l10-e2', type: 'cat', x: 320, y: 146, patrolMinX: 272, patrolMaxX: 400 },
    { id: 'l10-e3', type: 'robovac', x: 928, y: 268, patrolMinX: 848, patrolMaxX: 1060 },
    { id: 'l10-e4', type: 'robovac', x: 1760, y: 268, patrolMinX: 1712, patrolMaxX: 1920 },
    { id: 'l10-e5', type: 'cat', x: 2016, y: 132, patrolMinX: 1968, patrolMaxX: 2096 },
    { id: 'l10-e6', type: 'robovac', x: 2560, y: 268, patrolMinX: 2456, patrolMaxX: 2690 },
  ],
  decorations: [
    { key: 'prop-floor-lamp', x: 104, y: 268 },
    { key: 'prop-throw-pillow', x: 460, y: 268 },
    { key: 'prop-potted-plant', x: 880, y: 268 },
    { key: 'prop-yarn-basket', x: 1320, y: 268 },
    { key: 'prop-floor-lamp', x: 1744, y: 268 },
    { key: 'prop-throw-pillow', x: 2496, y: 268 },
  ],
  goal: { x: 2770, y: 268 },
};

export const LEVEL_3_3_ROBOVAC_BLITZ: LevelData = {
  id: 'robovac-hallway-blitz',
  index: 11,
  chapter: 3,
  stage: 3,
  title: 'Robo-Vac Hallway Blitz',
  subtitle: 'Chapter 3-3 • Carpet Gauntlet',
  theme: 'living',
  backgroundKey: 'bg-living-room',
  storyCardKey: 'card-living-room',
  storyCaption: 'Zoomies right through the Robo-Vac patrol and leap the triple Persian carpets!',
  width: 3000,
  spawn: { x: 72, y: 222 },
  platforms: [
    { x: 0, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 320, y: 244, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 480, y: 220, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 640, y: 244, widthTiles: 2, kind: 'sinking-carpet' },

    { x: 800, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 960, y: 160, widthTiles: 5, kind: 'floating' },
    { x: 1184, y: 268, widthTiles: 8, kind: 'solid', fillToBottom: true },

    { x: 1504, y: 240, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 1664, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1840, y: 246, widthTiles: 1, kind: 'sofa-cushion' },
    { x: 1952, y: 136, widthTiles: 5, kind: 'floating' },

    { x: 2112, y: 244, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 2272, y: 216, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 2432, y: 268, widthTiles: 17, kind: 'solid', fillToBottom: true },
  ],
  waters: [],
  leafPiles: [],
  crates: [
    { id: 'l11-cr1', x: 920, y: 252, reward: 'bone' },
    { id: 'l11-cr2', x: 1760, y: 252, reward: 'heart-cushion' },
    { id: 'l11-cr3', x: 2560, y: 252, reward: 'bone' },
  ],
  bones: [
    { x: 352, y: 208 }, { x: 512, y: 184 }, { x: 672, y: 208 }, { x: 864, y: 232 },
    { x: 996, y: 128 }, { x: 1044, y: 128 }, { x: 1536, y: 204 }, { x: 1712, y: 232 },
    { x: 1992, y: 104 }, { x: 2040, y: 104 }, { x: 2144, y: 208 }, { x: 2304, y: 180 },
    { x: 2496, y: 232 }, { x: 2624, y: 232 }, { x: 2672, y: 232 }, { x: 2720, y: 232 },
  ],
  diamonds: [
    { id: 'l11-d1', x: 512, y: 144 },
    { id: 'l11-d2', x: 1044, y: 112 },
    { id: 'l11-d3', x: 2040, y: 92 },
  ],
  heartTreats: [{ x: 1340, y: 232 }],
  heartCushions: [{ x: 1000, y: 120 }],
  checkpoints: [
    { id: 'l11-cp1', x: 1264, y: 268, friendlyDog: true, friendlyDogType: 'golden' },
  ],
  enemies: [
    { id: 'l11-e1', type: 'robovac', x: 880, y: 268, patrolMinX: 816, patrolMaxX: 1060 },
    { id: 'l11-e2', type: 'cat', x: 1024, y: 160, patrolMinX: 976, patrolMaxX: 1104 },
    { id: 'l11-e3', type: 'robovac', x: 1744, y: 268, patrolMinX: 1680, patrolMaxX: 1920 },
    { id: 'l11-e4', type: 'cat', x: 2016, y: 136, patrolMinX: 1968, patrolMaxX: 2096 },
    { id: 'l11-e5', type: 'robovac', x: 2520, y: 268, patrolMinX: 2456, patrolMaxX: 2640 },
    { id: 'l11-e6', type: 'robovac', x: 2700, y: 268, patrolMinX: 2600, patrolMaxX: 2820 },
  ],
  decorations: [
    { key: 'prop-yarn-basket', x: 120, y: 268 },
    { key: 'prop-potted-plant', x: 680, y: 268 },
    { key: 'prop-floor-lamp', x: 1240, y: 268 },
    { key: 'prop-throw-pillow', x: 1880, y: 268 },
    { key: 'prop-potted-plant', x: 2580, y: 268 },
  ],
  goal: { x: 2890, y: 268 },
};
