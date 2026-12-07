import path from 'node:path';
import sharp from 'sharp';

/**
 * Master 16-bit SNES pixel-art backdrop & storybook card crafter.
 * Every pixel is authored on a true crisp 16-bit grid (320x180 -> 4x nearest to 1280x720,
 * mirrored seamlessly to 2560x720) with harmonious hue-shifted palettes and subtle Bayer
 * dithering so Worlds 3 & 4 match the lush hand-crafted beauty of Worlds 1 & 2.
 */

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function bayerPass(x, y, strength) {
  const threshold = (BAYER4[((y % 4) + 4) % 4][((x % 4) + 4) % 4] + 0.5) / 16;
  return strength > threshold;
}

function makeCanvas(w, h) {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

function rgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function setPx(c, x, y, hex, alpha = 255) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= c.w || iy >= c.h) return;
  const i = (iy * c.w + ix) * 4;
  const [r, g, b] = rgb(hex);
  if (alpha >= 255 || c.data[i + 3] === 0) {
    c.data[i] = r;
    c.data[i + 1] = g;
    c.data[i + 2] = b;
    c.data[i + 3] = alpha;
  } else {
    const a = alpha / 255;
    c.data[i] = Math.round(r * a + c.data[i] * (1 - a));
    c.data[i + 1] = Math.round(g * a + c.data[i + 1] * (1 - a));
    c.data[i + 2] = Math.round(b * a + c.data[i + 2] * (1 - a));
    c.data[i + 3] = 255;
  }
}

function blendPx(c, x, y, hex, factor) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= c.w || iy >= c.h) return;
  const i = (iy * c.w + ix) * 4;
  const [r, g, b] = rgb(hex);
  c.data[i] = Math.round(c.data[i] * (1 - factor) + r * factor);
  c.data[i + 1] = Math.round(c.data[i + 1] * (1 - factor) + g * factor);
  c.data[i + 2] = Math.round(c.data[i + 2] * (1 - factor) + b * factor);
  c.data[i + 3] = 255;
}

function rect(c, x, y, w, h, hex, alpha = 255) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(c.w, Math.floor(x + w));
  const y1 = Math.min(c.h, Math.floor(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      setPx(c, px, py, hex, alpha);
    }
  }
}

function ditherRect(c, x, y, w, h, hex, strength, blend = 1) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(c.w, Math.floor(x + w));
  const y1 = Math.min(c.h, Math.floor(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      if (bayerPass(px, py, strength)) {
        if (blend >= 1) setPx(c, px, py, hex);
        else blendPx(c, px, py, hex, blend);
      }
    }
  }
}

function circle(c, cx, cy, r, hex) {
  const x0 = Math.max(0, Math.floor(cx - r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const x1 = Math.min(c.w - 1, Math.ceil(cx + r));
  const y1 = Math.min(c.h - 1, Math.ceil(cy + r));
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      if ((px - cx) ** 2 + (py - cy) ** 2 <= r * r) {
        setPx(c, px, py, hex);
      }
    }
  }
}

function ditherGlow(c, cx, cy, r, hex, maxStrength = 0.45, blend = 0.45, skipFn = null) {
  const x0 = Math.max(0, Math.floor(cx - r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const x1 = Math.min(c.w - 1, Math.ceil(cx + r));
  const y1 = Math.min(c.h - 1, Math.ceil(cy + r));
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      if (skipFn && skipFn(px, py)) continue;
      const dist = Math.hypot(px - cx, py - cy);
      if (dist <= r) {
        const s = (1 - dist / r) ** 1.5 * maxStrength;
        if (bayerPass(px, py, s)) {
          blendPx(c, px, py, hex, blend);
        }
      }
    }
  }
}

