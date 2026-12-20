# Sõssu's Adventure

### *"Small Paws. Big Zoomies."*

A modern 16-bit SNES pixel-art 2D side-scrolling platformer starring **Sõssu**, an energetic, clever female European Tricolour Shetland Sheepdog — built with **Phaser 3 + TypeScript + Vite** and deployed on **GitHub Pages**.

- **Play Online (GitHub Pages):** https://tarmopr.github.io/platform-game-sossu/
- **Official Illustrated Art Book (Interactive Web Edition):** https://tarmopr.github.io/platform-game-sossu/artbook.html *(also accessible directly via the **ART BOOK** button on the in-game Title Screen!)*
- **Official Illustrated Art Book (GitHub Edition):** [`docs/ARTBOOK.md`](docs/ARTBOOK.md) — full heroine character bible, likes & dislikes, all 6 world postcards & parallax backdrops, 20-level chronicle, cast & bosses, and making-of archive
- **Game Development Vocabulary & Playtester's Guide (Beginner & Kid-Friendly):** [`docs/GAME_DEV_VOCABULARY.md`](docs/GAME_DEV_VOCABULARY.md) — quick feedback cheat sheet, illustrated diagrams built from *Sõssu's Adventure*, full A–Z glossary, and how games grow through playtesting & iteration
- **Game Specification:** [`docs/SPEC.md`](docs/SPEC.md)
- **Implementation Plan:** [`docs/PLAN.md`](docs/PLAN.md)
- **Release Log:** [`RELEASELOG.md`](RELEASELOG.md)

---

## Visual Showcase & Official Art Book

