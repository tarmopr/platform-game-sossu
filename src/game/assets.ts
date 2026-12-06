export interface AssetEntry {
  key: string;
  path: string;
}

export const IMAGE_ASSETS: readonly AssetEntry[] = [
  // Sõssu hero poses
  { key: 'sossu-idle', path: 'assets/sprites/sossu-idle.png' },
  { key: 'sossu-run', path: 'assets/sprites/sossu-run.png' },
  { key: 'sossu-jump', path: 'assets/sprites/sossu-jump.png' },
  { key: 'sossu-boof', path: 'assets/sprites/sossu-boof.png' },

  // Enemies, critters & friendly dog NPC
  { key: 'enemy-mushroom', path: 'assets/sprites/enemy-mushroom.png' },
  { key: 'enemy-squirrel', path: 'assets/sprites/enemy-squirrel.png' },
  { key: 'enemy-crow', path: 'assets/sprites/enemy-crow.png' },
  { key: 'enemy-cat', path: 'assets/sprites/enemy-cat.png' },
  { key: 'npc-dog', path: 'assets/sprites/npc-dog.png' },
  { key: 'enemy-robovac', path: 'assets/sprites/enemy-robovac.png' },
  { key: 'enemy-chestnut', path: 'assets/sprites/enemy-chestnut.png' },
  { key: 'boss-robovac', path: 'assets/sprites/boss-robovac.png' },

  // Seamless 32x32 tiles & special platforms
  { key: 'tile-forest-top', path: 'assets/tiles/tile-forest-top.png' },
  { key: 'tile-forest-dirt', path: 'assets/tiles/tile-forest-dirt.png' },
  { key: 'tile-autumn-top', path: 'assets/tiles/tile-autumn-top.png' },
  { key: 'tile-autumn-dirt', path: 'assets/tiles/tile-autumn-dirt.png' },
  { key: 'tile-living-wood', path: 'assets/tiles/tile-living-wood.png' },
  { key: 'tile-living-carpet', path: 'assets/tiles/tile-living-carpet.png' },
  { key: 'tile-sofa-cushion', path: 'assets/tiles/tile-sofa-cushion.png' },
  { key: 'tile-water', path: 'assets/tiles/tile-water.png' },

  // Collectibles & projectiles
  { key: 'item-bone', path: 'assets/items/bone.png' },
  { key: 'item-diamond', path: 'assets/items/diamond.png' },
  { key: 'item-heart-treat', path: 'assets/items/heart-treat.png' },
  { key: 'proj-acorn', path: 'assets/items/acorn.png' },
  { key: 'proj-yarn', path: 'assets/items/yarn-ball.png' },

  // Props
  { key: 'prop-danger-sign', path: 'assets/props/danger-sign.png' },
  { key: 'prop-leaf-pile', path: 'assets/props/leaf-pile.png' },
  { key: 'prop-checkpoint', path: 'assets/props/checkpoint-doghouse.png' },
  { key: 'prop-goal-bed', path: 'assets/props/goal-bed.png' },
  { key: 'prop-wildflower', path: 'assets/props/wildflower.png' },

  // UI & Particles
  { key: 'ui-portrait-sossu', path: 'assets/ui/portrait-sossu.png' },
  { key: 'ui-heart-full', path: 'assets/ui/heart-full.png' },
  { key: 'ui-heart-empty', path: 'assets/ui/heart-empty.png' },
  { key: 'particle-dust', path: 'assets/ui/particle-dust.png' },
  { key: 'particle-sparkle', path: 'assets/ui/particle-sparkle.png' },
  { key: 'particle-leaf', path: 'assets/ui/particle-leaf.png' },
  { key: 'particle-splash', path: 'assets/ui/particle-splash.png' },

  // Parallax Backgrounds (640x360)
  { key: 'bg-forest', path: 'assets/bg/bg-forest.png' },
  { key: 'bg-autumn', path: 'assets/bg/bg-autumn.png' },
  { key: 'bg-living-room', path: 'assets/bg/bg-living-room.png' },

  // Comic Story Cards
  { key: 'card-sinking-carpet', path: 'assets/story/card-sinking-carpet.png' },
  { key: 'card-submerged-leaves', path: 'assets/story/card-submerged-leaves.png' },
  { key: 'card-tv-critic', path: 'assets/story/card-tv-critic.png' },
] as const;
