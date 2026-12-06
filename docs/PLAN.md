# Sossu's Adventure — PR-by-PR Implementation Plan

This plan breaks the build of **Sossu's Adventure** (defined in [`SPEC.md`](SPEC.md)) into self-contained Pull Requests. Each PR delivers a testable vertical slice, includes automated tests/visual checks, and appends its shipped features to [`RELEASELOG.md`](../RELEASELOG.md).

---

## Milestone Overview

| PR | Branch | Focus | Key Deliverables |
| :--- | :--- | :--- | :--- |
| **PR #1** | `main` (bootstrap) | Repo, Docs & CI Bootstrap | Git repo, reference art, `README.md`, `RELEASELOG.md`, `docs/SPEC.md`, `docs/PLAN.md`, PR template, GitHub Pages workflow |
| **PR #2** | `feat/core-engine-movement` | Engine & Mario-Feel Movement | Vite + TS + Phaser 3 + Vitest scaffold, `640×360` pixel canvas, Sossu physics controller (variable jump, coyote time, jump buffer, Zoomies dash, Boof! wave), unified Keyboard + Gamepad input, unit tests |
| **PR #3** | `feat/pixel-art-pipeline` | HD Pixel Art & Sprite Sheets | Sprite generation anchored to `docs/references/`, sprite post-processing/slicing script, Sossu animations (idle/run/jump/fall/boof/dash/hurt), HUD portrait & hearts, enemies, bones/diamonds, tilesets & parallax layers |
| **PR #4** | `feat/level-1-pine-forest` | Level 1: Pine Forest Run & HUD | Full Level 1 layout matching `gameplay-mockup.jpg`, HUD (`HP`, `BONES`, `SCORE`, Diamonds, Zoomies), Grumpy Mushroom & Acorn Squirrel AI, `"Danger"` water hazards, checkpoints, secret diamonds |
| **PR #5** | `feat/levels-2-3-progression` | Levels 2 & 3 + Finale | Level 2 (*Submerged in Leaves*: drifting leaves, Boof!-interactive & bouncy leaf piles, chestnut rollers), Level 3 (*Living Room & Sinking Carpet*: sagging rug platforms, bouncy cushions, Robo-Vac, Mega Robo-Vac mini-boss), Level Select & progress saving |
| **PR #6** | `feat/story-audio-touch` | Story Cards, Audio & Touch UI | Title screen, comic story cards between levels (*The TV Critic*, *Submerged in Leaves*, *The Sinking Carpet*), cozy victory screen, Web Audio SFX + 3 looping BGM tracks + mute toggle, responsive mobile touch controls |
| **PR #7** | `feat/qa-polish-v1` | E2E Verification & v1.0 Polish | Automated browser playtesting & screenshot audits across all 3 levels, mobile/desktop viewport verification, difficulty & feel tuning, v1.0 release notes |

---

## Detailed Phase Breakdown

### PR #2 — Engine & Mario-Feel Movement
- Initialize `package.json`, `tsconfig.json`, `vite.config.ts` (with `base: '/platform-game-sossu/'`), and `vitest.config.ts`.
- Create Phaser 3 boot & sandbox test scene at `640×360` (`pixelArt: true`, `roundPixels: true`).
- Implement pure, unit-testable movement logic (`MovementController.ts`) covering coyote time (`100ms`), jump buffering (`120ms`), variable jump cut, Boof! cooldown (`650ms`), and Zoomies dash (`280ms` burst, `1400ms` cooldown).
- Add unified input manager supporting Keyboard + Gamepad polling.
- **Verification:** `npm test`, `npm run build`, live browser movement test.

