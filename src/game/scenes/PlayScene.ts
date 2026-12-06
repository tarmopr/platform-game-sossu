import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  PHYSICS_CONFIG,
  PIXEL_FONT,
  TILE_SIZE,
  WORLD_SCALE,
} from '../config';
import { getLevelByIndex, LEVELS } from '../levels';
import type { EnemyDef, LeafPileDef, LevelData } from '../levels/types';
import { GameState } from '../systems/GameState';
import { InputManager } from '../systems/InputManager';
import { MovementController } from '../systems/MovementController';
import { saveStore } from '../systems/SaveStore';
import { touchControls } from '../ui/TouchControls';
import { HUD_EVENTS } from './HudScene';

const S = WORLD_SCALE; // 2x native 1280x720 HD scale

export interface PlaySceneInitData {
  levelIndex?: number;
  carryScore?: number;
  carryBones?: number;
}

interface ActiveEnemy {
  def: EnemyDef;
  sprite: Phaser.Physics.Arcade.Sprite;
  hp: number;
  maxHp: number;
  dir: number;
  stunMs: number;
  scaredMs: number;
  attackCooldownMs: number;
  lootDropped: boolean;
  dead: boolean;
  animPhase: number;
  lootIcon?: Phaser.GameObjects.Image;
}

interface ActiveSinkingCarpet {
  sprite: Phaser.Physics.Arcade.Image;
  originY: number;
  standingMs: number;
  sunk: boolean;
  respawnMs: number;
}

interface ActiveLeafPile {
  def: LeafPileDef;
  sprite: Phaser.GameObjects.Image;
  rustled: boolean;
}

interface ActiveCheckpoint {
  id: string;
  x: number;
  y: number;
  house: Phaser.GameObjects.Image;
  dogNpc?: Phaser.GameObjects.Sprite;
  activated: boolean;
  greetedMs: number;
}

/**
 * Native 1280x720 HD playable platformer scene for Sõssu's Adventure.
 * Features smooth 4-frame Sõssu animations, lively enemy animations,
 * one-way pass-through floating platforms & sinking carpets, playful mid-air
 * double jump, Sheltie social behaviors, and crisp HD UI.
 */
export class PlayScene extends Phaser.Scene {
  private levelData!: LevelData;
  private worldWidth = GAME_WIDTH;
  private inputManager!: InputManager;
  private movement = new MovementController();
  private state = new GameState();

  private bgTile!: Phaser.GameObjects.TileSprite;
  private player!: Phaser.Physics.Arcade.Sprite;
  private solidPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private oneWayPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private sofaCushions!: Phaser.Physics.Arcade.StaticGroup;
  private sinkingCarpets: ActiveSinkingCarpet[] = [];
  private leafPiles: ActiveLeafPile[] = [];
  private checkpoints: ActiveCheckpoint[] = [];
  private enemies: ActiveEnemy[] = [];
  private projectiles!: Phaser.Physics.Arcade.Group;
  private collectibles!: Phaser.Physics.Arcade.StaticGroup;
  private waterZones: Phaser.Geom.Rectangle[] = [];
  private goalSprite!: Phaser.GameObjects.Image;

  private respawnPoint = { x: 88 * S, y: 218 * S };
  private invulnMs = 0;
  private catChaseBonusMs = 0;
  private levelElapsedMs = 0;
  private airborneMs = 0;
  private springCooldownMs = 0;
  private sleepZzzTimerMs = 0;
  private paused = false;
  private levelFinished = false;
  private gameOver = false;
  private muted = false;

  private bubbleText!: Phaser.GameObjects.Text;
  private zoomiesGhostTimerMs = 0;
  private leafEmitTimerMs = 0;

  constructor() {
    super('PlayScene');
  }

  public init(data?: PlaySceneInitData): void {
    const idx = data?.levelIndex ?? 1;
    this.levelData = getLevelByIndex(idx);
    this.worldWidth = this.levelData.width * S;
    this.state.resetForLevel(data?.carryScore ?? 0, data?.carryBones ?? 0);
    this.respawnPoint = {
      x: this.levelData.spawn.x * S,
      y: this.levelData.spawn.y * S,
    };
    this.invulnMs = 0;
    this.catChaseBonusMs = 0;
    this.levelElapsedMs = 0;
    this.airborneMs = 0;
    this.springCooldownMs = 0;
    this.sleepZzzTimerMs = 0;
    this.paused = false;
    this.levelFinished = false;
    this.gameOver = false;
    this.muted = saveStore.get().muted;
    this.enemies = [];
    this.sinkingCarpets = [];
    this.leafPiles = [];
    this.checkpoints = [];
    this.waterZones = [];
  }

