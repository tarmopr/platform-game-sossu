import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { GAME_HEIGHT, GAME_WIDTH, PIXEL_FONT, TILE_SIZE } from '../config';
import { LEVELS } from '../levels';
import { formatScore } from '../systems/GameState';
import { saveStore } from '../systems/SaveStore';
import { touchControls } from '../ui/TouchControls';

/**
 * Animated Title Screen for Sõssu's Adventure featuring scrolling Pine Forest parallax,
 * bouncing Sõssu hero sprite, World Select, Controls & Sheltie Guide modal, and Audio toggle.
 */
export class TitleScene extends Phaser.Scene {
  private bgTile!: Phaser.GameObjects.TileSprite;
  private modal?: Phaser.GameObjects.Container;
  private muteLabel!: Phaser.GameObjects.Text;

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

    // Parallax forest backdrop + grassy foreground strip
    this.bgTile = this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg-forest')
      .setOrigin(0, 0);

    for (let x = 0; x < GAME_WIDTH + TILE_SIZE; x += TILE_SIZE) {
      this.add.image(x + 16, GAME_HEIGHT - 16, 'tile-forest-top');
    }
    this.add.image(96, GAME_HEIGHT - 38, 'prop-wildflower');
    this.add.image(520, GAME_HEIGHT - 38, 'prop-wildflower');