![Sõssu's Adventure Hero Title Key Art](public/assets/bg/title-hero.png)

> **Explore the full artwork, character backstory, likes & dislikes, showcase sprite plates, and all six worlds in the [Official Illustrated Art Book (`docs/ARTBOOK.md`)](docs/ARTBOOK.md) or browse the [Interactive Web Art Book](https://tarmopr.github.io/platform-game-sossu/artbook.html) right inside the game!**

| Sõssu Character & Animation Sheet | Friends & Woodland Roster |
| :---: | :---: |
| [![Sõssu Character Sheet](docs/artbook/plate-sossu-showcase.png)](docs/ARTBOOK.md) | [![Friends and Critters Roster](docs/artbook/plate-friends-and-critters.png)](docs/ARTBOOK.md) |

---

## Game Highlights

- **Full 20-Level Four-Season Campaign Across 5 Chapters (`1-1` through `5-4`) & 6 Hand-Crafted 16-Bit Biomes:**
  1. **Sunny Pine Forest** — sunlit Nordic spruces, wildflowers, `"DANGER"` streams, Grumpy Shrooms, Acorn Squirrels & loot-carrying Crows.
  2. **Golden Summer Courtyard** — warm stone patio, party string lights, red garden shed, and sky-high **Blue Backyard Trampolines**.
  3. **Golden Autumn Woods** — *Submerged in Leaves*, interactive/springy leaf piles, mischievous fence cats, and spiky Chestnut Rollers.
  4. **Twilight Pine Bog (*Estonian Raba*)** — misty lavender-peach dusk reflections, weathered wooden duckboards, wild blueberry bushes, and drifting glowing **fireflies**.
  5. **Cozy Nordic Living Room** — sagging Persian carpets, bouncy velvet sofa cushions, yarn-tossing shelf cats, gliding Robo-Vacs, and the **Mega Robo-Vac** boss.
  6. **Christmas Snowdrift** — Bayer-dithered Aurora Borealis, Sõssu's fluttering knit winter scarf, glacier ice bridges, peppermint candy canes, gift crates, Winter Husky friend, and 3-phase boss **King Frosty-Bump**.
- **Authentic European Sheltie Personality & Abilities:** Agility double-jumping (`100 ms` coyote time, `120 ms` jump buffering), **high-pitched `"BOOF!"`** watchdog bark (scolds mischief-makers, startles crows, chases cats, stuns Mega Robo-Vac — while *never* barking at fellow dogs, greeting puppies with floating `♥` hearts!), **Zoomies Smash Dash** with a tactical `6 s` recharge that skillful play shortens (Golden Bones, stomps, smashes, cat chases, and instant Peppermint Candy Cane refills), 3-stage cozy idle (`Proud Sit` → `Royal Crossed-Paws Lounge` → `Curled Sleep`), 360° Sheltie joy spin, and **60 hidden Blue Diamonds**.
- **Progressive Difficulty (`★☆☆☆☆` → `★★★★★`) & Mastery Badges:** Enemy tempo, projectile cadence, sinking-carpet speed, ice slipperiness and boss strength ramp up chapter by chapter — from *Breezy* Chapter 1 to the *Master* Grand Finale (rematch bosses with extra HP) — and every level can earn `♥ NO-DAMAGE PAW`, `◆ ALL 3 DIAMONDS` and `⚡ SPEED ZOOMIE` badges.
- **Jump / Double Jump, Drop-Through & Fluffy Pounce:** Jump right up through floating platforms, press `↓` / `S` on a platform to drop smoothly down, or press `↓` / `S` mid-air for a **Fluffy Pounce** fast-fall that smashes crates and rustles leaf piles on landing!
- **Cozy Wardrobe & Ghost Sõssu Speedruns:** Unlock pixel accessories (**Flower Crown**, **Winter Scarf**, **Detective Cap**, **Starlight Halo**) with Blue Diamonds & Mastery Badges, and race your translucent personal-best **Ghost Sõssu** silhouette on every stage!
- **Assist Mode & Accessibility:** Toggle **Assist Mode** (generous coyote time, faster Zoomies recharge, `2×` post-hit invulnerability, zero-HP pit rescue), **Reduce Shake**, and independent **BGM / SFX Volume** sliders (`25%–100%`) right inside Controls & Options.
- **Sheltie Secrets, Herding Bark & Sniff-Trail:** Barking (`BOOF!`) gently herds nearby Golden Bones toward Sõssu; holding near hidden Blue Diamonds or secret leaf piles sends golden **Sniff-Trail** scent sparkles from her nose toward the treasure; greeting checkpoint dogs triggers a **Play-Date Bonus** (`+1 HP` + `8 s` rainbow **Buddy Cheer** trail!).
- **Photo Mode & Boss Rush (`v3.5.0`):** Pause anytime and tap **`PHOTO`** to hide the HUD for clean postcard screenshots, or launch **`★ BOSS RUSH`** from Level Select to battle all 4 bosses back-to-back (`3-4` → `4-4` → `5-3` → `5-4`).
- **Progress Paw-Bar & Dynamic Time-of-Day Atmospheres:** A minimalist HUD progress bar tracks Sõssu from spawn to the halfway doghouse checkpoint and cozy goal bed, while signature stages shift lighting moods (golden morning, sunset courtyard, cool midnight bog, starlight finale).
- **Cozy Living Room & Autumn Worldcraft:** Custom 16-bit indoor props (potted plants, yarn baskets, floor lamps, throw pillows) and autumn flora enrich all 20 levels — paired with fast startup & silent background lazy loading for mobile networks.
- **Forgiving Respawns:** Falling into water or a pit triggers a short splash/whoa beat (or a **Heart Shield Saved!** catch!), a sparkle drop-in at the checkpoint, a brief input lockout (held keys can't walk you straight back in), and `1.5 s` of blinking invulnerability.
- **Rotating 6-Slide Title Gallery, Story Postcards & Original Chiptunes:** Smooth cross-fading Title Screen gallery, Golden Summer Courtyard Victory Postcard, interactive in-game **Art Book**, and 8 zero-dependency Web Audio chiptune themes.
- **Play Anywhere (Mobile-First Ergonomics):** Full keyboard navigation across every menu and stage (`Arrows`/`WASD` + `Enter`/`Space` + `Esc`), Gamepad, and installable landscape Mobile PWA touch controls featuring a **unified Sliding D-Pad**, **diagonal Thumb-Arc `JUMP`/`BOOF`/`DASH` cluster** with a live golden Zoomies cooldown ring, **24% Ghost Glass transparency** (zero blur), optional Android micro-haptics, dynamic cross-device scaling (`16:9` / `19.5:9` / `4:3`) with slim-ground & balanced background framing, and customizable **Glass / Size / Haptics** presets in the Controls menu.

---

## Controls

| Action | Keyboard | Gamepad | Mobile |
| :--- | :--- | :--- | :--- |
| Move | `←` / `→` or `A` / `D` | D-Pad / Left Stick | **Sliding D-Pad** (`◀` / `▶` — roll thumb without lifting) |
| Drop-Through / Fluffy Pounce | `↓` / `S` | D-Pad Down | **Swipe `▾` down on D-Pad** (or optional **`▼` button**) |
| Jump / Double Jump | `Space` / `↑` / `W` | `A` | Inward **JUMP** button (primary thumb sweet-spot) |
| Boof! (Bark Wave) | `Z` / `J` / `F` | `X` | Inner-left **BOOF** button |
| Zoomies (Smash Dash) | `Shift` / `X` / `K` | `B` / `RT` | Upper-right **DASH** button (w/ live cooldown ring) |
| Menus & Art Book | `Arrows` / `WASD` + `Enter` / `Space` + `Esc` | — | Tap / Touch |
| Pause / Music / SFX | `Esc` or `P` / `M` (Music) / `N` (SFX) | `Start` | Top-right `||` / `♪` / `FX` icons |

---

## Local Development

```bash
npm install
npm run dev      # Start local Vite dev server
npm test         # Run Vitest unit test suite
npm run build    # Production build to dist/
```

---

## Release & PR Workflow

Every feature is developed on a branch, merged via Pull Request, and recorded in [`RELEASELOG.md`](RELEASELOG.md) with its PR reference and summary of shipped features. Pushing or merging to `main` automatically runs tests, builds the app, and deploys to GitHub Pages via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).
