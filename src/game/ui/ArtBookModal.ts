/**
 * Manages the native <dialog id="artbook-dialog"> modal that embeds the interactive
 * HTML Art Book (`./artbook.html?embedded=1`) right inside the game without popups
 * or losing the player's current Phaser session.
 */
class ArtBookModalController {
  private initialized = false;
  private dialog: HTMLDialogElement | null = null;
  private frame: HTMLIFrameElement | null = null;

  private ensureInit(): void {
    if (this.initialized || typeof document === 'undefined') return;
    this.initialized = true;

    this.dialog = document.getElementById('artbook-dialog') as HTMLDialogElement | null;
    this.frame = document.getElementById('artbook-frame') as HTMLIFrameElement | null;
    if (!this.dialog) return;

    const dialog = this.dialog;

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
      // Return focus cleanly to the game canvas/window so keyboard navigation works immediately
      window.focus();
    });

    // Listen for "BACK TO GAME" / Esc message posted from inside artbook.html iframe
    window.addEventListener('message', (event: MessageEvent) => {
      if (event.data && typeof event.data === 'object' && event.data.type === 'sossu-close-artbook') {
        this.close();
      }
    });

    // Progressive fallback for Safari light-dismiss when <dialog closedby="any"> is unsupported
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e: PointerEvent): boolean => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      });
    }
  }

  public isOpen(): boolean {
    this.ensureInit();
    return Boolean(this.dialog?.open);
  }

  public open(): void {
    this.ensureInit();
    if (!this.dialog || !this.frame) {
      window.open('./artbook.html', '_blank', 'noopener');
      return;
    }

    if (!this.frame.getAttribute('src')) {
      this.frame.setAttribute('src', './artbook.html?embedded=1');
    }

    if (!this.dialog.open) {
      this.dialog.showModal();
    }
  }

  public close(): void {
    if (this.dialog?.open) {
      this.dialog.close();
    }
  }
}

export const artBookModal = new ArtBookModalController();
