import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { GAME_WIDTH, PIXEL_FONT } from '../config';
import { formatScore } from '../systems/GameState';
import { saveStore } from '../systems/SaveStore';
import { touchControls } from '../ui/TouchControls';

export interface VictoryInitData {
  totalScore: number;
  totalBones: number;
}

/**
 * Native 1280x720 HD Cozy Nap Victory screen celebrating completion of all 3 worlds.
 */
export class VictoryScene extends Phaser.Scene {
  private initData!: VictoryInitData;

  constructor() {
    super('VictoryScene');
  }

  public init(data?: VictoryInitData): void {
    this.initData = data ?? { totalScore: 0, totalBones: 0 };
  }

  public create(): void {
    if (this.scene.isActive('HudScene')) {
      this.scene.stop('HudScene');
    }
    touchControls.setGameplayActive(false);

    soundEngine.playBgm('victory');
    soundEngine.playLevelClear();
    this.cameras.main.setBackgroundColor('#192447');

    for (let i = 0; i < 8; i++) {
      this.add.image(84 + i * 160, 48, i % 2 === 0 ? 'ui-heart-full' : 'particle-sparkle');
    }

    this.add
      .text(GAME_WIDTH / 2, 108, 'COZY NAP ACHIEVED! ★', {
        fontFamily: PIXEL_FONT,
        fontSize: '30px',
        color: '#ffe869',
        stroke: '#0d1329',
        strokeThickness: 8,
        resolution: 2,
      })
      .setOrigin(0.5);

    this.add
      .rectangle(352, 380, 392, 392, 0x0d1329)
      .setStrokeStyle(6, 0xe8f0ff);
    this.add.image(352, 380, 'card-sinking-carpet').setDisplaySize(376, 376);

    const save = saveStore.get();
    const totalDiamonds = save.diamondsFoundIds.length;
    const rank =
      totalDiamonds >= 9
        ? 'S — SUPER SHELTIE!'
        : totalDiamonds >= 6
          ? 'A — CLEVER HERDER'
          : 'B — GOOD GIRL!';

    this.add
      .text(
        904,
        316,
        [
          'SÕSSU SAVED NAP TIME!',
          '',
          `FINAL SCORE:  ${formatScore(this.initData.totalScore)}`,
          `GOLDEN BONES: ${this.initData.totalBones}`,
          `BLUE DIAMONDS: ${totalDiamonds} / 9`,
          '',
          `RANK: ${rank}`,
        ].join('\n'),
        {
          fontFamily: PIXEL_FONT,
          fontSize: '16px',
          color: '#ffffff',
          align: 'center',
          lineSpacing: 16,
          resolution: 2,
        },
      )
      .setOrigin(0.5);

    this.makeBtn(756, 572, 'PLAY AGAIN', 0x2c8a4b, () => {
      this.scene.start('StoryCardScene', { levelIndex: 1, carryScore: 0, carryBones: 0 });
    });

    this.makeBtn(1052, 572, 'TITLE MENU', 0x243466, () => {
      this.scene.start('TitleScene');
    });
  }

  private makeBtn(
    x: number,
    y: number,
    label: string,
    fill: number,
    onClick: () => void,
  ): void {
    const r = this.add
      .rectangle(x, y, 268, 60, fill)
      .setStrokeStyle(4, 0xfff2b2)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(x, y, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5);
    r.on('pointerdown', onClick);
  }
}
