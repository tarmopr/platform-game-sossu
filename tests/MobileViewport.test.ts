import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../src/game/config';
import {
  computeCameraFramingProfile,
  computeGameViewportSize,
  shouldShowRotateOverlay,
} from '../src/game/ui/MobileViewport';
import {
  isDpadDownTap,
  isDpadSwipeDown,
  resolveSlidingDpadDirection,
} from '../src/game/ui/TouchControls';

describe('MobileViewport responsive sizing & rotate overlay', () => {
  it('preserves 1280x720 on standard 16:9 screens and portrait windows', () => {
    expect(computeGameViewportSize(1280, 720)).toEqual({ width: GAME_WIDTH, height: GAME_HEIGHT });
    expect(computeGameViewportSize(1920, 1080)).toEqual({ width: GAME_WIDTH, height: GAME_HEIGHT });
    expect(computeGameViewportSize(412, 915)).toEqual({ width: GAME_WIDTH, height: GAME_HEIGHT });
  });

  it('expands width dynamically to fill ultrawide mobile screens edge-to-edge', () => {
    // Typical 20:9 Android phone in landscape (e.g., Pixel / Galaxy 915x412)
    const pixel = computeGameViewportSize(915, 412);
    expect(pixel.height).toBe(GAME_HEIGHT);
    expect(pixel.width).toBe(1598);
    expect(pixel.width % 2).toBe(0);

    // 21:9 phone in landscape (e.g., 932x430)
    const iphone = computeGameViewportSize(932, 430);
    expect(iphone.height).toBe(GAME_HEIGHT);
    expect(iphone.width).toBe(1560);

    // Super ultrawide clamps safely at MAX_GAME_WIDTH
    const superWide = computeGameViewportSize(3840, 1080);
    expect(superWide).toEqual({ width: MAX_GAME_WIDTH, height: GAME_HEIGHT });
  });

  it('shows rotate-to-landscape overlay only on touch devices in portrait unless dismissed', () => {
    expect(
      shouldShowRotateOverlay({ width: 412, height: 915, isTouchDevice: true, dismissed: false }),
    ).toBe(true);
    expect(
      shouldShowRotateOverlay({ width: 915, height: 412, isTouchDevice: true, dismissed: false }),
    ).toBe(false);
    expect(
      shouldShowRotateOverlay({ width: 412, height: 915, isTouchDevice: true, dismissed: true }),
    ).toBe(false);
    expect(
      shouldShowRotateOverlay({ width: 412, height: 915, isTouchDevice: false, dismissed: false }),
    ).toBe(false);
  });

  it('computes dynamic slim-ground camera framing with zero dark-edge & balanced BG lift across devices', () => {
    const desktop = computeCameraFramingProfile({ width: 1280, height: 720, isTouchDevice: false });
    expect(desktop.cameraBottomBound).toBe(660);
    expect(desktop.bgOffsetY).toBe(0);

    const profiles = [
      computeCameraFramingProfile({ width: 915, height: 412, isTouchDevice: true }), // Galaxy S26+ (19.5:9)
      computeCameraFramingProfile({ width: 667, height: 375, isTouchDevice: true }), // iPhone SE (16:9)
      computeCameraFramingProfile({ width: 1024, height: 768, isTouchDevice: true }), // Tablet (4:3)
    ];

    for (const p of profiles) {
      // Never shows black void even at max fastZoom zoom-out
      expect(p.cameraBottomBound).toBeGreaterThanOrEqual(Math.ceil(GAME_HEIGHT / p.fastZoom));
      // Ground strip is slimmer than desktop's 660 bound
      expect(p.cameraBottomBound).toBeLessThan(660);
      // Background overscan always safely covers the upward horizon lift (zero wrap!)
      const maxSafeOffset = (GAME_HEIGHT * (p.bgOverscan - 1)) / 2;
      expect(Math.abs(p.bgOffsetY)).toBeLessThan(maxSafeOffset);
      expect(p.bgOffsetY).toBeLessThan(0);
    }
  });

  it('resolves Sliding D-Pad direction smoothly with center hysteresis', () => {
    // Track from x=20..180 (width 160, center 100, hysteresis 6.4)
    expect(resolveSlidingDpadDirection(50, 20, 160, null)).toBe('left');
    expect(resolveSlidingDpadDirection(150, 20, 160, null)).toBe('right');
    // Tiny wiggle just past center while moving left stays left (prevents jitter)
    expect(resolveSlidingDpadDirection(103, 20, 160, 'left')).toBe('left');
    // Rolling further right cleanly flips to right without lifting
    expect(resolveSlidingDpadDirection(112, 20, 160, 'left')).toBe('right');
    // Rolling back left cleanly flips back to left
    expect(resolveSlidingDpadDirection(88, 20, 160, 'right')).toBe('left');
  });

  it('detects downward thumb swipe on the Sliding D-Pad for Drop-Through and Fluffy Pounce', () => {
    // Track top=320, height=70 (bottom=390), pointer started at y=350
    expect(isDpadSwipeDown(360, 350, 320, 70)).toBe(false); // Tiny jitter stays normal move
    expect(isDpadSwipeDown(372, 350, 320, 70)).toBe(true); // >= 22px downward drag triggers down
    expect(isDpadSwipeDown(389, 376, 320, 70)).toBe(true); // Dragging to bottom edge (>=12px) triggers down
  });

  it('allows direct tap on the bottom-center `▾` chevron zone of the Sliding D-Pad', () => {
    // Track left=20, top=320, width=160, height=70
    expect(isDpadDownTap(100, 380, 20, 320, 160, 70)).toBe(true); // Direct tap on `▾`
    expect(isDpadDownTap(48, 355, 20, 320, 160, 70)).toBe(false); // Normal `◀` tap
    expect(isDpadDownTap(152, 355, 20, 320, 160, 70)).toBe(false); // Normal `▶` tap
    expect(isDpadDownTap(100, 330, 20, 320, 160, 70)).toBe(false); // Upper center
  });
});
