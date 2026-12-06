import Phaser from 'phaser';
import { GAME_HEIGHT, PIXEL_FONT } from '../config';
import { formatScore, type HudSnapshot } from '../systems/GameState';
import { mobileViewport } from '../ui/MobileViewport';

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

type ActiveOverlayState =
  | { kind: 'none' }
  | { kind: 'pause' }
  | { kind: 'gameover' }
  | { kind: 'worldclear'; data: WorldClearOverlayData };

/**
 * Native 720p Adaptive Widescreen HD HUD & Modal Overlay scene.
 * Because HudScene never scrolls (scrollX === 0 always) and always sits on top,
 * all HUD controls and Pause / Game Over ("Nap Time!") / World Clear buttons
 * stay 100% screen-aligned, notch-safe, and clickable across 16:9 and ultrawide phones.
 */
export class HudScene extends Phaser.Scene {
  private portrait!: Phaser.GameObjects.Image;
  private hpLabel!: Phaser.GameObjects.Text;
  private hearts: Phaser.GameObjects.Image[] = [];
  private diamonds: Phaser.GameObjects.Image[] = [];
  private bonesText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private levelLabel!: Phaser.GameObjects.Text;
  private zoomLabel!: Phaser.GameObjects.Text;
  private zoomBg!: Phaser.GameObjects.Rectangle;
  private zoomiesFill!: Phaser.GameObjects.Rectangle;
  private fsBg?: Phaser.GameObjects.Rectangle;
  private fsIcon?: Phaser.GameObjects.Graphics;
  private muteBg!: Phaser.GameObjects.Rectangle;
  private muteBtnText!: Phaser.GameObjects.Text;
  private pauseBg!: Phaser.GameObjects.Rectangle;
  private pauseBtnText!: Phaser.GameObjects.Text;
  private bossBarContainer!: Phaser.GameObjects.Container;
  private bossBarFill!: Phaser.GameObjects.Rectangle;

  private overlayObjects: Phaser.GameObjects.GameObject[] = [];
  private overlayKeyHandler?: (event: KeyboardEvent) => void;
  private activeOverlay: ActiveOverlayState = { kind: 'none' };

  constructor() {
    super('HudScene');
  }

