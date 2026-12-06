import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PIXEL_FONT, TILE_SIZE } from '../config';
import { InputManager } from '../systems/InputManager';
import { MovementController } from '../systems/MovementController';

/**
 * PR #2 playable movement playground for verifying Sõssu's Mario-feel jumping,
 * coyote time, jump buffering, high-pitched Boof!, Zoomies dash, enemy stomp bounce,
 * friendly dog play-bow (never barking at dogs), and curiosity head-tilt near secrets.
 */
export class SandboxScene extends Phaser.Scene {
  private inputManager!: InputManager;
  private movement = new MovementController();
  private player!: Phaser.Physics.Arcade.Sprite;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private dummy!: Phaser.Physics.Arcade.Sprite;
  private friendlyDog!: Phaser.GameObjects.Sprite;
  private secretMarker!: Phaser.GameObjects.Zone;

  private statusText!: Phaser.GameObjects.Text;
  private bubbleText!: Phaser.GameObjects.Text;
  private zoomiesBarFill!: Phaser.GameObjects.Rectangle;
  private dummyStunMs = 0;

  constructor() {
    super('SandboxScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#63b8ff');
    this.physics.world.setBounds(0, 0, GAME_WIDTH * 2, GAME_HEIGHT);

    this.inputManager = new InputManager(this);
    this.movement.reset();

    // Distant pine/mountain backdrop silhouette
    this.drawBackdrop();

    // Platforms
    this.platforms = this.physics.add.staticGroup();
    for (let x = 0; x < GAME_WIDTH * 2; x += TILE_SIZE) {
      // Leave a gap around x = 352..416 for jumping & Zoomies testing
      if (x >= 352 && x < 416) continue;
      this.platforms.create(x + 16, GAME_HEIGHT - 16, 'tile-grass');
    }

    // Stepped ledges for variable jump & coyote time tests
    for (let i = 0; i < 4; i++) {
      this.platforms.create(160 + i * TILE_SIZE, 250, 'tile-grass');
    }
    for (let i = 0; i < 4; i++) {
      this.platforms.create(480 + i * TILE_SIZE, 224, 'tile-grass');
    }

    // Friendly Trail Dog NPC (near x = 180 on the left ledge)
    this.friendlyDog = this.add.sprite(205, 222, 'friendly-dog');

    // Secret sparkle zone on right ledge (triggers Sõssu's curious head-tilt when idle nearby)
    this.secretMarker = this.add.zone(560, 194, 48, 36);
    this.add
      .text(548, 174, '◆', { fontFamily: PIXEL_FONT, fontSize: '12px', color: '#6ff7ff' })
      .setOrigin(0.5);

    // Test grumpy mushroom dummy on right ground
    this.dummy = this.physics.add.sprite(520, GAME_HEIGHT - 48, 'dummy-mushroom');
    this.dummy.setBounce(0);
    this.dummy.setCollideWorldBounds(true);
    (this.dummy.body as Phaser.Physics.Arcade.Body).setAllowGravity(true);
    this.physics.add.collider(this.dummy, this.platforms);

    // Player Sõssu
    this.player = this.physics.add.sprite(72, GAME_HEIGHT - 64, 'sossu-placeholder');
    this.player.setCollideWorldBounds(true);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false); // Gravity is driven deterministically by MovementController
    body.setSize(24, 24).setOffset(6, 5);

    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.overlap(this.player, this.dummy, () => this.handleDummyOverlap());

    // Camera follow
    this.cameras.main.setBounds(0, 0, GAME_WIDTH * 2, GAME_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    // Floating speech / curiosity bubble
    this.bubbleText = this.add
      .text(0, 0, '', {
        fontFamily: PIXEL_FONT,
        fontSize: '8px',
        color: '#141b38',
        backgroundColor: '#ffffff',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(20);

    // Minimal HUD banner for PR #2 sandbox
    this.add
      .text(12, 10, "SÕSSU'S ADVENTURE — ENGINE SANDBOX", {
        fontFamily: PIXEL_FONT,
        fontSize: '9px',
        color: '#ffffff',
        stroke: '#141b38',
        strokeThickness: 3,
      })
      .setScrollFactor(0)
      .setDepth(30);

    this.statusText = this.add
      .text(12, 26, 'Arrows/WASD Move • Space Jump • Z Boof! • Shift Zoomies', {
        fontFamily: PIXEL_FONT,
        fontSize: '7px',
        color: '#fff2b2',
        stroke: '#141b38',
        strokeThickness: 3,
      })
      .setScrollFactor(0)
      .setDepth(30);

    // Zoomies cooldown indicator bar
    this.add
      .rectangle(GAME_WIDTH - 72, 16, 112, 10, 0x141b38, 0.85)
      .setScrollFactor(0)
      .setDepth(30);
    this.zoomiesBarFill = this.add
      .rectangle(GAME_WIDTH - 126, 16, 108, 6, 0x56f09f, 1)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(31);
  }

  public update(_time: number, delta: number): void {
    const dtMs = Math.min(delta, 50);
    const input = this.inputManager.poll();
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    this.movement.syncVelocity(body.velocity.x, body.velocity.y);

    const nearFriendlyDog =
      Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.friendlyDog.x,
        this.friendlyDog.y,
      ) < 76;

    const nearSecret =
      Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.secretMarker.x,
        this.secretMarker.y,
      ) < 64;

    const result = this.movement.step(dtMs, input, {
      grounded: body.blocked.down,
      nearFriendlyDog,
      nearSecret,
    });

    body.setVelocity(result.vx, result.vy);
    this.player.setFlipX(result.facing < 0);

    if (result.jumped) {
      this.spawnDust(this.player.x, this.player.y + 12);
    }

    if (result.boofAction === 'boof') {
      this.triggerBoofVisual();
    } else if (result.boofAction === 'play-bow') {
      this.triggerFriendlyPlayBow();
    }

    if (result.isZoomiesActive) {
      this.spawnZoomiesTrail();
    }

    // Curiosity head-tilt cue near secrets
    if (result.isCurious) {
      this.player.setAngle(result.facing * 8);
      this.showBubble('?', this.player.x, this.player.y - 22);
    } else if (!this.bubbleText.getData('locked')) {
      this.player.setAngle(0);
      this.bubbleText.setVisible(false);
    }

    // Respawn if fallen through test pit
    if (this.player.y > GAME_HEIGHT + 24) {
      this.player.setPosition(72, GAME_HEIGHT - 64);
      this.movement.reset();
    }

    // Update dummy patrol / stun
    if (this.dummyStunMs > 0) {
      this.dummyStunMs = Math.max(0, this.dummyStunMs - dtMs);
      this.dummy.setTint(0x9be7ff);
      this.dummy.setVelocityX(0);
    } else {
      this.dummy.clearTint();
      const patrolX = 520 + Math.sin(this.time.now / 700) * 45;
      this.dummy.setVelocityX((patrolX - this.dummy.x) * 4);
    }

    // Update Zoomies readiness HUD bar
    const readyRatio = 1 - result.zoomiesCooldownRatio;
    this.zoomiesBarFill.width = Math.round(108 * readyRatio);
    this.zoomiesBarFill.fillColor = readyRatio >= 1 ? 0x56f09f : 0xf6c453;

    this.statusText.setText(
      `Arrows/WASD Move • Space Jump • Z Boof! • Shift Zoomies${
        nearFriendlyDog ? ' • ♥ Dog Friend Nearby!' : ''
      }`,
    );
  }

