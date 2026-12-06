import Phaser from 'phaser';
import { IMAGE_ASSETS } from '../assets';
import { GAME_HEIGHT, GAME_WIDTH, PIXEL_FONT } from '../config';

/**
 * BootScene preloads all HD pixel-art sprites, tilesets, backgrounds, HUD graphics,
 * and comic story panels with a crisp loading bar before launching the game.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public preload(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add
      .text(cx, cy - 26, "LOADING SÕSSU'S ADVENTURE...", {
        fontFamily: PIXEL_FONT,
        fontSize: '10px',
        color: '#fff2b2',
      })
      .setOrigin(0.5);

    this.add.rectangle(cx, cy + 4, 244, 16, 0x0b1024).setStrokeStyle(2, 0xe8f0ff);
    const bar = this.add.rectangle(cx - 118, cy + 4, 0, 10, 0x56f09f).setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      bar.width = Math.round(236 * value);
    });

    for (const asset of IMAGE_ASSETS) {
      this.load.image(asset.key, asset.path);
    }
  }

  public create(): void {
    this.scene.start('PlayScene', { levelIndex: 1 });
  }
}
