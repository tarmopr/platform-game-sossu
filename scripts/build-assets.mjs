import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'scripts', 'raw-assets');
const REF_DIR = path.join(ROOT, 'docs', 'references');
const OUT_DIR = path.join(ROOT, 'public', 'assets');

async function ensureDirs() {
  for (const sub of ['sprites', 'tiles', 'items', 'ui', 'bg', 'story', 'props']) {
    await fs.mkdir(path.join(OUT_DIR, sub), { recursive: true });
  }
}

/**
 * Flood-fills background starting from all four edges of a sprite cell,
 * strips chroma fringe, trims to tight bounding box, and resizes cleanly
 * onto an exact canvas (bottom-aligned for standing characters).
 */
async function extractSpriteCell({
  srcPath,
  cols,
  rows,
  col,
  row,
  outPath,
  targetW,
  targetH,
  bottomAlign = true,
  flipHorizontal = false,
  tolerance = 82,
}) {
  const meta = await sharp(srcPath).metadata();
  const imgW = meta.width ?? 1024;
  const imgH = meta.height ?? 1024;

  const cellW = Math.floor(imgW / cols);
  const cellH = Math.floor(imgH / rows);
  const extractLeft = col * cellW;
  const extractTop = row * cellH;
  const extractW = cellW;
  const extractH = cellH;

  const { data, info } = await sharp(srcPath)
    .extract({ left: extractLeft, top: extractTop, width: extractW, height: extractH })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const buf = Buffer.from(data);

  // Sample corner pixels to determine exact background chroma color
  const samples = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const [sx, sy] of samples) {
    const idx = (sy * w + sx) * 4;
    bgR += buf[idx];
    bgG += buf[idx + 1];
    bgB += buf[idx + 2];
  }
  bgR = Math.round(bgR / samples.length);
  bgG = Math.round(bgG / samples.length);
  bgB = Math.round(bgB / samples.length);

  const isBg = (idx, tol) => {
    const r = buf[idx];
    const g = buf[idx + 1];
    const b = buf[idx + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    // Also catch strong magenta spill even if slightly shaded
    const isMagentaSpill =
      bgR > 180 && bgB > 180 && bgG < 90 && r > 155 && b > 140 && g < 110 && r - g > 65 && b - g > 55;
    return dist <= tol || isMagentaSpill;
  };

  // BFS flood-fill from border pixels
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (x, y) => {
    const p = y * w + x;
    if (visited[p]) return;
    const idx = p * 4;
    if (isBg(idx, tolerance)) {
      visited[p] = 1;
      buf[idx + 3] = 0;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) enqueue(x - 1, y);
    if (x < w - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < h - 1) enqueue(x, y + 1);
  }

  // Secondary pass: clear any interior enclosed magenta pockets (e.g., between paws/tail)
  for (let p = 0; p < w * h; p++) {
    const idx = p * 4;
    if (buf[idx + 3] > 0 && isBg(idx, 52)) {
      buf[idx + 3] = 0;
    }
  }

  // Defringe 1px border pixels that touch transparency and carry magenta tint
  const copyAlpha = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) copyAlpha[p] = buf[p * 4 + 3];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (copyAlpha[p] === 0) continue;
      const touchesEmpty =
        copyAlpha[p - 1] === 0 ||
        copyAlpha[p + 1] === 0 ||
        copyAlpha[p - w] === 0 ||
        copyAlpha[p + w] === 0;
      if (touchesEmpty) {
        const idx = p * 4;
        if (isBg(idx, tolerance + 38)) {
          buf[idx + 3] = 0;
        }
      }
    }
  }

  // Find tight bounding box of remaining opaque pixels
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (buf[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    throw new Error(`Empty sprite extracted from ${srcPath} cell (${col},${row})`);
  }

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;

  // Resize trimmed sprite inside targetW x targetH while preserving aspect ratio
  const maxInnerW = targetW - 2;
  const maxInnerH = targetH - 2;
  const scale = Math.min(maxInnerW / trimW, maxInnerH / trimH);
  const scaledW = Math.max(1, Math.round(trimW * scale));
  const scaledH = Math.max(1, Math.round(trimH * scale));

  let pipeline = sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: minX, top: minY, width: trimW, height: trimH });
  if (flipHorizontal) {
    pipeline = pipeline.flop();
  }
  const resized = await pipeline
    .resize(scaledW, scaledH, { kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Crisp alpha threshold so pixel-art edges stay sharp
  const rBuf = Buffer.from(resized.data);
  for (let i = 0; i < rBuf.length; i += 4) {
    rBuf[i + 3] = rBuf[i + 3] >= 120 ? 255 : 0;
  }

  const offsetX = Math.floor((targetW - scaledW) / 2);
  const offsetY = bottomAlign ? targetH - scaledH - 1 : Math.floor((targetH - scaledH) / 2);

  await sharp({
    create: {
      width: targetW,
      height: targetH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      {
        input: await sharp(rBuf, {
          raw: { width: scaledW, height: scaledH, channels: 4 },
        })
          .png()
          .toBuffer(),
        left: Math.max(0, offsetX),
        top: Math.max(0, offsetY),
      },
    ])
    .png()
    .toFile(outPath);
}

/**
 * Pixel-buffer drawing helper for razor-sharp procedural HD pixel-art tiles,
 * collectibles, HUD hearts, props, and particles.
 */
class PixelCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.buf = Buffer.alloc(width * height * 4, 0);
  }

  set(x, y, hex, alpha = 255) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
    const idx = (iy * this.width + ix) * 4;
    this.buf[idx] = (hex >> 16) & 0xff;
    this.buf[idx + 1] = (hex >> 8) & 0xff;
    this.buf[idx + 2] = hex & 0xff;
    this.buf[idx + 3] = alpha;
  }

  rect(x, y, w, h, hex, alpha = 255) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.set(x + dx, y + dy, hex, alpha);
      }
    }
  }

  circle(cx, cy, r, hex, alpha = 255) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) {
          this.set(x, y, hex, alpha);
        }
      }
    }
  }

  outline(hex = 0x161926) {
    const copy = Buffer.from(this.buf);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const idx = (y * this.width + x) * 4;
        if (copy[idx + 3] > 0) continue;
        let hasNeighbor = false;
        for (const [dx, dy] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < this.width && ny < this.height) {
            if (copy[(ny * this.width + nx) * 4 + 3] > 0) {
              hasNeighbor = true;
              break;
            }
          }
        }
        if (hasNeighbor) this.set(x, y, hex, 255);
      }
    }
  }

  async save(outPath) {
    await sharp(this.buf, {
      raw: { width: this.width, height: this.height, channels: 4 },
    })
      .png()
      .toFile(outPath);
  }
}

