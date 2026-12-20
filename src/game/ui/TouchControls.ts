import type { VirtualTouchState } from '../systems/InputManager';
import { saveStore } from '../systems/SaveStore';

type TouchListener = (partial: Partial<VirtualTouchState>) => void;
export type DpadDirection = 'left' | 'right' | null;

const DASH_RING_RADIUS = 46;
const DASH_RING_CIRCUMFERENCE = 2 * Math.PI * DASH_RING_RADIUS;

/**
 * Pure helper for the unified Sliding D-Pad track:
 * Resolves left/right from pointer X relative to track bounds with a small center
 * dead-band hysteresis so rolling a thumb across the middle flips smoothly without jitter.
 */
export function resolveSlidingDpadDirection(
  clientX: number,
  rectLeft: number,
  rectWidth: number,
  currentDir: DpadDirection,
): DpadDirection {
  if (rectWidth <= 0) return currentDir;
  const center = rectLeft + rectWidth / 2;
  const hysteresis = Math.min(8, rectWidth * 0.04);
  if (currentDir === 'left' && clientX < center + hysteresis) {
    return 'left';
  }
  if (currentDir === 'right' && clientX > center - hysteresis) {
    return 'right';
  }
  return clientX < center ? 'left' : 'right';
}

/**
 * Detects a deliberate downward thumb slide on the Sliding D-Pad to trigger
 * One-Way Platform Drop-Through (grounded) or Fluffy Pounce (mid-air).
 */
export function isDpadSwipeDown(
  clientY: number,
  startY: number,
  rectTop: number,
  rectHeight: number,
): boolean {
  const dragDelta = clientY - startY;
  if (dragDelta >= 22) return true;
  if (rectHeight > 0 && clientY >= rectTop + rectHeight - 2 && dragDelta >= 12) return true;
  return false;
}

/**
 * Allows directly tapping the bottom-center `▾` chevron zone of the Sliding D-Pad
 * to trigger Drop-Through / Fluffy Pounce without having to drag downward first.
 */
export function isDpadDownTap(
  clientX: number,
  clientY: number,
  rectLeft: number,
  rectTop: number,
  rectWidth: number,
  rectHeight: number,
): boolean {
  if (rectWidth <= 0 || rectHeight <= 0) return false;
  const relX = (clientX - rectLeft) / rectWidth;
  const relY = (clientY - rectTop) / rectHeight;
  return relX >= 0.32 && relX <= 0.68 && relY >= 0.55;
}

/**
 * Responsive multi-touch DOM overlay for mobile & tablet players:
 * - Left: Unified Sliding D-Pad pill track (roll thumb left/right without lifting)
 * - Right: Diagonal Thumb-Arc Action Cluster (inward JUMP sweet-spot, inner-left BOOF, upper-right DASH)
 * - Ghost Glass transparency (24% default, zero blur so sprites remain razor-sharp)
 * - Live SVG radial Zoomies cooldown ring on DASH
 * - Optional Android micro-haptics & user-tunable Opacity / Size presets
 */
class TouchControlsOverlay {
  private root: HTMLDivElement | null = null;
  private dpadTrack: HTMLDivElement | null = null;
  private dpadLeftZone: HTMLSpanElement | null = null;
  private dpadRightZone: HTMLSpanElement | null = null;
  private dpadDownHint: HTMLSpanElement | null = null;
  private downBtn: HTMLButtonElement | null = null;
  private dashBtn: HTMLButtonElement | null = null;
  private dashRingArc: SVGCircleElement | null = null;

  private listener: TouchListener | null = null;
  private gameplayActive = false;
  private overlayBlocked = false;

  private activeDpadPointerId: number | null = null;
  private activeDpadStartY = 0;
  private activeDpadDir: DpadDirection = null;
  private activeDpadDown = false;
  private lastZoomiesRatio = -1;
  private lastZoomiesReady = true;

  public mount(listener: TouchListener): void {
    this.listener = listener;
    if (typeof document === 'undefined') return;
    if (!this.root) {
      this.createDom();
    }
    this.applyUserSettings();
    this.refreshVisibility();
  }

  public setGameplayActive(active: boolean): void {
    this.gameplayActive = active;
    if (!active) {
      this.releaseAllInputs();
    }
    this.refreshVisibility();
  }

  public setOverlayBlocked(blocked: boolean): void {
    this.overlayBlocked = blocked;
    if (blocked) {
      this.releaseAllInputs();
    }
    this.refreshVisibility();
  }

