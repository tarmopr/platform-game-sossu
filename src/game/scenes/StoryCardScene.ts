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
 * Comic Story Card transition screen styled after docs/references/vignettes-story.jpg:
 * Deep-navy starry/hearted backdrop framing the user's pixel comic panels
 * ("The TV Critic", "Submerged in Leaves", "The Sinking Carpet") before each world.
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
    for (const hx of [28, 612]) {
      this.add.image(hx, 26, 'ui-heart-full').setScale(0.95);
    }
    for (const sx of [62, 578]) {
      this.add.image(sx, 26, 'particle-sparkle').setScale(1.2);
    }
    for (const hy of [100, 162, 224]) {
      this.add.image(62, hy, hy === 162 ? 'ui-heart-full' : 'particle-sparkle').setAlpha(0.85);
      this.add.image(578, hy, hy === 162 ? 'ui-heart-full' : 'particle-sparkle').setAlpha(0.85);
    }

    // World heading
    this.add
      .text(GAME_WIDTH / 2, 26, `WORLD ${level.index} — ${level.title.toUpperCase()}`, {
        fontFamily: PIXEL_FONT,
        fontSize: '10px',
        color: '#ffe869',
        stroke: '#0d1329',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    // Framed comic art panel
    this.add
      .rectangle(GAME_WIDTH / 2, 162, 214, 214, 0x0d1329)
      .setStrokeStyle(3, 0xe8f0ff);
    this.add.image(GAME_WIDTH / 2, 162, level.storyCardKey).setDisplaySize(204, 204);

    // Caption below panel
    this.add
      .text(GAME_WIDTH / 2, 292, level.storyCaption, {
        fontFamily: PIXEL_FONT,
        fontSize: '7px',
        color: '#f2f7ff',
        align: 'center',
        wordWrap: { width: 540 },
        lineSpacing: 6,
      })
      .setOrigin(0.5);

    // Pulsing continue prompt
    const prompt = this.add
      .text(GAME_WIDTH / 2, 336, 'PRESS SPACE / CLICK TO START →', {
        fontFamily: PIXEL_FONT,
        fontSize: '8px',
        color: '#56f09f',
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