function hash2d(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

async function saveMirroredPanorama(c, outPath, bgRgb = { r: 10, g: 16, b: 38, alpha: 1 }) {
  const leftBuf = await sharp(Buffer.from(c.data), {
    raw: { width: c.w, height: c.h, channels: 4 },
  })
    .resize(1280, 720, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const rightBuf = await sharp(leftBuf).flop().png().toBuffer();

  await sharp({
    create: { width: 2560, height: 720, channels: 4, background: bgRgb },
  })
    .composite([
      { input: leftBuf, left: 0, top: 0 },
      { input: rightBuf, left: 1280, top: 0 },
    ])
    .png()
    .toFile(outPath);
}

/**
 * Draw a richly detailed 16-bit snow-draped decorated Christmas spruce tree at 320x180 pixel scale.
 */
function drawDetailedChristmasSpruce(c, cx, baseY, height, withOrnaments = true) {
  const trunkW = Math.max(3, Math.round(height * 0.14));
  const trunkH = Math.max(4, Math.round(height * 0.18));
  rect(c, cx - Math.floor(trunkW / 2), baseY - trunkH, trunkW, trunkH, 0x3b2218);
  rect(c, cx - Math.floor(trunkW / 2), baseY - trunkH, 1, trunkH, 0x5c3624);

  const foliageH = height - trunkH + 3;
  const topY = baseY - height;
  const tiers = 5;

  for (let t = tiers - 1; t >= 0; t--) {
    const tFrac = t / tiers;
    const tierTop = Math.round(topY + tFrac * (foliageH * 0.72));
    const tierH = Math.round(foliageH * 0.34 + t * 1.1);
    const maxW = Math.round(4 + (t + 1) * (height * 0.088));

    for (let row = 0; row < tierH; row++) {
      const y = tierTop + row;
      const frac = row / Math.max(1, tierH - 1);
      const half = Math.max(1, Math.round(1 + frac * maxW));
      for (let dx = -half; dx <= half; dx++) {
        const px = cx + dx;
        const edgeJagged = Math.abs(dx) === half && (row + t) % 2 === 0;
        if (edgeJagged && row < tierH - 2) continue;

        let col = 0x16424a;
        if (Math.abs(dx) >= half - 1 || row === tierH - 1) {
          col = 0x0c2433;
        } else if (dx < -Math.floor(half * 0.2)) {
          col = 0x245e61;
        } else if (dx > Math.floor(half * 0.35)) {
          col = 0x10313d;
        }

        const snowDepth = Math.round(2.4 + Math.sin(dx * 0.6 + t) * 1.1);
        if (row < snowDepth) {
          col = row === 0 ? 0xf2faff : dx > 1 ? 0xa3c8eb : 0xd6ecff;
        } else if (row === snowDepth && Math.abs(dx) < half) {
          col = 0x739fc9;
        }
        setPx(c, px, y, col);
      }
    }
  }

  if (withOrnaments) {
    setPx(c, cx, topY - 1, 0xfff8c2);
    setPx(c, cx, topY - 2, 0xffd84d);
    setPx(c, cx, topY, 0xffd84d);
    setPx(c, cx - 1, topY - 1, 0xffd84d);
    setPx(c, cx + 1, topY - 1, 0xffd84d);

    const baubleColors = [0xff3b5c, 0xffd84d, 0x68f4ff, 0xff6b3d];
    const pts = [
      [-2, 0.28], [2, 0.34], [-4, 0.48], [1, 0.52], [5, 0.56],
      [-6, 0.68], [-1, 0.72], [4, 0.74], [7, 0.8], [-8, 0.84],
    ];
    pts.forEach(([ox, fy], idx) => {
      const bx = cx + Math.round(ox * (height / 44));
      const by = Math.round(topY + fy * foliageH);
      const col = baubleColors[idx % baubleColors.length];
      setPx(c, bx, by, col);
      setPx(c, bx + 1, by, col);
      setPx(c, bx, by + 1, col);
      setPx(c, bx + 1, by + 1, 0x102438);
      setPx(c, bx, by, 0xffffff);
    });
  }
}

/**
 * Draw a charming snow-roofed Estonian/Nordic red-timber wooden cottage matching card-winter-christmas.png!
 */
function drawNordicRedCottage(c, x, groundY) {
  const w = 44;
  const wallH = 22;
  const wallTop = groundY - wallH;

  rect(c, x - 3, groundY - 2, w + 6, 4, 0x89b0d9);
  rect(c, x, groundY - 4, w, 4, 0x3b4d6e);
  for (let bx = x + 1; bx < x + w - 1; bx += 5) {
    rect(c, bx, groundY - 3, 4, 2, 0x5c7399);
    setPx(c, bx, groundY - 3, 0x829cc2);
  }

  rect(c, x, wallTop, w, wallH - 4, 0x9e2530);
  for (let py = wallTop; py < groundY - 4; py += 2) {
    rect(c, x + 1, py, w - 2, 1, 0xb8323e);
    rect(c, x + 1, py + 1, w - 2, 1, 0x7d1c26);
  }
  rect(c, x, wallTop, 2, wallH - 4, 0xdcebf7);
  rect(c, x + w - 2, wallTop, 2, wallH - 4, 0xbad2e8);
  rect(c, x + 1, wallTop, w - 2, 2, 0x5e141e);

  const chX = x + 30;
  const chY = wallTop - 18;
  rect(c, chX, chY, 6, 12, 0x6e3531);
  rect(c, chX + 1, chY, 2, 12, 0x8f4942);
  rect(c, chX - 1, chY - 1, 8, 2, 0xf2faff);
  rect(c, chX - 1, chY + 1, 8, 1, 0xa8cceb);
  for (const [sx, sy, sr] of [
    [chX + 3, chY - 4, 2.2],
    [chX + 5, chY - 8, 2.8],
    [chX + 9, chY - 13, 3.4],
    [chX + 14, chY - 18, 3.8],
  ]) {
    ditherGlow(c, sx, sy, sr, 0xd8ebff, 0.55, 0.55);
  }

  const roofPeakH = 15;
  const cx = x + Math.floor(w / 2);
  for (let r = 0; r <= roofPeakH; r++) {
    const half = Math.round(4 + (r / roofPeakH) * (w / 2 + 2));
    const y = wallTop - roofPeakH + r;
    rect(c, cx - half - 1, y, half * 2 + 2, 1, 0x1c3154);
    rect(c, cx - half, y, half * 2, 1, r < 5 ? 0xf5fbff : r < 11 ? 0xd9eeff : 0xb3d5f2);
    rect(c, cx - half, y, Math.max(2, half - 1), 1, r < 8 ? 0xffffff : 0xe3f3ff);
    rect(c, cx + 2, y, Math.max(1, half - 2), 1, r < 6 ? 0xcce4fa : 0x99bfe3);
  }
  for (let ix = x - 2; ix <= x + w + 1; ix += 4) {
    const len = ix % 8 === 0 ? 3 : 2;
    rect(c, ix, wallTop + 1, 1, len, 0xe8f6ff);
    setPx(c, ix + 1, wallTop + 1, 0x9cc7eb);
  }

  const doorX = cx - 4;
  rect(c, doorX - 2, wallTop + 5, 12, wallH - 9, 0x701822);
  rect(c, doorX - 1, wallTop + 6, 10, wallH - 10, 0xe8f3fc);
  rect(c, doorX, wallTop + 7, 8, wallH - 11, 0x6b3d24);
  rect(c, doorX + 1, wallTop + 8, 6, 4, 0xffe484);
  setPx(c, doorX + 4, wallTop + 8, 0x5c341f);
  setPx(c, doorX + 4, wallTop + 9, 0x5c341f);
  setPx(c, doorX + 6, wallTop + 14, 0xffd84d);
  for (let r = 0; r < 5; r++) {
    const hw = 2 + r * 2;
    rect(c, cx - hw, wallTop + 1 + r, hw * 2, 1, r < 2 ? 0xffffff : 0xc2dff7);
  }

  for (const wx of [x + 5, x + w - 14]) {
    const wy = wallTop + 6;
    rect(c, wx - 1, wy - 1, 11, 10, 0xe8f4ff);
    rect(c, wx - 1, wy + 8, 11, 2, 0xffffff);
    rect(c, wx, wy, 9, 8, 0xffb833);
    rect(c, wx + 1, wy + 1, 7, 6, 0xffe478);
    rect(c, wx + 2, wy + 1, 3, 3, 0xfff8cc);
    rect(c, wx + 4, wy, 1, 8, 0x592c1c);
    rect(c, wx, wy + 4, 9, 1, 0x592c1c);
    ditherGlow(c, wx + 4, groundY + 1, 11, 0xffd86b, 0.5, 0.5);
  }
}

function drawSnowyFairyFence(c, x0, x1, baseY) {
  rect(c, x0, baseY - 10, x1 - x0, 2, 0x5c3921);
  rect(c, x0, baseY - 5, x1 - x0, 2, 0x4d2e19);

  for (let x = x0; x <= x1 - 4; x += 6) {
    const jitter = (x * 7) % 2;
    const top = baseY - 14 - jitter;
    rect(c, x, top, 4, baseY - top, 0x7d4e2d);
    rect(c, x, top, 1, baseY - top, 0x9c653d);
    rect(c, x + 3, top, 1, baseY - top, 0x3b2214);
    rect(c, x - 1, top - 1, 6, 2, 0xd8eeff);
    rect(c, x, top - 2, 4, 1, 0xffffff);
  }

  const bulbCols = [0xffe869, 0xff4d6d, 0x56f09f, 0x68f4ff];
  for (let x = x0; x < x1; x++) {
    const sag = Math.round(Math.sin((((x - x0) % 18) / 18) * Math.PI) * 3);
    const wy = baseY - 11 + sag;
    setPx(c, x, wy, 0x262d40);
    if ((x - x0) % 9 === 4) {
      const col = bulbCols[Math.floor((x - x0) / 9) % bulbCols.length];
      ditherGlow(c, x, wy + 1, 4, col, 0.45, 0.48);
      setPx(c, x, wy + 1, col);
      setPx(c, x, wy + 2, col);
      setPx(c, x, wy + 1, 0xffffff);
    }
  }
}

/**
 * WORLD 4 MASTER BACKDROP: Christmas Snowdrift (2560x720)
 * Uses bg-forest-raw.jpg's authentic hand-painted 16-bit mountain & multi-tier spruce silhouettes
 * with clean contiguous layer classification (ZERO horizontal artifacts!), lush silky Bayer-dithered
 * Aurora Borealis, sculpted snow-capped alpine peaks, snow-dusted pine forests, cozy red Nordic cottage,
 * snowy fairy-lit fence, and rolling moonlit snowdrifts!
 */
export async function buildMasterWinterBackdrop({ RAW_DIR, OUT_DIR }) {
  const W = 320;
  const H = 180;
  const c = makeCanvas(W, H);

  const srcRaw = await sharp(path.join(RAW_DIR, 'bg-forest-raw.jpg'))
    .resize(W, H, { fit: 'cover', position: 'center', kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer();

  // Clean semantic layer classification (per-column monotonic ground/mountain/pine detection!)
  // 0 = sky, 1 = cloud, 2 = mountain, 3 = far pine, 4 = mid pine, 5 = near pine
  const layer = new Uint8Array(W * H);
  const lumArr = new Uint8Array(W * H);

  for (let x = 0; x < W; x++) {
    let hitTerrain = false;
    for (let y = 0; y < H; y++) {
      const p = y * W + x;
      const i = p * 4;
      const r = srcRaw[i];
      const g = srcRaw[i + 1];
      const b = srcRaw[i + 2];
      const lum = Math.round(r * 0.299 + g * 0.587 + b * 0.114);
      lumArr[p] = lum;

      // Once we enter terrain/mountains/trees while scanning top-to-bottom, NEVER classify back to sky!
      if (!hitTerrain) {
        const isCloud = r > 192 && g > 214 && b > 224 && y < 66;
        const isSkyBlue = b > g + 8 && b > 148 && r < 185 && y < 96;
        const isPaleHorizonSky = r > 170 && g > 216 && b > 212 && y < 96;
        if (isCloud) {
          layer[p] = 1;
          continue;
        }
        if (isSkyBlue || isPaleHorizonSky) {
          layer[p] = 0;
          continue;
        }
        hitTerrain = true;
      }

      // Inside terrain (mountains + multi-tier pine forests)
      if (lum < 56 && y > 96) {
        layer[p] = 5; // near dark evergreen pine silhouette
      } else if (g > r + 10 && lum < 108 && y > 68) {
        layer[p] = 4; // mid tall pine spruces
      } else if (y < 96 && lum > 105 && b >= g - 10) {
        layer[p] = 2; // sculpted alpine mountain peaks!
      } else if (y < 126 && lum >= 104) {
        layer[p] = 3; // distant misty pine ridge
      } else {
        layer[p] = lum < 78 ? 5 : 4;
      }
    }
  }

  // Record the top-most mountain y per column so snowcaps drape naturally down from every peak!
  const mtnTopY = new Int16Array(W).fill(H);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      if (layer[y * W + x] === 2) {
        mtnTopY[x] = y;
        break;
      }
    }
  }

  // 1. Rich 16-bit banded Nordic twilight sky (NO horizontal bands below terrain!)
  const skyBands = [
    [0, 18, 0x091026],
    [18, 36, 0x0f1c3f],
    [36, 54, 0x162959],
    [54, 72, 0x1f3a73],
    [72, 92, 0x2b508f],
    [92, 180, 0x3b67a8],
  ];
  for (let i = 0; i < skyBands.length; i++) {
    const [y0, y1, hex] = skyBands[i];
    rect(c, 0, y0, W, y1 - y0, hex);
    if (i < skyBands.length - 1 && y1 <= 92) {
      ditherRect(c, 0, y1 - 2, W, 2, skyBands[i + 1][2], 0.45);
    }
  }

  // 2. Twinkling pixel stars & delicate crescent moon
  for (let i = 0; i < 88; i++) {
    const sx = Math.floor(hash2d(i, 11) * (W - 4)) + 2;
    const sy = Math.floor(hash2d(i, 29) * 72) + 2;
    const starCol = i % 4 === 0 ? 0xfff4bd : i % 3 === 0 ? 0xd2f4ff : 0x9ec5f0;
    setPx(c, sx, sy, starCol);
    if (i % 10 === 0) {
      setPx(c, sx - 1, sy, 0x6f99cc);
      setPx(c, sx + 1, sy, 0x6f99cc);
      setPx(c, sx, sy - 1, 0x6f99cc);
      setPx(c, sx, sy + 1, 0x6f99cc);
      setPx(c, sx, sy, 0xffffff);
    }
  }
  const moonX = 52;
  const moonY = 21;
  ditherGlow(c, moonX, moonY, 14, 0x5c89c7, 0.5, 0.35);
  circle(c, moonX, moonY, 6.5, 0xfff5c7);
  circle(c, moonX - 1, moonY - 1, 5, 0xffffff);
  circle(c, moonX + 3, moonY - 2, 5.8, 0x0f1c3f);

  // 3. Silky Atmospheric 16-bit Bayer-Dithered Aurora Borealis Curtains
  for (let x = 0; x < W; x++) {
    const ridge1 = 22 + Math.sin(x * 0.03 + 0.5) * 8 + Math.cos(x * 0.065) * 3.5;
    const ray = 0.62 + 0.38 * Math.sin(x * 0.24 + Math.sin(x * 0.045) * 3);
    const height1 = 24 + Math.round(ray * 10);
    for (let dy = 0; dy < height1; dy++) {
      const py = Math.round(ridge1 + dy);
      if (py < 2 || py >= 88) continue;
      const t = dy / height1;
      const env = Math.sin(t * Math.PI) ** 0.8 * ray;
      if (t < 0.35) {
        if (bayerPass(x, py, env * 0.62)) blendPx(c, x, py, 0x8d52db, 0.56);
      } else if (t < 0.76) {
        if (bayerPass(x, py, env * 0.78)) blendPx(c, x, py, 0x2dd99c, 0.62);
      } else {
        if (bayerPass(x, py, env * 0.85)) blendPx(c, x, py, 0x7af7ff, 0.65);
      }
    }

    const ridge2 = 10 + Math.sin(x * 0.022 + 2.2) * 5 + Math.cos(x * 0.05) * 2.5;
    for (let dy = 0; dy < 14; dy++) {
      const py = Math.round(ridge2 + dy);
      if (py < 2 || py >= 66) continue;
      const t = dy / 14;
      const env = Math.sin(t * Math.PI) * 0.48;
      if (bayerPass(x, py, env)) {
        blendPx(c, x, py, t < 0.45 ? 0x8654d9 : 0x3ee0c0, 0.5);
      }
    }
  }

  // 4. Moonlit pixel clouds (re-tinted from bg-forest-raw.jpg)
  for (let y = 0; y < 88; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      if (layer[p] !== 1) continue;
      const lum = lumArr[p];
      if (lum > 236) setPx(c, x, y, 0x9ec0e6);
      else if (lum > 220) setPx(c, x, y, 0x6f95c4);
      else setPx(c, x, y, 0x4b6fa3);
    }
  }

  // 5. Sculpted Organic 16-bit Snow-Capped Nordic Alpine Mountain Range (inspired by bg-forest.png!)
  // Multi-ridge organic jagged alpine peaks with faceted snow slopes, rocky crags & misty foothills
  const paintAlpineRange = (peaks, baseY, snowColorLit, snowColorShd, rockLit, rockShd, ridgeShadow) => {
    for (let x = 0; x < W; x++) {
      // Find tallest peak profile at column x with organic fractal cragging
      let bestY = baseY;
      let slopeDir = 0;
      let peakTopY = baseY;
      for (const [px, py, halfW, cragSeed] of peaks) {
        const dx = x - px;
        if (Math.abs(dx) > halfW) continue;
        const t = Math.abs(dx) / halfW;
        // Organic stepped alpine silhouette (never a straight geometric triangle!)
        const crag =
          Math.sin(x * 0.16 + cragSeed) * 3.2 +
          Math.cos(x * 0.37 + cragSeed * 1.7) * 1.6 +
          Math.sin(x * 0.07 + cragSeed) * 2.5;
        const y = Math.round(py + (baseY - py) * Math.pow(t, 1.08) + crag * t);
        if (y < bestY) {
          bestY = y;
          slopeDir = dx < 0 ? -1 : 1; // -1 = moonlit left face, +1 = shaded right face
          peakTopY = py;
        }
      }
      if (bestY >= baseY) continue;

      const ridgeWiggle = Math.round(Math.sin(x * 0.09) * 5 + Math.cos(x * 0.21) * 3);
      for (let y = bestY; y < baseY; y++) {
        const depth = y - bestY;
        const relHeight = (y - peakTopY) / Math.max(1, baseY - peakTopY);
        // Sculpted snow cap draping deeper along gullies & ridges
        const snowLimit = 18 + ridgeWiggle + (slopeDir < 0 ? 6 : -3);
        const facetNoise = Math.sin(x * 0.18 + y * 0.12) * 0.5 + 0.5;
        let col;
        if (depth <= 1) {
          col = slopeDir <= 0 ? 0xf2faff : snowColorShd;
        } else if (depth < snowLimit && relHeight < 0.62) {
          col = slopeDir < 0 ? (facetNoise > 0.35 ? snowColorLit : snowColorShd) : (facetNoise > 0.72 ? snowColorLit : snowColorShd);
        } else {
          // Rocky blue-indigo alpine lower slopes with subtle snow striations
          if (facetNoise > 0.84 && relHeight < 0.78) {
            col = snowColorShd;
          } else {
            col = slopeDir < 0 ? rockLit : (facetNoise > 0.6 ? rockShd : ridgeShadow);
          }
        }
        setPx(c, x, y, col);
      }
    }
  };

  // Far misty mountain range (behind main peaks for rich 16-bit atmospheric depth)
  paintAlpineRange(
    [
      [-8, 66, 68, 0.3],
      [38, 68, 72, 1.1],
      [138, 62, 84, 2.4],
      [252, 66, 80, 3.8],
      [324, 66, 68, 6.1],
    ],
    134,
    0xc4dff7,
    0x85abd6,
    0x466b9e,
    0x335282,
    0x27416b,
  );

  // Main dramatic snow-capped Nordic alpine range
  paintAlpineRange(
    [
      [84, 52, 92, 0.7],
      [194, 58, 86, 4.2],
      [296, 64, 68, 5.5],
    ],
    138,
    0xeaf6ff,
    0xa3c8eb,
    0x557db0,
    0x3a5c8f,
    0x284470,
  );

  // 5b. Multi-Tier Hand-Painted Snow-Laden Boreal Pine Forest Silhouettes (reusing bg-forest-raw.jpg's
  // authentic lush spruce silhouettes down to y>=66 so every pine tip comes to a natural point!)
  for (let y = 66; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const i = p * 4;
      const r = srcRaw[i];
      const g = srcRaw[i + 1];
      const b = srcRaw[i + 2];
      const lum = lumArr[p];

      // Strictly isolate real mid & near green spruce silhouettes from bg-forest-raw.jpg
      const isNearPine = lum < 58 && y > 92;
      const isMidPine = !isNearPine && g > r + 14 && b < g + 8 && lum < 108 && y > 68;
      const isFarPine = !isNearPine && !isMidPine && g > r + 5 && lum < 150 && y > 106;

      if (!isNearPine && !isMidPine && !isFarPine) continue;

      const checkAbove = (dy, pred) => {
        if (y - dy < 66) return false;
        const ap = (y - dy) * W + x;
        const ai = ap * 4;
        return pred(srcRaw[ai], srcRaw[ai + 1], srcRaw[ai + 2], lumArr[ap]);
      };

      if (isFarPine) {
        const isTop = !checkAbove(1, (ar, ag, _ab, al) => ag > ar + 5 && al < 150);
        setPx(c, x, y, isTop ? 0xb5d6f2 : 0x2f587a);
      } else if (isMidPine) {
        const aboveIsMid = checkAbove(1, (ar, ag, ab, al) => ag > ar + 14 && ab < ag + 8 && al < 108);
        const above2IsMid = checkAbove(2, (ar, ag, ab, al) => ag > ar + 14 && ab < ag + 8 && al < 108);
        if (!aboveIsMid) setPx(c, x, y, 0xeaf6ff);
        else if (!above2IsMid) setPx(c, x, y, 0x9ec4e8);
        else setPx(c, x, y, lum > 80 ? 0x1e4a63 : 0x15374f);
      } else if (isNearPine) {
        const aboveIsNear = checkAbove(1, (_ar, _ag, _ab, al) => al < 58);
        const above2IsNear = checkAbove(2, (_ar, _ag, _ab, al) => al < 58);
        if (!aboveIsNear) setPx(c, x, y, 0xd8eeff);
        else if (!above2IsNear) setPx(c, x, y, 0x80a9d1);
        else setPx(c, x, y, y < 144 ? 0x112b42 : 0x0b1f33);
      }
    }
  }

  // 6. Rolling moonlit snowfield behind village landmarks
  for (let x = 0; x < W; x++) {
    const hillY = Math.round(145 + Math.sin(x * 0.025 + 0.6) * 5 + Math.cos(x * 0.055) * 2.5);
    rect(c, x, hillY, 1, H - hillY, 0xa5c8e8);
    rect(c, x, hillY, 1, 3, 0xe6f4ff);
    setPx(c, x, hillY, 0xffffff);
  }

  // 7. Scenic Christmas Landmarks (varied tree heights & natural rhythm!)
  drawSnowyFairyFence(c, 18, 194, 154);
  drawSnowyFairyFence(c, 246, 308, 156);
  drawNordicRedCottage(c, 194, 152);
  drawDetailedChristmasSpruce(c, 38, 158, 48, true);
  drawDetailedChristmasSpruce(c, 108, 155, 34, true);
  drawDetailedChristmasSpruce(c, 152, 151, 26, false);
  drawDetailedChristmasSpruce(c, 276, 159, 44, true);

  // 8. Foreground pillowy snowdrifts with soft moonlit blue shadows
  for (let x = 0; x < W; x++) {
    const driftY = Math.round(157 + Math.sin(x * 0.036 + 1.2) * 3.5 + Math.cos(x * 0.08) * 1.5);
    rect(c, x, driftY, 1, H - driftY, 0xbfdcf7);
    rect(c, x, driftY, 1, 3, 0xf2faff);
    setPx(c, x, driftY, 0xffffff);
    const shadowY = driftY + 7 + Math.round(Math.sin(x * 0.045) * 2);
    if (shadowY < H) {
      ditherRect(c, x, shadowY, 1, H - shadowY, 0x8fb5db, 0.45);
    }
  }

  for (let i = 0; i < 44; i++) {
    const fx = Math.floor(hash2d(i, 71) * W);
    const fy = Math.floor(hash2d(i, 89) * 155);
    setPx(c, fx, fy, i % 2 === 0 ? 0xffffff : 0xcce8ff);
  }

  await saveMirroredPanorama(c, path.join(OUT_DIR, 'bg', 'bg-winter.png'), {
    r: 9,
    g: 16,
    b: 38,
    alpha: 1,
  });
}

