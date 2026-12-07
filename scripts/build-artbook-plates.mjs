import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, 'public/assets');
const OUT_DIR = path.join(ROOT, 'docs/artbook');
const PUBLIC_OUT_DIR = path.join(ROOT, 'public/artbook');

await fs.mkdir(OUT_DIR, { recursive: true });
await fs.mkdir(PUBLIC_OUT_DIR, { recursive: true });

function esc(s) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** Extract a frame from a horizontal strip (or full image if cols === 1) and scale cleanly with nearest-neighbor. */
async function extractSprite(relPath, { frame = 0, frameWidth = null, frameHeight = null, maxW = 180, maxH = 150, scale = null } = {}) {
  const fullPath = path.join(ASSETS, relPath);
  const meta = await sharp(fullPath).metadata();
  let img = sharp(fullPath);

  let w = meta.width;
  let h = meta.height;
  if (frameWidth && frameHeight) {
    img = img.extract({ left: frame * frameWidth, top: 0, width: frameWidth, height: frameHeight });
    w = frameWidth;
    h = frameHeight;
  }

  // Trim transparent edges slightly while preserving crisp pixels so framing is centered & balanced
  const trimmedBuf = await img.png().toBuffer();
  const trimmed = sharp(trimmedBuf).trim();
  const trimmedData = await trimmed.toBuffer({ resolveWithObject: true });

  const tw = trimmedData.info.width;
  const th = trimmedData.info.height;

  // Choose integer-ish nearest scale or crisp fit scale
  let targetScale = scale;
  if (!targetScale) {
    const fit = Math.min(maxW / tw, maxH / th);
    if (fit >= 2) {
      targetScale = Math.floor(fit);
    } else if (fit >= 1.5) {
      targetScale = 1.5;
    } else if (fit >= 1) {
      targetScale = Math.min(fit, 1.5);
    } else {
      targetScale = fit;
    }
  }

  const outW = Math.max(1, Math.round(tw * targetScale));
  const outH = Math.max(1, Math.round(th * targetScale));

  const buf = await sharp(trimmedData.data)
    .resize(outW, outH, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();

  return { buf, width: outW, height: outH };
}

/** Build a framed collector-edition plate SVG backdrop with title, subtitle, and card frames. */
function buildPlateBackdropSvg(width, height, title, subtitle, cards) {
  const cardRects = cards
    .map((c) => {
      const accent = c.accent || '#5aa9e6';
      const bg = c.bg || '#192242';
      const subSvg = c.sub
        ? `<text x="${c.x + c.w / 2}" y="${c.y + c.h - 10}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="11" fill="#9fb6e0">${esc(c.sub)}</text>`
        : '';
      const labelY = c.sub ? c.y + c.h - 26 : c.y + c.h - 14;
      return `
        <rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="8" fill="${bg}" stroke="${accent}" stroke-width="2.5"/>
        <rect x="${c.x + 6}" y="${c.y + 6}" width="${c.w - 12}" height="${c.h - (c.sub ? 46 : 36)}" rx="4" fill="#0f152b" opacity="0.72"/>
        <text x="${c.x + c.w / 2}" y="${labelY}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-weight="700" font-size="12.5" letter-spacing="0.4" fill="#ffe484">${esc(c.label)}</text>
        ${subSvg}
      `;
    })
    .join('\n');

  return Buffer.from(`
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#111730"/>
          <stop offset="100%" stop-color="#0b1024"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
      <rect x="12" y="12" width="${width - 24}" height="${height - 24}" rx="12" fill="none" stroke="#ffd866" stroke-width="3"/>
      <rect x="20" y="20" width="${width - 40}" height="${height - 40}" rx="8" fill="none" stroke="#3c5288" stroke-width="1.2"/>
      <text x="${width / 2}" y="54" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-weight="800" font-size="22" letter-spacing="2" fill="#ffd866">${esc(title)}</text>
      <text x="${width / 2}" y="76" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="13" letter-spacing="0.6" fill="#a8c3f0">${esc(subtitle)}</text>
      ${cardRects}
    </svg>
  `);
}

async function renderGridPlate({ outName, width, height, title, subtitle, items, cols, startY = 96, gap = 16, padX = 36, padBottom = 34 }) {
  const rows = Math.ceil(items.length / cols);
  const availW = width - padX * 2 - gap * (cols - 1);
  const availH = height - startY - padBottom - gap * (rows - 1);
  const cardW = Math.floor(availW / cols);
  const cardH = Math.floor(availH / rows);

  const cards = [];
  const composites = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padX + col * (cardW + gap);
    const y = startY + row * (cardH + gap);

    cards.push({ x, y, w: cardW, h: cardH, label: item.label, sub: item.sub, accent: item.accent, bg: item.bg });

    const stageH = cardH - (item.sub ? 52 : 42);
    const stageW = cardW - 24;

    if (item.multi) {
      // Two sprites side-by-side inside a single wide showcase frame
      const halfW = Math.floor((stageW - 24) / 2);
      const s1 = await extractSprite(item.multi[0].path, { ...item.multi[0], maxW: halfW, maxH: stageH - 12 });
      const s2 = await extractSprite(item.multi[1].path, { ...item.multi[1], maxW: halfW, maxH: stageH - 12 });
      const leftCenter = x + 12 + halfW / 2;
      const rightCenter = x + 12 + halfW + 24 + halfW / 2;
      const baseLine = y + 10 + stageH - 8;
      composites.push({ input: s1.buf, left: Math.round(leftCenter - s1.width / 2), top: Math.round(baseLine - s1.height) });
      composites.push({ input: s2.buf, left: Math.round(rightCenter - s2.width / 2), top: Math.round(baseLine - s2.height) });
    } else if (item.tilePair) {
      // Top tile stacked above fill tile to show biome terrain seam cleanly inside the stage
      const tTop = await sharp(path.join(ASSETS, item.tilePair[0])).resize(80, 80, { kernel: sharp.kernel.nearest }).png().toBuffer();
      const tFill = await sharp(path.join(ASSETS, item.tilePair[1])).resize(80, 56, { kernel: sharp.kernel.nearest, fit: 'cover', position: 'top' }).png().toBuffer();
      const tx = Math.round(x + (cardW - 80) / 2);
      const ty = Math.round(y + 10 + (stageH - 136) / 2);
      composites.push({ input: tTop, left: tx, top: ty });
      composites.push({ input: tFill, left: tx, top: ty + 80 });
    } else {
      const sp = await extractSprite(item.path, {
        frame: item.frame ?? 0,
        frameWidth: item.frameWidth ?? null,
        frameHeight: item.frameHeight ?? null,
        maxW: stageW - 12,
        maxH: stageH - 12,
        scale: item.scale ?? null,
      });
      const sx = Math.round(x + (cardW - sp.width) / 2);
      const sy = Math.round(y + 8 + (stageH - sp.height) / 2);
      composites.push({ input: sp.buf, left: sx, top: sy });
    }
  }

  const bgSvg = buildPlateBackdropSvg(width, height, title, subtitle, cards);
  const outPath = path.join(OUT_DIR, outName);
  const publicOutPath = path.join(PUBLIC_OUT_DIR, outName);
  const pngBuf = await sharp(bgSvg).composite(composites).png().toBuffer();
  await fs.writeFile(outPath, pngBuf);
  await fs.writeFile(publicOutPath, pngBuf);
  console.log('Generated:', path.relative(ROOT, outPath), '&', path.relative(ROOT, publicOutPath));
}

