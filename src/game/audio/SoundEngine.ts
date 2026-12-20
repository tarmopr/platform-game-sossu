import { saveStore } from '../systems/SaveStore';

export type BgmTrack =
  | 'title'
  | 'forest'
  | 'courtyard'
  | 'autumn'
  | 'bog'
  | 'living'
  | 'winter'
  | 'victory';

interface SongDef {
  tempoMs: number;
  melody: number[];
  harmony: number[];
  bass: number[];
  percussion: number[]; // 0 = none, 1 = soft hi-hat, 2 = soft snare/clap
}

// Note frequency helpers (Hz)
const R = 0;
const C3 = 130.8, D3 = 146.8, E3 = 164.8, F3 = 174.6, G3 = 196.0, A3 = 220.0, B3 = 246.9;
const C4 = 261.6, D4 = 293.7, E4 = 329.6, F4 = 349.2, Fs4 = 370.0, G4 = 392.0, A4 = 440.0, Bb4 = 466.2, B4 = 493.9;
const C5 = 523.3, D5 = 587.3, E5 = 659.3, F5 = 698.5, Fs5 = 740.0, G5 = 784.0, A5 = 880.0, B5 = 987.8;
const C6 = 1046.5;

/**
 * Rich, multi-section 64–96 step (~16–22 seconds per full cycle!) chiptune tracks
 * with A -> A' -> B -> Bridge musical phrasing, harmony, walking bass, and soft percussion.
 */
