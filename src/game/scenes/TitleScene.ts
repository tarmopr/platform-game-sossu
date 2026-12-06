import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { GAME_HEIGHT, GAME_WIDTH, PIXEL_FONT, TILE_SIZE } from '../config';
import { LEVELS } from '../levels';
import { formatScore } from '../systems/GameState';
import { saveStore } from '../systems/SaveStore';
import { touchControls } from '../ui/TouchControls';

/**
 * Native 1280x720 HD Title Screen with razor-sharp typography, smooth animated
 * Sõssu gallop/idle preview, World Select, and crisp Controls & Sheltie Guide modal.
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

    // Seamless 2560x720 HD parallax forest backdrop + crisp 64x64 grass strip
    this.bgTile = this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg-forest')
      .setOrigin(0, 0);

    for (let x = 0; x < GAME_WIDTH + TILE_SIZE; x += TILE_SIZE) {
      this.add.image(x + TILE_SIZE / 2, GAME_HEIGHT - TILE_SIZE / 2, 'tile-forest-top');
    }
    this.add.image(186, GAME_HEIGHT - 74, 'prop-wildflower');
    this.add.image(1040, GAME_HEIGHT - 74, 'prop-wildflower');

    // Smoothly animated Sõssu running joyfully on the title meadow!
    const sossu = this.add
      .sprite(260, GAME_HEIGHT - 102, 'sossu-run-sheet')
      .setScale(1.15);
    sossu.anims.play('sossu-run');

    const bone = this.add.image(386, GAME_HEIGHT - 146, 'item-bone').setScale(1.1);
    this.tweens.add({
      targets: bone,
      y: bone.y - 12,
      angle: 10,
      duration: 720,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Friendly dog friend wagging happily on the right side
    const friend = this.add.image(1056, GAME_HEIGHT - 100, 'npc-dog');
    this.tweens.add({
      targets: friend,
      y: friend.y - 6,
      scaleY: 1.04,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Crisp HD Title Banner (Estonian Õ!)
    this.add
      .text(GAME_WIDTH / 2, 108, "SÕSSU'S", {
        fontFamily: PIXEL_FONT,
        fontSize: '52px',
        color: '#ffe869',
        stroke: '#141b38',
        strokeThickness: 12,
        resolution: 2,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 184, 'ADVENTURE', {
        fontFamily: PIXEL_FONT,
        fontSize: '40px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 10,
        resolution: 2,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 236, 'A European Shetland Sheepdog Platformer', {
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
    this.add.text(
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
    const muteRect = this.add
      .rectangle(GAME_WIDTH - 96, 40, 152, 44, 0x141b38, 0.9)
      .setStrokeStyle(3, 0xe8f0ff)
      .setInteractive({ useHandCursor: true });
    this.muteLabel = this.add
      .text(GAME_WIDTH - 96, 40, soundEngine.isMuted() ? 'SFX: OFF' : 'SFX: ON', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: soundEngine.isMuted() ? '#ff8e9e' : '#56f09f',
        resolution: 2,
      })
      .setOrigin(0.5);
    muteRect.on('pointerdown', () => {
      soundEngine.unlock();
      const muted = soundEngine.toggleMute();
      this.muteLabel.setText(muted ? 'SFX: OFF' : 'SFX: ON');
      this.muteLabel.setColor(muted ? '#ff8e9e' : '#56f09f');
    });

    // Main Menu Buttons
    this.makeButton(GAME_WIDTH / 2, 332, 'PLAY ADVENTURE', 0x2c8a4b, () => {
      soundEngine.unlock();
      soundEngine.playSheltieBoof();
      this.scene.start('StoryCardScene', {
        levelIndex: 1,
        carryScore: 0,
        carryBones: 0,
      });
    });

    this.makeButton(GAME_WIDTH / 2, 412, 'WORLD SELECT', 0x243466, () => {
      soundEngine.unlock();
      this.openWorldSelectModal();
    });

    this.makeButton(GAME_WIDTH / 2, 492, 'CONTROLS & GUIDE', 0x243466, () => {
      soundEngine.unlock();
      this.openControlsModal();
    });

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (!this.modal) {
        soundEngine.unlock();
        soundEngine.playSheltieBoof();
        this.scene.start('StoryCardScene', { levelIndex: 1, carryScore: 0, carryBones: 0 });
      }
    });
  }

  public update(_time: number, delta: number): void {
    this.bgTile.tilePositionX += (delta / 1000) * 42;
  }

  private openWorldSelectModal(): void {
    this.modal?.destroy();
    const dimmer = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x090e1f, 0.84)
      .setInteractive();
    const bg = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 840, 480, 0x141b38, 1)
      .setStrokeStyle(5, 0xffe869);
    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 184, 'SELECT WORLD', {
        fontFamily: PIXEL_FONT,
        fontSize: '24px',
        color: '#ffe869',
        resolution: 2,
      })
      .setOrigin(0.5);

    const items: Phaser.GameObjects.GameObject[] = [dimmer, bg, title];
    const save = saveStore.get();

    LEVELS.forEach((lvl, idx) => {
      const y = GAME_HEIGHT / 2 - 84 + idx * 92;
      const diamondsInWorld = save.diamondsFoundIds.filter((id) =>
        id.startsWith(`l${lvl.index}-`),
      ).length;
      const label = `W${lvl.index}: ${lvl.title.toUpperCase()}   ◆ ${diamondsInWorld}/3`;
      const btn = this.makeWideButton(GAME_WIDTH / 2, y, 720, label, 0x243466, () => {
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
      GAME_HEIGHT / 2 + 188,
      260,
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
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x090e1f, 0.84)
      .setInteractive();
    const bg = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 980, 560, 0x141b38, 1)
      .setStrokeStyle(5, 0x68f4ff);
    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 224, "SÕSSU'S CONTROLS & GUIDE", {
        fontFamily: PIXEL_FONT,
        fontSize: '22px',
        color: '#68f4ff',
        resolution: 2,
      })
      .setOrigin(0.5);

    const body = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 - 24,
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
      GAME_WIDTH / 2 - 180,
      GAME_HEIGHT / 2 + 216,
      360,
      `TOUCH UI: ${touchForced ? 'ON' : 'AUTO'}`,
      0x243466,
      () => {
        const next = !saveStore.get().touchControlsForced;
        saveStore.setTouchControlsForced(next);
        this.openControlsModal();
      },
    );

    const closeBtn = this.makeWideButton(
      GAME_WIDTH / 2 + 220,
      GAME_HEIGHT / 2 + 216,
      240,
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
