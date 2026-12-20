# Release Log

All notable features shipped to **Sõssu's Adventure** are recorded here, organized by release and Pull Request.

> **Convention:** Every feature PR must add an entry under `[Unreleased]` (or the target version) listing its PR number/link and user-facing changes.

---

## [v3.5.3] — Lock Slides 4 & 5 to Consistent `480×270` 16-Bit Pixel Grid (`art/pixel-grid-match-v3.5.3`)
- **Authentic Pixel-Size Consistency (`public/assets/bg/title-slide-autumn.png`, `public/assets/bg/title-slide-living.png`):** Downsampled both `v3.5.1` illustrations to a true `480×270` retro game grid with full vibrant color preserved (`saturation: 1.1`, crisp sharpen, zero palette washout) and `nearest`-neighbor upscaled back to `1280×720` — locking all 6 Title Screen slides into the same cohesive, game-like 16-bit SNES pixel style.
- **Cache-Busting (`public/artbook.html`, auto `?v=3.5.3`):** Updated Art Book query strings so browsers load the pixel-matched slides immediately.

---

## [v3.5.2] — Automatic Versioned Asset Cache-Busting (`fix/cache-bust-hd-slides-v3.5.2`)
- **Zero Stale Image Cache (`BootScene.ts`, `TitleScene.ts`, `public/artbook.html`):** Appended `?v=${GAME_VERSION}` to loaded image URLs in `BootScene`/`TitleScene` and `?v=3.5.2` on the updated HD Autumn Woods & Living Room postcards in `public/artbook.html`, forcing browsers and Service Workers to immediately display the re-rendered HD `v3.5.1` title slides on first refresh.

---

## [v3.5.1] — Re-Rendered Ultra-Crisp HD Title Slides for Autumn Woods & Living Room (`art/hd-title-slides-v3.5.1`)
- **Consistent 16-Bit HD Pixel Density (`public/assets/bg/title-slide-autumn.png`, `public/assets/bg/title-slide-living.png`):** Re-rendered Slide 4 (*Autumn Woods*) and Slide 5 (*Cozy Nordic Living Room*) at `1280×720` using `title-slide-bog.png` as the pixel-density & shading reference so all 6 Title Screen backdrops (and the Art Book HD Story Postcards!) share identical crisp detail.
- **Auto-Synced `sw.js` Verified:** `dist/sw.js` automatically bumped to `sossu-adventure-v3.5.1` with zero manual edits.

---

## [v3.5.0] — Phase 4+: Photo Mode, Boss Rush, Auto-Synced `sw.js` & 14 Story Card Tips (`feat/phase-4-plus-v3.5.0`)
- **Photo Mode (`HudScene.ts`):** Added a **`PHOTO`** button right inside the Pause Menu that hides the Pause modal, HUD bar, and touch controls for crisp postcard screenshots (tap or press `Esc` / `P` / `Space` / `Enter` to exit).
- **Boss Rush Mode (`TitleScene.ts`, `StoryCardScene.ts`, `PlayScene.ts`):** Added a **`★ BOSS RUSH`** button in **Level Select** that chains all 4 boss stages back-to-back (`3-4` → `4-4` → `5-3` → `5-4` → **Victory Postcard**), carrying score & bones across every arena.
- **Auto-Injected Service Worker Version (`vite.config.ts`, `public/sw.js`):** Replaced the hardcoded cache version in `sw.js` with `__APP_VERSION__`, injected automatically from `package.json` on every Vite build.
- **Expanded Story Card Tips (`StoryCardScene.ts`):** Grew rotating 1-line gameplay hints from 6 → **14** tips covering every move, enemy counter, Cozy Wardrobe, Assist Mode, Photo Mode, and mobile gestures.
- **Docs Updated:** Synced `README.md`, `RELEASELOG.md`, `docs/SPEC.md`, `docs/ARTBOOK.md`, `public/artbook.html`, and `docs/GAME_DEV_VOCABULARY.md`.

---

## [v3.4.2] — Fix Mobile Down Chevron Tap & Dedicated `▼` Button Hit Layer (`fix/mobile-down-tap-v3.4.2`)
- **Direct `▾` Chevron Tap (`TouchControls.ts`):** Added `isDpadDownTap()` so tapping directly on the bottom-center **`▾`** chevron between `◀` and `▶` triggers **Drop-Through / Fluffy Pounce** immediately (without needing to swipe first).
- **Dedicated `▼` Button Hit Layer (`styles.css`):** Added `z-index: 5` and `gap: 16px` on `.touch-down` so the D-Pad's invisible `-8 px` hit-slop never intercepts taps on the optional dedicated `▼` button.
- **Tests:** Added unit test coverage for `isDpadDownTap()` (**36/36** passing).

---

## [v3.4.1] — Align `GHOST SÕSSU` Button in `PLAY & STYLE` Tab (`fix/align-ghost-button-v3.4.1`)
- **Clean Centered Column (`TitleScene.ts`):** Centered **`GHOST SÕSSU: ON / OFF`** at full `480 px` width matching `OUTFIT`, `ASSIST MODE`, and `SCREEN SHAKE`, and placed the Assist Mode helper note neatly underneath `ASSIST MODE`.

---

## [v3.4.0] — Tabbed Controls & Settings Modal (`feat/tabbed-options-v3.4.0`)
- **Clean 4-Tab Organization (`TitleScene.ts`):** Reorganized the crowded 12-button Controls modal into four spacious tabs mirroring Level Select's exact navigation (`←`/`→` switch tabs, `↑`/`↓` select option, `Enter`/`Space` confirm, `Esc` close):
  - **`CONTROLS`:** Clean, spacious How-to-Play guide (Keyboard / Gamepad / Mobile swipe-down & Thumb-Arc gestures + tips).
  - **`PLAY & STYLE`:** Cozy Wardrobe `OUTFIT` (with unlock requirement note), `ASSIST MODE`, `SCREEN SHAKE`, and `GHOST`.
  - **`AUDIO`:** Independent `MUSIC (BGM)` mute/volume and `SFX` mute/volume.
  - **`TOUCH` (`TOUCH (MOBILE)` on desktop):** `TOUCH UI`, `GLASS`, `SIZE`, `DOWN BTN`, and `HAPTICS` cleanly separated from PC controls.

---

## [v3.3.1] — Mobile Drop-Through & Fluffy Pounce Controls (`feat/mobile-down-controls-v3.3.1`)
- **Swipe-Down Gesture on Sliding D-Pad (`TouchControls.ts`, `styles.css`):** Dragging your left thumb downward (`≥ 22 px` or to the bottom edge) triggers `down: true` for **One-Way Platform Drop-Through** (grounded) and **Fluffy Pounce** (mid-air), paired with a subtle glowing **`▾`** cue at the bottom center of the D-Pad pill.
- **Optional Dedicated `▼` Button Toggle (`SaveStore.ts`, `TitleScene.ts`, `TouchControls.ts`):** Added **`DOWN BTN: OFF / ON`** in **Controls, Wardrobe & Options** to show a compact Ghost Glass circular **`▼`** button above the Sliding D-Pad for players who prefer an explicit tap button.
- **Story Card Tip & Tests (`StoryCardScene.ts`, `tests/MobileViewport.test.ts`):** Updated the Drop-Through tip to mention swiping down on the D-Pad, and added unit tests for `isDpadSwipeDown()`.

