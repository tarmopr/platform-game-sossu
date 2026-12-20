import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { GAME_HEIGHT, PIXEL_FONT } from '../config';
import { formatScore, type HudSnapshot } from '../systems/GameState';
import { mobileViewport } from '../ui/MobileViewport';
import { touchControls } from '../ui/TouchControls';

export interface WorldClearOverlayData {
  bones: number;
  diamondsFound: number;
  bonus: number;
  score: number;
  hasNext: boolean;
  noDamage?: boolean;
  speedClear?: boolean;
  clearSeconds?: number;
  difficultyStars?: string;
  difficultyLabel?: string;
}

export const HUD_EVENTS = {
  UPDATE: 'hud:update',
  TOGGLE_PAUSE: 'hud:toggle-pause',
  TOGGLE_MUTE: 'hud:toggle-mute',
  TOGGLE_MUSIC: 'hud:toggle-music',
  TOGGLE_SFX: 'hud:toggle-sfx',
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
  private shieldBadge!: Phaser.GameObjects.Text;
  private hearts: Phaser.GameObjects.Image[] = [];
  private diamonds: Phaser.GameObjects.Image[] = [];
  private bonesText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private levelLabel!: Phaser.GameObjects.Text;
  private progressBg!: Phaser.GameObjects.Rectangle;
  private progressFill!: Phaser.GameObjects.Rectangle;
  private progressCpDot!: Phaser.GameObjects.Arc;
  private progressPawDot!: Phaser.GameObjects.Arc;
  private zoomLabel!: Phaser.GameObjects.Text;
  private zoomBg!: Phaser.GameObjects.Rectangle;
  private zoomiesFill!: Phaser.GameObjects.Rectangle;
  private fsBg?: Phaser.GameObjects.Rectangle;
  private fsIcon?: Phaser.GameObjects.Graphics;
  private musicBg!: Phaser.GameObjects.Rectangle;
  private musicBtnText!: Phaser.GameObjects.Text;
  private sfxBg!: Phaser.GameObjects.Rectangle;
  private sfxBtnText!: Phaser.GameObjects.Text;
  private pauseBg!: Phaser.GameObjects.Rectangle;
  private pauseBtnText!: Phaser.GameObjects.Text;
  private bossBarContainer!: Phaser.GameObjects.Container;
  private bossBarFill!: Phaser.GameObjects.Rectangle;
  private bossTitleText!: Phaser.GameObjects.Text;

  private overlayObjects: Phaser.GameObjects.GameObject[] = [];
  private overlayButtons: Array<{
    rect: Phaser.GameObjects.Rectangle;
    cursor: Phaser.GameObjects.Text;
    onClick: () => void;
  }> = [];
  private overlayFocusIndex = 0;
  private overlayKeyHandler?: (event: KeyboardEvent) => void;
  private activeOverlay: ActiveOverlayState = { kind: 'none' };

  constructor() {
    super('HudScene');
  }

  public create(): void {
    // Slim 72px top HUD: crisp 64x64 framed portrait of real Sõssu
    this.portrait = this.add.image(48, 44, 'ui-portrait-sossu').setDisplaySize(64, 64).setDepth(10);

    // HP label + 8 compact crisp pixel hearts
    this.hpLabel = this.add
      .text(94, 16, 'HP', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      })
      .setDepth(10);

    this.hearts = [];
    for (let i = 0; i < 8; i++) {
      const h = this.add
        .image(144 + i * 26, 24, 'ui-heart-full')
        .setScale(0.76)
        .setDepth(10);
      this.hearts.push(h);
    }

    // Pink Heart Cushion Shield badge (visible when Shaggy Pink Heart Shield is active!)
    this.shieldBadge = this.add
      .text(364, 16, '♥ SHIELD', {
        fontFamily: PIXEL_FONT,
        fontSize: '11px',
        color: '#ff85c0',
        stroke: '#141b38',
        strokeThickness: 4,
        resolution: 2,
      })
      .setVisible(false)
      .setDepth(10);

    // BONES & SCORE on one sleek second row (frees +40px of sky!)
    this.bonesText = this.add
      .text(94, 48, 'BONES: 0', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#ffd84d',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      })
      .setDepth(10);

    this.scoreText = this.add
      .text(244, 48, 'SCORE: 000000', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      })
      .setDepth(10);

    // World label centered cleanly between left & right clusters
    this.levelLabel = this.add
      .text(680, 18, '', {
        fontFamily: PIXEL_FONT,
        fontSize: '13px',
        color: '#fff5cc',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(10);

    // Minimalist in-level progress paw-bar (Spawn -> Halfway Doghouse -> Cozy Goal Bed)
    this.progressBg = this.add
      .rectangle(680, 48, 210, 8, 0x141b38, 0.8)
      .setStrokeStyle(1.5, 0x9cb3e0)
      .setDepth(10);
    this.progressFill = this.add
      .rectangle(680 - 102, 48, 0, 4, 0x56f09f, 1)
      .setOrigin(0, 0.5)
      .setDepth(11);
    this.progressCpDot = this.add
      .circle(680, 48, 3.5, 0xffe869, 0.95)
      .setDepth(12);
    this.progressPawDot = this.add
      .circle(680 - 102, 48, 4.5, 0xffffff, 1)
      .setStrokeStyle(1.5, 0x141b38)
      .setDepth(13);

    // Top-right: 3 Blue Diamond slots
    this.diamonds = [];
    for (let i = 0; i < 3; i++) {
      const d = this.add
        .image(0, 26, 'item-diamond')
        .setScale(0.76)
        .setTint(0x283554)
        .setAlpha(0.65)
        .setDepth(10);
      this.diamonds.push(d);
    }

    // Zoomies readiness bar
    this.zoomLabel = this.add
      .text(0, 50, 'ZOOM', {
        fontFamily: PIXEL_FONT,
        fontSize: '11px',
        color: '#b8f7ff',
        stroke: '#141b38',
        strokeThickness: 4,
        resolution: 2,
      })
      .setDepth(10);

    this.zoomBg = this.add
      .rectangle(0, 57, 118, 14, 0x141b38, 0.92)
      .setStrokeStyle(2, 0xe8f0ff)
      .setDepth(10);
    this.zoomiesFill = this.add
      .rectangle(0, 57, 110, 8, 0x56f09f, 1)
      .setOrigin(0, 0.5)
      .setDepth(11);

    // Optional Fullscreen button (pixel-drawn 4-corner bracket icon — zero font tofu risk)
    if (mobileViewport.isFullscreenSupported()) {
      this.fsBg = this.add
        .rectangle(0, 32, 40, 36, 0x141b38, 0.88)
        .setStrokeStyle(3, 0xe8f0ff)
        .setInteractive({ useHandCursor: true })
        .setDepth(10);
      this.fsIcon = this.add.graphics().setDepth(11);
      this.fsBg.on('pointerdown', () => {
        void mobileViewport.toggleFullscreen();
      });
    }

    // Independent Music (♪), SFX (FX) & Pause (||) buttons (top-right corner)
    this.musicBg = this.add
      .rectangle(0, 32, 44, 36, 0x141b38, 0.88)
      .setStrokeStyle(3, 0xfff2b2)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.musicBtnText = this.add
      .text(0, 32, '♪', {
        fontFamily: PIXEL_FONT,
        fontSize: '15px',
        color: '#fff2b2',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.musicBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_MUSIC));

    this.sfxBg = this.add
      .rectangle(0, 32, 44, 36, 0x141b38, 0.88)
      .setStrokeStyle(3, 0x56f09f)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.sfxBtnText = this.add
      .text(0, 32, 'FX', {
        fontFamily: PIXEL_FONT,
        fontSize: '11px',
        color: '#56f09f',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.sfxBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_SFX));

    this.pauseBg = this.add
      .rectangle(0, 32, 40, 36, 0x141b38, 0.88)
      .setStrokeStyle(3, 0xe8f0ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(10);
    this.pauseBtnText = this.add
      .text(0, 32, '||', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.pauseBg.on('pointerdown', () => this.game.events.emit(HUD_EVENTS.TOGGLE_PAUSE));

    // Boss HP bar
    const barBg = this.add
      .rectangle(0, 0, 360, 22, 0x141b38, 0.94)
      .setStrokeStyle(3, 0xff5e73);
    this.bossBarFill = this.add
      .rectangle(-172, 0, 344, 12, 0xff3b4d, 1)
      .setOrigin(0, 0.5);
    this.bossTitleText = this.add
      .text(0, -24, 'MEGA ROBO-VAC', {
        fontFamily: PIXEL_FONT,
        fontSize: '13px',
        color: '#ff9ea8',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      })
      .setOrigin(0.5);
    this.bossBarContainer = this.add
      .container(this.scale.width / 2, 84, [barBg, this.bossBarFill, this.bossTitleText])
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

    // Slim Left HUD cluster
    this.portrait.setPosition(48 + leftPad, 44);
    this.hpLabel.setPosition(94 + leftPad, 16);
    for (let i = 0; i < this.hearts.length; i++) {
      this.hearts[i].setPosition(144 + leftPad + i * 26, 24);
    }
    this.shieldBadge.setPosition(358 + leftPad, 16);
    this.bonesText.setPosition(94 + leftPad, 48);
    this.scoreText.setPosition(244 + leftPad, 48);

    // Slim Right HUD cluster (Pause ||, SFX FX, Music ♪, optional Fullscreen)
    this.pauseBg.setPosition(rightEdge - 34, 32);
    this.pauseBtnText.setPosition(rightEdge - 34, 32);

    this.sfxBg.setPosition(rightEdge - 84, 32);
    this.sfxBtnText.setPosition(rightEdge - 84, 32);

    this.musicBg.setPosition(rightEdge - 136, 32);
    this.musicBtnText.setPosition(rightEdge - 136, 32);

    let extraBtnShift = 54;
    if (this.fsBg && this.fsIcon) {
      extraBtnShift = 104;
      const fsX = rightEdge - 186;
      this.fsBg.setPosition(fsX, 32);
      this.drawFullscreenIcon(this.fsIcon, fsX, 32, mobileViewport.isFullscreen());
    }

    for (let i = 0; i < this.diamonds.length; i++) {
      this.diamonds[i].setPosition(rightEdge - 240 - extraBtnShift + i * 38, 26);
    }

    this.zoomLabel.setPosition(rightEdge - 270 - extraBtnShift, 50);
    this.zoomBg.setPosition(rightEdge - 150 - extraBtnShift, 57);
    this.zoomiesFill.setPosition(rightEdge - 205 - extraBtnShift, 57);

    // Center world title & minimalist progress paw-bar cleanly between left and right clusters
    const leftClusterEnd = 420 + leftPad;
    const rightClusterStart = rightEdge - 270 - extraBtnShift - 14;
    const centerMid = Math.round((leftClusterEnd + rightClusterStart) / 2);
    this.levelLabel.setPosition(centerMid, 16);
    this.progressBg.setPosition(centerMid, 46);
    this.progressFill.setPosition(centerMid - 102, 46);
    this.progressCpDot.setPosition(centerMid, 46);
    this.progressPawDot.setPosition(centerMid - 102, 46);

    // Boss HP bar centered across full viewport width
    this.bossBarContainer.setPosition(width / 2, 84);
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
    this.overlayButtons = [];
    this.overlayFocusIndex = 0;
    if (this.overlayKeyHandler) {
      this.input.keyboard?.off('keydown', this.overlayKeyHandler);
      this.overlayKeyHandler = undefined;
    }
  }

  private applyOverlayFocus(index: number): void {
    if (this.overlayButtons.length === 0) return;
    this.overlayFocusIndex =
      ((index % this.overlayButtons.length) + this.overlayButtons.length) %
      this.overlayButtons.length;
    this.overlayButtons.forEach((btn, i) => {
      const focused = i === this.overlayFocusIndex;
      btn.rect.setStrokeStyle(focused ? 5 : 3, focused ? 0xffe869 : 0x9cb3e0);
      btn.rect.setScale(focused ? 1.03 : 1);
      btn.cursor.setVisible(focused);
    });
  }

  private bindOverlayKeyboard(onEscape?: () => void): void {
    this.applyOverlayFocus(0);
    this.overlayKeyHandler = (event: KeyboardEvent) => {
      const code = event.code;
      const isPauseMenu = this.activeOverlay.kind === 'pause' && this.overlayButtons.length === 6;
      if (isPauseMenu) {
        // 2D nav for Pause Menu: 0=RESUME, [1=BGM, 2=SFX], [3=PHOTO, 4=RESTART], 5=TITLE
        const idx = this.overlayFocusIndex;
        if (code === 'ArrowUp' || code === 'KeyW') {
          event.preventDefault();
          const next = idx === 0 ? 5 : idx === 1 || idx === 2 ? 0 : idx === 3 || idx === 4 ? 1 : 3;
          this.applyOverlayFocus(next);
          soundEngine.playMenuMove();
          return;
        }
        if (code === 'ArrowDown' || code === 'KeyS') {
          event.preventDefault();
          const next = idx === 0 ? 1 : idx === 1 || idx === 2 ? 3 : idx === 3 || idx === 4 ? 5 : 0;
          this.applyOverlayFocus(next);
          soundEngine.playMenuMove();
          return;
        }
        if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowRight' || code === 'KeyD') {
          if (idx === 1 || idx === 2) {
            event.preventDefault();
            this.applyOverlayFocus(idx === 1 ? 2 : 1);
            soundEngine.playMenuMove();
          } else if (idx === 3 || idx === 4) {
            event.preventDefault();
            this.applyOverlayFocus(idx === 3 ? 4 : 3);
            soundEngine.playMenuMove();
          }
          return;
        }
      }
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'ArrowLeft' || code === 'KeyA') {
        event.preventDefault();
        if (this.overlayButtons.length > 1) {
          this.applyOverlayFocus(this.overlayFocusIndex - 1);
          soundEngine.playMenuMove();
        }
      } else if (
        code === 'ArrowDown' ||
        code === 'KeyS' ||
        code === 'ArrowRight' ||
        code === 'KeyD' ||
        code === 'Tab'
      ) {
        event.preventDefault();
        if (this.overlayButtons.length > 1) {
          this.applyOverlayFocus(this.overlayFocusIndex + 1);
          soundEngine.playMenuMove();
        }
      } else if (code === 'Enter' || code === 'Space') {
        event.preventDefault();
        this.overlayButtons[this.overlayFocusIndex]?.onClick();
      } else if (code === 'Escape' && onEscape) {
        event.preventDefault();
        onEscape();
      }
    };
    this.input.keyboard?.on('keydown', this.overlayKeyHandler);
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
      .rectangle(cx, cy, 536, 476, 0x141b38, 1)
      .setStrokeStyle(5, 0xe8f0ff)
      .setDepth(41);
    const title = this.add
      .text(cx, cy - 184, 'PAUSED', {
        fontFamily: PIXEL_FONT,
        fontSize: '28px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(42);

    this.overlayObjects.push(dimmer, bg, title);
    this.addOverlayButton(cx, cy - 102, 'RESUME', 0x2c8a4b, () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_RESUME);
    });

    // Side-by-side independent Music (BGM) & SFX toggles right inside the Pause menu
    const bgmLabel = () => (soundEngine.isMusicMuted() ? 'BGM: OFF' : 'BGM: ON');
    const sfxLabel = () => (soundEngine.isSfxMuted() ? 'SFX: OFF' : 'SFX: ON');

    const bgmTxt = this.addOverlayButton(
      cx - 94,
      cy - 32,
      bgmLabel(),
      soundEngine.isMusicMuted() ? 0x3b2338 : 0x243466,
      () => {
        this.game.events.emit(HUD_EVENTS.TOGGLE_MUSIC);
        bgmTxt.setText(bgmLabel());
        bgmTxt.setColor(soundEngine.isMusicMuted() ? '#ff8e9e' : '#fff2b2');
      },
      176,
    );
    bgmTxt.setColor(soundEngine.isMusicMuted() ? '#ff8e9e' : '#fff2b2');

    const sfxTxt = this.addOverlayButton(
      cx + 94,
      cy - 32,
      sfxLabel(),
      soundEngine.isSfxMuted() ? 0x3b2338 : 0x243466,
      () => {
        this.game.events.emit(HUD_EVENTS.TOGGLE_SFX);
        sfxTxt.setText(sfxLabel());
        sfxTxt.setColor(soundEngine.isSfxMuted() ? '#ff8e9e' : '#56f09f');
      },
      176,
    );
    sfxTxt.setColor(soundEngine.isSfxMuted() ? '#ff8e9e' : '#56f09f');

    this.addOverlayButton(cx - 94, cy + 40, 'PHOTO', 0x4f2c6e, () => {
      this.enterPhotoMode();
    }, 176);
    this.addOverlayButton(cx + 94, cy + 40, 'RESTART', 0x243466, () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_RESTART);
    }, 176);
    this.addOverlayButton(cx, cy + 114, 'TITLE MENU', 0x5c2b3d, () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_TITLE);
    });
    const hint = this.add
      .text(cx, cy + 196, '↑/↓/←/→ SELECT   ENTER CONFIRM   ESC RESUME', {
        fontFamily: PIXEL_FONT,
        fontSize: '10px',
        color: '#9cb3e0',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(42);
    this.overlayObjects.push(hint);
    // Note: Escape is handled by PlayScene.togglePause() so we don't double-toggle!
    this.bindOverlayKeyboard();
  }

  private enterPhotoMode(): void {
    // Temporarily hides HUD overlay & touch controls for clean postcard screenshots!
    this.cameras.main.setVisible(false);
    touchControls.setOverlayBlocked(true);

    const exitBanner = document.createElement('div');
    exitBanner.id = 'photo-mode-hint';
    exitBanner.textContent = 'PHOTO MODE — TAP OR PRESS ESC TO EXIT';
    Object.assign(exitBanner.style, {
      position: 'fixed',
      bottom: '18px',
      left: '50%',
      transform: 'translateX(-50%)',
      padding: '8px 14px',
      borderRadius: '999px',
      background: 'rgba(15, 23, 48, 0.72)',
      color: '#ffe869',
      fontFamily: 'var(--pixel-font)',
      fontSize: '9px',
      zIndex: '90',
      pointerEvents: 'none',
      transition: 'opacity 500ms ease',
    });
    document.body.appendChild(exitBanner);
    setTimeout(() => {
      exitBanner.style.opacity = '0.28';
    }, 1800);

    const cleanup = () => {
      exitBanner.remove();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onTap);
      this.cameras.main.setVisible(true);
      touchControls.setOverlayBlocked(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        cleanup();
      }
    };
    const onTap = () => {
      cleanup();
    };
    setTimeout(() => {
      window.addEventListener('keydown', onKey);
      window.addEventListener('pointerdown', onTap);
    }, 150);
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
    this.bindOverlayKeyboard(doTitle);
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
      .rectangle(cx, cy, 700, 468, 0x141b38, 1)
      .setStrokeStyle(5, 0x56f09f)
      .setDepth(41);
    const title = this.add
      .text(cx, cy - 178, 'WORLD CLEAR! ★', {
        fontFamily: PIXEL_FONT,
        fontSize: '26px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(42);
    const diffLine = this.add
      .text(
        cx,
        cy - 138,
        data.difficultyStars
          ? `${data.difficultyStars}  ${data.difficultyLabel ?? ''}${data.clearSeconds ? `   •   TIME: ${data.clearSeconds}s` : ''}`
          : '',
        {
          fontFamily: PIXEL_FONT,
          fontSize: '11px',
          color: '#b8f7ff',
          resolution: 2,
        },
      )
      .setOrigin(0.5)
      .setDepth(42);
    const victorySossu = this.add
      .image(cx - 216, cy - 26, 'sossu-heart-victory')
      .setScale(1.15)
      .setDepth(42);
    const stats = this.add
      .text(
        cx + 68,
        cy - 44,
        `BONES: ${data.bones}\nDIAMONDS: ${data.diamondsFound}/3\nBONUS: +${data.bonus}\nSCORE: ${data.score}`,
        {
          fontFamily: PIXEL_FONT,
          fontSize: '15px',
          color: '#ffffff',
          align: 'left',
          lineSpacing: 13,
          resolution: 2,
        },
      )
      .setOrigin(0.5)
      .setDepth(42);

    const badges: string[] = [];
    if (data.noDamage) badges.push('♥ NO-DAMAGE PAW');
    if (data.diamondsFound >= 3) badges.push('◆ ALL 3 DIAMONDS');
    if (data.speedClear) badges.push('⚡ SPEED ZOOMIE');

    const badgeLine = this.add
      .text(
        cx,
        cy + 58,
        badges.length > 0 ? badges.join('   ') : 'CLEAR AGAIN FOR MASTERY BADGES!',
        {
          fontFamily: PIXEL_FONT,
          fontSize: '11px',
          color: badges.length > 0 ? '#ffe869' : '#9cb3e0',
          resolution: 2,
        },
      )
      .setOrigin(0.5)
      .setDepth(42);

    this.overlayObjects.push(dimmer, bg, title, diffLine, victorySossu, stats, badgeLine);

    const doNext = () => {
      this.clearOverlay();
      this.game.events.emit(HUD_EVENTS.ACTION_NEXT_WORLD);
    };

    this.addOverlayButton(
      cx,
      cy + 132,
      data.hasNext ? 'NEXT WORLD →' : 'VICTORY NAP ★',
      0x2c8a4b,
      doNext,
    );
    this.bindOverlayKeyboard();
  }

  private addOverlayButton(
    x: number,
    y: number,
    label: string,
    fill: number,
    onClick: () => void,
    width = 364,
  ): Phaser.GameObjects.Text {
    const idx = this.overlayButtons.length;
    const compact = width < 240;
    const rect = this.add
      .rectangle(x, y, width, 56, fill)
      .setStrokeStyle(3, 0x9cb3e0)
      .setInteractive({ useHandCursor: true })
      .setDepth(43);
    const cursor = this.add
      .text(x - width / 2 + (compact ? 12 : 18), y, '▶', {
        fontFamily: PIXEL_FONT,
        fontSize: compact ? '12px' : '15px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0, 0.5)
      .setVisible(false)
      .setDepth(44);
    const txt = this.add
      .text(x + (compact ? 6 : 0), y, label, {
        fontFamily: PIXEL_FONT,
        fontSize: compact ? '13px' : '16px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(44);

    rect.on('pointerover', () => this.applyOverlayFocus(idx));
    rect.on('pointerdown', () => onClick());
    this.overlayButtons.push({ rect, cursor, onClick });
    this.overlayObjects.push(rect, cursor, txt);
    return txt;
  }

  private applySnapshot(snap: HudSnapshot): void {
    for (let i = 0; i < this.hearts.length; i++) {
      this.hearts[i].setTexture(i < snap.hp ? 'ui-heart-full' : 'ui-heart-empty');
    }

    this.bonesText.setText(`BONES: ${snap.bones}`);
    this.scoreText.setText(`SCORE: ${formatScore(snap.score)}`);
    const titleUpper = snap.levelTitle.toUpperCase();
    this.levelLabel.setText(titleUpper.includes(':') ? titleUpper : `W${snap.levelIndex}: ${titleUpper}`);

    const lp = Phaser.Math.Clamp(snap.levelProgress ?? 0, 0, 1);
    const cp = Phaser.Math.Clamp(snap.checkpointProgress ?? 0.5, 0, 1);
    const barLeft = this.progressBg.x - 102;
    this.progressFill.setPosition(barLeft, this.progressBg.y);
    this.progressFill.width = Math.round(204 * lp);
    this.progressCpDot.setPosition(barLeft + Math.round(204 * cp), this.progressBg.y);
    this.progressPawDot.setPosition(barLeft + Math.round(204 * lp), this.progressBg.y);

    for (let i = 0; i < this.diamonds.length; i++) {
      if (i < snap.diamondsFound) {
        this.diamonds[i].clearTint().setAlpha(1);
      } else {
        this.diamonds[i].setTint(0x283554).setAlpha(0.65);
      }
    }

    const ratio = Phaser.Math.Clamp(snap.zoomiesReadyRatio, 0, 1);
    this.zoomiesFill.width = Math.round(110 * ratio);
    this.zoomiesFill.fillColor = ratio >= 1 ? 0x56f09f : 0xf6c453;
    if (snap.zoomiesJustReady) {
      this.zoomBg.setStrokeStyle(3, 0xffe869);
      this.tweens.killTweensOf([this.zoomBg, this.zoomiesFill, this.zoomLabel]);
      this.tweens.add({
        targets: [this.zoomBg, this.zoomiesFill, this.zoomLabel],
        scale: 1.12,
        duration: 130,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.zoomBg.setStrokeStyle(2, 0xe8f0ff);
        },
      });
    }

    this.shieldBadge.setVisible(Boolean(snap.hasHeartShield));

    this.musicBtnText.setText(snap.musicMuted ? '♪✕' : '♪');
    this.musicBtnText.setFontSize(snap.musicMuted ? '11px' : '15px');
    this.musicBtnText.setColor(snap.musicMuted ? '#ff7a8a' : '#fff2b2');
    this.musicBg.setFillStyle(snap.musicMuted ? 0x2b1422 : 0x141b38, 0.9);
    this.musicBg.setStrokeStyle(3, snap.musicMuted ? 0x944252 : 0xfff2b2);

    this.sfxBtnText.setText(snap.sfxMuted ? 'FX✕' : 'FX');
    this.sfxBtnText.setFontSize(snap.sfxMuted ? '10px' : '11px');
    this.sfxBtnText.setColor(snap.sfxMuted ? '#ff7a8a' : '#56f09f');
    this.sfxBg.setFillStyle(snap.sfxMuted ? 0x2b1422 : 0x141b38, 0.9);
    this.sfxBg.setStrokeStyle(3, snap.sfxMuted ? 0x944252 : 0x56f09f);

    if (snap.bossMaxHp && snap.bossMaxHp > 0 && (snap.bossHp ?? 0) > 0) {
      this.bossBarContainer.setVisible(true);
      this.bossTitleText.setText(snap.bossName ?? 'MEGA ROBO-VAC');
      this.bossBarFill.width = Math.round(
        344 * Phaser.Math.Clamp((snap.bossHp ?? 0) / snap.bossMaxHp, 0, 1),
      );
    } else {
      this.bossBarContainer.setVisible(false);
    }
  }
}
