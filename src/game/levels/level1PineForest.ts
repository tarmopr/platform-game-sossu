import type { LevelData } from './types';

/**
 * Level 1 — Pine Forest Run
 * Opening vista closely mirrors docs/references/gameplay-mockup.jpg:
 * stepped grassy cliff, squirrel guarding a Blue Diamond & golden bone,
 * water gap with "Danger" sign & airborne glowing bone, and a Grumpy Mushroom
 * patrolling the right ledge.
 */
export const LEVEL_1_PINE_FOREST: LevelData = {
  id: 'pine-forest',
  index: 1,
  title: 'Pine Forest Run',
  subtitle: 'World 1 • Lush Mountains & Wildflowers',
  theme: 'forest',
  backgroundKey: 'bg-forest',
  storyCardKey: 'card-pine-forest',
  storyCaption:
    'Sõssu bounded along the mossy forest log, spotted a shiny bone, and set off with zoomies ready!',
  width: 2880,
  spawn: { x: 88, y: 218 },
  platforms: [
    // Opening mockup vista: left stepped cliff + elevated squirrel ledge
    { x: 0, y: 264, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 0, y: 176, widthTiles: 5, kind: 'floating' },

    // Right landing cliff (with grumpy mushroom) + stepped upper hill (cleanly joined — no narrow 1-tile seam!)
    { x: 384, y: 256, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 576, y: 216, widthTiles: 6, kind: 'solid', fillToBottom: true },

    // Rolling pine glade & floating ledges
    { x: 768, y: 272, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 896, y: 184, widthTiles: 4, kind: 'floating' },
    { x: 1088, y: 240, widthTiles: 7, kind: 'solid', fillToBottom: true },

    // Mid-level Checkpoint Meadow (with Friendly Trail Dog NPC!)
    { x: 1312, y: 264, widthTiles: 9, kind: 'solid', fillToBottom: true },

    // Zoomies Water Chasm & High Canopy Secret Branch
    { x: 1728, y: 256, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 1632, y: 156, widthTiles: 4, kind: 'floating' },
    { x: 1984, y: 224, widthTiles: 5, kind: 'floating' },
    { x: 2048, y: 288, widthTiles: 7, kind: 'solid', fillToBottom: true },

    // Secret cliff overlooking lower trail (Blue Diamond #3)
    { x: 2208, y: 140, widthTiles: 4, kind: 'floating' },

    // Final stomp gauntlet & Cozy Goal Clearing
    { x: 2336, y: 264, widthTiles: 17, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 288, widthTiles: 3, dangerSign: true },
    { x: 1024, widthTiles: 2, dangerSign: true },
    { x: 1600, widthTiles: 4, dangerSign: true },
    { x: 2272, widthTiles: 2, dangerSign: true },
  ],
  leafPiles: [],
  crates: [
    // Starter crate so new players discover Zoomies crate-smashing right in Level 1-1!
    { id: 'l1-cr1', x: 520, y: 248, reward: 'bone' },
  ],
  bones: [
    // Opening mockup golden bone near squirrel & floating over water gap
    { x: 112, y: 138 },
    { x: 336, y: 184 },
    { x: 364, y: 168 },
    { x: 448, y: 220 },
    { x: 484, y: 220 },
    { x: 620, y: 178 },
    { x: 656, y: 178 },
    { x: 692, y: 178 },
    // Glade arc
    { x: 820, y: 234 },
    { x: 856, y: 234 },
    { x: 932, y: 148 },
    { x: 968, y: 148 },
    { x: 1054, y: 188 },
    { x: 1152, y: 204 },
    { x: 1192, y: 204 },
    // Checkpoint greeting bones
    { x: 1380, y: 228 },
    { x: 1420, y: 228 },
    // Zoomies chasm arc
    { x: 1630, y: 202 },
    { x: 1666, y: 186 },
    { x: 1702, y: 202 },
    { x: 1810, y: 218 },
    { x: 1850, y: 218 },
    { x: 2040, y: 188 },
    { x: 2080, y: 188 },
    // Finale trail
    { x: 2420, y: 226 },
    { x: 2460, y: 226 },
    { x: 2540, y: 226 },
    { x: 2620, y: 226 },
    { x: 2660, y: 226 },
  ],
  diamonds: [
    // Diamond 1: Upper-left squirrel ledge (directly from gameplay-mockup.jpg!)
    { id: 'l1-d1', x: 64, y: 136 },
    // Diamond 2: Guarded by Cheeky Crow above the Zoomies canopy branch
    { id: 'l1-d2', x: 1696, y: 116 },
    // Diamond 3: Hidden high secret cliff near the end (triggers Sõssu's curiosity head-tilt!)
    { id: 'l1-d3', x: 2272, y: 102 },
  ],
  heartTreats: [
    { x: 996, y: 148 },
    { x: 2120, y: 248 },
  ],
  checkpoints: [
    { id: 'l1-cp1', x: 1468, y: 264, friendlyDog: true },
  ],
  enemies: [
    // Opening mockup squirrel & grumpy mushroom
    {
      id: 'l1-sq1',
      type: 'squirrel',
      x: 140,
      y: 156,
      patrolMinX: 72,
      patrolMaxX: 148,
    },
    {
      id: 'l1-mush1',
      type: 'mushroom',
      x: 500,
      y: 238,
      patrolMinX: 404,
      patrolMaxX: 556,
    },
    // Mid forest critters + first Cheeky Crow carrying a shiny bone
    {
      id: 'l1-mush2',
      type: 'mushroom',
      x: 880,
      y: 254,
      patrolMinX: 786,
      patrolMaxX: 990,
    },
    {
      id: 'l1-crow1',
      type: 'crow',
      x: 960,
      y: 118,
      patrolMinX: 880,
      patrolMaxX: 1040,
      dropItem: 'bone',
    },
    {
      id: 'l1-sq2',
      type: 'squirrel',
      x: 1180,
      y: 222,
      patrolMinX: 1108,
      patrolMaxX: 1252,
    },
    // Second half: crow near canopy, mushrooms & squirrel before goal
    {
      id: 'l1-crow2',
      type: 'crow',
      x: 1790,
      y: 152,
      patrolMinX: 1720,
      patrolMaxX: 1920,
      dropItem: 'bone',
    },
    {
      id: 'l1-mush3',
      type: 'mushroom',
      x: 1840,
      y: 238,
      patrolMinX: 1748,
      patrolMaxX: 1924,
    },
    {
      id: 'l1-mush4',
      type: 'mushroom',
      x: 2490,
      y: 246,
      patrolMinX: 2370,
      patrolMaxX: 2580,
    },
    {
      id: 'l1-sq3',
      type: 'squirrel',
      x: 2630,
      y: 246,
      patrolMinX: 2560,
      patrolMaxX: 2690,
    },
  ],
  decorations: [
    { key: 'prop-wildflower', x: 52, y: 258 },
    { key: 'prop-wildflower', x: 188, y: 258 },
    { key: 'prop-wildflower', x: 432, y: 250 },
    { key: 'prop-wildflower', x: 544, y: 250 },
    { key: 'prop-wildflower', x: 816, y: 266 },
    { key: 'prop-wildflower', x: 1364, y: 258 },
    { key: 'prop-wildflower', x: 1770, y: 250 },
    { key: 'prop-wildflower', x: 2400, y: 258 },
  ],
  goal: { x: 2776, y: 264 },
};