---

## [v3.3.0] — Phases 1–3: Worldcraft Props, Herding Bark, Play-Date Bonus, Progress Paw-Bar & Lazy Loading (`feat/phases-1-3-v3.3.0`)
- **Phase 1 — Visual & Level Craft Polish:**
  - **4 New 16-Bit Living Room Props (`public/assets/props/`, `src/game/assets.ts`, `types.ts`, `chapter3LivingRoom.ts`, `level3LivingRoom.ts`, `chapter5GrandFinale.ts`):** Generated crisp nearest-neighbor **Potted Plant**, **Yarn Basket**, **Floor Lamp**, and **Throw Pillow** sprites and decorated `3-1`, `3-2`, `3-3`, `3-4`, and `5-3`.
  - **Autumn `2-4` Props (`chapter2AutumnAndBog.ts`):** Added foreground blueberry bushes & wildflowers to `2-4: Crimson Canopy Storm`.
  - **Dynamic Time-of-Day Lighting (`PlayScene.ts`):** Added distinct sky moods across signature stages (`1-3` golden morning, `5-1` warm sunset courtyard, `5-2` cool midnight indigo, `5-4` starlight aurora).
  - **Title Framing, Story Card Tips & Letterbox-Safe Touch Controls (`TitleScene.ts`, `StoryCardScene.ts`, `TouchControls.ts`):** Slight `1.07×` overscan + upward shift clears Sõssu's paws above `PLAY ADVENTURE` and trims Gallery Slide 2's thin edge bars; added stage-colored frames + rotating 1-line Sheltie tips on Story Cards; clamped `#touch-controls` inside the `<canvas>` rect when vertically letterboxed.
- **Phase 2 — Signature Gameplay & HUD Polish:**
  - **Sheltie Herding Bark (`PlayScene.ts`):** `BOOF!` gently draws nearby Golden Bones (`< 220 px`) toward Sõssu.
  - **Friendly Dog Play-Date Bonus (`PlayScene.ts`):** First greeting at a checkpoint dog heals **`+1 HP`** and grants **`8 s` of Buddy Cheer** with a sparkling pastel rainbow trail.
  - **Minimalist In-Level Progress Paw-Bar (`HudScene.ts`, `PlayScene.ts`, `GameState.ts`):** Sleek progress bar centered under the level title tracking Sõssu from spawn → halfway doghouse checkpoint → cozy goal bed.
- **Phase 3 — Fast Mobile Startup (`BootScene.ts`, `TitleScene.ts`):**
  - Preloads core gameplay assets, Title Hero, and Chapter 1 eagerly for snappy startup while silently lazy-loading remaining HD biome backdrops, rotating title slides, and story cards in the background.
- **Docs Updated:** Synced `README.md`, `RELEASELOG.md`, `docs/SPEC.md`, `docs/ARTBOOK.md`, `public/artbook.html`, and `docs/GAME_DEV_VOCABULARY.md`.

---

## [v3.0.1] — Auto-Synced Title Screen Version Badge (`feat/version-badge-v3.0.1`, PR #26)
- **Live Version Badge (`vite.config.ts`, `config.ts`, `TitleScene.ts`):** Added a subtle, notch-safe bottom-right version label (`v3.0.1`) on the Title Screen, auto-injected from `package.json` via Vite `define` so every release stays in sync.
- **Service Worker Cache Bump (`public/sw.js`):** Bumped cache to `sossu-adventure-v3.0.1`.

---

## [v3.0.0] — Fluffy Pounce, Cozy Wardrobe, Ghost Sõssu Replay & Assist Mode (`feat/v3.0-signature-features`, PR #25)
- **Fluffy Pounce (`PlayScene.ts`):** Pressing `↓` / `S` mid-air triggers a snappy fast-fall (`980 px/s`) with a golden sparkle trail that auto-smashes nearby crates and rustles leaf piles on landing.
- **Cozy Wardrobe (`Wardrobe.ts`, `SaveStore.ts`, `PlayScene.ts`, `TitleScene.ts`):** Unlock pixel accessories rendered directly on Sõssu via Blue Diamonds & Mastery Badges — **Classic Sheltie**, **Meadow Flower Crown** (`5` diamonds), **Cozy Winter Scarf** (`12` diamonds), **Detective Cap** (`1` No-Damage badge), and **Starlight Halo** (`25` diamonds or `3` Speed badges).
- **Ghost Sõssu Speedrun Replay (`GhostRecorder.ts`, `PlayScene.ts`):** Records sparse local samples for each stage's personal-best clear time and races a translucent cyan Ghost Sõssu silhouette on replays (`"NEW GHOST PB!"` celebration when beaten).
- **Assist Mode, Accessibility & Independent Volume (`SoundEngine.ts`, `MovementController.ts`, `TitleScene.ts`):**
  - **Assist Mode:** `+80 ms` coyote time, `1.5×` faster Zoomies recharge, `2×` post-hit invulnerability, and **zero-HP pit/water rescue**.
  - **Reduce Shake** (`SHAKE: FULL / REDUCED`) and independent **BGM / SFX Volume** controls (`25%–100%`) wired to separate Web Audio gain buses.
  - Upgraded the Controls modal into a clean 4-row **Controls, Wardrobe & Options** panel (with `HAPTICS: MOBILE` cleanly labeled on unsupported desktop browsers).
- **UI Consistency:** Pause menu updated from `RESTART WORLD` → **`RESTART LEVEL`**.
- **Tests:** Added `tests/V3Features.test.ts` (**34/34** unit tests passing across 9 suites).

---

## [v2.5.0] — Full Audit Fixes, Drop-Through, Sniff-Trail, 2D Menu Nav & Level Polish (`feat/polish-and-fixes-v2.5.0`, PR #24)
- **Core Bug Fixes:**
  - **Zoomies HUD Desync (`PlayScene.ts`, `MovementController.ts`):** Respawn and mute toggles now emit real `getZoomiesReadyRatio()` instead of flashing `100% READY` while recharging.
  - **Dry-Pit & Pink Heart Shield Feedback (`PlayScene.ts`):** Dry pits without water trigger a dust puff + `"WHOA!"` instead of `"SPLASH!"`, and losing a Pink Heart Shield on a hazard triggers `"HEART SHIELD SAVED!"` + sparkles.
  - **Acorn Collision (`PlayScene.ts`):** Added top-only `oneWayPlatforms` collision for projectiles so squirrel acorns stop clipping through their own floating platforms.
  - **Speech Bubble Clamping (`PlayScene.ts`):** Clamped `showBubble` horizontally inside camera bounds so `"yip-boof!"` never clips off the left screen edge.
  - **SaveStore Diamond Validation (`SaveStore.ts`):** Filters/deduplicates legacy pre-20-level diamond IDs on load so Title Screen totals match Level Select.
  - **Par-Time Unification (`GameState.ts`, `PlayScene.ts`):** `computeClearBonus` uses `difficulty.parSeconds` (`70 s` normal / `95 s` boss).
  - **Zoomies Pulse Tween & Art Book Copy (`HudScene.ts`, `public/artbook.html`):** Included `zoomiesFill` in the ready pulse tween and updated Art Book nav copy to `"6 Biomes"`.
