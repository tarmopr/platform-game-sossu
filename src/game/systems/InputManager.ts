import Phaser from 'phaser';
import type { MovementInput } from './MovementController';

export interface VirtualTouchState {
  left: boolean;
  right: boolean;
  jump: boolean;
  boof: boolean;
  zoomies: boolean;
}

export interface FullInputSnapshot extends MovementInput {
  pausePressed: boolean;
  mutePressed: boolean;
}

/**
 * Unified input layer combining Keyboard (Arrows/WASD + Space + Z/J/F + Shift/X/K),
 * HTML5 Gamepad API, and optional Touch Controls (wired in PR #6).
 */
export class InputManager {
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};

  private prevJumpHeld = false;
  private prevBoofHeld = false;
  private prevZoomiesHeld = false;
  private prevPauseHeld = false;
  private prevMuteHeld = false;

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
      };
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

    const muteHeld = Boolean(this.keys.M?.isDown);

    const snapshot: FullInputSnapshot = {
      moveX,
      jumpHeld,
      jumpPressed: jumpHeld && !this.prevJumpHeld,
      boofPressed: boofHeld && !this.prevBoofHeld,
      zoomiesPressed: zoomiesHeld && !this.prevZoomiesHeld,
      pausePressed: pauseHeld && !this.prevPauseHeld,
      mutePressed: muteHeld && !this.prevMuteHeld,
    };

    this.prevJumpHeld = jumpHeld;
    this.prevBoofHeld = boofHeld;
    this.prevZoomiesHeld = zoomiesHeld;
    this.prevPauseHeld = pauseHeld;
    this.prevMuteHeld = muteHeld;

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
      jump: Boolean(pad.buttons[0]?.pressed), // A / Cross
      boof: Boolean(pad.buttons[2]?.pressed), // X / Square
      zoomies: Boolean(pad.buttons[1]?.pressed) || Boolean(pad.buttons[7]?.pressed), // B or RT
      pause: Boolean(pad.buttons[9]?.pressed), // Start
    };
  }
}
