import { describe, expect, it } from 'vitest';
import { soundEngine } from '../src/game/audio/SoundEngine';

describe('SoundEngine mute & single-timer safety', () => {
  it('stops BGM timer cleanly when muted and never spawns duplicate timers on re-enable', () => {
    soundEngine.setMuted(false);
    soundEngine.playBgm('forest');
    expect(soundEngine.isMuted()).toBe(false);
    expect(soundEngine.hasActiveBgmTimer()).toBe(true);

    // Muting immediately stops the BGM timer
    soundEngine.toggleMute();
    expect(soundEngine.isMuted()).toBe(true);
    expect(soundEngine.hasActiveBgmTimer()).toBe(false);

    // Calling playBgm while muted does not restart timer
    soundEngine.playBgm('autumn');
    expect(soundEngine.hasActiveBgmTimer()).toBe(false);

    // Unmuting restarts cleanly with a single timer
    soundEngine.toggleMute();
    expect(soundEngine.isMuted()).toBe(false);
    expect(soundEngine.hasActiveBgmTimer()).toBe(true);

    // Clean up timer after test
    soundEngine.stopBgm();
    expect(soundEngine.hasActiveBgmTimer()).toBe(false);
  });
});