const TRACK_SONGS: Record<BgmTrack, SongDef> = {
  // Bright, warm adventure theme (64 steps ≈ 16s loop)
  title: {
    tempoMs: 250,
    melody: [
      // Section A (16)
      C5, R, E5, G5, A5, R, G5, E5, F5, R, E5, D5, E5, R, C5, R,
      // Section A' (16)
      C5, R, E5, G5, C6, R, B5, A5, G5, R, F5, E5, D5, R, G4, R,
      // Section B — playful lift (16)
      A5, R, G5, F5, E5, R, G5, C5, D5, E5, F5, A5, G5, R, R, R,
      // Bridge & Resolve (16)
      E5, F5, G5, C6, B5, A5, G5, E5, F5, E5, D5, G5, C5, R, R, R,
    ],
    harmony: [
      E4, R, G4, C5, C5, R, B4, G4, A4, R, G4, F4, G4, R, E4, R,
      E4, R, G4, C5, E5, R, D5, C5, B4, R, A4, G4, B4, R, R, R,
      C5, R, B4, A4, G4, R, E4, R, F4, G4, A4, C5, B4, R, G4, R,
      G4, A4, B4, E5, D5, C5, B4, G4, A4, G4, F4, B4, E4, R, R, R,
    ],
    bass: [
      C3, R, G3, R, A3, R, E3, R, F3, R, C3, R, G3, R, C3, R,
      C3, R, G3, R, A3, R, E3, R, G3, R, D3, R, G3, R, B3, R,
      F3, R, C3, R, C3, R, G3, R, D3, R, F3, R, G3, R, D3, G3,
      C3, R, E3, R, F3, R, G3, R, D3, R, G3, R, C3, R, G3, R,
    ],
    percussion: [
      0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 1, 1,
      0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0, 2, 0, 1, 0,
      0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 2, 0, 1, 0, 0, 0,
    ],
  },

  // World 1: Pine Forest Run — upbeat Mario-inspired meadow adventure (96 steps ≈ 18.2s loop!)
  forest: {
    tempoMs: 190,
    melody: [
      // Section A (16)
      E5, R, G5, R, C6, R, A5, G5, E5, G5, A5, R, G5, R, R, R,
      // Section A' (16)
      F5, R, A5, R, G5, E5, C5, D5, E5, R, D5, C5, D5, R, R, R,
      // Section B — soaring mountain melody (16)
      G5, A5, B5, R, C6, R, G5, R, A5, G5, F5, E5, D5, R, G5, R,
      // Section B' (16)
      E5, F5, G5, R, A5, R, F5, R, G5, E5, D5, C5, C5, R, R, R,
      // Section C — playful bouncy Sheltie gallop (16)
      C5, D5, E5, G5, A5, G5, E5, C5, D5, E5, F5, A5, G5, F5, E5, D5,
      // Bridge back to A (16)
      E5, R, G5, A5, B5, A5, G5, E5, F5, E5, D5, G5, C5, R, G4, R,
    ],
    harmony: [
      C5, R, E5, R, E5, R, C5, B4, C5, E5, F5, R, E5, R, R, R,
      A4, R, C5, R, B4, G4, E4, F4, G4, R, F4, E4, G4, R, R, R,
      B4, C5, D5, R, E5, R, B4, R, C5, B4, A4, G4, F4, R, B4, R,
      G4, A4, B4, R, C5, R, A4, R, B4, G4, F4, E4, E4, R, R, R,
      E4, R, G4, C5, C5, R, G4, E4, F4, R, A4, C5, B4, R, G4, F4,
      G4, R, C5, C5, D5, C5, B4, G4, A4, G4, F4, B4, E4, R, R, R,
    ],
    bass: [
      C3, G3, C3, G3, A3, E3, A3, E3, F3, C3, F3, C3, G3, D3, G3, R,
      F3, C3, F3, C3, C3, G3, C3, E3, G3, D3, G3, D3, G3, B3, G3, R,
      G3, D3, G3, D3, C3, G3, E3, C3, F3, C3, F3, A3, G3, D3, G3, R,
      C3, G3, C3, G3, F3, C3, F3, C3, G3, D3, G3, B3, C3, G3, C3, R,
      A3, E3, A3, E3, C3, G3, C3, G3, F3, C3, F3, C3, G3, D3, G3, D3,
      C3, G3, E3, C3, G3, D3, G3, B3, F3, C3, G3, D3, C3, G3, C3, R,
    ],
    percussion: [
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 0,
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 2, 1, 0,
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1,
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 0, 1, 0,
      1, 0, 2, 1, 1, 0, 2, 1, 1, 0, 2, 1, 1, 0, 2, 2,
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 0, 2, 0, 0, 0,
    ],
  },

  // Summer Courtyard — sunny golden-hour backyard bounce melody (64 steps ≈ 12.2s loop)
  courtyard: {
    tempoMs: 185,
    melody: [
      G5, R, E5, G5, A5, R, G5, E5, D5, E5, G5, A5, B5, R, G5, R,
      C6, R, B5, A5, G5, R, E5, D5, E5, G5, A5, G5, E5, R, R, R,
      A5, R, G5, E5, F5, R, A5, G5, E5, D5, C5, E5, G5, R, B5, R,
      C6, B5, A5, G5, E5, G5, A5, B5, C6, R, G5, E5, C5, R, R, R,
    ],
    harmony: [
      E5, R, C5, E5, F5, R, E5, C5, B4, C5, E5, F5, G5, R, D5, R,
      E5, R, G5, F5, E5, R, C5, B4, C5, E5, F5, E5, C5, R, R, R,
      F5, R, E5, C5, D5, R, F5, E5, C5, B4, A4, C5, E5, R, G5, R,
      E5, G5, F5, E5, C5, E5, F5, G5, E5, R, E5, C5, G4, R, R, R,
    ],
    bass: [
      C3, G3, C3, G3, F3, C3, C3, G3, G3, D3, G3, D3, G3, B3, G3, R,
      A3, E3, F3, C3, C3, G3, G3, D3, C3, G3, F3, C3, C3, G3, C3, R,
      F3, C3, C3, G3, D3, A3, G3, D3, A3, E3, A3, E3, G3, D3, G3, R,
      C3, G3, F3, C3, C3, G3, G3, D3, C3, G3, E3, G3, C3, R, R, R,
    ],
    percussion: [
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 2, 1, 0,
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 0, 1, 0,
      1, 0, 2, 1, 1, 0, 2, 1, 0, 1, 2, 1, 0, 1, 2, 0,
      0, 1, 2, 1, 0, 1, 2, 1, 2, 0, 1, 0, 2, 0, 0, 0,
    ],
  },

  // Twilight Pine Bog — atmospheric Estonian raba boardwalk dusk pentatonic melody (64 steps ≈ 14.4s loop)
  bog: {
    tempoMs: 225,
    melody: [
      E5, R, G5, R, A5, G5, E5, D5, E5, R, B4, R, D5, R, R, R,
      E5, R, G5, A5, B5, R, A5, G5, Fs5, R, E5, D5, E5, R, R, R,
      G5, R, A5, B5, D5, R, E5, G5, A5, G5, Fs5, E5, D5, R, B4, R,
      E5, Fs5, G5, A5, B5, A5, G5, Fs5, E5, R, D5, B4, E5, R, R, R,
    ],
    harmony: [
      B4, R, D5, R, E5, D5, B4, A4, B4, R, G4, R, A4, R, R, R,
      B4, R, D5, E5, G5, R, E5, D5, D5, R, B4, A4, B4, R, R, R,
      D5, R, E5, G5, A4, R, B4, D5, E5, D5, D5, B4, A4, R, G4, R,
      B4, D5, E5, E5, G5, E5, D5, D5, B4, R, A4, G4, B4, R, R, R,
    ],
    bass: [
      E3, R, B3, R, A3, R, E3, R, G3, R, D3, R, A3, R, B3, R,
      E3, R, B3, R, G3, R, D3, R, D3, R, A3, R, E3, R, B3, R,
      C3, R, G3, R, D3, R, A3, R, A3, R, B3, R, G3, R, D3, R,
      C3, R, D3, R, G3, R, B3, R, E3, R, B3, R, E3, R, R, R,
    ],
    percussion: [
      0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 1, 0, 0, 0,
      0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 2, 0, 0, 0,
    ],
  },

  // World 2: Submerged in Leaves — breezy golden-autumn groove (96 steps ≈ 19.7s loop!)
  autumn: {
    tempoMs: 205,
    melody: [
      // Section A — crisp autumn bounce (16)
      A4, R, C5, E5, G5, R, E5, D5, C5, D5, E5, R, D5, R, R, R,
      // Section A' (16)
      A4, R, C5, E5, A5, R, G5, E5, F5, E5, D5, C5, E5, R, R, R,
      // Section B — swirling falling leaves (16)
      F5, R, A5, G5, E5, R, G5, F5, D5, E5, F5, G5, E5, R, C5, R,
      // Section B' (16)
      D5, R, F5, E5, C5, D5, E5, G5, A5, G5, E5, D5, C5, R, R, R,
      // Section C — sunlit canopy ridge (16)
      E5, G5, A5, R, B5, A5, G5, E5, F5, A5, G5, F5, E5, D5, C5, R,
      // Bridge back to A (16)
      D5, E5, F5, A5, G5, F5, E5, D5, C5, B4, A4, C5, E5, R, R, R,
    ],
    harmony: [
      E4, R, A4, C5, B4, R, C5, B4, A4, B4, C5, R, B4, R, R, R,
      E4, R, A4, C5, C5, R, B4, C5, A4, G4, F4, E4, B4, R, R, R,
      A4, R, C5, B4, G4, R, B4, A4, F4, G4, A4, B4, G4, R, E4, R,
      F4, R, A4, G4, E4, F4, G4, B4, C5, B4, G4, F4, E4, R, R, R,
      C5, B4, C5, R, D5, C5, B4, G4, A4, C5, B4, A4, G4, F4, E4, R,
      F4, G4, A4, C5, B4, A4, G4, F4, E4, D4, C4, E4, B4, R, R, R,
    ],
    bass: [
      A3, R, E3, A3, G3, R, D3, G3, F3, R, C3, F3, E3, R, B3, R,
      A3, R, E3, A3, F3, R, C3, F3, D3, R, F3, R, E3, B3, E3, R,
      F3, R, C3, F3, C3, R, G3, C3, D3, R, A3, D3, C3, R, G3, R,
      D3, R, A3, D3, A3, R, E3, A3, F3, R, G3, R, C3, G3, C3, R,
      A3, E3, A3, R, G3, D3, G3, R, F3, C3, F3, R, C3, G3, C3, R,
      D3, R, F3, R, G3, R, E3, R, A3, E3, A3, C3, E3, R, R, R,
    ],
    percussion: [
      0, 1, 0, 1, 2, 0, 1, 0, 0, 1, 0, 1, 2, 0, 1, 0,
      0, 1, 0, 1, 2, 0, 1, 0, 0, 1, 2, 0, 1, 0, 1, 0,
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 0,
      0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 0, 0, 0,
      1, 0, 2, 0, 1, 0, 2, 1, 1, 0, 2, 0, 1, 0, 2, 0,
      0, 1, 0, 1, 2, 0, 1, 0, 0, 1, 2, 0, 1, 0, 0, 0,
    ],
  },

  // World 3: Living Room & The Sinking Carpet — playful cozy jazzy-retro groove (96 steps ≈ 19.2s loop!)
  living: {
    tempoMs: 200,
    melody: [
      // Section A — tip-toe cozy carpet bounce (16)
      G4, R, B4, D5, G5, R, Fs5, G5, E5, R, D5, B4, C5, R, A4, R,
      // Section A' (16)
      G4, R, B4, D5, A5, R, G5, Fs5, G5, E5, D5, B4, D5, R, R, R,
      // Section B — bouncy sofa cushions & TV glow (16)
      E5, R, G5, A5, B5, R, A5, G5, Fs5, G5, A5, Fs5, G5, R, D5, R,
      // Section B' (16)
      C5, R, E5, G5, Fs5, R, E5, D5, E5, D5, B4, A4, G4, R, R, R,
      // Section C — playful Robo-Vac chase motif (16)
      D5, E5, Fs5, G5, A5, G5, Fs5, E5, D5, C5, B4, D5, G5, R, Bb4, R,
      // Bridge back to A (16)
      B4, D5, G5, B5, A5, G5, Fs5, E5, D5, C5, B4, A4, G4, R, R, R,
    ],
    harmony: [
      B4, R, D5, G4, B4, R, A4, B4, G4, R, F4, G4, E4, R, Fs4, R,
      B4, R, D5, G4, C5, R, B4, A4, B4, G4, F4, G4, A4, R, R, R,
      G4, R, B4, C5, D5, R, C5, B4, A4, B4, C5, A4, B4, R, G4, R,
      E4, R, G4, B4, A4, R, G4, Fs4, G4, Fs4, D4, C4, B4, R, R, R,
      Fs4, G4, A4, B4, C5, B4, A4, G4, Fs4, E4, D4, Fs4, B4, R, R, R,
      D4, G4, B4, D5, C5, B4, A4, G4, Fs4, E4, D4, C4, B4, R, R, R,
    ],
    bass: [
      G3, R, D3, R, G3, R, B3, R, C3, R, G3, R, D3, R, Fs4 / 2, R,
      G3, R, D3, R, C3, R, D3, R, G3, R, E3, R, D3, A3, D3, R,
      E3, R, B3, R, G3, R, E3, R, D3, R, A3, R, G3, R, B3, R,
      C3, R, G3, R, D3, R, A3, R, C3, R, D3, R, G3, D3, G3, R,
      D3, A3, D3, R, C3, G3, C3, R, D3, A3, D3, R, G3, D3, G3, R,
      G3, R, B3, R, C3, R, D3, R, D3, R, Fs4 / 2, R, G3, D3, G3, R,
    ],
    percussion: [
      0, 0, 1, 0, 2, 0, 1, 1, 0, 0, 1, 0, 2, 0, 1, 0,
      0, 0, 1, 0, 2, 0, 1, 0, 0, 1, 2, 0, 1, 0, 0, 0,
      0, 1, 2, 0, 1, 0, 2, 1, 0, 1, 2, 0, 1, 0, 2, 0,
      0, 1, 2, 0, 1, 0, 2, 1, 0, 1, 2, 0, 1, 0, 0, 0,
      1, 0, 2, 1, 1, 0, 2, 1, 1, 0, 2, 1, 2, 0, 1, 0,
      0, 1, 0, 1, 2, 0, 1, 0, 0, 1, 2, 0, 1, 0, 0, 0,
    ],
  },

  // World 4: Christmas Snowdrift — joyful Nordic sleigh-bell & celesta holiday adventure (96 steps ≈ 18.7s loop!)
  winter: {
    tempoMs: 195,
    melody: [
      // Section A — crisp sparkling sleigh-bell motif (16)
      E5, E5, E5, R, E5, E5, E5, R, E5, G5, C5, D5, E5, R, R, R,
      // Section A' — festive winter bounce (16)
      F5, F5, F5, F5, F5, E5, E5, E5, E5, D5, D5, E5, D5, R, G5, R,
      // Section B — soaring Aurora Borealis celesta melody (16)
      G5, A5, B5, C6, B5, A5, G5, E5, F5, G5, A5, G5, F5, E5, D5, R,
      // Section B' — warm cozy cottage glow (16)
      C5, E5, G5, C6, A5, G5, F5, E5, D5, F5, A5, G5, E5, R, R, R,
      // Section C — playful snowdrift Sheltie romp (16)
      E5, G5, A5, G5, C6, B5, A5, G5, F5, A5, G5, F5, E5, D5, C5, D5,
      // Bridge & Resolve (16)
      E5, F5, G5, C6, B5, A5, G5, E5, F5, D5, B4, G5, C5, R, R, R,
    ],
    harmony: [
      C5, R, G4, R, C5, R, G4, R, C5, E5, G4, B4, C5, R, R, R,
      A4, R, C5, R, A4, G4, C5, R, B4, G4, A4, B4, B4, R, D5, R,
      E5, F5, G5, E5, D5, C5, B4, C5, A4, B4, C5, B4, A4, G4, F4, R,
      E4, G4, C5, E5, C5, B4, A4, G4, F4, A4, C5, B4, G4, R, R, R,
      C5, E5, F5, E5, E5, D5, C5, B4, A4, C5, B4, A4, G4, F4, E4, F4,
      G4, A4, B4, E5, D5, C5, B4, G4, A4, F4, D4, B4, E4, R, R, R,
    ],
    bass: [
      C3, G3, C3, G3, C3, G3, C3, G3, C3, E3, G3, B3, C3, G3, C3, R,
      F3, C3, F3, C3, C3, G3, C3, G3, D3, A3, G3, D3, G3, B3, G3, R,
      C3, G3, E3, C3, A3, E3, G3, C3, F3, C3, D3, A3, G3, D3, G3, R,
      C3, G3, C3, E3, F3, C3, F3, C3, D3, A3, G3, D3, C3, G3, C3, R,
      C3, G3, A3, E3, F3, C3, G3, D3, F3, C3, G3, D3, C3, G3, A3, G3,
      C3, E3, G3, C3, F3, C3, G3, E3, D3, G3, B3, D3, C3, G3, C3, R,
    ],
    percussion: [
      1, 1, 2, 1, 1, 1, 2, 1, 1, 0, 2, 1, 1, 1, 2, 0,
      1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 0, 2, 1,
      1, 0, 2, 1, 1, 0, 2, 1, 1, 0, 2, 1, 1, 0, 2, 0,
      1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 2, 0, 1, 0,
      1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1,
      1, 0, 2, 1, 1, 0, 2, 1, 1, 1, 2, 0, 2, 0, 0, 0,
    ],
  },

  // Victory Lullaby — warm, dreamy sleepy-pup music box (64 steps ≈ 18s loop)
  victory: {
    tempoMs: 280,
    melody: [
      C5, R, E5, R, G5, R, E5, R, A5, R, G5, R, E5, R, R, R,
      F5, R, A5, R, G5, R, E5, R, D5, R, E5, R, C5, R, R, R,
      E5, R, G5, R, C6, R, B5, R, A5, R, G5, R, F5, R, E5, R,
      D5, R, F5, R, E5, R, D5, R, C5, R, G4, R, C5, R, R, R,
    ],
    harmony: [
      E4, R, G4, R, C5, R, G4, R, C5, R, B4, R, G4, R, R, R,
      A4, R, C5, R, B4, R, G4, R, F4, R, G4, R, E4, R, R, R,
      G4, R, B4, R, E5, R, D5, R, C5, R, B4, R, A4, R, G4, R,
      F4, R, A4, R, G4, R, F4, R, E4, R, R, R, E4, R, R, R,
    ],
    bass: [
      C3, R, R, R, G3, R, R, R, A3, R, R, R, E3, R, R, R,
      F3, R, R, R, C3, R, R, R, G3, R, R, R, C3, R, R, R,
      C3, R, R, R, E3, R, R, R, F3, R, R, R, C3, R, R, R,
      D3, R, R, R, G3, R, R, R, C3, R, G3, R, C3, R, R, R,
    ],
    percussion: new Array(64).fill(0),
  },
};

