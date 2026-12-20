export type LevelTheme = 'forest' | 'courtyard' | 'autumn' | 'bog' | 'living' | 'winter';

export type PlatformKind =
  | 'solid'
  | 'floating'
  | 'sinking-carpet'
  | 'sofa-cushion'
  | 'ice'
  | 'snowbank-spring'
  | 'trampoline';

export type EnemyType =
  | 'mushroom'
  | 'squirrel'
  | 'crow'
  | 'cat'
  | 'chestnut'
  | 'robovac'
  | 'mega-robovac'
  | 'frost-shroom'
  | 'snowball'
  | 'boss-snowman';

export interface PlatformDef {
  x: number; // left edge in px (logical 640x360 coordinates, scaled 2x to native HD)
  y: number; // top surface in px
  widthTiles: number;
  kind?: PlatformKind;
  fillToBottom?: boolean;
}

export interface WaterHazardDef {
  x: number;
  widthTiles: number;
  dangerSign?: boolean;
}

export interface LeafPileDef {
  id: string;
  x: number;
  y: number;
  kind: 'loot' | 'spring';
  reward?: 'bone' | 'diamond' | 'heart';
  diamondId?: string;
}

export interface CrateDef {
  id: string;
  x: number;
  y: number;
  reward?: 'bone' | 'diamond' | 'heart-cushion' | 'candy-cane';
  diamondId?: string;
}

export interface CollectibleDef {
  x: number;
  y: number;
}

export interface DiamondDef {
  id: string;
  x: number;
  y: number;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  friendlyDog?: boolean;
  friendlyDogType?: 'golden' | 'husky';
}

export interface EnemyDef {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  dropItem?: 'bone' | 'diamond';
  diamondId?: string;
}

export interface DecorationDef {
  key:
    | 'prop-wildflower'
    | 'prop-fairy-fence'
    | 'prop-christmas-tree'
    | 'prop-blueberry-bush'
    | 'prop-potted-plant'
    | 'prop-yarn-basket'
    | 'prop-floor-lamp'
    | 'prop-throw-pillow';
  x: number;
  y: number;
}

export interface LevelData {
  id: string;
  index: number;
  chapter?: 1 | 2 | 3 | 4 | 5;
  stage?: 1 | 2 | 3 | 4;
  isBossLevel?: boolean;
  title: string;
  subtitle: string;
  theme: LevelTheme;
  backgroundKey:
    | 'bg-forest'
    | 'bg-courtyard'
    | 'bg-autumn'
    | 'bg-bog'
    | 'bg-living-room'
    | 'bg-winter';
  storyCardKey:
    | 'card-tv-critic'
    | 'card-submerged-leaves'
    | 'card-sinking-carpet'
    | 'card-pine-forest'
    | 'card-courtyard'
    | 'card-autumn-world'
    | 'card-nordic-bog'
    | 'card-living-room'
    | 'card-winter-christmas';
  storyCaption: string;
  width: number;
  spawn: { x: number; y: number };
  platforms: PlatformDef[];
  waters: WaterHazardDef[];
  leafPiles: LeafPileDef[];
  crates?: CrateDef[];
  bones: CollectibleDef[];
  diamonds: DiamondDef[];
  heartTreats: CollectibleDef[];
  candyCanes?: CollectibleDef[];
  heartCushions?: CollectibleDef[];
  checkpoints: CheckpointDef[];
  enemies: EnemyDef[];
  decorations: DecorationDef[];
  goal: { x: number; y: number };
}
