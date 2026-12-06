import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  PHYSICS_CONFIG,
  PIXEL_FONT,
  TILE_SIZE,
} from '../config';
import { getLevelByIndex, LEVELS } from '../levels';
import type { EnemyDef, LeafPileDef, LevelData } from '../levels/types';
import { GameState } from '../systems/GameState';
import { InputManager } from '../systems/InputManager';
import { MovementController } from '../systems/MovementController';
import { saveStore } from '../systems/SaveStore';
import { touchControls } from '../ui/TouchControls';
import { HUD_EVENTS } from './HudScene';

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
 * Core playable platformer scene for Sõssu's Adventure.
 * Supports all 3 worlds, Sheltie social behaviors (friendly play-bow for dogs,
 * barking/chasing cats, startling crows, scolding mischief-makers), hazards,
 * checkpoints, collectibles, Pause/Game Over/Level Clear overlays, and HUD sync.
 */
export class PlayScene extends Phaser.Scene {
  private levelData!: LevelData;
  private inputManager!: InputManager;
  private movement = new MovementController();
  private state = new GameState();

  private bgTile!: Phaser.GameObjects.TileSprite;
  private player!: Phaser.Physics.Arcade.Sprite;
  private solidPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private sofaCushions!: Phaser.Physics.Arcade.StaticGroup;
  private sinkingCarpets: ActiveSinkingCarpet[] = [];
  private leafPiles: ActiveLeafPile[] = [];
  private checkpoints: ActiveCheckpoint[] = [];
  private enemies: ActiveEnemy[] = [];
  private projectiles!: Phaser.Physics.Arcade.Group;
  private collectibles!: Phaser.Physics.Arcade.StaticGroup;
  private waterZones: Phaser.Geom.Rectangle[] = [];
  private goalSprite!: Phaser.GameObjects.Image;

  private respawnPoint = { x: 88, y: 218 };
  private invulnMs = 0;
  private catChaseBonusMs = 0;
  private levelElapsedMs = 0;
  private paused = false;
  private levelFinished = false;
  private gameOver = false;
  private muted = false;

  private bubbleText!: Phaser.GameObjects.Text;
  private overlayContainer?: Phaser.GameObjects.Container;
  private zoomiesGhostTimerMs = 0;
  private leafEmitTimerMs = 0;

  constructor() {
    super('PlayScene');
  }

  public init(data?: PlaySceneInitData): void {
    const idx = data?.levelIndex ?? 1;
    this.levelData = getLevelByIndex(idx);
    this.state.resetForLevel(data?.carryScore ?? 0, data?.carryBones ?? 0);
    this.respawnPoint = { ...this.levelData.spawn };
    this.invulnMs = 0;
    this.catChaseBonusMs = 0;
    this.levelElapsedMs = 0;
    this.paused = false;
    this.levelFinished = false;
    this.gameOver = false;
    this.muted = saveStore.get().muted;
    this.enemies = [];
    this.sinkingCarpets = [];
    this.leafPiles = [];
    this.checkpoints = [];
    this.waterZones = [];
    this.overlayContainer = undefined;
  }

