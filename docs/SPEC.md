# Sõssu's Adventure — Game Design & Technical Specification

> A modern HD pixel-art 2D side-scrolling platformer starring **Sõssu**, an energetic, clever female European Shetland Sheepdog, built as a fast, playable web app with **Phaser 3 + TypeScript + Vite** and deployed via **GitHub Pages**.

---

## 1. Hero Character Profile: Sõssu (European Shetland Sheepdog)

- **Breed & Appearance:** Female **European Shetland Sheepdog (Sheltie)** — compact, nimble, fine-boned build with a lush tricolour double coat (glossy charcoal-black back, fluffy white ruff and paws, warm tan cheeks/eyebrows/legs), sweet fox-like expression, gently tipped ears, expressive dark brown eyes, and a plumed tail.
- **Personality:** Energetic, friendly, very smart, playful, curious, and an alert little watchdog who loves keeping order.
- **Voice:** Distinctly **high-pitched, bright Sheltie bark** (`"yip-boof!"` / `"boof!"`) — crisp and melodic rather than a deep bass bark.
- **Social & Behavioral Rules (Driven Directly into Gameplay):**
  - **Loves Other Dogs (Never Barks at Them):** Friendly dog NPCs appear near parks, checkpoints, and cozy spots. Sõssu **never barks** at fellow dogs — pressing Boof! or walking up to a dog friend triggers a happy **play-bow, wagging tail, and floating `♥` hearts** (and dog friends cheer her on or share a treat/checkpoint blessing!).
  - **Cats (Bark & Chase!):** Mischievous neighborhood cats perch on ledges, fences, and furniture. Barking startles them into bolting/vaulting away (clearing paths or knocking down hidden bones), and chasing a scampering cat grants Sõssu a brief burst of playful **Zoomies** momentum.
  - **Birds / Crows (Bark to Scold & Startle!):** Clever, cheeky **Crows** swoop or perch holding shiny treasures (Golden Bones or hidden Blue Diamonds). Sõssu's high-pitched bark startles crows into dropping their shiny loot and flapping off!
  - **Mischief & Running Monitor ("Behave!"):** True to her watchdog/herding nature, Sõssu automatically gets extra alert whenever a critter **runs fast** (scurrying squirrels, darting cats, speeding Robo-Vacuums) or **makes mischief** (tossing acorns, kicking leaves, tipping props). Her bark calls them out to behave — interrupting mischief animations and briefly stunning/halting runners.
- **Authentic European Sheltie Breed Traits (Animations & Game Feel):**
  - **Agility Champion:** Light-footed, springy jump arcs, effortless air control, and instant turnaround inspired by Sheltie agility courses.
  - **The "Sheltie Spin" (360° Joy Spin):** Celebratory rapid 360° spin with perked ears and flying ruff when starting Zoomies, finding a Blue Diamond, or clearing a stage.
  - **Curiosity Head-Tilt (Secret Radar):** When Sõssu pauses near a hidden ledge, buried leaf-pile treat, or secret Blue Diamond, she tilts her head with perked ears and a tiny `?` sparkle cue — rewarding observation with smart Sheltie intuition.
  - **Herding Instinct & Alert Idle:** Alternates between attentive ear-perked scanning, a playful front-paw **play-bow**, and curling into a fluffy ball (`ZzZ`) when resting on cozy carpets.

---

## 2. Visual Direction & Reference Art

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
- **Pixel Typography & Estonian Diacritics:** Use a Latin-Extended pixel font (e.g., `Press Start 2P` / `Silkscreen` with Latin-Extended glyph coverage) so `õ` / `Õ` in **Sõssu** renders crisply everywhere in-game; keep repo slugs, URLs, and filenames ASCII (`platform-game-sossu`, `hero-sossu.jpg`).
- **Target Framerate:** Smooth 60 FPS with delta-independent physics.

---

## 3. Core Gameplay & Mechanics