    // Animated Sõssu hero & floating bone on the title meadow
    const sossu = this.add.image(132, GAME_HEIGHT - 54, 'sossu-jump').setScale(1.25);
    this.tweens.add({
      targets: sossu,
      y: sossu.y - 10,
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const bone = this.add.image(196, GAME_HEIGHT - 74, 'item-bone').setScale(1.15);
    this.tweens.add({
      targets: bone,
      y: bone.y - 6,
      angle: 12,
      duration: 720,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Friendly dog friend waving on the right side
    const friend = this.add.image(528, GAME_HEIGHT - 50, 'npc-dog');
    this.tweens.add({
      targets: friend,
      y: friend.y - 4,
      duration: 540,
      yoyo: true,
      repeat: -1,
    });

    // Title Banner (crisp Estonian Õ!)
    this.add
      .text(GAME_WIDTH / 2, 54, "SÕSSU'S", {
        fontFamily: PIXEL_FONT,
        fontSize: '26px',
        color: '#ffe869',
        stroke: '#141b38',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 92, 'ADVENTURE', {
        fontFamily: PIXEL_FONT,
        fontSize: '20px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 118, 'A Shetland Sheepdog Platformer', {
        fontFamily: PIXEL_FONT,
        fontSize: '7px',
        color: '#d8f4ff',
        stroke: '#141b38',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    // Save summary badge
    const save = saveStore.get();
    this.add
      .text(
        14,
        14,
        `BEST: ${formatScore(save.bestScore)}  ◆ ${save.diamondsFoundIds.length}/9`,
        {
          fontFamily: PIXEL_FONT,
          fontSize: '7px',
          color: '#fff2b2',
          stroke: '#141b38',
          strokeThickness: 3,
        },
      );

    // Mute toggle button (top right)
    const muteRect = this.add
      .rectangle(GAME_WIDTH - 46, 20, 74, 22, 0x141b38, 0.88)
      .setStrokeStyle(2, 0xe8f0ff)
      .setInteractive({ useHandCursor: true });
    this.muteLabel = this.add
      .text(GAME_WIDTH - 46, 20, soundEngine.isMuted() ? 'SFX: OFF' : 'SFX: ON', {
        fontFamily: PIXEL_FONT,
        fontSize: '7px',
        color: soundEngine.isMuted() ? '#ff8e9e' : '#56f09f',
      })
      .setOrigin(0.5);
    muteRect.on('pointerdown', () => {
      soundEngine.unlock();
      const muted = soundEngine.toggleMute();
      this.muteLabel.setText(muted ? 'SFX: OFF' : 'SFX: ON');
      this.muteLabel.setColor(muted ? '#ff8e9e' : '#56f09f');
    });

    // Main Menu Buttons
    this.makeButton(GAME_WIDTH / 2, 166, 'PLAY ADVENTURE', 0x2c8a4b, () => {
      soundEngine.unlock();
      soundEngine.playSheltieBoof();
      this.scene.start('StoryCardScene', {
        levelIndex: 1,
        carryScore: 0,
        carryBones: 0,
      });
    });

    this.makeButton(GAME_WIDTH / 2, 206, 'WORLD SELECT', 0x243466, () => {
      soundEngine.unlock();
      this.openWorldSelectModal();
    });

    this.makeButton(GAME_WIDTH / 2, 246, 'CONTROLS & GUIDE', 0x243466, () => {
      soundEngine.unlock();
      this.openControlsModal();
    });

    // Press Enter / Space shortcut to start immediately
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (!this.modal) {
        soundEngine.unlock();
        soundEngine.playSheltieBoof();
        this.scene.start('StoryCardScene', { levelIndex: 1, carryScore: 0, carryBones: 0 });
      }
    });
  }

  public update(_time: number, delta: number): void {
    this.bgTile.tilePositionX += (delta / 1000) * 18;
  }

  private openWorldSelectModal(): void {
    this.modal?.destroy();
    const dimmer = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x090e1f, 0.82)
      .setInteractive();
    const bg = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 420, 240, 0x141b38, 1)
      .setStrokeStyle(3, 0xffe869);
    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 92, 'SELECT WORLD', {
        fontFamily: PIXEL_FONT,
        fontSize: '12px',
        color: '#ffe869',
      })
      .setOrigin(0.5);

    const items: Phaser.GameObjects.GameObject[] = [dimmer, bg, title];
    const save = saveStore.get();

    LEVELS.forEach((lvl, idx) => {
      const y = GAME_HEIGHT / 2 - 42 + idx * 46;
      const diamondsInWorld = save.diamondsFoundIds.filter((id) =>
        id.startsWith(`l${lvl.index}-`),
      ).length;
      const label = `W${lvl.index}: ${lvl.title.toUpperCase()}  ◆${diamondsInWorld}/3`;
      const btn = this.makeWideButton(GAME_WIDTH / 2, y, 360, label, 0x243466, () => {
        soundEngine.playSheltieBoof();
        this.scene.start('StoryCardScene', {
          levelIndex: lvl.index,
          carryScore: 0,
          carryBones: 0,
        });
      });
      items.push(btn);
    });

    const closeBtn = this.makeWideButton(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 94,
      140,
      'BACK',
      0x5c2b3d,
      () => {
        this.modal?.destroy();
        this.modal = undefined;
      },
    );
    items.push(closeBtn);

    this.modal = this.add.container(0, 0, items).setDepth(30);
  }

  private openControlsModal(): void {
    this.modal?.destroy();
    const dimmer = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x090e1f, 0.82)
      .setInteractive();
    const bg = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 480, 266, 0x141b38, 1)
      .setStrokeStyle(3, 0x68f4ff);
    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 108, "SÕSSU'S CONTROLS & GUIDE", {
        fontFamily: PIXEL_FONT,
        fontSize: '10px',
        color: '#68f4ff',
      })
      .setOrigin(0.5);

    const body = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 - 22,
        [
          'MOVE: Arrows / WASD (Gamepad Stick)',
          'JUMP: Space / W / Up (Gamepad A) — Hold for higher!',
          'BOOF!: Z / J / F (Gamepad X) — High-pitched bark',
          'ZOOMIES: Shift / X / K (Gamepad B) — Sprint dash!',
          '',
          'SHELTIE TRAITS:',
          '• Never barks at dogs — greets them with ♥!',
          '• Bark at cats & crows to chase / drop loot!',
          '• Bark at mischief & rollers to yell "behave!"',
          '• Pause near secrets for Sõssu\'s "?" head-tilt!',
        ].join('\n'),
        {
          fontFamily: PIXEL_FONT,
          fontSize: '6.5px',
          color: '#f0f5ff',
          align: 'left',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5);

    const touchForced = saveStore.get().touchControlsForced;
    const touchBtn = this.makeWideButton(
      GAME_WIDTH / 2 - 90,
      GAME_HEIGHT / 2 + 102,
      195,
      `TOUCH UI: ${touchForced ? 'ON' : 'AUTO'}`,
      0x243466,
      () => {
        const next = !saveStore.get().touchControlsForced;
        saveStore.setTouchControlsForced(next);
        this.openControlsModal();
      },
    );

    const closeBtn = this.makeWideButton(
      GAME_WIDTH / 2 + 115,
      GAME_HEIGHT / 2 + 102,
      120,
      'CLOSE',
      0x5c2b3d,
      () => {
        this.modal?.destroy();
        this.modal = undefined;
      },
    );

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
    return this.makeWideButton(x, y, 224, label, fill, onClick);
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
      .rectangle(0, 0, w, 30, fill)
      .setStrokeStyle(2, 0xfff2b2)
      .setInteractive({ useHandCursor: true });
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '8px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    rect.on('pointerover', () => rect.setScale(1.03));
    rect.on('pointerout', () => rect.setScale(1));
    rect.on('pointerdown', onClick);
    return this.add.container(x, y, [rect, txt]);
  }
}
