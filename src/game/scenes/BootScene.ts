import Phaser from 'phaser';
import { IMAGE_ASSETS, SPRITESHEET_ASSETS } from '../assets';
import { GAME_HEIGHT, GAME_VERSION, PIXEL_FONT } from '../config';

/**
 * BootScene preloads all 2x HD (720p adaptive widescreen) spritesheets, images, backdrops,
 * and comic story panels, then registers smooth multi-frame animations for
 * Sõssu (stand, sit, sleep, walk, run, jump-up, fall-down, boof) and every critter/NPC.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public preload(): void {
    const cx = this.scale.width / 2;
    const cy = GAME_HEIGHT / 2;

    this.add
      .text(cx, cy - 50, "LOADING SÕSSU'S ADVENTURE...", {
        fontFamily: PIXEL_FONT,
        fontSize: '20px',
        color: '#fff2b2',
        resolution: 2,
      })
      .setOrigin(0.5);

    this.add.rectangle(cx, cy + 8, 488, 32, 0x0b1024).setStrokeStyle(4, 0xe8f0ff);
    const bar = this.add.rectangle(cx - 236, cy + 8, 0, 20, 0x56f09f).setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      bar.width = Math.round(472 * value);
    });

    for (const sheet of SPRITESHEET_ASSETS) {
      this.load.spritesheet(sheet.key, sheet.path, {
        frameWidth: sheet.frameWidth,
        frameHeight: sheet.frameHeight,
      });
    }

    // Prioritize core gameplay sprites/tiles/props + Title Hero + Chapter 1 so mobile first load is fast!
    // Remaining HD biome backdrops, rotating title slides & story cards lazy-load quietly on TitleScene.
    const deferredPrefixes = ['bg-', 'title-slide-', 'card-'];
    const eagerKeys = new Set(['bg-forest', 'card-pine-forest', 'card-courtyard']);
    for (const asset of IMAGE_ASSETS) {
      const isDeferred =
        deferredPrefixes.some((p) => asset.key.startsWith(p)) && !eagerKeys.has(asset.key);
      if (!isDeferred) {
        this.load.image(asset.key, `${asset.path}?v=${GAME_VERSION}`);
      }
    }
  }

  public create(): void {
    this.registerAnimations();
    this.scene.start('TitleScene');
  }

  private registerAnimations(): void {
    // --- Sõssu Hero Animations ---
    this.ensureAnim('sossu-idle', {
      frames: this.anims.generateFrameNumbers('sossu-action-sheet', { start: 0, end: 1 }),
      frameRate: 2.2,
      repeat: -1,
    });

    this.ensureAnim('sossu-sit', {
      frames: this.anims.generateFrameNumbers('sossu-sit-sheet', { start: 0, end: 3 }),
      frameRate: 4.5,
      repeat: -1,
    });

    this.ensureAnim('sossu-lounge', {
      frames: this.anims.generateFrameNumbers('sossu-lounge-sheet', { start: 0, end: 3 }),
      frameRate: 2.8,
      repeat: -1,
    });

    this.ensureAnim('sossu-sleep', {
      frames: this.anims.generateFrameNumbers('sossu-sleep-sheet', { start: 0, end: 3 }),
      frameRate: 2.0,
      repeat: -1,
    });

    this.ensureAnim('sossu-zoomies', {
      frames: [{ key: 'sossu-action-sheet', frame: 2 }],
      frameRate: 1,
    });

    // Natural 4-paw walking cycle when starting to move
    this.ensureAnim('sossu-walk', {
      frames: [
        { key: 'sossu-action-sheet', frame: 0 },
        { key: 'sossu-run-sheet', frame: 0 },
        { key: 'sossu-action-sheet', frame: 1 },
        { key: 'sossu-run-sheet', frame: 3 },
      ],
      frameRate: 6.5,
      repeat: -1,
    });

    // Energetic 4-frame gallop cycle at full running speed
    this.ensureAnim('sossu-run', {
      frames: this.anims.generateFrameNumbers('sossu-run-sheet', { start: 0, end: 3 }),
      frameRate: 8.5,
      repeat: -1,
    });

    // Distinct upward leap vs. downward landing poses
    this.ensureAnim('sossu-jump-up', {
      frames: [{ key: 'sossu-states-sheet', frame: 2 }],
      frameRate: 1,
    });

    this.ensureAnim('sossu-fall-down', {
      frames: [{ key: 'sossu-states-sheet', frame: 3 }],
      frameRate: 1,
    });

    this.ensureAnim('sossu-boof', {
      frames: [{ key: 'sossu-action-sheet', frame: 3 }],
      frameRate: 1,
    });

    // --- Character-Specific Enemy & Friendly Dog NPC Animations ---
    this.ensureAnim('enemy-mushroom-walk', {
      frames: this.anims.generateFrameNumbers('enemy-mushroom-sheet', { start: 0, end: 3 }),
      frameRate: 6.5,
      repeat: -1,
    });

    this.ensureAnim('enemy-squirrel-hop', {
      frames: this.anims.generateFrameNumbers('enemy-squirrel-sheet', { start: 0, end: 3 }),
      frameRate: 7.5,
      repeat: -1,
    });

    this.ensureAnim('enemy-crow-fly', {
      frames: this.anims.generateFrameNumbers('enemy-crow-sheet', { start: 0, end: 3 }),
      frameRate: 8.5,
      repeat: -1,
    });

    this.ensureAnim('enemy-cat-walk', {
      frames: this.anims.generateFrameNumbers('enemy-cat-sheet', { start: 0, end: 3 }),
      frameRate: 7,
      repeat: -1,
    });

    this.ensureAnim('npc-dog-wag', {
      frames: this.anims.generateFrameNumbers('npc-dog-sheet', { start: 0, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });

    this.ensureAnim('enemy-robovac-glide', {
      frames: this.anims.generateFrameNumbers('enemy-robovac-sheet', { start: 0, end: 3 }),
      frameRate: 8,
      repeat: -1,
    });

    this.ensureAnim('boss-robovac-glide', {
      frames: this.anims.generateFrameNumbers('boss-robovac-sheet', { start: 0, end: 3 }),
      frameRate: 9,
      repeat: -1,
    });

    this.ensureAnim('enemy-frost-shroom-walk', {
      frames: this.anims.generateFrameNumbers('enemy-frost-shroom-sheet', { start: 0, end: 3 }),
      frameRate: 6.5,
      repeat: -1,
    });

    this.ensureAnim('enemy-snowball-roll', {
      frames: this.anims.generateFrameNumbers('enemy-snowball-sheet', { start: 0, end: 3 }),
      frameRate: 10,
      repeat: -1,
    });

    this.ensureAnim('npc-husky-wag', {
      frames: this.anims.generateFrameNumbers('npc-husky-sheet', { start: 0, end: 3 }),
      frameRate: 6.5,
      repeat: -1,
    });

    this.ensureAnim('boss-snowman-stomp', {
      frames: this.anims.generateFrameNumbers('boss-snowman-sheet', { start: 0, end: 3 }),
      frameRate: 5.5,
      repeat: -1,
    });

    // --- Sparkling Animated Collectibles ---
    this.ensureAnim('item-bone-shine', {
      frames: this.anims.generateFrameNumbers('item-bone-sheet', { start: 0, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });

    this.ensureAnim('item-diamond-shine', {
      frames: this.anims.generateFrameNumbers('item-diamond-sheet', { start: 0, end: 3 }),
      frameRate: 6.5,
      repeat: -1,
    });

    this.ensureAnim('item-heart-pulse', {
      frames: this.anims.generateFrameNumbers('item-heart-treat-sheet', { start: 0, end: 3 }),
      frameRate: 5,
      repeat: -1,
    });

    this.ensureAnim('item-candy-cane-shine', {
      frames: this.anims.generateFrameNumbers('item-candy-cane-sheet', { start: 0, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });

    this.ensureAnim('item-pink-heart-pulse', {
      frames: this.anims.generateFrameNumbers('item-pink-heart-cushion-sheet', { start: 0, end: 3 }),
      frameRate: 5.5,
      repeat: -1,
    });
  }

  private ensureAnim(
    key: string,
    config: Omit<Phaser.Types.Animations.Animation, 'key'>,
  ): void {
    if (!this.anims.exists(key)) {
      this.anims.create({ key, ...config });
    }
  }
}