  public create(): void {
    this.physics.world.setBounds(0, 0, this.worldWidth, GAME_HEIGHT + 192);
    this.input.keyboard?.resetKeys();
    this.inputManager = new InputManager(this);
    this.movement.reset();

    // Wire audio & responsive touch controls
    this.input.once('pointerdown', () => soundEngine.unlock());
    this.input.keyboard?.once('keydown', () => soundEngine.unlock());
    soundEngine.playBgm(this.levelData.theme);
    touchControls.mount((partial) => this.inputManager.setTouchState(partial));
    touchControls.setGameplayActive(true);

    // Seamless 2560x720 HD parallax backdrop (resizes cleanly for ultrawide phones)
    this.bgTile = this.add
      .tileSprite(0, 0, this.scale.width, GAME_HEIGHT, this.levelData.backgroundKey)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      if (this.bgTile?.active) {
        this.bgTile.setSize(gameSize.width, GAME_HEIGHT);
      }
      this.cameras.main?.setViewport(0, 0, gameSize.width, gameSize.height);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
    });

    // Build level geometry, hazards, props, collectibles, checkpoints, player & enemies
    this.buildPlatforms();
    this.buildWaterHazards();
    this.buildLeafPiles();
    this.buildDecorations();
    this.buildCollectibles();
    this.buildCheckpoints();
    this.buildGoal();
    this.buildPlayer();
    this.buildEnemies();

    // Projectiles group (acorns & yarn balls)
    this.projectiles = this.physics.add.group({ allowGravity: true });
    this.physics.add.collider(this.projectiles, this.solidPlatforms, (proj) => {
      proj.destroy();
    });
    this.physics.add.overlap(this.player, this.projectiles, (_p, proj) => {
      proj.destroy();
      this.damagePlayer();
    });

    // Smooth camera follow
    this.cameras.main.setBounds(0, 0, this.worldWidth, GAME_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    // Crisp HD speech / curiosity bubble
    this.bubbleText = this.add
      .text(0, 0, '', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#141b38',
        backgroundColor: '#ffffff',
        padding: { x: 8, y: 4 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(28);

    if (!this.scene.isActive('HudScene')) {
      this.scene.launch('HudScene');
    }
    this.scene.bringToTop('HudScene');
    this.game.events.emit(HUD_EVENTS.HIDE_OVERLAY);

    this.game.events.on(HUD_EVENTS.TOGGLE_PAUSE, this.togglePause, this);
    this.game.events.on(HUD_EVENTS.TOGGLE_MUTE, this.toggleMute, this);
    this.game.events.on(HUD_EVENTS.ACTION_RESUME, this.handleOverlayResume, this);
    this.game.events.on(HUD_EVENTS.ACTION_RESTART, this.handleOverlayRestart, this);
    this.game.events.on(HUD_EVENTS.ACTION_TITLE, this.handleOverlayTitle, this);
    this.game.events.on(HUD_EVENTS.ACTION_NEXT_WORLD, this.handleOverlayNextWorld, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      touchControls.setGameplayActive(false);
      this.game.events.emit(HUD_EVENTS.HIDE_OVERLAY);
      this.game.events.off(HUD_EVENTS.TOGGLE_PAUSE, this.togglePause, this);
      this.game.events.off(HUD_EVENTS.TOGGLE_MUTE, this.toggleMute, this);
      this.game.events.off(HUD_EVENTS.ACTION_RESUME, this.handleOverlayResume, this);
      this.game.events.off(HUD_EVENTS.ACTION_RESTART, this.handleOverlayRestart, this);
      this.game.events.off(HUD_EVENTS.ACTION_TITLE, this.handleOverlayTitle, this);
      this.game.events.off(HUD_EVENTS.ACTION_NEXT_WORLD, this.handleOverlayNextWorld, this);
    });

    this.time.delayedCall(20, () => this.emitHud(1));
  }

  public update(_time: number, delta: number): void {
    const dtMs = Math.min(delta, 40);
    const input = this.inputManager.poll();

    if (input.mutePressed) {
      this.toggleMute();
    }
    if (input.pausePressed && !this.levelFinished && !this.gameOver) {
      this.togglePause();
    }

    if (this.paused || this.levelFinished || this.gameOver) {
      return;
    }

    this.levelElapsedMs += dtMs;
    this.invulnMs = Math.max(0, this.invulnMs - dtMs);
    this.catChaseBonusMs = Math.max(0, this.catChaseBonusMs - dtMs);
    this.springCooldownMs = Math.max(0, this.springCooldownMs - dtMs);

    // Subtle parallax scroll
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.18;

    // Autumn falling leaf ambience in World 2
    if (this.levelData.theme === 'autumn') {
      this.leafEmitTimerMs -= dtMs;
      if (this.leafEmitTimerMs <= 0) {
        this.leafEmitTimerMs = 400;
        this.spawnAmbientLeaf();
      }
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.movement.syncVelocity(body.velocity.x, body.velocity.y);

    const nearDogCp = this.checkpoints.find(
      (cp) =>
        cp.dogNpc &&
        Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          cp.dogNpc.x,
          cp.dogNpc.y,
        ) < 152,
    );

    const nearSecret = this.isNearSecret();

    const grounded = (body.blocked.down || body.touching.down) && body.velocity.y >= -20;
    const stepRes = this.movement.step(dtMs, input, {
      grounded,
      nearFriendlyDog: Boolean(nearDogCp),
      nearSecret,
      chasingCat: this.catChaseBonusMs > 0,
    });

    if (stepRes.jumped) {
      // Gently lift off surface so ground collision never swallows a jump frame!
      if (grounded) {
        this.player.y -= 4;
      }
      this.airborneMs = 120;
      this.state.resetCombo();
    } else if (grounded) {
      this.state.resetCombo();
      this.airborneMs = 0;
    } else {
      this.airborneMs += dtMs;
    }

    // NEVER overwrite upward velocity (jump, stomp, or trampoline launch!) with ground-stick!
    const shouldStickGround =
      grounded && !stepRes.jumped && stepRes.vy >= 0 && this.springCooldownMs <= 0;
    const appliedVy = shouldStickGround ? 60 : stepRes.vy;
    body.setVelocity(stepRes.vx, appliedVy);
    this.player.setFlipX(stepRes.facing < 0);

    // Smooth multi-state Sõssu animations (Stand -> Sit -> Sleep, Walk -> Run, JumpUp -> FallDown)
    this.updatePlayerVisuals(dtMs, stepRes, body);

    if (stepRes.doubleJumped) {
      soundEngine.playDoubleJump();
      this.spawnDust(this.player.x, this.player.y + 34);
      this.spawnDoubleJumpRing(this.player.x, this.player.y + 28);
    } else if (stepRes.jumped) {
      soundEngine.playJump();
      this.spawnDust(this.player.x, this.player.y + 34);
      this.spawnJumpArc(this.player.x, this.player.y + 26, stepRes.facing);
    }

    if (stepRes.boofAction === 'boof') {
      soundEngine.playSheltieBoof();
      this.performBoofWave();
    } else if (stepRes.boofAction === 'play-bow' && nearDogCp) {
      soundEngine.playDogFriend();
      this.greetFriendlyDog(nearDogCp);
    }

    if (stepRes.zoomiesStarted) {
      soundEngine.playZoomies();
      this.movement.triggerSheltieSpin(220);
      this.spawnDust(this.player.x, this.player.y + 34);
    }

    if (stepRes.isZoomiesActive) {
      this.zoomiesGhostTimerMs -= dtMs;
      if (this.zoomiesGhostTimerMs <= 0) {
        this.zoomiesGhostTimerMs = 42;
        this.spawnZoomiesGhost();
      }
    }

    this.updateSinkingCarpets(dtMs);
    this.updateLeafPiles();
    this.updateCheckpoints(dtMs);
    this.updateEnemies(dtMs);
    this.checkWaterHazards();
    this.checkGoalReached();

    this.emitHud(1 - stepRes.zoomiesCooldownRatio);
  }

  private buildPlatforms(): void {
    this.solidPlatforms = this.physics.add.staticGroup();
    this.oneWayPlatforms = this.physics.add.staticGroup();
    this.sofaCushions = this.physics.add.staticGroup();

    const topKey =
      this.levelData.theme === 'autumn'
        ? 'tile-autumn-top'
        : this.levelData.theme === 'living'
          ? 'tile-living-wood'
          : 'tile-forest-top';

    const fillKey =
      this.levelData.theme === 'autumn'
        ? 'tile-autumn-dirt'
        : this.levelData.theme === 'living'
          ? 'tile-living-wood'
          : 'tile-forest-dirt';

    for (const p of this.levelData.platforms) {
      const px = p.x * S;
      const py = p.y * S;

      if (p.kind === 'sinking-carpet') {
        const carpet = this.physics.add
          .image(px + 64, py + 18, 'tile-living-carpet')
          .setImmovable(true)
          .setDepth(6);
        const cBody = carpet.body as Phaser.Physics.Arcade.Body;
        cBody.setAllowGravity(false);
        // One-way pass-through so Sõssu can jump up through carpets from below!
        cBody.checkCollision.up = true;
        cBody.checkCollision.down = false;
        cBody.checkCollision.left = false;
        cBody.checkCollision.right = false;

        this.sinkingCarpets.push({
          sprite: carpet,
          originY: py + 18,
          standingMs: 0,
          sunk: false,
          respawnMs: 0,
        });
        continue;
      }

      if (p.kind === 'sofa-cushion') {
        this.sofaCushions
          .create(px + 48, py + 20, 'tile-sofa-cushion')
          .setDepth(6);
        continue;
      }

      const isOneWay = p.kind === 'floating';
      const targetGroup = isOneWay ? this.oneWayPlatforms : this.solidPlatforms;

      for (let i = 0; i < p.widthTiles; i++) {
        const tx = px + i * TILE_SIZE + TILE_SIZE / 2;
        const tile = targetGroup
          .create(tx, py + TILE_SIZE / 2, topKey)
          .setDepth(5) as Phaser.Physics.Arcade.Image;

        if (isOneWay) {
          // Classic Mario one-way floating platform: jump right through from below!
          const tBody = tile.body as Phaser.Physics.Arcade.StaticBody;
          tBody.checkCollision.up = true;
          tBody.checkCollision.down = false;
          tBody.checkCollision.left = false;
          tBody.checkCollision.right = false;
        }

        if (p.fillToBottom) {
          for (let fy = py + TILE_SIZE; fy < GAME_HEIGHT + TILE_SIZE; fy += TILE_SIZE) {
            this.add.image(tx, fy + TILE_SIZE / 2, fillKey).setDepth(4);
          }
        }
      }
    }
  }

  private buildWaterHazards(): void {
    for (const w of this.levelData.waters) {
      const startX = w.x * S;
      const totalW = w.widthTiles * TILE_SIZE;
      for (let i = 0; i < w.widthTiles; i++) {
        const tile = this.add
          .image(startX + i * TILE_SIZE + TILE_SIZE / 2, GAME_HEIGHT - TILE_SIZE / 2, 'tile-water')
          .setDepth(7);
        this.tweens.add({
          targets: tile,
          y: tile.y + 4,
          duration: 650,
          yoyo: true,
          repeat: -1,
          delay: i * 110,
        });
      }
      if (w.dangerSign) {
        const sx = startX + totalW / 2;
        const sy = GAME_HEIGHT - 72;
        this.add.image(sx, sy, 'prop-danger-sign').setDepth(6);
        this.add
          .text(sx, sy - 12, 'Danger', {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontStyle: 'bold',
            fontSize: '15px',
            color: '#c92a22',
            resolution: 2,
          })
          .setOrigin(0.5)
          .setDepth(7);
      }
      this.waterZones.push(
        new Phaser.Geom.Rectangle(startX + 8, GAME_HEIGHT - 52, totalW - 16, 96),
      );
    }
  }

  private buildLeafPiles(): void {
    for (const lp of this.levelData.leafPiles) {
      const sprite = this.add
        .image(lp.x * S, lp.y * S - 22, 'prop-leaf-pile')
        .setDepth(7);
      this.leafPiles.push({ def: lp, sprite, rustled: false });
    }
  }

  private buildDecorations(): void {
    for (const dec of this.levelData.decorations) {
      this.add.image(dec.x * S, dec.y * S, dec.key).setDepth(6);
    }
  }

  private buildCollectibles(): void {
    this.collectibles = this.physics.add.staticGroup();

    for (const b of this.levelData.bones) {
      const bx = b.x * S;
      const by = b.y * S;
      const bone = this.collectibles.create(
        bx,
        by,
        'item-bone-sheet',
        0,
      ) as Phaser.Physics.Arcade.Sprite;
      bone.setData('kind', 'bone').setDepth(8);
      bone.anims.play('item-bone-shine');
      this.tweens.add({
        targets: bone,
        y: by - 8,
        duration: 820,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    for (const d of this.levelData.diamonds) {
      const dx = d.x * S;
      const dy = d.y * S;
      const gem = this.collectibles.create(
        dx,
        dy,
        'item-diamond-sheet',
        0,
      ) as Phaser.Physics.Arcade.Sprite;
      gem.setData('kind', 'diamond').setData('diamondId', d.id).setDepth(9);
      gem.anims.play('item-diamond-shine');
      this.tweens.add({
        targets: gem,
        y: dy - 10,
        duration: 720,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    for (const h of this.levelData.heartTreats) {
      const hx = h.x * S;
      const hy = h.y * S;
      const heart = this.collectibles.create(
        hx,
        hy,
        'item-heart-treat-sheet',
        0,
      ) as Phaser.Physics.Arcade.Sprite;
      heart.setData('kind', 'heart').setDepth(9);
      heart.anims.play('item-heart-pulse');
      this.tweens.add({
        targets: heart,
        y: hy - 6,
        duration: 640,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private buildCheckpoints(): void {
    for (const cp of this.levelData.checkpoints) {
      const cx = cp.x * S;
      const cy = cp.y * S;
      const house = this.add
        .image(cx, cy - 40, 'prop-checkpoint')
        .setDepth(6);
      let dogNpc: Phaser.GameObjects.Sprite | undefined;
      if (cp.friendlyDog) {
        dogNpc = this.add
          .sprite(cx + 76, cy - 36, 'npc-dog-sheet')
          .setDepth(8);
        dogNpc.anims.play('npc-dog-wag');
      }
      this.checkpoints.push({
        id: cp.id,
        x: cx,
        y: cy,
        house,
        dogNpc,
        activated: false,
        greetedMs: 0,
      });
    }
  }

  private buildGoal(): void {
    const gx = this.levelData.goal.x * S;
    const gy = this.levelData.goal.y * S;
    this.goalSprite = this.add
      .image(gx, gy - 26, 'prop-goal-bed')
      .setDepth(7);

    this.add
      .text(gx, gy - 86, 'GOAL ★', {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#ffe869',
        stroke: '#141b38',
        strokeThickness: 6,
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  private buildPlayer(): void {
    this.player = this.physics.add
      .sprite(this.levelData.spawn.x * S, this.levelData.spawn.y * S, 'sossu-action-sheet', 0)
      .setDepth(12);
    this.player.setCollideWorldBounds(true);
    this.player.anims.play('sossu-idle');

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    // Cleanly aligns Sõssu's 4 paws (y=114 in 128x116 uniform frame) flush onto every platform!
    body.setSize(60, 58).setOffset(34, 56);

    this.physics.add.collider(this.player, this.solidPlatforms);
    this.physics.add.collider(this.player, this.oneWayPlatforms);
    this.physics.add.collider(this.player, this.sofaCushions, () => {
      if (this.springCooldownMs <= 0 && (body.touching.down || body.blocked.down)) {
        this.launchFromSpring('BOING!');
      }
    });

    for (const sc of this.sinkingCarpets) {
      this.physics.add.collider(this.player, sc.sprite, () => {
        if (body.touching.down && !sc.sunk) {
          sc.standingMs += 20;
        }
      });
    }

    this.physics.add.overlap(this.player, this.collectibles, (_p, item) => {
      this.collectItem(item as Phaser.Physics.Arcade.Image);
    });
  }

  private buildEnemies(): void {
    const sheetMap: Record<EnemyDef['type'], { key: string; anim?: string }> = {
      mushroom: { key: 'enemy-mushroom-sheet', anim: 'enemy-mushroom-walk' },
      squirrel: { key: 'enemy-squirrel-sheet', anim: 'enemy-squirrel-hop' },
      crow: { key: 'enemy-crow-sheet', anim: 'enemy-crow-fly' },
      cat: { key: 'enemy-cat-sheet', anim: 'enemy-cat-walk' },
      chestnut: { key: 'enemy-chestnut' },
      robovac: { key: 'enemy-robovac-sheet', anim: 'enemy-robovac-glide' },
      'mega-robovac': { key: 'boss-robovac-sheet', anim: 'boss-robovac-glide' },
    };

    for (const def of this.levelData.enemies) {
      const ex = def.x * S;
      const ey = def.y * S;
      const spec = sheetMap[def.type];
      const sprite = this.physics.add
        .sprite(ex, ey, spec.key, 0)
        .setDepth(10);
      if (spec.anim) {
        sprite.anims.play(spec.anim);
      }
      const body = sprite.body as Phaser.Physics.Arcade.Body;

      if (def.type === 'crow') {
        body.setAllowGravity(false);
      } else {
        body.setAllowGravity(true);
        body.setGravityY(PHYSICS_CONFIG.gravityY);
        this.physics.add.collider(sprite, this.solidPlatforms);
        this.physics.add.collider(sprite, this.oneWayPlatforms);
      }

      if (def.type === 'mega-robovac') {
        body.setSize(116, 68).setOffset(10, 14);
      } else {
        body.setSize(sprite.width * 0.72, sprite.height * 0.78);
      }

      let lootIcon: Phaser.GameObjects.Image | undefined;
      if (def.type === 'crow' && def.dropItem) {
        lootIcon = this.add
          .image(ex, ey + 36, def.dropItem === 'diamond' ? 'item-diamond' : 'item-bone')
          .setScale(0.75)
          .setDepth(9);
      }

      const maxHp = def.type === 'mega-robovac' ? 3 : 1;
      const entry: ActiveEnemy = {
        def,
        sprite,
        hp: maxHp,
        maxHp,
        dir: -1,
        stunMs: 0,
        scaredMs: 0,
        attackCooldownMs: 1400,
        lootDropped: false,
        dead: false,
        animPhase: Math.random() * Math.PI * 2,
        lootIcon,
      };
      this.enemies.push(entry);

      this.physics.add.overlap(this.player, sprite, () => {
        this.handleEnemyContact(entry);
      });
    }
  }

  private launchFromSpring(bubbleText: string): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.springCooldownMs = 240;
    this.airborneMs = 120;
    this.player.y -= 10; // Immediately detach from cushion/leaf pile so collider doesn't re-fire
    soundEngine.playStomp();
    const springVy = this.movement.applySpringBounce();
    body.setVelocityY(springVy);
    this.spawnDust(this.player.x, this.player.y + 34);
    this.showTimedBubble(bubbleText, this.player.x, this.player.y - 48, 420);
  }

  private updatePlayerVisuals(
    dtMs: number,
    stepRes: ReturnType<MovementController['step']>,
    body: Phaser.Physics.Arcade.Body,
  ): void {
    const isAirborneVisual = this.airborneMs >= 90;
    const speedAbs = Math.abs(stepRes.vx);

    if (this.movement.isBoofActive()) {
      this.player.anims.play('sossu-boof', true);
      this.player.anims.timeScale = 1.0;
    } else if (isAirborneVisual) {
      // Distinct upward jump pose while rising, downward landing pose while descending!
      this.player.anims.play(body.velocity.y < 60 ? 'sossu-jump-up' : 'sossu-fall-down', true);
      this.player.anims.timeScale = 1.0;
    } else if (speedAbs > 260) {
      this.player.anims.play('sossu-run', true);
      this.player.anims.timeScale = stepRes.isZoomiesActive ? 1.35 : 1.0;
    } else if (speedAbs > 24) {
      this.player.anims.play('sossu-walk', true);
      this.player.anims.timeScale = 1.0;
    } else if (stepRes.idleStage === 'sleep') {
      this.player.anims.play('sossu-sleep', true);
      this.player.anims.timeScale = 1.0;
      this.sleepZzzTimerMs -= dtMs;
      if (this.sleepZzzTimerMs <= 0) {
        this.sleepZzzTimerMs = 1050;
        this.spawnSleepZzz();
      }
    } else if (stepRes.idleStage === 'sit') {
      this.player.anims.play('sossu-sit', true);
      this.player.anims.timeScale = 1.0;
    } else {
      this.player.anims.play('sossu-idle', true);
      this.player.anims.timeScale = 1.0;
    }

    if (stepRes.idleStage !== 'sleep') {
      this.sleepZzzTimerMs = 0;
    }

    // Invulnerability blink
    if (this.invulnMs > 0) {
      this.player.setAlpha(Math.floor(this.time.now / 70) % 2 === 0 ? 0.35 : 1);
    } else {
      this.player.setAlpha(1);
    }

    // 360° Sheltie spin or curious head-tilt
    if (stepRes.isSpinning) {
      this.player.setAngle((this.time.now * 1.1) % 360);
    } else if (stepRes.isCurious) {
      this.player.setAngle(stepRes.facing * 8);
      if (!this.bubbleText.getData('locked')) {
        this.showBubble('?', this.player.x, this.player.y - 54);
      }
    } else {
      this.player.setAngle(0);
      if (!this.bubbleText.getData('locked')) {
        this.bubbleText.setVisible(false);
      }
    }
  }

  private performBoofWave(): void {
    const facing = this.movement.facing;
    const originX = this.player.x + facing * 48;
    const originY = this.player.y - 4;

    this.showTimedBubble('yip-boof!', originX + facing * 16, originY - 44, 380);

    for (let i = 0; i < 2; i++) {
      const ring = this.add
        .circle(originX, originY, 16 + i * 8, 0xfff5a8, 0.52 - i * 0.14)
        .setStrokeStyle(3, 0xffffff)
        .setDepth(18);
      this.tweens.add({
        targets: ring,
        x: originX + facing * (128 + i * 36),
        scale: 2.3,
        alpha: 0,
        duration: 240 + i * 60,
        onComplete: () => ring.destroy(),
      });
    }

    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const dx = enemy.sprite.x - this.player.x;
      const dy = Math.abs(enemy.sprite.y - this.player.y);
      const inFront = Math.sign(dx) === facing || Math.abs(dx) < 56;
      const maxReach = enemy.def.type === 'crow' ? 290 : 216;
      const maxHeight = enemy.def.type === 'crow' ? 230 : 108;

      if (inFront && Math.abs(dx) <= maxReach && dy <= maxHeight) {
        if (enemy.def.type === 'crow') {
          this.startleCrow(enemy);
        } else if (enemy.def.type === 'cat') {
          this.startleCat(enemy, facing);
        } else {
          enemy.stunMs = enemy.def.type === 'mega-robovac' ? 2400 : 2100;
          enemy.sprite.setVelocityX(facing * 250);
          this.showTimedBubble('behave!', enemy.sprite.x, enemy.sprite.y - 52, 650);
          this.spawnSparkles(enemy.sprite.x, enemy.sprite.y, 4);
        }
      }
    }

    for (const lp of this.leafPiles) {
      if (lp.rustled) continue;
      const dist = Phaser.Math.Distance.Between(
        originX + facing * 48,
        originY,
        lp.sprite.x,
        lp.sprite.y,
      );
      if (dist < 152) {
        this.rustleLeafPile(lp);
      }
    }
  }

  private startleCrow(enemy: ActiveEnemy): void {
    soundEngine.playCrowStartle();
    if (!enemy.lootDropped && enemy.def.dropItem) {
      enemy.lootDropped = true;
      enemy.lootIcon?.destroy();
      enemy.lootIcon = undefined;
      this.spawnDroppedCollectible(
        enemy.sprite.x,
        enemy.sprite.y + 20,
        enemy.def.dropItem,
        enemy.def.diamondId,
      );
    }
    enemy.dead = true;
    this.state.addBonusScore(150);
    this.showTimedBubble('caw!', enemy.sprite.x, enemy.sprite.y - 48, 550);
    this.tweens.add({
      targets: enemy.sprite,
      x: enemy.sprite.x + this.movement.facing * 280,
      y: enemy.sprite.y - 300,
      alpha: 0,
      duration: 650,
      onComplete: () => enemy.sprite.destroy(),
    });
  }

  private startleCat(enemy: ActiveEnemy, facing: number): void {
    soundEngine.playCatStartle();
    enemy.scaredMs = 2000;
    enemy.dir = facing;
    enemy.sprite.setVelocityX(facing * 470);
    enemy.sprite.setVelocityY(-370);
    this.catChaseBonusMs = 2600;
    this.showTimedBubble('mrow!', enemy.sprite.x, enemy.sprite.y - 52, 600);

    if (!enemy.lootDropped) {
      enemy.lootDropped = true;
      this.spawnDroppedCollectible(enemy.sprite.x, enemy.sprite.y - 12, 'bone');
    }
  }

  private spawnDroppedCollectible(
    x: number,
    y: number,
    kind: 'bone' | 'diamond' | 'heart',
    diamondId?: string,
  ): void {
    const spec =
      kind === 'diamond'
        ? { key: 'item-diamond-sheet', anim: 'item-diamond-shine' }
        : kind === 'heart'
          ? { key: 'item-heart-treat-sheet', anim: 'item-heart-pulse' }
          : { key: 'item-bone-sheet', anim: 'item-bone-shine' };
    const targetY = Math.min(GAME_HEIGHT - 128, y + 84);
    const item = this.collectibles.create(
      x,
      targetY,
      spec.key,
      0,
    ) as Phaser.Physics.Arcade.Sprite;
    item.setData('kind', kind).setDepth(9);
    item.anims.play(spec.anim);
    if (diamondId) item.setData('diamondId', diamondId);
    this.spawnSparkles(x, targetY, 6);
  }

  private greetFriendlyDog(cp: ActiveCheckpoint): void {
    cp.greetedMs = 1500;
    this.activateCheckpoint(cp);
    this.showTimedBubble('♥ friend!', cp.dogNpc!.x, cp.dogNpc!.y - 56, 850);
    for (let i = 0; i < 3; i++) {
      const h = this.add
        .image(
          cp.dogNpc!.x + Phaser.Math.Between(-28, 28),
          cp.dogNpc!.y - 32,
          'ui-heart-full',
        )
        .setScale(0.75)
        .setDepth(20);
      this.tweens.add({
        targets: h,
        y: h.y - 56,
        alpha: 0,
        duration: 750,
        delay: i * 110,
        onComplete: () => h.destroy(),
      });
    }
  }

  private activateCheckpoint(cp: ActiveCheckpoint): void {
    if (cp.activated) return;
    cp.activated = true;
    soundEngine.playCheckpoint();
    this.respawnPoint = { x: cp.x, y: cp.y - 92 };
    cp.house.setTint(0xfff5c2);
    this.spawnSparkles(cp.x, cp.y - 56, 8);
    this.showTimedBubble('CHECKPOINT!', cp.x, cp.y - 96, 900);
  }

  private handleEnemyContact(enemy: ActiveEnemy): void {
    if (enemy.dead || this.levelFinished || this.gameOver) return;
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    const isStomping = pBody.velocity.y > 60 && this.player.y < enemy.sprite.y - 14;

    if (enemy.def.type === 'chestnut' && enemy.stunMs <= 0) {
      this.damagePlayer();
      return;
    }

    if (isStomping) {
      soundEngine.playStomp();
      const input = this.inputManager.poll();
      const bounceVy = this.movement.applyStompBounce(input.jumpHeld);
      pBody.setVelocityY(bounceVy);
      this.spawnDust(enemy.sprite.x, enemy.sprite.y);

      if (enemy.def.type === 'mega-robovac' && enemy.stunMs <= 0) {
        this.showTimedBubble('BOOF FIRST!', enemy.sprite.x, enemy.sprite.y - 64, 700);
        return;
      }

      enemy.hp -= 1;
      enemy.stunMs = 0;

      if (enemy.hp <= 0) {
        enemy.dead = true;
        enemy.lootIcon?.destroy();
        const pts = this.state.addStompKill();
        this.showTimedBubble(`+${pts}`, enemy.sprite.x, enemy.sprite.y - 44, 550);
        this.spawnSparkles(enemy.sprite.x, enemy.sprite.y, 7);

        if (enemy.def.type === 'mega-robovac') {
          this.movement.triggerSheltieSpin(700);
          this.state.addBonusScore(1000);
        }

        this.tweens.add({
          targets: enemy.sprite,
          scaleY: 0.2,
          alpha: 0,
          duration: 240,
          onComplete: () => enemy.sprite.destroy(),
        });
      } else {
        enemy.sprite.setTint(0xff9ea8);
        this.time.delayedCall(260, () => enemy.sprite.clearTint());
        this.showTimedBubble(
          `HIT! (${enemy.hp} LEFT)`,
          enemy.sprite.x,
          enemy.sprite.y - 64,
          750,
        );
      }
      return;
    }

    if (enemy.stunMs > 0 || enemy.scaredMs > 0) {
      return;
    }

    this.damagePlayer();
  }

  private damagePlayer(): void {
    if (this.invulnMs > 0 || this.levelFinished || this.gameOver) return;
    soundEngine.playHurt();
    this.invulnMs = PHYSICS_CONFIG.invulnerableMs;
    const { isDead } = this.state.takeDamage(1);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(-this.movement.facing * 280, -420);
    this.movement.syncVelocity(-this.movement.facing * 280, -420);
    this.cameras.main.shake(140, 0.006);

    if (isDead) {
      this.showGameOverOverlay();
    }
  }

  private collectItem(item: Phaser.Physics.Arcade.Image): void {
    const kind = item.getData('kind') as 'bone' | 'diamond' | 'heart';
    const x = item.x;
    const y = item.y;
    item.destroy();

    if (kind === 'bone') {
      soundEngine.playBone();
      const { healed } = this.state.addBone();
      this.spawnSparkles(x, y, 4);
      if (healed) {
        soundEngine.playDogFriend();
        this.showTimedBubble('+1 ♥', this.player.x, this.player.y - 52, 700);
      }
    } else if (kind === 'diamond') {
      const id = String(item.getData('diamondId') ?? `gem-${x}`);
      if (this.state.addDiamond(id)) {
        soundEngine.playDiamond();
        this.movement.triggerSheltieSpin(480);
        this.spawnSparkles(x, y, 10);
        this.showTimedBubble('DIAMOND +500!', x, y - 40, 850);
      }
    } else if (kind === 'heart') {
      soundEngine.playDogFriend();
      this.state.heal(1);
      this.spawnSparkles(x, y, 6);
      this.showTimedBubble('+1 ♥', x, y - 36, 650);
    }
  }

  private updateEnemies(dtMs: number): void {
    const nowSec = this.time.now / 1000;

    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const s = enemy.sprite;
      const minX = enemy.def.patrolMinX * S;
      const maxX = enemy.def.patrolMaxX * S;

      if (enemy.stunMs > 0) {
        enemy.stunMs = Math.max(0, enemy.stunMs - dtMs);
        s.setTint(0x9be7ff);
        s.setVelocityX(s.body!.velocity.x * 0.88);
        s.anims.pause();
        if (enemy.def.type === 'chestnut') {
          s.setAngle(180);
        } else {
          s.setAngle(Math.sin(nowSec * 28) * 7);
        }
        continue;
      } else {
        s.clearTint();
        if (s.anims.isPaused) s.anims.resume();
        if (enemy.def.type !== 'chestnut') s.setAngle(0);
      }

      if (enemy.scaredMs > 0) {
        enemy.scaredMs = Math.max(0, enemy.scaredMs - dtMs);
        s.setFlipX(enemy.dir > 0);
        s.anims.timeScale = 1.65;
        if (s.x < minX - 360 || s.x > maxX + 440) {
          enemy.dead = true;
          s.destroy();
        }
        continue;
      } else {
        s.anims.timeScale = 1.0;
      }

      // Smooth patrol driven by genuine multi-frame character animations (no lazy stretching!)
      const speedMap: Record<EnemyDef['type'], number> = {
        mushroom: 96,
        squirrel: 144,
        crow: 132,
        cat: 116,
        chestnut: 224,
        robovac: 208,
        'mega-robovac': 250,
      };
      const speed = speedMap[enemy.def.type];
      if (s.x <= minX) enemy.dir = 1;
      if (s.x >= maxX) enemy.dir = -1;

      s.setVelocityX(enemy.dir * speed);
      s.setFlipX(enemy.dir > 0);

      if (enemy.def.type === 'crow') {
        s.y = enemy.def.y * S + Math.sin(nowSec * 3.1 + enemy.animPhase) * 16;
        if (enemy.lootIcon) {
          enemy.lootIcon.setPosition(s.x, s.y + 36);
        }
      } else if (enemy.def.type === 'chestnut') {
        s.setAngle(s.angle + enemy.dir * dtMs * 0.42);
      }

      if (enemy.def.type === 'squirrel' || enemy.def.type === 'cat') {
        enemy.attackCooldownMs -= dtMs;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y);
        if (enemy.attackCooldownMs <= 0 && dist < 480) {
          enemy.attackCooldownMs = enemy.def.type === 'squirrel' ? 2300 : 2600;
          const dirToPlayer = Math.sign(this.player.x - s.x) || -1;
          const projKey = enemy.def.type === 'cat' ? 'proj-yarn' : 'proj-acorn';
          const proj = this.projectiles.create(
            s.x,
            s.y - 12,
            projKey,
          ) as Phaser.Physics.Arcade.Sprite;
          proj.setDepth(11);
          proj.setVelocity(dirToPlayer * 270, -360);
          (proj.body as Phaser.Physics.Arcade.Body).setGravityY(1040);
          this.tweens.add({
            targets: proj,
            angle: dirToPlayer * 360,
            duration: 700,
            repeat: -1,
          });
          this.time.delayedCall(2200, () => {
            if (proj.active) proj.destroy();
          });
        }
      }
    }
  }

  private updateSinkingCarpets(dtMs: number): void {
    for (const sc of this.sinkingCarpets) {
      if (sc.sunk) {
        sc.respawnMs -= dtMs;
        if (sc.respawnMs <= 0) {
          sc.sunk = false;
          sc.standingMs = 0;
          sc.sprite.setPosition(sc.sprite.x, sc.originY).setAlpha(1);
          (sc.sprite.body as Phaser.Physics.Arcade.Body).enable = true;
        }
        continue;
      }

      if (sc.standingMs > 0) {
        const sag = Math.min(52, (sc.standingMs / 650) * 52);
        sc.sprite.y = sc.originY + sag;
        (sc.sprite.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
        sc.standingMs = Math.max(0, sc.standingMs - dtMs * 0.45);

        if (sag >= 48) {
          sc.sunk = true;
          sc.respawnMs = 2400;
          (sc.sprite.body as Phaser.Physics.Arcade.Body).enable = false;
          this.tweens.add({
            targets: sc.sprite,
            y: sc.originY + 160,
            alpha: 0,
            duration: 380,
          });
        }
      } else if (sc.sprite.y > sc.originY) {
        sc.sprite.y = Math.max(sc.originY, sc.sprite.y - 1.6);
        (sc.sprite.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
      }
    }
  }

  private updateLeafPiles(): void {
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const lp of this.leafPiles) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y + 20,
        lp.sprite.x,
        lp.sprite.y,
      );
      if (
        lp.def.kind === 'spring' &&
        this.springCooldownMs <= 0 &&
        dist < 64 &&
        pBody.velocity.y >= -10
      ) {
        soundEngine.playLeafRustle();
        this.spawnLeafBurst(lp.sprite.x, lp.sprite.y);
        this.launchFromSpring('WHEEE!');
      }
    }
  }

  private rustleLeafPile(lp: ActiveLeafPile): void {
    lp.rustled = true;
    soundEngine.playLeafRustle();
    this.spawnLeafBurst(lp.sprite.x, lp.sprite.y);
    this.tweens.add({
      targets: lp.sprite,
      scaleX: 1.25,
      scaleY: 0.72,
      duration: 140,
      yoyo: true,
    });
    if (lp.def.reward) {
      this.spawnDroppedCollectible(
        lp.sprite.x,
        lp.sprite.y - 88,
        lp.def.reward,
        lp.def.diamondId,
      );
      this.showTimedBubble('FOUND IT!', lp.sprite.x, lp.sprite.y - 68, 650);
    }
  }

  private updateCheckpoints(dtMs: number): void {
    for (const cp of this.checkpoints) {
      cp.greetedMs = Math.max(0, cp.greetedMs - dtMs);
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, cp.x, cp.y - 40);
      if (dist < 96 && !cp.activated) {
        if (cp.dogNpc) {
          this.greetFriendlyDog(cp);
        } else {
          this.activateCheckpoint(cp);
        }
      }
    }
  }

  private checkWaterHazards(): void {
    const fellOffBottom = this.player.y > GAME_HEIGHT + 56;
    const hitWater = this.waterZones.some((z) =>
      Phaser.Geom.Rectangle.Contains(z, this.player.x, this.player.y + 20),
    );
    if (!hitWater && !fellOffBottom) return;
    soundEngine.playSplash();

    for (let i = 0; i < 6; i++) {
      const sp = this.add
        .image(this.player.x, GAME_HEIGHT - 44, 'particle-splash')
        .setDepth(18);
      this.tweens.add({
        targets: sp,
        x: sp.x + Phaser.Math.Between(-48, 48),
        y: sp.y - Phaser.Math.Between(36, 84),
        alpha: 0,
        duration: 420,
        onComplete: () => sp.destroy(),
      });
    }

    const { isDead } = this.state.takeDamage(1);
    if (isDead) {
      this.showGameOverOverlay();
      return;
    }

    this.invulnMs = PHYSICS_CONFIG.invulnerableMs;
    this.player.setPosition(this.respawnPoint.x, this.respawnPoint.y);
    this.movement.reset();
    this.showTimedBubble('SPLASH!', this.respawnPoint.x, this.respawnPoint.y - 48, 650);
  }

  private checkGoalReached(): void {
    const bossAlive = this.enemies.some(
      (e) => e.def.type === 'mega-robovac' && !e.dead,
    );
    if (bossAlive) return;

    const dist = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      this.goalSprite.x,
      this.goalSprite.y,
    );
    if (dist < 84) {
      this.levelFinished = true;
      soundEngine.playLevelClear();
      (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
      this.movement.triggerSheltieSpin(900);
      const bonus = this.state.computeClearBonus(this.levelElapsedMs);
      this.state.addBonusScore(bonus);
      saveStore.recordLevelClear(
        this.levelData.index,
        this.state.score,
        this.state.diamondsCollected,
      );
      this.spawnSparkles(this.goalSprite.x, this.goalSprite.y - 32, 16);
      this.emitHud(1);
      this.time.delayedCall(650, () => this.showLevelClearOverlay(bonus));
    }
  }

  private isNearSecret(): boolean {
    for (const child of this.collectibles.getChildren()) {
      const img = child as Phaser.Physics.Arcade.Image;
      if (img.getData('kind') === 'diamond') {
        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, img.x, img.y) < 230) {
          return true;
        }
      }
    }
    for (const lp of this.leafPiles) {
      if (!lp.rustled && lp.def.kind === 'loot') {
        if (
          Phaser.Math.Distance.Between(this.player.x, this.player.y, lp.sprite.x, lp.sprite.y) <
          190
        ) {
          return true;
        }
      }
    }
    return false;
  }

  private emitHud(zoomiesReadyRatio: number): void {
    const boss = this.enemies.find((e) => e.def.type === 'mega-robovac');
    const inBossArena = Boolean(boss && !boss.dead && this.player.x >= 2320 * S);
    this.game.events.emit(HUD_EVENTS.UPDATE, {
      hp: this.state.hp,
      maxHp: this.state.maxHp,
      bones: this.state.bones,
      score: this.state.score,
      diamondsFound: this.state.diamondsCollected.size,
      diamondsTotal: this.state.diamondsTotal,
      levelIndex: this.levelData.index,
      levelTitle: this.levelData.title,
      zoomiesReadyRatio,
      muted: this.muted,
      bossHp: inBossArena ? boss?.hp : 0,
      bossMaxHp: inBossArena ? boss?.maxHp : 0,
    });
  }

  private togglePause(): void {
    if (this.levelFinished || this.gameOver) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.world.pause();
      this.game.events.emit(HUD_EVENTS.SHOW_PAUSE);
    } else {
      this.physics.world.resume();
      this.game.events.emit(HUD_EVENTS.HIDE_OVERLAY);
    }
  }

  private handleOverlayResume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.physics.world.resume();
  }

  private handleOverlayRestart(): void {
    this.paused = false;
    this.gameOver = false;
    this.levelFinished = false;
    this.physics.world.resume();
    this.scene.restart({ levelIndex: this.levelData.index });
  }

  private handleOverlayTitle(): void {
    this.paused = false;
    this.gameOver = false;
    this.levelFinished = false;
    this.physics.world.resume();
    this.scene.start('TitleScene');
  }

  private handleOverlayNextWorld(): void {
    const hasNext = this.levelData.index < LEVELS.length;
    if (hasNext) {
      this.scene.start('StoryCardScene', {
        levelIndex: this.levelData.index + 1,
        carryScore: this.state.score,
        carryBones: this.state.bones,
      });
    } else {
      this.scene.start('VictoryScene', {
        totalScore: this.state.score,
        totalBones: this.state.bones,
      });
    }
  }

  private toggleMute(): void {
    this.muted = soundEngine.toggleMute();
    this.emitHud(1);
  }

  private spawnSleepZzz(): void {
    const z = this.add
      .text(this.player.x + this.movement.facing * 24, this.player.y - 24, 'Zz', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#b8e0ff',
        stroke: '#141b38',
        strokeThickness: 4,
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(22);
    this.tweens.add({
      targets: z,
      x: z.x + this.movement.facing * 18,
      y: z.y - 46,
      alpha: 0,
      scale: 1.25,
      duration: 1150,
      onComplete: () => z.destroy(),
    });
  }

  private showGameOverOverlay(): void {
    this.gameOver = true;
    this.physics.world.pause();
    this.game.events.emit(HUD_EVENTS.SHOW_GAME_OVER);
  }

  private showLevelClearOverlay(bonus: number): void {
    this.game.events.emit(HUD_EVENTS.SHOW_WORLD_CLEAR, {
      bones: this.state.bones,
      diamondsFound: this.state.diamondsCollected.size,
      bonus,
      score: this.state.score,
      hasNext: this.levelData.index < LEVELS.length,
    });
  }

  private spawnDust(x: number, y: number): void {
    for (let i = 0; i < 4; i++) {
      const p = this.add
        .image(x + Phaser.Math.Between(-16, 16), y, 'particle-dust')
        .setDepth(14);
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-32, 32),
        y: p.y - Phaser.Math.Between(12, 36),
        scale: 0.2,
        alpha: 0,
        duration: 280,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnJumpArc(x: number, y: number, facing: number): void {
    const arc = this.add
      .arc(x - facing * 20, y, 28, 180, 320, false, 0xffffff, 0)
      .setStrokeStyle(4, 0xffffff, 0.85)
      .setDepth(11);
    this.tweens.add({
      targets: arc,
      alpha: 0,
      scale: 1.35,
      duration: 240,
      onComplete: () => arc.destroy(),
    });
  }

  private spawnDoubleJumpRing(x: number, y: number): void {
    const ring = this.add
      .ellipse(x, y, 52, 18, 0xffffff, 0.25)
      .setStrokeStyle(3, 0xb8f7ff, 0.9)
      .setDepth(11);
    this.tweens.add({
      targets: ring,
      scaleX: 1.7,
      scaleY: 1.3,
      alpha: 0,
      duration: 260,
      onComplete: () => ring.destroy(),
    });
  }

  private spawnSparkles(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const sp = this.add
        .image(
          x + Phaser.Math.Between(-20, 20),
          y + Phaser.Math.Between(-20, 20),
          'particle-sparkle',
        )
        .setDepth(18);
      this.tweens.add({
        targets: sp,
        x: sp.x + Phaser.Math.Between(-48, 48),
        y: sp.y - Phaser.Math.Between(24, 64),
        scale: 0.1,
        alpha: 0,
        duration: 420,
        onComplete: () => sp.destroy(),
      });
    }
  }

  private spawnLeafBurst(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      const leaf = this.add.image(x, y, 'particle-leaf').setDepth(17);
      this.tweens.add({
        targets: leaf,
        x: x + Phaser.Math.Between(-72, 72),
        y: y - Phaser.Math.Between(48, 116),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        duration: 620,
        onComplete: () => leaf.destroy(),
      });
    }
  }

  private spawnAmbientLeaf(): void {
    const camX = this.cameras.main.scrollX;
    const leaf = this.add
      .image(camX + Phaser.Math.Between(0, this.scale.width), -20, 'particle-leaf')
      .setAlpha(0.85)
      .setDepth(15);
    this.tweens.add({
      targets: leaf,
      x: leaf.x - Phaser.Math.Between(90, 190),
      y: GAME_HEIGHT + 40,
      angle: 260,
      duration: Phaser.Math.Between(3600, 5200),
      onComplete: () => leaf.destroy(),
    });
  }

  private spawnZoomiesGhost(): void {
    const ghost = this.add
      .image(
        this.player.x,
        this.player.y,
        this.player.texture.key,
        this.player.frame.name,
      )
      .setFlipX(this.player.flipX)
      .setTint(0xffffff)
      .setAlpha(0.45)
      .setDepth(11);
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
      if (this.bubbleText && this.bubbleText.active) {
        this.bubbleText.setData('locked', false);
        this.bubbleText.setVisible(false);
      }
    });
  }
}
