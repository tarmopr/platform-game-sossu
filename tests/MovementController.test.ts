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

  it('supports variable jump height when releasing jump early', () => {
    const mc = new MovementController();
    const jumpRes = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: true },
    );
    expect(jumpRes.jumped).toBe(true);
    expect(jumpRes.vy).toBe(PHYSICS_CONFIG.jumpVelocity);

    const cutRes = mc.step(16, { ...idleInput, jumpHeld: false }, { grounded: false });
    expect(cutRes.jumpCut).toBe(true);
    expect(Math.abs(cutRes.vy)).toBeLessThan(Math.abs(PHYSICS_CONFIG.jumpVelocity));
  });

  it('honors coyote time within 100ms after leaving a ledge and expires after', () => {
    const mc = new MovementController();
    mc.step(16, idleInput, { grounded: true });
    // Airborne for 80ms (still inside 100ms coyote window)
    mc.step(80, idleInput, { grounded: false });
    const coyoteJump = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(coyoteJump.jumped).toBe(true);

    // Separate controller: airborne for 130ms -> coyote expired
    const mc2 = new MovementController();
    mc2.step(16, idleInput, { grounded: true });
    mc2.step(130, idleInput, { grounded: false });
    const lateJump = mc2.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(lateJump.jumped).toBe(false);
  });

  it('executes buffered jump immediately upon landing within 120ms', () => {
    const mc = new MovementController();
    // Press jump while still airborne
    const preLand = mc.step(
      16,
      { ...idleInput, jumpPressed: true, jumpHeld: true },
      { grounded: false },
    );
    expect(preLand.jumped).toBe(false);

    // Land 60ms later -> buffered jump fires immediately
    const landRes = mc.step(60, { ...idleInput, jumpHeld: true }, { grounded: true });
    expect(landRes.jumped).toBe(true);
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

  it('triggers Zoomies dash burst, respects cooldown, and cools faster when chasing a cat', () => {
    const mc = new MovementController();
    const dashRes = mc.step(
      16,
      { ...idleInput, zoomiesPressed: true },
      { grounded: true },
    );
    expect(dashRes.zoomiesStarted).toBe(true);
    expect(dashRes.isZoomiesActive).toBe(true);
    expect(dashRes.vx).toBe(PHYSICS_CONFIG.zoomiesSpeed);

    // Still on cooldown after 1000ms normally
    mc.step(1000, idleInput, { grounded: true, chasingCat: false });
    expect(mc.isZoomiesReady()).toBe(false);

    // Chasing a cat accelerates remaining cooldown
    mc.step(300, idleInput, { grounded: true, chasingCat: true });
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
