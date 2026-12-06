import Phaser from 'phaser';
import { GAME_WIDTH, PIXEL_FONT } from '../config';
import { formatScore, type HudSnapshot } from '../systems/GameState';

export const HUD_EVENTS = {
  UPDATE: 'hud:update',
  TOGGLE_PAUSE: 'hud:toggle-pause',
  TOGGLE_MUTE: 'hud:toggle-mute',
} as const;

/**
 * Native 1280x720 HD HUD overlay faithfully styled after docs/references/gameplay-mockup.jpg:
 * Top-left 96x96 framed Sõssu portrait, crisp 18px HP/BONES/SCORE, 8 HD pixel hearts;
 * Top-right 3 Blue Diamond slots, Zoomies readiness bar, and Pause/Mute buttons.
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

    // BONES counter (golden yellow matching mockup)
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

    // SCORE counter (6-digit zero-padded matching mockup)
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

    // Boss HP bar (hidden until Sõssu enters Level 3 Finale Arena)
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

    this.game.events.on(HUD_EVENTS.UPDATE, this.applySnapshot, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(HUD_EVENTS.UPDATE, this.applySnapshot, this);
    });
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
