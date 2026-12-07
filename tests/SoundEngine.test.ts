import { describe, expect, it } from 'vitest';
import { soundEngine } from '../src/game/audio/SoundEngine';

describe('SoundEngine independent Music & SFX mute + single-timer safety', () => {
  it('stops BGM timer cleanly when muted and never spawns duplicate timers on re-enable', () => {
    soundEngine.setMuted(false);
    soundEngine.playBgm('forest');
    expect(soundEngine.isMuted()).toBe(false);
    expect(soundEngine.isMusicMuted()).toBe(false);
    expect(soundEngine.isSfxMuted()).toBe(false);
    expect(soundEngine.hasActiveBgmTimer()).toBe(true);

    // Muting all immediately stops the BGM timer
    soundEngine.toggleMute();
    expect(soundEngine.isMuted()).toBe(true);
    expect(soundEngine.isMusicMuted()).toBe(true);
    expect(soundEngine.isSfxMuted()).toBe(true);
    expect(soundEngine.hasActiveBgmTimer()).toBe(false);

    // Calling playBgm while music is muted does not restart timer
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

  it('mutes Music (BGM) and Sound Effects (SFX) completely independently', () => {
    soundEngine.setMuted(false);
    soundEngine.playBgm('courtyard');
    expect(soundEngine.hasActiveBgmTimer()).toBe(true);

    // Mute SFX only -> Music keeps playing!
    soundEngine.toggleSfxMute();
    expect(soundEngine.isSfxMuted()).toBe(true);
    expect(soundEngine.isMusicMuted()).toBe(false);
    expect(soundEngine.isMuted()).toBe(false);
    expect(soundEngine.hasActiveBgmTimer()).toBe(true);

    // Mute Music too -> BGM stops and both are muted
    soundEngine.toggleMusicMute();
    expect(soundEngine.isMusicMuted()).toBe(true);
    expect(soundEngine.isSfxMuted()).toBe(true);
    expect(soundEngine.isMuted()).toBe(true);
    expect(soundEngine.hasActiveBgmTimer()).toBe(false);

    // Re-enable SFX only -> Music stays stopped!
    soundEngine.toggleSfxMute();
    expect(soundEngine.isSfxMuted()).toBe(false);
    expect(soundEngine.isMusicMuted()).toBe(true);
    expect(soundEngine.hasActiveBgmTimer()).toBe(false);

    // Re-enable Music -> BGM timer cleanly resumes
    soundEngine.toggleMusicMute();
    expect(soundEngine.isMusicMuted()).toBe(false);
    expect(soundEngine.hasActiveBgmTimer()).toBe(true);

    soundEngine.stopBgm();
  });
});