- **Feel, UX & Level Polish:**
  - **One-Way Platform Drop-Through (`InputManager.ts`, `PlayScene.ts`):** Press `↓` / `S` on a floating platform to drop smoothly down through it.
  - **Sniff-Trail Secret Finder (`PlayScene.ts`):** Golden scent sparkles drift gently from Sõssu's nose toward nearby hidden Blue Diamonds and secret leaf piles.
  - **2D Keyboard Navigation (`TitleScene.ts`, `HudScene.ts`):** Natural Up/Down/Left/Right movement across the 2-column `CONTROLS`/`ART BOOK` row on Title and `BGM`/`SFX` row in Pause.
  - **Story Card `ESC` Back & Level Select Legend (`StoryCardScene.ts`, `TitleScene.ts`):** Added `(ESC BACK)` to Story Cards and a badge legend (`♥ NO-DMG  ⚡ SPEED  ◆ GEMS  ★ BOSS`) in Level Select.
  - **Victory Screen Mastery Summary (`VictoryScene.ts`):** Displays earned No-Damage and Speed Zoomie counts across all 20 levels.
  - **`5-2: Midnight Bog Crossing` Atmosphere (`PlayScene.ts`):** Applied a cool midnight-indigo tint matching the title and glowing fireflies.
  - **Level Craft (`level1PineForest.ts`, `level2AutumnLeaves.ts`, `chapter5GrandFinale.ts`):** Added a starter crate in `1-1`, Autumn foreground decorations in `2-1`, and rebalanced Chapter 5 bones (`5-3` → 30, `5-4` → 32) so bone-heals are achievable directly inside those levels.
- **Tests:** Expanded `tests/GameState.test.ts` and `tests/SaveStore.test.ts` (**32/32** unit tests passing).

---

## [v2.4.0] — Mobile Ergonomics: Thumb-Arc Ghost Glass, Sliding D-Pad, Slim Ground & Balanced Horizon (`feat/mobile-ergonomics-v2.4.0`, PR #23)
- **Right-Hand Diagonal Thumb-Arc Action Cluster (`TouchControls.ts`, `styles.css`):** Enlarged circular primary **`JUMP`** tucked inward into the natural right-thumb resting sweet-spot, with inner-left **`BOOF`** and upper-right **`DASH`** along the diagonal thumb sweep arc, `-8 px` invisible hit-slop, pointer capture, and a **live golden SVG radial Zoomies cooldown ring** on `DASH`.
- **Left-Hand Unified Sliding D-Pad (`TouchControls.ts`, `styles.css`):** Replaced separate left/right buttons with one continuous pill track (`◀` | `▶`) using pointer capture and center hysteresis (`resolveSlidingDpadDirection`) so rolling your thumb reverses direction smoothly without lifting.
- **24% Ghost Glass Transparency (`styles.css`):** Removed `backdrop-filter: blur(4px)` and lowered default fill opacity from `80%` → `24%` with crisp color-coded borders so critters behind buttons stay razor-sharp.
- **Dynamic Cross-Device Scaling & Balanced Framing (`MobileViewport.ts`, `PlayScene.ts`):** Added `computeCameraFramingProfile()` for `16:9` phones, `19.5:9` flagships (e.g., Galaxy S26+), and `4:3` tablets — lowering the ground strip from `~25%` → `~16–17%` of screen height and lifting the parallax background (`1.14×` overscan) with zero dark edges or wrapping.
- **Controls Menu Presets & Android Haptics (`SaveStore.ts`, `TitleScene.ts`):** Added persisted **Glass Opacity** (`GHOST 24%` / `MED 45%` / `BOLD 70%`), **Button Size** (`COMPACT` / `NORMAL` / `LARGE`), and **Haptics** (`ON` / `OFF`) toggles.
- **Tests:** Added unit tests for `computeCameraFramingProfile`, `resolveSlidingDpadDirection`, and `SaveStore` touch presets (**31/31** passing).

---

## [v2.3.0] — Tactical 6s Zoomies Balance, Smooth Checkpoint Respawn & Progressive 5-Chapter Difficulty Curve (`feat/v2.3.0-zoomies-respawn-difficulty-curve`)
- **Tactical Zoomies Cooldown & Skillful Recharge (`config.ts`, `MovementController.ts`, `PlayScene.ts`, `HudScene.ts`, `SoundEngine.ts`):**
  - Tuned base Zoomies cooldown from `1.35s` → **`6.0s`** so Zoomies feels impactful and strategic rather than infinitely spammable.
  - Added rewarding skill recharge bonuses: **Golden Bones** shave `0.4s`, classic **Enemy Stomps** shave `1.0s`, **Zoomies Smashes** refund `20%` (capped once per dash), **Cat Chases** recharge `1.25×` faster, and **Peppermint Candy Canes** & the **Winter Husky** still deliver a dramatic `100%` instant refill.
  - Added a subtle golden pulse on the `ZOOM` HUD bar + crisp ready chime (`playZoomiesReady()`) the instant Zoomies finishes recharging.
- **Smooth Pit / Water Checkpoint Respawn & Release-Safe Input Lockout (`PlayScene.ts`):**
  - Replaced instant 1-frame teleporting with a polished 2-stage respawn: **Splash Beat (`320 ms`)** with water particles and subtle camera shake → **Sparkle Drop-In (`380 ms`)** at the checkpoint with zeroed velocity, `240 ms` steady landing pause, **release-safe horizontal lockout** (holding `←`/`→` when falling never walks Sõssu straight back into a pit!), and `1.5s` blinking `i-Frames`.
- **Progressive 5-Chapter Difficulty Curve & Mastery Badges (`DifficultyCurve.ts`, `StoryCardScene.ts`, `TitleScene.ts`, `HudScene.ts`, `SaveStore.ts`):**
  - Chapters `1` through `5` now ramp smoothly from **`★☆☆☆☆ BREEZY`** to **`★★★★★ MASTER`** across enemy patrol speeds (`0.88×` → `1.36×`), squirrel/cat/snowman projectile cadence & speed, Persian carpet sink speed (`0.85×` → `1.46×`), glacier ice slipperiness, healing bone threshold (`25` → `30`), and upgraded Chapter 5 Rematch Bosses (**Mega Robo-Vac Overdrive `5 HP`** & **Grand King Frosty-Bump `6 HP`** with faster tempo and tighter stun windows).
  - Added Difficulty Stars on **Story Cards**, **Level Select**, and **World Clear**, plus persistent **Mastery Badges** (`♥ NO-DAMAGE PAW`, `◆ ALL 3 DIAMONDS`, `⚡ SPEED ZOOMIE`).
- **Documentation Updated to Match (`README.md`, `docs/SPEC.md`, `docs/ARTBOOK.md`, `public/artbook.html`, `docs/GAME_DEV_VOCABULARY.md`):** Rewrote the Zoomies, respawn, healing, HUD, controls, audio (separate Music/SFX, 8 tracks) and Title-screen sections of the spec; added a *Progressive Difficulty Curve & Mastery Badges* spec section and a *How the Difficulty Grows* chapter in both Art Book editions; refreshed the evolution timeline; and added new glossary terms (*Difficulty Curve, Game Balance, Input Lockout, Mastery Badge, Nerf/Buff, Pacing*) plus new feedback-translation examples.

---

