import type { LevelData } from './types';

/**
 * Level 3 — Living Room & The Sinking Carpet
 * Inspired by "The Sinking Carpet" & "The TV Critic" vignettes:
 * cozy twilight home interior, sagging Persian rug platforms, bouncy sofa cushions,
 * mischievous yarn-tossing house cats, zooming Robo-Vacuums, and the 3-hit
 * Mega Robo-Vac finale before Sõssu curls up on her cozy rug!
 */
export const LEVEL_3_LIVING_ROOM: LevelData = {
  id: 'living-room',
  index: 3,
  title: 'The Sinking Carpet',
  subtitle: 'World 3 • Cozy Living Room Finale',
  theme: 'living',
  backgroundKey: 'bg-living-room',
  storyCardKey: 'card-living-room',
  storyCaption:
    'Grab the shaggy pink heart cushion, cross the sinking carpets, and scold Mega Robo-Vac!',
  width: 3200,
  spawn: { x: 80, y: 224 },
  platforms: [
    // Entry hallway oak floorboards + upper bookshelf
    { x: 0, y: 272, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 160, y: 172, widthTiles: 5, kind: 'floating' },
    { x: 128, y: 252, widthTiles: 1, kind: 'sofa-cushion' },

    // First Sinking Carpet gauntlet over floor drop
    { x: 304, y: 248, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 416, y: 228, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 528, y: 248, widthTiles: 2, kind: 'sinking-carpet' },

    // Coffee table & sofa island + high bookshelf secret (Diamond #1)
    { x: 640, y: 272, widthTiles: 8, kind: 'solid', fillToBottom: true },
    { x: 752, y: 252, widthTiles: 1, kind: 'sofa-cushion' },
    { x: 704, y: 132, widthTiles: 5, kind: 'floating' },

    // Robo-Vac hallway + bouncy sofa leap
    { x: 960, y: 264, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 1088, y: 176, widthTiles: 4, kind: 'floating' },

    // Mid-level Checkpoint Cozy Den (with Friendly House Dog NPC!)
    { x: 1312, y: 272, widthTiles: 8, kind: 'solid', fillToBottom: true },

    // Double Sinking Carpet + Sofa Cushion Vault (Diamond #2 on upper shelf!)
    { x: 1632, y: 248, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 1744, y: 220, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 1856, y: 264, widthTiles: 6, kind: 'solid', fillToBottom: true },
    { x: 1936, y: 244, widthTiles: 1, kind: 'sofa-cushion' },
    { x: 1888, y: 124, widthTiles: 5, kind: 'floating' },

    // Pre-boss sinking carpet sprint (Diamond #3 hovering high!)
    { x: 2112, y: 240, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 2224, y: 216, widthTiles: 2, kind: 'sinking-carpet' },
    { x: 2336, y: 240, widthTiles: 2, kind: 'sinking-carpet' },

    // Finale Living Room Arena — Mega Robo-Vac + Cozy Nap Bed!
    { x: 2464, y: 272, widthTiles: 23, kind: 'solid', fillToBottom: true },
    { x: 2592, y: 180, widthTiles: 4, kind: 'floating' },
    { x: 2848, y: 180, widthTiles: 4, kind: 'floating' },
  ],
  waters: [],
  leafPiles: [],
  bones: [
    { x: 180, y: 136 },
    { x: 220, y: 136 },
    { x: 260, y: 136 },
    { x: 336, y: 212 },
    { x: 448, y: 192 },
    { x: 560, y: 212 },
    { x: 690, y: 236 },
    { x: 730, y: 236 },
    { x: 1010, y: 228 },
    { x: 1050, y: 228 },
    { x: 1128, y: 140 },
    { x: 1168, y: 140 },
    { x: 1380, y: 236 },
    { x: 1420, y: 236 },
    { x: 1664, y: 212 },
    { x: 1776, y: 184 },
    { x: 1900, y: 228 },
    { x: 2144, y: 204 },
    { x: 2256, y: 180 },
    { x: 2368, y: 204 },
    // Arena boost bones
    { x: 2624, y: 144 },
    { x: 2664, y: 144 },
    { x: 2880, y: 144 },
    { x: 2920, y: 144 },
  ],
  diamonds: [
    // Diamond #1: High living room bookshelf reached via sofa cushion bounce
    { id: 'l3-d1', x: 784, y: 94 },
    // Diamond #2: Upper bookshelf after second sinking-carpet span
    { id: 'l3-d2', x: 1968, y: 86 },
    // Diamond #3: High above the pre-boss sinking carpet sprint
    { id: 'l3-d3', x: 2256, y: 126 },
  ],
  heartTreats: [
    { x: 1148, y: 140 },
    { x: 2512, y: 234 },
  ],
  checkpoints: [
    { id: 'l3-cp1', x: 1456, y: 272, friendlyDog: true },
  ],
  enemies: [
    // Mischievous House Cat tossing yarn from the first bookshelf
    {
      id: 'l3-cat1',
      type: 'cat',
      x: 240,
      y: 150,
      patrolMinX: 176,
      patrolMaxX: 296,
    },
    // Zooming Robo-Vac #1 on the coffee-table island
    {
      id: 'l3-vac1',
      type: 'robovac',
      x: 820,
      y: 254,
      patrolMinX: 672,
      patrolMaxX: 876,
    },
    // Robo-Vac #2 & House Cat #2 in the hallway
    {
      id: 'l3-vac2',
      type: 'robovac',
      x: 1120,
      y: 246,
      patrolMinX: 984,
      patrolMaxX: 1220,
    },
    {
      id: 'l3-cat2',
      type: 'cat',
      x: 1150,
      y: 154,
      patrolMinX: 1104,
      patrolMaxX: 1196,
    },
    // Robo-Vac #3 before final carpet run
    {
      id: 'l3-vac3',
      type: 'robovac',
      x: 1960,
      y: 246,
      patrolMinX: 1876,
      patrolMaxX: 2024,
    },
    // FINALE MINI-BOSS — Mega Robo-Vac (3 HP: Boof! to stun, then stomp top button!)
    {
      id: 'l3-boss',
      type: 'mega-robovac',
      x: 2820,
      y: 248,
      patrolMinX: 2550,
      patrolMaxX: 2980,
    },
  ],
  decorations: [
    { key: 'prop-potted-plant', x: 108, y: 272 },
    { key: 'prop-floor-lamp', x: 560, y: 272 },
    { key: 'prop-yarn-basket', x: 1180, y: 272 },
    { key: 'prop-throw-pillow', x: 1840, y: 272 },
    { key: 'prop-floor-lamp', x: 2440, y: 272 },
    { key: 'prop-potted-plant', x: 2940, y: 272 },
  ],
  goal: { x: 3090, y: 272 },
};
