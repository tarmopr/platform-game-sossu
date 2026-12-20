# Game Development Vocabulary & Playtester's Guide

### *Learn Real Game-Dev Language Through Sõssu's Adventure — Built for Curious Beginners, Playtesters & Kids!*

![Anatomy of a 2D Platformer Screen](glossary/diagram-anatomy-of-a-screen.png)

> **You don't need to be a senior programmer to think like a game designer!**  
> *Sõssu's Adventure* grew from one joyful idea (a real-life Shetland Sheepdog going on a 16-bit adventure), curiosity, and dozens of rounds of **playtesting and improving**. Knowing the right game development words makes giving feedback faster, clearer, and way more fun — whether you are 9 years old dreaming up your first game or directing an indie project!

---

## Contents

1. [Part 1 · The Playtester's Quick Cheat Sheet (Top 20 Most Useful Terms)](#part-1--the-playtesters-quick-cheat-sheet-top-20-most-useful-terms)
2. [Part 2 · "Say It Like a Game Director" — Feedback Translation Examples](#part-2--say-it-like-a-game-director--feedback-translation-examples)
3. [Part 3 · Visual Deep Dives — Spritesheets, Pixel Art & Game Feel](#part-3--visual-deep-dives--spritesheets-pixel-art--game-feel)
4. [Part 4 · Complete A–Z Game Development Glossary (Alphabetical Table)](#part-4--complete-az-game-development-glossary-alphabetical-table)
5. [Part 5 · How Real Games Get Made (The Iterative Loop for Kids & New Creators)](#part-5--how-real-games-get-made-the-iterative-loop-for-kids--new-creators)

---

## Part 1 · The Playtester's Quick Cheat Sheet (Top 20 Most Useful Terms)

If you only remember **20 words**, make it these! They cover almost everything you will ever want to comment on when testing a 2D game.

### Art, Sprites & Screen Layout

| Term | Plain-English Meaning | In *Sõssu's Adventure* |
| :--- | :--- | :--- |
| **Sprite** | Any 2D character, enemy, item, or moving graphic drawn on screen. | Sõssu, the Grumpy Mushroom, Golden Bones, and Blue Diamonds are all sprites. |
| **Spritesheet** | One single image holding multiple frames of a character's animation side by side. | `sossu-run-sheet.png` holds all 4 frames of Sõssu's gallop cycle. |
| **Tileset** | Reusable square art blocks ("tiles") snapped together like LEGO bricks to build ground and platforms. | `64×64` mossy forest dirt, courtyard stones, bog duckboards, and snow tiles. |
| **Parallax Background** | Layered scenery (sky, clouds, mountains, trees) that scrolls slower than the ground to create 3D depth. | Distant alpine peaks and Aurora skies drifting behind Sõssu as she runs. |
| **Photo Mode** | A pause feature that hides all buttons and HUD bars so you can take clean postcard-worthy screenshots. | Pause Menu **`PHOTO`** button in *Sõssu's Adventure* (`v3.5.0`). |
| **HUD (Heads-Up Display)** | The status bar stuck on top of the screen that never scrolls away during gameplay. | Sõssu's portrait, 8 HP hearts, `BONES`, `SCORE`, Diamonds, `ZOOM` bar, `♪`/`FX`/`||`. |
| **Pixel Aliasing / 1:1 Scale** | Jagged "half-pixels" or blur caused by resizing pixel art unevenly instead of crisp square pixels (**nearest-neighbor**). | Fixing Sõssu's sprite scale to `1:1` crisp pixels in `v2.0.3` made her fur razor-sharp! |
| **UI / UX** | **UI** (*User Interface*) = buttons, menus & icons you see. **UX** (*User Experience*) = how easy & pleasant they feel to use. | Keyboard arrows in menus, separate `BGM` / `SFX` buttons, and the in-game Art Book. |

### Movement, Controls & "Game Feel"

| Term | Plain-English Meaning | In *Sõssu's Adventure* |
| :--- | :--- | :--- |
| **Hitbox** | The invisible rectangle around a character or enemy that actually checks for bumps and landings. | Sõssu's `52×48` hitbox is slightly tighter than her fluffy tail so unfair hits don't happen! |
| **Game Feel (Juice)** | Tiny visual, sound, and physics touches (dust puffs, screen shake, bounces, sparkles) that make playing feel alive. | Paw dust puffs on landing, golden Zoomies streaks, and Sõssu's 360° joy spin. |
| **Coyote Time** | A tiny grace window *after* running off a ledge where pressing Jump still works (named after Wile E. Coyote!). | `100 ms` grace window so running leaps across `"DANGER"` water gaps feel forgiving. |
| **Jump Buffering** | Remembering a Jump press a split-second *before* landing so you leap the instant your feet touch down. | `120 ms` jump buffer makes consecutive bounces feel snappy with zero lag. |
| **Variable Jump Height** | Short tap = small hop; holding Jump = full high arc. | Tap `Space` for low hops over mushrooms; hold `Space` to reach upper ledges. |
| **i-Frames** | *Invulnerability Frames* — brief blinking immunity after taking a hit so you don't lose all HP instantly. | Sõssu blinks safely for `1.2 seconds` after bumping an enemy, and for `1.5 seconds` after respawning from a pit. |
| **Cooldown** | Short wait timer before you can use a special power again. | `BOOF!` (`650 ms`) and `Zoomies` (a tactical `6 s`, shortened by bones, stomps & smashes — Candy Canes refill it instantly!). |

### Camera, Audio & Menus

| Term | Plain-English Meaning | In *Sõssu's Adventure* |
| :--- | :--- | :--- |
| **Camera Zoom / Dynamic Camera** | How close or wide the camera views the world — *dynamic* means it zooms smoothly based on action. | Zooms in close (`1.28×`–`1.38×`) so Sõssu shines, and pulls back smoothly during fast Zoomies! |
| **Camera Bounds & Deadzone** | **Bounds** stop the camera from showing empty areas; **Deadzone** is a safe center box where tiny movements don't shake the camera. | Vertical bounds keep bottom landing platforms visible even when jumping onto high shelves. |
| **BGM vs. SFX** | **BGM** (*Background Music*) = looping level songs. **SFX** (*Sound Effects*) = one-shot sounds like jumps & barks. | Separate `BGM` (`♪` / `M`) and `SFX` (`FX` / `N`) mute toggles! |
| **Modal / Overlay** | A pop-up panel that floats cleanly over the current screen without leaving it. | Pause Menu, Controls & Guide, Level Select, and the native `<dialog>` Art Book viewer. |
| **Lightbox** | A full-screen pop-up viewer for zooming in on artwork or photos with `←`/`→` navigation. | Clicking any postcard or showcase plate inside the Art Book opens the HD Lightbox. |
| **Story Card / Splash Screen** | Illustrated narrative panel shown between levels or before gameplay starts. | All six 16:9 widescreen Story Postcards introducing each chapter & biome. |

---

## Part 2 · "Say It Like a Game Director" — Feedback Translation Examples

Want to give super-clear feedback right away? Here are real examples inspired directly by feedback given while building *Sõssu's Adventure*:

| Everyday Way of Describing It | Pro Game-Dev Vocabulary to Use |
| :--- | :--- |
| *"The dog looks small and there's wasted ground at the bottom."* | *"Increase **camera zoom**, slim the **HUD**, and reduce the ground **tile crust** so the **hero sprite** has more screen presence."* |
| *"The dog looks jagged / like half-pixels after resizing."* | *"The **hero sprite** has **sub-pixel aliasing** — downsample cleanly and render at **1:1 integer scale** with **nearest-neighbor**."* |
| *"When I jump high, I can't see the bottom platforms anymore."* | *"Clamp the **vertical camera bounds** and widen the **vertical deadzone** so lower platforms stay inside the **viewport**."* |
| *"I can keep jumping forever in mid-air!"* | *"The **grounded check** is resetting mid-air — restrict **double-jump** resets strictly to solid **platform collisions**."* |
| *"The enemy looks too big compared to the hero."* | *"Adjust **sprite scale / visual hierarchy** so enemies and **collectibles** read proportionally smaller than the **protagonist**."* |
| *"World 3's background looks too simple compared to World 1."* | *"Unify the **art direction** and **pixel grid density** across **biomes** so every **parallax backdrop** shares consistent **shading** and detail."* |
| *"I can't use arrow keys in the menus."* | *"Add full **keyboard focus navigation** with a visible **focus cursor**, `Enter`/`Space` confirm, and `Esc` dismiss across all **modals**."* |
| *"Let me mute music and sound effects separately."* | *"Split **BGM** and **SFX** into separate **audio buses / gain channels** with independent persistent toggles."* |
| *"Zoomies feels overpowered — I can use it all the time."* | *"**Nerf** the dash: lengthen the **cooldown** to about `6 s`, and let skillful play (bones, stomps) **recharge** it faster — a classic **risk/reward balance**."* |
| *"When I fall in water the hero keeps running after respawn."* | *"Add a **respawn sequence** with an **input lockout** (ignore held keys until released) plus **i-frames**, so the player isn't pushed straight back into the hazard."* |
| *"The game feels the same difficulty all the way through."* | *"Add a **difficulty curve**: scale **enemy speed, projectile cadence and boss HP** per chapter, with clear **pacing** from tutorial-easy to a mastery finale."* |
| *"The postcard looks tiny when zoomed in."* | *"Serve full-resolution **assets** in the **lightbox** and set **responsive full-width scaling** (`object-fit: contain`) to fill the **modal viewport**."* |

---

## Part 3 · Visual Deep Dives — Spritesheets, Pixel Art & Game Feel

### How Spritesheets, Animation Cycles & Crisp Pixel Art Work

Games don't record video of characters running — they flip rapidly through individual drawn frames stored on a **spritesheet**, just like a classic flipbook! And when scaling pixel art, choosing **Nearest-Neighbor** keeps every pixel a crisp, joyful square instead of smudging it into blurry edges.

![How Spritesheets, Animation Cycles & Crisp Pixel Art Work](glossary/diagram-spritesheet-and-pixel-art.png)

### Game Feel Secrets: Why Great Platformers Feel Effortless

Have you ever wondered why jumping in classic Nintendo games feels fair and magical, while amateur games feel stiff or frustrating? The secret is **three invisible helpers** — **Coyote Time**, **Variable Jump Height + Double Jump**, and **Jump Buffering** — all working together in milliseconds!

![Game Feel Secrets: Coyote Time, Double Jump & Jump Buffering](glossary/diagram-jump-feel-and-physics.png)

---

## Part 4 · Complete A–Z Game Development Glossary (Alphabetical Table)

An alphabetical reference of **80 commonly used game development terms** explained in plain English with real examples from *Sõssu's Adventure*.

| Term | Plain-English Explanation | Example in *Sõssu's Adventure* |
| :--- | :--- | :--- |
| **AABB (Axis-Aligned Bounding Box)** | A simple non-rotated rectangle used for super-fast collision math between two game objects. | Checking if Sõssu's rectangular **hitbox** touches a Golden Bone or platform. |
| **AI (Artificial Intelligence / Enemy Behavior)** | The simple rules that control how computer characters move, patrol, chase, or attack. | Squirrels tossing acorns, Crows dropping loot on `BOOF!`, and King Frosty-Bump's 3 boss phases. |
| **Aliasing (Sub-Pixel / Half-Pixel)** | Uneven, jagged, or shimmering pixels caused when pixel art is scaled to awkward non-integer sizes. | Fixed in `v2.0.3` by giving Sõssu clean `1:1` sprite pixel scaling. |
| **Alpha (Transparency / Alpha Channel)** | How see-through a pixel is (`0%` = invisible, `100%` = solid). | Soft cross-fade (`alpha: 0 → 1`) on rotating Title Screen backdrops and clean sprite cutouts. |
| **Animation Cycle (Loop)** | A repeating sequence of sprite frames that creates continuous motion (idle, walk, run, sleep). | Sõssu's 4-frame gallop cycle (`8.5 FPS`) and her gentle curled sleeping breath loop. |
| **Art Direction** | The shared visual rules (palette, pixel grid, outlines, proportions) that make a whole game look cohesive. | Keeping all 6 worlds, story cards, critters, and tiles faithful to a 16-bit SNES style. |
| **Aspect Ratio** | The width-to-height shape of a screen or image (e.g., `16:9` widescreen or `1:1` square). | `16:9` (`1280×720`) widescreen gameplay & Story Postcards, adapting cleanly to ultrawide phones. |
| **Asset** | Any non-code media file used by a game: sprites, backgrounds, tiles, fonts, music, or icons. | Everything stored inside `public/assets/` (`bg/`, `sprites/`, `tiles/`, `story/`, `items/`). |
| **Assist Mode** | Optional player-friendly toggles that make a game more forgiving without removing the fun or story. | *Sõssu's Adventure* `v3.0` Assist Mode adds extra coyote time, faster Zoomies, `2×` i-frames, and zero-HP pit rescue! |
| **Audio Bus (Gain Channel)** | A separate volume pipeline so different sound groups can be adjusted or muted independently. | `bgmGain` (Music) and `sfxGain` (Sound Effects) inside `SoundEngine.ts`. |
| **Backdrop** | The background illustration placed behind playable platforms and characters. | `bg-forest.png`, `bg-courtyard.png`, `bg-bog.png`, `bg-living-room.png`, `bg-winter.png`. |
| **Bayer Dithering** | A classic retro pixel-art checkerboard pattern used to blend colors smoothly with limited palettes. | The emerald and violet Aurora Borealis curtains in `bg-winter.png`! |
| **BGM (Background Music)** | Looping musical tracks that set the mood of a menu or level. | 8 original Web Audio chiptune songs (Title, 6 Biomes, and Victory Lullaby). |
| **Biome (World Theme)** | A distinct environment with its own art, palette, tiles, music, and interactive props. | Pine Forest, Summer Courtyard, Autumn Woods, Twilight Pine Bog, Living Room, Christmas Snowdrift. |
| **Boss (Boss Fight / Phases)** | A major climactic enemy with a visible HP bar and escalating attack patterns ("phases"). | **Mega Robo-Vac** (Chapter 3-4 & 5-3) and 3-phase **King Frosty-Bump** (Chapter 4-4 & 5-4). |
| **Boss Rush** | A bonus challenge mode where you fight every boss in the game back-to-back with no regular levels in between. | **`★ BOSS RUSH`** in Level Select chains `3-4` → `4-4` → `5-3` → `5-4` (`v3.5.0`). |
| **Build (Production Bundle)** | Packaging source code and assets into optimized, ready-to-publish files for players. | Running `npm run build` outputs the live web bundle into `dist/`. |
| **Cache / Service Worker** | A browser helper that saves game files locally so a web game loads fast or even offline (PWA). | `public/sw.js` (`sossu-adventure-v2.2.x`) refreshes cached assets on every release. |
| **Camera Bounds** | Invisible walls that stop the game camera from scrolling past the edges of a level. | Clamping vertical camera bounds (`top = 28, bottom = 610`) so bottom platforms stay visible. |
| **Camera Deadzone** | A quiet rectangle in the center of the screen where small hero movements don't jiggle the camera. | Lets Sõssu make small hops without the whole world bouncing up and down. |
| **Canvas (`<canvas>`)** | The HTML drawing surface where 2D/3D web games paint 60 frames every second. | Phaser 3 renders Sõssu's entire world inside `#game-container canvas`. |
| **Checkpoint** | A mid-level safe spot that saves where you respawn if you fall or get hurt. | The clapboard Doghouse Checkpoint (often guarded by a wagging puppy friend!). |
| **Chiptune** | Retro video-game music synthesized live from classic sound waves (square, triangle, sine, noise). | All 8 zero-dependency tracks synthesized in `SoundEngine.ts`. |
| **Collectible** | Any optional or required item players pick up for score, healing, power-ups, or completion. | Golden Bones (`+100`), 60 Blue Diamonds (`+500`), Heart Treats, Candy Canes, Pink Heart Cushion. |
| **Collision Detection** | The physics math that checks when two hitboxes overlap or block each other. | Stopping Sõssu from falling through solid tiles or detecting when she stomps a mushroom. |
| **Combo (Multiplier)** | Performing multiple actions in a row without touching ground or stopping to earn escalating points. | Consecutive airborne enemy stomps or Zoomies smashes (`200 × combo`). |
| **Cooldown** | A brief recharge timer preventing an ability from being spammed nonstop. | `BOOF!` (`650 ms`) and `Zoomies` (`6 s`, with `-0.4 s` per bone, `-1.0 s` per stomp, `20%` smash refund once per dash). |
| **Coyote Time** | Brief grace time after stepping off a ledge where the player can still trigger a ground jump. | `100 ms` grace period in `MovementController.ts`. |
| **Delta Time (`dt`)** | The exact number of milliseconds elapsed since the last frame — keeps physics identical on 60Hz & 120Hz screens! | Every movement & timer in `PlayScene.ts` uses `dtMs` instead of assuming fixed frame speed. |
| **Depth (Z-Index / Layering)** | The drawing order that decides which graphics appear in front of or behind others. | Sky (`0`) → Platforms → Props → Sõssu → Particles → HUD (`10`) → Pause Overlay (`40`). |
| **Difficulty Curve** | How quickly a game gets harder over time. A good curve teaches first, then tests, so players stay challenged but not frustrated. | Chapters ramp from `★☆☆☆☆ BREEZY` to `★★★★★ MASTER`: faster enemies, quicker projectiles, faster-sagging carpets and stronger rematch bosses. |
| **Double Jump** | A second jump performed while already airborne before landing again. | Strictly 1 mid-air Sheltie leap (reset only when paws land on solid platforms). |
| **Drop-Through Platform (One-Way Drop-Through)** | A one-way platform you can jump *up* through from below and press `↓` / `S` to drop *down* through cleanly. | All floating grass/wood ledges and shelves in *Sõssu's Adventure* (`v2.5`). |
| **Dynamic Camera** | A camera that smoothly adapts zoom or look-ahead based on player speed or action. | Pulls back slightly when Sõssu sprints or triggers Zoomies so you can see further ahead. |
| **Fast-Fall / Ground-Pound** | Pressing Down mid-air to dive straight down quickly, often smashing objects on landing. | Sõssu's **Fluffy Pounce** (`↓`/`S` mid-air) dives with golden sparkles and smashes crates & leaf piles! |
| **Entity** | Any interactive object living inside a game world (hero, enemy, projectile, platform, crate). | Sõssu, Robo-Vacs, bouncing acorns, sinking carpets, and trampolines. |
| **Focus Cursor / Focus State** | Visual highlight showing which menu button is currently selected by keyboard or gamepad. | The glowing golden border + `▶` arrow across Title, Level Select, Controls & Pause menus. |
| **FPS (Frames Per Second)** | How many pictures the game draws every second (`60 FPS` = buttery-smooth classic platformer speed). | *Sõssu's Adventure* targets smooth 60 FPS gameplay, while sprite animations play at `2`–`9 FPS`. |
| **Frame** | A single still picture in an animation or one update tick of the game loop. | Frame 1–4 of Sõssu's running gallop, or one `update()` cycle at 60 FPS. |
| **Game Balance (Tuning)** | Adjusting numbers (cooldowns, speeds, health, rewards) until the game feels fair and fun. Done by playtesting, changing one thing, and testing again. | Zoomies was retuned from a spammable `1.35 s` to a tactical `6 s` cooldown after playtesting. |
| **Game Engine** | The toolkit that handles rendering, physics, audio, scenes, and input so developers focus on gameplay. | **Phaser 3** powers *Sõssu's Adventure* in the browser! |
| **Game Feel ("Juice")** | Extra sensory polish (particles, squash-and-stretch, sound chimes, hit-stop) that makes controls feel great. | Paw dust puffs, floating `♥` hearts, Zoomies streaks, and bouncy spring pads. |
| **Game Loop** | The heartbeat of every game: `Read Input → Update Physics & AI → Draw Frame`, repeating 60× per second! | Phaser's `update(time, delta)` loop inside `PlayScene.ts`. |
| **Gamepad (Controller) API** | Browser support for plugging in Xbox, PlayStation, or Switch controllers. | Supported seamlessly alongside keyboard & mobile touch in `InputManager.ts`. |
| **Ghost Replay** | A see-through copy of your fastest previous run that races alongside you so you can try to beat your personal best. | Translucent cyan **Ghost Sõssu** replays your fastest clear time on every level (`v3.0`). |
| **Hazard** | An environmental danger (pits, water, spikes, rolling snowballs) that harms the player on contact. | `"DANGER"` water gaps, spiky chestnuts, and glacier ice drops. |
| **Herding Bark / Magnet** | Pulling nearby collectibles gently toward the player during a special move or bark. | Sõssu's `BOOF!` gently herds nearby Golden Bones toward her (`v3.3.0`). |
| **Hit-Slop** | Invisible extra padding around a touch button so slightly off-center thumb taps still register reliably. | `-8 px` invisible hit-slop around every mobile touch button (`v2.4`). |
| **Hitbox / Hurtbox** | **Hitbox** = shape that hits things (like a bark wave or dash); **Hurtbox** = body area that can take damage. | Sõssu's compact `52×48` body box vs. her wider `BOOF!` sonic wave hitbox. |
| **HUD (Heads-Up Display)** | On-screen gameplay stats & quick controls pinned to the edges of the viewport. | `HudScene.ts`: Portrait, 8 HP Hearts, Bones, Score, Diamonds, **Progress Paw-Bar**, Zoom bar, `♪`/`FX`/`||`. |
| **Lazy Loading** | Loading the biggest optional art files quietly in the background after the first screen appears so startup feels instant. | `BootScene` loads Chapter 1 + core sprites immediately while `TitleScene` lazy-loads the other 5 HD biomes (`v3.3.0`). |
| **Idle Animation** | What a character does when the player stops touching the controls. | Sõssu's 3-stage cozy idle: `5s` Proud Sit → `10s` Royal Crossed-Paws Lounge → `15s` Curled Sleep (`ZzZ`). |
| **i-Frames (Invulnerability Frames)** | Brief period of flashing immunity after getting hurt so you can recover safely. | `1200 ms` of blinking invulnerability after taking enemy or hazard damage (`1500 ms` after a checkpoint respawn). |
| **Input Buffering** | Storing an early button press for a few milliseconds so it triggers the instant it becomes legal. | `120 ms` jump buffer in `MovementController.ts` before paws touch the floor. |
| **Input Lockout** | A short moment when the game ignores the player's buttons so something (like a respawn animation) can finish cleanly. | After falling into water, Sõssu ignores input briefly and held direction keys must be released before she moves again. |
| **Iteration (Iterative Design)** | Making a small version, testing it, listening to feedback, improving it, and repeating! | How *Sõssu's Adventure* evolved from 3 rough worlds in `v1.0` to 20 polished levels & an Art Book in `v2.2`. |
| **Jump Arc** | The curved path a character traces through the air during a jump, shaped by jump speed & gravity. | Tuned for light-footed Sheltie agility with bone trails guiding players along ideal arcs. |
| **Knockback** | The brief push backward when a character or enemy gets hit or barked at. | Pushing Sõssu back slightly on damage, or shoving grumpy mushrooms back with `BOOF!`. |
| **Level Design** | Crafting the layout of platforms, gaps, enemies, pacing, and secrets to create fun challenges. | Placing safe onboarding jumps first in `1-1` before harder trampoline & boss gauntlets in Chapter 5. |
| **Lightbox** | A modal overlay that displays an image large and centered for close inspection. | The native `<dialog>` HD image zoom viewer inside `public/artbook.html`. |
| **LocalStorage (Save Persistence)** | Browser storage that remembers player progress and preferences even after closing the tab. | `SaveStore.ts` saves unlocked levels, best score, 60 Blue Diamonds, and Music/SFX mute states. |
| **Mastery Badge** | An optional reward for playing a level *better* (not just finishing it), which gives replay value. | `♥ NO-DAMAGE PAW`, `◆ ALL 3 DIAMONDS` and `⚡ SPEED ZOOMIE` badges saved per level. |
| **Modal / Overlay** | A focused pop-up dialog layer shown on top of the active screen. | Pause Menu, Level Select (20 Levels), Controls & Guide, and the in-game Art Book modal. |
| **Nearest-Neighbor Scaling** | Enlarging pixel art by duplicating exact square pixels without blurring them together. | Keeps every 16-bit tile, sprite, and Art Book showcase plate razor-sharp. |
| **Nerf / Buff** | **Nerf** = make something weaker or less common; **Buff** = make it stronger. Common words in balance feedback. | Zoomies was *nerfed* (longer cooldown) while Chapter 5 bosses were *buffed* (`+2 HP`). |
| **NPC (Non-Player Character)** | Any character in the game not controlled by the player (friendly allies or enemies). | Friendly Golden Puppy ♥ and Winter Husky Puppy ♥ waiting near checkpoints. |
| **One-Way Platform (with Drop-Through)** | A platform you can jump *up* through from underneath, stand safely on top of, and press `↓` / `S` to drop smoothly back *down* through (also called a **Drop-Through Platform**). | Floating grassy ledges, garden terraces, and living-room shelves (`v2.5`). |
| **Pacing** | The rhythm of a game or level: when it is calm, when it is intense, and how that changes over time. | Easy onboarding jumps in `1-1`, rising tension through Chapters 2–4, and an intense Chapter 5 finale. |
| **Palette (Color Palette)** | The curated set of colors chosen for a character or biome so everything harmonizes. | Lavender-peach dusk + glowing lime fireflies for *Twilight Pine Bog*. |
| **Parallax Scrolling** | Moving background layers at different speeds (`0.18×` vs `1.0×`) to mimic real-world depth. | Clouds & distant pines gliding gently behind the foreground terrain. |
| **Particle Effect (VFX)** | Tiny short-lived visual sparks (dust, snowflakes, fireflies, hearts, leaves) that bring scenes to life. | Falling winter snow, drifting autumn leaves, glowing bog fireflies, and puppy greeting hearts! |
| **Platformer** | A game genre focused on running, timing jumps across platforms/gaps, and navigating obstacles. | Classic Mario & Donkey Kong Country inspired 2D side-scrolling platforming! |
| **Playtesting** | Playing a game with fresh eyes specifically to catch bugs, awkward feel, or visual mismatches. | Every major improvement in `RELEASELOG.md` came straight from real playtesting sessions! |
| **Power-Up** | A special collectible that grants a temporary or protective ability boost. | Peppermint Candy Cane (`100%` Zoomies refill) and Shaggy Pink Heart Cushion (`1-hit` Cozy Shield + `2 HP`). |
| **Projectile** | Any flying object thrown or shot by an enemy or hero. | Acorn tossed by Squirrels, Yarn Balls knocked off shelves by Tabby Cats, and rolling Snowballs. |
| **Prototype** | A quick, early playable version built to test whether an idea is fun before making final art. | The initial `v1.0` playable build verifying jump feel before painting 6 biomes & 20 levels. |
| **PWA (Progressive Web App)** | A web app that can be installed onto a phone's home screen and run full-screen like a native app. | Configured via `manifest.webmanifest`, app icons, landscape lock, and `public/sw.js`. |
| **QA (Quality Assurance)** | Systematically testing gameplay, menus, edge cases, and visuals before releasing an update. | Running Vitest unit tests + live browser QA screenshots before merging every PR. |
| **Respawn** | Bringing the player back into the level (usually at the last checkpoint) after falling into a hazard. | Respawning Sõssu after splashing into a `"DANGER"` water pit: a short splash beat, a sparkle drop-in at the checkpoint, and a brief input lockout so held keys can't walk her back into the water. |
| **Reduce Screen Shake** | An accessibility option that turns off camera jolts on impacts, explosions, or damage. | Toggle **`SHAKE: FULL / REDUCED`** inside Controls, Wardrobe & Options (`v3.0`). |
| **Safe Area Inset** | Built-in screen margins reported by phones so buttons never hide behind camera cutouts or curved corners. | Used in `styles.css` (`env(safe-area-inset-*)`) to keep touch controls comfortable on phones like the Galaxy S26+. |
| **Sliding D-Pad** | A single continuous touch bar for Left/Right so you can roll your thumb smoothly without lifting it. | The unified `◀` \| `▶` mobile control pill introduced in `v2.4`. |
| **Time-of-Day Tint** | Shifting a backdrop's overall color mood with a lightweight tint filter to give levels distinct lighting without redrawing art. | `1-3` golden morning, `5-1` warm sunset, `5-2` cool midnight indigo, and `5-4` starlight aurora (`v3.3.0`). |
| **Scene** | A self-contained screen or mode of a game managed by the engine. | `BootScene`, `TitleScene`, `StoryCardScene`, `PlayScene`, `HudScene`, and `VictoryScene`. |
| **SFX (Sound Effects)** | Short audio cues triggered by specific actions to give instant feedback. | Jump boing, high-pitched Sheltie `"yip-boof!"`, bone chime, diamond fanfare, and menu blips. |
| **Sprite** | A 2D bitmap graphic representing a character, item, prop, or enemy on screen. | Every character and item in `public/assets/sprites/` and `public/assets/items/`. |
| **Spritesheet** | A single image grid containing multiple animation frames sliced apart by the game engine. | `sossu-run-sheet.png` (`512×116` sliced into four `128×116` frames). |
| **Story Card** | An illustrated comic or postcard screen shown before a level to set up the story. | Six 16:9 pixel-art postcards introducing Pine Forest, Courtyard, Autumn, Bog, Living Room & Snowdrift. |
| **Tilemap / Tileset** | **Tileset** = palette of square terrain blocks; **Tilemap** = the grid layout placing them into a level. | Seamless `64×64` biome tiles placed across 20 handcrafted levels. |
| **UI / UX** | **UI** = visual controls & layout; **UX** = how intuitive, comfortable, and joyful the whole experience feels. | Clean Title buttons, keyboard + touch + gamepad support, and easy-to-find separate audio toggles. |
| **Unit Test** | Small automated code check that verifies core rules (like double-jump limits or save files) never break. | `27` automated Vitest tests in `tests/` run on every build! |
| **Viewport** | The visible rectangular window of the game world currently shown on the player's screen. | Adaptive `1280×720` (and wider on ultrawide phones) window scaled cleanly via `Phaser.Scale.FIT`. |
| **Visual Hierarchy** | Making the most important things (hero, platforms, collectibles) pop out more clearly than background art. | Crisp dark outlines on Sõssu & enemies against softer, atmospheric parallax backdrops. |

---

## Part 5 · How Real Games Get Made (The Iterative Loop for Kids & New Creators)

No great game appears perfect on the first try — not even the classics! Every single studio in the world uses the exact same **creative loop** that built *Sõssu's Adventure*:

```text
  1. SPARK AN IDEA       ("What if our real Sheltie went on a 16-bit adventure?")
          │
          ▼
  2. BUILD A PROTOTYPE   (Make her run, jump, and bark on simple blocks first!)
          │
          ▼
  3. PLAYTEST HONESTLY   (Play it yourself & with family — notice what feels off!)
          │
          ▼
  4. NAME THE ISSUE      ("Camera goes too high", "Half-pixel blur", "Can jump forever")
          │
          ▼
  5. POLISH & TEST AGAIN (Fix it, verify it looks & feels awesome, then ship!)
          │
          └──────────────► Repeat with curiosity & imagination! ★
```

### Real Examples of Curiosity Turning Into Magic in *Sõssu's Adventure*
- **Noticing character size:** *"Sõssu looks too small on mobile!"* → led to the **Hero Dynamic Zoom Camera** that zooms in so her expressions shine and pulls back smoothly during fast Zoomies.
- **Noticing visual consistency:** *"World 3 & 4 look too basic next to World 1 & 2."* → sparked the **Unified 16-Bit Art Overhaul** rebuilding backdrops, bosses, enemies, and tiles onto one cohesive SNES pixel grid.
- **Noticing tiny physics bugs:** *"I can jump forever in mid-air!"* and *"Sõssu tilts back and forth while sitting!"* → led to strict platform-only **double-jump** checks and rock-steady **3-stage cozy idle animations**.
- **Playtesting a full run (balance):** *"Zoomies feels overpowered, falling in water keeps me running, and the difficulty never changes."* → led to a **nerfed 6-second Zoomies cooldown** with skill-based recharge, a **smooth respawn with input lockout**, and a **five-chapter difficulty curve** with star ratings and Mastery Badges.
- **Listening to real-life joy:** Adding **Summer Courtyard trampolines**, **Estonian *raba* twilight bogs**, **separate Music & SFX toggles**, **keyboard menu controls**, and an **in-game Official Art Book**!

> **To every kid or beginner reading this:** The best way to start making games is to **play closely, stay curious, ask "how could this feel even better?", and improve one small piece at a time.** That's literally how real game developers do it! ♥

---

<p align="center">
  <strong>Explore Next:</strong>
  <a href="ARTBOOK.md">Official Illustrated Art Book</a> ·
  <a href="SPEC.md">Game Design Specification</a> ·
  <a href="https://tarmopr.github.io/platform-game-sossu/">Play Sõssu's Adventure Online</a>
</p>
