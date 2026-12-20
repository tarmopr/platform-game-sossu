import type { LevelData } from './types';

/**
 * Level 2 — Submerged in Leaves
 * Inspired by the center comic vignette ("Submerged in Leaves", "! ♥"):
 * warm golden-hour autumn woods, drifting falling leaves, Boof!-interactive
 * loot leaf piles, springy leaf-pile launchers, mischievous fence cats,
 * swooping crows, and spiky chestnut rollers.
 */
export const LEVEL_2_AUTUMN_LEAVES: LevelData = {
  id: 'autumn-leaves',
  index: 2,
  title: 'Submerged in Leaves',
  subtitle: 'World 2 • Golden Autumn Woods',
  theme: 'autumn',
  backgroundKey: 'bg-autumn',
  storyCardKey: 'card-autumn-world',
  storyCaption: 'Leaves everywhere! Sõssu dives joyfully into crunchy autumn piles — "Woof! ♥"',
  width: 3040,
  spawn: { x: 80, y: 218 },
  platforms: [
    // Opening autumn trail + first loot leaf pile
    { x: 0, y: 264, widthTiles: 10, kind: 'solid', fillToBottom: true },
    { x: 224, y: 172, widthTiles: 4, kind: 'floating' },

    // Fence Cat chase terrace + springy leaf pile launch to upper canopy
    { x: 384, y: 256, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 544, y: 148, widthTiles: 5, kind: 'floating' },

    // Autumn brook & rolling chestnut ridges
    { x: 768, y: 272, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 1088, y: 240, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 1184, y: 144, widthTiles: 4, kind: 'floating' },

    // Mid-level Checkpoint Clearing (with Friendly Park Dog NPC!)
    { x: 1376, y: 264, widthTiles: 9, kind: 'solid', fillToBottom: true },

    // Wide Autumn Wind Gaps (Zoomies + springy leaf launchers!)
    { x: 1760, y: 264, widthTiles: 6, kind: 'solid', fillToBottom: true },
    { x: 1920, y: 164, widthTiles: 4, kind: 'floating' },
    { x: 2048, y: 248, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 2208, y: 132, widthTiles: 4, kind: 'floating' },

    // Final leaf-pile & cat-chase run to Goal Bed
    { x: 2368, y: 264, widthTiles: 21, kind: 'solid', fillToBottom: true },
  ],
  waters: [
    { x: 320, widthTiles: 2, dangerSign: true },
    { x: 672, widthTiles: 3, dangerSign: true },
    { x: 1024, widthTiles: 2, dangerSign: true },
    { x: 1664, widthTiles: 3, dangerSign: true },
    { x: 1952, widthTiles: 3, dangerSign: true },
    { x: 2272, widthTiles: 3, dangerSign: true },
  ],
  leafPiles: [
    // Loot pile #1: Boof! reveals hidden Blue Diamond #1
    { id: 'l2-lp1', x: 256, y: 264, kind: 'loot', reward: 'diamond', diamondId: 'l2-d1' },
    // Spring pile #1: launches Sõssu up to the canopy branch
    { id: 'l2-lp2', x: 520, y: 256, kind: 'spring' },
    // Loot pile #2: Boof! reveals Heart Treat
    { id: 'l2-lp3', x: 960, y: 272, kind: 'loot', reward: 'heart' },
    // Spring pile #2: launches across the wind chasm to high branch
    { id: 'l2-lp4', x: 1850, y: 264, kind: 'spring' },
    // Spring pile #3: launches up to hidden Blue Diamond #3 canopy ledge
    { id: 'l2-lp5', x: 2180, y: 248, kind: 'spring' },
    // Loot pile #3: bonus golden bone before goal
    { id: 'l2-lp6', x: 2560, y: 264, kind: 'loot', reward: 'bone' },
  ],
  bones: [
    { x: 160, y: 228 },
    { x: 196, y: 228 },
    { x: 272, y: 136 },
    { x: 308, y: 136 },
    { x: 440, y: 218 },
    { x: 480, y: 218 },
    { x: 590, y: 112 },
    { x: 630, y: 112 },
    { x: 670, y: 112 },
    { x: 830, y: 234 },
    { x: 870, y: 234 },
    { x: 1140, y: 204 },
    { x: 1220, y: 108 },
    { x: 1260, y: 108 },
    { x: 1440, y: 228 },
    { x: 1480, y: 228 },
    { x: 1700, y: 196 },
    { x: 1736, y: 182 },
    { x: 1960, y: 128 },
    { x: 2000, y: 128 },
    { x: 2100, y: 212 },
    { x: 2440, y: 226 },
    { x: 2480, y: 226 },
    { x: 2660, y: 226 },
    { x: 2740, y: 226 },
    { x: 2780, y: 226 },
  ],
  diamonds: [
    // Diamond #1 is hidden inside leaf pile l2-lp1 (Boof! to uncover!)
    // Diamond #2 is carried by Swooping Crow l2-crow1 (Boof! to make it drop!)
    // Diamond #3 sits high on the secret autumn canopy ledge
    { id: 'l2-d3', x: 2272, y: 94 },
  ],
  heartTreats: [
    { x: 650, y: 112 },
    { x: 2420, y: 226 },
  ],
  checkpoints: [
    { id: 'l2-cp1', x: 1528, y: 264, friendlyDog: true },
  ],
  enemies: [
    // Mischievous Fence Cat #1 — bark & chase!
    {
      id: 'l2-cat1',
      type: 'cat',
      x: 590,
      y: 234,
      patrolMinX: 430,
      patrolMaxX: 640,
    },
    // Spiky Chestnut Roller — Boof! to flip, then stomp!
    {
      id: 'l2-nut1',
      type: 'chestnut',
      x: 880,
      y: 254,
      patrolMinX: 790,
      patrolMaxX: 985,
    },
    // Swooping Cheeky Crow carrying Blue Diamond #2!
    {
      id: 'l2-crow1',
      type: 'crow',
      x: 1220,
      y: 102,
      patrolMinX: 1130,
      patrolMaxX: 1320,
      dropItem: 'diamond',
      diamondId: 'l2-d2',
    },
    {
      id: 'l2-sq1',
      type: 'squirrel',
      x: 1230,
      y: 220,
      patrolMinX: 1120,
      patrolMaxX: 1280,
    },
    {
      id: 'l2-crow2',
      type: 'crow',
      x: 1840,
      y: 124,
      patrolMinX: 1760,
      patrolMaxX: 1940,
      dropItem: 'bone',
    },
    {
      id: 'l2-nut2',
      type: 'chestnut',
      x: 2140,
      y: 230,
      patrolMinX: 2070,
      patrolMaxX: 2230,
    },
    // Final mischievous cat & chestnut before goal
    {
      id: 'l2-cat2',
      type: 'cat',
      x: 2500,
      y: 242,
      patrolMinX: 2410,
      patrolMaxX: 2640,
    },
    {
      id: 'l2-nut3',
      type: 'chestnut',
      x: 2720,
      y: 246,
      patrolMinX: 2620,
      patrolMaxX: 2820,
    },
  ],
  decorations: [
    { key: 'prop-blueberry-bush', x: 112, y: 256 },
    { key: 'prop-wildflower', x: 540, y: 256 },
    { key: 'prop-blueberry-bush', x: 1020, y: 256 },
    { key: 'prop-wildflower', x: 1620, y: 256 },
    { key: 'prop-blueberry-bush', x: 2420, y: 256 },
    { key: 'prop-wildflower', x: 2820, y: 256 },
  ],
  goal: { x: 2940, y: 264 },
};
