export interface SaveData {
  unlockedLevel: number;
  bestScore: number;
  diamondsFoundIds: string[];
  muted: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  touchControlsForced: boolean;
}

const STORAGE_KEY = 'sossus-adventure-save-v1';
const MAX_CAMPAIGN_LEVELS = 20;

const DEFAULT_SAVE: SaveData = {
  unlockedLevel: 1,
  bestScore: 0,
  diamondsFoundIds: [],
  muted: false,
  musicMuted: false,
  sfxMuted: false,
  touchControlsForced: false,
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function resolveStorage(custom?: StorageLike): StorageLike | null {
  if (custom) return custom;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    try {
      return globalThis.localStorage;
    } catch {
      return null;
    }
  }
  return null;
}

export class SaveStore {
  private storage: StorageLike | null;
  private cache: SaveData;

  constructor(storage?: StorageLike) {
    this.storage = resolveStorage(storage);
    this.cache = this.load();
  }

  public get(): SaveData {
    return {
      ...this.cache,
      diamondsFoundIds: [...this.cache.diamondsFoundIds],
    };
  }

  public recordLevelClear(
    levelIndex: number,
    score: number,
    diamondIds: Iterable<string>,
  ): SaveData {
    const mergedDiamonds = new Set([
      ...this.cache.diamondsFoundIds,
      ...diamondIds,
    ]);
    this.cache = {
      ...this.cache,
      unlockedLevel: Math.min(
        MAX_CAMPAIGN_LEVELS,
        Math.max(this.cache.unlockedLevel, levelIndex + 1),
      ),
      bestScore: Math.max(this.cache.bestScore, Math.floor(score)),
      diamondsFoundIds: Array.from(mergedDiamonds),
    };
    this.persist();
    return this.get();
  }

  public setMuted(muted: boolean): void {
    this.cache = { ...this.cache, muted, musicMuted: muted, sfxMuted: muted };
    this.persist();
  }

  public setMusicMuted(musicMuted: boolean): void {
    this.cache = {
      ...this.cache,
      musicMuted,
      muted: musicMuted && this.cache.sfxMuted,
    };
    this.persist();
  }

  public setSfxMuted(sfxMuted: boolean): void {
    this.cache = {
      ...this.cache,
      sfxMuted,
      muted: this.cache.musicMuted && sfxMuted,
    };
    this.persist();
  }

  public setTouchControlsForced(enabled: boolean): void {
    this.cache = { ...this.cache, touchControlsForced: enabled };
    this.persist();
  }

  public reset(): void {
    this.cache = { ...DEFAULT_SAVE, diamondsFoundIds: [] };
    this.persist();
  }

  private load(): SaveData {
    if (!this.storage) return { ...DEFAULT_SAVE, diamondsFoundIds: [] };
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE, diamondsFoundIds: [] };
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const legacyMuted = Boolean(parsed.muted);
      const musicMuted =
        typeof parsed.musicMuted === 'boolean' ? parsed.musicMuted : legacyMuted;
      const sfxMuted =
        typeof parsed.sfxMuted === 'boolean' ? parsed.sfxMuted : legacyMuted;
      return {
        unlockedLevel:
          typeof parsed.unlockedLevel === 'number'
            ? Math.max(1, Math.min(MAX_CAMPAIGN_LEVELS, parsed.unlockedLevel))
            : 1,
        bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, parsed.bestScore) : 0,
        diamondsFoundIds: Array.isArray(parsed.diamondsFoundIds)
          ? parsed.diamondsFoundIds.filter((v): v is string => typeof v === 'string')
          : [],
        muted: musicMuted && sfxMuted,
        musicMuted,
        sfxMuted,
        touchControlsForced: Boolean(parsed.touchControlsForced),
      };
    } catch {
      return { ...DEFAULT_SAVE, diamondsFoundIds: [] };
    }
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.cache));
    } catch {
      // Ignore quota / privacy mode errors
    }
  }
}

export const saveStore = new SaveStore();
