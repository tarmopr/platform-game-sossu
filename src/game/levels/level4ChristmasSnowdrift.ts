import type { LevelData } from './types';

/**
 * Level 4 — Christmas Snowdrift
 * Inspired by Sõssu's real Nordic snow photo!
 * Sparkling Aurora Borealis sky, fairy-lit garden fences, decorated spruce trees,
 * slippery glacier ice bridges, bouncy deep snowbank springs, Zoomies-smashable
 * gift crates, Frost-Spiky Ice Shrooms (Zoomies-only!), Rolling Snowball Gremlins,
 * Peppermint Candy Canes (instant Zoomies refill), Sõssu's Shaggy Pink Heart Cushion
 * shield, a Friendly Winter Husky Puppy, and the towering 3-phase Snowman Boss:
 * KING FROSTY-BUMP!
 */
export const LEVEL_4_CHRISTMAS_SNOWDRIFT: LevelData = {
  id: 'christmas-snowdrift',
  index: 4,
  title: 'Christmas Snowdrift',
  subtitle: 'World 4 • Aurora Borealis & King Frosty-Bump',
  theme: 'winter',
  backgroundKey: 'bg-winter',
  storyCardKey: 'card-winter-christmas',
  storyCaption:
    'Fresh Nordic snow! Use Zoomies to smash Frost-Spiky Shrooms, greet Husky friends & topple King Frosty-Bump!',
  width: 3200,
  spawn: { x: 84, y: 220 },
  platforms: [
    // Opening fairy-lit snowy yard + upper spruce perch
    { x: 0, y: 268, widthTiles: 9, kind: 'solid', fillToBottom: true },
    { x: 160, y: 174, widthTiles: 4, kind: 'floating' },
    { x: 112, y: 248, widthTiles: 1, kind: 'snowbank-spring' },

    // First Slippery Glacier Ice Bridge over icy creek!
    { x: 352, y: 256, widthTiles: 5, kind: 'ice' },

    // Frost-Spiky Shroom & Zoomies Gift-Crate Plaza (teaches Zoomies Smash!)
    { x: 576, y: 264, widthTiles: 10, kind: 'solid', fillToBottom: true },
    { x: 704, y: 164, widthTiles: 4, kind: 'floating' },

    // Stepped glacier ledges + snowbank launch to Diamond #1
    { x: 960, y: 240, widthTiles: 4, kind: 'ice' },
    { x: 1120, y: 204, widthTiles: 4, kind: 'floating' },
    { x: 1024, y: 220, widthTiles: 1, kind: 'snowbank-spring' },

    // Mid-level Cozy Husky Checkpoint Meadow
    { x: 1312, y: 268, widthTiles: 10, kind: 'solid', fillToBottom: true },
    { x: 1472, y: 172, widthTiles: 4, kind: 'floating' },

    // Rolling Snowball Slopes & Candy-Cane Chain-Dash Runway (clean >=64px water pits — never un-fallable!)
    { x: 1696, y: 252, widthTiles: 5, kind: 'ice' },
    { x: 1920, y: 220, widthTiles: 5, kind: 'solid', fillToBottom: true },
    { x: 2144, y: 260, widthTiles: 7, kind: 'solid', fillToBottom: true },
    { x: 2240, y: 156, widthTiles: 4, kind: 'floating' },
    { x: 2192, y: 240, widthTiles: 1, kind: 'snowbank-spring' },

    // KING FROSTY-BUMP Giant Snowman Boss Courtyard + Cozy Christmas Finish
    { x: 2432, y: 268, widthTiles: 24, kind: 'solid', fillToBottom: true },
    { x: 2544, y: 176, widthTiles: 3, kind: 'ice' },
    { x: 2800, y: 176, widthTiles: 3, kind: 'ice' },
  ],
  waters: [
    { x: 288, widthTiles: 9, dangerSign: true },
    { x: 896, widthTiles: 13, dangerSign: false },
    { x: 1632, widthTiles: 9, dangerSign: true },
    { x: 2080, widthTiles: 2, dangerSign: false },
    { x: 2368, widthTiles: 2, dangerSign: true },
  ],
  leafPiles: [],
  crates: [
    { id: 'l4-c1', x: 640, y: 248, reward: 'candy-cane' },
    { id: 'l4-c2', x: 840, y: 248, reward: 'diamond', diamondId: 'l4-d1' },
    { id: 'l4-c3', x: 1520, y: 252, reward: 'heart-cushion' },
    { id: 'l4-c4', x: 2048, y: 204, reward: 'candy-cane' },
  ],
  bones: [
    { x: 192, y: 144 },
    { x: 224, y: 144 },
    { x: 256, y: 144 },
    { x: 384, y: 224 },
    { x: 432, y: 212 },
    { x: 480, y: 224 },
    { x: 736, y: 134 },
    { x: 768, y: 134 },
    { x: 800, y: 134 },
    { x: 992, y: 208 },
    { x: 1040, y: 160 },
    { x: 1152, y: 174 },
    { x: 1184, y: 174 },
    { x: 1728, y: 218 },
    { x: 1776, y: 218 },
    { x: 1824, y: 218 },
    { x: 1968, y: 188 },
    { x: 2000, y: 188 },
    { x: 2272, y: 126 },
    { x: 2304, y: 126 },
    { x: 2576, y: 144 },
    { x: 2832, y: 144 },
  ],
  diamonds: [
    // Diamond #1 is hidden inside crate l4-c2 (or collectable on smash) -> let's place #1 high above snowbank launch, #2 inside high spruce canopy, #3 guarded by Winter Crow!
    { id: 'l4-d2', x: 1184, y: 132 },
    { id: 'l4-d3', x: 2288, y: 112 },
  ],
  heartTreats: [
    { x: 1400, y: 236 },
    { x: 2480, y: 236 },
  ],
  candyCanes: [
    { x: 592, y: 232 },
    { x: 1712, y: 216 },
    { x: 2672, y: 232 },
  ],
  heartCushions: [
    { x: 752, y: 132 },
    { x: 2592, y: 144 },
  ],
  checkpoints: [
    { id: 'l4-cp1', x: 1376, y: 268, friendlyDog: true, friendlyDogType: 'husky' },
  ],
  enemies: [
    // Frost-Spiky Ice Shrooms (Zoomies-only!)
    { id: 'l4-e1', type: 'frost-shroom', x: 720, y: 264, patrolMinX: 660, patrolMaxX: 810 },
    { id: 'l4-e2', type: 'snowball', x: 432, y: 256, patrolMinX: 364, patrolMaxX: 500 },
    { id: 'l4-e3', type: 'crow', x: 960, y: 126, patrolMinX: 880, patrolMaxX: 1100, dropItem: 'bone' },
    { id: 'l4-e4', type: 'cat', x: 1500, y: 172, patrolMinX: 1476, patrolMaxX: 1592 },
    { id: 'l4-e5', type: 'snowball', x: 1770, y: 252, patrolMinX: 1704, patrolMaxX: 1840 },
    { id: 'l4-e6', type: 'frost-shroom', x: 1980, y: 220, patrolMinX: 1932, patrolMaxX: 2060 },
    { id: 'l4-e7', type: 'frost-shroom', x: 2260, y: 260, patrolMinX: 2210, patrolMaxX: 2348 },
    { id: 'l4-e8', type: 'crow', x: 2180, y: 112, patrolMinX: 2080, patrolMaxX: 2320, dropItem: 'bone' },
    // KING FROSTY-BUMP — Giant 3-Phase Snowman Boss!
    {
      id: 'l4-boss',
      type: 'boss-snowman',
      x: 2760,
      y: 268,
      patrolMinX: 2500,
      patrolMaxX: 2960,
    },
  ],
  decorations: [
    { key: 'prop-fairy-fence', x: 48, y: 268 },
    { key: 'prop-christmas-tree', x: 240, y: 268 },
    { key: 'prop-fairy-fence', x: 608, y: 264 },
    { key: 'prop-christmas-tree', x: 864, y: 264 },
    { key: 'prop-fairy-fence', x: 1336, y: 268 },
    { key: 'prop-christmas-tree', x: 1580, y: 268 },
    { key: 'prop-christmas-tree', x: 1960, y: 220 },
    { key: 'prop-fairy-fence', x: 2472, y: 268 },
    { key: 'prop-christmas-tree', x: 3040, y: 268 },
  ],
  goal: { x: 3112, y: 268 },
};
