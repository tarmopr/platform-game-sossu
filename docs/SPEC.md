# Sossu's Adventure — Game Design & Technical Specification

> A modern HD pixel-art 2D side-scrolling platformer starring **Sossu**, the fluffy tricolour Shetland Sheepdog, built as a fast, playable web app with **Phaser 3 + TypeScript + Vite** and deployed via **GitHub Pages**.

---

## 1. Visual Direction & Reference Art

All art assets, UI framing, and level themes are anchored to the reference images stored in [`docs/references/`](references/):

- **Hero Reference:** [`docs/references/hero-sossu.jpg`](references/hero-sossu.jpg) — Tricolour Shetland Sheepdog (glossy charcoal-black coat, fluffy white ruff & paws, warm tan cheeks/eyebrows/legs, expressive brown eyes, dark pixel outlines).
- **Story Vignettes:** [`docs/references/vignettes-story.jpg`](references/vignettes-story.jpg) — Three comic cards on a deep-navy starry/hearted backdrop:
  1. *The Sinking Carpet* (curled up asleep on a patterned rug, `ZzZ`)
  2. *Submerged in Leaves* (popping happily out of autumn leaves, `! ♥`)
  3. *The TV Critic* (watching a retro Mario-style platformer on TV, `boof?`)
- **Gameplay Mockup:** [`docs/references/gameplay-mockup.jpg`](references/gameplay-mockup.jpg) — Layered parallax pine forest & mountains, lush grassy dirt terrain with wildflowers, water gap with a `"Danger"` sign, golden glowing bones, blue diamond, squirrel, grumpy red-capped mushroom, motion-trail jump arcs, and crisp top-left HUD (`HP` hearts, `BONES`, `SCORE`, framed dog portrait).

### Rendering Standard
- **Virtual Resolution:** `640 × 360` (16:9), integer/aspect-ratio fit (`Phaser.Scale.FIT`, `autoCenter: CENTER_BOTH`).
- **Crisp Pixel Art:** `pixelArt: true`, `roundPixels: true`, `antialias: false`.
- **Target Framerate:** Smooth 60 FPS with delta-independent physics.

---

## 2. Core Gameplay & Mechanics

### 2.1 Movement & Mario-Style Jumping
- **Horizontal Movement:** Snappy acceleration, crisp ground stop, responsive air control, automatic sprite flipping, and squash-and-stretch/dust particles on takeoff and landing.
- **Variable Jump Height:** Tapping jump gives a short hop; holding jump reaches full arc height (releasing early cuts upward velocity).
- **Coyote Time:** `100 ms` grace window to jump after running off a ledge.
- **Jump Buffering:** `120 ms` input buffer before touching ground so consecutive jumps feel effortless.
- **Enemy Stomp:** Landing on top of stompable enemies bounces Sossu upward (holding jump gives a high bounce), defeats or damages the enemy, spawns a pop particle burst, and increments stomp combo score.

### 2.2 "Boof!" Bark Wave Attack
- Triggered by `Z` / `J` / `F` (Gamepad `X`, or Touch **Boof!** button).
- Emits a short-range stylized sonic arc + tiny comic `"boof!"` pop bubble in Sossu's facing direction.
- **Effects:**
  - Stuns and knocks back nearby ground enemies for ~2.0 seconds (can knock them back or safely set up a stomp).
  - Rustles autumn **Leaf Piles** in Level 2 to reveal hidden bones/diamonds or trigger upward leaf bursts.
  - Nudges movable household props in Level 3.
- **Cooldown:** `650 ms` to keep combat rhythmic and fair.

### 2.3 Zoomies Dash
- Triggered by `Shift` / `X` / `K` (Gamepad `B` / `RT`, or Touch **Zoomies** button).
- Propels Sossu forward in a burst of speed (`~280 ms` duration) with fluffy white motion-trail afterimages (matching the jump trail style in `gameplay-mockup.jpg`) and brief horizontal momentum across wide gaps.
- **Cooldown:** `1400 ms` with a subtle HUD readiness indicator.

### 2.4 Health, Hazards & Checkpoints
- **HP Bar:** 8 hearts (matching the mockup: 8 red filled / empty pixel hearts).
- **Damage & i-Frames:** Taking enemy contact damage deducts 1 heart, applies gentle knockback, and grants `1200 ms` of invulnerability frames (blinking sprite).
- **Water / Pit Hazards:** Marked with pixel `"Danger"` signs. Falling into water plays a splash effect, deducts 1 heart, and respawns Sossu at the last safe checkpoint or ledge.
- **Checkpoints:** Mid-level doghouse/flagpole checkpoints save respawn position and play a celebratory chime.
- **Healing:** Collecting every **25 Golden Bones** or picking up rare Heart Treats restores `+1 HP` (up to 8).

