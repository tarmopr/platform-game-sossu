import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PIXEL_FONT } from '../config';
import { formatScore, type HudSnapshot } from '../systems/GameState';

export interface WorldClearOverlayData {
  bones: number;
  diamondsFound: number;
  bonus: number;
  score: number;
  hasNext: boolean;
}

export const HUD_EVENTS = {
  UPDATE: 'hud:update',
  TOGGLE_PAUSE: 'hud:toggle-pause',
  TOGGLE_MUTE: 'hud:toggle-mute',
  SHOW_PAUSE: 'hud:show-pause',
  SHOW_GAME_OVER: 'hud:show-game-over',
  SHOW_WORLD_CLEAR: 'hud:show-world-clear',
  HIDE_OVERLAY: 'hud:hide-overlay',
  ACTION_RESUME: 'hud:action-resume',
  ACTION_RESTART: 'hud:action-restart',
  ACTION_TITLE: 'hud:action-title',
  ACTION_NEXT_WORLD: 'hud:action-next-world',
} as const;

/**
 * Native 1280x720 HD HUD & Modal Overlay scene.
 * Because HudScene never scrolls (scrollX === 0 always) and always sits on top,
 * all HUD controls and Pause / Game Over ("Nap Time!") / World Clear buttons
 * stay 100% screen-aligned and clickable regardless of camera position in PlayScene.
 */
