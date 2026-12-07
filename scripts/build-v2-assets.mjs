import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {
  buildMasterLivingRoomBackdrop,
  buildMasterWinterBackdrop,
  buildUnifiedStoryCards,
} from './build-backdrops-v2.mjs';
import {
  buildUpgradedPropsAndItems,
  buildUpgradedSpritesAndBosses,
  buildUpgradedTiles,
} from './build-sprites-and-tiles-v2.mjs';

function createCanvas(w, h) {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

function hexToRgba(hex, alpha = 255) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255, alpha];
}

function setPx(c, x, y, hex, alpha = 255) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= c.w || iy >= c.h) return;
  const [r, g, b, a] = hexToRgba(hex, alpha);
  const idx = (iy * c.w + ix) * 4;
  if (a >= 255 || c.data[idx + 3] === 0) {
    c.data[idx] = r;
    c.data[idx + 1] = g;
    c.data[idx + 2] = b;
    c.data[idx + 3] = a;
    return;
  }
  const sa = a / 255;
  const da = c.data[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  c.data[idx] = Math.round((r * sa + c.data[idx] * da * (1 - sa)) / outA);
  c.data[idx + 1] = Math.round((g * sa + c.data[idx + 1] * da * (1 - sa)) / outA);
  c.data[idx + 2] = Math.round((b * sa + c.data[idx + 2] * da * (1 - sa)) / outA);
  c.data[idx + 3] = Math.round(outA * 255);
}

function fillRect(c, x, y, w, h, hex, alpha = 255) {
  for (let py = Math.floor(y); py < Math.floor(y + h); py++) {
    for (let px = Math.floor(x); px < Math.floor(x + w); px++) {
      setPx(c, px, py, hex, alpha);
    }
  }
}

function fillCircle(c, cx, cy, r, hex, alpha = 255) {
  const r2 = r * r;
  for (let py = Math.floor(cy - r); py <= Math.ceil(cy + r); py++) {
    for (let px = Math.floor(cx - r); px <= Math.ceil(cx + r); px++) {
      const dx = px - cx;
      const dy = py - cy;
      if (dx * dx + dy * dy <= r2) {
        setPx(c, px, py, hex, alpha);
      }
    }
  }
}

function fillEllipse(c, cx, cy, rx, ry, hex, alpha = 255) {
  for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) {
    for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) {
      const dx = (px - cx) / rx;
      const dy = (py - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        setPx(c, px, py, hex, alpha);
      }
    }
  }
}

function drawLine(c, x0, y0, x1, y1, hex, thickness = 1, alpha = 255) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t;
    if (thickness <= 1) setPx(c, px, py, hex, alpha);
    else fillCircle(c, px, py, thickness / 2, hex, alpha);
  }
}

async function saveCanvas2x(c, filePath) {
  await sharp(Buffer.from(c.data), { raw: { width: c.w, height: c.h, channels: 4 } })
    .resize(c.w * 2, c.h * 2, { kernel: sharp.kernel.nearest })
    .png()
    .toFile(filePath);
}

async function saveStrip2x(frames, filePath) {
  const fw = frames[0].w;
  const fh = frames[0].h;
  const strip = createCanvas(fw * frames.length, fh);
  for (let f = 0; f < frames.length; f++) {
    const src = frames[f].data;
    for (let y = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++) {
        const sIdx = (y * fw + x) * 4;
        const dIdx = (y * strip.w + (f * fw + x)) * 4;
        strip.data[dIdx] = src[sIdx];
        strip.data[dIdx + 1] = src[sIdx + 1];
        strip.data[dIdx + 2] = src[sIdx + 2];
        strip.data[dIdx + 3] = src[sIdx + 3];
      }
    }
  }
  await saveCanvas2x(strip, filePath);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function paintDotRaw(buf, w, h, cx, cy, r, hex) {
  const cr = (hex >> 16) & 255;
  const cg = (hex >> 8) & 255;
  const cb = hex & 255;
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    if (y < 0 || y >= h) continue;
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 0 || x >= w) continue;
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        const i = (y * w + x) * 4;
        buf[i] = cr;
        buf[i + 1] = cg;
        buf[i + 2] = cb;
        buf[i + 3] = 255;
      }
    }
  }
}

async function buildInverseSheetFromBuffer({
  baseRawBuf,
  frameW,
  frameH,
  outPath,
  frameCount = 4,
  sampleSourceCoord,
  overlayFrame,
}) {
  const sheetBuf = Buffer.alloc(frameW * frameCount * frameH * 4);
  for (let f = 0; f < frameCount; f++) {
    const dst = Buffer.alloc(frameW * frameH * 4);
    for (let dy = 0; dy < frameH; dy++) {
      for (let dx = 0; dx < frameW; dx++) {
        const [sx, sy] = sampleSourceCoord(dx, dy, frameW, frameH, f);
        const ix = Math.round(sx);
        const iy = Math.round(sy);
        if (ix < 0 || iy < 0 || ix >= frameW || iy >= frameH) continue;
        const si = (iy * frameW + ix) * 4;
        if (baseRawBuf[si + 3] < 40) continue;
        const di = (dy * frameW + dx) * 4;
        dst[di] = baseRawBuf[si];
        dst[di + 1] = baseRawBuf[si + 1];
        dst[di + 2] = baseRawBuf[si + 2];
        dst[di + 3] = baseRawBuf[si + 3];
      }
    }
    if (overlayFrame) overlayFrame(dst, frameW, frameH, f);
    for (let y = 0; y < frameH; y++) {
      const srcStart = y * frameW * 4;
      const dstStart = (y * frameW * frameCount + f * frameW) * 4;
      dst.copy(sheetBuf, dstStart, srcStart, srcStart + frameW * 4);
    }
  }
  await sharp(sheetBuf, {
    raw: { width: frameW * frameCount, height: frameH, channels: 4 },
  })
    .png()
    .toFile(outPath);
}

/**
 * Flood-fill removes deep-navy (#141b38) background, grid dots, and soft blue-tinted ground
 * shadow from our approved 6-pose Real-Sõssu character reference sheet while keeping Sõssu's
 * charcoal outlines and white/tan/smoky fur razor-sharp!
 */
async function extractNavyCell({ srcPath, left, top, width, height }) {
  const { data, info } = await sharp(srcPath)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const buf = Buffer.from(data);

  const isNavyBg = (r, g, b) => {
    // Tightly match ONLY the sheet's deep navy background (~21,30,59), faint grid dots (~36,48,86),
    // and ground shadow ellipse (~14,22,45) — NEVER match Sõssu's dark black/charcoal outline (#0c0e14)!
    const nearBg =
      r >= 10 &&
      r <= 46 &&
      g >= 18 &&
      g <= 56 &&
      b >= 40 &&
      b <= 96 &&
      b - r >= 22 &&
      b - g >= 16;
    return nearBg;
  };

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let qHead = 0;
  let qTail = 0;
  const push = (x, y) => {
    const p = y * w + x;
    if (visited[p]) return;
    const i = p * 4;
    if (isNavyBg(buf[i], buf[i + 1], buf[i + 2])) {
      visited[p] = 1;
      buf[i + 3] = 0;
      queue[qTail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (qHead < qTail) {
    const p = queue[qHead++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Also gently clear dark-navy ground shadow ellipse right beneath paws (near bottom of cell)
  // AND remove tiny isolated background grid specks (< 18 connected pixels)
  const compVisited = new Uint8Array(w * h);
  const compQueue = new Int32Array(w * h);
  const compPixels = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (compVisited[start] || buf[start * 4 + 3] === 0) continue;
      let head = 0;
      let tail = 0;
      compVisited[start] = 1;
      compQueue[tail++] = start;
      compPixels.length = 0;
      while (head < tail) {
        const p = compQueue[head++];
        compPixels.push(p);
        const cx = p % w;
        const cy = (p - cx) / w;
        if (cx > 0 && !compVisited[p - 1] && buf[(p - 1) * 4 + 3] > 0) {
          compVisited[p - 1] = 1;
          compQueue[tail++] = p - 1;
        }
        if (cx < w - 1 && !compVisited[p + 1] && buf[(p + 1) * 4 + 3] > 0) {
          compVisited[p + 1] = 1;
          compQueue[tail++] = p + 1;
        }
        if (cy > 0 && !compVisited[p - w] && buf[(p - w) * 4 + 3] > 0) {
          compVisited[p - w] = 1;
          compQueue[tail++] = p - w;
        }
        if (cy < h - 1 && !compVisited[p + w] && buf[(p + w) * 4 + 3] > 0) {
          compVisited[p + w] = 1;
          compQueue[tail++] = p + w;
        }
      }
      // Drop tiny stray dots, grid marks, or floating text slivers (< 160px unless near speed streaks in Zoomies)
      if (compPixels.length < 36) {
        for (const p of compPixels) buf[p * 4 + 3] = 0;
      }
    }
  }

  // Only clean 1px navy fringe strictly touching already-transparent background pixels
  const fringeClear = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      if (buf[i + 3] === 0) continue;
      const hasTransNeighbor =
        buf[i - 4 + 3] === 0 ||
        buf[i + 4 + 3] === 0 ||
        buf[i - w * 4 + 3] === 0 ||
        buf[i + w * 4 + 3] === 0;
      if (!hasTransNeighbor) continue;
      const r = buf[i];
      const g = buf[i + 1];
      const b = buf[i + 2];
      if (b - r >= 18 && b - g >= 12 && r < 52 && b > 38 && b < 102) {
        fringeClear.push(i);
      }
    }
  }
  for (const i of fringeClear) buf[i + 3] = 0;

  // Trim to opaque bounding box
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

  const tw = Math.max(1, maxX - minX + 1);
  const th = Math.max(1, maxY - minY + 1);
  const trimmed = await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: minX, top: minY, width: tw, height: th })
    .png()
    .toBuffer();

  return { png: trimmed, width: tw, height: th };
}

