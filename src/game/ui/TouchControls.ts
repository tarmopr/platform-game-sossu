import type { VirtualTouchState } from '../systems/InputManager';
import { saveStore } from '../systems/SaveStore';

type TouchListener = (partial: Partial<VirtualTouchState>) => void;

/**
 * Responsive multi-touch DOM overlay for mobile/tablet players.
 * Auto-detects coarse pointer / touch capability, and can also be forced on via Controls menu.
 */
class TouchControlsOverlay {
  private root: HTMLDivElement | null = null;
  private listener: TouchListener | null = null;
  private gameplayActive = false;
  private overlayBlocked = false;

  public mount(listener: TouchListener): void {
    this.listener = listener;
    if (typeof document === 'undefined') return;
    if (!this.root) {
      this.createDom();
    }
    this.refreshVisibility();
  }

  public setGameplayActive(active: boolean): void {
    this.gameplayActive = active;
    if (!active) {
      this.emit({ left: false, right: false, jump: false, boof: false, zoomies: false });
    }
    this.refreshVisibility();
  }

  public setOverlayBlocked(blocked: boolean): void {
    this.overlayBlocked = blocked;
    if (blocked) {
      this.emit({ left: false, right: false, jump: false, boof: false, zoomies: false });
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

  public refreshVisibility(): void {
    if (!this.root) return;
    const shouldShow =
      this.gameplayActive &&
      !this.overlayBlocked &&
      (this.isTouchDevice() || saveStore.get().touchControlsForced);
    this.root.style.display = shouldShow ? 'flex' : 'none';
  }

  private emit(partial: Partial<VirtualTouchState>): void {
    this.listener?.(partial);
  }

  private createDom(): void {
    const root = document.createElement('div');
    root.id = 'touch-controls';
    root.className = 'touch-controls';
    root.style.display = 'none';

    const leftPad = document.createElement('div');
    leftPad.className = 'touch-cluster touch-left';
    leftPad.appendChild(this.makeButton('◀', 'left', 'touch-btn touch-dir'));
    leftPad.appendChild(this.makeButton('▶', 'right', 'touch-btn touch-dir'));

    const rightPad = document.createElement('div');
    rightPad.className = 'touch-cluster touch-right';
    rightPad.appendChild(this.makeButton('BOOF', 'boof', 'touch-btn touch-boof'));
    rightPad.appendChild(this.makeButton('DASH', 'zoomies', 'touch-btn touch-dash'));
    rightPad.appendChild(this.makeButton('JUMP', 'jump', 'touch-btn touch-jump'));

    root.appendChild(leftPad);
    root.appendChild(rightPad);
    document.body.appendChild(root);
    this.root = root;
  }

  private makeButton(
    label: string,
    key: keyof VirtualTouchState,
    className: string,
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.textContent = label;
    btn.setAttribute('aria-label', label);

    const press = (e: Event) => {
      e.preventDefault();
      btn.classList.add('is-pressed');
      this.emit({ [key]: true });
    };
    const release = (e: Event) => {
      e.preventDefault();
      btn.classList.remove('is-pressed');
      this.emit({ [key]: false });
    };

    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
    return btn;
  }
}

export const touchControls = new TouchControlsOverlay();