function paintDirtTexture(c, startY, palette) {
  c.rect(0, startY, 32, 32 - startY, palette.base);
  const stones = [
    [2, startY + 2, 7, 5],
    [11, startY + 1, 9, 6],
    [22, startY + 2, 8, 5],
    [0, startY + 9, 9, 6],
    [11, startY + 9, 10, 6],
    [23, startY + 9, 8, 6],
    [4, startY + 17, 10, 6],
    [16, startY + 17, 11, 6],
  ];
  for (const [x, y, w, h] of stones) {
    c.rect(x, y, w, h, palette.dark);
    c.rect(x + 1, y + 1, w - 2, h - 2, palette.mid);
    c.rect(x + 1, y + 1, w - 3, 1, palette.light);
  }
}

async function generateProceduralPixelAssets() {
  // 1. Pine Forest Grass Top Tile (32x32)
  const fTop = new PixelCanvas(32, 32);
  paintDirtTexture(fTop, 8, { base: 0x6e3d1e, dark: 0x45220f, mid: 0x8a5029, light: 0xa66638 });
  fTop.rect(0, 0, 32, 2, 0x162417);
  fTop.rect(0, 2, 32, 7, 0x2ca52e);
  fTop.rect(0, 2, 32, 3, 0x6ce844);
  for (let x = 0; x < 32; x += 4) {
    const drop = (x % 8 === 0) ? 3 : 2;
    fTop.rect(x, 9, 3, drop, 0x1c7524);
    fTop.rect(x, 9 + drop, 3, 1, 0x162417);
  }
  await fTop.save(path.join(OUT_DIR, 'tiles', 'tile-forest-top.png'));

  // 2. Pine Forest Dirt Tile (32x32)
  const fDirt = new PixelCanvas(32, 32);
  paintDirtTexture(fDirt, 0, { base: 0x6e3d1e, dark: 0x45220f, mid: 0x8a5029, light: 0xa66638 });
  await fDirt.save(path.join(OUT_DIR, 'tiles', 'tile-forest-dirt.png'));

  // 3. Autumn Forest Top Tile (32x32)
  const aTop = new PixelCanvas(32, 32);
  paintDirtTexture(aTop, 8, { base: 0x5c3424, dark: 0x3b1e14, mid: 0x7a4832, light: 0x995e43 });
  aTop.rect(0, 0, 32, 2, 0x261412);
  aTop.rect(0, 2, 32, 7, 0xd9581e);
  aTop.rect(0, 2, 32, 3, 0xffa62b);
  for (let x = 0; x < 32; x += 5) {
    aTop.rect(x, 3, 2, 2, 0xc72b28);
    aTop.rect(x + 1, 9, 3, 2, 0xa83819);
    aTop.rect(x + 1, 11, 3, 1, 0x261412);
  }
  await aTop.save(path.join(OUT_DIR, 'tiles', 'tile-autumn-top.png'));

  // 4. Autumn Dirt Tile (32x32)
  const aDirt = new PixelCanvas(32, 32);
  paintDirtTexture(aDirt, 0, { base: 0x5c3424, dark: 0x3b1e14, mid: 0x7a4832, light: 0x995e43 });
  await aDirt.save(path.join(OUT_DIR, 'tiles', 'tile-autumn-dirt.png'));

  // 5. Living Room Oak Floor / Shelf Tile (32x32)
  const lWood = new PixelCanvas(32, 32);
  lWood.rect(0, 0, 32, 32, 0x8f5633);
  lWood.rect(0, 0, 32, 2, 0x241510);
  lWood.rect(0, 2, 32, 3, 0xc98850);
  for (let y = 8; y < 32; y += 8) {
    lWood.rect(0, y, 32, 1, 0x59321b);
    lWood.rect((y * 3) % 24, y + 1, 1, 7, 0x59321b);
  }
  lWood.rect(0, 30, 32, 2, 0x241510);
  await lWood.save(path.join(OUT_DIR, 'tiles', 'tile-living-wood.png'));

  // 6. Sinking Persian Carpet Platform (64x18) — inspired by "The Sinking Carpet"
  const carpet = new PixelCanvas(64, 18);
  carpet.rect(2, 2, 60, 14, 0xb8352e);
  carpet.rect(4, 4, 56, 10, 0x2f608f);
  carpet.rect(7, 6, 50, 6, 0xdba43b);
  for (let x = 10; x < 54; x += 8) {
    carpet.rect(x, 7, 4, 4, 0xc73832);
    carpet.rect(x + 1, 8, 2, 2, 0xfff0b8);
  }
  // Golden tassels on left and right edges
  for (let y = 4; y <= 13; y += 3) {
    carpet.rect(0, y, 2, 2, 0xf2d072);
    carpet.rect(62, y, 2, 2, 0xf2d072);
  }
  carpet.outline(0x1b1526);
  await carpet.save(path.join(OUT_DIR, 'tiles', 'tile-living-carpet.png'));

  // 7. Bouncy Sofa Cushion (48x20)
  const cushion = new PixelCanvas(48, 20);
  cushion.rect(3, 4, 42, 14, 0x9e2b3b);
  cushion.rect(5, 2, 38, 12, 0xc93e4e);
  cushion.rect(7, 3, 34, 4, 0xe86874);
  cushion.rect(14, 8, 4, 3, 0x6b1a27);
  cushion.rect(30, 8, 4, 3, 0x6b1a27);
  cushion.outline(0x1a121c);
  await cushion.save(path.join(OUT_DIR, 'tiles', 'tile-sofa-cushion.png'));

  // 8. Water Tile (32x32)
  const water = new PixelCanvas(32, 32);
  water.rect(0, 6, 32, 26, 0x2a8ae8, 225);
  water.rect(0, 14, 32, 18, 0x1d68c4, 235);
  for (let x = 0; x < 32; x += 8) {
    water.rect(x, 4, 5, 3, 0xdcf7ff, 255);
    water.rect(x + 4, 6, 4, 2, 0x8fd6ff, 255);
    water.rect(x + 2, 15, 5, 2, 0x61b8ff, 210);
  }
  await water.save(path.join(OUT_DIR, 'tiles', 'tile-water.png'));

  // 9. Golden Bone Collectible (24x20)
  const bone = new PixelCanvas(24, 20);
  bone.circle(6, 7, 3.2, 0xffd23f);
  bone.circle(6, 13, 3.2, 0xffd23f);
  bone.circle(18, 7, 3.2, 0xffd23f);
  bone.circle(18, 13, 3.2, 0xffd23f);
  bone.rect(6, 7, 12, 6, 0xffd23f);
  bone.rect(7, 8, 10, 2, 0xfff6b8);
  bone.rect(7, 11, 10, 2, 0xd98a1c);
  bone.outline(0x2b1708);
  await bone.save(path.join(OUT_DIR, 'items', 'bone.png'));

  // 10. Blue Diamond Secret Collectible (22x20)
  const gem = new PixelCanvas(22, 20);
  for (let y = 3; y <= 7; y++) {
    const pad = 7 - y;
    gem.rect(3 + pad, y, 16 - pad * 2, 1, 0x68f4ff);
  }
  for (let y = 8; y <= 16; y++) {
    const pad = y - 8;
    gem.rect(3 + pad, y, Math.max(2, 16 - pad * 2), 1, 0x1db4f0);
  }
  gem.rect(7, 4, 8, 3, 0xd6ffff);
  gem.rect(9, 8, 4, 6, 0x4ae3ff);
  gem.outline(0x102240);
  await gem.save(path.join(OUT_DIR, 'items', 'diamond.png'));

  // 11. Pixel Hearts (Full & Empty, 16x14)
  const makeHeart = (fill, hi, dark) => {
    const h = new PixelCanvas(16, 14);
    h.circle(5, 5, 3.2, fill);
    h.circle(11, 5, 3.2, fill);
    for (let y = 6; y <= 12; y++) {
      const span = Math.max(1, 12 - (y - 6) * 2);
      h.rect(8 - Math.floor(span / 2), y, span, 1, fill);
    }
    h.rect(4, 3, 2, 2, hi);
    h.rect(8, 9, 2, 2, dark);
    h.outline(0x1a1423);
    return h;
  };
  await makeHeart(0xe63244, 0xff9ea8, 0xa8162a).save(path.join(OUT_DIR, 'ui', 'heart-full.png'));
  await makeHeart(0x6b585c, 0x8f7a7e, 0x4a3b3f).save(path.join(OUT_DIR, 'ui', 'heart-empty.png'));
  await makeHeart(0xff4d79, 0xffc7d6, 0xc9224e).save(path.join(OUT_DIR, 'items', 'heart-treat.png'));

  // 12. Acorn & Yarn Ball projectiles
  const acorn = new PixelCanvas(14, 14);
  acorn.circle(7, 8, 4, 0xb86f32);
  acorn.rect(3, 3, 8, 3, 0x6b3a1a);
  acorn.rect(6, 1, 2, 2, 0x4a260e);
  acorn.rect(5, 7, 2, 2, 0xe8a55f);
  acorn.outline(0x1f1108);
  await acorn.save(path.join(OUT_DIR, 'items', 'acorn.png'));

  const yarn = new PixelCanvas(18, 18);
  yarn.circle(9, 9, 6.5, 0xe84878);
  yarn.rect(5, 6, 8, 2, 0xff9ec0);
  yarn.rect(6, 10, 7, 2, 0xb52452);
  yarn.outline(0x210d17);
  await yarn.save(path.join(OUT_DIR, 'items', 'yarn-ball.png'));

  // 13. "Danger" Water Sign (42x34)
  const sign = new PixelCanvas(42, 34);
  sign.rect(18, 18, 6, 15, 0x7d4c2a);
  sign.rect(19, 18, 2, 15, 0xa6693d);
  sign.rect(3, 3, 36, 18, 0xd43b2f);
  sign.rect(5, 5, 32, 14, 0xf7efe4);
  sign.rect(8, 8, 26, 2, 0xc92a22);
  sign.rect(10, 12, 22, 2, 0xc92a22);
  sign.rect(14, 15, 14, 2, 0x261a18);
  sign.outline(0x1a141c);
  await sign.save(path.join(OUT_DIR, 'props', 'danger-sign.png'));

  // 14. Autumn Leaf Pile (48x24)
  const pile = new PixelCanvas(48, 24);
  const leafCols = [0xd93829, 0xf27d24, 0xffb82e, 0xa62626, 0xe85a1c];
  for (let i = 0; i < 34; i++) {
    const cx = 8 + ((i * 11) % 32);
    const heightAtX = 14 - Math.abs(cx - 24) * 0.45;
    const cy = 20 - (i % Math.max(4, Math.floor(heightAtX)));
    pile.circle(cx, cy, 4.2, leafCols[i % leafCols.length]);
  }
  pile.outline(0x24100d);
  await pile.save(path.join(OUT_DIR, 'props', 'leaf-pile.png'));

  // 15. Checkpoint Doghouse (44x42)
  const house = new PixelCanvas(44, 42);
  house.rect(8, 18, 28, 22, 0xd49657);
  house.rect(10, 20, 24, 18, 0xe8b272);
  house.rect(16, 25, 12, 15, 0x2a1b16);
  house.circle(22, 25, 6, 0x2a1b16);
  for (let y = 4; y <= 18; y++) {
    const half = Math.floor((y - 2) * 1.25);
    house.rect(22 - half, y, half * 2, 1, 0xc93b2e);
    if (y % 3 === 0) house.rect(22 - half + 2, y, Math.max(2, half * 2 - 4), 1, 0xe85c48);
  }
  house.outline(0x1c141c);
  await house.save(path.join(OUT_DIR, 'props', 'checkpoint-doghouse.png'));

  // 16. Cozy Goal Rug / Bed (56x28)
  const bed = new PixelCanvas(56, 28);
  bed.rect(4, 10, 48, 16, 0x2f608f);
  bed.rect(8, 13, 40, 10, 0xdba43b);
  bed.rect(12, 15, 32, 6, 0xb8352e);
  bed.rect(16, 8, 24, 8, 0xf2e4c9);
  bed.outline(0x1b1526);
  await bed.save(path.join(OUT_DIR, 'props', 'goal-bed.png'));

  // 17. Spiky Chestnut Roller Enemy (28x28)
  const nut = new PixelCanvas(28, 28);
  nut.circle(14, 14, 9, 0x733a1d);
  nut.circle(14, 13, 6.5, 0x9c532b);
  // Spikes
  for (const [sx, sy] of [
    [14, 2], [23, 6], [26, 14], [23, 22], [14, 26], [5, 22], [2, 14], [5, 6],
  ]) {
    nut.circle(sx, sy, 2.2, 0xd49b4a);
  }
  // Grumpy eyes
  nut.rect(9, 12, 3, 3, 0xffffff);
  nut.rect(16, 12, 3, 3, 0xffffff);
  nut.rect(10, 13, 2, 2, 0x161421);
  nut.rect(17, 13, 2, 2, 0x161421);
  nut.outline(0x1b100b);
  await nut.save(path.join(OUT_DIR, 'sprites', 'enemy-chestnut.png'));

  // 18. Mega Robo-Vac Finale Mini-Boss (68x42)
  const boss = new PixelCanvas(68, 42);
  // Top glowing power button (stomp target!)
  boss.rect(25, 3, 18, 8, 0xff3b4d);
  boss.rect(28, 4, 12, 3, 0xffa6b0);
  // Armored dome chassis
  boss.rect(8, 11, 52, 22, 0x3a435e);
  boss.rect(12, 13, 44, 12, 0x5c698c);
  boss.rect(16, 14, 36, 4, 0x8b9bc2);
  // Glowing red visor eyes
  boss.rect(14, 21, 14, 6, 0x171a26);
  boss.rect(40, 21, 14, 6, 0x171a26);
  boss.rect(17, 23, 8, 3, 0xff2e43);
  boss.rect(43, 23, 8, 3, 0xff2e43);
  // Bumper & wheels
  boss.rect(4, 31, 60, 7, 0x222738);
  boss.rect(10, 35, 10, 5, 0xf2b938);
  boss.rect(48, 35, 10, 5, 0xf2b938);
  boss.outline(0x10131f);
  await boss.save(path.join(OUT_DIR, 'sprites', 'boss-robovac.png'));

  // 19. Particles
  const dust = new PixelCanvas(10, 10);
  dust.circle(5, 5, 3.5, 0xffffff);
  await dust.save(path.join(OUT_DIR, 'ui', 'particle-dust.png'));

  const sparkle = new PixelCanvas(12, 12);
  sparkle.rect(5, 1, 2, 10, 0xfff39e);
  sparkle.rect(1, 5, 10, 2, 0xfff39e);
  sparkle.rect(5, 5, 2, 2, 0xffffff);
  await sparkle.save(path.join(OUT_DIR, 'ui', 'particle-sparkle.png'));

  const leaf = new PixelCanvas(10, 10);
  leaf.circle(5, 5, 3.2, 0xf26b24);
  leaf.rect(3, 3, 3, 2, 0xffc145);
  leaf.outline(0x36140c);
  await leaf.save(path.join(OUT_DIR, 'ui', 'particle-leaf.png'));

  const splash = new PixelCanvas(10, 10);
  splash.circle(5, 5, 3.2, 0x8ce2ff);
  splash.rect(4, 3, 2, 2, 0xffffff);
  await splash.save(path.join(OUT_DIR, 'ui', 'particle-splash.png'));

  // 20. Foreground flower tufts & bush decorations
  const flower = new PixelCanvas(18, 14);
  flower.rect(8, 6, 2, 7, 0x248f2e);
  flower.circle(9, 5, 3.2, 0xff6b8b);
  flower.rect(8, 4, 2, 2, 0xffe869);
  flower.outline(0x162417);
  await flower.save(path.join(OUT_DIR, 'props', 'wildflower.png'));
}

