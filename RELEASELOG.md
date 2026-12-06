# Release Log

All notable features shipped to **Sõssu's Adventure** are recorded here, organized by release and Pull Request.

> **Convention:** Every feature PR must add an entry under `[Unreleased]` (or the target version) listing its PR number/link and user-facing changes.

---

## [Unreleased]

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