## [v2.2.3] — Illustrated Game Development Vocabulary & Playtester's Guide (`docs/v2.2.3-game-dev-vocabulary-guide`)
- **Beginner & Kid-Friendly Game-Dev Guide (`docs/GAME_DEV_VOCABULARY.md`):** Created a welcoming entry point into game development using *Sõssu's Adventure* as a live case study — featuring a **Top 20 Playtester's Quick Cheat Sheet**, real *"Say It Like a Game Director"* feedback translation examples, an alphabetical **70+ term A–Z Glossary** with concrete game examples, and an overview of the iterative game-making loop.
- **Three Custom Illustrated Diagrams (`scripts/build-glossary-diagrams.mjs`, `docs/glossary/`):** Generated visual diagrams built directly from real Sõssu game sprites and tiles illustrating *Anatomy of a 2D Platformer Screen*, *Spritesheets, Animation Cycles & 1:1 Crisp Pixel Art*, and *Game Feel Secrets (Coyote Time, Double Jump & Jump Buffering)*.
- **README Reference (`README.md`):** Linked the Game Development Vocabulary & Playtester's Guide alongside the Official Art Book and Game Specification.

---

## [v2.2.2] — Full-Width HD Story Postcards in Art Book Lightbox (`fix/v2.2.2-artbook-hd-postcard-zoom`)
- **Full-Resolution `1280×720` Story Postcards in Art Book (`public/artbook.html`, `public/artbook/postcard-pine-forest-hd.png`):** Upgraded all six World Story Postcards in the interactive Art Book from `560×315` game thumbnails to full `1280×720` HD pixel art (`postcard-pine-forest-hd.png` + `title-slide-*.png`).
- **Full-Width Lightbox Zoom Scaling (`public/artbook.html`):** Fixed `dialog.lightbox` and `.lightbox-stage img` sizing (`width: 100%; max-height: 78dvh; object-fit: contain`) so zoomed 16:9 Story Postcards fill the full lightbox width at crisp detail — matching the width of the wide parallax backdrops without shrinking into a small boxed preview.

---

## [v2.2.1] — Independent Music (BGM) & Sound Effects (SFX) Mute Controls (`feat/v2.2.1-separate-music-and-sfx-mute`)
- **Separate Web Audio Gain Buses & Persistence (`SoundEngine.ts`, `SaveStore.ts`):** Split the Web Audio synthesizer into independent Music (`bgmGain`) and Sound Effects (`sfxGain`) channels so players can play with only Music, only SFX, both ON, or both OFF — persisted independently across sessions with automatic migration for existing saves.
- **Title Screen, In-Game HUD & Pause Menu Controls (`TitleScene.ts`, `HudScene.ts`, `PlayScene.ts`):**
  - Added separate **`BGM: ON/OFF`** and **`SFX: ON/OFF`** buttons on the Title Screen and right inside the **Pause** overlay (full keyboard + mouse/touch support).
  - Replaced the single HUD mute icon with two ultra-compact top-right buttons — **`♪` / `♪✕`** (Music) and **`FX` / `FX✕`** (Sound Effects) — for instant 1-tap independent toggling on desktop and mobile.
  - Added dedicated hotkeys **`M`** (toggle Music) and **`N`** (toggle SFX) across Title and Gameplay (`InputManager.ts`, Controls & Guide).

---

## [v2.2.0] — Official Illustrated Art Book (In-Game Interactive Web Edition & GitHub Edition) (`feat/v2.2.0-official-art-book`)
- **Interactive HTML Official Art Book (`public/artbook.html`):** Built a collector-edition interactive browser Art Book featuring Sõssu's detailed heroine character bible (appearance, authentic European Tricolour Sheltie markings, personality, likes & dislikes, moveset, and 3-stage cozy idle), all 6 hand-crafted 16-bit worlds with color palettes, story postcards & seamless parallax backdrops, the full 20-level 5-chapter journey chronicle, friends/critters/boss dossiers, 8-track Web Audio chiptune guide, making-of concept archive, and a native `<dialog>` fullscreen lightbox zoom viewer (`←`/`→` gallery browsing + `Esc` / backdrop dismiss).
- **Accessible Directly From Inside the Game (`TitleScene.ts`, `ArtBookModal.ts`, `index.html`):** Added an **`ART BOOK`** button beside `CONTROLS` on the Title Screen (full keyboard `↑`/`↓`/`←`/`→` + `Enter`/`Space` and mouse/touch support) that opens the interactive Art Book smoothly inside a native `<dialog>` overlay without losing game state — with one-click `✕ BACK TO GAME` (`Esc`) and `↗ FULL PAGE` standalone access (`./artbook.html`).
- **Four Museum-Grade Pixel-Art Showcase Plates (`scripts/build-artbook-plates.mjs`):** Generated crisp nearest-neighbor showcase plates for *Sõssu's Pose & Animation Sheet*, *Friends & Mischief-Makers Roster*, *The Grand Bosses*, and *Treasures, Interactive Props & Biome Tiles*.
- **GitHub Markdown Art Book & Updated README (`docs/ARTBOOK.md`, `README.md`):** Published a richly illustrated Markdown companion Art Book in `docs/ARTBOOK.md` and referenced both the interactive web edition and GitHub edition prominently from `README.md`.

---

## [v2.1.1] — Full Keyboard Navigation Across Title, Level Select, Controls & Overlays (`feat/v2.1.1-full-keyboard-menu-navigation`)
- **Full Title Screen Keyboard Navigation (`TitleScene.ts`):** Navigate `PLAY ADVENTURE`, `LEVEL SELECT (20)`, and `CONTROLS & GUIDE` with `↑`/`↓` or `W`/`S` (golden highlight + animated `▶` cursor), confirm with `Enter`/`Space`, manually cycle rotating title backdrops with `←`/`→` or `A`/`D`, and toggle audio mute with `M`.
- **5-Chapter Level Select Keyboard Navigation (`TitleScene.ts`):** Switch chapters (`CH 1: PINE` .. `CH 5: FINAL`) with `←`/`→` or `A`/`D`, step through all 4 levels and `BACK` with `↑`/`↓` or `W`/`S` (auto-updating the live 16:9 postcard preview on every step), launch stages with `Enter`/`Space`, and return with `Esc`/`Backspace`.
- **Controls & Guide Modal Keyboard Navigation (`TitleScene.ts`):** Toggle between `TOUCH UI: AUTO/ON` and `CLOSE` using arrow keys, `WASD`, or `Tab`, confirm with `Enter`/`Space`, and close with `Esc`/`Backspace`.
- **In-Game Overlays & Victory Screen Keyboard Navigation (`HudScene.ts`, `VictoryScene.ts`):** Navigate Pause (`RESUME`, `RESTART WORLD`, `TITLE MENU`), Game Over (`TRY AGAIN`, `TITLE MENU`), World Clear (`NEXT WORLD →` / `VICTORY NAP ★`), and Victory Screen (`PLAY AGAIN`, `TITLE MENU`) with arrow keys/`WASD` + `Enter`/`Space`, paired with retro UI move/confirm SFX (`SoundEngine.ts`) and synchronized mouse-hover focus.

---

