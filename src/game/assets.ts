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
] as const;

export const IMAGE_ASSETS: readonly AssetEntry[] = [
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

  // UI & Particles (2x HD)
  { key: 'ui-portrait-sossu', path: 'assets/ui/portrait-sossu.png' },
  { key: 'ui-heart-full', path: 'assets/ui/heart-full.png' },
  { key: 'ui-heart-empty', path: 'assets/ui/heart-empty.png' },
  { key: 'particle-dust', path: 'assets/ui/particle-dust.png' },
  { key: 'particle-sparkle', path: 'assets/ui/particle-sparkle.png' },
  { key: 'particle-leaf', path: 'assets/ui/particle-leaf.png' },
  { key: 'particle-splash', path: 'assets/ui/particle-splash.png' },

  // Seamless 720p HD Parallax Backgrounds (2560x720)
  { key: 'bg-forest', path: 'assets/bg/bg-forest.png' },
  { key: 'bg-autumn', path: 'assets/bg/bg-autumn.png' },
  { key: 'bg-living-room', path: 'assets/bg/bg-living-room.png' },

  // Crisp 400x400 Comic Story Cards
  { key: 'card-sinking-carpet', path: 'assets/story/card-sinking-carpet.png' },
  { key: 'card-submerged-leaves', path: 'assets/story/card-submerged-leaves.png' },
  { key: 'card-tv-critic', path: 'assets/story/card-tv-critic.png' },
] as const;
