import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { GAME_WIDTH, PIXEL_FONT } from '../config';
import { getLevelByIndex } from '../levels';
import { touchControls } from '../ui/TouchControls';

export interface StoryCardInitData {
  levelIndex: number;
  carryScore?: number;
  carryBones?: number;
}

/**
 * Native 1280x720 HD Comic Story Card transition screen styled after
 * docs/references/vignettes-story.jpg.
 */
export class StoryCardScene extends Phaser.Scene {
  private initData!: StoryCardInitData;
  private proceeded = false;

  constructor() {
    super('StoryCardScene');
  }

  public init(data: StoryCardInitData): void {
    this.initData = data;
    this.proceeded = false;
  }

  public create(): void {
    if (this.scene.isActive('HudScene')) {
      this.scene.stop('HudScene');
    }
    touchControls.setGameplayActive(false);

    const level = getLevelByIndex(this.initData.levelIndex);
    this.cameras.main.setBackgroundColor('#192447');

    // Decorative hearts & stars framed strictly outside the centered title band
    for (const hx of [56, 1224]) {
      this.add.image(hx, 52, 'ui-heart-full');
    }
    for (const sx of [124, 1156]) {
      this.add.image(sx, 52, 'particle-sparkle').setScale(1.2);
    }
    for (const hy of [200, 324, 448]) {
      this.add.image(124, hy, hy === 324 ? 'ui-heart-full' : 'particle-sparkle').setAlpha(0.85);
      this.add.image(1156, hy, hy === 324 ? 'ui-heart-full' : 'particle-sparkle').setAlpha(0.85);
    }

    // Crisp World heading
    this.add
      .text(GAME_WIDTH / 2, 52, `WORLD ${level.index} — ${level.title.toUpperCase()}`, {
        fontFamily: PIXEL_FONT,
        fontSize: '20px',
        color: '#ffe869',
        stroke: '#0d1329',
        strokeThickness: 7,
        resolution: 2,
      })
      .setOrigin(0.5);

    // Framed 400x400 comic art panel
    this.add
      .rectangle(GAME_WIDTH / 2, 322, 416, 416, 0x0d1329)
      .setStrokeStyle(6, 0xe8f0ff);
    this.add.image(GAME_WIDTH / 2, 322, level.storyCardKey).setDisplaySize(400, 400);

    // Crisp caption below panel
    this.add
      .text(GAME_WIDTH / 2, 584, level.storyCaption, {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#f2f7ff',
        align: 'center',
        wordWrap: { width: 1060 },
        lineSpacing: 12,
        resolution: 2,
      })
      .setOrigin(0.5);

    // Pulsing continue prompt
    const prompt = this.add
      .text(GAME_WIDTH / 2, 672, 'PRESS SPACE / CLICK TO START →', {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#56f09f',
        resolution: 2,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: prompt,
      alpha: 0.35,
      duration: 550,
      yoyo: true,
      repeat: -1,
    });

    const proceed = () => {
      if (this.proceeded) return;
      this.proceeded = true;
      soundEngine.unlock();
      soundEngine.playSheltieBoof();
      this.scene.start('PlayScene', {
        levelIndex: this.initData.levelIndex,
        carryScore: this.initData.carryScore ?? 0,
        carryBones: this.initData.carryBones ?? 0,
      });
    };

    this.input.once('pointerdown', proceed);
    this.input.keyboard?.once('keydown-SPACE', proceed);
    this.input.keyboard?.once('keydown-ENTER', proceed);
  }
}