### PR #3 — HD Pixel Art & Sprite Pipeline
- Generate cohesive HD pixel-art sprites and backgrounds referencing `docs/references/hero-sossu.jpg`, `vignettes-story.jpg`, and `gameplay-mockup.jpg`.
- Add `scripts/process-sprites.mjs` (or Python script) to enforce clean alpha transparency, consistent frame dimensions, and sprite sheet packing.
- Deliver complete asset pack under `public/assets/`:
  - Sossu (female European Sheltie) animations: idle/alert, curious head-tilt, play-bow, run, jump, fall, high-pitched boof, Zoomies dash, 360° Sheltie spin, hurt + framed HUD portrait
  - Friendly Dog NPCs + Enemies/Critters (Grumpy Mushroom, Forest Squirrel, Cheeky Crow, Mischievous Cat, Chestnut Roller, Robo-Vac, Mega Robo-Vac)
  - Collectibles (Golden Bone, Blue Diamond, Heart Treat) & particles (dust, sparkles, hearts, leaves, `"boof!"` / `"yip!"` bubble)
  - Tilesets & parallax backdrops for Pine Forest, Autumn Woods, and Living Room
  - Styled comic story card art panels
- **Verification:** Visual sprite-sheet inspection page/screenshot check in browser.

### PR #4 — Level 1: Pine Forest Run & HUD
- Build structured JSON level schema (`src/game/levels/types.ts`) + schema validator test.
- Handcraft Level 1 (`pine-forest.json`) with opening meadow, water `"Danger"` gaps, elevated secret ledges, 3 hidden Blue Diamonds, golden bone arcs, checkpoints, and flagpole/goal.
- Implement HUD overlay scene matching `gameplay-mockup.jpg` (portrait frame, 8 hearts, `BONES`, `SCORE`, diamonds, Zoomies indicator, pause/mute buttons).
- Implement Grumpy Mushroom, Acorn Squirrel, and Cheeky Crow AI + Friendly Trail Dog checkpoint NPC (play-bow & hearts, never barked at), stomp combos, Boof! mischief-interrupt/stun, curiosity head-tilt near secrets, and i-frame damage/respawn loop.
- **Verification:** Playthrough & screenshot comparison against `docs/references/gameplay-mockup.jpg`.

### PR #5 — Levels 2 & 3 + Finale
- Build Level 2 (`autumn-leaves.json`): falling leaf particle emitter, Boof!-rustled leaf piles hiding loot, springy leaf-pile launchers, Mischievous Fence Cats (bark & chase for speed bursts), Swooping Crows, and Chestnut Rollers (Boof! to flip, then stomp).
- Build Level 3 (`living-room.json`): retro TV animated prop in background, **Sinking Carpet** platforms that sag and drop after standing too long (and reset), bouncy sofa cushions, Mischievous House Cats, Robo-Vacuums, and the 3-hit **Mega Robo-Vac** finale encounter with Sossu's 360° Sheltie celebration spin.
- Add `localStorage` persistence for unlocked levels, high scores, and collected Blue Diamonds (`X/9`).
- **Verification:** Unit tests for level JSON integrity + browser walkthrough of Levels 2 & 3.

### PR #6 — Story Cards, Audio & Touch UI
- Build `TitleScene`, `StoryCardScene` (comic border + starry/hearted header matching `vignettes-story.jpg`), `PauseOverlay`, `GameOverOverlay`, and `VictoryScene`.
- Build `SoundEngine.ts` (Web Audio procedural SFX including high-pitched Sheltie `"yip-boof!"`, cat/crow cues, and dog-friend chimes + 3 looping chiptune BGM tracks + victory lullaby + mute persistence).
- Build responsive multi-touch overlay (`TouchControls.ts`) with auto-detection on touch screens and manual toggle in Controls menu.
- **Verification:** Verify full game loop Title → Intro Card → Level 1 → Card → Level 2 → Card → Level 3 → Victory in desktop and mobile viewports.

### PR #7 — E2E Verification & v1.0 Polish
- Run full unit test suite, production build, and live browser QA across desktop (`1280×720`) and mobile (`844×390` landscape).
- Polish jump arcs, enemy pacing, particle juice, and camera framing.
- Confirm GitHub Pages deployment serves cleanly at `https://<username>.github.io/platform-game-sossu/`.
- Finalize `RELEASELOG.md` for `v1.0.0`.
