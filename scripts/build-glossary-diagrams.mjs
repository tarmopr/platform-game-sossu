import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, 'public/assets');
const OUT_DIR = path.join(ROOT, 'docs/glossary');

await fs.mkdir(OUT_DIR, { recursive: true });

function esc(s) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function extractFrame(relPath, { frame = 0, fw = null, fh = null, scale = 1, trim = true } = {}) {
  const full = path.join(ASSETS, relPath);
  let img = sharp(full);
  if (fw && fh) {
    img = img.extract({ left: frame * fw, top: 0, width: fw, height: fh });
  }
  let buf = await img.png().toBuffer();
  if (trim) {
    const res = await sharp(buf).trim().toBuffer({ resolveWithObject: true });
    buf = res.data;
  }
  const meta = await sharp(buf).metadata();
  const w = Math.max(1, Math.round(meta.width * scale));
  const h = Math.max(1, Math.round(meta.height * scale));
  const out = await sharp(buf).resize(w, h, { kernel: sharp.kernel.nearest }).png().toBuffer();
  return { buf: out, w, h };
}

// ============================================================================
// DIAGRAM 1: Anatomy of a 2D Platformer Screen (1280 x 720)
// ============================================================================
async function buildAnatomyDiagram() {
  const W = 1280;
  const H = 720;

  // Crop a clean 1280x720 window of Pine Forest parallax backdrop
  const bg = await sharp(path.join(ASSETS, 'bg/bg-forest.png'))
    .extract({ left: 0, top: 0, width: 1280, height: 720 })
    .png()
    .toBuffer();

  // Prepare ground tiles (64x64), floating platform, water gap, props, sprites & HUD pieces
  const topTile = await sharp(path.join(ASSETS, 'tiles/tile-forest-top.png')).resize(64, 64, { kernel: sharp.kernel.nearest }).png().toBuffer();
  const dirtTile = await sharp(path.join(ASSETS, 'tiles/tile-forest-dirt.png')).resize(64, 64, { kernel: sharp.kernel.nearest }).png().toBuffer();
  const waterTile = await sharp(path.join(ASSETS, 'tiles/tile-water.png')).resize(64, 64, { kernel: sharp.kernel.nearest }).png().toBuffer();
  const portrait = await sharp(path.join(ASSETS, 'ui/portrait-sossu.png')).resize(64, 64, { kernel: sharp.kernel.nearest }).png().toBuffer();
  const heart = await sharp(path.join(ASSETS, 'ui/heart-full.png')).resize(24, 22, { kernel: sharp.kernel.nearest }).png().toBuffer();
  const sossu = await extractFrame('sprites/sossu-action-sheet.png', { frame: 0, fw: 128, fh: 116, scale: 1.35 });
  const squirrel = await extractFrame('sprites/enemy-squirrel-sheet.png', { frame: 0, fw: 80, fh: 76, scale: 1.0 });
  const shroom = await extractFrame('sprites/enemy-mushroom-sheet.png', { frame: 0, fw: 68, fh: 68, scale: 1.0 });
  const bone = await extractFrame('items/bone-sheet.png', { frame: 0, fw: 48, fh: 40, scale: 1.05 });
  const diamond = await extractFrame('items/diamond-sheet.png', { frame: 0, fw: 44, fh: 40, scale: 1.1 });
  const flower = await extractFrame('props/wildflower.png', { scale: 1.0 });
  const sign = await extractFrame('props/danger-sign.png', { scale: 1.0 });

  const composites = [];

  // Ground row at y = 592 (128px crust = 2 tiles tall), with a water pit at cols 11..13 (x=704..896)
  for (let col = 0; col < 20; col++) {
    const x = col * 64;
    if (col >= 11 && col <= 13) {
      composites.push({ input: waterTile, left: x, top: 610 });
      composites.push({ input: waterTile, left: x, top: 656 });
    } else {
      composites.push({ input: topTile, left: x, top: 592 });
      composites.push({ input: dirtTile, left: x, top: 656 });
    }
  }

  // One-way floating platform at y = 416, x = 192..448 (4 tiles)
  for (let col = 3; col < 7; col++) {
    composites.push({ input: topTile, left: col * 64, top: 416 });
  }

  // Props, sprites & collectibles
  composites.push({ input: flower.buf, left: 118, top: 592 - flower.h });
  composites.push({ input: sossu.buf, left: 260, top: 592 - sossu.h });
  composites.push({ input: squirrel.buf, left: 320, top: 416 - squirrel.h });
  composites.push({ input: diamond.buf, left: 230, top: 342 });
  composites.push({ input: bone.buf, left: 530, top: 468 });
  composites.push({ input: bone.buf, left: 610, top: 422 });
  composites.push({ input: sign.buf, left: 760, top: 562 });
  composites.push({ input: shroom.buf, left: 1020, top: 592 - shroom.h });

  // Mini HUD in top-left
  composites.push({ input: portrait, left: 22, top: 18 });
  for (let i = 0; i < 6; i++) {
    composites.push({ input: heart, left: 102 + i * 28, top: 24 });
  }

  // Crisp callout SVG overlay with arrows, hitbox dashed outline, and badges
  const sossuLeft = 260;
  const sossuTop = 592 - sossu.h;
  const hitboxX = sossuLeft + 24;
  const hitboxY = sossuTop + 26;
  const hitboxW = sossu.w - 42;
  const hitboxH = sossu.h - 26;

  function badge(x, y, w, title, sub, color = '#ffd866') {
    return `
      <rect x="${x}" y="${y}" width="${w}" height="46" rx="8" fill="#0d142e" fill-opacity="0.93" stroke="${color}" stroke-width="2.5"/>
      <text x="${x + w / 2}" y="${y + 20}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="13" fill="${color}">${esc(title)}</text>
      <text x="${x + w / 2}" y="${y + 37}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="#d9e6ff">${esc(sub)}</text>
    `;
  }

  const overlaySvg = Buffer.from(`
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <!-- Subtle top bar + DANGER sign text -->
      <rect x="14" y="10" width="320" height="78" rx="10" fill="none" stroke="#6ceeff" stroke-width="2.5" stroke-dasharray="6,4"/>
      <text x="102" y="72" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="14" fill="#ffd866" stroke="#141b38" stroke-width="3" paint-order="stroke">BONES: 12   SCORE: 002400</text>
      <text x="795" y="592" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="11" fill="#b82832">DANGER</text>

      <!-- Title banner centered at top -->
      <rect x="405" y="14" width="470" height="44" rx="10" fill="#0d142e" fill-opacity="0.92" stroke="#ffd866" stroke-width="2.5"/>
      <text x="640" y="42" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="17" letter-spacing="1" fill="#ffd866">ANATOMY OF A 2D PLATFORMER SCREEN</text>

      <!-- Dashed green HITBOX around Sõssu -->
      <rect x="${hitboxX}" y="${hitboxY}" width="${hitboxW}" height="${hitboxH}" fill="#56f09f" fill-opacity="0.16" stroke="#56f09f" stroke-width="2.5" stroke-dasharray="5,3"/>

      <!-- Dashed cyan TILE GRID outline on 1 ground tile -->
      <rect x="64" y="592" width="64" height="64" fill="none" stroke="#6ceeff" stroke-width="2.5" stroke-dasharray="4,3"/>

      <!-- Callout connector lines -->
      <g stroke-width="2.5" stroke-linecap="round">
        <!-- HUD -->
        <line x1="210" y1="88" x2="210" y2="122" stroke="#6ceeff"/>
        <!-- PARALLAX BACKGROUND -->
        <line x1="1030" y1="126" x2="960" y2="210" stroke="#c9a0ff"/>
        <!-- COLLECTIBLE -->
        <line x1="485" y1="248" x2="275" y2="352" stroke="#ffd866"/>
        <!-- ONE-WAY PLATFORM -->
        <line x1="560" y1="354" x2="452" y2="434" stroke="#6ef0a6"/>
        <!-- HERO SPRITE & HITBOX -->
        <line x1="145" y1="490" x2="${hitboxX}" y2="${hitboxY + 28}" stroke="#56f09f"/>
        <!-- HAZARD / PIT -->
        <line x1="800" y1="492" x2="800" y2="556" stroke="#ff7a7a"/>
        <!-- ENEMY NPC -->
        <line x1="1085" y1="454" x2="1062" y2="518" stroke="#ffb366"/>
        <!-- TILESET -->
        <line x1="172" y1="676" x2="128" y2="636" stroke="#6ceeff"/>
      </g>

      ${badge(86, 122, 248, '1. HUD (HEADS-UP DISPLAY)', 'Health, Score & Portrait UI', '#6ceeff')}
      ${badge(910, 78, 336, '2. PARALLAX BACKGROUND', 'Multi-layer sky & mountains that scroll slowly', '#c9a0ff')}
      ${badge(424, 202, 236, '3. COLLECTIBLES', 'Bones & hidden Blue Diamonds', '#ffd866')}
      ${badge(524, 312, 250, '4. ONE-WAY PLATFORM', 'Jump UP through from below!', '#6ef0a6')}
      ${badge(20, 456, 212, '5. HERO SPRITE + HITBOX', 'Green box = collision bounds', '#56f09f')}
      ${badge(690, 444, 224, '6. HAZARD / PIT', 'Water gap with Danger sign', '#ff7a7a')}
      ${badge(970, 404, 248, '7. ENEMY / CRITTERS', 'Patrols ledges with AI rules', '#ffb366')}
      ${badge(174, 654, 270, '8. TILESET (64×64 TILES)', 'Reusable blocks that build terrain', '#6ceeff')}
    </svg>
  `);

  composites.push({ input: overlaySvg, left: 0, top: 0 });

  const outPath = path.join(OUT_DIR, 'diagram-anatomy-of-a-screen.png');
  await sharp(bg).composite(composites).png().toFile(outPath);
  console.log('Generated:', path.relative(ROOT, outPath));
}

