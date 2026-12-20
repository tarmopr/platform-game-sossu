import { describe, expect, it } from 'vitest';
import { GhostRecorder, sampleGhostAt } from '../src/game/systems/GhostRecorder';
import { getNextUnlockedOutfit, isOutfitUnlocked } from '../src/game/systems/Wardrobe';

describe('v3.0 Cozy Wardrobe & Ghost Sõssu Replay', () => {
  it('unlocks Cozy Wardrobe outfits from diamonds and mastery badges', () => {
    const fresh = { diamondsFoundIds: [], noDamageLevels: [], speedClearLevels: [] };
    expect(isOutfitUnlocked('classic', fresh)).toBe(true);
    expect(isOutfitUnlocked('flower-crown', fresh)).toBe(false);
    expect(isOutfitUnlocked('red-scarf', fresh)).toBe(false);
    expect(isOutfitUnlocked('detective', fresh)).toBe(false);
    expect(isOutfitUnlocked('star-halo', fresh)).toBe(false);
    expect(getNextUnlockedOutfit('classic', fresh)).toBe('classic');

    const progress = {
      diamondsFoundIds: Array.from({ length: 12 }, (_, i) => `l1-d${i}`),
      noDamageLevels: [1],
      speedClearLevels: [],
    };
    expect(isOutfitUnlocked('flower-crown', progress)).toBe(true);
    expect(isOutfitUnlocked('red-scarf', progress)).toBe(true);
    expect(isOutfitUnlocked('detective', progress)).toBe(true);
    expect(isOutfitUnlocked('star-halo', progress)).toBe(false);

    expect(getNextUnlockedOutfit('classic', progress)).toBe('flower-crown');
    expect(getNextUnlockedOutfit('flower-crown', progress)).toBe('red-scarf');
    expect(getNextUnlockedOutfit('red-scarf', progress)).toBe('detective');
    expect(getNextUnlockedOutfit('detective', progress)).toBe('classic');

    const speedMaster = { diamondsFoundIds: [], noDamageLevels: [], speedClearLevels: [1, 2, 3] };
    expect(isOutfitUnlocked('star-halo', speedMaster)).toBe(true);
  });

  it('records sparse Ghost Sõssu samples and interpolates smoothly between frames', () => {
    const rec = new GhostRecorder();
    rec.record(0, 100, 200, false);
    rec.record(50, 120, 200, false); // Skipped (within 120ms sample interval)
    rec.record(120, 160, 180, false);
    rec.record(240, 220, 200, true);

    const recording = rec.buildRecording(300);
    expect(recording.samples.length).toBe(3);

    expect(sampleGhostAt(recording, 0)).toEqual({ x: 100, y: 200, flipX: false });
    const mid = sampleGhostAt(recording, 60);
    expect(mid?.x).toBe(130);
    expect(mid?.y).toBe(190);
    expect(mid?.flipX).toBe(false);

    expect(sampleGhostAt(recording, 250)).toBeNull();
  });
});
