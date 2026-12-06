import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { GAME_HEIGHT, PIXEL_FONT, TILE_SIZE } from '../config';
import { LEVELS } from '../levels';
import { formatScore } from '../systems/GameState';
import { saveStore } from '../systems/SaveStore';
import { mobileViewport } from '../ui/MobileViewport';
import { touchControls } from '../ui/TouchControls';

/**
 * Native 720p Adaptive Widescreen HD Title Screen with razor-sharp typography,
 * smooth animated Sõssu gallop preview, World Select, Controls & Sheltie Guide modal,
 * Fullscreen Landscape trigger, and PWA Install button when available.
 */
export class TitleScene extends Phaser.Scene {
  private bgTile!: Phaser.GameObjects.TileSprite;
  private groundTile!: Phaser.GameObjects.TileSprite;
  private flowerLeft!: Phaser.GameObjects.Image;
  private flowerRight!: Phaser.GameObjects.Image;
  private sossu!: Phaser.GameObjects.Sprite;
  private bone!: Phaser.GameObjects.Sprite;
  private friend!: Phaser.GameObjects.Sprite;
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

    // Seamless 2560x720 HD parallax forest backdrop + seamless 64x64 grass strip
    this.bgTile = this.add.tileSprite(0, 0, w, GAME_HEIGHT, 'bg-forest').setOrigin(0, 0);
    this.groundTile = this.add
      .tileSprite(0, GAME_HEIGHT - TILE_SIZE, w, TILE_SIZE, 'tile-forest-top')
      .setOrigin(0, 0);

    this.flowerLeft = this.add.image(186, GAME_HEIGHT - 74, 'prop-wildflower');
    this.flowerRight = this.add.image(w - 240, GAME_HEIGHT - 74, 'prop-wildflower');

    // Smoothly animated Sõssu running joyfully on the title meadow!
    this.sossu = this.add
      .sprite(260, GAME_HEIGHT - 120, 'sossu-run-sheet')
      .setScale(1.1);
    this.sossu.anims.play('sossu-run');

    this.bone = this.add.sprite(390, GAME_HEIGHT - 146, 'item-bone-sheet').setScale(1.1);
    this.bone.anims.play('item-bone-shine');
    this.tweens.add({
      targets: this.bone,
      y: this.bone.y - 12,
      angle: 10,
      duration: 720,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Friendly dog friend wagging happily on the right side
    this.friend = this.add.sprite(w - 224, GAME_HEIGHT - 100, 'npc-dog-sheet');
    this.friend.anims.play('npc-dog-wag');

    // Crisp HD Title Banner (Estonian Õ!)
    this.titleTop = this.add
      .text(w / 2, 108, "SÕSSU'S", {
        fontFamily: PIXEL_FONT,
        fontSize: '52px',
        color: '#ffe869',
        stroke: '#141b38',
        strokeThickness: 12,
        resolution: 2,
      })
      .setOrigin(0.5);

    this.titleSub = this.add
      .text(w / 2, 184, 'ADVENTURE', {
        fontFamily: PIXEL_FONT,
        fontSize: '40px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 10,
        resolution: 2,
      })
      .setOrigin(0.5);

    this.tagline = this.add
      .text(w / 2, 236, 'A European Shetland Sheepdog Platformer', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#d8f4ff',
        stroke: '#141b38',
        strokeThickness: 5,
        resolution: 2,
      })
      .setOrigin(0.5);

    // Save summary badge
    const save = saveStore.get();
    this.saveBadge = this.add.text(
      28,
      26,
      `BEST: ${formatScore(save.bestScore)}   ◆ ${save.diamondsFoundIds.length}/9`,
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

    // Optional PWA Install button (visible only when browser exposes beforeinstallprompt)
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

    // Main Menu Buttons
    this.menuButtons = [
      this.makeButton(w / 2, 332, 'PLAY ADVENTURE', 0x2c8a4b, () => {
        this.startAdventure(1);
      }),
      this.makeButton(w / 2, 412, 'WORLD SELECT', 0x243466, () => {
        soundEngine.unlock();
        this.openWorldSelectModal();
      }),
      this.makeButton(w / 2, 492, 'CONTROLS & GUIDE', 0x243466, () => {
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
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
      unsubViewport();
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

    this.bgTile.setSize(width, GAME_HEIGHT);
    this.groundTile.setSize(width, TILE_SIZE);

    this.titleTop.setX(cx);
    this.titleSub.setX(cx);
    this.tagline.setX(cx);
    for (const btn of this.menuButtons) {
      btn.setX(cx);
    }

    // Meadow characters scale outward gracefully on ultrawide screens while keeping balanced framing
    const sideOffset = Math.min(460, Math.round(cx - 220));
    this.sossu.setX(Math.max(150 + leftEdge, cx - sideOffset));
    this.bone.setX(this.sossu.x + 130);
    this.flowerLeft.setX(Math.max(84 + leftEdge, this.sossu.x - 74));

    this.friend.setX(Math.min(rightEdge - 140, cx + sideOffset));
    this.flowerRight.setX(this.friend.x - 16);

    // Top corners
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

  public update(_time: number, delta: number): void {
    this.bgTile.tilePositionX += (delta / 1000) * 42;
  }

  private openWorldSelectModal(): void {
    this.modal?.destroy();
    this.activeModalKind = 'world';
    const w = this.scale.width;
    const cx = w / 2;
    const cy = GAME_HEIGHT / 2;

    const dimmer = this.add.rectangle(cx, cy, w, GAME_HEIGHT, 0x090e1f, 0.84).setInteractive();
    const bg = this.add
      .rectangle(cx, cy, 840, 480, 0x141b38, 1)
      .setStrokeStyle(5, 0xffe869);
    const title = this.add
      .text(cx, cy - 184, 'SELECT WORLD', {
        fontFamily: PIXEL_FONT,
        fontSize: '24px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0.5);

    const items: Phaser.GameObjects.GameObject[] = [dimmer, bg, title];
    const save = saveStore.get();

    LEVELS.forEach((lvl, idx) => {
      const y = cy - 84 + idx * 92;
      const diamondsInWorld = save.diamondsFoundIds.filter((id) =>
        id.startsWith(`l${lvl.index}-`),
      ).length;
      const label = `W${lvl.index}: ${lvl.title.toUpperCase()}   ◆ ${diamondsInWorld}/3`;
      const btn = this.makeWideButton(cx, y, 720, label, 0x243466, () => {
        this.startAdventure(lvl.index);
      });
      items.push(btn);
    });

    const closeBtn = this.makeWideButton(cx, cy + 188, 260, 'BACK', 0x5c2b3d, () => {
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
          'ZOOMIES:  Shift / X / K  (Gamepad B) — Sprint dash across gaps',
          '',
          'SHELTIE TRAITS & TIPS:',
          '• Jump UP right through floating platforms & shelves from below!',
          '• Never barks at dogs — greets dog friends with ♥ hearts!',
          '• Bark at cats & crows to chase them or drop shiny loot!',
          '• Bark at mischief-makers & rollers to scold them ("behave!")',
          '• Pause near hidden secrets to see Sõssu\'s curious "?" head-tilt!',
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
      .rectangle(0, 0, w, 60, fill)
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