// ============================================================================
// PLATE I: Sõssu — Heroine Character, Idle & Action Showcase
// ============================================================================
await renderGridPlate({
  outName: 'plate-sossu-showcase.png',
  width: 1280,
  height: 620,
  cols: 5,
  title: 'PLATE I · SÕSSU — HEROINE CHARACTER & ANIMATION SHEET',
  subtitle: 'European Tricolour Shetland Sheepdog • 1:1 Crisp Pixel Sprites, 3-Stage Cozy Idle & Agility Moveset',
  items: [
    { path: 'ui/portrait-sossu.png', label: 'HUD PORTRAIT', sub: 'Tricolour & Golden Pips', accent: '#ffd866', scale: 1.5 },
    { path: 'sprites/sossu-action-sheet.png', frame: 0, frameWidth: 128, frameHeight: 116, label: 'ALERT STAND', sub: 'Perked Ears & White Nape', accent: '#6ec6ff' },
    { path: 'sprites/sossu-sit-sheet.png', frame: 0, frameWidth: 128, frameHeight: 116, label: 'PROUD SIT (5s)', sub: 'Idle Stage 1 • Steady', accent: '#6ec6ff' },
    { path: 'sprites/sossu-lounge-sheet.png', frame: 0, frameWidth: 128, frameHeight: 116, label: 'ROYAL LOUNGE (10s)', sub: 'Idle Stage 2 • Crossed Paws', accent: '#c9a0ff' },
    { path: 'sprites/sossu-sleep-sheet.png', frame: 0, frameWidth: 128, frameHeight: 116, label: 'COZY SLEEP (15s)', sub: 'Idle Stage 3 • ZzZ Curl', accent: '#c9a0ff' },
    { path: 'sprites/sossu-run-sheet.png', frame: 1, frameWidth: 128, frameHeight: 116, label: 'SHELTIE GALLOP', sub: '4-Frame Agility Stride', accent: '#7ce89e' },
    { path: 'sprites/sossu-states-sheet.png', frame: 2, frameWidth: 128, frameHeight: 116, label: 'DOUBLE JUMP', sub: 'Crisp Mid-Air Leap', accent: '#7ce89e' },
    { path: 'sprites/sossu-action-sheet.png', frame: 3, frameWidth: 128, frameHeight: 116, label: 'HIGH-PITCHED BOOF!', sub: 'Sonic Bark Wave', accent: '#ffb366' },
    { path: 'sprites/sossu-action-sheet.png', frame: 2, frameWidth: 128, frameHeight: 116, label: 'ZOOMIES DASH', sub: 'High-Speed Smash Streak', accent: '#ff7eb6' },
    { path: 'sprites/sossu-heart-victory.png', label: 'VICTORY CUSHION', sub: 'Shaggy Pink Heart Prize', accent: '#ff7eb6' },
  ],
});

