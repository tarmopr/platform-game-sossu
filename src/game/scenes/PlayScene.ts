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
import type { CrateDef, EnemyDef, LeafPileDef, LevelData } from '../levels/types';
import { type DifficultyProfile, getDifficultyProfile } from '../systems/DifficultyCurve';
import {
  GhostRecorder,
  loadBestGhost,
  saveBestGhostIfFaster,
  sampleGhostAt,
  type GhostRecording,
} from '../systems/GhostRecorder';
import { GameState } from '../systems/GameState';
import { InputManager } from '../systems/InputManager';
import { MovementController } from '../systems/MovementController';
import { saveStore } from '../systems/SaveStore';
import {
  computeCameraFramingProfile,
  mobileViewport,
  type CameraFramingProfile,
} from '../ui/MobileViewport';
import { touchControls } from '../ui/TouchControls';
import { HUD_EVENTS } from './HudScene';

const S = WORLD_SCALE; // 2x native 1280x720 HD scale

export interface PlaySceneInitData {
  levelIndex?: number;
  carryScore?: number;
  carryBones?: number;
  bossRush?: boolean;
}

const BOSS_RUSH_ORDER = [12, 16, 19, 20] as const;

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

interface ActiveCrate {
  def: CrateDef;
  sprite: Phaser.Physics.Arcade.Image;
  smashed: boolean;
}

interface ActiveCheckpoint {
  id: string;
  x: number;
  y: number;
  house: Phaser.GameObjects.Image;
  dogNpc?: Phaser.GameObjects.Sprite;
  dogType: 'golden' | 'husky';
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
  private difficulty!: DifficultyProfile;
  private worldWidth = GAME_WIDTH;
  private inputManager!: InputManager;
  private movement = new MovementController();
  private state = new GameState();

  private bgTile!: Phaser.GameObjects.TileSprite;
  private player!: Phaser.Physics.Arcade.Sprite;
  private solidPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private icePlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private oneWayPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private sofaCushions!: Phaser.Physics.Arcade.StaticGroup;
  private snowbankSprings!: Phaser.Physics.Arcade.StaticGroup;
  private trampolines!: Phaser.Physics.Arcade.StaticGroup;
  private sinkingCarpets: ActiveSinkingCarpet[] = [];
  private leafPiles: ActiveLeafPile[] = [];
  private crates: ActiveCrate[] = [];
  private checkpoints: ActiveCheckpoint[] = [];
  private enemies: ActiveEnemy[] = [];
  private projectiles!: Phaser.Physics.Arcade.Group;
  private collectibles!: Phaser.Physics.Arcade.StaticGroup;
  private waterZones: Phaser.Geom.Rectangle[] = [];
  private goalSprite!: Phaser.GameObjects.Image;

  private respawnPoint = { x: 88 * S, y: 218 * S };
  private respawning = false;
  private respawnLockMs = 0;
  private requireHorizontalRelease = false;
  private horizontalReleaseCapMs = 0;
  private invulnMs = 0;
  private catChaseBonusMs = 0;
  private buddyCheerMs = 0;
  private buddyTrailTimerMs = 0;
  private levelElapsedMs = 0;
  private airborneMs = 0;
  private springCooldownMs = 0;
  private jumpTakeoffCooldownMs = 0;
  private groundedOnCarpetFrame = false;
  private sleepZzzTimerMs = 0;
  private zoomiesCombo = 0;
  private onIceFrame = false;
  private currentCamZoom = 1.26;
  private cameraFraming: CameraFramingProfile = {
    baseZoom: 1.26,
    fastZoom: 1.12,
    cameraBottomBound: 660,
    bgOverscan: 1.0,
    bgOffsetY: 0,
  };
  private paused = false;
  private levelFinished = false;
  private gameOver = false;
  private musicMuted = false;
  private sfxMuted = false;
  private bossRush = false;

  private bubbleText!: Phaser.GameObjects.Text;
  private shieldAura!: Phaser.GameObjects.Arc;
  private winterScarf?: Phaser.GameObjects.Graphics;
  private zoomiesGhostTimerMs = 0;
  private leafEmitTimerMs = 0;
  private snowEmitTimerMs = 0;
  private fireflyEmitTimerMs = 0;
  private sniffEmitTimerMs = 0;
  private dropThroughMs = 0;
  private pouncing = false;
  private pounceTrailTimerMs = 0;
  private assistMode = false;
  private reduceShake = false;
  private ghostRecorder = new GhostRecorder();
  private ghostRecording: GhostRecording | null = null;
  private ghostSprite?: Phaser.GameObjects.Sprite;

  constructor() {
    super('PlayScene');
  }