/**
 * Zero-dependency Web Audio API retro-modern SFX & multi-section chiptune BGM synthesizer.
 * Features Sõssu's signature high-pitched bright European Sheltie bark ("yip-boof!"),
 * friendly dog chimes, cat/crow reactions, double-jump flutter, and long 64-96 step soundtracks.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicMuted: boolean = saveStore.get().musicMuted;
  private sfxMuted: boolean = saveStore.get().sfxMuted;
  private musicVolume: number = saveStore.get().musicVolume;
  private sfxVolume: number = saveStore.get().sfxVolume;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private currentTrack: BgmTrack | null = null;
  private stepIndex = 0;

  public isMuted(): boolean {
    return this.musicMuted && this.sfxMuted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    saveStore.setMusicVolume(this.musicVolume);
    this.applyChannelGains();
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    saveStore.setSfxVolume(this.sfxVolume);
    this.applyChannelGains();
  }

  public hasActiveBgmTimer(): boolean {
    return this.bgmTimer !== null;
  }

  public setMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.sfxMuted = muted;
    saveStore.setMuted(muted);
    this.applyChannelGains();
    if (muted) {
      this.stopBgmTimer();
    } else if (this.currentTrack) {
      this.unlock();
      this.startBgmLoop(this.currentTrack);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted());
    return this.isMuted();
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    saveStore.setMusicMuted(muted);
    this.applyChannelGains();
    if (muted) {
      this.stopBgmTimer();
    } else if (this.currentTrack) {
      this.unlock();
      this.startBgmLoop(this.currentTrack);
    }
  }

  public toggleMusicMute(): boolean {
    this.setMusicMuted(!this.musicMuted);
    return this.musicMuted;
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    saveStore.setSfxMuted(muted);
    this.applyChannelGains();
    if (!muted) {
      this.unlock();
    }
  }

  public toggleSfxMute(): boolean {
    this.setSfxMuted(!this.sfxMuted);
    return this.sfxMuted;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    this.applyChannelGains();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.musicMuted && this.currentTrack && !this.bgmTimer) {
      this.startBgmLoop(this.currentTrack);
    }
  }

  public playBgm(track: BgmTrack): void {
    if (this.currentTrack === track && (this.bgmTimer || this.musicMuted)) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopBgmTimer();
    if (!this.musicMuted) {
      this.startBgmLoop(track);
    }
  }

  public stopBgm(): void {
    this.currentTrack = null;
    this.stopBgmTimer();
  }

  public playJump(): void {
    this.tone(290, 620, 0.13, 'square', 0.075);
  }

  public playDoubleJump(): void {
    this.tone(420, 860, 0.11, 'triangle', 0.11);
    this.tone(620, 1040, 0.08, 'sine', 0.06, 0.03);
  }

  public playStomp(): void {
    this.tone(210, 620, 0.14, 'triangle', 0.12);
    this.tone(420, 780, 0.09, 'square', 0.06, 0.04);
  }

  /** High-pitched, bright European Shetland Sheepdog bark ("yip-boof!") */
  public playSheltieBoof(): void {
    this.tone(880, 1360, 0.075, 'triangle', 0.14);
    this.tone(1200, 760, 0.085, 'square', 0.065, 0.045);
  }

  public playDogFriend(): void {
    [523, 659, 784, 1046].forEach((freq, i) => {
      this.tone(freq, freq, 0.11, 'triangle', 0.1, i * 0.065);
    });
  }

  public playCatStartle(): void {
    this.tone(960, 620, 0.14, 'sawtooth', 0.06);
    this.tone(660, 880, 0.1, 'triangle', 0.06, 0.1);
  }

  public playCrowStartle(): void {
    this.tone(460, 310, 0.12, 'sawtooth', 0.07);
    this.tone(420, 290, 0.1, 'sawtooth', 0.06, 0.13);
  }

  public playBone(): void {
    this.tone(987, 987, 0.06, 'square', 0.07);
    this.tone(1318, 1318, 0.12, 'square', 0.07, 0.055);
  }

  public playDiamond(): void {
    [784, 987, 1175, 1568].forEach((f, i) => {
      this.tone(f, f, 0.13, 'triangle', 0.12, i * 0.07);
    });
  }

  public playZoomies(): void {
    this.tone(340, 920, 0.16, 'triangle', 0.09);
    this.noise(0.14, 0.045);
  }

  public playZoomiesSmash(combo = 1): void {
    const pitchBoost = Math.min(4, Math.max(0, combo - 1)) * 120;
    this.tone(300 + pitchBoost, 960 + pitchBoost, 0.13, 'square', 0.095);
    this.tone(620 + pitchBoost, 1320 + pitchBoost, 0.11, 'triangle', 0.11, 0.03);
    this.noise(0.08, 0.05);
  }

  public playJingleBell(): void {
    [1318, 1760, 2093].forEach((f, i) => {
      this.tone(f, f, 0.1, 'sine', 0.09, i * 0.045);
    });
    this.noise(0.05, 0.025);
  }

  public playShieldGain(): void {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      this.tone(f, f, 0.12, 'triangle', 0.1, i * 0.055);
    });
  }

  public playSnowPoof(): void {
    this.noise(0.14, 0.06);
    this.tone(320, 520, 0.1, 'sine', 0.075);
  }

  public playCrateSmash(): void {
    this.noise(0.12, 0.08);
    this.tone(240, 110, 0.11, 'sawtooth', 0.075);
    this.tone(520, 880, 0.09, 'triangle', 0.07, 0.04);
  }

  public playLeafRustle(): void {
    this.noise(0.16, 0.065);
  }

  public playSplash(): void {
    this.noise(0.24, 0.085);
    this.tone(360, 140, 0.22, 'sine', 0.09);
  }

  public playHurt(): void {
    this.tone(420, 180, 0.19, 'sawtooth', 0.085);
  }

  public playCheckpoint(): void {
    [587, 740, 880, 1175].forEach((f, i) => {
      this.tone(f, f, 0.12, 'square', 0.07, i * 0.07);
    });
  }

  public playLevelClear(): void {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) => {
      this.tone(f, f, i === 5 ? 0.34 : 0.12, 'square', 0.08, i * 0.095);
    });
  }

  private startBgmLoop(track: BgmTrack): void {
    // Always clear any existing timer first so duplicate BGM tracks can NEVER play!
    this.stopBgmTimer();
    if (this.musicMuted) return;
    const song = TRACK_SONGS[track];
    this.bgmTimer = setInterval(() => {
      if (this.musicMuted) {
        this.stopBgmTimer();
        return;
      }
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const idx = this.stepIndex % song.melody.length;
      const mFreq = song.melody[idx];
      const hFreq = song.harmony[idx] ?? 0;
      const bFreq = song.bass[idx] ?? 0;
      const perc = song.percussion[idx] ?? 0;
      const dur = (song.tempoMs / 1000) * 0.88;

      if (mFreq > 0) this.tone(mFreq, mFreq, dur, 'triangle', 0.048, 0, 'bgm');
      if (hFreq > 0) this.tone(hFreq, hFreq, dur * 0.9, 'sine', 0.025, 0, 'bgm');
      if (bFreq > 0) this.tone(bFreq, bFreq, dur * 0.92, 'triangle', 0.036, 0, 'bgm');
      if (perc === 1) this.noise(0.028, 0.014, 'bgm');
      if (perc === 2) this.noise(0.06, 0.026, 'bgm');

      this.stepIndex += 1;
    }, song.tempoMs);
  }

  public playMenuMove(): void {
    this.tone(540, 680, 0.055, 'triangle', 0.08);
  }

  public playMenuSelect(): void {
    this.tone(660, 880, 0.08, 'triangle', 0.11);
  }

  public playZoomiesReady(): void {
    this.tone(880, 1046, 0.06, 'triangle', 0.065);
    this.tone(1175, 1318, 0.09, 'sine', 0.06, 0.055);
  }

  private stopBgmTimer(): void {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private applyChannelGains(): void {
    if (!this.ctx) return;
    if (this.bgmGain) {
      this.bgmGain.gain.setValueAtTime(
        this.musicMuted ? 0 : this.musicVolume,
        this.ctx.currentTime,
      );
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setValueAtTime(
        this.sfxMuted ? 0 : this.sfxVolume,
        this.ctx.currentTime,
      );
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.setValueAtTime(
          this.musicMuted ? 0 : this.musicVolume,
          this.ctx.currentTime,
        );
        this.bgmGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(
          this.sfxMuted ? 0 : this.sfxVolume,
          this.ctx.currentTime,
        );
        this.sfxGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private tone(
    startFreq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
    channel: 'sfx' | 'bgm' = 'sfx',
  ): void {
    if (channel === 'bgm' ? this.musicMuted : this.sfxMuted) return;
    const ctx = this.ensureContext();
    const targetBus = channel === 'bgm' ? this.bgmGain : this.sfxGain;
    if (!ctx || !targetBus || ctx.state !== 'running') return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(targetBus);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private noise(durationSec: number, volume: number, channel: 'sfx' | 'bgm' = 'sfx'): void {
    if (channel === 'bgm' ? this.musicMuted : this.sfxMuted) return;
    const ctx = this.ensureContext();
    const targetBus = channel === 'bgm' ? this.bgmGain : this.sfxGain;
    if (!ctx || !targetBus || ctx.state !== 'running') return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channelData[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    src.connect(gain);
    gain.connect(targetBus);
    src.start();
  }
}

export const soundEngine = new SoundEngine();