async function buildReferenceCrops() {
  // Crop crisp HUD portrait directly from user's hero-sossu.jpg
  const heroPath = path.join(REF_DIR, 'hero-sossu.jpg');
  const heroMeta = await sharp(heroPath).metadata();
  const hw = heroMeta.width ?? 1024;
  const hh = heroMeta.height ?? 1024;

  // Center on Sõssu's face & fluffy ruff (upper-right area of hero-sossu.jpg)
  const cropSize = Math.floor(Math.min(hw, hh) * 0.62);
  const cropLeft = Math.floor(hw * 0.36);
  const cropTop = Math.floor(hh * 0.04);

  const portraitInner = await sharp(heroPath)
    .extract({ left: cropLeft, top: cropTop, width: cropSize, height: cropSize })
    .resize(42, 42, { kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 48,
      height: 48,
      channels: 4,
      background: { r: 22, g: 27, b: 48, alpha: 1 },
    },
  })
    .composite([
      {
        input: await sharp({
          create: {
            width: 44,
            height: 44,
            channels: 4,
            background: { r: 235, g: 242, b: 255, alpha: 1 },
          },
        })
          .png()
          .toBuffer(),
        left: 2,
        top: 2,
      },
      { input: portraitInner, left: 3, top: 3 },
    ])
    .png()
    .toFile(path.join(OUT_DIR, 'ui', 'portrait-sossu.png'));

  // Crop the 3 iconic comic panels directly from docs/references/vignettes-story.jpg
  const vigPath = path.join(REF_DIR, 'vignettes-story.jpg');
  const vMeta = await sharp(vigPath).metadata();
  const vw = vMeta.width ?? 1024;
  const vh = vMeta.height ?? 559;
  const panelTop = Math.floor(vh * 0.175);
  const panelH = Math.floor(vh * 0.675);
  const panelW = Math.floor(vw * 0.312);

  const panels = [
    { name: 'card-sinking-carpet.png', left: Math.floor(vw * 0.012) },
    { name: 'card-submerged-leaves.png', left: Math.floor(vw * 0.342) },
    { name: 'card-tv-critic.png', left: Math.floor(vw * 0.672) },
  ];

  for (const p of panels) {
    await sharp(vigPath)
      .extract({ left: p.left, top: panelTop, width: panelW, height: panelH })
      .resize(210, 210, { fit: 'cover' })
      .png()
      .toFile(path.join(OUT_DIR, 'story', p.name));
  }
}