// ============================================================================
// DIAGRAM 2: Spritesheets, Animation Frames & 1:1 Crisp Pixel Art (1280 x 560)
// ============================================================================
async function buildSpritesheetDiagram() {
  const W = 1280;
  const H = 560;

  const frames = [];
  for (let i = 0; i < 4; i++) {
    frames.push(await extractFrame('sprites/sossu-run-sheet.png', { frame: i, fw: 128, fh: 116, scale: 1.65 }));
  }

  // Crisp vs Blurry pixel comparison using Sõssu's HUD portrait
  const portraitRaw = path.join(ASSETS, 'ui/portrait-sossu.png');
  const crispSample = await sharp(portraitRaw)
    .resize(48, 48, { kernel: sharp.kernel.nearest })
    .resize(144, 144, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const blurrySample = await sharp(portraitRaw)
    .resize(48, 48, { kernel: sharp.kernel.nearest })
    .resize(144, 144, { kernel: sharp.kernel.cubic })
    .png()
    .toBuffer();

  const bgSvg = Buffer.from(`
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#0d132b"/>
      <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="14" fill="none" stroke="#ffd866" stroke-width="3"/>

      <text x="${W / 2}" y="52" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="21" letter-spacing="1.5" fill="#ffd866">HOW SPRITESHEETS, ANIMATION CYCLES &amp; CRISP PIXEL ART WORK</text>

      <!-- Section A: 4-Frame Run Spritesheet -->
      <rect x="34" y="76" width="1212" height="222" rx="10" fill="#151f42" stroke="#5e82d1" stroke-width="2"/>
      <text x="56" y="106" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="14" fill="#6ceeff">A. SPRITESHEET &amp; ANIMATION CYCLE — Playing 4 still frames rapidly at 8.5 FPS creates Sõssu's running gallop!</text>

      ${[0, 1, 2, 3]
        .map((i) => {
          const x = 64 + i * 296;
          return `
            <rect x="${x}" y="122" width="246" height="156" rx="8" fill="#0d142e" stroke="#6ef0a6" stroke-width="2"/>
            <text x="${x + 123}" y="266" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="700" font-size="13" fill="#ffe484">FRAME ${i + 1}</text>
            ${
              i < 3
                ? `<text x="${x + 271}" y="202" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="24" fill="#ffd866">→</text>`
                : ''
            }
          `;
        })
        .join('')}

      <!-- Section B: Nearest-Neighbor vs Blurry Scaling -->
      <rect x="34" y="318" width="1212" height="214" rx="10" fill="#151f42" stroke="#5e82d1" stroke-width="2"/>
      <text x="56" y="348" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="14" fill="#6ceeff">B. PIXEL ART SCALING — Why "Nearest-Neighbor (1:1 Integer Scaling)" Matters So Much!</text>

      <!-- Good box -->
      <rect x="64" y="366" width="548" height="148" rx="8" fill="#0d142e" stroke="#56f09f" stroke-width="2.5"/>
      <text x="242" y="400" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="15" fill="#56f09f">✓ NEAREST-NEIGHBOR (CRISP 1:1)</text>
      <text x="242" y="428" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5" fill="#d9e6ff">Each pixel stays a sharp square.</text>
      <text x="242" y="450" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5" fill="#d9e6ff">Clean dark outlines &amp; retro SNES look!</text>
      <text x="242" y="476" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#9fb6e0">Phaser settings: pixelArt: true, roundPixels: true</text>

      <!-- Bad box -->
      <rect x="668" y="366" width="548" height="148" rx="8" fill="#0d142e" stroke="#ff7a7a" stroke-width="2.5"/>
      <text x="846" y="400" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="15" fill="#ff7a7a">✕ BILINEAR BLUR / HALF-PIXELS</text>
      <text x="846" y="428" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5" fill="#d9e6ff">Smudges colors between squares or creates</text>
      <text x="846" y="450" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5" fill="#d9e6ff">uneven "half-pixel" jagged edges (aliasing).</text>
      <text x="846" y="476" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#ff9ea8">Feedback term: "Fix pixel aliasing / use 1:1 scale"</text>
    </svg>
  `);

  const composites = [];
  for (let i = 0; i < 4; i++) {
    const f = frames[i];
    const x = 64 + i * 296 + Math.round((246 - f.w) / 2);
    const y = 126 + Math.round((122 - f.h) / 2);
    composites.push({ input: f.buf, left: x, top: y });
  }
  composites.push({ input: crispSample, left: 82, top: 368 });
  composites.push({ input: blurrySample, left: 686, top: 368 });

  const outPath = path.join(OUT_DIR, 'diagram-spritesheet-and-pixel-art.png');
  await sharp(bgSvg).composite(composites).png().toFile(outPath);
  console.log('Generated:', path.relative(ROOT, outPath));
}

// ============================================================================
// DIAGRAM 3: Game Feel — Coyote Time, Jump Buffering & Double Jump (1280 x 480)
// ============================================================================
async function buildGameFeelDiagram() {
  const W = 1280;
  const H = 480;

  const topTile = await sharp(path.join(ASSETS, 'tiles/tile-forest-top.png')).resize(64, 64, { kernel: sharp.kernel.nearest }).png().toBuffer();
  const dirtTile = await sharp(path.join(ASSETS, 'tiles/tile-forest-dirt.png'))
    .resize(64, 64, { kernel: sharp.kernel.nearest })
    .extract({ left: 0, top: 0, width: 64, height: 34 })
    .png()
    .toBuffer();
  const sossuRun = await extractFrame('sprites/sossu-run-sheet.png', { frame: 1, fw: 128, fh: 116, scale: 1.15 });
  const sossuJump = await extractFrame('sprites/sossu-states-sheet.png', { frame: 2, fw: 128, fh: 116, scale: 1.15 });
  const sossuFall = await extractFrame('sprites/sossu-states-sheet.png', { frame: 3, fw: 128, fh: 116, scale: 1.15 });

  const bgSvg = Buffer.from(`
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#0d132b"/>
      <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="14" fill="none" stroke="#ffd866" stroke-width="3"/>

      <text x="${W / 2}" y="52" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="21" letter-spacing="1.5" fill="#ffd866">GAME FEEL SECRETS: WHY JUMPING FEELS GOOD &amp; RESPONSIVE</text>

      <!-- Sky stage -->
      <rect x="34" y="74" width="1212" height="372" rx="10" fill="#131c3d" stroke="#5e82d1" stroke-width="2"/>

      <!-- Coyote Time Zone highlight -->
      <rect x="354" y="314" width="74" height="66" fill="#ffd866" fill-opacity="0.18" stroke="#ffd866" stroke-width="2" stroke-dasharray="5,3"/>

      <!-- Jump Buffering Zone highlight -->
      <rect x="932" y="294" width="96" height="58" fill="#6ceeff" fill-opacity="0.18" stroke="#6ceeff" stroke-width="2" stroke-dasharray="5,3"/>

      <!-- Jump #1 arc -->
      <path d="M 412 316 Q 530 140 650 220" fill="none" stroke="#56f09f" stroke-width="4" stroke-dasharray="8,6"/>
      <!-- Double Jump #2 arc -->
      <path d="M 650 220 Q 800 84 975 316" fill="none" stroke="#ff85b8" stroke-width="4" stroke-dasharray="8,6"/>

      <!-- Mid-air Double Jump star -->
      <circle cx="650" cy="220" r="10" fill="#ff85b8" stroke="#fff2b8" stroke-width="2.5"/>

      <!-- Explanation cards -->
      <rect x="52" y="96" width="330" height="92" rx="8" fill="#0d142e" stroke="#ffd866" stroke-width="2"/>
      <text x="68" y="120" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="13.5" fill="#ffd866">1. COYOTE TIME (100 ms)</text>
      <text x="68" y="142" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#d9e6ff">Tiny grace window AFTER running off</text>
      <text x="68" y="160" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#d9e6ff">a ledge where Jump still counts as</text>
      <text x="68" y="178" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#d9e6ff">grounded! (Named after Wile E. Coyote)</text>
      <line x1="340" y1="188" x2="390" y2="312" stroke="#ffd866" stroke-width="2"/>

      <rect x="462" y="92" width="368" height="74" rx="8" fill="#0d142e" stroke="#ff85b8" stroke-width="2"/>
      <text x="478" y="116" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="13.5" fill="#ff85b8">2. DOUBLE JUMP + VARIABLE HEIGHT</text>
      <text x="478" y="137" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#d9e6ff">Tap Jump = low hop; Hold Jump = high arc.</text>
      <text x="478" y="155" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#d9e6ff">1 extra mid-air jump before landing again!</text>
      <line x1="650" y1="166" x2="650" y2="208" stroke="#ff85b8" stroke-width="2"/>

      <rect x="896" y="96" width="330" height="92" rx="8" fill="#0d142e" stroke="#6ceeff" stroke-width="2"/>
      <text x="912" y="120" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="800" font-size="13.5" fill="#6ceeff">3. JUMP BUFFERING (120 ms)</text>
      <text x="912" y="142" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#d9e6ff">Press Jump a split-second BEFORE</text>
      <text x="912" y="160" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#d9e6ff">paws touch down, and Sõssu leaps</text>
      <text x="912" y="178" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="#d9e6ff">the instant she lands — zero lag!</text>
      <line x1="1010" y1="188" x2="985" y2="292" stroke="#6ceeff" stroke-width="2"/>
    </svg>
  `);

  const composites = [];
  // Left ledge (x = 36..356, 5 tiles) — fits cleanly inside inner stage border (y <= 446)
  for (let i = 0; i < 5; i++) {
    composites.push({ input: topTile, left: 36 + i * 64, top: 348 });
    composites.push({ input: dirtTile, left: 36 + i * 64, top: 412 });
  }
  // Right ledge (x = 924..1244, 5 tiles)
  for (let i = 0; i < 5; i++) {
    composites.push({ input: topTile, left: 924 + i * 64, top: 348 });
    composites.push({ input: dirtTile, left: 924 + i * 64, top: 412 });
  }

  // Sõssu sprites along the trajectory
  composites.push({ input: sossuRun.buf, left: 335, top: 348 - sossuRun.h });
  composites.push({ input: sossuJump.buf, left: 600, top: 185 });
  composites.push({ input: sossuFall.buf, left: 920, top: 270 });

  const outPath = path.join(OUT_DIR, 'diagram-jump-feel-and-physics.png');
  await sharp(bgSvg).composite(composites).png().toFile(outPath);
  console.log('Generated:', path.relative(ROOT, outPath));
}

await buildAnatomyDiagram();
await buildSpritesheetDiagram();
await buildGameFeelDiagram();