/**
 * Flood-fill removes pure #FF00FF magenta background + magenta fringe from a 2x2 cell.
 */
async function extractMagentaCell({ srcPath, left, top, width, height }) {
  const { data, info } = await sharp(srcPath)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const buf = Buffer.from(data);

  const isMagenta = (r, g, b) => r > 140 && b > 140 && g < 130 && r - g > 45 && b - g > 45;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let qHead = 0;
  let qTail = 0;
  const push = (x, y) => {
    const p = y * w + x;
    if (visited[p]) return;
    const i = p * 4;
    if (isMagenta(buf[i], buf[i + 1], buf[i + 2])) {
      visited[p] = 1;
      buf[i + 3] = 0;
      queue[qTail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (qHead < qTail) {
    const p = queue[qHead++];
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }

  // Clear enclosed magenta between legs/paws + despill 2 passes
  for (let i = 0; i < buf.length; i += 4) {
    if (buf[i + 3] === 0) continue;
    const r = buf[i];
    const g = buf[i + 1];
    const b = buf[i + 2];
    if (r > 150 && b > 150 && g < 110 && r - g > 65 && b - g > 65) {
      buf[i + 3] = 0;
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    const toClear = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        if (buf[i + 3] === 0) continue;
        const nearTrans =
          buf[i - 4 + 3] === 0 ||
          buf[i + 4 + 3] === 0 ||
          buf[i - w * 4 + 3] === 0 ||
          buf[i + w * 4 + 3] === 0;
        if (!nearTrans) continue;
        const r = buf[i];
        const g = buf[i + 1];
        const b = buf[i + 2];
        const mag = Math.min(r, b) - g;
        if (mag > 16) {
          if (r > 95 && b > 95 && mag > 38) toClear.push(i);
          else {
            const cap = Math.min(r, b, g + 8);
            buf[i] = Math.min(r, cap);
            buf[i + 2] = Math.min(b, cap);
          }
        }
      }
    }
    for (const i of toClear) buf[i + 3] = 0;
  }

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
  const tw = Math.max(1, maxX - minX + 1);
  const th = Math.max(1, maxY - minY + 1);
  const trimmed = await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: minX, top: minY, width: tw, height: th })
    .png()
    .toBuffer();

  return { png: trimmed, width: tw, height: th };
}

/**
 * Places a trimmed PNG into a clean 128x116 bottom-aligned frame at an exact scale.
 */
async function placeInFrame({ png, width, height, scale, frameW = 128, frameH = 116, yOffset = 0, angle = 0 }) {
  let work = sharp(png);
  if (angle !== 0) {
    work = work.rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
  }
  const rotMeta = await work.png().toBuffer({ resolveWithObject: true });
  const rw = Math.min(frameW - 4, Math.max(1, Math.round(rotMeta.info.width * scale)));
  const rh = Math.min(frameH - 4, Math.max(1, Math.round(rotMeta.info.height * scale)));
  const resized = await sharp(rotMeta.data)
    .resize(rw, rh, { fit: 'inside', kernel: sharp.kernel.nearest })
    .png()
    .toBuffer({ resolveWithObject: true });

  const actualW = resized.info.width;
  const actualH = resized.info.height;
  const left = Math.round((frameW - actualW) / 2);
  const top = Math.max(2, Math.min(frameH - actualH - 2, frameH - actualH - 2 + yOffset));

  return sharp({
    create: {
      width: frameW,
      height: frameH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resized.data, left, top }])
    .png()
    .toBuffer();
}