// ============================================================================
// PLATE II: Friends & Mischief-Makers Roster
// ============================================================================
await renderGridPlate({
  outName: 'plate-friends-and-critters.png',
  width: 1280,
  height: 600,
  cols: 5,
  title: 'PLATE II · FRIENDS & MISCHIEF-MAKERS ROSTER',
  subtitle: 'Sõssu greets fellow dogs with happy hearts (♥) and keeps woodland & home critters in line with BOOF! & Zoomies',
  items: [
    { path: 'sprites/npc-dog-sheet.png', frame: 0, frameWidth: 88, frameHeight: 76, label: 'GOLDEN PUPPY ♥', sub: 'Friend • Never Barks!', accent: '#ff85b3' },
    { path: 'sprites/npc-husky-sheet.png', frame: 0, frameWidth: 92, frameHeight: 80, label: 'WINTER HUSKY ♥', sub: 'Snow Friend • Jingle Bell', accent: '#ff85b3' },
    { path: 'sprites/enemy-mushroom-sheet.png', frame: 0, frameWidth: 68, frameHeight: 68, label: 'GRUMPY SHROOM', sub: 'Forest & Bog Patrol', accent: '#e06c75' },
    { path: 'sprites/enemy-squirrel-sheet.png', frame: 0, frameWidth: 80, frameHeight: 76, label: 'ACORN SQUIRREL', sub: 'Tosses Mischief Acorns', accent: '#e5a95c' },
    { path: 'sprites/enemy-crow-sheet.png', frame: 1, frameWidth: 80, frameHeight: 72, label: 'CHEEKY CROW', sub: 'Drops Shiny Loot on BOOF!', accent: '#7aa2f7' },
    { path: 'sprites/enemy-cat-sheet.png', frame: 0, frameWidth: 88, frameHeight: 76, label: 'TABBY CAT', sub: 'Bolts on BOOF! • Speed Boost', accent: '#e5a95c' },
    { path: 'sprites/enemy-chestnut.png', label: 'CHESTNUT ROLLER', sub: 'Spiky • BOOF! or Zoomies', accent: '#c678dd' },
    { path: 'sprites/enemy-robovac-sheet.png', frame: 0, frameWidth: 80, frameHeight: 60, label: 'HOUSE ROBO-VAC', sub: 'Hallway Sweeper Nemesis', accent: '#56b6c2' },
    { path: 'sprites/enemy-frost-shroom-sheet.png', frame: 0, frameWidth: 76, frameHeight: 84, label: 'FROST-SPIKY SHROOM', sub: 'Crystal Spikes • Zoomies!', accent: '#6ec6ff' },
    { path: 'sprites/enemy-snowball-sheet.png', frame: 0, frameWidth: 64, frameHeight: 64, label: 'SNOWBALL GREMLIN', sub: 'Rolling Ice Hazard • BOOF!', accent: '#6ec6ff' },
  ],
});

// ============================================================================
// PLATE III: The Grand Bosses
// ============================================================================
await renderGridPlate({
  outName: 'plate-grand-bosses.png',
  width: 1280,
  height: 460,
  cols: 2,
  title: 'PLATE III · THE GRAND BOSSES',
  subtitle: 'Multi-phase 16-bit showdowns demanding BOOF! stuns, agility stomps, and fearless Zoomies strikes',
  items: [
    {
      path: 'sprites/boss-robovac-sheet.png',
      frame: 0,
      frameWidth: 136,
      frameHeight: 84,
      scale: 2.5,
      label: 'MEGA ROBO-VAC · LIVING ROOM BOSS (CH 3-4 & CH 5-3)',
      sub: 'Armored Gold Bumpers & Crimson Siren — Must BOOF! to Stun Before Stomp or Zoomies!',
      accent: '#ff7070',
    },
    {
      path: 'sprites/boss-snowman-sheet.png',
      frame: 0,
      frameWidth: 144,
      frameHeight: 168,
      scale: 1.75,
      label: 'KING FROSTY-BUMP · WINTER BOSS (CH 4-4 & CH 5-4 FINALE)',
      sub: 'Towering 3-Phase Snowman Sovereign with Silk Top Hat, Knit Scarf & Candy-Cane Scepter',
      accent: '#7ce8ff',
    },
  ],
});

