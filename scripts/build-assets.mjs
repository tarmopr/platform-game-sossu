import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { buildV2Assets } from './build-v2-assets.mjs';

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'scripts', 'raw-assets');
const REF_DIR = path.join(ROOT, 'docs', 'references');
const OUT_DIR = path.join(ROOT, 'public', 'assets');

async function ensureDirs() {
  for (const sub of ['sprites', 'tiles', 'items', 'ui', 'bg', 'story', 'props']) {
    await fs.mkdir(path.join(OUT_DIR, sub), { recursive: true });
  }
}

function despillMagentaEdges(buf, w, h, passes = 3) {
  // Compute distance (1..passes) from transparent pixels
  const dist = new Uint8Array(w * h);
  dist.fill(255);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (buf[p * 4 + 3] === 0) {
        dist[p] = 0;
      }
    }
  }

  for (let d = 1; d <= passes; d++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (dist[p] !== 255) continue;
        if (
          (x > 0 && dist[p - 1] === d - 1) ||
          (x < w - 1 && dist[p + 1] === d - 1) ||
          (y > 0 && dist[p - w] === d - 1) ||
          (y < h - 1 && dist[p + w] === d - 1)
        ) {
          dist[p] = d;
        }
      }
    }
  }

  for (let p = 0; p < w * h; p++) {
    const idx = p * 4;
    if (buf[idx + 3] === 0) continue;
    const d = dist[p];
    if (d === 0 || d > passes) continue;

    const r = buf[idx];
    const g = buf[idx + 1];
    const b = buf[idx + 2];

    const isMagentaHue = r > g + 10 && b > g + 10 && Math.abs(r - b) < 95;
    if (!isMagentaHue) continue;

    // Outer 1px bright magenta residue -> transparent
    if (d === 1 && r + b > 240 && g < 115) {
      buf[idx + 3] = 0;
      continue;
    }

    // Dark JPEG-blended purple outline -> crisp dark charcoal pixel outline (#171a26)
    if (g < 58) {
      buf[idx] = 23;
      buf[idx + 1] = 26;
      buf[idx + 2] = 38;
    } else {
      // Neutralize purple chroma spill on lighter fur/ruff edge pixels
      const neutral = Math.min(255, Math.round(g * 1.04));
      buf[idx] = Math.min(r, neutral + 6);
      buf[idx + 2] = Math.min(b, neutral + 8);
    }
  }
}

/**
 * Flood-fills background from cell borders, cleans magenta fringe,
 * trims tight bounding box, and returns a crisp transparent RGBA buffer
 * bottom-aligned inside targetW x targetH.
 */
