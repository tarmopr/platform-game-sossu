import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../config';

export interface GameViewportSize {
  width: number;
  height: number;
}

export interface SafeGameInsets {
  left: number;
  right: number;
}

export interface CameraFramingProfile {
  baseZoom: number;
  fastZoom: number;
  cameraBottomBound: number;
  bgOverscan: number;
  bgOffsetY: number;
}

/**
 * Computes aspect-ratio-aware camera zoom, slim ground bound, and balanced
 * background vertical lift so 16:9 phones, 19.5:9 flagships (Galaxy S26+),
 * and 4:3 tablets all frame the ground at ~16–18% screen height with balanced
 * sky/foreground scenery and zero black edges on zoom-out.
 */
export function computeCameraFramingProfile(opts: {
  width: number;
  height: number;
  isTouchDevice: boolean;
}): CameraFramingProfile {
  if (!opts.isTouchDevice) {
    return {
      baseZoom: 1.26,
      fastZoom: 1.12,
      cameraBottomBound: 660,
      bgOverscan: 1.0,
      bgOffsetY: 0,
    };
  }

  const aspect = Math.max(1, opts.width) / Math.max(1, opts.height);
  if (aspect >= 1.9) {
    // Ultrawide landscape phones (e.g., Samsung Galaxy S26+, iPhone 15/16)
    return {
      baseZoom: 1.32,
      fastZoom: 1.18,
      cameraBottomBound: 616,
      bgOverscan: 1.14,
      bgOffsetY: -36,
    };
  }
  if (aspect >= 1.6) {
    // Standard 16:9 landscape phones (e.g., iPhone SE)
    return {
      baseZoom: 1.28,
      fastZoom: 1.16,
      cameraBottomBound: 624,
      bgOverscan: 1.14,
      bgOffsetY: -34,
    };
  }
  // Tablets & foldables (4:3 / 3:2)
  return {
    baseZoom: 1.24,
    fastZoom: 1.14,
    cameraBottomBound: 636,
    bgOverscan: 1.12,
    bgOffsetY: -28,
  };
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ScreenOrientationWithLock extends ScreenOrientation {
  lock?: (orientation: string) => Promise<void>;
}

/**
 * Computes the optimal native Phaser game canvas dimensions for the current viewport.
 * Keeps vertical gameplay height strictly locked at 720px (preserving physics & jump arcs)
 * while expanding horizontal width up to 1920px so ultrawide mobile phones fill edge-to-edge.
 */
export function computeGameViewportSize(
  windowWidth: number,
  windowHeight: number,
): GameViewportSize {
  const vw = Math.max(1, windowWidth);
  const vh = Math.max(1, windowHeight);

  if (vw < vh) {
    return { width: GAME_WIDTH, height: GAME_HEIGHT };
  }

  const rawWidth = Math.round(GAME_HEIGHT * (vw / vh));
  const clamped = Math.max(GAME_WIDTH, Math.min(MAX_GAME_WIDTH, rawWidth));
  const evenWidth = clamped - (clamped % 2);
  return { width: evenWidth, height: GAME_HEIGHT };
}

export function shouldShowRotateOverlay(opts: {
  width: number;
  height: number;
  isTouchDevice: boolean;
  dismissed: boolean;
}): boolean {
  return opts.isTouchDevice && opts.height > opts.width && !opts.dismissed;
}

type StateChangeListener = () => void;
type OverlayVisibilityListener = (visible: boolean) => void;

class MobileViewportController {
  private game: Phaser.Game | null = null;
  private deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
  private portraitDismissed = false;
  private rotateOverlayVisible = false;
  private initialized = false;
  private safeProbe: HTMLDivElement | null = null;
  private stateListeners = new Set<StateChangeListener>();
  private overlayListeners = new Set<OverlayVisibilityListener>();

  public init(): void {
    if (this.initialized || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.initialized = true;

    this.createSafeAreaProbe();
    this.bindRotateOverlayDom();
    this.bindGlobalEvents();
    this.updateRotateOverlay();
  }

  public attachGame(game: Phaser.Game): void {
    this.init();
    this.game = game;
    this.syncGameSize();
  }

  public getViewportDimensions(): { width: number; height: number } {
    if (typeof window === 'undefined') {
      return { width: GAME_WIDTH, height: GAME_HEIGHT };
    }
    const vv = window.visualViewport;
    const width = Math.round(vv?.width ?? window.innerWidth ?? GAME_WIDTH);
    const height = Math.round(vv?.height ?? window.innerHeight ?? GAME_HEIGHT);
    return { width: Math.max(1, width), height: Math.max(1, height) };
  }

  public getInitialGameSize(): GameViewportSize {
    const { width, height } = this.getViewportDimensions();
    return computeGameViewportSize(width, height);
  }

  public isTouchDevice(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      (navigator.maxTouchPoints ?? 0) > 0
    );
  }

  public isFullscreenSupported(): boolean {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    return Boolean(root.requestFullscreen || root.webkitRequestFullscreen);
  }

  public isFullscreen(): boolean {
    if (typeof document === 'undefined') return false;
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  }

  public isInstalledPwa(): boolean {
    if (typeof window === 'undefined') return false;
    const nav = navigator as Navigator & { standalone?: boolean };
    return (
      window.matchMedia?.('(display-mode: fullscreen)').matches ||
      window.matchMedia?.('(display-mode: standalone)').matches ||
      nav.standalone === true
    );
  }

  public canPromptInstall(): boolean {
    return this.deferredInstallPrompt !== null && !this.isInstalledPwa();
  }

  public async promptInstall(): Promise<boolean> {
    if (!this.deferredInstallPrompt) return false;
    const promptEvt = this.deferredInstallPrompt;
    this.deferredInstallPrompt = null;
    try {
      await promptEvt.prompt();
      const choice = await promptEvt.userChoice;
      this.notifyStateChange();
      return choice.outcome === 'accepted';
    } catch {
      this.notifyStateChange();
      return false;
    }
  }

  public async enterLandscapeFullscreen(): Promise<boolean> {
    if (typeof document === 'undefined') return false;
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    let entered = this.isFullscreen();
    if (!entered) {
      try {
        if (root.requestFullscreen) {
          await root.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
          entered = true;
        } else if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
          entered = true;
        }
      } catch {
        // Fullscreen may be blocked outside user gesture or on iOS Safari
      }
    }

    try {
      const orientation = screen.orientation as ScreenOrientationWithLock | undefined;
      if (orientation?.lock) {
        await orientation.lock('landscape');
      }
    } catch {
      // Orientation lock is only supported on Android/fullscreen browsers; fail gracefully
    }

    this.syncGameSize();
    this.updateRotateOverlay();
    this.notifyStateChange();
    return entered;
  }

  public async exitFullscreen(): Promise<void> {
    if (typeof document === 'undefined') return;
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    try {
      if (doc.fullscreenElement && doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit errors
    }

    try {
      const orientation = screen.orientation as ScreenOrientationWithLock | undefined;
      orientation?.unlock?.();
    } catch {
      // Ignore unlock errors
    }

    this.syncGameSize();
    this.notifyStateChange();
  }

  public async toggleFullscreen(): Promise<void> {
    if (this.isFullscreen()) {
      await this.exitFullscreen();
    } else {
      await this.enterLandscapeFullscreen();
    }
  }

  public getSafeGameInsets(): SafeGameInsets {
    if (typeof window === 'undefined' || !this.safeProbe) {
      return { left: 0, right: 0 };
    }
    const style = window.getComputedStyle(this.safeProbe);
    const cssLeft = Number.parseFloat(style.paddingLeft) || 0;
    const cssRight = Number.parseFloat(style.paddingRight) || 0;
    const { height } = this.getViewportDimensions();
    const scale = GAME_HEIGHT / Math.max(1, height);
    return {
      left: Math.min(96, Math.round(cssLeft * scale)),
      right: Math.min(96, Math.round(cssRight * scale)),
    };
  }

  public isRotateOverlayVisible(): boolean {
    return this.rotateOverlayVisible;
  }

  public onStateChange(listener: StateChangeListener): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  public onOverlayVisibilityChange(listener: OverlayVisibilityListener): () => void {
    this.overlayListeners.add(listener);
    listener(this.rotateOverlayVisible);
    return () => this.overlayListeners.delete(listener);
  }

  public syncGameSize(): void {
    if (!this.game) return;
    const { width, height } = this.getViewportDimensions();
    const target = computeGameViewportSize(width, height);
    if (this.game.scale.width !== target.width || this.game.scale.height !== target.height) {
      this.game.scale.setGameSize(target.width, target.height);
    }
    this.game.scale.refresh();
  }

  public registerServiceWorker(): void {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
        // Ignore service worker registration errors in unsupported contexts
      });
    });
  }

  private createSafeAreaProbe(): void {
    const probe = document.createElement('div');
    probe.className = 'safe-area-probe';
    probe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probe);
    this.safeProbe = probe;
  }

  private bindRotateOverlayDom(): void {
    const fsBtn = document.getElementById('rotate-fullscreen-btn');
    const dismissBtn = document.getElementById('rotate-dismiss-btn');

    fsBtn?.addEventListener('click', () => {
      void this.enterLandscapeFullscreen();
    });

    dismissBtn?.addEventListener('click', () => {
      this.portraitDismissed = true;
      this.updateRotateOverlay();
    });
  }

  private bindGlobalEvents(): void {
    const handleResize = () => {
      const { width, height } = this.getViewportDimensions();
      if (width >= height) {
        this.portraitDismissed = false;
      }
      this.syncGameSize();
      this.updateRotateOverlay();
      this.notifyStateChange();
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => {
      handleResize();
      window.setTimeout(handleResize, 180);
    });
    window.visualViewport?.addEventListener('resize', handleResize);

    document.addEventListener('fullscreenchange', handleResize);
    document.addEventListener('webkitfullscreenchange', handleResize);

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.deferredInstallPrompt = event as BeforeInstallPromptEvent;
      this.notifyStateChange();
    });

    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      this.notifyStateChange();
    });
  }

  private updateRotateOverlay(): void {
    const overlay = document.getElementById('rotate-overlay');
    const { width, height } = this.getViewportDimensions();
    const visible = shouldShowRotateOverlay({
      width,
      height,
      isTouchDevice: this.isTouchDevice(),
      dismissed: this.portraitDismissed,
    });

    if (overlay) {
      overlay.hidden = !visible;
    }

    if (visible !== this.rotateOverlayVisible) {
      this.rotateOverlayVisible = visible;
      for (const listener of this.overlayListeners) {
        listener(visible);
      }
    }
  }

  private notifyStateChange(): void {
    for (const listener of this.stateListeners) {
      listener();
    }
  }
}

export const mobileViewport = new MobileViewportController();
