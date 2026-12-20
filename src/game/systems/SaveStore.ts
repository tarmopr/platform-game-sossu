import type { OutfitId } from './Wardrobe';

export type TouchOpacityPreset = 'ghost' | 'balanced' | 'bold';
export type TouchSizePreset = 'compact' | 'comfortable' | 'large';

export interface SaveData {
  unlockedLevel: number;
  bestScore: number;
  diamondsFoundIds: string[];
  noDamageLevels: number[];
  speedClearLevels: number[];
  muted: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  touchControlsForced: boolean;
  touchOpacity: TouchOpacityPreset;
  touchSize: TouchSizePreset;
  touchHaptics: boolean;
  touchDownButton: boolean;
  selectedOutfit: OutfitId;
  reduceShake: boolean;
  assistMode: boolean;
  ghostEnabled: boolean;
}

const STORAGE_KEY = 'sossus-adventure-save-v1';
const MAX_CAMPAIGN_LEVELS = 20;

const DEFAULT_SAVE: SaveData = {
  unlockedLevel: 1,
  bestScore: 0,
  diamondsFoundIds: [],
  noDamageLevels: [],
  speedClearLevels: [],
  muted: false,
  musicMuted: false,
  sfxMuted: false,
  musicVolume: 1,
  sfxVolume: 1,
  touchControlsForced: false,
  touchOpacity: 'ghost',
  touchSize: 'comfortable',
  touchHaptics: true,
  touchDownButton: false,
  selectedOutfit: 'classic',
  reduceShake: false,
  assistMode: false,
  ghostEnabled: true,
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
      noDamageLevels: [...this.cache.noDamageLevels],
      speedClearLevels: [...this.cache.speedClearLevels],
    };
  }

  public recordLevelClear(
    levelIndex: number,
    score: number,
    diamondIds: Iterable<string>,
    mastery?: { noDamage?: boolean; speedClear?: boolean },
  ): SaveData {
    const mergedDiamonds = new Set([
      ...this.cache.diamondsFoundIds,
      ...diamondIds,
    ]);
    const noDamageSet = new Set(this.cache.noDamageLevels);
    if (mastery?.noDamage) noDamageSet.add(levelIndex);
    const speedClearSet = new Set(this.cache.speedClearLevels);
    if (mastery?.speedClear) speedClearSet.add(levelIndex);

    this.cache = {
      ...this.cache,
      unlockedLevel: Math.min(
        MAX_CAMPAIGN_LEVELS,
        Math.max(this.cache.unlockedLevel, levelIndex + 1),
      ),
      bestScore: Math.max(this.cache.bestScore, Math.floor(score)),
      diamondsFoundIds: Array.from(mergedDiamonds),
      noDamageLevels: Array.from(noDamageSet).sort((a, b) => a - b),
      speedClearLevels: Array.from(speedClearSet).sort((a, b) => a - b),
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

  public setTouchOpacity(touchOpacity: TouchOpacityPreset): void {
    this.cache = { ...this.cache, touchOpacity };
    this.persist();
  }

  public setTouchSize(touchSize: TouchSizePreset): void {
    this.cache = { ...this.cache, touchSize };
    this.persist();
  }

  public setTouchHaptics(touchHaptics: boolean): void {
    this.cache = { ...this.cache, touchHaptics };
    this.persist();
  }

  public setTouchDownButton(touchDownButton: boolean): void {
    this.cache = { ...this.cache, touchDownButton };
    this.persist();
  }

  public setMusicVolume(volume: number): void {
    this.cache = { ...this.cache, musicVolume: Math.max(0, Math.min(1, Number(volume.toFixed(2)))) };
    this.persist();
  }

  public setSfxVolume(volume: number): void {
    this.cache = { ...this.cache, sfxVolume: Math.max(0, Math.min(1, Number(volume.toFixed(2)))) };
    this.persist();
  }

  public setSelectedOutfit(selectedOutfit: OutfitId): void {
    this.cache = { ...this.cache, selectedOutfit };
    this.persist();
  }

  public setReduceShake(reduceShake: boolean): void {
    this.cache = { ...this.cache, reduceShake };
    this.persist();
  }

  public setAssistMode(assistMode: boolean): void {
    this.cache = { ...this.cache, assistMode };
    this.persist();
  }

  public setGhostEnabled(ghostEnabled: boolean): void {
    this.cache = { ...this.cache, ghostEnabled };
    this.persist();
  }

  public reset(): void {
    this.cache = {
      ...DEFAULT_SAVE,
      diamondsFoundIds: [],
      noDamageLevels: [],
      speedClearLevels: [],
    };
    this.persist();
  }

  private load(): SaveData {
    if (!this.storage) {
      return {
        ...DEFAULT_SAVE,
        diamondsFoundIds: [],
        noDamageLevels: [],
        speedClearLevels: [],
      };
    }
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          ...DEFAULT_SAVE,
          diamondsFoundIds: [],
          noDamageLevels: [],
          speedClearLevels: [],
        };
      }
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
          ? Array.from(
              new Set(
                parsed.diamondsFoundIds.filter(
                  (v): v is string =>
                    typeof v === 'string' && /^l([1-9]|1[0-9]|20)-/.test(v),
                ),
              ),
            )
          : [],
        noDamageLevels: Array.isArray(parsed.noDamageLevels)
          ? parsed.noDamageLevels.filter((v): v is number => typeof v === 'number')
          : [],
        speedClearLevels: Array.isArray(parsed.speedClearLevels)
          ? parsed.speedClearLevels.filter((v): v is number => typeof v === 'number')
          : [],
        muted: musicMuted && sfxMuted,
        musicMuted,
        sfxMuted,
        touchControlsForced: Boolean(parsed.touchControlsForced),
        touchOpacity:
          parsed.touchOpacity === 'ghost' ||
          parsed.touchOpacity === 'balanced' ||
          parsed.touchOpacity === 'bold'
            ? parsed.touchOpacity
            : 'ghost',
        touchSize:
          parsed.touchSize === 'compact' ||
          parsed.touchSize === 'comfortable' ||
          parsed.touchSize === 'large'
            ? parsed.touchSize
            : 'comfortable',
        touchHaptics:
          typeof parsed.touchHaptics === 'boolean' ? parsed.touchHaptics : true,
        touchDownButton: Boolean(parsed.touchDownButton),
        musicVolume:
          typeof parsed.musicVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.musicVolume))
            : 1,
        sfxVolume:
          typeof parsed.sfxVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.sfxVolume))
            : 1,
        selectedOutfit:
          parsed.selectedOutfit === 'classic' ||
          parsed.selectedOutfit === 'flower-crown' ||
          parsed.selectedOutfit === 'red-scarf' ||
          parsed.selectedOutfit === 'detective' ||
          parsed.selectedOutfit === 'star-halo'
            ? parsed.selectedOutfit
            : 'classic',
        reduceShake: Boolean(parsed.reduceShake),
        assistMode: Boolean(parsed.assistMode),
        ghostEnabled:
          typeof parsed.ghostEnabled === 'boolean' ? parsed.ghostEnabled : true,
      };
    } catch {
      return {
        ...DEFAULT_SAVE,
        diamondsFoundIds: [],
        noDamageLevels: [],
        speedClearLevels: [],
      };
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