  public create(): void {
    this.physics.world.setBounds(0, 0, this.levelData.width, GAME_HEIGHT + 96);
    this.input.keyboard?.resetKeys();
    this.inputManager = new InputManager(this);
    this.movement.reset();

    // Wire audio & responsive touch controls
    this.input.once('pointerdown', () => soundEngine.unlock());
    this.input.keyboard?.once('keydown', () => soundEngine.unlock());
    soundEngine.playBgm(this.levelData.theme);
    touchControls.mount((partial) => this.inputManager.setTouchState(partial));
    touchControls.setGameplayActive(true);

    // Parallax scrolling backdrop
    this.bgTile = this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, this.levelData.backgroundKey)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);

    // Build level geometry, water hazards, props, collectibles, checkpoints, enemies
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

    // Camera follow
    this.cameras.main.setBounds(0, 0, this.levelData.width, GAME_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    // Floating bubble for "yip-boof!", "behave!", "♥ friend!", "?" curiosity cues
    this.bubbleText = this.add
      .text(0, 0, '', {
        fontFamily: PIXEL_FONT,
        fontSize: '7px',
        color: '#141b38',
        backgroundColor: '#ffffff',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(28);

    // Launch HUD overlay cleanly
    if (!this.scene.isActive('HudScene')) {
      this.scene.launch('HudScene');
    }
    this.scene.bringToTop('HudScene');

    this.game.events.on(HUD_EVENTS.TOGGLE_PAUSE, this.togglePause, this);
    this.game.events.on(HUD_EVENTS.TOGGLE_MUTE, this.toggleMute, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      touchControls.setGameplayActive(false);
      this.game.events.off(HUD_EVENTS.TOGGLE_PAUSE, this.togglePause, this);
      this.game.events.off(HUD_EVENTS.TOGGLE_MUTE, this.toggleMute, this);
    });

    // Emit initial HUD snapshot after HudScene finishes create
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

    // Subtle parallax scroll
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.18;

    // Autumn falling leaf ambience in Level 2
    if (this.levelData.theme === 'autumn') {
      this.leafEmitTimerMs -= dtMs;
      if (this.leafEmitTimerMs <= 0) {
        this.leafEmitTimerMs = 420;
        this.spawnAmbientLeaf();
      }
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.movement.syncVelocity(body.velocity.x, body.velocity.y);

    // Detect nearby friendly dog NPC (never bark at dogs!)
    const nearDogCp = this.checkpoints.find(
      (cp) =>
        cp.dogNpc &&
        Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          cp.dogNpc.x,
          cp.dogNpc.y,
        ) < 76,
    );

    // Detect nearby uncollected secret diamond or unrustled loot leaf pile (curiosity head-tilt!)
    const nearSecret = this.isNearSecret();

    const stepRes = this.movement.step(dtMs, input, {
      grounded: body.blocked.down || body.touching.down,
      nearFriendlyDog: Boolean(nearDogCp),
      nearSecret,
      chasingCat: this.catChaseBonusMs > 0,
    });

    if (body.blocked.down || body.touching.down) {
      this.state.resetCombo();
    }

    body.setVelocity(stepRes.vx, stepRes.vy);
    this.player.setFlipX(stepRes.facing < 0);

    // Update Sõssu sprite pose & Sheltie polish
    this.updatePlayerVisuals(dtMs, stepRes, body);

    if (stepRes.jumped) {
      soundEngine.playJump();
      this.spawnDust(this.player.x, this.player.y + 16);
      this.spawnJumpArc(this.player.x, this.player.y + 12, stepRes.facing);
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
      this.spawnDust(this.player.x, this.player.y + 16);
    }

    if (stepRes.isZoomiesActive) {
      this.zoomiesGhostTimerMs -= dtMs;
      if (this.zoomiesGhostTimerMs <= 0) {
        this.zoomiesGhostTimerMs = 42;
        this.spawnZoomiesGhost();
      }
    }

    // Update world interactive elements
    this.updateSinkingCarpets(dtMs);
    this.updateLeafPiles();
    this.updateCheckpoints(dtMs);
    this.updateEnemies(dtMs);
    this.checkWaterHazards();
    this.checkGoalReached();

    // Update HUD smoothly
    this.emitHud(1 - stepRes.zoomiesCooldownRatio);
  }

  private buildPlatforms(): void {
    this.solidPlatforms = this.physics.add.staticGroup();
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
      if (p.kind === 'sinking-carpet') {
        const carpet = this.physics.add
          .image(p.x + 32, p.y + 9, 'tile-living-carpet')
          .setImmovable(true)
          .setDepth(6);
        (carpet.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        this.sinkingCarpets.push({
          sprite: carpet,
          originY: p.y + 9,
          standingMs: 0,
          sunk: false,
          respawnMs: 0,
        });
        continue;
      }

      if (p.kind === 'sofa-cushion') {
        this.sofaCushions
          .create(p.x + 24, p.y + 10, 'tile-sofa-cushion')
          .setDepth(6);
        continue;
      }

      for (let i = 0; i < p.widthTiles; i++) {
        const tx = p.x + i * TILE_SIZE + TILE_SIZE / 2;
        this.solidPlatforms
          .create(tx, p.y + TILE_SIZE / 2, topKey)
          .setDepth(5);

        if (p.fillToBottom) {
          for (let fy = p.y + TILE_SIZE; fy < GAME_HEIGHT + 32; fy += TILE_SIZE) {
            this.add.image(tx, fy + TILE_SIZE / 2, fillKey).setDepth(4);
          }
        }
      }
    }
  }

  private buildWaterHazards(): void {
    for (const w of this.levelData.waters) {
      const startX = w.x;
      const totalW = w.widthTiles * TILE_SIZE;
      for (let i = 0; i < w.widthTiles; i++) {
        const tile = this.add
          .image(startX + i * TILE_SIZE + 16, GAME_HEIGHT - 16, 'tile-water')
          .setDepth(7);
        this.tweens.add({
          targets: tile,
          y: tile.y + 2,
          duration: 650,
          yoyo: true,
          repeat: -1,
          delay: i * 110,
        });
      }
      if (w.dangerSign) {
        const sx = startX + totalW / 2;
        const sy = GAME_HEIGHT - 36;
        this.add.image(sx, sy, 'prop-danger-sign').setDepth(6);
        this.add
          .rectangle(sx, sy - 6, 30, 12, 0xf7efe4)
          .setDepth(6.5);
        this.add
          .text(sx, sy - 6, 'Danger', {
            fontFamily: 'system-ui, sans-serif',
            fontStyle: 'bold',
            fontSize: '8px',
            color: '#c92a22',
          })
          .setOrigin(0.5)
          .setDepth(7);
      }
      this.waterZones.push(
        new Phaser.Geom.Rectangle(startX + 4, GAME_HEIGHT - 26, totalW - 8, 48),
      );
    }
  }

  private buildLeafPiles(): void {
    for (const lp of this.levelData.leafPiles) {
      const sprite = this.add
        .image(lp.x, lp.y - 11, 'prop-leaf-pile')
        .setDepth(7);
      this.leafPiles.push({ def: lp, sprite, rustled: false });
    }
  }

  private buildDecorations(): void {
    for (const dec of this.levelData.decorations) {
      this.add.image(dec.x, dec.y, dec.key).setDepth(6);
    }
  }

  private buildCollectibles(): void {
    this.collectibles = this.physics.add.staticGroup();

    for (const b of this.levelData.bones) {
      const bone = this.collectibles.create(b.x, b.y, 'item-bone') as Phaser.Physics.Arcade.Image;
      bone.setData('kind', 'bone').setDepth(8);
      this.tweens.add({
        targets: bone,
        y: b.y - 4,
        duration: 820,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    for (const d of this.levelData.diamonds) {
      const gem = this.collectibles.create(d.x, d.y, 'item-diamond') as Phaser.Physics.Arcade.Image;
      gem.setData('kind', 'diamond').setData('diamondId', d.id).setDepth(9);
      this.tweens.add({
        targets: gem,
        y: d.y - 5,
        duration: 720,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    for (const h of this.levelData.heartTreats) {
      const heart = this.collectibles.create(
        h.x,
        h.y,
        'item-heart-treat',
      ) as Phaser.Physics.Arcade.Image;
      heart.setData('kind', 'heart').setDepth(9);
      this.tweens.add({
        targets: heart,
        scale: 1.12,
        duration: 600,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  private buildCheckpoints(): void {
    for (const cp of this.levelData.checkpoints) {
      const house = this.add
        .image(cp.x, cp.y - 20, 'prop-checkpoint')
        .setDepth(6);
      let dogNpc: Phaser.GameObjects.Sprite | undefined;
      if (cp.friendlyDog) {
        dogNpc = this.add
          .sprite(cp.x + 36, cp.y - 18, 'npc-dog')
          .setDepth(8);
        this.tweens.add({
          targets: dogNpc,
          y: dogNpc.y - 2,
          duration: 500,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      this.checkpoints.push({
        id: cp.id,
        x: cp.x,
        y: cp.y,
        house,
        dogNpc,
        activated: false,
        greetedMs: 0,
      });
    }
  }

  private buildGoal(): void {
    this.goalSprite = this.add
      .image(this.levelData.goal.x, this.levelData.goal.y - 13, 'prop-goal-bed')
      .setDepth(7);

    // Floating sparkling banner above goal bed
    this.add
      .text(this.levelData.goal.x, this.levelData.goal.y - 44, 'GOAL ★', {
        fontFamily: PIXEL_FONT,
        fontSize: '8px',
        color: '#ffe869',
        stroke: '#141b38',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  private buildPlayer(): void {
    this.player = this.physics.add
      .sprite(this.levelData.spawn.x, this.levelData.spawn.y, 'sossu-idle')
      .setDepth(12);
    this.player.setCollideWorldBounds(true);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false); // Gravity driven deterministically by MovementController
    body.setSize(28, 30).setOffset(12, 13);

    this.physics.add.collider(this.player, this.solidPlatforms);
    this.physics.add.collider(this.player, this.sofaCushions, () => {
      if (body.touching.down) {
        soundEngine.playStomp();
        this.movement.applyStompBounce(true);
        body.setVelocityY(-495);
        this.spawnDust(this.player.x, this.player.y + 16);
        this.showTimedBubble('BOING!', this.player.x, this.player.y - 24, 420);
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
    const textureMap: Record<EnemyDef['type'], string> = {
      mushroom: 'enemy-mushroom',
      squirrel: 'enemy-squirrel',
      crow: 'enemy-crow',
      cat: 'enemy-cat',
      chestnut: 'enemy-chestnut',
      robovac: 'enemy-robovac',
      'mega-robovac': 'boss-robovac',
    };

    for (const def of this.levelData.enemies) {
      const sprite = this.physics.add
        .sprite(def.x, def.y, textureMap[def.type])
        .setDepth(10);
      const body = sprite.body as Phaser.Physics.Arcade.Body;

      if (def.type === 'crow') {
        body.setAllowGravity(false);
      } else {
        body.setAllowGravity(true);
        body.setGravityY(PHYSICS_CONFIG.gravityY);
        this.physics.add.collider(sprite, this.solidPlatforms);
      }

      if (def.type === 'mega-robovac') {
        body.setSize(58, 34).setOffset(5, 7);
      } else {
        body.setSize(sprite.width * 0.72, sprite.height * 0.78);
      }

      let lootIcon: Phaser.GameObjects.Image | undefined;
      if (def.type === 'crow' && def.dropItem) {
        lootIcon = this.add
          .image(def.x, def.y + 18, def.dropItem === 'diamond' ? 'item-diamond' : 'item-bone')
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
        lootIcon,
      };
      this.enemies.push(entry);

      this.physics.add.overlap(this.player, sprite, () => {
        this.handleEnemyContact(entry);
      });
    }
  }

  private updatePlayerVisuals(
    _dtMs: number,
    stepRes: ReturnType<MovementController['step']>,
    body: Phaser.Physics.Arcade.Body,
  ): void {
    const grounded = body.blocked.down || body.touching.down;

    if (this.movement.isBoofActive()) {
      this.player.setTexture('sossu-boof');
    } else if (!grounded) {
      this.player.setTexture('sossu-jump');
    } else if (Math.abs(stepRes.vx) > 20) {
      const frame = Math.floor(this.time.now / 115) % 2;
      this.player.setTexture(frame === 0 ? 'sossu-run' : 'sossu-jump');
    } else {
      this.player.setTexture('sossu-idle');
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
      this.player.setAngle(stepRes.facing * 9);
      if (!this.bubbleText.getData('locked')) {
        this.showBubble('?', this.player.x, this.player.y - 26);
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
    const originX = this.player.x + facing * 24;
    const originY = this.player.y - 2;

    this.showTimedBubble('yip-boof!', originX + facing * 8, originY - 22, 380);

    // Expanding high-pitched bark sonic wave rings
    for (let i = 0; i < 2; i++) {
      const ring = this.add
        .circle(originX, originY, 8 + i * 4, 0xfff5a8, 0.55 - i * 0.15)
        .setStrokeStyle(2, 0xffffff)
        .setDepth(18);
      this.tweens.add({
        targets: ring,
        x: originX + facing * (64 + i * 18),
        scale: 2.3,
        alpha: 0,
        duration: 240 + i * 60,
        onComplete: () => ring.destroy(),
      });
    }

    // Affect enemies in front of Sõssu (wider range for crows & cats!)
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const dx = enemy.sprite.x - this.player.x;
      const dy = Math.abs(enemy.sprite.y - this.player.y);
      const inFront = Math.sign(dx) === facing || Math.abs(dx) < 28;
      const maxReach = enemy.def.type === 'crow' ? 145 : 108;
      const maxHeight = enemy.def.type === 'crow' ? 115 : 54;

      if (inFront && Math.abs(dx) <= maxReach && dy <= maxHeight) {
        if (enemy.def.type === 'crow') {
          this.startleCrow(enemy);
        } else if (enemy.def.type === 'cat') {
          this.startleCat(enemy, facing);
        } else {
          // Scold mischief-makers & runners ("behave!")
          enemy.stunMs = enemy.def.type === 'mega-robovac' ? 2400 : 2100;
          enemy.sprite.setVelocityX(facing * 125);
          this.showTimedBubble('behave!', enemy.sprite.x, enemy.sprite.y - 26, 650);
          this.spawnSparkles(enemy.sprite.x, enemy.sprite.y, 4);
        }
      }
    }

    // Rustle autumn leaf piles in front of Sõssu
    for (const lp of this.leafPiles) {
      if (lp.rustled) continue;
      const dist = Phaser.Math.Distance.Between(
        originX + facing * 24,
        originY,
        lp.sprite.x,
        lp.sprite.y,
      );
      if (dist < 76) {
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
        enemy.sprite.y + 10,
        enemy.def.dropItem,
        enemy.def.diamondId,
      );
    }
    enemy.dead = true;
    this.state.addBonusScore(150);
    this.showTimedBubble('caw!', enemy.sprite.x, enemy.sprite.y - 24, 550);
    this.tweens.add({
      targets: enemy.sprite,
      x: enemy.sprite.x + this.movement.facing * 140,
      y: enemy.sprite.y - 150,
      alpha: 0,
      duration: 650,
      onComplete: () => enemy.sprite.destroy(),
    });
  }

  private startleCat(enemy: ActiveEnemy, facing: number): void {
    soundEngine.playCatStartle();
    enemy.scaredMs = 2000;
    enemy.dir = facing;
    enemy.sprite.setVelocityX(facing * 235);
    enemy.sprite.setVelocityY(-185);
    this.catChaseBonusMs = 2600; // Chasing a cat energizes Sõssu's Zoomies!
    this.showTimedBubble('mrow!', enemy.sprite.x, enemy.sprite.y - 26, 600);

    if (!enemy.lootDropped) {
      enemy.lootDropped = true;
      this.spawnDroppedCollectible(enemy.sprite.x, enemy.sprite.y - 6, 'bone');
    }
  }

  private spawnDroppedCollectible(
    x: number,
    y: number,
    kind: 'bone' | 'diamond' | 'heart',
    diamondId?: string,
  ): void {
    const key =
      kind === 'diamond'
        ? 'item-diamond'
        : kind === 'heart'
          ? 'item-heart-treat'
          : 'item-bone';
    const targetY = Math.min(GAME_HEIGHT - 64, y + 42);
    const item = this.collectibles.create(x, targetY, key) as Phaser.Physics.Arcade.Image;
    item.setData('kind', kind).setDepth(9);
    if (diamondId) item.setData('diamondId', diamondId);
    this.spawnSparkles(x, targetY, 6);
  }

  private greetFriendlyDog(cp: ActiveCheckpoint): void {
    cp.greetedMs = 1500;
    this.activateCheckpoint(cp);
    this.showTimedBubble('♥ friend!', cp.dogNpc!.x, cp.dogNpc!.y - 28, 850);
    for (let i = 0; i < 3; i++) {
      const h = this.add
        .image(
          cp.dogNpc!.x + Phaser.Math.Between(-14, 14),
          cp.dogNpc!.y - 16,
          'ui-heart-full',
        )
        .setScale(0.75)
        .setDepth(20);
      this.tweens.add({
        targets: h,
        y: h.y - 28,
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
    this.respawnPoint = { x: cp.x, y: cp.y - 46 };
    cp.house.setTint(0xfff5c2);
    this.spawnSparkles(cp.x, cp.y - 28, 8);
    this.showTimedBubble('CHECKPOINT!', cp.x, cp.y - 48, 900);
  }

  private handleEnemyContact(enemy: ActiveEnemy): void {
    if (enemy.dead || this.levelFinished || this.gameOver) return;
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    const isStomping = pBody.velocity.y > 30 && this.player.y < enemy.sprite.y - 8;

    // Curled chestnut rollers cannot be stomped until flipped with Boof!
    if (enemy.def.type === 'chestnut' && enemy.stunMs <= 0) {
      this.damagePlayer();
      return;
    }

    // Mega Robo-Vac can only be stomped on its exposed power button while stunned (or cleanly from above)
    if (isStomping) {
      soundEngine.playStomp();
      const input = this.inputManager.poll();
      const bounceVy = this.movement.applyStompBounce(input.jumpHeld);
      pBody.setVelocityY(bounceVy);
      this.spawnDust(enemy.sprite.x, enemy.sprite.y);

      if (enemy.def.type === 'mega-robovac' && enemy.stunMs <= 0) {
        this.showTimedBubble('BOOF FIRST!', enemy.sprite.x, enemy.sprite.y - 32, 700);
        return;
      }

      enemy.hp -= 1;
      enemy.stunMs = 0;

      if (enemy.hp <= 0) {
        enemy.dead = true;
        enemy.lootIcon?.destroy();
        const pts = this.state.addStompKill();
        this.showTimedBubble(`+${pts}`, enemy.sprite.x, enemy.sprite.y - 22, 550);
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
          enemy.sprite.y - 32,
          750,
        );
      }
      return;
    }

    // Non-stomp contact: stunned enemies & fleeing cats don't hurt Sõssu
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
    body.setVelocity(-this.movement.facing * 140, -210);
    this.movement.syncVelocity(-this.movement.facing * 140, -210);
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
        this.showTimedBubble('+1 ♥', this.player.x, this.player.y - 26, 700);
      }
    } else if (kind === 'diamond') {
      const id = String(item.getData('diamondId') ?? `gem-${x}`);
      if (this.state.addDiamond(id)) {
        soundEngine.playDiamond();
        this.movement.triggerSheltieSpin(480);
        this.spawnSparkles(x, y, 10);
        this.showTimedBubble('DIAMOND +500!', x, y - 20, 850);
      }
    } else if (kind === 'heart') {
      soundEngine.playDogFriend();
      this.state.heal(1);
      this.spawnSparkles(x, y, 6);
      this.showTimedBubble('+1 ♥', x, y - 18, 650);
    }
  }

  private updateEnemies(dtMs: number): void {
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const s = enemy.sprite;

      if (enemy.stunMs > 0) {
        enemy.stunMs = Math.max(0, enemy.stunMs - dtMs);
        s.setTint(0x9be7ff);
        s.setVelocityX(s.body!.velocity.x * 0.88);
        if (enemy.def.type === 'chestnut') {
          s.setAngle(180);
        }
        continue;
      } else {
        s.clearTint();
        if (enemy.def.type === 'chestnut') s.setAngle(0);
      }

      if (enemy.scaredMs > 0) {
        enemy.scaredMs = Math.max(0, enemy.scaredMs - dtMs);
        s.setFlipX(enemy.dir > 0);
        if (s.x < enemy.def.patrolMinX - 180 || s.x > enemy.def.patrolMaxX + 220) {
          enemy.dead = true;
          s.destroy();
        }
        continue;
      }

      // Standard patrol & type-specific AI
      const speedMap: Record<EnemyDef['type'], number> = {
        mushroom: 48,
        squirrel: 72,
        crow: 66,
        cat: 58,
        chestnut: 112,
        robovac: 104,
        'mega-robovac': 125,
      };
      const speed = speedMap[enemy.def.type];
      if (s.x <= enemy.def.patrolMinX) enemy.dir = 1;
      if (s.x >= enemy.def.patrolMaxX) enemy.dir = -1;

      s.setVelocityX(enemy.dir * speed);
      s.setFlipX(enemy.dir > 0);

      if (enemy.def.type === 'crow') {
        s.y = enemy.def.y + Math.sin(this.time.now / 320 + enemy.def.x) * 8;
        if (enemy.lootIcon) {
          enemy.lootIcon.setPosition(s.x, s.y + 18);
        }
      }

      // Squirrels toss acorns; house cats toss yarn balls when Sõssu is nearby
      if (enemy.def.type === 'squirrel' || enemy.def.type === 'cat') {
        enemy.attackCooldownMs -= dtMs;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y);
        if (enemy.attackCooldownMs <= 0 && dist < 240) {
          enemy.attackCooldownMs = enemy.def.type === 'squirrel' ? 2300 : 2600;
          const dirToPlayer = Math.sign(this.player.x - s.x) || -1;
          const projKey = enemy.def.type === 'cat' ? 'proj-yarn' : 'proj-acorn';
          const proj = this.projectiles.create(
            s.x,
            s.y - 6,
            projKey,
          ) as Phaser.Physics.Arcade.Sprite;
          proj.setDepth(11);
          proj.setVelocity(dirToPlayer * 135, -180);
          (proj.body as Phaser.Physics.Arcade.Body).setGravityY(520);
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
        // Gentle sag proportional to standing duration
        const sag = Math.min(26, (sc.standingMs / 650) * 26);
        sc.sprite.y = sc.originY + sag;
        (sc.sprite.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
        sc.standingMs = Math.max(0, sc.standingMs - dtMs * 0.45);

        if (sag >= 24) {
          sc.sunk = true;
          sc.respawnMs = 2400;
          (sc.sprite.body as Phaser.Physics.Arcade.Body).enable = false;
          this.tweens.add({
            targets: sc.sprite,
            y: sc.originY + 80,
            alpha: 0,
            duration: 380,
          });
        }
      } else if (sc.sprite.y > sc.originY) {
        sc.sprite.y = Math.max(sc.originY, sc.sprite.y - 0.8);
        (sc.sprite.body as Phaser.Physics.Arcade.Body).updateFromGameObject();
      }
    }
  }

  private updateLeafPiles(): void {
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const lp of this.leafPiles) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y + 10,
        lp.sprite.x,
        lp.sprite.y,
      );
      if (lp.def.kind === 'spring' && dist < 30 && pBody.velocity.y >= 0) {
        soundEngine.playLeafRustle();
        soundEngine.playJump();
        this.movement.applyStompBounce(true);
        pBody.setVelocityY(-515);
        this.spawnLeafBurst(lp.sprite.x, lp.sprite.y);
        this.showTimedBubble('WHEEE!', this.player.x, this.player.y - 26, 480);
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
        lp.sprite.y - 44,
        lp.def.reward,
        lp.def.diamondId,
      );
      this.showTimedBubble('FOUND IT!', lp.sprite.x, lp.sprite.y - 34, 650);
    }
  }

  private updateCheckpoints(dtMs: number): void {
    for (const cp of this.checkpoints) {
      cp.greetedMs = Math.max(0, cp.greetedMs - dtMs);
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, cp.x, cp.y - 20);
      if (dist < 48 && !cp.activated) {
        if (cp.dogNpc) {
          this.greetFriendlyDog(cp);
        } else {
          this.activateCheckpoint(cp);
        }
      }
    }
  }

  private checkWaterHazards(): void {
    const fellOffBottom = this.player.y > GAME_HEIGHT + 28;
    const hitWater = this.waterZones.some((z) =>
      Phaser.Geom.Rectangle.Contains(z, this.player.x, this.player.y + 10),
    );
    if (!hitWater && !fellOffBottom) return;
    soundEngine.playSplash();

    // Splash particles
    for (let i = 0; i < 6; i++) {
      const sp = this.add
        .image(this.player.x, GAME_HEIGHT - 22, 'particle-splash')
        .setDepth(18);
      this.tweens.add({
        targets: sp,
        x: sp.x + Phaser.Math.Between(-24, 24),
        y: sp.y - Phaser.Math.Between(18, 42),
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
    this.showTimedBubble('SPLASH!', this.respawnPoint.x, this.respawnPoint.y - 24, 650);
  }

  private checkGoalReached(): void {
    // On Level 3, require Mega Robo-Vac defeated before completing level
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
    if (dist < 42) {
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
      this.spawnSparkles(this.goalSprite.x, this.goalSprite.y - 16, 16);
      this.emitHud(1);
      this.time.delayedCall(650, () => this.showLevelClearOverlay(bonus));
    }
  }

  private isNearSecret(): boolean {
    for (const child of this.collectibles.getChildren()) {
      const img = child as Phaser.Physics.Arcade.Image;
      if (img.getData('kind') === 'diamond') {
        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, img.x, img.y) < 115) {
          return true;
        }
      }
    }
    for (const lp of this.leafPiles) {
      if (!lp.rustled && lp.def.kind === 'loot') {
        if (
          Phaser.Math.Distance.Between(this.player.x, this.player.y, lp.sprite.x, lp.sprite.y) <
          95
        ) {
          return true;
        }
      }
    }
    return false;
  }

  private emitHud(zoomiesReadyRatio: number): void {
    const boss = this.enemies.find((e) => e.def.type === 'mega-robovac');
    const inBossArena = Boolean(boss && !boss.dead && this.player.x >= 2320);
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
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.world.pause();
      this.showPauseOverlay();
    } else {
      this.physics.world.resume();
      this.overlayContainer?.destroy();
      this.overlayContainer = undefined;
    }
  }

  private toggleMute(): void {
    soundEngine.unlock();
    this.muted = soundEngine.toggleMute();
    this.emitHud(1);
  }

  private showPauseOverlay(): void {
    this.overlayContainer?.destroy();
    const bg = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 268, 210, 0x141b38, 0.94);
    bg.setStrokeStyle(3, 0xe8f0ff);

    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 74, 'PAUSED', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#ffe869',
      })
      .setOrigin(0.5);

    const resumeBtn = this.makeMenuButton(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 28, 'RESUME', () =>
      this.togglePause(),
    );
    const restartBtn = this.makeMenuButton(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 12, 'RESTART WORLD', () => {
      this.physics.world.resume();
      this.scene.restart({ levelIndex: this.levelData.index });
    });
    const titleBtn = this.makeMenuButton(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 52, 'TITLE MENU', () => {
      this.physics.world.resume();
      this.scene.start('TitleScene');
    });

    this.overlayContainer = this.add
      .container(0, 0, [bg, title, resumeBtn, restartBtn, titleBtn])
      .setScrollFactor(0)
      .setDepth(40);
  }

  private showGameOverOverlay(): void {
    this.gameOver = true;
    this.physics.world.pause();
    this.overlayContainer?.destroy();

    const bg = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 286, 206, 0x141b38, 0.95);
    bg.setStrokeStyle(3, 0xff5e73);

    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 68, 'NAP TIME! (0 HP)', {
        fontFamily: PIXEL_FONT,
        fontSize: '11px',
        color: '#ff9ea8',
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 38, 'Sõssu needs a quick breather!', {
        fontFamily: PIXEL_FONT,
        fontSize: '7px',
        color: '#e8f0ff',
      })
      .setOrigin(0.5);

    const retryBtn = this.makeMenuButton(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 6, 'TRY AGAIN', () => {
      this.physics.world.resume();
      this.scene.restart({ levelIndex: this.levelData.index });
    });
    const titleBtn = this.makeMenuButton(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 46, 'TITLE MENU', () => {
      this.physics.world.resume();
      this.scene.start('TitleScene');
    });

    this.overlayContainer = this.add
      .container(0, 0, [bg, title, subtitle, retryBtn, titleBtn])
      .setScrollFactor(0)
      .setDepth(40);
  }

  private showLevelClearOverlay(bonus: number): void {
    this.overlayContainer?.destroy();
    const bg = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 340, 210, 0x141b38, 0.95);
    bg.setStrokeStyle(3, 0x56f09f);

    const title = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 72, 'WORLD CLEAR! ★', {
        fontFamily: PIXEL_FONT,
        fontSize: '13px',
        color: '#ffe869',
      })
      .setOrigin(0.5);

    const stats = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 - 24,
        `BONES: ${this.state.bones}   DIAMONDS: ${this.state.diamondsCollected.size}/3\nCLEAR BONUS: +${bonus}\nTOTAL SCORE: ${this.state.score}`,
        {
          fontFamily: PIXEL_FONT,
          fontSize: '8px',
          color: '#ffffff',
          align: 'center',
          lineSpacing: 8,
        },
      )
      .setOrigin(0.5);

    const hasNext = this.levelData.index < LEVELS.length;
    const nextBtn = this.makeMenuButton(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 46,
      hasNext ? 'NEXT WORLD →' : 'VICTORY NAP ★',
      () => {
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
      },
    );

    this.overlayContainer = this.add
      .container(0, 0, [bg, title, stats, nextBtn])
      .setScrollFactor(0)
      .setDepth(40);
  }

  private makeMenuButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const rect = this.add
      .rectangle(0, 0, 178, 28, 0x243466)
      .setStrokeStyle(2, 0xfff2b2)
      .setInteractive({ useHandCursor: true });
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: PIXEL_FONT,
        fontSize: '8px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    rect.on('pointerover', () => rect.setFillStyle(0x354b8c));
    rect.on('pointerout', () => rect.setFillStyle(0x243466));
    rect.on('pointerdown', onClick);

    return this.add.container(x, y, [rect, txt]);
  }

  private spawnDust(x: number, y: number): void {
    for (let i = 0; i < 4; i++) {
      const p = this.add
        .image(x + Phaser.Math.Between(-8, 8), y, 'particle-dust')
        .setDepth(14);
      this.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-16, 16),
        y: p.y - Phaser.Math.Between(6, 18),
        scale: 0.2,
        alpha: 0,
        duration: 280,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnJumpArc(x: number, y: number, facing: number): void {
    const arc = this.add
      .arc(x - facing * 10, y, 14, 180, 320, false, 0xffffff, 0)
      .setStrokeStyle(2, 0xffffff, 0.85)
      .setDepth(11);
    this.tweens.add({
      targets: arc,
      alpha: 0,
      scale: 1.35,
      duration: 240,
      onComplete: () => arc.destroy(),
    });
  }

  private spawnSparkles(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const sp = this.add
        .image(
          x + Phaser.Math.Between(-10, 10),
          y + Phaser.Math.Between(-10, 10),
          'particle-sparkle',
        )
        .setDepth(18);
      this.tweens.add({
        targets: sp,
        x: sp.x + Phaser.Math.Between(-24, 24),
        y: sp.y - Phaser.Math.Between(12, 32),
        scale: 0.1,
        alpha: 0,
        duration: 420,
        onComplete: () => sp.destroy(),
      });
    }
  }

  private spawnLeafBurst(x: number, y: number): void {
    for (let i = 0; i < 7; i++) {
      const leaf = this.add.image(x, y, 'particle-leaf').setDepth(17);
      this.tweens.add({
        targets: leaf,
        x: x + Phaser.Math.Between(-36, 36),
        y: y - Phaser.Math.Between(24, 58),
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
      .image(camX + Phaser.Math.Between(0, GAME_WIDTH), -10, 'particle-leaf')
      .setAlpha(0.85)
      .setDepth(15);
    this.tweens.add({
      targets: leaf,
      x: leaf.x - Phaser.Math.Between(45, 95),
      y: GAME_HEIGHT + 20,
      angle: 260,
      duration: Phaser.Math.Between(3600, 5200),
      onComplete: () => leaf.destroy(),
    });
  }

  private spawnZoomiesGhost(): void {
    const ghost = this.add
      .image(this.player.x, this.player.y, this.player.texture.key)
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
