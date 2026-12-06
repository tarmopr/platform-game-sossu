import Phaser from 'phaser';
import { GAME_WIDTH, PIXEL_FONT } from '../config';
import { formatScore, type HudSnapshot } from '../systems/GameState';

export const HUD_EVENTS = {
  UPDATE: 'hud:update',
  TOGGLE_PAUSE: 'hud:toggle-pause',
  TOGGLE_MUTE: 'hud:toggle-mute',
} as const;

/**
 * Dedicated HUD overlay scene faithfully styled after docs/references/gameplay-mockup.jpg:
 * Top-left framed Sõssu portrait, HP + 8 pixel hearts, golden BONES counter, 6-digit SCORE;
 * Top-right 3 Blue Diamond slots, Zoomies readiness bar, Pause & Mute controls.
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
    // Top-left framed portrait of Sõssu (matching gameplay-mockup.jpg!)
    this.add.image(34, 34, 'ui-portrait-sossu').setDepth(10);

    // HP label + 8 pixel hearts
    this.add
      .text(64, 11, 'HP', {
        fontFamily: PIXEL_FONT,
        fontSize: '9px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 4,
      })
      .setDepth(10);

    this.hearts = [];
    for (let i = 0; i < 8; i++) {
      const h = this.add
        .image(96 + i * 16, 16, 'ui-heart-full')
        .setScale(0.92)
        .setDepth(10);
      this.hearts.push(h);
    }

    // BONES counter (golden yellow matching mockup)
    this.bonesText = this.add
      .text(64, 28, 'BONES: 0', {
        fontFamily: PIXEL_FONT,
        fontSize: '9px',
        color: '#ffd84d',
        stroke: '#141b38',
        strokeThickness: 4,
      })
      .setDepth(10);

    // SCORE counter (6-digit zero-padded matching mockup)
    this.scoreText = this.add
      .text(64, 44, 'SCORE: 000000', {
        fontFamily: PIXEL_FONT,
        fontSize: '9px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 4,
      })
      .setDepth(10);

    // Top-right: 3 Blue Diamond slots
    this.diamonds = [];
    for (let i = 0; i < 3; i++) {
      const d = this.add
        .image(GAME_WIDTH - 134 + i * 22, 20, 'item-diamond')
        .setScale(0.85)
        .setTint(0x283554)
        .setAlpha(0.65)
        .setDepth(10);
      this.diamonds.push(d);
    }

    // Compact Zoomies readiness bar
    this.add
      .text(GAME_WIDTH - 144, 34, 'ZOOM', {
        fontFamily: PIXEL_FONT,
        fontSize: '6px',
        color: '#b8f7ff',
        stroke: '#141b38',
        strokeThickness: 3,
      })
      .setDepth(10);

    this.add
      .rectangle(GAME_WIDTH - 80, 38, 62, 8, 0x141b38, 0.9)
      .setStrokeStyle(1, 0xe8f0ff)
      .setDepth(10);
    this.zoomiesFill = this.add
      .rectangle(GAME_WIDTH - 109, 38, 58, 4, 0x56f09f, 1)
      .setOrigin(0, 0.5)
      .setDepth(11);

    // Pause & Mute buttons (top-right corner)
    const muteBg = this.add
      .rectangle(GAME_WIDTH - 48, 20, 22, 20, 0x141b38, 0.85)
      .setStrokeStyle(2, 0xe8f0ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.muteBtnText = this.add
      .text(GAME_WIDTH - 48, 20, '♪', {
        fontFamily: PIXEL_FONT,
        fontSize: '9px',
        color: '#fff2b2',
      })
      .setOrigin(0.5)
      .setDepth(11);
    muteBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_MUTE));

    const pauseBg = this.add
      .rectangle(GAME_WIDTH - 20, 20, 22, 20, 0x141b38, 0.85)
      .setStrokeStyle(2, 0xe8f0ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.add
      .text(GAME_WIDTH - 20, 20, '||', {
        fontFamily: PIXEL_FONT,
        fontSize: '8px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(11);
    pauseBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_PAUSE));

    // Level subtitle pill (bottom-left subtle badge, fades out after 3s)
    this.levelLabel = this.add
      .text(GAME_WIDTH / 2, 16, '', {
        fontFamily: PIXEL_FONT,
        fontSize: '8px',
        color: '#fff5cc',
        stroke: '#141b38',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(10);

    // Boss HP bar (hidden unless Level 3 Mega Robo-Vac is active)
    const barBg = this.add
      .rectangle(0, 0, 180, 12, 0x141b38, 0.92)
      .setStrokeStyle(2, 0xff5e73);
    this.bossBarFill = this.add
      .rectangle(-86, 0, 172, 6, 0xff3b4d, 1)
      .setOrigin(0, 0.5);
    const bossTitle = this.add
      .text(0, -14, 'MEGA ROBO-VAC', {
        fontFamily: PIXEL_FONT,
        fontSize: '7px',
        color: '#ff9ea8',
        stroke: '#141b38',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.bossBarContainer = this.add
      .container(GAME_WIDTH / 2, 54, [barBg, this.bossBarFill, bossTitle])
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
    this.levelLabel.setText(`WORLD ${snap.levelIndex}: ${snap.levelTitle.toUpperCase()}`);

    for (let i = 0; i < this.diamonds.length; i++) {
      if (i < snap.diamondsFound) {
        this.diamonds[i].clearTint().setAlpha(1);
      } else {
        this.diamonds[i].setTint(0x283554).setAlpha(0.65);
      }
    }

    const ratio = Phaser.Math.Clamp(snap.zoomiesReadyRatio, 0, 1);
    this.zoomiesFill.width = Math.round(58 * ratio);
    this.zoomiesFill.fillColor = ratio >= 1 ? 0x56f09f : 0xf6c453;

    this.muteBtnText.setText(snap.muted ? '✕' : '♪');
    this.muteBtnText.setColor(snap.muted ? '#ff7a8a' : '#fff2b2');

    if (snap.bossMaxHp && snap.bossMaxHp > 0 && (snap.bossHp ?? 0) > 0) {
      this.bossBarContainer.setVisible(true);
      this.bossBarFill.width = Math.round(
        172 * Phaser.Math.Clamp((snap.bossHp ?? 0) / snap.bossMaxHp, 0, 1),
      );
    } else {
      this.bossBarContainer.setVisible(false);
    }
  }
}
