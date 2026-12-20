import { PHYSICS_CONFIG } from '../config';

export type Facing = -1 | 1;

export type BoofAction = 'none' | 'boof' | 'play-bow';

export type IdleStage = 'stand' | 'sit' | 'lounge' | 'sleep';

export interface MovementInput {
  moveX: number; // -1, 0, or 1
  jumpPressed: boolean; // edge trigger
  jumpHeld: boolean;
  boofPressed: boolean; // edge trigger
  zoomiesPressed: boolean; // edge trigger
}

export interface MovementContext {
  grounded: boolean;
  nearFriendlyDog?: boolean;
  nearSecret?: boolean;
  chasingCat?: boolean;
  onIce?: boolean;
  iceControlScale?: number;
  assistMode?: boolean;
}

export interface MovementStepResult {
  vx: number;
  vy: number;
  facing: Facing;
  jumped: boolean;
  doubleJumped: boolean;
  jumpCut: boolean;
  boofAction: BoofAction;
  zoomiesStarted: boolean;
  isZoomiesActive: boolean;
  isZoomiesAttacking: boolean;
  zoomiesBecameReady: boolean;
  isCurious: boolean;
  isSpinning: boolean;
  idleStage: IdleStage;
  zoomiesCooldownRatio: number; // 0 = ready, 1 = just used
}

/**
 * Pure, deterministic movement state machine for Sõssu.
 * Handles Mario-style jumping (coyote time, jump buffer, variable height),
 * playful mid-air Double Jump, agile Sheltie turnaround, high-pitched Boof!
 * (auto-suppressed to play-bow around friendly dogs), Zoomies dash,
 * curiosity head-tilt, and 360° Sheltie spin.
 */
export class MovementController {
  public vx = 0;
  public vy = 0;
  public facing: Facing = 1;

  private coyoteTimerMs = 0;
  private jumpBufferTimerMs = 0;
  private airJumpsRemaining = 1;
  private boofCooldownMs = 0;
  private boofActiveMs = 0;
  private zoomiesActiveMs = 0;
  private zoomiesGraceMs = 0;
  private zoomiesCooldownMs = 0;
  private zoomiesSmashRefundedThisDash = false;
  private idleNearSecretMs = 0;
  private idleStillMs = 0;
  private jumpLockMs = 0;
  private spinTimerMs = 0;
  private canCutJump = false;

  public reset(): void {
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.coyoteTimerMs = 0;
    this.jumpBufferTimerMs = 0;
    this.airJumpsRemaining = 1;
    this.boofCooldownMs = 0;
    this.boofActiveMs = 0;
    this.zoomiesActiveMs = 0;
    this.zoomiesGraceMs = 0;
    this.zoomiesCooldownMs = 0;
    this.zoomiesSmashRefundedThisDash = false;
    this.idleNearSecretMs = 0;
    this.idleStillMs = 0;
    this.jumpLockMs = 0;
    this.spinTimerMs = 0;
    this.canCutJump = false;
  }

  public syncVelocity(vx: number, vy: number): void {
    this.vx = vx;
    this.vy = vy;
  }

  public triggerSheltieSpin(durationMs: number = PHYSICS_CONFIG.spinDurationMs): void {
    this.spinTimerMs = Math.max(this.spinTimerMs, durationMs);
  }

  public applyStompBounce(jumpHeld: boolean): number {
    this.vy = jumpHeld
      ? PHYSICS_CONFIG.stompHighBounceVelocity
      : PHYSICS_CONFIG.stompBounceVelocity;
    this.coyoteTimerMs = 0;
    this.jumpBufferTimerMs = 0;
    this.airJumpsRemaining = 1; // Refreshes double jump on stomp / bounce!
    this.canCutJump = jumpHeld;
    return this.vy;
  }

  public applySpringBounce(): number {
    this.vy = PHYSICS_CONFIG.springBounceVelocity;
    this.coyoteTimerMs = 0;
    this.jumpBufferTimerMs = 0;
    this.airJumpsRemaining = 1; // Refreshes double jump on trampoline/cushion launch!
    this.canCutJump = false;
    return this.vy;
  }

  public isBoofActive(): boolean {
    return this.boofActiveMs > 0;
  }

  public isZoomiesReady(): boolean {
    return this.zoomiesCooldownMs <= 0 && this.zoomiesActiveMs <= 0;
  }

  public getZoomiesReadyRatio(): number {
    const ratio = 1 - this.zoomiesCooldownMs / PHYSICS_CONFIG.zoomiesCooldownMs;
    return Math.max(0, Math.min(1, ratio));
  }

  public isZoomiesAttacking(): boolean {
    return this.zoomiesActiveMs > 0 || this.zoomiesGraceMs > 0;
  }

