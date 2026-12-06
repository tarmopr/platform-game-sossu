import Phaser from 'phaser';
import { IMAGE_ASSETS, SPRITESHEET_ASSETS } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH, PIXEL_FONT } from '../config';

/**
 * BootScene preloads all 2x HD (1280x720) spritesheets, images, backdrops,
 * and comic story panels, then registers Sõssu's smooth multi-frame animations.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public preload(): void {
    const cx = GAME_WIDTH / 2;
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

    for (const asset of IMAGE_ASSETS) {
      this.load.image(asset.key, asset.path);
    }
  }

  public create(): void {
    this.registerAnimations();
    this.scene.start('TitleScene');
  }

  private registerAnimations(): void {
    if (!this.anims.exists('sossu-idle')) {
      this.anims.create({
        key: 'sossu-idle',
        frames: this.anims.generateFrameNumbers('sossu-action-sheet', { start: 0, end: 1 }),
        frameRate: 2.6,
        repeat: -1,
      });
    }

    if (!this.anims.exists('sossu-run')) {
      this.anims.create({
        key: 'sossu-run',
        frames: this.anims.generateFrameNumbers('sossu-run-sheet', { start: 0, end: 3 }),
        frameRate: 11,
        repeat: -1,
      });
    }

    if (!this.anims.exists('sossu-jump')) {
      this.anims.create({
        key: 'sossu-jump',
        frames: [{ key: 'sossu-action-sheet', frame: 2 }],
        frameRate: 1,
      });
    }

    if (!this.anims.exists('sossu-fall')) {
      this.anims.create({
        key: 'sossu-fall',
        frames: [{ key: 'sossu-run-sheet', frame: 3 }],
        frameRate: 1,
      });
    }

    if (!this.anims.exists('sossu-boof')) {
      this.anims.create({
        key: 'sossu-boof',
        frames: [{ key: 'sossu-action-sheet', frame: 3 }],
        frameRate: 1,
      });
    }
  }
}