## [v2.1.0] — "Small Paws. Big Zoomies.", Rotating Title Backdrops, Victory Postcard & Full 20-Level Campaign (`feat/v2.1.0-20-level-campaign-courtyard-bog-title`)
- **New Catchphrase & Dynamic Rotating Title Screen Backdrops (`TitleScene.ts`):** Updated the Title Screen tagline to `"Small Paws. Big Zoomies."` and added smooth cross-fading full-screen 16-bit backdrops cycling across `title-hero`, `Summer Courtyard`, `Twilight Pine Bog`, `Autumn Woods`, `Cozy Living Room`, and `Christmas Snowdrift` with interactive indicator dots.
- **Commemorative Golden Courtyard Victory Postcard (`VictoryScene.ts`):** Upgraded the Grand Victory screen with the widescreen Golden Summer Courtyard postcard (`card-courtyard.png`) and full 60-diamond Sheltie ranking.
- **Two Brand-New 16-Bit Biomes — Summer Courtyard & Twilight Pine Bog:**
  - **Summer Courtyard (`bg-courtyard.png`, `tile-courtyard-top/fill`, `prop-trampoline.png`, `courtyard` BGM):** Sunlit stone garden patio, flowerbeds, festive party string lights, red garden shed, and **Blue Backyard Trampolines** for sky-high bounces!
  - **Twilight Pine Bog (`bg-bog.png`, `tile-bog-top/fill`, `prop-blueberry-bush.png`, `particle-firefly.png`, `bog` BGM):** Dreamy Estonian *raba* bog dusk vistas, weathered wooden duckboard boardwalks, wild cerulean blueberry bushes, and glowing drifting ambient **fireflies**!
- **Full 20-Level Campaign Across 5 Chapters (`1-1` through `5-4`, 60 Blue Diamonds):**
  - **Chapter 1 — Sunny Pine & Courtyard (`1-1`..`1-4`):** Pine Forest Run, Sunny Courtyard Bounce, Garden Party Zoomies, Pine Ridge Canopy.
  - **Chapter 2 — Autumn & Twilight Bog (`2-1`..`2-4`):** Submerged in Leaves, Twilight Bog Boardwalk, Firefly Blueberry Marsh, Crimson Canopy Storm.
  - **Chapter 3 — Living Room Showdown (`3-1`..`3-4`):** The Sinking Carpet, Sofa Cushion Acrobatics, Robo-Vac Hallway Blitz, Mega Robo-Vac Showdown (Boss ★).
  - **Chapter 4 — Christmas Snowdrift (`4-1`..`4-4`):** Snowflake Trail, Glacier Ice Rapids, Rolling Snowball Ridge, King Frosty-Bump's Castle (Boss ★).
  - **Chapter 5 — Four-Season Grand Finale (`5-1`..`5-4`):** Sunset Courtyard Sprint, Midnight Bog Crossing, Living Room Overdrive (Mega Robo-Vac Rematch ★), Starlight Snowdrift Finale (Grand King Frosty-Bump ★).
- **5-Chapter Tabbed Level Select with Live Postcard Preview:** Upgraded `LEVEL SELECT (20)` with chapter tabs, boss badges, per-level diamond counters (`◆ X/3`), and a live 16:9 story card preview panel.

---

## [v2.0.3] — Crisp 1:1 Hero Pixel Art, Steady Sitting Animation & Hand-Crafted World 2 & 3 Story Cards (`fix/v2.0.3-hero-crispness-sit-tilt-and-story-cards`)
- **Crisp 1:1 Hero Sprite Rendering (Zero Half-Pixel Aliasing):** Replaced non-integer `nearest` downscaling in `placeInFrame()` with clean `lanczos3` downsampling + crisp hard alpha silhouette cutoff across all Sõssu spritesheets (`CHAR_SCALE = RUN_SCALE = 0.236`), and set `this.player.setScale(1.0)` with aligned hitbox (`52×48`) so Sõssu renders at clean 1:1 sprite pixels matching all woodland critters and tiles while keeping her sleek proportions.
- **Fixed Weird Sitting Tilt Back-and-Forth in World 1:** Stored each diamond's fixed base `originY` so bobbing collectible tweens no longer flicker `isNearSecret()` on and off, kept Sõssu firmly level (`0°`) whenever standing, sitting, lounging, or sleeping, and limited the `"?"` curiosity indicator to upright standing only.
- **Museum-Grade Hand-Crafted 16-Bit Story Cards for Worlds 2 & 3:** Replaced World 2 (`card-autumn-world.png`) and World 3 (`card-living-room.png`) story cards with genuine hand-crafted 16-bit SNES pixel-art storybook illustrations matching Worlds 1 & 4 — inspired by Sõssu's real Estonian autumn meadow and cozy home heart-cushion photos.

---

## [v2.0.2] — Unified 16-Bit SNES Pixel-Art Overhaul: World 3 & 4 Backdrops, Story Cards, Bosses, Tiles & Props (`feat/v2.0.2-unified-16bit-art-polish`)
- **Hand-Crafted 16-Bit World 3 Living Room Backdrop (`bg-living-room.png`):** Rebuilt from scratch on a crisp `320×180` (`4×` nearest) 16-bit SNES pixel grid with exposed walnut ceiling beams, fairy-light garlands, warm botanical-stripe wallpaper, tall mullioned Nordic dusk windows with floral curtains looking out onto twilight pine mountains, stocked oak bookcases with trailing ivy, a terracotta brick hearth with crackling pixel flames, framed World 1 & World 2 miniature paintings, brass floor lamps, retro TV console, seamless grand tufted olive-teal sofa, oak wainscoting, honey-oak planks, and woven runner rug — eliminating empty walls and blurry non-pixel glows.
- **Hand-Crafted 16-Bit World 4 Christmas Snowdrift Backdrop (`bg-winter.png`):** Replaced flat geometric triangles with sculpted snow-capped alpine peaks, silky Bayer-dithered emerald & violet Aurora Borealis curtains, twinkling stars & crescent moon, multi-tier snow-laden pine forests, cozy snow-roofed red Nordic timber cottages with glowing windows & smoking chimneys, fairy-lit wooden fences, decorated Christmas spruces, and pillowy moonlit snowdrifts.
- **Unified 16:9 Pixel-Art Story Cards (Worlds 2 & 3):** Upgraded `card-autumn-world.png` with a gnarled mossy stump, lush dappled leaf ground, warm sunset sunbeams, and storybook-detail Real-Sõssu + Tabby Cat; refined `card-living-room.png` onto a clean 16-bit pixel palette featuring Sõssu with her shaggy pink heart cushion, peeking tabby cat, and gliding Robo-Vac.
- **Upgraded All 6 Basic Bosses, Enemies & NPCs to Tier-A 16-Bit Pixel Craft:** Rebuilt **Mega Robo-Vac Boss** from the 3D-shaded metallic chassis with armored gold bumpers, crimson emergency siren dome & dual laser visor eyes; sculpted **King Frosty-Bump Snowman Boss** with 5-tone snow shading, silk top hat, holly, knit scarf & glossy candy-cane scepter; upgraded **Frost-Spiky Ice Shroom** with faceted crystal spikes, **Rolling Snowball Gremlin** with lumpy multi-tone snow shading, **Friendly Husky Puppy** with crisp Siberian charcoal-silver markings & 3D festive jingle-bell collar, and **Spiky Chestnut Roller** with glossy mahogany shading & fierce squinting eyes.
- **Upgraded All Tiles, Props & Typography Consistency:** Replaced flat brick tiles & basic props across all 4 worlds with organic pebble soil & tufted grass/autumn leaves, high-contrast seamless honey-oak floor planks, ornate Persian carpets, plush velvet sofa cushions, sparkling translucent glacier ice, Nordic fieldstone masonry, shimmering layered wave water (matched seamlessly to the deep water fill), clapboard doghouse, luxury bolstered goal bed, garlanded Christmas trees, snow-capped fairy fences, beveled gift crates, shaded wildflowers/acorns/yarn balls, and unified pixel-font `"DANGER"` signs.

