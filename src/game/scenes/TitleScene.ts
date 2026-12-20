import Phaser from 'phaser';
import { IMAGE_ASSETS } from '../assets';
import { soundEngine } from '../audio/SoundEngine';
import { GAME_HEIGHT, GAME_VERSION, PIXEL_FONT } from '../config';
import { CHAPTERS, getLevelsByChapter, LEVELS } from '../levels';
import { getDifficultyProfile } from '../systems/DifficultyCurve';
import { formatScore } from '../systems/GameState';
import {
  saveStore,
  type TouchOpacityPreset,
  type TouchSizePreset,
} from '../systems/SaveStore';
import { getNextUnlockedOutfit, getOutfitDef } from '../systems/Wardrobe';
import { artBookModal } from '../ui/ArtBookModal';
import { mobileViewport } from '../ui/MobileViewport';
import { touchControls } from '../ui/TouchControls';

const TITLE_BACKDROP_SLIDES = [
  'title-hero',
  'title-slide-courtyard',
  'title-slide-bog',
  'title-slide-autumn',
  'title-slide-living',
  'title-slide-winter',
] as const;

interface FocusableButton {
  rect: Phaser.GameObjects.Rectangle;
  cursor: Phaser.GameObjects.Text;
  onConfirm: () => void;
  onFocus?: () => void;
}

/**
 * Native 720p Adaptive Widescreen HD Title Screen with dynamic rotating 16-bit backdrops,
 * "Small Paws. Big Zoomies." catchphrase, full keyboard + mouse/touch navigation across
 * the Title Menu, 5-Chapter × 4-Level (20-Level) Campaign Select with live postcard preview,
 * and Controls & Guide modal.
 */
export class TitleScene extends Phaser.Scene {
  private heroBg!: Phaser.GameObjects.Image;
  private heroBgNext!: Phaser.GameObjects.Image;
  private slideIndex = 0;
  private slideTimer?: Phaser.Time.TimerEvent;
  private slideDots: Phaser.GameObjects.Arc[] = [];
  private scrimTop!: Phaser.GameObjects.Rectangle;
  private titleTop!: Phaser.GameObjects.Text;
  private titleSub!: Phaser.GameObjects.Text;
  private tagline!: Phaser.GameObjects.Text;
  private saveBadge!: Phaser.GameObjects.Text;
  private versionLabel!: Phaser.GameObjects.Text;
  private musicRect!: Phaser.GameObjects.Rectangle;
  private musicLabel!: Phaser.GameObjects.Text;
  private sfxRect!: Phaser.GameObjects.Rectangle;
  private sfxLabel!: Phaser.GameObjects.Text;
  private fsRect?: Phaser.GameObjects.Rectangle;
  private fsLabel?: Phaser.GameObjects.Text;
  private installBtn?: Phaser.GameObjects.Container;
  private menuButtons: Array<{ container: Phaser.GameObjects.Container; offsetX: number }> = [];
  private mainFocusItems: FocusableButton[] = [];
  private mainFocusIndex = 0;

  private modal?: Phaser.GameObjects.Container;
  private activeModalKind: 'none' | 'world' | 'controls' = 'none';
  private selectedChapter: 1 | 2 | 3 | 4 | 5 = 1;
  private selectedOptionsTab: 'controls' | 'style' | 'audio' | 'touch' = 'controls';
  private worldFocusIndex = 0;
  private controlsFocusIndex = 0;
  private modalFocusItems: FocusableButton[] = [];
  private keyHandler?: (event: KeyboardEvent) => void;

  constructor() {
    super('TitleScene');
  }

