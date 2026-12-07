import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { GAME_HEIGHT, PIXEL_FONT } from '../config';
import { CHAPTERS, getLevelsByChapter, LEVELS } from '../levels';
import { formatScore } from '../systems/GameState';
import { saveStore } from '../systems/SaveStore';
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

/**
 * Native 720p Adaptive Widescreen HD Title Screen with dynamic rotating 16-bit backdrops,
 * "Small Paws. Big Zoomies." catchphrase, 5-Chapter × 4-Level (20-Level) Campaign Select
 * with live postcard preview, Controls & Guide modal, Fullscreen Landscape, and PWA Install.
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
  private muteRect!: Phaser.GameObjects.Rectangle;
  private muteLabel!: Phaser.GameObjects.Text;
  private fsRect?: Phaser.GameObjects.Rectangle;
  private fsLabel?: Phaser.GameObjects.Text;
  private installBtn?: Phaser.GameObjects.Container;
  private menuButtons: Phaser.GameObjects.Container[] = [];
  private modal?: Phaser.GameObjects.Container;
  private activeModalKind: 'none' | 'world' | 'controls' = 'none';
  private selectedChapter: 1 | 2 | 3 | 4 | 5 = 1;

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
        .circle(w / 2 + (i - 2.5) * 22, GAME_HEIGHT - 22, 5, i === 0 ? 0xffe869 : 0xe8f0ff, i === 0 ? 0.95 : 0.45)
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

    // Mute toggle button (top right)
    this.muteRect = this.add
      .rectangle(w - 96, 40, 152, 44, 0x141b38, 0.9)
      .setStrokeStyle(3, 0xe8f0ff)
      .setInteractive({ useHandCursor: true });
    this.muteLabel = this.add
      .text(w - 96, 40, soundEngine.isMuted() ? 'SFX: OFF' : 'SFX: ON', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: soundEngine.isMuted() ? '#ff8e9e' : '#56f09f',
        resolution: 2,
      })
      .setOrigin(0.5);
    this.muteRect.on('pointerdown', () => {
      const muted = soundEngine.toggleMute();
      this.muteLabel.setText(muted ? 'SFX: OFF' : 'SFX: ON');
      this.muteLabel.setColor(muted ? '#ff8e9e' : '#56f09f');
    });

    // Fullscreen button (top right, left of SFX)
    if (mobileViewport.isFullscreenSupported()) {
      this.fsRect = this.add
        .rectangle(w - 266, 40, 168, 44, 0x141b38, 0.9)
        .setStrokeStyle(3, 0x68f4ff)
        .setInteractive({ useHandCursor: true });
      this.fsLabel = this.add
        .text(w - 266, 40, 'FULLSCREEN', {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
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

    // Main Menu Buttons tucked neatly in the lower band so the rotating key art shines!
    this.menuButtons = [
      this.makeButton(w / 2, 466, 'PLAY ADVENTURE', 0x2c8a4b, () => {
        this.startAdventure(1);
      }),
      this.makeButton(w / 2, 540, 'LEVEL SELECT (20)', 0x243466, () => {
        soundEngine.unlock();
        this.openWorldSelectModal();
      }),
      this.makeButton(w / 2, 614, 'CONTROLS & GUIDE', 0x243466, () => {
        soundEngine.unlock();
        this.openControlsModal();
      }),
    ];

    this.layout(w);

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

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (!this.modal) {
        this.startAdventure(1);
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.slideTimer?.remove(false);
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
      unsubViewport();
    });
  }

  private crossFadeToSlide(nextIdx: number): void {
    if (nextIdx === this.slideIndex || !this.heroBg?.active || !this.heroBgNext?.active) return;
    const nextKey = TITLE_BACKDROP_SLIDES[nextIdx];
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
      dot.setFillStyle(i === this.slideIndex ? 0xffe869 : 0xe8f0ff, i === this.slideIndex ? 0.95 : 0.45);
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

    const coverScale = Math.max(width / this.heroBg.width, GAME_HEIGHT / this.heroBg.height);
    this.heroBg.setPosition(cx, GAME_HEIGHT / 2).setScale(coverScale);
    const nextScale = Math.max(width / this.heroBgNext.width, GAME_HEIGHT / this.heroBgNext.height);
    this.heroBgNext.setPosition(cx, GAME_HEIGHT / 2).setScale(nextScale);
    this.scrimTop.setPosition(cx, GAME_HEIGHT / 2).setSize(width, GAME_HEIGHT);

    this.slideDots.forEach((dot, i) => {
      dot.setPosition(cx + (i - (TITLE_BACKDROP_SLIDES.length - 1) / 2) * 22, GAME_HEIGHT - 22);
    });

    this.titleTop.setX(cx);
    this.titleSub.setX(cx);
    this.tagline.setX(cx);
    for (const btn of this.menuButtons) {
      btn.setX(cx);
    }

    this.saveBadge.setX(28 + leftEdge);

    this.muteRect.setX(rightEdge - 96);
    this.muteLabel.setX(rightEdge - 96);

    if (this.fsRect && this.fsLabel) {
      this.fsRect.setX(rightEdge - 266);
      this.fsLabel.setX(rightEdge - 266);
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
    const w = this.scale.width;
    const cx = w / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add.rectangle(cx, cy, w, GAME_HEIGHT, 0x090e1f, 0.86).setInteractive();
    const bg = this.add
      .rectangle(cx, cy, 1080, 610, 0x141b38, 1)
      .setStrokeStyle(5, 0xffe869);
    const title = this.add
      .text(cx, cy - 262, 'SELECT CHAPTER & LEVEL (20 LEVELS)', {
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
      const ty = cy - 202;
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
        this.openWorldSelectModal();
      });
      items.push(tabRect, tabTxt);
    });

    const activeChapter = CHAPTERS.find((c) => c.chapter === this.selectedChapter) ?? CHAPTERS[0];
    const chapterLevels = getLevelsByChapter(this.selectedChapter);

    const chapterHeading = this.add
      .text(cx, cy - 150, activeChapter.fullName.toUpperCase(), {
        fontFamily: PIXEL_FONT,
        fontSize: '13px',
        color: '#b8f7ff',
        resolution: 2,
      })
      .setOrigin(0.5);
    items.push(chapterHeading);

    // Right-hand Live 16:9 Postcard Preview (updates on level hover!)
    const previewX = cx + 286;
    const previewY = cy + 8;
    const previewW = 368;
    const previewH = 207;
    const previewFrame = this.add
      .rectangle(previewX, previewY, previewW + 14, previewH + 14, 0x0d1329)
      .setStrokeStyle(4, 0xe8f0ff);
    const previewImg = this.add
      .image(previewX, previewY, chapterLevels[0].storyCardKey)
      .setDisplaySize(previewW, previewH);
    const previewCaption = this.add
      .text(previewX, previewY + 138, chapterLevels[0].subtitle, {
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
      const y = cy - 86 + idx * 78;
      const bx = cx - 210;
      const diamondsInLevel = save.diamondsFoundIds.filter((id) =>
        id.startsWith(`l${lvl.index}-`),
      ).length;
      const bossTag = lvl.isBossLevel ? ' ★' : '';
      const label = `${lvl.chapter}-${lvl.stage}: ${lvl.title.toUpperCase()}${bossTag}`;
      const gemLabel = `◆ ${diamondsInLevel}/3`;
      const fill = lvl.isBossLevel ? 0x6b2442 : activeChapter.accentColor;

      const rect = this.add
        .rectangle(bx, y, 560, 60, fill)
        .setStrokeStyle(3, 0xfff2b2)
        .setInteractive({ useHandCursor: true });
      const txt = this.add
        .text(bx - 262, y, label, {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
          color: '#ffffff',
          resolution: 2,
        })
        .setOrigin(0, 0.5);
      const gemTxt = this.add
        .text(bx + 262, y, gemLabel, {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
          color: diamondsInLevel >= 3 ? '#68f4ff' : '#ffe869',
          resolution: 2,
        })
        .setOrigin(1, 0.5);

      rect.on('pointerover', () => {
        rect.setScale(1.02);
        previewImg.setTexture(lvl.storyCardKey).setDisplaySize(previewW, previewH);
        previewCaption.setText(lvl.subtitle);
      });
      rect.on('pointerout', () => rect.setScale(1));
      rect.on('pointerdown', () => this.startAdventure(lvl.index));
      items.push(rect, txt, gemTxt);
    });

    const closeBtn = this.makeWideButton(cx, cy + 252, 260, 'BACK', 0x5c2b3d, () => {
      this.modal?.destroy();
      this.modal = undefined;
      this.activeModalKind = 'none';
    });
    items.push(closeBtn);

    this.modal = this.add.container(0, 0, items).setDepth(30);
  }

  private openControlsModal(): void {
    this.modal?.destroy();
    this.activeModalKind = 'controls';
    const w = this.scale.width;
    const cx = w / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add.rectangle(cx, cy, w, GAME_HEIGHT, 0x090e1f, 0.84).setInteractive();
    const bg = this.add
      .rectangle(cx, cy, 980, 560, 0x141b38, 1)
      .setStrokeStyle(5, 0x68f4ff);
    const title = this.add
      .text(cx, cy - 224, "SÕSSU'S CONTROLS & GUIDE", {
        fontFamily: PIXEL_FONT,
        fontSize: '22px',
        color: '#68f4ff',
        resolution: 2,
      })
      .setOrigin(0.5);

    const body = this.add
      .text(
        cx,
        cy - 24,
        [
          'MOVE:     Arrows / WASD  (Gamepad Stick)',
          'JUMP:     Space / W / Up (Gamepad A) — Double Jump in mid-air!',
          'BOOF!:    Z / J / F      (Gamepad X) — High-pitched Sheltie bark',
          'ZOOMIES:  Shift / X / K  (Gamepad B) — Smash enemies & crates!',
          '',
          'SHELTIE TRAITS & TIPS:',
          '• Jump UP right through floating platforms & shelves from below!',
          '• Never barks at dogs — greets dog friends with ♥ hearts!',
          '• Bounce sky-high on backyard trampolines, cushions & snowbanks!',
          '• Bark at Mega Robo-Vac & snowballs first to stun or shatter them!',
          '• Pause near hidden secrets to see Sõssu\'s curious "?" bubble!',
        ].join('\n'),
        {
          fontFamily: PIXEL_FONT,
          fontSize: '13px',
          color: '#f2f7ff',
          align: 'left',
          lineSpacing: 13,
          resolution: 2,
        },
      )
      .setOrigin(0.5);

    const touchForced = saveStore.get().touchControlsForced;
    const touchBtn = this.makeWideButton(
      cx - 180,
      cy + 216,
      360,
      `TOUCH UI: ${touchForced ? 'ON' : 'AUTO'}`,
      0x243466,
      () => {
        const next = !saveStore.get().touchControlsForced;
        saveStore.setTouchControlsForced(next);
        this.openControlsModal();
      },
    );

    const closeBtn = this.makeWideButton(cx + 220, cy + 216, 240, 'CLOSE', 0x5c2b3d, () => {
      this.modal?.destroy();
      this.modal = undefined;
      this.activeModalKind = 'none';
    });

    this.modal = this.add
      .container(0, 0, [dimmer, bg, title, body, touchBtn, closeBtn])
      .setDepth(30);
  }

  private makeButton(
    x: number,
    y: number,
    label: string,
    fill: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    return this.makeWideButton(x, y, 448, label, fill, onClick);
  }

  private makeWideButton(
    x: number,
    y: number,
    w: number,
    label: string,
    fill: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const rect = this.add
      .rectangle(0, 0, w, 58, fill)
      .setStrokeStyle(4, 0xfff2b2)
      .setInteractive({ useHandCursor: true });
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5);

    rect.on('pointerover', () => rect.setScale(1.03));
    rect.on('pointerout', () => rect.setScale(1));
    rect.on('pointerdown', onClick);
    return this.add.container(x, y, [rect, txt]);
  }
}
