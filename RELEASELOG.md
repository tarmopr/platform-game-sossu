# Release Log

All notable features shipped to **Sõssu's Adventure** are recorded here, organized by release and Pull Request.

> **Convention:** Every feature PR must add an entry under `[Unreleased]` (or the target version) listing its PR number/link and user-facing changes.

---

## [Unreleased]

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

---

## Upcoming Planned PRs (v1.0.0)
- **PR #2** — Core Phaser 3 + TypeScript engine, Mario-feel jump physics, Boof! & Zoomies mechanics, Keyboard + Gamepad input.
- **PR #3** — HD pixel-art sprite sheets, HUD art, enemies, collectibles, tilesets, parallax backgrounds & comic panels.
- **PR #4** — Level 1 (*Pine Forest Run*), mockup-faithful HUD, Grumpy Mushroom & Acorn Squirrel enemies, checkpoints & secret diamonds.
- **PR #5** — Level 2 (*Submerged in Leaves*), Level 3 (*Living Room & The Sinking Carpet*), Mega Robo-Vac finale & Level Select.
- **PR #6** — Title screen, comic story cards, victory screen, Web Audio SFX/BGM synthesizer & mobile touch controls.
- **PR #7** — End-to-end browser QA, visual polish & v1.0.0 release.