/**
 * WORLD 3 MASTER BACKDROP: Cozy Nordic Living Room Showdown (2560x720)
 * Hand-crafted 16-bit SNES cozy wooden home interior (320x180 -> 4x nearest):
 * Seamless mirrored grand tufted olive-teal sofa in center, tall Nordic dusk window with
 * rich botanical floral curtains, oak bookcase with trailing ivy, warm brick hearth with
 * glowing pixel fire & W1 framed painting, W2 framed painting, vintage clock, brass lamp,
 * retro 16-bit TV, oak wainscoting, hardwood planks & woven Nordic runner rug!
 */
export async function buildMasterLivingRoomBackdrop({ RAW_DIR, OUT_DIR }) {
  const W = 320;
  const H = 180;
  const c = makeCanvas(W, H);

  const windowViewRaw = await sharp(path.join(RAW_DIR, 'bg-forest-raw.jpg'))
    .extract({ left: 120, top: 20, width: 1000, height: 640 })
    .resize(62, 74, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const miniForestRaw = await sharp(path.join(RAW_DIR, 'bg-forest-raw.jpg'))
    .resize(30, 18, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const miniAutumnRaw = await sharp(path.join(RAW_DIR, 'bg-autumn-raw.jpg'))
    .resize(28, 16, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer();

  // 1. Warm honey-cream & muted apricot Nordic botanical-stripe wallpaper (y=16..114)
  for (let y = 16; y < 114; y++) {
    for (let x = 0; x < W; x++) {
      const stripe = Math.floor(x / 6) % 2 === 0;
      let col = stripe ? 0xdcb882 : 0xd0a76f;
      if (!stripe && x % 6 === 2 && y % 12 === 5) col = 0xc29359;
      if (!stripe && (x % 6 === 1 || x % 6 === 3) && y % 12 === 6) col = 0xc29359;
      if (!stripe && x % 6 === 2 && y % 12 === 7) col = 0xc29359;
      if (y < 21) col = stripe ? 0xc29860 : 0xb58952;
      else if (y > 109) col = stripe ? 0xc79d65 : 0xba8f58;
      setPx(c, x, y, col);
    }
  }

  // 2. Exposed dark-oak timber ceiling beams & stepped crown molding (y=0..18)
  rect(c, 0, 0, W, 12, 0x4a2a19);
  rect(c, 0, 2, W, 5, 0x633a24);
  rect(c, 0, 3, W, 2, 0x7d4c31);
  rect(c, 0, 11, W, 3, 0x301a10);
  rect(c, 0, 14, W, 2, 0x8c593b);
  rect(c, 0, 16, W, 1, 0x29150d);
  for (let bx = 24; bx < W; bx += 64) {
    rect(c, bx, 0, 10, 15, 0x3b2114);
    rect(c, bx + 1, 0, 7, 14, 0x5c3621);
    rect(c, bx + 2, 0, 2, 13, 0x7d4c31);
    rect(c, bx + 1, 15, 8, 3, 0x4a2a19);
    rect(c, bx + 2, 18, 6, 2, 0x2e180f);
  }

  // 3. Carved Oak Wood Wainscoting (y=114..148)
  rect(c, 0, 113, W, 1, 0x26140c);
  rect(c, 0, 114, W, 3, 0xa86e43);
  rect(c, 0, 117, W, 2, 0x5c351e);
  rect(c, 0, 119, W, 29, 0x7d4b2d);
  for (let wx = 4; wx < W - 4; wx += 20) {
    rect(c, wx, 122, 16, 21, 0x54301b);
    rect(c, wx + 1, 123, 14, 19, 0x8f5836);
    rect(c, wx + 1, 123, 14, 1, 0xb07348);
    rect(c, wx + 1, 123, 1, 19, 0xa66a41);
    rect(c, wx + 2, 125, 12, 15, 0x754528);
  }
  rect(c, 0, 145, W, 2, 0x9c643c);
  rect(c, 0, 147, W, 2, 0x2b170e);

  // 4. Warm Honey-Oak Hardwood Floorboard Planks & Continuous Woven Nordic Runner Rug
  rect(c, 0, 149, W, 31, 0x996039);
  for (let row = 0; row < 5; row++) {
    const py = 149 + row * 6;
    const shade = row % 2 === 0 ? 0xa86b42 : 0x945b35;
    rect(c, 0, py, W, 5, shade);
    rect(c, 0, py, W, 1, 0xc28355);
    rect(c, 0, py + 5, W, 1, 0x633a20);
    const off = (row * 19) % 36;
    for (let px = off; px < W; px += 36) {
      rect(c, px, py, 1, 6, 0x633a20);
      rect(c, px + 8, py + 2, 7, 1, 0x824d2b);
      rect(c, px + 20, py + 3, 5, 1, 0xb8784b);
    }
  }
  // Runner rug seamlessly spans to x=320 so mirroring makes one grand continuous hall carpet!
  rect(c, 18, 162, W - 18, 14, 0x24151c);
  rect(c, 20, 163, W - 20, 12, 0x9e2c32);
  rect(c, 24, 165, W - 24, 8, 0xd9a241);
  rect(c, 27, 166, W - 27, 6, 0x27476e);
  for (let rx = 32; rx < W - 4; rx += 12) {
    rect(c, rx, 167, 6, 4, 0xbf393e);
    rect(c, rx + 2, 168, 2, 2, 0xfff0ba);
  }
  for (let fy = 164; fy <= 174; fy += 2) {
    rect(c, 15, fy, 3, 1, 0xf0e1c2);
  }

  // 5. GRAND TALL NORDIC MULLIONED WINDOW with twilight pine-mountain view & rich floral curtains!
  const winX = 58;
  const winY = 26;
  const winW = 68;
  const winH = 82;
  rect(c, winX - 14, winY - 4, winW + 28, 2, 0x3b2216);
  rect(c, winX - 14, winY - 4, winW + 28, 1, 0x734a31);
  circle(c, winX - 15, winY - 3, 2, 0xc99642);
  circle(c, winX + winW + 15, winY - 3, 2, 0xc99642);

  rect(c, winX - 3, winY - 2, winW + 6, winH + 6, 0x362016);
  rect(c, winX - 2, winY - 1, winW + 4, winH + 4, 0xede0c8);
  rect(c, winX - 1, winY, winW + 2, winH + 2, 0xcab698);

  for (let dy = 0; dy < 74; dy++) {
    for (let dx = 0; dx < 62; dx++) {
      const si = (dy * 62 + dx) * 4;
      const sr = windowViewRaw[si];
      const sg = windowViewRaw[si + 1];
      const sb = windowViewRaw[si + 2];
      let rr, gg, bb;
      if (sb > sg + 12 && dy < 42) {
        const t = dy / 42;
        rr = Math.round(58 + t * 145);
        gg = Math.round(68 + t * 76);
        bb = Math.round(138 + (1 - t) * 42);
      } else if (sr > 200 && sg > 210 && sb > 220 && dy < 40) {
        rr = 247;
        gg = 200;
        bb = 158;
      } else {
        rr = Math.round(sr * 0.44 + 14);
        gg = Math.round(sg * 0.56 + 18);
        bb = Math.round(sb * 0.82 + 32);
      }
      const hex = ((Math.min(255, rr) << 16) | (Math.min(255, gg) << 8) | Math.min(255, bb)) >>> 0;
      setPx(c, winX + 3 + dx, winY + 3 + dy, hex);
    }
  }
  setPx(c, winX + 18, winY + 9, 0xfff5c7);
  setPx(c, winX + 46, winY + 13, 0xfff5c7);
  setPx(c, winX + 34, winY + 7, 0xd8f3ff);
  // Crisp muntins
  rect(c, winX + 33, winY + 2, 3, winH - 4, 0xede0c8);
  rect(c, winX + 35, winY + 2, 1, winH - 4, 0xb8a182);
  rect(c, winX + 2, winY + 26, winW - 4, 3, 0xede0c8);
  rect(c, winX + 2, winY + 52, winW - 4, 3, 0xede0c8);
  // Subtle crisp 1px glass reflection lines
  for (let k = 0; k < 7; k++) {
    blendPx(c, winX + 7 + k, winY + 16 - k, 0xffffff, 0.35);
    blendPx(c, winX + 42 + k, winY + 42 - k, 0xffffff, 0.3);
  }
  rect(c, winX - 6, winY + winH + 1, winW + 12, 4, 0x362016);
  rect(c, winX - 5, winY + winH + 2, winW + 10, 2, 0xf2e6d0);

  // Potted terracotta plant on sill
  const potX = winX + 26;
  const potY = winY + winH - 6;
  rect(c, potX, potY, 10, 8, 0xb85233);
  rect(c, potX - 1, potY, 12, 2, 0xd96b45);
  rect(c, potX + 7, potY + 2, 3, 6, 0x8a3822);
  circle(c, potX + 2, potY - 3, 3.5, 0x2e7d3b);
  circle(c, potX + 8, potY - 3, 3.5, 0x246630);
  circle(c, potX + 5, potY - 6, 4, 0x45a349);
  setPx(c, potX + 3, potY - 7, 0xff7597);
  setPx(c, potX + 7, potY - 5, 0xffe869);

  // Rich Botanical Floral Curtains (sculpted leaf & blossom pixel motifs inspired by Sõssu's real home!)
  const drawCurtain = (cx0, cw, isLeft) => {
    for (let y = winY - 2; y < 146; y++) {
      const pinch = Math.exp(-((y - 94) ** 2) / 380) * 4;
      const curW = Math.max(8, Math.round(cw - pinch));
      const xStart = isLeft ? cx0 : cx0 + (cw - curW);
      rect(c, xStart - 1, y, curW + 2, 1, 0x2e1f1c);
      for (let dx = 0; dx < curW; dx++) {
        const px = xStart + dx;
        const pleat = Math.sin(dx * 0.9) > 0.25 ? 0xf2e7d5 : dx % 4 === 0 ? 0xcab99f : 0xe3d4bc;
        setPx(c, px, y, pleat);
      }
    }
    // Paint crisp 3-pixel botanical floral clusters & olive leaves on curtain fabric
    for (let fy = winY + 5; fy < 140; fy += 14) {
      const fx = isLeft ? cx0 + 4 + ((fy / 14) % 2) * 4 : cx0 + 5 + ((fy / 14) % 2) * 3;
      const isFlower = (fy / 14) % 2 === 0;
      if (isFlower) {
        setPx(c, fx, fy, 0xffc857);
        setPx(c, fx - 1, fy, 0xb8353b);
        setPx(c, fx + 1, fy, 0xb8353b);
        setPx(c, fx, fy - 1, 0xb8353b);
        setPx(c, fx, fy + 1, 0xb8353b);
        setPx(c, fx + 2, fy + 1, 0x4b7346);
      } else {
        setPx(c, fx, fy, 0x4b7346);
        setPx(c, fx + 1, fy, 0x5c8c52);
        setPx(c, fx, fy + 1, 0x3b5c37);
        setPx(c, fx + 1, fy - 1, 0x446d8c);
      }
    }
    const ty = 94;
    const tw = cw - 3;
    const tx = isLeft ? cx0 : cx0 + 3;
    rect(c, tx - 1, ty, tw + 2, 3, 0x9c2632);
    rect(c, tx, ty + 1, tw, 1, 0xd94e5a);
  };
  drawCurtain(winX - 13, 16, true);
  drawCurtain(winX + winW - 3, 16, false);

  // 6. TALL HANDCRAFTED OAK BOOKCASE (x=4..42, y=32..148)
  const bkX = 4;
  const bkY = 32;
  const bkW = 38;
  const bkH = 116;
  rect(c, bkX - 1, bkY - 1, bkW + 2, bkH + 1, 0x24140d);
  rect(c, bkX, bkY, bkW, bkH, 0x6b3e24);
  rect(c, bkX - 2, bkY - 3, bkW + 4, 4, 0x8c5533);
  rect(c, bkX - 2, bkY - 3, bkW + 4, 1, 0xb57548);
  const bookPalette = [0xb8353b, 0x2e6f52, 0x32588c, 0xd49635, 0x8c426e, 0xe8d9bc, 0x528240];
  for (let s = 0; s < 5; s++) {
    const sy = bkY + 4 + s * 21;
    rect(c, bkX + 3, sy, bkW - 6, 17, 0x2e1a11);
    rect(c, bkX + 2, sy + 17, bkW - 4, 3, 0x875130);
    rect(c, bkX + 2, sy + 17, bkW - 4, 1, 0xad6e45);
    let bx = bkX + 4;
    let bi = s * 7;
    while (bx < bkX + bkW - 7) {
      const bw = 3 + ((bi * 3) % 3);
      const bh = 10 + ((bi * 5) % 6);
      const bcol = bookPalette[bi % bookPalette.length];
      rect(c, bx, sy + 17 - bh, bw, bh, bcol);
      rect(c, bx, sy + 17 - bh, 1, bh, 0x1a100c);
      if (bh >= 12) setPx(c, bx + 1, sy + 17 - bh + 3, 0xffe07d);
      bx += bw + (bi % 4 === 0 ? 2 : 0);
      bi++;
    }
  }
  rect(c, bkX + 22, bkY - 9, 9, 6, 0xc25c3a);
  rect(c, bkX + 21, bkY - 10, 11, 2, 0xe07a52);
  circle(c, bkX + 26, bkY - 12, 4, 0x3b8c42);
  circle(c, bkX + 30, bkY - 11, 3.5, 0x54b352);
  for (const [vx, vy] of [
    [35, 24], [38, 28], [40, 34], [39, 41], [41, 47], [38, 53],
  ]) {
    circle(c, vx, vy, 2.2, vy % 2 === 0 ? 0x36853d : 0x58ba56);
    setPx(c, vx - 1, vy - 1, 0x8ee079);
  }

  // 7. COZY TERRACOTTA BRICK FIREPLACE HEARTH & CHIMNEY BREAST (x=154..212)
  const fpX = 154;
  const fpW = 58;
  rect(c, fpX + 4, 16, fpW - 8, 62, 0x361e16);
  rect(c, fpX + 5, 16, fpW - 10, 61, 0xc29263);
  for (let by = 18; by < 74; by += 6) {
    rect(c, fpX + 5, by, 5, 4, 0x9e513b);
    rect(c, fpX + fpW - 10, by + 3, 5, 4, 0x9e513b);
  }

  // Framed W1 Pine Forest Miniature above mantle
  const p1X = fpX + 12;
  const p1Y = 34;
  rect(c, p1X - 3, p1Y - 3, 36, 24, 0x2b170e);
  rect(c, p1X - 2, p1Y - 2, 34, 22, 0xc78f3c);
  rect(c, p1X - 1, p1Y - 1, 32, 20, 0x7a4b25);
  for (let dy = 0; dy < 18; dy++) {
    for (let dx = 0; dx < 30; dx++) {
      const si = (dy * 30 + dx) * 4;
      const hex = ((miniForestRaw[si] << 16) | (miniForestRaw[si + 1] << 8) | miniForestRaw[si + 2]) >>> 0;
      setPx(c, p1X + dx, p1Y + dy, hex);
    }
  }

  rect(c, fpX - 1, 76, fpW + 2, 72, 0x24130d);
  rect(c, fpX, 77, fpW, 71, 0x733526);
  for (let row = 0; row < 14; row++) {
    const by = 78 + row * 5;
    const off = (row % 2) * 5;
    for (let bx = fpX - 2 + off; bx < fpX + fpW; bx += 10) {
      const bCol = (row + bx) % 3 === 0 ? 0x9e4934 : 0x8c3e2b;
      rect(c, Math.max(fpX + 1, bx), by, Math.min(8, fpX + fpW - 1 - bx), 4, bCol);
      rect(c, Math.max(fpX + 1, bx), by, Math.min(8, fpX + fpW - 1 - bx), 1, 0xb85e46);
    }
  }
  rect(c, fpX - 4, 72, fpW + 8, 6, 0x26140c);
  rect(c, fpX - 3, 73, fpW + 6, 4, 0x875130);
  rect(c, fpX - 3, 73, fpW + 6, 1, 0xbd7c4d);
  rect(c, fpX + 5, 65, 3, 7, 0xd4a442);
  rect(c, fpX + 6, 61, 1, 4, 0xfff3d1);
  setPx(c, fpX + 6, 59, 0xffd84d);
  setPx(c, fpX + 6, 60, 0xff7b29);
  rect(c, fpX + fpW - 11, 66, 6, 6, 0x4b7fa8);
  rect(c, fpX + fpW - 5, 67, 2, 4, 0x4b7fa8);
  for (let gx = fpX; gx < fpX + fpW; gx += 3) {
    circle(c, gx, 78 + (gx % 2), 1.6, gx % 6 === 0 ? 0x2a6e3f : 0x1d4f2e);
    if (gx % 9 === 0) setPx(c, gx, 79, 0xff4d6d);
  }

  // Arched Dark Firebox + Warm Hearth Glow ONLY on surrounding bricks/hearth (NOT floating inside black cavity!)
  const fbX = fpX + 13;
  const fbY = 104;
  const fbW = 32;
  const fbH = 42;
  ditherGlow(
    c,
    fbX + 16,
    fbY + 26,
    30,
    0xffb84d,
    0.42,
    0.35,
    (px, py) => px >= fbX && px < fbX + fbW && py >= fbY && py < fbY + fbH,
  );
  rect(c, fbX - 2, fbY - 2, fbW + 4, fbH + 2, 0x3b1f17);
  rect(c, fbX, fbY, fbW, fbH, 0x140d14);
  rect(c, fbX + 5, fbY + 34, 22, 5, 0x4d2a18);
  rect(c, fbX + 7, fbY + 32, 18, 4, 0x6b3b22);
  rect(c, fbX + 6, fbY + 38, 20, 3, 0xff5924);
  for (const [fx, fy, fr] of [
    [fbX + 16, fbY + 26, 9],
    [fbX + 10, fbY + 29, 6],
    [fbX + 22, fbY + 29, 6],
    [fbX + 16, fbY + 19, 5],
  ]) {
    circle(c, fx, fy, fr, 0xe84824);
    circle(c, fx, fy + 1, fr * 0.72, 0xff9f2e);
    circle(c, fx, fy + 2, fr * 0.42, 0xfff3a1);
  }
  rect(c, fpX - 4, 145, fpW + 8, 5, 0x403847);
  rect(c, fpX - 3, 146, fpW + 6, 2, 0x6b6275);

  // 8. RIGHT ENTERTAINMENT & COZY SOFA NOOK
  // Framed W2 Autumn Painting
  const p2X = 230;
  const p2Y = 34;
  rect(c, p2X - 3, p2Y - 3, 34, 22, 0x2b170e);
  rect(c, p2X - 2, p2Y - 2, 32, 20, 0x8f5630);
  rect(c, p2X - 1, p2Y - 1, 30, 18, 0xc78f3c);
  for (let dy = 0; dy < 16; dy++) {
    for (let dx = 0; dx < 28; dx++) {
      const si = (dy * 28 + dx) * 4;
      const hex = ((miniAutumnRaw[si] << 16) | (miniAutumnRaw[si + 1] << 8) | miniAutumnRaw[si + 2]) >>> 0;
      setPx(c, p2X + dx, p2Y + dy, hex);
    }
  }

  // Cozy wall shelf & golden paw-crest tapestry centered toward x=320 so mirroring frames the grand sofa!
  rect(c, 274, 62, 46, 4, 0x2b170e);
  rect(c, 275, 63, 45, 2, 0x9c643c);
  // Potted succulent + stacked books on wall shelf
  rect(c, 280, 56, 6, 6, 0xc45e3b);
  circle(c, 283, 54, 3.2, 0x45a349);
  rect(c, 294, 58, 12, 4, 0xb8353b);
  rect(c, 296, 54, 9, 4, 0x32588c);
  // Warm oval portrait/crest frame spanning cleanly across seam at x=320
  rect(c, 304, 32, 16, 20, 0x2b170e);
  rect(c, 305, 33, 15, 18, 0xc78f3c);
  rect(c, 307, 35, 13, 14, 0x3c2538);
  circle(c, 316, 44, 3.2, 0xffe484);
  circle(c, 313, 39, 1.5, 0xffe484);
  circle(c, 318, 38, 1.5, 0xffe484);

  // Brass standing floor lamp (x=224) with gentle warm Bayer-blended glow
  const lmpX = 224;
  ditherGlow(c, lmpX, 82, 18, 0xffe89e, 0.45, 0.34);
  rect(c, lmpX - 1, 88, 2, 58, 0xb88939);
  rect(c, lmpX - 6, 145, 12, 3, 0x7a5722);
  rect(c, lmpX - 4, 143, 8, 2, 0xd4a448);
  for (let r = 0; r < 14; r++) {
    const hw = 5 + Math.floor(r * 0.45);
    rect(c, lmpX - hw - 1, 74 + r, hw * 2 + 2, 1, 0x2e1c14);
    rect(c, lmpX - hw, 74 + r, hw * 2, 1, r < 4 ? 0xffeeb5 : r < 10 ? 0xf5cc7a : 0xd9a14e);
  }

  // Vintage Oak TV Console & Crisp 16-bit Retro TV (x=240..278)
  const tvX = 240;
  const tvY = 100;
  rect(c, tvX - 3, tvY + 26, 40, 22, 0x26140c);
  rect(c, tvX - 2, tvY + 27, 38, 20, 0x6b3e24);
  rect(c, tvX - 2, tvY + 27, 38, 2, 0x9e633b);
  rect(c, tvX + 1, tvY + 31, 32, 6, 0x2b1812);
  rect(c, tvX + 4, tvY + 33, 14, 3, 0x454f6b);
  setPx(c, tvX + 16, tvY + 34, 0x56f09f);
  rect(c, tvX + 10, tvY + 23, 14, 4, 0x222738);
  rect(c, tvX, tvY, 34, 24, 0x1a1e2e);
  rect(c, tvX + 1, tvY + 1, 32, 22, 0x39435e);
  rect(c, tvX + 3, tvY + 3, 28, 18, 0x4bb4f5);
  rect(c, tvX + 3, tvY + 16, 28, 5, 0x38a842);
  rect(c, tvX + 3, tvY + 18, 28, 3, 0x7a4626);
  rect(c, tvX + 6, tvY + 6, 6, 2, 0xffffff);
  rect(c, tvX + 19, tvY + 5, 7, 2, 0xffffff);
  rect(c, tvX + 20, tvY + 11, 5, 5, 0x268232);
  rect(c, tvX + 11, tvY + 9, 4, 4, 0xffd84d);

  // GRAND SEAMLESS PLUSH OLIVE-TEAL SOFA extending cleanly to x=320 (mirrors into one grand cozy couch!)
  const sfX = 286;
  const sfY = 108;
  const sfW = W - sfX; // 34px half-sofa -> 68px full grand sofa when mirrored!
  rect(c, sfX, sfY, sfW, 36, 0x1b2429);
  rect(c, sfX + 2, sfY + 1, sfW - 2, 23, 0x39635d); // tall plush backrest
  rect(c, sfX + 3, sfY + 2, sfW - 3, 6, 0x4d8078); // soft velvet top highlight
  // Tufted sofa buttons
  setPx(c, sfX + 12, sfY + 11, 0x223b38);
  setPx(c, sfX + 26, sfY + 11, 0x223b38);
  // Cushioned seats + seam
  rect(c, sfX + 3, sfY + 22, sfW - 3, 12, 0x2e524d);
  rect(c, sfX + 4, sfY + 23, sfW - 4, 4, 0x4d8078);
  rect(c, sfX + 19, sfY + 22, 1, 12, 0x1f3835);
  // Rounded left armrest + wooden front leg
  rect(c, sfX - 3, sfY + 16, 7, 23, 0x24403c);
  rect(c, sfX - 2, sfY + 17, 5, 4, 0x4d8078);
  rect(c, sfX + 1, sfY + 39, 4, 9, 0x4d2d1b);
  // Cozy golden-crimson throw pillow resting in the sofa corner!
  rect(c, sfX + 6, sfY + 14, 11, 9, 0xc98a2e);
  rect(c, sfX + 7, sfY + 15, 9, 7, 0xf2c252);
  rect(c, sfX + 9, sfY + 17, 5, 3, 0xb8353b);

  // 9. Gentle Warm Fairy-Light Garland draped across ceiling beams (soft warm wire + golden bulbs)
  const fairyCols = [0xfff099, 0xffc857, 0xffe484];
  for (let x = 0; x < W; x++) {
    const span = x % 64;
    const wy = Math.round(16 + Math.sin((span / 64) * Math.PI) * 8);
    setPx(c, x, wy, 0x6b452c);
    if (span % 10 === 5) {
      const col = fairyCols[Math.floor(x / 10) % fairyCols.length];
      ditherGlow(c, x, wy + 1, 5, col, 0.45, 0.35);
      setPx(c, x, wy + 1, col);
      setPx(c, x, wy + 2, 0xffffff);
    }
  }

  // Subtle warm cozy dusk atmospheric pass (0.91 brightness) so playable foreground
  // platforms, Sõssu, Robo-Vacs & collectibles pop effortlessly over the rich living room!
  const leftBuf = await sharp(Buffer.from(c.data), {
    raw: { width: c.w, height: c.h, channels: 4 },
  })
    .modulate({ brightness: 0.91, saturation: 0.94 })
    .resize(1280, 720, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const rightBuf = await sharp(leftBuf).flop().png().toBuffer();

  await sharp({
    create: { width: 2560, height: 720, channels: 4, background: { r: 52, g: 32, b: 22, alpha: 1 } },
  })
    .composite([
      { input: leftBuf, left: 0, top: 0 },
      { input: rightBuf, left: 1280, top: 0 },
    ])
    .png()
    .toFile(path.join(OUT_DIR, 'bg', 'bg-living-room.png'));
}

/**
 * UNIFIED 16-BIT ILLUSTRATED STORY CARDS FOR WORLD 2 & WORLD 3 (560x315)
 * Matches the exact crisp 16-bit SNES illustrated storybook aesthetic of World 1 & World 4!
 */
export async function buildUnifiedStoryCards({ RAW_DIR, OUT_DIR }) {
  const W = 280;
  const H = 158;

  // --- A. World 2: Autumn Leaves Storybook Card (card-autumn-world.png) ---
  // Uses Real-Sõssu's lush high-craft portrait pose from sossu-char-sheet-v3-raw.jpg
  // nestled into golden sunset autumn woods with gnarled mossy stump, layered leafy carpet & tabby cat!
  const autumnBg = await sharp(path.join(RAW_DIR, 'bg-autumn-raw.jpg'))
    .resize(W, H, { fit: 'cover', position: 'center', kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const w2 = makeCanvas(W, H);
  w2.data.set(autumnBg);

  // Subtle warm golden sunset light beams from upper-right (matching W1's magical forest sunbeams!)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const rayVal = Math.sin((x + y * 0.92) * 0.13) * 0.5 + 0.5;
      if (x + (H - y) * 0.55 > 170 && rayVal > 0.58) {
        const strength = (x / W) * 0.25 * (1 - y / (H * 1.15));
        if (bayerPass(x, y, strength)) {
          blendPx(w2, x, y, 0xfff2a6, 0.34);
        }
      }
    }
  }

  // Organic layered autumn meadow floor & sunlit leaf-strewn woodland path
  for (let x = 0; x < W; x++) {
    const hillY = Math.round(118 + Math.sin(x * 0.022 + 0.4) * 5 + Math.cos(x * 0.055) * 2);
    for (let y = hillY; y < H; y++) {
      const d = y - hillY;
      const n = hash2d(x, y);
      let col = d < 4 ? 0xb54b1f : d < 12 ? 0x873d1e : d < 26 ? 0x6b321b : 0x542616;
      // Rich dappled fallen-leaf ground texture across the entire forest floor
      if (n > 0.78) col = d < 18 ? 0xe86b24 : 0xa84722;
      else if (n > 0.64) col = d < 15 ? 0xf7a82e : 0xc45e28;
      else if (n < 0.16) col = 0x421c12;
      else if (d > 14 && x > 56 && x < 224 && n > 0.5) col = 0x7d4526;
      setPx(w2, x, y, col);
    }
  }

  // Gnarled Organic Woodland Tree Stump on right (curved roots, bark grain, mossy patches & wood rings!)
  const stCx = 216;
  const stTop = 104;
  for (let y = stTop; y < 142; y++) {
    const t = (y - stTop) / 38;
    const halfW = Math.round(16 + t * t * 13);
    for (let dx = -halfW; dx <= halfW; dx++) {
      const px = stCx + dx;
      const edge = Math.abs(dx) >= halfW - 1;
      let col = edge ? 0x26130c : dx < -4 ? 0x7d4b2c : dx > 6 ? 0x452516 : 0x5e3620;
      if (!edge && (px + Math.floor(y / 3)) % 4 === 0) col = dx < 0 ? 0x945c38 : 0x4f2c1a;
      // Mossy tufts at stump base
      if (t > 0.78 && Math.abs(dx) > 7 && hash2d(px, y) > 0.45) col = 0x4e7a2e;
      setPx(w2, px, y, col);
    }
  }
  // Cut elliptical wood-grain top of stump
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -17; dx <= 17; dx++) {
      const d = (dx / 17) ** 2 + (dy / 4) ** 2;
      if (d <= 1) {
        let col = d > 0.8 ? 0x26130c : d > 0.6 ? 0xb5824c : d > 0.3 ? 0xd9a86c : 0xe8c18b;
        setPx(w2, stCx + dx, stTop + dy, col);
      }
    }
  }

  // High-craft Storybook Real-Sõssu pose extracted cleanly from sossu-char-sheet-v3-raw.jpg (crisp 16-bit detail!)
  const charMeta = await sharp(path.join(RAW_DIR, 'sossu-char-sheet-v3-raw.jpg'))
    .extract({ left: 472, top: 72, width: 382, height: 292 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cBuf = Buffer.from(charMeta.data);
  const cw = charMeta.info.width;
  const ch = charMeta.info.height;
  // Flood-fill navy background out of happyPant pose cleanly
  const isNavy = (idx) => {
    const r = cBuf[idx], g = cBuf[idx + 1], b = cBuf[idx + 2];
    return r < 52 && g < 68 && b > 42 && b < 120 && b - r >= 10 && b - g >= 6;
  };
  const vis = new Uint8Array(cw * ch);
  const q = new Int32Array(cw * ch);
  let qh = 0, qt = 0;
  const enq = (x, y) => {
    const p = y * cw + x;
    if (vis[p]) return;
    if (isNavy(p * 4)) {
      vis[p] = 1;
      cBuf[p * 4 + 3] = 0;
      q[qt++] = p;
    }
  };
  for (let x = 0; x < cw; x++) { enq(x, 0); enq(x, ch - 1); }
  for (let y = 0; y < ch; y++) { enq(0, y); enq(cw - 1, y); }
  while (qh < qt) {
    const p = q[qh++];
    const x = p % cw, y = (p - x) / cw;
    if (x > 0) enq(x - 1, y);
    if (x < cw - 1) enq(x + 1, y);
    if (y > 0) enq(x, y - 1);
    if (y < ch - 1) enq(x, y + 1);
  }
  const sossuStoryBuf = await sharp(cBuf, { raw: { width: cw, height: ch, channels: 4 } })
    .trim({ threshold: 20 })
    .resize(104, 86, { fit: 'inside', kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  // Reuse lush shaded leaf-pile sprites layered organically around Sõssu's paws!
  const leafPileBack = await sharp(path.join(OUT_DIR, 'props', 'leaf-pile.png'))
    .resize(68, 34, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const leafPileFront = await sharp(path.join(OUT_DIR, 'props', 'leaf-pile.png'))
    .resize(58, 28, { kernel: sharp.kernel.nearest })
    .flop()
    .png()
    .toBuffer();
  const catBuf = await sharp(path.join(OUT_DIR, 'sprites', 'enemy-cat-sheet.png'))
    .extract({ left: 0, top: 0, width: 88, height: 76 })
    .resize(56, 48, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const boneBuf = await sharp(path.join(OUT_DIR, 'items', 'bone.png'))
    .resize(24, 20, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();

  // Gentle golden glow behind floating bone + delicate leaf silhouettes drifting in breeze
  ditherGlow(w2, 166, 70, 18, 0xffe878, 0.55, 0.45);
  const breezeOverlay = makeCanvas(W, H);
  for (const [fx, fy, fcol] of [
    [34, 42, 0xe85a1c], [62, 26, 0xffb82e], [146, 34, 0xd93829],
    [186, 22, 0xffc845], [248, 46, 0xe85a1c], [122, 54, 0xffa62b],
    [24, 86, 0xd93829], [254, 82, 0xffc845],
  ]) {
    // Graceful angled autumn leaf silhouette (no chunky circle!)
    setPx(breezeOverlay, fx, fy, fcol);
    setPx(breezeOverlay, fx + 1, fy, fcol);
    setPx(breezeOverlay, fx + 1, fy + 1, fcol);
    setPx(breezeOverlay, fx + 2, fy + 1, 0xffe07d);
    setPx(breezeOverlay, fx - 1, fy - 1, 0x5c2014);
  }

  const w2Composed = await sharp(Buffer.from(w2.data), { raw: { width: W, height: H, channels: 4 } })
    .composite([
      { input: leafPileBack, left: 44, top: 108 },
      { input: leafPileBack, left: 96, top: 112 },
      { input: sossuStoryBuf, left: 52, top: 50 },
      { input: leafPileFront, left: 66, top: 120 },
      { input: leafPileFront, left: 12, top: 124 },
      { input: catBuf, left: 186, top: 60 },
      { input: boneBuf, left: 154, top: 60 },
      {
        input: await sharp(Buffer.from(breezeOverlay.data), { raw: { width: W, height: H, channels: 4 } })
          .png()
          .toBuffer(),
        left: 0,
        top: 0,
      },
    ])
    .png({ palette: true, colours: 64, dither: 0.14 })
    .toBuffer();

  await sharp(w2Composed)
    .resize(560, 315, { kernel: sharp.kernel.nearest })
    .png()
    .toFile(path.join(OUT_DIR, 'story', 'card-autumn-world.png'));

  // --- B. World 3: Living Room Showdown Storybook Card (card-living-room.png) ---
  // Clean 16-bit SNES pixel quantization (224x126 -> 48 crisp colors, ZERO gritty Sobel noise!)
  // keeping Sõssu's adorable face, golden eyebrows, floral curtains, peeking tabby cat + gliding Robo-Vac!
  const roboMini = await sharp(path.join(OUT_DIR, 'sprites', 'enemy-robovac.png'))
    .resize(36, 27, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();

  const w3Small = await sharp(path.join(RAW_DIR, 'card-pink-heart-raw.jpg'))
    .resize(224, 126, { fit: 'cover', position: 'center', kernel: sharp.kernel.lanczos3 })
    .modulate({ saturation: 1.15, brightness: 1.02 })
    .composite([{ input: roboMini, left: 36, top: 90 }])
    .png({ palette: true, colours: 48, dither: 0.16 })
    .toBuffer();

  await sharp(w3Small)
    .resize(560, 315, { kernel: sharp.kernel.nearest })
    .png()
    .toFile(path.join(OUT_DIR, 'story', 'card-living-room.png'));
}
