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
  private focusButtons: Array<{
    rect: Phaser.GameObjects.Rectangle;
    cursor: Phaser.GameObjects.Text;
    onClick: () => void;
  }> = [];
  private focusIndex = 0;
  private keyHandler?: (event: KeyboardEvent) => void;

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
            `♥ NO-DMG: ${save.noDamageLevels.length}/${LEVELS.length}   ⚡ SPEED: ${save.speedClearLevels.length}/${LEVELS.length}`,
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

    this.focusButtons = [];
    this.focusIndex = 0;

    const doPlayAgain = () => {
      this.scene.start('StoryCardScene', { levelIndex: 1, carryScore: 0, carryBones: 0 });
    };
    const doTitle = () => {
      this.scene.start('TitleScene');
    };

    items.push(
      ...this.makeBtn(168, 616, 'PLAY AGAIN', 0x2c8a4b, doPlayAgain),
      ...this.makeBtn(456, 616, 'TITLE MENU', 0x243466, doTitle),
    );

    this.rootContainer = this.add.container(this.scale.width / 2, 0, items);
    this.applyFocus(0);

    this.keyHandler = (event: KeyboardEvent) => {
      const code = event.code;
      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'KeyA' ||
        code === 'KeyD' ||
        code === 'KeyW' ||
        code === 'KeyS' ||
        code === 'Tab'
      ) {
        event.preventDefault();
        this.applyFocus((this.focusIndex + 1) % this.focusButtons.length);
        soundEngine.playMenuMove();
      } else if (code === 'Enter' || code === 'Space') {
        event.preventDefault();
        this.focusButtons[this.focusIndex]?.onClick();
      } else if (code === 'Escape') {
        event.preventDefault();
        doTitle();
      }
    };
    this.input.keyboard?.on('keydown', this.keyHandler);

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.rootContainer.setX(gameSize.width / 2);
      this.cameras.main?.setViewport(0, 0, gameSize.width, gameSize.height);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.keyHandler) {
        this.input.keyboard?.off('keydown', this.keyHandler);
        this.keyHandler = undefined;
      }
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
    });
  }

  private applyFocus(idx: number): void {
    this.focusIndex = idx;
    this.focusButtons.forEach((btn, i) => {
      const focused = i === idx;
      btn.rect.setStrokeStyle(focused ? 5 : 3, focused ? 0xffe869 : 0x9cb3e0);
      btn.rect.setScale(focused ? 1.03 : 1);
      btn.cursor.setVisible(focused);
    });
  }

  private makeBtn(
    x: number,
    y: number,
    label: string,
    fill: number,
    onClick: () => void,
  ): Phaser.GameObjects.GameObject[] {
    const idx = this.focusButtons.length;
    const r = this.add
      .rectangle(x, y, 260, 58, fill)
      .setStrokeStyle(3, 0x9cb3e0)
      .setInteractive({ useHandCursor: true });
    const cursor = this.add
      .text(x - 114, y, '▶', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0, 0.5)
      .setVisible(false);
    const t = this.add
      .text(x, y, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '15px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5);
    r.on('pointerover', () => this.applyFocus(idx));
    r.on('pointerdown', onClick);
    this.focusButtons.push({ rect: r, cursor, onClick });
    return [r, cursor, t];
  }
}