  public isTouchDevice(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      (navigator.maxTouchPoints ?? 0) > 0
    );
  }

  public applyUserSettings(): void {
    if (!this.root) return;
    const saved = saveStore.get();
    this.root.dataset.opacity = saved.touchOpacity;
    this.root.dataset.size = saved.touchSize;
    if (this.downBtn) {
      this.downBtn.style.display = saved.touchDownButton ? 'flex' : 'none';
    }
    this.refreshVisibility();
  }

  public refreshVisibility(): void {
    if (!this.root) return;
    const shouldShow =
      this.gameplayActive &&
      !this.overlayBlocked &&
      (this.isTouchDevice() || saveStore.get().touchControlsForced);
    this.root.style.display = shouldShow ? 'flex' : 'none';
    if (shouldShow) {
      this.syncCanvasBounds();
    }
  }

  /**
   * Aligns #touch-controls cleanly inside the Phaser <canvas> rect so tall/narrow
   * letterboxed viewports keep controls framed tightly around the game area.
   */
  public syncCanvasBounds(): void {
    if (!this.root || typeof document === 'undefined' || typeof window === 'undefined') return;
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const bottomGap = Math.max(0, Math.round(window.innerHeight - rect.bottom));
    const leftGap = Math.max(0, Math.round(rect.left));
    const rightGap = Math.max(0, Math.round(window.innerWidth - rect.right));
    this.root.style.bottom = `${bottomGap}px`;
    this.root.style.left = `${leftGap}px`;
    this.root.style.right = `${rightGap}px`;
  }

  /**
   * Updates the live SVG radial Zoomies cooldown ring on the mobile DASH button.
   */
  public setZoomiesState(readyRatio: number, justReady = false): void {
    const clamped = Math.max(0, Math.min(1, readyRatio));
    const isReady = clamped >= 0.999;

    if (
      Math.abs(clamped - this.lastZoomiesRatio) < 0.01 &&
      isReady === this.lastZoomiesReady &&
      !justReady
    ) {
      return;
    }

    this.lastZoomiesRatio = clamped;
    this.lastZoomiesReady = isReady;

    if (this.dashRingArc) {
      const offset = DASH_RING_CIRCUMFERENCE * (1 - clamped);
      this.dashRingArc.style.strokeDashoffset = offset.toFixed(2);
    }

    if (this.dashBtn) {
      this.dashBtn.classList.toggle('is-recharging', !isReady);
      this.dashBtn.classList.toggle('is-ready', isReady);
      if (justReady) {
        this.dashBtn.classList.remove('just-ready');
        // Force reflow so pulse restarts cleanly
        void this.dashBtn.offsetWidth;
        this.dashBtn.classList.add('just-ready');
      }
    }
  }

  private emit(partial: Partial<VirtualTouchState>): void {
    this.listener?.(partial);
  }

  private releaseAllInputs(): void {
    this.activeDpadPointerId = null;
    this.activeDpadDir = null;
    this.activeDpadDown = false;
    this.syncDpadVisuals(null, false);
    if (this.root) {
      this.root.querySelectorAll('.is-pressed').forEach((el) => {
        el.classList.remove('is-pressed');
      });
    }
    this.emit({ left: false, right: false, down: false, jump: false, boof: false, zoomies: false });
  }

  private triggerHaptic(durationMs: number): void {
    if (!saveStore.get().touchHaptics) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Ignore platforms that disallow vibrate
    }
  }

  private syncDpadVisuals(dir: DpadDirection, downActive = false): void {
    this.dpadLeftZone?.classList.toggle('is-pressed', dir === 'left');
    this.dpadRightZone?.classList.toggle('is-pressed', dir === 'right');
    this.dpadDownHint?.classList.toggle('is-pressed', downActive);
    this.dpadTrack?.classList.toggle('is-active', dir !== null || downActive);
  }

  private createDom(): void {
    const root = document.createElement('div');
    root.id = 'touch-controls';
    root.className = 'touch-controls';
    root.style.display = 'none';

    // Left: Optional dedicated Down button + Unified Sliding D-Pad Track (with swipe-down cue!)
    const leftWrap = document.createElement('div');
    leftWrap.className = 'touch-cluster touch-left';
    const downBtn = this.makeActionButton('▼', 'down', 'touch-btn touch-down', 10);
    downBtn.setAttribute('aria-label', 'Drop Through or Fluffy Pounce');
    downBtn.style.display = saveStore.get().touchDownButton ? 'flex' : 'none';
    this.downBtn = downBtn;
    const dpad = this.makeSlidingDpad();
    leftWrap.appendChild(downBtn);
    leftWrap.appendChild(dpad);

    // Right: Diagonal Thumb-Arc Action Cluster
    const rightArc = document.createElement('div');
    rightArc.className = 'touch-cluster touch-right-arc';

    const boofBtn = this.makeActionButton('BOOF', 'boof', 'touch-btn touch-boof', 10);
    const jumpBtn = this.makeActionButton('JUMP', 'jump', 'touch-btn touch-jump', 10);
    const dashBtn = this.makeActionButton('DASH', 'zoomies', 'touch-btn touch-dash is-ready', 16);
    this.attachDashRing(dashBtn);
    this.dashBtn = dashBtn;

    rightArc.appendChild(boofBtn);
    rightArc.appendChild(jumpBtn);
    rightArc.appendChild(dashBtn);

    root.appendChild(leftWrap);
    root.appendChild(rightArc);
    document.body.appendChild(root);
    this.root = root;
    window.addEventListener('resize', () => this.syncCanvasBounds());
  }

  private makeSlidingDpad(): HTMLDivElement {
    const track = document.createElement('div');
    track.className = 'touch-dpad';
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', 'Move Left or Right');

    const leftZone = document.createElement('span');
    leftZone.className = 'touch-dpad-half touch-dpad-left';
    leftZone.textContent = '◀';
    leftZone.setAttribute('aria-hidden', 'true');

    const divider = document.createElement('span');
    divider.className = 'touch-dpad-divider';
    divider.setAttribute('aria-hidden', 'true');

    const rightZone = document.createElement('span');
    rightZone.className = 'touch-dpad-half touch-dpad-right';
    rightZone.textContent = '▶';
    rightZone.setAttribute('aria-hidden', 'true');

    const downHint = document.createElement('span');
    downHint.className = 'touch-dpad-down-hint';
    downHint.textContent = '▾';
    downHint.setAttribute('aria-hidden', 'true');

    track.appendChild(leftZone);
    track.appendChild(divider);
    track.appendChild(rightZone);
    track.appendChild(downHint);

    this.dpadTrack = track;
    this.dpadLeftZone = leftZone;
    this.dpadRightZone = rightZone;
    this.dpadDownHint = downHint;

    const applyState = (dir: DpadDirection, downActive: boolean, hapticMs: number) => {
      if (dir === this.activeDpadDir && downActive === this.activeDpadDown) return;
      const changedDown = downActive !== this.activeDpadDown && downActive;
      this.activeDpadDir = dir;
      this.activeDpadDown = downActive;
      this.syncDpadVisuals(dir, downActive);
      if ((dir !== null || downActive) && hapticMs > 0) {
        this.triggerHaptic(changedDown ? 10 : hapticMs);
      }
      this.emit({ left: dir === 'left', right: dir === 'right', down: downActive });
    };

    track.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      this.activeDpadPointerId = e.pointerId;
      this.activeDpadStartY = e.clientY;
      try {
        track.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic events without active pointer may not support capture
      }
      const rect = track.getBoundingClientRect();
      if (isDpadDownTap(e.clientX, e.clientY, rect.left, rect.top, rect.width, rect.height)) {
        applyState(null, true, 10);
        return;
      }
      const dir = resolveSlidingDpadDirection(e.clientX, rect.left, rect.width, null);
      applyState(dir, false, 8);
    });

    track.addEventListener('pointermove', (e: PointerEvent) => {
      if (this.activeDpadPointerId !== e.pointerId) return;
      e.preventDefault();
      const rect = track.getBoundingClientRect();
      const dir = resolveSlidingDpadDirection(
        e.clientX,
        rect.left,
        rect.width,
        this.activeDpadDir,
      );
      const downActive = isDpadSwipeDown(
        e.clientY,
        this.activeDpadStartY,
        rect.top,
        rect.height,
      );
      applyState(dir, downActive, 6);
    });

    const endDpad = (e: PointerEvent) => {
      if (this.activeDpadPointerId !== e.pointerId) return;
      e.preventDefault();
      this.activeDpadPointerId = null;
      applyState(null, false, 0);
    };

    track.addEventListener('pointerup', endDpad);
    track.addEventListener('pointercancel', endDpad);
    track.addEventListener('lostpointercapture', endDpad);

    return track;
  }

  private makeActionButton(
    label: string,
    key: keyof VirtualTouchState,
    className: string,
    hapticMs: number,
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('aria-label', label);

    const span = document.createElement('span');
    span.className = 'touch-btn-label';
    span.textContent = label;
    btn.appendChild(span);

    let activePointerId: number | null = null;

    const press = (e: PointerEvent) => {
      e.preventDefault();
      activePointerId = e.pointerId;
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointer events
      }
      btn.classList.add('is-pressed');
      this.triggerHaptic(hapticMs);
      this.emit({ [key]: true });
    };

    const release = (e: PointerEvent) => {
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      e.preventDefault();
      activePointerId = null;
      btn.classList.remove('is-pressed');
      this.emit({ [key]: false });
    };

    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    return btn;
  }

  private attachDashRing(btn: HTMLButtonElement): void {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'dash-cooldown-ring');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');

    const bgCircle = document.createElementNS(ns, 'circle');
    bgCircle.setAttribute('class', 'dash-ring-track');
    bgCircle.setAttribute('cx', '50');
    bgCircle.setAttribute('cy', '50');
    bgCircle.setAttribute('r', String(DASH_RING_RADIUS));

    const arc = document.createElementNS(ns, 'circle');
    arc.setAttribute('class', 'dash-ring-progress');
    arc.setAttribute('cx', '50');
    arc.setAttribute('cy', '50');
    arc.setAttribute('r', String(DASH_RING_RADIUS));
    arc.style.strokeDasharray = `${DASH_RING_CIRCUMFERENCE.toFixed(2)}`;
    arc.style.strokeDashoffset = '0';

    svg.appendChild(bgCircle);
    svg.appendChild(arc);
    btn.appendChild(svg);
    this.dashRingArc = arc;
  }
}

export const touchControls = new TouchControlsOverlay();
