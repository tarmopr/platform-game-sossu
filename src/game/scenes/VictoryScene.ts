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
 * Cozy Nap Victory screen celebrating completion of all 3 worlds,
 * showcasing Sõssu sleeping soundly on her patterned rug ("The Sinking Carpet", ZzZ).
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

    // Starry & hearted header
    for (let i = 0; i < 8; i++) {
      this.add.image(42 + i * 80, 24, i % 2 === 0 ? 'ui-heart-full' : 'particle-sparkle');
    }

    this.add
      .text(GAME_WIDTH / 2, 54, 'COZY NAP ACHIEVED! ★', {
        fontFamily: PIXEL_FONT,
        fontSize: '15px',
        color: '#ffe869',
        stroke: '#0d1329',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    // Framed sleeping Sõssu vignette
    this.add
      .rectangle(176, 190, 196, 196, 0x0d1329)
      .setStrokeStyle(3, 0xe8f0ff);
    this.add.image(176, 190, 'card-sinking-carpet').setDisplaySize(186, 186);

    const save = saveStore.get();
    const totalDiamonds = save.diamondsFoundIds.length;
    const rank =
      totalDiamonds >= 9 ? 'S — SUPER SHELTIE!' : totalDiamonds >= 6 ? 'A — CLEVER HERDER' : 'B — GOOD GIRL!';

    this.add
      .text(
        452,
        158,
        [
          'SÕSSU SAVED NAP TIME!',
          '',
          `FINAL SCORE: ${formatScore(this.initData.totalScore)}`,
          `GOLDEN BONES: ${this.initData.totalBones}`,
          `BLUE DIAMONDS: ${totalDiamonds} / 9`,
          '',
          `RANK: ${rank}`,
        ].join('\n'),
        {
          fontFamily: PIXEL_FONT,
          fontSize: '8px',
          color: '#ffffff',
          align: 'center',
          lineSpacing: 8,
        },
      )
      .setOrigin(0.5);

    this.makeBtn(378, 286, 'PLAY AGAIN', 0x2c8a4b, () => {
      this.scene.start('StoryCardScene', { levelIndex: 1, carryScore: 0, carryBones: 0 });
    });

    this.makeBtn(526, 286, 'TITLE MENU', 0x243466, () => {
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
      .rectangle(x, y, 134, 30, fill)
      .setStrokeStyle(2, 0xfff2b2)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(x, y, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '8px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    r.on('pointerdown', onClick);
  }
}