### 3.1 Movement & Mario-Style Jumping
- **Horizontal Movement:** Agility-champion responsiveness — snappy acceleration, crisp ground stop, nimble herding turnaround, responsive air control, automatic sprite flipping, and dust puffs on takeoff and landing.
- **Variable Jump Height:** Tapping jump gives a short hop; holding jump reaches full arc height (releasing early cuts upward velocity).
- **Coyote Time:** `100 ms` grace window to jump after running off a ledge.
- **Jump Buffering:** `120 ms` input buffer before touching ground so consecutive jumps feel effortless.
- **Enemy Stomp:** Landing on top of stompable enemies bounces Sõssu upward (holding jump gives a high bounce), defeats or damages the enemy, spawns a pop particle burst, and increments stomp combo score.

### 3.2 "Boof!" High-Pitched Bark Wave Attack
- Triggered by `Z` / `J` / `F` (Gamepad `X`, or Touch **Boof!** button).
- Emits a bright, **high-pitched Sheltie bark** + short-range stylized sonic arc and comic `"boof!"` / `"yip!"` bubble in Sõssu's facing direction (suppressed into a friendly play-bow + `♥` if facing a friendly dog NPC!).
- **Effects:**
  - **Stops Mischief & Runners ("Behave!"):** Interrupts running/mischief-making enemies (scurrying squirrels tossing acorns, grumpy mushrooms, zooming Robo-Vacuums), stunning and knocking them back for ~2.0 seconds.
  - **Chases Mischievous Cats:** Sends perched/prowling cats scampering away, often knocking loose hidden bones or opening shortcuts (and briefly boosting Sõssu's chase speed).
  - **Startles Crows & Birds:** Scares swooping or perched crows into dropping stolen shiny loot (bones or secret Blue Diamonds) and flying off.
  - **Interactive World:** Rustles autumn **Leaf Piles** in Level 2 to reveal hidden treats or trigger upward leaf bursts, and nudges household props in Level 3.
- **Cooldown:** `650 ms` to keep combat rhythmic and fair.

### 3.3 Zoomies Dash
- Triggered by `Shift` / `X` / `K` (Gamepad `B` / `RT`, or Touch **Zoomies** button).
- Opens with a snappy Sheltie hop/spin burst and propels Sõssu forward (`~280 ms` duration) with fluffy white motion-trail afterimages (matching the jump trail style in `gameplay-mockup.jpg`) and brief horizontal momentum across wide gaps.
- **Tactical Cooldown (`6.0 s`):** A deliberate recharge so Zoomies is a strategic tool (saved for wide gaps, Frost-Shrooms, gift crates and enemy clusters) rather than something to spam every jump. A `ZOOM` bar in the HUD fills as it recharges, then **pulses gold with a short chime** the moment it is ready.
- **Skill-Based Recharge Bonuses:** Good play shortens the wait — each **Golden Bone** shaves `0.4 s`, each **enemy stomp** shaves `1.0 s`, a **Zoomies smash** refunds `20%` (capped at **once per dash**, so enemy clusters cannot be chained endlessly), and **chasing a startled cat** recharges `1.25×` faster.
- **Instant Refills:** **Peppermint Candy Canes** and the **Winter Husky** friend refill Zoomies to `100%` immediately.
- **Balance Notes:** The values live in `PHYSICS_CONFIG` (`zoomiesCooldownMs`, `zoomiesBoneRefundMs`, `zoomiesStompRefundMs`, `zoomiesSmashRefundFraction`) so they are easy to tune after playtesting.

### 3.4 Health, Hazards & Checkpoints
- **HP Bar:** 8 hearts (matching the mockup: 8 red filled / empty pixel hearts).
- **Damage & i-Frames:** Taking enemy contact damage deducts 1 heart, applies gentle knockback, and grants `1200 ms` of invulnerability frames (blinking sprite).
- **Water / Pit Hazards:** Marked with pixel `"Danger"` signs. Falling into water or off the bottom of the world deducts 1 heart and starts a **smooth respawn sequence** at the last safe checkpoint (or level start):
  1. **Splash Beat (`~320 ms`):** splash sound, water particles, small camera shake and a `SPLASH!` bubble — Sõssu is hidden and all physics/velocity are cleared so the mistake registers.
  2. **Sparkle Drop-In (`~380 ms`):** Sõssu fades in with sparkles and drops gently onto the checkpoint with zero velocity.
  3. **Input Lockout & Release-Safe Guard:** all input is ignored for `~240 ms`, and any *held* direction key must be released (or `1.2 s` must pass) before horizontal movement resumes — so a key still held from the fall can never walk her straight back into the pit.
  4. **Respawn i-Frames (`1.5 s`):** blinking invulnerability so nearby enemies cannot cheap-shot her on arrival.
- **Checkpoints & Friendly Dogs:** Mid-level doghouse/flagpole checkpoints — often accompanied by a friendly dog NPC who greets Sõssu with tail wags and hearts (never barked at!) — save respawn position and play a celebratory chime.
- **Healing:** Collecting enough **Golden Bones** (`25` in Chapters 1–3, rising to `28` in Chapter 4 and `30` in Chapter 5) or picking up rare Heart Treats restores `+1 HP` (up to 8).

### 3.5 Collectibles & Scoring
| Collectible | Effect | Points |
| :--- | :--- | :--- |
| **Golden Bone** | Increments `BONES` counter; every 25 restores `+1 HP` | `+100` |
| **Blue Diamond (Secret)** | 3 hidden per level (9 total); tracked per level | `+500` |
| **Enemy Stomp** | Defeats enemy (scales with airborne stomp chain) | `+200` (×combo) |
| **Level Clear Bonus** | Remaining HP × 250 + time bonus | Variable |

Score displays as a 6-digit zero-padded counter (`SCORE: 004500`).

### 3.6 Progressive Difficulty Curve & Mastery Badges

Difficulty rises gradually across the five chapters (`src/game/systems/DifficultyCurve.ts`) so early levels teach and later levels reward mastery. Each chapter has a star rating shown on the **Story Card**, **Level Select** chapter heading and **World Clear** screen.

| Chapter | Rating | Enemy Speed | Projectile Cadence / Speed | Carpet Sink Speed | Ice Grip | Boss Tuning |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 — Sunny Pine & Courtyard | `★☆☆☆☆` BREEZY | `0.88×` | slower / `0.90×` | `0.85×` | normal | — |
| 2 — Autumn & Twilight Bog | `★★☆☆☆` LIVELY | `1.00×` | baseline | `1.00×` | normal | — |
| 3 — Living Room Showdown | `★★★☆☆` TRICKY | `1.12×` | faster / `1.08×` | `1.22×` | normal | Mega Robo-Vac `3 HP`, slightly quicker |
| 4 — Christmas Snowdrift | `★★★★☆` CHALLENGING | `1.22×` | faster / `1.16×` | `1.32×` | slipperier | King Frosty-Bump `4 HP`, quicker |
| 5 — Four-Season Grand Finale | `★★★★★` MASTER | `1.32×` | fastest / `1.24×` | `1.46×` | slipperiest | Rematch bosses get **+2 HP** (Overdrive `5 HP`, Grand King `6 HP`), faster attacks and shorter stun windows |

- Stage 4 of every chapter adds a small extra speed bump (`+0.04×`).
- Player health stays at 8 hearts in every chapter (kid-friendly); difficulty comes from faster, denser hazards and tougher bosses rather than from a smaller safety net.
- **Mastery Badges** (saved per level, shown on the Level Select list and World Clear screen): `♥ NO-DAMAGE PAW` (cleared without losing a heart), `◆ ALL 3 DIAMONDS`, and `⚡ SPEED ZOOMIE` (cleared under the par time: `70 s` normal levels, `95 s` boss levels).

---

## 4. Levels & World Progression (v1.0)

> **Note:** This section describes the original v1.0 scope. The game has since grown into a **20-level, 5-chapter, 6-biome campaign** with four boss fights and a progressive difficulty curve — see section 3.6 above, [`ARTBOOK.md`](ARTBOOK.md) for the full level atlas, and [`RELEASELOG.md`](../RELEASELOG.md) for history.

Version 1.0 includes **3 handcrafted levels** inspired directly by the reference art and Sõssu's Sheltie personality, connected by comic story cards:

### Level 1 — Pine Forest Run
- **Visuals:** Directly faithful to `gameplay-mockup.jpg` — blue sky, drifting clouds, distant misty peaks, layered pine silhouettes, detailed oak/pine trees, grassy dirt tiles with wildflowers, foreground bushes, and `"Danger"` water gaps.
- **Gameplay Flow:** Onboarding jump arcs, golden bone trails guiding leaps, first Grumpy Mushrooms & Acorn Squirrels, cheeky perched **Crows** holding shiny loot, a friendly dog NPC at the mid-level checkpoint (play-bow + `♥`!), Boof! tutorial, Zoomies wide-gap jump, and 3 hidden Blue Diamonds on elevated/secret ledges.
- **NPCs & Enemies:**
  - *Grumpy Mushroom:* Patrols ledges, turns at edges/walls; defeated by stomp or scolded/stunned by Boof!.
  - *Forest Squirrel:* Scurries quickly and makes mischief by lobbing acorns; defeated by stomp or halted mid-mischief by Boof!.
  - *Cheeky Crow:* Perches on branches or swoops overhead clutching shiny items; bark (`Boof!`) to startle it into dropping bones/diamonds and flying away.
  - *Friendly Trail Dog (NPC):* Wags tail by the checkpoint; Sõssu greets with a happy play-bow and hearts instead of barking.

### Level 2 — Submerged in Leaves
- **Visuals:** Inspired by the *Submerged in Leaves* vignette — crisp golden-amber autumn sky, red/orange foliage parallax, drifting animated falling leaves, warm earthy tiles.
- **Signature Mechanics:**
  - **Interactive Leaf Piles:** Rustle with **Boof!** to uncover hidden bones/diamonds (hinted by Sõssu's curious head-tilt nearby!), or jump into deep springy leaf piles to launch high to upper forest canopy paths.
  - **Cat Chase & Autumn Wind Gaps:** Wider chasms designed around Zoomies dashes, mid-air bone trails, and chasing startled neighborhood cats along canopy ledges.
- **NPCs & Enemies:** Acorn Squirrels, Swooping Crows, *Mischievous Fence Cats* (bark to make them bolt and knock down bonus treats, then chase for speed bursts!), and *Spiky Chestnut Rollers* (curl and roll fast — call them out with **Boof!** to flip/stun them first!).

### Level 3 — Living Room & The Sinking Carpet
- **Visuals:** Inspired by *The TV Critic* and *The Sinking Carpet* vignettes — cozy evening home interior with wooden floors, patterned Persian rugs, glowing retro TV playing a Mario-like screen, framed dog portraits, bookshelves, and plush sofas.
- **Signature Mechanics:**
  - **Sinking Carpet Platforms:** Patterned rugs suspended across gaps that gently sag/sink under Sõssu's paws, encouraging brisk agility platforming and Zoomies hops.
  - **Bouncy Sofa Cushions:** High-bounce spring pads to reach upper bookshelf secrets.
- **NPCs, Enemies & Finale:**
  - *Mischievous House Cat:* Knocks yarn balls off bookshelves — bark (`Boof!`) to scold it into hopping off and clearing the shelf!
  - *Zooming Robo-Vacuum:* Slides briskly across floors/tables (dodge, stomp top button, or Boof! to halt/reverse its mischief).
  - *Finale Encounter — Mega Robo-Vac:* A playful 3-hit mini-boss tearing through the living room (dodge sweeps, scold with high-pitched Boof! to stun and expose its top power button, stomp 3 times), followed by Sõssu's 360° Sheltie celebration spin before curling up on the cozy rug!

---

## 5. UI, HUD & Story Presentation

### In-Game HUD (Faithful to `gameplay-mockup.jpg`)
- **Top-Left:** Framed pixel portrait of Sõssu, `HP` label + 8 pixel hearts, `BONES: XX`, `SCORE: XXXXXX`.
- **Top-Right:** Level Diamond slots (`0/3` filled blue diamonds), `ZOOM` recharge bar (pulses gold when ready), and compact icon buttons: Fullscreen (when supported), **Music** (`♪` / `♪✕`), **Sound Effects** (`FX` / `FX✕`), and Pause (`||`).

### Screens & Comic Story Cards
- **Title Screen:** Animated parallax forest scene, Sõssu idle animation, pixel logo, `PLAY ADVENTURE`, `LEVEL SELECT (20)`, `CONTROLS`, `ART BOOK` (opens the interactive Official Art Book in-game), and separate `BGM` / `SFX` toggles. All menus are fully keyboard-navigable.
- **Comic Story Cards:** Deep-navy bordered panels decorated with pixel hearts & stars (matching `vignettes-story.jpg`), shown before each level and on victory:
  - *Intro:* **The TV Critic** — Sõssu watches a platformer on TV (`"boof?"`) and bounds into adventure.
  - *Before Level 2:* **Submerged in Leaves** — Sõssu bursts out of autumn foliage (`"! ♥"`).
  - *Before Level 3:* **The Sinking Carpet** — Racing home across the wild living room toward nap time.
  - *Victory:* **Cozy Nap** — Sleeping Sõssu (`ZzZ`) on the rug with full stats (Total Score, Bones, Diamonds `X/9`, Clear Time).
- **Pause, Game Over & World Clear Overlays:** Clean pixel-art framed menus with keyboard focus — Pause offers `Resume`, side-by-side `BGM` / `SFX` toggles, `Restart World` and `Title Menu`; World Clear shows difficulty stars, clear time, score breakdown and any earned Mastery Badges.

---

## 6. Controls & Device Support

| Action | Keyboard | Gamepad (Standard) | Mobile Touch |
| :--- | :--- | :--- | :--- |
| Move Left / Right | `←` / `→` or `A` / `D` | D-Pad / Left Stick | On-screen Left / Right buttons |
| Jump (hold for higher) | `Space` / `↑` / `W` | `A` (South button) | On-screen **JUMP** button |
| Boof! (Bark Wave) | `Z` / `J` / `F` | `X` (West button) | On-screen **BOOF** button |
| Zoomies (Dash) | `Shift` / `X` / `K` | `B` (East) / `RT` | On-screen **DASH** button |
| Pause | `Esc` / `P` | `Start` | Top-right Pause icon |
| Toggle Music (BGM) | `M` | — | Top-right `♪` icon |
| Toggle Sound Effects (SFX) | `N` | — | Top-right `FX` icon |

- **Touch Controls (v2.4.0 Mobile Ergonomics):** Appear automatically on coarse-pointer / touch devices and can also be forced ON in the Controls modal. Features a unified **Sliding D-Pad** (roll thumb left/right with hysteresis, zero lift), a **diagonal Thumb-Arc cluster** (inward enlarged circular `JUMP`, inner-left `BOOF`, upper-right `DASH` with a **live golden SVG radial Zoomies cooldown ring**), **24% Ghost Glass transparency** (no blur), `-8 px` invisible hit-slop, optional Android micro-haptics, safe-area inset margins, and fluid `clamp(54px, 17.5dvh, 84px)` scaling across `16:9` phones, `19.5:9` flagships, and `4:3` tablets.
- **Player Customization (v3.0.0–v3.4.0 Tabbed Controls & Settings Modal):** Organized into four clean tabs mirroring Level Select (`CONTROLS` | `PLAY & STYLE` | `AUDIO` | `TOUCH (MOBILE)`) and persisted in `localStorage` (`SaveStore.ts`) — **Cozy Wardrobe Outfit** (with unlock hint), **Assist Mode** (`+80 ms` coyote time, `1.5×` faster Zoomies recharge, `2×` post-hit i-frames, zero-HP pit/water rescue), **Reduce Shake**, **Ghost Sõssu Replay**, independent **BGM / SFX** mute & volume (`25%–100%`), and cleanly separated mobile **Touch UI / Glass / Size / Down Btn / Haptics** controls.
- **One-Way Drop-Through, Fluffy Pounce & Sniff-Trail (v2.5.0–v3.3.1):** Press `↓` / `S` on desktop (or **swipe `▾` down on the Sliding D-Pad** / enable the optional **`DOWN BTN`** Ghost Glass **`▼`** button on mobile) to drop smoothly down through floating platforms when grounded or trigger a **Fluffy Pounce** fast-fall (`980 px/s`) mid-air; pause near hidden diamonds or secret leaf piles for golden **Sniff-Trail** scent sparkles.
- **Multi-touch supported** (hold direction + tap Jump/Boof/Dash simultaneously).
- **Version Badge (v3.0.1):** Subtle bottom-right Title Screen label (`vX.Y.Z`) auto-injected from `package.json` via Vite `define`.
- **Phases 1–3 Craft & Performance (v3.3.0):**
  - **Indoor & Seasonal Worldcraft:** Dedicated 16-bit Living Room props (`potted-plant`, `yarn-basket`, `floor-lamp`, `throw-pillow`) across `3-1`–`3-4` & `5-3`, plus Autumn props in `2-4`.
  - **Dynamic Time-of-Day Atmospheres:** `1-3` golden morning, `5-1` warm sunset courtyard, `5-2` cool midnight indigo, `5-4` starlight aurora.
  - **Sheltie Herding Bark:** `BOOF!` gently draws nearby Golden Bones (`< 220 px`) toward Sõssu.
  - **Friendly Dog Play-Date Bonus:** First greeting at a checkpoint dog heals `+1 HP` and triggers `8 s` of sparkling rainbow **Buddy Cheer**.
  - **Progress Paw-Bar & Story Card Tips:** Minimalist HUD bar tracking spawn → halfway doghouse → cozy goal bed, plus stage-colored Story Card frames & rotating 1-line tips.
  - **Fast Startup Lazy Loading:** `BootScene` loads core assets + Chapter 1 eagerly while `TitleScene` silently queues remaining HD backdrops & story cards in the background.
  - **Photo Mode, Boss Rush & Auto-Synced `sw.js` (v3.5.0):** Pause menu **`PHOTO`** hides HUD & touch controls for clean postcard screenshots; Level Select **`★ BOSS RUSH`** chains `3-4` → `4-4` → `5-3` → `5-4` → Victory; Vite auto-injects `package.json`'s version into `dist/sw.js`; Story Cards rotate **14** helpful tips.

---

## 7. Audio Architecture

Built with a zero-dependency **Web Audio API** retro-modern synthesizer (`src/game/audio/SoundEngine.ts`) so audio never fails due to missing codecs or broken links:
- **SFX:** Jump boing, stomp bounce, **high-pitched bright Sheltie bark (`"yip-boof!"`)**, happy dog-friend heart chime, startled cat meow/scamper, crow caw/flutter, golden bone sparkle chime, blue diamond fanfare, zoomies whoosh, leaf rustle, water splash, damage yelp, checkpoint bell, level clear jingle, boss defeat fanfare.
- **BGM:** Eight looping chiptune tracks — Title, Pine Forest, Summer Courtyard, Autumn Woods, Twilight Pine Bog, Living Room, Christmas Snowdrift — plus the Victory lullaby. A short `Zoomies ready` chime and retro menu blips round out the UI sounds.
- **Independent Channels & Volume:** Music (`bgmGain`) and Sound Effects (`sfxGain`) run on separate gain buses and can be muted independently (`M` / `N`, Title buttons, HUD icons, Pause menu) **and** scaled from `25%` to `100%` in Controls & Options.
- Unlocks cleanly on the first user interaction and persists mute & volume preferences in `localStorage` (older single-mute saves migrate automatically).

---

## 8. Technical Architecture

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
│       ├── entities/             # Sõssu player, enemies, boss, collectibles
│       ├── levels/               # JSON level definitions & parser
│       ├── scenes/               # Boot, Title, StoryCard, Play, HUD, Victory
│       ├── systems/              # Input (KB/Touch/Gamepad), Physics helpers, Save
│       └── ui/                   # Pixel UI components & touch overlay
├── tests/                        # Vitest unit tests & E2E smoke tests
├── README.md
└── RELEASELOG.md                 # Feature log updated in every PR
```

---

## 9. Acceptance Criteria (v1.0)

1. All 3 levels are playable from start to finish with checkpoints, collectibles, enemies, hazards, and the Level 3 finale.
2. Visual presentation matches the HD pixel-art tone and HUD layout of `docs/references/gameplay-mockup.jpg` and comic story cards of `docs/references/vignettes-story.jpg`.
3. Movement feels responsive (verified coyote time, jump buffering, variable jump height, stomp bounce, Boof! stun/rustle, Zoomies dash).
4. Keyboard, Gamepad, and mobile touch controls all work cleanly with zero console errors.
5. `npm test` and `npm run build` pass cleanly; GitHub Actions deploys the production build to GitHub Pages.
6. Every feature PR updates `RELEASELOG.md`.