  public create(): void {
    // Top-left 96x96 framed portrait of Sõssu
    this.portrait = this.add.image(66, 66, 'ui-portrait-sossu').setDepth(10);

    // HP label + 8 HD pixel hearts
    this.hpLabel = this.add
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
      .text(680, 24, '', {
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
        .image(0, 40, 'item-diamond')
        .setScale(0.88)
        .setTint(0x283554)
        .setAlpha(0.65)
        .setDepth(10);
      this.diamonds.push(d);
    }

    // Zoomies readiness bar
    this.zoomLabel = this.add
      .text(0, 68, 'ZOOM', {
        fontFamily: PIXEL_FONT,
        fontSize: '12px',
        color: '#b8f7ff',
        stroke: '#141b38',
        strokeThickness: 4,
        resolution: 2,
      })
      .setDepth(10);

    this.zoomBg = this.add
      .rectangle(0, 76, 128, 16, 0x141b38, 0.92)
      .setStrokeStyle(2, 0xe8f0ff)
      .setDepth(10);
    this.zoomiesFill = this.add
      .rectangle(0, 76, 120, 10, 0x56f09f, 1)
      .setOrigin(0, 0.5)
      .setDepth(11);

    // Optional Fullscreen button (pixel-drawn 4-corner bracket icon — zero font tofu risk)
    if (mobileViewport.isFullscreenSupported()) {
      this.fsBg = this.add
        .rectangle(0, 40, 44, 40, 0x141b38, 0.88)
        .setStrokeStyle(3, 0xe8f0ff)
        .setInteractive({ useHandCursor: true })
        .setDepth(10);
      this.fsIcon = this.add.graphics().setDepth(11);
      this.fsBg.on('pointerdown', () => {
        void mobileViewport.toggleFullscreen();
      });
    }

    // Mute & Pause buttons (top-right corner)
    this.muteBg = this.add
      .rectangle(0, 40, 44, 40, 0x141b38, 0.88)
      .setStrokeStyle(3, 0xe8f0ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.muteBtnText = this.add
      .text(0, 40, '♪', {
        fontFamily: PIXEL_FONT,
        fontSize: '18px',
        color: '#fff2b2',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.muteBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_MUTE));

    this.pauseBg = this.add
      .rectangle(0, 40, 44, 40, 0x141b38, 0.88)
      .setStrokeStyle(3, 0xe8f0ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.pauseBtnText = this.add
      .text(0, 40, '||', {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.pauseBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_PAUSE));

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
      .container(this.scale.width / 2, 108, [barBg, this.bossBarFill, bossTitle])
      .setVisible(false)
      .setDepth(15);

    this.layout(this.scale.width);

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.cameras.main?.setViewport(0, 0, gameSize.width, gameSize.height);
      this.layout(gameSize.width);
      this.rebuildActiveOverlay();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, handleResize);

    const unsubViewport = mobileViewport.onStateChange(() => {
      this.layout(this.scale.width);
    });

    // Event bindings
    this.game.events.on(HUD_EVENTS.UPDATE, this.applySnapshot, this);
    this.game.events.on(HUD_EVENTS.SHOW_PAUSE, this.showPauseOverlay, this);
    this.game.events.on(HUD_EVENTS.SHOW_GAME_OVER, this.showGameOverOverlay, this);
    this.game.events.on(HUD_EVENTS.SHOW_WORLD_CLEAR, this.showWorldClearOverlay, this);
    this.game.events.on(HUD_EVENTS.HIDE_OVERLAY, this.clearOverlay, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.clearOverlay();
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
      unsubViewport();
      this.game.events.off(HUD_EVENTS.UPDATE, this.applySnapshot, this);
      this.game.events.off(HUD_EVENTS.SHOW_PAUSE, this.showPauseOverlay, this);
      this.game.events.off(HUD_EVENTS.SHOW_GAME_OVER, this.showGameOverOverlay, this);
      this.game.events.off(HUD_EVENTS.SHOW_WORLD_CLEAR, this.showWorldClearOverlay, this);
      this.game.events.off(HUD_EVENTS.HIDE_OVERLAY, this.clearOverlay, this);
    });
  }

  private layout(width: number): void {
    const safe = mobileViewport.getSafeGameInsets();
    const leftPad = safe.left;
    const rightEdge = width - safe.right;

    // Left HUD cluster
    this.portrait.setPosition(66 + leftPad, 66);
    this.hpLabel.setPosition(128 + leftPad, 22);
    for (let i = 0; i < this.hearts.length; i++) {
      this.hearts[i].setPosition(194 + leftPad + i * 32, 32);
    }
    this.bonesText.setPosition(128 + leftPad, 56);
    this.scoreText.setPosition(128 + leftPad, 88);

    // Right HUD cluster
    this.pauseBg.setPosition(rightEdge - 40, 40);
    this.pauseBtnText.setPosition(rightEdge - 40, 40);

    this.muteBg.setPosition(rightEdge - 96, 40);
    this.muteBtnText.setPosition(rightEdge - 96, 40);

    let extraBtnShift = 0;
    if (this.fsBg && this.fsIcon) {
      extraBtnShift = 56;
      const fsX = rightEdge - 152;
      this.fsBg.setPosition(fsX, 40);
      this.drawFullscreenIcon(this.fsIcon, fsX, 40, mobileViewport.isFullscreen());
    }

    for (let i = 0; i < this.diamonds.length; i++) {
      this.diamonds[i].setPosition(rightEdge - 268 - extraBtnShift + i * 44, 40);
    }

    this.zoomLabel.setPosition(rightEdge - 294 - extraBtnShift, 68);
    this.zoomBg.setPosition(rightEdge - 160 - extraBtnShift, 76);
    this.zoomiesFill.setPosition(rightEdge - 220 - extraBtnShift, 76);

    // Center world title cleanly between hearts and right cluster
    const leftClusterEnd = 194 + leftPad + 7 * 32 + 24;
    const rightClusterStart = rightEdge - 294 - extraBtnShift - 16;
    this.levelLabel.setPosition(Math.round((leftClusterEnd + rightClusterStart) / 2), 24);

    // Boss HP bar centered across full viewport width
    this.bossBarContainer.setPosition(width / 2, 108);
  }

  private drawFullscreenIcon(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    isFullscreen: boolean,
  ): void {
    g.clear();
    g.lineStyle(3, 0x68f4ff, 1);

    if (!isFullscreen) {
      // 4 outward brackets (enter fullscreen)
      const r = 10;
      const arm = 6;
      // Top-left
      g.beginPath();
      g.moveTo(cx - r, cy - r + arm);
      g.lineTo(cx - r, cy - r);
      g.lineTo(cx - r + arm, cy - r);
      // Top-right
      g.moveTo(cx + r - arm, cy - r);
      g.lineTo(cx + r, cy - r);
      g.lineTo(cx + r, cy - r + arm);
      // Bottom-left
      g.moveTo(cx - r, cy + r - arm);
      g.lineTo(cx - r, cy + r);
      g.lineTo(cx - r + arm, cy + r);
      // Bottom-right
      g.moveTo(cx + r - arm, cy + r);
      g.lineTo(cx + r, cy + r);
      g.lineTo(cx + r, cy + r - arm);
      g.strokePath();
    } else {
      // 4 inward corners (exit fullscreen)
      const o = 4;
      const arm = 6;
      g.beginPath();
      // Top-left corner pointing inward
      g.moveTo(cx - o - arm, cy - o);
      g.lineTo(cx - o, cy - o);
      g.lineTo(cx - o, cy - o - arm);
      // Top-right
      g.moveTo(cx + o + arm, cy - o);
      g.lineTo(cx + o, cy - o);
      g.lineTo(cx + o, cy - o - arm);
      // Bottom-left
      g.moveTo(cx - o - arm, cy + o);
      g.lineTo(cx - o, cy + o);
      g.lineTo(cx - o, cy + o + arm);
      // Bottom-right
      g.moveTo(cx + o + arm, cy + o);
      g.lineTo(cx + o, cy + o);
      g.lineTo(cx + o, cy + o + arm);
      g.strokePath();
    }
  }

  private clearOverlay(): void {
    this.activeOverlay = { kind: 'none' };
    this.destroyOverlayNodes();
  }

  private destroyOverlayNodes(): void {
    for (const obj of this.overlayObjects) {
      if (obj.active) obj.destroy();
    }
    this.overlayObjects = [];
    if (this.overlayKeyHandler) {
      this.input.keyboard?.off('keydown', this.overlayKeyHandler);
      this.overlayKeyHandler = undefined;
    }
  }

  private rebuildActiveOverlay(): void {
    if (this.activeOverlay.kind === 'pause') {
      this.showPauseOverlay();
    } else if (this.activeOverlay.kind === 'gameover') {
      this.showGameOverOverlay();
    } else if (this.activeOverlay.kind === 'worldclear') {
      this.showWorldClearOverlay(this.activeOverlay.data);
    }
  }

  private showPauseOverlay(): void {
    this.destroyOverlayNodes();
    this.activeOverlay = { kind: 'pause' };
    const w = this.scale.width;
    const cx = w / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add
      .rectangle(cx, cy, w, GAME_HEIGHT, 0x090e1f, 0.72)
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
    this.destroyOverlayNodes();
    this.activeOverlay = { kind: 'gameover' };
    const w = this.scale.width;
    const cx = w / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add
      .rectangle(cx, cy, w, GAME_HEIGHT, 0x090e1f, 0.78)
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
    this.destroyOverlayNodes();
    this.activeOverlay = { kind: 'worldclear', data };
    const w = this.scale.width;
    const cx = w / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add
      .rectangle(cx, cy, w, GAME_HEIGHT, 0x090e1f, 0.78)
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
