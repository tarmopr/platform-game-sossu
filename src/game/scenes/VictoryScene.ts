import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { PIXEL_FONT } from '../config';
import { LEVELS } from '../levels';
import { formatScore } from '../systems/GameState';
import { saveStore } from '../systems/SaveStore';
import { touchControls } from '../ui/TouchControls';

export interface VictoryInitData {
  totalScore: number;
  totalBones: number;
}

/**
 * Native 720p HD Victory Postcard screen featuring Sõssu's Golden Summer Courtyard
 * illustration (adapts cleanly to standard 16:9 and ultrawide mobile viewports).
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
        this.add.image(-556 + i * 160, 44, i % 2 === 0 ? 'ui-heart-full' : 'particle-sparkle'),
      );
    }

    items.push(
      this.add
        .text(0, 96, 'HOME SWEET HOME — COZY NAP ACHIEVED! ★', {
          fontFamily: PIXEL_FONT,
          fontSize: '23px',
          color: '#ffe869',
          stroke: '#0d1329',
          strokeThickness: 8,
          resolution: 2,
        })
        .setOrigin(0.5),
    );

    // Commemorative 16:9 Golden Courtyard Postcard (Sõssu lounging royally under party lights!)
    const cardW = 592;
    const cardH = 333;
    const cardX = -256;
    const cardY = 342;
    items.push(
      this.add.rectangle(cardX + 6, cardY + 6, cardW + 24, cardH + 24, 0x090e1f, 0.7),
      this.add.rectangle(cardX, cardY, cardW + 24, cardH + 24, 0xf7efe0).setStrokeStyle(5, 0xffe869),
      this.add.image(cardX, cardY, 'card-courtyard').setDisplaySize(cardW, cardH),
      this.add
        .text(cardX, cardY + cardH / 2 + 26, 'POSTCARD FROM THE COURTYARD ♥', {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
          color: '#ffd86b',
          stroke: '#0d1329',
          strokeThickness: 5,
          resolution: 2,
        })
        .setOrigin(0.5),
    );

    const save = saveStore.get();
    const totalDiamonds = save.diamondsFoundIds.length;
    const maxDiamonds = LEVELS.length * 3;
    const ratio = maxDiamonds > 0 ? totalDiamonds / maxDiamonds : 0;
    const rank =
      ratio >= 0.85
        ? 'S — LEGENDARY SHELTIE!'
        : ratio >= 0.5
          ? 'A — CLEVER HERDER'
          : 'B — GOOD GIRL!';

    items.push(
      this.add
        .text(
          312,
          304,
          [
            'SÕSSU CONQUERED',
            'ALL 20 LEVELS!',
            '',
            `FINAL SCORE:  ${formatScore(this.initData.totalScore)}`,
            `GOLDEN BONES: ${this.initData.totalBones}`,
            `BLUE DIAMONDS: ${totalDiamonds} / ${maxDiamonds}`,
            '',
            `RANK:`,
            rank,
          ].join('\n'),
          {
            fontFamily: PIXEL_FONT,
            fontSize: '15px',
            color: '#ffffff',
            align: 'center',
            lineSpacing: 14,
            resolution: 2,
          },
        )
        .setOrigin(0.5),
    );

    items.push(
      ...this.makeBtn(168, 616, 'PLAY AGAIN', 0x2c8a4b, () => {
        this.scene.start('StoryCardScene', { levelIndex: 1, carryScore: 0, carryBones: 0 });
      }),
      ...this.makeBtn(456, 616, 'TITLE MENU', 0x243466, () => {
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
      .rectangle(x, y, 260, 58, fill)
      .setStrokeStyle(4, 0xfff2b2)
      .setInteractive({ useHandCursor: true });
    const t = this.add
      .text(x, y, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '15px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5);
    r.on('pointerover', () => r.setScale(1.03));
    r.on('pointerout', () => r.setScale(1));
    r.on('pointerdown', onClick);
    return [r, t];
  }
}