### 2.5 Collectibles & Scoring
| Collectible | Effect | Points |
| :--- | :--- | :--- |
| **Golden Bone** | Increments `BONES` counter; every 25 restores `+1 HP` | `+100` |
| **Blue Diamond (Secret)** | 3 hidden per level (9 total); tracked per level | `+500` |
| **Enemy Stomp** | Defeats enemy (scales with airborne stomp chain) | `+200` (×combo) |
| **Level Clear Bonus** | Remaining HP × 250 + time bonus | Variable |

Score displays as a 6-digit zero-padded counter (`SCORE: 004500`).

---

## 3. Levels & World Progression (v1.0)

Version 1.0 includes **3 handcrafted levels** inspired directly by the reference art, connected by comic story cards:

### Level 1 — Pine Forest Run
- **Visuals:** Directly faithful to `gameplay-mockup.jpg` — blue sky, drifting clouds, distant misty peaks, layered pine silhouettes, detailed oak/pine trees, grassy dirt tiles with wildflowers, foreground bushes, and `"Danger"` water gaps.
- **Gameplay Flow:** Onboarding jump arcs, golden bone trails guiding leaps, first Grumpy Mushrooms & Acorn Squirrels, Boof! stun tutorial, Zoomies wide-gap jump, and 3 hidden Blue Diamonds on elevated/secret ledges.
- **Enemies:**
  - *Grumpy Mushroom:* Patrols ledges, turns at edges/walls; defeated by stomp or stunned/knocked back by Boof!.
  - *Forest Squirrel:* Scurries quickly and tosses lobbed acorns on a predictable telegraph; defeated by stomp or interrupted by Boof!.

### Level 2 — Submerged in Leaves
- **Visuals:** Inspired by the *Submerged in Leaves* vignette — crisp golden-amber autumn sky, red/orange foliage parallax, drifting animated falling leaves, warm earthy tiles.
- **Signature Mechanics:**
  - **Interactive Leaf Piles:** Rustle with **Boof!** to uncover hidden bones/diamonds, or jump into deep springy leaf piles to launch high to upper forest canopy paths.
  - **Autumn Wind Gaps:** Wider chasms designed around Zoomies dashes and mid-air bone trails.
- **Enemies:** Acorn Squirrels, Grumpy Mushrooms, and *Spiky Chestnut/Hedgehog Rollers* (immune to stomp while curled — use **Boof!** to flip/stun them first!).

### Level 3 — Living Room & The Sinking Carpet
- **Visuals:** Inspired by *The TV Critic* and *The Sinking Carpet* vignettes — cozy evening home interior with wooden floors, patterned Persian rugs, glowing retro TV playing a Mario-like screen, framed dog portraits, bookshelves, and plush sofas.
- **Signature Mechanics:**
  - **Sinking Carpet Platforms:** Patterned rugs suspended across gaps that gently sag/sink under Sossu's paws, encouraging brisk platforming and Zoomies hops.
  - **Bouncy Sofa Cushions:** High-bounce spring pads to reach upper bookshelf secrets.
- **Enemies & Finale:**
  - *Zooming Robo-Vacuum:* Slides briskly across floors/tables (dodge, stomp top button, or Boof! to reverse).
  - *Finale Encounter — Mega Robo-Vac:* A playful 3-hit mini-boss at the end of the living room (dodge sweeps, Boof! to stun/expose top power button, stomp 3 times), unlocking the cozy rug victory nap!

---

## 4. UI, HUD & Story Presentation

### In-Game HUD (Faithful to `gameplay-mockup.jpg`)
- **Top-Left:** Framed pixel portrait of Sossu, `HP` label + 8 pixel hearts, `BONES: XX`, `SCORE: XXXXXX`.
- **Top-Right:** Level Diamond slots (`0/3` filled blue diamonds), compact Zoomies readiness badge, Pause button, and Audio Mute toggle.

### Screens & Comic Story Cards
- **Title Screen:** Animated parallax forest scene, Sossu idle animation, pixel logo, `PLAY`, `LEVEL SELECT`, `CONTROLS`, and mute toggle.
- **Comic Story Cards:** Deep-navy bordered panels decorated with pixel hearts & stars (matching `vignettes-story.jpg`), shown before each level and on victory:
  - *Intro:* **The TV Critic** — Sossu watches a platformer on TV (`"boof?"`) and bounds into adventure.
  - *Before Level 2:* **Submerged in Leaves** — Sossu bursts out of autumn foliage (`"! ♥"`).
  - *Before Level 3:* **The Sinking Carpet** — Racing home across the wild living room toward nap time.
  - *Victory:* **Cozy Nap** — Sleeping Sossu (`ZzZ`) on the rug with full stats (Total Score, Bones, Diamonds `X/9`, Clear Time).