---

## [v2.0.1] — Strict Double-Jump, King Frosty-Bump Boss Fix, Uniform Hero Size, Authentic Sleep Palette & Camera/Gap Polish (`fix/v2.0.1-gameplay-polish-and-boss-fix`)
- **Fixed Infinite Mid-Air Jump Bug:** Replaced generic `body.touching.down` ground checks (which fired on mid-air collectible/enemy overlaps) with strict platform-only landing detection (`body.blocked.down` + explicit sinking-carpet collider flag + `85 ms` jump takeoff lockout) so Sõssu strictly performs ground jump + 1 mid-air Double Jump.
- **Fixed Missing King Frosty-Bump Snowman Boss in World 4:** Grounded all non-flying enemies and bosses cleanly above their platform top surface on spawn (`ey - displayHeight/2 - 4`) so King Frosty-Bump stands tall in the Christmas Snowdrift arena instead of falling through the floor, allowing World 4 to be properly fought and cleared.
- **Mega Robo-Vac BOOF-First Rule for Zoomies:** Zoomies Dash now bounces safely off Mega Robo-Vac with `"BOOF FIRST!"` unless Sõssu barks to stun it first, matching the stomp rule.
- **Unified Sleek Sõssu Proportions & Authentic Sleeping Colors:** Scaled standing, sitting, lounging, and sleeping poses down to match Sõssu's sleek running/jumping size (`0.218`, `1.08×` hero scale) and re-colored her curled sleeping animation with her authentic deep jet-black coat, smoky silver-grey plume tail, warm tan cheeks, and golden eyebrow pips.
- **Consistent 16:9 Pixel-Art Story Cards (Worlds 1–4):** Pixel-quantized World 3's card (`card-living-room.png`) to match the 16-bit pixel style and built a matching 16:9 widescreen pixel-art card for World 2 (`card-autumn-world.png`).
- **Camera Visibility & Bottom Gap Fixes:** Clamped vertical camera bounds (`top = 28, bottom = 610`) with a generous vertical deadzone so bottom landing platforms remain visible even when jumping onto upper ledges, and eliminated/widened narrow 1-tile bottom seams in Worlds 1 & 4 so every pit is cleanly fall-through-able.

---

## [v2.0.0] — Authentic Real-Sõssu Redesign, Hero Dynamic Zoom Camera, Zoomies Combat & World 4 Christmas Snowdrift (`feat/v2.0.0-real-sossu-zoomies-winter-world`)
- **Authentic Real-Sõssu Character Redesign & Expressions:** Rebuilt Sõssu's in-game sprites, HUD portrait, and celebration art directly from real-life photos — capturing her flowing snow-white chest mane, delicate fox snout, golden eyebrow pips, tiny white shoulder-nape spot, plush smoky-silver feathered brush tail, **Zoomies Dash** streaks, **Royal Crossed-Paws Lounge** (`10 s` idle stage between `5 s` Proud Sit and `15 s` Curled Sleep), and **Shaggy Pink Heart Cushion** victory pose.
- **New Multi-Season Title Screen & Real-Sõssu Story Cards:** Upgraded the Title Screen with panoramic HD pixel-art key art and added widescreen real-Sõssu story cards for World 1 (Mossy Log Overlook), World 3 (Shaggy Pink Heart Treasure), and World 4 (Christmas Snowdrift).
- **Dynamic Hero Camera & Natural Character Proportions:** Eliminated wasted repeating bottom bricks (`~13%` ground crust instead of `26%`), slimmed the top HUD to `72 px`, added **Option A/B hybrid framing** (`1.28×` desktop / `1.38×` mobile base zoom that smoothly zooms out to `1.12×`–`1.18×` while running fast or dashing with Zoomies), scaled **Sõssu prominently (`1.22×`)**, and scaled smaller woodland critters & collectibles naturally (`0.76×`–`0.82×`).
- **Zoomies Enemy-Defeat & Crate-Smash Combat Overhaul:** Active Zoomies Dash (plus a `95 ms` post-dash grace buffer) now smashes straight through enemies, spiky Frost-Shrooms, projectiles, and frosted gift crates with ascending combo bonuses and `35%` cooldown refund per smash — plus deals direct damage to bosses!
- **World 4: Christmas Snowdrift & King Frosty-Bump Snowman Boss:** Added a complete Nordic Winter / Christmas world featuring Aurora Borealis parallax, falling snow, fluttering red-and-gold knit winter scarf on Sõssu, fairy-lit fences, decorated Christmas trees, slippery glacier ice bridges, bouncy snowbank springs, Frost-Spiky Ice Shrooms (Zoomies-only!), Rolling Snowball Gremlins, Peppermint Candy Canes (`100%` Zoomies refill), Shaggy Pink Heart Cushion (`1-hit` Cozy Shield + `2 HP`), a Friendly Winter Husky Puppy, a 96-step festive sleigh-bell BGM track, and the towering 3-phase Snowman Boss **King Frosty-Bump**.

---

## [v1.3.0] — Mobile PWA Installability, Full-Screen Ultrawide Viewport & Landscape Lock (`feat/v1.3.0-mobile-pwa-fullscreen-landscape`)
- **Installable Mobile PWA:** Added `public/manifest.webmanifest` (`display: "fullscreen"`, `orientation: "landscape"`), a versioned offline-capable Service Worker (`public/sw.js`), Sõssu app icons (`icon-192x192.png`, `icon-512x512.png`, and `icon-maskable-512x512.png` with Android adaptive safe-zone framing), mobile web-app meta tags, and an in-game **INSTALL APP** button on the Title Screen when supported by the browser.
- **Edge-to-Edge Ultrawide Mobile Display:** Replaced fixed `1280×720` letterboxing with dynamic widescreen canvas sizing (`1280`–`1920` × `720`, locking vertical gameplay physics at `720px` while expanding horizontally to match 20:9–21:9 phone screens seamlessly) plus notch-safe HUD/Title anchoring and responsive re-layout across every scene (`BootScene`, `TitleScene`, `StoryCardScene`, `PlayScene`, `HudScene`, `VictoryScene`).
- **Landscape Orientation Lock & Portrait Rotate Overlay:** Added `MobileViewport` controller with one-tap Fullscreen + `screen.orientation.lock('landscape')` controls (on the Title Screen, in-game HUD, and automatic mobile play-tap trigger) plus a friendly **Rotate for Landscape** prompt overlay when holding a touch device vertically.

---