  public create(): void {
    if (this.scene.isActive('HudScene')) {
      this.scene.stop('HudScene');
    }
    touchControls.setGameplayActive(false);

    this.input.once('pointerdown', () => soundEngine.unlock());
    this.input.keyboard?.once('keydown', () => soundEngine.unlock());
    soundEngine.playBgm('title');

    const w = this.scale.width;
    this.slideIndex = 0;
    this.mainFocusIndex = 0;
    this.activeModalKind = 'none';
    this.modal = undefined;
    this.modalFocusItems = [];

    // Dynamic Rotating 16-Bit Title Screen Backdrops (smooth cross-fade every 7.5s!)
    this.heroBg = this.add.image(w / 2, GAME_HEIGHT / 2, TITLE_BACKDROP_SLIDES[0]).setOrigin(0.5);
    this.heroBgNext = this.add
      .image(w / 2, GAME_HEIGHT / 2, TITLE_BACKDROP_SLIDES[1])
      .setOrigin(0.5)
      .setAlpha(0);

    this.scrimTop = this.add
      .rectangle(w / 2, GAME_HEIGHT / 2, w, GAME_HEIGHT, 0x0b1024, 0.28)
      .setOrigin(0.5);

    // Subtle interactive backdrop carousel dots along bottom edge
    this.slideDots = TITLE_BACKDROP_SLIDES.map((_key, i) => {
      const dot = this.add
        .circle(
          w / 2 + (i - 2.5) * 22,
          GAME_HEIGHT - 22,
          5,
          i === 0 ? 0xffe869 : 0xe8f0ff,
          i === 0 ? 0.95 : 0.45,
        )
        .setStrokeStyle(2, 0x141b38)
        .setInteractive({ useHandCursor: true })
        .setDepth(5);
      dot.on('pointerdown', () => this.crossFadeToSlide(i));
      return dot;
    });

    this.slideTimer = this.time.addEvent({
      delay: 7500,
      loop: true,
      callback: () => {
        if (!this.modal) {
          this.crossFadeToSlide((this.slideIndex + 1) % TITLE_BACKDROP_SLIDES.length);
        }
      },
    });

    // Silently lazy-load remaining HD biome backdrops, rotating title slides & story cards in the background
    let queuedLazy = 0;
    for (const asset of IMAGE_ASSETS) {
      if (!this.textures.exists(asset.key)) {
        this.load.image(asset.key, `${asset.path}?v=${GAME_VERSION}`);
        queuedLazy += 1;
      }
    }
    if (queuedLazy > 0) {
      this.load.start();
    }

    // Crisp HD Title Banner in the open upper band
    this.titleTop = this.add
      .text(w / 2, 92, "SÕSSU'S", {
        fontFamily: PIXEL_FONT,
        fontSize: '52px',
        color: '#ffe869',
        stroke: '#141b38',
        strokeThickness: 12,
        resolution: 2,
      })
      .setOrigin(0.5);

    this.titleSub = this.add
      .text(w / 2, 166, 'ADVENTURE', {
        fontFamily: PIXEL_FONT,
        fontSize: '38px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 10,
        resolution: 2,
      })
      .setOrigin(0.5);

    this.tagline = this.add
      .text(w / 2, 218, 'Small Paws. Big Zoomies.', {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#fff5b8',
        stroke: '#141b38',
        strokeThickness: 6,
        resolution: 2,
      })
      .setOrigin(0.5);

    // Save summary badge (tracks all 60 Blue Diamonds across 20 levels!)
    const save = saveStore.get();
    const totalDiamondsAvailable = LEVELS.length * 3;
    this.saveBadge = this.add.text(
      28,
      26,
      `BEST: ${formatScore(save.bestScore)}   ◆ ${save.diamondsFoundIds.length}/${totalDiamondsAvailable}`,
      {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#fff2b2',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      },
    );

    // Classic bottom-right version label (auto-injected from package.json)
    this.versionLabel = this.add
      .text(w - 20, GAME_HEIGHT - 14, `v${GAME_VERSION}`, {
        fontFamily: PIXEL_FONT,
        fontSize: '10px',
        color: '#e8f0ff',
        stroke: '#141b38',
        strokeThickness: 4,
        resolution: 2,
      })
      .setOrigin(1, 1)
      .setAlpha(0.75)
      .setDepth(5);

    // Independent SFX & Music (BGM) toggle buttons (top right)
    this.sfxRect = this.add
      .rectangle(w - 84, 40, 132, 44, 0x141b38, 0.9)
      .setStrokeStyle(3, soundEngine.isSfxMuted() ? 0xff7a8a : 0x56f09f)
      .setInteractive({ useHandCursor: true });
    this.sfxLabel = this.add
      .text(w - 84, 40, soundEngine.isSfxMuted() ? 'SFX: OFF' : 'SFX: ON', {
        fontFamily: PIXEL_FONT,
        fontSize: '12px',
        color: soundEngine.isSfxMuted() ? '#ff8e9e' : '#56f09f',
        resolution: 2,
      })
      .setOrigin(0.5);
    this.sfxRect.on('pointerdown', () => this.toggleSfxMute());

    this.musicRect = this.add
      .rectangle(w - 226, 40, 132, 44, 0x141b38, 0.9)
      .setStrokeStyle(3, soundEngine.isMusicMuted() ? 0xff7a8a : 0xfff2b2)
      .setInteractive({ useHandCursor: true });
    this.musicLabel = this.add
      .text(w - 226, 40, soundEngine.isMusicMuted() ? 'BGM: OFF' : 'BGM: ON', {
        fontFamily: PIXEL_FONT,
        fontSize: '12px',
        color: soundEngine.isMusicMuted() ? '#ff8e9e' : '#fff2b2',
        resolution: 2,
      })
      .setOrigin(0.5);
    this.musicRect.on('pointerdown', () => this.toggleMusicMute());

    // Fullscreen button (top right, left of BGM)
    if (mobileViewport.isFullscreenSupported()) {
      this.fsRect = this.add
        .rectangle(w - 374, 40, 144, 44, 0x141b38, 0.9)
        .setStrokeStyle(3, 0x68f4ff)
        .setInteractive({ useHandCursor: true });
      this.fsLabel = this.add
        .text(w - 374, 40, 'FULLSCREEN', {
          fontFamily: PIXEL_FONT,
          fontSize: '11px',
          color: '#68f4ff',
          resolution: 2,
        })
        .setOrigin(0.5);
      this.fsRect.on('pointerdown', () => {
        void mobileViewport.toggleFullscreen();
      });
    }

    // Optional PWA Install button
    const installRect = this.add
      .rectangle(0, 0, 184, 42, 0x2c8a4b, 0.95)
      .setStrokeStyle(3, 0xffe869)
      .setInteractive({ useHandCursor: true });
    const installTxt = this.add
      .text(0, 0, 'INSTALL APP', {
        fontFamily: PIXEL_FONT,
        fontSize: '12px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5);
    installRect.on('pointerdown', () => {
      void mobileViewport.promptInstall();
    });
    this.installBtn = this.add.container(w - 112, 96, [installRect, installTxt]);

    // Main Menu Buttons tucked neatly in the lower band with full keyboard focus support!
    this.menuButtons = [];
    this.mainFocusItems = [];

    const mainSpecs: Array<{
      y: number;
      offsetX: number;
      width: number;
      label: string;
      fill: number;
      onClick: () => void;
    }> = [
      {
        y: 466,
        offsetX: 0,
        width: 448,
        label: 'PLAY ADVENTURE',
        fill: 0x2c8a4b,
        onClick: () => this.startAdventure(1),
      },
      {
        y: 540,
        offsetX: 0,
        width: 448,
        label: 'LEVEL SELECT (20)',
        fill: 0x243466,
        onClick: () => {
          soundEngine.unlock();
          soundEngine.playMenuSelect();
          this.worldFocusIndex = 0;
          this.openWorldSelectModal();
        },
      },
      {
        y: 614,
        offsetX: -116,
        width: 216,
        label: 'CONTROLS',
        fill: 0x243466,
        onClick: () => {
          soundEngine.unlock();
          soundEngine.playMenuSelect();
          this.selectedOptionsTab = 'controls';
          this.controlsFocusIndex = 0;
          this.openControlsModal();
        },
      },
      {
        y: 614,
        offsetX: 116,
        width: 216,
        label: 'ART BOOK',
        fill: 0x52316e,
        onClick: () => {
          soundEngine.unlock();
          soundEngine.playMenuSelect();
          artBookModal.open();
        },
      },
    ];

    mainSpecs.forEach((spec, idx) => {
      const { container, focusable } = this.makeFocusableButton(
        w / 2 + spec.offsetX,
        spec.y,
        spec.width,
        spec.label,
        spec.fill,
        spec.onClick,
        () => {
          if (this.activeModalKind === 'none') {
            this.setMainFocus(idx);
          }
        },
      );
      this.menuButtons.push({ container, offsetX: spec.offsetX });
      this.mainFocusItems.push(focusable);
    });

    this.applyFocusStyles(this.mainFocusItems, this.mainFocusIndex);
    this.layout(w);

    // Unified Keyboard Navigation across Title Screen, Level Select Modal & Controls Modal!
    this.keyHandler = (event: KeyboardEvent) => this.handleKeyDown(event);
    this.input.keyboard?.on('keydown', this.keyHandler);

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.cameras.main?.setViewport(0, 0, gameSize.width, gameSize.height);
      this.layout(gameSize.width);
      if (this.activeModalKind === 'world') this.openWorldSelectModal();
      else if (this.activeModalKind === 'controls') this.openControlsModal();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, handleResize);

    const unsubViewport = mobileViewport.onStateChange(() => {
      this.layout(this.scale.width);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.slideTimer?.remove(false);
      if (this.keyHandler) {
        this.input.keyboard?.off('keydown', this.keyHandler);
        this.keyHandler = undefined;
      }
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
      unsubViewport();
    });
  }

  private toggleMusicMute(): void {
    soundEngine.unlock();
    const muted = soundEngine.toggleMusicMute();
    this.musicLabel.setText(muted ? 'BGM: OFF' : 'BGM: ON');
    this.musicLabel.setColor(muted ? '#ff8e9e' : '#fff2b2');
    this.musicRect.setStrokeStyle(3, muted ? 0xff7a8a : 0xfff2b2);
    soundEngine.playMenuMove();
  }

  private toggleSfxMute(): void {
    soundEngine.unlock();
    const muted = soundEngine.toggleSfxMute();
    this.sfxLabel.setText(muted ? 'SFX: OFF' : 'SFX: ON');
    this.sfxLabel.setColor(muted ? '#ff8e9e' : '#56f09f');
    this.sfxRect.setStrokeStyle(3, muted ? 0xff7a8a : 0x56f09f);
    if (!muted) {
      soundEngine.playMenuSelect();
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    // Pause Phaser menu keyboard handling while the native HTML Art Book dialog is open
    if (artBookModal.isOpen()) return;

    const code = event.code;
    const isUp = code === 'ArrowUp' || code === 'KeyW';
    const isDown = code === 'ArrowDown' || code === 'KeyS';
    const isLeft = code === 'ArrowLeft' || code === 'KeyA';
    const isRight = code === 'ArrowRight' || code === 'KeyD';
    const isConfirm = code === 'Enter' || code === 'Space';
    const isBack = code === 'Escape' || code === 'Backspace';

    if (isUp || isDown || isLeft || isRight || isConfirm || code === 'Tab') {
      event.preventDefault();
    }

    if (code === 'KeyM' && this.activeModalKind === 'none') {
      this.toggleMusicMute();
      return;
    }
    if (code === 'KeyN' && this.activeModalKind === 'none') {
      this.toggleSfxMute();
      return;
    }

    // 1. Main Title Menu 2D navigation: 0=PLAY, 1=LEVEL SELECT, [2=CONTROLS, 3=ART BOOK]
    if (this.activeModalKind === 'none') {
      if (isUp) {
        const idx = this.mainFocusIndex;
        const next = idx === 0 ? 2 : idx === 1 ? 0 : 1;
        this.setMainFocus(next);
        soundEngine.playMenuMove();
      } else if (isDown) {
        const idx = this.mainFocusIndex;
        const next = idx === 0 ? 1 : idx === 1 ? 2 : 0;
        this.setMainFocus(next);
        soundEngine.playMenuMove();
      } else if (isLeft) {
        if (this.mainFocusIndex === 2 || this.mainFocusIndex === 3) {
          this.setMainFocus(this.mainFocusIndex === 2 ? 3 : 2);
        } else {
          this.crossFadeToSlide(
            (this.slideIndex - 1 + TITLE_BACKDROP_SLIDES.length) % TITLE_BACKDROP_SLIDES.length,
          );
        }
        soundEngine.playMenuMove();
      } else if (isRight) {
        if (this.mainFocusIndex === 2 || this.mainFocusIndex === 3) {
          this.setMainFocus(this.mainFocusIndex === 2 ? 3 : 2);
        } else {
          this.crossFadeToSlide((this.slideIndex + 1) % TITLE_BACKDROP_SLIDES.length);
        }
        soundEngine.playMenuMove();
      } else if (isConfirm) {
        this.mainFocusItems[this.mainFocusIndex]?.onConfirm();
      }
      return;
    }

    // 2. Level Select (5 Chapters × 4 Levels + Back) modal navigation
    if (this.activeModalKind === 'world') {
      if (isBack) {
        soundEngine.playMenuMove();
        this.closeModal();
        return;
      }
      if (isLeft) {
        const nextCh = (((this.selectedChapter - 2 + 5) % 5) + 1) as 1 | 2 | 3 | 4 | 5;
        this.selectedChapter = nextCh;
        this.worldFocusIndex = Math.min(this.worldFocusIndex, 3);
        soundEngine.playMenuMove();
        this.openWorldSelectModal();
        return;
      }
      if (isRight) {
        const nextCh = ((this.selectedChapter % 5) + 1) as 1 | 2 | 3 | 4 | 5;
        this.selectedChapter = nextCh;
        this.worldFocusIndex = Math.min(this.worldFocusIndex, 3);
        soundEngine.playMenuMove();
        this.openWorldSelectModal();
        return;
      }
      if (isUp) {
        this.worldFocusIndex =
          (this.worldFocusIndex - 1 + this.modalFocusItems.length) % this.modalFocusItems.length;
        this.applyFocusStyles(this.modalFocusItems, this.worldFocusIndex);
        soundEngine.playMenuMove();
        return;
      }
      if (isDown) {
        this.worldFocusIndex = (this.worldFocusIndex + 1) % this.modalFocusItems.length;
        this.applyFocusStyles(this.modalFocusItems, this.worldFocusIndex);
        soundEngine.playMenuMove();
        return;
      }
      if (isConfirm) {
        this.modalFocusItems[this.worldFocusIndex]?.onConfirm();
      }
      return;
    }

    // 3. Tabbed Controls & Settings modal navigation (←/→ switch tabs, ↑/↓ pick option)
    if (this.activeModalKind === 'controls') {
      if (isBack) {
        soundEngine.playMenuMove();
        this.closeModal();
        return;
      }
      const tabs: Array<'controls' | 'style' | 'audio' | 'touch'> = [
        'controls',
        'style',
        'audio',
        'touch',
      ];
      if (isLeft) {
        const idx = tabs.indexOf(this.selectedOptionsTab);
        this.selectedOptionsTab = tabs[(idx - 1 + tabs.length) % tabs.length];
        this.controlsFocusIndex = 0;
        soundEngine.playMenuMove();
        this.openControlsModal();
        return;
      }
      if (isRight) {
        const idx = tabs.indexOf(this.selectedOptionsTab);
        this.selectedOptionsTab = tabs[(idx + 1) % tabs.length];
        this.controlsFocusIndex = 0;
        soundEngine.playMenuMove();
        this.openControlsModal();
        return;
      }
      if (isUp) {
        this.controlsFocusIndex =
          (this.controlsFocusIndex - 1 + this.modalFocusItems.length) %
          this.modalFocusItems.length;
        this.applyFocusStyles(this.modalFocusItems, this.controlsFocusIndex);
        soundEngine.playMenuMove();
        return;
      }
      if (isDown || code === 'Tab') {
        this.controlsFocusIndex = (this.controlsFocusIndex + 1) % this.modalFocusItems.length;
        this.applyFocusStyles(this.modalFocusItems, this.controlsFocusIndex);
        soundEngine.playMenuMove();
        return;
      }
      if (isConfirm) {
        this.modalFocusItems[this.controlsFocusIndex]?.onConfirm();
      }
    }
  }

  private setMainFocus(index: number): void {
    this.mainFocusIndex = index;
    this.applyFocusStyles(this.mainFocusItems, this.mainFocusIndex);
  }

  private applyFocusStyles(items: FocusableButton[], activeIdx: number): void {
    items.forEach((item, i) => {
      const focused = i === activeIdx;
      item.rect.setStrokeStyle(focused ? 5 : 3, focused ? 0xffe869 : 0x9cb3e0);
      item.rect.setScale(focused ? 1.03 : 1);
      item.cursor.setVisible(focused);
      if (focused) {
        item.onFocus?.();
      }
    });
  }

  private closeModal(): void {
    this.modal?.destroy();
    this.modal = undefined;
    this.modalFocusItems = [];
    this.activeModalKind = 'none';
    this.applyFocusStyles(this.mainFocusItems, this.mainFocusIndex);
  }

  private crossFadeToSlide(nextIdx: number): void {
    if (nextIdx === this.slideIndex || !this.heroBg?.active || !this.heroBgNext?.active) return;
    const nextKey = TITLE_BACKDROP_SLIDES[nextIdx];
    if (!this.textures.exists(nextKey)) return; // Skip cleanly until background lazy-load finishes
    this.slideIndex = nextIdx;
    this.tweens.killTweensOf(this.heroBgNext);

    const w = this.scale.width;
    this.heroBgNext.setTexture(nextKey).setAlpha(0);
    const nextScale = Math.max(w / this.heroBgNext.width, GAME_HEIGHT / this.heroBgNext.height);
    this.heroBgNext.setPosition(w / 2, GAME_HEIGHT / 2).setScale(nextScale);

    this.updateSlideDots();

    this.tweens.add({
      targets: this.heroBgNext,
      alpha: 1,
      duration: 900,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (!this.heroBg?.active || !this.heroBgNext?.active) return;
        this.heroBg.setTexture(nextKey);
        const bgScale = Math.max(
          this.scale.width / this.heroBg.width,
          GAME_HEIGHT / this.heroBg.height,
        );
        this.heroBg.setPosition(this.scale.width / 2, GAME_HEIGHT / 2).setScale(bgScale);
        this.heroBgNext.setAlpha(0);
      },
    });
  }

  private updateSlideDots(): void {
    this.slideDots.forEach((dot, i) => {
      if (!dot.active) return;
      dot.setFillStyle(
        i === this.slideIndex ? 0xffe869 : 0xe8f0ff,
        i === this.slideIndex ? 0.95 : 0.45,
      );
      dot.setScale(i === this.slideIndex ? 1.25 : 1);
    });
  }

  private startAdventure(levelIndex: number): void {
    soundEngine.unlock();
    soundEngine.playSheltieBoof();
    if (mobileViewport.isTouchDevice() && !mobileViewport.isFullscreen()) {
      void mobileViewport.enterLandscapeFullscreen();
    }
    this.scene.start('StoryCardScene', {
      levelIndex,
      carryScore: 0,
      carryBones: 0,
    });
  }

  private layout(width: number): void {
    const safe = mobileViewport.getSafeGameInsets();
    const cx = width / 2;
    const leftEdge = safe.left;
    const rightEdge = width - safe.right;

    // Slight 1.07x overscan eliminates thin letterbox bars on rotating gallery slides
    // and lifts Sõssu slightly higher so PLAY ADVENTURE clears her lower paws!
    const coverScale =
      Math.max(width / this.heroBg.width, GAME_HEIGHT / this.heroBg.height) * 1.07;
    this.heroBg.setPosition(cx, GAME_HEIGHT / 2 - 22).setScale(coverScale);
    const nextScale =
      Math.max(width / this.heroBgNext.width, GAME_HEIGHT / this.heroBgNext.height) * 1.07;
    this.heroBgNext.setPosition(cx, GAME_HEIGHT / 2 - 22).setScale(nextScale);
    this.scrimTop.setPosition(cx, GAME_HEIGHT / 2).setSize(width, GAME_HEIGHT);

    this.slideDots.forEach((dot, i) => {
      dot.setPosition(cx + (i - (TITLE_BACKDROP_SLIDES.length - 1) / 2) * 22, GAME_HEIGHT - 22);
    });

    this.titleTop.setX(cx);
    this.titleSub.setX(cx);
    this.tagline.setX(cx);
    for (const btn of this.menuButtons) {
      btn.container.setX(cx + btn.offsetX);
    }

    this.saveBadge.setX(28 + leftEdge);
    this.versionLabel.setX(rightEdge - 20);

    this.sfxRect.setX(rightEdge - 84);
    this.sfxLabel.setX(rightEdge - 84);

    this.musicRect.setX(rightEdge - 226);
    this.musicLabel.setX(rightEdge - 226);

    if (this.fsRect && this.fsLabel) {
      this.fsRect.setX(rightEdge - 374);
      this.fsLabel.setX(rightEdge - 374);
      this.fsLabel.setText(mobileViewport.isFullscreen() ? 'EXIT FULL' : 'FULLSCREEN');
    }

    if (this.installBtn) {
      this.installBtn.setPosition(rightEdge - 112, 98);
      this.installBtn.setVisible(mobileViewport.canPromptInstall());
    }
  }

  public update(): void {
    // Rotating key art backdrops cross-fade smoothly via Phaser tweens
  }

  private openWorldSelectModal(): void {
    this.modal?.destroy();
    this.activeModalKind = 'world';
    this.modalFocusItems = [];
    const w = this.scale.width;
    const cx = w / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add.rectangle(cx, cy, w, GAME_HEIGHT, 0x090e1f, 0.86).setInteractive();
    const bg = this.add
      .rectangle(cx, cy, 1080, 624, 0x141b38, 1)
      .setStrokeStyle(5, 0xffe869);
    const title = this.add
      .text(cx, cy - 268, 'SELECT CHAPTER & LEVEL (20 LEVELS)', {
        fontFamily: PIXEL_FONT,
        fontSize: '20px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0.5);

    const items: Phaser.GameObjects.GameObject[] = [dimmer, bg, title];
    const save = saveStore.get();

    // 5 Chapter Tabs across the top of the modal
    CHAPTERS.forEach((ch, idx) => {
      const tx = cx - 404 + idx * 202;
      const ty = cy - 208;
      const isSelected = ch.chapter === this.selectedChapter;
      const tabRect = this.add
        .rectangle(tx, ty, 190, 44, isSelected ? ch.accentColor : 0x1d274d)
        .setStrokeStyle(isSelected ? 4 : 2, isSelected ? 0xffe869 : 0x6f86b8)
        .setInteractive({ useHandCursor: true });
      const tabTxt = this.add
        .text(tx, ty, ch.shortName, {
          fontFamily: PIXEL_FONT,
          fontSize: '11px',
          color: isSelected ? '#ffffff' : '#b8c8eb',
          resolution: 2,
        })
        .setOrigin(0.5);
      tabRect.on('pointerdown', () => {
        this.selectedChapter = ch.chapter;
        this.worldFocusIndex = 0;
        soundEngine.playMenuMove();
        this.openWorldSelectModal();
      });
      items.push(tabRect, tabTxt);
    });

    const activeChapter = CHAPTERS.find((c) => c.chapter === this.selectedChapter) ?? CHAPTERS[0];
    const chapterLevels = getLevelsByChapter(this.selectedChapter);
    const chapterDiff = getDifficultyProfile(chapterLevels[0]);

    const chapterHeading = this.add
      .text(
        cx,
        cy - 156,
        `${activeChapter.fullName.toUpperCase()}   ${chapterDiff.starsText} ${chapterDiff.label}`,
        {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
          color: chapterDiff.accentHex,
          resolution: 2,
        },
      )
      .setOrigin(0.5);
    items.push(chapterHeading);

    // Right-hand Live 16:9 Postcard Preview (updates automatically on keyboard ↑/↓ OR hover!)
    const previewX = cx + 286;
    const previewY = cy + 2;
    const previewW = 368;
    const previewH = 207;
    const previewFrame = this.add
      .rectangle(previewX, previewY, previewW + 14, previewH + 14, 0x0d1329)
      .setStrokeStyle(4, 0xe8f0ff);
    const previewImg = this.add
      .image(previewX, previewY, chapterLevels[0].storyCardKey)
      .setDisplaySize(previewW, previewH);
    const previewCaption = this.add
      .text(previewX, previewY + 136, chapterLevels[0].subtitle, {
        fontFamily: PIXEL_FONT,
        fontSize: '11px',
        color: '#ffe869',
        align: 'center',
        wordWrap: { width: 380 },
        resolution: 2,
      })
      .setOrigin(0.5);
    items.push(previewFrame, previewImg, previewCaption);

    // Left-hand 4 Stage Buttons for the selected chapter
    chapterLevels.forEach((lvl, idx) => {
      const y = cy - 92 + idx * 74;
      const bx = cx - 210;
      const diamondsInLevel = save.diamondsFoundIds.filter((id) =>
        id.startsWith(`l${lvl.index}-`),
      ).length;
      const hasNoDamage = save.noDamageLevels.includes(lvl.index);
      const hasSpeed = save.speedClearLevels.includes(lvl.index);
      const masteryBadges = `${hasNoDamage ? '♥' : ''}${hasSpeed ? '⚡' : ''}`;
      const bossTag = lvl.isBossLevel ? ' ★' : '';
      const label = `${lvl.chapter}-${lvl.stage}: ${lvl.title.toUpperCase()}${bossTag}`;
      const gemLabel = `${masteryBadges ? `${masteryBadges} ` : ''}◆ ${diamondsInLevel}/3`;
      const fill = lvl.isBossLevel ? 0x6b2442 : activeChapter.accentColor;

      const rect = this.add
        .rectangle(bx, y, 560, 56, fill)
        .setStrokeStyle(3, 0x9cb3e0)
        .setInteractive({ useHandCursor: true });
      const cursor = this.add
        .text(bx - 268, y, '▶', {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
          color: '#ffe869',
          resolution: 2,
        })
        .setOrigin(0, 0.5)
        .setVisible(false);
      const txt = this.add
        .text(bx - 246, y, label, {
          fontFamily: PIXEL_FONT,
          fontSize: '11px',
          color: '#ffffff',
          resolution: 2,
        })
        .setOrigin(0, 0.5);
      const gemTxt = this.add
        .text(bx + 264, y, gemLabel, {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
          color: diamondsInLevel >= 3 ? '#68f4ff' : '#ffe869',
          resolution: 2,
        })
        .setOrigin(1, 0.5);

      const onFocus = () => {
        previewImg.setTexture(lvl.storyCardKey).setDisplaySize(previewW, previewH);
        previewCaption.setText(lvl.subtitle);
      };
      const onConfirm = () => this.startAdventure(lvl.index);

      rect.on('pointerover', () => {
        this.worldFocusIndex = idx;
        this.applyFocusStyles(this.modalFocusItems, this.worldFocusIndex);
      });
      rect.on('pointerdown', onConfirm);

      this.modalFocusItems.push({ rect, cursor, onConfirm, onFocus });
      items.push(rect, cursor, txt, gemTxt);
    });

    const legend = this.add
      .text(cx - 210, cy + 178, '♥ NO-DMG   ⚡ SPEED   ◆ GEMS   ★ BOSS', {
        fontFamily: PIXEL_FONT,
        fontSize: '9px',
        color: '#b8c8eb',
        resolution: 2,
      })
      .setOrigin(0.5);
    items.push(legend);

    // Focusable BOSS RUSH button (3-4 -> 4-4 -> 5-3 -> 5-4!) & BACK button
    const rushIdx = chapterLevels.length;
    const { container: rushBtn, focusable: rushFocus } = this.makeFocusableButton(
      cx - 170,
      cy + 226,
      300,
      '★ BOSS RUSH',
      0x6b2442,
      () => {
        soundEngine.playSheltieBoof();
        if (mobileViewport.isTouchDevice() && !mobileViewport.isFullscreen()) {
          void mobileViewport.enterLandscapeFullscreen();
        }
        this.scene.start('StoryCardScene', {
          levelIndex: 12,
          carryScore: 0,
          carryBones: 0,
          bossRush: true,
        });
      },
      () => {
        this.worldFocusIndex = rushIdx;
        this.applyFocusStyles(this.modalFocusItems, this.worldFocusIndex);
      },
    );
    this.modalFocusItems.push(rushFocus);
    items.push(rushBtn);

    const backIdx = chapterLevels.length + 1;
    const { container: backBtn, focusable: backFocus } = this.makeFocusableButton(
      cx + 170,
      cy + 226,
      260,
      'BACK',
      0x5c2b3d,
      () => {
        soundEngine.playMenuMove();
        this.closeModal();
      },
      () => {
        this.worldFocusIndex = backIdx;
        this.applyFocusStyles(this.modalFocusItems, this.worldFocusIndex);
      },
    );
    this.modalFocusItems.push(backFocus);
    items.push(backBtn);

    const hint = this.add
      .text(cx, cy + 282, '←/→ CHAPTER   ↑/↓ LEVEL   ENTER/SPACE PLAY   ESC BACK', {
        fontFamily: PIXEL_FONT,
        fontSize: '10px',
        color: '#9cb3e0',
        resolution: 2,
      })
      .setOrigin(0.5);
    items.push(hint);

    this.modal = this.add.container(0, 0, items).setDepth(30);
    this.worldFocusIndex = Math.max(0, Math.min(this.worldFocusIndex, this.modalFocusItems.length - 1));
    this.applyFocusStyles(this.modalFocusItems, this.worldFocusIndex);
  }

  private openControlsModal(): void {
    this.modal?.destroy();
    this.activeModalKind = 'controls';
    this.modalFocusItems = [];
    const w = this.scale.width;
    const cx = w / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add.rectangle(cx, cy, w, GAME_HEIGHT, 0x090e1f, 0.84).setInteractive();
    const bg = this.add
      .rectangle(cx, cy, 1020, 616, 0x141b38, 1)
      .setStrokeStyle(5, 0x68f4ff);
    const title = this.add
      .text(cx, cy - 266, 'CONTROLS & SETTINGS', {
        fontFamily: PIXEL_FONT,
        fontSize: '21px',
        color: '#68f4ff',
        resolution: 2,
      })
      .setOrigin(0.5);

    const items: Phaser.GameObjects.GameObject[] = [dimmer, bg, title];

    // 4 Clean Tabs across the top (identical interaction pattern to Level Select!)
    const tabDefs: Array<{
      id: 'controls' | 'style' | 'audio' | 'touch';
      label: string;
      accent: number;
    }> = [
      { id: 'controls', label: 'CONTROLS', accent: 0x2c8a4b },
      { id: 'style', label: 'PLAY & STYLE', accent: 0x4f2c6e },
      { id: 'audio', label: 'AUDIO', accent: 0x1e5c7a },
      {
        id: 'touch',
        label: mobileViewport.isTouchDevice() ? 'TOUCH' : 'TOUCH (MOBILE)',
        accent: 0x8a5a1c,
      },
    ];

    tabDefs.forEach((t, idx) => {
      const tx = cx - 348 + idx * 232;
      const ty = cy - 208;
      const isSelected = t.id === this.selectedOptionsTab;
      const tabRect = this.add
        .rectangle(tx, ty, 220, 44, isSelected ? t.accent : 0x1d274d)
        .setStrokeStyle(isSelected ? 4 : 2, isSelected ? 0xffe869 : 0x6f86b8)
        .setInteractive({ useHandCursor: true });
      const tabTxt = this.add
        .text(tx, ty, t.label, {
          fontFamily: PIXEL_FONT,
          fontSize: '10px',
          color: isSelected ? '#ffffff' : '#b8c8eb',
          resolution: 2,
        })
        .setOrigin(0.5);
      tabRect.on('pointerdown', () => {
        this.selectedOptionsTab = t.id;
        this.controlsFocusIndex = 0;
        soundEngine.playMenuMove();
        this.openControlsModal();
      });
      items.push(tabRect, tabTxt);
    });

    const saved = saveStore.get();
    const opacityOrder: TouchOpacityPreset[] = ['ghost', 'balanced', 'bold'];
    const opacityLabels: Record<TouchOpacityPreset, string> = {
      ghost: 'GHOST 24%',
      balanced: 'MED 45%',
      bold: 'BOLD 70%',
    };
    const sizeOrder: TouchSizePreset[] = ['compact', 'comfortable', 'large'];
    const sizeLabels: Record<TouchSizePreset, string> = {
      compact: 'COMPACT',
      comfortable: 'NORMAL',
      large: 'LARGE',
    };
    const volSteps = [1, 0.75, 0.5, 0.25];
    const nextVol = (v: number) => {
      const idx = volSteps.findIndex((s) => Math.abs(s - v) < 0.05);
      return volSteps[(idx + 1) % volSteps.length];
    };
    const outfitDef = getOutfitDef(saved.selectedOutfit);
    const hasVibrate =
      typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

    const addOpt = (
      colX: number,
      rowY: number,
      wBtn: number,
      label: string,
      fill: number,
      idx: number,
      onClick: () => void,
    ) => {
      const { container, focusable } = this.makeFocusableButton(
        colX,
        rowY,
        wBtn,
        label,
        fill,
        () => {
          soundEngine.playMenuSelect();
          onClick();
          this.controlsFocusIndex = idx;
          this.openControlsModal();
        },
        () => {
          this.controlsFocusIndex = idx;
          this.applyFocusStyles(this.modalFocusItems, this.controlsFocusIndex);
        },
      );
      this.modalFocusItems.push(focusable);
      items.push(container);
    };

    if (this.selectedOptionsTab === 'controls') {
      const guide = this.add
        .text(
          cx,
          cy + 14,
          [
            'MOVE:          ← / → or A / D   (Mobile: Sliding D-Pad)',
            'DROP / POUNCE: ↓ / S            (Mobile: Swipe ▾ or Down Btn)',
            'JUMP:          Space / W / ↑    (Double Jump in mid-air!)',
            'BOOF!:         Z / J / F        (Herding bark + stun wave)',
            'ZOOMIES:       Shift / X / K    (Smash crates & enemies!)',
            'AUDIO:         M (Music Mute)  /  N (SFX Mute)',
            'MENUS:         Arrows + Enter / Space  /  Esc Back',
            '',
            'SHELTIE TIPS:',
            '• Hold still near hidden gems for golden Sniff-Trail sparkles!',
            '• Greet checkpoint dogs for +1 HP & 8s rainbow Buddy Cheer!',
            '• Bark at crows & snowballs to drop shiny rewards!',
          ].join('\n'),
          {
            fontFamily: PIXEL_FONT,
            fontSize: '12px',
            color: '#f2f7ff',
            align: 'left',
            lineSpacing: 14,
            resolution: 2,
          },
        )
        .setOrigin(0.5);
      items.push(guide);
    } else if (this.selectedOptionsTab === 'style') {
      const sub = this.add
        .text(cx, cy - 134, 'Customize Sõssu’s look, forgiveness toggles & speedrun ghost.', {
          fontFamily: PIXEL_FONT,
          fontSize: '10px',
          color: '#b8c8eb',
          resolution: 2,
        })
        .setOrigin(0.5);
      items.push(sub);

      addOpt(cx, cy - 80, 480, `OUTFIT: ${outfitDef.shortLabel}`, 0x4f2c6e, 0, () => {
        const next = getNextUnlockedOutfit(saveStore.get().selectedOutfit, saveStore.get());
        saveStore.setSelectedOutfit(next);
      });
      const outfitNote = this.add
        .text(cx, cy - 36, `${outfitDef.name} — ${outfitDef.unlockHint}`, {
          fontFamily: PIXEL_FONT,
          fontSize: '9px',
          color: '#ffe869',
          resolution: 2,
        })
        .setOrigin(0.5);
      items.push(outfitNote);

      addOpt(
        cx,
        cy + 16,
        480,
        `ASSIST MODE: ${saved.assistMode ? 'ON' : 'OFF'}`,
        saved.assistMode ? 0x2c8a4b : 0x243466,
        1,
        () => {
          saveStore.setAssistMode(!saveStore.get().assistMode);
        },
      );
      const assistNote = this.add
        .text(cx, cy + 56, 'Zero-HP pit rescue, extra coyote time & 2× i-frames', {
          fontFamily: PIXEL_FONT,
          fontSize: '8.5px',
          color: '#9cb3e0',
          resolution: 2,
        })
        .setOrigin(0.5);
      items.push(assistNote);

      addOpt(
        cx,
        cy + 100,
        480,
        `SCREEN SHAKE: ${saved.reduceShake ? 'REDUCED' : 'FULL'}`,
        0x243466,
        2,
        () => {
          saveStore.setReduceShake(!saveStore.get().reduceShake);
        },
      );
      addOpt(
        cx,
        cy + 166,
        480,
        `GHOST SÕSSU: ${saved.ghostEnabled ? 'ON' : 'OFF'}`,
        0x243466,
        3,
        () => {
          saveStore.setGhostEnabled(!saveStore.get().ghostEnabled);
        },
      );
    } else if (this.selectedOptionsTab === 'audio') {
      const sub = this.add
        .text(cx, cy - 134, 'Adjust chiptune Music (BGM) and Sound Effects (SFX) separately.', {
          fontFamily: PIXEL_FONT,
          fontSize: '10px',
          color: '#b8c8eb',
          resolution: 2,
        })
        .setOrigin(0.5);
      items.push(sub);

      addOpt(
        cx,
        cy - 60,
        440,
        `MUSIC (BGM): ${soundEngine.isMusicMuted() ? 'OFF' : 'ON'}`,
        soundEngine.isMusicMuted() ? 0x5c2b3d : 0x243466,
        0,
        () => {
          this.toggleMusicMute();
        },
      );
      addOpt(
        cx,
        cy + 14,
        440,
        `BGM VOLUME: ${Math.round(saved.musicVolume * 100)}%`,
        0x243466,
        1,
        () => {
          soundEngine.setMusicVolume(nextVol(soundEngine.getMusicVolume()));
        },
      );
      addOpt(
        cx,
        cy + 94,
        440,
        `SFX: ${soundEngine.isSfxMuted() ? 'OFF' : 'ON'}`,
        soundEngine.isSfxMuted() ? 0x5c2b3d : 0x2c8a4b,
        2,
        () => {
          this.toggleSfxMute();
        },
      );
      addOpt(
        cx,
        cy + 168,
        440,
        `SFX VOLUME: ${Math.round(saved.sfxVolume * 100)}%`,
        0x243466,
        3,
        () => {
          soundEngine.setSfxVolume(nextVol(soundEngine.getSfxVolume()));
        },
      );
    } else {
      const sub = this.add
        .text(
          cx,
          cy - 134,
          mobileViewport.isTouchDevice()
            ? 'Tune on-screen touch controls for your phone or tablet.'
            : 'Preview & customize mobile touch controls (auto-enabled on phones).',
          {
            fontFamily: PIXEL_FONT,
            fontSize: '10px',
            color: '#b8c8eb',
            resolution: 2,
          },
        )
        .setOrigin(0.5);
      items.push(sub);

      addOpt(
        cx - 176,
        cy - 54,
        328,
        `TOUCH UI: ${saved.touchControlsForced ? 'ON' : 'AUTO'}`,
        0x243466,
        0,
        () => {
          saveStore.setTouchControlsForced(!saveStore.get().touchControlsForced);
          touchControls.applyUserSettings();
        },
      );
      addOpt(
        cx + 176,
        cy - 54,
        328,
        `GLASS: ${opacityLabels[saved.touchOpacity]}`,
        0x243466,
        1,
        () => {
          const cur = saveStore.get().touchOpacity;
          saveStore.setTouchOpacity(
            opacityOrder[(opacityOrder.indexOf(cur) + 1) % opacityOrder.length],
          );
          touchControls.applyUserSettings();
        },
      );
      addOpt(
        cx - 176,
        cy + 26,
        328,
        `SIZE: ${sizeLabels[saved.touchSize]}`,
        0x243466,
        2,
        () => {
          const cur = saveStore.get().touchSize;
          saveStore.setTouchSize(sizeOrder[(sizeOrder.indexOf(cur) + 1) % sizeOrder.length]);
          touchControls.applyUserSettings();
        },
      );
      addOpt(
        cx + 176,
        cy + 26,
        328,
        `DOWN BTN: ${saved.touchDownButton ? 'ON' : 'OFF'}`,
        saved.touchDownButton ? 0x6b2f9e : 0x243466,
        3,
        () => {
          saveStore.setTouchDownButton(!saveStore.get().touchDownButton);
          touchControls.applyUserSettings();
        },
      );
      addOpt(
        cx,
        cy + 106,
        380,
        hasVibrate ? `HAPTICS: ${saved.touchHaptics ? 'ON' : 'OFF'}` : 'HAPTICS: MOBILE ONLY',
        hasVibrate ? 0x243466 : 0x1d233d,
        4,
        () => {
          if (hasVibrate) {
            saveStore.setTouchHaptics(!saveStore.get().touchHaptics);
            touchControls.applyUserSettings();
          }
        },
      );
    }

    const closeIdx = this.modalFocusItems.length;
    const { container: closeBtn, focusable: closeFocus } = this.makeFocusableButton(
      cx,
      cy + 236,
      260,
      'CLOSE',
      0x5c2b3d,
      () => {
        soundEngine.playMenuMove();
        this.closeModal();
      },
      () => {
        this.controlsFocusIndex = closeIdx;
        this.applyFocusStyles(this.modalFocusItems, this.controlsFocusIndex);
      },
    );
    this.modalFocusItems.push(closeFocus);
    items.push(closeBtn);

    const hint = this.add
      .text(cx, cy + 286, '←/→ TAB   ↑/↓ SELECT   ENTER/SPACE CONFIRM   ESC CLOSE', {
        fontFamily: PIXEL_FONT,
        fontSize: '10px',
        color: '#9cb3e0',
        resolution: 2,
      })
      .setOrigin(0.5);
    items.push(hint);

    this.modal = this.add.container(0, 0, items).setDepth(30);
    this.controlsFocusIndex = Math.max(
      0,
      Math.min(this.controlsFocusIndex, this.modalFocusItems.length - 1),
    );
    this.applyFocusStyles(this.modalFocusItems, this.controlsFocusIndex);
  }

  private makeFocusableButton(
    x: number,
    y: number,
    w: number,
    label: string,
    fill: number,
    onConfirm: () => void,
    onHover: () => void,
    slim = false,
  ): { container: Phaser.GameObjects.Container; focusable: FocusableButton } {
    const rect = this.add
      .rectangle(0, 0, w, slim ? 48 : 56, fill)
      .setStrokeStyle(3, 0x9cb3e0)
      .setInteractive({ useHandCursor: true });
    const compact = w <= 240;
    const cursor = this.add
      .text(-w / 2 + (compact ? 14 : 18), 0, '▶', {
        fontFamily: PIXEL_FONT,
        fontSize: slim ? '11px' : compact ? '13px' : '15px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0, 0.5)
      .setVisible(false);
    const txt = this.add
      .text(compact ? 6 : 0, 0, label, {
        fontFamily: PIXEL_FONT,
        fontSize: slim ? '12px' : compact ? '14px' : '15px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5);

    rect.on('pointerover', onHover);
    rect.on('pointerdown', onConfirm);

    const container = this.add.container(x, y, [rect, cursor, txt]);
    return { container, focusable: { rect, cursor, onConfirm } };
  }
}