  private handleDummyOverlap(): void {
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    if (playerBody.velocity.y > 40 && this.player.y < this.dummy.y - 6) {
      const input = this.inputManager.poll();
      const bounceVy = this.movement.applyStompBounce(input.jumpHeld);
      playerBody.setVelocityY(bounceVy);
      this.dummyStunMs = 1500;
      this.spawnDust(this.dummy.x, this.dummy.y);
      this.showTimedBubble('BOING!', this.dummy.x, this.dummy.y - 20, 450);
    }
  }

  private triggerBoofVisual(): void {
    const facing = this.movement.facing;
    this.showTimedBubble('boof!', this.player.x + facing * 24, this.player.y - 16, 360);

    const wave = this.add.circle(
      this.player.x + facing * 22,
      this.player.y,
      10,
      0xfff6b8,
      0.55,
    );
    this.tweens.add({
      targets: wave,
      x: this.player.x + facing * 64,
      scale: 2.2,
      alpha: 0,
      duration: 220,
      onComplete: () => wave.destroy(),
    });

    const distToDummy = Phaser.Math.Distance.Between(
      this.player.x + facing * 34,
      this.player.y,
      this.dummy.x,
      this.dummy.y,
    );
    if (distToDummy < 56) {
      this.dummyStunMs = 2000;
      this.dummy.setVelocityX(facing * 120);
      this.showTimedBubble('behave!', this.dummy.x, this.dummy.y - 24, 650);
    }
  }

  private triggerFriendlyPlayBow(): void {
    this.showTimedBubble('♥ friend!', this.friendlyDog.x, this.friendlyDog.y - 24, 700);
    const heart = this.add.image(this.player.x, this.player.y - 16, 'particle-heart');
    this.tweens.add({
      targets: heart,
      y: heart.y - 26,
      alpha: 0,
      duration: 650,
      onComplete: () => heart.destroy(),
    });
  }

  private spawnDust(x: number, y: number): void {
    for (let i = 0; i < 4; i++) {
      const p = this.add.image(
        x + Phaser.Math.Between(-8, 8),
        y,
        'particle-dust',
      );
      p.setAlpha(0.8);
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-16, 16),
        y: p.y - Phaser.Math.Between(6, 16),
        scale: 0.2,
        alpha: 0,
        duration: 280,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnZoomiesTrail(): void {
    const ghost = this.add
      .image(this.player.x, this.player.y, 'sossu-placeholder')
      .setFlipX(this.player.flipX)
      .setTint(0xffffff)
      .setAlpha(0.45);
    this.tweens.add({
      targets: ghost,
      alpha: 0,
      scale: 0.9,
      duration: 180,
      onComplete: () => ghost.destroy(),
    });
  }

  private showBubble(text: string, x: number, y: number): void {
    this.bubbleText.setText(text).setPosition(x, y).setVisible(true);
  }

  private showTimedBubble(text: string, x: number, y: number, ms: number): void {
    this.bubbleText.setData('locked', true);
    this.showBubble(text, x, y);
    this.time.delayedCall(ms, () => {
      this.bubbleText.setData('locked', false);
      this.bubbleText.setVisible(false);
    });
  }

  private drawBackdrop(): void {
    const bg = this.add.graphics().setScrollFactor(0.2);
    bg.fillStyle(0x74a4be, 1);
    bg.fillTriangle(120, 320, 290, 120, 460, 320);
    bg.fillTriangle(320, 320, 490, 150, 680, 320);

    const trees = this.add.graphics().setScrollFactor(0.45);
    trees.fillStyle(0x2d7463, 1);
    for (let x = 40; x < 900; x += 84) {
      trees.fillTriangle(x, 320, x + 36, 195, x + 72, 320);
    }
  }
}
