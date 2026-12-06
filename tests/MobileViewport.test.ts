import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../src/game/config';
import { computeGameViewportSize, shouldShowRotateOverlay } from '../src/game/ui/MobileViewport';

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
});
