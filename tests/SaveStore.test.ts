import { describe, expect, it } from 'vitest';
import { SaveStore, type StorageLike } from '../src/game/systems/SaveStore';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

describe('SaveStore persistence', () => {
  it('tracks unlocked worlds, best score, deduplicated diamonds, and mute preference', () => {
    const mem = createMemoryStorage();
    const store = new SaveStore(mem);

    expect(store.get().unlockedLevel).toBe(1);
    expect(store.get().diamondsFoundIds).toEqual([]);

    store.recordLevelClear(1, 5200, ['l1-d1', 'l1-d2']);
    expect(store.get().unlockedLevel).toBe(2);
    expect(store.get().bestScore).toBe(5200);
    expect(store.get().diamondsFoundIds).toEqual(['l1-d1', 'l1-d2']);

    store.recordLevelClear(2, 4100, ['l1-d2', 'l2-d1']);
    expect(store.get().unlockedLevel).toBe(3);
    expect(store.get().bestScore).toBe(5200); // Keeps highest score
    expect(store.get().diamondsFoundIds).toEqual(['l1-d1', 'l1-d2', 'l2-d1']);

    store.setMuted(true);

    // Reload from same backing storage
    const reloaded = new SaveStore(mem);
    expect(reloaded.get().unlockedLevel).toBe(3);
    expect(reloaded.get().muted).toBe(true);
    expect(reloaded.get().musicMuted).toBe(true);
    expect(reloaded.get().sfxMuted).toBe(true);
    expect(reloaded.get().diamondsFoundIds.length).toBe(3);

    // Independent Music vs SFX persistence
    reloaded.setMusicMuted(false);
    const reloadedMixed = new SaveStore(mem);
    expect(reloadedMixed.get().musicMuted).toBe(false);
    expect(reloadedMixed.get().sfxMuted).toBe(true);
    expect(reloadedMixed.get().muted).toBe(false);

    // Mastery badges (No-Damage & Speed Clear) persist cleanly
    reloadedMixed.recordLevelClear(4, 9800, ['l4-d1'], { noDamage: true, speedClear: true });
    const reloadedMastery = new SaveStore(mem);
    expect(reloadedMastery.get().noDamageLevels).toContain(4);
    expect(reloadedMastery.get().speedClearLevels).toContain(4);

    // Mobile ergonomics presets default cleanly & persist across reloads
    expect(reloadedMastery.get().touchOpacity).toBe('ghost');
    expect(reloadedMastery.get().touchSize).toBe('comfortable');
    expect(reloadedMastery.get().touchHaptics).toBe(true);

    reloadedMastery.setTouchOpacity('balanced');
    reloadedMastery.setTouchSize('large');
    reloadedMastery.setTouchHaptics(false);
    const reloadedTouch = new SaveStore(mem);
    expect(reloadedTouch.get().touchOpacity).toBe('balanced');
    expect(reloadedTouch.get().touchSize).toBe('large');
    expect(reloadedTouch.get().touchHaptics).toBe(false);

    // Filters legacy pre-20-level diamond IDs so Title total always matches Level Select
    mem.setItem(
      'sossus-adventure-save-v1',
      JSON.stringify({
        unlockedLevel: 5,
        diamondsFoundIds: ['pine-d1', 'l1-d1', 'l1-d1', 'l20-d3', 'old-bonus'],
      }),
    );
    const cleaned = new SaveStore(mem);
    expect(cleaned.get().diamondsFoundIds).toEqual(['l1-d1', 'l20-d3']);
  });
});
