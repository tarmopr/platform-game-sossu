# Sossu's Adventure

A modern HD pixel-art 2D side-scrolling platformer starring **Sossu**, an energetic, clever female European Shetland Sheepdog — built with **Phaser 3 + TypeScript + Vite** and deployed on **GitHub Pages**.

- **Play Online (GitHub Pages):** https://tarmopr.github.io/platform-game-sossu/ *(live once PR #2 deploys the game build)*
- **Game Specification:** [`docs/SPEC.md`](docs/SPEC.md)
- **Implementation Plan:** [`docs/PLAN.md`](docs/PLAN.md)
- **Release Log:** [`RELEASELOG.md`](RELEASELOG.md)

---

## Visual Inspiration

| Hero Reference | Story Vignettes | Gameplay Target |
| :---: | :---: | :---: |
| ![Sossu Hero](docs/references/hero-sossu.jpg) | ![Story Vignettes](docs/references/vignettes-story.jpg) | ![Gameplay Mockup](docs/references/gameplay-mockup.jpg) |

---

## Planned v1.0 Highlights

- **3 Handcrafted Worlds:**
  1. **Pine Forest Run** — lush parallax woods, wildflowers, `"Danger"` water gaps, Grumpy Mushrooms & Acorn Squirrels.
  2. **Submerged in Leaves** — golden autumn forest with drifting leaves, Boof!-interactive & springy leaf piles, and chestnut rollers.
  3. **Living Room & The Sinking Carpet** — cozy evening interior with sagging Persian rug platforms, bouncy sofa cushions, Robo-Vacuums, and a Mega Robo-Vac finale.
- **Responsive Platforming & Sheltie Abilities:** Mario-style agility jumping (coyote time & jump buffering), enemy stomp combos, **high-pitched "Boof!"** bark to scold mischief-makers, startle crows & chase cats (while greeting friendly dogs with a happy play-bow & hearts!), **Zoomies** sprint dash, curiosity head-tilt secret hints, 360° Sheltie joy spin, and 9 hidden Blue Diamonds.
- **Comic Story Cards & Retro Audio:** Story panels between levels plus zero-dependency Web Audio SFX & chiptune music with mute toggle.
- **Play Anywhere:** Keyboard (`Arrows`/`WASD` + `Space` + `Z` + `Shift`), Gamepad, and responsive mobile on-screen touch controls.

---

## Controls

| Action | Keyboard | Gamepad | Mobile |
| :--- | :--- | :--- | :--- |
| Move | `←` / `→` or `A` / `D` | D-Pad / Left Stick | On-screen Left / Right |
| Jump | `Space` / `↑` / `W` | `A` | **JUMP** button |
| Boof! (Bark Wave) | `Z` / `J` / `F` | `X` | **BOOF** button |
| Zoomies (Dash) | `Shift` / `X` / `K` | `B` / `RT` | **DASH** button |
| Pause / Mute | `Esc` or `P` / `M` | `Start` | Top-right icons |

---

## Local Development

> Available starting in **PR #2** (`feat/core-engine-movement`).

```bash
npm install
npm run dev      # Start local Vite dev server
npm test         # Run Vitest unit test suite
npm run build    # Production build to dist/
```

---

## Release & PR Workflow

Every feature is developed on a branch, merged via Pull Request, and recorded in [`RELEASELOG.md`](RELEASELOG.md) with its PR reference and summary of shipped features. Pushing or merging to `main` automatically runs tests, builds the app, and deploys to GitHub Pages via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).