## [v1.2.1] — Uniform Sõssu Scale, Animated Sitting & Sleeping, Mushroom Facing & Sparkling Collectibles (`feat/v1.2.1-consistent-size-sit-sleep-collectibles`)
- **Consistent Sõssu Character Size:** Normalized all 12 Sõssu poses (`sossu-action-sheet`, `sossu-run-sheet`, `sossu-states-sheet`, `sossu-sit-sheet`, `sossu-sleep-sheet`) to a single uniform scale (`0.35`) inside a roomy `128×116` frame so standing frames, walking, running, sitting, sleeping, upward jump, and downward landing maintain Sõssu's exact same body size.
- **Animated Sitting & Sleeping:** Added 4-frame `sossu-sit-sheet.png` (wagging white-tipped tail + breathing with happy panting pink tongue out) and 4-frame `sossu-sleep-sheet.png` (gentle inhale/exhale ribcage breathing + floating `Zz`).
- **Updated Idle Progression Timers:** `5 s` without movement → sitting; `+10 s` sitting (`15 s` total) → sleeping.
- **Fixed Grumpy Mushroom Facing Direction:** Normalized the base Grumpy Mushroom sprite to look left so its gaze always matches its walking direction (looks left when moving left, right when moving right).
- **Animated Collectibles:** Added 4-frame sparkling/pulsing sprite-sheet animations for Golden Bones (`item-bone-sheet`), Blue Diamonds (`item-diamond-sheet`), and Heart Treats (`item-heart-treat-sheet`).

---

## [v1.2.0] — Browser Favicon, Complex Sõssu & Enemy Animations, Bulletproof Jumping/Trampolines & Audio Mute Fix (`feat/v1.2.0-animations-jump-audio-favicon`)
- **Browser Favicon:** Generated crisp rounded icons of Sõssu's face (`favicon-32x32.png`, `favicon-64x64.png`, `apple-touch-icon.png`) and linked them in `index.html`.
- **Complex Sõssu Animations (`sossu-states-sheet.png` + `sossu-walk`):**
  - Added idle progression: standing alert → **sitting neatly** after 4s → **curled up sleeping with floating `Zz` bubbles** after 10s (wakes immediately on any input).
  - Added distinct **Upward Jump** (angled upward while rising) and **Downward Landing** (angled downward reaching for the ground while descending) poses.
  - Added a natural 4-paw **Walking** cycle (`sossu-walk`) that transitions smoothly into the full 4-frame **Gallop** (`sossu-run`) as Sõssu accelerates.
- **Character-Specific 4-Frame Enemy & NPC Animations:** Replaced scale-stretching with genuine 4-frame animated sprite sheets for Grumpy Mushroom (marching feet), Squirrel (wagging tail & hop), Crow (wing-flapping flight), Tabby Cat (prowling legs & swishing tail), Friendly Golden Dog (happy wagging tail), Robo-Vacuum (spinning brushes & scanning LEDs), and Mega Robo-Vac.
- **Bulletproof Jumping & Trampolines:** Guarded ground-stick velocity so upward jumps and Sofa Cushion / Spring Leaf Pile launches (`-1080 px/s`) are never overwritten, added takeoff separation & `240 ms` spring cooldown (fixing repeated bounce sound loops), and added a `75 ms` minimum jump impulse window so quick taps always jump reliably.
- **Audio Mute & Duplicate-Music Fix:** Routed all Web Audio output through a `masterGain` node for instant silence on mute, guaranteed single-timer cleanup inside `startBgmLoop()` so re-enabling sound can never play music twice, and added `tests/SoundEngine.test.ts`.

---

## [v1.1.1] — Fix Scrolled Overlay Buttons, Magenta Sprite Borders & Run-Animation Jitter (`fix/v1.1.1-buttons-despill-anim`)
- **Fixed Unclickable Overlay Buttons:** Moved Pause, Game Over (*"Nap Time!"* — `TRY AGAIN` / `TITLE MENU`), and World Clear (`NEXT WORLD →` / `VICTORY NAP ★`) modals out of the scrolled `PlayScene` container into screen-fixed `HudScene` with `Enter`/`Space` keyboard shortcuts, so every button works reliably from any point in a level.
- **Removed Magenta Borders on All Sprites:** Added multi-pass edge despill & enclosed paw-gap magenta cleanup in `scripts/build-assets.mjs`, converting JPEG-blended purple outline pixels into crisp charcoal (`#171a26`) outlines across Sõssu, enemies, and NPCs.
- **Eliminated Run-Animation Jitter:** Fixed alternating ground-contact loss (`blocked.down`) by applying a steady downward ground-stick velocity when grounded, adding a `90 ms` airborne animation grace window, and tuning Sõssu's 4-frame run cycle to a smooth `8 fps`.

---

## [v1.1.0] — HD Graphics, Smooth Animations, Double Jump, One-Way Platforms & Long Soundtracks (`feat/hd-graphics-animations-v1.1`)
- **True Native `1280×720` HD Rendering & Razor-Sharp Text:** Upgraded canvas resolution 4× from `640×360` to native `1280×720`, rebuilt all sprites, tiles (`64×64`), portraits (`96×96`), comic panels (`400×400`), and seamless mirrored backgrounds (`2560×720`) at 2× HD, and upgraded all HUD, Title, Story Card, Pause, and Controls text to crisp `13px–52px` (`resolution: 2`).
- **Proper 4-Paw Standing Pose & Smooth Non-Flickering Animations:** Generated unified side-profile 4-frame Run Cycle (`sossu-run-sheet.png`) and 4-frame Idle/Jump/Bark (`sossu-action-sheet.png`) sprite sheets for Sõssu with proper Phaser animations (`sossu-idle`, `sossu-run`, `sossu-jump`, `sossu-fall`, `sossu-boof`) — eliminating pose flickering and half-standing alignment. Added smooth organic movement animations for all enemies and friendly dog NPCs (mushroom squash-waddle, squirrel hop, crow wing-flap, cat prowl, chestnut continuous spin, Robo-Vac hum).
- **Higher Jump & Playful Mid-Air Double Jump:** Tuned single jump height (~3.2 tiles) and added a mid-air Sheltie Double Jump (resets on landing, stomp, or trampoline/cushion bounce) with paw-puff ring effect and dedicated SFX, backed by automated platform-reachability tests.
- **One-Way Jump-Through Floating Platforms & Carpets:** Enabled top-only collision on all floating platforms and sinking Persian carpets so Sõssu can jump smoothly UP through platforms from underneath — including from bouncy sofa cushions and springy leaf piles directly beneath upper shelves.
- **Long Multi-Section Chiptune Soundtracks:** Expanded every BGM track (`title`, `forest`, `autumn`, `living`, `victory`) from 16-step (~3s) loops into rich 64–96 step (~16–20s) multi-section compositions with melody, harmony, walking bass, and soft percussion.

---

## [v1.0.0] — Initial Public Release

### PR #7 — Browser QA, Visual Polish & v1.0.0 Release (`feat/qa-polish-v1`)
- Verified all 3 worlds, Title Screen, Comic Story Cards, HUD, Pause/Restart, and Touch UI live in the browser with `0` console errors and `0` broken assets.
- Upgraded all 3 parallax backdrops (`bg-forest`, `bg-autumn`, `bg-living-room`) to `1280×360` mirrored seamless scrolling strips to eliminate horizontal wrap seams.
- Polished HUD world-title spacing so it never overlaps the 8th heart, deferred the World 3 `MEGA ROBO-VAC` boss HP bar until Sõssu enters the finale arena, added crisp `"Danger"` text onto water hazard signs, framed Story Card header sparkles cleanly outside titles, added full-screen modal dimmers on Title Screen, clarified Controls & Guide keybinds, and added `keydown` edge latches in `InputManager` so ultra-fast taps and `Escape` after restart are never missed.
- Bumped package to `v1.0.0` and verified production deployment to GitHub Pages.

