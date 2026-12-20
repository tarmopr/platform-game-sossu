import Phaser from 'phaser';
import type { MovementInput } from './MovementController';

export interface VirtualTouchState {
  left: boolean;
  right: boolean;
  down?: boolean;
  jump: boolean;
  boof: boolean;
  zoomies: boolean;
}

export interface FullInputSnapshot extends MovementInput {
  downHeld: boolean;
  pausePressed: boolean;
  mutePressed: boolean;
  musicMutePressed: boolean;
  sfxMutePressed: boolean;
}

/**
 * Unified input layer combining Keyboard (Arrows/WASD + Space + Z/J/F + Shift/X/K),
 * HTML5 Gamepad API, and Touch Controls. Uses keydown edge latches so even ultra-fast
 * single-frame taps (Jump, Boof!, Zoomies, Pause, Mute) are never dropped.
 */
export class InputManager {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};

  private latchedJump = false;
  private latchedBoof = false;
  private latchedZoomies = false;
  private latchedPause = false;
  private latchedMusicMute = false;
  private latchedSfxMute = false;

  private prevJumpHeld = false;
  private prevBoofHeld = false;
  private prevZoomiesHeld = false;
  private prevPauseHeld = false;
  private prevMusicMuteHeld = false;
  private prevSfxMuteHeld = false;

  private touchState: VirtualTouchState = {
    left: false,
    right: false,
    jump: false,
    boof: false,
    zoomies: false,
  };

  constructor(private scene: Phaser.Scene) {
    const kb = this.scene.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keys = {
        A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        Z: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z),
        J: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
        F: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
        SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        X: kb.addKey(Phaser.Input.Keyboard.KeyCodes.X),
        K: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K),
        ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
        P: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
        M: kb.addKey(Phaser.Input.Keyboard.KeyCodes.M),
        N: kb.addKey(Phaser.Input.Keyboard.KeyCodes.N),
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.repeat) return;
        switch (event.code) {
          case 'Space':
          case 'ArrowUp':
          case 'KeyW':
            this.latchedJump = true;
            break;
          case 'KeyZ':
          case 'KeyJ':
          case 'KeyF':
            this.latchedBoof = true;
            break;
          case 'ShiftLeft':
          case 'ShiftRight':
          case 'KeyX':
          case 'KeyK':
            this.latchedZoomies = true;
            break;
          case 'Escape':
          case 'KeyP':
            this.latchedPause = true;
            break;
          case 'KeyM':
            this.latchedMusicMute = true;
            break;
          case 'KeyN':
            this.latchedSfxMute = true;
            break;
        }
      };

      kb.on('keydown', onKeyDown);
      this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        kb.off('keydown', onKeyDown);
      });
    }
  }

  public setTouchState(partial: Partial<VirtualTouchState>): void {
    Object.assign(this.touchState, partial);
  }

  public poll(): FullInputSnapshot {
    const gp = this.readGamepad();

    const leftHeld =
      Boolean(this.cursors?.left.isDown) ||
      Boolean(this.keys.A?.isDown) ||
      gp.left ||
      this.touchState.left;

    const rightHeld =
      Boolean(this.cursors?.right.isDown) ||
      Boolean(this.keys.D?.isDown) ||
      gp.right ||
      this.touchState.right;

    let moveX = 0;
    if (leftHeld && !rightHeld) moveX = -1;
    else if (rightHeld && !leftHeld) moveX = 1;

    const jumpHeld =
      Boolean(this.cursors?.up.isDown) ||
      Boolean(this.keys.W?.isDown) ||
      Boolean(this.keys.SPACE?.isDown) ||
      gp.jump ||
      this.touchState.jump;

    const boofHeld =
      Boolean(this.keys.Z?.isDown) ||
      Boolean(this.keys.J?.isDown) ||
      Boolean(this.keys.F?.isDown) ||
      gp.boof ||
      this.touchState.boof;

    const zoomiesHeld =
      Boolean(this.keys.SHIFT?.isDown) ||
      Boolean(this.keys.X?.isDown) ||
      Boolean(this.keys.K?.isDown) ||
      gp.zoomies ||
      this.touchState.zoomies;

    const pauseHeld =
      Boolean(this.keys.ESC?.isDown) ||
      Boolean(this.keys.P?.isDown) ||
      gp.pause;

    const musicMuteHeld = Boolean(this.keys.M?.isDown);
    const sfxMuteHeld = Boolean(this.keys.N?.isDown);

    const musicMutePressed = this.latchedMusicMute || (musicMuteHeld && !this.prevMusicMuteHeld);
    const sfxMutePressed = this.latchedSfxMute || (sfxMuteHeld && !this.prevSfxMuteHeld);

    const downHeld =
      Boolean(this.cursors?.down.isDown) ||
      Boolean(this.keys.S?.isDown) ||
      Boolean(this.touchState.down);

    const snapshot: FullInputSnapshot = {
      moveX,
      downHeld,
      jumpHeld: jumpHeld || this.latchedJump,
      jumpPressed: this.latchedJump || (jumpHeld && !this.prevJumpHeld),
      boofPressed: this.latchedBoof || (boofHeld && !this.prevBoofHeld),
      zoomiesPressed: this.latchedZoomies || (zoomiesHeld && !this.prevZoomiesHeld),
      pausePressed: this.latchedPause || (pauseHeld && !this.prevPauseHeld),
      mutePressed: musicMutePressed,
      musicMutePressed,
      sfxMutePressed,
    };

    this.latchedJump = false;
    this.latchedBoof = false;
    this.latchedZoomies = false;
    this.latchedPause = false;
    this.latchedMusicMute = false;
    this.latchedSfxMute = false;

    this.prevJumpHeld = jumpHeld;
    this.prevBoofHeld = boofHeld;
    this.prevZoomiesHeld = zoomiesHeld;
    this.prevPauseHeld = pauseHeld;
    this.prevMusicMuteHeld = musicMuteHeld;
    this.prevSfxMuteHeld = sfxMuteHeld;

    return snapshot;
  }

  private readGamepad(): {
    left: boolean;
    right: boolean;
    jump: boolean;
    boof: boolean;
    zoomies: boolean;
    pause: boolean;
  } {
    const empty = {
      left: false,
      right: false,
      jump: false,
      boof: false,
      zoomies: false,
      pause: false,
    };

    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      return empty;
    }

    const pads = navigator.getGamepads();
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return empty;

    const axisX = pad.axes[0] ?? 0;
    return {
      left: axisX < -0.35 || Boolean(pad.buttons[14]?.pressed),
      right: axisX > 0.35 || Boolean(pad.buttons[15]?.pressed),
      jump: Boolean(pad.buttons[0]?.pressed),
      boof: Boolean(pad.buttons[2]?.pressed),
      zoomies: Boolean(pad.buttons[1]?.pressed) || Boolean(pad.buttons[7]?.pressed),
      pause: Boolean(pad.buttons[9]?.pressed),
    };
  }
}