async function extractRegionToSpriteBuffer({
  srcPath,
  left,
  top,
  width,
  height,
  targetW,
  targetH,
  bottomAlign = true,
  flipHorizontal = false,
  tolerance = 88,
  fixedScale = null,
}) {
  const { data, info } = await sharp(srcPath)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const buf = Buffer.from(data);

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
    const isMagentaSpill =
      bgR > 180 &&
      bgB > 180 &&
      bgG < 95 &&
      r > 150 &&
      b > 135 &&
      g < 115 &&
      r - g > 60 &&
      b - g > 50;
    return dist <= tol || isMagentaSpill;
  };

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

  // Clear interior enclosed magenta pockets (e.g., narrow gaps between legs/tail)
  for (let p = 0; p < w * h; p++) {
    const idx = p * 4;
    if (buf[idx + 3] === 0) continue;
    const r = buf[idx];
    const g = buf[idx + 1];
    const b = buf[idx + 2];
    const enclosedMagenta =
      r > g + 42 && b > g + 38 && Math.abs(r - b) < 85 && g < 115;
    if (isBg(idx, 68) || enclosedMagenta) {
      buf[idx + 3] = 0;
    }
  }

  // Defringe & despill magenta from silhouette edges before resizing
  despillMagentaEdges(buf, w, h, 4);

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
    throw new Error(`Empty sprite extracted from ${srcPath} region (${left},${top},${width}x${height})`);
  }

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;

  const maxInnerW = targetW - 4;
  const maxInnerH = targetH - 4;
  const fitScale = Math.min(maxInnerW / trimW, maxInnerH / trimH);
  const scale = fixedScale !== null ? Math.min(fitScale, fixedScale) : fitScale;
  const scaledW = Math.max(1, Math.round(trimW * scale));
  const scaledH = Math.max(1, Math.round(trimH * scale));

  let pipeline = sharp(buf, { raw: { width: w, height: h, channels: 4 } }).extract({
    left: minX,
    top: minY,
    width: trimW,
    height: trimH,
  });
  if (flipHorizontal) pipeline = pipeline.flop();

  const resized = await pipeline
    .resize(scaledW, scaledH, { kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rBuf = Buffer.from(resized.data);
  for (let i = 0; i < rBuf.length; i += 4) {
    rBuf[i + 3] = rBuf[i + 3] >= 120 ? 255 : 0;
  }
  // Second despill pass AFTER downscaling so zero magenta halo survives!
  despillMagentaEdges(rBuf, scaledW, scaledH, 3);

  const offsetX = Math.floor((targetW - scaledW) / 2);
  const offsetY = bottomAlign ? targetH - scaledH - 2 : Math.floor((targetH - scaledH) / 2);

  return sharp({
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
    .toBuffer();
}

/**
 * Automatically locates N horizontally separated sprites in a magenta-background strip
 * via column non-background projection, extracts each cleanly without clipping tails/paws,
 * and packs them into a crisp horizontal Phaser spritesheet!
 */
async function buildHorizontalSpriteSheet({
  srcPath,
  expectedFrames,
  frameW,
  frameH,
  outPath,
  fixedScale = null,
}) {
  const { data, info } = await sharp(srcPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;

  const bgR = data[8];
  const bgG = data[9];
  const bgB = data[10];

  const colActive = new Uint8Array(w);
  for (let x = 0; x < w; x++) {
    let fgCount = 0;
    for (let y = 0; y < h; y++) {
      const idx = (y * w + x) * 4;
      const dist = Math.hypot(data[idx] - bgR, data[idx + 1] - bgG, data[idx + 2] - bgB);
      if (dist > 85) fgCount++;
    }
    if (fgCount >= 4) colActive[x] = 1;
  }

  // Merge tiny 1-4px gaps within a character
  const spans = [];
  let inSpan = false;
  let start = 0;
  for (let x = 0; x < w; x++) {
    if (colActive[x] && !inSpan) {
      inSpan = true;
      start = x;
    } else if (!colActive[x] && inSpan) {
      // Look ahead up to 12px before closing span
      let resumes = false;
      for (let k = 1; k <= 12 && x + k < w; k++) {
        if (colActive[x + k]) {
          resumes = true;
          break;
        }
      }
      if (!resumes) {
        inSpan = false;
        if (x - start > 24) {
          spans.push([Math.max(0, start - 6), Math.min(w - 1, x + 6)]);
        }
      }
    }
  }
  if (inSpan && w - start > 24) {
    spans.push([Math.max(0, start - 6), w - 1]);
  }

  // Fallback to equal divisions if span count differs from expectedFrames
  const regions =
    spans.length === expectedFrames
      ? spans
      : Array.from({ length: expectedFrames }, (_, i) => [
          Math.floor((i * w) / expectedFrames),
          Math.floor(((i + 1) * w) / expectedFrames) - 1,
        ]);

  const frames = [];
  for (let i = 0; i < regions.length; i++) {
    const [rx0, rx1] = regions[i];
    const frameBuf = await extractRegionToSpriteBuffer({
      srcPath,
      left: rx0,
      top: 0,
      width: Math.max(16, rx1 - rx0 + 1),
      height: h,
      targetW: frameW,
      targetH: frameH,
      bottomAlign: true,
      fixedScale,
    });
    frames.push({ input: frameBuf, left: i * frameW, top: 0 });
  }

  await sharp({
    create: {
      width: frameW * regions.length,
      height: frameH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(frames)
    .png()
    .toFile(outPath);
}

async function extractGridCell({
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
}) {
  const meta = await sharp(srcPath).metadata();
  const imgW = meta.width ?? 1024;
  const imgH = meta.height ?? 1024;
  const cellW = Math.floor(imgW / cols);
  const cellH = Math.floor(imgH / rows);

  const buf = await extractRegionToSpriteBuffer({
    srcPath,
    left: col * cellW,
    top: row * cellH,
    width: cellW,
    height: cellH,
    targetW,
    targetH,
    bottomAlign,
    flipHorizontal,
  });
  await fs.writeFile(outPath, buf);
}

/**
 * Pixel-buffer drawing helper saved at exact 2x nearest-neighbor integer scale
 * for razor-sharp 1280x720 HD pixel art.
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

  async save2x(outPath) {
    await sharp(this.buf, {
      raw: { width: this.width, height: this.height, channels: 4 },
    })
      .resize(this.width * 2, this.height * 2, { kernel: sharp.kernel.nearest })
      .png()
      .toFile(outPath);
  }
}

async function saveCanvasStrip2x(canvases, outPath) {
  const fw = canvases[0].width * 2;
  const fh = canvases[0].height * 2;
  const composites = [];
  for (let i = 0; i < canvases.length; i++) {
    const buf = await sharp(canvases[i].buf, {
      raw: { width: canvases[i].width, height: canvases[i].height, channels: 4 },
    })
      .resize(fw, fh, { kernel: sharp.kernel.nearest })
      .png()
      .toBuffer();
    composites.push({ input: buf, left: i * fw, top: 0 });
  }
  await sharp({
    create: {
      width: fw * canvases.length,
      height: fh,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toFile(outPath);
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
  // 1. Pine Forest Grass Top Tile (32x32 -> 64x64 crisp 2x)
  const fTop = new PixelCanvas(32, 32);
  paintDirtTexture(fTop, 8, { base: 0x6e3d1e, dark: 0x45220f, mid: 0x8a5029, light: 0xa66638 });
  fTop.rect(0, 0, 32, 2, 0x162417);
  fTop.rect(0, 2, 32, 7, 0x2ca52e);
  fTop.rect(0, 2, 32, 3, 0x6ce844);
  for (let x = 0; x < 32; x += 4) {
    const drop = x % 8 === 0 ? 3 : 2;
    fTop.rect(x, 9, 3, drop, 0x1c7524);
    fTop.rect(x, 9 + drop, 3, 1, 0x162417);
  }
  await fTop.save2x(path.join(OUT_DIR, 'tiles', 'tile-forest-top.png'));

  const fDirt = new PixelCanvas(32, 32);
  paintDirtTexture(fDirt, 0, { base: 0x6e3d1e, dark: 0x45220f, mid: 0x8a5029, light: 0xa66638 });
  await fDirt.save2x(path.join(OUT_DIR, 'tiles', 'tile-forest-dirt.png'));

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
  await aTop.save2x(path.join(OUT_DIR, 'tiles', 'tile-autumn-top.png'));

  const aDirt = new PixelCanvas(32, 32);
  paintDirtTexture(aDirt, 0, { base: 0x5c3424, dark: 0x3b1e14, mid: 0x7a4832, light: 0x995e43 });
  await aDirt.save2x(path.join(OUT_DIR, 'tiles', 'tile-autumn-dirt.png'));

  const lWood = new PixelCanvas(32, 32);
  lWood.rect(0, 0, 32, 32, 0x8f5633);
  lWood.rect(0, 0, 32, 2, 0x241510);
  lWood.rect(0, 2, 32, 3, 0xc98850);
  for (let y = 8; y < 32; y += 8) {
    lWood.rect(0, y, 32, 1, 0x59321b);
    lWood.rect((y * 3) % 24, y + 1, 1, 7, 0x59321b);
  }
  lWood.rect(0, 30, 32, 2, 0x241510);
  await lWood.save2x(path.join(OUT_DIR, 'tiles', 'tile-living-wood.png'));

  // Sinking Persian Carpet Platform (64x18 -> 128x36)
  const carpet = new PixelCanvas(64, 18);
  carpet.rect(2, 2, 60, 14, 0xb8352e);
  carpet.rect(4, 4, 56, 10, 0x2f608f);
  carpet.rect(7, 6, 50, 6, 0xdba43b);
  for (let x = 10; x < 54; x += 8) {
    carpet.rect(x, 7, 4, 4, 0xc73832);
    carpet.rect(x + 1, 8, 2, 2, 0xfff0b8);
  }
  for (let y = 4; y <= 13; y += 3) {
    carpet.rect(0, y, 2, 2, 0xf2d072);
    carpet.rect(62, y, 2, 2, 0xf2d072);
  }
  carpet.outline(0x1b1526);
  await carpet.save2x(path.join(OUT_DIR, 'tiles', 'tile-living-carpet.png'));

  // Bouncy Sofa Cushion (48x20 -> 96x40)
  const cushion = new PixelCanvas(48, 20);
  cushion.rect(3, 4, 42, 14, 0x9e2b3b);
  cushion.rect(5, 2, 38, 12, 0xc93e4e);
  cushion.rect(7, 3, 34, 4, 0xe86874);
  cushion.rect(14, 8, 4, 3, 0x6b1a27);
  cushion.rect(30, 8, 4, 3, 0x6b1a27);
  cushion.outline(0x1a121c);
  await cushion.save2x(path.join(OUT_DIR, 'tiles', 'tile-sofa-cushion.png'));

  // Water Tile (32x32 -> 64x64)
  const water = new PixelCanvas(32, 32);
  water.rect(0, 6, 32, 26, 0x2a8ae8, 225);
  water.rect(0, 14, 32, 18, 0x1d68c4, 235);
  for (let x = 0; x < 32; x += 8) {
    water.rect(x, 4, 5, 3, 0xdcf7ff, 255);
    water.rect(x + 4, 6, 4, 2, 0x8fd6ff, 255);
    water.rect(x + 2, 15, 5, 2, 0x61b8ff, 210);
  }
  await water.save2x(path.join(OUT_DIR, 'tiles', 'tile-water.png'));

  // Golden Bone (24x20 -> 48x40 static + 4-frame sparkling sheet!)
  const makeBoneCanvas = (f) => {
    const b = new PixelCanvas(24, 20);
    b.circle(6, 7, 3.2, 0xffd23f);
    b.circle(6, 13, 3.2, 0xffd23f);
    b.circle(18, 7, 3.2, 0xffd23f);
    b.circle(18, 13, 3.2, 0xffd23f);
    b.rect(6, 7, 12, 6, 0xffd23f);
    b.rect(7, 8, 10, 2, 0xfff6b8);
    b.rect(7, 11, 10, 2, 0xd98a1c);
    // Animated diagonal golden shine sweep across bone
    const shineX = 5 + f * 4;
    b.rect(shineX, 7, 2, 5, 0xffffff);
    b.outline(0x2b1708);
    // Twinkling corner sparkle pixel stars
    if (f === 0 || f === 2) {
      b.rect(2, 2, 1, 3, 0xfff8c9);
      b.rect(1, 3, 3, 1, 0xfff8c9);
    } else {
      b.rect(20, 15, 1, 3, 0xfff8c9);
      b.rect(19, 16, 3, 1, 0xfff8c9);
    }
    return b;
  };
  await makeBoneCanvas(0).save2x(path.join(OUT_DIR, 'items', 'bone.png'));
  await saveCanvasStrip2x(
    [0, 1, 2, 3].map(makeBoneCanvas),
    path.join(OUT_DIR, 'items', 'bone-sheet.png'),
  );

  // Blue Diamond (22x20 -> 44x40 static + 4-frame sparkling sheet!)
  const makeDiamondCanvas = (f) => {
    const g = new PixelCanvas(22, 20);
    const bodyHi = f === 1 ? 0x9cfaff : 0x68f4ff;
    const bodyLo = f === 2 ? 0x33ccff : 0x1db4f0;
    for (let y = 3; y <= 7; y++) {
      const pad = 7 - y;
      g.rect(3 + pad, y, 16 - pad * 2, 1, bodyHi);
    }
    for (let y = 8; y <= 16; y++) {
      const pad = y - 8;
      g.rect(3 + pad, y, Math.max(2, 16 - pad * 2), 1, bodyLo);
    }
    g.rect(7, 4, 8, 3, 0xd6ffff);
    g.rect(9, 8, 4, 6, 0x4ae3ff);
    // Sweeping white specular gleam
    const gx = 5 + f * 3;
    g.rect(gx, 4, 2, 6, 0xffffff);
    g.outline(0x102240);
    // Alternating corner glints
    if (f % 2 === 0) {
      g.rect(18, 2, 1, 3, 0xffffff);
      g.rect(17, 3, 3, 1, 0xffffff);
    } else {
      g.rect(3, 14, 1, 3, 0xd6ffff);
      g.rect(2, 15, 3, 1, 0xd6ffff);
    }
    return g;
  };
  await makeDiamondCanvas(0).save2x(path.join(OUT_DIR, 'items', 'diamond.png'));
  await saveCanvasStrip2x(
    [0, 1, 2, 3].map(makeDiamondCanvas),
    path.join(OUT_DIR, 'items', 'diamond-sheet.png'),
  );

  // Pixel Hearts (16x14 -> 32x28) + 4-frame beating Heart Treat sheet!
  const makeHeart = (fill, hi, dark, pulse = 0) => {
    const h = new PixelCanvas(16, 14);
    const r = 3.1 + pulse * 0.35;
    h.circle(5, 5, r, fill);
    h.circle(11, 5, r, fill);
    for (let y = 6; y <= 12; y++) {
      const span = Math.max(1, 12 + pulse - (y - 6) * 2);
      h.rect(8 - Math.floor(span / 2), y, span, 1, fill);
    }
    h.rect(4, 3, 2 + pulse, 2, hi);
    h.rect(8, 9, 2, 2, dark);
    h.outline(0x1a1423);
    return h;
  };
  await makeHeart(0xe63244, 0xff9ea8, 0xa8162a).save2x(path.join(OUT_DIR, 'ui', 'heart-full.png'));
  await makeHeart(0x6b585c, 0x8f7a7e, 0x4a3b3f).save2x(path.join(OUT_DIR, 'ui', 'heart-empty.png'));
  await makeHeart(0xff4d79, 0xffc7d6, 0xc9224e).save2x(path.join(OUT_DIR, 'items', 'heart-treat.png'));
  await saveCanvasStrip2x(
    [
      makeHeart(0xff4d79, 0xffc7d6, 0xc9224e, 0),
      makeHeart(0xff638b, 0xffffff, 0xc9224e, 1),
      makeHeart(0xff4d79, 0xffc7d6, 0xc9224e, 0),
      makeHeart(0xf03e6b, 0xffc7d6, 0xa8163d, 0),
    ],
    path.join(OUT_DIR, 'items', 'heart-treat-sheet.png'),
  );

  // Acorn & Yarn Ball projectiles
  const acorn = new PixelCanvas(14, 14);
  acorn.circle(7, 8, 4, 0xb86f32);
  acorn.rect(3, 3, 8, 3, 0x6b3a1a);
  acorn.rect(6, 1, 2, 2, 0x4a260e);
  acorn.rect(5, 7, 2, 2, 0xe8a55f);
  acorn.outline(0x1f1108);
  await acorn.save2x(path.join(OUT_DIR, 'items', 'acorn.png'));

  const yarn = new PixelCanvas(18, 18);
  yarn.circle(9, 9, 6.5, 0xe84878);
  yarn.rect(5, 6, 8, 2, 0xff9ec0);
  yarn.rect(6, 10, 7, 2, 0xb52452);
  yarn.outline(0x210d17);
  await yarn.save2x(path.join(OUT_DIR, 'items', 'yarn-ball.png'));

  // "Danger" Water Sign (42x34 -> 84x68)
  const sign = new PixelCanvas(42, 34);
  sign.rect(18, 18, 6, 15, 0x7d4c2a);
  sign.rect(19, 18, 2, 15, 0xa6693d);
  sign.rect(3, 3, 36, 18, 0xd43b2f);
  sign.rect(5, 5, 32, 14, 0xf7efe4);
  sign.outline(0x1a141c);
  await sign.save2x(path.join(OUT_DIR, 'props', 'danger-sign.png'));

  // Autumn Leaf Pile (48x24 -> 96x48)
  const pile = new PixelCanvas(48, 24);
  const leafCols = [0xd93829, 0xf27d24, 0xffb82e, 0xa62626, 0xe85a1c];
  for (let i = 0; i < 34; i++) {
    const cx = 8 + ((i * 11) % 32);
    const heightAtX = 14 - Math.abs(cx - 24) * 0.45;
    const cy = 20 - (i % Math.max(4, Math.floor(heightAtX)));
    pile.circle(cx, cy, 4.2, leafCols[i % leafCols.length]);
  }
  pile.outline(0x24100d);
  await pile.save2x(path.join(OUT_DIR, 'props', 'leaf-pile.png'));

  // Checkpoint Doghouse (44x42 -> 88x84)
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
  await house.save2x(path.join(OUT_DIR, 'props', 'checkpoint-doghouse.png'));

  // Cozy Goal Rug / Bed (56x28 -> 112x56)
  const bed = new PixelCanvas(56, 28);
  bed.rect(4, 10, 48, 16, 0x2f608f);
  bed.rect(8, 13, 40, 10, 0xdba43b);
  bed.rect(12, 15, 32, 6, 0xb8352e);
  bed.rect(16, 8, 24, 8, 0xf2e4c9);
  bed.outline(0x1b1526);
  await bed.save2x(path.join(OUT_DIR, 'props', 'goal-bed.png'));

  // Spiky Chestnut Roller Enemy (28x28 -> 56x56)
  const nut = new PixelCanvas(28, 28);
  nut.circle(14, 14, 9, 0x733a1d);
  nut.circle(14, 13, 6.5, 0x9c532b);
  for (const [sx, sy] of [
    [14, 2], [23, 6], [26, 14], [23, 22], [14, 26], [5, 22], [2, 14], [5, 6],
  ]) {
    nut.circle(sx, sy, 2.2, 0xd49b4a);
  }
  nut.rect(9, 12, 3, 3, 0xffffff);
  nut.rect(16, 12, 3, 3, 0xffffff);
  nut.rect(10, 13, 2, 2, 0x161421);
  nut.rect(17, 13, 2, 2, 0x161421);
  nut.outline(0x1b100b);
  await nut.save2x(path.join(OUT_DIR, 'sprites', 'enemy-chestnut.png'));

  // Mega Robo-Vac Finale Mini-Boss (68x42 -> 136x84)
  const boss = new PixelCanvas(68, 42);
  boss.rect(25, 3, 18, 8, 0xff3b4d);
  boss.rect(28, 4, 12, 3, 0xffa6b0);
  boss.rect(8, 11, 52, 22, 0x3a435e);
  boss.rect(12, 13, 44, 12, 0x5c698c);
  boss.rect(16, 14, 36, 4, 0x8b9bc2);
  boss.rect(14, 21, 14, 6, 0x171a26);
  boss.rect(40, 21, 14, 6, 0x171a26);
  boss.rect(17, 23, 8, 3, 0xff2e43);
  boss.rect(43, 23, 8, 3, 0xff2e43);
  boss.rect(4, 31, 60, 7, 0x222738);
  boss.rect(10, 35, 10, 5, 0xf2b938);
  boss.rect(48, 35, 10, 5, 0xf2b938);
  boss.outline(0x10131f);
  await boss.save2x(path.join(OUT_DIR, 'sprites', 'boss-robovac.png'));

  // Particles (2x)
  const dust = new PixelCanvas(10, 10);
  dust.circle(5, 5, 3.5, 0xffffff);
  await dust.save2x(path.join(OUT_DIR, 'ui', 'particle-dust.png'));

  const sparkle = new PixelCanvas(12, 12);
  sparkle.rect(5, 1, 2, 10, 0xfff39e);
  sparkle.rect(1, 5, 10, 2, 0xfff39e);
  sparkle.rect(5, 5, 2, 2, 0xffffff);
  await sparkle.save2x(path.join(OUT_DIR, 'ui', 'particle-sparkle.png'));

  const leaf = new PixelCanvas(10, 10);
  leaf.circle(5, 5, 3.2, 0xf26b24);
  leaf.rect(3, 3, 3, 2, 0xffc145);
  leaf.outline(0x36140c);
  await leaf.save2x(path.join(OUT_DIR, 'ui', 'particle-leaf.png'));

  const splash = new PixelCanvas(10, 10);
  splash.circle(5, 5, 3.2, 0x8ce2ff);
  splash.rect(4, 3, 2, 2, 0xffffff);
  await splash.save2x(path.join(OUT_DIR, 'ui', 'particle-splash.png'));

  const flower = new PixelCanvas(18, 14);
  flower.rect(8, 6, 2, 7, 0x248f2e);
  flower.circle(9, 5, 3.2, 0xff6b8b);
  flower.rect(8, 4, 2, 2, 0xffe869);
  flower.outline(0x162417);
  await flower.save2x(path.join(OUT_DIR, 'props', 'wildflower.png'));
}

async function buildReferenceCrops() {
  // Crisp 96x96 HD HUD portrait directly from user's hero-sossu.jpg
  const heroPath = path.join(REF_DIR, 'hero-sossu.jpg');
  const heroMeta = await sharp(heroPath).metadata();
  const hw = heroMeta.width ?? 1024;
  const hh = heroMeta.height ?? 1024;

  const cropSize = Math.floor(Math.min(hw, hh) * 0.62);
  const cropLeft = Math.floor(hw * 0.36);
  const cropTop = Math.floor(hh * 0.04);

  const portraitInner = await sharp(heroPath)
    .extract({ left: cropLeft, top: cropTop, width: cropSize, height: cropSize })
    .resize(84, 84, { kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 96,
      height: 96,
      channels: 4,
      background: { r: 22, g: 27, b: 48, alpha: 1 },
    },
  })
    .composite([
      {
        input: await sharp({
          create: {
            width: 88,
            height: 88,
            channels: 4,
            background: { r: 235, g: 242, b: 255, alpha: 1 },
          },
        })
          .png()
          .toBuffer(),
        left: 4,
        top: 4,
      },
      { input: portraitInner, left: 6, top: 6 },
    ])
    .png()
    .toFile(path.join(OUT_DIR, 'ui', 'portrait-sossu.png'));

  // Crisp 400x400 comic story panels directly from vignettes-story.jpg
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
      .resize(400, 400, { fit: 'cover' })
      .png()
      .toFile(path.join(OUT_DIR, 'story', p.name));
  }
}

async function buildFavicons() {
  const heroPath = path.join(REF_DIR, 'hero-sossu.jpg');
  const heroMeta = await sharp(heroPath).metadata();
  const hw = heroMeta.width ?? 1024;
  const hh = heroMeta.height ?? 1024;

  // Tightly frame Sõssu's adorable face & tipped ears
  const cropSize = Math.floor(Math.min(hw, hh) * 0.56);
  const cropLeft = Math.floor(hw * 0.38);
  const cropTop = Math.floor(hh * 0.03);

  const sizes = [
    { size: 32, file: 'favicon-32x32.png' },
    { size: 64, file: 'favicon-64x64.png' },
    { size: 180, file: 'apple-touch-icon.png' },
    { size: 192, file: 'icon-192x192.png' },
    { size: 512, file: 'icon-512x512.png' },
  ];

  for (const { size, file } of sizes) {
    const r = Math.round(size * 0.2);
    const maskSvg = Buffer.from(
      `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${size}" height="${size}" rx="${r}" ry="${r}" fill="#ffffff"/>
      </svg>`,
    );
    const borderSvg = Buffer.from(
      `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
        <rect x="1.5" y="1.5" width="${size - 3}" height="${size - 3}" rx="${Math.max(2, r - 1)}" ry="${Math.max(2, r - 1)}"
          fill="none" stroke="#141b38" stroke-width="${Math.max(2, Math.round(size * 0.06))}"/>
      </svg>`,
    );

    const faceBuf = await sharp(heroPath)
      .extract({ left: cropLeft, top: cropTop, width: cropSize, height: cropSize })
      .resize(size, size, { kernel: sharp.kernel.lanczos3 })
      .composite([
        { input: maskSvg, blend: 'dest-in' },
        { input: borderSvg, blend: 'over' },
      ])
      .png()
      .toBuffer();

    await fs.writeFile(path.join(ROOT, 'public', file), faceBuf);
  }

  // Android adaptive maskable icon (512x512) with Sõssu centered inside the 76% safe zone
  const maskSize = 512;
  const innerSize = Math.round(maskSize * 0.74);
  const pad = Math.round((maskSize - innerSize) / 2);
  const innerR = Math.round(innerSize * 0.18);
  const innerMaskSvg = Buffer.from(
    `<svg width="${innerSize}" height="${innerSize}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${innerSize}" height="${innerSize}" rx="${innerR}" ry="${innerR}" fill="#ffffff"/>
    </svg>`,
  );
  const innerBorderSvg = Buffer.from(
    `<svg width="${innerSize}" height="${innerSize}" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="${innerSize - 8}" height="${innerSize - 8}" rx="${innerR - 2}" ry="${innerR - 2}"
        fill="none" stroke="#ffe869" stroke-width="8"/>
    </svg>`,
  );
  const innerFace = await sharp(heroPath)
    .extract({ left: cropLeft, top: cropTop, width: cropSize, height: cropSize })
    .resize(innerSize, innerSize, { kernel: sharp.kernel.lanczos3 })
    .composite([
      { input: innerMaskSvg, blend: 'dest-in' },
      { input: innerBorderSvg, blend: 'over' },
    ])
    .png()
    .toBuffer();

  const maskableBgSvg = Buffer.from(
    `<svg width="${maskSize}" height="${maskSize}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="g" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stop-color="#25356e"/>
          <stop offset="100%" stop-color="#141b38"/>
        </radialGradient>
      </defs>
      <rect width="${maskSize}" height="${maskSize}" fill="url(#g)"/>
    </svg>`,
  );

  await sharp(maskableBgSvg)
    .composite([{ input: innerFace, left: pad, top: pad }])
    .png()
    .toFile(path.join(ROOT, 'public', 'icon-maskable-512x512.png'));
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates seamless 4-frame character-specific animations using continuous
 * inverse-mapped pixel deformation (ZERO tear/seam cracks!) + pixel overlays.
 */
async function buildInverseAnimSheet({
  basePngPath,
  frameW,
  frameH,
  outPath,
  sampleSourceCoord,
  overlayFrame,
}) {
  const { data, info } = await sharp(basePngPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const sw = info.width;
  const sh = info.height;
  const composites = [];

  for (let f = 0; f < 4; f++) {
    const dst = Buffer.alloc(frameW * frameH * 4, 0);
    for (let dy = 0; dy < frameH; dy++) {
      for (let dx = 0; dx < frameW; dx++) {
        const [sx, sy] = sampleSourceCoord(dx, dy, frameW, frameH, f);
        const isx = Math.round(sx);
        const isy = Math.round(sy);
        if (isx < 0 || isy < 0 || isx >= sw || isy >= sh) continue;
        const sOff = (isy * sw + isx) * 4;
        if (data[sOff + 3] < 20) continue;
        const dOff = (dy * frameW + dx) * 4;
        dst[dOff] = data[sOff];
        dst[dOff + 1] = data[sOff + 1];
        dst[dOff + 2] = data[sOff + 2];
        dst[dOff + 3] = data[sOff + 3];
      }
    }
    if (overlayFrame) {
      overlayFrame(dst, frameW, frameH, f);
    }
    const framePng = await sharp(dst, {
      raw: { width: frameW, height: frameH, channels: 4 },
    })
      .png()
      .toBuffer();
    composites.push({ input: framePng, left: f * frameW, top: 0 });
  }

  await sharp({
    create: {
      width: frameW * 4,
      height: frameH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toFile(outPath);
}

function paintDot(dst, dw, dh, cx, cy, r, hex) {
  const cr = (hex >> 16) & 0xff;
  const cg = (hex >> 8) & 0xff;
  const cb = hex & 0xff;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 0 || y < 0 || x >= dw || y >= dh) continue;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) {
        const off = (y * dw + x) * 4;
        dst[off] = cr;
        dst[off + 1] = cg;
        dst[off + 2] = cb;
        dst[off + 3] = 255;
      }
    }
  }
}

async function buildEnemyAnimationSheets() {
  const spritesDir = path.join(OUT_DIR, 'sprites');

  // 1. Grumpy Mushroom: seamless marching feet + cheerful grumpy cap rock
  await buildInverseAnimSheet({
    basePngPath: path.join(spritesDir, 'enemy-mushroom.png'),
    frameW: 68,
    frameH: 68,
    outPath: path.join(spritesDir, 'enemy-mushroom-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const phase = (f * Math.PI) / 2;
      const footMask = smoothstep(h * 0.72, h * 0.88, dy);
      const isLeft = 1 - smoothstep(w * 0.42, w * 0.58, dx);
      const leftStep = Math.sin(phase) * 3.5;
      const rightStep = -Math.sin(phase) * 3.5;
      const footLift = isLeft * Math.max(0, leftStep) + (1 - isLeft) * Math.max(0, rightStep);
      const footShiftX = (isLeft * leftStep + (1 - isLeft) * rightStep) * 0.65;
      const capTiltX = Math.sin(phase) * 2.4 * (1 - smoothstep(h * 0.15, h * 0.72, dy));
      const bobY = Math.abs(Math.cos(phase)) * 2.2;
      return [dx - footShiftX * footMask - capTiltX, dy + footLift * footMask - bobY];
    },
  });

  // 2. Forest Squirrel: seamless hopping stride + waving bushy tail
  await buildInverseAnimSheet({
    basePngPath: path.join(spritesDir, 'enemy-squirrel.png'),
    frameW: 80,
    frameH: 76,
    outPath: path.join(spritesDir, 'enemy-squirrel-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const phase = (f * Math.PI) / 2;
      const tailMask = smoothstep(w * 0.5, w * 0.68, dx) * (1 - smoothstep(h * 0.72, h * 0.9, dy));
      const footMask = smoothstep(h * 0.74, h * 0.9, dy);
      const hopY = Math.abs(Math.sin(phase)) * 3.5;
      const tailWagY = Math.sin(phase) * 5.0 * tailMask;
      const tailWagX = Math.cos(phase) * 2.5 * tailMask;
      const footSwingX = Math.sin(phase) * 3.2 * footMask;
      return [dx - tailWagX - footSwingX, dy + hopY - tailWagY];
    },
  });

  // 3. Cheeky Crow: seamless 4-frame flapping wings!
  await buildInverseAnimSheet({
    basePngPath: path.join(spritesDir, 'enemy-crow.png'),
    frameW: 80,
    frameH: 72,
    outPath: path.join(spritesDir, 'enemy-crow-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const wingAngle = [-0.26, 0.0, 0.34, 0.06][f];
      const bobY = [-2, 0, 3, 0][f];
      const rightWingMask = smoothstep(w * 0.44, w * 0.62, dx) * (1 - smoothstep(h * 0.62, h * 0.82, dy));
      const leftWingMask = (1 - smoothstep(w * 0.16, w * 0.32, dx)) * (1 - smoothstep(h * 0.34, h * 0.5, dy));
      const dxWing = dx - w * 0.46;
      const flapShiftY =
        rightWingMask * (dxWing * wingAngle + (f === 2 ? 4 : f === 0 ? -3 : 0)) +
        leftWingMask * ((w * 0.32 - dx) * wingAngle * 0.85);
      return [dx, dy - flapShiftY - bobY];
    },
  });

  // 4. Mischievous Orange Tabby Cat: seamless prowling leg stride + swishing upright tail
  await buildInverseAnimSheet({
    basePngPath: path.join(spritesDir, 'enemy-cat.png'),
    frameW: 88,
    frameH: 76,
    outPath: path.join(spritesDir, 'enemy-cat-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const phase = (f * Math.PI) / 2;
      const tailMask = smoothstep(w * 0.64, w * 0.78, dx) * (1 - smoothstep(h * 0.42, h * 0.62, dy));
      const legMask = smoothstep(h * 0.62, h * 0.84, dy);
      const isFront = 1 - smoothstep(w * 0.42, w * 0.58, dx);
      const stride = Math.sin(phase) * 4.5;
      const legShiftX = legMask * (isFront ? stride : -stride);
      const legLiftY = legMask * (isFront ? Math.max(0, stride * 0.55) : Math.max(0, -stride * 0.55));
      const tailSwayX = tailMask * Math.sin(phase) * 5.2 * (1 - dy / (h * 0.62));
      const bobY = Math.abs(Math.cos(phase)) * 1.8;
      return [dx - legShiftX - tailSwayX, dy + legLiftY - bobY];
    },
  });

  // 5. Friendly Golden Dog NPC: seamless happy tail-wag + joyful breathing
  await buildInverseAnimSheet({
    basePngPath: path.join(spritesDir, 'npc-dog.png'),
    frameW: 88,
    frameH: 76,
    outPath: path.join(spritesDir, 'npc-dog-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const phase = (f * Math.PI) / 2;
      const tailMask = smoothstep(w * 0.66, w * 0.78, dx) * (1 - smoothstep(h * 0.44, h * 0.62, dy));
      const upperMask = 1 - smoothstep(h * 0.62, h * 0.8, dy);
      const wagX = tailMask * Math.sin(phase) * 6.0 * (1 - dy / (h * 0.62));
      const wagY = tailMask * Math.abs(Math.sin(phase)) * 2.5;
      const breathY = upperMask * Math.sin(phase) * 1.4;
      return [dx - wagX, dy + wagY - breathY];
    },
  });

  // 6. Robo-Vacuum: crisp spinning side sweeper brushes + scanning red visor LEDs
  await buildInverseAnimSheet({
    basePngPath: path.join(spritesDir, 'enemy-robovac.png'),
    frameW: 80,
    frameH: 60,
    outPath: path.join(spritesDir, 'enemy-robovac-sheet.png'),
    sampleSourceCoord: (dx, dy, _w, _h, f) => [dx, dy + (f % 2 === 0 ? 0 : 1)],
    overlayFrame: (dst, w, h, f) => {
      const brushOffset = [-4, 0, 4, 0][f];
      paintDot(dst, w, h, 14 + brushOffset, h - 5, 3.0, 0x1a1e2e);
      paintDot(dst, w, h, 14 + brushOffset, h - 5, 2.0, 0xf2d072);
      paintDot(dst, w, h, w - 14 - brushOffset, h - 5, 3.0, 0x1a1e2e);
      paintDot(dst, w, h, w - 14 - brushOffset, h - 5, 2.0, 0xf2d072);
      const ledColor = f % 2 === 0 ? 0xff4d63 : 0xffb3bd;
      paintDot(dst, w, h, 26 + f * 3, h - 22, 2.2, ledColor);
    },
  });

  // 7. Mega Robo-Vac Finale Mini-Boss: dual spinning brushes + pulsing power button & laser scan
  await buildInverseAnimSheet({
    basePngPath: path.join(spritesDir, 'boss-robovac.png'),
    frameW: 136,
    frameH: 84,
    outPath: path.join(spritesDir, 'boss-robovac-sheet.png'),
    sampleSourceCoord: (dx, dy, _w, _h, f) => [dx, dy + (f % 2 === 0 ? 0 : 2)],
    overlayFrame: (dst, w, h, f) => {
      const bShift = [-6, 0, 6, 0][f];
      paintDot(dst, w, h, 26 + bShift, h - 6, 4.6, 0x121624);
      paintDot(dst, w, h, 26 + bShift, h - 6, 3.2, 0xffe066);
      paintDot(dst, w, h, w - 26 - bShift, h - 6, 4.6, 0x121624);
      paintDot(dst, w, h, w - 26 - bShift, h - 6, 3.2, 0xffe066);
      if (f === 0 || f === 2) {
        paintDot(dst, w, h, w / 2, 12, 4.2, 0xffe0e6);
      }
      const eyeOffset = [-4, 0, 4, 0][f];
      paintDot(dst, w, h, 42 + eyeOffset, 48, 3, 0xff9ea8);
      paintDot(dst, w, h, 94 + eyeOffset, 48, 3, 0xff9ea8);
    },
  });
}

async function buildSossuSitAndSleepSheets() {
  const spritesDir = path.join(OUT_DIR, 'sprites');
  const statesPath = path.join(spritesDir, 'sossu-states-sheet.png');
  const fw = 128;
  const fh = 116;

  // Extract frame 0 (Sit) and frame 1 (Sleep) cleanly as base PNGs in memory
  const sitBasePath = path.join(spritesDir, '_tmp-sossu-sit.png');
  const sleepBasePath = path.join(spritesDir, '_tmp-sossu-sleep.png');

  await sharp(statesPath).extract({ left: 0, top: 0, width: fw, height: fh }).png().toFile(sitBasePath);
  await sharp(statesPath).extract({ left: fw, top: 0, width: fw, height: fh }).png().toFile(sleepBasePath);

  // 1. Sõssu Sitting 4-frame animation: happy wagging tail + gentle breathing + panting pink tongue!
  await buildInverseAnimSheet({
    basePngPath: sitBasePath,
    frameW: fw,
    frameH: fh,
    outPath: path.join(spritesDir, 'sossu-sit-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const phase = (f * Math.PI) / 2;
      // Wagging white-tipped tail sits on the left side (dx < 36% width)
      const tailMask = (1 - smoothstep(w * 0.24, w * 0.36, dx)) * smoothstep(h * 0.45, h * 0.68, dy);
      // Gentle chest/head breathing on upper right
      const chestMask = smoothstep(w * 0.42, w * 0.62, dx) * (1 - smoothstep(h * 0.72, h * 0.9, dy));
      const wagX = tailMask * Math.sin(phase) * 5.2;
      const wagY = tailMask * Math.abs(Math.sin(phase)) * 3.8;
      const breathY = chestMask * Math.sin(phase) * 1.4;
      return [dx - wagX, dy + wagY - breathY];
    },
    overlayFrame: (dst, w, h, f) => {
      // Cute happy panting pink tongue peeking below her smiling muzzle on inhale/pant frames!
      if (f === 1 || f === 2) {
        // Locate rightmost muzzle edge dynamically so tongue sits right under her smile
        let muzzleX = 0;
        let muzzleY = Math.round(h * 0.56);
        for (let y = Math.round(h * 0.42); y < Math.round(h * 0.66); y++) {
          for (let x = Math.round(w * 0.65); x < w - 2; x++) {
            if (dst[(y * w + x) * 4 + 3] > 200 && x > muzzleX) {
              muzzleX = x;
              muzzleY = y;
            }
          }
        }
        const tx = muzzleX - 8;
        const ty = muzzleY + (f === 2 ? 6 : 4);
        paintDot(dst, w, h, tx, ty, 3.4, 0x171a26);
        paintDot(dst, w, h, tx, ty, 2.3, 0xff6b8b);
        paintDot(dst, w, h, tx + 0.4, ty - 0.4, 1.0, 0xffb3c6);
      }
    },
  });

  // 2. Sõssu Sleeping 4-frame animation: gentle peaceful breathing in & out!
  await buildInverseAnimSheet({
    basePngPath: sleepBasePath,
    frameW: fw,
    frameH: fh,
    outPath: path.join(spritesDir, 'sossu-sleep-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      // Inhale smoothly on f=1, peak f=2, exhale f=3, rest f=0
      const breathAmount = [0, 1.8, 3.2, 1.5][f];
      // Fluffy charcoal back & ribcage rises gently while paws/belly stay anchored on ground
      const backMask =
        (1 - smoothstep(h * 0.72, h * 0.94, dy)) *
        smoothstep(w * 0.14, w * 0.34, dx) *
        (1 - smoothstep(w * 0.62, w * 0.84, dx));
      const tailBreathMask =
        (1 - smoothstep(w * 0.32, w * 0.52, dx)) * smoothstep(h * 0.66, h * 0.86, dy);
      return [dx, dy + backMask * breathAmount + tailBreathMask * (breathAmount * 0.35)];
    },
  });

  await fs.rm(sitBasePath, { force: true });
  await fs.rm(sleepBasePath, { force: true });
}

async function processGeneratedSheets() {
  // UNIFORM scale factor (0.35) & generous 128x116 frame across ALL 12 Sõssu poses
  // so her head & body stay the EXACT same size across stand, walk, run, sit, sleep, jump & land!
  const SOSSU_W = 128;
  const SOSSU_H = 116;
  const SOSSU_SCALE = 0.35;

  // 1. Sõssu unified 4-frame Run Cycle spritesheet (4 x 128x116)
  await buildHorizontalSpriteSheet({
    srcPath: path.join(RAW_DIR, 'sossu-run-strip-raw.jpg'),
    expectedFrames: 4,
    frameW: SOSSU_W,
    frameH: SOSSU_H,
    outPath: path.join(OUT_DIR, 'sprites', 'sossu-run-sheet.png'),
    fixedScale: SOSSU_SCALE,
  });

  // 2. Sõssu unified 4-frame Idle & Action spritesheet (4 x 128x116)
  await buildHorizontalSpriteSheet({
    srcPath: path.join(RAW_DIR, 'sossu-action-strip-raw.jpg'),
    expectedFrames: 4,
    frameW: SOSSU_W,
    frameH: SOSSU_H,
    outPath: path.join(OUT_DIR, 'sprites', 'sossu-action-sheet.png'),
    fixedScale: SOSSU_SCALE,
  });

  // 3. Sõssu unified 4-frame States & Aerial spritesheet (Sit, Sleep, Upward Jump, Downward Land)
  await buildHorizontalSpriteSheet({
    srcPath: path.join(RAW_DIR, 'sossu-states-strip-raw.jpg'),
    expectedFrames: 4,
    frameW: SOSSU_W,
    frameH: SOSSU_H,
    outPath: path.join(OUT_DIR, 'sprites', 'sossu-states-sheet.png'),
    fixedScale: SOSSU_SCALE,
  });

  // 4. 2x HD Critters & NPCs from 3x2 sheet (ALL normalized to face LEFT by default!)
  const crittersRaw = path.join(RAW_DIR, 'critters-sheet-raw.jpg');
  const critterCells = [
    { col: 0, row: 0, file: 'enemy-mushroom.png', w: 68, h: 68, flip: true },
    { col: 1, row: 0, file: 'enemy-squirrel.png', w: 80, h: 76, flip: false },
    { col: 2, row: 0, file: 'enemy-crow.png', w: 80, h: 72, flip: false },
    { col: 0, row: 1, file: 'enemy-cat.png', w: 88, h: 76, flip: true },
    { col: 1, row: 1, file: 'npc-dog.png', w: 88, h: 76, flip: true },
    { col: 2, row: 1, file: 'enemy-robovac.png', w: 80, h: 60, flip: false },
  ];
  for (const c of critterCells) {
    await extractGridCell({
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

  // 4. True 720p HD Seamlessly Tileable Parallax Backdrops (2560x720 = [1280x720 | mirrored 1280x720])
  const bgs = [
    ['bg-forest-raw.jpg', 'bg-forest.png'],
    ['bg-autumn-raw.jpg', 'bg-autumn.png'],
    ['bg-living-room-raw.jpg', 'bg-living-room.png'],
  ];
  for (const [src, dst] of bgs) {
    const leftBuf = await sharp(path.join(RAW_DIR, src))
      .resize(1280, 720, { fit: 'cover', position: 'center' })
      .png()
      .toBuffer();
    const rightBuf = await sharp(leftBuf).flop().png().toBuffer();

    await sharp({
      create: {
        width: 2560,
        height: 720,
        channels: 4,
        background: { r: 20, g: 27, b: 56, alpha: 1 },
      },
    })
      .composite([
        { input: leftBuf, left: 0, top: 0 },
        { input: rightBuf, left: 1280, top: 0 },
      ])
      .png()
      .toFile(path.join(OUT_DIR, 'bg', dst));
  }
}

async function main() {
  await ensureDirs();
  await generateProceduralPixelAssets();
  await buildReferenceCrops();
  await buildFavicons();
  await processGeneratedSheets();
  await buildSossuSitAndSleepSheets();
  await buildEnemyAnimationSheets();
  await buildV2Assets({ ROOT, RAW_DIR, OUT_DIR });
  console.log('✓ All v2.0.0 Real-Sõssu sprites, title/story cards, Winter tiles & King Frosty-Bump assets built!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