async function stitchHorizontal(frameBuffers, frameW, frameH, outPath) {
  const composites = frameBuffers.map((input, idx) => ({
    input,
    left: idx * frameW,
    top: 0,
  }));
  await sharp({
    create: {
      width: frameW * frameBuffers.length,
      height: frameH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toFile(outPath);
}

async function buildAuthenticRealSossuSprites({ RAW_DIR, OUT_DIR }) {
  const charSheet = path.join(RAW_DIR, 'sossu-char-sheet-v3-raw.jpg');
  const runSheet = path.join(RAW_DIR, 'sossu-run-v2-raw.jpg');
  const spritesDir = path.join(OUT_DIR, 'sprites');
  const FW = 128;
  const FH = 116;

  // Extract all 6 approved Real-Sõssu poses from the character reference sheet
  // (Tight vertical crop above the text labels AND trimming any stray right-edge streak from neighbor cell)
  const alertStand = await extractNavyCell({ srcPath: charSheet, left: 12, top: 72, width: 440, height: 292 });
  const happyPant = await extractNavyCell({ srcPath: charSheet, left: 472, top: 72, width: 382, height: 292 });
  const zoomiesDash = await extractNavyCell({ srcPath: charSheet, left: 868, top: 72, width: 496, height: 292 });
  const proudSit = await extractNavyCell({ srcPath: charSheet, left: 16, top: 416, width: 432, height: 294 });
  const royalLounge = await extractNavyCell({ srcPath: charSheet, left: 462, top: 416, width: 468, height: 294 });
  const heartTreasure = await extractNavyCell({ srcPath: charSheet, left: 944, top: 416, width: 416, height: 294 });

  // Extract the 3 anatomically perfect Real-Sõssu gallop frames from the 2x2 run sheet (skipping bottom-right 6-leg frame)
  const runLeap = await extractMagentaCell({ srcPath: runSheet, left: 10, top: 40, width: 640, height: 340 });
  const runTuck = await extractMagentaCell({ srcPath: runSheet, left: 680, top: 40, width: 686, height: 340 });
  const runTouch = await extractMagentaCell({ srcPath: runSheet, left: 10, top: 390, width: 650, height: 360 });

  // Unified sleek Real-Sõssu proportions across EVERY single pose (matching her nimble running/jumping size!):
  // Stand/Pant/Sit/Lounge/Sleep/Run/Jump/Land all share identical head & body volume!
  const CHAR_SCALE = 0.218;
  const RUN_SCALE = 0.218;

  // 1. Real-Sõssu 4-frame Run / Gallop Sheet
  const fRun0 = await placeInFrame({ ...runLeap, scale: RUN_SCALE, yOffset: -2 });
  const fRun1 = await placeInFrame({ ...runTuck, scale: RUN_SCALE, yOffset: -5 });
  const fRun2 = await placeInFrame({ ...runTouch, scale: RUN_SCALE, yOffset: 0 });
  const fRun3 = await placeInFrame({ ...runTuck, scale: RUN_SCALE, yOffset: -1, angle: -4 });
  await stitchHorizontal([fRun0, fRun1, fRun2, fRun3], FW, FH, path.join(spritesDir, 'sossu-run-sheet.png'));

  // 2. Real-Sõssu 4-frame Action Sheet (Alert Stand, Happy Pant, Zoomies Dash, Boof Bark!)
  const fStand = await placeInFrame({ ...alertStand, scale: CHAR_SCALE });
  const fPant = await placeInFrame({ ...happyPant, scale: CHAR_SCALE });
  const fZoom = await placeInFrame({ ...zoomiesDash, scale: 0.214, yOffset: -3 });
  const fBoof = await placeInFrame({ ...happyPant, scale: CHAR_SCALE, angle: 7, yOffset: 1 });
  await stitchHorizontal([fStand, fPant, fZoom, fBoof], FW, FH, path.join(spritesDir, 'sossu-action-sheet.png'));

  // 3. Authentic Real-Sõssu Curled Sleep Pose (re-colored from curled base to match her real coat:
  // deep jet-black fur, smoky silver-grey feathered tail, warm golden-tan eyebrow pips & cheeks, uniform size!)
  const rawSleepBase = await sharp(path.join(spritesDir, 'sossu-states-sheet.png'))
    .extract({ left: FW, top: 0, width: FW, height: FH })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Trim rawSleepBase and re-color to match Real-Sõssu's darker coat, smoky tail & golden eyebrows
  const sBuf = Buffer.from(rawSleepBase.data);
  let sMinX = FW;
  let sMinY = FH;
  let sMaxX = -1;
  let sMaxY = -1;
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      if (sBuf[(y * FW + x) * 4 + 3] > 20) {
        if (x < sMinX) sMinX = x;
        if (x > sMaxX) sMaxX = x;
        if (y < sMinY) sMinY = y;
        if (y > sMaxY) sMaxY = y;
      }
    }
  }
  const sSpanX = Math.max(1, sMaxX - sMinX);
  const sSpanY = Math.max(1, sMaxY - sMinY);
  for (let y = sMinY; y <= sMaxY; y++) {
    for (let x = sMinX; x <= sMaxX; x++) {
      const i = (y * FW + x) * 4;
      if (sBuf[i + 3] < 20) continue;
      let r = sBuf[i];
      let g = sBuf[i + 1];
      let b = sBuf[i + 2];
      const nx = (x - sMinX) / sSpanX;
      const ny = (y - sMinY) / sSpanY;
      const isWarmTan = r > b + 28 && r > 110;
      const isBrightWhite = r > 185 && g > 185 && b > 185;
      const isDarkCoat = !isWarmTan && !isBrightWhite && r < 115 && g < 120 && b < 135;

      if (isDarkCoat) {
        // Deepen lighter slate coat to Real-Sõssu's glossy jet-black / deep charcoal
        r = Math.round(r * 0.58);
        g = Math.round(g * 0.6);
        b = Math.round(b * 0.66);
      } else if (isBrightWhite && nx < 0.52 && ny > 0.45) {
        // Replace bright pure-white tail tip on left with Real-Sõssu's smoky silver-grey plume tail!
        r = Math.round(r * 0.56);
        g = Math.round(g * 0.6);
        b = Math.round(b * 0.68);
      } else if (isBrightWhite && ny < 0.48 && nx > 0.44 && nx < 0.68) {
        // Soften oversized collar ring on top of neck to match Real-Sõssu's small white nape patch + black mane
        if (nx > 0.52) {
          r = Math.round(r * 0.16);
          g = Math.round(g * 0.18);
          b = Math.round(b * 0.24);
        }
      } else if (isWarmTan) {
        // Richer warm golden-apricot tan matching Real-Sõssu's cheeks
        r = Math.min(255, Math.round(r * 1.06));
        g = Math.min(255, Math.round(g * 1.02));
        b = Math.round(b * 0.88);
      }
      sBuf[i] = r;
      sBuf[i + 1] = g;
      sBuf[i + 2] = b;
    }
  }
  // Paint Sõssu's signature golden-tan eyebrow pips right above her closed sleeping eyes!
  const brow1X = Math.round(sMinX + sSpanX * 0.72);
  const brow1Y = Math.round(sMinY + sSpanY * 0.42);
  const brow2X = Math.round(sMinX + sSpanX * 0.84);
  const brow2Y = Math.round(sMinY + sSpanY * 0.44);
  paintDotRaw(sBuf, FW, FH, brow1X, brow1Y, 2.2, 0xe8a445);
  paintDotRaw(sBuf, FW, FH, brow1X, brow1Y - 0.5, 1.1, 0xffc86b);
  paintDotRaw(sBuf, FW, FH, brow2X, brow2Y, 2.1, 0xe8a445);
  paintDotRaw(sBuf, FW, FH, brow2X, brow2Y - 0.5, 1.0, 0xffc86b);

  const trimmedSleep = await sharp(sBuf, { raw: { width: FW, height: FH, channels: 4 } })
    .extract({ left: sMinX, top: sMinY, width: sSpanX + 1, height: sSpanY + 1 })
    .png()
    .toBuffer();
  const fSleep = await placeInFrame({
    png: trimmedSleep,
    width: sSpanX + 1,
    height: sSpanY + 1,
    scale: 0.8,
  });

  // 4. Real-Sõssu States Sheet (Proud Sit, Authentic Curled Sleep, Upward Jump, Downward Land)
  const fSit = await placeInFrame({ ...proudSit, scale: CHAR_SCALE });
  const fJumpUp = await placeInFrame({ ...runLeap, scale: RUN_SCALE, angle: -22, yOffset: -6 });
  const fFallDown = await placeInFrame({ ...runTouch, scale: RUN_SCALE, angle: 16, yOffset: -2 });
  await stitchHorizontal(
    [fSit, fSleep, fJumpUp, fFallDown],
    FW,
    FH,
    path.join(spritesDir, 'sossu-states-sheet.png'),
  );

  // 5. Real-Sõssu Animated Curled Sleep Sheet (4-frame peaceful breathing in & out, matching Real-Sõssu colors!)
  const sleepRaw = (await sharp(fSleep).ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  await buildInverseSheetFromBuffer({
    baseRawBuf: sleepRaw,
    frameW: FW,
    frameH: FH,
    outPath: path.join(spritesDir, 'sossu-sleep-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const breathAmount = [0, 1.6, 2.8, 1.4][f];
      const backMask =
        (1 - smoothstep(h * 0.76, h * 0.94, dy)) *
        smoothstep(w * 0.2, w * 0.38, dx) *
        (1 - smoothstep(w * 0.62, w * 0.8, dx));
      const tailBreathMask =
        (1 - smoothstep(w * 0.36, w * 0.54, dx)) * smoothstep(h * 0.7, h * 0.88, dy);
      return [dx, dy + backMask * breathAmount + tailBreathMask * (breathAmount * 0.35)];
    },
  });

  // 6. Real-Sõssu Animated Proud Sit (4 frames: wagging smoky plume tail + gentle breathing + happy pink tongue!)
  const sitRaw = (await sharp(fSit).ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  await buildInverseSheetFromBuffer({
    baseRawBuf: sitRaw,
    frameW: FW,
    frameH: FH,
    outPath: path.join(spritesDir, 'sossu-sit-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const phase = (f * Math.PI) / 2;
      const tailMask = (1 - smoothstep(w * 0.32, w * 0.45, dx)) * smoothstep(h * 0.72, h * 0.88, dy);
      const chestMask = smoothstep(w * 0.45, w * 0.62, dx) * (1 - smoothstep(h * 0.76, h * 0.92, dy));
      const wagX = tailMask * Math.sin(phase) * 3.8;
      const wagY = tailMask * Math.abs(Math.sin(phase)) * 2.5;
      const breathY = chestMask * Math.sin(phase) * 1.2;
      return [dx - wagX, dy + wagY - breathY];
    },
    overlayFrame: (dst, w, h, f) => {
      if (f === 1 || f === 2) {
        // Locate Sõssu's snout strictly in the upper head band (48%..62% height in sleek scale!)
        let noseX = 0;
        let noseY = Math.round(h * 0.56);
        for (let y = Math.round(h * 0.48); y < Math.round(h * 0.62); y++) {
          for (let x = Math.round(w * 0.54); x < w - 2; x++) {
            if (dst[(y * w + x) * 4 + 3] > 200 && x > noseX) {
              noseX = x;
              noseY = y;
            }
          }
        }
        const tx = noseX - 3;
        const ty = noseY + (f === 2 ? 3.5 : 2.5);
        paintDotRaw(dst, w, h, tx, ty, 2.4, 0x171a26);
        paintDotRaw(dst, w, h, tx, ty, 1.6, 0xff6b8b);
        paintDotRaw(dst, w, h, tx + 0.3, ty - 0.3, 0.7, 0xffb3c6);
      }
    },
  });

  // 7. Real-Sõssu Animated Royal Crossed-Paws Lounge (4 frames: serene breathing & plume tail sway!)
  const fLounge = await placeInFrame({ ...royalLounge, scale: CHAR_SCALE });
  const loungeRaw = (await sharp(fLounge).ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  await buildInverseSheetFromBuffer({
    baseRawBuf: loungeRaw,
    frameW: FW,
    frameH: FH,
    outPath: path.join(spritesDir, 'sossu-lounge-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const breath = [0, 1.2, 2.0, 1.0][f];
      const backMask =
        (1 - smoothstep(h * 0.78, h * 0.94, dy)) *
        smoothstep(w * 0.28, w * 0.48, dx) *
        (1 - smoothstep(w * 0.68, w * 0.88, dx));
      const tailSway =
        (1 - smoothstep(w * 0.28, w * 0.4, dx)) * smoothstep(h * 0.62, h * 0.88, dy) * [0, 1.8, 0, -1.8][f];
      return [dx - tailSway, dy + backMask * breath];
    },
  });

  // 8. Real-Sõssu Heart Treasure Celebration Sprite (for World Clear card — keep crisp 0.275 scale!)
  const fHeart = await placeInFrame({ ...heartTreasure, scale: 0.275 });
  await sharp(fHeart).png().toFile(path.join(spritesDir, 'sossu-heart-victory.png'));
}

async function buildNewTitleAndStoryCards({ RAW_DIR, OUT_DIR }) {
  // 1. Main Hero Title Screen Key Art (1376x768)
  await sharp(path.join(RAW_DIR, 'title-hero-raw.jpg'))
    .png()
    .toFile(path.join(OUT_DIR, 'bg', 'title-hero.png'));

  // 2. Widescreen 16:9 HD Pixel-Art Story Cards (560x315 — crisp uniform pixel grid across ALL worlds!)
  const storyCards = [
    ['card-forest-log-raw.jpg', 'card-pine-forest.png', false],
    ['card-pink-heart-raw.jpg', 'card-living-room.png', true], // Extra crisp pixel-art quantization!
    ['card-winter-raw.jpg', 'card-winter-christmas.png', false],
    ['card-courtyard-raw.jpg', 'card-courtyard.png', false],
    ['card-nordic-bog-raw.jpg', 'card-nordic-bog.png', false],
  ];
  for (const [src, dst, heavyPixelize] of storyCards) {
    if (heavyPixelize) {
      // Quantize World 3 card onto a crisp 16-bit 186x105 pixel grid -> nearest-neighbor 3x to 560x315!
      const smallQuant = await sharp(path.join(RAW_DIR, src))
        .resize(186, 105, { fit: 'cover', position: 'center', kernel: sharp.kernel.lanczos3 })
        .modulate({ saturation: 1.12 })
        .png({ palette: true, colours: 44, dither: 0.18 })
        .toBuffer();
      await sharp(smallQuant)
        .resize(560, 315, { kernel: sharp.kernel.nearest })
        .png()
        .toFile(path.join(OUT_DIR, 'story', dst));
    } else {
      const smallCrisp = await sharp(path.join(RAW_DIR, src))
        .resize(280, 158, { fit: 'cover', position: 'center', kernel: sharp.kernel.lanczos3 })
        .png()
        .toBuffer();
      await sharp(smallCrisp)
        .resize(560, 315, { kernel: sharp.kernel.nearest })
        .png()
        .toFile(path.join(OUT_DIR, 'story', dst));
    }
  }

  // 2b. Consistent 16:9 Widescreen Pixel-Art World 2 Story Card (card-autumn-world.png, 560x315)!
  // Composes our crisp autumn forest backdrop + golden grass + swirling leaf piles + Real-Sõssu + Tabby Cat!
  const autumnBgSmall = await sharp(path.join(OUT_DIR, 'bg', 'bg-autumn.png'))
    .extract({ left: 0, top: 0, width: 1280, height: 720 })
    .resize(280, 158, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const autumnTile = await sharp(path.join(OUT_DIR, 'tiles', 'tile-autumn-top.png'))
    .resize(28, 28, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const leafPileImg = await sharp(path.join(OUT_DIR, 'props', 'leaf-pile.png'))
    .resize(62, 34, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const sossuHappy = await sharp(path.join(OUT_DIR, 'sprites', 'sossu-action-sheet.png'))
    .extract({ left: 128, top: 0, width: 128, height: 116 })
    .resize(110, 100, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const tabbyCat = await sharp(path.join(OUT_DIR, 'sprites', 'enemy-cat-sheet.png'))
    .extract({ left: 0, top: 0, width: 88, height: 76 })
    .resize(52, 45, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const leafSmall = await sharp(path.join(OUT_DIR, 'ui', 'particle-leaf.png'))
    .resize(12, 12, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const boneSmall = await sharp(path.join(OUT_DIR, 'items', 'bone-sheet.png'))
    .extract({ left: 0, top: 0, width: 48, height: 40 })
    .resize(24, 20, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();

  const w2Comps = [];
  for (let x = 0; x < 280; x += 28) {
    w2Comps.push({ input: autumnTile, left: x, top: 132 });
  }
  w2Comps.push(
    { input: leafPileImg, left: 66, top: 106 },
    { input: leafPileImg, left: 116, top: 108 },
    { input: sossuHappy, left: 74, top: 38 },
    { input: leafPileImg, left: 90, top: 112 },
    { input: tabbyCat, left: 204, top: 90 },
    { input: boneSmall, left: 172, top: 56 },
    { input: leafSmall, left: 42, top: 34 },
    { input: leafSmall, left: 162, top: 24 },
    { input: leafSmall, left: 226, top: 44 },
    { input: leafSmall, left: 118, top: 18 },
    { input: leafSmall, left: 24, top: 76 },
  );
  const w2Small = await sharp(autumnBgSmall).composite(w2Comps).png().toBuffer();
  await sharp(w2Small)
    .resize(560, 315, { kernel: sharp.kernel.nearest })
    .png()
    .toFile(path.join(OUT_DIR, 'story', 'card-autumn-world.png'));

  // 3. Upgrade Sõssu's 96x96 HUD Portrait using her authentic real-photo pixel art face!
  const courtyardPath = path.join(RAW_DIR, 'card-courtyard-raw.jpg');
  const face = await sharp(courtyardPath)
    .extract({ left: 382, top: 215, width: 255, height: 255 })
    .resize(84, 84, { kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  const frameSvg = Buffer.from(
    `<svg width="96" height="96" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="96" height="96" rx="10" fill="#141b38"/>
      <rect x="3" y="3" width="90" height="90" rx="8" fill="none" stroke="#e8f0ff" stroke-width="4"/>
    </svg>`,
  );
  await sharp(frameSvg)
    .composite([{ input: face, left: 6, top: 6 }])
    .png()
    .toFile(path.join(OUT_DIR, 'ui', 'portrait-sossu.png'));
}

async function buildWinterBackdrop({ OUT_DIR }) {
  // Crisp 2x HD pixel-art 640x360 -> 1280x720 Nordic Aurora Twilight sky + snowy pines, mirrored to 2560x720!
  const c = createCanvas(640, 360);

  // Night twilight gradient sky
  const skyBands = [
    [0, 50, 0x0b122b],
    [50, 105, 0x111e44],
    [105, 165, 0x192e5e],
    [165, 225, 0x24417a],
    [225, 290, 0x345996],
    [290, 360, 0x4c74b0],
  ];
  for (const [y0, y1, hex] of skyBands) {
    fillRect(c, 0, y0, 640, y1 - y0, hex);
  }

  // Shimmering Aurora Borealis emerald & violet curtains
  for (let x = 0; x < 640; x++) {
    const wave1 = Math.sin(x * 0.018) * 22 + Math.cos(x * 0.041) * 10;
    const baseY1 = 78 + wave1;
    for (let dy = 0; dy < 44; dy++) {
      const a = Math.round(Math.sin((dy / 44) * Math.PI) * 115);
      setPx(c, x, baseY1 + dy, dy < 16 ? 0x9b5de5 : 0x3ef0a8, a);
    }
    const wave2 = Math.sin(x * 0.013 + 1.8) * 18 + Math.cos(x * 0.032) * 8;
    const baseY2 = 52 + wave2;
    for (let dy = 0; dy < 32; dy++) {
      const a = Math.round(Math.sin((dy / 32) * Math.PI) * 85);
      setPx(c, x, baseY2 + dy, dy < 12 ? 0x68f4ff : 0x47d996, a);
    }
  }

  // Twinkling winter stars
  for (let i = 0; i < 65; i++) {
    const sx = (i * 97 + 23) % 636;
    const sy = (i * 53 + 11) % 150;
    const bright = i % 3 === 0 ? 0xfff4c2 : 0xdff6ff;
    setPx(c, sx, sy, bright, 220);
    if (i % 5 === 0) {
      setPx(c, sx - 1, sy, bright, 110);
      setPx(c, sx + 1, sy, bright, 110);
      setPx(c, sx, sy - 1, bright, 110);
      setPx(c, sx, sy + 1, bright, 110);
    }
  }

  // Distant snowy Nordic mountains
  const peaks = [
    [95, 138, 175],
    [255, 118, 210],
    [430, 128, 195],
    [575, 142, 165],
  ];
  for (const [px, py, pw] of peaks) {
    for (let row = 0; row < 210; row++) {
      const span = Math.round((row / 210) * pw);
      const y = py + row;
      if (y >= 360) break;
      const isSnowCap = row < 54 + Math.sin(row * 0.25) * 6;
      fillRect(c, px - span, y, span * 2, 1, isSnowCap ? 0xd9ecff : 0x2a4575);
      if (isSnowCap) {
        fillRect(c, px, y, span, 1, 0xaecdf0);
      }
    }
  }

  // Midground snow-laden pine ridge
  for (let x = 0; x < 640; x += 26) {
    const treeH = 56 + ((x * 17) % 34);
    const baseY = 305;
    for (let tier = 0; tier < 3; tier++) {
      const ty = baseY - treeH + tier * 18;
      const tw = 12 + tier * 7;
      for (let r = 0; r < 22; r++) {
        const w = Math.round((r / 22) * tw);
        fillRect(c, x - w, ty + r, w * 2, 1, r < 6 ? 0xdff2ff : 0x1b3754);
      }
    }
  }

  // Cozy distant glowing red cottage on right-center hill
  fillRect(c, 456, 266, 56, 30, 0x9e2a2b);
  // Roof snow
  for (let r = 0; r < 16; r++) {
    fillRect(c, 452 + r, 266 - r, 64 - r * 2, 1, r < 5 ? 0xf0f8ff : 0xcce2f7);
  }
  // Warm glowing cottage windows & door
  fillRect(c, 464, 274, 10, 10, 0xffe066);
  fillRect(c, 494, 274, 10, 10, 0xffe066);
  fillRect(c, 479, 278, 10, 18, 0x5c3424);

  // Foreground rolling soft snowdrifts
  for (let x = 0; x < 640; x++) {
    const driftY = Math.round(300 + Math.sin(x * 0.015) * 10 + Math.cos(x * 0.03) * 5);
    fillRect(c, x, driftY, 1, 360 - driftY, 0xbfdcf7);
    fillRect(c, x, driftY, 1, 5, 0xf2f9ff);
  }

  const leftBuf = await sharp(Buffer.from(c.data), { raw: { width: 640, height: 360, channels: 4 } })
    .resize(1280, 720, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const rightBuf = await sharp(leftBuf).flop().png().toBuffer();

  await sharp({
    create: { width: 2560, height: 720, channels: 4, background: { r: 11, g: 18, b: 43, alpha: 1 } },
  })
    .composite([
      { input: leftBuf, left: 0, top: 0 },
      { input: rightBuf, left: 1280, top: 0 },
    ])
    .png()
    .toFile(path.join(OUT_DIR, 'bg', 'bg-winter.png'));
}

async function buildWinterTilesPropsAndItems({ OUT_DIR }) {
  // 1. Snow-topped ground tile (32x32 -> 64x64)
  const snowTop = createCanvas(32, 32);
  fillRect(snowTop, 0, 0, 32, 32, 0x3b4d70);
  fillRect(snowTop, 0, 0, 32, 10, 0xeef8ff);
  fillRect(snowTop, 0, 0, 32, 3, 0xffffff);
  fillRect(snowTop, 0, 8, 32, 3, 0xb8daf5);
  // Icicle drips along snow overhang
  for (const x of [3, 9, 15, 22, 28]) {
    fillRect(snowTop, x, 10, 3, 3, 0xd8f0ff);
    setPx(snowTop, x + 1, 13, 0x99d1f7);
  }
  // Frosted timber/stone blocks below
  for (let row = 0; row < 3; row++) {
    const y = 14 + row * 6;
    const off = row % 2 === 0 ? 0 : 4;
    for (let x = -4; x < 32; x += 8) {
      fillRect(snowTop, x + off, y, 7, 5, 0x4b628c);
      fillRect(snowTop, x + off, y, 7, 1, 0x6f8ab8);
      fillRect(snowTop, x + off, y + 4, 7, 1, 0x263452);
    }
  }
  await saveCanvas2x(snowTop, path.join(OUT_DIR, 'tiles', 'snow-top.png'));

  // 2. Snow fill tile (32x32 -> 64x64)
  const snowFill = createCanvas(32, 32);
  fillRect(snowFill, 0, 0, 32, 32, 0x2d3d5e);
  for (let row = 0; row < 5; row++) {
    const y = row * 6 + 1;
    const off = row % 2 === 0 ? 0 : 4;
    for (let x = -4; x < 32; x += 8) {
      fillRect(snowFill, x + off, y, 7, 5, 0x3c527a);
      fillRect(snowFill, x + off, y, 7, 1, 0x56719e);
    }
  }
  await saveCanvas2x(snowFill, path.join(OUT_DIR, 'tiles', 'snow-fill.png'));

  // 3. Slippery Glacier Ice Tile (32x32 -> 64x64)
  const iceTop = createCanvas(32, 32);
  fillRect(iceTop, 0, 0, 32, 32, 0x4fb8e8);
  fillRect(iceTop, 0, 0, 32, 4, 0xdcf7ff);
  fillRect(iceTop, 0, 4, 32, 4, 0x9ce3ff);
  fillRect(iceTop, 0, 26, 32, 6, 0x2e80b8);
  drawLine(iceTop, 4, 24, 16, 4, 0xe8fbff, 2);
  drawLine(iceTop, 18, 24, 28, 8, 0xbef0ff, 2);
  fillRect(iceTop, 0, 0, 32, 1, 0x1b4673);
  fillRect(iceTop, 0, 31, 32, 1, 0x1b4673);
  await saveCanvas2x(iceTop, path.join(OUT_DIR, 'tiles', 'ice-top.png'));

  // 4. Fairy-Lit Wooden Garden Fence (64x32 -> 128x64)
  const fence = createCanvas(64, 32);
  fillRect(fence, 2, 12, 60, 3, 0x70482b);
  fillRect(fence, 2, 24, 60, 3, 0x70482b);
  for (let x = 4; x < 62; x += 9) {
    fillRect(fence, x, 5, 6, 27, 0x8f5d38);
    fillRect(fence, x + 4, 5, 2, 27, 0x6b4326);
    fillRect(fence, x - 1, 4, 8, 3, 0xf2faff);
    fillRect(fence, x, 3, 6, 2, 0xffffff);
  }
  // Draped string wire + warm twinkling fairy lights
  const lightColors = [0xffe869, 0xff5e73, 0x56f09f, 0x68f4ff];
  for (let x = 2; x < 62; x++) {
    const wy = Math.round(10 + Math.sin((x / 16) * Math.PI) * 3);
    setPx(fence, x, wy, 0x1e283b);
    if (x % 8 === 4) {
      const col = lightColors[Math.floor(x / 8) % lightColors.length];
      fillCircle(fence, x, wy + 2, 2.2, col, 100);
      fillCircle(fence, x, wy + 2, 1.2, col, 255);
      setPx(fence, x, wy + 2, 0xffffff);
    }
  }
  await saveCanvas2x(fence, path.join(OUT_DIR, 'props', 'fairy-fence.png'));

  // 5. Decorated Christmas Spruce Tree (48x70 -> 96x140)
  const tree = createCanvas(48, 70);
  fillRect(tree, 20, 56, 8, 14, 0x6b3e22);
  fillRect(tree, 25, 56, 3, 14, 0x4d2a15);
  const tiers = [
    [24, 10, 12, 16],
    [24, 22, 16, 18],
    [24, 36, 21, 22],
  ];
  for (const [cx, topY, halfW, height] of tiers) {
    for (let r = 0; r < height; r++) {
      const w = Math.max(2, Math.round((r / height) * halfW));
      const col = r < 4 ? 0xeaf6ff : r % 3 === 0 ? 0x1e6641 : 0x154d32;
      fillRect(tree, cx - w, topY + r, w * 2, 1, col);
      if (r >= 4) {
        setPx(tree, cx - w, topY + r, 0x0e2e20);
        setPx(tree, cx + w - 1, topY + r, 0x0e2e20);
      }
    }
  }
  // Golden star topper
  fillCircle(tree, 24, 8, 4.2, 0xffe869, 95);
  fillCircle(tree, 24, 8, 2.5, 0xffe869, 255);
  setPx(tree, 24, 8, 0xffffff);
  // Ornaments
  const ornaments = [
    [20, 22, 0xff4d6d],
    [28, 24, 0xffd84d],
    [16, 34, 0x68f4ff],
    [25, 36, 0xff4d6d],
    [32, 35, 0xffd84d],
    [13, 49, 0xffd84d],
    [22, 51, 0x68f4ff],
    [34, 48, 0xff4d6d],
  ];
  for (const [ox, oy, col] of ornaments) {
    fillCircle(tree, ox, oy, 2, col);
    setPx(tree, ox - 1, oy - 1, 0xffffff);
  }
  await saveCanvas2x(tree, path.join(OUT_DIR, 'props', 'christmas-tree.png'));

  // 6. Springy Deep Snowbank Cushion (42x24 -> 84x48)
  const snowSpring = createCanvas(42, 24);
  fillEllipse(snowSpring, 21, 18, 19, 7, 0x1c355e);
  fillEllipse(snowSpring, 21, 16, 18, 7, 0x99d1f7);
  fillEllipse(snowSpring, 21, 13, 16, 6, 0xdff5ff);
  fillEllipse(snowSpring, 21, 11, 12, 4, 0xffffff);
  // Upward bouncy chevron sparkle
  drawLine(snowSpring, 16, 14, 21, 9, 0x3eb6ff, 1.5);
  drawLine(snowSpring, 21, 9, 26, 14, 0x3eb6ff, 1.5);
  await saveCanvas2x(snowSpring, path.join(OUT_DIR, 'props', 'snowbank-spring.png'));

  // 7. Destructible Frosted Gift/Snow Crate (32x32 -> 64x64)
  const crate = createCanvas(32, 32);
  fillRect(crate, 1, 1, 30, 30, 0x1b2440);
  fillRect(crate, 3, 3, 26, 26, 0x8f5630);
  fillRect(crate, 5, 5, 22, 22, 0xb57242);
  // Festive red ribbon + cracked ice diagonals signaling "SMASH WITH ZOOMIES!"
  fillRect(crate, 14, 3, 4, 26, 0xd93848);
  fillRect(crate, 3, 14, 26, 4, 0xd93848);
  fillRect(crate, 15, 3, 1, 26, 0xff8a96);
  // Snow frosting on top & crisp crack lines
  fillRect(crate, 2, 2, 28, 4, 0xeef8ff);
  drawLine(crate, 7, 8, 12, 13, 0x3a2010, 1);
  drawLine(crate, 24, 23, 19, 18, 0x3a2010, 1);
  await saveCanvas2x(crate, path.join(OUT_DIR, 'props', 'snow-crate.png'));

  // 8. Snowflake Particle (8x8 -> 16x16)
  const flake = createCanvas(8, 8);
  fillRect(flake, 3, 1, 2, 6, 0xeef8ff);
  fillRect(flake, 1, 3, 6, 2, 0xeef8ff);
  setPx(flake, 2, 2, 0xb8e6ff);
  setPx(flake, 5, 2, 0xb8e6ff);
  setPx(flake, 2, 5, 0xb8e6ff);
  setPx(flake, 5, 5, 0xb8e6ff);
  await saveCanvas2x(flake, path.join(OUT_DIR, 'particles', 'snowflake.png'));

  // 9. Animated Peppermint Candy Cane (4 frames x 20x24 -> 4 x 40x48)
  const caneFrames = [];
  for (let f = 0; f < 4; f++) {
    const c = createCanvas(20, 24);
    const bob = [0, -1, 0, 1][f];
    // Hook outline & stem
    for (let y = 8; y <= 20; y++) {
      fillRect(c, 9, y + bob, 4, 1, 0x171a26);
      const stripe = (y + f) % 4 < 2 ? 0xff3b5c : 0xffffff;
      fillRect(c, 10, y + bob, 2, 1, stripe);
    }
    // Top curved hook
    const hookPts = [
      [11, 7],
      [11, 5],
      [9, 4],
      [7, 4],
      [5, 5],
      [5, 7],
    ];
    hookPts.forEach(([hx, hy], idx) => {
      fillCircle(c, hx, hy + bob, 2.2, 0x171a26);
      fillCircle(c, hx, hy + bob, 1.3, (idx + f) % 2 === 0 ? 0xff3b5c : 0xffffff);
    });
    // Sparkle glint
    const sx = f % 2 === 0 ? 15 : 4;
    const sy = f < 2 ? 5 : 15;
    setPx(c, sx, sy, 0xfff4a3);
    setPx(c, sx - 1, sy, 0xfff4a3, 160);
    setPx(c, sx + 1, sy, 0xfff4a3, 160);
    setPx(c, sx, sy - 1, 0xfff4a3, 160);
    setPx(c, sx, sy + 1, 0xfff4a3, 160);
    caneFrames.push(c);
  }
  await saveStrip2x(caneFrames, path.join(OUT_DIR, 'items', 'candy-cane-sheet.png'));

  // 10. Animated Shaggy Pink Heart Cushion (Sõssu's real favorite plush toy! 4 x 26x24 -> 4 x 52x48)
  const heartFrames = [];
  for (let f = 0; f < 4; f++) {
    const c = createCanvas(26, 24);
    const pulse = [0, 0.8, 1.2, 0.5][f];
    const cx = 13;
    const cy = 12;
    for (let y = 2; y < 22; y++) {
      for (let x = 2; x < 24; x++) {
        const nx = (x - cx) / (7.6 + pulse * 0.45);
        const ny = (cy - y + 1.2) / (7.4 + pulse * 0.45);
        const eq = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny;
        // Shaggy fluffy edge noise
        const shag = ((x * 13 + y * 29 + f * 7) % 5) * 0.045;
        if (eq <= 0.14 + shag) {
          const isOutline = eq > -0.08;
          if (isOutline) {
            setPx(c, x, y, 0x5c0f38);
          } else {
            const tuft = (x * 7 + y * 11) % 3;
            const col = tuft === 0 ? 0xff2e88 : tuft === 1 ? 0xe0166f : 0xff70b0;
            setPx(c, x, y, col);
          }
        }
      }
    }
    // Golden sparkles orbiting the pink heart pillow!
    const sp = [
      [4, 5],
      [21, 6],
      [5, 18],
      [21, 17],
    ];
    const [sx, sy] = sp[f];
    setPx(c, sx, sy, 0xffe869);
    setPx(c, sx - 1, sy, 0xfff5b8, 180);
    setPx(c, sx + 1, sy, 0xfff5b8, 180);
    setPx(c, sx, sy - 1, 0xfff5b8, 180);
    setPx(c, sx, sy + 1, 0xfff5b8, 180);
    heartFrames.push(c);
  }
  await saveStrip2x(heartFrames, path.join(OUT_DIR, 'items', 'pink-heart-cushion-sheet.png'));
}

async function buildWinterCrittersAndBoss({ OUT_DIR }) {
  const spritesDir = path.join(OUT_DIR, 'sprites');

  // 1. Frost-Spiky Ice Shroom (derived from enemy-mushroom.png, tinted icy glacial blue + 3 razor icicle spikes!)
  // Frame size: 76x84 (tall enough for dramatic glowing ice spikes on cap!)
  const mushBuf = await sharp(path.join(spritesDir, 'enemy-mushroom.png'))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const mw = mushBuf.info.width;
  const mh = mushBuf.info.height;
  const frostBase = Buffer.alloc(76 * 84 * 4);
  const mOffX = Math.floor((76 - mw) / 2);
  const mOffY = 84 - mh;
  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const si = (y * mw + x) * 4;
      const a = mushBuf.data[si + 3];
      if (a < 20) continue;
      let r = mushBuf.data[si];
      let g = mushBuf.data[si + 1];
      let b = mushBuf.data[si + 2];
      // Transform warm red mushroom cap pixels into frosty glacial ice-blue!
      if (r > b + 35 && r > 90 && y < mh * 0.56) {
        const lum = Math.round(r * 0.55 + g * 0.3 + b * 0.15);
        r = Math.min(255, Math.round(lum * 0.35 + 35));
        g = Math.min(255, Math.round(lum * 0.88 + 55));
        b = Math.min(255, Math.round(lum * 1.15 + 85));
      }
      const di = ((y + mOffY) * 76 + (x + mOffX)) * 4;
      frostBase[di] = r;
      frostBase[di + 1] = g;
      frostBase[di + 2] = b;
      frostBase[di + 3] = a;
    }
  }
  // Draw 3 crisp icy crystal spikes atop the cap so players instantly recognize "DON'T STOMP — USE ZOOMIES!"
  const drawIceSpike = (cx, baseY, tipY, halfW) => {
    for (let y = tipY; y <= baseY; y++) {
      const t = (y - tipY) / Math.max(1, baseY - tipY);
      const span = Math.max(1, Math.round(t * halfW));
      for (let x = cx - span; x <= cx + span; x++) {
        if (x < 0 || x >= 76 || y < 0 || y >= 84) continue;
        const isEdge = x === cx - span || x === cx + span || y === tipY;
        const i = (y * 76 + x) * 4;
        const col = isEdge ? 0x163866 : x < cx ? 0xe8fbff : 0x62d4ff;
        frostBase[i] = (col >> 16) & 255;
        frostBase[i + 1] = (col >> 8) & 255;
        frostBase[i + 2] = col & 255;
        frostBase[i + 3] = 255;
      }
    }
  };
  drawIceSpike(22, 26, 9, 7);
  drawIceSpike(38, 22, 3, 8);
  drawIceSpike(54, 26, 9, 7);

  await buildInverseSheetFromBuffer({
    baseRawBuf: frostBase,
    frameW: 76,
    frameH: 84,
    outPath: path.join(spritesDir, 'enemy-frost-shroom-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const bodyBounce = [0, -3, 0, -3][f];
      const tilt = [0, 0.05, 0, -0.05][f];
      const footMask = smoothstep(h * 0.78, h * 0.88, dy);
      const isLeftFoot = dx < w * 0.5;
      const stepY = footMask * (isLeftFoot ? [0, -5, 0, 2][f] : [0, 2, 0, -5][f]);
      const cy = h * 0.65;
      const rx = dx - w * 0.5;
      const ry = dy - cy;
      return [w * 0.5 + rx - ry * tilt, cy + ry - bodyBounce - stepY];
    },
  });

  // 2. Friendly Husky Puppy (derived from npc-dog.png, sleek silver-grey & snow-white Husky + red jingle-bell collar!)
  const dogBuf = await sharp(path.join(spritesDir, 'npc-dog.png'))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const dw = dogBuf.info.width;
  const dh = dogBuf.info.height;
  const huskyBase = Buffer.alloc(92 * 80 * 4);
  const dOffX = Math.floor((92 - dw) / 2);
  const dOffY = 80 - dh;
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const si = (y * dw + x) * 4;
      const a = dogBuf.data[si + 3];
      if (a < 20) continue;
      let r = dogBuf.data[si];
      let g = dogBuf.data[si + 1];
      let b = dogBuf.data[si + 2];
      // Convert warm golden coat to crisp Husky silver-grey (back/head) & snowy white (belly/chest/muzzle)!
      const isWarmGolden = r > b + 18 && r > 70;
      if (isWarmGolden) {
        const lum = Math.round(r * 0.35 + g * 0.5 + b * 0.15);
        const isLowerBellyOrMuzzle = y > dh * 0.56 || (x < dw * 0.32 && y > dh * 0.34);
        if (isLowerBellyOrMuzzle || lum > 180) {
          const wv = Math.min(255, lum + 55);
          r = wv;
          g = Math.min(255, wv + 4);
          b = Math.min(255, wv + 10);
        } else {
          r = Math.max(48, Math.round(lum * 0.65));
          g = Math.max(54, Math.round(lum * 0.72));
          b = Math.max(66, Math.round(lum * 0.85));
        }
      }
      const di = ((y + dOffY) * 92 + (x + dOffX)) * 4;
      huskyBase[di] = r;
      huskyBase[di + 1] = g;
      huskyBase[di + 2] = b;
      huskyBase[di + 3] = a;
    }
  }
  await buildInverseSheetFromBuffer({
    baseRawBuf: huskyBase,
    frameW: 92,
    frameH: 80,
    outPath: path.join(spritesDir, 'npc-husky-sheet.png'),
    sampleSourceCoord: (dx, dy, w, h, f) => {
      const phase = (f * Math.PI) / 2;
      const tailMask = smoothstep(w * 0.62, w * 0.76, dx) * (1 - smoothstep(h * 0.62, h * 0.82, dy));
      const headMask = (1 - smoothstep(w * 0.36, w * 0.52, dx)) * (1 - smoothstep(h * 0.52, h * 0.72, dy));
      const wagX = tailMask * Math.sin(phase) * 5.2;
      const wagY = tailMask * Math.cos(phase) * 3.0;
      const bobY = headMask * [0, -2.5, -1, 0][f];
      return [dx - wagX, dy - wagY - bobY];
    },
    overlayFrame: (dst, w, h, f) => {
      // Bright red festive collar + golden jingle bell!
      const bob = [0, -2, -1, 0][f];
      for (let x = 24; x <= 44; x++) {
        for (let y = 41 + bob; y <= 46 + bob; y++) {
          const i = (y * w + x) * 4;
          if (dst[i + 3] > 120) {
            dst[i] = 220;
            dst[i + 1] = 38;
            dst[i + 2] = 62;
          }
        }
      }
      paintDotRaw(dst, w, h, 31, 47 + bob, 4.2, 0x171a26);
      paintDotRaw(dst, w, h, 31, 47 + bob, 3.0, 0xffe869);
      paintDotRaw(dst, w, h, 30, 46 + bob, 1.2, 0xffffff);
    },
  });

  // 3. Rolling Snowball Gremlin (4 frames x 32x32 -> 4 x 64x64)
  const snowballFrames = [];
  for (let f = 0; f < 4; f++) {
    const c = createCanvas(32, 32);
    const bounce = [0, -1, 0, -1][f];
    const cy = 17 + bounce;
    fillCircle(c, 16, cy, 13, 0x162b4d);
    fillCircle(c, 16, cy, 11.5, 0xc7e6ff);
    fillCircle(c, 15, cy - 1, 9.5, 0xf0f9ff);
    fillCircle(c, 13, cy - 3, 4.5, 0xffffff);
    // Rolling snow texture flecks orbiting around ball
    const angle = (f * Math.PI) / 2;
    for (let k = 0; k < 4; k++) {
      const a = angle + (k * Math.PI) / 2;
      const sx = Math.round(16 + Math.cos(a) * 8);
      const sy = Math.round(cy + Math.sin(a) * 8);
      fillCircle(c, sx, sy, 1.2, 0x99cbf0);
    }
    // Angry coal eyebrows & eyes looking LEFT!
    fillCircle(c, 11, cy - 2, 1.6, 0x141b38);
    fillCircle(c, 17, cy - 2, 1.6, 0x141b38);
    setPx(c, 10, cy - 3, 0xffffff);
    setPx(c, 16, cy - 3, 0xffffff);
    drawLine(c, 8, cy - 6, 13, cy - 4, 0x141b38, 1.4);
    drawLine(c, 20, cy - 6, 15, cy - 4, 0x141b38, 1.4);
    // Tiny orange carrot nose pointing left
    fillRect(c, 10, cy, 4, 2, 0xff7b29);
    setPx(c, 9, cy + 1, 0xff9f45);
    // Grumpy coal frown
    drawLine(c, 10, cy + 5, 14, cy + 4, 0x141b38, 1.2);
    drawLine(c, 14, cy + 4, 18, cy + 5, 0x141b38, 1.2);
    snowballFrames.push(c);
  }
  await saveStrip2x(snowballFrames, path.join(spritesDir, 'enemy-snowball-sheet.png'));

  // 4. KING FROSTY-BUMP — Towering 3-Tier Giant Grumpy Snowman Boss (4 frames x 72x84 -> 4 x 144x168!)
  const bossFrames = [];
  for (let f = 0; f < 4; f++) {
    const c = createCanvas(72, 84);
    const hop = [0, -3, -1, 1][f];
    const staffSwing = [0, -3, 0, 3][f];
    const cx = 34;

    // Bottom massive snowball tier
    fillCircle(c, cx, 63 + Math.min(0, hop), 19, 0x162b4d);
    fillCircle(c, cx, 63 + Math.min(0, hop), 17.5, 0xbadcf7);
    fillCircle(c, cx - 2, 61 + Math.min(0, hop), 14.5, 0xeef8ff);

    // Middle torso snowball tier
    const midY = 43 + hop;
    fillCircle(c, cx, midY, 14.5, 0x162b4d);
    fillCircle(c, cx, midY, 13, 0xc9e6fc);
    fillCircle(c, cx - 2, midY - 1, 10.5, 0xf5fbff);
    // 3 coal buttons
    fillCircle(c, cx - 2, midY - 2, 1.8, 0x141b38);
    fillCircle(c, cx - 2, midY + 4, 1.8, 0x141b38);
    fillCircle(c, cx - 2, midY + 10, 1.8, 0x141b38);

    // Cozy red-and-gold striped scarf fluttering around neck
    fillRect(c, cx - 12, midY - 12, 24, 5, 0xc91e38);
    fillRect(c, cx - 10, midY - 10, 20, 2, 0xffd84d);
    // Scarf tail fluttering on right
    fillRect(c, cx + 9, midY - 11, 8, 4, 0xc91e38);
    fillRect(c, cx + 13, midY - 9 + (f % 2), 6, 3, 0xffd84d);

    // Head snowball tier
    const headY = 25 + hop;
    fillCircle(c, cx, headY, 11.5, 0x162b4d);
    fillCircle(c, cx, headY, 10, 0xd8f0ff);
    fillCircle(c, cx - 1, headY - 1, 8, 0xffffff);

    // Crooked black top hat with bright red ribbon!
    const hatY = headY - 11;
    fillRect(c, cx - 14, hatY, 28, 3, 0x141928);
    fillRect(c, cx - 9, hatY - 11, 18, 12, 0x1e2538);
    fillRect(c, cx - 9, hatY - 11, 18, 2, 0x3b486b);
    fillRect(c, cx - 9, hatY - 3, 18, 3, 0xd93848);
    // Tiny holly berry & leaf on hat
    fillCircle(c, cx + 6, hatY - 2, 1.8, 0x2c8a4b);
    fillCircle(c, cx + 7, hatY - 2, 1.1, 0xff4d6d);

    // Angry furrowed coal eyebrows & eyes looking LEFT
    fillCircle(c, cx - 5, headY - 2, 1.7, 0x141b38);
    fillCircle(c, cx + 1, headY - 2, 1.7, 0x141b38);
    setPx(c, cx - 6, headY - 3, 0xffffff);
    setPx(c, cx, headY - 3, 0xffffff);
    drawLine(c, cx - 8, headY - 6, cx - 3, headY - 4, 0x141b38, 1.6);
    drawLine(c, cx + 4, headY - 6, cx - 1, headY - 4, 0x141b38, 1.6);

    // Dramatic pointing orange carrot nose
    drawLine(c, cx - 3, headY + 1, cx - 13, headY + 2, 0xe86117, 2.8);
    drawLine(c, cx - 3, headY, cx - 12, headY + 1, 0xff9f45, 1.2);

    // Grumpy coal mouth
    for (const [mx, my] of [
      [-6, 6],
      [-4, 5],
      [-1, 5],
      [2, 5],
      [4, 6],
    ]) {
      setPx(c, cx + mx, headY + my, 0x141b38);
    }

    // Left twig arm holding giant Red-and-White Candy-Cane Staff!
    drawLine(c, cx - 12, midY - 2, 10, midY - 6 + staffSwing, 0x5c361d, 2.5);
    // Tall candy-cane staff on left
    for (let y = 26 + staffSwing; y <= 78; y++) {
      fillRect(c, 7, y, 5, 1, 0x171a26);
      fillRect(c, 8, y, 3, 1, Math.floor((y + f) / 4) % 2 === 0 ? 0xff2b4a : 0xffffff);
    }
    // Candy-cane hook top
    for (const [hx, hy] of [
      [10, 24],
      [12, 22],
      [15, 22],
      [17, 24],
      [17, 27],
    ]) {
      fillCircle(c, hx, hy + staffSwing, 2.5, 0x171a26);
      fillCircle(c, hx, hy + staffSwing, 1.5, (hx + hy) % 2 === 0 ? 0xff2b4a : 0xffffff);
    }

    // Right twig arm waving defiantly
    drawLine(c, cx + 12, midY - 2, cx + 24, midY - 11 - staffSwing, 0x5c361d, 2.5);
    drawLine(c, cx + 21, midY - 9 - staffSwing, cx + 26, midY - 14 - staffSwing, 0x5c361d, 1.5);
    drawLine(c, cx + 21, midY - 9 - staffSwing, cx + 27, midY - 7 - staffSwing, 0x5c361d, 1.5);

    bossFrames.push(c);
  }
  await saveStrip2x(bossFrames, path.join(spritesDir, 'boss-snowman-sheet.png'));
}

export async function buildV2Assets(dirs) {
  await fs.mkdir(path.join(dirs.OUT_DIR, 'particles'), { recursive: true });
  await buildAuthenticRealSossuSprites(dirs);
  await buildNewTitleAndStoryCards(dirs);
  await buildWinterTilesPropsAndItems(dirs);
  await buildWinterCrittersAndBoss(dirs);
  // Master 16-bit SNES unified art upgrades (Worlds 3 & 4 backdrops, W2/W3 story cards,
  // all tiles, props, projectiles & Tier-A bosses/enemies/NPCs!)
  await buildMasterWinterBackdrop(dirs);
  await buildMasterLivingRoomBackdrop(dirs);
  await buildUpgradedTiles(dirs);
  await buildUpgradedPropsAndItems(dirs);
  await buildUpgradedSpritesAndBosses(dirs);
  await buildUnifiedStoryCards(dirs);
}
