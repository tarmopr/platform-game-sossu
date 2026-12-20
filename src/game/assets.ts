export interface AssetEntry {
  key: string;
  path: string;
}

export interface SpriteSheetEntry extends AssetEntry {
  frameWidth: number;
  frameHeight: number;
}

export const SPRITESHEET_ASSETS: readonly SpriteSheetEntry[] = [
  // Sõssu uniform-scale 128x116 animation roster
  {
    key: 'sossu-run-sheet',
    path: 'assets/sprites/sossu-run-sheet.png',
    frameWidth: 128,
    frameHeight: 116,
  },
  {
    key: 'sossu-action-sheet',
    path: 'assets/sprites/sossu-action-sheet.png',
    frameWidth: 128,
    frameHeight: 116,
  },
  {
    key: 'sossu-states-sheet',
    path: 'assets/sprites/sossu-states-sheet.png',
    frameWidth: 128,
    frameHeight: 116,
  },
  {
    key: 'sossu-sit-sheet',
    path: 'assets/sprites/sossu-sit-sheet.png',
    frameWidth: 128,
    frameHeight: 116,
  },
  {
    key: 'sossu-lounge-sheet',
    path: 'assets/sprites/sossu-lounge-sheet.png',
    frameWidth: 128,
    frameHeight: 116,
  },
  {
    key: 'sossu-sleep-sheet',
    path: 'assets/sprites/sossu-sleep-sheet.png',
    frameWidth: 128,
    frameHeight: 116,
  },

  // Character-specific 4-frame enemy & friendly dog NPC animation sheets
  {
    key: 'enemy-mushroom-sheet',
    path: 'assets/sprites/enemy-mushroom-sheet.png',
    frameWidth: 68,
    frameHeight: 68,
  },
  {
    key: 'enemy-squirrel-sheet',
    path: 'assets/sprites/enemy-squirrel-sheet.png',
    frameWidth: 80,
    frameHeight: 76,
  },
  {
    key: 'enemy-crow-sheet',
    path: 'assets/sprites/enemy-crow-sheet.png',
    frameWidth: 80,
    frameHeight: 72,
  },
  {
    key: 'enemy-cat-sheet',
    path: 'assets/sprites/enemy-cat-sheet.png',
    frameWidth: 88,
    frameHeight: 76,
  },
  {
    key: 'npc-dog-sheet',
    path: 'assets/sprites/npc-dog-sheet.png',
    frameWidth: 88,
    frameHeight: 76,
  },
  {
    key: 'enemy-robovac-sheet',
    path: 'assets/sprites/enemy-robovac-sheet.png',
    frameWidth: 80,
    frameHeight: 60,
  },
  {
    key: 'boss-robovac-sheet',
    path: 'assets/sprites/boss-robovac-sheet.png',
    frameWidth: 136,
    frameHeight: 84,
  },
  {
    key: 'enemy-frost-shroom-sheet',
    path: 'assets/sprites/enemy-frost-shroom-sheet.png',
    frameWidth: 76,
    frameHeight: 84,
  },
  {
    key: 'enemy-snowball-sheet',
    path: 'assets/sprites/enemy-snowball-sheet.png',
    frameWidth: 64,
    frameHeight: 64,
  },
  {
    key: 'npc-husky-sheet',
    path: 'assets/sprites/npc-husky-sheet.png',
    frameWidth: 92,
    frameHeight: 80,
  },
  {
    key: 'boss-snowman-sheet',
    path: 'assets/sprites/boss-snowman-sheet.png',
    frameWidth: 144,
    frameHeight: 168,
  },

  // Animated 4-frame collectible sheets
  {
    key: 'item-bone-sheet',
    path: 'assets/items/bone-sheet.png',
    frameWidth: 48,
    frameHeight: 40,
  },
  {
    key: 'item-diamond-sheet',
    path: 'assets/items/diamond-sheet.png',
    frameWidth: 44,
    frameHeight: 40,
  },
  {
    key: 'item-heart-treat-sheet',
    path: 'assets/items/heart-treat-sheet.png',
    frameWidth: 32,
    frameHeight: 28,
  },
  {
    key: 'item-candy-cane-sheet',
    path: 'assets/items/candy-cane-sheet.png',
    frameWidth: 40,
    frameHeight: 48,
  },
  {
    key: 'item-pink-heart-cushion-sheet',
    path: 'assets/items/pink-heart-cushion-sheet.png',
    frameWidth: 52,
    frameHeight: 48,
  },
] as const;