### PR #6 — Title Screen, Comic Story Cards, Web Audio Synthesizer & Touch Controls (`feat/story-audio-touch`)
- Added animated `TitleScene` featuring scrolling Pine Forest parallax, bouncing Sõssu, **World Select** (Worlds 1–3 with diamond progress), **Controls & Sheltie Guide** modal, and audio mute toggle.
- Added `StoryCardScene` styled after `docs/references/vignettes-story.jpg` (starry/hearted navy backdrop framing *The TV Critic*, *Submerged in Leaves*, and *The Sinking Carpet*) and `VictoryScene` (*Cozy Nap Achieved!* with final score, bones, `X/9` diamonds, and Sheltie rank).
- Built zero-dependency Web Audio `SoundEngine` (`src/game/audio/SoundEngine.ts`) featuring Sõssu's bright **high-pitched European Sheltie bark (`"yip-boof!"`)**, friendly dog chimes, cat/crow reactions, bone/diamond fanfares, and looping chiptune BGM tracks for Title, Forest, Autumn, Living Room, and Victory.
- Built responsive multi-touch overlay (`src/game/ui/TouchControls.ts`) with auto-detection on touch screens and manual toggle in Controls.

### PR #5 — Levels 2 & 3, Mega Robo-Vac Finale & Save Persistence (`feat/levels-2-3-progression`)
- Added **World 2 — Submerged in Leaves** (`level2AutumnLeaves.ts`): golden autumn woods, drifting falling leaves, Boof!-rustled loot leaf piles, springy leaf-pile launchers, Mischievous Fence Cats (bark & chase for Zoomies speed boosts), Swooping Crows carrying secret gems, and Spiky Chestnut Rollers (flip with Boof! before stomping).
- Added **World 3 — Living Room & The Sinking Carpet** (`level3LivingRoom.ts`): sagging/respawning Persian carpet platforms, bouncy sofa cushions, yarn-tossing House Cats, zooming Robo-Vacuums, and the 3-hit **Mega Robo-Vac** finale mini-boss with Boss HP HUD bar and 360° Sheltie celebration spin.
- Added `SaveStore` (`src/game/systems/SaveStore.ts`) persisting unlocked worlds, high scores, collected Blue Diamonds (`X/9`), and audio mute preference in `localStorage`, plus unit tests (`tests/SaveStore.test.ts`).

### PR #4 — Level 1: Pine Forest Run, Mockup-Faithful HUD & Critter AI (`feat/level-1-pine-forest`)
- Added strongly-typed `LevelData` format (`src/game/levels/types.ts`) and handcrafted **World 1 — Pine Forest Run** (`level1PineForest.ts`) anchored to `docs/references/gameplay-mockup.jpg`.
- Built `HudScene` matching the mockup: framed Sõssu portrait, 8 pixel hearts, golden `BONES` counter, 6-digit zero-padded `SCORE`, 3 secret Blue Diamond slots, `ZOOM` readiness bar, and Pause/Mute controls.
- Built full `PlayScene` featuring Grumpy Mushrooms, acorn-lobbing Forest Squirrels, shiny-loot-dropping Cheeky Crows (startled by high-pitched **Boof!**), Friendly Trail Dog checkpoint NPC (play-bow & `♥` hearts, never barked at), `"Danger"` water hazards, curiosity head-tilt near secrets, 360° Sheltie celebration spin, Pause/Game Over/World Clear overlays, and `GameState` scoring.
- Added unit tests for `GameState` (`tests/GameState.test.ts`) and level integrity (`tests/Levels.test.ts`).

### PR #3 — HD Pixel-Art Asset Pipeline (`feat/pixel-art-pipeline`)
- Added reproducible `sharp`-based sprite extraction & pixel-art asset builder (`scripts/build-assets.mjs`, `npm run assets:build`).
- Generated & sliced transparent HD pixel-art sprites anchored to `docs/references/`:
  - **Sõssu** (4 right-facing poses: idle, run, leap, high-pitched barking watchdog stance) + framed HUD portrait cropped from `hero-sossu.jpg`.
  - **Critters & NPCs:** Grumpy Mushroom, Acorn Squirrel, Cheeky Crow, Mischievous Tabby Cat, Friendly Trail Dog NPC, Robo-Vacuum, Spiky Chestnut Roller, and Mega Robo-Vac mini-boss.
  - **3 World Parallax Backdrops (`640×360`):** Pine Forest Run, Submerged in Leaves (Autumn Woods), and Living Room & The Sinking Carpet.
  - **Comic Story Cards:** Cropped *The TV Critic*, *Submerged in Leaves*, and *The Sinking Carpet* panels directly from `vignettes-story.jpg`.
  - **Tilesets, Collectibles & Props:** Seamless 32×32 Forest/Autumn/Living Room tiles, Sinking Persian Carpet, Bouncy Sofa Cushion, Water tiles, `"Danger"` sign, Leaf Pile, Checkpoint Doghouse, Cozy Goal Bed, Golden Bone, Blue Diamond, and Pixel Hearts.
- Added typed `IMAGE_ASSETS` manifest (`src/game/assets.ts`), preloader bar in `BootScene`, and asset integrity unit test (`tests/AssetsManifest.test.ts`).

### PR #2 — Core Engine & Mario-Feel Movement (`feat/core-engine-movement`)
- Scaffolded the Phaser 3 + TypeScript + Vite + Vitest web application configured for crisp `640×360` pixel-art scaling and GitHub Pages (`./` base).
- Implemented `MovementController` with Mario-style variable jump height, `100 ms` coyote time, `120 ms` jump buffering, agile Sheltie turnaround, stomp bounce, **Boof!** bark cooldown (automatically switching to a happy **play-bow + `♥`** near friendly dogs), **Zoomies** dash with cat-chase cooldown bonus, and curiosity head-tilt near secrets.
- Added unified `InputManager` supporting Keyboard (`Arrows`/`WASD`, `Space`, `Z`/`J`/`F`, `Shift`/`X`/`K`) and HTML5 Gamepad controllers.
- Added playable `SandboxScene` movement playground and comprehensive Vitest unit tests (`tests/MovementController.test.ts`).

### Bootstrap — Repository, Specification & GitHub Pages Setup (Initial Commit)
- Initialized Git repository and public GitHub remote (`tarmopr/platform-game-sossu`).
- Added original hero, vignette, and gameplay reference art under `docs/references/`.
- Authored full game design & technical specification in [`docs/SPEC.md`](docs/SPEC.md), including Sõssu's female European Shetland Sheepdog character profile, social reactions (friendly to dogs, barking/chasing cats, startling crows, policing mischief), and authentic Sheltie breed behaviors.
- Authored PR-by-PR implementation roadmap in [`docs/PLAN.md`](docs/PLAN.md).
- Added [`README.md`](README.md), PR template (`.github/pull_request_template.md`), and automated GitHub Pages deployment workflow (`.github/workflows/deploy-pages.yml`).
