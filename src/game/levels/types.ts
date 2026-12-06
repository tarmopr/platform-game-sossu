export type LevelTheme = 'forest' | 'autumn' | 'living';

export type PlatformKind = 'solid' | 'floating' | 'sinking-carpet' | 'sofa-cushion';

export type EnemyType =
  | 'mushroom'
  | 'squirrel'
  | 'crow'
  | 'cat'
  | 'chestnut'
  | 'robovac'
  | 'mega-robovac';

export interface PlatformDef {
  x: number; // left edge in px (multiple of 32 recommended)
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
  key: 'prop-wildflower';
  x: number;
  y: number;
}

export interface LevelData {
  id: 'pine-forest' | 'autumn-leaves' | 'living-room';
  index: 1 | 2 | 3;
  title: string;
  subtitle: string;
  theme: LevelTheme;
  backgroundKey: 'bg-forest' | 'bg-autumn' | 'bg-living-room';
  storyCardKey: 'card-tv-critic' | 'card-submerged-leaves' | 'card-sinking-carpet';
  storyCaption: string;
  width: number;
  spawn: { x: number; y: number };
  platforms: PlatformDef[];
  waters: WaterHazardDef[];
  leafPiles: LeafPileDef[];
  bones: CollectibleDef[];
  diamonds: DiamondDef[];
  heartTreats: CollectibleDef[];
  checkpoints: CheckpointDef[];
  enemies: EnemyDef[];
  decorations: DecorationDef[];
  goal: { x: number; y: number };
}