export const IMAGE_ASSETS: readonly AssetEntry[] = [
  { key: 'sossu-heart-victory', path: 'assets/sprites/sossu-heart-victory.png' },
  { key: 'enemy-chestnut', path: 'assets/sprites/enemy-chestnut.png' },

  // Seamless 64x64 HD tiles & special platforms
  { key: 'tile-forest-top', path: 'assets/tiles/tile-forest-top.png' },
  { key: 'tile-forest-dirt', path: 'assets/tiles/tile-forest-dirt.png' },
  { key: 'tile-autumn-top', path: 'assets/tiles/tile-autumn-top.png' },
  { key: 'tile-autumn-dirt', path: 'assets/tiles/tile-autumn-dirt.png' },
  { key: 'tile-living-wood', path: 'assets/tiles/tile-living-wood.png' },
  { key: 'tile-living-carpet', path: 'assets/tiles/tile-living-carpet.png' },
  { key: 'tile-sofa-cushion', path: 'assets/tiles/tile-sofa-cushion.png' },
  { key: 'tile-water', path: 'assets/tiles/tile-water.png' },
  { key: 'tile-snow-top', path: 'assets/tiles/snow-top.png' },
  { key: 'tile-snow-fill', path: 'assets/tiles/snow-fill.png' },
  { key: 'tile-ice-top', path: 'assets/tiles/ice-top.png' },
  { key: 'tile-courtyard-top', path: 'assets/tiles/tile-courtyard-top.png' },
  { key: 'tile-courtyard-fill', path: 'assets/tiles/tile-courtyard-fill.png' },
  { key: 'tile-bog-top', path: 'assets/tiles/tile-bog-top.png' },
  { key: 'tile-bog-fill', path: 'assets/tiles/tile-bog-fill.png' },

  // Static collectibles (HUD icons) & projectiles
  { key: 'item-bone', path: 'assets/items/bone.png' },
  { key: 'item-diamond', path: 'assets/items/diamond.png' },
  { key: 'item-heart-treat', path: 'assets/items/heart-treat.png' },
  { key: 'proj-acorn', path: 'assets/items/acorn.png' },
  { key: 'proj-yarn', path: 'assets/items/yarn-ball.png' },

  // Props (2x HD)
  { key: 'prop-danger-sign', path: 'assets/props/danger-sign.png' },
  { key: 'prop-leaf-pile', path: 'assets/props/leaf-pile.png' },
  { key: 'prop-checkpoint', path: 'assets/props/checkpoint-doghouse.png' },
  { key: 'prop-goal-bed', path: 'assets/props/goal-bed.png' },
  { key: 'prop-wildflower', path: 'assets/props/wildflower.png' },
  { key: 'prop-fairy-fence', path: 'assets/props/fairy-fence.png' },
  { key: 'prop-christmas-tree', path: 'assets/props/christmas-tree.png' },
  { key: 'prop-snowbank-spring', path: 'assets/props/snowbank-spring.png' },
  { key: 'prop-snow-crate', path: 'assets/props/snow-crate.png' },
  { key: 'prop-trampoline', path: 'assets/props/trampoline.png' },
  { key: 'prop-blueberry-bush', path: 'assets/props/blueberry-bush.png' },
  { key: 'prop-potted-plant', path: 'assets/props/potted-plant.png' },
  { key: 'prop-yarn-basket', path: 'assets/props/yarn-basket.png' },
  { key: 'prop-floor-lamp', path: 'assets/props/floor-lamp.png' },
  { key: 'prop-throw-pillow', path: 'assets/props/throw-pillow.png' },

  // UI & Particles (2x HD)
  { key: 'ui-portrait-sossu', path: 'assets/ui/portrait-sossu.png' },
  { key: 'ui-heart-full', path: 'assets/ui/heart-full.png' },
  { key: 'ui-heart-empty', path: 'assets/ui/heart-empty.png' },
  { key: 'particle-dust', path: 'assets/ui/particle-dust.png' },
  { key: 'particle-sparkle', path: 'assets/ui/particle-sparkle.png' },
  { key: 'particle-leaf', path: 'assets/ui/particle-leaf.png' },
  { key: 'particle-splash', path: 'assets/ui/particle-splash.png' },
  { key: 'particle-snowflake', path: 'assets/particles/snowflake.png' },
  { key: 'particle-firefly', path: 'assets/particles/firefly.png' },

  // Seamless 720p HD Parallax Backgrounds (2560x720) & Rotating Hero Title Slides
  { key: 'bg-forest', path: 'assets/bg/bg-forest.png' },
  { key: 'bg-courtyard', path: 'assets/bg/bg-courtyard.png' },
  { key: 'bg-autumn', path: 'assets/bg/bg-autumn.png' },
  { key: 'bg-bog', path: 'assets/bg/bg-bog.png' },
  { key: 'bg-living-room', path: 'assets/bg/bg-living-room.png' },
  { key: 'bg-winter', path: 'assets/bg/bg-winter.png' },
  { key: 'title-hero', path: 'assets/bg/title-hero.png' },
  { key: 'title-slide-courtyard', path: 'assets/bg/title-slide-courtyard.png' },
  { key: 'title-slide-bog', path: 'assets/bg/title-slide-bog.png' },
  { key: 'title-slide-autumn', path: 'assets/bg/title-slide-autumn.png' },
  { key: 'title-slide-living', path: 'assets/bg/title-slide-living.png' },
  { key: 'title-slide-winter', path: 'assets/bg/title-slide-winter.png' },

  // Crisp HD Story Cards (real-Sõssu themed illustrations!)
  { key: 'card-sinking-carpet', path: 'assets/story/card-sinking-carpet.png' },
  { key: 'card-submerged-leaves', path: 'assets/story/card-submerged-leaves.png' },
  { key: 'card-tv-critic', path: 'assets/story/card-tv-critic.png' },
  { key: 'card-pine-forest', path: 'assets/story/card-pine-forest.png' },
  { key: 'card-autumn-world', path: 'assets/story/card-autumn-world.png' },
  { key: 'card-living-room', path: 'assets/story/card-living-room.png' },
  { key: 'card-winter-christmas', path: 'assets/story/card-winter-christmas.png' },
  { key: 'card-courtyard', path: 'assets/story/card-courtyard.png' },
  { key: 'card-nordic-bog', path: 'assets/story/card-nordic-bog.png' },
] as const;