  public init(data?: PlaySceneInitData): void {
    const idx = data?.levelIndex ?? 1;
    this.levelData = getLevelByIndex(idx);
    this.difficulty = getDifficultyProfile(this.levelData);
    this.worldWidth = this.levelData.width * S;
    this.state.resetForLevel(data?.carryScore ?? 0, data?.carryBones ?? 0);
    this.respawnPoint = {
      x: this.levelData.spawn.x * S,
      y: this.levelData.spawn.y * S,
    };
    this.respawning = false;
    this.respawnLockMs = 0;
    this.requireHorizontalRelease = false;
    this.horizontalReleaseCapMs = 0;
    this.invulnMs = 0;
    this.catChaseBonusMs = 0;
    this.buddyCheerMs = 0;
    this.buddyTrailTimerMs = 0;
    this.levelElapsedMs = 0;
    this.airborneMs = 0;
    this.springCooldownMs = 0;
    this.jumpTakeoffCooldownMs = 0;
    this.groundedOnCarpetFrame = false;
    this.sleepZzzTimerMs = 0;
    this.zoomiesCombo = 0;
    this.onIceFrame = false;
    const isTouch = mobileViewport.isTouchDevice() || saveStore.get().touchControlsForced;
    const vp = mobileViewport.getViewportDimensions();
    this.cameraFraming = computeCameraFramingProfile({
      width: vp.width,
      height: vp.height,
      isTouchDevice: isTouch,
    });
    this.currentCamZoom = this.cameraFraming.baseZoom;
    this.paused = false;
    this.levelFinished = false;
    this.gameOver = false;
    this.bossRush = Boolean(data?.bossRush);
    const savedAudio = saveStore.get();
    this.musicMuted = savedAudio.musicMuted;
    this.sfxMuted = savedAudio.sfxMuted;
    this.assistMode = savedAudio.assistMode;
    this.reduceShake = savedAudio.reduceShake;
    this.pouncing = false;
    this.pounceTrailTimerMs = 0;
    this.ghostRecorder.reset();
    this.ghostRecording = savedAudio.ghostEnabled ? loadBestGhost(this.levelData.index) : null;
    this.snowEmitTimerMs = 0;
    this.fireflyEmitTimerMs = 0;
    this.sniffEmitTimerMs = 0;
    this.dropThroughMs = 0;
    this.enemies = [];
    this.sinkingCarpets = [];
    this.leafPiles = [];
    this.crates = [];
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

    // Seamless 2560x720 HD parallax backdrop with balanced vertical lift on mobile
    this.bgTile = this.add
      .tileSprite(
        this.scale.width / 2,
        GAME_HEIGHT / 2 + this.cameraFraming.bgOffsetY / this.currentCamZoom,
        this.scale.width,
        GAME_HEIGHT,
        this.levelData.backgroundKey,
      )
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(0);

    // Distinct dynamic Time-of-Day atmosphere tints across signature stages!
    if (this.levelData.id === 'midnight-bog-crossing') {
      this.bgTile.setTint(0x6b7fc9);
    } else if (this.levelData.id === 'sunset-courtyard-sprint') {
      this.bgTile.setTint(0xffcaa0);
    } else if (this.levelData.id === 'garden-party-zoomies') {
      this.bgTile.setTint(0xfff4d6);
    } else if (this.levelData.id === 'starlight-snowdrift-finale') {
      this.bgTile.setTint(0x8ea0eb);
    }

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      const isTouch = mobileViewport.isTouchDevice() || saveStore.get().touchControlsForced;
      const dims = mobileViewport.getViewportDimensions();
      this.cameraFraming = computeCameraFramingProfile({
        width: dims.width,
        height: dims.height,
        isTouchDevice: isTouch,
      });
      if (this.cameras.main) {
        this.cameras.main.setViewport(0, 0, gameSize.width, gameSize.height);
        this.cameras.main.setBounds(0, 0, this.worldWidth, this.cameraFraming.cameraBottomBound);
      }
      if (this.bgTile?.active) {
        this.bgTile.setPosition(
          gameSize.width / 2,
          GAME_HEIGHT / 2 + this.cameraFraming.bgOffsetY / this.currentCamZoom,
        );
        this.bgTile.setSize(gameSize.width, GAME_HEIGHT);
        this.bgTile.setScale(this.cameraFraming.bgOverscan / this.currentCamZoom);
      }
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, handleResize);
    });

    // Build level geometry, hazards, props, crates, collectibles, checkpoints, player & enemies
    this.buildPlatforms();
    this.buildWaterHazards();
    this.buildLeafPiles();
    this.buildCrates();
    this.buildDecorations();
    this.buildCollectibles();
    this.buildCheckpoints();
    this.buildGoal();
    this.buildPlayer();
    this.buildEnemies();

    // Projectiles group (acorns, yarn balls & snowman boss snowballs!)
    this.projectiles = this.physics.add.group({ allowGravity: true });
    this.physics.add.collider(this.projectiles, this.solidPlatforms, (proj) => {
      proj.destroy();
    });
    this.physics.add.collider(this.projectiles, this.icePlatforms, (proj) => {
      proj.destroy();
    });
    this.physics.add.collider(
      this.projectiles,
      this.oneWayPlatforms,
      (proj) => {
        proj.destroy();
      },
      (proj) => {
        const pb = (proj as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body | null;
        return Boolean(pb && pb.velocity.y >= 0);
      },
    );
    this.physics.add.overlap(this.player, this.projectiles, (_p, proj) => {
      const spriteProj = proj as Phaser.Physics.Arcade.Sprite;
      if (this.movement.isZoomiesAttacking()) {
        // Sõssu's Zoomies Dash bats projectiles right away!
        soundEngine.playSnowPoof();
        this.spawnSparkles(spriteProj.x, spriteProj.y, 6);
        spriteProj.destroy();
        return;
      }
      spriteProj.destroy();
      this.damagePlayer();
    });

    // Dynamic aspect-aware camera bounds: keeps slim ~16.5% ground on mobile & zero dark edge on zoom-out
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.cameraFraming.cameraBottomBound);
    this.cameras.main.setZoom(this.currentCamZoom);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.08);
    this.cameras.main.setDeadzone(80, 180);
    this.cameras.main.setFollowOffset(0, 36);
    this.bgTile.setScale(this.cameraFraming.bgOverscan / this.currentCamZoom);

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
    this.game.events.on(HUD_EVENTS.TOGGLE_MUTE, this.toggleMusicMute, this);
    this.game.events.on(HUD_EVENTS.TOGGLE_MUSIC, this.toggleMusicMute, this);
    this.game.events.on(HUD_EVENTS.TOGGLE_SFX, this.toggleSfxMute, this);
    this.game.events.on(HUD_EVENTS.ACTION_RESUME, this.handleOverlayResume, this);
    this.game.events.on(HUD_EVENTS.ACTION_RESTART, this.handleOverlayRestart, this);
    this.game.events.on(HUD_EVENTS.ACTION_TITLE, this.handleOverlayTitle, this);
    this.game.events.on(HUD_EVENTS.ACTION_NEXT_WORLD, this.handleOverlayNextWorld, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      touchControls.setGameplayActive(false);
      this.game.events.emit(HUD_EVENTS.HIDE_OVERLAY);
      this.game.events.off(HUD_EVENTS.TOGGLE_PAUSE, this.togglePause, this);
      this.game.events.off(HUD_EVENTS.TOGGLE_MUTE, this.toggleMusicMute, this);
      this.game.events.off(HUD_EVENTS.TOGGLE_MUSIC, this.toggleMusicMute, this);
      this.game.events.off(HUD_EVENTS.TOGGLE_SFX, this.toggleSfxMute, this);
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

    if (input.musicMutePressed) {
      this.toggleMusicMute();
    }
    if (input.sfxMutePressed) {
      this.toggleSfxMute();
    }
    if (input.pausePressed && !this.levelFinished && !this.gameOver) {
      this.togglePause();
    }

    if (this.paused || this.levelFinished || this.gameOver) {
      return;
    }

    if (this.respawning) {
      this.updateSinkingCarpets(dtMs);
      this.updateEnemies(dtMs);
      this.emitHud(this.movement.getZoomiesReadyRatio());
      return;
    }

    this.levelElapsedMs += dtMs;
    this.invulnMs = Math.max(0, this.invulnMs - dtMs);
    this.catChaseBonusMs = Math.max(0, this.catChaseBonusMs - dtMs);
    this.buddyCheerMs = Math.max(0, this.buddyCheerMs - dtMs);
    if (this.buddyCheerMs > 0) {
      this.buddyTrailTimerMs -= dtMs;
      if (this.buddyTrailTimerMs <= 0) {
        this.buddyTrailTimerMs = 110;
        const rainbow = [0xff85c0, 0xffe869, 0x56f09f, 0x68f4ff];
        const tint = rainbow[Math.floor(this.time.now / 110) % rainbow.length];
        const sp = this.add.image(this.player.x, this.player.y + 10, 'particle-sparkle').setScale(0.55).setTint(tint).setDepth(11);
        this.tweens.add({ targets: sp, alpha: 0, y: sp.y - 18, duration: 420, onComplete: () => sp.destroy() });
      }
    }
    this.springCooldownMs = Math.max(0, this.springCooldownMs - dtMs);
    this.jumpTakeoffCooldownMs = Math.max(0, this.jumpTakeoffCooldownMs - dtMs);
    this.dropThroughMs = Math.max(0, this.dropThroughMs - dtMs);

    // Classic one-way platform drop-through (grounded) OR Fluffy Pounce fast-fall (airborne!)
    if (input.downHeld && !this.respawning) {
      this.dropThroughMs = 240;
    }

    // Subtle parallax scroll
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.18;

    // Autumn falling leaves, Winter snowfall & Twilight Bog glowing fireflies!
    if (this.levelData.theme === 'autumn') {
      this.leafEmitTimerMs -= dtMs;
      if (this.leafEmitTimerMs <= 0) {
        this.leafEmitTimerMs = 400;
        this.spawnAmbientLeaf();
      }
    } else if (this.levelData.theme === 'winter') {
      this.snowEmitTimerMs -= dtMs;
      if (this.snowEmitTimerMs <= 0) {
        this.snowEmitTimerMs = 150;
        this.spawnAmbientSnowflake();
      }
    } else if (this.levelData.theme === 'bog') {
      this.fireflyEmitTimerMs -= dtMs;
      if (this.fireflyEmitTimerMs <= 0) {
        this.fireflyEmitTimerMs = 340;
        this.spawnAmbientFirefly();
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
    if (nearSecret) {
      this.sniffEmitTimerMs -= dtMs;
      if (this.sniffEmitTimerMs <= 0) {
        this.sniffEmitTimerMs = 520;
        this.spawnSniffSparkle();
      }
    }

    // Strictly detect real platform landings only (body.blocked.down for StaticGroup tiles or
    // explicit sinkingCarpet collider callback) — NEVER body.touching.down from mid-air overlaps!
    const grounded =
      (body.blocked.down || this.groundedOnCarpetFrame) &&
      body.velocity.y >= -10 &&
      this.jumpTakeoffCooldownMs <= 0;
    this.groundedOnCarpetFrame = false;

    // Respawn input-lockout & release-safe guard so held keys from a fall never walk Sõssu back into a pit!
    let effectiveInput = input;
    if (this.respawnLockMs > 0) {
      this.respawnLockMs = Math.max(0, this.respawnLockMs - dtMs);
      effectiveInput = {
        ...input,
        moveX: 0,
        jumpPressed: false,
        jumpHeld: false,
        boofPressed: false,
        zoomiesPressed: false,
      };
    } else if (this.requireHorizontalRelease) {
      this.horizontalReleaseCapMs = Math.max(0, this.horizontalReleaseCapMs - dtMs);
      if (Math.abs(input.moveX) < 0.05 || this.horizontalReleaseCapMs <= 0) {
        this.requireHorizontalRelease = false;
      } else {
        effectiveInput = { ...input, moveX: 0 };
      }
    }

    const stepRes = this.movement.step(dtMs, effectiveInput, {
      grounded,
      nearFriendlyDog: Boolean(nearDogCp),
      nearSecret,
      chasingCat: this.catChaseBonusMs > 0,
      onIce: this.onIceFrame,
      iceControlScale: this.difficulty.iceControlScale,
      assistMode: this.assistMode,
    });
    this.onIceFrame = false;

    // Fluffy Pounce (Airborne fast-fall triggered by Down/S!)
    if (!grounded && !stepRes.isZoomiesActive && input.downHeld && this.airborneMs > 90 && !this.pouncing) {
      this.pouncing = true;
      this.pounceTrailTimerMs = 0;
      soundEngine.playJump();
      this.showTimedBubble('POUNCE!', this.player.x, this.player.y - 44, 380);
    }
    if (this.pouncing) {
      this.pounceTrailTimerMs -= dtMs;
      if (this.pounceTrailTimerMs <= 0) {
        this.pounceTrailTimerMs = 55;
        const sp = this.add.image(this.player.x, this.player.y + 18, 'particle-sparkle').setScale(0.6).setTint(0xffe869).setDepth(11);
        this.tweens.add({ targets: sp, alpha: 0, scale: 0.15, duration: 240, onComplete: () => sp.destroy() });
      }
      if (grounded) {
        this.pouncing = false;
        this.shakeCamera(75, 0.004);
        soundEngine.playSnowPoof();
        this.spawnDust(this.player.x - 24, this.player.y + 38);
        this.spawnDust(this.player.x + 24, this.player.y + 38);
        // Auto-smash nearby crates & rustle leaf piles on Fluffy Pounce impact!
        for (const cr of this.crates) {
          if (!cr.smashed && Phaser.Math.Distance.Between(this.player.x, this.player.y, cr.sprite.x, cr.sprite.y) < 110) {
            this.smashCrate(cr);
          }
        }
        for (const lp of this.leafPiles) {
          if (!lp.rustled && Phaser.Math.Distance.Between(this.player.x, this.player.y, lp.sprite.x, lp.sprite.y) < 115) {
            this.rustleLeafPile(lp);
          }
        }
      }
    }

    if (!stepRes.isZoomiesAttacking) {
      this.zoomiesCombo = 0;
    }

    // Dynamic Hero Camera Zoom: prominent close-up while trotting/idling, smooth zoom-out while sprinting, Zoomies, or jumping high!
    const { baseZoom, fastZoom, bgOverscan, bgOffsetY } = this.cameraFraming;
    const wantsWideView =
      stepRes.isZoomiesActive || Math.abs(stepRes.vx) > 350 || this.player.y < 330;
    const targetZoom = wantsWideView ? fastZoom : baseZoom;
    this.currentCamZoom += (targetZoom - this.currentCamZoom) * Math.min(1, dtMs / 260);
    this.cameras.main.setZoom(this.currentCamZoom);
    this.bgTile.setScale(bgOverscan / this.currentCamZoom);
    this.bgTile.y = GAME_HEIGHT / 2 + bgOffsetY / this.currentCamZoom;
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.18;

    if (stepRes.jumped) {
      // Gently lift off surface & lock out ground re-arm for 85ms so double-jump never resets on takeoff!
      if (grounded) {
        this.player.y -= 4;
      }
      this.jumpTakeoffCooldownMs = 85;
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
    const appliedVy = shouldStickGround ? 60 : this.pouncing ? 980 : stepRes.vy;
    body.setVelocity(stepRes.vx, appliedVy);
    this.player.setFlipX(stepRes.facing < 0);

    // Record local Ghost Sõssu sample & update personal-best ghost replay sprite!
    this.ghostRecorder.record(this.levelElapsedMs, this.player.x, this.player.y, this.player.flipX);
    if (this.ghostSprite && this.ghostRecording) {
      const sample = sampleGhostAt(this.ghostRecording, this.levelElapsedMs);
      if (sample) {
        this.ghostSprite
          .setVisible(true)
          .setPosition(sample.x, sample.y)
          .setFlipX(sample.flipX);
      } else {
        this.ghostSprite.setVisible(false);
      }
    }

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

    if (stepRes.zoomiesBecameReady) {
      soundEngine.playZoomiesReady();
    }

    if (stepRes.zoomiesStarted) {
      soundEngine.playZoomies();
      this.zoomiesCombo = 0;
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

    this.emitHud(1 - stepRes.zoomiesCooldownRatio, stepRes.zoomiesBecameReady);
  }

  private buildPlatforms(): void {
    this.solidPlatforms = this.physics.add.staticGroup();
    this.icePlatforms = this.physics.add.staticGroup();
    this.oneWayPlatforms = this.physics.add.staticGroup();
    this.sofaCushions = this.physics.add.staticGroup();
    this.snowbankSprings = this.physics.add.staticGroup();
    this.trampolines = this.physics.add.staticGroup();

    const topKey =
      this.levelData.theme === 'winter'
        ? 'tile-snow-top'
        : this.levelData.theme === 'courtyard'
          ? 'tile-courtyard-top'
          : this.levelData.theme === 'bog'
            ? 'tile-bog-top'
            : this.levelData.theme === 'autumn'
              ? 'tile-autumn-top'
              : this.levelData.theme === 'living'
                ? 'tile-living-wood'
                : 'tile-forest-top';

    const fillKey =
      this.levelData.theme === 'winter'
        ? 'tile-snow-fill'
        : this.levelData.theme === 'courtyard'
          ? 'tile-courtyard-fill'
          : this.levelData.theme === 'bog'
            ? 'tile-bog-fill'
            : this.levelData.theme === 'autumn'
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

      if (p.kind === 'snowbank-spring') {
        this.snowbankSprings
          .create(px + 42, py + 22, 'prop-snowbank-spring')
          .setDepth(6);
        continue;
      }

      if (p.kind === 'trampoline') {
        this.trampolines
          .create(px + 56, py + 20, 'prop-trampoline')
          .setDepth(6);
        continue;
      }

      const isIce = p.kind === 'ice';
      const isOneWay = p.kind === 'floating' || isIce;
      const targetGroup = isIce
        ? this.icePlatforms
        : isOneWay
          ? this.oneWayPlatforms
          : this.solidPlatforms;
      const tileTexture = isIce ? 'tile-ice-top' : topKey;

      for (let i = 0; i < p.widthTiles; i++) {
        const tx = px + i * TILE_SIZE + TILE_SIZE / 2;
        const tile = targetGroup
          .create(tx, py + TILE_SIZE / 2, tileTexture)
          .setDepth(5) as Phaser.Physics.Arcade.Image;

        if (isOneWay) {
          // Classic Mario one-way floating / ice platform: jump right through from below!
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
    // Sit water surface cleanly at y=584 so it stays visible inside the zoomed low-ground Hero Camera!
    const waterY = 584;
    for (const w of this.levelData.waters) {
      const startX = w.x * S;
      const totalW = w.widthTiles * TILE_SIZE;
      for (let i = 0; i < w.widthTiles; i++) {
        const tile = this.add
          .image(startX + i * TILE_SIZE + TILE_SIZE / 2, waterY, 'tile-water')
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
        const sy = waterY - 40;
        this.add.image(sx, sy, 'prop-danger-sign').setDepth(6);
        this.add
          .text(sx, sy - 12, 'DANGER', {
            fontFamily: PIXEL_FONT,
            fontSize: '9px',
            color: '#c92a22',
            resolution: 2,
          })
          .setOrigin(0.5)
          .setDepth(7);
      }
      this.add
        .rectangle(startX + totalW / 2, waterY + 96, totalW, 180, 0x1652a8)
        .setDepth(6);
      this.waterZones.push(
        new Phaser.Geom.Rectangle(startX + 8, waterY - 12, totalW - 16, 140),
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

  private buildCrates(): void {
    for (const def of this.levelData.crates ?? []) {
      const sprite = this.physics.add
        .staticImage(def.x * S, def.y * S, 'prop-snow-crate')
        .setDepth(7);
      this.crates.push({ def, sprite, smashed: false });
    }
  }

  private buildDecorations(): void {
    for (const dec of this.levelData.decorations) {
      const isLivingProp =
        dec.key === 'prop-potted-plant' ||
        dec.key === 'prop-yarn-basket' ||
        dec.key === 'prop-floor-lamp' ||
        dec.key === 'prop-throw-pillow';
      if (isLivingProp) {
        this.add.image(dec.x * S, dec.y * S, dec.key).setOrigin(0.5, 1).setDepth(5);
        continue;
      }
      const dy =
        dec.key === 'prop-christmas-tree'
          ? dec.y * S - 70
          : dec.key === 'prop-fairy-fence'
            ? dec.y * S - 32
            : dec.key === 'prop-blueberry-bush'
              ? dec.y * S - 24
              : dec.y * S;
      this.add.image(dec.x * S, dy, dec.key).setDepth(5);
    }
  }

  private buildCollectibles(): void {
    this.collectibles = this.physics.add.staticGroup();

    // Naturally sized crisp collectibles (0.80x) so Sõssu stands out heroically!
    for (const b of this.levelData.bones) {
      const bx = b.x * S;
      const by = b.y * S;
      const bone = this.collectibles.create(
        bx,
        by,
        'item-bone-sheet',
        0,
      ) as Phaser.Physics.Arcade.Sprite;
      bone.setScale(0.8).setData('kind', 'bone').setDepth(8);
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
      gem
        .setScale(0.82)
        .setData('kind', 'diamond')
        .setData('diamondId', d.id)
        .setData('originY', dy)
        .setDepth(9);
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
      heart.setScale(0.85).setData('kind', 'heart').setDepth(9);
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

    for (const cc of this.levelData.candyCanes ?? []) {
      const cx = cc.x * S;
      const cy = cc.y * S;
      const cane = this.collectibles.create(
        cx,
        cy,
        'item-candy-cane-sheet',
        0,
      ) as Phaser.Physics.Arcade.Sprite;
      cane.setScale(0.84).setData('kind', 'candy-cane').setDepth(9);
      cane.anims.play('item-candy-cane-shine');
      this.tweens.add({
        targets: cane,
        y: cy - 8,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    for (const hc of this.levelData.heartCushions ?? []) {
      const hx = hc.x * S;
      const hy = hc.y * S;
      const pillow = this.collectibles.create(
        hx,
        hy,
        'item-pink-heart-cushion-sheet',
        0,
      ) as Phaser.Physics.Arcade.Sprite;
      pillow.setScale(0.95).setData('kind', 'heart-cushion').setDepth(9);
      pillow.anims.play('item-pink-heart-pulse');
      this.tweens.add({
        targets: pillow,
        y: hy - 9,
        duration: 760,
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
      const dogType = cp.friendlyDogType ?? 'golden';
      let dogNpc: Phaser.GameObjects.Sprite | undefined;
      if (cp.friendlyDog) {
        const sheetKey = dogType === 'husky' ? 'npc-husky-sheet' : 'npc-dog-sheet';
        const animKey = dogType === 'husky' ? 'npc-husky-wag' : 'npc-dog-wag';
        dogNpc = this.add
          .sprite(cx + 76, cy - 34, sheetKey)
          .setScale(0.94)
          .setDepth(8);
        dogNpc.anims.play(animKey);
      }
      this.checkpoints.push({
        id: cp.id,
        x: cx,
        y: cy,
        house,
        dogNpc,
        dogType,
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
    // Crisp 1:1 Hero Scale (1.0x) matching Sõssu's agile proportions with zero fractional pixel aliasing!
    this.player = this.physics.add
      .sprite(this.levelData.spawn.x * S, this.levelData.spawn.y * S, 'sossu-action-sheet', 0)
      .setScale(1.0)
      .setDepth(12);
    this.player.setCollideWorldBounds(true);
    this.player.anims.play('sossu-idle');

    // Cozy Pink Heart Shield halo around Sõssu when active
    this.shieldAura = this.add
      .circle(this.player.x, this.player.y + 16, 46, 0xff4fa3, 0.14)
      .setStrokeStyle(3, 0xff85c0, 0.85)
      .setVisible(false)
      .setDepth(11);

    // Cozy Wardrobe accessory layer (always active for equipped outfits or winter scarf!)
    this.winterScarf = this.add.graphics().setDepth(13);

    // Translucent golden Ghost Sõssu personal-best speedrun replay silhouette
    if (this.ghostRecording) {
      this.ghostSprite = this.add
        .sprite(this.levelData.spawn.x * S, this.levelData.spawn.y * S, 'sossu-run-sheet', 0)
        .setTint(0x68f4ff)
        .setAlpha(0.32)
        .setDepth(10)
        .setVisible(false);
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    // Cleanly aligns Sõssu's 4 paws (y=114 in 128x116 1:1 frame) flush onto every platform,
    // with sleek width (52px) so she falls naturally into missed bottom gaps!
    body.setSize(52, 48).setOffset(38, 66);

    this.physics.add.collider(this.player, this.solidPlatforms);
    this.physics.add.collider(
      this.player,
      this.oneWayPlatforms,
      undefined,
      () => this.dropThroughMs <= 0,
    );
    this.physics.add.collider(this.player, this.icePlatforms, () => {
      if (body.touching.down || body.blocked.down) {
        this.onIceFrame = true;
      }
    });
    this.physics.add.collider(this.player, this.sofaCushions, () => {
      if (this.springCooldownMs <= 0 && (body.touching.down || body.blocked.down)) {
        this.launchFromSpring('BOING!');
      }
    });
    this.physics.add.collider(this.player, this.snowbankSprings, () => {
      if (this.springCooldownMs <= 0 && (body.touching.down || body.blocked.down)) {
        soundEngine.playSnowPoof();
        this.launchFromSpring('SNOW BOUNCE!');
      }
    });
    this.physics.add.collider(this.player, this.trampolines, () => {
      if (this.springCooldownMs <= 0 && (body.touching.down || body.blocked.down)) {
        this.launchFromSpring('TRAMPOLINE!');
      }
    });

    for (const crate of this.crates) {
      this.physics.add.collider(
        this.player,
        crate.sprite,
        () => {
          if (!crate.smashed && this.movement.isZoomiesAttacking()) {
            this.smashCrate(crate);
          }
        },
        () => {
          // When Zoomies Dash is active, smash straight through without getting stopped!
          if (!crate.smashed && this.movement.isZoomiesAttacking()) {
            this.smashCrate(crate);
            return false;
          }
          return !crate.smashed;
        },
      );
    }

    for (const sc of this.sinkingCarpets) {
      this.physics.add.collider(this.player, sc.sprite, () => {
        if (body.touching.down && !sc.sunk) {
          this.groundedOnCarpetFrame = true;
          sc.standingMs += 20;
        }
      });
    }

    this.physics.add.overlap(this.player, this.collectibles, (_p, item) => {
      this.collectItem(item as Phaser.Physics.Arcade.Image);
    });
  }

  private buildEnemies(): void {
    // Natural real-world proportions: smaller woodland critters & mushrooms, towering bosses!
    const sheetMap: Record<EnemyDef['type'], { key: string; anim?: string; scale: number }> = {
      mushroom: { key: 'enemy-mushroom-sheet', anim: 'enemy-mushroom-walk', scale: 0.78 },
      squirrel: { key: 'enemy-squirrel-sheet', anim: 'enemy-squirrel-hop', scale: 0.76 },
      crow: { key: 'enemy-crow-sheet', anim: 'enemy-crow-fly', scale: 0.78 },
      cat: { key: 'enemy-cat-sheet', anim: 'enemy-cat-walk', scale: 0.92 },
      chestnut: { key: 'enemy-chestnut', scale: 0.8 },
      robovac: { key: 'enemy-robovac-sheet', anim: 'enemy-robovac-glide', scale: 0.86 },
      'mega-robovac': { key: 'boss-robovac-sheet', anim: 'boss-robovac-glide', scale: 1.08 },
      'frost-shroom': {
        key: 'enemy-frost-shroom-sheet',
        anim: 'enemy-frost-shroom-walk',
        scale: 0.82,
      },
      snowball: { key: 'enemy-snowball-sheet', anim: 'enemy-snowball-roll', scale: 0.82 },
      'boss-snowman': { key: 'boss-snowman-sheet', anim: 'boss-snowman-stomp', scale: 1.12 },
    };

    for (const def of this.levelData.enemies) {
      const ex = def.x * S;
      const ey = def.y * S;
      const spec = sheetMap[def.type];
      const sprite = this.physics.add
        .sprite(ex, ey, spec.key, 0)
        .setScale(spec.scale)
        .setDepth(10);
      if (spec.anim) {
        sprite.anims.play(spec.anim);
      }
      // Guarantee every ground enemy & towering boss (like King Frosty-Bump!) spawns with feet
      // cleanly ABOVE the platform top surface — NEVER embedded inside or falling through the floor!
      if (def.type !== 'crow') {
        sprite.setY(ey - Math.round(sprite.displayHeight * 0.5) - 4);
      }
      const body = sprite.body as Phaser.Physics.Arcade.Body;

      if (def.type === 'crow') {
        body.setAllowGravity(false);
      } else {
        body.setAllowGravity(true);
        body.setGravityY(PHYSICS_CONFIG.gravityY);
        this.physics.add.collider(sprite, this.solidPlatforms);
        this.physics.add.collider(sprite, this.icePlatforms);
        this.physics.add.collider(sprite, this.oneWayPlatforms);
      }

      if (def.type === 'mega-robovac') {
        body.setSize(116, 68).setOffset(10, 14);
      } else if (def.type === 'boss-snowman') {
        body.setSize(94, 144).setOffset(26, 22);
      } else {
        body.setSize(sprite.width * 0.72, sprite.height * 0.78);
      }

      let lootIcon: Phaser.GameObjects.Image | undefined;
      if (def.type === 'crow' && def.dropItem) {
        lootIcon = this.add
          .image(ex, ey + 32, def.dropItem === 'diamond' ? 'item-diamond' : 'item-bone')
          .setScale(0.68)
          .setDepth(9);
      }

      const baseMaxHp = def.type === 'boss-snowman' ? 4 : def.type === 'mega-robovac' ? 3 : 1;
      const isBossType = def.type === 'boss-snowman' || def.type === 'mega-robovac';
      const maxHp = isBossType ? baseMaxHp + this.difficulty.bossHpBonus : baseMaxHp;
      const entry: ActiveEnemy = {
        def,
        sprite,
        hp: maxHp,
        maxHp,
        dir: -1,
        stunMs: 0,
        scaredMs: 0,
        attackCooldownMs: Math.round(
          (def.type === 'boss-snowman' ? 1700 : 1400) * this.difficulty.projectileIntervalMult,
        ),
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

  private smashCrate(crate: ActiveCrate): void {
    crate.smashed = true;
    soundEngine.playCrateSmash();
    const cx = crate.sprite.x;
    const cy = crate.sprite.y;
    crate.sprite.destroy();
    this.shakeCamera(90, 0.004);
    this.spawnSparkles(cx, cy, 8);
    this.spawnDust(cx, cy);
    this.movement.refundZoomiesCooldown(0.35);

    if (crate.def.reward) {
      this.spawnDroppedCollectible(cx, cy - 72, crate.def.reward, crate.def.diamondId);
      this.showTimedBubble('SMASH!', cx, cy - 52, 550);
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

    if (stepRes.isZoomiesActive) {
      this.player.anims.play('sossu-zoomies', true);
      this.player.anims.timeScale = 1.0;
    } else if (this.movement.isBoofActive()) {
      this.player.anims.play('sossu-boof', true);
      this.player.anims.timeScale = 1.0;
    } else if (isAirborneVisual) {
      // Distinct upward jump pose while rising, downward landing pose while descending!
      this.player.anims.play(body.velocity.y < 60 ? 'sossu-jump-up' : 'sossu-fall-down', true);
      this.player.anims.timeScale = 1.0;
    } else if (speedAbs > 260) {
      this.player.anims.play('sossu-run', true);
      this.player.anims.timeScale = 1.0;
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
    } else if (stepRes.idleStage === 'lounge') {
      this.player.anims.play('sossu-lounge', true);
      this.player.anims.timeScale = 1.0;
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

    // Cozy Pink Heart Shield halo tracking
    this.shieldAura.setVisible(this.state.hasHeartShield);
    if (this.state.hasHeartShield) {
      const pulse = 1 + Math.sin(this.time.now * 0.008) * 0.06;
      this.shieldAura.setPosition(this.player.x, this.player.y + 20).setScale(pulse);
    }

    // Cozy Wardrobe accessory & fluttering knit winter scarf layer
    if (this.winterScarf) {
      this.winterScarf.clear();
      if (stepRes.idleStage !== 'sleep') {
        const f = stepRes.facing;
        const outfit = saveStore.get().selectedOutfit;
        const drawScarf = outfit === 'red-scarf' || (outfit === 'classic' && this.levelData.theme === 'winter');
        if (drawScarf) {
          const nx = this.player.x + f * 18;
          const ny = this.player.y + 22;
          const flutter = Math.sin(this.time.now * 0.015) * (speedAbs > 40 ? 5 : 2);
          this.winterScarf.fillStyle(0xd92638, 1);
          this.winterScarf.fillRoundedRect(nx - 10, ny - 3, 20, 7, 3);
          this.winterScarf.fillStyle(0xffd84d, 1);
          this.winterScarf.fillRect(nx - 7, ny - 1, 14, 2);
          this.winterScarf.fillStyle(0xd92638, 1);
          this.winterScarf.fillRect(nx - f * 20, ny - 1 + flutter * 0.5, 13, 5);
          this.winterScarf.fillStyle(0xffd84d, 1);
          this.winterScarf.fillRect(nx - f * 18, ny + 1 + flutter * 0.5, 8, 2);
        } else if (outfit === 'flower-crown') {
          const hx = this.player.x + f * 18;
          const hy = this.player.y - 14;
          const colors = [0xff85c0, 0xffe869, 0x68f4ff];
          for (let i = -1; i <= 1; i++) {
            this.winterScarf.fillStyle(colors[i + 1], 1);
            this.winterScarf.fillCircle(hx + i * 9, hy + Math.abs(i) * 2, 4.5);
          }
          this.winterScarf.fillStyle(0x56f09f, 1);
          this.winterScarf.fillRect(hx - 12, hy + 4, 24, 2.5);
        } else if (outfit === 'detective') {
          const hx = this.player.x + f * 18;
          const hy = this.player.y - 15;
          this.winterScarf.fillStyle(0x8c5c2e, 1);
          this.winterScarf.fillRoundedRect(hx - 13, hy - 8, 26, 11, 4);
          this.winterScarf.fillStyle(0x5c3a18, 1);
          this.winterScarf.fillRect(hx - 15, hy + 1, 30, 3);
          this.winterScarf.fillStyle(0xd4a359, 1);
          this.winterScarf.fillRect(hx - 10, hy - 3, 20, 2);
        } else if (outfit === 'star-halo') {
          const hx = this.player.x + f * 16;
          const hy = this.player.y - 26 + Math.sin(this.time.now * 0.008) * 3;
          this.winterScarf.lineStyle(3, 0xffe869, 0.95);
          this.winterScarf.strokeEllipse(hx, hy, 26, 8);
        }
      }
    }

    // Invulnerability blink
    if (this.invulnMs > 0) {
      this.player.setAlpha(Math.floor(this.time.now / 70) % 2 === 0 ? 0.35 : 1);
    } else {
      this.player.setAlpha(1);
    }

    // 360° Sheltie spin or calm "?" curiosity bubble (NEVER tilt Sõssu's body while standing/sitting/sleeping!)
    if (stepRes.isSpinning) {
      this.player.setAngle((this.time.now * 1.1) % 360);
    } else {
      this.player.setAngle(0);
      if (stepRes.isCurious && stepRes.idleStage === 'stand') {
        if (!this.bubbleText.getData('locked')) {
          this.showBubble('?', this.player.x, this.player.y - 54);
        }
      } else if (!this.bubbleText.getData('locked')) {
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
          const baseStun = enemy.def.type === 'mega-robovac' ? 2400 : 2100;
          enemy.stunMs =
            enemy.def.type === 'mega-robovac'
              ? Math.round(baseStun * this.difficulty.bossStunMult)
              : baseStun;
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

    // Sheltie Herding Bark: gently draws nearby Golden Bones toward Sõssu!
    for (const child of this.collectibles.getChildren()) {
      const col = child as Phaser.Physics.Arcade.Sprite;
      if (!col.active || col.getData('kind') !== 'bone') continue;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, col.x, col.y);
      if (dist < 220 && dist > 20) {
        this.tweens.killTweensOf(col);
        this.tweens.add({
          targets: col,
          x: this.player.x + facing * 12,
          y: this.player.y,
          duration: 210,
          ease: 'Quad.easeOut',
          onUpdate: () => {
            const b = col.body as Phaser.Physics.Arcade.StaticBody | null;
            b?.updateFromGameObject();
          },
        });
      }
    }

    // Barking BOOF! shatters incoming King Frosty-Bump snowballs into Zoomies-refilling Candy Canes!
    for (const child of [...this.projectiles.getChildren()]) {
      const proj = child as Phaser.Physics.Arcade.Sprite;
      if (!proj.active) continue;
      const dx = proj.x - this.player.x;
      const dy = Math.abs(proj.y - this.player.y);
      if ((Math.sign(dx) === facing || Math.abs(dx) < 60) && Math.abs(dx) <= 230 && dy <= 110) {
        const isSnowball = proj.getData('kind') === 'snowball';
        const px = proj.x;
        const py = proj.y;
        proj.destroy();
        soundEngine.playSnowPoof();
        this.spawnSparkles(px, py, 6);
        if (isSnowball) {
          this.spawnDroppedCollectible(px, py - 60, 'candy-cane');
          this.showTimedBubble('CANDY CANE!', px, py - 44, 650);
        }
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
    kind: 'bone' | 'diamond' | 'heart' | 'candy-cane' | 'heart-cushion',
    diamondId?: string,
  ): void {
    const spec =
      kind === 'diamond'
        ? { key: 'item-diamond-sheet', anim: 'item-diamond-shine', scale: 0.82 }
        : kind === 'heart'
          ? { key: 'item-heart-treat-sheet', anim: 'item-heart-pulse', scale: 0.85 }
          : kind === 'candy-cane'
            ? { key: 'item-candy-cane-sheet', anim: 'item-candy-cane-shine', scale: 0.84 }
            : kind === 'heart-cushion'
              ? { key: 'item-pink-heart-cushion-sheet', anim: 'item-pink-heart-pulse', scale: 0.95 }
              : { key: 'item-bone-sheet', anim: 'item-bone-shine', scale: 0.8 };
    const targetY = Math.min(508, y + 76);
    const item = this.collectibles.create(
      x,
      targetY,
      spec.key,
      0,
    ) as Phaser.Physics.Arcade.Sprite;
    item.setScale(spec.scale).setData('kind', kind).setDepth(9);
    item.anims.play(spec.anim);
    if (diamondId) item.setData('diamondId', diamondId);
    this.spawnSparkles(x, targetY, 6);
  }

  private greetFriendlyDog(cp: ActiveCheckpoint): void {
    cp.greetedMs = 1500;
    const firstGreet = !cp.activated;
    this.activateCheckpoint(cp);
    if (firstGreet) {
      this.buddyCheerMs = 8000;
      const healed = this.state.heal(1);
      if (cp.dogType === 'husky') {
        soundEngine.playJingleBell();
        this.movement.refundZoomiesCooldown(1);
        this.showTimedBubble(
          healed ? '♥ +1 HP & CHEER!' : '♥ ZOOMIES FULL!',
          cp.dogNpc!.x,
          cp.dogNpc!.y - 56,
          1050,
        );
      } else {
        this.showTimedBubble(
          healed ? '♥ +1 HP & CHEER!' : '♥ BUDDY CHEER!',
          cp.dogNpc!.x,
          cp.dogNpc!.y - 56,
          1000,
        );
      }
    } else if (cp.dogType === 'husky') {
      soundEngine.playJingleBell();
      this.movement.refundZoomiesCooldown(1);
      this.showTimedBubble('♥ ZOOMIES FULL!', cp.dogNpc!.x, cp.dogNpc!.y - 56, 950);
    } else {
      this.showTimedBubble('♥ friend!', cp.dogNpc!.x, cp.dogNpc!.y - 56, 850);
    }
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
    const isZoomiesAttack = this.movement.isZoomiesAttacking();

    // 1. ZOOMIES DASH SMASH — Invulnerable charge that defeats smashable & Frost-Spiky enemies AND hurts vulnerable bosses!
    if (isZoomiesAttack) {
      const isBoss = enemy.def.type === 'mega-robovac' || enemy.def.type === 'boss-snowman';
      if (isBoss) {
        if (this.invulnMs > 0) return;
        this.invulnMs = 480;
        const bounceDir = this.player.x < enemy.sprite.x ? -1 : 1;
        pBody.setVelocity(bounceDir * 320, -340);
        this.movement.syncVelocity(bounceDir * 320, -340);

        // Mega Robo-Vac's metal bumper MUST be scolded with BOOF! first before either Stomp or Zoomies hurts it!
        if (enemy.def.type === 'mega-robovac' && enemy.stunMs <= 0) {
          soundEngine.playStomp();
          this.showTimedBubble('BOOF FIRST!', enemy.sprite.x, enemy.sprite.y - 64, 750);
          return;
        }

        soundEngine.playZoomiesSmash(2);
        this.shakeCamera(110, 0.005);
        this.applyEnemyDamage(enemy, true);
        return;
      }

      this.zoomiesCombo += 1;
      soundEngine.playZoomiesSmash(this.zoomiesCombo);
      this.movement.refundZoomiesOnSmash();
      this.shakeCamera(70, 0.0035);
      enemy.dead = true;
      enemy.lootIcon?.destroy();
      const pts = 200 * this.zoomiesCombo;
      this.state.addBonusScore(pts);
      const label =
        this.zoomiesCombo >= 2 ? `ZOOMIES ×${this.zoomiesCombo}! +${pts}` : `SMASH! +${pts}`;
      this.showTimedBubble(label, enemy.sprite.x, enemy.sprite.y - 48, 650);
      this.spawnSparkles(enemy.sprite.x, enemy.sprite.y, 9);
      this.tweens.add({
        targets: enemy.sprite,
        x: enemy.sprite.x + this.movement.facing * 180,
        y: enemy.sprite.y - 110,
        angle: this.movement.facing * 540,
        alpha: 0,
        duration: 360,
        onComplete: () => enemy.sprite.destroy(),
      });
      return;
    }

    // 2. Spiky enemies punish jumping on them without Zoomies!
    if (enemy.def.type === 'frost-shroom') {
      if (isStomping) {
        this.showTimedBubble('ICY SPIKES! USE ZOOMIES!', enemy.sprite.x, enemy.sprite.y - 54, 900);
      }
      this.damagePlayer();
      return;
    }

    if (enemy.def.type === 'chestnut' && enemy.stunMs <= 0) {
      this.damagePlayer();
      return;
    }

    // 3. Classic Mario Stomp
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

      // Skilled stomp shaves 1.0s off Zoomies cooldown!
      this.movement.refundZoomiesMs(PHYSICS_CONFIG.zoomiesStompRefundMs);
      this.applyEnemyDamage(enemy, false);
      return;
    }

    if (enemy.stunMs > 0 || enemy.scaredMs > 0) {
      return;
    }

    this.damagePlayer();
  }

  private applyEnemyDamage(enemy: ActiveEnemy, viaZoomies: boolean): void {
    enemy.hp -= 1;
    enemy.stunMs = 0;

    if (enemy.hp <= 0) {
      enemy.dead = true;
      enemy.lootIcon?.destroy();
      const pts = viaZoomies ? 400 : this.state.addStompKill();
      if (viaZoomies) this.state.addBonusScore(pts);
      this.showTimedBubble(`+${pts}`, enemy.sprite.x, enemy.sprite.y - 48, 600);
      this.spawnSparkles(enemy.sprite.x, enemy.sprite.y, 12);

      if (enemy.def.type === 'mega-robovac' || enemy.def.type === 'boss-snowman') {
        this.movement.triggerSheltieSpin(850);
        this.state.addBonusScore(enemy.def.type === 'boss-snowman' ? 1500 : 1000);
        if (enemy.def.type === 'boss-snowman') {
          soundEngine.playJingleBell();
          this.showTimedBubble('FROSTY TOPPLED! ★', enemy.sprite.x, enemy.sprite.y - 84, 1100);
        }
      }

      this.tweens.add({
        targets: enemy.sprite,
        scaleY: 0.15,
        alpha: 0,
        duration: 280,
        onComplete: () => enemy.sprite.destroy(),
      });
    } else {
      enemy.sprite.setTint(0xff9ea8);
      this.time.delayedCall(260, () => enemy.sprite.clearTint());
      this.showTimedBubble(
        `HIT! (${enemy.hp} LEFT)`,
        enemy.sprite.x,
        enemy.sprite.y - 72,
        750,
      );
    }
  }

  private damagePlayer(): void {
    if (this.invulnMs > 0 || this.levelFinished || this.gameOver) return;
    this.invulnMs = PHYSICS_CONFIG.invulnerableMs * (this.assistMode ? 2 : 1);
    const { isDead, shieldBroken } = this.state.takeDamage(1);

    if (shieldBroken) {
      soundEngine.playSnowPoof();
      this.spawnSparkles(this.player.x, this.player.y, 10);
      this.showTimedBubble('HEART SHIELD SAVED!', this.player.x, this.player.y - 54, 850);
    } else {
      soundEngine.playHurt();
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(-this.movement.facing * 260, -390);
    this.movement.syncVelocity(-this.movement.facing * 260, -390);
    this.shakeCamera(130, 0.005);

    if (isDead) {
      this.showGameOverOverlay();
    }
  }

  private collectItem(item: Phaser.Physics.Arcade.Image): void {
    const kind = item.getData('kind') as
      | 'bone'
      | 'diamond'
      | 'heart'
      | 'candy-cane'
      | 'heart-cushion';
    const x = item.x;
    const y = item.y;
    item.destroy();

    if (kind === 'bone') {
      soundEngine.playBone();
      const { healed } = this.state.addBone(this.difficulty.bonesPerHeal);
      this.movement.refundZoomiesMs(PHYSICS_CONFIG.zoomiesBoneRefundMs);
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
    } else if (kind === 'candy-cane') {
      soundEngine.playJingleBell();
      this.movement.refundZoomiesCooldown(1);
      this.state.addBonusScore(150);
      this.spawnSparkles(x, y, 8);
      this.showTimedBubble('ZOOMIES FULL!', x, y - 42, 750);
    } else if (kind === 'heart-cushion') {
      soundEngine.playShieldGain();
      this.state.grantHeartShield();
      this.movement.triggerSheltieSpin(360);
      this.spawnSparkles(x, y, 12);
      this.showTimedBubble('♥ COZY SHIELD +2 HP!', x, y - 48, 950);
    }
  }

  private updateEnemies(dtMs: number): void {
    const nowSec = this.time.now / 1000;

    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const s = enemy.sprite;
      // Void safety net so no enemy/boss can ever softlock a level by falling out of bounds
      if (s.y > GAME_HEIGHT + 180) {
        enemy.dead = true;
        enemy.lootIcon?.destroy();
        s.destroy();
        continue;
      }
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

      // Smooth patrol driven by genuine multi-frame character animations
      const speedMap: Record<EnemyDef['type'], number> = {
        mushroom: 96,
        squirrel: 144,
        crow: 132,
        cat: 116,
        chestnut: 224,
        robovac: 208,
        'mega-robovac': 250,
        'frost-shroom': 102,
        snowball: 186,
        'boss-snowman': enemy.hp <= 2 ? 190 : 124,
      };
      const isBossEnemy = enemy.def.type === 'mega-robovac' || enemy.def.type === 'boss-snowman';
      const speedMult = isBossEnemy ? this.difficulty.bossSpeedMult : this.difficulty.enemySpeedMult;
      const speed = Math.round(speedMap[enemy.def.type] * speedMult);
      if (s.x <= minX) enemy.dir = 1;
      if (s.x >= maxX) enemy.dir = -1;

      s.setVelocityX(enemy.dir * speed);
      s.setFlipX(enemy.dir > 0);

      if (enemy.def.type === 'crow') {
        s.y = enemy.def.y * S + Math.sin(nowSec * 3.1 + enemy.animPhase) * 16;
        if (enemy.lootIcon) {
          enemy.lootIcon.setPosition(s.x, s.y + 32);
        }
      } else if (enemy.def.type === 'chestnut') {
        s.setAngle(s.angle + enemy.dir * dtMs * 0.42);
      } else if (enemy.def.type === 'boss-snowman') {
        // King Frosty-Bump hops rhythmically & throws rolling mini snowballs!
        const bBody = s.body as Phaser.Physics.Arcade.Body;
        enemy.attackCooldownMs -= dtMs;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y);
        if (enemy.attackCooldownMs <= 0 && dist < 760) {
          const baseBossCd = enemy.hp <= 2 ? 1550 : 2200;
          enemy.attackCooldownMs = Math.round(baseBossCd * this.difficulty.projectileIntervalMult);
          if (bBody.blocked.down || bBody.touching.down) {
            bBody.setVelocityY(enemy.hp <= 2 ? -540 : -390);
          }
          const dirToPlayer = Math.sign(this.player.x - s.x) || -1;
          const snowball = this.projectiles.create(
            s.x + dirToPlayer * 36,
            s.y - 16,
            'enemy-snowball-sheet',
            0,
          ) as Phaser.Physics.Arcade.Sprite;
          snowball.setScale(0.62).setData('kind', 'snowball').setDepth(11);
          snowball.setVelocity(Math.round(dirToPlayer * 300 * this.difficulty.projectileSpeedMult), -340);
          (snowball.body as Phaser.Physics.Arcade.Body).setGravityY(980);
          this.tweens.add({
            targets: snowball,
            angle: dirToPlayer * 360,
            duration: 580,
            repeat: -1,
          });
          this.time.delayedCall(2600, () => {
            if (snowball.active) snowball.destroy();
          });
        }
      }

      if (enemy.def.type === 'squirrel' || enemy.def.type === 'cat') {
        enemy.attackCooldownMs -= dtMs;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, s.x, s.y);
        if (enemy.attackCooldownMs <= 0 && dist < 480) {
          const baseProjCd = enemy.def.type === 'squirrel' ? 2300 : 2600;
          enemy.attackCooldownMs = Math.round(baseProjCd * this.difficulty.projectileIntervalMult);
          const dirToPlayer = Math.sign(this.player.x - s.x) || -1;
          const projKey = enemy.def.type === 'cat' ? 'proj-yarn' : 'proj-acorn';
          const proj = this.projectiles.create(
            s.x,
            s.y - 12,
            projKey,
          ) as Phaser.Physics.Arcade.Sprite;
          proj.setDepth(11);
          proj.setVelocity(Math.round(dirToPlayer * 270 * this.difficulty.projectileSpeedMult), -360);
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
        const sinkThresholdMs = Math.max(360, 650 / this.difficulty.carpetSinkMult);
        const sag = Math.min(52, (sc.standingMs / sinkThresholdMs) * 52);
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
    if (this.respawning || this.levelFinished || this.gameOver) return;
    const fellOffBottom = this.player.y > GAME_HEIGHT + 56;
    const hitWater = this.waterZones.some((z) =>
      Phaser.Geom.Rectangle.Contains(z, this.player.x, this.player.y + 20),
    );
    if (!hitWater && !fellOffBottom) return;
    const splashX = this.player.x;
    const splashY = Math.min(GAME_HEIGHT - 36, this.player.y);
    if (hitWater) {
      soundEngine.playSplash();
      for (let i = 0; i < 8; i++) {
        const sp = this.add
          .image(splashX, GAME_HEIGHT - 44, 'particle-splash')
          .setDepth(18);
        this.tweens.add({
          targets: sp,
          x: sp.x + Phaser.Math.Between(-56, 56),
          y: sp.y - Phaser.Math.Between(42, 92),
          alpha: 0,
          duration: 460,
          onComplete: () => sp.destroy(),
        });
      }
    } else {
      soundEngine.playSnowPoof();
      this.spawnDust(splashX, splashY);
    }
    this.shakeCamera(95, 0.004);

    if (this.assistMode) {
      this.showTimedBubble('ASSIST RESCUE!', splashX, splashY - 48, 720);
    } else {
      const { isDead, shieldBroken } = this.state.takeDamage(1);
      if (shieldBroken) {
        soundEngine.playSnowPoof();
        this.spawnSparkles(splashX, splashY, 10);
        this.showTimedBubble('HEART SHIELD SAVED!', splashX, splashY - 48, 750);
      } else {
        this.showTimedBubble(hitWater ? 'SPLASH!' : 'WHOA!', splashX, splashY - 46, 480);
      }
      if (isDead) {
        this.showGameOverOverlay();
        return;
      }
    }

    // Smooth 2-stage respawn: Splash Beat (320ms) -> Sparkle Drop-In at Checkpoint (380ms) -> Release-Safe Lockout!
    this.respawning = true;
    this.movement.reset();
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setVelocity(0, 0);
    pBody.enable = false;
    this.player.setVisible(false);
    this.shieldAura.setVisible(false);
    this.winterScarf?.clear();

    this.time.delayedCall(320, () => {
      if (!this.scene.isActive() || this.gameOver || this.levelFinished) return;
      const rx = this.respawnPoint.x;
      const ry = this.respawnPoint.y;

      this.player
        .setPosition(rx, ry - 48)
        .setVisible(true)
        .setAlpha(0)
        .setScale(0.75)
        .setAngle(0);
      this.player.anims.play('sossu-idle', true);
      this.spawnSparkles(rx, ry - 12, 12);

      this.tweens.add({
        targets: this.player,
        y: ry,
        alpha: 1,
        scale: 1,
        duration: 380,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!this.scene.isActive() || this.gameOver || this.levelFinished) return;
          pBody.enable = true;
          pBody.setVelocity(0, 0);
          this.movement.reset();
          this.respawning = false;
          this.respawnLockMs = 240;
          this.requireHorizontalRelease = true;
          this.horizontalReleaseCapMs = 1200;
          this.invulnMs = PHYSICS_CONFIG.respawnInvulnerableMs;
          this.spawnDust(rx, ry + 42);
        },
      });
    });
  }

  private checkGoalReached(): void {
    const bossAlive = this.enemies.some(
      (e) => (e.def.type === 'mega-robovac' || e.def.type === 'boss-snowman') && !e.dead,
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
      const bonus = this.state.computeClearBonus(this.levelElapsedMs, this.difficulty.parSeconds);
      this.state.addBonusScore(bonus);
      const clearSeconds = Math.max(1, Math.round(this.levelElapsedMs / 1000));
      const noDamage = !this.state.tookDamageThisLevel;
      const speedClear = clearSeconds <= this.difficulty.parSeconds;
      saveStore.recordLevelClear(
        this.levelData.index,
        this.state.score,
        this.state.diamondsCollected,
        { noDamage, speedClear },
      );
      const isNewGhostPb = saveBestGhostIfFaster(
        this.levelData.index,
        this.ghostRecorder.buildRecording(this.levelElapsedMs),
      );
      if (isNewGhostPb) {
        this.showTimedBubble('NEW GHOST PB!', this.player.x, this.player.y - 54, 900);
      }
      this.spawnSparkles(this.goalSprite.x, this.goalSprite.y - 32, 16);
      this.emitHud(1);
      this.time.delayedCall(650, () =>
        this.showLevelClearOverlay(bonus, { noDamage, speedClear, clearSeconds }),
      );
    }
  }

  private isNearSecret(): boolean {
    for (const child of this.collectibles.getChildren()) {
      const img = child as Phaser.Physics.Arcade.Image;
      if (img.getData('kind') === 'diamond') {
        const baseY = (img.getData('originY') as number | undefined) ?? img.y;
        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, img.x, baseY) < 230) {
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

  private emitHud(zoomiesReadyRatio: number, zoomiesJustReady = false): void {
    touchControls.setZoomiesState(zoomiesReadyRatio, zoomiesJustReady);
    const boss = this.enemies.find(
      (e) => e.def.type === 'mega-robovac' || e.def.type === 'boss-snowman',
    );
    const inBossArena = Boolean(
      boss &&
        !boss.dead &&
        (this.player.x >= (boss.def.patrolMinX - 240) * S ||
          Math.abs(this.player.x - boss.sprite.x) <= 720),
    );
    const bossName =
      boss?.def.type === 'boss-snowman'
        ? this.difficulty.bossHpBonus > 0
          ? 'GRAND KING FROSTY-BUMP'
          : 'KING FROSTY-BUMP'
        : this.difficulty.bossHpBonus > 0
          ? 'MEGA ROBO-VAC OVERDRIVE'
          : 'MEGA ROBO-VAC';
    const stagePrefix =
      this.levelData.chapter && this.levelData.stage
        ? `${this.levelData.chapter}-${this.levelData.stage}: ${this.levelData.title}`
        : this.levelData.title;
    this.game.events.emit(HUD_EVENTS.UPDATE, {
      hp: this.state.hp,
      maxHp: this.state.maxHp,
      bones: this.state.bones,
      score: this.state.score,
      diamondsFound: this.state.diamondsCollected.size,
      diamondsTotal: this.state.diamondsTotal,
      levelIndex: this.levelData.index,
      levelTitle: stagePrefix,
      zoomiesReadyRatio,
      zoomiesJustReady,
      hasHeartShield: this.state.hasHeartShield,
      muted: this.musicMuted && this.sfxMuted,
      musicMuted: this.musicMuted,
      sfxMuted: this.sfxMuted,
      bossHp: inBossArena ? boss?.hp : 0,
      bossMaxHp: inBossArena ? boss?.maxHp : 0,
      bossName,
      levelProgress: Phaser.Math.Clamp(
        (this.player.x - this.levelData.spawn.x * S) /
          Math.max(1, this.levelData.goal.x * S - this.levelData.spawn.x * S),
        0,
        1,
      ),
      checkpointProgress: this.checkpoints[0]
        ? Phaser.Math.Clamp(
            (this.checkpoints[0].x - this.levelData.spawn.x * S) /
              Math.max(1, this.levelData.goal.x * S - this.levelData.spawn.x * S),
            0,
            1,
          )
        : 0.5,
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
    this.scene.restart({ levelIndex: this.levelData.index, bossRush: this.bossRush });
  }

  private handleOverlayTitle(): void {
    this.paused = false;
    this.gameOver = false;
    this.levelFinished = false;
    this.physics.world.resume();
    this.scene.start('TitleScene');
  }

  private handleOverlayNextWorld(): void {
    if (this.bossRush) {
      const idx = BOSS_RUSH_ORDER.indexOf(this.levelData.index as (typeof BOSS_RUSH_ORDER)[number]);
      const nextBoss = idx >= 0 && idx < BOSS_RUSH_ORDER.length - 1 ? BOSS_RUSH_ORDER[idx + 1] : null;
      if (nextBoss !== null) {
        this.scene.start('StoryCardScene', {
          levelIndex: nextBoss,
          carryScore: this.state.score,
          carryBones: this.state.bones,
          bossRush: true,
        });
      } else {
        this.scene.start('VictoryScene', {
          totalScore: this.state.score,
          totalBones: this.state.bones,
        });
      }
      return;
    }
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

  private toggleMusicMute(): void {
    soundEngine.unlock();
    this.musicMuted = soundEngine.toggleMusicMute();
    this.emitHud(this.movement.getZoomiesReadyRatio());
  }

  private toggleSfxMute(): void {
    soundEngine.unlock();
    this.sfxMuted = soundEngine.toggleSfxMute();
    if (!this.sfxMuted) {
      soundEngine.playMenuSelect();
    }
    this.emitHud(this.movement.getZoomiesReadyRatio());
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

  private showLevelClearOverlay(
    bonus: number,
    mastery: { noDamage: boolean; speedClear: boolean; clearSeconds: number },
  ): void {
    this.game.events.emit(HUD_EVENTS.SHOW_WORLD_CLEAR, {
      bones: this.state.bones,
      diamondsFound: this.state.diamondsCollected.size,
      bonus,
      score: this.state.score,
      hasNext: this.levelData.index < LEVELS.length,
      noDamage: mastery.noDamage,
      speedClear: mastery.speedClear,
      clearSeconds: mastery.clearSeconds,
      difficultyStars: this.difficulty.starsText,
      difficultyLabel: this.difficulty.label,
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

  private spawnAmbientSnowflake(): void {
    const cam = this.cameras.main;
    const flake = this.add
      .image(
        cam.worldView.x + Phaser.Math.Between(-40, Math.ceil(cam.worldView.width) + 80),
        cam.worldView.y - 16,
        'particle-snowflake',
      )
      .setScale(Phaser.Math.FloatBetween(0.55, 1.05))
      .setAlpha(Phaser.Math.FloatBetween(0.6, 0.95))
      .setDepth(16);
    this.tweens.add({
      targets: flake,
      x: flake.x + Phaser.Math.Between(-65, 35),
      y: cam.worldView.bottom + 36,
      angle: Phaser.Math.Between(-140, 140),
      duration: Phaser.Math.Between(3200, 4800),
      onComplete: () => flake.destroy(),
    });
  }

  private spawnAmbientFirefly(): void {
    const cam = this.cameras.main;
    const fx = cam.worldView.x + Phaser.Math.Between(20, Math.max(120, Math.ceil(cam.worldView.width) - 20));
    const fy = cam.worldView.y + Phaser.Math.Between(120, 480);
    const fly = this.add
      .image(fx, fy, 'particle-firefly')
      .setScale(Phaser.Math.FloatBetween(0.55, 1.0))
      .setAlpha(0)
      .setDepth(15);
    this.tweens.add({
      targets: fly,
      x: fx + Phaser.Math.Between(-50, 50),
      y: fy - Phaser.Math.Between(28, 76),
      alpha: { from: 0, to: 0.9 },
      duration: Phaser.Math.Between(1400, 2100),
      yoyo: true,
      ease: 'Sine.easeInOut',
      onComplete: () => fly.destroy(),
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
      .setScale(this.player.scaleX, this.player.scaleY)
      .setFlipX(this.player.flipX)
      .setTint(0x68f4ff)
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

  private findNearestSecret(): { x: number; y: number } | null {
    let best: { x: number; y: number; dist: number } | null = null;
    for (const child of this.collectibles.getChildren()) {
      const img = child as Phaser.Physics.Arcade.Image;
      if (img.getData('kind') === 'diamond') {
        const baseY = (img.getData('originY') as number | undefined) ?? img.y;
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, img.x, baseY);
        if (dist < 260 && (!best || dist < best.dist)) {
          best = { x: img.x, y: baseY, dist };
        }
      }
    }
    for (const lp of this.leafPiles) {
      if (!lp.rustled && lp.def.kind === 'loot') {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, lp.sprite.x, lp.sprite.y);
        if (dist < 210 && (!best || dist < best.dist)) {
          best = { x: lp.sprite.x, y: lp.sprite.y, dist };
        }
      }
    }
    return best ? { x: best.x, y: best.y } : null;
  }

  private spawnSniffSparkle(): void {
    const secret = this.findNearestSecret();
    if (!secret) return;
    const dx = secret.x - this.player.x;
    const dy = secret.y - this.player.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = this.player.x + this.movement.facing * 26;
    const ny = this.player.y - 10;
    const sp = this.add.image(nx, ny, 'particle-sparkle').setScale(0.65).setTint(0xffe869).setDepth(21);
    this.tweens.add({
      targets: sp,
      x: nx + (dx / len) * 68,
      y: ny + (dy / len) * 68 - 10,
      alpha: 0,
      scale: 0.25,
      duration: 620,
      onComplete: () => sp.destroy(),
    });
  }

  private shakeCamera(durationMs: number, intensity: number): void {
    if (this.reduceShake) return;
    this.cameras.main?.shake(durationMs, intensity);
  }

  private showBubble(text: string, x: number, y: number): void {
    this.bubbleText.setText(text);
    const cam = this.cameras.main;
    const halfW = this.bubbleText.width / 2 + 12;
    const minX = cam.worldView.left + halfW;
    const maxX = cam.worldView.right - halfW;
    const clampedX = maxX > minX ? Phaser.Math.Clamp(x, minX, maxX) : x;
    const minY = cam.worldView.top + 36;
    this.bubbleText.setPosition(clampedX, Math.max(minY, y)).setVisible(true);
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