// ============================================================================
// PLATE IV: Treasures, Interactive Props & Biome Tiles
// ============================================================================
await renderGridPlate({
  outName: 'plate-treasures-and-worldcraft.png',
  width: 1280,
  height: 820,
  cols: 6,
  title: 'PLATE IV · TREASURES, INTERACTIVE PROPS & BIOME TILES',
  subtitle: '60 Collectible Blue Diamonds, Cozy Power-Ups, Trampolines & All 6 Hand-Crafted 16-Bit Tilesets',
  items: [
    // Row 1: Collectibles (6)
    { path: 'items/bone-sheet.png', frame: 0, frameWidth: 48, frameHeight: 40, label: 'GOLDEN BONE', sub: '+100 • 25 = +1 HP', accent: '#ffd866' },
    { path: 'items/diamond-sheet.png', frame: 0, frameWidth: 44, frameHeight: 40, label: 'BLUE DIAMOND', sub: '60 Hidden Secrets', accent: '#6ec6ff' },
    { path: 'items/heart-treat-sheet.png', frame: 0, frameWidth: 32, frameHeight: 28, label: 'HEART TREAT', sub: 'Restores +1 HP', accent: '#ff7eb6' },
    { path: 'items/candy-cane-sheet.png', frame: 0, frameWidth: 40, frameHeight: 48, label: 'CANDY CANE', sub: '100% Zoomies Refill', accent: '#ff7070' },
    { path: 'items/pink-heart-cushion-sheet.png', frame: 0, frameWidth: 52, frameHeight: 48, label: 'HEART CUSHION', sub: 'Cozy Shield + 2 HP', accent: '#ff9ad5' },
    { path: 'props/goal-bed.png', label: 'LUXURY GOAL BED', sub: 'Stage Clear Nap Spot', accent: '#ffd866' },

    // Row 2: Interactive Props (6)
    { path: 'props/trampoline.png', label: 'TRAMPOLINE', sub: 'Courtyard Sky Bounce', accent: '#5aa9e6' },
    { path: 'props/blueberry-bush.png', label: 'BLUEBERRY BUSH', sub: 'Estonian Raba Flora', accent: '#7aa2f7' },
    { path: 'props/leaf-pile.png', label: 'LEAF PILE', sub: 'BOOF! or Spring Launch', accent: '#e5a95c' },
    { path: 'props/checkpoint-doghouse.png', label: 'DOGHOUSE', sub: 'Mid-Stage Checkpoint', accent: '#7ce89e' },
    { path: 'props/christmas-tree.png', label: 'CHRISTMAS TREE', sub: 'Festive Snowdrift Prop', accent: '#7ce89e' },
    { path: 'props/snow-crate.png', label: 'GIFT CRATE', sub: 'Zoomies Smashable!', accent: '#ff7070' },

    // Row 3: All 6 Biome Tilesets (6)
    { tilePair: ['tiles/tile-forest-top.png', 'tiles/tile-forest-dirt.png'], label: 'PINE FOREST', sub: 'Lush Moss & Soil', accent: '#4ea854' },
    { tilePair: ['tiles/tile-courtyard-top.png', 'tiles/tile-courtyard-fill.png'], label: 'COURTYARD', sub: 'Sunlit Garden Patio', accent: '#e8b956' },
    { tilePair: ['tiles/tile-autumn-top.png', 'tiles/tile-autumn-dirt.png'], label: 'AUTUMN WOODS', sub: 'Crimson Leaf Floor', accent: '#d97b38' },
    { tilePair: ['tiles/tile-bog-top.png', 'tiles/tile-bog-fill.png'], label: 'TWILIGHT BOG', sub: 'Wooden Duckboards', accent: '#8e7cc3' },
    { tilePair: ['tiles/tile-living-carpet.png', 'tiles/tile-living-wood.png'], label: 'LIVING ROOM', sub: 'Rug & Honey Oak', accent: '#c97b84' },
    { tilePair: ['tiles/snow-top.png', 'tiles/snow-fill.png'], label: 'SNOWDRIFT', sub: 'Crisp Nordic Snow', accent: '#7ce8ff' },
  ],
});