export class HudScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private diamonds: Phaser.GameObjects.Image[] = [];
  private bonesText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private levelLabel!: Phaser.GameObjects.Text;
  private zoomiesFill!: Phaser.GameObjects.Rectangle;
  private muteBtnText!: Phaser.GameObjects.Text;
  private bossBarContainer!: Phaser.GameObjects.Container;
  private bossBarFill!: Phaser.GameObjects.Rectangle;

  private overlayObjects: Phaser.GameObjects.GameObject[] = [];
  private overlayKeyHandler?: (event: KeyboardEvent) => void;

  constructor() {
    super('HudScene');
  }

  public create(): void {
    // Top-left 96x96 framed portrait of Sõssu
    this.add.image(66, 66, 'ui-portrait-sossu').setDepth(10);

    // HP label + 8 HD pixel hearts
    this.add
      .text(128, 22, 'HP', {
        fontFamily: PIXEL_FONT,
        fontSize: '18px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 6,
        resolution: 2,
      })
      .setDepth(10);

    this.hearts = [];
    for (let i = 0; i < 8; i++) {
      const h = this.add
        .image(194 + i * 32, 32, 'ui-heart-full')
        .setScale(0.92)
        .setDepth(10);
      this.hearts.push(h);
    }

    // BONES counter
    this.bonesText = this.add
      .text(128, 56, 'BONES: 0', {
        fontFamily: PIXEL_FONT,
        fontSize: '18px',
        color: '#ffd84d',
        stroke: '#141b38',
        strokeThickness: 6,
        resolution: 2,
      })
      .setDepth(10);

    // SCORE counter
    this.scoreText = this.add
      .text(128, 88, 'SCORE: 000000', {
        fontFamily: PIXEL_FONT,
        fontSize: '18px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 6,
        resolution: 2,
      })
      .setDepth(10);

    // World label centered cleanly between hearts and diamond slots
    this.levelLabel = this.add
      .text(712, 24, '', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#fff5cc',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(10);

    // Top-right: 3 Blue Diamond slots
    this.diamonds = [];
    for (let i = 0; i < 3; i++) {
      const d = this.add
        .image(GAME_WIDTH - 268 + i * 44, 40, 'item-diamond')
        .setScale(0.88)
        .setTint(0x283554)
        .setAlpha(0.65)
        .setDepth(10);
      this.diamonds.push(d);
    }

    // Zoomies readiness bar
    this.add
      .text(GAME_WIDTH - 294, 68, 'ZOOM', {
        fontFamily: PIXEL_FONT,
        fontSize: '12px',
        color: '#b8f7ff',
        stroke: '#141b38',
        strokeThickness: 4,
        resolution: 2,
      })
      .setDepth(10);

    this.add
      .rectangle(GAME_WIDTH - 160, 76, 128, 16, 0x141b38, 0.92)
      .setStrokeStyle(2, 0xe8f0ff)
      .setDepth(10);
    this.zoomiesFill = this.add
      .rectangle(GAME_WIDTH - 220, 76, 120, 10, 0x56f09f, 1)
      .setOrigin(0, 0.5)
      .setDepth(11);

    // Mute & Pause buttons (top-right corner)
    const muteBg = this.add
      .rectangle(GAME_WIDTH - 96, 40, 44, 40, 0x141b38, 0.88)
      .setStrokeStyle(3, 0xe8f0ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.muteBtnText = this.add
      .text(GAME_WIDTH - 96, 40, '♪', {
        fontFamily: PIXEL_FONT,
        fontSize: '18px',
        color: '#fff2b2',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(11);
    muteBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_MUTE));

    const pauseBg = this.add
      .rectangle(GAME_WIDTH - 40, 40, 44, 40, 0x141b38, 0.88)
      .setStrokeStyle(3, 0xe8f0ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.add
      .text(GAME_WIDTH - 40, 40, '||', {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(11);
    pauseBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_PAUSE));

    // Boss HP bar
    const barBg = this.add
      .rectangle(0, 0, 360, 24, 0x141b38, 0.94)
      .setStrokeStyle(3, 0xff5e73);
    this.bossBarFill = this.add
      .rectangle(-172, 0, 344, 14, 0xff3b4d, 1)
      .setOrigin(0, 0.5);
    const bossTitle = this.add
      .text(0, -28, 'MEGA ROBO-VAC', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#ff9ea8',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      })
      .setOrigin(0.5);
    this.bossBarContainer = this.add
      .container(GAME_WIDTH / 2, 108, [barBg, this.bossBarFill, bossTitle])
      .setVisible(false)
      .setDepth(15);

    // Event bindings
    this.game.events.on(HUD_EVENTS.UPDATE, this.applySnapshot, this);
    this.game.events.on(HUD_EVENTS.SHOW_PAUSE, this.showPauseOverlay, this);
    this.game.events.on(HUD_EVENTS.SHOW_GAME_OVER, this.showGameOverOverlay, this);
    this.game.events.on(HUD_EVENTS.SHOW_WORLD_CLEAR, this.showWorldClearOverlay, this);
    this.game.events.on(HUD_EVENTS.HIDE_OVERLAY, this.clearOverlay, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.clearOverlay();
      this.game.events.off(HUD_EVENTS.UPDATE, this.applySnapshot, this);
      this.game.events.off(HUD_EVENTS.SHOW_PAUSE, this.showPauseOverlay, this);
      this.game.events.off(HUD_EVENTS.SHOW_GAME_OVER, this.showGameOverOverlay, this);
      this.game.events.off(HUD_EVENTS.SHOW_WORLD_CLEAR, this.showWorldClearOverlay, this);
      this.game.events.off(HUD_EVENTS.HIDE_OVERLAY, this.clearOverlay, this);
    });
  }

  private clearOverlay(): void {
    for (const obj of this.overlayObjects) {
      if (obj.active) obj.destroy();
    }
    this.overlayObjects = [];
    if (this.overlayKeyHandler) {
      this.input.keyboard?.off('keydown', this.overlayKeyHandler);
      this.overlayKeyHandler = undefined;
    }
  }

  private showPauseOverlay(): void {
    this.clearOverlay();
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x090e1f, 0.72)
      .setInteractive()
      .setDepth(40);
    const bg = this.add
      .rectangle(cx, cy, 536, 420, 0x141b38, 1)
      .setStrokeStyle(5, 0xe8f0ff)
      .setDepth(41);
    const title = this.add
      .text(cx, cy - 148, 'PAUSED', {
        fontFamily: PIXEL_FONT,
        fontSize: '28px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.overlayObjects.push(dimmer, bg, title);
    this.addOverlayButton(cx, cy - 56, 'RESUME', 0x2c8a4b, () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_RESUME);
    });
    this.addOverlayButton(cx, cy + 24, 'RESTART WORLD', 0x243466, () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_RESTART);
    });
    this.addOverlayButton(cx, cy + 104, 'TITLE MENU', 0x5c2b3d, () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_TITLE);
    });
  }

  private showGameOverOverlay(): void {
    this.clearOverlay();
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x090e1f, 0.78)
      .setInteractive()
      .setDepth(40);
    const bg = this.add
      .rectangle(cx, cy, 572, 412, 0x141b38, 1)
      .setStrokeStyle(5, 0xff5e73)
      .setDepth(41);
    const title = this.add
      .text(cx, cy - 136, 'NAP TIME! (0 HP)', {
        fontFamily: PIXEL_FONT,
        fontSize: '22px',
        color: '#ff9ea8',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(42);
    const subtitle = this.add
      .text(cx, cy - 76, 'Sõssu needs a quick breather!', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#e8f0ff',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.overlayObjects.push(dimmer, bg, title, subtitle);

    const doRetry = () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_RESTART);
    };
    const doTitle = () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_TITLE);
    };

    this.addOverlayButton(cx, cy + 12, 'TRY AGAIN', 0x2c8a4b, doRetry);
    this.addOverlayButton(cx, cy + 92, 'TITLE MENU', 0x5c2b3d, doTitle);

    this.overlayKeyHandler = (event: KeyboardEvent) => {
      if (event.code === 'Enter' || event.code === 'Space') doRetry();
      else if (event.code === 'Escape') doTitle();
    };
    this.input.keyboard?.on('keydown', this.overlayKeyHandler);
  }

  private showWorldClearOverlay(data: WorldClearOverlayData): void {
    this.clearOverlay();
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x090e1f, 0.78)
      .setInteractive()
      .setDepth(40);
    const bg = this.add
      .rectangle(cx, cy, 680, 420, 0x141b38, 1)
      .setStrokeStyle(5, 0x56f09f)
      .setDepth(41);
    const title = this.add
      .text(cx, cy - 144, 'WORLD CLEAR! ★', {
        fontFamily: PIXEL_FONT,
        fontSize: '26px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(42);
    const stats = this.add
      .text(
        cx,
        cy - 44,
        `BONES: ${data.bones}   DIAMONDS: ${data.diamondsFound}/3\nCLEAR BONUS: +${data.bonus}\nTOTAL SCORE: ${data.score}`,
        {
          fontFamily: PIXEL_FONT,
          fontSize: '16px',
          color: '#ffffff',
          align: 'center',
          lineSpacing: 16,
          resolution: 2,
        },
      )
      .setOrigin(0.5)
      .setDepth(42);

    this.overlayObjects.push(dimmer, bg, title, stats);

    const doNext = () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_NEXT_WORLD);
    };

    this.addOverlayButton(
      cx,
      cy + 92,
      data.hasNext ? 'NEXT WORLD →' : 'VICTORY NAP ★',
      0x2c8a4b,
      doNext,
    );

    this.overlayKeyHandler = (event: KeyboardEvent) => {
      if (event.code === 'Enter' || event.code === 'Space') doNext();
    };
    this.input.keyboard?.on('keydown', this.overlayKeyHandler);
  }

  private addOverlayButton(
    x: number,
    y: number,
    label: string,
    fill: number,
    onClick: () => void,
  ): void {
    const rect = this.add
      .rectangle(x, y, 364, 58, fill)
      .setStrokeStyle(4, 0xfff2b2)
      .setInteractive({ useHandCursor: true })
      .setDepth(43);
    const txt = this.add
      .text(x, y, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(44);

    rect.on('pointerover', () => rect.setScale(1.03));
    rect.on('pointerout', () => rect.setScale(1));
    rect.on('pointerdown', () => onClick());
    this.overlayObjects.push(rect, txt);
  }

  private applySnapshot(snap: HudSnapshot): void {
    for (let i = 0; i < this.hearts.length; i++) {
      this.hearts[i].setTexture(i < snap.hp ? 'ui-heart-full' : 'ui-heart-empty');
    }

    this.bonesText.setText(`BONES: ${snap.bones}`);
    this.scoreText.setText(`SCORE: ${formatScore(snap.score)}`);
    this.levelLabel.setText(`W${snap.levelIndex}: ${snap.levelTitle.toUpperCase()}`);

    for (let i = 0; i < this.diamonds.length; i++) {
      if (i < snap.diamondsFound) {
        this.diamonds[i].clearTint().setAlpha(1);
      } else {
        this.diamonds[i].setTint(0x283554).setAlpha(0.65);
      }
    }

    const ratio = Phaser.Math.Clamp(snap.zoomiesReadyRatio, 0, 1);
    this.zoomiesFill.width = Math.round(120 * ratio);
    this.zoomiesFill.fillColor = ratio >= 1 ? 0x56f09f : 0xf6c453;

    this.muteBtnText.setText(snap.muted ? '✕' : '♪');
    this.muteBtnText.setColor(snap.muted ? '#ff7a8a' : '#fff2b2');

    if (snap.bossMaxHp && snap.bossMaxHp > 0 && (snap.bossHp ?? 0) > 0) {
      this.bossBarContainer.setVisible(true);
      this.bossBarFill.width = Math.round(
        344 * Phaser.Math.Clamp((snap.bossHp ?? 0) / snap.bossMaxHp, 0, 1),
      );
    } else {
      this.bossBarContainer.setVisible(false);
    }
  }
}
