import { describe, expect, it } from 'vitest';
import { PHYSICS_CONFIG } from '../src/game/config';
import {
  MovementController,
  type MovementInput,
} from '../src/game/systems/MovementController';

const idleInput: MovementInput = {
  moveX: 0,
  jumpPressed: false,
  jumpHeld: false,
  boofPressed: false,
  zoomiesPressed: false,
};

describe('MovementController (Sõssu Mario-feel & Sheltie abilities)', () => {
  it('accelerates smoothly up to max speed and stops cleanly on ground', () => {
    const mc = new MovementController();
    let res = mc.step(16, { ...idleInput, moveX: 1 }, { grounded: true });
    expect(res.vx).toBeGreaterThan(0);
    expect(res.facing).toBe(1);

    for (let i = 0; i < 30; i++) {
      res = mc.step(16, { ...idleInput, moveX: 1 }, { grounded: true });
    }
    expect(res.vx).toBe(PHYSICS_CONFIG.runSpeed);

    for (let i = 0; i < 20; i++) {
      res = mc.step(16, idleInput, { grounded: true });
    }
    expect(res.vx).toBe(0);
  });

  it('supports variable jump height when releasing jump early after minimum impulse lock', () => {
    const mc = new MovementController();
    const jumpRes = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: true },
    );
    expect(jumpRes.jumped).toBe(true);
    expect(jumpRes.vy).toBeCloseTo(
      PHYSICS_CONFIG.jumpVelocity + PHYSICS_CONFIG.gravityY * 0.016,
      1,
    );

    // Advance past 75ms minimum jump impulse lock
    mc.step(80, { ...idleInput, jumpHeld: true }, { grounded: false });
    const cutRes = mc.step(16, { ...idleInput, jumpHeld: false }, { grounded: false });
    expect(cutRes.jumpCut).toBe(true);
    expect(Math.abs(cutRes.vy)).toBeLessThan(Math.abs(PHYSICS_CONFIG.jumpVelocity));
  });

  it('transitions smoothly through stand -> sit (5s) -> royal lounge (10s) -> sleep (15s) when idle and wakes on input', () => {
    const mc = new MovementController();
    let res = mc.step(4800, idleInput, { grounded: true });
    expect(res.idleStage).toBe('stand');

    res = mc.step(400, idleInput, { grounded: true }); // 5.2s total
    expect(res.idleStage).toBe('sit');

    res = mc.step(5000, idleInput, { grounded: true }); // 10.2s total -> royal crossed-paws lounge!
    expect(res.idleStage).toBe('lounge');

    res = mc.step(5000, idleInput, { grounded: true }); // 15.2s total -> sleeping!
    expect(res.idleStage).toBe('sleep');

    // Any movement wakes Sõssu immediately
    res = mc.step(16, { ...idleInput, moveX: 1 }, { grounded: true });
    expect(res.idleStage).toBe('stand');
  });

  it('supports playful mid-air Double Jump and resets it on landing or stomp bounce', () => {
    const mc = new MovementController();
    const first = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: true },
    );
    expect(first.jumped).toBe(true);
    expect(first.doubleJumped).toBe(false);

    // Mid-air second jump!
    const second = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(second.jumped).toBe(true);
    expect(second.doubleJumped).toBe(true);
    expect(second.vy).toBeCloseTo(
      PHYSICS_CONFIG.doubleJumpVelocity + PHYSICS_CONFIG.gravityY * 0.016,
      1,
    );

    // No triple jump in mid-air
    const third = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(third.jumped).toBe(false);

    // Stomp bounce refreshes double jump
    mc.applyStompBounce(false);
    const afterStomp = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(afterStomp.doubleJumped).toBe(true);
  });

  it('honors coyote time within window after leaving a ledge and expires after', () => {
    const mc = new MovementController();
    mc.step(16, idleInput, { grounded: true });
    // Airborne for 80ms (still inside coyote window)
    mc.step(80, idleInput, { grounded: false });
    const coyoteJump = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(coyoteJump.jumped).toBe(true);
    expect(coyoteJump.doubleJumped).toBe(false);

    // Separate controller: airborne for 150ms -> coyote expired, uses double jump instead
    const mc2 = new MovementController();
    mc2.step(16, idleInput, { grounded: true });
    mc2.step(150, idleInput, { grounded: false });
    const airJump = mc2.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(airJump.doubleJumped).toBe(true);
  });

  it('executes buffered jump immediately upon landing within 130ms', () => {
    const mc = new MovementController();
    // Exhaust air jump first so pre-land jump buffers for landing
    mc.step(16, { ...idleInput, jumpPressed: true, jumpHeld: true }, { grounded: false });
    const preLand = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(preLand.jumped).toBe(false);

    // Land 60ms later -> buffered jump fires immediately
    const landRes = mc.step(60, { ...idleInput, jumpHeld: true }, { grounded: true });
    expect(landRes.jumped).toBe(true);
    expect(landRes.doubleJumped).toBe(false);
  });

  it('triggers Boof! with cooldown and converts to play-bow near friendly dogs', () => {
    const mc = new MovementController();
    const barkRes = mc.step(
      16,
      { ...idleInput, boofPressed: true },
      { grounded: true, nearFriendlyDog: false },
    );
    expect(barkRes.boofAction).toBe('boof');

    // Immediate spam blocked by cooldown
    const blockedRes = mc.step(
      100,
      { ...idleInput, boofPressed: true },
      { grounded: true, nearFriendlyDog: false },
    );
    expect(blockedRes.boofAction).toBe('none');

    // After cooldown expires near a friendly dog -> play-bow (never barks at dogs!)
    mc.step(PHYSICS_CONFIG.boofCooldownMs, idleInput, { grounded: true });
    const friendRes = mc.step(
      16,
      { ...idleInput, boofPressed: true },
      { grounded: true, nearFriendlyDog: true },
    );
    expect(friendRes.boofAction).toBe('play-bow');
  });

  it('triggers Zoomies dash burst, respects 6s tactical cooldown, and cools faster when chasing a cat', () => {
    const mc = new MovementController();
    const dashRes = mc.step(
      16,
      { ...idleInput, zoomiesPressed: true },
      { grounded: true },
    );
    expect(dashRes.zoomiesStarted).toBe(true);
    expect(dashRes.isZoomiesActive).toBe(true);
    expect(dashRes.vx).toBe(PHYSICS_CONFIG.zoomiesSpeed);

    // Still on cooldown after 4000ms normally (cannot spam every 2s!)
    const mid = mc.step(4000, idleInput, { grounded: true, chasingCat: false });
    expect(mc.isZoomiesReady()).toBe(false);
    expect(mid.zoomiesBecameReady).toBe(false);

    // Chasing a cat accelerates remaining 2000ms cooldown (1.25x -> ~1600ms) and fires zoomiesBecameReady!
    const done = mc.step(1700, idleInput, { grounded: true, chasingCat: true });
    expect(mc.isZoomiesReady()).toBe(true);
    expect(done.zoomiesBecameReady).toBe(true);
  });

  it('caps Zoomies smash refund to once per dash and supports bone/stomp/Candy Cane refills', () => {
    const mc = new MovementController();
    const start = mc.step(16, { ...idleInput, zoomiesPressed: true }, { grounded: true });
    expect(start.isZoomiesAttacking).toBe(true);

    // Finish active dash duration; 95ms grace buffer still protects Sõssu
    mc.step(PHYSICS_CONFIG.zoomiesDurationMs, idleInput, { grounded: true });
    expect(mc.isZoomiesAttacking()).toBe(true);

    // Smash refund applies once per dash (20% = 1200ms); second smash in same dash does not stack
    expect(mc.refundZoomiesOnSmash()).toBe(true);
    expect(mc.refundZoomiesOnSmash()).toBe(false);
    expect(mc.isZoomiesReady()).toBe(false);

    // Collecting Golden Bones & stomping enemies trims remaining cooldown
    mc.refundZoomiesMs(PHYSICS_CONFIG.zoomiesBoneRefundMs);
    mc.refundZoomiesMs(PHYSICS_CONFIG.zoomiesStompRefundMs);
    expect(mc.isZoomiesReady()).toBe(false);

    // Refunding 100% cooldown (Peppermint Candy Cane / Husky friend) makes Zoomies ready immediately
    mc.refundZoomiesCooldown(1);
    expect(mc.isZoomiesReady()).toBe(true);
  });

  it('activates curiosity head-tilt when idle near a secret', () => {
    const mc = new MovementController();
    let res = mc.step(200, idleInput, { grounded: true, nearSecret: true });
    expect(res.isCurious).toBe(false);

    res = mc.step(300, idleInput, { grounded: true, nearSecret: true });
    expect(res.isCurious).toBe(true);
  });

  it('applies higher stomp bounce when holding jump', () => {
    const mc = new MovementController();
    const normalBounce = mc.applyStompBounce(false);
    const highBounce = mc.applyStompBounce(true);
    expect(highBounce).toBeLessThan(normalBounce);
  });
});