- **Pause & Game Over Overlays:** Clean pixel-art framed menus (`Resume`, `Restart Level`, `Level Select`, `Toggle Audio`, `Title Screen`).

---

## 5. Controls & Device Support

| Action | Keyboard | Gamepad (Standard) | Mobile Touch |
| :--- | :--- | :--- | :--- |
| Move Left / Right | `←` / `→` or `A` / `D` | D-Pad / Left Stick | On-screen Left / Right buttons |
| Jump (hold for higher) | `Space` / `↑` / `W` | `A` (South button) | On-screen **JUMP** button |
| Boof! (Bark Wave) | `Z` / `J` / `F` | `X` (West button) | On-screen **BOOF** button |
| Zoomies (Dash) | `Shift` / `X` / `K` | `B` (East) / `RT` | On-screen **DASH** button |
| Pause | `Esc` / `P` | `Start` | Top-right Pause icon |
| Mute Audio | `M` | — | Top-right Speaker icon |

- Touch controls appear automatically on coarse-pointer / touch devices and can also be toggled in the Controls menu.
- Multi-touch supported (hold direction + tap Jump/Boof/Dash simultaneously).

---

## 6. Audio Architecture

Built with a zero-dependency **Web Audio API** retro-modern synthesizer (`src/game/audio/SoundEngine.ts`) so audio never fails due to missing codecs or broken links:
- **SFX:** Jump boing, stomp bounce, cute pitch-swept `"boof!"`, golden bone sparkle chime, blue diamond fanfare, zoomies whoosh, leaf rustle, water splash, damage yelp, checkpoint bell, level clear jingle, boss defeat fanfare.
- **BGM:** Three distinct looping chiptune tracks (Pine Forest upbeat melody, Autumn Leaves bouncy groove, Living Room cozy/playful rhythm) + Victory lullaby.
- Unlocks cleanly on the first user interaction and persists mute preference in `localStorage`.

---

## 7. Technical Architecture

- **Framework:** Phaser 3 (`phaser`)
- **Language:** TypeScript (strict mode)
- **Bundler:** Vite (`base: '/platform-game-sossu/'` for GitHub Pages compatibility)
- **Testing:** Vitest (unit tests for physics helpers, state, collectibles, level schemas) + Playwright / browser verification for live rendering & gameplay smoke tests.

### Planned Repository Layout
```text
platform-game-sossu/
├── .github/
│   ├── pull_request_template.md
│   └── workflows/
│       └── deploy-pages.yml      # Build & deploy to GitHub Pages on push to main
├── docs/
│   ├── references/               # Original user reference art
│   ├── SPEC.md                   # This specification
│   └── PLAN.md                   # PR-by-PR implementation roadmap
├── public/
│   └── assets/                   # Generated HD pixel-art sprites, tilesets, backgrounds
├── scripts/                      # Sprite sheet slicing & validation utilities
├── src/
│   ├── main.ts
│   └── game/
│       ├── config.ts
│       ├── audio/                # Web Audio SFX + BGM synthesizer
│       ├── entities/             # Sossu player, enemies, boss, collectibles
│       ├── levels/               # JSON level definitions & parser
│       ├── scenes/               # Boot, Title, StoryCard, Play, HUD, Victory
│       ├── systems/              # Input (KB/Touch/Gamepad), Physics helpers, Save
│       └── ui/                   # Pixel UI components & touch overlay
├── tests/                        # Vitest unit tests & E2E smoke tests
├── README.md
└── RELEASELOG.md                 # Feature log updated in every PR
```

---

## 8. Acceptance Criteria (v1.0)

1. All 3 levels are playable from start to finish with checkpoints, collectibles, enemies, hazards, and the Level 3 finale.
2. Visual presentation matches the HD pixel-art tone and HUD layout of `docs/references/gameplay-mockup.jpg` and comic story cards of `docs/references/vignettes-story.jpg`.
3. Movement feels responsive (verified coyote time, jump buffering, variable jump height, stomp bounce, Boof! stun/rustle, Zoomies dash).
4. Keyboard, Gamepad, and mobile touch controls all work cleanly with zero console errors.
5. `npm test` and `npm run build` pass cleanly; GitHub Actions deploys the production build to GitHub Pages.
6. Every feature PR updates `RELEASELOG.md`.
