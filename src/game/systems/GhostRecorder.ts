export interface GhostSample {
  t: number; // ms since level start
  x: number;
  y: number;
  flipX: boolean;
}

export interface GhostRecording {
  clearMs: number;
  samples: GhostSample[];
}

const GHOST_STORAGE_PREFIX = 'sossus-adventure-ghost-v1-';
const SAMPLE_INTERVAL_MS = 120;
const MAX_SAMPLES = 550; // ~66 seconds cap (well within localStorage limits)

/**
 * Lightweight local speedrun recorder for "Ghost Sõssu" replay.
 * Records sparse position samples during a run and saves only the player's
 * personal-best clear time per level.
 */
export class GhostRecorder {
  private samples: GhostSample[] = [];
  private nextSampleMs = 0;

  public reset(): void {
    this.samples = [];
    this.nextSampleMs = 0;
  }

  public record(elapsedMs: number, x: number, y: number, flipX: boolean): void {
    if (elapsedMs < this.nextSampleMs || this.samples.length >= MAX_SAMPLES) return;
    this.samples.push({
      t: Math.round(elapsedMs),
      x: Math.round(x),
      y: Math.round(y),
      flipX,
    });
    this.nextSampleMs = elapsedMs + SAMPLE_INTERVAL_MS;
  }

  public buildRecording(clearMs: number): GhostRecording {
    return {
      clearMs: Math.round(clearMs),
      samples: [...this.samples],
    };
  }
}

/**
 * Interpolates a Ghost Sõssu position at the given elapsed timestamp.
 */
export function sampleGhostAt(
  recording: GhostRecording | null,
  elapsedMs: number,
): { x: number; y: number; flipX: boolean } | null {
  if (!recording || recording.samples.length === 0) return null;
  const list = recording.samples;
  if (elapsedMs <= list[0].t) {
    return { x: list[0].x, y: list[0].y, flipX: list[0].flipX };
  }
  const last = list[list.length - 1];
  if (elapsedMs >= last.t) {
    return null; // Ghost finished!
  }

  // Binary search for surrounding samples
  let lo = 0;
  let hi = list.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].t <= elapsedMs) lo = mid;
    else hi = mid;
  }
  const a = list[lo];
  const b = list[hi];
  const span = Math.max(1, b.t - a.t);
  const alpha = (elapsedMs - a.t) / span;
  return {
    x: a.x + (b.x - a.x) * alpha,
    y: a.y + (b.y - a.y) * alpha,
    flipX: alpha < 0.5 ? a.flipX : b.flipX,
  };
}

export function loadBestGhost(levelIndex: number): GhostRecording | null {
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) return null;
  try {
    const raw = globalThis.localStorage.getItem(`${GHOST_STORAGE_PREFIX}${levelIndex}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GhostRecording>;
    if (
      typeof parsed.clearMs !== 'number' ||
      !Array.isArray(parsed.samples) ||
      parsed.samples.length === 0
    ) {
      return null;
    }
    return { clearMs: parsed.clearMs, samples: parsed.samples };
  } catch {
    return null;
  }
}

export function saveBestGhostIfFaster(levelIndex: number, recording: GhostRecording): boolean {
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) return false;
  if (recording.samples.length < 2) return false;
  try {
    const existing = loadBestGhost(levelIndex);
    if (existing && existing.clearMs <= recording.clearMs) {
      return false;
    }
    globalThis.localStorage.setItem(
      `${GHOST_STORAGE_PREFIX}${levelIndex}`,
      JSON.stringify(recording),
    );
    return true;
  } catch {
    return false;
  }
}