async function processGeneratedSheets() {
  // 1. Sõssu 4-pose sprite sheet (2x2 grid) -> individual crisp 52x44 sprites facing RIGHT
  const sossuRaw = path.join(RAW_DIR, 'sossu-sheet-raw.jpg');
  const sossuCells = [
    { col: 0, row: 0, file: 'sossu-idle.png' },
    { col: 1, row: 0, file: 'sossu-run.png' },
    { col: 0, row: 1, file: 'sossu-jump.png' },
    { col: 1, row: 1, file: 'sossu-boof.png' },
  ];
  for (const c of sossuCells) {
    await extractSpriteCell({
      srcPath: sossuRaw,
      cols: 2,
      rows: 2,
      col: c.col,
      row: c.row,
      outPath: path.join(OUT_DIR, 'sprites', c.file),
      targetW: 52,
      targetH: 44,
      bottomAlign: true,
    });
  }

  // 2. Critters & NPCs 3x2 sheet -> normalized so all face LEFT toward approaching Sõssu
  const crittersRaw = path.join(RAW_DIR, 'critters-sheet-raw.jpg');
  const critterCells = [
    { col: 0, row: 0, file: 'enemy-mushroom.png', w: 34, h: 34, flip: false },
    { col: 1, row: 0, file: 'enemy-squirrel.png', w: 40, h: 38, flip: false },
    { col: 2, row: 0, file: 'enemy-crow.png', w: 40, h: 36, flip: false },
    { col: 0, row: 1, file: 'enemy-cat.png', w: 44, h: 38, flip: true },
    { col: 1, row: 1, file: 'npc-dog.png', w: 44, h: 38, flip: true },
    { col: 2, row: 1, file: 'enemy-robovac.png', w: 40, h: 30, flip: false },
  ];
  for (const c of critterCells) {
    await extractSpriteCell({
      srcPath: crittersRaw,
      cols: 3,
      rows: 2,
      col: c.col,
      row: c.row,
      outPath: path.join(OUT_DIR, 'sprites', c.file),
      targetW: c.w,
      targetH: c.h,
      bottomAlign: true,
      flipHorizontal: c.flip,
    });
  }

  // 3. Seamlessly tileable parallax backgrounds (1280x360 = [640x360 | horizontally mirrored 640x360])
  const bgs = [
    ['bg-forest-raw.jpg', 'bg-forest.png'],
    ['bg-autumn-raw.jpg', 'bg-autumn.png'],
    ['bg-living-room-raw.jpg', 'bg-living-room.png'],
  ];
  for (const [src, dst] of bgs) {
    const leftBuf = await sharp(path.join(RAW_DIR, src))
      .resize(640, 360, { fit: 'cover', position: 'center' })
      .png()
      .toBuffer();
    const rightBuf = await sharp(leftBuf).flop().png().toBuffer();

    await sharp({
      create: {
        width: 1280,
        height: 360,
        channels: 4,
        background: { r: 20, g: 27, b: 56, alpha: 1 },
      },
    })
      .composite([
        { input: leftBuf, left: 0, top: 0 },
        { input: rightBuf, left: 640, top: 0 },
      ])
      .png()
      .toFile(path.join(OUT_DIR, 'bg', dst));
  }
}

async function main() {
  await ensureDirs();
  await generateProceduralPixelAssets();
  await buildReferenceCrops();
  await processGeneratedSheets();
  console.log('✓ All Sõssu HD pixel-art assets built successfully into public/assets/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
