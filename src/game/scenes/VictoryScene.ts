import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { PIXEL_FONT } from '../config';
import { formatScore } from '../systems/GameState';
import { saveStore } from '../systems/SaveStore';
import { touchControls } from '../ui/TouchControls';

export interface VictoryInitData {
  totalScore: number;
  totalBones: number;
}

/**
 * Native 720p HD Cozy Nap Victory screen celebrating completion of all 3 worlds
 * (adapts cleanly to standard 16:9 and ultrawide mobile viewports).
 */
export class VictoryScene extends Phaser.Scene {
  private initData!: VictoryInitData;
  private rootContainer!: Phaser.GameObjects.Container;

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

    const items: Phaser.GameObjects.GameObject[] = [];

    for (let i = 0; i < 8; i++) {
      items.push(
        this.add.image(-556 + i * 160, 48, i % 2 === 0 ? 'ui-heart-full' : 'particle-sparkle'),
      );
    }

    items.push(
      this.add
        .text(0, 108, 'COZY NAP ACHIEVED! ★', {
          fontFamily: PIXEL_FONT,
          fontSize: '30px',
          color: '#ffe869',
          stroke: '#0d1329',
          strokeThickness: 8,
          resolution: 2,
        })
        .setOrigin(0.5),
    );

    items.push(
      this.add.rectangle(-288, 380, 392, 392, 0x0d1329).setStrokeStyle(6, 0xe8f0ff),
      this.add.image(-288, 380, 'card-sinking-carpet').setDisplaySize(376, 376),
    );

    const save = saveStore.get();
    const totalDiamonds = save.diamondsFoundIds.length;
    const rank =
      totalDiamonds >= 12
        ? 'S — SUPER SHELTIE!'
        : totalDiamonds >= 8
          ? 'A — CLEVER HERDER'
          : 'B — GOOD GIRL!';

    items.push(
      this.add
        .text(
          264,
          316,
          [
            'SÕSSU SAVED NAP TIME!',
            '',
            `FINAL SCORE:  ${formatScore(this.initData.totalScore)}`,
            `GOLDEN BONES: ${this.initData.totalBones}`,
            `BLUE DIAMONDS: ${totalDiamonds} / 12`,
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
        .setOrigin(0.5),
    );

    items.push(
      ...this.makeBtn(116, 572, 'PLAY AGAIN', 0x2c8a4b, () => {
        this.scene.start('StoryCardScene', { levelIndex: 1, carryScore: 0, carryBones: 0 });
      }),
      ...this.makeBtn(412, 572, 'TITLE MENU', 0x243466, () => {
        this.scene.start('TitleScene');
      }),
    );

    this.rootContainer = this.add.container(this.scale.width / 2, 0, items);

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.rootContainer.setX(gameSize.width / 2);
      this.cameras.main?.setViewport(0, 0, gameSize.width, gameSize.height);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
    });
  }

  private makeBtn(
    x: number,
    y: number,
    label: string,
    fill: number,
    onClick: () => void,
  ): Phaser.GameObjects.GameObject[] {
    const r = this.add
      .rectangle(x, y, 268, 60, fill)
      .setStrokeStyle(4, 0xfff2b2)
      .setInteractive({ useHandCursor: true });
    const t = this.add
      .text(x, y, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5);
    r.on('pointerdown', onClick);
    return [r, t];
  }
}