  /**
   * Refunds a fraction (0..1) of Zoomies cooldown (e.g., 1.0 on Candy Cane / Husky).
   */
  public refundZoomiesCooldown(fraction: number): void {
    const amount = Math.max(0, Math.min(1, fraction)) * PHYSICS_CONFIG.zoomiesCooldownMs;
    this.zoomiesCooldownMs = Math.max(0, this.zoomiesCooldownMs - amount);
  }

  /**
   * Refunds an exact number of milliseconds off Zoomies cooldown (e.g., Golden Bone or Stomp).
   */
  public refundZoomiesMs(ms: number): void {
    this.zoomiesCooldownMs = Math.max(0, this.zoomiesCooldownMs - Math.max(0, ms));
  }

  /**
   * Refunds the smash bonus once per Zoomies dash so enemy clusters cannot be chained endlessly.
   */
  public refundZoomiesOnSmash(): boolean {
    if (this.zoomiesSmashRefundedThisDash) return false;
    this.zoomiesSmashRefundedThisDash = true;
    this.refundZoomiesCooldown(PHYSICS_CONFIG.zoomiesSmashRefundFraction);
    return true;
  }

  public step(
    dtMs: number,
    input: MovementInput,
    context: MovementContext,
  ): MovementStepResult {
    const dtSec = Math.max(0, dtMs) / 1000;

    // 1. Update timers & refresh air jumps when grounded
    if (context.grounded) {
      this.coyoteTimerMs = PHYSICS_CONFIG.coyoteTimeMs + (context.assistMode ? 80 : 0);
      this.airJumpsRemaining = 1;
      if (this.vy >= 0) {
        this.canCutJump = false;
      }
    } else {
      this.coyoteTimerMs = Math.max(0, this.coyoteTimerMs - dtMs);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimerMs = PHYSICS_CONFIG.jumpBufferMs;
    } else {
      this.jumpBufferTimerMs = Math.max(0, this.jumpBufferTimerMs - dtMs);
    }

    const cooldownScale =
      (context.chasingCat ? 1 / PHYSICS_CONFIG.catChaseCooldownFactor : 1) *
      (context.assistMode ? 1.5 : 1);

    const wasRecharging = this.zoomiesCooldownMs > 0;
    this.boofCooldownMs = Math.max(0, this.boofCooldownMs - dtMs);
    this.boofActiveMs = Math.max(0, this.boofActiveMs - dtMs);
    this.zoomiesCooldownMs = Math.max(0, this.zoomiesCooldownMs - dtMs * cooldownScale);
    const zoomiesBecameReady = wasRecharging && this.zoomiesCooldownMs <= 0;
    this.zoomiesGraceMs = Math.max(0, this.zoomiesGraceMs - dtMs);
    this.spinTimerMs = Math.max(0, this.spinTimerMs - dtMs);
    this.jumpLockMs = Math.max(0, this.jumpLockMs - dtMs);

    // 2. Facing direction
    if (input.moveX < -0.1) {
      this.facing = -1;
    } else if (input.moveX > 0.1) {
      this.facing = 1;
    }

    // 3. Boof! (or happy play-bow around friendly dogs — Sõssu never barks at dogs!)
    let boofAction: BoofAction = 'none';
    if (input.boofPressed && this.boofCooldownMs <= 0) {
      this.boofCooldownMs = PHYSICS_CONFIG.boofCooldownMs;
      this.boofActiveMs = PHYSICS_CONFIG.boofDurationMs;
      boofAction = context.nearFriendlyDog ? 'play-bow' : 'boof';
    }

    // 4. Zoomies dash (grants invulnerable attack charge + 95ms post-dash grace buffer!)
    let zoomiesStarted = false;
    if (input.zoomiesPressed && this.isZoomiesReady()) {
      this.zoomiesActiveMs = PHYSICS_CONFIG.zoomiesDurationMs;
      this.zoomiesGraceMs = 95;
      this.zoomiesCooldownMs = PHYSICS_CONFIG.zoomiesCooldownMs;
      this.zoomiesSmashRefundedThisDash = false;
      this.vx = this.facing * PHYSICS_CONFIG.zoomiesSpeed;
      if (!context.grounded && this.vy > 0) {
        this.vy = Math.min(this.vy, 60);
      }
      zoomiesStarted = true;
    }

    // 5. Horizontal velocity
    if (this.zoomiesActiveMs > 0) {
      this.zoomiesActiveMs = Math.max(0, this.zoomiesActiveMs - dtMs);
      this.zoomiesGraceMs = 95; // Keep post-dash grace refreshed until dash finishes
      this.vx = this.facing * PHYSICS_CONFIG.zoomiesSpeed;
    } else {
      const targetMaxSpeed = context.chasingCat
        ? PHYSICS_CONFIG.catChaseBonusSpeed
        : PHYSICS_CONFIG.runSpeed;
      const targetVx = input.moveX * targetMaxSpeed;
      const iceScale = context.grounded && context.onIce ? (context.iceControlScale ?? 0.36) : 1;

      if (Math.abs(input.moveX) > 0.05) {
        const reversing =
          this.vx !== 0 && Math.sign(this.vx) !== Math.sign(targetVx);
        const baseAccel = context.grounded
          ? PHYSICS_CONFIG.groundAccel *
            iceScale *
            (reversing ? PHYSICS_CONFIG.turnaroundMultiplier : 1)
          : PHYSICS_CONFIG.airAccel;
        this.vx = moveToward(this.vx, targetVx, baseAccel * dtSec);
      } else {
        const decel = context.grounded
          ? PHYSICS_CONFIG.groundDecel * iceScale
          : PHYSICS_CONFIG.airDecel;
        this.vx = moveToward(this.vx, 0, decel * dtSec);
      }
    }

    // 6. Primary Jump (with coyote time + jump buffer) OR Mid-Air Double Jump!
    let jumped = false;
    let doubleJumped = false;
    if (this.jumpBufferTimerMs > 0 && this.coyoteTimerMs > 0) {
      this.vy = PHYSICS_CONFIG.jumpVelocity;
      this.coyoteTimerMs = 0;
      this.jumpBufferTimerMs = 0;
      this.jumpLockMs = 75; // Minimum upward impulse so ultra-brief taps never get swallowed
      this.canCutJump = true;
      jumped = true;
    } else if (input.jumpPressed && !context.grounded && this.airJumpsRemaining > 0) {
      this.vy = PHYSICS_CONFIG.doubleJumpVelocity;
      this.airJumpsRemaining -= 1;
      this.jumpBufferTimerMs = 0;
      this.jumpLockMs = 65;
      this.canCutJump = true;
      jumped = true;
      doubleJumped = true;
    }

    // 7. Variable jump height cut when releasing jump early (after minimum impulse lock)
    let jumpCut = false;
    if (!input.jumpHeld && this.canCutJump && this.jumpLockMs <= 0 && this.vy < 0) {
      this.vy *= PHYSICS_CONFIG.jumpCutMultiplier;
      this.canCutJump = false;
      jumpCut = true;
    }

    // 8. Gravity (lightened briefly during active Zoomies)
    if (!context.grounded || jumped) {
      const gravityFactor = this.zoomiesActiveMs > 0 ? 0.25 : 1;
      this.vy = Math.min(
        PHYSICS_CONFIG.maxFallSpeed,
        this.vy + PHYSICS_CONFIG.gravityY * gravityFactor * dtSec,
      );
    } else if (this.vy > 0) {
      this.vy = 0;
    }

    // 9. Idle progression (Stand -> Sit at 4s -> Sleep at 10s) & curiosity head-tilt
    const anyAction =
      Math.abs(input.moveX) > 0.05 ||
      input.jumpPressed ||
      input.boofPressed ||
      input.zoomiesPressed ||
      jumped ||
      this.zoomiesActiveMs > 0 ||
      this.boofActiveMs > 0;
    const isIdleOnGround = context.grounded && Math.abs(this.vx) < 24 && !anyAction;

    if (isIdleOnGround) {
      this.idleStillMs += dtMs;
      if (context.nearSecret) {
        this.idleNearSecretMs += dtMs;
      } else {
        this.idleNearSecretMs = 0;
      }
    } else {
      this.idleStillMs = 0;
      this.idleNearSecretMs = 0;
    }

    // 5s still -> Proud Sit; 10s -> Royal Crossed-Paws Lounge; 15s -> Curled-up Sleep!
    const idleStage: IdleStage =
      this.idleStillMs >= 15000
        ? 'sleep'
        : this.idleStillMs >= 10000
          ? 'lounge'
          : this.idleStillMs >= 5000
            ? 'sit'
            : 'stand';

    const zoomiesCooldownRatio =
      this.zoomiesCooldownMs / PHYSICS_CONFIG.zoomiesCooldownMs;

    return {
      vx: this.vx,
      vy: this.vy,
      facing: this.facing,
      jumped,
      doubleJumped,
      jumpCut,
      boofAction,
      zoomiesStarted,
      isZoomiesActive: this.zoomiesActiveMs > 0,
      isZoomiesAttacking: this.isZoomiesAttacking(),
      zoomiesBecameReady,
      isCurious: this.idleNearSecretMs >= PHYSICS_CONFIG.curiosityDelayMs,
      isSpinning: this.spinTimerMs > 0,
      idleStage,
      zoomiesCooldownRatio: Math.max(0, Math.min(1, zoomiesCooldownRatio)),
    };
  }
}

function moveToward(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }
  return current + Math.sign(target - current) * maxDelta;
}
